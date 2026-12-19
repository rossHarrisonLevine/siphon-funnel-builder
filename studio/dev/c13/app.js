import {childKey, childKind, column, copy as clone, element, history, id as uid,
  firstSectionText, locate, migrate, migrateSection, move, nodeCss, row, schema, section as blankSection} from './editor-model.mjs?rev=c05';
import {esc, inspector, renderNode, sectionList, selectionPath} from './editor-view.mjs?rev=c06';
import {brandDefault, effectiveBrand, encodeImage, hydrateBlocks, instantiate, linkedRoot, migrateBrand,
  propagateBlocks, safeImage, sourceTree, walk, workspaceBytes, workspaceDefault, workspaceLimit} from './workspace.mjs?rev=c05';
import {assetPanel, brandPanel, libraryPanel} from './workspace-view.mjs?rev=c05';

import {availablePath, branchTypes, insertOnRoute, routeError} from './funnel-map.mjs?rev=c05';
import {guidePreviewStore, prepareSavedGuide, stageGuidePreview} from './native-guide-preview.mjs?rev=c09';
import {changeGuidePublication, guideCandidateSnapshot, guideReleaseRevision, guideStorefrontUrl, guideThemeEditorUrl,
  guideThemeStartUrl, readGuidePublication, restorePreviousGuide, sameGuide} from './guide-publication.mjs?rev=c13';
import {compileStorefrontPage, storefrontPreviewDocument} from './storefront-render.mjs';
import {renderFunnelMap} from './funnel-map-view.mjs?rev=c05';

const API='shopify:admin/api/2026-10/graphql.json';
const app=document.querySelector('#app');

const slug=x=>String(x||'funnel').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')||'funnel';
const section=(type,values={})=>({id:uid(),type,heading:'',body:'',button:'',url:'',items:[],products:[],image:'',...values});
const templates=[
 ['Conversion','hero','Centered hero','Promise, supporting copy, one action',{heading:'Make every throw yours.',body:'The parts that make your yoyo feel like your yoyo.',button:'Shop MODERN YOYO PADS',url:'/collections/pads'}],
 ['Conversion','hero','Offer hero','A product offer with a clean CTA',{heading:'Fresh response for the yoyos you already love.',body:'Choose the feel. Refresh the response. Keep throwing.',button:'Choose your pads',url:'/collections/pads'}],
 ['Proof','benefits','Three benefits','Three reasons a buyer should care',{heading:'Built around how you throw',items:[['Choose your feel','A clear starting point for the response you want.'],['Keep favorite throws alive','Small maintenance parts can change the whole experience.'],['Made for real use','Designed for the throws you come back to.']]}],
 ['Commerce','products','Product grid','A live Shopify product selection',{heading:'Choose your setup',body:'Select live products from Shopify in the right panel.'}],
 ['Proof','testimonial','Player quote','A clear statement of social proof',{heading:'Player name',body:'Add an approved customer or player quote here.',items:[['Source note','Use only a cleared, supportable quote before publishing.']]}],
 ['Proof','faq','FAQ','Answer the last purchase questions',{heading:'Before you choose',items:[['Will these fit my yoyo?','Size C is a strong indicator, not proof of fit. Check the pad well and maker guidance.'],['What does color mean?','Color is a label in the MODERN YOYO PADS system. It does not cause softness or hardness.']]}],
 ['Story','image','Image feature','Image plus a sharp message',{heading:'Show the detail',body:'Choose an image from the asset library or paste an image URL.'}],
 ['Conversion','cta','Closing CTA','A final action without clutter',{heading:'Give your throw fresh response',body:'Pick the feel that fits your yoyo and get back to the trick.',button:'Choose MODERN YOYO PADS',url:'/collections/pads'}],
 ['Structure','header','Minimal header','Brand plus one navigation action',{heading:'HOLLYWOOD MODERN YOYOS',button:'Shop pads',url:'/collections/pads'}],
 ['Structure','footer','Simple footer','Brand close and support line',{heading:'Make it yours.',body:'Hollywood Modern Yoyos'}],
 ['Proof','text','Guarantee','Explain the terms of an existing guarantee',{heading:'Guarantee',body:'Add your approved terms and eligibility.'}],
 ['Proof','benefits','Comparison','Compare two options with concrete tradeoffs',{heading:'Compare your options',items:[['Option A','Describe when this option fits.'],['Option B','Describe when this option fits.']]}],
 ['Story','image','UGC story','Introduce a customer photo and its context',{heading:'How players use it',body:'Add a photo and a cleared customer story.'}],
 ['Conversion','split-hero','Two-column hero','Offer copy beside a product image',{heading:'Refresh your response',body:'Find pads that fit the yoyo you already love.',button:'Shop pads',url:'/collections/pads'}],
 ['Story','text','Problem and solution','Start with a maintenance problem',{heading:'When binds start slipping',body:'Inspect the response pads for wear and confirm the pad well dimensions before choosing replacements.'}],
 ['Commerce','offer','Product offer','Feature one product and its action',{heading:'Choose your response',body:'Select a Shopify product for this offer.',button:'Shop pads',url:'/collections/pads'}],
 ['Story','benefits','How it works','Explain the maintenance process',{heading:'Refresh your pads in three steps',items:[['Check','Confirm your pad well dimensions.'],['Choose','Pick a pad that suits your response preference.'],['Replace','Follow the yoyo maker’s installation guidance.']]}],
 ['Proof','benefits','Reviews','Group approved customer reviews',{heading:'Player reviews',items:[['Approved review','Add the cleared quote and attribution.']]}],
 ['Proof','text','Credibility and proof','Add fit evidence or product details',{heading:'Check the fit',body:'Add the measured dimensions and cite the source for each compatibility claim.'}],
 ['Conversion','cta','CTA banner','Place a single action between sections',{heading:'Find your pads',button:'Browse pads',url:'/collections/pads'}]
].map(([category,type,name,description,values])=>({id:name.toLowerCase().replaceAll(' ','-'),category,type,name,description,values}));

function seed(){
 const guide={id:uid(),name:'Yoyo Pad Maintenance Guide',type:'Pre-sale page',path:'/pages/yoyo-pad-maintenance',sections:[section('hero',{heading:'Yoyo pad maintenance',body:'Learn when response pads need replacing, how to check fit, and how to choose a feel that matches your throw.',button:'Choose MODERN YOYO PADS',url:'/products/hollywood-pads-19mm-clear-slim-pads'}),section('benefits',{heading:'Start with the question you actually have',items:[['When do I need new pads?','Use the guide to inspect response before assuming the whole yoyo is worn out.'],['Will 19 mm pads fit?','Size C is a strong indicator, not proof of fit. Check the pad well and maker guidance.'],['Which hardness should I choose?','Use response feel and binding preference to choose a starting point.']]}),section('text',{heading:'A worn response system does not mean a worn-out yoyo',body:'Pads and bearings are the small parts that control the moment your string catches. Start with the response issue you feel, then choose the maintenance part that addresses it.'}),section('faq',{heading:'Pad fit basics',items:[['What does 19 mm mean?','It describes the Outside Diameter of a standard pad. Most modern yoyos use this size, but the pad well is the final check.'],['What about flowable silicone?','Some yoyos are designed for flowable silicone rather than replacement pads.'],['Does color tell me the hardness?','No. Color is a label in the MODERN YOYO PADS system, not a cause of softness or hardness.']]})]};
 const sale={id:uid(),name:'MODERN YOYO PADS Sales Page',type:'Sales page',path:'/products/hollywood-pads-19mm-clear-slim-pads',sections:[section('hero',{heading:'MODERN YOYO PADS',body:'Replacement pads made to help you make every throw yours.',button:'Choose your pads',url:'/cart'}),section('benefits',{heading:'Choose by feel, not guesswork',items:[['Start with your response','Softer pads generally offer more grip. Firmer pads can feel cleaner and more controlled.'],['Check the pad well','Measure Inner Diameter, Outer Diameter, and thickness when fit is uncertain.'],['Keep your favorite throw alive','Fresh pads can restore the response you remember from a yoyo you already love.']]}),section('products',{heading:'Choose your MODERN YOYO PADS',body:'Select a current Shopify product, variant, and quantity.',products:[]}),section('testimonial',{heading:'Built for champions. Made for your everyday throw.',body:'Use approved player feedback here.',items:[['Approval required','Replace this placeholder with a cleared, supportable source before publishing.']]}),section('cta',{heading:'Give your throw fresh response',body:'Choose your pads and take them to cart.',button:'Add pads to cart',url:'/cart'})]};
 const upsell={id:uid(),name:'Discounted Yoyo Upsell',type:'Post-cart upsell',path:'/pages/yoyo-upsell',sections:[section('hero',{heading:'Add a yoyo while you are here?',body:'One relevant offer after a pad purchase. Configure the actual customer-facing price before publishing.',button:'Configure the offer',url:'/cart'}),section('text',{heading:'One useful offer, then stop',body:'This page makes one relevant yoyo offer after the pad purchase. Add a downsell only when it genuinely helps a buyer choose.'})]};
 return {id:uid(),name:'Pads maintenance funnel',brand:clone(brandDefault),steps:[guide,sale,upsell],connections:[{id:uid(),from:guide.id,to:sale.id,kind:'Next page'},{id:uid(),from:sale.id,to:upsell.id,kind:'Post-cart upsell'}],revision:0,revisions:[]};
}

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
  device: 'desktop', storefrontDevice: 'desktop', drawer: null, tab: 'Content', preview: false, moving: '',
  storefrontSource: 'draft', guideReview: null, guideBusy: false,
  editingRoute: -1, status: 'Loading Siphon…', connected: false,
  saving: false, handle: '', base: '', revisionDirty: false,
  workspace: workspaceDefault(), workspaceStamp: null,
  brandScope: 'workspace', assetFolder: '', assetSearch: '', uploading: false,

};
const changes = history();
const page = () => state.campaign.steps[state.selectedPage];
const context = () => ({...state, page: page()});
const shop = new URLSearchParams(location.search).get('shop');
const draftKey = 'siphon-studio-draft:' + (shop || 'standalone');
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
  for (const [key, value] of Object.entries(tokens)) document.documentElement.style.setProperty('--' + key, value);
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

function draft() {
  try { return JSON.parse(localStorage.getItem(draftKey)); }
  catch { return null; }
}

async function load() {
  const savedDraft = draft();
  try {
    let after = null;
    const records = [];
    do {
      const data = await gql(loadQuery, {after});
      state.catalog = data.products.nodes;
      for (const entry of data.metaobjects.nodes) {
        try {
          const value = entry.values.payload;
          const payload = typeof value === 'string' ? JSON.parse(value) : value;
          if (entry.handle === workspaceHandle.handle) {
            if (payload?.workspace?.schema !== 1) throw Error('The workspace document cannot be read.');
            state.workspace = {...workspaceDefault(), ...payload.workspace};
            state.workspaceStamp = entry.updatedAt;
          } else if (payload?.campaign) records.push({...entry, payload});
        } catch (error) {
          if (entry.handle === workspaceHandle.handle) throw error;
          records.push({...entry, invalid: true});
        }
      }
      const info = data.metaobjects.pageInfo;
      after = info.hasNextPage ? info.endCursor : null;
    } while (after);
    const candidates = records.filter(entry => entry.handle === savedDraft?.handle || entry.payload?.studio === true ||
      entry.payload?.campaign?.name === 'Pads maintenance funnel');
    if (candidates.length > 1) throw Error('Multiple Studio records match. Resolve the record selection before saving.');
    const legacy = records.filter(entry => entry.payload?.schema === 3);
    const record = candidates[0] || (legacy.length === 1 ? legacy[0] : null);
    if (!record && records.length) {
      throw Error('Studio could not identify the saved funnel. Shopify saving is disabled.');
    }
    if (record?.invalid) throw Error('The selected Shopify funnel could not be read.');
    if (record?.payload.schema > schema) throw Error('This funnel requires a newer version of Studio.');
    const raw = record?.payload.campaign || seed();
    state.handle = record?.handle || '';
    state.updatedAt = record?.updatedAt || null;
    state.payload = record?.payload || {};
    state.base = state.updatedAt || String(raw.revision || 0);
    state.campaign = migrate(raw);
    migrateBrand(state.campaign);
    hydrateBlocks(state.campaign, state.workspace);
    state.campaign.connections ||= [];
    state.campaign.revisions ||= [];
    state.connected = true;
    state.status = record?.payload.schema < schema ? 'Saved funnel loaded. Save a revision to apply the migration.' : 'Ready';
    state.revisionDirty = !record || record.payload.schema < schema;
    if (!state.campaign.steps.length) throw Error('The saved funnel has no pages.');
  } catch (error) {
    state.connected = false;
    state.campaign = migrate(seed());
    migrateBrand(state.campaign);
    state.status = 'Local preview. Shopify unavailable: ' + error.message;
  }
  state.lastSaved = clone(state.campaign);
  state.savedWorkspace = clone(state.workspace);
  state.savedSignature = state.revisionDirty ? null : signature(state.campaign);
  if ((savedDraft?.campaign || savedDraft?.workspace) && savedDraft.handle === state.handle &&
    savedDraft.base === state.base && (savedDraft.workspaceStamp || null) === state.workspaceStamp) {
    try {
      if (savedDraft.workspace?.schema === 1) state.workspace = savedDraft.workspace;
      const recovered = savedDraft.campaign ? migrate(savedDraft.campaign) : state.campaign;
      if (recovered.steps.length) {
        state.campaign = recovered;
        migrateBrand(state.campaign);
        hydrateBlocks(state.campaign, state.workspace);
        state.status = 'Local draft restored.';
      }
    } catch {
      state.status = 'The local draft could not be restored.';
    }
  } else if (savedDraft?.campaign || savedDraft?.workspace) {
    state.draftConflict = true;
    state.status = 'A draft from a different Shopify revision is stored in this browser. It was retained.';
  }
  state.selection = page().id;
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
  if (state.draftConflict) {
    state.status += ' The older browser draft is retained; save a Shopify revision to keep these edits.';
  } else {
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        handle: state.handle, base: state.base, campaign: funnelDirty() ? state.campaign : null,
        workspaceStamp: state.workspaceStamp, workspace: workspaceDirty() ? state.workspace : null,
      }));
      if (dirty()) state.status += ' Draft saved in this browser. Choose Save version to keep it in Shopify.';
    } catch {
      state.status += ' Browser draft storage unavailable.';
    }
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

function newPage({branch, from, routeIndex = -1} = {}) {
  const onRoute = routeIndex !== -1;
  if (branch && (!branchTypes.includes(branch) || !state.campaign.steps.some(step => step.id === from))) return;
  change(onRoute ? 'Page inserted.' : branch ? 'Branch added.' : 'Page added.', () => {
    const bundle = branch === 'Super Pack bundle';
    const name = bundle ? 'Super Pack Bundle Builder' : branch || 'New funnel page';
    const type = bundle || !branch ? 'Sales page' : branch;
    const content = bundle ? [
      section('hero', {heading: 'Don’t Buy Another Yoyo. Breathe New Life Into The Yoyos You Already Own!',
        body: 'Build the maintenance kit your current throws actually need.', button: 'Make your bundle now', url: '/cart'}),
      section('products', {heading: 'Build your Super Pack', body: 'Add pads and bearings from live Shopify inventory.'}),
    ] : branch === 'Split test (planned)' ? [] : [section('hero', {heading: branch || 'Your page headline'})];
    const path = availablePath(state.campaign.steps, bundle ? '/pages/super-pack' : '/pages/' + slug(branch || 'new-page'));
    const next = {id: uid(), schema, kind: 'page', name, type, path,
      sections: content.map(value => migrateSection(value, value.id))};
    if (onRoute) {
      if (!insertOnRoute(state.campaign, routeIndex, next, uid())) return feedback('Choose a route between two existing pages.');
      state.editingRoute = -1;
    } else {
      state.campaign.steps.push(next);
      if (branch) state.campaign.connections.push({id: uid(), from, to: next.id,
        kind: branch === 'Split test (planned)' ? 'Branch' : branch});
    }
    if (state.view === 'flow') {
      state.selectedPage = state.campaign.steps.indexOf(next);
      state.selection = next.id;
    } else {
      choosePage(state.campaign.steps.indexOf(next), false);
    }
  });
}

function choosePage(index, repaint = true) {
  state.selectedPage = index;
  state.selection = page().id;
  state.moving = '';
  state.view = 'build';
  state.editingRoute = -1;
  state.drawer = null;
  if (repaint) render();
}

async function save() {
  if (state.saving || !state.connected || !dirty()) return;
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
    if (state.handle && saveFunnel) {
      const current = await gql(revisionQuery, {handle});
      if (current.metaobjectByHandle?.updatedAt !== state.updatedAt) {
        throw Error('This funnel changed in Shopify. Reload before saving another revision.');
      }
    }
    if (saveWorkspace) {
      const current = await gql(revisionQuery, {handle: workspaceHandle});
      if ((current.metaobjectByHandle?.updatedAt || null) !== state.workspaceStamp) {
        throw Error('The workspace changed in Shopify. Reload before saving.');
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
    document.revision = (document.revision || 0) + 1;
    document.revisions.push({revision: document.revision, date: new Date().toISOString(), note: 'Saved from Siphon Studio'});
    const data = await gql(saveQuery, {handle, values: {name: document.name,
      payload: {...state.payload, schema, studio: true, campaign: document}}});
    const result = data.metaobjectUpsert;
    if (result.userErrors.length || !result.metaobject) {
      throw Error(result.userErrors.map(error => error.message).join('; ') || 'Shopify did not return the saved record.');
    }
    state.handle = result.metaobject.handle;
    state.updatedAt = result.metaobject.updatedAt;
    state.base = state.updatedAt || String(document.revision);
    state.lastSaved = document;
    state.savedSignature = signature(document);
    state.campaign.revision = document.revision;
    state.campaign.revisions = document.revisions;
    writeDraft('Saved version ' + document.revision + ' to Shopify.');
  } catch (error) {
    if (workspaceSaved) writeDraft('Workspace saved. Funnel save failed: ' + error.message);
    else state.status = 'Save did not complete: ' + error.message;
  } finally {
    state.saving = false;
    updateStatus();
  }
}

function build() {
  const device = state.device === 'mobile' ? ' mobile' : '';
  return `<div class="builder wp-builder">${rail()}<main class="editor">
    <header class="wp-toolbar"><div><strong>${esc(page().name)}</strong><small>${esc(page().path || 'No path set')}</small></div>
    <div class="wp-actions"><button data-edit="undo" ${changes.canUndo ? '' : 'disabled'}>Undo</button>
    <button data-edit="redo" ${changes.canRedo ? '' : 'disabled'}>Redo</button>
    <button data-edit="inspector">Inspector</button><button data-action="library">Templates</button>
    <button data-action="preview">Preview</button>
    <button data-action="storefront-preview">Storefront preview</button>
    ${['desktop', 'mobile'].map(mode => `<button data-action="device" data-device="${mode}"
      aria-pressed="${state.device === mode}">${mode === 'desktop' ? 'Desktop' : 'Mobile'}</button>`).join('')}</div></header>
    <nav class="wp-selection-path" aria-label="Selection hierarchy">${selectionPath(page(), state.selection)}</nav>
    <p id="wp-move-status" ${state.moving ? '' : 'hidden'}>Choose a highlighted destination or cancel in the inspector.</p>
    <div class="canvas-area"><article class="canvas wp-canvas${device}" id="canvas" tabindex="-1" aria-label="Page canvas">
      ${renderNode(page(), context())}</article></div></main>
    ${state.drawer === 'brand' ? brandPanel(context()) : state.drawer === 'assets' ? assetPanel(context()) :
      state.drawer === 'library' ? libraryPanel(context(), templates) : inspector(page(), state)}</div>`;
}

function preview() {
  if (state.preview === 'storefront-preview') {
    const review = state.guideReview;
    const candidate = state.storefrontSource === 'saved' ? review?.candidate : null;
    const output = candidate?.output || compileStorefrontPage(page(), effectiveBrand(state.workspace, state.campaign), state.workspace.assets);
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
  return `<dialog class="wp-preview" aria-label="Editor preview"><header><strong>Preview: ${esc(page().name)}</strong>
    <button data-action="close-preview">Close preview</button></header>
    <article class="canvas wp-canvas${state.device === 'mobile' ? ' mobile' : ''}">${renderNode(page(), context(), true)}</article>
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
  app.innerHTML = `<div class="studio wp-studio"><header class="topbar">
    <button data-action="build" class="wordmark">SIPHON<span>STUDIO</span></button>
    <span class="wp-build-label">Siphon Dev · C-13</span>
    <input data-name class="funnel-name" aria-label="Funnel name" value="${esc(state.campaign.name)}">
    <nav><button data-action="build">Build</button><button data-action="flow">Funnel</button>
    <button data-action="brand">Brand Kit</button><button data-action="assets">Assets</button></nav>
    <div class="top-actions"><span id="wp-revision"></span>
    <button data-action="recover">Restore saved version</button>
    <button data-action="save" class="save">Save version</button></div></header>
    <p id="wp-status" role="status"></p>
    ${state.view === 'flow' ? renderFunnelMap(state, changes) : build()}${state.preview ? preview() : ''}</div>`;
  updateStatus();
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
}

function updateStatus() {
  const status = app.querySelector('#wp-status');
  if (!status) return;
  const hasEdits = dirty();
  status.textContent = state.status === 'Ready' && state.connected && !hasEdits ? 'All edits saved to Shopify.' : state.status;
  const saveButton = app.querySelector('[data-action="save"]');
  saveButton.disabled = !state.connected || state.saving || !hasEdits;
  saveButton.title = !state.connected ? 'Connect to Shopify Admin to save a version' : state.saving ? 'Saving to Shopify'
    : hasEdits ? 'Save these edits as a new version in Shopify' : 'There are no new edits to save';
  app.querySelector('#wp-revision').textContent = state.campaign.revision
    ? 'Saved version ' + state.campaign.revision : 'No saved version';
  app.querySelector('[data-action="recover"]').hidden = !state.connected || !state.campaign.revision ||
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
  if (action === 'canvas') return (findNode(state.selection)?.querySelector(':scope > .wp-node-bar [data-edit="select"]') ||
    app.querySelector('#canvas'))?.focus();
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
    case 'page': return choosePage(Number(control.dataset.index));
    case 'build': state.view = 'build'; state.drawer = null; return render();
    case 'flow': state.view = 'flow'; state.drawer = null; return render();
    case 'save': return save();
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
    case 'library':
      state.view = 'build';
      state.drawer = control.dataset.action;
      render();
      app.querySelector('.drawer')?.scrollIntoView({block: 'nearest'});
      return;
    case 'close': state.drawer = null; return render();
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
    case 'edit-route':
      state.editingRoute = Number(control.dataset.route);
      render();
      app.querySelector('[data-route-form] select')?.focus();
      return;
    case 'cancel-route': state.editingRoute = -1; return render();
    case 'remove-route': return change('Route removed.', () => {
      state.campaign.connections.splice(state.editingRoute, 1);
      state.editingRoute = -1;
    });
    case 'preview': state.preview = 'preview'; return render();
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

function closePreview() {
  const opener = state.preview;
  state.preview = false;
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
    document.createRange().createContextualFragment(inspector(page(), state)));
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
  if (event.target.matches('[data-branch-form], [data-route-form]')) {
    event.preventDefault();
    const form = event.target;
    const values = new FormData(form);
    const from = String(values.get('from'));
    if (form.matches('[data-branch-form]')) return newPage({branch: String(values.get('branch')), from});
    const index = state.editingRoute;
    const existing = state.campaign.connections[index];
    const route = {from, to: String(values.get('to')), kind: String(values.get('kind'))};
    const error = routeError(state.campaign, route, index);
    if (error) return feedback(error);
    const changed = change('Route updated.', () => {
      if (existing) Object.assign(existing, route);
      else state.campaign.connections.push({id: uid(), ...route});
      state.editingRoute = -1;
    });
    if (!changed) render();
    return;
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
  const updated = change('Inspector updated.', () => {
    if (path[0] === 'item') target.content.items[Number(path[1])][Number(path[2])] = value;
    else if (path.length === 1) target[path[0]] = value;
    else {
      (target[path[0]] ||= {})[path[1]] = value;
      if (path[1] === 'products') target.content.showDefault = false;
      if (path[1] === 'url' && target.type === 'image') delete target.content.assetId;
    }
  }, false);
  if (!updated) return;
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
