import {cartPath} from './bundles.mjs';
import {routeName} from './funnel-map.mjs';

export const actionTypes = [
  ['', 'Link (legacy)'], ['go_page', 'Go to funnel page'], ['go_url', 'Go to URL'],
  ['cart_add', 'Add Shopify product to cart'], ['bundle_add', 'Add bundle to cart'],
  ['open_cart', 'Open cart'], ['start_checkout', 'Start checkout'], ['submit_form', 'Submit form'],
  ['route', 'Trigger funnel route'], ['scroll', 'Scroll to section'],
];

export const actionElements = ['button', 'text-link', 'icon-button', 'add-to-cart', 'bundle-builder'];

const interactiveEvents = ['continue', 'custom', 'offer_accepted', 'offer_declined'];
export function actionRoutes(funnel, page) {
  return (funnel?.connections || []).filter(route => route.from === page.id && interactiveEvents.includes(route.trigger))
    .map(route => [route.id, routeName(route)]);
}

export function sectionAnchor(id) {
  return 'siphon-section-' + Array.from(String(id ?? ''), char => char.codePointAt(0).toString(16)).join('-');
}

export function routeDestination(funnel, page, routeId) {
  const route = (funnel?.connections || []).find(route => route.id === routeId &&
    route.from === page.id && interactiveEvents.includes(route.trigger));
  return route ? (funnel.steps || []).find(step => step.id === route.to) : undefined;
}

export function actionDestination(action, funnel, page, bundles = []) {
  if (!action) return '';
  const pagePath = id => (funnel?.steps || []).find(entry => entry.id === id)?.path || '';
  switch (action.type) {
    case 'go_page': return pagePath(action.pageId);
    case 'go_url': return action.url || '';
    case 'cart_add': return cartPath([{variantId: action.variantId, quantity: 1}]);
    case 'bundle_add': {
      const bundle = bundles.find(bundle => bundle.id === action.bundleId);
      return bundle ? cartPath(bundle.items, bundle.discountCode) : '';
    }
    case 'open_cart': return '/cart';
    case 'start_checkout': return '/checkout';
    case 'scroll': return page.sections.some(section => section.id === action.sectionId) ? '#' + sectionAnchor(action.sectionId) : '';
    case 'route': return routeDestination(funnel, page, action.routeId)?.path || '';
    default: return '';
  }
}

export const icons = {arrow: '→', check: '✓', star: '★', heart: '♥', plus: '+'};
export const iconFor = key => Object.hasOwn(icons, key) ? icons[key] : icons.arrow;
