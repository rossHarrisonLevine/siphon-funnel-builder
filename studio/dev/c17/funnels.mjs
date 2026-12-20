import {copy, duplicate, element, id, migrate, node, schema} from './editor-model.mjs';
import {focusBlockIllustration} from './reverse-squeeze-media.mjs';

export const funnelRecipes = [
  {
    id: 'blank', name: 'Blank funnel', version: 1, category: 'General',
    description: 'Start with an empty landing page.',
    pages: [{key: 'landing', name: 'Landing Page', type: 'Landing Page'}], routes: [],
  },
  {
    id: 'sales', name: 'Landing → Sales → Thank You', version: 1, category: 'Sales',
    description: 'Introduce an offer, present it, and thank the customer.',
    pages: [
      {key: 'landing', name: 'Landing Page', type: 'Landing Page'},
      {key: 'sales', name: 'Sales Page', type: 'Sales Page'},
      {key: 'thanks', name: 'Thank You', type: 'Thank You'},
    ],
    routes: [
      {key: 'view-offer', from: 'landing', to: 'sales', trigger: 'continue'},
      {key: 'purchase', from: 'sales', to: 'thanks', trigger: 'purchase_completed'},
    ],
  },
  {
    id: 'simple-lead-funnel', name: 'Simple Lead Funnel', version: 1, category: 'Lead generation',
    description: 'Start with a Squeeze Page and a Thank You Page connected by one button.',
    brand: {
      name: 'Neutral starter', ink: '#202938', accent: '#2954a3', paper: '#ffffff',
      yellow: '#e8c872', blue: '#e7efff', purple: '#e7e4f3', radius: 8,
      headingFont: 'System sans', bodyFont: 'System sans',
      typeScale: 'standard', spacing: 16, buttonVariant: 'solid', cardVariant: 'outline',
    },
    pages: [
      {key: 'squeeze', name: 'Squeeze Page', type: 'Form / Opt-In', elements: [
        {type: 'heading', content: {text: 'Get the free guide', tag: 'h1'}},
        {type: 'text', content: {text: 'A quick guide to help you get started.'}},
        {type: 'button', content: {text: 'Continue'}, route: 'continue-to-thanks'},
      ]},
      {key: 'thanks', name: 'Thank You Page', type: 'Thank You', elements: [
        {type: 'heading', content: {text: 'Thank you', tag: 'h1'}},
        {type: 'text', content: {text: 'Thanks for taking the time to stop by.'}},
      ]},
    ],
    routes: [{key: 'continue-to-thanks', from: 'squeeze', to: 'thanks', trigger: 'continue'}],
  },
  {
    id: 'reverse-squeeze-page-funnel', name: 'Reverse Squeeze Page Funnel', version: 1, category: 'Lead',
    description: 'Teach one useful technique, then invite the visitor to opt in for more.',
    source: {title: 'The Funnel Hacker’s Cookbook', author: 'Russell Brunson', year: 2017, printedPage: 206, pdfPage: 235},
    requiredCapabilities: ['CAP-01', 'CAP-02', 'CAP-12'],
    availability: 'preview-only',
    brand: {
      name: 'Neutral focus starter', ink: '#172638', accent: '#215f53', paper: '#f7f9fc',
      yellow: '#eed29e', blue: '#e9edf4', purple: '#dfdced', radius: 12,
      headingFont: 'System sans', bodyFont: 'System sans',
      typeScale: 'standard', spacing: 16, buttonVariant: 'solid', cardVariant: 'outline',
    },
    pages: [
      {key: 'value', name: 'Reverse Squeeze Page', type: 'Form / Opt-In', elements: [
        {type: 'heading', content: {text: 'Make room for one focused task', tag: 'h1'}},
        {type: 'text', content: {text: 'Write down one outcome, silence one distraction, and try a 25-minute work block.'}},
        {type: 'image', content: {url: focusBlockIllustration, alt: 'Three steps: choose one task, silence a notification, and start a timer.'}},
        {type: 'text', content: {text: 'Want the checklist for your next session? This preview follows the opt-in path without collecting an email.'}},
        {type: 'button', content: {text: 'Preview opt-in for the checklist'}, route: 'preview-thanks'},
      ]},
      {key: 'thanks', name: 'Thank You Page', type: 'Thank You', elements: [
        {type: 'heading', content: {text: 'Thanks for trying the focus block', tag: 'h1'}},
        {type: 'text', content: {text: 'For your next session, write the outcome on paper. Put your phone out of reach and open only what you need. When the timer ends, note what you finished.'}},
      ]},
    ],
    routes: [{key: 'preview-thanks', from: 'value', to: 'thanks', trigger: 'continue'}],
  },
];

export const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';

export function createFunnel(name, recipeId = 'blank') {
  const recipe = funnelRecipes.find(item => item.id === recipeId);
  if (!recipe) throw Error('Choose a funnel recipe.');
  return instantiateRecipe(name, recipe);
}

export function instantiateRecipe(name, recipe) {
  const funnelId = id();
  const prefix = slug(name) + '-' + funnelId.slice(0, 8);
  const pageIds = new Map(recipe.pages.map(page => [page.key, id()]));
  const routes = new Map(recipe.routes.map(route => [route.key, {
    id: id(), from: pageIds.get(route.from), to: pageIds.get(route.to), trigger: route.trigger,
  }]));
  const steps = recipe.pages.map(page => {
    const sections = [];
    if (page.elements?.length) {
      const elements = page.elements.map(ingredient => {
        const buttonRoute = routes.get(ingredient.route);
        const content = copy(ingredient.content);
        if (buttonRoute) content.action = {id: id(), type: 'route', routeId: buttonRoute.id};
        return element(ingredient.type, content);
      });
      sections.push(node('section', {
        layout: {padding: 24}, rows: [node('row', {columns: [node('column', {elements})]})],
      }));
    }
    return node('page', {
      name: page.name, type: page.type, path: '/pages/' + prefix + '-' + slug(page.name), sections,
    }, pageIds.get(page.key));
  });
  return {
    id: funnelId, schema, name, steps, connections: [...routes.values()], revision: 0, revisions: [],
    ...(recipe.id === 'blank' ? {} : {sourceRecipe: {
      id: recipe.id, version: recipe.version, name: recipe.name,
      ...(recipe.source ? {source: copy(recipe.source)} : {}),
      ...(recipe.requiredCapabilities ? {requiredCapabilities: copy(recipe.requiredCapabilities)} : {}),
      ...(recipe.availability ? {availability: recipe.availability} : {}),
    }}),
    ...(recipe.brand ? {brandOverrides: copy(recipe.brand)} : {}),
  };
}

export function duplicateFunnel(funnel) {
  const duplicated = migrate(funnel);
  const key = id();
  const pages = new Map();
  duplicated.steps = duplicated.steps.map(page => {
    const next = duplicate(page);
    pages.set(page.id, next.id);
    next.path = '/pages/' + slug(page.name) + '-' + next.id.slice(0, 8);
    return next;
  });
  const routes = new Map();
  duplicated.connections = (duplicated.connections || []).map(route => {
    const next = id();
    routes.set(route.id, next);
    return {...route, id: next, from: pages.get(route.from) || route.from, to: pages.get(route.to) || route.to};
  });
  const oldNodes = new Map(pages);
  const visit = (before, after) => {
    oldNodes.set(before.id, after.id);
    for (const key of ['sections', 'rows', 'columns', 'elements']) {
      before[key]?.forEach((child, index) => visit(child, after[key][index]));
    }
  };
  const remap = item => {
    const action = item.content?.action;
    if (action?.id) action.id = id();
    if (action?.pageId && pages.has(action.pageId)) action.pageId = pages.get(action.pageId);
    if (action?.routeId && routes.has(action.routeId)) action.routeId = routes.get(action.routeId);
    if (action?.sectionId && oldNodes.has(action.sectionId)) action.sectionId = oldNodes.get(action.sectionId);
    for (const key of ['sections', 'rows', 'columns', 'elements']) item[key]?.forEach(remap);
  };
  funnel.steps.forEach((page, index) => visit(page, duplicated.steps[index]));
  duplicated.steps.forEach(remap);
  if (pages.has(duplicated.startPageId)) duplicated.startPageId = pages.get(duplicated.startPageId);
  return {...duplicated, id: key, name: funnel.name + ' copy', revision: 0, revisions: []};
}

export function parseFunnelRecord(entry) {
  const value = entry.values.payload;
  const payload = typeof value === 'string' ? JSON.parse(value) : value;
  if (!payload?.campaign) return null;
  const record = {handle: entry.handle, updatedAt: entry.updatedAt, payload};
  try {
    if (payload.schema > schema) throw Error('Requires a newer Studio version');
    if (!payload.campaign.steps?.length) throw Error('No editable pages');
    record.campaign = migrate(payload.campaign);
  } catch (error) {
    record.problem = error.message;
  }
  return record;
}

export function recordPayload(campaign, existing = {}) {
  return {...existing, schema, studio: true, campaign: copy(campaign)};
}
