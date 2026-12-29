// Wspólne dla publicznego spisu (tools/build-index.mjs), prywatnych artykułów (js/private.js, scripts/arts.mjs) i robotów:
// jak powstaje wpis spisu,
// słowa do wyszukiwarki i wpis study.json. Jedno miejsce, żeby obie ścieżki nie rozjechały się po cichu – inaczej
// wyszukiwarka albo 🎯 Tryb LEK działałyby tylko dla części artykułów i nikt by nie zauważył dlaczego.

/* wpis spisu: tylko to, czego potrzebują listy; cała treść zostaje w pliku artykułu */
export const entry = a => {
  const {id, date, kind, domain, minutes, long, lek, level, title, titleOrig, why, extra, stale, wish} = a;
  return {id, date, kind, domain, minutes, long: !!long, lek: !!lek, title, titleOrig, why, ...(level ? {level} : {}),
    ...(extra ? {extra} : {}), ...(stale ? {stale: true} : {}), ...(wish ? {wish} : {})};
};
/* 🔎 bez wielkich liter i bez polskich znaków (ł → l, ą → a …) – tak samo szuka aplikacja */
export const norm = t => String(t || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
const texts = x => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(texts)
  : x && typeof x === 'object' ? Object.entries(x).filter(([k]) => !['en', 'source', 'license', 't', 'id', 'date'].includes(k)).flatMap(([, v]) => texts(v)) : [];
/* wszystkie różne słowa polskiego tekstu artykułu, w jednym ciągu ze spacjami po bokach */
export const words = a => ' ' + [...new Set(norm(texts(a).join(' ')).split(/[^\p{L}\p{N}-]+/u).filter(w => w.length > 1))].join(' ');
/* quizy i podsumowania – 🎯 Tryb LEK, ⚡ szybka powtórka, 📊 statystyka pytań, 🃏 eksport do Anki */
export const studyOf = a => ({quiz: a.quiz || [], keyPoints: a.keyPoints || [], practice: a.practice || [], safety: a.safety || []});

const enc = new TextEncoder(); /* ten sam rachunek bajtów w przeglądarce i w Node */
export const len = t => enc.encode(String(t)).length;
/* 🔒 duży obiekt → kilka mniejszych, żeby żaden dokument Firestore nie zbliżył się do limitu 1 MB (scripts/arts.mjs) */
export function shards(obj, max) {
  const out = []; let cur = {}, n = 0;
  for (const [k, v] of Object.entries(obj)) {
    const s = len(JSON.stringify(v)) + k.length + 4;
    if (n && n + s > max) { out.push(cur); cur = {}; n = 0; }
    cur[k] = v; n += s;
  }
  if (n || !out.length) out.push(cur);
  return out;
}

/* 🔒 spisy prywatnych artykułów: dokładane do tego, co już jest w chmurze (nigdy budowane od zera – patrz scripts/arts.mjs) */
export function build(articles, before = {}) {
  const byId = new Map((before.index || []).map(a => [a.id, a]));
  const study = {...(before.study || {})}, search = {...(before.search || {})};
  for (const a of articles) { byId.set(a.id, {...entry(a), priv: true}); study[a.id] = studyOf(a); search[a.id] = words(a); }
  const index = [...byId.values()].sort((x, y) => y.date.localeCompare(x.date) || x.id.localeCompare(y.id));
  return {index, study, search};
}
/* czy to naprawdę wygląda na prywatny artykuł Dawki Wiedzy – zanim cokolwiek wyślemy do chmury */
export const badArticle = a => !a || typeof a !== 'object' ? 'to nie jest artykuł'
  : !/^\d{4}-\d\d-\d\d-.+/.test(a.id || '') ? 'brak poprawnego id (RRRR-MM-DD-nazwa)'
  : a.priv !== true ? `${a.id}: brak "priv": true – to nie jest artykuł prywatny`
  : !a.date || !a.title || !a.domain || !Array.isArray(a.blocks) || !a.blocks.length ? `${a.id}: brak daty, tytułu, dziedziny albo treści` : '';
