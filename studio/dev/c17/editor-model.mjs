export const schema = 4;
export const copy = value => JSON.parse(JSON.stringify(value));
/** @returns {string} */
export const id = () => crypto.randomUUID();

export const elements = {
  heading: {label: 'Heading', fields: {text: 'Heading', tag: 'Heading level'}, defaults: {text: 'New heading', tag: 'h2'}},
  text: {label: 'Paragraph', fields: {text: 'Copy'}, defaults: {text: 'Add your copy here.'}},
  subheading: {label: 'Subheading', fields: {text: 'Copy'}, defaults: {text: 'Add a subheading'}},
  'rich-text': {label: 'Rich text', fields: {text: 'Copy (*italic*, **bold**)'},
    defaults: {text: 'Use **bold** and *italic* to add emphasis.'}},
  bullets: {label: 'Bullet list', fields: {text: 'One item per line'}, defaults: {text: 'First item\nSecond item'}},
  eyebrow: {label: 'Eyebrow / Label', fields: {text: 'Label'}, defaults: {text: 'Add a label'}},
  quote: {label: 'Quote', fields: {text: 'Quote', attribution: 'Attribution'}, defaults: {text: 'Add a quote.', attribution: ''}},
  'text-link': {label: 'Text link', fields: {text: 'Link label', url: 'Destination'}, defaults: {text: 'Learn more', url: ''}},
  'icon-button': {label: 'Icon button', fields: {text: 'Accessible label', icon: 'Icon', url: 'Destination'},
    defaults: {text: 'Continue', icon: 'arrow', url: ''}},
  icon: {label: 'Icon', fields: {icon: 'Icon'}, defaults: {icon: 'check'}},
  spacer: {label: 'Spacer', fields: {size: 'Height (px)'}, defaults: {size: 24}},
  progress: {label: 'Progress bar', fields: {text: 'Label', percent: 'Percent'}, defaults: {text: 'Progress', percent: 50}},
  accordion: {label: 'Accordion', fields: {items: 'Panels'}, defaults: {items: [['Panel title', 'Add content.']]}},
  price: {label: 'Price', fields: {text: 'Displayed price'}, defaults: {text: '$0.00'}},
  'add-to-cart': {label: 'Add to cart', fields: {text: 'Button label'}, defaults: {text: 'Add to cart', action: {type: 'cart_add'}}},
  'bundle-builder': {label: 'Bundle offer', fields: {text: 'Button label'}, defaults: {text: 'Add bundle to cart', action: {type: 'bundle_add'}}},
  image: {label: 'Image', fields: {url: 'Image URL', alt: 'Alternative text'}, defaults: {url: '', alt: ''}},
  button: {label: 'Button', fields: {text: 'Button label', url: 'Destination'}, defaults: {text: 'Continue', url: ''}},
  divider: {label: 'Divider', fields: {}, defaults: {}},
  'product-grid': {label: 'Product grid', fields: {products: 'Products'}, defaults: {products: []}},
  'product-card': {label: 'Product card', fields: {product: 'Product'}, defaults: {product: ''}},
  'product-selector': {label: 'Product selector', fields: {products: 'Products'}, defaults: {products: []}},
  testimonial: {label: 'Testimonial', fields: {text: 'Quote', attribution: 'Attribution'}, defaults: {text: 'Add an approved quote.', attribution: ''}},
  faq: {label: 'FAQ', fields: {items: 'Questions and answers'}, defaults: {items: [['New question', 'Add your answer.']]}},
  video: {label: 'Video', fields: {url: 'Shopify-hosted video URL', text: 'Caption'}, defaults: {url: '', text: ''}},
  'logo-strip': {label: 'Logo strip', fields: {items: 'Logos'}, defaults: {items: [['Company name', '']]}},
  countdown: {label: 'Countdown', fields: {endsAt: 'Ends at (ISO date and time with offset)', text: 'Label'},
    defaults: {endsAt: '', text: 'Offer ends in'}},
  review: {label: 'Review', fields: {product: 'Reviewed product'}, defaults: {product: ''}},
  'review-grid': {label: 'Review grid', fields: {product: 'Reviewed product'}, defaults: {product: ''}},
  'review-summary': {label: 'Rating summary', fields: {product: 'Reviewed product'}, defaults: {product: ''}},
  header: {label: 'Header', fields: {text: 'Brand name', link: 'Link label', url: 'Destination'}, defaults: {text: 'Your brand', link: '', url: ''}},
  footer: {label: 'Footer', fields: {text: 'Footer heading', detail: 'Footer copy'}, defaults: {text: 'Your brand', detail: ''}},
  cards: {label: 'Benefits', fields: {items: 'Benefit cards'}, defaults: {items: []}},
};

export const childKey = {page: 'sections', section: 'rows', row: 'columns', column: 'elements'};
export const childKind = {sections: 'section', rows: 'row', columns: 'column', elements: 'element'};
const label = {section: 'Section', row: 'Row', column: 'Column'};
export const nodeLabel = node => node.name || elements[node.type]?.label || label[node.kind] || 'Page';

export function node(kind, values = {}, key = id()) {
  return {id: key, schema, kind, style: {}, layout: {}, visibility: {}, ...values};
}
/** @param {string} type @param {object} content @param {string} [key] */
export function element(type, content = {}, key) {
  return node('element', {type, content: {...copy(elements[type].defaults), ...content}}, key);
}
export const column = () => node('column', {elements: []});
export const row = (count = 1) => node('row', {columns: Array.from({length: count}, column)});
export const section = () => node('section', {rows: [row()]});

export function migrateSection(value, key) {
  if (Array.isArray(value.rows)) return copy(value);
  const {heading, body, button, url, image, items, products, type} = value;
  const parts = [];
  const add = (type, content) => parts.push(element(type, content, key + '/element-' + parts.length));
  if (type === 'header') add('header', {text: heading || '', link: button || '', url: url || ''});
  else if (type === 'footer') add('footer', {text: heading || '', detail: body || ''});
  else if (type === 'testimonial' || type === 'proof') {
    add('testimonial', {text: body || '', attribution: heading || ''});
  } else {
    if (heading) add('heading', {text: heading, tag: type === 'hero' ? 'h1' : 'h2'});
    if (type === 'image') add('image', {url: image || '', alt: heading || ''});
    if (body) add('text', {text: body});
    if (button) add('button', {text: button, url: url || ''});
    if (['products', 'bundle'].includes(type)) add('product-grid', {products: products || [], showDefault: !products?.length});
    if (type === 'faq') add('faq', {items: normalizeItems(items)});
  }
  if (items?.length && type !== 'faq') add('cards', {items: normalizeItems(items)});
  return node('section', {
    legacyType: type,
    legacy: copy(value),
    rows: [node('row', {columns: [node('column', {elements: parts}, key + '/column')]}, key + '/row')],
  }, key);
}

function normalizeItems(items = []) {
  return items.map(item => Array.isArray(item) ? item : [item.heading || '', item.body || '']);
}

export function migrate(raw) {
  if (!raw || !Array.isArray(raw.steps)) throw Error('Unrecognized funnel document.');
  if (raw.schema > schema) throw Error('This funnel requires a newer version of Studio.');
  return {
    ...copy(raw), id: raw.id || 'legacy-funnel', schema,
    steps: raw.steps.map((page, index) => {
      const key = page.id || 'legacy-page-' + index;
      return node('page', {...copy(page), id: key, schema, kind: 'page',
        sections: (page.sections || []).map((value, i) => migrateSection(value, value.id || key + '/section-' + i)),
      }, key);
    }),
  };
}

export function locate(page, key, siblings = null, index = -1, parent = null) {
  if (page.id === key) return {node: page, siblings, index, parent};
  const children = page[childKey[page.kind]] || [];
  for (let i = 0; i < children.length; i++) {
    const found = locate(children[i], key, children, i, page);
    if (found) return found;
  }
  return null;
}

export function duplicate(value) {
  const result = {...copy(value), id: id()};
  const key = childKey[result.kind];
  if (key) result[key] = result[key].map(duplicate);
  return result;
}

export function move(page, sourceId, parentId, slot) {
  const source = locate(page, sourceId);
  const target = locate(page, parentId)?.node;
  const key = childKey[target?.kind];
  if (!source?.siblings || !key || childKind[key] !== source.node.kind) return false;
  const siblings = target[key];
  if (!Number.isInteger(slot) || slot < 0 || slot > siblings.length) return false;
  const same = source.siblings === siblings;
  const index = same && source.index < slot ? slot - 1 : slot;
  if (same && source.index === index) return false;
  source.siblings.splice(source.index, 1);
  siblings.splice(index, 0, source.node);
  return true;
}

export function history(limit = 60) {
  const past = [];
  const future = [];
  return {
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    push(before) {
      past.push(copy(before));
      if (past.length > limit) past.shift();
      future.length = 0;
    },
    undo(current) {
      if (!past.length) return null;
      future.push(copy(current));
      return past.pop();
    },
    redo(current) {
      if (!future.length) return null;
      past.push(copy(current));
      return future.pop();
    },
  };
}

export function firstSectionText(node) {
  if (node.kind === 'element') {
    const {text, items} = node.content || {};
    const value = text || items?.[0]?.[0] || '';
    return String(value).replace(/\s+/g, ' ').trim();
  }
  for (const child of node[childKey[node.kind]] || []) {
    const label = firstSectionText(child);
    if (label) return label;
  }
  return '';
}

const cssProperties = new Set((
  'color background-color border-color border-width border-style border-radius box-shadow ' +
  'opacity text-align text-transform text-decoration font-family font-size font-weight font-style ' +
  'line-height letter-spacing word-spacing padding padding-top padding-right padding-bottom ' +
  'padding-left margin margin-top margin-right margin-bottom margin-left max-width ' +
  'gap row-gap column-gap'
).split(' '));

export function nodeCss(source) {
  const declarations = [];
  const rejected = [];
  for (const entry of String(source || '').split(';')) {
    if (!entry.trim()) continue;
    const separator = entry.indexOf(':');
    const property = entry.slice(0, separator).trim().toLowerCase();
    const value = entry.slice(separator + 1).trim();
    const allowed = separator > 0 && cssProperties.has(property) && value &&
      !/[\\{}<>!@]|(?:url|image-set)\s*\(/i.test(value);
    if (allowed) declarations.push([property, value]);
    else rejected.push(separator > 0 ? property : entry.trim());
  }
  return {declarations, rejected};
}
