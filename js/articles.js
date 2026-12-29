// Articles live in articles/: index.json (the list with dates) + one JSON file per article (format: CLAUDE.md → „Format artykułu”).
// 🔒 Prywatne artykuły nie leżą w repozytorium, tylko w chmurze właściciela – dostarcza je js/private.js, który app.js
// podłącza przez setPrivate() dopiero po zalogowaniu. Bez tego moduł zachowuje się jak dawniej, co jest ważne,
// bo korzystają z niego także skrypty automatów w Node (nie wiedzą nic o Firebase).
import {addDays} from './util.js';

let PUB = null;     /* articles/index.json */
let PRIV = null;    /* 🔒 spis z chmury (null = jeszcze nieczytany) */
let ALL = null;     /* złożony spis – przeliczany, gdy któraś z części się zmieni */
let SRC = null;     /* js/private.js albo null, gdy nikt nie jest zalogowany */
const cache = new Map();
const byDate = l => l.slice().sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));

let STUDY = null, PACKS = null, SEARCH = null;
/* 🔒 app.js podaje tu moduł prywatnych artykułów po zalogowaniu, a po wylogowaniu null – wtedy te treści znikają z aplikacji */
export function setPrivate(mod) {
  SRC = mod || null; PRIV = null; ALL = null; STUDY = null; PACKS = null; SEARCH = null;
  for (const [id, a] of cache) if (a.priv) cache.delete(id);
}
/* czy artykuł o tym id jest prywatny (dopiero po wczytaniu spisu) */
export const isPrivate = id => !!(ALL || []).find(a => a.id === id)?.priv;
/* prywatny artykuł, a nikt nie jest zalogowany – aplikacja ma wtedy co napisać zamiast „błąd sieci” */
export const needsLogin = id => isPrivate(id) && !SRC;
/* lista prywatnych artykułów, które widzi aplikacja (⚙️ Ustawienia i eksport kopii) */
export const privList = () => (PRIV || []).slice();

export async function list() {
  if (!PUB) {
    const r = await fetch('articles/index.json', {cache: 'no-cache'});
    if (!r.ok) throw new Error('index ' + r.status);
    PUB = (await r.json()).articles || [];
    ALL = null;
  }
  if (SRC && !PRIV) {
    try { PRIV = (await SRC.index()).map(a => ({...a, priv: true})); }
    catch (e) { PRIV = []; } /* brak internetu – prywatne doczytają się przy następnym podejściu */
    ALL = null;
  }
  return ALL ||= byDate([...PUB, ...(PRIV || [])]);
}
export async function article(id) {
  if (!cache.has(id)) {
    await list().catch(() => {}); /* spis mówi, skąd wziąć treść; bez niego zostaje zwykła ścieżka publiczna */
    if (isPrivate(id)) {
      if (!SRC) throw new Error('🔒 zaloguj się');
      cache.set(id, {...(await SRC.article(id)), priv: true});
    } else {
      const r = await fetch(`articles/${encodeURIComponent(id)}.json`);
      if (!r.ok) throw new Error(id + ' ' + r.status);
      cache.set(id, await r.json());
    }
  }
  return cache.get(id);
}
/* 🎯 quizzes and summaries of all articles (articles/study.json + 🔒 prywatne) – for the LEK mode and the quick review */
/* 🛟 B7: duże pliki pomocnicze leżą w kawałkach, a spis mówi, które pobrać. Nazwa kawałka zawiera odcisk
   zawartości, więc raz pobrany nigdy się nie zmienia – co tydzień dociąga się tylko ten z nowymi artykułami.
   Starszy, płaski plik (bez `parts`) czytamy tak jak dawniej: kopia w pamięci telefonu dalej działa. */
async function bigFile(nazwa) {
  const r = await fetch(`articles/${nazwa}.json`, {cache: 'no-cache'});
  if (!r.ok) throw new Error(nazwa + ' ' + r.status);
  const spis = await r.json();
  if (!Array.isArray(spis?.parts)) return spis;
  const cz = await Promise.all(spis.parts.map(async f => {
    const x = await fetch('articles/' + f);
    if (!x.ok) throw new Error(f + ' ' + x.status);
    return x.json();
  }));
  return Object.assign({}, ...cz);
}
export async function study() {
  if (!STUDY) STUDY = {...(await bigFile('study')), ...(SRC ? await SRC.study().catch(() => ({})) : {})};
  return STUDY;
}
/* 🔎 słowa z całych tekstów do wyszukiwarki w archiwum (articles/search.json + 🔒 prywatne).
   Błędu nie zapamiętujemy – inaczej szukanie w treściach milczałoby do końca sesji (B18). */
export async function searchIndex() {
  if (!SEARCH) SEARCH = {...(await bigFile('search')), ...(SRC ? await SRC.search().catch(() => ({})) : {})};
  return SEARCH;
}
/* 📚 Dodatkowe: pakiety tematyczne (articles/packs.json + 🔒 prywatne) – artykuły poza planem dnia, czytane w dowolnej chwili */
export async function packs() {
  if (!PACKS) {
    const r = await fetch('articles/packs.json', {cache: 'no-cache'});
    if (!r.ok) throw new Error('packs ' + r.status);
    PACKS = [...((await r.json()).packs || []), ...(SRC ? await SRC.packs().catch(() => []) : [])];
  }
  return PACKS;
}
/* keep the next articles on the phone (the service worker stores what was fetched) – for reading without internet */
export function warm(ids) { ids.forEach(id => { article(id).catch(() => {}); }); }

/* What the „Dziś” screen shows. today = the article dated today (or, when there is none, the newest unread one);
   backlog („Zaległe”) = older unread ones, at most 3 (older ones wait quietly in the archive). Extras (📚) never enter the plan.
   ⏸️ pause (catching up): no article of the day – the oldest unread first, then the next ones in order; left = all still to read. */
export function plan(all, read, day, pause = false) {
  all = all.filter(a => !a.extra); /* 📚 dodatkowe – tylko w swojej zakładce */
  const due = all.filter(a => a.date <= day);
  const next = all.filter(a => a.date > day).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
  const unread = due.filter(a => !read[a.id]);
  if (pause) {
    const q = unread.slice().sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    return {main: q[0] || null, dated: false, pause: true, backlog: q.slice(1, 4), next, more: Math.max(0, q.length - 4), left: q.length};
  }
  const dated = due.find(a => a.date === day) || null;
  const main = dated || unread[0] || null;
  /* 📋 zaległe od najstarszych – nadrabia się od tych, które czekają najdłużej (tak samo jak w trybie ⏸️ przerwy) */
  const rest = unread.filter(a => a !== main).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return {main, dated: !!dated, pause: false, backlog: rest.slice(0, 3), next, more: Math.max(0, rest.length - 3),
    left: unread.length};
}
/* Monday..Sunday of the week of `day`: `on` = read an article, `rev` = only flashcards or the weekly quiz
   (the streak counts those days too, so the grid must not leave them empty – that was misleading) */
export function weekMarks(S, mon) {
  const read = new Set(Object.values(S.read || {}).map(r => r.at)), act = new Set(read);
  for (const v of Object.values(S.weekQuiz || {})) if (v.at) act.add(v.at);
  for (const [k, n] of Object.entries(S.revLog || {})) if (n > 0) act.add(k);
  return Array.from({length: 7}, (_, i) => { const d = addDays(mon, i); return {d, on: read.has(d), rev: !read.has(d) && act.has(d)}; });
}
