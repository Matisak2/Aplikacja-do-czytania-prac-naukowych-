// 🔗 Two copies of the owner's data → one (phone + cloud, or phone + a backup file). Nothing read, solved, noted or highlighted is lost.
import * as store from './store.js';

/* the phone copy + the cloud copy → one: union of what was read / favourite, the better quiz result, the longer note, the further position */
export function merge(a, b) {
  const A = store.normalize(a), B = store.normalize(b), m = store.normalize(B);
  /* ⚙️ 🛟 B2: dla każdego pola ustawień wygrywa nowsza zmiana (setTs – tak jak noteTs przy notatkach). Bez dat
     (starsze kopie i kopie zapasowe sprzed tej zmiany) zostaje wartość z B, czyli dokładnie jak działało to wcześniej.
     Dzięki temu zmiana w ⚙️ bez internetu nie znika po zalogowaniu, a przywrócenie starej kopii nie cofa ustawień. */
  m.settings = {}; m.setTs = {};
  for (const k of new Set([...Object.keys(A.settings), ...Object.keys(B.settings)])) {
    const ta = A.setTs?.[k] || 0, tb = B.setTs?.[k] || 0;
    m.settings[k] = ta > tb ? A.settings[k] : (k in B.settings ? B.settings[k] : A.settings[k]);
    if (ta || tb) m.setTs[k] = Math.max(ta, tb);
  }
  m.read = {...A.read, ...B.read};
  m.fav = {...A.fav, ...B.fav};
  /* notes: the newer change wins (also a note emptied on purpose); without dates (older copies) – the longer text */
  m.notes = {}; m.noteTs = {...A.noteTs};
  for (const k of new Set([...Object.keys(A.notes), ...Object.keys(B.notes), ...Object.keys(A.noteTs), ...Object.keys(B.noteTs)])) {
    const ta = A.noteTs[k] || 0, tb = B.noteTs[k] || 0, a = A.notes[k] || '', b = B.notes[k] || '';
    const v = ta || tb ? (tb >= ta ? b : a) : (b.length >= a.length ? b : a);
    if (v) m.notes[k] = v; if (ta || tb) m.noteTs[k] = Math.max(ta, tb);
  }
  m.pos = {...A.pos};
  for (const [k, v] of Object.entries(B.pos)) m.pos[k] = Math.max(v, m.pos[k] || 0);
  m.quiz = {...A.quiz};
  for (const [k, v] of Object.entries(B.quiz)) { const o = m.quiz[k];
    m.quiz[k] = !o ? v : {...(v.at >= o.at ? v : o), best: Math.max(v.best, o.best), tries: Math.max(v.tries || 0, o.tries || 0)}; }
  m.badges = {...B.badges, ...A.badges};
  m.cards = {...A.cards};
  for (const [k, v] of Object.entries(B.cards)) { const o = m.cards[k]; if (!o || (v.last || '') > (o.last || '')) m.cards[k] = v; }
  m.revLog = {...A.revLog};
  for (const [k, v] of Object.entries(B.revLog)) m.revLog[k] = Math.max(v, m.revLog[k] || 0);
  m.weekQuiz = {...A.weekQuiz};
  for (const [k, v] of Object.entries(B.weekQuiz)) { const o = m.weekQuiz[k]; m.weekQuiz[k] = !o ? v : {...v, best: Math.max(v.best, o.best)}; }
  m.hl = {...A.hl};
  for (const [k, v] of Object.entries(B.hl)) {
    const by = new Map(store.hlNorm(m.hl[k]).map(x => [x.t, x])); for (const x of store.hlNorm(v)) by.set(x.t, x); m.hl[k] = [...by.values()]; }
  m.mine = {...A.mine, ...B.mine};
  m.lek = [...new Map([...A.lek, ...B.lek].map(x => [JSON.stringify(x), x])).values()].sort((x, y) => x.at.localeCompare(y.at)).slice(-30);
  m.lekStat = {...A.lekStat};
  for (const [k, v] of Object.entries(B.lekStat)) { const o = m.lekStat[k]; if (!o || v.n > o.n) m.lekStat[k] = v; }
  /* 💡 życzenia: suma obu kopii, bez powtórzeń; skreślone na jednym telefonie wracają, dopóki automat ich nie zrobi */
  m.wish = [...new Map([...(A.wish || []), ...(B.wish || [])].map(w => [w.t.toLowerCase(), w])).values()].slice(-store.WISH_MAX);
  m.rate = {...A.rate};
  for (const [k, v] of Object.entries(B.rate)) { const o = m.rate[k]; if (!o || (v.at || '') >= (o.at || '')) m.rate[k] = v; }
  return m;
}
