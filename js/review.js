// 🔁 Flash-card reviews (spaced repetition, SM-2). Cards of an article join the next day after it is read.
// Each card carries its own interval `iv` (days) and ease `ef` (1,3–2,8): an easy card spreads out fast, a hard one keeps
// coming back. Three answers: 0 = nie pamiętam (jutro), 1 = z trudem (ledwie dłużej), 2 = pamiętam (iv × ef).
// `box` (0…5) stays as the familiar label and for old copies of the data – a card that has only `box` starts from STEPS[box].
import {today, addDays} from './util.js';

export const STEPS = [1, 3, 7, 14, 30, 60]; /* dawne stałe odstępy – punkt wyjścia dla fiszek sprzed zmiany i etykieta „pudełka” */
export const EF0 = 2.5, EF_MIN = 1.3, EF_MAX = 2.8, IV_MAX = 365;
/* ile dni do następnej powtórki przy danej ocenie – to samo liczy ekran powtórek, żeby pokazać je na przyciskach */
export function next(card = {}, g) {
  const iv = card.iv || STEPS[card.box || 0] || 1, ef = card.ef || EF0;
  if (!g) return {iv: 1, ef: Math.max(EF_MIN, ef - 0.2), box: 0};
  if (g === 1) return {iv: Math.min(IV_MAX, Math.max(iv + 1, Math.round(iv * 1.2))), ef: Math.max(EF_MIN, ef - 0.15),
    box: Math.min((card.box || 0) + 1, STEPS.length - 1)};
  return {iv: Math.min(IV_MAX, Math.max(2, Math.round(iv * ef))), ef: Math.min(EF_MAX, ef + 0.05),
    box: Math.min((card.box || 0) + 1, STEPS.length - 1)};
}
export const key = (id, i) => `${id}#${i}`;
export const parse = k => { const j = k.lastIndexOf('#'); return {id: k.slice(0, j), i: +k.slice(j + 1)}; };

/* cards = S.cards; n = how many cards the article has */
export function addArticle(cards, id, n, day = today()) {
  for (let i = 0; i < n; i++) if (!cards[key(id, i)]) cards[key(id, i)] = {box: 0, due: addDays(day, 1)};
  return cards;
}
/* g: 0 = nie pamiętam, 1 = z trudem, 2 = pamiętam. `true`/`false` nadal działa (stare wywołania = „pamiętam” / „nie pamiętam”) */
export function grade(card, g, day = today()) {
  const q = g === true ? 2 : g === false ? 0 : Number(g) || 0;
  const {iv, ef, box} = next(card, q);
  return {box, iv, ef: Math.round(ef * 100) / 100, due: addDays(day, iv), last: day, first: card.first || day};
}
export const dueKeys = (cards, day = today()) => Object.entries(cards || {}).filter(([, c]) => c.due <= day)
  .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[0].localeCompare(b[0])).map(([k]) => k);

/* 🧮 today's pile with daily limits (settings revMax / newMax; 0 = no limit): cards seen before first (oldest due first),
   then new ones (never reviewed – fresh article cards and quiz misses) up to newMax a day. The rest waits for the next days.
   S = the store object (cards, revLog, settings). */
export function todayKeys(S, day = today()) {
  const cards = S.cards || {}, s = S.settings || {}, due = dueKeys(cards, day);
  const max = s.revMax ?? 30, newMax = s.newMax ?? 15;
  const newDone = Object.values(cards).filter(c => c.first === day).length, done = (S.revLog || {})[day] || 0;
  const fresh = due.filter(k => !cards[k].last).slice(0, newMax ? Math.max(0, newMax - newDone) : Infinity);
  const keys = [...due.filter(k => cards[k].last), ...fresh];
  return {keys: max ? keys.slice(0, Math.max(0, max - done)) : keys, waiting: due.length};
}
