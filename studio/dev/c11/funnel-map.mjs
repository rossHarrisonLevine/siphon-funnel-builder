export const routeKinds = [
  'Next page', 'Branch', 'Post-cart upsell', 'Downsell', 'Cross-sell offer', 'Thank you page', 'Accept', 'Decline',
];

export const branchTypes = [
  'Super Pack bundle', 'Post-cart upsell', 'Downsell', 'Cross-sell offer', 'Thank you page', 'Split test (planned)',
];

export function routeError(funnel, route, editing = -1) {
  if (!routeKinds.includes(route.kind) && funnel.connections[editing]?.kind !== route.kind) {
    return 'Choose a route type.';
  }
  if (route.from === route.to || ![route.from, route.to].every(id => funnel.steps.some(page => page.id === id))) {
    return 'Choose two different funnel pages.';
  }
  const conflict = funnel.connections.some((saved, index) => index !== editing &&
    saved.from === route.from && saved.kind === route.kind &&
    (saved.to === route.to || ['Accept', 'Decline'].includes(route.kind)));
  return conflict ? 'This page already has that route. Edit the existing connection to change it.' : '';
}

export function insertOnRoute(funnel, index, page, onwardId) {
  const route = funnel.connections[index];
  const from = funnel.steps.find(step => step.id === route?.from);
  const to = funnel.steps.findIndex(step => step.id === route?.to);
  if (!from || to === -1 || route.from === route.to || funnel.steps.some(step => step.id === page.id)) return false;
  funnel.steps.splice(to, 0, page);
  funnel.connections.splice(index, 1,
    {...route, to: page.id},
    {id: onwardId, from: page.id, to: route.to, kind: 'Next page'});
  return true;
}

export function availablePath(steps, requested) {
  const paths = new Set(steps.map(page => page.path));
  let path = requested;
  for (let suffix = 2; paths.has(path); suffix++) path = requested + '-' + suffix;
  return path;
}
