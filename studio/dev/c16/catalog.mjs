const gid = /^gid:\/\/shopify\/(Product|ProductVariant)\/\d+$/;

export function selectedResources(values, type) {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  return values.flatMap(value => {
    const match = gid.exec(value?.id ?? '');
    if (!match || match[1] !== (type === 'variant' ? 'ProductVariant' : 'Product') || seen.has(value.id)) return [];
    seen.add(value.id);
    return [{id: value.id, title: String(value.displayName || value.title || value.id).slice(0, 200),
      ...(type === 'product' ? {
        handle: typeof value.handle === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.handle) ? value.handle : '',
        featuredImage: {url: value.images?.[0]?.originalSrc || value.images?.[0]?.src || ''},
      } : {})}];
  });
}
