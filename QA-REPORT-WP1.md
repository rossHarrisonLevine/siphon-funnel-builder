# HMY-SIP-SCP-001 Revision A · WP-1 acceptance

Baseline: Rev B-05, commit 6dedcd0. Candidate: Rev C-01. Tested December 17, 2026 in Siphon Funnel Builder Dev.

| Acceptance criterion | Embedded Shopify result |
| --- | --- |
| Three-column row with image, heading, text and button in each column; reorder rows and elements | Passed. Built the row in the authenticated development preview, selected a live Shopify product photo, reordered a row with the move controls, and dragged a text element to a different position on desktop. Verified the changed order and restored it. |
| Visible editor actions work or indicate unavailability | Passed the WP-1 control walkthrough. Selected containers and elements, opened all five inspector tabs, edited copy, moved, duplicated, deleted, opened and closed preview, switched canvas modes, restored a draft, and saved a revision. Source review covered branches outside this walkthrough. |
| iPhone-width controls remain reachable | Passed in the embedded editor at a 390 × 844 browser viewport. No horizontal document overflow and all tested inspector controls stayed within the iframe width. Verified destination controls, preview and return focus. The Shopify developer console reduced the available iframe height during the check. |
| Exact undo and redo for add, delete, move and copy edits | Passed embedded comparisons of the canvas node IDs, parents, order, editable text and selection, plus exact model snapshot comparisons. Undo restored the original order after the final pointer drag. |

Rev B-05 data migrated on explicit save. In the Shopify preview, removed the temporary QA page by restoring saved content, saved revision 4, and reloaded it with all three original pages. The browser draft was also tested separately across a refresh before restoring saved content. A live Shopify product photo rendered through the existing catalog connection.

The critic pass corrected delayed inline draft writes, canvas control replacement during inspector edits, and a redundant restore action. It also identified an unreliable drag in the authenticated iframe. The final pointer implementation captured the grab handle, exposed insertion slots after movement, accepted drops beside or onto a sibling, and passed the embedded reorder and undo check.

Regression checks: Shopify CLI 5.2.8 build, all nine Node tests, ESLint on changed JavaScript and model tests, TypeScript checkJs on the model, and isolated Chromium tests at 1440 and 390 px. The isolated test uses a Shopify API fixture.

Browser drafts use local storage. The Shopify revision comparison precedes the write and is not atomic across concurrent editors. The iPhone-width check used Chromium. Physical iPhone Safari and its device safe areas were not tested.

Recommended next package: WP-2, Brand Kit, asset library, and reusable blocks.
