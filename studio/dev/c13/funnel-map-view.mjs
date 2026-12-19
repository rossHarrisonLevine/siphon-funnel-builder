import {esc} from './editor-view.mjs?rev=c05';
import {walk} from './workspace.mjs?rev=c05';
import {branchTypes, routeKinds} from './funnel-map.mjs?rev=c05';

const option = (value, label, selected) => `<option value="${esc(value)}" ${selected === value ? 'selected' : ''}>${esc(label)}</option>`;

export function renderFunnelMap({campaign, catalog, selectedPage, editingRoute}, history) {
  const pages = new Map(campaign.steps.map((page, index) => [page.id, {...page, index}]));
  const active = campaign.steps[selectedPage];
  const route = campaign.connections[editingRoute];
  const choices = selected => [...pages.values()].map(page => option(page.id, page.name, selected)).join('');
  const open = (page, label) => `<button type="button" data-action="page" data-index="${page.index}">${esc(label)}</button>`;
  const outgoing = new Map();
  for (const [index, connection] of campaign.connections.entries()) {
    const source = pages.has(connection.from) ? connection.from : null;
    if (!outgoing.has(source)) outgoing.set(source, []);
    outgoing.get(source).push({connection, index});
  }
  const connections = list => list?.length ? `<ul class="flow-routes">${list.map(({connection, index}) => {
    const destination = pages.get(connection.to);
    return `<li><div class="flow-direction"><span>${esc(connection.kind || 'Route')} →</span>
      ${destination ? open(destination, destination.name) : '<span>Missing destination page</span>'}</div>
      <div class="flow-route-actions">
        <button type="button" data-action="edit-route" data-route="${index}">Edit route</button>
        ${destination && pages.has(connection.from) && connection.from !== connection.to ?
          `<button type="button" data-action="insert-page" data-route="${index}">Insert page</button>` : ''}
      </div></li>`;
  }).join('')}</ul>` : '<p class="flow-terminal">No outgoing routes</p>';
  const cards = [...pages.values()].map(page => {
    const ids = new Set();
    walk(page, node => {
      if (node.content?.product) ids.add(node.content.product);
      if (Array.isArray(node.content?.products)) {
        for (const id of node.content.products) ids.add(id);
      }
    });
    const products = [...ids].map(id => catalog.find(product => product.id === id)?.title || 'Unavailable product (' + id + ')');
    return `<article class="flow-entry"><div class="flow-node ${page.id === active.id ? 'active' : ''}">
      <small>${esc(page.type)}</small><strong>${esc(page.name)}</strong>
      <span>${esc(page.path || 'No page path')}</span>
      <span>Storefront publication unavailable</span>
      ${products.length ? `<ul class="flow-products">${products.map(product => `<li>${esc(product)}</li>`).join('')}</ul>` : ''}
      ${open(page, 'Open page')}
      </div>${connections(outgoing.get(page.id))}</article>`;
  }).join('');
  return `<main class="flow"><header><div><h1>${esc(campaign.name)}</h1>
    <p>Funnel map</p></div><div class="wp-actions">
      <button type="button" class="outline" data-edit="undo" ${history.canUndo ? '' : 'disabled'}>Undo</button>
      <button type="button" class="outline" data-edit="redo" ${history.canRedo ? '' : 'disabled'}>Redo</button>
      <button type="button" class="outline" data-action="new-page">Add standalone page</button>
    </div></header>
    <div class="flow-operations">
      <form data-branch-form><label>From <select name="from" required>${choices(active.id)}</select></label>
        <label>Branch page <select name="branch">${branchTypes.map(kind => option(kind, kind)).join('')}</select></label>
        <button class="outline">Add branch</button></form>
      <form data-route-form><label>From <select name="from" required>${choices(route?.from ?? active.id)}</select></label>
        <label>Route <select name="kind">${route?.kind && !routeKinds.includes(route.kind) ? option(route.kind, route.kind, route.kind) : ''}
          ${routeKinds.map(kind => option(kind, kind, route?.kind)).join('')}</select></label>
        <label>To <select name="to" required><option value="">Choose a page</option>${choices(route?.to)}</select></label>
        <button class="outline">${route ? 'Save route' : 'Connect pages'}</button>
        ${route ? '<button type="button" class="outline" data-action="cancel-route">Cancel</button><button type="button" class="outline" data-action="remove-route">Remove route</button>' : ''}
      </form>
    </div><div class="flow-graph">${cards}
    ${outgoing.has(null) ? `<section><h2>Missing source page</h2>${connections(outgoing.get(null))}</section>` : ''}
    </div></main>`;
}
