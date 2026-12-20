import {compileStorefrontPage} from './storefront-render.mjs';
import {effectiveBrand} from './workspace.mjs';

export const guidePreviewStore = 'siphon-funnel-builder-dev.myshopify.com';
export const guidePath = '/pages/yoyo-pad-maintenance';

export const guidePreviewOwnerQuery = `query SiphonGuidePreviewOwner {
  shop { myshopifyDomain }
  currentAppInstallation {
    id
    metafield(namespace: "siphon_preview", key: "guide") { compareDigest }
  }
}`;

export const guidePreviewWriteMutation = `mutation SiphonGuidePreviewWrite($metafields: [MetafieldsSetInput!]!) {
  metafieldsSet(metafields: $metafields) {
    metafields { id }
    userErrors { message }
  }
}`;

/**
 * Capture the saved Guide and Brand Kit as a single review candidate.
 * @param {any} campaign
 * @param {any} workspace
 * @param {string} pageId
 */
export function prepareSavedGuide(campaign, workspace, pageId) {
  const page = campaign?.steps.find(step => step.id === pageId && step.path === guidePath);
  if (!page || !Number.isInteger(campaign.revision) || campaign.revision < 1) return null;

  const revision = campaign.revision;
  const output = compileStorefrontPage(page, effectiveBrand(workspace, campaign), workspace.assets, campaign, workspace.bundles);
  const value = JSON.stringify({revision, path: guidePath, html: output.html});
  if (new TextEncoder().encode(value).length > 128 * 1024) {
    output.issues.push('The Guide exceeds the Shopify preview storage limit.');
  }
  return {revision, output, value};
}

/**
 * Stage the exact reviewed artifact independently of editor data.
 * @param {(query: string, variables?: object) => Promise<any>} gql
 * @param {ReturnType<typeof prepareSavedGuide>} candidate
 */
export async function stageGuidePreview(gql, candidate) {
  if (!candidate) throw Error('Open a saved Yoyo Pad Maintenance Guide revision first.');
  const {revision, output, value} = candidate;
  if (!output.html || output.issues.length) throw Error(output.issues.join(' ') || 'The saved Guide has no storefront output.');

  const owner = await gql(guidePreviewOwnerQuery);
  const installation = owner.currentAppInstallation;
  if (owner.shop?.myshopifyDomain !== guidePreviewStore || !installation?.id) {
    throw Error('Native Guide staging is restricted to Siphon Funnel Builder Dev.');
  }

  const {metafieldsSet: result} = await gql(guidePreviewWriteMutation, {metafields: [{
    ownerId: installation.id, namespace: 'siphon_preview', key: 'guide', type: 'json', value,
    compareDigest: installation.metafield?.compareDigest ?? null,
  }]});
  if (result?.userErrors?.length || result?.metafields?.length !== 1) {
    throw Error(result?.userErrors?.map(error => error.message).join(' ') || 'Shopify did not return the staged preview.');
  }
  return revision;
}
