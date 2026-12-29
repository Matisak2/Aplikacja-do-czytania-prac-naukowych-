// ☁️ Firebase (project aplikacja-do-czytania-prac): e-mail/password login + Firestore users/<uid> + users/<uid>/parts/* (js/parts.js).
// The big maps (cards, highlights, notes) live in their own documents, so nothing nears the 1 MB limit of a Firestore document
// and an ordinary change sends kilobytes instead of the whole history. A failed save is shown in the app (⚙️ and the Dziś screen),
// never only in the console – otherwise the sync could die silently and Mati would notice only when something went missing.
// Loaded lazily by app.js – without internet (or when the SDK cannot load) the app simply works on the phone alone.
// On login the phone copy and the cloud copy are merged (nothing read, solved or noted is ever lost), then every change goes up,
// and changes from another phone come down (onSnapshot). Rules: firebase/firestore.rules (only the owner reads and writes his doc).
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence, sendPasswordResetEmail}
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, onSnapshot, collection, getDocs}
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import * as store from './store.js';
import {merge} from './merge.js';
import {PARTS, split, join} from './parts.js';
export {merge};
export {sizes} from './parts.js';

const app = initializeApp({
  apiKey: 'AIzaSyDgTJ-RrcrcUEkmIJDey_0zdhc15-Asxoc',
  authDomain: 'aplikacja-do-czytania-prac.firebaseapp.com',
  projectId: 'aplikacja-do-czytania-prac',
  appId: '1:56173770539:web:bc7288d48643310874b76e',
});
const auth = getAuth(app);
export const db = initializeFirestore(app, {localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})});

let ready = false, user = null, stopSub = null, pushT = 0;
let stopSnap = [];           /* one listener per document */
let sentJson = {};           /* document name → what was last sent, so nothing is sent twice */
let remote = {main: null, parts: {}};
/* 🛟 B1: które dokumenty części już się odezwały (także jako „nie ma mnie”). Bez tego pierwsze powiadomienie
   o dokumencie głównym składało „całość” bez fiszek, zakreśleń i notatek i na moment czyściło je w aplikacji –
   a zapis w tej chwili wysyłał do chmury pustkę. */
let seen = new Set();
const listeners = new Set();
/* 🚨 a save or read that failed – the app shows it, see onProblem */
let problem = '';
const probs = new Set();
const tellProblem = () => probs.forEach(f => f(problem));
const setProblem = p => { if (p !== problem) { problem = p; tellProblem(); } };
/* f(problem): '' = fine, 'save' = changes are not reaching the cloud, 'read' = cannot be read */
export const onProblem = f => { probs.add(f); f(problem); return () => probs.delete(f); };
export const cloudProblem = () => problem;
const tell = () => listeners.forEach(f => f(user));
/* f(user) after the first answer from Firebase (null = logged out), then on every change */
export const onUser = f => { listeners.add(f); if (ready) f(user); return () => listeners.delete(f); };
export const isReady = () => ready;
export const currentUser = () => user;


const ref = () => doc(db, 'users', user.uid);
const partRef = name => doc(db, 'users', user.uid, 'parts', name);

/* 💾 Tygodniowe kopie postępów robi automat (scripts/export.mjs, środa) w users/<uid>/backups.
   Tu je tylko czytamy: lista dni i przywrócenie wybranego dnia. Przywrócenie ŁĄCZY kopię z tym, co jest teraz
   (ta sama reguła co przy logowaniu i wczytywaniu pliku) – nic przeczytanego ani zanotowanego nie ginie. */
export async function backups() {
  if (!user) return [];
  const snap = await getDocs(collection(db, 'users', user.uid, 'backups'));
  const byDay = {};
  snap.forEach(d => {
    const day = String(d.id).split('__')[0];
    const x = byDay[day] ||= {day, at: 0, docs: 0};
    x.at = Math.max(x.at, d.data()?.at || 0); x.docs++;
  });
  return Object.values(byDay).sort((a, b) => b.day.localeCompare(a.day));
}
export async function restoreBackup(day) {
  if (!user) throw new Error('nie jesteś zalogowany');
  const snap = await getDocs(collection(db, 'users', user.uid, 'backups'));
  let main = null; const parts = {};
  snap.forEach(d => {
    const [dd, what] = String(d.id).split('__');
    if (dd !== day) return;
    if (what === 'main') main = d.data()?.d || null; else parts[what] = d.data()?.d || {};
  });
  if (!main) throw new Error('nie ma takiej kopii');
  const kopia = join(main, parts);
  store.importData(merge(store.data(), kopia));
  sentJson = {}; /* po scaleniu wysyłamy wszystko na nowo */
  push();
  return kopia;
}
const clean = x => JSON.parse(JSON.stringify(x)); /* no undefined values for Firestore */

/* sends only the documents that really changed; a plain setDoc of the main one also drops the big maps
   of an older copy, which is the whole migration to users/<uid>/parts/* */
function push() {
  clearTimeout(pushT);
  pushT = setTimeout(async () => {
    if (!user) return;
    const {main, parts} = split(clean(store.data()));
    const jobs = [];
    const js = JSON.stringify(main);
    if (js !== sentJson.main) jobs.push(['main', js, setDoc(ref(), {...main, updated: Date.now()})]);
    for (const name of Object.keys(PARTS)) {
      const pj = JSON.stringify(parts[name]);
      if (pj !== sentJson[name]) jobs.push([name, pj, setDoc(partRef(name), parts[name])]);
    }
    if (!jobs.length) return;
    try {
      await Promise.all(jobs.map(j => j[2]));
      for (const [name, j] of jobs) sentJson[name] = j;
      setProblem('');
    } catch (e) { console.warn('cloud save', e.code || e); setProblem('save'); }
  }, 800);
}

/* what came down from the cloud → one object → into the store (only when it really differs) */
function applyRemote() {
  if (!remote.main) return;
  if (Object.keys(PARTS).some(n => !seen.has(n))) return; /* 🛟 B1: czekamy na wszystkie części */
  const {updated, ...main} = remote.main;
  const x = join(main, remote.parts);
  if (JSON.stringify(clean(store.normalize(x))) === JSON.stringify(clean(store.data()))) return;
  store.replaceData(x);
}

async function start() {
  const names = Object.keys(PARTS);
  try {
    const [snap, ...ps] = await Promise.all([getDoc(ref()), ...names.map(n => getDoc(partRef(n)))]);
    const parts = {};
    ps.forEach((p, i) => { if (p.exists()) parts[names[i]] = p.data(); });
    const cloud = snap.exists() || Object.keys(parts).length ? join(snap.exists() ? snap.data() : {}, parts) : null;
    store.replaceData(merge(store.data(), cloud));
    setProblem('');
    push();
  } catch (e) { console.warn('cloud read', e.code || e); setProblem('read'); }
  stopSub = store.onChange((S, origin) => { if (origin === 'local') push(); });
  stopSnap = [
    onSnapshot(ref(), s => {
      if (!s.exists() || s.metadata.hasPendingWrites) return;
      remote.main = s.data(); applyRemote();
    }, e => { console.warn('cloud listen', e.code || e); setProblem('read'); }),
    ...names.map(n => onSnapshot(partRef(n), s => {
      seen.add(n); /* odezwał się – nawet jeśli dokumentu jeszcze nie ma (nowe konto bez fiszek) */
      if (s.exists() && !s.metadata.hasPendingWrites) remote.parts[n] = s.data();
      applyRemote();
    }, e => { seen.add(n); console.warn('cloud listen', e.code || e); setProblem('read'); })),
  ];
}
function stop() {
  stopSnap.forEach(f => f?.()); stopSub?.();
  stopSnap = []; stopSub = null; sentJson = {}; remote = {main: null, parts: {}}; seen = new Set();
  setProblem('');
}

setPersistence(auth, browserLocalPersistence).catch(() => {});
onAuthStateChanged(auth, async u => {
  stop(); user = u;
  if (u) await start();
  ready = true; tell();
});

const MSG = {
  'auth/invalid-credential': 'Nieprawidłowy e-mail lub hasło.', 'auth/wrong-password': 'Nieprawidłowe hasło.',
  'auth/user-not-found': 'Nie ma takiego konta – dodaj je w Firebase (Authentication → Users).', 'auth/invalid-email': 'To nie wygląda na adres e-mail.',
  'auth/too-many-requests': 'Za dużo prób – odczekaj chwilę.', 'auth/network-request-failed': 'Brak internetu – spróbuj ponownie.',
};
export const errText = e => MSG[e?.code] || 'Nie udało się zalogować (' + (e?.code || e) + ').';
export const login = (email, pass) => signInWithEmailAndPassword(auth, email.trim(), pass);
export const logout = () => signOut(auth);
export const resetPassword = email => sendPasswordResetEmail(auth, email.trim());
