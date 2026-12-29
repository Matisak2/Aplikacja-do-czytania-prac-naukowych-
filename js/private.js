// 🔒 Prywatne artykuły: prace, których licencja nie pozwala udostępniać dalej (np. z klauzulą „ND”) albo zamknięte,
// przetłumaczone w całości wyłącznie na użytek właściciela. Nie ma ich w publicznym repozytorium – siedzą w Firestore
// w users/<uid>/arts i czyta je tylko właściciel (firebase/firestore.rules). Bez zalogowania aplikacja działa jak dawniej.
//   users/<uid>/arts/_index     – {json: spis, studyN, searchN} spis artykułów + na ile części podzielono duże pliki pomocnicze
//   users/<uid>/arts/_packs     – {json} pakiety 📚 złożone z prywatnych artykułów
//   users/<uid>/arts/_study<n>  – {json} quizy i podsumowania (🎯 Tryb LEK, ⚡ szybka powtórka, 📊 statystyka pytań)
//   users/<uid>/arts/_search<n> – {json} słowa do wyszukiwarki w archiwum
//   users/<uid>/arts/<id>       – {json} cała treść artykułu (jeden dokument = jeden artykuł; treść jako tekst, bo Firestore
//                                 nie przyjmuje tablicy w tablicy, a tak wyglądają wiersze tabel)
// Dwie drogi wysyłki, bo prywatne treści nie mogą przejść przez publiczne repozytorium:
//   • ⚙️ → 📄 „Wczytaj prywatne artykuły”: plik wczytany w aplikacji idzie stąd prosto do chmury (put() na dole);
//   • `node scripts/arts.mjs` z lokalnego folderu `private/` – dla automatu, gdyby kiedyś dostał klucz Firebase.
import {doc, getDoc, setDoc, deleteDoc} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {db, currentUser} from './cloud.js';
import {build, shards, len, badArticle} from './artindex.js';

const SHARD = 700_000; /* bajtów na dokument pomocniczy – limit Firestore to 1 MB */
const BIG = 900_000;   /* pojedynczy artykuł większy niż to nie zmieści się w dokumencie */

const ref = name => doc(db, 'users', currentUser().uid, 'arts', name);
const read = async name => {
  if (!currentUser()) return null;
  const s = await getDoc(ref(name));
  return s.exists() ? s.data() : null;
};
const parse = (d, def) => { try { return d?.json ? JSON.parse(d.json) : def; } catch (e) { return def; } };

let meta = null;
/* _index trzyma też liczbę części dużych plików – study() i search() same go dociągają, gdy jeszcze go nie czytaliśmy */
const metaOf = async () => (meta ||= await read('_index'));

/* spis prywatnych artykułów; pusty, gdy nikt nie jest zalogowany albo nic jeszcze nie wysłano */
export async function index() {
  meta = currentUser() ? await read('_index') : null;
  return parse(meta, []);
}
export const packs = async () => parse(await read('_packs'), []);

/* duże pliki pomocnicze leżą w częściach, żeby żaden dokument nie zbliżył się do limitu 1 MB */
async function readShards(name, n) {
  if (!currentUser() || !n) return {};
  const parts = await Promise.all(Array.from({length: n}, (_, i) => read(name + i)));
  return Object.assign({}, ...parts.map(p => parse(p, {})));
}
export const study = async () => readShards('_study', (await metaOf())?.studyN || 0);
export const search = async () => readShards('_search', (await metaOf())?.searchN || 0);

export async function article(id) {
  if (!currentUser()) throw new Error('zaloguj się');
  const d = await read(id);
  if (!d?.json) throw new Error('nie ma go w chmurze');
  return JSON.parse(d.json);
}

async function writeShards(name, obj, before) {
  const parts = shards(obj, SHARD);
  for (const [i, p] of parts.entries()) await setDoc(ref(name + i), {json: JSON.stringify(p), at: Date.now()});
  for (let i = parts.length; i < before; i++) await deleteDoc(ref(name + i)).catch(() => {}); /* gdy spis się skurczył */
  return parts.length;
}
/* ⬆️ Wczytanie prywatnych artykułów z pliku prosto do chmury: dopisuje je do tego, co już tam jest, i niczego nie kasuje.
   Zwraca {dodane, razem}; przy błędzie rzuca wyjątkiem z powodem po polsku, który aplikacja pokazuje wprost. */
export async function put(articles, packList = []) {
  if (!currentUser()) throw new Error('najpierw się zaloguj');
  if (!Array.isArray(articles) || !articles.length) throw new Error('w pliku nie ma żadnego artykułu');
  for (const a of articles) { const zle = badArticle(a); if (zle) throw new Error(zle); }
  const m = await read('_index');
  const byloS = m?.studyN || 0, byloQ = m?.searchN || 0;
  const przed = {index: parse(m, []), study: await readShards('_study', byloS), search: await readShards('_search', byloQ)};
  for (const a of articles) {
    const json = JSON.stringify(a);
    if (len(json) > BIG) throw new Error(`${a.id}: ${Math.round(len(json) / 1024)} KB – za duży na jeden dokument Firestore`);
    await setDoc(ref(a.id), {json, at: Date.now(), date: a.date, title: a.title});
  }
  const b = build(articles, przed);
  const studyN = await writeShards('_study', b.study, byloS);
  const searchN = await writeShards('_search', b.search, byloQ);
  if (packList.length) { /* 📚 pakiety złożone z prywatnych artykułów */
    const map = new Map(parse(await read('_packs'), []).map(p => [p.id, p]));
    for (const p of packList) map.set(p.id, p);
    await setDoc(ref('_packs'), {json: JSON.stringify([...map.values()]), at: Date.now()});
  }
  await setDoc(ref('_index'), {json: JSON.stringify(b.index), studyN, searchN, at: Date.now()});
  meta = null;
  return {dodane: articles.length, razem: b.index.length};
}
