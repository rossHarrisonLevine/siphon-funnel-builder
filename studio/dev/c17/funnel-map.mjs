export const pageTypes = [
  'Landing Page', 'Content / Pre-Sell', 'Sales Page', 'Checkout', 'Upsell',
  'Downsell', 'Cross-Sell', 'Thank You', 'Form / Opt-In', 'Webinar / Registration', 'Split Test', 'Custom Page',
];
export const offerTypes = ['Upsell', 'Downsell', 'Cross-Sell'];
export const offerTimings = [
  ['before_cart', 'Before cart'], ['cart', 'Cart'], ['after_checkout', 'After checkout'], ['post_purchase', 'Post-purchase'],
];
const legacyTypes = {
  'Pre-sale page': 'Content / Pre-Sell', 'Sales page': 'Sales Page', 'Post-cart upsell': 'Upsell',
  'Cross-sell offer': 'Cross-Sell', 'Thank you page': 'Thank You',
  'Split test (planned)': 'Split Test', 'Super Pack bundle': 'Sales Page',
};

export const eventLabels = {
  continue: 'Continue / CTA clicked', cart_add: 'Product added to cart', checkout_started: 'Checkout started',
  purchase_completed: 'Purchase completed', form_submitted: 'Form submitted', custom: 'Custom button / action',
  exit: 'Exit / no route', offer_accepted: 'Offer accepted', offer_declined: 'Offer declined', variant: 'Weighted variant',
};

export function triggersFor(page) {
  if (page?.type === 'Split Test') return ['variant', 'exit'];
  return [
    'continue', 'cart_add', 'checkout_started', 'purchase_completed', 'form_submitted', 'custom', 'exit',
    ...(offerTypes.includes(page?.type) ? ['offer_accepted', 'offer_declined'] : []),
  ];
}

export function migrateFlow(funnel) {
  for (const page of funnel.steps) {
    const previous = page.type;
    if (Object.hasOwn(legacyTypes, previous)) {
      page.type = legacyTypes[previous];
      page.legacyPageType ??= previous;
    }
    if (offerTypes.includes(page.type) && !page.offerTiming) {
      page.offerTiming = page.type === 'Upsell' ? 'cart' : 'before_cart';
    }
  }
  const pages = new Map(funnel.steps.map(page => [page.id, page]));
  const saved = {
    'Next page': 'continue', 'Branch': 'custom', 'Post-cart upsell': 'cart_add',
    'Thank you page': 'purchase_completed', 'Accept': 'offer_accepted', 'Decline': 'offer_declined',
  };
  const routes = funnel.connections || [];
  const usedIds = new Set(routes.map(route => route.id).filter(Boolean));
  for (const [index, route] of routes.entries()) {
    if (!route.id) {
      let id = 'legacy-route-' + index;
      while (usedIds.has(id)) id += '-next';
      route.id = id;
      usedIds.add(id);
    }
    if (route.trigger) continue;
    const from = pages.get(route.from);
    const event = Object.hasOwn(saved, route.kind) ? saved[route.kind] : 'custom';
    route.trigger = from?.type === 'Split Test' ? 'variant' : triggersFor(from).includes(event) ? event : 'custom';
    if (route.trigger === 'custom') route.label ??= ['offer_accepted', 'offer_declined'].includes(event) ?
      'Legacy action (choose event)' : route.kind || 'Legacy route';
    if (route.trigger === 'variant') route.weight ??= 1;
  }
  return funnel;
}

export function routeName(route) {
  return route.trigger === 'custom' && route.label ? route.label : eventLabels[route.trigger] || route.kind || 'Route';
}

export function routeError(funnel, route, editing = -1) {
  const source = funnel.steps.find(page => page.id === route.from);
  if (!source || !triggersFor(source).includes(route.trigger)) {
    return 'Choose an event supported by the source page.';
  }
  if (route.trigger !== 'exit' && (route.from === route.to || !funnel.steps.some(page => page.id === route.to))) {
    return 'Choose a different destination page.';
  }
  if (route.trigger === 'custom' && !route.label?.trim()) return 'Name the custom action.';
  if (route.trigger === 'variant' && (!Number.isInteger(route.weight) || route.weight < 1 || route.weight > 100)) {
    return 'Choose a variant weight from 1 to 100.';
  }
  const duplicate = funnel.connections.some((saved, index) => index !== editing && saved.from === route.from &&
    saved.trigger === route.trigger && (route.trigger === 'variant' ? saved.to === route.to :
      route.trigger !== 'custom' || saved.label?.trim().toLowerCase() === route.label.trim().toLowerCase()));
  return duplicate ? 'This source already has a route for that event.' : '';
}

export function insertOnRoute(funnel, index, page, onwardId) {
  const route = funnel.connections[index];
  const from = funnel.steps.find(step => step.id === route?.from);
  const to = funnel.steps.findIndex(step => step.id === route?.to);
  if (!from || to === -1 || route.from === route.to || funnel.steps.some(step => step.id === page.id)) return false;
  funnel.steps.splice(to, 0, page);
  const onward = {id: onwardId, from: page.id, to: route.to, trigger: page.type === 'Split Test' ? 'variant' : 'continue'};
  if (onward.trigger === 'variant') onward.weight = 1;
  funnel.connections.splice(index, 1, {...route, to: page.id}, onward);
  return true;
}

export function routesAfterPageRemoval(funnel, id, destination = '') {
  const remaining = funnel.steps.filter(page => page.id !== id);
  if (remaining.length === funnel.steps.length || !remaining.length) throw Error('Keep at least one funnel page.');
  if (destination && !remaining.some(page => page.id === destination)) throw Error('Choose an existing replacement page.');
  const connections = [];
  const reassigned = new Set();
  for (const route of funnel.connections) {
    if (route.from === id || (route.to === id && !destination)) continue;
    const next = route.to === id ? {...route, to: destination} : route;
    if (next !== route) reassigned.add(next);
    connections.push(next);
  }
  for (const [index, route] of connections.entries()) {
    if (reassigned.has(route) &&
        routeError({steps: remaining, connections}, route, index)) {
      throw Error('That replacement would create an invalid route. Choose another page or remove the routes.');
    }
  }
  return connections;
}

export function availablePath(steps, requested) {
  const paths = new Set(steps.map(page => page.path));
  let path = requested;
  for (let suffix = 2; paths.has(path); suffix++) path = requested + '-' + suffix;
  return path;
}
