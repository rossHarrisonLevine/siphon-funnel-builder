# HMY-SIP-SCP-001 Revision A · WP-2 acceptance

Baseline: Rev C-02, commit 3028e78. Candidate: Rev C-03. Tested in the authenticated Siphon Funnel Builder Dev preview.

| Acceptance criterion | Desktop Shopify preview | Shopify preview at 390 px |
| --- | --- | --- |
| Workspace action red reaches inherited buttons across pages | All three existing pages rendered the edited workspace red after reverting the legacy funnel accent override in the QA draft. | A second workspace color update reached the two inherited buttons. |
| Local button color stays local | One sales-page button changed to green; the guide retained its workspace color. | The green override stayed green through the second workspace color update. |
| One edit updates three linked Universal Footer uses | Saved the Simple footer section as a Universal block, inserted it on the other two pages, and verified the new heading on all three pages. | Changed the heading again and verified it on all three pages. |
| Upload, find, set alt text, and place an image | Uploaded a generated PNG into a test folder, found it by alt text, placed it in an Image element and verified rendering. Reload recovered the workspace draft. Also verified a Shopify catalog image rendered from cdn.shopify.com. | Found the uploaded image by alt text and selected it. The asset panel and controls fit without horizontal overflow. The local 390 px Chromium suite also ran the upload itself. |

The separate critique caught stale asset search data after an alt-text edit and the need to retain the draft after a partial workspace/funnel save. The final candidate refreshes the search index after the field commit and updates the draft's workspace revision stamp if the workspace save succeeds but the funnel save fails. The image importer checks file signatures before re-encoding PNG, JPEG and WebP files.

Regression checks: Shopify CLI build, 14 Node tests, ESLint, TypeScript checkJs on both models, the WP2 Chromium fixture at 1440 and 390 px, and the existing canvas fixture. The WP2 fixture tests the full workspace and funnel save/reload using mocked Shopify responses. The authenticated preview verified the existing Shopify funnel and catalog, draft editing and browser draft recovery. QA changes were restored to saved revision 4 without saving a test Shopify revision.

Known limits: Chromium iPhone-width verification does not cover physical iPhone Safari. The app-owned workspace record is capped at approximately 900 KB, including resized image data. Uploads are stored in the Siphon workspace rather than in Shopify Files. LCT IptEX uses the app fallback until licensed font files or an approved source are supplied. Workspace and funnel writes are separate and the revision check is not atomic across concurrent editors.
