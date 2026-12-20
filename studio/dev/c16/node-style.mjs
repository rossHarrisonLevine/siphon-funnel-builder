export const sides = ['top', 'right', 'bottom', 'left'];

export const fontFamilies = {
  'System sans': 'system-ui, sans-serif',
  'Space Grotesk': '"Space Grotesk", Arial, sans-serif',
  'Georgia': 'Georgia, serif',
  'LCT IptEX': '"LCT IptEX", "Space Grotesk", Arial, sans-serif',
};

export const brandColors = [['ink', 'Primary text'], ['accent', 'Accent'], ['paper', 'Background'],
  ['yellow', 'Secondary'], ['blue', 'Highlight'], ['purple', 'Surface']];

const numeric = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
export const hexColor = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : '';
export function resolvedColor(style, field, brand) {
  const token = style[field + 'Token'];
  return brandColors.some(([key]) => key === token) ? hexColor(brand?.[token]) : hexColor(style[field]);
}

export function boxValue(box, fallback) {
  if (!box) return '';
  const min = box.unit === 'px' && numeric(fallback, -192, 192) ? fallback : 0;
  const unit = box.unit === '%' ? '%' : 'px';
  return sides.map(side => (numeric(box[side], -192, 192) ? box[side] : min) + unit).join(' ');
}

export function typography(style, heading, body) {
  const family = style.textStyle === 'heading' ? heading : style.textStyle === 'body' ? body : '';
  return [
    ['--local-font', Object.hasOwn(fontFamilies, style.fontFamily) ? fontFamilies[style.fontFamily] : family],
    ['--local-size', numeric(style.fontSize, 8, 120) ? 'clamp(0.75rem, calc(0.5rem + ' + (style.fontSize / 24) + 'vw), ' + style.fontSize + 'px)' : ''],
    ['--local-weight', [300, 400, 500, 600, 700, 800, 900].includes(style.fontWeight) ? String(style.fontWeight) : ''],
    ['--local-height', numeric(style.lineHeight, .8, 3) ? String(style.lineHeight) : ''],
    ['--local-tracking', numeric(style.letterSpacing, -3, 12) ? style.letterSpacing + 'px' : ''],
  ];
}

export function columnShares(row) {
  const shares = row.columns.map(column => numeric(column.layout?.share, 1, 999) ? column.layout.share : 100);
  const total = shares.reduce((sum, share) => sum + share, 0);
  return shares.map(share => share / total * 100);
}

export function resizePair(row, index, requested) {
  const shares = columnShares(row);
  const total = shares[index] + shares[index + 1];
  if (!Number.isFinite(requested) || total < 2) return false;
  const left = Math.min(total - 1, Math.max(1, requested));
  shares[index] = left;
  shares[index + 1] = total - left;
  row.columns.forEach((column, index) => { (column.layout ||= {}).share = Number(shares[index].toFixed(3)); });
  return true;
}
