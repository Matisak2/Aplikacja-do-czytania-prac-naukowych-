// 🔒 Prywatne artykuły → chmura właściciela (Firestore users/<uid>/arts, opis układu: js/private.js).
// Tu trafiają prace, których licencja nie pozwala udostępniać dalej (klauzula „ND”) albo zamknięte – przetłumaczone
// w całości wyłącznie na użytek Matiego. Nigdy nie wchodzą do publicznego repozytorium.
//
//   node scripts/arts.mjs               – wysyła wszystko z folderu `private/` (nowe i zmienione) i odświeża spisy
//   MODE=list node scripts/arts.mjs     – pokazuje, co leży w chmurze
//   MODE=remove ID=<id> node scripts/arts.mjs – usuwa jeden artykuł z chmury
//
// ⚠️ Skrypt NIGDY nie kasuje niczego sam. Folder `private/` jest poza repozytorium, więc w świeżym kontenerze
// automatu bywa pusty albo ma tylko artykuły z tego tygodnia – automatyczne „sprzątanie” wyczyściłoby całą bibliotekę.
// Spisy (_index, _study, _search) są więc dopisywane do tych, które już są w chmurze, a nie budowane od zera.
import {readdirSync, readFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {db, ownerUid} from './common.mjs';
import {entry, words, studyOf, shards} from '../tools/article-index.mjs';

const SHARD = 700_000;  /* bajtów na dokument pomocniczy – limit Firestore to 1 MB */
const BIG = 900_000;    /* pojedynczy artykuł większy niż to nie zmieści się w dokumencie */
const dir = new URL('../private/', import.meta.url);
const F = db();
const uid = await ownerUid();
if (!uid) { console.log('⏭️  Nie ma jeszcze konta właściciela w Firebase – pomijam.'); process.exit(0); }
const col = F.collection('users').doc(uid).collection('arts');

const bytes = s => Buffer.byteLength(s, 'utf8');
const get = async name => (await col.doc(name).get()).data() || null;
const parse = (d, def) => { try { return d?.json ? JSON.parse(d.json) : def; } catch (e) { return def; } };

async function putShards(name, obj, before = 0) {
  const parts = shards(obj, SHARD); /* dzielenie siedzi w tools/article-index.mjs – sprawdza je tests/private.mjs */
  for (const [i, p] of parts.entries()) {
    const json = JSON.stringify(p);
    if (bytes(json) > BIG) console.log(`⚠️  ${name}${i} ma ${Math.round(bytes(json) / 1024)} KB – blisko limitu dokumentu.`);
    await col.doc(name + i).set({json, at: Date.now()});
  }
  for (let i = parts.length; i < before; i++) await col.doc(name + i).delete().catch(() => {}); /* po skurczeniu się spisu */
  return parts.length;
}

const mode = process.env.MODE || 'send';

if (mode === 'list') {
  const idx = parse(await get('_index'), []);
  console.log(`🔒 Prywatnych artykułów w chmurze: ${idx.length}`);
  for (const a of idx.slice().sort((x, y) => x.date.localeCompare(y.date))) console.log(`   ${a.date}  ${a.domain.padEnd(18)} ${a.title}`);
  process.exit(0);
}

const meta = await get('_index');
const idx = parse(meta, []);
let study = {}, search = {};
{
  const sN = meta?.studyN || 0, qN = meta?.searchN || 0;
  const ss = await Promise.all(Array.from({length: sN}, (_, i) => get('_study' + i)));
  const qq = await Promise.all(Array.from({length: qN}, (_, i) => get('_search' + i)));
  study = Object.assign({}, ...ss.map(d => parse(d, {})));
  search = Object.assign({}, ...qq.map(d => parse(d, {})));
}

if (mode === 'remove') {
  const id = process.env.ID || '';
  if (!id) { console.log('❌ Podaj ID=<id artykułu>.'); process.exit(1); }
  if (!idx.some(a => a.id === id)) { console.log(`– ${id} nie ma w chmurze, nic nie robię.`); process.exit(0); }
  await col.doc(id).delete().catch(() => {});
  const left = idx.filter(a => a.id !== id);
  delete study[id]; delete search[id];
  const studyN = await putShards('_study', study, meta?.studyN || 0);
  const searchN = await putShards('_search', search, meta?.searchN || 0);
  await col.doc('_index').set({json: JSON.stringify(left), studyN, searchN, at: Date.now()});
  console.log(`🗑️  Usunięto ${id}. Zostało: ${left.length}.`);
  process.exit(0);
}

/* ⚠️ brak folderu = „nie mam teraz lokalnej kopii”, a nie „skasuj wszystko” */
if (!existsSync(dir)) { console.log('⏭️  Nie ma folderu private/ – nie mam co wysłać, w chmurze nic nie ruszam.'); process.exit(0); }
const files = readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f));
if (!files.length) { console.log('⏭️  Folder private/ bez artykułów – w chmurze nic nie ruszam.'); process.exit(0); }

const byId = new Map(idx.map(a => [a.id, a]));
let nowe = 0, zmiany = 0, bezZmian = 0;
for (const f of files) {
  const a = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  if (a.id + '.json' !== f) { console.log(`❌ ${f}: id „${a.id}” nie zgadza się z nazwą pliku – pomijam.`); continue; }
  if (a.priv !== true) { console.log(`❌ ${f}: prywatny artykuł musi mieć "priv": true – pomijam.`); continue; }
  const json = JSON.stringify(a), h = createHash('sha1').update(json).digest('hex').slice(0, 12);
  if (bytes(json) > BIG) { console.log(`❌ ${f}: ${Math.round(bytes(json) / 1024)} KB – za duży na jeden dokument Firestore, podziel artykuł.`); continue; }
  const był = (await get(a.id))?.h;
  if (był === h) { bezZmian++; } else {
    await col.doc(a.id).set({json, h, at: Date.now(), date: a.date, title: a.title});
    był ? zmiany++ : nowe++;
  }
  byId.set(a.id, {...entry(a), priv: true});
  study[a.id] = studyOf(a); search[a.id] = words(a);
}
const list = [...byId.values()].sort((x, y) => y.date.localeCompare(x.date) || x.id.localeCompare(y.id));
const studyN = await putShards('_study', study, meta?.studyN || 0);
const searchN = await putShards('_search', search, meta?.searchN || 0);

/* 📚 pakiety złożone z prywatnych artykułów – żeby ich identyfikatory też nie trafiały do publicznego packs.json */
const pf = new URL('packs.json', dir);
if (existsSync(pf)) {
  const mine = JSON.parse(readFileSync(pf, 'utf8')).packs || [];
  const stare = parse(await get('_packs'), []);
  const map = new Map(stare.map(p => [p.id, p]));
  for (const p of mine) map.set(p.id, p);
  await col.doc('_packs').set({json: JSON.stringify([...map.values()]), at: Date.now()});
  console.log(`✓ pakiety prywatne: ${map.size}`);
}
await col.doc('_index').set({json: JSON.stringify(list), studyN, searchN, at: Date.now()});
console.log(`✓ Prywatne artykuły: nowych ${nowe}, zmienionych ${zmiany}, bez zmian ${bezZmian}. W chmurze razem: ${list.length}`
  + ` (spisy: _study × ${studyN}, _search × ${searchN}).`);
process.exit(0);
