# Siphon Funnel Builder | Rev A-04

Registered Shopify app under the Modern Yoyos organization. Rev A-04 replaces the Shopify extension-only template's demo FAQ app with a Shopify-hosted App Home UI extension. The separate Rev A-02 browser prototype remains the higher-fidelity drag-and-drop design reference.

## Architecture
- Shopify App Home UI extension (`admin.app.home.render`, API 2026-10) with native Polaris components and Preact.
- Direct authenticated Shopify Admin GraphQL API connection. No custom backend, tokens embedded in source, or third-party subscription required for this development approach.
- Live catalog reads: active products, variants, availability, currency and primary shop domain. Pagination is bounded and a partial catalog is flagged.
- App-owned Shopify metaobject `$app:siphon_funnel`: name and JSON document containing one campaign and revision history. No customer data or production product writes.
- Saves are explicit. A preliminary revision comparison detects stale edits; this is **not an atomic compare-and-swap lock**, so concurrent writes in the brief interval between check and upsert remain a production-hardening concern.
- Only `read_products,read_metaobjects,write_metaobjects` scopes. Although the last two are metaobject access scopes, application code exclusively targets its own funnel type.
- No live store installation, page publishing, theme updates, customer data collection, discount changes, payments, or automated event tracking in this revision.

## Native editor
Create and duplicate funnels, order steps and reusable sections with move buttons, edit copy and evidence, select live products, show a structural desktop/mobile preview, assemble cart permalinks, record strategy and manual metrics, plan A/B tests, review blockers, save and restore revisions, and export draft JSON templates. Import one Rev A-02 campaign JSON export as a new draft; imported product/variant references are validated against the current shop during preflight. Preview is not pixel-identical to theme-rendered output. Native drag-and-drop and richer visual section styling remain future work.

## Local tests
`node --test tests/bridge.test.mjs`: mock authenticated API response tests (catalog pagination, writes and retrieval, scope boundaries, stale-write handling, Shopify errors, invalid identifiers).

Shopify API 2026-10 queries validated with the Shopify Toolkit schema validator. FeaturedImage is currently deprecated but valid; retained to avoid requesting additional scopes. Shopify SDK type checking and esbuild bundling passed. The Toolkit UI component validator lacked its packaged types index in this execution environment, so the native installed Shopify SDK's type definitions were used to check UI props instead.

## Development store and preview
The approved separate development store was created as Siphon Funnel Builder Dev on Basic test configuration with sample data. No live store was selected. A Shopify Cloudflare development tunnel timed out, and localhost mode could not install its certificate in the workspace. The approved Shopify-hosted deployment succeeded and Rev A-04 is active (version ID 1301149483009). The development store is siphon-funnel-builder-dev.myshopify.com. Installed on the approved development store only. Native App Home loaded 15 active products. Created Siphon QA - Rev A-04, edited its headline, added a third section, switched to mobile preview, and saved revision 1 to Shopify. Reloading Admin restored the saved funnel and edits. Added a sample product variant, verified a generated development-store cart permalink, and saved revision 2; revision history showed both records. No order was placed or storefront page published. Shopify's installation screen additionally described standard store-owner contact data access; the user separately approved installation, and the application does not query those details. See QA-REPORT-Rev-A-04.md. Do not install or distribute on production without further review and authorization.
