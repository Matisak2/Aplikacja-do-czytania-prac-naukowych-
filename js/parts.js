// ☁️ Podział danych na dokumenty, żeby żaden nie zbliżył się do limitu Firestore (1 MB na dokument).
// Fiszki, zakreślenia i notatki rosną najszybciej (po roku ok. 320 + 156 + 100 KB), więc każde dostaje własny dokument:
//   users/<uid>              – ustawienia, przeczytane, pozycje, quizy, oceny… (małe, zmienia się często)
//   users/<uid>/parts/cards  – {cards}          powtórki fiszek
//   users/<uid>/parts/hl     – {hl}             zakreślenia
//   users/<uid>/parts/notes  – {notes, noteTs}  notatki i daty ich zmian
//   users/<uid>/parts/pos    – {pos, revLog}    gdzie skończyłem czytać i ile fiszek dziennie (rośnie z każdym dniem,
//                                               a zmienia się najczęściej – w głównym dokumencie podbijało każdy zapis)
// Dzięki temu zwykła zmiana (przeczytany artykuł) wysyła kilkanaście kilobajtów zamiast całości.
// Czysty moduł bez zależności – korzysta z niego aplikacja (js/cloud.js) i automat powiadomień (scripts/notify.mjs).

/* nazwa dokumentu → klucze danych, które w nim siedzą */
export const PARTS = {cards: ['cards'], hl: ['hl'], notes: ['notes', 'noteTs'], pos: ['pos', 'revLog', 'time']};
/* wszystkie klucze trzymane poza dokumentem głównym */
export const BIG = Object.values(PARTS).flat();

/* całość → {main, parts}: dokument główny bez dużych map + po jednym obiekcie na każdy dokument części */
export function split(S) {
  const main = {}, parts = {};
  for (const [k, v] of Object.entries(S || {})) if (!BIG.includes(k)) main[k] = v;
  for (const [name, keys] of Object.entries(PARTS)) {
    const p = {};
    for (const k of keys) p[k] = (S || {})[k] || {};
    parts[name] = p;
  }
  return {main, parts};
}

/* {main, parts} → całość. Starsza kopia (sprzed podziału) trzyma duże mapy w dokumencie głównym –
   wtedy część jeszcze nie istnieje i zostaje to, co w głównym; pierwszy zapis przeniesie je na miejsce. */
export function join(main, parts = {}) {
  const S = {...(main || {})};
  for (const [name, keys] of Object.entries(PARTS)) {
    const p = parts[name];
    if (!p) continue;
    for (const k of keys) if (p[k] && Object.keys(p[k]).length) S[k] = p[k];
  }
  return S;
}

/* ile zajmuje każdy dokument (w bajtach) – do pokazania w Ustawieniach, zanim zrobi się za duży */
export function sizes(S) {
  const {main, parts} = split(S), b = x => new TextEncoder().encode(JSON.stringify(x)).length;
  const out = {main: b(main), parts: {}};
  for (const [name, p] of Object.entries(parts)) out.parts[name] = b(p);
  out.max = Math.max(out.main, ...Object.values(out.parts));
  return out;
}
