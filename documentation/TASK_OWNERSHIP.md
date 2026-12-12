# Task ownership

| Responsibility | Owner and write scope |
| --- | --- |
| Preproduction and implementation | Codex 02, only this sample's documentation, src, public assets, and approved local dependency files |
| Original, shared content, schema, generated runtime and repository configuration | Coordinator |
| Visual criticism | Read-only reviewer, attach findings through the coordinator |
| QA and evidence | Assigned QA role, only this sample's tests, QA report and artifacts |
| Release decision | User and coordinator |

Change status in your handoff. List edited paths and required coordinator decisions. Serialize ownership changes before parallel edits. The initial phase starts with content and asset verification, followed by concept, moodboard, storyboard and design system. Design artifacts remain PENDING until review.

## Production assignments
- Coordinator owns src/App.tsx, main integration, src/components, src/styles, index.html, sample-local typography assets, integration documentation, preproduction layout studies and the initial browser gate.
- Optical art director owns scripts/optics, public/assets/cinematic, artifacts/moodboards, artifacts/storyboards, documentation/CREATIVE_BRIEF.md, ART_DIRECTION.md, MOODBOARD.md, CINEMATIC_SHOT_LIST.md, ANIMATION_STORYBOARD.md, ANIMATION_TIMELINE.md, MEDIA_INVENTORY.md and MEDIA_OPTIMIZATION.md.
- Enquiry engineer owns src/pages and src/enquiry-styles only. Implementation starts after the hero gate.
- QA engineer owns tests, artifacts (except moodboards, storyboards and hero-gate), playwright sample configs if necessary, and documentation/QA_REPORT.md. Independent visual critic has read-only scope.
- After the hero gate the optical art director may be reassigned to src/sections. Coordinator integrates and serializes all transfers.
