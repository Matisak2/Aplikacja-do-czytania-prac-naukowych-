// Builds articles/index.json from the article files (run after adding or changing an article: node tools/build-index.mjs).
// The index keeps only what the lists need; the full text stays in articles/<id>.json.
// 🔒 Prywatne artykuły (folder private/) mają swój własny spis w chmurze – robi go `node scripts/arts.mjs`.
import {readdirSync, readFileSync, writeFileSync, unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {entry, words, studyOf} from '../js/artindex.js';
const dir = new URL('../articles/', import.meta.url);
const files = readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f));
const read = f => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const list = files.map(f => entry(read(f))).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
writeFileSync(new URL('index.json', dir), JSON.stringify({updated: new Date().toISOString().slice(0, 10), articles: list}, null, 1) + '\n');
/* 🔎 articles/search.json (słowa z całych tekstów) i 🎯 articles/study.json (quizy i podsumowania).
   🛟 B7 / pomysł 42: oba pliki rosły z każdym artykułem i przy każdej zmianie trzeba było pobrać CAŁOŚĆ –
   przy 300 artykułach to ok. 4,5 MB co tydzień. Teraz treść leży w kawałkach po GRUPA artykułów,
   a nazwa kawałka zawiera odcisk jego zawartości, więc:
   - kawałek raz pobrany nigdy się nie zmienia (service worker trzyma go na stałe),
   - co tydzień dociąga się tylko ten jeden kawałek, w którym przybyły artykuły,
   - search.json i study.json to już tylko spisy kawałków (kilkaset bajtów).
   Stare kawałki, których nie ma w nowym spisie, kasujemy – to pliki budowane, nie dane. */
const GRUPA = 25;
const odcisk = t => createHash('sha256').update(t).digest('hex').slice(0, 8);
const posortowane = [...files].sort();
function kawalki(nazwa, zrob) {
  const parts = [];
  for (let i = 0; i < posortowane.length; i += GRUPA) {
    const obj = {};
    for (const f of posortowane.slice(i, i + GRUPA)) { const a = read(f); obj[a.id] = zrob(a); }
    const tekst = JSON.stringify(obj);
    const plik = `${nazwa}-${i / GRUPA}-${odcisk(tekst)}.json`;
    writeFileSync(new URL(plik, dir), tekst + '\n');
    parts.push(plik);
  }
  writeFileSync(new URL(`${nazwa}.json`, dir), JSON.stringify({v: 2, parts}) + '\n');
  /* sprzątanie: kawałki spoza nowego spisu */
  const wzor = new RegExp(`^${nazwa}-\\d+-[0-9a-f]{8}\\.json$`);
  for (const f of readdirSync(dir)) if (wzor.test(f) && !parts.includes(f)) unlinkSync(new URL(f, dir));
  return parts;
}
const cz = kawalki('search', words);
kawalki('study', studyOf);
console.log(`✓ articles/index.json: ${list.length} artykuły · ${cz.length} ${cz.length === 1 ? 'kawałek' : 'kawałki'} wyszukiwarki`);
