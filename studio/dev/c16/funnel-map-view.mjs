import {esc} from './editor-view.mjs?rev=c05';
import {walk} from './workspace.mjs?rev=c05';
import {eventLabels, offerTimings, offerTypes, pageTypes, routeName, triggersFor} from './funnel-map.mjs?rev=c14';

const option = (value, label, selected) => `<option value="${esc(value)}" ${selected === value ? 'selected' : ''}>${esc(label)}</option>`;

export function eventOptions(page, selected) {
  return triggersFor(page).map(trigger => option(trigger, eventLabels[trigger], selected)).join('');
}

export function renderFunnelMap({campaign, catalog, selectedPage, editingRoute, pageOperation}, history) {
  const pages = new Map(campaign.steps.map((page, index) => [page.id, {...page, index}]));
  const active = campaign.steps[selectedPage];
  const route = campaign.connections[editingRoute];
  const source = pages.get(route?.from) || active;
  const trigger = triggersFor(source).includes(route?.trigger) ? route.trigger : triggersFor(source)[0];
  const choices = selected => [...pages.values()].map(page => option(page.id, page.name, selected)).join('');
  const open = (page, label) => `<button type="button" data-action="page" data-index="${page.index}">${esc(label)}</button>`;
  const outgoing = new Map();
  for (const [index, connection] of campaign.connections.entries()) {
    const source = pages.has(connection.from) ? connection.from : null;
    if (!outgoing.has(source)) outgoing.set(source, []);
    outgoing.get(source).push({connection, index});
  }
  const connections = (list, count = () => 0) => list?.length ? `<ul class="flow-routes">${list.map(({connection, index}) => {
    const destination = pages.get(connection.to);
    const total = list.filter(({connection}) => connection.trigger === 'variant').reduce((sum, {connection}) => sum + (connection.weight || 0), 0);
    const weight = connection.trigger === 'variant' && total ? ' (' + Math.round(connection.weight / total * 100) + '%)' : '';
    const linked = count(connection.id);
    return `<li><div class="flow-direction"><span>${esc(routeName(connection) + weight)} →</span>
      ${connection.trigger === 'exit' ? '<span>End here</span>' : destination ? open(destination, destination.name) : '<span>Missing destination page</span>'}</div>
      ${linked ? `<small>${linked} linked ${linked === 1 ? 'element' : 'elements'}</small>` : ''}
      <div class="flow-route-actions">
        <button type="button" data-action="edit-route" data-route="${index}">Edit route</button>
        ${destination && pages.has(connection.from) && connection.from !== connection.to ?
          `<button type="button" data-action="insert-page" data-route="${index}">Insert page</button>` : ''}
      </div></li>`;
  }).join('')}</ul>` : '<p class="flow-terminal">No outgoing routes</p>';
  const cards = [...pages.values()].map(page => {
    const ids = new Set();
    const routeUses = new Map();
    walk(page, node => {
      const action = node.content?.action;
      if (action?.routeId) routeUses.set(action.routeId, (routeUses.get(action.routeId) || 0) + 1);
      if (node.content?.product) ids.add(node.content.product);
      if (Array.isArray(node.content?.products)) {
        for (const id of node.content.products) ids.add(id);
      }
    });
    const products = [...ids].map(id => catalog.find(product => product.id === id)?.title || 'Unavailable product (' + id + ')');
    const incoming = campaign.connections.filter(route => route.to === page.id && route.from !== page.id).length;
    const outgoingCount = campaign.connections.filter(route => route.from === page.id).length;
    const action = (operation, label) => `<button type="button" data-action="map-page" data-operation="${operation}" data-index="${page.index}">${label}</button>`;
    const editing = pageOperation?.id === page.id ? pageOperation.operation : null;
    const field = editing === 'rename' ? `<label>Page name <input name="name" required maxlength="120" value="${esc(page.name)}"></label>` :
      editing === 'type' ? `<label>Page type <select name="type">${pageTypes.map(type => option(type, type, page.type)).join('')}</select></label>
        <label data-offer-timing ${offerTypes.includes(page.type) ? '' : 'hidden'}>Offer timing <select name="timing">${offerTimings.map(([value, label]) => option(value, label, page.offerTiming)).join('')}</select></label>` :
      `<p>This removes ${outgoingCount} outgoing and ${incoming} incoming routes unless you redirect incoming routes.</p>
      ${incoming ? `<label>Incoming routes <select name="replacement"><option value="">Remove incoming routes</option>
        ${[...pages.values()].filter(item => item.id !== page.id).map(item => option(item.id, item.name)).join('')}</select></label>` : ''}`;
    return `<article class="flow-entry"><div class="flow-node ${page.id === active.id ? 'active' : ''}">
      <small>${esc(page.type)}</small><strong>${esc(page.name)}</strong>
      <span>${esc(page.path || 'No page path')}</span>
      ${products.length ? `<ul class="flow-products">${products.map(product => `<li>${esc(product)}</li>`).join('')}</ul>` : ''}
      <div class="wp-actions">${open(page, 'Edit')}${action('rename', 'Rename')}${action('duplicate', 'Duplicate')}
        ${action('type', 'Change type')}${action('preview', 'Preview')}
        ${campaign.steps.length > 1 ? action('delete', 'Delete') : ''}</div>
      ${editing ? `<form data-map-page-form data-page-id="${esc(page.id)}" data-operation="${editing}">
        ${field}<button>${editing === 'delete' ? 'Confirm delete' : 'Apply'}</button>${action('cancel', 'Cancel')}</form>` : ''}
      </div>${connections(outgoing.get(page.id), id => routeUses.get(id) || 0)}</article>`;
  }).join('');
  return `<main class="flow"><header><div><h1>${esc(campaign.name)}</h1>
    <p>Funnel map</p></div><div class="wp-actions">
      <button type="button" class="outline" data-edit="undo" ${history.canUndo ? '' : 'disabled'}>Undo</button>
      <button type="button" class="outline" data-edit="redo" ${history.canRedo ? '' : 'disabled'}>Redo</button>
      <button type="button" class="outline" data-action="new-page">Add standalone page</button>
    </div></header>
    <div class="flow-operations">
      <form data-route-form><label>From <select name="from" required>${choices(source.id)}</select></label>
        <label>When <select name="trigger">${eventOptions(source, trigger)}</select></label>
        <label data-route-label ${trigger === 'custom' ? '' : 'hidden'}>Action name <input name="label" value="${esc(route?.label)}" maxlength="100"></label>
        <label data-route-weight ${trigger === 'variant' ? '' : 'hidden'}>Variant weight
          <input type="number" name="weight" min="1" max="100" step="1" value="${route?.weight || 1}"></label>
        <label data-route-to ${trigger === 'exit' ? 'hidden' : ''}>Go to
          <select name="to" ${trigger === 'exit' ? 'disabled' : 'required'}><option value="">Choose a page</option>
          ${[...pages.values()].map(page => page.id === source.id ?
            `<option value="${esc(page.id)}" hidden disabled>${esc(page.name)}</option>` : option(page.id, page.name, route?.to)).join('')}
          <option value="__new">Create a new page</option></select></label>
        <label data-new-page-type hidden>New page type <select name="pageType">${pageTypes.map(type => option(type, type)).join('')}</select></label>
        <label data-new-page-name hidden>New page name <input name="pageName" maxlength="120"></label>
        <button class="outline">${route ? 'Save route' : 'Add route'}</button>
        ${route ? '<button type="button" class="outline" data-action="cancel-route">Cancel</button><button type="button" class="outline" data-action="remove-route">Remove route</button>' : ''}
      </form>
    </div><div class="flow-graph">${cards}
    ${outgoing.has(null) ? `<section><h2>Missing source page</h2>${connections(outgoing.get(null))}</section>` : ''}
    </div></main>`;
}
