import { useEffect, useState } from "react";

export type StageDiag = {
  id: string;
  activeSegment: string;
  scrollProgress: number;
  requestedFrame: number;
  drawnFrame: number | "poster" | "none";
  totalFrames: number;
  loadedCount: number;
  failedCount: number;
  currentUrl: string;
  canvasVisible: boolean;
  posterVisible: boolean;
};

type OverrideState = {
  mode: "auto" | "camera" | "exploded-lens" | "notebook";
  frame: number;
};

type DebugStore = {
  stages: Record<string, StageDiag>;
  chapter: string;
  triggers: {
    opticsActive: boolean;
    opticsProgress: number;
    notebookActive: boolean;
    notebookProgress: number;
  };
  reduced: boolean;
  paused: boolean;
  override: OverrideState;
  forceHandlers: Record<string, (segmentName: string | null, frameIndex: number | null) => void>;
  listeners: Set<() => void>;
};

const store: DebugStore = {
  stages: {},
  chapter: "Scene 01 — The Statement",
  triggers: { opticsActive: false, opticsProgress: 0, notebookActive: false, notebookProgress: 0 },
  reduced: false,
  paused: false,
  override: { mode: "auto", frame: 0 },
  forceHandlers: {},
  listeners: new Set(),
};

export const isDebugMotionEnabled = () =>
  import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("debugMotion") === "1";

function notify() {
  for (const fn of store.listeners) fn();
}

export function publishStageDiag(diag: StageDiag) {
  if (!isDebugMotionEnabled()) return;
  store.stages[diag.id] = diag;
  notify();
}

export function publishMotionState(partial: Partial<Pick<DebugStore, "chapter" | "triggers" | "reduced" | "paused">>) {
  if (!isDebugMotionEnabled()) return;
  Object.assign(store, partial);
  notify();
}

export function registerStageForceHandler(
  id: string,
  fn: (segmentName: string | null, frameIndex: number | null) => void
) {
  store.forceHandlers[id] = fn;
  return () => {
    delete store.forceHandlers[id];
  };
}

const SEQUENCE_LIMITS: Record<Exclude<OverrideState["mode"], "auto">, number> = {
  camera: 23,
  "exploded-lens": 39,
  notebook: 43,
};

export function DebugMotionHUD() {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!isDebugMotionEnabled()) return;
    const onChange = () => setTick((t) => t + 1);
    store.listeners.add(onChange);
    return () => {
      store.listeners.delete(onChange);
    };
  }, []);

  if (!isDebugMotionEnabled()) return null;

  const setOverride = (mode: OverrideState["mode"], frame = 0) => {
    store.override = { mode, frame };
    if (mode === "auto") {
      store.forceHandlers["optics"]?.(null, null);
      store.forceHandlers["notebook"]?.(null, null);
    } else if (mode === "notebook") {
      store.forceHandlers["optics"]?.(null, null);
      store.forceHandlers["notebook"]?.("notebook", frame);
    } else {
      store.forceHandlers["notebook"]?.(null, null);
      store.forceHandlers["optics"]?.(mode, frame);
    }
    notify();
  };

  const optics = store.stages["optics"];
  const notebook = store.stages["notebook"];
  const activeStage = store.chapter.includes("Brand Strategy") ? notebook ?? optics : optics ?? notebook;
  const maxOverride = store.override.mode === "auto" ? 0 : SEQUENCE_LIMITS[store.override.mode];

  return (
    <aside
      data-testid="debug-motion-hud"
      style={{
        position: "fixed",
        top: "136px",
        right: "16px",
        zIndex: 99,
        width: "min(390px, calc(100vw - 32px))",
        background: "rgba(10, 10, 14, 0.92)",
        border: "1px solid rgba(180, 149, 236, 0.55)",
        borderRadius: "10px",
        padding: "12px 14px",
        color: "#f5f5f7",
        font: "12px/1.45 ui-monospace, Consolas, monospace",
        backdropFilter: "blur(10px)",
        boxShadow: "0 12px 32px rgba(0,0,0,0.65)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", color: "#b495ec", fontWeight: 700 }}>
        <span>HXM MOTION DIAGNOSTICS</span>
        <span>{store.reduced ? "REDUCED" : store.paused ? "PAUSED" : "ACTIVE"}</span>
      </div>
      <div><strong>Chapter:</strong> {store.chapter}</div>
      <div>
        <strong>ScrollTrigger:</strong> optics({store.triggers.opticsActive ? "ON" : "idle"}:{store.triggers.opticsProgress.toFixed(3)}) | nb({store.triggers.notebookActive ? "ON" : "idle"}:{store.triggers.notebookProgress.toFixed(3)})
      </div>
      {activeStage && (
        <>
          <div><strong>Stage:</strong> {activeStage.id} ({activeStage.activeSegment})</div>
          <div>
            <strong>Progress:</strong> {activeStage.scrollProgress.toFixed(3)} | <strong>Req:</strong> {activeStage.requestedFrame} | <strong>Drawn:</strong> {String(activeStage.drawnFrame)} / {activeStage.totalFrames - 1}
          </div>
          <div>
            <strong>Decoded:</strong> {activeStage.loadedCount}/{activeStage.totalFrames} | <strong>Failed:</strong> {activeStage.failedCount}
          </div>
          <div style={{ wordBreak: "break-all", color: "#a1a1a6" }}>
            <strong>URL:</strong> {activeStage.currentUrl || "(none)"}
          </div>
          <div>
            <strong>Canvas visible:</strong> {String(activeStage.canvasVisible)} | <strong>Poster visible:</strong> {String(activeStage.posterVisible)}
          </div>
        </>
      )}

      <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.14)" }}>
        <div style={{ marginBottom: "6px", color: "#b495ec", fontWeight: 700 }}>ISOLATE FRAME PLAYER</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginBottom: "6px" }}>
          {(["auto", "camera", "exploded-lens", "notebook"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setOverride(m, 0)}
              style={{
                padding: "3px 7px",
                fontSize: "11px",
                borderRadius: "4px",
                border: "1px solid rgba(255,255,255,0.25)",
                background: store.override.mode === m ? "#9061d5" : "#1b1b20",
                color: "#f5f5f7",
              }}
            >
              {m}
            </button>
          ))}
        </div>
        {store.override.mode !== "auto" && (
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span>Frame {store.override.frame}/{maxOverride}</span>
            <input
              type="range"
              aria-label="Isolate sequence frame"
              min={0}
              max={maxOverride}
              value={store.override.frame}
              onChange={(e) => setOverride(store.override.mode, Number(e.target.value))}
              style={{ flex: 1 }}
            />
          </label>
        )}
      </div>
    </aside>
  );
}
