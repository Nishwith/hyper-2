# Review artifacts

The smoke suite saves full-page and main-region captures in `screenshots/<device>/<viewport>/` and writes accessibility and lab timing evidence by viewport. Playwright's raw results, traces and videos stay in `test-results/`.

To keep opening video for a successful run, use `npm run test:record`. The recording configuration selects the opening-capable capture test and stores videos in `animation-recordings/`. Once the opening exists, add stage assertions and timestamped frames to that test using storyboard checkpoints.

Visual regression fixtures go in `tests/visual/` once there is an approved render. Use `expect(page).toHaveScreenshot(...)` with explicit stable states. Set `HXM_VISUAL_BASELINES=1` to include them. Preserve approved baselines under this sample's `artifacts/baselines/` through the team's reviewed artifact workflow. The shell creates no creative baseline.

Recordings, captures, baselines and generated reports are local by default. Place curated review evidence only in the matching sample.
