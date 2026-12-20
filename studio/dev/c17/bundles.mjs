const variantId = value => /^gid:\/\/shopify\/ProductVariant\/(\d+)$/.exec(value || '')?.[1];

export function cartPath(items, discountCode) {
  if (!Array.isArray(items) || !items.length) return '';
  const quantities = new Map();
  for (const item of items) {
    const variant = variantId(item.variantId);
    if (!variant || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) return '';
    const quantity = (quantities.get(variant) || 0) + item.quantity;
    if (quantity > 99) return '';
    quantities.set(variant, quantity);
  }
  const lines = [...quantities].map(([id, quantity]) => id + ':' + quantity).join(',');
  const code = typeof discountCode === 'string' && discountCode.trim();
  if (code && code.includes(',')) return '';
  return '/cart/' + lines + '?storefront=true' + (code ? '&discount=' + encodeURIComponent(code) : '');
}
