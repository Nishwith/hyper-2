# Hyperdrive X Media

Static React, TypeScript and Vite site with GSAP motion. Use Node 22.12+ or 24 and npm from this directory.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install locked dependencies |
| `npm run dev` | Develop at http://127.0.0.1:4177/ |
| `npm run build` | Type-check and build the production site in `dist/` |
| `npm run preview` | Inspect that build at http://127.0.0.1:4277/ |
| `npm run build:preview` | Create a temporary build marked noindex. Rebuild for production before release. |

## Hosting

Publish only `dist/` at the site root. On Cloudflare Pages use this directory as the project root, the production build command above and output `dist`. For other hosts, serve directory indexes and apply the policies from `public/_headers`. Both `/` and `/enquire/` have their own HTML. Unknown paths should use the 404 page. No SPA rewrite, server function, environment variable or database is required.

The production URL in `shared/content/contact.json` feeds the footer, canonical URLs, social tags, robots and sitemap. Update metadata in `vite.config.ts`. Keep previews excluded from indexing and verify response headers before release.

## Enquiries

The formatted international `phone` in `shared/content/contact.json` supplies the call link and both WhatsApp flows via `src/contact.ts`. The approved digits are 917702531118. Edit the general greeting in that JSON and the detailed message in `src/projectMessage.ts`. Questions and validation are in `src/EnquiryPage.tsx` and `shared/enquiry.ts`.

Answers stay in page memory. Continuing opens a WhatsApp URL containing the answers, which can enter browser history. The visitor reviews and sends the message. For long messages or blocked redirects, use Copy enquiry. Confirm privacy wording and test the handoff on client devices before launch.

## Image replacements and rights

Replace files in `public/` using the existing filenames, dimensions and crops. Rebuild after changes.

- `assets/branding/hxm-mark.svg` is HXM’s original logo and favicon. Keep the artwork unchanged.
- HXM founder photos live in `assets/founders/`. HXM portfolio thumbnails use `work/<code>.jpg`. Source URLs and destinations are in `shared/content/founders.json` and `portfolio.json`.
- `art/` holds the hero, service and closing studies. Replace the full and `-small.webp` versions together. Keep the two pottery views separate. The social and distribution frames use separate crops. See `src/Hero.tsx`, `Services.tsx` and `Editorial.tsx`.
- `art/process/` uses 3:2 images at 540, 900 and 1536 pixels wide plus the four stacked previews in `proofs.webp`. Maintain their order in `src/Process.tsx`.

The concept artwork was made with OpenAI ImageGen for this site. Confirm publication rights for artwork and client material before launch. The local recovery copy retains source artwork and provenance. Inter, Bricolage Grotesque and Caveat have OFL notices under `public/fonts/`. Keep the Bootstrap Icons and React MIT notices in `public/`. GSAP and its React adapter use the [GSAP standard licence](https://gsap.com/standard-license/).
