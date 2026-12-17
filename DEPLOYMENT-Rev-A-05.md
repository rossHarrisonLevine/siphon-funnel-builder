# Siphon Funnel Builder deployment

**Revision:** Rev A-05

**Scope:** Siphon Funnel Builder development app only

## What this does

The GitHub Actions workflow in `.github/workflows/deploy-dev.yml` builds and deploys the Shopify app configuration and UI extension when a maintainer manually runs it in GitHub Actions.

It is intentionally manual. A normal source-code push does not change the app installed in the development store.

The workflow runs:

1. `npm ci`
2. The five bridge regression tests
3. Shopify extension build
4. `shopify app deploy --allow-updates`

Shopify records the resulting app version in the Dev Dashboard and links it to the exact GitHub commit.

## One-time GitHub setup

1. Create or use a private GitHub repository named `siphon-funnel-builder`.
2. Upload this project to its `main` branch.
3. In GitHub, open **Settings > Environments** and create `siphon-development`.
4. Open that environment's **Environment secrets** and create a secret named `SHOPIFY_SERVICE_ACCOUNT_TOKEN`.
5. Paste the app-development-only Shopify service-account token into the secret value and save it.

Do not paste that token into a source file, a commit message, ChatGPT, or a ticket.

## Release a development version

1. Open **Actions > Deploy Siphon development app** in the private repository.
2. Select **Run workflow**.
3. Enter an internal release note such as `Rev A-05 Brand Kit and block library`.
4. Run it.
5. Review the app version in Shopify Dev Dashboard before using it in the development store.

## Safety boundary

This workflow deploys the application configuration and UI extension for the existing Siphon app. It does not publish a Modern Yoyos storefront theme, modify checkout, create discounts, change inventory, or touch a production store.

`--allow-updates` allows additions and updates. It intentionally does not permit deletion of Shopify app configuration or extensions.
