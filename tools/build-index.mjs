// Builds articles/index.json from the article files (run after adding or changing an article: node tools/build-index.mjs).
// The index keeps only what the lists need; the full text stays in articles/<id>.json.
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
const dir = new URL('../articles/', import.meta.url);
const files = readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f));
const list = files.map(f => {
  const a = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  const {id, date, kind, domain, minutes, long, lek, title, titleOrig, why, extra, stale, wish} = a;
  return {id, date, kind, domain, minutes, long: !!long, lek: !!lek, title, titleOrig, why, ...(extra ? {extra} : {}),
    ...(stale ? {stale: true} : {}), ...(wish ? {wish} : {})};
}).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
writeFileSync(new URL('index.json', dir), JSON.stringify({updated: new Date().toISOString().slice(0, 10), articles: list}, null, 1) + '\n');
/* 🔎 articles/search.json: every distinct word of the Polish text (lower case, no Polish letters) – the archive searches in it */
const norm = t => String(t || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
const texts = x => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(texts)
  : x && typeof x === 'object' ? Object.entries(x).filter(([k]) => !['en', 'source', 'license', 't', 'id', 'date'].includes(k)).flatMap(([, v]) => texts(v)) : [];
const search = {};
for (const f of files) {
  const a = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  search[a.id] = ' ' + [...new Set(norm(texts(a).join(' ')).split(/[^\p{L}\p{N}-]+/u).filter(w => w.length > 1))].join(' ');
}
writeFileSync(new URL('search.json', dir), JSON.stringify(search) + '\n');
/* 🎯 articles/study.json: quizzes and summaries of all articles in one small file – the LEK mode and the quick review use it */
const study = {};
for (const f of files) {
  const {id, quiz, keyPoints, practice, safety} = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  study[id] = {quiz: quiz || [], keyPoints: keyPoints || [], practice: practice || [], safety: safety || []};
}
writeFileSync(new URL('study.json', dir), JSON.stringify(study) + '\n');
console.log(`✓ articles/index.json: ${list.length} artykuły`);
