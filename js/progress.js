// 🔥 Motivation: days in a row (with one protective day a week), weekly/monthly goals, badges. Pure functions of the store object
// (tested in tests/logic.mjs). A day counts when something was done: an article read, the weekly quiz, or flash-card reviews.
import {today, addDays, weekday, monday} from './util.js';

export function activeDays(S) {
  const d = new Set(Object.values(S.read || {}).map(r => r.at));
  for (const v of Object.values(S.weekQuiz || {})) if (v.at) d.add(v.at);
  for (const [k, n] of Object.entries(S.revLog || {})) if (n > 0) d.add(k);
  return d;
}

/* ⏸️ a day inside a break for catching up (settings.pause = start of the current one, settings.pauses = finished ones) */
export function pausedOn(S, d) {
  const s = S.settings || {};
  return (!!s.pause && d >= s.pause) || (s.pauses || []).some(([f, t]) => d >= f && d <= t);
}

/* Walks back from `day`. A day does not break the run when it was active, when it is not a reading day (settings.days),
   or when it is Sunday with the weekly quiz instead of an article. One missed reading day per Monday–Sunday week is covered
   by the protective day 🛡️. Days of a break for catching up ⏸️ never break the run. Today counts only once done – until then the run from yesterday is shown. */
export function streak(S, day = today()) {
  const act = activeDays(S), days = new Set(S.settings?.days || [0, 1, 2, 3, 4, 5, 6]), sq = S.settings?.sundayQuiz;
  const first = [...act].sort()[0];
  if (!first) return {n: 0, shieldUsed: false, todayDone: false};
  const free = d => !days.has(weekday(d)) || (sq && weekday(d) === 0) || pausedOn(S, d);
  const todayDone = act.has(day);
  let d = todayDone ? day : addDays(day, -1), n = 0;
  const used = new Set();
  while (d >= first) {
    if (act.has(d)) n++;
    else if (!free(d)) { const w = monday(d); if (used.has(w)) break; used.add(w); }
    d = addDays(d, -1);
  }
  return {n, shieldUsed: used.has(monday(day)), todayDone};
}
/* the longest run so far (for badges) */
export function bestStreak(S, day = today()) {
  const act = [...activeDays(S)].sort();
  if (!act.length) return 0;
  let best = 0;
  for (let d = act[0]; d <= day; d = addDays(d, 1)) if (act.includes(d)) best = Math.max(best, streak(S, d).n);
  return best;
}

export const countIn = (S, from, to) => Object.values(S.read || {}).filter(r => r.at >= from && r.at <= to).length;
export function goals(S, day = today()) {
  const mon = monday(day), ym = day.slice(0, 7);
  return {
    week: {done: countIn(S, mon, addDays(mon, 6)), goal: S.settings?.goalWeek || 5},
    month: {done: countIn(S, ym + '-01', ym + '-31'), goal: S.settings?.goalMonth || 20},
  };
}

/* numbers the badges look at; list = articles/index.json entries */
export function counters(S, list, day = today()) {
  const byId = Object.fromEntries(list.map(a => [a.id, a]));
  const read = Object.keys(S.read || {}).map(id => byId[id]).filter(Boolean);
  const quiz = Object.values(S.quiz || {});
  let weeks = 0;
  const firstRead = Object.values(S.read || {}).map(r => r.at).sort()[0];
  if (firstRead) for (let m = monday(firstRead); m <= day; m = addDays(m, 7))
    if (countIn(S, m, addDays(m, 6)) >= (S.settings?.goalWeek || 5)) weeks++;
  return {
    read: read.length, best: bestStreak(S, day), perfect: quiz.filter(q => q.best === q.total && q.total).length,
    notes: Object.keys(S.notes || {}).length, reviews: Object.values(S.revLog || {}).reduce((a, b) => a + b, 0),
    fields: new Set(read.map(a => a.domain)).size, surg: read.filter(a => a.domain === 'chirurgia').length,
    poz: read.filter(a => a.domain === 'poz').length, long: read.filter(a => a.long).length, weeks,
    weekQuiz: Object.keys(S.weekQuiz || {}).length,
  };
}
export const BADGES = [
  {id: 'first', icon: '🌱', name: 'Pierwszy krok', desc: 'Pierwszy przeczytany artykuł', ok: c => c.read >= 1},
  {id: 'r10', icon: '📚', name: 'Dziesiątka', desc: '10 przeczytanych artykułów', ok: c => c.read >= 10},
  {id: 'r25', icon: '🎓', name: 'Ćwierć setki', desc: '25 artykułów', ok: c => c.read >= 25},
  {id: 'r50', icon: '🏅', name: 'Pół setki', desc: '50 artykułów', ok: c => c.read >= 50},
  {id: 'r100', icon: '🏆', name: 'Setka', desc: '100 artykułów', ok: c => c.read >= 100},
  {id: 's3', icon: '🔥', name: 'Rozgrzewka', desc: '3 dni z rzędu', ok: c => c.best >= 3},
  {id: 's7', icon: '⚡', name: 'Pełny tydzień', desc: '7 dni z rzędu', ok: c => c.best >= 7},
  {id: 's14', icon: '💪', name: 'Dwa tygodnie', desc: '14 dni z rzędu', ok: c => c.best >= 14},
  {id: 's30', icon: '🌟', name: 'Miesiąc nauki', desc: '30 dni z rzędu', ok: c => c.best >= 30},
  {id: 's100', icon: '👑', name: 'Sto dni', desc: '100 dni z rzędu', ok: c => c.best >= 100},
  {id: 'q1', icon: '🎯', name: 'Bezbłędnie', desc: 'Quiz na 100%', ok: c => c.perfect >= 1},
  {id: 'q10', icon: '🧠', name: 'Mistrz quizów', desc: '10 quizów na 100%', ok: c => c.perfect >= 10},
  {id: 'wq', icon: '📆', name: 'Niedzielny przegląd', desc: 'Pierwszy quiz z tygodnia', ok: c => c.weekQuiz >= 1},
  {id: 'note', icon: '📝', name: 'Notujący', desc: 'Pierwsza notatka', ok: c => c.notes >= 1},
  {id: 'c50', icon: '🔁', name: 'Powtarzam', desc: '50 powtórzonych fiszek', ok: c => c.reviews >= 50},
  {id: 'c300', icon: '🧩', name: 'Pamięć słonia', desc: '300 powtórzonych fiszek', ok: c => c.reviews >= 300},
  {id: 'f5', icon: '🧭', name: 'Wszechstronny', desc: 'Artykuły z 5 dziedzin', ok: c => c.fields >= 5},
  {id: 'f10', icon: '🗺️', name: 'Internista z krwi i kości', desc: 'Artykuły z 10 dziedzin', ok: c => c.fields >= 10},
  {id: 'surg', icon: '✂️', name: 'Chirurg', desc: '5 artykułów z chirurgii', ok: c => c.surg >= 5},
  {id: 'poz', icon: '🏡', name: 'Lekarz rodzinny', desc: '5 artykułów z POZ', ok: c => c.poz >= 5},
  {id: 'long', icon: '⏳', name: 'Wytrwały', desc: 'Pierwsza dłuższa lektura', ok: c => c.long >= 1},
  {id: 'goal', icon: '📅', name: 'Cel tygodnia', desc: 'Osiągnięty cel tygodniowy', ok: c => c.weeks >= 1},
  {id: 'goal4', icon: '🗓️', name: 'Cztery tygodnie', desc: 'Cel tygodniowy 4 razy', ok: c => c.weeks >= 4},
];
export const earned = c => BADGES.filter(b => b.ok(c)).map(b => b.id);

/* 📊 the week Monday `mon` … Sunday: per-day minutes, articles, quizzes, reviews; list = articles/index.json entries */
export function weekStats(S, list, mon) {
  const byId = Object.fromEntries(list.map(a => [a.id, a])), end = addDays(mon, 6);
  const days = Array.from({length: 7}, (_, i) => ({d: addDays(mon, i), min: 0, n: 0, rev: (S.revLog || {})[addDays(mon, i)] || 0}));
  const ids = Object.entries(S.read || {}).filter(([, r]) => r.at >= mon && r.at <= end);
  for (const [id, r] of ids) { const x = days[Math.round((Date.parse(r.at) - Date.parse(mon)) / 864e5)], a = byId[id];
    if (x) { x.n++; x.min += a?.minutes || 0; } }
  const qz = ids.map(([id]) => (S.quiz || {})[id]).filter(q => q?.total);
  const qs = qz.reduce((x, q) => x + q.best, 0), qt = qz.reduce((x, q) => x + q.total, 0);
  const fields = {};
  for (const [id] of ids) { const dm = byId[id]?.domain; if (dm) fields[dm] = (fields[dm] || 0) + 1; }
  return {mon, days, read: ids.length, min: days.reduce((x, y) => x + y.min, 0), rev: days.reduce((x, y) => x + y.rev, 0),
    quizPct: qt ? Math.round(qs / qt * 100) : null, fields, weekQuiz: (S.weekQuiz || {})[mon] || null};
}
/* articles read in each of the last n weeks (oldest first), ending with the week of `mon` */
export const lastWeeks = (S, mon, n = 6) => Array.from({length: n}, (_, i) => {
  const m = addDays(mon, -7 * (n - 1 - i)); return {mon: m, n: countIn(S, m, addDays(m, 6))};
});

/* 🎯 quiz results per field: the last try of each article quiz + answers in the LEK mode (S.lekStat); list = index entries.
   {domain: {ok, n, pct}} – only fields with at least one answer. Shown in Postępy and exported for the automat (weakFields). */
export function fieldScores(S, list) {
  const dom = Object.fromEntries(list.map(a => [a.id, a.domain])), out = {};
  const add = (d, ok, n) => { if (!d || !n) return; const x = out[d] ||= {ok: 0, n: 0}; x.ok += ok; x.n += n; };
  for (const [id, q] of Object.entries(S.quiz || {})) add(dom[id], q.last ?? q.best ?? 0, q.total || 0);
  for (const [d, x] of Object.entries(S.lekStat || {})) add(d, x.ok || 0, x.n || 0);
  for (const x of Object.values(out)) x.pct = Math.round(x.ok / x.n * 100);
  return out;
}
/* fields below 60% (at least 3 answers) – a little more of them next week */
export const weakFields = (S, list) => Object.entries(fieldScores(S, list)).filter(([, x]) => x.n >= 3 && x.pct < 60).map(([d]) => d);
