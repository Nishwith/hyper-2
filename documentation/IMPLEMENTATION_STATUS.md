# Implementation Status · Sample 02 (The Cinematic Studio)

## Checkpoint & Verified Live Server
- Pre-3D implementation preserved at `artifacts/checkpoints/pre-3d-checkpoint.zip`.
- Primary visual reference: `artifacts/references/HXM_ART_OF_CREATION.png`.
- Live Vite dev server verified on `http://127.0.0.1:5175` (PID `7888`, serving current workspace sources with HMR).
- All changes confined strictly inside `sample-02-the-cinematic-studio/`.

## Root Causes Diagnosed & Fixed
1. **Frozen Browser Playback in Vite StrictMode (`SequenceStage.tsx`):**
   - **Root cause:** React 19 `<StrictMode>` unmounted and remounted effects in development (`http://127.0.0.1:5175`). Effect cleanup canceled `requestAnimationFrame` without resetting `rafRef.current = null`, permanently blocking all subsequent `schedulePaint()` calls and leaving the `<canvas>` transparent (`300×150`, `centerRgba: [0,0,0,0]`) beneath the static HTML `hero-camera.webp` and `brand-strategy.webp` posters.
   - **Fix:** Reset `rafRef.current = null` in cleanup; maintain fresh prop refs; hide `.sequence-poster` (`opacity: 0`) strictly after Canvas draws a decoded frame; defer non-hero wave preloading until post-`window.load` with on-demand `ensureFrame` during rapid early scroll.
2. **Canvas Backbuffer Thrashing & Short-Viewport Camera Cropping (`SequenceStage.tsx`, `studio.css`):**
   - **Root cause:** Measuring `canvas.getBoundingClientRect()` reallocated the `<canvas>` buffer every scroll frame while parent `.hero-plate` scaled (`1 -> 1.03`), and `Math.max` cover-scaling on short laptop heights (`1440×760`, `1366×768`, `1280×720`) vertically cropped top camera handle and bottom rods into the headline and CTAs.
   - **Fix:** Switched measurement to untransformed `wrap.clientWidth / wrap.clientHeight` and desktop `Math.min` contain-aware sizing (`heroFitHeight: 0.76`, `heroTopOffset: 0.08`) with seamless `#080808` studio edge feathering. Placed `Pause motion` at top-right below navbar on desktop and bottom-left on mobile (`<= 760px`) so no chapter text or control overlaps.
3. **Notebook Initial State & Camera/Notebook Continuity (`build_notebook.py`, `useStudioMotion.ts`, `chapters.css`):**
   - **Root cause:** Left notebook hinge rotation `-175°` rotated `NB_CoverLeft` into `-Z` underground instead of `+179°` over top, exposing inner pages at `t=0`, and a slow `0.92` opacity blackout veil hid early frames.
   - **Fix:** Corrected left hinge rotation to `+179° -> -5°`, flattened right stack at rest (`0.44 -> 1.0`), added matte anodized finish (`CamChassis` / `CamCageCNC`) and darkened cotton paper tones (`Value = 0.56`), removed the slow blackout veil over closed frames, and re-rendered **108 Cycles CUDA frames** (`24` camera, `40` exploded-lens, `44` notebook).
4. **Performance Runner Deadlock (`scripts/run_perf.mjs`):**
   - **Root cause:** Reclaiming orphaned preview process on port `4175` cleanly and replacing synchronous `execFileSync` (which blocked in-process `vite.preview` HTTP event loop) with non-blocking `spawn`.

## Diagnostics, Testing & Verification Evidence
- **Dev-Only Diagnostics (`?debugMotion=1`):** Implemented `src/components/DebugMotionHUD.tsx` (active only when `import.meta.env.DEV` and `?debugMotion=1`), displaying chapter, ScrollTrigger state, progress, requested & drawn frames, decoded/failed counts, current URL, Canvas/poster visibility, plus isolated frame sliders (`auto`, `camera 0–23`, `exploded-lens 0–39`, `notebook 0–43`).
- **Build & Unit Tests:** `npm run check` & `npm run build` passed (`dist/assets/index-*.js` `388.61 kB` / `131.09 kB` gzip); `npm test` (`qa/enquiry.test.ts`): **8 / 8 passed**.
- **Runtime Playback & Browser Tests (`npm run test:browser`):** Added `tests/e2e/playback.spec.ts` checking HTTP `200` loads, desktop/mobile asset routing, Canvas pixel-digest progression across forward/reverse scroll, poster transition, reduced/paused motion, direct anchor jumps, and mid-chapter reloads. Result: **43 passed, 29 targeted viewport skips, 0 failures** across all 9 viewports (`1920x1080` through `360x800`).
- **Cold-4G Mobile Performance (`node scripts/run_perf.mjs`):** Clean exit `0`; `390×844` DPR `1`, 4× CPU slowdown, `1.6 Mbps` / `150ms` RTT, cold cache (3 runs): median `lcpMs: 2644`, `cls: 0`, `p95FrameMs: 16.8`, `maxInteractionEventMs: 40`.
- **Timestamped Runtime Artifacts (`artifacts/signature-runtime-fix/`):** Verified manifest (`2026-12-12T11:35:35.056Z`, `verification_manifest.json`), updated sequence contact sheets (`audit_*_updated.png`), responsive hero captures (`1440x900`, `1440x760`, `1366x768`, `1280x720`, `390x844`), `?debugMotion=1` telemetry captures, `verified_3panel_stack.png`, and 7 new WebM recordings under `artifacts/signature-runtime-fix/recordings/`.

## Scope Guardrails & Remaining Work
- Visual prototype stops cleanly after Scene 03 (`Brand Strategy`), preserving existing Services `02–06`, Audience, Filmstrip Portfolio, Founders, Process, `/enquire/`, forced demo mode, and WhatsApp intact until review approval.
- Dev-only `?debugMotion=1` HUD remains excluded from client/production builds (`import.meta.env.DEV` + explicit query flag).

## Premium refinement · 12 December 2026

Baseline is the live Gemini implementation. The checkpoint includes its source, dependencies' manifests, Blender files and packaged assets. The earlier editorial and optical prototypes were used only as workspace history. Review evidence is in [the timestamped refinement folder](../artifacts/refinement-20261212-173445/).

- The hero retains the centered Gemini composition. Short-window and phone framing clear the camera hardware from the enquiry action. Work and scroll actions restore clear first-screen navigation. The original logo hash was rechecked.
- Canvas prioritizes the current frame plus its eight neighbours in each direction, caps each stage at four outstanding decodes and retains up to 20 decoded frames. Offscreen and hidden canvases skip painting. A viewport breakpoint change selects the corresponding frame set. The HTML poster stays available when needed. The diagnostics remain development-only and opt-in.
- The optical and notebook scroll tracks are shorter. The lens-to-notebook handoff retains more lighting and readable type. Services lands at Brand Strategy. Portfolio framing, source links, image fallback and the nine verified projects are retained. Founder biographies use a tighter text measure.
- The original 24 camera, 40 optical and 44 notebook frames remain in use. A denser rerender and changes to model geometry, palette or section architecture are outside this refinement. Rapid jumps can briefly display the closest decoded frame while the exact frame arrives.
- Direct Chromium checks verified exact requested frames and a working pause/resume control at 1440 × 900, 1280 × 650 and 390 × 844. Camera frame 15 advances to exploded-lens frame 43 or 44 and returns to camera frame 13 or 14. The notebook reached frames 39 or 40. See the [playback evidence](../artifacts/refinement-20261212-173445/playback-verification.json).

### Changed source

- `src/App.tsx`
- `src/components/CinemaHero.tsx`, `Chapters.tsx`, `SequenceStage.tsx`, `useStudioMotion.ts`
- `src/styles/studio.css`, `chapters.css`
- `tests/e2e/playback.spec.ts`, `site.spec.ts`
- This status file

### Quality assessment

| Area | Score | Evidence |
| --- | ---: | --- |
| Creativity | 18/20 | The original linked camera, lens and notebook chapters remain visible in the recordings. Later service illustrations still have less dimensional motion. |
| Brand and business | 15/15 | HXM logo hash, original image links, source content checks and forced-demo enquiry. |
| Visual design | 14/15 | The before-and-after sets retain the dark composition and show clearer CTA hierarchy and uncropped phone framing. Short-screen spacing remains comparatively tight. |
| Animation | 17/20 | Requested and drawn frames matched at checked camera, exploded-lens and notebook positions in both directions. Distant frames still depend on decode availability. |
| Responsiveness | 9/10 | Nine browser projects plus the short-desktop capture. Device coverage is Chromium emulation. |
| Performance | 7/10 | Lab CLS stayed at 0. Frame pacing varied between runs. LCP remains above the 2.5-second target. |
| User experience | 9/10 | Service and work anchors, gallery links, menu, focus, pause and reduced-motion states were exercised. The motion control sits in the footer. |
| Total | 89/100 | Below the 90-point review target. |

### Lab performance

Three cold-cache Chromium runs per build at 390 × 844, DPR 1, 4× CPU slowdown, 1.6 Mbps down and 150 ms RTT. The original median LCP was 3.396 s and the final measured median was 2.524 s. CLS was 0 in both. Nine sequence images were requested during each optimized first-screen profile, compared with 72–83 in the baseline. Measured p95 frame intervals were 33.3 ms at baseline, 16.8 ms in the first optimized run and 33.4 ms in the final run. The last two runs overlapped localhost QA activity. This is synthetic evidence and does not establish sustained 60 FPS or field Core Web Vitals.

[Baseline lab data](../artifacts/refinement-20261212-173445/before-performance.json) · [First refined lab data](../artifacts/refinement-20261212-173445/after-performance.json) · [Final lab data](../artifacts/refinement-20261212-173445/final-performance.json)

### Final verification

The final TypeScript and production build passed, as did all eight enquiry tests. The nine-viewport suite reported 38 passes, 29 expected viewport skips and five timing-sensitive failures. Every failed case passed on an isolated rerun after frame-readiness checks and stale-request cancellation were added. The final desktop and mobile scrolling recordings and matched phase stills are in the refinement folder. Browser QA exercised the local forced-demo API.

[Full browser run](../artifacts/refinement-20261212-173445/final-browser-results.txt) · [Desktop playback and navigation retest](../artifacts/refinement-20261212-173445/playback-retest.txt) · [Phone and short-desktop frame retest](../artifacts/refinement-20261212-173445/frame-retest.txt) · [Viewport retest](../artifacts/refinement-20261212-173445/viewport-retest.txt)
