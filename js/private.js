// 🔒 Prywatne artykuły: prace, których licencja nie pozwala udostępniać dalej (np. z klauzulą „ND”) albo zamknięte,
// przetłumaczone w całości wyłącznie na użytek właściciela. Nie ma ich w publicznym repozytorium – siedzą w Firestore
// w users/<uid>/arts i czyta je tylko właściciel (firebase/firestore.rules). Bez zalogowania aplikacja działa jak dawniej.
//   users/<uid>/arts/_index    – {json: spis, studyN, searchN} spis artykułów + na ile części podzielono duże pliki pomocnicze
//   users/<uid>/arts/_packs    – {json} pakiety 📚 złożone z prywatnych artykułów
//   users/<uid>/arts/_study<n> – {json} quizy i podsumowania (🎯 Tryb LEK, ⚡ szybka powtórka, 📊 statystyka pytań)
//   users/<uid>/arts/_search<n> – {json} słowa do wyszukiwarki w archiwum
//   users/<uid>/arts/<id>      – {json, h} cała treść artykułu (jeden dokument = jeden artykuł)
// Wysyła je automat `node scripts/arts.mjs` z lokalnego folderu `private/` (poza repozytorium, w .gitignore).
import {doc, getDoc} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {db, currentUser} from './cloud.js';

const read = async name => {
  const u = currentUser();
  if (!u) return null;
  const s = await getDoc(doc(db, 'users', u.uid, 'arts', name));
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

/* duże pliki pomocnicze idą w częściach, żeby żaden dokument nie zbliżył się do limitu 1 MB */
async function shards(name, n) {
  if (!currentUser() || !n) return {};
  const parts = await Promise.all(Array.from({length: n}, (_, i) => read(name + i)));
  return Object.assign({}, ...parts.map(p => parse(p, {})));
}
export const study = async () => shards('_study', (await metaOf())?.studyN || 0);
export const search = async () => shards('_search', (await metaOf())?.searchN || 0);

export async function article(id) {
  if (!currentUser()) throw new Error('zaloguj się');
  const d = await read(id);
  if (!d?.json) throw new Error('nie ma go w chmurze');
  return JSON.parse(d.json);
}
