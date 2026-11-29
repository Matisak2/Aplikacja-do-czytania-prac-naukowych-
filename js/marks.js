// 🖍️ Zakreślacz: zaznaczony fragment artykułu → <mark class="hl">. Zapisujemy sam tekst (store.hl), a przy otwarciu
// artykułu odszukujemy go w akapitach i zakreślamy ponownie. Fragment z kilku akapitów zapisuje się jako jeden wpis (linie).

const BLOCKS = 'p, li, td, th, caption, h2, h3';
const skip = n => n.parentElement.closest('.enb, .en');

/* text nodes of a block that count as its text (without the EN buttons and the original boxes) */
function texts(bl) {
  const w = document.createTreeWalker(bl, NodeFilter.SHOW_TEXT, {acceptNode: n => skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const out = []; while (w.nextNode()) out.push(w.currentNode);
  return out;
}
/* wrap characters [from, to) of the block's text in marks (one <mark> per text node it crosses) */
function wrap(bl, from, to, txt) {
  let pos = 0;
  for (const node of texts(bl)) {
    const len = node.nodeValue.length, a = Math.max(from, pos), b = Math.min(to, pos + len);
    if (a < b) {
      const r = document.createRange(); r.setStart(node, a - pos); r.setEnd(node, b - pos);
      const m = document.createElement('mark'); m.className = 'hl'; m.dataset.hl = txt;
      r.surroundContents(m);
    }
    pos += len;
  }
}
/* highlight every stored fragment (a fragment may span lines = several blocks) */
export function applyMarks(root, list) {
  const blocks = [...root.querySelectorAll(BLOCKS)].filter(b => !b.closest('.en'));
  for (const txt of list) {
    for (const part of txt.split(/\n+/).map(x => x.trim()).filter(x => x.length > 1)) {
      for (const bl of blocks) {
        const all = texts(bl).map(n => n.nodeValue).join(''), i = all.indexOf(part);
        if (i >= 0) { wrap(bl, i, i + part.length, txt); break; }
      }
    }
  }
}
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
  return s.toString().replace(/\bEN\b(?=\s*$|\n)/g, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}
