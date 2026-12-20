import {actionDestination, routeDestination, sectionAnchor} from './element-actions.mjs';
import {firstSectionText} from './editor-model.mjs';

const fragment = value => typeof value === 'string' && /^[\w-]+$/.test(value) ? value : '';
const sectionSlug = section => firstSectionText(section).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function previewAnchors(page) {
  const anchors = new Map();
  for (const section of page.sections) {
    for (const alias of [sectionAnchor(section.id), section.anchor, section.anchorId, sectionSlug(section)]) {
      if (fragment(alias) && !anchors.has(alias)) anchors.set(alias, sectionAnchor(section.id));
    }
  }
  return anchors;
}

export function previewTarget(value, funnel, page) {
  if (typeof value !== 'string') return null;
  const href = value.trim();
  const [path, hash] = href.split('#');
  if (path && !/^\/(?:pages|products|blogs)\/[\w/-]+$/.test(path)) return null;
  if (!path && !hash) return null;
  const target = path ? funnel.steps.find(step => step.path === path) : page;
  if (!target) return null;
  const anchor = hash ? previewAnchors(target).get(fragment(hash)) : '';
  return hash && !anchor ? null : {pageId: target.id, anchor};
}

export function previewAction(content, funnel, page) {
  const action = content.action;
  if (!action) return previewTarget(content.url, funnel, page);
  if (action.type === 'go_page') return funnel.steps.some(step => step.id === action.pageId) ? {pageId: action.pageId, anchor: ''} : null;
  if (action.type === 'route') {
    const target = routeDestination(funnel, page, action.routeId);
    return target ? {pageId: target.id, anchor: ''} : null;
  }
  if (action.type === 'go_url' || action.type === 'scroll') {
    return previewTarget(actionDestination(action, funnel, page), funnel, page);
  }
  return null;
}
