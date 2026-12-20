import {esc} from './editor-view.mjs?rev=c05';
import {childKey, childKind, elements, locate} from './editor-model.mjs?rev=c05';
import {brandDefault, linkedRoot, safeImage} from './workspace.mjs?rev=c05';

const swatches = [['ink', 'Ink'], ['accent', 'Action red'], ['paper', 'Paper'], ['yellow', 'Yellow'], ['blue', 'Blue'], ['purple', 'Purple']];
const fonts = [['LCT IptEX', 'LCT IptEX (fallback until font is licensed)'], ['Space Grotesk', 'Space Grotesk'], ['System sans', 'System sans']];
const settings = [
  ['headingFont', 'Heading font', fonts], ['bodyFont', 'Body font', fonts],
  ['typeScale', 'Type scale', [['compact', 'Compact'], ['standard', 'Standard'], ['large', 'Large']]],
  ['buttonVariant', 'Default button', [['solid', 'Solid'], ['outline', 'Outline'], ['quiet', 'Text']]],
  ['cardVariant', 'Default card', [['tinted', 'Tinted'], ['outline', 'Outline'], ['plain', 'Plain']]],
];
const option = (key, label, current) => `<option value="${esc(key)}" ${key === current ? 'selected' : ''}>${esc(label)}</option>`;
const close = '<button type="button" data-action="close">Close</button>';

export function brandPanel(context) {
  const {workspace, campaign, brandScope} = context;
  const funnel = brandScope === 'funnel';
  const overrides = campaign.brandOverrides || {};
  const tokens = {...brandDefault, ...workspace.brand, ...(funnel ? overrides : {})};
  const inherit = key => funnel ? `<button type="button" data-action="brand-inherit" data-key="${key}"
    ${key in overrides ? '' : 'disabled'} aria-label="Inherit ${esc(key)} from workspace">Inherit</button>` : '';
  return `<aside class="properties wp-inspector drawer wp2-panel" aria-label="Brand Kit">
    <header><h2>Brand Kit</h2>${close}</header>
    <label>Apply to <select data-brand-scope>${option('workspace', 'Shop workspace', brandScope)}
    ${option('funnel', 'This funnel', brandScope)}</select></label>
    ${funnel ? '<p>New values override the workspace for this funnel.</p><button data-action="brand-reset">Use workspace defaults</button>' :
      '<p>Funnel and element overrides take priority.</p>'}
    <div class="wp2-fields">
      ${swatches.map(([key, label]) => `<div class="wp2-setting"><label>${label}
        <input type="color" data-brand="${key}" value="${esc(tokens[key])}"></label>${inherit(key)}</div>`).join('')}
      ${settings.map(([key, label, choices]) => `<div class="wp2-setting"><label>${label}<select data-brand="${key}">
        ${choices.map(([value, name]) => option(value, name, tokens[key])).join('')}</select></label>${inherit(key)}</div>`).join('')}
      ${[['radius', 'Default radius (px)', 48], ['spacing', 'Default spacing (px)', 48]].map(([key, label, max]) =>
        `<div class="wp2-setting"><label>${label}<input data-brand="${key}" type="number" min="0" max="${max}"
        value="${esc(tokens[key])}" required></label>${inherit(key)}</div>`).join('')}
    </div></aside>`;
}

export function assetPanel(context) {
  const imageSelected = locate(context.page, context.selection)?.node.type === 'image';
  const {workspace, catalog, assetFolder, assetSearch, uploading} = context;
  const filters = [option('', 'All folders', assetFolder), option('unfiled', 'Unfiled', assetFolder),
    ...workspace.folders.map(folder => option(folder.id, folder.name, assetFolder)), option('shopify', 'Shopify products', assetFolder)];
  const matches = (name, alt) => (name + ' ' + alt).toLowerCase().includes(assetSearch.toLowerCase());
  const choices = workspace.assets.filter(asset => !asset.archived && (!assetFolder ||
    assetFolder === (asset.folder || 'unfiled')));
  return `<aside class="properties wp-inspector drawer wp2-panel" aria-label="Assets">
    <header><h2>Assets</h2>${close}</header>
    <div class="wp2-fields">
      <label>Search images <input type="search" data-asset-search value="${esc(assetSearch)}"></label>
      <label>Folder <select data-asset-folder>${filters.join('')}</select></label>
      <form data-folder-form><label>New folder name <input name="name" required maxlength="60"></label>
        <button type="submit">Create folder</button></form>
      <label>Upload image <input data-upload type="file" accept="image/png,image/jpeg,image/webp" ${uploading ? 'disabled' : ''}></label>
    </div>
    ${imageSelected ? '<p>Choose an image for the selected element.</p>' : '<p>Select an Image element to place a photo.</p>'}
    <div class="wp2-assets">
      ${choices.map(asset => `<article data-search-entry="${esc(asset.name + ' ' + asset.alt)}" ${matches(asset.name, asset.alt) ? '' : 'hidden'}>
        ${safeImage(asset.url) ? `<img src="${esc(asset.url)}" alt="" loading="lazy">` : ''}
        <strong>${esc(asset.name)}</strong>
        <label>Alternative text <input data-asset-alt="${esc(asset.id)}" maxlength="250" value="${esc(asset.alt)}"></label>
        ${workspace.folders.length ? `<label>Move to folder <select data-asset-move="${esc(asset.id)}">${option('', 'Unfiled', asset.folder || '')}
          ${workspace.folders.map(folder => option(folder.id, folder.name, asset.folder)).join('')}</select></label>` : ''}
        ${imageSelected ? `<button data-action="choose-asset" data-image="${esc(asset.id)}">Use ${esc(asset.name)}</button>` : ''}
        <button data-action="archive-asset" data-image="${esc(asset.id)}">Archive image</button>
      </article>`).join('')}
      ${!assetFolder || assetFolder === 'shopify' ? catalog.filter(p => safeImage(p.featuredImage?.url)).map(p =>
        `<article data-search-entry="${esc(p.title)}" ${matches(p.title, '') ? '' : 'hidden'}>
          <img src="${esc(p.featuredImage.url)}" alt="" loading="lazy"><strong>${esc(p.title)}</strong>
          <button data-action="import-photo" data-image="${esc(p.id)}">${imageSelected ? 'Use product photo' : 'Add product photo'}</button>
        </article>`).join('') : ''}
    </div><p data-no-assets hidden>No matching images.</p>
    ${workspace.assets.some(asset => asset.archived) ? `<details><summary>Archived images</summary>
      ${workspace.assets.filter(asset => asset.archived).map(asset => `<p>${esc(asset.name)}
        <button data-action="restore-asset" data-image="${esc(asset.id)}">Restore</button></p>`).join('')}</details>` : ''}
  </aside>`;
}

export function libraryPanel(context, templates) {
  const {page, selection, workspace} = context;
  const selected = locate(page, selection)?.node || page;
  const hasLink = Boolean(linkedRoot(page, selected.id));
  const allowed = ['section', ...(hasLink ? [] : [childKind[childKey[selected.kind]]])];
  const groups = {
    Text: ['heading', 'subheading', 'text', 'rich-text', 'bullets', 'eyebrow', 'quote'],
    Actions: ['button', 'text-link', 'icon-button'],
    Media: ['image', 'video', 'icon'],
    Commerce: ['product-card', 'product-grid', 'product-selector', 'price', 'add-to-cart', 'bundle-builder'],
    Proof: ['testimonial', 'review', 'review-grid', 'review-summary', 'logo-strip', 'cards'],
    Content: ['faq', 'accordion', 'countdown', 'progress'],
    Structure: ['divider', 'spacer'],
  };
  const tabs = ['Elements', 'Rows / Layouts', 'Sections', 'Saved', 'Favorites', 'Universal', 'Assets'];
  let content = '';
  switch (context.libraryTab) {
    case 'Elements':
      content = '<p>Elements are inserted into a column. Select a column or an element to choose its location.</p>' +
        Object.entries(groups).map(([group, types]) => `<section><h3>${group}</h3>
          <div class="template-grid">${types.map(type =>
            `<button data-action="library-element" data-type="${type}" class="template">${esc(elements[type].label)}</button>`).join('')}</div></section>`).join('');
      break;
    case 'Rows / Layouts':
      content = '<p>Add an empty row with the chosen number of columns.</p><div class="template-grid">' +
        [1, 2, 3, 4].map(count => `<button data-action="library-row" data-count="${count}" class="template">${count} ${count === 1 ? 'column' : 'columns'}</button>`).join('') + '</div>';
      break;
    case 'Sections':
      content = `<div class="template-grid">${templates.map(template => `<button data-action="template" data-template="${esc(template.id)}" class="template">
        <strong>${esc(template.name)}</strong><small>${esc(template.description)}</small></button>`).join('')}</div>`;
      break;
    default: {
      const blocks = workspace.blocks.filter(block => context.libraryTab === 'Favorites' ? block.favorite :
        context.libraryTab === 'Universal' ? block.universal : !block.universal);
      content = blocks.length ? blocks.map(block => {
        const usable = allowed.includes(block.tree.kind) && !(block.universal && block.tree.kind !== 'section' && hasLink);
        return `<article class="wp2-library-item"><strong>${esc(block.name)}</strong>
          <small>${esc(block.tree.kind)}</small>
          ${usable ? `<button data-action="insert-block" data-block="${esc(block.id)}">Insert ${esc(block.name)}</button>` :
            `<small>Select a ${block.tree.kind === 'row' ? 'section' : 'column'} to insert.</small>`}
          <button type="button" data-action="favorite-block" data-block="${esc(block.id)}" aria-pressed="${Boolean(block.favorite)}">
            ${block.favorite ? 'Remove favorite' : 'Favorite'}</button>
          <details><summary>Manage ${esc(block.name)}</summary>
          <form data-block-rename data-block="${esc(block.id)}"><label>Name
            <input name="name" maxlength="80" required value="${esc(block.name)}"></label><button>Rename</button></form>
          <p>${block.universal ? 'Removing this block keeps its existing page content and ends syncing.' : 'Existing copies stay on their pages.'}</p>
          <button type="button" data-action="remove-block" data-block="${esc(block.id)}" aria-label="Remove ${esc(block.name)}">Remove block</button>
          </details></article>`;
      }).join('') : '<p>Save a section, row, or element from its inspector.</p>';
    }
  }
  return `<aside class="properties wp-inspector drawer wp2-panel" aria-label="Library">
    <header><h2>Library</h2>${close}</header>
    <nav class="library-tabs" aria-label="Library categories">${tabs.map(tab =>
      `<button data-action="${tab === 'Assets' ? 'assets' : 'library-tab'}" data-tab="${tab}" aria-pressed="${tab === context.libraryTab}">${tab}</button>`).join('')}</nav>
    ${content}</aside>`;
}

export function bundlePanel({workspace, activeBundle}) {
  const bundle = (workspace.bundles || []).find(item => item.id === activeBundle);
  return `<aside class="properties wp-inspector drawer wp2-panel" aria-label="Bundles">
    <header><h2>Bundles</h2>${close}</header>
    <form data-bundle-new><label>Bundle name <input name="name" required maxlength="100"></label><button>Create bundle</button></form>
    <label>Edit bundle <select data-bundle-select><option value="">Choose a bundle</option>
      ${(workspace.bundles || []).map(item => option(item.id, item.name, activeBundle)).join('')}</select></label>
    ${bundle ? `<div class="wp2-fields">
      <label>Display name <input required maxlength="100" data-bundle-field="name" value="${esc(bundle.name)}"></label>
      <label>Image URL <input type="url" maxlength="600" data-bundle-field="image" value="${esc(bundle.image)}"></label>
      <label>Existing Shopify discount code <input maxlength="100" pattern="[^,]*" data-bundle-field="discountCode" value="${esc(bundle.discountCode)}"></label>
      <p>Shopify determines stock availability and applies the code if eligible.</p>
      <button type="button" data-action="bundle-pick">Choose Shopify variants</button>
      ${bundle.items.map((item, index) => `<div class="wp-bundle-item"><strong>${esc(item.title)}</strong>
        <label>Quantity <input type="number" required min="1" max="99" data-bundle-quantity="${index}" value="${item.quantity}"></label>
        <button type="button" data-action="bundle-remove-item" data-index="${index}" aria-label="Remove ${esc(item.title)}">Remove</button></div>`).join('')}
      <details><summary>Remove bundle</summary><p>Remove this bundle from the library. Buttons that use it will need a new selection.</p>
      <button type="button" data-action="bundle-delete">Confirm remove bundle</button></details>
      </div>` : ''}
    </aside>`;
}
