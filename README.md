# Creativity in Action · Sample 04

[Open the development site](http://127.0.0.1:4177/) · [Demo enquiry](http://127.0.0.1:4177/enquire/) · [Production preview](http://127.0.0.1:4277/)

From this directory use Node 22.12+ or Node 24, npm ci and npm run dev. Run npm run build for the independent dist bundle and npm run preview for production QA. Local Vite middleware mounts the unchanged demo handler at /api/enquiry. It receives an empty environment. No deployment, real messages or submissions are needed.

## Handoff

[Current refinement gallery](output/refinement/review.html) · [New QA and design notes](docs/Refinement.md) · [Source checkpoint](output/refinement/checkpoint.tar)

- [Direction, inventory and motion plan](docs/Direction.md)
- [Art sources, rights and update instructions](docs/Assets.md)
- [Original review and performance baseline](docs/QA.md)
- [Original screenshot and recording index](output/playwright/review.html)

## Changed files

All changes are limited to sample-04-creativity-in-action.

| Area | Contents |
|---|---|
| Application | index.html, src/main.tsx and main.css for navigation, route selection, frame and hero styles. Hero.tsx owns artwork and entrance. Services.tsx, services.css and motion.ts own the six studies. Exhibition.tsx owns the archive. Process.tsx and process.css own the interactive storyboard. Editorial.tsx and editorial.css cover the remaining sections. |
| Enquiry | EnquiryPage.tsx and brief.css adapt Sample 03's demo form, WhatsApp.tsx reuses its contact link. |
| Standalone data and infrastructure | shared, server, api and qa/enquiry.test.ts package the existing contracts and approved copy locally. Vite, TypeScript, ports and npm files keep the sample independent. |
| Media | originals stores source art. public holds fonts, art, HXM assets, portfolio JPGs and the WhatsApp icon. |
| Verification | qa scripts reproduce browser checks, captures, scroll recordings, motion, performance and asset encoding. output contains results. docs contains plans, prompts, checksums, dimensions and observations. |

## Rerunning checks

Run npm test. With the production preview running, run npm run test:browser, node qa/motion.mjs, node qa/capture.mjs, node qa/record.mjs and node qa/measure.mjs sequentially. Use Playwright Chromium and its bundled FFmpeg. The optional qa/look.mjs checks the development build. Run node qa/assets.mjs only when regenerating WebP delivery files from the nine core studies. Use node qa/assets.mjs --service-art for just the [three replacement service illustrations](docs/Assets.md). The review HTML lives outside the published bundle.

