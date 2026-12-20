import {esc, richText} from './html.mjs';
export {esc};
import {childKey, elements, firstSectionText, locate, nodeCss, nodeLabel} from './editor-model.mjs?rev=c05';
import {linkedRoot, safeImage} from './workspace.mjs?rev=c05';

import {boxValue, brandColors, columnShares, fontFamilies, hexColor, resolvedColor, sides, typography} from './node-style.mjs';
import {actionDestination, actionElements, actionRoutes, actionTypes, iconFor, icons, routeDestination} from './element-actions.mjs';

const bounded = (value, max, fallback) => Number.isInteger(value) && value >= 0 && value <= max ? value : fallback;
const tabs = ['Content', 'Style', 'Layout', 'Visibility', 'Advanced'];
function safeUrl(value, image = false) {
  const url = String(value || '').trim();
  if (/^https?:\/\//i.test(url) || /^\/(?!\/|\\)/.test(url)) return esc(url);
  if (!image && /^#[\w-]+$/.test(url)) return esc(url);
  return '';
}

function productCard(product) {
  const image = safeUrl(product.featuredImage?.url, true);
  return `<div class="product-card">${image ? `<img src="${image}" alt="">` : ''}
    <strong>${esc(product.title)}</strong></div>`;
}

function content(node, context, preview) {
  const c = node.content;
  const inline = (key, label) => preview ? '' :
    ` contenteditable="plaintext-only" data-inline="${key}" role="textbox" aria-label="${label}" tabindex="0"`;
  const action = (text, url, type = 'button', icon) => {
    const href = safeUrl(url);
    const label = type === 'icon-button' ? `<span aria-hidden="true">${iconFor(icon)}</span><span class="wp-sr-only">${esc(text)}</span>` : esc(text);
    const style = type === 'text-link' ? 'wp-text-link' : 'action';
    if (preview && c.action?.type === 'route' && routeDestination(context.campaign, context.page, c.action.routeId)) {
      return `<button type="button" class="${style}" data-action="preview-route" data-route-id="${esc(c.action.routeId)}">${label}</button>`;
    }
    return preview && href && /^https?:/i.test(href)
      ? `<a class="${style}" href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`
      : `<span class="${style}"${preview && href ? ` title="Destination: ${href}"` : ''}>${label}</span>`;
  };
  const products = (c.product ? [c.product] : c.products || [])
    .map(key => (context.catalog.find(p => p.id === key) || c.productSnapshots?.find(p => p.id === key))).filter(Boolean);
  switch (node.type) {
    case 'heading': {
      const tag = ['h1', 'h2', 'h3', 'h4'].includes(c.tag) ? c.tag : 'h2';
      return `<${tag}${inline('text', 'Heading copy')}>${esc(c.text)}</${tag}>`;
    }
    case 'text': return `<p${inline('text', 'Paragraph copy')}>${esc(c.text)}</p>`;
    case 'image': {
      const asset = context.workspace.assets.find(entry => entry.id === c.assetId);
      const url = asset && safeImage(asset.url) ? esc(asset.url) :
        /^data:image\//i.test(c.url || '') && safeImage(c.url) ? esc(c.url) : safeUrl(c.url, true);
      return url ? `<img class="wp-image" src="${url}" alt="${esc(c.alt)}">`
        : '<span class="wp-placeholder">Add an image URL in Content</span>';
    }
    case 'subheading': return `<h3${inline('text', 'Subheading')}>${esc(c.text)}</h3>`;
    case 'eyebrow': return `<p class="wp-eyebrow"${inline('text', 'Label')}>${esc(c.text)}</p>`;
    case 'rich-text': return richText(c.text);
    case 'bullets': return `<ul>${String(c.text || '').split('\n').filter(line => line.trim()).map(line => `<li>${esc(line)}</li>`).join('')}</ul>`;
    case 'price': return `<strong${inline('text', 'Displayed price')}>${esc(c.text)}</strong>`;
    case 'icon': return `<span aria-hidden="true">${iconFor(c.icon)}</span>`;
    case 'spacer': return `<div aria-hidden="true" style="height:${bounded(c.size, 240, 24)}px"></div>`;
    case 'progress': return `<label>${esc(c.text)} <progress value="${bounded(c.percent, 100, 0)}" max="100"></progress></label>`;
    case 'text-link': case 'icon-button': case 'bundle-builder': case 'add-to-cart': case 'button':
      return action(c.text, c.action ? actionDestination(c.action, context.campaign, context.page, context.workspace.bundles) : c.url, node.type, c.icon);
    case 'divider': return '<hr>';
    case 'product-grid':
    case 'product-card': {
      const available = c.showDefault && !products.length ? context.catalog.slice(0, 3) : products;
      return available.length ? `<div class="product-grid">${available.map(productCard).join('')}</div>`
        : '<span class="wp-placeholder">Choose Shopify products in Content</span>';
    }
    case 'product-selector': return products.length
      ? `<label>Product <select>${products.map(p => `<option>${esc(p.title)}</option>`).join('')}</select></label>`
      : '<span class="wp-placeholder">Choose Shopify products in Content</span>';
    case 'quote':
    case 'testimonial': return `<blockquote><p${inline('text', 'Quote')}>${esc(c.text)}</p>
      <cite${inline('attribution', 'Attribution')}>${esc(c.attribution)}</cite></blockquote>`;
    case 'logo-strip': return `<ul class="wp-logo-strip">${(c.items || []).map(([label, source]) => {
      const url = safeUrl(source, true);
      return `<li>${url ? `<img src="${url}" alt="${esc(label)}">` : esc(label)}</li>`;
    }).join('')}</ul>`;
    case 'countdown': {
      const ends = Date.parse(c.endsAt);
      if (!Number.isFinite(ends)) return '<span class="wp-placeholder">Set the end date and time in Content.</span>';
      return `<p>${esc(c.text)} <span data-countdown="${ends}"></span></p>`;
    }
    case 'accordion':
    case 'faq': return (c.items || []).map(([title, body]) =>
      `<details open><summary>${esc(title)}</summary><p>${esc(body)}</p></details>`).join('');
    case 'cards': return `<div class="cards">${(c.items || []).map(([title, body]) =>
      `<div class="card"><strong>${esc(title)}</strong><span>${esc(body)}</span></div>`).join('')}</div>`;
    case 'video': return /^https:\/\/cdn\.shopify\.com\//i.test(c.url || '') ? `<figure><video src="${esc(c.url)}" controls preload="metadata"></video>
      ${c.text ? `<figcaption>${esc(c.text)}</figcaption>` : ''}</figure>` :
      `<span class="wp-placeholder">${esc(c.text || 'Choose a Shopify-hosted video in Content')}</span>`;
    case 'review': case 'review-grid': case 'review-summary':
      return '<span class="wp-placeholder">Connect a supported Shopify review provider to display customer reviews.</span>';
    case 'header': return `<div class="mini-header"><strong${inline('text', 'Header copy')}>${esc(c.text)}</strong>
      ${c.link ? action(c.link, c.url) : ''}</div>`;
    case 'footer': return `<div class="footer-mark"><strong${inline('text', 'Footer heading')}>${esc(c.text)}</strong>
      <span${inline('detail', 'Footer copy')}>${esc(c.detail)}</span></div>`;
    default: return '<span class="wp-placeholder">Unsupported saved element</span>';
  }
}

function appearance(node, context) {
  const declarations = [];
  const {style = {}, layout = {}} = node;
  for (const [key, property] of [['color', 'color'], ['background', 'background-color']]) {
    const value = resolvedColor(style, key, context.brand);
    if (value) declarations.push(property + ':' + value);
  }
  if (['left', 'center', 'right'].includes(style.align)) declarations.push('text-align:' + style.align);
  const actionColor = resolvedColor(style, 'actionColor', context.brand);
  if (actionColor) declarations.push('--node-action:' + actionColor);
  const border = resolvedColor(style, 'borderColor', context.brand);
  if (border) declarations.push('box-shadow:inset 0 0 0 1px ' + border);
  for (const [key, value] of typography(style, 'var(--heading)', 'var(--body)')) {
    if (value) declarations.push(key + ':' + value);
  }
  if (layout.paddingBox) declarations.push('--node-padding:' + boxValue(layout.paddingBox, layout.padding));
  if (layout.marginBox) declarations.push('margin:' + boxValue(layout.marginBox));
  if (node.kind === 'column' && Number.isFinite(layout.share) && layout.share > 0) declarations.push('--column-share:' + layout.share);
  if (Number.isInteger(style.radius)) {
    declarations.push('border-radius:' + style.radius + 'px');
    declarations.push('--node-radius:' + style.radius + 'px');
  }
  if (!layout.paddingBox && Number.isInteger(layout.padding)) declarations.push('--node-padding:' + layout.padding + 'px');
  if (Number.isInteger(layout.gap)) declarations.push('--node-gap:' + layout.gap + 'px');
  for (const [property, value] of nodeCss(node.customCss).declarations) {
    if (CSS.supports(property, value)) {
      declarations.push(property + ':' + value);
      if (property === 'gap') declarations.push('--node-gap:' + value);
    }
  }
  return esc(declarations.join(';'));
}

const hidden = (node, device) => node.visibility?.[device] === false;
const button = (action, label, disabled = false, attrs = '') =>
  `<button type="button" data-edit="${action}" ${attrs} ${disabled ? 'disabled' : ''}>${label}</button>`;

function drop(parent, index) {
  return `<div class="wp-drop" data-drop-parent="${esc(parent.id)}" data-drop-slot="${index}"></div>`;
}

function addControls(node) {
  if (node.kind === 'page') return button('add-section', '+ Section');
  if (node.kind === 'section') return `<label>Columns <select data-row-count aria-label="Columns in new row">
    <option>1</option><option>2</option><option>3</option><option>4</option></select></label> ${button('add-row', '+ Row')}`;
  if (node.kind === 'row') return button('add-column', '+ Column');
  if (node.kind === 'column') return `<label>Element type <select data-element-type>
    ${Object.entries(elements).filter(([type]) => type !== 'cards').map(([type, entry]) =>
      `<option value="${type}">${entry.label}</option>`).join('')}</select></label> ${button('add-element', '+ Element')}`;
  return '';
}

const kindLabel = kind => kind[0].toUpperCase() + kind.slice(1);

function tool(action, glyph, label, attrs = '') {
  return button(action, `<span aria-hidden="true">${glyph}</span>`, false,
    `aria-label="${label}" title="${label}" ${attrs}`);
}

export function sectionList(page, context) {
  return `<section class="wp-section-list" aria-label="Page sections">
    <div class="wp-section-list-heading"><h2>Page sections</h2>${tool('add-section', '+', 'Add section')}</div>
    ${page.sections.map((node, index) => {
      const label = firstSectionText(node) || node.name || 'Section ' + (index + 1);
      return drop(page, index) + `<div class="wp-rail-section" data-rail-section="${esc(node.id)}">
        <span class="wp-grip wp-rail-grip" title="Drag to reorder" aria-hidden="true">⠿</span>
        ${button('select', esc(label), false, `title="${esc(label)}" aria-pressed="${node.id === context.selection}"`)}
      </div>`;
    }).join('')}${drop(page, page.sections.length)}
  </section>`;
}

export function selectionPath(page, selected) {
  const path = [];
  let target = locate(page, selected) || locate(page, page.id);
  while (target) {
    path.unshift(target.node);
    target = target.parent && locate(page, target.parent.id);
  }
  return path.map(node => button('select', kindLabel(node.kind), false,
    `data-select-node="${esc(node.id)}" ${node === path.at(-1) ? 'aria-current="true"' : ''}`)).join('');
}

export function renderNode(node, context, preview = false, resizeIndex = -1) {
  if (preview && hidden(node, context.device)) return '';
  const selected = node.id === context.selection;
  const children = node[childKey[node.kind]];
  const rendered = children ? children.map((child, index) =>
    (preview ? '' : drop(node, index)) + renderNode(child, context, preview,
      !preview && node.kind === 'row' && index < children.length - 1 ? index : -1)).join('') : '';
  const body = children
    ? `<div class="wp-children">${rendered}${preview ? '' : drop(node, children.length)}</div>`
    : `<div class="wp-content">${content(node, context, preview)}</div>`;
  const marker = node.kind === 'page' ? 'Page' : nodeLabel(node);
  const controls = preview ? '' : `<div class="wp-node-bar">
    ${node.kind === 'section' ? `<div class="wp-section-menu">
      ${tool('section-menu', '↕', 'Move section', 'aria-expanded="false"')}
      <div class="wp-menu" hidden>${button('up', 'Move up', context.page.sections[0]?.id === node.id)}
      ${button('down', 'Move down', context.page.sections.at(-1)?.id === node.id)}</div>
    </div>` : node.kind === 'page' ? '' :
      '<span class="wp-grip" title="Drag to move" aria-hidden="true">⠿</span>'}
    ${button('select', esc(marker), false, `aria-label="Select ${esc(marker)}" aria-pressed="${selected}"`)}
    ${children ? tool('inspector-add', '+', 'Open add controls') : ''}
    ${tool('inspector', '⚙', 'Settings')}
    ${node.kind === 'page' ? '' : tool('duplicate', '⧉', 'Copy')}
    ${tool('code', '&lt;/&gt;', 'Code')}
    ${node.kind === 'page' ? '' : tool('delete', '🗑', 'Delete ' + kindLabel(node.kind))}
    ${hidden(node, context.device) ? '<small>Hidden in preview</small>' : ''}
    </div>`;
  const legacy = ['hero', 'header', 'footer', 'cta'].includes(node.legacyType) ? ' ' + node.legacyType : '';
  const kind = ['page', 'section', 'row', 'column', 'element'].includes(node.kind) ? node.kind : 'element';
  return `<div data-node="${esc(node.id)}" class="wp-node wp-${kind}${legacy}${selected && !preview ? ' wp-selected' : ''}${children && !children.length ? ' wp-empty' : ''}"
      data-button-variant="${['solid', 'outline', 'quiet'].includes(node.style?.buttonVariant) ? node.style.buttonVariant : ''}" style="${appearance(node, context)}">${controls}${body}${resizeIndex >= 0 ?
      `<button type="button" class="wp-resize-column" data-resize-column="${resizeIndex}" aria-label="Resize columns"></button>` : ''}</div>`;
}

function selectField(key, label, options, values, multiple = false) {
  return `<label>${esc(label)}<select data-property="${key}" ${multiple ? 'multiple' : ''}>
    ${options.map(([id, text]) => `<option value="${esc(id)}" ${values.includes(id) ? 'selected' : ''}>${esc(text)}</option>`).join('')}
    </select></label>`;
}

function input(key, label, value, attrs = '') {
  return `<label>${esc(label)}<input data-property="${key}" value="${esc(value)}" ${attrs}></label>`;
}

function contentFields(node, context) {
  if (node.kind === 'page') return input('name', 'Page name', node.name) + input('path', 'Page path', node.path);
  if (node.kind !== 'element') return input('name', 'Editor label', node.name);
  const c = node.content;
  const fields = Object.entries(elements[node.type]?.fields || {}).filter(([key]) => key !== 'url' || !actionElements.includes(node.type) || !c.action).map(([key, label]) => {
    const name = 'content.' + key;
    if (key === 'icon') return selectField(name, label, Object.entries(icons).map(([key, icon]) => [key, icon + ' ' + key]), [c[key]]);
    if (key === 'size' || key === 'percent') return input(name, label, c[key], `type="number" min="0" max="${key === 'size' ? 240 : 100}" required`);
    if (key === 'tag') return selectField(name, label, ['h1', 'h2', 'h3', 'h4'].map(h => [h, h.toUpperCase()]), [c.tag]);
    if (key === 'items') return (c.items || []).map(([title, body], i) =>
      `<fieldset><legend>${node.type === 'faq' ? 'Question' : 'Benefit'} ${i + 1}</legend>
        ${input('item.' + i + '.0', node.type === 'logo-strip' ? 'Company name' : 'Title', title)}
        ${input('item.' + i + '.1', node.type === 'logo-strip' ? 'Logo URL' : 'Copy', body)}
        ${button('remove-item', 'Remove item', false, `data-item-index="${i}"`)}</fieldset>`).join('') + button('add-item', 'Add item');
    if (key === 'product' || key === 'products') {
      const multiple = key === 'products';
      const chosen = multiple ? c.products || [] : c.product ? [c.product] : [];
      return `<fieldset><legend>${esc(label)}</legend>${button('shopify-pick', 'Choose Shopify products', false, `data-product-field="${key}"`)}
        ${chosen.length ? `<ul class="wp-product-list">${chosen.map((id, index) => {
          const title = context.catalog.find(p => p.id === id)?.title || c.productSnapshots?.find(p => p.id === id)?.title || 'Saved product';
          return `<li><span>${esc(title)}</span>${button('product-remove', 'Remove', false, `data-product-field="${key}" data-product-index="${index}"`)}
            ${multiple ? button('product-up', '↑', index === 0, `data-product-index="${index}" aria-label="Move ${esc(title)} up"`) +
              button('product-down', '↓', index === chosen.length - 1, `data-product-index="${index}" aria-label="Move ${esc(title)} down"`) : ''}</li>`;
        }).join('')}</ul>` : ''}</fieldset>`;
    }
    if (key === 'text' && ['text', 'testimonial', 'quote', 'bullets', 'rich-text'].includes(node.type)) {
      return `<label>${label}<textarea data-property="${name}">${esc(c[key])}</textarea></label>`;
    }
    return input(name, label, c[key]);
  }).join('');
  return fields + (actionElements.includes(node.type) ? actionFields(c.action || {}, context) : '') || '<p>This element has no content fields.</p>';
}

function actionFields(action, context) {
  const select = (key, label, options, placeholder) => `<label>${label}<select data-element-action="${key}">
    ${(placeholder ? [['', placeholder], ...options] : options).map(([value, text]) =>
      `<option value="${esc(value)}" ${(action[key] || '') === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}
    </select></label>`;
  const field = (key, label) => `<label>${label}<input data-element-action="${key}" value="${esc(action[key])}"></label>`;
  let target = '';
  switch (action.type) {
    case 'go_page': target = select('pageId', 'Destination', context.campaign.steps.map(page => [page.id, page.name]), 'Choose a page'); break;
    case 'go_url': target = field('url', 'URL'); break;
    case 'route': target = select('routeId', 'Funnel route', actionRoutes(context.campaign, context.campaign.steps[context.selectedPage]), 'Choose a route'); break;
    case 'scroll': target = select('sectionId', 'Section', context.campaign.steps[context.selectedPage].sections.map(section => [section.id, nodeLabel(section)]), 'Choose a section'); break;
    case 'cart_add': target = button('shopify-pick', 'Choose Shopify variant', false, 'data-product-field="variant"') +
      (action.variantId ? '<p>' + esc(action.variantTitle || action.variantId) + '</p>' +
        button('product-remove', 'Remove variant', false, 'data-product-field="variant"') : ''); break;
    case 'bundle_add':
      target = select('bundleId', 'Bundle', (context.workspace.bundles || []).map(bundle => [bundle.id, bundle.name]), 'Choose a bundle') +
        '<button type="button" data-action="bundles">Manage bundles</button>';
      break;
    case 'submit_form': target = '<p>Connect a form before using this action on a storefront.</p>'; break;
  }
  return select('type', 'Action', actionTypes) + target;
}

function colorField(node, brand, field, label, fallback) {
  const style = node.style || {};
  const value = resolvedColor(style, field, brand) || brand[fallback];
  const selected = style[field + 'Token'];
  return `<fieldset class="wp-color-control"><legend>${label}</legend><div class="wp-color-inputs">
    <input type="color" aria-label="${label} picker" data-property="style.${field}" value="${esc(value)}">
    ${input('style.' + field, label + ' hex', value, 'pattern="#[A-Fa-f0-9]{6}"')}</div>
    <div class="wp-swatches">${brandColors.map(([key, name]) => button('color-token',
      `<span aria-hidden="true" style="background:${hexColor(brand[key])}"></span>`, false,
      `data-color-field="${field}" data-token="${key}" aria-pressed="${key === selected}" aria-label="${label}: ${name}" title="${name}"`)).join('')}</div>
    ${button('color-token', 'Reset to Brand Kit', !selected && !style[field], `data-color-field="${field}"`)}</fieldset>`;
}

function boxField(node, label, key) {
  const box = node.layout?.[key] || {};
  const px = key === 'paddingBox' ? node.layout?.padding || 0 : 0;
  return `<fieldset class="wp-box"><legend>${label}</legend><div class="wp-box-grid">
    ${sides.map(side => `<label class="wp-box-${side}">${side[0].toUpperCase() + side.slice(1)}
      <input type="number" step="1" min="${key === 'paddingBox' ? 0 : -192}" max="192"
        value="${box[side] ?? px}" data-box="${key}" data-side="${side}"></label>`).join('')}
    <div class="wp-box-center" aria-hidden="true"></div>
    </div><div class="wp-box-options"><label><input type="checkbox" data-box="${key}" data-side="linked" ${box.linked ? 'checked' : ''}> Link sides</label>
    <label>Unit <select data-box="${key}" data-side="unit"><option value="px">px</option>
      <option value="%" ${box.unit === '%' ? 'selected' : ''}>%</option></select></label></div></fieldset>`;
}

export function inspector(page, context) {
  const target = locate(page, context.selection) || locate(page, page.id);
  const {node, siblings, index} = target;
  let fields;
  switch (context.tab) {
    case 'Style':
      fields = colorField(node, context.brand, 'color', 'Text color', 'ink') +
        colorField(node, context.brand, 'background', 'Background', 'paper') +
        colorField(node, context.brand, 'borderColor', 'Border color', 'ink') +
        selectField('style.align', 'Alignment', [['', 'Inherit'], ['left', 'Left'], ['center', 'Center'], ['right', 'Right']], [node.style?.align || '']) +
        input('style.radius', 'Corner radius (px)', node.style?.radius, 'type="number" min="0" max="96"');
      if (node.kind === 'element' && node.type !== 'divider' && node.type !== 'spacer') {
        fields += selectField('style.textStyle', 'Brand text style', [['', 'Inherit'], ['heading', 'Heading'], ['body', 'Body']], [node.style?.textStyle || '']) +
          selectField('style.fontFamily', 'Font family', [['', 'Inherit'], ...Object.keys(fontFamilies).map(font => [font, font])], [node.style?.fontFamily || '']) +
          input('style.fontSize', 'Font size (px)', node.style?.fontSize, 'type="number" min="8" max="120"') +
          selectField('style.fontWeight', 'Weight', [['', 'Inherit'], ...[300, 400, 500, 600, 700, 800, 900].map(weight => [String(weight), String(weight)])], [String(node.style?.fontWeight || '')]) +
          input('style.lineHeight', 'Line height', node.style?.lineHeight, 'type="number" min=".8" max="3" step=".05"') +
          input('style.letterSpacing', 'Letter spacing (px)', node.style?.letterSpacing, 'type="number" min="-3" max="12" step=".05"') +
          button('reset-text-style', 'Reset to Brand Style');
      }
      if (actionElements.includes(node.type) || node.type === 'header') fields +=
        colorField(node, context.brand, 'actionColor', 'Button color', 'accent') +
        selectField('style.buttonVariant', 'Button treatment', [['', 'Inherit'], ['solid', 'Solid'], ['outline', 'Outline'], ['quiet', 'Text']], [node.style?.buttonVariant || '']);
      break;
    case 'Layout':
      fields = boxField(node, 'Padding', 'paddingBox') + boxField(node, 'Margin', 'marginBox') +
        (childKey[node.kind] ? input('layout.gap', 'Child spacing (px)', node.layout?.gap, 'type="number" min="0" max="96"') : '');
      if (node.kind === 'row' && node.columns.length > 1) fields += columnShares(node).slice(0, -1).map((share, index) =>
        `<label>Column ${index + 1} width (%) <input type="number" data-column-width="${index}" min="1" max="99" step=".01"
          value="${Number(share.toFixed(2))}"></label>`).join('');
      break;
    case 'Visibility':
      fields = ['desktop', 'mobile'].map(device => `<label class="wp-check">
        <input type="checkbox" data-property="visibility.${device}" ${hidden(node, device) ? '' : 'checked'}>
        Show in ${device} preview</label>`).join('');
      break;
    case 'Advanced':
      fields = `<label>Custom CSS
        <textarea class="wp-code" rows="5" spellcheck="false" data-property="customCss" aria-describedby="wp-code-help">${esc(node.customCss)}</textarea>
        </label><p id="wp-code-help">Edit CSS declarations for this item, such as <code>color: #17151e;</code> and <code>padding: 12px;</code>. Use the Content tab for text and links.</p>
        <p>Schema ${node.schema}</p><p>Node ID <code>${esc(node.id)}</code></p>
        ${input('note', 'Editor note', node.note)}`;
      break;
    default: fields = contentFields(node, context);
  }
  const link = linkedRoot(page, node.id);
  const block = context.workspace.blocks.find(entry => entry.id === link?.blockId);
  const reusable = ['section', 'row', 'element'].includes(node.kind) && !link;
  const blockControls = block ? `<p class="wp2-link">Universal block: ${esc(block.name)}. Edits sync to all linked uses.</p>
    ${node.id === link.id ? button('unlink-block', 'Detach this use') : ''}` : reusable ?
    `<details class="wp2-block"><summary>Save to reusable blocks</summary><form data-block-form>
      <label>Block name <input name="name" maxlength="80" required></label>
      <label><input type="checkbox" name="universal"> Universal block</label>
      <button type="submit">Save block</button></form></details>` : '';
  return `<aside class="properties wp-inspector" id="wp-inspector" aria-label="Inspector" data-inspect="${esc(node.id)}">
    <header><div><small>INSPECTOR</small><h2>${esc(nodeLabel(node))}</h2></div>
    ${button('canvas', 'Back to canvas')}</header>
    <nav class="wp-tabs" aria-label="Inspector views">${tabs.map(tab =>
      button('tab', tab, false, `data-tab="${tab}" aria-pressed="${tab === context.tab}"`)).join('')}</nav>
    <div class="wp-fields">${fields}</div>${blockControls}
    ${childKey[node.kind] ? `<div class="wp-add">${addControls(node)}</div>` : ''}
    ${siblings ? `<div class="wp-actions" aria-label="Structure actions">
      ${button('up', 'Move up', index === 0)}
      ${button('down', 'Move down', index === siblings.length - 1)}
      ${button('move', context.moving ? 'Cancel move' : 'Move to…')}
      ${button('duplicate', 'Duplicate')}${tool('delete', '🗑', 'Delete ' + kindLabel(node.kind))}
    </div>` : ''}</aside>`;
}
