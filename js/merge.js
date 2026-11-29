// 🔗 Two copies of the owner's data → one (phone + cloud, or phone + a backup file). Nothing read, solved, noted or highlighted is lost.
import * as store from './store.js';

/* the phone copy + the cloud copy → one: union of what was read / favourite, the better quiz result, the longer note, the further position */
export function merge(a, b) {
  const A = store.normalize(a), B = store.normalize(b), m = store.normalize(B);
  m.settings = b?.settings ? B.settings : A.settings;
  m.read = {...A.read, ...B.read};
  m.fav = {...A.fav, ...B.fav};
  m.notes = {...A.notes};
  for (const [k, v] of Object.entries(B.notes)) if (!m.notes[k] || v.length >= m.notes[k].length) m.notes[k] = v;
  m.pos = {...A.pos};
  for (const [k, v] of Object.entries(B.pos)) m.pos[k] = Math.max(v, m.pos[k] || 0);
  m.quiz = {...A.quiz};
  for (const [k, v] of Object.entries(B.quiz)) { const o = m.quiz[k];
    m.quiz[k] = !o ? v : {...(v.at >= o.at ? v : o), best: Math.max(v.best, o.best), tries: Math.max(v.tries || 0, o.tries || 0)}; }
  m.fav = {...A.fav, ...B.fav};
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
  m.rate = {...A.rate};
  for (const [k, v] of Object.entries(B.rate)) { const o = m.rate[k]; if (!o || (v.at || '') >= (o.at || '')) m.rate[k] = v; }
  return m;
}
