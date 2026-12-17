# Siphon Funnel Builder | Rev A-04 QA Record

Date: 2026-12-17
Disposition: Development smoke test passed. Not authorized or qualified for production deployment.

## Environment
- Shopify organization: Modern Yoyos (77450221)
- Registered app: Siphon Funnel Builder (461604945921)
- Active version: rev-a-04 (1301149483009)
- Target: Siphon Funnel Builder Dev, siphon-funnel-builder-dev.myshopify.com
- Admin: https://admin.shopify.com/store/siphon-funnel-builder-dev/apps/siphon-funnel-builder
- Version: https://dev.shopify.com/dashboard/77450221/apps/461604945921/versions/1301149483009

## Actual in-store smoke test

| Test | Observed result | Disposition |
| --- | --- | --- |
| Release | rev-a-04 active in Dev Dashboard | Pass |
| Install | Siphon added to Apps in development-store Admin | Pass |
| Connection | Connected; 15 active demo products loaded | Pass |
| New funnel | Siphon QA - Rev A-04 created, two stages | Pass |
| Edit sections | Headline edited; third section added; mobile preview selected | Pass |
| Save | Shopify confirmed revision 1; one saved funnel | Pass |
| Reload | Saved funnel, revision 1 and edited headline restored | Pass |
| Offer | Selected The Minimal Snowboard and Default Title variant; quantity 1 | Pass |
| Cart link | Development-domain cart URL generated using variant ID; not clicked | Pass for link generation only |
| Revision history | Shopify confirmed save as revision 2; revisions 1 and 2 displayed | Pass |
| Production change | No production store install, publishing, checkout/order or discount action | Not performed |

## Known limitations / next acceptance tests
- Native Admin preview is structural, not pixel-accurate. Reordering is through buttons, not drag-and-drop.
- Publishing to an unpublished development theme or page, storefront rendering, checkout behavior, actual A/B assignment and event analytics are not connected or verified.
- Restore, import, duplicate, unsupported product variants and cross-admin concurrency need additional in-store tests.
- Stale save detection is not atomic. Storefront publishing must have a separate explicit review and permission gate.
- App stores drafts in app-owned metaobjects. Installation includes standard owner contact data disclosure, but app source does not query owner contact data.
- Five bridge tests pass with mocked API responses; API queries and native component types validated separately.
- Prior prototype Rev A-02 remains a design reference. No public App Store distribution or live Modern Yoyos install.

## Release decision
Rev A-04 accepted as a development foundation. Continue with storefront rendering/publishing pathway and higher-fidelity UI before production review.
