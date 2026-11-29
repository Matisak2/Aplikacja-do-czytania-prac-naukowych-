// ☁️ Firebase (project aplikacja-do-czytania-prac): e-mail/password login + Firestore users/<uid> = the same object as store.js keeps.
// Loaded lazily by app.js – without internet (or when the SDK cannot load) the app simply works on the phone alone.
// On login the phone copy and the cloud copy are merged (nothing read, solved or noted is ever lost), then every change goes up,
// and changes from another phone come down (onSnapshot). Rules: firebase/firestore.rules (only the owner reads and writes his doc).
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence, sendPasswordResetEmail}
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, onSnapshot}
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import * as store from './store.js';

const app = initializeApp({
  apiKey: 'AIzaSyDgTJ-RrcrcUEkmIJDey_0zdhc15-Asxoc',
  authDomain: 'aplikacja-do-czytania-prac.firebaseapp.com',
  projectId: 'aplikacja-do-czytania-prac',
  appId: '1:56173770539:web:bc7288d48643310874b76e',
});
const auth = getAuth(app);
export const db = initializeFirestore(app, {localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})});

let ready = false, user = null, stopSnap = null, stopSub = null, pushT = 0, lastJson = '';
const listeners = new Set();
const tell = () => listeners.forEach(f => f(user));
/* f(user) after the first answer from Firebase (null = logged out), then on every change */
export const onUser = f => { listeners.add(f); if (ready) f(user); return () => listeners.delete(f); };
export const isReady = () => ready;
export const currentUser = () => user;

/* the phone copy + the cloud copy → one: union of what was read / favourite, the better quiz result, the longer note, the further position */
export function merge(a, b) {
  const A = store.normalize(a), B = store.normalize(b), m = store.normalize(B);
  m.settings = b?.settings ? B.settings : A.settings;
  m.read = {...A.read, ...B.read};
  m.fav = {...A.fav, ...B.fav};
  m.notes = {...A.notes};
  for (const [k, v] of Object.entries(B.notes)) if (!m.notes[k] || v.length >= m.notes[k].length) m.notes[k] = v;
  m.pos = {...A.pos};
  for (const [k, v] of Object.entries(B.pos)) m.pos[k] = Math.max(v, m.pos[k] || 0);
  m.quiz = {...A.quiz};
  for (const [k, v] of Object.entries(B.quiz)) { const o = m.quiz[k];
    m.quiz[k] = !o ? v : {...(v.at >= o.at ? v : o), best: Math.max(v.best, o.best), tries: Math.max(v.tries || 0, o.tries || 0)}; }
  m.fav = {...A.fav, ...B.fav};
  m.badges = {...B.badges, ...A.badges};
  m.cards = {...A.cards};
  for (const [k, v] of Object.entries(B.cards)) { const o = m.cards[k]; if (!o || (v.last || '') > (o.last || '')) m.cards[k] = v; }
  m.revLog = {...A.revLog};
  for (const [k, v] of Object.entries(B.revLog)) m.revLog[k] = Math.max(v, m.revLog[k] || 0);
  m.weekQuiz = {...A.weekQuiz};
  for (const [k, v] of Object.entries(B.weekQuiz)) { const o = m.weekQuiz[k]; m.weekQuiz[k] = !o ? v : {...v, best: Math.max(v.best, o.best)}; }
  m.hl = {...A.hl};
  for (const [k, v] of Object.entries(B.hl)) {
    const by = new Map(store.hlNorm(m.hl[k]).map(x => [x.t, x])); for (const x of store.hlNorm(v)) by.set(x.t, x); m.hl[k] = [...by.values()]; }
  m.mine = {...A.mine, ...B.mine};
  m.rate = {...A.rate};
  for (const [k, v] of Object.entries(B.rate)) { const o = m.rate[k]; if (!o || (v.at || '') >= (o.at || '')) m.rate[k] = v; }
  return m;
}

const ref = () => doc(db, 'users', user.uid);
const clean = x => JSON.parse(JSON.stringify(x)); /* no undefined values for Firestore */
function push() {
  clearTimeout(pushT);
  pushT = setTimeout(() => {
    const data = clean(store.data()), js = JSON.stringify(data);
    if (!user || js === lastJson) return;
    lastJson = js;
    setDoc(ref(), {...data, updated: Date.now()}).catch(e => console.warn('cloud save', e.code || e));
  }, 800);
}

async function start() {
  try {
    const snap = await getDoc(ref());
    const merged = merge(store.data(), snap.exists() ? snap.data() : null);
    store.replaceData(merged);
    push();
  } catch (e) { console.warn('cloud read', e.code || e); }
  stopSub = store.onChange((S, origin) => { if (origin === 'local') push(); });
  stopSnap = onSnapshot(ref(), s => {
    if (!s.exists() || s.metadata.hasPendingWrites) return;
    const {updated, ...x} = s.data(), js = JSON.stringify(clean(store.normalize(x)));
    if (js === JSON.stringify(clean(store.data()))) return;
    lastJson = js;
    store.replaceData(x);
  }, e => console.warn('cloud listen', e.code || e));
}
function stop() { stopSnap?.(); stopSub?.(); stopSnap = stopSub = null; lastJson = ''; }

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
