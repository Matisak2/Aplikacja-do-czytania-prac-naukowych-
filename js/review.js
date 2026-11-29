// 🔁 Flash-card reviews (spaced repetition). Cards of an article join the next day after it is read.
// Boxes: 0 → 1 day, 1 → 3, 2 → 7, 3 → 14, 4 → 30, 5 → 60 days. „Pamiętam” moves a card one box up, „Nie pamiętam” back to box 0 (tomorrow).
import {today, addDays} from './util.js';

export const STEPS = [1, 3, 7, 14, 30, 60];
export const key = (id, i) => `${id}#${i}`;
export const parse = k => { const j = k.lastIndexOf('#'); return {id: k.slice(0, j), i: +k.slice(j + 1)}; };

/* cards = S.cards; n = how many cards the article has */
export function addArticle(cards, id, n, day = today()) {
  for (let i = 0; i < n; i++) if (!cards[key(id, i)]) cards[key(id, i)] = {box: 0, due: addDays(day, 1)};
  return cards;
}
export function grade(card, ok, day = today()) {
  const box = ok ? Math.min(card.box + 1, STEPS.length - 1) : 0;
  return {box, due: addDays(day, ok ? STEPS[box] : 1), last: day, first: card.first || day};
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
