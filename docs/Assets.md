# Sources and usage

The [planning inventory](Direction.md) specifies the intended composition, purpose, dimensions and motion of each piece. [Renditions](renditions.json) lists actual pixel sizes, alpha and byte counts. [Asset hashes](assets.csv) identify the source PNGs and local portfolio copies.

## Client material

- The original HXM mark at public/assets/branding/hxm-mark.svg matches ../public/hxm-mark.svg. Only the container moves. Both public/assets/founders JPGs are unchanged HXM photographs. See [byte comparison](../output/playwright/provenance.json).
- The nine public/work JPG filenames correspond to codes in [portfolio.json](../shared/content/portfolio.json). Their sources are the thumbnail fields on the approved HXM domain. The destinations are the exact url fields. Local copies preserve pixels and avoid third-party requests on load. HXM-provided content is used within the client brief. No licence for reuse outside this project is implied.
- The source of the other business data is recorded in each packaged JSON dataset. No speculative claims, audience figures, brand logos or founder images were added.

## Illustration and typography

| Original | Role |
|---|---|
| operator.png | Alpha cutout of the cinematographer. Independent from the green sheet and film perforations. |
| boards.png | Four storyboard panels, also used in the brief. |
| muse.png | Vermilion fashion print. The poster, swatch strip and type sheet are separate HTML layers. |
| sprint.png | Running campaign still and film strip. A single frame, with no simulated media controls. |
| [identity.png](../originals/identity.png) | Brand Strategy. Geometric studies, painted stock, textiles and an embossed unbranded box. Text-free SVG studies occupy the two existing printed overlays. |
| clay.png | Brand Storytelling. Split the unmodified 1536 × 1024 source at x = 768 before resizing. Run `node qa/assets.mjs --pottery` to export separate clay-portrait and clay-hands WebPs at 768 × 1024 and 540 × 720. |
| profile.png | Conceptual album portrait with separate display lettering. |
| [sound.png](../originals/sound.png) | Social Media Strategy. A listening portrait, product still and waveform detail from one unbranded headphone campaign. Three separate crops retain the vertical, square and wide frames. |
| [reach.png](../originals/reach.png) | Digital Growth. One whale photograph travels through a rooftop billboard, street display, tram wrap, station banner and phone. Six distinct crops occupy the original animated circles. |

The nine studies listed above in [originals](../originals) were made using the built-in ImageGen tool. The exact prompts are in [prompts.json](prompts.json). Sharp resizes and encodes two delivery sizes and generates the grain tile. The ink stroke, geometric studies, distribution paths, typography and overlays are original code and SVG work. Generated studies are illustrative, separate from Latest Drops. HXM publication is the intended use, subject to the applicable generation account terms. No external stock licence was purchased. No exclusive rights, brand clearance or model releases are asserted. Check the conceptual naming and likenesses before any commercial release.

Inter variable comes from the existing HXM package, [Inter](https://github.com/rsms/inter). [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) comes from @fontsource-variable/bricolage-grotesque 5.3.2, Latin standard WOFF2 with width, weight and optical-size axes. [Caveat](https://github.com/googlefonts/caveat) Semibold is also from Fontsource. All three are under SIL OFL 1.1, with commercial embedding permitted. Licence texts are in public/fonts. The WhatsApp glyph is Bootstrap Icons from Sample 03, with the MIT notice in public/whatsapp-LICENSE.txt.

## Replacing work

For a real project, add its verified record in shared/content/portfolio.json and the matching code.jpg under public/work. Set its crop in src/Exhibition.tsx if needed. The rail and destinations read the manifest. Replace individual conceptual compositions in src/Services.tsx independently. Keep the concept label accurate when adding client work.


The [closing cutout](../originals/megaphone.png) was generated separately. [Prompt and provenance](Refinement.md) accompany the original. Desktop and mobile WebP renditions in public/art are 960px and 520px square. The process section has its own [four original campaign illustrations](Process.md).

## Three service replacements

Built-in ImageGen created three independent masters. The full-resolution review covered 1448 × 1086, 1402 × 1122 and 1536 × 1024 pixels respectively. The new images and overlays contain no campaign text, client names or performance data. The existing Concept studies label applies to all three.

Run `node qa/assets.mjs --service-art` from the sample directory to regenerate only these panels. Sharp trims the panel seams and encodes quality 84 WebPs. Each of the ten views has a second rendition at 55% width for screens up to 720px. [Desktop and mobile captures](../output/service-art/review.html) · [Geometry and loading checks](../output/service-art/checks.json) · [Motion samples](../output/service-art/motion.json).
