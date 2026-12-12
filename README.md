# The Cinematic Studio

This directory holds an independently runnable development shell.

```sh
npm ci
npm run dev
npm run check
npm run build
npm test
npm run preview
npm run test:browser
```

Development uses http://127.0.0.1:5175. Preview uses http://127.0.0.1:4175. Ports are strict. If Chromium is missing, run `npx playwright install chromium`. The browser suite starts and stops its own dev server. Close another dev server on that port before running the suite.

The shell exposes `/`, `/enquire/` and the always-demo `/api/enquiry` endpoint. See [browser evidence](artifacts/README.md) for capture and recording commands. See [sample instructions](AGENTS.md), [master specification](../03_THE_CINEMATIC_STUDIO.md) and [architecture](../documentation/planning/PROJECT_ARCHITECTURE.md) before implementation. The coordinator owns the generated files delivered by `scripts/sync-sample-shared.mjs` at repository root.
