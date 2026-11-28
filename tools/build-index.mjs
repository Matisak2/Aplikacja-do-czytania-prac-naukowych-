// Builds articles/index.json from the article files (run after adding or changing an article: node tools/build-index.mjs).
// The index keeps only what the lists need; the full text stays in articles/<id>.json.
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
const dir = new URL('../articles/', import.meta.url);
const files = readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f));
const list = files.map(f => {
  const a = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  const {id, date, kind, domain, minutes, long, lek, title, titleOrig, why} = a;
  return {id, date, kind, domain, minutes, long: !!long, lek: !!lek, title, titleOrig, why};
}).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
writeFileSync(new URL('index.json', dir), JSON.stringify({updated: new Date().toISOString().slice(0, 10), articles: list}, null, 1) + '\n');
console.log(`✓ articles/index.json: ${list.length} artykuły`);
