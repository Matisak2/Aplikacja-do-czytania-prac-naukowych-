// The owner's data: settings, what was read, where reading stopped, notes.
// Stage 1: kept on this phone (localStorage). Later (Firebase) the same object is synced to Firestore users/<uid> – keep it plain JSON.
import {today, addDays} from './util.js';
import {addArticle, grade} from './review.js';
import {DOMAINS} from './domains.js';

const KEY = 'dw_v1';
export const DEFAULTS = {
  settings: {
    name: '',
    minutes: 30,          /* daily reading time: 10 / 20 / 30 */
    pushAt: '06:30',      /* the article of the day (notification) */
    remindOn: true,
    remindAt: '20:30',    /* evening reminder when not read yet */
    days: [1, 2, 3, 4, 5, 6, 0],
    sundayQuiz: true,     /* Sunday = weekly review quiz instead of a new article */
    longPerWeek: 1,       /* longer reads (above the daily time) – at most 0/1/2 a week */
    longDay: 6,           /* preferred day for a longer read (6 = Saturday) */
    basics: 60,           /* % of fundamentals vs. what changed */
    weights: Object.fromEntries(DOMAINS.map(d => [d.id, d.weight ?? 1])),
    quiz: true,
    revMax: 30,           /* 🔁 flash cards a day at most (0 = no limit) */
    newMax: 15,           /* new cards a day at most (fresh article cards + quiz misses; 0 = no limit) */
    goalWeek: 5,          /* articles a week */
    goalMonth: 20,        /* articles a month */
    theme: 'light', font: 'serif', size: 2, showEn: true,
    seenNews: 0,          /* 📣 pomysł 46: ostatnia obejrzana wersja „Co nowego” (0 = jeszcze nic nie widział) */
    hlLast: 'y',          /* the last highlighter colour */
    hlNames: {},          /* own names of the 8 highlighter colours (empty = default) */
    pause: '',            /* ⏸️ catching up: the day the break started ('' = off) – no new article of the day, the oldest unread first */
    pauses: [],           /* finished breaks [[from, to], …] – those days never break the run of days */
  },
  read: {},   /* id → {at: 'YYYY-MM-DD', ts} */
  setTs: {},  /* 🛟 B2: pole ustawień → kiedy zmieniono je ostatnio (ms). Przy łączeniu telefonu z chmurą albo przy wczytaniu
                 starej kopii wygrywa nowsza zmiana – wcześniej ustawienia z drugiej kopii zawsze nadpisywały te z telefonu. */
  pos: {},    /* id → scroll position 0..1 */
  time: {},   /* ⏱️ id → sekundy realnego czytania (pomysł 25) */
  notes: {},  /* id → text */
  noteTs: {}, /* id → when the note was last changed (ms) – the newer copy wins when phone and cloud are joined (also an emptied note) */
  quiz: {},   /* id → {best, last, total, at, tries} */
  fav: {},    /* id → true */
  cards: {},  /* '<id>#<i>' → {box, due, last} – flash-card reviews */
  revLog: {}, /* day → cards reviewed */
  weekQuiz: {}, /* Monday of the week → {best, last, total, at} */
  packQuiz: {}, /* 📚 id pakietu → {best, last, total, at} (pomysł 7) */
  badges: {}, /* badge id → day earned */
  hl: {},     /* id → [highlighted text, …] 🖍️ */
  mine: {},   /* 'mine#<ts>' → {art, front, back, at} – own flash cards (their review state lives in cards) */
  rate: {},   /* id → {like: 1 | -1 | 0, level: 'easy' | 'ok' | 'hard' | '', at} */
  lek: [],    /* 🎯 LEK mode runs: [{at, dom, s, t}] (the last 30) */
  lekStat: {}, /* domain → {ok, n} – answers in the LEK mode (Postępy → quiz results per field) */
  wish: [],   /* 💡 życzenia na przyszłe artykuły: [{t: temat, pack: cały pakiet?, at}] – automat czyta je z plan/zyczenia.json */
};

let S = load();
const subs = new Set();

function load() {
  let x = null;
  try { x = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { x = null; }
  return normalize(x);
}
/* any saved object (phone or cloud) → the full shape with defaults filled in */
export function normalize(x) {
  const d = structuredClone(DEFAULTS);
  if (!x || typeof x !== 'object') return d;
  return {...d, ...x, settings: {...d.settings, ...(x.settings || {}), weights: {...d.settings.weights, ...(x.settings?.weights || {})}}};
}
function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode – the app still works for this visit */ } }
/* origin: 'local' (a change on this phone – the cloud gets it) or 'cloud' (it came from the cloud – nothing to send back) */
function save(origin = 'local') { keep(); subs.forEach(f => f(S, origin)); }
/* the cloud sent a newer copy (cloud.js) */
export function replaceData(x) { S = normalize(x); save('cloud'); }
/* a backup file merged in (merge.js) – a local change, so it goes up to the cloud as well */
export function importData(x) { S = normalize(x); save(); }
let t = 0;
const saveSoon = () => { clearTimeout(t); t = setTimeout(save, 400); };
/* 🛟 B4: pozycja czytania zmienia się przy każdym przewinięciu, a każdy zapis to przepisanie całej bazy do pamięci telefonu
   i wysłanie dokumentu do chmury. Przy 30-minutowej lekturze robiło to ok. 100 zapisów – stąd grzanie się telefonu i transfer.
   Teraz najwyżej raz na 10 s, a przy wyjściu z artykułu i zgaszeniu ekranu dopisujemy resztę (flushPos). */
const POS_MS = 10000;
let posT = 0, posAt = 0;
export function flushPos() { if (!posT) return; clearTimeout(posT); posT = 0; posAt = Date.now(); save(); }

export const data = () => S;
export const settings = () => S.settings;
export const onChange = f => { subs.add(f); return () => subs.delete(f); };
const stamp = k => { S.setTs = {...S.setTs, [k]: Date.now()}; };
export function setSetting(k, v) { S.settings[k] = v; stamp(k); save(); }
/* ⏸️ break for catching up: on = from today; off = the period is kept (the run of days stays safe for those days) */
export function setPause(on) {
  const s = S.settings, d = today();
  if (on && !s.pause) s.pause = d;
  if (!on && s.pause) { s.pauses = [...(s.pauses || []), [s.pause, d]].slice(-20); s.pause = ''; }
  stamp('pause'); stamp('pauses'); save();
}
export function setWeight(id, w) { S.settings.weights = {...S.settings.weights, [id]: w}; stamp('weights'); save(); }
export function markRead(id, on = true, nCards = 0) {
  if (on) { S.read[id] = {at: today(), ts: Date.now()}; addArticle(S.cards, id, nCards); }
  else {
    delete S.read[id];
    /* 🛟 B5: cofnięcie „przeczytane” zabiera też fiszki tego artykułu – wcześniej wracały w powtórkach z artykułu,
       którego się nie czytało. Błędne odpowiedzi z quizu (quiz#…) i własne fiszki (mine#…) zostają. */
    for (const k of Object.keys(S.cards)) if (k.startsWith(id + '#')) delete S.cards[k];
  }
  save();
}
export const isRead = id => !!S.read[id];
export function setPos(id, f) {
  S.pos[id] = Math.round(f * 1000) / 1000;
  const now = Date.now();
  clearTimeout(posT);
  if (now - posAt >= POS_MS) { posT = 0; posAt = now; save(); }
  else posT = setTimeout(() => { posT = 0; posAt = Date.now(); save(); }, POS_MS - (now - posAt));
}
export const posOf = id => S.pos[id] || 0;
/* ⏱️ pomysł 25: ile naprawdę czytałeś. Sekundy, dopisywane tylko wtedy, gdy ekran artykułu jest na wierzchu.
   Leży w tym samym dokumencie co `pos` (part „pos”), bo zmienia się równie często – główny dokument zostaje w spokoju. */
export const timeOf = id => S.time?.[id] || 0;
export function addTime(id, sec) {
  if (!(sec > 0) || sec > 3600) return; /* ponad godzina w jednym kawałku to telefon w kieszeni, nie czytanie */
  S.time = {...S.time, [id]: (S.time?.[id] || 0) + Math.round(sec)};
  saveSoon();
}
export const noteOf = id => S.notes[id] || '';
export function setNote(id, txt) { if (txt.trim()) S.notes[id] = txt; else delete S.notes[id]; S.noteTs[id] = Date.now(); saveSoon(); }
export const isFav = id => !!S.fav[id];
export function toggleFav(id) { if (S.fav[id]) delete S.fav[id]; else S.fav[id] = true; save(); return !!S.fav[id]; }
export const quizOf = id => S.quiz[id] || null;
export function saveQuiz(id, score, total) {
  const q = S.quiz[id] || {best: 0, tries: 0};
  S.quiz[id] = {best: Math.max(q.best, score), last: score, total, at: today(), tries: q.tries + 1};
  save();
}
export function reviewCard(k, g) {
  if (!S.cards[k]) return;
  S.cards[k] = grade(S.cards[k], g);
  const d = today(); S.revLog[d] = (S.revLog[d] || 0) + 1;
  save();
}
/* 📚 pomysł 7: quiz całego pakietu – pakiet ma własny wynik, tak jak quiz tygodnia */
export const packQuizOf = id => S.packQuiz?.[id] || null;
export function savePackQuiz(id, score, total) {
  const q = S.packQuiz?.[id] || {best: 0};
  S.packQuiz = {...S.packQuiz, [id]: {best: Math.max(q.best, score), last: score, total, at: today()}};
  save();
}
export function saveWeekQuiz(mon, score, total) {
  const q = S.weekQuiz[mon] || {best: 0};
  S.weekQuiz[mon] = {best: Math.max(q.best, score), last: score, total, at: today()};
  save();
}
/* returns the ids that are new */
export function addBadges(ids) {
  const nw = ids.filter(id => !S.badges[id]);
  if (nw.length) { nw.forEach(id => { S.badges[id] = today(); }); save(); }
  return nw;
}

/* 🖍️ highlights: [{t: text, c: colour, at}] (older copies kept plain strings = yellow) */
export const hlNorm = l => (l || []).map(x => typeof x === 'string' ? {t: x, c: 'y'} : x);
export const hlOf = id => hlNorm(S.hl[id]);
export function addHl(id, txt, c = 'y') {
  const l = hlOf(id), o = l.find(x => x.t === txt);
  if (o) o.c = c; else l.push({t: txt, c, at: today()});
  S.hl[id] = l; S.settings.hlLast = c; stamp('hlLast'); save();
}
export function removeHl(id, txt) { const l = hlOf(id).filter(x => x.t !== txt); if (l.length) S.hl[id] = l; else delete S.hl[id]; save(); }
export function appendNote(id, txt) {
  const n = noteOf(id).trimEnd(); S.notes[id] = (n ? n + '\n\n' : '') + txt; S.noteTs[id] = Date.now(); save();
}
/* 🃏 own flash cards: join the reviews tomorrow */
export function addMyCard(art, front, back) {
  const k = 'mine#' + Date.now();
  S.mine[k] = {art, front, back, at: today()}; S.cards[k] = {box: 0, due: addDays(today(), 1)};
  save(); return k;
}
export function removeMyCard(k) { delete S.mine[k]; delete S.cards[k]; save(); }
export const myCardsOf = id => Object.entries(S.mine).filter(([, c]) => c.art === id).map(([k, c]) => ({k, ...c}));
/* ❌ a wrong quiz answer → the question joins the reviews tomorrow (key 'quiz#<article>#<i>').
   Missing it again starts the interval from scratch (iv = 1) and lowers the ease – inaczej pytanie z odstępem 35 dni
   wróciłoby po pomyłce znów na 35 dni. `miss` liczy pomyłki (📊 Statystyka pytań). */
export function addMiss(art, i) {
  const k = `quiz#${art}#${i}`, old = S.cards[k] || {};
  S.cards[k] = {...old, box: 0, iv: 1, ef: Math.max(1.3, (old.ef || 2.5) - 0.2), miss: (old.miss || 0) + 1, due: addDays(today(), 1)};
  save();
}
/* 👍/👎 and „za trudny / za łatwy” */
/* 💡 życzenia: temat przyszłego artykułu albo całego pakietu. Trzymamy same litery, cyfry, spacje i myślniki –
   ten tekst jako jedyny wychodzi z aplikacji do automatu, więc nie może nieść żadnych poleceń ani znaków sterujących. */
export const WISH_MAX = 10;
export const wishClean = t => String(t || '').replace(/[^0-9A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż \-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
export function addWish(t, pack = false) {
  const txt = wishClean(t);
  if (!txt || txt.length < 3) return false;
  const l = (S.wish || []).filter(w => w.t.toLowerCase() !== txt.toLowerCase());
  S.wish = [...l, {t: txt, pack: !!pack, at: today()}].slice(-WISH_MAX);
  save(); return true;
}
export function delWish(t) { S.wish = (S.wish || []).filter(w => w.t !== t); save(); }
export const wishes = () => S.wish || [];

export const rateOf = id => S.rate[id] || {like: 0, level: ''};
export function setRate(id, k, v) { S.rate[id] = {...rateOf(id), [k]: v, at: today()}; save(); }
/* 🎯 LEK mode: every answer counts for its field; a finished run is kept (the last 30) */
export function lekAnswer(dom, ok) {
  if (!dom) return; const x = S.lekStat[dom] || {ok: 0, n: 0};
  S.lekStat[dom] = {ok: x.ok + (ok ? 1 : 0), n: x.n + 1}; saveSoon();
}
export function saveLek(dom, s, t) { S.lek = [...(S.lek || []), {at: today(), ts: Date.now(), dom, s, t}].slice(-30); save(); }
