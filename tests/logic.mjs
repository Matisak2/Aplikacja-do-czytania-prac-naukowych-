/* 🤖 Robot: motivation and review rules on examples worked out by hand (days in a row, protective day, goals, flash-card intervals,
   the plan of the day). node tests/logic.mjs */
import {bestStreak, streak, goals, counters, earned, weekStats, lastWeeks} from '../js/progress.js';
import {addArticle, grade, dueKeys, key, todayKeys} from '../js/review.js';
import {plan, weekMarks} from '../js/articles.js';
import {speak, ssmlChunks} from '../scripts/speech.mjs';
import {split, join, sizes, BIG} from '../js/parts.js';

let bad = 0;
const eq = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g !== w) { bad++; console.log(`❌ ${name}: jest ${g}, powinno być ${w}`); }
};
const S = (days, extra = {}) => ({settings: {days: [0, 1, 2, 3, 4, 5, 6], sundayQuiz: true, goalWeek: 5, goalMonth: 20},
  read: Object.fromEntries(days.map((d, i) => ['a' + i, {at: d}])), ...extra});

/* 2026-11-23 Mon … 2026-11-29 Sun; 2026-11-30 Mon */
eq('nic przeczytanego', streak(S([]), '2026-11-28').n, 0);
eq('3 dni z rzędu, dziś zaliczone', streak(S(['2026-11-26', '2026-11-27', '2026-11-28']), '2026-11-28'), {n: 3, shieldUsed: false, todayDone: true});
eq('dziś jeszcze nie – seria od wczoraj', streak(S(['2026-11-26', '2026-11-27']), '2026-11-28').n, 2);
eq('jeden opuszczony dzień = dzień ochronny', streak(S(['2026-11-24', '2026-11-26', '2026-11-27']), '2026-11-27'),
  {n: 3, shieldUsed: true, todayDone: true});
eq('dwa opuszczone w tym samym tygodniu przerywają', streak(S(['2026-11-23', '2026-11-26', '2026-11-27']), '2026-11-27').n, 2);
eq('niedziela z quizem nie przerywa', streak(S(['2026-11-28', '2026-11-30']), '2026-11-30').n, 2);
eq('dni bez artykułu (ustawienie) nie przerywają',
  streak({...S(['2026-11-25', '2026-11-27']), settings: {days: [1, 3, 5], sundayQuiz: true}}, '2026-11-27').n, 2);
eq('powtórki fiszek też liczą się jako dzień', streak(S(['2026-11-26'], {revLog: {'2026-11-27': 4}}), '2026-11-27').n, 2);

/* 🔥 najdłuższa seria – liczona jednym przejściem; dzień ochronny działa tak samo jak przy liczeniu wstecz */
eq('najdłuższa seria: bez przerw', bestStreak(S(['2026-11-26', '2026-11-27', '2026-11-28']), '2026-11-28'), 3);
eq('najdłuższa seria: dawniejsza wygrywa z obecną',
  bestStreak(S(['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07', '2026-11-28']), '2026-11-28'), 6);
/* czytane 23, 26, 27, 28; wt 24 i śr 25 opuszczone – pierwszą stratę kryje dzień ochronny, druga w tym samym tygodniu przerywa */
eq('najdłuższa seria: dwie straty w tygodniu przerywają',
  bestStreak({...S(['2026-11-23', '2026-11-26', '2026-11-27', '2026-11-28']), settings: {days: [0, 1, 2, 3, 4, 5, 6], sundayQuiz: false}}, '2026-11-28'), 3);
/* jedna strata w tygodniu jest kryta – seria biegnie przez nią dalej */
eq('najdłuższa seria: dzień ochronny nie przerywa',
  bestStreak({...S(['2026-11-23', '2026-11-24', '2026-11-26', '2026-11-27', '2026-11-28']), settings: {days: [0, 1, 2, 3, 4, 5, 6], sundayQuiz: false}}, '2026-11-28'), 5);
eq('najdłuższa seria: nic przeczytanego', bestStreak(S([]), '2026-11-28'), 0);

eq('cele', goals(S(['2026-11-23', '2026-11-25', '2026-11-28', '2026-10-30']), '2026-11-28'),
  {week: {done: 3, goal: 5}, month: {done: 3, goal: 20}});

const list = [{id: 'a0', domain: 'chirurgia'}, {id: 'a1', domain: 'poz'}, {id: 'a2', domain: 'kardiologia'}];
const c = counters(S(['2026-11-26', '2026-11-27', '2026-11-28'], {quiz: {a0: {best: 5, total: 5}}, notes: {a1: 'x'}}), list, '2026-11-28');
eq('liczniki', [c.read, c.best, c.perfect, c.notes, c.fields], [3, 3, 1, 1, 3]);
eq('odznaki', earned(c), ['first', 's3', 'q1', 'note']);

/* flash cards: nowe wchodzą jutro */
const cards = addArticle({}, 'x', 2, '2026-11-28');
eq('fiszki wchodzą jutro', cards[key('x', 0)], {box: 0, due: '2026-11-29'});
eq('nic na dziś', dueKeys(cards, '2026-11-28'), []);
eq('jutro obie', dueKeys(cards, '2026-11-29'), ['x#0', 'x#1']);
/* 🧮 daily limits: old cards first, new ones at most newMax a day, everything at most revMax (minus what was done today) */
{
  const C = {a: {box: 2, due: '2026-11-28', last: '2026-11-21'}, n1: {box: 0, due: '2026-11-29'}, n2: {box: 0, due: '2026-11-29'},
    n3: {box: 0, due: '2026-11-29'}, d: {box: 1, due: '2026-11-30', last: '2026-11-29', first: '2026-11-29'}};
  eq('limit nowych', todayKeys({cards: C, settings: {newMax: 2, revMax: 30}}, '2026-11-29').keys, ['a', 'n1']);
  eq('limit łączny', todayKeys({cards: C, settings: {newMax: 0, revMax: 3}, revLog: {'2026-11-29': 1}}, '2026-11-29').keys, ['a', 'n1']);
  eq('bez limitu', todayKeys({cards: C, settings: {newMax: 0, revMax: 0}}, '2026-11-29').keys, ['a', 'n1', 'n2', 'n3']);
  eq('domyślnie', todayKeys({cards: C}, '2026-11-29').waiting, 4);
  eq('pierwsza powtórka zapamiętana', grade({box: 0, due: '2026-11-29'}, true, '2026-11-29').first, '2026-11-29');
}
/* 🔁 odstępy liczone dla każdej fiszki z osobna (SM-2): łatwa oddala się coraz bardziej, trudna wraca często.
   Pierwsze „pamiętam” to nadal 3 dni (1 × 2,5 ≈ 3), więc dla Matiego nic się nie zmienia na starcie. */
let k = {box: 0, due: '2026-11-29'};
k = grade(k, 2, '2026-11-29'); eq('pamiętam → 3 dni', k, {box: 1, iv: 3, ef: 2.55, due: '2026-12-02', last: '2026-11-29', first: '2026-11-29'});
k = grade(k, 2, '2026-12-02'); eq('pamiętam drugi raz → 8 dni (3 × 2,55)', [k.iv, k.due], [8, '2026-12-10']);
k = grade(k, 0, '2026-12-10'); eq('nie pamiętam → jutro, łatwość spada',
  k, {box: 0, iv: 1, ef: 2.4, due: '2026-12-11', last: '2026-12-10', first: '2026-11-29'});
/* „z trudem”: odstęp rośnie ledwo-ledwo, więc trudna fiszka nie ucieka na miesiące */
let h = {box: 0, due: '2026-11-29'};
const hv = []; for (let i = 0; i < 5; i++) { h = grade(h, 1, '2026-11-29'); hv.push(h.iv); }
eq('z trudem → odstępy rosną po dniu', hv, [2, 3, 4, 5, 6]);
eq('łatwość nie spada poniżej 1,3', grade({box: 0, ef: 1.3}, 1, '2026-11-29').ef, 1.3);
const ez = []; let e = {box: 0}; for (let i = 0; i < 7; i++) { e = grade(e, 2, '2026-11-29'); ez.push(e.iv); }
eq('pamiętam zawsze → odstępy rosną i stają na roku', ez, [3, 8, 21, 56, 151, 365, 365]);
/* stare fiszki (sprzed zmiany) mają samo „pudełko” – ruszają z jego odstępu, nic nie gubią */
eq('stara fiszka z pudełka 3 → 14 dni × 2,5', grade({box: 3, due: '2026-11-29'}, 2, '2026-11-29').iv, 35);
eq('true/false nadal działa jak pamiętam/nie pamiętam',
  [grade({box: 0}, true, '2026-11-29').iv, grade({box: 2, iv: 7}, false, '2026-11-29').iv], [3, 1]);
eq('nie dubluje fiszek', Object.keys(addArticle({...cards}, 'x', 2)).length, 2);

/* plan of the day */
const all = [{id: 'c', date: '2026-11-28'}, {id: 'b', date: '2026-11-27'}, {id: 'a', date: '2026-11-26'}, {id: 'n', date: '2026-11-29'}];
const p = plan(all, {b: {at: '2026-11-27'}}, '2026-11-28');
eq('plan dnia', [p.main.id, p.dated, p.backlog.map(x => x.id), p.next.id], ['c', true, ['a'], 'n']);
const px = plan([...all, {id: 'x', date: '2026-11-28', extra: 'p'}, {id: 'y', date: '2026-11-25', extra: 'p'}], {b: {at: '2026-11-27'}}, '2026-11-28');
eq('📚 dodatkowe poza planem dnia', [px.main.id, px.backlog.map(x => x.id)], ['c', ['a']]);
/* 📋 zaległe od najstarszych: nieprzeczytane 26, 27 (i artykuł dnia 28) → najpierw 26, potem 27 */
const pb = plan([{id: 'c', date: '2026-11-28'}, {id: 'b', date: '2026-11-27'}, {id: 'a', date: '2026-11-26'}], {}, '2026-11-28');
eq('zaległe od najstarszych', [pb.main.id, pb.backlog.map(x => x.id)], ['c', ['a', 'b']]);
const pm = plan([{id: 'e', date: '2026-11-28'}, {id: 'd', date: '2026-11-27'}, {id: 'c', date: '2026-11-26'},
  {id: 'b', date: '2026-11-25'}, {id: 'a', date: '2026-11-24'}], {}, '2026-11-28');
eq('…a reszta czeka w „…i ile jeszcze”', [pm.backlog.map(x => x.id), pm.more, pm.left], [['a', 'b', 'c'], 1, 5]);

/* 📅 kratka tygodnia liczy to samo co seria dni: dzień z samymi fiszkami nie może zostać pusty */
const wm = weekMarks({read: {x: {at: '2026-11-24'}}, revLog: {'2026-11-26': 3, '2026-11-27': 0}, weekQuiz: {w: {at: '2026-11-29'}}}, '2026-11-23');
eq('kratka: lektura, powtórki, quiz tygodnia', wm.map(x => x.on ? 'A' : x.rev ? 'p' : '-').join(''), '-A-p--p');
eq('dzień z lekturą i powtórkami liczy się jako lektura',
  weekMarks({read: {x: {at: '2026-11-24'}}, revLog: {'2026-11-24': 5}}, '2026-11-23').map(x => x.on ? 'A' : x.rev ? 'p' : '-').join(''), '-A-----');

/* ⏸️ break for catching up: the oldest unread first, no article of the day; days of the break never break the run */
const pp = plan(all, {b: {at: '2026-11-27'}}, '2026-11-28', true);
eq('⏸️ przerwa: najstarsze najpierw', [pp.main.id, pp.dated, pp.backlog.map(x => x.id), pp.left], ['a', false, ['c'], 2]);
const SP = S(['2026-11-23', '2026-11-24'], {});
eq('⏸️ dni przerwy nie przerywają serii', streak({...SP, settings: {...SP.settings, pause: '2026-11-25'}}, '2026-11-29').n, 2);
eq('⏸️ zakończona przerwa też chroni', streak({...S(['2026-11-23', '2026-11-24', '2026-11-29']),
  settings: {...SP.settings, pauses: [['2026-11-25', '2026-11-28']]}}, '2026-11-29').n, 3);
eq('bez przerwy seria pęka', streak(SP, '2026-11-29').n, 0);

/* notifications: when and what (scripts/when.mjs) – 2026-11-30 is a Monday, 2026-11-29 a Sunday */
const {slots, message, minutesOf, missingDays} = await import('../scripts/when.mjs');
const U = (extra = {}) => ({settings: {pushAt: '06:30', remindAt: '20:30', remindOn: true, days: [0, 1, 2, 3, 4, 5, 6], sundayQuiz: true},
  read: {}, cards: {}, ...extra});
eq('godzina', minutesOf('06:30'), 390);
eq('za wcześnie', slots({S: U(), day: '2026-11-30', now: minutesOf('06:00')}), []);
eq('rano', slots({S: U(), day: '2026-11-30', now: minutesOf('06:40')}), ['m']);
eq('rano spóźniony automat (do 13:00)', slots({S: U(), day: '2026-11-30', now: minutesOf('12:50')}), ['m']);
eq('rano po 13:00 już nie', slots({S: U(), day: '2026-11-30', now: minutesOf('13:10')}), []);
eq('rano – już przeczytane', slots({S: U({read: {x: {at: '2026-11-30'}}}), day: '2026-11-30', now: minutesOf('07:00')}), []);
eq('wieczór spóźniony (do 23:30)', slots({S: U(), day: '2026-11-30', now: minutesOf('23:20'), log: {m: '2026-11-30'}}), ['e']);
eq('rano już wysłane', slots({S: U(), day: '2026-11-30', now: minutesOf('06:40'), log: {m: '2026-11-30'}}), []);
eq('wieczór – nic nie zrobione', slots({S: U(), day: '2026-11-30', now: minutesOf('20:45'), log: {m: '2026-11-30'}}), ['e']);
eq('wieczór – przeczytane, bez przypomnienia',
  slots({S: U({read: {x: {at: '2026-11-30'}}}), day: '2026-11-30', now: minutesOf('20:45'), log: {m: '2026-11-30'}}), []);
eq('wieczór wyłączony', slots({S: U({settings: {...U().settings, remindOn: false}}), day: '2026-11-30', now: minutesOf('21:00'), log: {m: '2026-11-30'}}), []);
eq('dzień bez artykułu', slots({S: U({settings: {...U().settings, days: [2]}}), day: '2026-11-30', now: minutesOf('07:00')}), []);
const idx = [{id: '2026-11-30-x', date: '2026-11-30', title: 'Hiperkaliemia', minutes: 25}];
eq('treść rano', message('m', {S: U(), day: '2026-11-30', index: idx}),
  {title: '☀️ Artykuł dnia', body: 'Hiperkaliemia · 25 min', url: './#/a/2026-11-30-x', tag: 'morning'});
eq('niedziela = quiz', message('m', {S: U(), day: '2026-11-29', index: idx}).url, './#/quiz-tygodnia');
eq('wieczór z serią', message('e', {S: U({read: {y: {at: '2026-11-29'}}}), day: '2026-11-30', index: idx}).title, '🔥 Seria 1 dzień – nie przerywaj!');
const UP = U({settings: {...U().settings, pause: '2026-11-28'}});
eq('⏸️ przerwa: bez wieczornego przypomnienia', slots({S: UP, day: '2026-11-30', now: minutesOf('20:45'), log: {m: '2026-11-30'}}), []);

/* 🛟 B8: alarm planu („na któryś z najbliższych dni nie ma artykułu”) ma takie samo okno jak poranne powiadomienie –
   wcześniej spóźniony start GitHuba mógł go wysłać w środku nocy. Spis z samym wczorajszym artykułem = brakuje jutra. */
const pusty = [{id: '2026-11-29-x', date: '2026-11-29', title: 'Stare', minutes: 10}];
eq('alarm planu rano', slots({S: U(), day: '2026-11-30', now: minutesOf('07:00'), index: pusty, log: {m: '2026-11-30'}}), ['p']);
eq('alarm planu nie o 23:40', slots({S: U(), day: '2026-11-30', now: minutesOf('23:40'), index: pusty, log: {m: '2026-11-30', e: '2026-11-30'}}), []);
eq('alarm planu raz dziennie', slots({S: U(), day: '2026-11-30', now: minutesOf('07:00'), index: pusty,
  log: {m: '2026-11-30', p: '2026-11-30'}}), []);

/* 🔁 pomysł 17: artykuł przeczytany, ale fiszki wciąż czekają – wcześniej wieczorne przypomnienie milkło zupełnie.
   Fiszka z terminem na wczoraj czeka dziś. */
const zFiszka = extra => U({read: {x: {at: '2026-11-30'}}, cards: {'a#0': {iv: 1, ef: 2.5, due: '2026-11-29', last: '2026-11-28'}}, ...extra});
eq('wieczór: przeczytane, ale powtórki czekają', slots({S: zFiszka(), day: '2026-11-30', now: minutesOf('20:45'), log: {m: '2026-11-30'}}), ['r']);
eq('powtórki raz dziennie', slots({S: zFiszka(), day: '2026-11-30', now: minutesOf('20:45'), log: {m: '2026-11-30', r: '2026-11-30'}}), []);
eq('bez fiszek nic nie wysyłamy', slots({S: U({read: {x: {at: '2026-11-30'}}}), day: '2026-11-30', now: minutesOf('20:45'), log: {m: '2026-11-30'}}), []);
eq('treść przypomnienia o powtórkach', message('r', {S: zFiszka(), day: '2026-11-30', index: idx}).url, './#/powtorki');

/* 💡 pomysł 20: poranne powiadomienie mówi, ile to wszystko razem zajmie */
eq('rano z fiszkami: razem ile minut', message('m', {S: U({cards: {'a#0': {iv: 1, ef: 2.5, due: '2026-11-29', last: '2026-11-28'}}}),
  day: '2026-11-30', index: idx}).body, 'Hiperkaliemia · 25 min + 1 fiszka do powtórki · razem ok. 26 min');
eq('⏸️ przerwa: rano najstarszy zaległy', message('m', {S: UP, day: '2026-11-30', index: [...idx, {id: 'o', date: '2026-11-20', title: 'Stary', minutes: 9}]}),
  {title: '⏸️ Nadrabianie – bez pośpiechu', body: 'Stary · 9 min · do nadrobienia: 2', url: './#/a/o', tag: 'morning'});

/* ⚠️ alarm planu: na któryś z 3 najbliższych dni brakuje artykułu dnia (pomysł 42) */
{
  const Sp = {settings: {days: [1, 2, 3, 4, 5, 6], sundayQuiz: true, pushAt: '06:30'}, read: {}, cards: {}, revLog: {}, weekQuiz: {}};
  const jeden = [{id: 'a', date: '2026-11-30'}]; /* dziś 29.11 (niedziela): jest poniedziałek, brak wtorku i środy */
  eq('brakujące dni', missingDays(Sp, '2026-11-29', jeden), ['2026-12-01', '2026-12-02']);
  eq('alarm w slotach', slots({S: Sp, day: '2026-11-29', now: 420, log: {}, index: jeden}).includes('p'), true);
  eq('alarm raz dziennie', slots({S: Sp, day: '2026-11-29', now: 420, log: {p: '2026-11-29'}, index: jeden}).includes('p'), false);
  eq('pełny plan – bez alarmu', missingDays(Sp, '2026-11-29',
    [{id: 'a', date: '2026-11-30'}, {id: 'b', date: '2026-12-01'}, {id: 'c', date: '2026-12-02'}]), []);
  eq('⏸️ przerwa wycisza alarm',
    slots({S: {...Sp, settings: {...Sp.settings, pause: '2026-11-20'}}, day: '2026-11-29', now: 420, log: {}, index: jeden}).includes('p'), false);
  eq('pusty spis to nie alarm', missingDays(Sp, '2026-11-29', []), []);
  eq('📚 dodatkowe nie zapełniają planu', missingDays(Sp, '2026-11-29',
    [{id: 'a', date: '2026-11-30'}, {id: 'x', date: '2026-12-01', extra: 'p'}, {id: 'c', date: '2026-12-02'}]), ['2026-12-01']);
  eq('treść alarmu wymienia dni', message('p', {S: Sp, day: '2026-11-29', index: jeden}).body.includes('1 gru i 2 gru'), true);
}

/* 📊 weekly summary: Mon 23.11 – Sun 29.11; a0 (10 min) on Tue, a1 (20 min) + a2 (5 min) on Thu, one outside the week */
const W = {read: {a0: {at: '2026-11-24'}, a1: {at: '2026-11-26'}, a2: {at: '2026-11-26'}, z: {at: '2026-11-30'}},
  quiz: {a0: {best: 4, total: 5}, a1: {best: 2, total: 5}}, revLog: {'2026-11-29': 6}, weekQuiz: {}};
const wl = [{id: 'a0', domain: 'chirurgia', minutes: 10}, {id: 'a1', domain: 'poz', minutes: 20}, {id: 'a2', domain: 'poz', minutes: 5}];
const ws = weekStats(W, wl, '2026-11-23');
eq('tydzień: artykuły', ws.read, 3); eq('tydzień: minuty', ws.min, 35); eq('tydzień: czwartek', ws.days[3].min, 25);
eq('tydzień: quizy %', ws.quizPct, 60); eq('tydzień: fiszki', ws.rev, 6); eq('tydzień: dziedziny', ws.fields.poz, 2);
eq('ostatnie tygodnie', lastWeeks(W, '2026-11-30', 3).map(x => x.n).join(), '0,3,1');

/* 🔗 joining phone + cloud: the newer note wins (also an emptied one); old copies without dates keep the longer text */
const {merge} = await import('../js/merge.js');
eq('notatka: nowsza wygrywa', merge({notes: {a: 'długa stara notatka'}, noteTs: {a: 1}}, {notes: {a: 'nowa'}, noteTs: {a: 2}}).notes.a, 'nowa');
eq('notatka: celowo wyczyszczona', merge({notes: {a: 'stara'}, noteTs: {a: 1}}, {notes: {}, noteTs: {a: 2}}).notes.a, undefined);
eq('notatka: bez dat – dłuższa', merge({notes: {a: 'dłuższa'}}, {notes: {a: 'krót'}}).notes.a, 'dłuższa');
eq('LEK: przebiegi z obu kopii', merge({lek: [{at: '2026-11-01', ts: 1}]}, {lek: [{at: '2026-11-02', ts: 2}]}).lek.length, 2);
const {fieldScores, weakFields} = await import('../js/progress.js');
const FS = {quiz: {x: {best: 5, last: 2, total: 5}}, lekStat: {poz: {ok: 1, n: 4}}};
eq('dziedziny: ostatnia próba + LEK', fieldScores(FS, [{id: 'x', domain: 'pulmonologia'}]).pulmonologia.pct, 40);
eq('słabe dziedziny', weakFields(FS, [{id: 'x', domain: 'pulmonologia'}]).sort(), ['poz', 'pulmonologia']);

/* 💡 kolejka życzeń: do automatu wychodzą same litery, cyfry, spacje i myślniki (pomysły 30 i 31) */
{
  const {wishClean} = await import('../js/store.js');
  eq('życzenie: znaki specjalne znikają', wishClean('hiponatremia: rozpoznanie i leczenie!!!'), 'hiponatremia rozpoznanie i leczenie');
  eq('życzenie: nowe linie i cudzysłowy znikają', wishClean('temat\n\n"drugi"\t{trzeci}'), 'temat drugi trzeci');
  eq('życzenie: polskie litery zostają', wishClean('żółć i zaburzenia wodno-elektrolitowe'), 'żółć i zaburzenia wodno-elektrolitowe');
  eq('życzenie: najwyżej 80 znaków', wishClean('a'.repeat(200)).length, 80);
  const A1 = {wish: [{t: 'hiponatremia', pack: false, at: '2026-12-01'}]};
  const B1 = {wish: [{t: 'hiperkaliemia', pack: true, at: '2026-12-02'}]};
  eq('życzenia: łączenie dwóch kopii', merge(A1, B1).wish.map(w => w.t), ['hiponatremia', 'hiperkaliemia']);
  eq('życzenia: bez powtórek', merge(A1, {wish: [{t: 'hiponatremia', pack: true, at: '2026-12-03'}]}).wish.length, 1);
}

/* 🎧 lektor: tekst do czytania na głos */
eq('lektor: dawki', speak('25–30 mg/kg, potem 15–20 mg/kg/dawkę co 8 h'), '25 do 30 miligramów na kilogram, potem 15 do 20 miligramów na kilogram na dawkę co 8 godzin');
eq('lektor: progi', speak('CRP ≥ 150 mg/l, Hb < 13,5 g/dl'), 'CRP co najmniej 150 miligramów na litr, Hb poniżej 13,5 grama na decylitr');
eq('lektor: odmiana', speak('1 g, 2 g, 5 g, 12 g, 22 g, 4,5 g'), '1 gram, 2 gramy, 5 gramów, 12 gramów, 22 gramy, 4,5 grama');
eq('lektor: bez angielskiego', speak('odsetek (ang. _negative appendectomy rate_, NAR) wynosił 19% vs 32%'), 'odsetek wynosił 19 procent wobec 32 procent');
/* poprawki z przeglądu (B16): przypadek po „w ciągu/do”, masa ciała, femtolitry, zakres lat, kropka po „… r.” */
eq('lektor: w ciągu 24 godzin', speak('Objawy ustąpiły w ciągu 24 h.'), 'Objawy ustąpiły w ciągu 24 godzin.');
eq('lektor: samo 24 h to godziny', speak('Leczenie trwało 24 h.'), 'Leczenie trwało 24 godziny.');
eq('lektor: masa ciała', speak('10 mg/kg mc.'), '10 miligramów na kilogram masy ciała');
eq('lektor: femtolitry i pikogramy', speak('MCV 78 fl, MCH 25 pg'), 'MCV 78 femtolitrów, MCH 25 pikogramów');
eq('lektor: zakres lat', speak('W latach 2015–2020 odsetek wzrósł.'), 'W latach od 2015 do 2020 odsetek wzrósł.');
eq('lektor: kropka po „r.” na końcu zdania', speak('Wytyczne pochodzą z 2018 r.'), 'Wytyczne pochodzą z 2018 roku.');
eq('lektor: „r.” w środku zdania bez kropki', speak('Zgodnie z wytycznymi z 2018 r. należy operować.'), 'Zgodnie z wytycznymi z 2018 roku należy operować.');
eq('lektor: „r.” przed nowym zdaniem', speak('Badanie z 2018 r. Kolejne prace to potwierdziły.'), 'Badanie z 2018 roku. Kolejne prace to potwierdziły.');
{ const big = {title: 'T', why: 'W', blocks: Array.from({length: 40}, () => ({t: 'p', pl: 'Zdanie z liczbą 5 mg. '.repeat(40)}))};
  const ch = ssmlChunks(big);
  eq('lektor: kawałki ≤ 5000 bajtów', ch.every(c => Buffer.byteLength(c.ssml) <= 5000) && ch.length > 1, true);
  eq('lektor: znacznik każdego akapitu', ch.map(c => c.ssml).join('').match(/<mark name="k\d+"\/>/g).length, 40); }

/* 🎧 rozdział „more”: na głos idzie omówienie („W skrócie”), a nie pełny rozdział – tyle samo, ile liczy `minutes` */
{ const a = {title: 'T', blocks: [{t: 'p', pl: 'Tekst główny.'},
    {t: 'more', title: 'Metody', sum: 'Krótko o metodach.\n\nDrugi akapit omówienia.',
      blocks: [{t: 'p', pl: 'Pełny opis metod, którego lektor nie czyta.'}]}]};
  const txt = ssmlChunks(a).map(c => c.ssml).join('');
  eq('lektor: rozdział „more” to omówienie', [/Krótko o metodach/.test(txt), /Drugi akapit omówienia/.test(txt),
    /W skrócie/.test(txt), /którego lektor nie czyta/.test(txt)], [true, true, true, false]);
  eq('lektor: tytuł rozdziału ze znacznikiem', /<mark name="k1"\/><break time="500ms"\/>Metody\./.test(txt), true);
  const bezSum = ssmlChunks({title: 'T', blocks: [{t: 'more', title: 'Metody', blocks: [{t: 'p', pl: 'Pełny opis metod.'}]}]}).map(c => c.ssml).join('');
  eq('lektor: bez omówienia czyta cały rozdział', /Pełny opis metod/.test(bezSum), true); }

/* ☁️ podział danych na dokumenty Firestore: duże mapy osobno, nic po drodze nie ginie */
{ const S = {settings: {minutes: 30}, read: {a1: {at: '2026-12-01'}}, cards: {'a1#0': {box: 2}}, hl: {a1: [{t: 'x', c: 'y'}]},
    notes: {a1: 'notatka'}, noteTs: {a1: 1700}, quiz: {a1: {best: 5}}};
  const {main, parts} = split(S);
  eq('podział: duże mapy znikają z dokumentu głównego', BIG.filter(k => k in main), []);
  eq('podział: reszta zostaje w głównym', [main.read.a1.at, main.quiz.a1.best, main.settings.minutes], ['2026-12-01', 5, 30]);
  eq('podział: notatki razem z datami', Object.keys(parts.notes).sort(), ['noteTs', 'notes']);
  const same = x => Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])); /* kolejność kluczy nieistotna */
  eq('podział i złożenie = to samo', same(join(main, parts)), same(S));
  /* starsza kopia z chmury: duże mapy wciąż w dokumencie głównym, części jeszcze nie ma */
  eq('złożenie starszej kopii (przed podziałem)', same(join(S, {})), same(S));
  /* część pusta nie kasuje tego, co jest w głównym – ważne w chwili przenosin */
  eq('pusta część nie zjada danych', join(S, {cards: {cards: {}}}).cards, S.cards);
  /* dokument główny jest wielokrotnie mniejszy niż całość */
  const z = sizes(S);
  eq('rozmiary: główny mniejszy od sumy', z.main < z.parts.cards + z.parts.hl + z.parts.notes + z.main, true); }

{ /* realny rok używania: dokument główny musi zejść daleko poniżej limitu 1 MB */
  const S = {settings: {}, read: {}, pos: {}, quiz: {}, cards: {}, hl: {}, notes: {}, noteTs: {}, revLog: {}};
  for (let i = 0; i < 312; i++) { const id = '2026-01-01-artykul-numer-' + i;
    S.read[id] = {at: '2026-06-01', ts: 1764000000000}; S.pos[id] = 0.87; S.quiz[id] = {best: 4, last: 4, total: 5, at: '2026-06-01', tries: 2};
    for (let c = 0; c < 9; c++) S.cards[id + '#' + c] = {box: 3, due: '2027-02-01', last: '2026-12-01'};
    S.hl[id] = [1, 2, 3].map(n => ({t: 'Zdanie zakreślone w artykule numer ' + n + ', dość długie jak w prawdziwym tekście.', c: 'y'}));
    S.notes[id] = 'Moja notatka do tego artykułu, kilka zdań.'; S.noteTs[id] = 1764000000000; }
  const z = sizes(S), kb = x => Math.round(x / 1024);
  const przed = Math.round(new TextEncoder().encode(JSON.stringify(S)).length / 1024);
  eq('po roku: dokument główny poniżej 300 KB', z.main < 300 * 1024, true);
  eq('po roku: żaden dokument nie przekracza 400 KB', z.max < 400 * 1024, true);
  if (process.env.SIZES) console.log(`   (rok używania: całość ${przed} KB → główny ${kb(z.main)} KB, fiszki ${kb(z.parts.cards)} KB, `
    + `zakreślenia ${kb(z.parts.hl)} KB, notatki ${kb(z.parts.notes)} KB)`); }

/* ⚙️ 🛟 B2: łączenie ustawień – wygrywa nowsza zmiana, a bez dat (stare kopie) zostaje wartość z drugiej kopii */
{
  const {merge} = await import('../js/merge.js');
  const tel = {settings: {theme: 'dark', goalWeek: 7}, setTs: {theme: 2000}};
  const chm = {settings: {theme: 'light', goalWeek: 3}, setTs: {theme: 1000, goalWeek: 5000}};
  const m = merge(tel, chm);
  eq('nowszy motyw z telefonu zostaje', m.settings.theme, 'dark');
  eq('nowszy cel z chmury zostaje', m.settings.goalWeek, 3);
  eq('daty zmian idą dalej', [m.setTs.theme, m.setTs.goalWeek], [2000, 5000]);
  const stare = merge({settings: {theme: 'dark'}}, {settings: {theme: 'light'}});
  eq('bez dat – jak dawniej, wartość z drugiej kopii', stare.settings.theme, 'light');
  const kopia = merge({settings: {theme: 'dark'}, setTs: {theme: 9000}}, {settings: {theme: 'light'}, setTs: {theme: 100}});
  eq('przywrócenie starej kopii nie cofa ustawień', kopia.settings.theme, 'dark');
}
/* 🛟 B1: dopóki nie odezwą się wszystkie dokumenty części, nie wolno składać całości – inaczej na moment znikają
   fiszki, zakreślenia i notatki (a zapis w tej chwili wysyłałby do chmury pustkę). Tu sprawdzamy sam warunek. */
{
  const {PARTS} = await import('../js/parts.js');
  const nazwy = Object.keys(PARTS);
  const komplet = w => !nazwy.some(n => !w.has(n));
  eq('same fiszki to za mało', komplet(new Set(['cards'])), false);
  eq('komplet części', komplet(new Set(nazwy)), true);
  eq('pozycje czytania poza dokumentem głównym', BIG.includes('pos') && BIG.includes('revLog'), true);
}

/* 🟢 pomysł 10: „przeczytane” to nie to samo co „umiem”. Przykłady policzone ręcznie. */
{
  const {known, knownCount, KNOWN_IV} = await import('../js/progress.js');
  const art = id => ({id, domain: 'chirurgia', date: '2026-12-01'});
  const baza = (quiz, cards) => ({read: {a1: {at: '2026-12-01'}}, quiz, cards});
  eq('nieprzeczytany nigdy nie jest „umiem”', known({read: {}, quiz: {a1: {last: 5, total: 5}}, cards: {}}, 'a1'), false);
  eq('sam fakt przeczytania to za mało', known(baza({}, {}), 'a1'), false);
  eq('quiz 3/5 to za mało', known(baza({a1: {last: 3, total: 5}}, {}), 'a1'), false);
  eq('quiz 4/5 wystarczy', known(baza({a1: {last: 4, total: 5}}, {}), 'a1'), true);
  eq('świeża fiszka psuje „umiem”', known(baza({a1: {last: 5, total: 5}}, {'a1#0': {iv: 3}}), 'a1'), false);
  eq('fiszki po 21 dniach są w porządku', known(baza({a1: {last: 5, total: 5}}, {'a1#0': {iv: KNOWN_IV}, 'a1#1': {iv: 60}}), 'a1'), true);
  eq('fiszka innego artykułu nie przeszkadza', known(baza({a1: {last: 5, total: 5}}, {'a2#0': {iv: 1}}), 'a1'), true);
  eq('liczymy tylko opanowane', knownCount(baza({a1: {last: 5, total: 5}}, {}), [art('a1'), art('a2')]), 1);
}

/* 📅 pomysł 39: oś czasu – przeczytane z podziałem na tygodnie. Poniedziałek 2026-12-28. */
{
  const {timeline} = await import('../js/progress.js');
  const S = {read: {a1: {at: '2026-12-29'}, a2: {at: '2026-12-31'}, a3: {at: '2026-12-22'}}};
  const L = [{id: 'a1', domain: 'chirurgia', title: 'A'}, {id: 'a2', domain: 'poz', title: 'B'}, {id: 'a3', domain: 'poz', title: 'C'}];
  const t = timeline(S, L, '2026-12-28', 2);
  eq('dwa tygodnie', t.length, 2);
  eq('poprzedni tydzień: jeden artykuł', t[0].items.length, 1);
  eq('bieżący tydzień: dwa artykuły', t[1].items.length, 2);
  eq('w tygodniu po kolei', t[1].items.map(x => x.id).join(','), 'a1,a2');
  eq('artykuł spoza spisu wypada', timeline({read: {zz: {at: '2026-12-29'}}}, L, '2026-12-28', 1)[0].items.length, 0);
}

/* 🗺️ pomysł 5: mapa pokrycia LEK. Suma pytań musi się zgadzać z rozporządzeniem (200). */
{
  const {LEK, PYTAN, coverage} = await import('../js/lekmap.js');
  eq('razem 200 pytań', PYTAN, 200);
  eq('dziesięć działów egzaminu', LEK.length, 10);
  const L = [{id: 'c1', domain: 'chirurgia'}, {id: 'c2', domain: 'chirurgia'}, {id: 'p1', domain: 'pediatria'}];
  const czyt = new Set(['c1', 'c2', 'p1']), umiem = new Set(['c1']);
  const cov = coverage(L, id => czyt.has(id), id => umiem.has(id));
  const chir = cov.find(c => c.id === 'chir'), ped = cov.find(c => c.id === 'ped'), psych = cov.find(c => c.id === 'psych');
  eq('chirurgia: 2 artykuły', chir.n, 2);
  eq('chirurgia: połowa opanowana', chir.pct, 50);
  eq('chirurgia: połowa z 27 pytań', Math.round(chir.pkt), 14);
  eq('pediatria: nic nie umiem', ped.pct, 0);
  eq('psychiatria bez artykułów nie dzieli przez zero', psych.pct, 0);
  eq('dziedzina w dwóch działach nie psuje liczenia', cov.find(c => c.id === 'wew').n, 0);
}

if (bad) { console.log(`❌ ${bad} błędów w logice`); process.exit(1); }
console.log('✅ Logika: seria dni, dzień ochronny, przerwa, cele, odznaki, fiszki, plan dnia.');
