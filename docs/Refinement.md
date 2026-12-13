# Sample 04 · Print and campaign direction

Ownership stays within this sample. Coordinator owns all changes. Independent visual review is read only.

Use the eight original concept assets and verified HXM work. Curate the actual stills as a dark exhibition with project dates and numbers. Shift scale on the lime impact poster. Give the typographic wall breathing room before the paired founder feature. Follow with an interactive planning surface and a coral closing poster. Native movement only, no pins. Keep all descriptions available in the static state.

## New artwork and generation prompt

Closing CTA only. Built-in ImageGen supplied a single illustrative megaphone cutout. The 960px and 520px square WebP files retain transparency. The cutout stays stationary. Conceptual illustration subject to the same account terms and pre-publication review as the existing originals. No third-party stock or logo licence. Remaining graphics are original inline SVG or CSS.

Transparent cutout for analog advertising collage. A single unbranded vintage handheld megaphone held up high by one anatomically realistic adult hand gripping the handle, bare forearm extending down off the BOTTOM RIGHT of the image. Side-on with circular bell visible in three-quarter view pointing towards UPPER LEFT. Slight foreshortening. Original isolated photographic element, like a 1960s newspaper clipping printed in gritty black ink and ivory on uncoated stock, strong high contrast photocopied halftone dots in the shadows. The megaphone is light cream with a thick black rim, black handle, dark halftone shadow in the cone. Monochrome black and cream ONLY. Jagged thin white torn paper silhouette outline hugging the object. Whole horn and grip visible inside frame, meaningful arm length below. No words, no lettering, no logos, no rays, no background, no human face. Square composition, actual alpha transparency.

 
## Typography and composition

[Browser specimens](../output/refinement/specimens.png) compare Bricolage Grotesque, Syne and Space Grotesk. Syne took too much horizontal room in the original hero. Space Grotesk gave less separation from Inter. Bricolage keeps the three-line composition, with width and weight changes for emphasis. Inter carries the body copy and Caveat remains on handwritten notes. One 131,548-byte variable WOFF2 is served locally under the SIL Open Font License. The enquiry page shares this hierarchy.

The exhibition gives the nine vertical stills different positions and scales while preserving their 9∶16 ratio. The impact poster leads with a single figure. The ruled brand wall slows the pace before the founders. Fixed matching portrait frames and shifted crops keep faces naturally proportioned. The working board uses a single desktop selection and independently expandable mobile illustrations, so opening a later stage leaves the earlier content in place. All four descriptions remain visible. The coral closing poster leads directly into the contact links.

## Verification

[Compare eight sections at three sizes](../output/refinement/review.html) or recover the [source checkpoint](../output/refinement/checkpoint.tar). Byte comparisons against that archive confirmed the eight original artworks, founder photos, business data, enquiry contracts and handler, hero and services components were unchanged. The logo digest is in the [browser report](../output/playwright/checks/report.json). All changes stayed within Sample 04. Only demo delivery was exercised.

The [production build](../output/refinement/final-build.txt), [eight enquiry tests](../output/refinement/unit.txt), 24 layouts and four browser journeys passed. Ten automated axe scans found no violations. [Additional checks](../output/refinement/extra.json) covered widths from 320 to 1920px, keyboard access to the four stages, thumbnail loading, and page overflow. Desktop and mobile checks reached both ends of the exhibition. Visual corrections included founder framing, line breaks, number spacing and clearance around the process illustrations.

## Production performance

[First run](../output/refinement/initial-perf.json) and [repeat](../output/refinement/performance.json) used Chromium 160 with cache disabled on the local production preview. Mobile used 4× CPU slowdown, 100 ms latency, 4 Mbps down and 1 Mbps up. The click column shows the longest reported event for the hero work link. The scroll test sampled animation frames over a nominal six seconds.

| Profile | FCP | LCP | CLS | Click | Longest frame gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 first | 1.240 s | 1.716 s | 0.0055 | 384 ms | 2.33 s |
| 1440 × 900 repeat | 4.544 s | 5.116 s | 0.0058 | 152 ms | 2.27 s |
| 390 × 844 first | 2.496 s | 2.496 s | 0.0061 | 104 ms | 4.38 s |
| 390 × 844 repeat | 3.184 s | 3.184 s | 0.0062 | 208 ms | 5.22 s |

WhatsApp drift measured zero in all runs. Both LCP pairs were slower than the previous repeat measurements. Results varied widely, and the mobile LCP candidate was a section when sampled. The [earlier control](QA.md) also showed intermittent pauses. The cause of the current gaps remains open. These local observations do not establish field performance, screen reader compatibility or smoothness on physical devices.

The gallery includes fresh recordings from the production build. FFmpeg removes duplicate frames and adjusts pacing in the MP4 copies. The [desktop](../output/refinement/desktop-scroll.webm) and [mobile](../output/refinement/mobile-scroll.webm) WebM captures retain the recorded timing.
