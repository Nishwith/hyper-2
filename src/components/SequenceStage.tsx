import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { isDebugMotionEnabled, publishStageDiag, registerStageForceHandler } from "./DebugMotionHUD";

export type SequenceSegment = {
  name?: string;
  dir: string;
  count: number;
};

export type SequenceStageHandle = {
  setProgress: (p: number) => void;
};

type Props = {
  id: string;
  segments: SequenceSegment[];
  poster: string;
  alt: string;
  className?: string;
  initialProgress?: number;
  /** Shifts horizontal focus on narrow mobile viewports (0..1). */
  mobileFocusX?: number;
  /** Desktop hero framing height factor at progress=0 before opening out during scroll. */
  heroFitHeight?: number;
  heroTopOffset?: number;
  /** Desktop +X shift in canvas fraction during mid exploded-lens hold to clear left copy. */
  midShiftX?: number;
  priorityLoad?: boolean;
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / Math.max(1e-6, b - a));
  return t * t * (3 - 2 * t);
};

type FrameEntry = {
  url: string;
  segmentName: string;
  localIndex: number;
};

function resolveEntries(segments: SequenceSegment[], mobile: boolean): FrameEntry[] {
  const entries: FrameEntry[] = [];
  for (const seg of segments) {
    const segName = seg.name ?? seg.dir.split("/").pop() ?? "seq";
    const base = mobile ? `${seg.dir}-mobile` : seg.dir;
    for (let i = 0; i < seg.count; i++) {
      entries.push({
        url: `${base}/frame_${String(i).padStart(3, "0")}.webp`,
        segmentName: segName,
        localIndex: i,
      });
    }
  }
  return entries;
}

// ponytail: Single Canvas+rAF player resilient to React 19 StrictMode remounts, height-constrained viewports,
// poster hiding only post-draw, and optional dev-only frame inspection via DebugMotionHUD.
export const SequenceStage = forwardRef<SequenceStageHandle, Props>(function SequenceStage(
  {
    id,
    segments,
    poster,
    alt,
    className = "",
    initialProgress = 0,
    mobileFocusX = 0.5,
    heroFitHeight = 1,
    heroTopOffset = 0,
    midShiftX = 0,
    priorityLoad = false,
  },
  ref
) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visibleRef = useRef(false);
  const lastPaintRef = useRef("");
  const progressRef = useRef(clamp01(initialProgress));
  const rafRef = useRef<number | null>(null);
  const framesRef = useRef<(HTMLImageElement | null)[]>([]);
  const failedRef = useRef<Set<number>>(new Set());
  const posterImgRef = useRef<HTMLImageElement | null>(null);
  const entriesRef = useRef<FrameEntry[]>([]);
  const forcedRef = useRef<{ globalIndex: number } | null>(null);
  const ensureFrameRef = useRef<(idx: number) => void>(() => {});

  const propsRef = useRef({ id, mobileFocusX, heroFitHeight, heroTopOffset, midShiftX });
  propsRef.current = { id, mobileFocusX, heroFitHeight, heroTopOffset, midShiftX };

  const paintNow = () => {
    rafRef.current = null;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || document.hidden || !visibleRef.current) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // Measure untransformed layout box (clientWidth/clientHeight) so CSS transforms on parents never reallocate Canvas backbuffers
    const layoutW = wrap.clientWidth;
    const layoutH = wrap.clientHeight;
    if (layoutW < 2 || layoutH < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2_100_000 / (layoutW * layoutH)));
    const targetW = Math.round(layoutW * dpr);
    const targetH = Math.round(layoutH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const paused =
      document.documentElement.dataset.motion === "paused" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const entries = entriesRef.current;
    const frames = framesRef.current;
    const total = entries.length;
    const forced = forcedRef.current;
    const p =
      forced && total > 1
        ? clamp01(forced.globalIndex / (total - 1))
        : clamp01(progressRef.current);

    const requestedIdx = forced
      ? Math.max(0, Math.min(total - 1, forced.globalIndex))
      : total > 0
      ? Math.round(p * (total - 1))
      : 0;

    if (!paused && total > 0) {
      ensureFrameRef.current(requestedIdx);
    }

    let img: HTMLImageElement | null = null;
    let drawnFrame: number | "poster" | "none" = "none";

    if (paused && !forced) {
      if (posterImgRef.current?.complete && posterImgRef.current.naturalWidth > 0) {
        img = posterImgRef.current;
        drawnFrame = "poster";
      }
    } else if (total > 0) {
      const direct = frames[requestedIdx];
      if (direct?.complete && direct.naturalWidth > 0) {
        img = direct;
        drawnFrame = requestedIdx;
      } else {
        let bestDist = Infinity;
        for (let i = 0; i < total; i++) {
          const candidate = frames[i];
          if (candidate?.complete && candidate.naturalWidth > 0) {
            const d = Math.abs(i - requestedIdx);
            if (d < bestDist) {
              bestDist = d;
              img = candidate;
              drawnFrame = i;
            }
          }
        }
        if (!img && posterImgRef.current?.complete && posterImgRef.current.naturalWidth > 0) {
          img = posterImgRef.current;
          drawnFrame = "poster";
        }
      }
    }

    const paintKey = [targetW, targetH, drawnFrame, requestedIdx, paused].join(":");
    if (paintKey === lastPaintRef.current) return;
    lastPaintRef.current = paintKey;
    ctx.fillStyle = "#080808";
    ctx.fillRect(0, 0, targetW, targetH);

    if (img) {
      const { mobileFocusX: mfx, heroFitHeight: hfh, heroTopOffset: hto, midShiftX: msx } = propsRef.current;
      const isMobile = layoutW <= 760;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      let drawW: number;
      let drawH: number;
      let dx: number;
      let dy: number;

      if (isMobile) {
        const zoom = propsRef.current.id === "optics" ? 1.37 + .12 * smooth(.24, .61, p) : 1.4;
        const s = Math.min(targetH / ih, targetW / iw * zoom);
        drawW = iw * s;
        drawH = ih * s;
        dx = (targetW - drawW) * mfx;
        dy = (targetH - drawH) * 0.5;
      } else {
        // Use both width & height constraints (contain-aware sizing) so short viewports like 1440x760 never crop camera/lens
        const containScale = Math.min(targetW / iw, targetH / ih);
        const tExpand = smooth(0.0, 0.34, p);
        const heroScaleFactor = hfh + (1 - hfh) * tExpand;
        const s = containScale * heroScaleFactor;
        drawW = iw * s;
        drawH = ih * s;
        const midWeight = smooth(0.42, 0.64, p) * (1 - smooth(0.84, 0.96, p));
        dx = (targetW - drawW) * 0.5 + targetW * msx * midWeight;
        dy = (targetH - drawH) * 0.5 + targetH * hto * (1 - tExpand);
      }

      ctx.drawImage(img, dx, dy, drawW, drawH);

      // Seamless studio #080808 edge blending so contained/shifted renders never reveal box boundaries
      const featherY = Math.max(40, targetH * 0.12);
      const featherX = Math.max(88, targetW * 0.18);
      if (dy > 0) {
        const g = ctx.createLinearGradient(0, dy, 0, dy + featherY);
        g.addColorStop(0, "#080808");
        g.addColorStop(1, "rgba(8,8,8,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, Math.max(0, dy - 2), targetW, featherY + 4);
      }
      if (dy + drawH < targetH) {
        const bottom = dy + drawH;
        const g = ctx.createLinearGradient(0, bottom - featherY, 0, bottom);
        g.addColorStop(0, "rgba(8,8,8,0)");
        g.addColorStop(1, "#080808");
        ctx.fillStyle = g;
        ctx.fillRect(0, bottom - featherY, targetW, featherY + 2);
      }
      if (dx > 0) {
        const gL = ctx.createLinearGradient(dx, 0, dx + featherX, 0);
        gL.addColorStop(0, "#080808");
        gL.addColorStop(1, "rgba(8,8,8,0)");
        ctx.fillStyle = gL;
        ctx.fillRect(Math.max(0, dx - 2), 0, featherX + 4, targetH);
      }
      if (dx + drawW < targetW) {
        const right = dx + drawW;
        const gR = ctx.createLinearGradient(right - featherX, 0, right, 0);
        gR.addColorStop(0, "rgba(8,8,8,0)");
        gR.addColorStop(1, "#080808");
        ctx.fillStyle = gR;
        ctx.fillRect(right - featherX, 0, featherX + 2, targetH);
      }


    }

    // Poster stays visible until Canvas genuinely draws a decoded sequence frame (and stays visible if paused/reduced)
    const showPoster = typeof drawnFrame !== "number";
    wrap.dataset.canvasReady = showPoster ? "false" : "true";
    wrap.dataset.requestedFrame = String(requestedIdx);
    wrap.dataset.drawnFrame = String(drawnFrame);
    wrap.dataset.activeSegment = entries[requestedIdx]?.segmentName ?? "";

    if (!isDebugMotionEnabled()) return;
    const loadedCount = frames.reduce((acc, f) => acc + (f?.complete && f.naturalWidth > 0 ? 1 : 0), 0);
    const posterStyle = posterImgRef.current ? getComputedStyle(posterImgRef.current) : null;
    const canvasStyle = getComputedStyle(canvas);

    publishStageDiag({
      id: propsRef.current.id,
      activeSegment: entries[requestedIdx]?.segmentName ?? "",
      scrollProgress: p,
      requestedFrame: requestedIdx,
      drawnFrame,
      totalFrames: total,
      loadedCount,
      failedCount: failedRef.current.size,
      currentUrl: entries[requestedIdx]?.url ?? "",
      canvasVisible: canvas.width > 0 && canvasStyle.visibility !== "hidden" && canvasStyle.opacity !== "0",
      posterVisible: !!posterStyle && posterStyle.opacity !== "0" && posterStyle.visibility !== "hidden",
    });
  };

  const schedulePaint = () => {
    if (rafRef.current === null && visibleRef.current && !document.hidden) {
      rafRef.current = requestAnimationFrame(paintNow);
    }
  };

  useImperativeHandle(
    ref,
    () => ({
      setProgress(p: number) {
        const next = clamp01(p);
        if (Math.abs(next - progressRef.current) < 0.0002 && !forcedRef.current) return;
        progressRef.current = next;
        schedulePaint();
      },
    }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    failedRef.current = new Set();
    const compact = matchMedia("(max-width: 760px)");
    let entries = resolveEntries(segments, compact.matches);
    entriesRef.current = entries;
    framesRef.current = new Array(entries.length).fill(null);
    posterImgRef.current = wrapRef.current?.querySelector("img") ?? null;

    const pending = new Map<number, HTMLImageElement>();
    let requested = 0;
    let direction = 1;
    let nearby = false;
    let queued = false;
    const paused = () => document.documentElement.dataset.motion === "paused" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Decode around the current playhead, keeping at most four requests in flight.
    const scheduleWindow = () => {
      if (cancelled || queued || document.hidden || !nearby) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (cancelled || document.hidden || !nearby || (paused() && !forcedRef.current)) return;
        const candidates = [requested];
        for (let step = 1; step <= 8; step++) candidates.push(requested + step * direction, requested - step * direction);
        for (const index of candidates) {
          if (pending.size >= 4) break;
          if (!entries[index] || pending.has(index) || framesRef.current[index] || failedRef.current.has(index)) continue;
          const image = new Image();
          image.decoding = "async";
          image.fetchPriority = index === requested && visibleRef.current ? "auto" : "low";
          pending.set(index, image);
          image.src = entries[index].url;
          void image.decode().then(() => {
            if (cancelled || pending.get(index) !== image) return;
            framesRef.current[index] = image;
            const loaded = framesRef.current.flatMap((frame,i) => frame ? [i] : []);
            if (loaded.length > 20) {
              loaded.sort((a,b) => Math.abs(b-requested) - Math.abs(a-requested));
              framesRef.current[loaded[0]] = null;
            }
            schedulePaint();
          }).catch(() => {
            if (!cancelled && pending.get(index) === image) failedRef.current.add(index);
          }).finally(() => {
            if (pending.get(index) !== image) return;
            pending.delete(index);
            scheduleWindow();
          });
        }
      });
    };
    ensureFrameRef.current = index => {
      if (index !== requested) direction = index > requested ? 1 : -1;
      requested = index;
      // Free slots held by work from the prior chapter after a large scroll jump.
      for (const [frame, image] of pending) {
        if (Math.abs(frame - requested) <= 10) continue;
        pending.delete(frame);
        image.removeAttribute("src");
      }
      scheduleWindow();
    };
    const stopPending = () => {
      for (const image of pending.values()) image.removeAttribute("src");
      pending.clear();
    };

    const unregisterForce = registerStageForceHandler(id, (segmentName, localFrame) => {
      if (segmentName === null || localFrame === null) {
        forcedRef.current = null;
      } else {
        const globalIdx = entries.findIndex(
          (e) => e.segmentName === segmentName && e.localIndex === localFrame
        );
        if (globalIdx >= 0) {
          forcedRef.current = { globalIndex: globalIdx };
          ensureFrameRef.current(globalIdx);
        }
      }
      schedulePaint();
    });

    const wrap = wrapRef.current!;
    const nearObserver = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) scheduleWindow();
    }, {rootMargin:"60% 0px"});
    const paintObserver = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
      if (entry.isIntersecting) schedulePaint();
    });
    nearObserver.observe(wrap);
    paintObserver.observe(wrap);

    const resume = () => { scheduleWindow(); schedulePaint(); };
    const swapFrames = () => {
      stopPending();
      entries = resolveEntries(segments, compact.matches);
      entriesRef.current = entries;
      framesRef.current = new Array(entries.length).fill(null);
      failedRef.current.clear();
      lastPaintRef.current = "";
      resume();
    };
    compact.addEventListener("change", swapFrames);
    window.addEventListener("resize", schedulePaint, {passive:true});
    document.addEventListener("visibilitychange", resume);
    const mutObs = new MutationObserver(resume);
    mutObs.observe(document.documentElement, {attributes:true, attributeFilter:["data-motion"]});

    schedulePaint();

    return () => {
      cancelled = true;
      stopPending();
      visibleRef.current = false;
      lastPaintRef.current = "";
      ensureFrameRef.current = () => {};
      unregisterForce();
      nearObserver.disconnect();
      paintObserver.disconnect();
      compact.removeEventListener("change", swapFrames);
      document.removeEventListener("visibilitychange", resume);
      mutObs.disconnect();
      window.removeEventListener("resize", schedulePaint);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [id, poster, priorityLoad, JSON.stringify(segments)]);

  return (
    <div
      ref={wrapRef}
      data-stage-id={id}
      data-canvas-ready="false"
      data-requested-frame="0"
      data-drawn-frame="none"
      data-active-segment=""
      className={`sequence-stage ${className}`.trim()}
    >
      <img
        className="sequence-poster"
        src={poster}
        alt=""
        aria-hidden="true"
        loading={priorityLoad ? "eager" : "lazy"}
        onLoad={schedulePaint}
        decoding="async"
        fetchPriority={priorityLoad ? "high" : "auto"}
      />
      <canvas ref={canvasRef} className="sequence-canvas" aria-hidden="true" />
      <span className="sr-only">{alt}</span>
    </div>
  );
});
