import {actionDestination, iconFor, sectionAnchor} from './element-actions.mjs';
import {boxValue, resolvedColor, typography} from './node-style.mjs';
import {esc, richText} from './html.mjs';
import {brandDefault, safeImage} from './workspace.mjs';
import {nodeCss} from './editor-model.mjs';
import {previewAction} from './private-preview.mjs';

const children = {page: 'sections', section: 'rows', row: 'columns', column: 'elements'};
const pagePath = /^\/pages\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const fonts = {
  'LCT IptEX': '"LCT IptEX", "Space Grotesk", Arial, sans-serif',
  'Space Grotesk': '"Space Grotesk", Arial, sans-serif',
  'System sans': 'system-ui, sans-serif',
};
const scales = {compact: '0.88', standard: '1', large: '1.18'};
const color = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '';
const pixels = value => Number.isInteger(value) && value >= 0 && value <= 96 ? value + 'px' : '';
const choice = (value, allowed) => allowed.includes(value) ? value : '';
const token = (values, value, fallback) => Object.hasOwn(values, value) ? values[value] : values[fallback];

const stylesheet = `<style>
.siphon-page { color:var(--sp-ink); background:var(--sp-paper); font-family:var(--sp-body); line-height:1.5; overflow-wrap:anywhere; }
.siphon-page, .siphon-page * { box-sizing:border-box; }
.siphon-page .sp-section { padding:clamp(1.25rem,5vw,4rem); }
.siphon-page .sp-hero, .siphon-page .sp-footer { background:var(--sp-ink); color:var(--sp-paper); }
.siphon-page .sp-row, .siphon-page .sp-column, .siphon-page .sp-cards { display:grid; gap:var(--sp-gap); min-width:0; }
.siphon-page .sp-row { grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); grid-template-columns:var(--sp-columns,none); }
.siphon-page .sp-logo-strip { display:flex; flex-wrap:wrap; gap:1rem; list-style:none; padding:0; }
.siphon-page .sp-logo-strip img { max-height:3rem; width:auto; }
.siphon-page .sp-cards { grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr)); }
.siphon-page .sp-card { padding:1rem; border:1px solid currentColor; border-radius:var(--sp-radius); }
.siphon-page .sp-row + .sp-row, .siphon-page details + details { margin-top:var(--sp-gap); }
.siphon-page :is(h1,h2,h3,h4) { font-family:var(--sp-heading); color:inherit; line-height:1.1; margin:0; }
.siphon-page h1 { font-size:calc(clamp(2rem,5vw,4rem) * var(--sp-scale)); }
.siphon-page h2 { font-size:calc(clamp(1.4rem,3vw,2.25rem) * var(--sp-scale)); }
.siphon-page :is(h1,h2,h3,h4) { text-wrap:balance; }
.siphon-page blockquote { margin:0; border-inline-start:3px solid var(--sp-action); padding-inline:1rem; }
.siphon-page .sp-text-link { color:inherit; text-decoration:underline; }
.siphon-page .sp-eyebrow { font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
.siphon-page .sp-local-font :is(p,h1,h2,h3,h4,li,cite,figcaption,summary,strong,span,label,a) { font-family:var(--local-font); }
.siphon-page .sp-local-size :is(p,h1,h2,h3,h4,li,cite,figcaption,summary,strong,span,label,a) { font-size:var(--local-size); }
.siphon-page .sp-local-weight :is(p,h1,h2,h3,h4,li,cite,figcaption,summary,strong,span,label,a) { font-weight:var(--local-weight); }
.siphon-page .sp-local-height :is(p,h1,h2,h3,h4,li,cite,figcaption,summary,strong,span,label,a) { line-height:var(--local-height); }
.siphon-page .sp-local-tracking :is(p,h1,h2,h3,h4,li,cite,figcaption,summary,strong,span,label,a) { letter-spacing:var(--local-tracking); }
.siphon-page .sp-text-color .sp-action { color:inherit; }
.siphon-page p { margin:0; white-space:pre-line; }
.siphon-page :is(img,video) { display:block; max-width:100%; height:auto; }
.siphon-page .sp-action { display:inline-block; padding:.65rem 1rem; border:2px solid transparent; border-radius:var(--sp-radius); color:var(--sp-action-ink); background:var(--sp-action); font-weight:700; text-decoration:none; }
.siphon-page [data-sp-button="outline"] .sp-action { background:transparent; color:inherit; border-color:currentColor; }
.siphon-page [data-sp-button="quiet"] .sp-action { background:transparent; color:inherit; text-decoration:underline; }
.siphon-page :focus-visible { outline:2px solid currentColor; outline-offset:3px; }
.siphon-page summary { cursor:pointer; }
@media (max-width:600px) {
  .siphon-page .sp-row { grid-auto-flow:row; grid-template-columns:none; }
  .siphon-page .sp-hide-mobile, .siphon-page.sp-hide-mobile { display:none; }
}
@media (min-width:601px) {
  .siphon-page .sp-hide-desktop, .siphon-page.sp-hide-desktop { display:none; }
}
</style>`;

function urlFor(value, image = false) {
  const path = typeof value === 'string' ? value.trim() : '';
  if (!path || /[\\\p{Cc}]/u.test(path)) return '';
  if (!image && /^\/(?!\/)/.test(path)) return path;
  try {
    const url = new URL(path);
    const allowed = image ? url.protocol === 'https:' && url.host === 'cdn.shopify.com' : url.protocol === 'https:';
    return allowed && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function contrastInk(hex) {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  return luminance > .179 ? '#000000' : '#ffffff';
}

const declarations = entries => entries.filter(([, value]) => value).map(([key, value]) => key + ':' + value).join(';');

/**
 * Compile a native Shopify Page candidate from Studio data. This operation has no side effects.
 * @param {any} page
 * @param {any} brand
 * @param {{id: string, url: string}[]} [assets]
 * @param {any} [funnel]
 * @param {any[]} [bundles]
 * @param {{privateView?: boolean, catalog?: any[]}} [options]
 */
export function compileStorefrontPage(page, brand, assets = [], funnel, bundles = [], options = {}) {
  const title = typeof page.name === 'string' ? page.name.trim() : '';
  const path = typeof page.path === 'string' ? page.path : '';
  const issues = new Set();
  if (!options.privateView && !pagePath.test(path)) issues.add('Choose a native Shopify Page path under /pages/.');
  if (!title) issues.add('Add a storefront page title.');
  const action = color(brand.accent) || brandDefault.accent;
  const tokens = [
    ['--sp-ink', color(brand.ink) || brandDefault.ink], ['--sp-paper', color(brand.paper) || brandDefault.paper],
    ['--sp-action', action], ['--sp-action-ink', contrastInk(action)],
    ['--sp-heading', token(fonts, brand.headingFont, brandDefault.headingFont)],
    ['--sp-body', token(fonts, brand.bodyFont, brandDefault.bodyFont)],
    ['--sp-scale', token(scales, brand.typeScale, 'standard')],
    ['--sp-radius', pixels(brand.radius) || pixels(brandDefault.radius)],
    ['--sp-gap', pixels(brand.spacing) || pixels(brandDefault.spacing)],
  ];
  const variant = choice(brand.buttonVariant, ['solid', 'outline', 'quiet']) || 'solid';

  function link(text, destination, anchor = false, type = 'button', icon) {
    const href = anchor ? destination : urlFor(destination);
    if (!href || !String(text || '').trim()) {
      issues.add('Each button needs a label and a safe HTTPS or store-relative destination.');
      return '';
    }

    const label = type === 'icon-button' ? `<span aria-hidden="true">${iconFor(icon)}</span>` : esc(text);
    return `<a class="${type === 'text-link' ? 'sp-text-link' : 'sp-action'}" href="${esc(href)}"${type === 'icon-button' ? ` aria-label="${esc(text)}"` : ''}>${label}</a>`;
  }

  function privateLink(text, content, type = 'button', icon) {
    const target = previewAction(content, funnel, page);
    const label = type === 'icon-button' ? iconFor(icon) : esc(text);
    const css = type === 'text-link' ? 'sp-text-link' : 'sp-action';
    return target ? `<button type="button" class="${css}" data-preview-page="${esc(target.pageId)}"
      data-preview-anchor="${esc(target.anchor)}"${type === 'icon-button' ? ` aria-label="${esc(text)}"` : ''}>${label}</button>` :
      `<span class="${css}" aria-disabled="true">${label}</span>`;
  }

  function renderElement(node) {
    const c = node.content || {};
    const items = Array.isArray(c.items) ? c.items.filter(Array.isArray) : [];
    switch (node.type) {
      case 'heading': {
        const tag = choice(c.tag, ['h1', 'h2', 'h3', 'h4']) || 'h2';
        return `<${tag}>${esc(c.text)}</${tag}>`;
      }
      case 'text': return `<p>${esc(c.text)}</p>`;
      case 'subheading': return `<h3>${esc(c.text)}</h3>`;
      case 'eyebrow': return `<p class="sp-eyebrow">${esc(c.text)}</p>`;
      case 'rich-text': return richText(c.text);
      case 'bullets': return `<ul>${String(c.text || '').split('\n').filter(line => line.trim()).map(line => `<li>${esc(line)}</li>`).join('')}</ul>`;
      case 'price': return `<strong>${esc(c.text)}</strong>`;
      case 'icon': return `<span aria-hidden="true">${iconFor(c.icon)}</span>`;
      case 'spacer': return `<div aria-hidden="true" style="height:${Number.isInteger(c.size) && c.size >= 0 && c.size <= 240 ? c.size : 24}px"></div>`;
      case 'progress': return `<label>${esc(c.text)} <progress value="${Number.isInteger(c.percent) && c.percent >= 0 && c.percent <= 100 ? c.percent : 0}" max="100"></progress></label>`;
      case 'text-link': case 'icon-button': case 'bundle-builder': case 'add-to-cart': case 'button': {
        if (options.privateView) return privateLink(c.text, c, node.type, c.icon);
        if (!c.action) return link(c.text, c.url, false, node.type, c.icon);
        const destination = actionDestination(c.action, funnel, page, bundles);
        if (!destination) {
          issues.add('Configure a supported storefront action for “' + (c.text || 'Button') + '”.');
          return '';
        }
        return link(c.text, destination, c.action.type === 'scroll', node.type, c.icon);
      }
      case 'image': {
        const source = c.assetId ? assets.find(asset => asset.id === c.assetId)?.url : c.url;
        const url = options.privateView && /^data:/i.test(source || '') && safeImage(source) ? source : urlFor(source, true);
        if (url) return `<img src="${esc(url)}" alt="${esc(c.alt)}" loading="lazy">`;
        issues.add('Use a Shopify CDN image for storefront output.');
        return '';
      }
      case 'product-selector':
        if (!options.privateView) { issues.add('Storefront rendering is unavailable for product-selector.'); return ''; }
        // A private preview can show saved catalog labels without a shopping action.
      case 'product-card': case 'product-grid': {
        const ids = node.type === 'product-card' ? [c.product].filter(Boolean) : Array.isArray(c.products) ? c.products : [];
        const snapshots = Array.isArray(c.productSnapshots) ? c.productSnapshots : [];
        const products = ids.map(id => snapshots.find(product => product?.id === id) ||
          (options.privateView && options.catalog?.find(product => product.id === id)));
        if (options.privateView) return `<div class="sp-cards">${products.filter(Boolean).map(product => {
          const photo = urlFor(product.featuredImage?.url, true);
          return `<div class="sp-card">${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : ''}<strong>${esc(product.title)}</strong></div>`;
        }).join('')}</div>`;
        if (!ids.length || products.some(product => !product?.handle || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.handle))) {
          issues.add('Choose Shopify products with the native product picker before publishing Product or Product grid.');
          return '';
        }
        return `<div class="sp-cards">${products.map(product => {
          const photo = urlFor(product.featuredImage?.url, true);
          return `<a class="sp-card sp-text-link" href="/products/${esc(product.handle)}">
            ${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : ''}<strong>${esc(product.title)}</strong></a>`;
        }).join('')}</div>`;
      }
      case 'video': {
        const video = urlFor(c.url, true);
        if (video) return `<figure><video src="${esc(video)}" controls preload="metadata"></video>${c.text ? `<figcaption>${esc(c.text)}</figcaption>` : ''}</figure>`;
        issues.add('Choose a Shopify-hosted video.');
        return '';
      }
      case 'review': case 'review-grid': case 'review-summary':
        issues.add('Connect a supported review provider before publishing review elements.');
        return '';
      case 'divider': return '<hr>';
      case 'quote':
      case 'testimonial': return `<figure><blockquote><p>${esc(c.text)}</p></blockquote><figcaption>${esc(c.attribution)}</figcaption></figure>`;
      case 'header': return `<header><strong>${esc(c.text)}</strong>${c.link ? (options.privateView ? privateLink(c.link, c) : link(c.link, c.url)) : ''}</header>`;
      case 'footer': return `<footer><strong>${esc(c.text)}</strong><p>${esc(c.detail)}</p></footer>`;
      case 'cards': return `<div class="sp-cards">${items.map(([name, text]) =>
        `<div class="sp-card"><strong>${esc(name)}</strong><p>${esc(text)}</p></div>`).join('')}</div>`;
      case 'logo-strip': return `<ul class="sp-logo-strip">${items.map(([label, source]) => {
        const url = urlFor(source, true);
        if (!url) issues.add('Use Shopify CDN images for storefront logos.');
        return url ? `<li><img src="${esc(url)}" alt="${esc(label)}" loading="lazy"></li>` : '';
      }).join('')}</ul>`;
      case 'countdown':
        issues.add('The Shopify storefront timer runtime is required to publish a Countdown.');
        return '';
      case 'accordion':
      case 'faq': return items.map(([question, answer]) =>
        `<details><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join('');
      default:
        issues.add('Storefront rendering is unavailable for ' + (node.type || 'this element') + '.');
        return '';
    }
  }

  /** @param {any} node @param {string} kind @returns {string} */
  function render(node, kind, inheritedButton = variant) {
    if (!node || node.kind !== kind) {
      issues.add('The page contains an unsupported layout node.');
      return '';
    }
    const style = node.style || {};
    const layout = node.layout || {};
    const visibility = node.visibility || {};
    if (visibility.desktop === false && visibility.mobile === false) return '';
    if (node.customCss && !options.privateView) issues.add('Custom editor CSS is excluded from the storefront fragment.');
    const localAction = resolvedColor(style, 'actionColor', brand);
    const border = resolvedColor(style, 'borderColor', brand);
    const css = declarations([
      ...(kind === 'page' ? tokens : []),
      ['color', resolvedColor(style, 'color', brand)], ['background-color', resolvedColor(style, 'background', brand)],
      ['box-shadow', border && 'inset 0 0 0 1px ' + border],
      ...typography(style, 'var(--sp-heading)', 'var(--sp-body)'),
      ['text-align', choice(style.align, ['left', 'center', 'right'])],
      ['--sp-action', localAction], ['--sp-action-ink', localAction && contrastInk(localAction)],
      ['--sp-radius', pixels(style.radius)], ['border-radius', pixels(style.radius)],
      ['padding', boxValue(layout.paddingBox, layout.padding) || pixels(layout.padding)],
      ['margin', boxValue(layout.marginBox)], ['--sp-gap', pixels(layout.gap)],
      ['--sp-columns', kind === 'row' && node.columns?.some(column => column.layout?.share) ?
        node.columns.map(column => 'minmax(0,' + (Number.isFinite(column.layout?.share) && column.layout.share > 0 ? column.layout.share : 100) + 'fr)').join(' ') : ''],
      ...(options.privateView ? nodeCss(node.customCss).declarations : []),
    ]);
    const button = choice(style.buttonVariant, ['solid', 'outline', 'quiet']) || inheritedButton;
    const legacy = choice(node.legacyType, ['hero', 'footer']);
    const classes = [kind === 'page' ? 'siphon-page' : 'sp-' + kind,
      ...typography(style, 'var(--sp-heading)', 'var(--sp-body)').filter(([, value]) => value).map(([key]) => 'sp-' + key.slice(2)),
      resolvedColor(style, 'color', brand) && 'sp-text-color',
      legacy && 'sp-' + legacy, visibility.desktop === false && 'sp-hide-desktop',
      visibility.mobile === false && 'sp-hide-mobile'].filter(Boolean).join(' ');
    const childKey = children[kind];
    const childKind = childKey?.slice(0, -1);
    const content = childKey ? (Array.isArray(node[childKey]) ? node[childKey] : [])
      .map(child => render(child, childKind, button)).join('') : renderElement(node);
    const tag = kind === 'page' ? 'article' : kind === 'section' ? 'section' : 'div';
    return `<${tag} class="${classes}"${kind === 'section' ? ` id="${sectionAnchor(node.id)}"` : ''}${kind === 'element' ? ` data-sp-button="${button}"` : ''}${css ? ` style="${esc(css)}"` : ''}>${content}</${tag}>`;
  }

  const fragment = render(page, 'page');
  return {title, path, html: options.privateView || pagePath.test(path) ? stylesheet + fragment : '', issues: [...issues]};
}

export function storefrontPreviewDocument(output) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="referrer" content="no-referrer"><meta name="robots" content="noindex">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https://cdn.shopify.com; media-src https://cdn.shopify.com">
    <base target="_blank"><title>${esc(output.title)}</title><style>body{margin:0}</style></head>
    <body>${output.html}</body></html>`;
}

export function privatePreviewDocument(output) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="referrer" content="no-referrer"><meta name="robots" content="noindex">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https://cdn.shopify.com data:; media-src https://cdn.shopify.com; form-action 'none'; base-uri 'none'">
    <title>${esc(output.title)}</title><style>body{margin:0}button.sp-action,button.sp-text-link{font:inherit;cursor:pointer}button.sp-text-link{padding:0;border:0;background:none}[aria-disabled="true"]{opacity:.7}</style>
    </head><body>${output.html}</body></html>`;
}
