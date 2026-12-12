# Beyond the Frame — private editorial review

Review Sample 02 at http://127.0.0.1:5175. The opening pairs HXM's original mark with three prints from its published portfolio. The crew photograph introduces the agency, followed by all nine projects, six services, the published statistics and brand names, founder portraits, process and enquiry. The revised homepage removes the equipment illustrations and long pinned optical sequence.

## Photo sources

The client supplied nine thumbnail URLs for private review. Each image loads directly from its HXM-hosted URL. The [portfolio dataset](../shared/content/portfolio.json) maps each identifier to its original title, post URL, date, media type, thumbnail URL and dimensions. The application uses that mapping for the hero prints, project archive and service spreads. CSS crops selected images with object-fit while preserving proportions. The image host must be reachable to view the photographs. Public redistribution and downloadable video clearance remain separate.

| Instagram ID | Original title | Photo aspect |
| --- | --- | --- |
| DfrPzpxyyzU | SUV showcase | 360 × 640 |
| DfM3ZUvyz5M | Behind the wheel | 360 × 640 |
| De4YcWWy-nL | Red-carpet car event | 360 × 640 |
| Deq4kJ4SIYj | Off-road shoot | 360 × 640 |
| Deo2n_HEooo | The crew on location | 640 × 427 |
| DeoQf9RyFfk | Mud & machine | 360 × 640 |
| DeEFyBRE3WU | The unveil | 481 × 640 |
| DdDiY-CSq3- | Wait for the reveal | 361 × 640 |
| Dc8zJBGTnY3 | Showroom film · collab with Akhil Shaik | 360 × 640 |

## Render review

The previous layout repeated equipment diagrams through services and process and gave the portfolio only text frames. The new direction uses warm editorial paper, black type, a violet italic accent, dark photographic spreads and real captions. The phone composition moves the photographs under the introduction. The first review at 1440 × 900 and 390 × 844 led to a three-line headline, an earlier image request for the first project and shorter section spacing. The original imagery is thumbnail-resolution, so larger crops retain visible softness.

See the [visual evidence](../artifacts/editorial/) for the source contact sheet, before view, hero, portfolio, remaining chapters and enquiry page. Browser results are recorded in [the test output](../artifacts/editorial/browser-results.txt). The enquiry adapter runs in forced demo mode.

TypeScript, the production build and eight enquiry tests passed. The nine-viewport browser run found a missing footer motion control at 360px. After correction, the navigation and motion check passed at every configured size. Desktop and phone recording tests passed. See the [navigation retest](../artifacts/editorial/navigation-retest.txt) and [desktop recording](../artifacts/editorial/scroll-1440x900.webm).
