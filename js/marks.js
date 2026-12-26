// 🖍️ Zakreślacz: zaznaczony fragment artykułu → <mark class="hl">. Zapisujemy sam tekst (store.hl), a przy otwarciu
// artykułu odszukujemy go w akapitach i zakreślamy ponownie. Fragment z kilku akapitów zapisuje się jako jeden wpis (linie).

const BLOCKS = 'p, li, td, th, caption, h2, h3, .why';
/* 🖍️ wolno zakreślać w tekście, w „Dlaczego warto”, „Czytaj krytycznie” i w podsumowaniu – nie w quizie, notatkach czy spisie treści */
const ZONE = '.hlzone';
/* 8 colours, each with a default meaning (names can be changed in ⚙️ → settings.hlNames) */
export const COLORS = [
  {c: 'y', name: 'Ważne'}, {c: 'g', name: 'Na LEK'}, {c: 'r', name: 'Uwaga / bezpieczeństwo'},
  {c: 'b', name: 'Dawki i liczby'}, {c: 'v', name: 'Definicje i mechanizmy'}, {c: 'p', name: 'Do sprawdzenia'},
  {c: 'o', name: 'Z praktyki'}, {c: 's', name: 'Ciekawostka'},
];
export const colorName = (c, names = {}) => (names[c] || '').trim() || (COLORS.find(x => x.c === c) || COLORS[0]).name;
const skip = n => n.parentElement.closest('.enb, .en');

/* text nodes of a block that count as its text (without the EN buttons and the original boxes) */
function texts(bl) {
  const w = document.createTreeWalker(bl, NodeFilter.SHOW_TEXT, {acceptNode: n => skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const out = []; while (w.nextNode()) out.push(w.currentNode);
  return out;
}
/* wrap characters [from, to) of the block's text in marks (one <mark> per text node it crosses) */
function wrap(bl, from, to, txt, c) {
  let pos = 0;
  const made = [];
  for (const node of texts(bl)) {
    const len = node.nodeValue.length, a = Math.max(from, pos), b = Math.min(to, pos + len);
    if (a < b) {
      const r = document.createRange(); r.setStart(node, a - pos); r.setEnd(node, b - pos);
      const m = document.createElement('mark'); m.className = 'hl'; m.dataset.hl = txt; m.dataset.c = c || 'y';
      r.surroundContents(m); made.push(m);
    }
    pos += len;
  }
  /* one fragment across bold/italic = several marks: round only the outer ends, so it reads as one stroke */
  if (made.length > 1) made.forEach((m, i) => m.classList.add(i === 0 ? 'hl-a' : i === made.length - 1 ? 'hl-z' : 'hl-m'));
}
/* highlight every stored fragment {t, c} (a fragment may span lines = several blocks) */
export function applyMarks(root, list) {
  const blocks = [...root.querySelectorAll(BLOCKS)].filter(b => !b.closest('.en') && (!root.querySelector(ZONE) || b.closest(ZONE)));
  for (const {t: txt, c} of list) {
    for (const part of txt.split(/\n+/).map(x => x.trim()).filter(x => x.length > 1)) {
      for (const bl of blocks) {
        const all = texts(bl).map(n => n.nodeValue).join(''), i = all.indexOf(part);
        if (i >= 0) { wrap(bl, i, i + part.length, txt, c); break; }
      }
    }
  }
}
export function recolor(root, txt, c) { root.querySelectorAll('mark.hl').forEach(m => { if (m.dataset.hl === txt) m.dataset.c = c; }); }
export function clearMarks(root, txt) {
  root.querySelectorAll('mark.hl').forEach(m => { if (m.dataset.hl === txt) m.replaceWith(...m.childNodes); });
  root.normalize();
}
/* the current selection inside root (not in the EN boxes) → clean text, or '' */
export function selectedIn(root) {
  const s = getSelection();
  if (!s || s.isCollapsed || !s.rangeCount) return '';
  const r = s.getRangeAt(0);
  if (!root.contains(r.commonAncestorContainer)) return '';
  const el = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
  if (el.closest('.en')) return '';
  if (root.querySelector(ZONE) && !el.closest(ZONE)) return '';
  return s.toString().replace(/\bEN\b(?=\s*$|\n)/g, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}
