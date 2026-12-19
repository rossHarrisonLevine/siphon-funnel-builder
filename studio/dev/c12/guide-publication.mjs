import {guidePath, guidePreviewStore, stageGuidePreview} from './native-guide-preview.mjs';

const templateSuffix = 'siphon-guide-dev';
const guideHandle = guidePath.split('/').at(-1);
const releaseKey = 'siphon_guide_release';
const devThemeId = '197525274946';
export const guideStorefrontUrl = `https://${guidePreviewStore}${guidePath}`;
export const guideThemeStartUrl = `https://${guidePreviewStore}/?preview_theme_id=${devThemeId}`;
export const guideThemeEditorUrl = `https://admin.shopify.com/store/siphon-funnel-builder-dev/themes/${devThemeId}/editor?previewPath=${encodeURIComponent(guidePath)}`;
const pageFields = `
  id handle templateSuffix isPublished publishedAt updatedAt
  release: metafield(namespace: "$app", key: "${releaseKey}") { jsonValue compareDigest }
`;

export const guidePublicationAccessQuery = `query SiphonGuidePublicationAccess {
  shop { myshopifyDomain }
  currentAppInstallation {
    accessScopes { handle }
    staged: metafield(namespace: "siphon_preview", key: "guide") { jsonValue }
  }
}`;

export const guidePublicationPageQuery = `query SiphonGuidePublicationPage($search: String!, $definition: MetafieldDefinitionIdentifierInput!) {
  pages(first: 2, query: $search) { nodes { ${pageFields} } }
  metafieldDefinition(identifier: $definition) { type { name } access { admin storefront } }
}`;

export const guidePublicationMutation = `mutation SiphonGuidePublication($id: ID!, $page: PageUpdateInput!) {
  pageUpdate(id: $id, page: $page) {
    page { ${pageFields} }
    userErrors { message }
  }
}`;

/**
 * @param {(query: string, variables?: object) => Promise<any>} gql
 */
export async function readGuidePublication(gql) {
  const access = await gql(guidePublicationAccessQuery);
  if (access.shop?.myshopifyDomain !== guidePreviewStore) {
    throw Error('Guide publishing is restricted to Siphon Funnel Builder Dev.');
  }
  const scopes = access.currentAppInstallation?.accessScopes || [];
  if (!scopes.some(scope => scope.handle === 'write_online_store_pages' || scope.handle === 'write_content')) {
    throw Error('The dev app needs Shopify’s Online Store Page write permission (write_online_store_pages).');
  }
  const {pages, metafieldDefinition: definition} = await gql(guidePublicationPageQuery, {
    search: 'handle:' + guideHandle,
    definition: {ownerType: 'PAGE', namespace: '$app', key: releaseKey},
  });
  const matches = pages?.nodes?.filter(page => page.handle === guideHandle) || [];
  const [page] = matches;
  if (matches.length !== 1 || !page.id || page.templateSuffix !== templateSuffix) {
    throw Error('Assign the siphon-guide-dev template to the existing dev Guide Page before publishing.');
  }
  if (definition?.type?.name !== 'json' || definition.access?.admin !== 'MERCHANT_READ' ||
      definition.access.storefront !== 'NONE') {
    throw Error('The dev app needs its app-owned Page release metafield with merchant read-only access and Storefront API access disabled.');
  }
  if (!page.isPublished && page.publishedAt && Date.parse(page.publishedAt) > Date.now()) {
    throw Error('The dev Guide is scheduled in Shopify. Clear its schedule before publishing from Siphon.');
  }
  return {...page, staged: access.currentAppInstallation.staged?.jsonValue};
}

/** @param {any} value */
export function guideReleaseRevision(value) {
  return value?.path === guidePath && Number.isInteger(value.revision) && value.revision > 0 &&
    typeof value.html === 'string' && value.html.trim() ? value.revision : null;
}

function sameGuide(first, second) {
  return first?.path === second?.path && first?.revision === second?.revision && first?.html === second?.html;
}

async function readReviewedPage(gql, reviewedPage) {
  const current = await readGuidePublication(gql);
  if (current.id !== reviewedPage.id || current.updatedAt !== reviewedPage.updatedAt ||
      current.publishedAt !== reviewedPage.publishedAt || current.isPublished !== reviewedPage.isPublished ||
      current.release?.compareDigest !== reviewedPage.release?.compareDigest) {
    throw Error('The dev Guide Page changed in Shopify. Refresh its status and review again.');
  }
  return current;
}

/**
 * The pilot publishes an initially hidden Page. Rollback hides that same Page.
 * @param {(query: string, variables?: object) => Promise<any>} gql
 * @param {any} reviewedPage
 * @param {ReturnType<typeof import('./native-guide-preview.mjs').prepareSavedGuide>} [candidate]
 */
export async function changeGuidePublication(gql, reviewedPage, candidate) {
  const publish = Boolean(candidate);
  if (candidate && (!candidate.output.html || candidate.output.issues.length)) {
    throw Error('Resolve the saved Guide rendering issues before publishing.');
  }
  let current = await readReviewedPage(gql, reviewedPage);
  if (publish && current.isPublished) throw Error('Hide the current pilot publication before publishing another revision.');
  const snapshot = candidate && {path: guidePath, revision: candidate.revision, html: candidate.output.html};
  if (snapshot && !sameGuide(current.staged, snapshot)) {
    if (!sameGuide(current.staged, reviewedPage.staged)) {
      throw Error('The Guide preview changed in Shopify. Refresh its status and review again.');
    }
    await stageGuidePreview(gql, candidate);
    current = await readReviewedPage(gql, reviewedPage);
    if (!sameGuide(current.staged, snapshot)) {
      throw Error('Shopify did not preserve the reviewed Guide preview. Refresh its status before retrying.');
    }
  }
  if (!publish && (!current.isPublished || !guideReleaseRevision(current.release?.jsonValue))) {
    throw Error('There is no Siphon pilot publication to roll back.');
  }

  const page = candidate ? {isPublished: true, metafields: [{
    namespace: '$app', key: releaseKey, type: 'json', value: candidate.value,
  }]} : {isPublished: false};
  const {pageUpdate: result} = await gql(guidePublicationMutation, {id: current.id, page});
  if (result?.userErrors?.length) throw Error(result.userErrors.map(error => error.message).join(' '));
  const updated = result?.page;
  const release = updated?.release?.jsonValue;
  if (updated?.id !== current.id || updated.handle !== guideHandle ||
      updated.templateSuffix !== templateSuffix || updated.isPublished !== publish ||
      (candidate && (guideReleaseRevision(release) !== candidate.revision || release.html !== candidate.output.html))) {
    throw Error('Shopify did not confirm the requested Page state. Check the development Page in Shopify before retrying.');
  }
  return {...updated, staged: current.staged};
}
