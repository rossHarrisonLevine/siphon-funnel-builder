import {childKey, copy, id} from './editor-model.mjs';

export const brandDefault = Object.freeze({
  name: 'Hollywood Modern Yoyos', ink: '#17151e', accent: '#f42b52', paper: '#eee9e4',
  yellow: '#ffc148', blue: '#6895dd', purple: '#b18be0', radius: 12,
  headingFont: 'LCT IptEX', bodyFont: 'Space Grotesk',
  typeScale: 'standard', spacing: 8, buttonVariant: 'solid', cardVariant: 'tinted',
});

export const workspaceDefault = () => ({
  schema: 1, brand: {...brandDefault}, folders: [], assets: [], blocks: [], bundles: [],
});
export const effectiveBrand = (workspace, funnel) => ({...brandDefault, ...workspace.brand, ...funnel.brandOverrides});

export function migrateBrand(funnel) {
  if (funnel.brandOverrides) return;
  funnel.brandOverrides = Object.fromEntries(Object.entries(funnel.brand || {}).filter(([key, value]) =>
    key in brandDefault && String(value).toLowerCase() !== String(brandDefault[key]).toLowerCase()));
}

export function walk(node, visit) {
  visit(node);
  for (const child of node[childKey[node.kind]] || []) walk(child, visit);
}

export function sourceTree(node) {
  const result = copy(node);
  delete result.blockId;
  delete result.sourceId;
  result.id = node.sourceId || node.id;
  const key = childKey[node.kind];
  if (key) result[key] = node[key].map(sourceTree);
  return result;
}

export function linkedRoot(node, key, current = null) {
  if (node.blockId) current = node;
  if (node.id === key) return current;
  for (const child of node[childKey[node.kind]] || []) {
    const found = linkedRoot(child, key, current);
    if (found) return found;
  }
  return null;
}

export function instantiate(tree, blockId = '', existing = null, adoptIds = false) {
  const previous = new Map();
  if (existing) walk(existing, node => previous.set(node.sourceId || node.id, node.id));
  function build(value, root = false) {
    const result = {...copy(value), id: root && existing ? existing.id : previous.get(value.id) || (adoptIds ? value.id : id())};
    if (blockId) {
      result.sourceId = value.id;
      if (root) result.blockId = blockId;
    }
    const key = childKey[value.kind];
    if (key) result[key] = value[key].map(child => build(child));
    return result;
  }
  return build(tree, true);
}

export function hydrateBlocks(funnel, workspace) {
  const blocks = new Map(workspace.blocks.map(block => [block.id, block]));
  function hydrate(node) {
    const block = blocks.get(node.blockId);
    if (block?.universal) return instantiate(block.tree, block.id, node);
    if (node.blockId && !block) walk(node, child => { delete child.blockId; delete child.sourceId; });
    const key = childKey[node.kind];
    if (key) node[key] = node[key].map(hydrate);
    return node;
  }
  funnel.steps.forEach(hydrate);
}

export function propagateBlocks(funnel, workspace, before) {
  const previous = new Map();
  for (const page of before.steps) walk(page, node => {
    if (node.blockId) previous.set(node.id, JSON.stringify(sourceTree(node)));
  });
  const replacement = new Map();
  for (const page of funnel.steps) walk(page, node => {
    if (!node.blockId || !previous.has(node.id)) return;
    const tree = sourceTree(node);
    if (JSON.stringify(tree) !== previous.get(node.id)) replacement.set(node.blockId, tree);
  });
  for (const block of workspace.blocks) {
    if (block.universal && replacement.has(block.id)) block.tree = replacement.get(block.id);
  }
  if (replacement.size) hydrateBlocks(funnel, workspace);
}

export const safeImage = value => /^https?:\/\/[^\s]+$/i.test(value || '') ||
  /^data:image\/(?:jpeg|png|webp);base64,[\w+/]+=*$/i.test(value || '');
export const workspaceBytes = workspace => new TextEncoder().encode(JSON.stringify(workspace)).length;
export const workspaceLimit = 900_000;

export async function encodeImage(file) {
  if (!file?.size || file.size > 12_000_000) {
    throw Error('Choose a PNG, JPEG, or WebP up to 12 MB.');
  }
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const match = (offset, signature) => signature.every((byte, i) => bytes[offset + i] === byte);
  const type = match(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ? 'image/png'
    : match(0, [0xff, 0xd8, 0xff]) ? 'image/jpeg'
      : match(0, [0x52, 0x49, 0x46, 0x46]) && match(8, [0x57, 0x45, 0x42, 0x50]) ? 'image/webp' : '';
  if (!type) throw Error('Choose a PNG, JPEG, or WebP image.');
  const bitmap = await createImageBitmap(file.slice(0, file.size, type));
  try {
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.84, 0.68, 0.5]) {
      const image = canvas.toDataURL('image/webp', quality);
      if (image.length <= 230_000 && safeImage(image)) return image;
    }
    throw Error('This image is too large after resizing. Choose a smaller image.');
  } finally {
    bitmap.close();
  }
}
