// Wspólne dla publicznego spisu (tools/build-index.mjs) i prywatnych artykułów (scripts/arts.mjs): jak powstaje wpis spisu,
// słowa do wyszukiwarki i wpis study.json. Jedno miejsce, żeby obie ścieżki nie rozjechały się po cichu – inaczej
// wyszukiwarka albo 🎯 Tryb LEK działałyby tylko dla części artykułów i nikt by nie zauważył dlaczego.

/* wpis spisu: tylko to, czego potrzebują listy; cała treść zostaje w pliku artykułu */
export const entry = a => {
  const {id, date, kind, domain, minutes, long, lek, title, titleOrig, why, extra, stale, wish} = a;
  return {id, date, kind, domain, minutes, long: !!long, lek: !!lek, title, titleOrig, why, ...(extra ? {extra} : {}),
    ...(stale ? {stale: true} : {}), ...(wish ? {wish} : {})};
};
/* 🔎 bez wielkich liter i bez polskich znaków (ł → l, ą → a …) – tak samo szuka aplikacja */
export const norm = t => String(t || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
const texts = x => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(texts)
  : x && typeof x === 'object' ? Object.entries(x).filter(([k]) => !['en', 'source', 'license', 't', 'id', 'date'].includes(k)).flatMap(([, v]) => texts(v)) : [];
/* wszystkie różne słowa polskiego tekstu artykułu, w jednym ciągu ze spacjami po bokach */
export const words = a => ' ' + [...new Set(norm(texts(a).join(' ')).split(/[^\p{L}\p{N}-]+/u).filter(w => w.length > 1))].join(' ');
/* quizy i podsumowania – 🎯 Tryb LEK, ⚡ szybka powtórka, 📊 statystyka pytań, 🃏 eksport do Anki */
export const studyOf = a => ({quiz: a.quiz || [], keyPoints: a.keyPoints || [], practice: a.practice || [], safety: a.safety || []});

/* 🔒 duży obiekt → kilka mniejszych, żeby żaden dokument Firestore nie zbliżył się do limitu 1 MB (scripts/arts.mjs) */
export function shards(obj, max) {
  const out = []; let cur = {}, n = 0;
  for (const [k, v] of Object.entries(obj)) {
    const s = Buffer.byteLength(JSON.stringify(v), 'utf8') + k.length + 4;
    if (n && n + s > max) { out.push(cur); cur = {}; n = 0; }
    cur[k] = v; n += s;
  }
  if (n || !out.length) out.push(cur);
  return out;
}
