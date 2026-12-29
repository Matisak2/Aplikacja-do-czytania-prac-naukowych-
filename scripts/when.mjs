// ⏰ When and what the automat sends (pure functions – tested in tests/logic.mjs).
// GitHub starts scheduled runs late, sometimes by hours – so every run checks: is it time, and was it already sent today (log)?
import {plan} from '../js/articles.js';
import {streak, activeDays} from '../js/progress.js';
import {todayKeys} from '../js/review.js';
import {weekday, plural, addDays, plDate} from '../js/util.js';

export const minutesOf = hhmm => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export function warsaw(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false}).formatToParts(d).map(x => [x.type, x.value]));
  return {day: `${p.year}-${p.month}-${p.day}`, now: (+p.hour % 24) * 60 + +p.minute};
}

/* which messages are due: ['m'] morning (article of the day), ['e'] evening reminder, ['r'] 🔁 only the flash cards
   (pomysł 17: dzień zaliczony, ale powtórki czekają), ['p'] ⚠️ plan alarm. GitHub starts scheduled runs hours late
   (as in Budżet M&W), so the windows are wide: morning from the set time until 13:00 (at least 4 h), evening until 23:30 (at least 2 h).
   ⏸️ During a break for catching up there is no evening reminder (the run of days is safe anyway).
   Nothing is sent when today is already done (the morning one too – a late „artykuł dnia” after reading it would only annoy). */
export function slots({S, day, now, log = {}, index = []}) {
  const s = S.settings || {}, out = [];
  /* ⚠️ alarm planu: na któryś z najbliższych 3 dni brakuje artykułu (cotygodniowy automat ma 4 dni zapasu, więc to znaczy,
     że coś poszło nie tak). Raz dziennie, w oknie porannym, nigdy w czasie przerwy na nadrabianie. */
  const at = minutesOf(s.pushAt || '06:30'), ev = minutesOf(s.remindAt || '20:30'), done = activeDays(S).has(day);
  const ranoWin = now >= at && now < Math.max(at + 240, 13 * 60);
  const wieczorWin = now >= ev && now < Math.max(ev + 120, 23 * 60 + 30);
  /* 🛟 B8: alarm planu ma teraz takie samo okno jak poranne powiadomienie. Wcześniej miał tylko dolną granicę,
     więc spóźniony start GitHuba mógł obudzić telefon o 23:50. */
  if (!s.pause && ranoWin && log.p !== day && missingDays(S, day, index).length) out.push('p');
  const reading = (s.days || [0, 1, 2, 3, 4, 5, 6]).includes(weekday(day)) || (weekday(day) === 0 && s.sundayQuiz);
  const przypomina = s.remindOn !== false && !s.pause && wieczorWin;
  if (!reading || done) {
    /* 🔁 pomysł 17: artykuł przeczytany, ale fiszki wciąż czekają – wcześniej wieczorne przypomnienie milkło zupełnie */
    if (reading && done && przypomina && log.r !== day && todayKeys(S, day).keys.length) out.push('r');
    return out;
  }
  if (ranoWin && log.m !== day) out.push('m');
  if (przypomina && log.e !== day) out.push('e');
  return out;
}

/* 📅 dni z najbliższych `ile`, na które powinien być artykuł dnia, a go nie ma (pomijamy dni wolne i niedzielę z quizem) */
export function missingDays(S, day, index = [], ile = 3) {
  const s = S.settings || {}, days = new Set(s.days || [0, 1, 2, 3, 4, 5, 6]);
  if (!index?.length) return []; /* pusty spis = „nie wiem”, a nie „brakuje wszystkiego” (np. gdy index.json się nie wczytał) */
  const have = new Set((index || []).filter(a => !a.extra).map(a => a.date));
  const out = [];
  for (let i = 1; i <= ile; i++) {
    const d = addDays(day, i), w = weekday(d);
    if (!days.has(w) || (w === 0 && s.sundayQuiz) || have.has(d)) continue;
    out.push(d);
  }
  return out;
}

/* the text of a message; index = articles/index.json entries; null = nothing worth sending */
export function message(slot, {S, day, index}) {
  const p = plan(index, S.read || {}, day, !!S.settings?.pause), due = todayKeys(S, day).keys.length;
  const cards = due ? ` + ${due} ${plural(due, 'fiszka', 'fiszki', 'fiszek')} do powtórki` : '';
  const revMin = Math.max(1, Math.round(due / 2)); /* ok. 2 fiszki na minutę */
  const sunday = weekday(day) === 0 && S.settings?.sundayQuiz;
  /* 🔁 pomysł 17: samo przypomnienie o powtórkach, gdy artykuł jest już przeczytany */
  if (slot === 'r') return due ? {title: '🔁 Zostały jeszcze powtórki',
    body: `${due} ${plural(due, 'fiszka', 'fiszki', 'fiszek')} na dziś – ok. ${revMin} min. Artykuł masz już za sobą. 👏`,
    url: './#/powtorki', tag: 'review'} : null;
  if (slot === 'm') {
    if (sunday) return {title: '📆 Niedzielny quiz z tygodnia', body: `Sprawdź, ile zostało w głowie z tego tygodnia${cards}.`, url: './#/quiz-tygodnia', tag: 'morning'};
    if (!p.main) return due ? {title: '🔁 Powtórki na dziś', body: `${due} ${plural(due, 'fiszka', 'fiszki', 'fiszek')} czeka – ok. ${Math.max(1, Math.round(due / 2))} min.`,
      url: './#/powtorki', tag: 'morning'} : null;
    const a = p.main;
    if (p.pause) return {title: '⏸️ Nadrabianie – bez pośpiechu', body: `${a.title} · ${a.minutes} min · do nadrobienia: ${p.left}${cards}`,
      url: `./#/a/${encodeURIComponent(a.id)}`, tag: 'morning'};
    /* 💡 pomysł 20: ile to razem zajmie – artykuł plus powtórki, żeby było wiadomo, na co się piszesz */
    const razem = due ? ` · razem ok. ${a.minutes + revMin} min` : '';
    return {title: p.dated ? (a.long ? '⏳ Dłuższa lektura na dziś' : '☀️ Artykuł dnia') : '📌 Na dziś proponuję',
      body: `${a.title} · ${a.minutes} min${cards}${razem}`, url: `./#/a/${encodeURIComponent(a.id)}`, tag: 'morning'};
  }
  if (slot === 'p') {
    const brak = missingDays(S, day, index);
    if (!brak.length) return null;
    return {title: '⚠️ Brakuje artykułu w planie',
      body: `Na ${brak.map(d => plDate(d, {day: 'numeric', month: 'short'})).join(' i ')} nie ma jeszcze artykułu. `
        + 'Cotygodniowy automat mógł nie dojść do skutku – napisz do Claude.',
      url: './', tag: 'plan'};
  }
  const st = streak(S, day).n;
  const what = sunday ? 'Niedzielny quiz z tygodnia czeka' : p.main ? `Dzisiejsza dawka czeka: ${p.main.title} (${p.main.minutes} min)` : due ? `${due} fiszek do powtórki` : '';
  if (!what) return null;
  return {title: st ? `🔥 Seria ${st} ${plural(st, 'dzień', 'dni', 'dni')} – nie przerywaj!` : '📖 Jeszcze zdążysz dziś',
    body: what + '.', url: sunday ? './#/quiz-tygodnia' : p.main ? `./#/a/${encodeURIComponent(p.main.id)}` : './#/powtorki', tag: 'evening'};
}
