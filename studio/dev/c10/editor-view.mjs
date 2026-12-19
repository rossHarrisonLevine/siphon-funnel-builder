import {esc} from './html.mjs';
export {esc};
import {childKey, elements, firstSectionText, locate, nodeCss, nodeLabel} from './editor-model.mjs?rev=c05';
import {linkedRoot, safeImage} from './workspace.mjs?rev=c05';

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
  const action = (text, url) => {
    const href = safeUrl(url);
    return preview && href && /^https?:/i.test(href)
      ? `<a class="action" href="${href}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`
      : `<span class="action"${preview && href ? ` title="Destination: ${href}"` : ''}>${esc(text)}</span>`;
  };
  const products = (c.product ? [c.product] : c.products || [])
    .map(key => context.catalog.find(p => p.id === key)).filter(Boolean);
  switch (node.type) {
    case 'heading': {
      const tag = ['h1', 'h2', 'h3', 'h4'].includes(c.tag) ? c.tag : 'h2';
      return `<${tag}${inline('text', 'Heading copy')}>${esc(c.text)}</${tag}>`;
    }
    case 'text': return `<p${inline('text', 'Paragraph copy')}>${esc(c.text)}</p>`;
    case 'image': {
      const asset = context.workspace.assets.find(entry => entry.id === c.assetId);
      const url = asset && safeImage(asset.url) ? esc(asset.url) : safeUrl(c.url, true);
      return url ? `<img class="wp-image" src="${url}" alt="${esc(c.alt)}">`
        : '<span class="wp-placeholder">Add an image URL in Content</span>';
    }
    case 'button': return action(c.text, c.url);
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
    case 'testimonial': return `<blockquote><p${inline('text', 'Quote')}>${esc(c.text)}</p>
      <cite${inline('attribution', 'Attribution')}>${esc(c.attribution)}</cite></blockquote>`;
    case 'faq': return (c.items || []).map(([title, body]) =>
      `<details open><summary>${esc(title)}</summary><p>${esc(body)}</p></details>`).join('');
    case 'cards': return `<div class="cards">${(c.items || []).map(([title, body]) =>
      `<div class="card"><strong>${esc(title)}</strong><span>${esc(body)}</span></div>`).join('')}</div>`;
    case 'video': return `<span class="wp-placeholder">${esc(c.text)}</span>`;
    case 'header': return `<div class="mini-header"><strong${inline('text', 'Header copy')}>${esc(c.text)}</strong>
      ${c.link ? action(c.link, c.url) : ''}</div>`;
    case 'footer': return `<div class="footer-mark"><strong${inline('text', 'Footer heading')}>${esc(c.text)}</strong>
      <span${inline('detail', 'Footer copy')}>${esc(c.detail)}</span></div>`;
    default: return '<span class="wp-placeholder">Unsupported saved element</span>';
  }
}

function appearance(node) {
  const declarations = [];
  const {style = {}, layout = {}} = node;
  for (const [key, property] of [['color', 'color'], ['background', 'background-color']]) {
    if (/^#[a-f\d]{6}$/i.test(style[key])) declarations.push(property + ':' + style[key]);
  }
  if (['left', 'center', 'right'].includes(style.align)) declarations.push('text-align:' + style.align);
  if (/^#[a-f\d]{6}$/i.test(style.actionColor)) declarations.push('--node-action:' + style.actionColor);
  if (Number.isInteger(style.radius)) {
    declarations.push('border-radius:' + style.radius + 'px');
    declarations.push('--node-radius:' + style.radius + 'px');
  }
  if (Number.isInteger(layout.padding)) declarations.push('--node-padding:' + layout.padding + 'px');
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

export function renderNode(node, context, preview = false) {
  if (preview && hidden(node, context.device)) return '';
  const selected = node.id === context.selection;
  const children = node[childKey[node.kind]];
  const rendered = children ? children.map((child, index) =>
    (preview ? '' : drop(node, index)) + renderNode(child, context, preview)).join('') : '';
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
    ${node.kind === 'page' ? '' : tool('delete', '×', 'Delete ' + kindLabel(node.kind))}
    ${hidden(node, context.device) ? '<small>Hidden in preview</small>' : ''}
    </div>`;
  const legacy = ['hero', 'header', 'footer', 'cta'].includes(node.legacyType) ? ' ' + node.legacyType : '';
  const kind = ['page', 'section', 'row', 'column', 'element'].includes(node.kind) ? node.kind : 'element';
  return `<div data-node="${esc(node.id)}" class="wp-node wp-${kind}${legacy}${selected && !preview ? ' wp-selected' : ''}${children && !children.length ? ' wp-empty' : ''}"
      data-button-variant="${['solid', 'outline', 'quiet'].includes(node.style?.buttonVariant) ? node.style.buttonVariant : ''}" style="${appearance(node)}">${controls}${body}</div>`;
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
  return Object.entries(elements[node.type]?.fields || {}).map(([key, label]) => {
    const name = 'content.' + key;
    if (key === 'tag') return selectField(name, label, ['h1', 'h2', 'h3', 'h4'].map(h => [h, h.toUpperCase()]), [c.tag]);
    if (key === 'items') return (c.items || []).map(([title, body], i) =>
      `<fieldset><legend>${node.type === 'faq' ? 'Question' : 'Benefit'} ${i + 1}</legend>
        ${input('item.' + i + '.0', 'Title', title)}${input('item.' + i + '.1', 'Copy', body)}
        ${button('remove-item', 'Remove item', false, `data-item-index="${i}"`)}</fieldset>`).join('') + button('add-item', 'Add item');
    if (key === 'product' || key === 'products') {
      const multiple = key === 'products';
      const chosen = multiple ? c.products || [] : [c.product || ''];
      const available = context.catalog.map(p => [p.id, p.title]);
      const missing = chosen.filter(id => id && !available.some(([value]) => value === id));
      const options = [...available, ...missing.map(id => [id, 'Unavailable saved product'])];
      if (!multiple) options.unshift(['', 'Choose a product']);
      return options.length ? selectField(name, label, options, chosen, multiple) : '<p>No Shopify products available.</p>';
    }
    if (key === 'text' && ['text', 'testimonial'].includes(node.type)) {
      return `<label>${label}<textarea data-property="${name}">${esc(c[key])}</textarea></label>`;
    }
    return input(name, label, c[key]);
  }).join('') || '<p>This element has no content fields.</p>';
}

export function inspector(page, context) {
  const target = locate(page, context.selection) || locate(page, page.id);
  const {node, siblings, index} = target;
  let fields;
  switch (context.tab) {
    case 'Style':
      fields = input('style.color', 'Text color (#RRGGBB)', node.style?.color, 'pattern="#[A-Fa-f0-9]{6}"') +
        input('style.background', 'Background (#RRGGBB)', node.style?.background, 'pattern="#[A-Fa-f0-9]{6}"') +
        selectField('style.align', 'Alignment', [['', 'Inherit'], ['left', 'Left'], ['center', 'Center'], ['right', 'Right']], [node.style?.align || '']) +
        input('style.radius', 'Corner radius (px)', node.style?.radius, 'type="number" min="0" max="96"');
      if (['button', 'header'].includes(node.type)) fields +=
        input('style.actionColor', 'Button color override (#RRGGBB)', node.style?.actionColor, 'pattern="#[A-Fa-f0-9]{6}"') +
        selectField('style.buttonVariant', 'Button treatment', [['', 'Inherit'], ['solid', 'Solid'], ['outline', 'Outline'], ['quiet', 'Text']], [node.style?.buttonVariant || '']);
      break;
    case 'Layout':
      fields = input('layout.padding', 'Padding (px)', node.layout?.padding, 'type="number" min="0" max="96"') +
        (childKey[node.kind] ? input('layout.gap', 'Child spacing (px)', node.layout?.gap, 'type="number" min="0" max="96"') : '');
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
      ${button('duplicate', 'Duplicate')}${button('delete', 'Delete ' + kindLabel(node.kind))}
    </div>` : ''}</aside>`;
}
