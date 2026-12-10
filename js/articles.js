// Articles live in articles/: index.json (the list with dates) + one JSON file per article (format: CLAUDE.md → „Format artykułu”).
import {addDays} from './util.js';

let IDX = null;
const cache = new Map();

export async function list() {
  if (!IDX) {
    const r = await fetch('articles/index.json', {cache: 'no-cache'});
    if (!r.ok) throw new Error('index ' + r.status);
    IDX = ((await r.json()).articles || []).slice().sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  }
  return IDX;
}
export async function article(id) {
  if (!cache.has(id)) {
    const r = await fetch(`articles/${encodeURIComponent(id)}.json`);
    if (!r.ok) throw new Error(id + ' ' + r.status);
    cache.set(id, await r.json());
  }
  return cache.get(id);
}
/* 🎯 quizzes and summaries of all articles (articles/study.json) – for the LEK mode and the quick review */
let STUDY = null;
export async function study() {
  if (!STUDY) { const r = await fetch('articles/study.json', {cache: 'no-cache'}); if (!r.ok) throw new Error('study ' + r.status); STUDY = await r.json(); }
  return STUDY;
}
/* 📚 Dodatkowe: pakiety tematyczne (articles/packs.json) – artykuły poza planem dnia, czytane w dowolnej chwili */
let PACKS = null;
export async function packs() {
  if (!PACKS) { const r = await fetch('articles/packs.json', {cache: 'no-cache'}); if (!r.ok) throw new Error('packs ' + r.status); PACKS = (await r.json()).packs || []; }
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
  const backlog = unread.filter(a => a !== main).slice(0, 3);
  return {main, dated: !!dated, pause: false, backlog, next, more: Math.max(0, unread.filter(a => a !== main).length - 3),
    left: unread.length};
}
/* Monday..Sunday of the week of `day`, each with: read anything that day? */
export function weekMarks(read, mon) {
  const days = new Set(Object.values(read).map(r => r.at));
  return Array.from({length: 7}, (_, i) => { const d = addDays(mon, i); return {d, on: days.has(d)}; });
}
