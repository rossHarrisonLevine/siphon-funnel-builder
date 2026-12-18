# HMY-SIP-SCP-001 Revision A · WP-1 acceptance

Baseline: Rev B-05, commit 6dedcd0. Candidate: Rev C-01.

| Acceptance criterion | Candidate evidence | Authenticated Shopify |
| --- | --- | --- |
| Three-column row with image, heading, text and button in each column; reorder rows and elements | Passed at 1440 px and 390 px in Chromium with a fixture iframe. Reordered rows with move buttons, elements with native drag at desktop width and destination buttons at touch width. | Pending |
| Visible editor actions work or indicate unavailability | Selected the hierarchy and used the add, inspector, move, duplicate, delete, preview, draft and revision controls in the fixture. Reviewed every visible editor control in source. This was not an exhaustive browser exercise of every field and element type. | Pending |
| iPhone-width controls remain reachable | 390 × 844 Chromium touch fixture passed page overflow and control bounds checks. Inspector returns to the selected canvas node. Actual iPhone Safari safe areas require device verification. | Pending |
| Exact undo and redo for add, delete, move and copy edits | Passed exact serialized document comparisons in the fixture and exact document and selection comparisons in model tests. | Pending |

Other checks passed: the Shopify CLI 5.2.8 build, ESLint on the changed JavaScript and model tests, TypeScript checkJs on the model, and all nine Node regression tests. The fixture also verified inline draft reload, one revision save under the existing handle, and reload of the saved document. The Shopify calls in the fixture were mocked.

The critic pass found and corrected canvas control replacement during inspector commits, inline draft writes waiting for blur, and a redundant restore action when no saved content had changed. Browser drafts are local to a browser and store. The Shopify revision comparison precedes the write and is not atomic across concurrent editors.

Rev B-05 was observed in the Shopify development store. Rev C-01 has not replaced it. The CLI reported that Shopify authorization was required for a development preview. The IMS requires the candidate to pass embedded development store tests before release.

Recommended next package after WP-1 acceptance: WP-2, Brand Kit, asset library, and reusable blocks.
