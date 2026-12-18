# Changelog

## Rev C-03 | WP-2 development candidate | 2026-12-18

- Added a shop workspace Brand Kit with funnel and element overrides. Preserved prior custom brand values as funnel overrides.
- Added a searchable workspace image library with folders, uploads, alt text, and Shopify catalog photos.
- Added HMY section presets, independent reusable blocks and Universal blocks that update linked uses.
- HMY-SIP-SCP-001 Revision A status: WP-2 acceptance verified in the authenticated Shopify development preview on desktop and at iPhone width. Permanent release remains on Rev C-02.

## Rev C-02 | Canvas controls review | 2026-12-17

- Removed persistent canvas labels. Structure colors and controls appear on hover or keyboard focus, with selection controls for touch.
- Added a compact Page sections list from the first text in each section. Sections can move in the list by dragging or on the canvas with the arrow menu.
- Added node-local CSS declarations in the Code panel, with validation and undo support.
- Passed local Chromium checks at 1440 and 390 px. In the Shopify development preview, verified the canvas at rest, named section dragging and undo, the section arrow menu, custom CSS, and iPhone-width controls. Preview changes were undone and no Shopify revision was saved.

## Rev C-01 | WP-1 development release | 2026-12-17

- Added the hierarchical Studio editor, inspector, inline editing, drag and accessible move controls, undo and redo, local drafts, and explicit Shopify revisions.
- Prepared migration from Rev B-05 using the existing Shopify record handle. Migration takes effect after an explicit revision save and retains existing funnel IDs, pages, connections, content, and revision history.
- HMY-SIP-SCP-001 Revision A status: WP-1 passed authenticated desktop and iPhone-width acceptance on the development store. Shopify revision 4 was saved and reloaded with the original funnel pages. WP-2 is the next work package.

## Rev A-04 | 2026-12-17
- Replaced demo FAQ App Home and removed demo tool extension and product write permission.
- Added Shopify catalog and app-owned funnel persistence, native editor and campaign controls.
- Added unit and bridge tests. Approved separate development store created.
- Released Rev A-04 on the registered Shopify app after development networking failed. Installed only on the development store; passed native catalog, editor, save/reload, cart-link and revision-history smoke tests.
- Production installation and publishing remain unapproved.

## Rev A-03 | 2026-12-17
Registered Siphon Funnel Builder app and official extension-only Shopify scaffold.

## Rev A-02 | 2026-12-17
Private web prototype, core campaign model, native theme export and product snapshot.
