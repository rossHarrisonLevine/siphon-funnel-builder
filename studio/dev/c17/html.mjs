export const esc = value => String(value ?? '').replace(/[&<>'"]/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
})[char]);

export function richText(text) {
  return String(text ?? '').trim().split(/\n{2,}/).map(paragraph =>
    '<p>' + paragraph.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/).map((part, index) =>
      index % 2 === 0 ? esc(part) : part.startsWith('**') ? '<strong>' + esc(part.slice(2, -2)) + '</strong>' :
        '<em>' + esc(part.slice(1, -1)) + '</em>').join('') + '</p>').join('');
}
