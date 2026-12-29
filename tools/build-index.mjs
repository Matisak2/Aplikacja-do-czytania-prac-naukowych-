// Builds articles/index.json from the article files (run after adding or changing an article: node tools/build-index.mjs).
// The index keeps only what the lists need; the full text stays in articles/<id>.json.
// 🔒 Prywatne artykuły (folder private/) mają swój własny spis w chmurze – robi go `node scripts/arts.mjs`.
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {entry, words, studyOf} from './article-index.mjs';
const dir = new URL('../articles/', import.meta.url);
const files = readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f));
const read = f => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const list = files.map(f => entry(read(f))).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
writeFileSync(new URL('index.json', dir), JSON.stringify({updated: new Date().toISOString().slice(0, 10), articles: list}, null, 1) + '\n');
/* 🔎 articles/search.json: every distinct word of the Polish text – the archive searches in it */
const search = {}, study = {};
for (const f of files) { const a = read(f); search[a.id] = words(a); study[a.id] = studyOf(a); }
writeFileSync(new URL('search.json', dir), JSON.stringify(search) + '\n');
/* 🎯 articles/study.json: quizzes and summaries of all articles in one small file – the LEK mode and the quick review use it */
writeFileSync(new URL('study.json', dir), JSON.stringify(study) + '\n');
console.log(`✓ articles/index.json: ${list.length} artykuły`);
