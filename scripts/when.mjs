// ⏰ When and what the automat sends (pure functions – tested in tests/logic.mjs).
// GitHub starts scheduled runs late, sometimes by hours – so every run checks: is it time, and was it already sent today (log)?
import {plan} from '../js/articles.js';
import {streak, activeDays} from '../js/progress.js';
import {todayKeys} from '../js/review.js';
import {weekday, plural} from '../js/util.js';

export const minutesOf = hhmm => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export function warsaw(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false}).formatToParts(d).map(x => [x.type, x.value]));
  return {day: `${p.year}-${p.month}-${p.day}`, now: (+p.hour % 24) * 60 + +p.minute};
}

/* which messages are due: ['m'] morning (article of the day), ['e'] evening reminder. GitHub starts scheduled runs hours late
   (as in Budżet M&W), so the windows are wide: morning from the set time until 13:00 (at least 4 h), evening until 23:30 (at least 2 h).
   ⏸️ During a break for catching up there is no evening reminder (the run of days is safe anyway).
   Nothing is sent when today is already done (the morning one too – a late „artykuł dnia” after reading it would only annoy). */
export function slots({S, day, now, log = {}}) {
  const s = S.settings || {}, out = [];
  const reading = (s.days || [0, 1, 2, 3, 4, 5, 6]).includes(weekday(day)) || (weekday(day) === 0 && s.sundayQuiz);
  const at = minutesOf(s.pushAt || '06:30'), ev = minutesOf(s.remindAt || '20:30'), done = activeDays(S).has(day);
  if (!reading || done) return out;
  if (now >= at && now < Math.max(at + 240, 13 * 60) && log.m !== day) out.push('m');
  if (s.remindOn !== false && !s.pause && now >= ev && now < Math.max(ev + 120, 23 * 60 + 30) && log.e !== day) out.push('e');
  return out;
}

/* the text of a message; index = articles/index.json entries; null = nothing worth sending */
export function message(slot, {S, day, index}) {
  const p = plan(index, S.read || {}, day, !!S.settings?.pause), due = todayKeys(S, day).keys.length;
  const cards = due ? ` + ${due} ${plural(due, 'fiszka', 'fiszki', 'fiszek')} do powtórki` : '';
  const sunday = weekday(day) === 0 && S.settings?.sundayQuiz;
  if (slot === 'm') {
    if (sunday) return {title: '📆 Niedzielny quiz z tygodnia', body: `Sprawdź, ile zostało w głowie z tego tygodnia${cards}.`, url: './#/quiz-tygodnia', tag: 'morning'};
    if (!p.main) return due ? {title: '🔁 Powtórki na dziś', body: `${due} ${plural(due, 'fiszka', 'fiszki', 'fiszek')} czeka – ok. ${Math.max(1, Math.round(due / 2))} min.`,
      url: './#/powtorki', tag: 'morning'} : null;
    const a = p.main;
    if (p.pause) return {title: '⏸️ Nadrabianie – bez pośpiechu', body: `${a.title} · ${a.minutes} min · do nadrobienia: ${p.left}${cards}`,
      url: `./#/a/${encodeURIComponent(a.id)}`, tag: 'morning'};
    return {title: p.dated ? (a.long ? '⏳ Dłuższa lektura na dziś' : '☀️ Artykuł dnia') : '📌 Na dziś proponuję',
      body: `${a.title} · ${a.minutes} min${cards}`, url: `./#/a/${encodeURIComponent(a.id)}`, tag: 'morning'};
  }
  const st = streak(S, day).n;
  const what = sunday ? 'Niedzielny quiz z tygodnia czeka' : p.main ? `Dzisiejsza dawka czeka: ${p.main.title} (${p.main.minutes} min)` : due ? `${due} fiszek do powtórki` : '';
  if (!what) return null;
  return {title: st ? `🔥 Seria ${st} ${plural(st, 'dzień', 'dni', 'dni')} – nie przerywaj!` : '📖 Jeszcze zdążysz dziś',
    body: what + '.', url: sunday ? './#/quiz-tygodnia' : p.main ? `./#/a/${encodeURIComponent(p.main.id)}` : './#/powtorki', tag: 'evening'};
}
