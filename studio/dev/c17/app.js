import {childKey, childKind, column, copy as clone, duplicate as duplicateNode, element, history, id as uid,
  firstSectionText, locate, migrate, migrateSection, move, nodeCss, row, schema, section as blankSection} from './editor-model.mjs?rev=c14';
import {esc, inspector, renderNode, sectionList, selectionPath} from './editor-view.mjs?rev=c17';
import {effectiveBrand, encodeImage, hydrateBlocks, instantiate, linkedRoot, migrateBrand,
  propagateBlocks, safeImage, sourceTree, walk, workspaceBytes, workspaceDefault, workspaceLimit} from './workspace.mjs?rev=c05';
import {assetPanel, brandPanel, bundlePanel, libraryPanel} from './workspace-view.mjs?rev=c14';

import {availablePath, insertOnRoute, migrateFlow, offerTypes, pageTypes, routeError, routesAfterPageRemoval, triggersFor} from './funnel-map.mjs?rev=c14';
import {guidePreviewStore, prepareSavedGuide, stageGuidePreview} from './native-guide-preview.mjs?rev=c14';
import {changeGuidePublication, guideCandidateSnapshot, guideReleaseRevision, guideStorefrontUrl, guideThemeEditorUrl,
  guideThemeStartUrl, readGuidePublication, restorePreviousGuide, sameGuide} from './guide-publication.mjs?rev=c13';
import {compileStorefrontPage, privatePreviewDocument, storefrontPreviewDocument} from './storefront-render.mjs';
import {eventOptions, renderFunnelMap} from './funnel-map-view.mjs?rev=c14';
import {columnShares, resizePair, sides} from './node-style.mjs';
import {selectedResources} from './catalog.mjs';
import {actionElements, routeDestination, sectionAnchor} from './element-actions.mjs';
import {createFunnel, duplicateFunnel, funnelRecipes, parseFunnelRecord, recordPayload} from './funnels.mjs';

const API='shopify:admin/api/2026-10/graphql.json';
const app=document.querySelector('#app');

const slug=x=>String(x||'funnel').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')||'funnel';
const section=(type,values={})=>({id:uid(),type,heading:'',body:'',button:'',url:'',items:[],products:[],image:'',...values});
const templates = [
  ['hero', 'Centered hero', 'Headline and one action', {heading: 'Make a better first impression', body: 'Tell people what they can accomplish with your offer.', button: 'Learn more', url: '/collections/all'}],
  ['hero', 'Offer hero', 'Lead with a product or offer', {heading: 'Make everyday work easier', body: 'Explain the main benefit of this offer.', button: 'Shop now', url: '/collections/all'}],
  ['split-hero', 'Two-column hero', 'Headline and image side by side', {heading: 'Show what makes it different', body: 'Describe the offer alongside a product image.', button: 'Explore products', url: '/collections/all'}],
  ['benefits', 'Three benefits', 'Three reasons to choose this offer', {heading: 'Why it works', items: [['Simple to start', 'Explain what makes setup easy.'], ['Built to last', 'Describe the practical value.'], ['Helpful support', 'Explain how customers get help.']]}],
  ['products', 'Product grid', 'Display a group of products', {heading: 'Explore the collection'}],
  ['testimonial', 'Customer testimonial', 'A featured customer quote', {heading: 'Customer name', body: 'Add a customer quote and its attribution.'}],
  ['faq', 'FAQ', 'Answer common questions', {heading: 'Frequently asked questions', items: [['How does it work?', 'Describe the first steps.'], ['What is included?', 'List what buyers receive.']]}],
  ['image', 'Image and copy', 'Pair an image with a specific message', {heading: 'Show the details', body: 'Describe what the customer should notice.'}],
  ['cta', 'Closing CTA', 'A final action with supporting copy', {heading: 'Ready to get started?', body: 'Summarize the next step.', button: 'Shop now', url: '/collections/all'}],
  ['header', 'Minimal header', 'Brand and one navigation link', {heading: 'Your brand', button: 'Shop', url: '/collections/all'}],
  ['header', 'Brand header', 'Simple brand name', {heading: 'Your brand'}],
  ['footer', 'Simple footer', 'Brand and support line', {heading: 'Your brand', body: 'Add support information.'}],
  ['footer', 'Brand footer', 'Compact brand signature', {heading: 'Your brand'}],
  ['text', 'Guarantee', 'Explain eligibility and guarantee terms', {heading: 'Our guarantee', body: 'Add your policy and eligibility terms.'}],
  ['benefits', 'Comparison', 'Compare options side by side', {heading: 'Compare your options', items: [['Option A', 'Describe when this option fits.'], ['Option B', 'Describe when this option fits.']]}],
  ['text', 'Problem and solution', 'Introduce a customer problem and your approach', {heading: 'Start with the problem', body: 'Explain what is difficult today, then show how your offer helps.'}],
  ['offer', 'Product offer', 'Feature one product and action', {heading: 'Discover the offer', body: 'Explain what the buyer receives.', button: 'Shop now', url: '/collections/all'}],
  ['benefits', 'How it works', 'Explain the process in three steps', {heading: 'How it works', items: [['Start', 'Explain the first step.'], ['Choose', 'Explain the options.'], ['Finish', 'Describe the outcome.']]}],
  ['benefits', 'Social proof', 'Show evidence customers can verify', {heading: 'Why customers choose us', items: [['Customer story', 'Add the source and describe the result.']]}],
  ['cta', 'CTA banner', 'An action between sections', {heading: 'Take the next step', button: 'Browse products', url: '/collections/all'}],
].map(([type, name, description, values]) => ({id: name.toLowerCase().replaceAll(' ', '-'), type, name, description, values}));

async function gql(query,variables={}){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables})});if(!r.ok)throw Error('Shopify connection failed ('+r.status+').');const j=await r.json();if(j.errors?.length)throw Error(j.errors.map(x=>x.message).join('; '));return j.data}


function rail() {
  return `<aside class="page-rail">
    <div class="wp-pages">
      <div class="rail-title"><span>FUNNEL PAGES</span><button data-action="new-page" class="round" aria-label="Add funnel page">+</button></div>
      ${state.campaign.steps.map((p, i) => `<button class="page-card ${i === state.selectedPage ? 'active' : ''}" data-action="page" data-index="${i}">
        <i>${i + 1}</i><span><strong>${esc(p.name)}</strong><small>${esc(p.type)}</small></span></button>`).join('')}
      <button data-action="new-page" class="add-page">+ Add funnel page</button>
    </div>${sectionList(page(), state)}</aside>`;
}


const state = {
  campaign: null, catalog: [], selectedPage: 0, selection: '', view: 'build',
  device: 'desktop', storefrontDevice: 'desktop', drawer: null, tab: 'Content', preview: false, previewPageId: '', moving: '',
  storefrontSource: 'draft', guideReview: null, guideBusy: false,
  editingRoute: -1, pageOperation: null, status: 'Loading Siphon…', connected: false,
  saving: false, handle: '', base: '',
  workspace: workspaceDefault(), workspaceStamp: null,
  records: new Map(), archiveHandle: '', managerStatus: '',
  inspectorOpen: false, activeBundle: '', libraryTab: 'Elements', brandScope: 'workspace', assetFolder: '', assetSearch: '', uploading: false,

};
let changes = history();
const page = () => state.campaign.steps[state.selectedPage];
const context = () => ({...state, page: page(), brand: effectiveBrand(state.workspace, state.campaign)});
const shop = new URLSearchParams(location.search).get('shop');
const legacyDraftKey = 'siphon-studio-draft:' + (shop || 'standalone');
const activeFunnelKey = legacyDraftKey + ':active';
const workspaceDraftKey = legacyDraftKey + ':workspace';
const funnelDraftKey = handle => legacyDraftKey + ':funnel:' + handle;
const metaobject = '$app:siphon_funnel';
const workspaceHandle = {type: metaobject, handle: 'siphon-studio-workspace'};
const revisionQuery = `query StudioRevision($handle: MetaobjectHandleInput!) {
  metaobjectByHandle(handle: $handle) { updatedAt }
}`;

function applyBrand() {
  const brand = effectiveBrand(state.workspace, state.campaign);
  const scales = {compact: .88, standard: 1, large: 1.18};
  const fonts = {'Space Grotesk': '"Space Grotesk", Arial, sans-serif',
    'LCT IptEX': '"LCT IptEX", "Space Grotesk", Arial, sans-serif',
    'System sans': 'system-ui, sans-serif'};
  const tokens = {
    ...Object.fromEntries(['ink','accent','paper','yellow','blue','purple'].map(key => [key, brand[key]])),
    radius: brand.radius + 'px', 'brand-space': brand.spacing + 'px', 'brand-scale': scales[brand.typeScale] || 1,
    heading: fonts[brand.headingFont] || fonts['LCT IptEX'], body: fonts[brand.bodyFont] || fonts['Space Grotesk'],
  };
  for (const [key, value] of Object.entries(tokens)) document.documentElement.style.setProperty('--page-' + key, value);
  document.documentElement.dataset.wpButton = brand.buttonVariant;
  document.documentElement.dataset.wpCard = brand.cardVariant;
}
const loadQuery = `query StudioLoad($after: String) {
  products(first: 50, query: "status:active") { nodes { id title featuredImage { url } } }
  metaobjects(type: "$app:siphon_funnel", first: 50, after: $after) {
    nodes { handle updatedAt values } pageInfo { hasNextPage endCursor }
  }
}`;
const saveQuery = `mutation Save($handle: MetaobjectHandleInput!, $values: JSON!) {
  metaobjectUpsert(handle: $handle, values: $values) {
    metaobject { handle updatedAt } userErrors { message }
  }
}`;

function browserRecord(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function currentDraft(handle) {
  const legacy = browserRecord(legacyDraftKey);
  return browserRecord(funnelDraftKey(handle)) ?? (legacy?.handle === handle ? legacy : null);
}

function openFunnel(record, repaint = true) {
  if (!record?.campaign || record.payload.archivedAt) return;
  const saved = migrateFlow(clone(record.campaign));
  migrateBrand(saved);
  hydrateBlocks(saved, state.savedWorkspace);
  saved.connections ||= [];
  saved.revisions ||= [];
  state.handle = record.handle;
  state.updatedAt = record.updatedAt || null;
  state.payload = record.payload;
  state.base = state.updatedAt || String(saved.revision || 0);
  state.lastSaved = clone(saved);
  state.savedSignature = !state.updatedAt || state.payload.schema < schema ? null : signature(saved);
  state.campaign = saved;
  const draft = currentDraft(record.handle);
  state.unreadableDraft = false;
  state.draftBase = draft?.campaign ? draft.base : state.base;
  state.draftConflict = Boolean(draft?.campaign && draft.base !== state.base);
  state.status = state.draftConflict ? 'Shopify has a newer version. Your draft is open. Save it as a copy to keep both versions.' :
    state.savedSignature ? 'Ready' : 'Save a version to keep this funnel in Shopify.';
  if (draft?.campaign) {
    try {
      const recovered = migrate(draft.campaign);
      if (!recovered.steps.length) throw Error('The draft has no pages.');
      state.campaign = migrateFlow(recovered);
      migrateBrand(state.campaign);
      if (!state.draftConflict) state.status = 'Local draft restored.';
    } catch {
      state.draftConflict = true;
      state.unreadableDraft = true;
      state.status = 'Studio could not open the browser draft. It was kept.';
    }
  }
  hydrateBlocks(state.campaign, state.workspace);
  changes = history();
  choosePage(0, false);
  state.preview = false;
  state.previewPageId = '';
  state.guideReview = null;
  state.archiveHandle = '';
  try { localStorage.setItem(activeFunnelKey, JSON.stringify(state.handle)); } catch {}
  if (repaint) render();
}

async function load() {
  try {
    let after = null;
    do {
      const data = await gql(loadQuery, {after});
      state.catalog = data.products.nodes;
      for (const entry of data.metaobjects.nodes) {
        if (entry.handle === workspaceHandle.handle) {
          const value = entry.values.payload;
          const payload = typeof value === 'string' ? JSON.parse(value) : value;
          if (payload?.workspace?.schema !== 1) throw Error('The workspace document cannot be read.');
          state.workspace = {...workspaceDefault(), ...payload.workspace};
          state.workspaceStamp = entry.updatedAt;
          continue;
        }
        try {
          const record = parseFunnelRecord(entry);
          if (record) state.records.set(record.handle, record);
        } catch {
          state.records.set(entry.handle, {...entry, payload: {}, problem: 'Could not read this record'});
        }
      }
      const info = data.metaobjects.pageInfo;
      after = info.hasNextPage ? info.endCursor : null;
    } while (after);
    state.connected = true;
  } catch (error) {
    state.managerStatus = 'Shopify is unavailable. ' + error.message;
  }
  state.savedWorkspace = clone(state.workspace);
  const legacy = browserRecord(legacyDraftKey);
  const draft = browserRecord(workspaceDraftKey) ?? legacy;
  state.workspaceDraftConflict = Boolean(draft?.workspace && (draft.workspaceStamp || null) !== state.workspaceStamp);
  if (!state.workspaceDraftConflict && draft?.workspace?.schema === 1) state.workspace = draft.workspace;
  const available = [...state.records.values()].filter(record => record.campaign && !record.payload.archivedAt);
  const preferred = browserRecord(activeFunnelKey) ?? legacy?.handle;
  const selected = available.find(record => record.handle === preferred) || available[0];
  if (selected) {
    openFunnel(selected, false);
    if (draft?.workspace && !state.workspaceDraftConflict && state.status === 'Ready') state.status = 'Local workspace draft restored.';
  } else {
    const raw = legacy?.handle === '' && legacy.campaign ? legacy.campaign : createFunnel('Untitled funnel');
    const record = parseFunnelRecord({handle: '', values: {payload: {schema, campaign: raw}}});
    if (!record?.campaign) record.campaign = createFunnel('Untitled funnel');
    openFunnel(record, false);
    if (state.connected && !legacy?.campaign) state.view = 'manager';
  }
  if (!state.connected) state.status = 'Local preview. ' + state.managerStatus;
  else if (state.workspaceDraftConflict && !state.draftConflict) {
    state.status = 'Shopify has a newer workspace version. Download the older workspace draft to keep both.';
  }
  render();
}

function signature(campaign) {
  const editable = {...campaign};
  delete editable.revision;
  delete editable.revisions;
  return JSON.stringify(editable);
}

const funnelDirty = () => signature(state.campaign) !== state.savedSignature;
const workspaceDirty = () => JSON.stringify(state.workspace) !== JSON.stringify(state.savedWorkspace);
const dirty = () => funnelDirty() || workspaceDirty();

function writeDraft(message) {
  state.status = message;
  try {
    if (!state.unreadableDraft) localStorage.setItem(funnelDraftKey(state.handle), JSON.stringify({
      base: state.draftConflict ? state.draftBase : state.base, campaign: funnelDirty() || state.draftConflict ? state.campaign : null,
    }));
    if (!state.workspaceDraftConflict) localStorage.setItem(workspaceDraftKey, JSON.stringify({
      workspaceStamp: state.workspaceStamp, workspace: workspaceDirty() ? state.workspace : null,
    }));
    if (state.draftConflict || state.workspaceDraftConflict) {
      state.status += ' Your browser draft was kept. Use the recovery controls to save separately.';
    } else if (dirty()) {
      state.status += ' Draft saved in this browser. Choose Save version to keep it in Shopify.';
    }
  } catch {
    state.status += ' Browser draft storage unavailable.';
  }
  updateStatus();
}

function snapshot() {
  return {campaign: state.campaign, workspace: state.workspace, selectedPage: state.selectedPage, selection: state.selection};
}

function change(message, mutate, repaint = true) {
  const before = clone(snapshot());
  mutate();
  if (signature(before.campaign) === signature(state.campaign) &&
      JSON.stringify(before.workspace) === JSON.stringify(state.workspace)) return false;
  propagateBlocks(state.campaign, state.workspace, before.campaign);
  if (workspaceBytes(state.workspace) > workspaceLimit) {
    Object.assign(state, before);
    feedback('Workspace storage is full. Use smaller images or fewer library items.');
    render();
    return false;
  }
  changes.push(before);
  writeDraft(message);
  if (repaint) render();
  return true;
}

function restore(direction) {
  const restored = changes[direction](snapshot());
  if (!restored) return;
  const {revision, revisions} = state.campaign;
  Object.assign(state, restored);
  Object.assign(state.campaign, {revision, revisions});
  state.moving = '';
  state.editingRoute = -1;
  writeDraft(direction === 'undo' ? 'Undone.' : 'Redone.');
  render();
}

function currentPaths() {
  return [...state.campaign.steps, ...[...state.records.values()].filter(record => record.handle !== state.handle)
    .flatMap(record => record.campaign?.steps || [])];
}

function makePage(type = 'Landing Page', name = 'New page') {
  const path = availablePath(currentPaths(), '/pages/' + slug(name));
  return {id: uid(), schema, kind: 'page', name, type, path,
    ...(offerTypes.includes(type) ? {offerTiming: 'before_cart'} : {}), sections: []};
}

function focusMapPage(index) {
  state.selectedPage = index;
  state.selection = page().id;
  state.editingRoute = -1;
  state.pageOperation = null;
}

function newPage({routeIndex = -1} = {}) {
  const next = makePage();
  return change(routeIndex === -1 ? 'Page added.' : 'Page inserted.', () => {
    if (routeIndex === -1) state.campaign.steps.push(next);
    else if (!insertOnRoute(state.campaign, routeIndex, next, uid())) return;
    const index = state.campaign.steps.indexOf(next);
    if (state.view === 'flow') focusMapPage(index);
    else choosePage(index, false);
  });
}

function updateRouteForm(form, resetEvent = false) {
  const {from, trigger, to, label, weight, pageType, pageName} = form.elements;
  if (resetEvent) {
    const source = state.campaign.steps.find(page => page.id === from.value);
    trigger.innerHTML = eventOptions(source, trigger.value);
    const destination = to.value;
    for (const entry of to.options) entry.hidden = entry.disabled = entry.value === from.value;
    if (destination === from.value) to.value = '';
  }
  const exit = trigger.value === 'exit';
  const custom = trigger.value === 'custom';
  const variant = trigger.value === 'variant';
  const creating = !exit && to.value === '__new';
  for (const [input, show] of [[to, !exit], [label, custom], [weight, variant],
    [pageType, creating], [pageName, creating]]) {
    input.closest('label').hidden = !show;
    input.disabled = !show;
    input.required = show;
  }
}

function submitRoute(form) {
  const values = new FormData(form);
  const from = String(values.get('from'));
  const trigger = String(values.get('trigger'));
  const destination = values.get('to');
  const type = values.get('pageType');
  const name = String(values.get('pageName') || '').trim();
  if (destination === '__new' && (!pageTypes.includes(type) || !name)) return feedback('Name the new destination page and choose its type.');
  const next = destination === '__new' ? makePage(type, name) : null;
  const route = {from, trigger, to: trigger === 'exit' ? null : next?.id || destination};
  if (trigger === 'custom') route.label = String(values.get('label') || '').trim();
  if (trigger === 'variant') route.weight = Number(values.get('weight'));
  const index = state.editingRoute;
  const target = next ? {...state.campaign, steps: [...state.campaign.steps, next]} : state.campaign;
  const error = routeError(target, route, index);
  if (error) return feedback(error);
  const changed = change(next ? 'Created ' + next.name + ' and connected the route.' : 'Route saved.', () => {
    if (next) state.campaign.steps.push(next);
    const existing = state.campaign.connections[index];
    if (existing) {
      delete existing.weight;
      delete existing.label;
      Object.assign(existing, route);
    }
    else state.campaign.connections.push({id: uid(), ...route});
    state.editingRoute = -1;
  });
  if (!changed) render();
}

function submitMapPage(form) {
  const values = new FormData(form);
  const index = state.campaign.steps.findIndex(page => page.id === form.dataset.pageId);
  const selected = state.campaign.steps[index];
  if (!selected) return;
  const operation = form.dataset.operation;
  if (operation === 'delete') {
    let connections;
    try {
      connections = routesAfterPageRemoval(state.campaign, selected.id, String(values.get('replacement') || ''));
    } catch (error) {
      return feedback(error.message);
    }
    return change('Page deleted and routes updated.', () => {
      state.campaign.steps.splice(index, 1);
      state.campaign.connections = connections;
      const replacement = String(values.get('replacement') || '');
      const survivingRoutes = new Set(connections.map(route => route.id));
      for (const page of state.campaign.steps) walk(page, node => {
        const action = node.content?.action;
        if (action?.type === 'go_page' && action.pageId === selected.id) {
          if (replacement) action.pageId = replacement;
          else delete action.pageId;
        }
        if (action?.type === 'route' && action.routeId && !survivingRoutes.has(action.routeId)) delete action.routeId;
      });
      if (state.campaign.startPageId === selected.id) state.campaign.startPageId = state.campaign.steps[0].id;
      focusMapPage(Math.min(state.selectedPage, state.campaign.steps.length - 1));
    });
  }
  if (operation === 'rename') {
    const name = String(values.get('name') || '').trim();
    if (!name) return feedback('Enter a page name.');
    change('Page renamed.', () => { selected.name = name; });
  } else if (operation === 'type') {
    const type = String(values.get('type'));
    if (!pageTypes.includes(type)) return feedback('Choose a page type.');
    if (state.campaign.connections.some(route => route.from === selected.id && !triggersFor({type}).includes(route.trigger))) {
      return feedback('Change or remove this page’s incompatible outgoing routes first.');
    }
    change('Page type updated.', () => {
      selected.type = type;
      if (offerTypes.includes(type)) selected.offerTiming = String(values.get('timing'));
    });
  }
  state.pageOperation = null;
  render();
}

function choosePage(index, repaint = true) {
  state.selectedPage = index;
  state.selection = page().id;
  state.moving = '';
  state.view = 'build';
  state.editingRoute = -1;
  state.pageOperation = null;
  state.drawer = null;
  state.inspectorOpen = false;
  if (repaint) render();
}

function renderFunnelManager() {
  const disabled = !state.connected || state.saving ? 'disabled' : '';
  const cards = [...state.records.values()].sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  const list = archived => cards.filter(record => Boolean(record.payload.archivedAt) === archived).map(record => {
    const handle = esc(record.handle);
    const button = (operation, label) => `<button data-action="${operation}" data-handle="${handle}" ${disabled}>${label}</button>`;
    const current = record.handle === state.handle && !archived;
    const draft = current ? funnelDirty() : Boolean(currentDraft(record.handle)?.campaign);
    return `<article class="funnel-card"><div>
      <strong>${esc(record.campaign?.name || record.payload.campaign?.name || record.handle)}</strong>
      ${record.campaign?.sourceRecipe ? `<p>Created from: ${esc(record.campaign.sourceRecipe.name)} v${esc(record.campaign.sourceRecipe.version)}${record.campaign.sourceRecipe.availability === 'preview-only' ? ' · Preview only' : ''}</p>` : ''}
      <p>${record.problem ? esc(record.problem) : `${record.campaign.steps.length} pages · Saved version ${record.campaign.revision || 1}${draft ? ' · Browser draft' : ''}`}</p></div>
      ${record.problem ? '' : `<div class="wp-actions">${archived ? button('restore-funnel', 'Restore') :
        button('open-funnel', 'Open') + button('rename-funnel', 'Rename') + button('duplicate-funnel', 'Duplicate') +
          button('ask-archive-funnel', 'Archive')}</div>`}
      ${state.archiveHandle === record.handle ? `<div><p>Archive this funnel? Its saved pages and routes stay available under Archived.</p>
        <div class="wp-actions">${button('archive-funnel', 'Confirm archive')}${button('cancel-archive-funnel', 'Cancel')}</div></div>` : ''}
    </article>`;
  }).join('');
  const active = list(false), archived = list(true);
  return `<main class="flow funnel-manager"><h1>Funnels</h1>
    <form data-funnel-form class="funnel-create">
      <label>Funnel name <input name="name" maxlength="120" required></label>
      <label>Start with <select name="recipe">${funnelRecipes.map(recipe => `<option value="${esc(recipe.id)}">${esc(recipe.name)}${recipe.availability === 'preview-only' ? ' v' + esc(recipe.version) + ' · Preview only' : ''}</option>`).join('')}</select></label>
      <button class="save" ${disabled}>Create funnel</button>
    </form>
    <section aria-label="Saved funnels">${active || '<p>No saved funnels yet.</p>'}</section>
    ${archived ? `<section aria-label="Archived funnels"><h2>Archived</h2>${archived}</section>` : ''}
  </main>`;
}

async function manageFunnel(operation, values, record) {
  if (!state.connected || state.saving || state.uploading || state.guideBusy) return;
  state.saving = true;
  state.managerStatus = 'Saving to Shopify…';
  updateStatus();
  try {
    const newRecord = ['create', 'duplicate', 'draft-copy'].includes(operation);
    const name = String(values?.get('name') || '').trim();
    if (operation === 'create' && !name) throw Error('Enter a funnel name.');
    const campaign = operation === 'create' ? createFunnel(name, values.get('recipe')) :
      operation === 'duplicate' ? duplicateFunnel(record.campaign) :
      operation === 'draft-copy' ? draftCopy() : record.campaign;
    const handle = {type: metaobject, handle: newRecord ? 'funnel-' + campaign.id : record.handle};
    const baseline = await gql(revisionQuery, {handle});
    if ((baseline.metaobjectByHandle?.updatedAt || null) !== (newRecord ? null : record.updatedAt)) {
      throw Error('This funnel changed in Shopify. Reload Studio before trying again.');
    }
    let payload;
    if (newRecord) {
      campaign.revision = 1;
      campaign.revisions = [{revision: 1, date: new Date().toISOString(), note: 'Created in Siphon Studio'}];
      payload = recordPayload(campaign);
    } else {
      payload = {...record.payload, archivedAt: operation === 'archive' ? new Date().toISOString() : null};
    }
    const data = await gql(saveQuery, {handle, values: {name: campaign.name, payload}});
    const result = data.metaobjectUpsert;
    if (result.userErrors.length || result.metaobject?.handle !== handle.handle || !result.metaobject.updatedAt) {
      throw Error(result.userErrors.map(error => error.message).join(' ') || 'Shopify did not confirm the funnel save.');
    }
    const updated = {...result.metaobject, payload, campaign};
    state.records.set(updated.handle, updated);
    if (operation === 'archive' && record.handle === state.handle) {
      try { localStorage.removeItem(activeFunnelKey); } catch {}
    }
    if (record?.handle === state.handle && !newRecord) {
      const previousBase = state.base;
      state.updatedAt = updated.updatedAt;
      state.base = state.updatedAt;
      state.payload = payload;
      const draft = currentDraft(state.handle);
      if (draft?.base === previousBase) {
        try { localStorage.setItem(funnelDraftKey(state.handle), JSON.stringify({...draft, base: state.base})); } catch {}
      }
    } else if (!newRecord) {
      const draft = currentDraft(record.handle);
      if (draft?.base === record.updatedAt) {
        try { localStorage.setItem(funnelDraftKey(record.handle), JSON.stringify({...draft, base: updated.updatedAt})); } catch {}
      }
    }
    state.archiveHandle = '';
    state.managerStatus = newRecord ? 'Funnel saved.' : operation === 'archive' ? 'Funnel archived.' : 'Funnel restored.';
    if (newRecord) openFunnel(updated, false);
    if (operation === 'draft-copy') state.status = 'Draft saved as a separate funnel. The original was kept.';
  } catch (error) {
    state.managerStatus = error.message;
    if (operation === 'draft-copy') state.status = 'Could not save a copy. ' + error.message;
  } finally {
    state.saving = false;
    render();
  }
}

function draftCopy() {
  const draft = clone(state.campaign);
  for (const step of draft.steps) walk(step, node => {
    // A recovery copy must retain its materialized draft even when a linked block changes.
    delete node.blockId;
    delete node.sourceId;
    if (node.type === 'image' && node.content.assetId) {
      const asset = state.workspace.assets.find(asset => asset.id === node.content.assetId);
      if (asset?.url && !state.savedWorkspace.assets.some(saved => saved.id === asset.id && saved.url === asset.url)) {
        node.content.url = asset.url;
        delete node.content.assetId;
      }
    }
  });
  return duplicateFunnel(draft);
}

async function checkFunnelVersion(handle) {
  const current = await gql(revisionQuery, {handle});
  if ((current.metaobjectByHandle?.updatedAt || null) === state.updatedAt) return;
  state.draftConflict = true;
  writeDraft('Shopify saved a newer version. Save your draft as a copy to keep both versions.');
  throw Error('A newer Shopify version is available.');
}

function downloadDraft() {
  const workspace = browserRecord(workspaceDraftKey) ?? browserRecord(legacyDraftKey);
  const campaign = state.unreadableDraft ? currentDraft(state.handle)?.campaign : state.campaign;
  const url = URL.createObjectURL(new Blob([JSON.stringify({campaign, workspace: workspace?.workspace || state.workspace}, null, 2)],
    {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'siphon-recovery.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function save() {
  if (state.saving || !state.connected || !dirty() || state.draftConflict || state.workspaceDraftConflict) return;
  // Serialize writes from Studio tabs on the same origin in addition to the Shopify version checks.
  if (navigator.locks) return navigator.locks.request('siphon-save:' + (shop || 'standalone'), {ifAvailable: true}, lock => {
    if (!lock) return feedback('Another Studio tab is saving. Your draft is still open.');
    return saveRevision();
  });
  return saveRevision();
}

async function saveRevision() {
  if (state.saving || !dirty() || state.draftConflict || state.workspaceDraftConflict) return;
  state.saving = true;
  state.status = 'Saving Shopify revision…';
  updateStatus();
  const document = clone(state.campaign);
  const workspace = clone(state.workspace);
  const saveWorkspace = workspaceDirty();
  const saveFunnel = funnelDirty();
  let workspaceSaved = false;
  const handle = {type: metaobject, handle: state.handle || 'funnel-' + slug(document.id)};
  try {
    if (saveFunnel) await checkFunnelVersion(handle);
    if (saveWorkspace) {
      const current = await gql(revisionQuery, {handle: workspaceHandle});
      if ((current.metaobjectByHandle?.updatedAt || null) !== state.workspaceStamp) {
        state.workspaceDraftConflict = true;
        throw Error('The workspace changed in Shopify. Download your draft or save the funnel as a copy.');
      }
      const result = await gql(saveQuery, {handle: workspaceHandle,
        values: {name: 'Siphon Studio Workspace', payload: {workspace}}});
      const {metaobject: saved, userErrors} = result.metaobjectUpsert;
      if (!saved || userErrors.length) throw Error(userErrors.map(error => error.message).join('; ') || 'Workspace save failed.');
      state.workspaceStamp = saved.updatedAt;
      state.savedWorkspace = workspace;
      workspaceSaved = true;
    }
    if (!saveFunnel) {
      writeDraft('Shopify workspace saved.');
      return;
    }
    if (saveWorkspace) await checkFunnelVersion(handle);
    document.revision = (document.revision || 0) + 1;
    document.revisions.push({revision: document.revision, date: new Date().toISOString(), note: 'Saved from Siphon Studio'});
    const data = await gql(saveQuery, {handle, values: {name: document.name,
      payload: recordPayload(document, state.payload)}});
    const result = data.metaobjectUpsert;
    if (result.userErrors.length || !result.metaobject) {
      throw Error(result.userErrors.map(error => error.message).join('; ') || 'Shopify did not return the saved record.');
    }
    state.handle = result.metaobject.handle;
    state.payload = recordPayload(document, state.payload);
    state.records.set(state.handle, {...result.metaobject, payload: state.payload, campaign: clone(document)});
    try { localStorage.setItem(activeFunnelKey, JSON.stringify(state.handle)); } catch {}
    state.updatedAt = result.metaobject.updatedAt;
    state.base = state.updatedAt || String(document.revision);
    state.draftBase = state.base;
    state.lastSaved = document;
    state.savedSignature = signature(document);
    state.campaign.revision = document.revision;
    state.campaign.revisions = document.revisions;
    writeDraft('Saved version ' + document.revision + ' to Shopify.');
  } catch (error) {
    if (workspaceSaved) writeDraft('Workspace saved. Funnel save failed: ' + error.message);
    else if (!state.draftConflict) state.status = 'Save did not complete: ' + error.message;
  } finally {
    state.saving = false;
    updateStatus();
  }
}

function build() {
  const device = state.device === 'mobile' ? ' mobile' : '';
  return `<div class="builder wp-builder${state.inspectorOpen || state.drawer ? ' wp-panel-open' : ''}">${rail()}<main class="editor">
    <header class="wp-toolbar"><div><strong>${esc(page().name)}</strong><small>${esc(page().path || 'No path set')}</small></div>
    <div class="wp-actions"><button data-edit="undo" ${changes.canUndo ? '' : 'disabled'}>Undo</button>
    <button data-edit="redo" ${changes.canRedo ? '' : 'disabled'}>Redo</button>
    <button data-edit="inspector">Inspector</button><button data-action="library">Library</button>
    <button data-action="preview">Preview</button>
    <button data-action="private-preview" ${state.lastSaved?.revision ? '' : 'disabled'}>Private preview</button>
    <button data-action="storefront-preview">Storefront preview</button>
    ${['desktop', 'mobile'].map(mode => `<button data-action="device" data-device="${mode}"
      aria-pressed="${state.device === mode}">${mode === 'desktop' ? 'Desktop' : 'Mobile'}</button>`).join('')}</div></header>
    <nav class="wp-selection-path" aria-label="Selection hierarchy">${selectionPath(page(), state.selection)}</nav>
    <p id="wp-move-status" ${state.moving ? '' : 'hidden'}>Choose a highlighted destination or cancel in the inspector.</p>
    <div class="canvas-area"><article class="canvas wp-canvas${device}" id="canvas" tabindex="-1" aria-label="Page canvas">
      ${renderNode(page(), context())}</article></div></main>
    ${state.drawer === 'brand' ? brandPanel(context()) : state.drawer === 'assets' ? assetPanel(context()) :
      state.drawer === 'bundles' ? bundlePanel(context()) : state.drawer === 'library' ? libraryPanel(context(), templates) : inspector(page(), context())}</div>`;
}

function preview() {
  if (state.preview === 'private-preview') {
    const saved = state.lastSaved;
    const current = saved.steps.find(step => step.id === state.previewPageId);
    const workspace = state.savedWorkspace;
    const output = compileStorefrontPage(current, effectiveBrand(workspace, saved), workspace.assets, saved, [],
      {privateView: true, catalog: state.catalog});
    return `<dialog class="wp-preview wp-storefront-preview wp-private-preview" aria-label="Private preview">
      <header><strong>Private preview · Saved version ${esc(saved.revision)}</strong><button data-action="close-preview" autofocus>Close preview</button></header>
      <div class="wp-actions" aria-label="Preview controls">
        <label>Page <select data-preview-select>${saved.steps.map(step => `<option value="${esc(step.id)}" ${step.id === current.id ? 'selected' : ''}>${esc(step.name)}</option>`).join('')}</select></label>
        ${['desktop', 'mobile'].map(device => `<button data-action="storefront-width" data-device="${device}"
          aria-pressed="${state.storefrontDevice === device}">${device === 'desktop' ? 'Desktop' : '390 px'}</button>`).join('')}
        ${current.sections.length > 1 ? `<label>Jump to section <select data-preview-jump><option value="">Choose a section</option>
          ${current.sections.map((section, index) => `<option value="${sectionAnchor(section.id)}">${esc(firstSectionText(section) || 'Section ' + (index + 1))}</option>`).join('')}
        </select></label>` : ''}
      </div>
      ${output.issues.length ? `<details><summary>Preview limitations</summary><ul>${output.issues.map(issue => `<li>${esc(issue)}</li>`).join('')}</ul></details>` : ''}
      <iframe class="${state.storefrontDevice === 'mobile' ? 'mobile' : ''}" title="Customer view" sandbox="allow-same-origin"
        srcdoc="${esc(privatePreviewDocument(output))}"></iframe></dialog>`;
  }
  if (state.preview === 'storefront-preview') {
    const review = state.guideReview;
    const candidate = state.storefrontSource === 'saved' ? review?.candidate : null;
    const output = candidate?.output || compileStorefrontPage(page(), effectiveBrand(state.workspace, state.campaign), state.workspace.assets, state.campaign, state.workspace.bundles);
    const canStage = candidate && output.html && !output.issues.length && shop === guidePreviewStore;
    return `<dialog class="wp-preview wp-storefront-preview" aria-label="Storefront preview">
      <header><strong>Storefront preview</strong><button data-action="close-preview" autofocus>Close preview</button></header>
      ${review ? `<div class="wp-actions" role="group" aria-label="Storefront content source">
        <button data-action="storefront-source" data-source="draft" aria-pressed="${!candidate}">Current edits</button>
        <button data-action="storefront-source" data-source="saved" aria-pressed="${Boolean(candidate)}">Saved version ${review.candidate.revision}</button>
        </div>` : ''}
      <p>${candidate ? 'Showing the Guide and Brand Kit saved to Shopify.' : 'Showing current edits. Save a version to publish them.'} Links are disabled in this preview.</p>
      ${candidate && dirty() ? '<p>Your newer draft edits stay in the browser until you choose Save version.</p>' : ''}
      ${candidate && shop === guidePreviewStore ? `<div data-guide-publication>
        <div data-publication-controls>${guidePublicationControls(review)}</div>
        <p data-publication-status role="status">${esc(review.publicationStatus)}</p>
        ${canStage ? `<details><summary>Theme editor preview</summary>
          <button data-action="stage-guide" ${state.guideBusy ? 'disabled' : ''}>Update theme preview</button>
          <p data-guide-status role="status">${esc(review.status)}</p></details>` : ''}
        </div>` : ''}
      ${output.issues.length ? `<ul aria-label="Storefront rendering issues">${output.issues.map(issue => `<li>${esc(issue)}</li>`).join('')}</ul>` : ''}
      ${output.html ? `<div class="wp-actions" aria-label="Storefront preview width">${['desktop', 'mobile'].map(device =>
        `<button data-action="storefront-width" data-device="${device}" aria-pressed="${state.storefrontDevice === device}">
          ${device === 'desktop' ? 'Desktop width' : 'Mobile width'}</button>`).join('')}</div>
        <iframe class="${state.storefrontDevice === 'mobile' ? 'mobile' : ''}" title="Storefront output"
          sandbox srcdoc="${esc(storefrontPreviewDocument(output))}"></iframe>` : ''}</dialog>`;
  }
  const previewPage = state.campaign.steps.find(step => step.id === state.previewPageId) || page();
  return `<dialog class="wp-preview" aria-label="Editor preview"><header><strong>Preview: ${esc(previewPage.name)}</strong>
    <button data-action="close-preview">Close preview</button></header>
    <article class="canvas wp-canvas${state.device === 'mobile' ? ' mobile' : ''}">${renderNode(previewPage, {...context(), page: previewPage}, true)}</article>
    </dialog>`;
}

function guidePublicationControls(review) {
  const page = review.publicationPage;
  const revision = guideReleaseRevision(page?.release?.jsonValue);
  const published = page?.isPublished && revision;
  const previous = guideReleaseRevision(page?.previous?.jsonValue);
  const candidate = review.candidate;
  const ready = candidate.output.html && !candidate.output.issues.length;
  const hasUpdate = ready && published && candidate.revision >= revision &&
    !sameGuide(page.release.jsonValue, guideCandidateSnapshot(candidate));
  const publishable = ready && page && (!page.isPublished || (hasUpdate && page.canKeepPrevious));
  const stagedMatches = published && sameGuide(page.staged, page.release.jsonValue);
  const disabled = state.guideBusy ? ' disabled' : '';
  if (review.confirmation) {
    const publishing = review.confirmation === 'publish';
    const restoring = review.confirmation === 'restore';
    const prompt = publishing ? 'Publish saved version ' + candidate.revision + ' to the Shopify development store?' :
      restoring ? 'Restore the previous Guide publication on the dev store?' :
        'Hide this Guide on the development storefront? The saved funnel will stay intact.';
    return `<p id="wp-publication-prompt">${prompt}</p>
      <div class="wp-actions" role="group" aria-label="Confirm development Page change">
        <button data-action="guide-publication" data-operation="${review.confirmation}" aria-describedby="wp-publication-prompt"
          ${disabled}>${publishing ? 'Confirm publish' : restoring ? 'Confirm restore' : 'Confirm hide'}</button>
        <button data-action="guide-publication" data-operation="cancel"${disabled}>Cancel</button>
      </div>`;
  }
  return `<div class="wp-actions" role="group" aria-label="Development Page publication">
    ${!page && !state.guideBusy ? '<button data-action="guide-publication" data-operation="check">Retry Shopify status</button>' : ''}
    ${publishable ? `<button data-action="guide-publication" data-operation="ask-publish"${disabled}>
      ${published ? 'Update published Guide' : 'Publish to dev store'}</button>` : ''}
    ${published ? `<a href="${esc(guideThemeEditorUrl)}" target="_blank" rel="noopener">${stagedMatches
        ? 'Open Guide in dev theme' : 'Open staged Guide preview'}</a>
      ${previous && page.canKeepPrevious ? `<button data-action="guide-publication" data-operation="ask-restore"${disabled}>Restore previous publication</button>` : ''}
      <button data-action="guide-publication" data-operation="ask-hide"${disabled}>Hide Guide</button>` : ''}
    </div>
    ${hasUpdate && !page.canKeepPrevious ? '<p>The dev app needs a previous-release field before updating this publication.</p>' : ''}
    ${published ? `<details>
      <summary>View on the dev storefront</summary>
      <ol>
        <li><a href="${esc(guideThemeStartUrl)}" target="_blank" rel="noopener">Start previewing the dev theme</a>. Shopify may open its homepage.</li>
        <li>With the theme preview active, <a href="${esc(guideStorefrontUrl)}" target="_blank" rel="noopener">open the published Guide</a>.</li>
      </ol></details>` : ''}`;
}

function render() {
  if (!state.campaign) return;
  const focus = document.activeElement;
  const canvasScroll = app.querySelector('.canvas-area')?.scrollTop || 0;
  const inspectorScroll = app.querySelector('.wp-inspector')?.scrollTop || 0;
  applyBrand();
  const managing = state.view === 'manager';
  const currentAvailable = !state.records.get(state.handle)?.payload.archivedAt &&
    (state.handle || !state.connected || currentDraft('')?.campaign);
  app.innerHTML = `<div class="studio wp-studio"><header class="topbar">
    <button data-action="manager" class="wordmark">SIPHON<span>STUDIO</span></button>
    <span class="wp-build-label">Siphon Dev · C-17</span>
    ${managing ? '' : `<input data-name class="funnel-name" aria-label="Funnel name" value="${esc(state.campaign.name)}">`}
    <nav><button data-action="manager">Funnels</button>
    ${currentAvailable ? `<button data-action="build">Build</button><button data-action="flow">Funnel map</button>
    <button data-action="brand">Brand Kit</button><button data-action="assets">Assets</button><button data-action="bundles">Bundles</button></nav>
    ` : '</nav>'}
    ${managing ? '' : `
    <div class="top-actions"><span id="wp-revision"></span>
    <button data-action="save-copy" hidden>Save draft as copy</button>
    <button data-action="download-draft" hidden>Download draft</button>
    <button data-action="recover">Restore saved version</button>
    <button data-action="save" class="save">Save version</button></div>`}</header>
    <p id="wp-status" role="status"></p>
    ${managing ? renderFunnelManager() : state.view === 'flow' ? renderFunnelMap(state, changes) : build()}${state.preview ? preview() : ''}</div>`;
  updateStatus();
  updateCountdowns();
  if (managing) return;
  showDestinations(state.moving, true);
  const canvas = app.querySelector('.canvas-area');
  if (canvas) canvas.scrollTop = canvasScroll;
  const panel = app.querySelector('.wp-inspector');
  if (panel) panel.scrollTop = inspectorScroll;
  if (state.drawer === 'assets') refreshAssets();
  if (focus?.dataset.edit || focus?.dataset.action) {
    const owner = focus.closest('[data-node]')?.dataset.node;
    const matches = [...app.querySelectorAll('[data-edit], [data-action]')];
    const next = matches.find(control => focus.dataset.selectNode === control.dataset.selectNode &&
      focus.dataset.tab === control.dataset.tab && focus.dataset.route === control.dataset.route &&
      focus.dataset.index === control.dataset.index &&
      focus.dataset.device === control.dataset.device && focus.dataset.edit === control.dataset.edit &&
      focus.dataset.action === control.dataset.action && owner === control.closest('[data-node]')?.dataset.node);
    next?.focus({preventScroll: true});
  }
  const dialog = app.querySelector('dialog');
  if (dialog) dialog.showModal();
  if (state.preview === 'private-preview') {
    const frame = dialog.querySelector('iframe');
    frame.addEventListener('load', () => {
      const document = frame.contentDocument;
      document.addEventListener('click', event => {
        const target = event.target.closest('[data-preview-page]');
        if (!target) return;
        showPrivatePage(target.dataset.previewPage, target.dataset.previewAnchor);
      });
      document.getElementById(state.privateAnchor || '')?.scrollIntoView();
    }, {once: true});
  }
}

function updateCountdowns() {
  for (const output of app.querySelectorAll('[data-countdown]')) {
    const seconds = Math.max(0, Math.ceil((Number(output.dataset.countdown) - Date.now()) / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds % 3600 / 60);
    const remaining = seconds % 60;
    output.textContent = seconds ? [hours, minutes, remaining].map(value => String(value).padStart(2, '0')).join(':') : 'Ended';
  }
}
setInterval(updateCountdowns, 1000);

function updateStatus() {
  const status = app.querySelector('#wp-status');
  if (!status) return;
  if (state.view === 'manager') {
    status.textContent = state.managerStatus;
    for (const control of app.querySelectorAll('main button, main select, main input')) {
      control.disabled = !state.connected || state.saving;
    }
    return;
  }
  const hasEdits = dirty();
  status.textContent = state.status === 'Ready' && state.connected && !hasEdits ? 'All edits saved to Shopify.' : state.status;
  const saveButton = app.querySelector('[data-action="save"]');
  const conflict = state.draftConflict || state.workspaceDraftConflict;
  saveButton.disabled = !state.connected || state.saving || !hasEdits || conflict;
  const copy = app.querySelector('[data-action="save-copy"]');
  copy.hidden = !conflict || state.unreadableDraft;
  copy.disabled = state.saving || !state.connected;
  app.querySelector('[data-action="download-draft"]').hidden = !conflict;
  saveButton.title = !state.connected ? 'Connect to Shopify Admin to save a version' : state.saving ? 'Saving to Shopify'
    : hasEdits ? 'Save these edits as a new version in Shopify' : 'There are no new edits to save';
  app.querySelector('#wp-revision').textContent = state.campaign.revision
    ? 'Saved version ' + state.campaign.revision : 'No saved version';
  app.querySelector('[data-action="recover"]').hidden = conflict || !state.connected || !state.campaign.revision ||
    (signature(state.campaign) === signature(state.lastSaved) && !workspaceDirty());
  for (const [direction, enabled] of [['undo', changes.canUndo], ['redo', changes.canRedo]]) {
    const button = app.querySelector('[data-edit="' + direction + '"]');
    if (button) button.disabled = !enabled;
  }
}

function selection(key, focusCanvas = false) {
  state.selection = key;
  state.drawer = null;
  state.tab = 'Content';
  state.moving = '';
  render();
  if (focusCanvas) findNode(key)?.querySelector(':scope > .wp-node-bar [data-edit="select"]')?.focus();
}

function findNode(key) {
  return app.querySelector('#canvas [data-node="' + CSS.escape(key) + '"]');
}

async function pickShopify(node, field) {
  if (!node || typeof window.shopify?.resourcePicker !== 'function') {
    return feedback('Open Studio in Shopify Admin to use the Shopify product picker.');
  }
  const handle = state.handle;
  const pageId = page().id;
  const type = field === 'variant' ? 'variant' : 'product';
  const content = node.content;
  const current = field === 'products' ? content.products || [] :
    [field === 'variant' ? content.action.variantId : content.product].filter(Boolean);
  try {
    const picked = await window.shopify.resourcePicker({
      type, multiple: field === 'products', action: 'select', selectionIds: current.map(id => ({id})),
      filter: {draft: false, archived: false, ...(type === 'product' ? {variants: false} : {})},
    });
    if (!picked || state.handle !== handle || page().id !== pageId || locate(page(), node.id)?.node !== node) return;
    const chosen = selectedResources(picked, type);
    change('Shopify selection updated.', () => {
      if (field === 'variant' && content.action?.type === 'cart_add') {
        content.action.variantId = chosen[0]?.id || '';
        content.action.variantTitle = chosen[0]?.title || '';
      } else if (field !== 'variant') {
        const ordered = [...current.filter(id => chosen.some(product => product.id === id)),
          ...chosen.map(product => product.id).filter(id => !current.includes(id))];
        if (field === 'product') content.product = ordered[0] || '';
        else content.products = ordered;
        content.productSnapshots = field === 'product' ? chosen.filter(product => product.id === content.product) : chosen;
        content.showDefault = false;
      }
    });
  } catch (error) {
    feedback('Shopify product selection could not open. ' + error.message);
  }
}

async function pickBundleItems() {
  const bundle = state.workspace.bundles.find(bundle => bundle.id === state.activeBundle);
  if (!bundle) return;
  if (typeof window.shopify?.resourcePicker !== 'function') return feedback('Open Studio in Shopify Admin to choose bundle variants.');
  try {
    const picked = await window.shopify.resourcePicker({
      type: 'variant', multiple: 20, action: 'select',
      selectionIds: bundle.items.map(item => ({id: item.variantId})),
    });
    if (!picked || state.workspace.bundles.find(item => item.id === bundle.id) !== bundle) return;
    const resources = selectedResources(picked, 'variant');
    change('Bundle items updated.', () => {
      const retained = bundle.items.filter(item => resources.some(resource => resource.id === item.variantId));
      bundle.items = [...retained, ...resources.filter(resource => !retained.some(item => item.variantId === resource.id))
        .map(resource => ({variantId: resource.id, title: resource.title, quantity: 1}))];
    });
  } catch (error) {
    feedback('Shopify variant selection could not open. ' + error.message);
  }
}

function edit(control) {
  const action = control.dataset.edit;
  if (action === 'undo' || action === 'redo') return restore(action);
  const owner = control.closest('[data-node], [data-rail-section]');
  const target = locate(page(), control.dataset.selectNode || owner?.dataset.node || owner?.dataset.railSection ||
    (control.closest('.wp-section-list') ? page().id : state.selection));
  const node = target?.node;
  if (action === 'select') return selection(node.id, !control.dataset.selectNode);
  if (['inspector', 'inspector-add', 'code'].includes(action)) {
    state.selection = node.id;
    state.inspectorOpen = true;
    state.drawer = null;
    state.moving = '';
    if (action === 'code') state.tab = 'Advanced';
    else if (owner) state.tab = 'Content';
    render();
    const panel = app.querySelector('#wp-inspector');
    const focus = panel.querySelector(action === 'code' ? '.wp-code' :
      action === 'inspector-add' ? '.wp-add select, .wp-add button' : '[aria-pressed="true"]');
    focus?.focus();
    return;
  }
  if (action === 'section-menu') {
    const menu = control.nextElementSibling;
    menu.hidden = !menu.hidden;
    control.setAttribute('aria-expanded', String(!menu.hidden));
    if (!menu.hidden) menu.querySelector('button:enabled')?.focus();
    return;
  }
  if (action === 'canvas') {
    state.inspectorOpen = false;
    render();
    return (findNode(state.selection)?.querySelector(':scope > .wp-node-bar [data-edit="select"]') ||
      app.querySelector('#canvas'))?.focus({preventScroll: true});
  }
  if (action === 'color-token') return change('Color updated.', () => {
    const field = control.dataset.colorField;
    const style = node.style ||= {};
    delete style[field];
    if (control.dataset.token) style[field + 'Token'] = control.dataset.token;
    else delete style[field + 'Token'];
  });
  if (action === 'reset-text-style') return change('Brand text style restored.', () => {
    for (const key of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textStyle', 'align', 'color', 'colorToken']) {
      delete node.style?.[key];
    }
  });
  if (action === 'shopify-pick') return pickShopify(node, control.dataset.productField);
  if (['product-remove', 'product-up', 'product-down'].includes(action)) return change('Product selection updated.', () => {
    const key = control.dataset.productField || 'products';
    const content = node.content;
    if (key === 'variant') {
      delete content.action.variantId;
      delete content.action.variantTitle;
    } else if (key === 'product') {
      content.product = '';
      content.productSnapshots = [];
    } else {
      const index = Number(control.dataset.productIndex);
      const ids = content.products;
      const [id] = ids.splice(index, 1);
      if (action === 'product-remove') content.productSnapshots = content.productSnapshots?.filter(product => product.id !== id);
      else ids.splice(index + (action === 'product-up' ? -1 : 1), 0, id);
    }
    content.showDefault = false;
  });
  if (action === 'tab') { state.tab = control.dataset.tab; render(); return; }
  if (action === 'move') {
    state.moving = state.moving ? '' : node.id;
    render();
    if (state.moving) app.querySelector('.wp-destination')?.focus();
    return;
  }
  if (action === 'destination') {
    const drop = control.closest('[data-drop-parent]');
    return relocate(state.moving, drop, true);
  }
  if (action === 'up' || action === 'down') {
    const slot = target.index + (action === 'up' ? -1 : 2);
    return change('Moved.', () => move(page(), node.id, target.parent.id, slot));
  }
  if (action === 'duplicate') return change('Duplicated.', () => {
    const block = state.workspace.blocks.find(entry => entry.id === node.blockId);
    const next = block?.universal ? instantiate(block.tree, block.id) : instantiate(sourceTree(node));
    target.siblings.splice(target.index + 1, 0, next);
    state.selection = next.id;
    state.moving = '';
  });
  if (action === 'unlink-block') return change('This use is now independent.', () => {
    walk(node, child => { delete child.blockId; delete child.sourceId; });
  });
  if (action === 'delete' && target.siblings) {
    change('Removed.', () => {
      target.siblings.splice(target.index, 1);
      state.selection = target.parent.id;
      state.moving = '';
    });
    app.querySelector('.wp-selection-path [aria-current]')?.focus({preventScroll: true});
    return;
  }
  if (action === 'add-item' || action === 'remove-item') return change('Items updated.', () => {
    if (action === 'add-item') node.content.items.push(['New item', '']);
    else node.content.items.splice(Number(control.dataset.itemIndex), 1);
  });
  const wrapper = control.closest('.wp-add');
  const make = {
    'add-section': blankSection,
    'add-row': () => row(Number(wrapper.querySelector('[data-row-count]').value)),
    'add-column': column,
    'add-element': () => element(wrapper.querySelector('[data-element-type]').value),
  }[action];
  if (!make) return;
  change('Added.', () => {
    const child = make();
    node[childKey[node.kind]].push(child);
    state.selection = child.id;
  });
  findNode(state.selection)?.querySelector('[data-edit="select"]')?.focus();
}

function showDestinations(sourceId, touch = false) {
  const source = locate(page(), sourceId);
  for (const slot of app.querySelectorAll('.wp-drop')) {
    const parent = locate(page(), slot.dataset.dropParent)?.node;
    const key = childKey[parent?.kind];
    const index = Number(slot.dataset.dropSlot);
    const allowed = Boolean(source?.siblings && key && childKind[key] === source.node.kind &&
      canMove(sourceId, parent.id) && (parent[key] !== source.siblings || (index !== source.index && index !== source.index + 1)));
    slot.classList.toggle('wp-drop-ready', allowed);
    slot.classList.remove('wp-drop-over');
    slot.replaceChildren();
    slot.setAttribute('aria-hidden', String(!allowed || !touch));
    if (allowed && touch) {
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'wp-destination';
      control.dataset.edit = 'destination';
      control.textContent = 'Move here';
      control.setAttribute('aria-label', 'Move here, position ' + (index + 1) + ' of ' + (parent.name || parent.kind));
      slot.append(control);
    }
  }
}

function relocate(sourceId, drop, focus = false) {
  if (!drop?.classList.contains('wp-drop-ready') || !sourceId) return;
  change('Moved.', () => {
    if (move(page(), sourceId, drop.dataset.dropParent, Number(drop.dataset.dropSlot))) {
      state.selection = sourceId;
      state.moving = '';
    }
  });
  if (focus) findNode(sourceId)?.querySelector('[data-edit="select"]')?.focus();
}

function feedback(message) {
  state.status = message;
  updateStatus();
}

function refreshAssets() {
  const query = state.assetSearch.toLowerCase();
  const entries = [...app.querySelectorAll('[data-search-entry]')];
  for (const entry of entries) entry.hidden = !entry.dataset.searchEntry.toLowerCase().includes(query);
  const empty = app.querySelector('[data-no-assets]');
  if (empty) empty.hidden = entries.some(entry => !entry.hidden);
}

function assignAsset(asset) {
  const node = locate(page(), state.selection)?.node;
  if (node?.type !== 'image' || !asset) return false;
  node.content.assetId = asset.id;
  node.content.alt = asset.alt;
  delete node.content.url;
  state.drawer = null;
  return true;
}

async function uploadImage(file) {
  if (!file || state.uploading) return;
  state.uploading = true;
  const folder = state.workspace.folders.some(item => item.id === state.assetFolder) ? state.assetFolder : '';
  render();
  try {
    const url = await encodeImage(file);
    change('Image added to the workspace library.', () => {
      state.workspace.assets.push({id: uid(), name: file.name.slice(0, 100), alt: '', folder, url});
      state.assetSearch = '';
      if (['unfiled', 'shopify'].includes(state.assetFolder)) state.assetFolder = '';
    });
  } catch (error) {
    feedback(error.message);
  } finally {
    state.uploading = false;
    render();
  }
}

function insertBlock(block) {
  if (!block) return;
  const target = block.tree.kind === 'section' ? page() : locate(page(), state.selection)?.node;
  const children = childKey[target?.kind];
  if (childKind[children] !== block.tree.kind || (block.universal && linkedRoot(page(), target.id))) {
    feedback('Select a compatible unlinked container first.');
    return;
  }
  change('Reusable block inserted.', () => {
    const node = instantiate(block.tree, block.universal ? block.id : '');
    target[children].push(node);
    state.selection = node.id;
    state.drawer = null;
  });
}

function saveBlock(form) {
  const target = locate(page(), form.closest('[data-inspect]')?.dataset.inspect);
  if (!target?.siblings) return;
  const values = new FormData(form);
  const name = String(values.get('name') || '').trim();
  if (!name) return;
  const universal = values.has('universal');
  let nested = false;
  walk(target.node, node => { if (node.blockId) nested = true; });
  if (universal && (nested || linkedRoot(page(), target.node.id))) {
    feedback('Detach nested linked blocks before creating a Universal block.');
    return;
  }
  change('Reusable block saved to the workspace library.', () => {
    const block = {id: uid(), name, universal, tree: sourceTree(target.node)};
    state.workspace.blocks.push(block);
    if (universal) target.siblings[target.index] = instantiate(block.tree, block.id, target.node, true);
    state.drawer = 'library';
  });
}

function canMove(source, parent) {
  const from = linkedRoot(page(), source);
  const to = linkedRoot(page(), parent);
  if (from?.id === source) return !to;
  if (to && from?.id !== to.id) {
    const moved = locate(page(), source)?.node;
    let containsLinks = false;
    if (moved) walk(moved, node => { if (node.blockId) containsLinks = true; });
    if (containsLinks) return false;
  }
  return !from || from.id === to?.id;
}

function action(control) {
  switch (control.dataset.action) {
    case 'manager':
      if (state.saving || state.uploading || state.guideBusy) return;
      state.view = 'manager';
      state.managerStatus = state.connected ? '' : state.managerStatus;
      return render();
    case 'open-funnel':
    case 'rename-funnel': {
      if (state.saving || state.uploading || state.guideBusy) return;
      const record = state.records.get(control.dataset.handle);
      if (record?.handle === state.handle && !record.payload.archivedAt) {
        state.view = 'build';
        render();
      } else openFunnel(record);
      if (control.dataset.action === 'rename-funnel') app.querySelector('[data-name]')?.focus();
      return;
    }
    case 'duplicate-funnel':
    case 'restore-funnel':
    case 'archive-funnel': {
      const operation = control.dataset.action.split('-')[0];
      const record = state.records.get(control.dataset.handle);
      if (record?.campaign && (operation !== 'archive' || state.archiveHandle === record.handle)) {
        return manageFunnel(operation, null, record);
      }
      return;
    }
    case 'ask-archive-funnel':
    case 'cancel-archive-funnel':
      state.archiveHandle = control.dataset.action === 'ask-archive-funnel' ? control.dataset.handle : '';
      return render();
    case 'page': return choosePage(Number(control.dataset.index));
    case 'build': state.view = 'build'; state.drawer = null; return render();
    case 'flow': state.view = 'flow'; state.drawer = null; return render();
    case 'save': return save();
    case 'save-copy': return manageFunnel('draft-copy');
    case 'download-draft': return downloadDraft();
    case 'recover':
      if (confirm('Restore the last saved Shopify revision? You can undo this change.')) {
        return change('Saved revision restored.', () => {
          state.campaign = clone(state.lastSaved);
          state.workspace = clone(state.savedWorkspace);
          choosePage(Math.min(state.selectedPage, state.campaign.steps.length - 1), false);
        });
      }
      return;
    case 'brand':
    case 'assets':
    case 'bundles':
    case 'library':
      state.view = 'build';
      state.drawer = control.dataset.action;
      render();
      app.querySelector('.drawer header button')?.focus({preventScroll: true});
      return;
    case 'close': state.drawer = null; state.inspectorOpen = false; return render();
    case 'library-tab': state.libraryTab = control.dataset.tab; return render();
    case 'library-element':
    case 'library-row': {
      const addingElement = control.dataset.action === 'library-element';
      const kind = addingElement ? 'column' : 'section';
      let parent = locate(page(), state.selection);
      while (parent && parent.node.kind !== kind) parent = parent.parent && locate(page(), parent.parent.id);
      const link = parent && linkedRoot(page(), parent.node.id);
      if (link) return feedback('Use the linked block’s inspector to edit its structure.');
      return change(addingElement ? 'Element added.' : 'Row added.', () => {
        const root = parent?.node || blankSection();
        if (!parent) page().sections.push(root);
        const child = addingElement ? element(control.dataset.type) : row(Number(control.dataset.count));
        if (addingElement) {
          const column = parent?.node || root.rows[0].columns[0];
          column.elements.push(child);
        } else if (parent) root.rows.push(child);
        else root.rows = [child];
        state.selection = child.id;
        state.drawer = null;
      });
    }
    case 'template': return change('Template added.', () => {
      const template = templates.find(t => t.id === control.dataset.template);
      const {type, values} = template;
      const flat = section(type === 'split-hero' ? 'hero' : type === 'offer' ? 'text' : type, clone(values));
      const next = migrateSection(flat, flat.id);
      const columns = next.rows[0].columns;
      if (template.id === 'centered-hero') next.style.align = 'center';
      if (type === 'split-hero') {
        const media = column();
        media.elements.push(element('image'));
        columns.push(media);
      }
      if (type === 'offer') columns[0].elements.splice(2, 0, element('product-card'));
      page().sections.push(next);
      state.selection = next.id;
      state.drawer = null;
    });
    case 'device': state.device = control.dataset.device; return render();
    case 'new-page': return newPage();
    case 'insert-page': return newPage({routeIndex: Number(control.dataset.route)});
    case 'map-page': {
      const index = Number(control.dataset.index);
      const selected = state.campaign.steps[index];
      if (!selected) return;
      const operation = control.dataset.operation;
      if (operation === 'preview') {
        focusMapPage(index);
        state.preview = 'preview';
        return render();
      }
      if (operation === 'duplicate') return change('Page duplicated.', () => {
        const next = duplicateNode(selected);
        const sectionIds = new Map(selected.sections.map((section, index) => [section.id, next.sections[index].id]));
        walk(next, node => {
          const action = node.content?.action;
          if (action?.type === 'scroll' && sectionIds.has(action.sectionId)) action.sectionId = sectionIds.get(action.sectionId);
          if (action?.type === 'route') delete action.routeId;
          if (action?.type === 'go_page' && action.pageId === selected.id) action.pageId = next.id;
        });
        next.name += ' copy';
        next.path = availablePath(currentPaths(), '/pages/' + slug(next.name));
        state.campaign.steps.splice(index + 1, 0, next);
        focusMapPage(index + 1);
      });
      state.pageOperation = operation === 'cancel' ? null : {id: selected.id, operation};
      return render();
    }
    case 'edit-route':
      state.editingRoute = Number(control.dataset.route);
      render();
      app.querySelector('[data-route-form] select')?.focus();
      return;
    case 'cancel-route': state.editingRoute = -1; return render();
    case 'remove-route': return change('Route removed.', () => {
      const [removed] = state.campaign.connections.splice(state.editingRoute, 1);
      if (removed) for (const step of state.campaign.steps) walk(step, node => {
        if (node.content?.action?.routeId === removed.id) delete node.content.action.routeId;
      });
      state.editingRoute = -1;
    });
    case 'private-preview':
      if (!state.lastSaved?.revision) return;
      state.preview = 'private-preview';
      state.storefrontDevice = state.device;
      return showPrivatePage(state.lastSaved.steps.find(step => step.id === page().id)?.id || state.lastSaved.steps[0].id);
    case 'preview': state.preview = 'preview'; return render();
    case 'preview-route': {
      if (state.preview !== 'preview' || !control.closest('dialog[aria-label="Editor preview"]')) return;
      const source = state.campaign.steps.find(step => step.id === state.previewPageId) || page();
      const destination = routeDestination(state.campaign, source, control.dataset.routeId);
      if (!destination) return;
      state.previewPageId = destination.id;
      return render();
    }
    case 'storefront-preview': {
      const candidate = state.connected && state.handle
        ? prepareSavedGuide(state.lastSaved, state.savedWorkspace, page().id) : null;
      state.guideReview = candidate ? {candidate, status: ''} : null;
      state.storefrontSource = candidate ? 'saved' : 'draft';
      state.storefrontDevice = state.device;
      state.preview = 'storefront-preview';
      render();
      if (candidate && shop === guidePreviewStore) return guidePublication('check');
      return;
    }
    case 'storefront-source': {
      state.storefrontSource = control.dataset.source;
      if (state.guideReview) state.guideReview.confirmation = null;
      render();
      app.querySelector('[data-action="storefront-source"][aria-pressed="true"]')?.focus();
      return;
    }
    case 'stage-guide': return stageGuide();
    case 'guide-publication': return guidePublication(control.dataset.operation);
    case 'storefront-width': {
      state.storefrontDevice = control.dataset.device;
      const dialog = control.closest('dialog');
      dialog.querySelector('iframe').classList.toggle('mobile', state.storefrontDevice === 'mobile');
      for (const button of dialog.querySelectorAll('[data-action="storefront-width"]')) {
        button.setAttribute('aria-pressed', String(button === control));
      }
      return;
    }
    case 'close-preview': return closePreview();
    case 'brand-inherit': return change('Workspace token restored.', () => {
      delete state.campaign.brandOverrides[control.dataset.key];
    });
    case 'brand-reset': return change('Funnel now uses the workspace Brand Kit.', () => {
      state.campaign.brandOverrides = {};
    });
    case 'favorite-block':
    case 'remove-block': {
      const index = state.workspace.blocks.findIndex(block => block.id === control.dataset.block);
      if (index < 0) return;
      const block = state.workspace.blocks[index];
      if (control.dataset.action === 'favorite-block') return change('Favorites updated.', () => { block.favorite = !block.favorite; });
      return change('Block removed. Existing page content was kept.', () => {
        state.workspace.blocks.splice(index, 1);
        hydrateBlocks(state.campaign, state.workspace);
      });
    }
    case 'bundle-pick': return pickBundleItems();
    case 'bundle-remove-item':
    case 'bundle-delete': {
      const index = state.workspace.bundles.findIndex(bundle => bundle.id === state.activeBundle);
      if (index < 0) return;
      return change('Bundle updated.', () => {
        if (control.dataset.action === 'bundle-remove-item') {
          state.workspace.bundles[index].items.splice(Number(control.dataset.index), 1);
        } else {
          state.workspace.bundles.splice(index, 1);
          state.activeBundle = '';
        }
      });
    }
    case 'archive-asset':
    case 'restore-asset': {
      const asset = state.workspace.assets.find(item => item.id === control.dataset.image);
      if (asset) return change('Image library updated. Existing uses were kept.', () => {
        asset.archived = control.dataset.action === 'archive-asset';
      });
      return;
    }
    case 'insert-block': return insertBlock(state.workspace.blocks.find(block => block.id === control.dataset.block));
    case 'choose-asset': return change('Image selected.', () => {
      assignAsset(state.workspace.assets.find(item => item.id === control.dataset.image));
    });
    case 'import-photo': return change('Product photo added.', () => {
      const product = state.catalog.find(item => item.id === control.dataset.image);
      if (!safeImage(product?.featuredImage?.url)) return;
      let asset = state.workspace.assets.find(item => item.product === product.id);
      if (!asset) {
        asset = {id: uid(), product: product.id, name: product.title, alt: product.title, folder: '', url: product.featuredImage.url};
        state.workspace.assets.push(asset);
      }
      if (!assignAsset(asset)) state.assetFolder = 'unfiled';
    });
  }
}

async function stageGuide() {
  const review = state.guideReview;
  if (state.guideBusy || state.storefrontSource !== 'saved' || !review || !state.connected || shop !== guidePreviewStore) return;
  state.guideBusy = true;
  review.status = 'Staging the saved Guide…';
  updateGuideActions(review);
  try {
    const revision = await stageGuidePreview(gql, review.candidate);
    review.status = 'The theme preview now shows saved version ' + revision + '.';
    if (review.publicationPage) review.publicationPage.staged = JSON.parse(review.candidate.value);
  } catch (error) {
    review.status = 'Guide preview could not be staged. ' + error.message;
  } finally {
    state.guideBusy = false;
    updateGuideActions(review);
  }
}

function updateGuideActions(review) {
  const stage = app.querySelector('[data-action="stage-guide"]');
  if (stage) stage.disabled = state.guideBusy;
  const current = state.guideReview;
  const status = app.querySelector('[data-guide-status]');
  if (status && review === current) status.textContent = review.status;
  const publication = app.querySelector('[data-publication-controls]');
  if (publication && current) {
    publication.innerHTML = guidePublicationControls(current);
    app.querySelector('[data-publication-status]').textContent = current.publicationStatus || '';
  }
}

async function guidePublication(operation) {
  const review = state.guideReview;
  if (state.guideBusy || state.storefrontSource !== 'saved' || !review || !state.connected || shop !== guidePreviewStore) return;
  const confirmations = {'ask-publish': 'publish', 'ask-hide': 'rollback', 'ask-restore': 'restore'};
  if (Object.hasOwn(confirmations, operation) || operation === 'cancel') {
    const previous = review.confirmation;
    review.confirmation = confirmations[operation] || null;
    updateGuideActions(review);
    const button = review.confirmation ? 'cancel' : Object.keys(confirmations).find(key => confirmations[key] === previous);
    app.querySelector('[data-operation="' + button + '"]')?.focus();
    return;
  }
  const checking = operation === 'check';
  const publishing = operation === 'publish';
  const restoring = operation === 'restore';
  if (!checking && !publishing && !restoring && operation !== 'rollback') return;
  if (!checking && (!review.publicationPage || review.confirmation !== operation)) return;
  const restoreFocus = app.querySelector('[data-publication-controls]')?.contains(document.activeElement);
  state.guideBusy = true;
  review.publicationStatus = checking ? 'Checking the Shopify development Page…' :
    publishing ? 'Publishing the saved Guide to the dev store…' : restoring ?
      'Restoring the previous Guide publication…' : 'Hiding the Guide on the dev store…';
  updateGuideActions(review);
  try {
    const page = checking ? await readGuidePublication(gql) :
      restoring ? await restorePreviousGuide(gql, review.publicationPage) :
        await changeGuidePublication(gql, review.publicationPage, publishing ? review.candidate : undefined);
    review.publicationPage = page;
    const revision = guideReleaseRevision(page.release?.jsonValue);
    review.publicationStatus = page.isPublished ? (revision ? 'Saved version ' + revision + ' is published on the dev storefront.' :
      'This Page is visible in Shopify without a Siphon release.') : (checking ? 'The development Page is hidden.' :
      'The development Page is hidden again. The saved Guide is intact.');
  } catch (error) {
    review.publicationPage = null;
    review.publicationStatus = error.message;
  } finally {
    state.guideBusy = false;
    review.confirmation = null;
    updateGuideActions(review);
    if (restoreFocus && review === state.guideReview && state.storefrontSource === 'saved') {
      app.querySelector('[data-publication-controls] :is(a, button)')?.focus();
    }
  }
}

function showPrivatePage(pageId, anchor = '') {
  if (state.preview !== 'private-preview' || !state.lastSaved.steps.some(step => step.id === pageId)) return;
  if (pageId === state.previewPageId && anchor) {
    app.querySelector('.wp-private-preview iframe')?.contentDocument?.getElementById(anchor)?.scrollIntoView();
    return;
  }
  state.previewPageId = pageId;
  state.privateAnchor = anchor;
  render();
}

function closePreview() {
  const opener = state.preview;
  state.preview = false;
  state.previewPageId = '';
  state.guideReview = null;
  render();
  app.querySelector('[data-action="' + opener + '"]')?.focus();
}

app.addEventListener('click', event => {
  const control = event.target.closest('[data-edit], [data-action]');
  if (control?.dataset.edit) edit(control);
  else if (control) action(control);
  else if (!event.target.closest('[contenteditable], input, select, textarea, summary, .wp-grip')) {
    const node = event.target.closest('#canvas [data-node]');
    if (node && node.dataset.node !== state.selection) selection(node.dataset.node, true);
  }
});

app.addEventListener('focusin', event => {
  const node = event.target.closest('#canvas [data-inline]')?.closest('[data-node]');
  if (!node || node.dataset.node === state.selection || state.moving) return;
  const previous = findNode(state.selection);
  previous?.classList.remove('wp-selected');
  previous?.querySelector(':scope > .wp-node-bar [data-edit="select"]')?.setAttribute('aria-pressed', 'false');
  state.selection = node.dataset.node;
  state.tab = 'Content';
  node.classList.add('wp-selected');
  node.querySelector(':scope > .wp-node-bar [data-edit="select"]').setAttribute('aria-pressed', 'true');
  app.querySelector('.wp-selection-path').innerHTML = selectionPath(page(), state.selection);
  app.querySelector('#wp-inspector')?.replaceWith(
    document.createRange().createContextualFragment(inspector(page(), context())));
});

app.addEventListener('pointerover', event => {
  if (event.pointerType === 'touch' || drag?.active) return;
  const node = event.target.closest('#canvas [data-node]');
  const pointed = app.querySelector('#canvas .wp-pointed');
  if (pointed === node) return;
  pointed?.classList.remove('wp-pointed');
  node?.classList.add('wp-pointed');
});

app.addEventListener('pointerout', event => {
  if (event.target.closest('#canvas') && !event.relatedTarget?.closest?.('#canvas')) {
    app.querySelector('#canvas .wp-pointed')?.classList.remove('wp-pointed');
  }
});

app.addEventListener('cancel', event => {
  if (event.target.matches('dialog')) {
    event.preventDefault();
    closePreview();
  }
}, true);

function refreshSectionLabels() {
  for (const [index, section] of page().sections.entries()) {
    const control = app.querySelector('[data-rail-section="' + CSS.escape(section.id) + '"] button');
    if (!control) continue;
    const label = firstSectionText(section) || section.name || 'Section ' + (index + 1);
    control.textContent = label;
    control.title = label;
  }
}

app.addEventListener('submit', event => {
  if (event.target.matches('[data-bundle-new], [data-block-rename]')) {
    event.preventDefault();
    const name = String(new FormData(event.target).get('name') || '').trim();
    if (!name) return feedback('Enter a name.');
    if (event.target.matches('[data-bundle-new]')) return change('Bundle created.', () => {
      const bundle = {id: uid(), name, image: '', discountCode: '', availability: 'shopify', items: []};
      (state.workspace.bundles ||= []).push(bundle);
      state.activeBundle = bundle.id;
    });
    const block = state.workspace.blocks.find(block => block.id === event.target.dataset.block);
    if (block) change('Block renamed.', () => { block.name = name; });
    return;
  }
  if (event.target.matches('[data-funnel-form]')) {
    event.preventDefault();
    return manageFunnel('create', new FormData(event.target));
  }
  if (event.target.matches('[data-route-form], [data-map-page-form]')) {
    event.preventDefault();
    return event.target.matches('[data-route-form]') ? submitRoute(event.target) : submitMapPage(event.target);
  }
  if (event.target.matches('[data-folder-form]')) {
    event.preventDefault();
    const name = String(new FormData(event.target).get('name') || '').trim();
    if (!name || state.workspace.folders.some(folder => folder.name.toLowerCase() === name.toLowerCase())) {
      feedback('Use a unique folder name.');
      return;
    }
    change('Folder created.', () => {
      const folder = {id: uid(), name};
      state.workspace.folders.push(folder);
      state.assetFolder = folder.id;
      state.assetSearch = '';
    });
  } else if (event.target.matches('[data-block-form]')) {
    event.preventDefault();
    saveBlock(event.target);
  }
});

app.addEventListener('input', event => {
  if (event.target.matches('.wp-code')) event.target.setCustomValidity('');
  if (event.target.matches('[data-asset-search]')) {
    state.assetSearch = event.target.value;
    refreshAssets();
  }
});

app.addEventListener('change', event => {
  const input = event.target;
  if (input.matches('[data-preview-select]')) return showPrivatePage(input.value);
  if (input.matches('[data-preview-jump]')) return showPrivatePage(state.previewPageId, input.value);
  if (input.matches('[data-route-form] select[name="from"], [data-route-form] select[name="trigger"], [data-route-form] select[name="to"]')) {
    return updateRouteForm(input.form, input.name === 'from');
  }
  if (input.matches('[data-map-page-form] select[name="type"]')) {
    input.form.querySelector('[data-offer-timing]').hidden = !offerTypes.includes(input.value);
    return;
  }
  if (input.matches('[data-bundle-select]')) { state.activeBundle = input.value; return render(); }
  if (input.matches('[data-bundle-field], [data-bundle-quantity]')) {
    const bundle = state.workspace.bundles.find(bundle => bundle.id === state.activeBundle);
    if (!bundle || !input.reportValidity()) return;
    const field = input.dataset.bundleField;
    if (field === 'name' && !input.value.trim()) return feedback('Enter a bundle name.');
    return change('Bundle updated.', () => {
      if (field) bundle[field] = input.value.trim();
      else bundle.items[Number(input.dataset.bundleQuantity)].quantity = Number(input.value);
    });
  }
  if (input.matches('[data-brand-scope]')) { state.brandScope = input.value; return render(); }
  if (input.matches('[data-asset-folder]')) { state.assetFolder = input.value; return render(); }
  if (input.matches('[data-upload]')) return uploadImage(input.files[0]);
  if (input.dataset.assetAlt || input.dataset.assetMove) {
    const asset = state.workspace.assets.find(item => item.id === (input.dataset.assetAlt || input.dataset.assetMove));
    if (!asset) return;
    const updated = change('Image details updated.', () => {
      if (input.dataset.assetAlt) asset.alt = input.value;
      else asset.folder = input.value;
    }, Boolean(input.dataset.assetMove));
    if (updated && input.dataset.assetAlt) {
      input.closest('[data-search-entry]').dataset.searchEntry = asset.name + ' ' + asset.alt;
      refreshAssets();
    }
    return;
  }
  if (input.matches('[data-name]')) {
    change('Funnel name updated.', () => { state.campaign.name = input.value; }, false);
  }
  if (input.dataset.brand) {
    if (!input.reportValidity()) return;
    change('Brand updated.', () => {
      const tokens = state.brandScope === 'workspace' ? state.workspace.brand : state.campaign.brandOverrides;
      tokens[input.dataset.brand] = input.type === 'number' ? Number(input.value) : input.value;
    }, false);
    const inherit = input.closest('.wp2-setting')?.querySelector('[data-action="brand-inherit"]');
    if (inherit) inherit.disabled = false;
    applyBrand();
  }
  if (input.dataset.elementAction) {
    const target = locate(page(), state.selection)?.node;
    const field = input.dataset.elementAction;
    if (!actionElements.includes(target?.type)) return;
    return change('Button action updated.', () => {
      if (field === 'type') {
        if (input.value) target.content.action = {type: input.value};
        else delete target.content.action;
      } else if (target.content.action) target.content.action[field] = input.value;
    }, field === 'type');
  }
  if (input.dataset.box || input.hasAttribute('data-column-width')) {
    if (!input.reportValidity()) return;
    const node = locate(page(), state.selection)?.node;
    if (!node) return;
    if (input.hasAttribute('data-column-width')) {
      return change('Columns resized.', () => resizePair(node, Number(input.dataset.columnWidth), Number(input.value)));
    }
    return change('Spacing updated.', () => {
      const {box: key, side} = input.dataset;
      const layout = node.layout ||= {};
      const initial = key === 'paddingBox' ? layout.padding || 0 : 0;
      const box = layout[key] ||= Object.fromEntries(sides.map(side => [side, initial]));
      if (side === 'unit') box.unit = input.value;
      else if (side === 'linked') {
        box.linked = input.checked;
        if (box.linked) for (const edge of sides) box[edge] = box.top;
      } else for (const edge of box.linked ? sides : [side]) box[edge] = Number(input.value);
    });
  }
  if (!input.dataset.property) return;
  if (input.dataset.property === 'customCss') {
    const {declarations, rejected} = nodeCss(input.value);
    const invalid = declarations.filter(([property, value]) => !CSS.supports(property, value)).map(([property]) => property);
    input.setCustomValidity([...rejected, ...invalid].length ? 'Check the CSS declarations and use supported local styles.' : '');
  }
  if (!input.checkValidity()) { input.reportValidity(); return; }
  const key = input.closest('[data-inspect]').dataset.inspect;
  const target = locate(page(), key)?.node;
  if (!target) return;
  const path = input.dataset.property.split('.');
  const value = input.multiple ? [...input.selectedOptions].map(option => option.value)
    : input.type === 'checkbox' ? input.checked
      : input.type === 'number' && input.value !== '' ? Number(input.value) : input.value;
  const color = path[0] === 'style' && ['background', 'color', 'borderColor', 'actionColor'].includes(path[1]);
  const updated = change('Inspector updated.', () => {
    if (path[0] === 'item') target.content.items[Number(path[1])][Number(path[2])] = value;
    else if (path.length === 1) target[path[0]] = value;
    else {
      (target[path[0]] ||= {})[path[1]] = path[1] === 'fontWeight' && value ? Number(value) : value;
      if (color) delete target.style[path[1] + 'Token'];
      if (path[1] === 'products') target.content.showDefault = false;
      if (path[1] === 'url' && target.type === 'image') delete target.content.assetId;
    }
  }, false);
  if (!updated) return;
  if (color) return render();
  refreshSectionLabels();
  if (linkedRoot(page(), key)) {
    render();
    return;
  }
  const onCanvas = findNode(key);
  if (onCanvas && !state.moving) {
    const updated = document.createElement('template');
    updated.innerHTML = renderNode(locate(page(), key).node, context());
    const next = updated.content.firstElementChild;
    onCanvas.style.cssText = next.style.cssText;
    const bar = onCanvas.firstElementChild;
    const nextBar = next.firstElementChild;
    const select = bar.querySelector('[data-edit="select"]');
    const nextSelect = nextBar.querySelector('[data-edit="select"]');
    select.textContent = nextSelect.textContent;
    select.setAttribute('aria-label', nextSelect.getAttribute('aria-label'));
    bar.querySelector('small')?.remove();
    const visibility = nextBar.querySelector('small');
    if (visibility) bar.append(visibility);
    const body = onCanvas.querySelector(':scope > .wp-content');
    if (body) body.replaceWith(next.querySelector(':scope > .wp-content'));
  }
  if (target.kind === 'page') {
    app.querySelector('.wp-toolbar strong').textContent = target.name;
    app.querySelector('.wp-toolbar small').textContent = target.path || 'No path set';
    app.querySelector('.page-card.active strong').textContent = target.name;
  }
});

let inlineBefore = null;

app.addEventListener('input', event => {
  const input = event.target;
  if (!input.dataset.inline) return;
  const key = input.closest('[data-node]').dataset.node;
  const target = locate(page(), key)?.node;
  if (!target) return;
  const field = input.dataset.inline;
  const text = input.innerText;
  if (text === target.content[field]) return;
  inlineBefore ||= clone(snapshot());
  target.content[field] = text;
  refreshSectionLabels();
  writeDraft('Copy updated.');
  const matchingInput = app.querySelector('[data-inspect="' + CSS.escape(key) + '"] [data-property="content.' + field + '"]');
  if (matchingInput) matchingInput.value = text;
});

app.addEventListener('focusout', event => {
  if (!event.target.dataset.inline || !inlineBefore) return;
  if (signature(inlineBefore.campaign) !== signature(state.campaign)) {
    const source = event.target.closest('[data-node]')?.dataset.node;
    const shared = linkedRoot(page(), source);
    propagateBlocks(state.campaign, state.workspace, inlineBefore.campaign);
    if (shared) {
      for (const input of app.querySelectorAll('#canvas [data-inline]')) {
        const key = input.closest('[data-node]').dataset.node;
        const updated = locate(page(), key)?.node.content?.[input.dataset.inline];
        if (typeof updated === 'string' && input.innerText !== updated) input.innerText = updated;
      }
      refreshSectionLabels();
    }
    changes.push(inlineBefore);
    writeDraft('Copy updated.');
  }
  inlineBefore = null;
  updateStatus();
});

app.addEventListener('keydown', event => {
  if (event.key === 'Escape' && event.target.closest('.wp-section-menu')) {
    const toggle = event.target.closest('.wp-section-menu').querySelector('[aria-expanded="true"]');
    if (toggle) {
      toggle.nextElementSibling.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
      event.preventDefault();
      return;
    }
  }
  if (event.key === 'Escape' && !state.preview && (state.inspectorOpen || state.drawer) && event.target.closest('.wp-inspector')) {
    state.inspectorOpen = false;
    state.drawer = null;
    render();
    app.querySelector('.wp-toolbar [data-edit="inspector"]')?.focus({preventScroll: true});
    return;
  }
  if (event.key === 'Escape' && state.moving && !state.preview) {
    state.moving = '';
    render();
    return;
  }
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'z' ||
      event.target.closest('input, textarea, select, [contenteditable]')) return;
  event.preventDefault();
  restore(event.shiftKey ? 'redo' : 'undo');
});

let drag = null;
let dragFrame = 0;

function startDrag(event) {
  if (drag.active) return true;
  if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return false;
  drag.active = true;
  showDestinations(drag.source);
  return true;
}

function dragDestination(event, sourceId) {
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  const direct = hit?.closest('.wp-drop-ready');
  if (direct) return direct;
  const kind = locate(page(), sourceId)?.node.kind;
  const railEntry = kind === 'section' && hit?.closest('[data-rail-section]');
  if (railEntry) {
    const bounds = railEntry.getBoundingClientRect();
    const slot = event.clientY >= bounds.top + bounds.height / 2 ? railEntry.nextElementSibling : railEntry.previousElementSibling;
    return slot?.classList.contains('wp-drop-ready') ? slot : null;
  }
  const sibling = hit?.closest('.wp-' + kind);
  if (!sibling) return null;
  const bounds = sibling.getBoundingClientRect();
  const horizontal = kind === 'column' && state.device === 'desktop' && innerWidth > 720;
  const after = horizontal ? event.clientX >= bounds.left + bounds.width / 2
    : event.clientY >= bounds.top + bounds.height / 2;
  const slot = after ? sibling.nextElementSibling : sibling.previousElementSibling;
  return slot?.classList.contains('wp-drop-ready') ? slot : null;
}

app.addEventListener('pointerdown', event => {
  const handle = event.target.closest('[data-resize-column]');
  if (!handle || event.button !== 0) return;
  const column = handle.closest('.wp-column');
  const rowElement = column.parentElement.closest('.wp-row');
  const model = locate(page(), rowElement.dataset.node)?.node;
  const index = Number(handle.dataset.resizeColumn);
  if (!model || linkedRoot(page(), model.id)) return;
  event.preventDefault();
  const columns = [...column.parentElement.children].filter(child => child.matches('.wp-column'));
  const width = columns.reduce((value, element) => value + element.getBoundingClientRect().width, 0);
  if (!width) return;
  const shares = columnShares(model);
  const initial = columns.map(column => column.style.getPropertyValue('--column-share'));
  const left = shares[index];
  const total = left + shares[index + 1];
  const start = event.clientX;
  let requested = left;
  const redraw = value => {
    columns.forEach((column, index) => column.style.setProperty('--column-share', shares[index]));
    columns[index].style.setProperty('--column-share', value);
    columns[index + 1].style.setProperty('--column-share', total - value);
  };
  const reset = () => columns.forEach((column, index) => column.style.setProperty('--column-share', initial[index]));
  handle.setPointerCapture(event.pointerId);
  const controller = new AbortController();
  const options = {signal: controller.signal};
  handle.addEventListener('pointermove', move => {
    requested = Math.min(total - 1, Math.max(1, left + (move.clientX - start) / width * 100));
    redraw(requested);
  }, options);
  handle.addEventListener('pointerup', () => {
    controller.abort();
    if (Math.abs(requested - left) > .1) change('Columns resized.', () => resizePair(model, index, requested));
    else reset();
  }, options);
  handle.addEventListener('lostpointercapture', () => { controller.abort(); reset(); }, options);
});
app.addEventListener('keydown', event => {
  const handle = event.target.closest('[data-resize-column]');
  if (!handle || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const rowElement = handle.closest('.wp-column').parentElement.closest('.wp-row');
  const model = locate(page(), rowElement.dataset.node)?.node;
  if (!model || linkedRoot(page(), model.id)) return;
  const index = Number(handle.dataset.resizeColumn);
  event.preventDefault();
  change('Columns resized.', () => resizePair(model, index, columnShares(model)[index] + (event.key === 'ArrowLeft' ? -1 : 1)));
  findNode(model.columns[index].id)?.querySelector('[data-resize-column]')?.focus();
});

app.addEventListener('pointerdown', event => {
  if (!event.target.matches('.wp-grip') || event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  event.target.setPointerCapture(event.pointerId);
  const owner = event.target.closest('[data-node], [data-rail-section]');
  drag = {
    id: event.pointerId, source: owner.dataset.node || owner.dataset.railSection,
    x: event.clientX, y: event.clientY, active: false,
  };
});

function highlightDrop() {
  app.querySelector('.wp-drop-over')?.classList.remove('wp-drop-over');
  dragDestination(drag.point, drag.source)?.classList.add('wp-drop-over');
}

function scrollDuringDrag() {
  const y = drag.point.clientY;
  const margin = 56;
  const speed = y < margin ? -Math.ceil((margin - y) / 3) :
    y > innerHeight - margin ? Math.ceil((y - innerHeight + margin) / 3) : 0;
  if (speed) {
    window.scrollBy(0, speed);
    highlightDrop();
  }
  dragFrame = requestAnimationFrame(scrollDuringDrag);
}

function endDrag() {
  cancelAnimationFrame(dragFrame);
  dragFrame = 0;
  drag = null;
}

app.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId || !startDrag(event)) return;
  drag.point = {clientX: event.clientX, clientY: event.clientY};
  highlightDrop();
  if (!dragFrame) dragFrame = requestAnimationFrame(scrollDuringDrag);
});

app.addEventListener('pointerup', event => {
  if (drag?.id !== event.pointerId) return;
  const {source} = drag;
  const slot = startDrag(event) ? dragDestination(event, source) : null;
  endDrag();
  relocate(source, slot);
  showDestinations(state.moving, true);
});

function cancelDrag(event) {
  if (drag?.id !== event.pointerId) return;
  endDrag();
  showDestinations(state.moving, true);
}

app.addEventListener('pointercancel', cancelDrag);
app.addEventListener('lostpointercapture', cancelDrag);

load();
