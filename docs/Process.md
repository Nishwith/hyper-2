# From brief to breakthrough.

The process section tells one fictional story about a grapefruit drink. “Stay Cool” is the invented campaign line. No client relationship or campaign result is implied. The four titles and descriptions come from the unchanged [process inventory](../shared/content/process.json).

## Artwork

Built-in ImageGen produced four 1536 × 1024 landscape images. The studio shot was generated first. That shot provided the reference for the slim orange can, pale circle, grapefruit and cobalt palette in the other three scenes. [Final prompts](process-prompts.json) and original artwork are included for review.

| Stage | Original | Role |
| --- | --- | --- |
| Discover | [Desk](../originals/process/discover.png) | The audience question, poolside photos and prototype introduce a summer setting. |
| Concept | [Pinboard](../originals/process/concept.png) | The pool, a dive, cut paper, type studies and the cobalt poster establish a direction. |
| Create | [Studio](../originals/process/create.png) | A monitor shows the frame as a crew photographs the chilled drink on ice. |
| Launch & grow | [Street](../originals/process/launch.png) | The same photograph and lettering appear across outdoor and mobile formats. |

[Responsive WebPs](../public/art/process/) retain the 3∶2 composition at 540, 900 and 1536 pixels wide. The 900px set totals 454,734 bytes. A 24,208-byte sheet supplies low-resolution previews. Native lazy loading switches to eager loading for the entire sequence as it approaches. The previous photograph remains visible during a delayed response.

## Motion and verification

The desktop layout uses one scrubbed ScrollTrigger timeline and two viewport heights of additional native travel. Four equal ranges use short reversible wipes. The title buttons target the middle of each range. Desktop pinning requires at least 1024 × 700 CSS pixels, a width-to-height ratio of at most 2 and no reduced-motion preference. Other widths use a two-column layout down to 768px and a single column below it. Reduced motion shows every stage in document flow.

[Review gallery](../output/process/review.html) · [Section checks](../output/process/report.json) · [Wheel samples](../output/process/campaign-wheel.json) · [Site checks](../output/playwright/checks/report.json)

The first 1024px review exposed tight spacing between descriptions and rules. The final compact view gives the longer descriptions more height. The artwork height cap also leaves room above WhatsApp on wide, short displays. A live reduced-motion switch exposed an error while GSAP recreated earlier completed animations. The process component now uses GSAP’s recorded scroll restoration during that refresh. Repeated toggles restored the original position and one desktop spacer.

Playwright Chromium covered direct navigation, rapid wheel travel in both directions, click and keyboard selection, a delayed Concept image, switching reduced motion while the page is open, resizing, phone touch emulation, overflow, fixed contact placement and axe. The gallery hides the contact dock only for static full-section screenshots. The MP4 skips 1.25 seconds of browser startup and retains the original scrolling speed. The WebM is untrimmed. Physical devices and other browser engines remain unverified.


