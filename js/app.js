// Dawka Wiedzy – screens and navigation (hash router): #/ Dziś, #/a/<id> article, #/archiwum, #/dzialy, #/dodatkowe, #/postepy, #/ustawienia.
import {$, $$, esc, rich, today, hourNow, plDate, monday, weekday, addDays, DAYS_SHORT, plural} from './util.js';
import {DOMAINS, domain, kind} from './domains.js';
import * as store from './store.js';
import {list, article, plan, warm, weekMarks, study, packs, searchIndex, setPrivate, needsLogin, privList} from './articles.js';
import {quizCard, order, L} from './quiz.js';
import {streak, goals, counters, BADGES, earned, weekStats, lastWeeks, fieldScores, fieldTrend, known, knownCount, timeline,
  KNOWN_IV, KNOWN_PCT} from './progress.js';
import {LEK, PYTAN, coverage} from './lekmap.js';
import {NEWS, LATEST, freshFor} from './news.js';
import {GLOSS, annotate, glossKey} from './glossary.js';
import {applyMarks, clearMarks, recolor, selectedIn, COLORS, colorName} from './marks.js';
import {todayKeys, parse, STEPS, next as revNext} from './review.js';
import * as pl from './player.js';

const app = $('#app');
let cloud = null; /* js/cloud.js once loaded (Firebase); null = this phone only */
let view = 'home';
const VERSION = 'v13';

/* ---------- look (theme, text size, font) ---------- */
/* 🌙 „Auto” follows the phone (dark at night when the phone switches) */
const DARK = matchMedia('(prefers-color-scheme: dark)');
DARK.addEventListener?.('change', () => applyLook());
function applyLook() {
  const s = store.settings(), b = document.body;
  /* 🌑 „Czarny” to ciemny motyw z czarnym tłem – dzięki temu 27 reguł pisanych dla [data-theme=dark] działa dalej */
  b.dataset.theme = s.theme === 'auto' ? (DARK.matches ? 'dark' : 'light') : s.theme === 'oled' ? 'dark' : s.theme;
  b.toggleAttribute('data-oled', s.theme === 'oled'); b.dataset.size = String(s.size); b.dataset.font = s.font;
  b.classList.toggle('noen', !s.showEn);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = getComputedStyle(b).getPropertyValue('--head').trim() || '#e6f4f1';
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600);
}

/* bottom sheet with any content; returns the element */
function sheet(html) {
  const sh = $('#sheet'); sh.innerHTML = html; sh.hidden = false; $('#toast').hidden = true; // dymek nie zasłania przycisków okienka
  $$('[data-close]', sh).forEach(b => b.addEventListener('click', () => { sh.hidden = true; }));
  return sh;
}
/* 🛟 B9c: gdy skrót siedzi w środku zakreślenia, dotknięcie zawsze otwierało słowniczek i menu zakreślenia było nie do wywołania.
   Teraz słowniczek dostaje dodatkowy przycisk, który prowadzi do tego menu. */
function glossSheet(term, dict, onHl = null) {
  const k = glossKey(term, {...GLOSS, ...dict}); /* „Płat przesunięty” na początku zdania to to samo hasło co „płat przesunięty” */
  sheet(`<h3>📖 ${esc(term)}</h3><p class="glx">${esc(dict[k] || GLOSS[k] || '')}</p>`
    + '<p class="mini"><a href="#/slowniczek">Cały słowniczek ›</a></p>'
    + (onHl ? '<button class="btn soft" id="glHl">🖍️ To zakreślenie…</button>' : '')
    + '<button class="btn soft" data-close>Zamknij</button>');
  if (onHl) $('#glHl')?.addEventListener('click', () => { $('#sheet').hidden = true; onHl(); });
}

function header({title = 'Dawka Wiedzy', sub = '', back = false, aa = false} = {}) {
  $('#ttl').textContent = title; $('#sub').textContent = sub;
  $('#back').hidden = !back; $('#aa').hidden = !aa;
}
function tab(name) {
  $$('.tabs a').forEach(a => { if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

const chips = (a, extra = '') => {
  const k = kind(a.kind), d = domain(a.domain);
  return `<div class="chips"><span class="chip ${k.cls}">${k.icon} ${esc(k.name)}</span>`
    + `<span class="chip dom" style="--h:${d.hue}">${d.icon} ${esc(d.name)}</span><span class="chip">⏱️ ${a.minutes} min</span>`
    + (a.lek ? '<span class="chip lek">🎯 Pod LEK</span>' : '')
    + (a.long ? '<span class="chip long">⏳ Dłuższa lektura</span>' : '') + (a.extra ? '<span class="chip">📚 Dodatkowe</span>' : '')
    + (a.wish ? '<span class="chip wish">💡 Na Twoje życzenie</span>' : '') /* automat wpisał w artykule życzenie, które realizuje */
    + (a.stale ? '<span class="chip stale">⚠️ Coś się zmieniło</span>' : '')
    + (a.priv ? '<span class="chip">🔒 Prywatny – tylko w Twojej chmurze</span>' : '')
    + (LEVELS[a.level] ? `<span class="chip lvl">${LEVELS[a.level]}</span>` : '')
    + (known(store.data(), a.id) ? '<span class="chip ok">🟢 Umiem</span>' : '') + extra + '</div>';
};
/* 🎚️ pomysł 6: poziom trudności – automat dobiera kolejne prace także po nim, nie tylko po Twoich ocenach */
const LEVELS = {podstawowy: '🟢 Podstawowy', sredni: '🟡 Średni', zaawansowany: '🔴 Zaawansowany'};
const rowOf = a => {
  const r = store.isRead(a.id), d = domain(a.domain);
  return `<a class="row" href="#/a/${encodeURIComponent(a.id)}"><span class="ic" style="--h:${d.hue}">${d.icon}</span><span class="tx"><b>${esc(a.title)}</b>`
    + `<small>${a.priv ? '🔒 ' : ''}${esc(kind(a.kind).name)} · ${esc(d.name)} · ${a.minutes} min · ${a.extra ? '📚 dodatkowe' : esc(plDate(a.date, {day: 'numeric', month: 'short'}))}</small></span>`
    + `<span class="st${r ? ' ok' : ''}">${store.isFav(a.id) ? '⭐ ' : ''}${store.noteOf(a.id) ? '📝 ' : ''}${r ? '✓' : '›'}</span></a>`;
};

/* 🏅 new badges → a toast (after reading, a quiz, reviews) */
async function checkBadges() {
  try {
    const nw = store.addBadges(earned(counters(store.data(), await list())));
    if (nw.length) { const b = BADGES.find(x => x.id === nw[nw.length - 1]);
      setTimeout(() => toast(`🏅 Nowa odznaka: ${b.icon} ${b.name}!`), 900); }
  } catch (e) { /* the list could not load – next time */ }
}
const weekQs = (all, d, day) => {
  const mon = monday(day), ids = Object.entries(d.read).filter(([, r]) => r.at >= mon && r.at <= day).map(([id]) => id);
  return {mon, arts: all.filter(a => ids.includes(a.id))};
};

function greeting() {
  const h = hourNow(), n = store.settings().name.trim();
  const g = h < 5 ? 'Dobrej nocy' : h < 11 ? 'Dzień dobry' : h < 18 ? 'Cześć' : 'Dobry wieczór';
  return n ? `${g}, ${esc(n)}!` : `${g}!`;
}

/* ---------- Dziś ---------- */
async function viewHome() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({sub: plDate(today())}); tab('home');
  const all = await list(), day = today(), d = store.data();
  const p = plan(all, d.read, day, !!d.settings.pause);
  /* 📶 zapas offline: artykuł dnia, zaległe i ±3 dni planu. 🛟 B3: bez artykułów dodatkowych 📚 (są poza planem dnia)
     i w węższym oknie – wcześniej leciało tu ok. 2,5 MB przy każdym uruchomieniu aplikacji, w tym 23 artykuły z pakietów. */
  warm([...new Set([p.main, ...p.backlog].filter(Boolean).map(a => a.id)
    .concat(all.filter(a => !a.extra && a.date >= addDays(day, -3) && a.date <= addDays(day, 3)).map(a => a.id)))]);
  const wk = weekMarks(d, monday(day));
  const readWeek = wk.filter(x => x.on).length, revWeek = wk.filter(x => x.rev).length;
  let main = '';
  if (p.main) {
    const a = p.main, done = store.isRead(a.id), pos = store.posOf(a.id);
    const lbl = done ? 'Przeczytane ✓ – otwórz ponownie'
      : pos >= 0.98 ? 'Otwórz – byłeś na końcu' /* „Czytaj dalej (100%)” nie miało sensu */
      : pos > 0.03 ? `Czytaj dalej (${Math.round(pos * 100)}%)` : 'Czytaj';
    main = `<section class="card today" style="--h:${domain(a.domain).hue}">${chips(a, done ? '<span class="chip ok">✓ Przeczytane</span>' : '')}`
      + `<div class="eyebrow">${p.pause ? '⏸️ Nadrabiasz – najstarszy nieprzeczytany' : p.dated ? '☀️ Artykuł dnia' : '📌 Na dziś proponuję'}</div>`
      + `<h2 class="atitle">${esc(a.title)}</h2><p class="otitle">${esc(a.titleOrig)}</p><div id="listen"></div>`
      + `<div class="why" data-k="why"><b class="lbl">Dlaczego warto</b>${rich(a.why || '')}</div>`
      + `<a class="btn${done ? ' done' : ''}" href="#/a/${encodeURIComponent(a.id)}">${lbl}</a></section>`;
  } else if (weekday(day) === 0 && d.settings.sundayQuiz) { main = ''; }
  else if (!p.next && !all.some(a => a.date > day)) {
    /* 🆘 pomysł 47: nie ma artykułu na dziś ani nic nie czeka na kolejne dni – automat się nie odezwał.
       Zamiast „wszystko przeczytane” dajemy co robić: powtórki, Tryb LEK i losowy starszy artykuł do odświeżenia. */
    const due = todayKeys(d).keys.length;
    const stare = all.filter(a => store.isRead(a.id) && a.date <= addDays(day, -30));
    const los = stare.length ? stare[Math.floor(Math.random() * stare.length)] : null;
    main = '<section class="card today" style="--h:200"><div class="eyebrow">🆘 Brak nowego artykułu</div>'
      + '<h2 class="atitle">Automat nie dostarczył artykułu na dziś</h2>'
      + '<p>Nowe prace przygotowuje robot raz w tygodniu (czwartek nad ranem). Jeśli zabrakło ich na kilka dni, '
      + 'napisz o tym w rozmowie z Claude – a tymczasem seria dni jest do uratowania:</p>'
      + `<a class="btn" href="#/powtorki">🔁 Powtórki${due ? ` (${due})` : ''}</a>`
      + '<div class="two"><a class="btn soft" href="#/lek">🎯 Tryb LEK</a><a class="btn soft" href="#/szybko">⚡ Szybka powtórka</a></div>'
      + (los ? `<p class="mini" style="margin:10px 0 0">Albo odśwież coś starszego: <a href="#/a/${encodeURIComponent(los.id)}">`
        + `${esc(los.title)}</a>.</p>` : '') + '</section>';
  } else {
    main = `<section class="card empty"><div class="big">🌿</div><p><b>Na dziś wszystko przeczytane.</b></p>`
      + `<p>${p.next ? `Kolejny artykuł: ${esc(plDate(p.next.date))}.` : 'Nowe artykuły przygotuje cotygodniowy automat (etap 4).'}</p></section>`;
  }
  /* 📣 pomysł 46: aplikacja aktualizuje się sama w tle – bez tego nowe rzeczy pojawiałyby się bez słowa */
  const nowe = freshFor(d.settings.seenNews || 0);
  const news = nowe.length ? '<section class="card newscard"><h2 class="ch">📣 Co nowego w aplikacji</h2>'
    + nowe.map(x => `<div class="eyebrow">${esc(x.title)}</div><ul>${x.items.map(i => `<li>${i}</li>`).join('')}</ul>`).join('')
    + '<button class="btn soft" id="newsOk">Dzięki, wiem</button></section>' : '';
  const back = p.backlog.length ? `<div class="h2">${p.pause ? 'Kolejne do nadrobienia' : 'Zaległe'}</div><section class="card">${p.backlog.map(rowOf).join('')}`
    + (p.more ? `<p class="mini">…i ${p.more} ${p.pause ? plural(p.more, 'kolejny', 'kolejne', 'kolejnych') : plural(p.more, 'starszy', 'starsze', 'starszych')}`
      + ` – wszystkie w zakładce <a href="#/dzialy">🗃️ Działy</a>, bez presji.</p>` : '') + '</section>' : '';
  /* ⏸️ the break for catching up: a banner while on; a gentle offer when the backlog grows */
  const pause = p.pause ? `<section class="card pausecard"><div><b>⏸️ Przerwa na nadrabianie</b><small>Do nadrobienia: ${p.left} · `
    + `nowe artykuły nie przybywają, seria dni jest bezpieczna</small></div><button class="btn soft" data-pause="0">Zakończ</button></section>`
    : p.left >= 4 ? `<section class="card pausecard"><div><b>Sporo zaległości (${p.left})?</b><small>Włącz przerwę – nadrobisz po kolei, `
    + `bez nowych artykułów i bez utraty serii.</small></div><button class="btn soft" data-pause="1">⏸️ Przerwa</button></section>` : '';
  const week = `<div class="h2">Ten tydzień</div><section class="card"><div class="week">`
    + wk.map(x => `<div>${DAYS_SHORT[new Date(x.d + 'T12:00:00Z').getUTCDay()]}<i class="${x.on ? 'on' : x.rev ? 'rev' : ''}${x.d === day ? ' now' : ''}"`
      + ` title="${x.on ? 'Przeczytany artykuł' : x.rev ? 'Powtórki lub quiz tygodnia' : ''}">${x.on ? '✓' : x.rev ? '🂠' : ''}</i></div>`).join('')
    + `</div><p class="mini" style="margin:10px 0 0;text-align:center">${readWeek || revWeek
      ? [readWeek ? `${readWeek} ${plural(readWeek, 'dzień', 'dni', 'dni')} z lekturą` : '',
        revWeek ? `${revWeek} ${plural(revWeek, 'dzień', 'dni', 'dni')} z samymi powtórkami` : ''].filter(Boolean).join(' i ') + '. Tak trzymaj!'
      : 'Zacznij tydzień od jednego artykułu – reszta pójdzie łatwiej.'}</p></section>`;
  const st = streak(d, day), gl = goals(d, day);
  const tk = todayKeys(d, day), due = tk.keys.length, anyCards = Object.keys(d.cards).length, wait = tk.waiting - due;
  const rev = due ? `<section class="card revcard"><div><b>🔁 Powtórki na dziś</b><small>${due} ${plural(due, 'fiszka', 'fiszki', 'fiszek')} · ok. `
    + `${Math.max(1, Math.round(due / 2))} min${wait > 0 ? ` · ${wait} poczeka na kolejne dni (limit w ⚙️)` : ''}</small></div>`
    + `<a class="btn" href="#/powtorki">Powtórz</a></section>`
    : anyCards ? '<p class="mini center">🔁 Powtórki na dziś zrobione ✓</p>' : '';
  let sunday = '';
  if (weekday(day) === 0 && d.settings.sundayQuiz) {
    const w = weekQs(all, d, day), wq = d.weekQuiz[w.mon];
    sunday = `<section class="card sunq"><div class="eyebrow">📆 Niedziela</div><h2 class="atitle">Quiz z tygodnia</h2>`
      + (w.arts.length ? `<p>Pytania z ${w.arts.length} ${plural(w.arts.length, 'artykułu', 'artykułów', 'artykułów')} przeczytanych w tym tygodniu.`
        + `${wq ? ` Twój wynik: <b>${wq.best}/${wq.total}</b>.` : ''}</p><a class="btn" href="#/quiz-tygodnia">${wq ? '↻ Jeszcze raz' : 'Rozwiąż quiz'}</a>`
        : '<p>W tym tygodniu nie było jeszcze przeczytanych artykułów – nadrób zaległy, a w przyszłą niedzielę będzie quiz 🙂</p>')
      + '<a class="btn soft" href="#/tydzien">📊 Podsumowanie tygodnia</a></section>';
  }
  const login = cloud?.cloudProblem()
    ? `<a class="card cloudtip warn" href="#/ustawienia">🚨 <span><b>${cloud.cloudProblem() === 'save' ? 'Zmiany nie docierają do chmury'
      : 'Nie można odczytać chmury'}</b> – wszystko jest bezpieczne na tym telefonie, ale kopia w chmurze się nie odświeża.</span> ›</a>`
    : cloud?.isReady() && !cloud.currentUser()
    ? '<a class="card cloudtip" href="#/ustawienia">☁️ <span><b>Zaloguj się</b>, żeby postępy, notatki i quizy były bezpieczne w chmurze.</span> ›</a>' : '';
  if (gone()) return;
  app.innerHTML = `<section class="hello"><h1>${greeting()}</h1><p>Twoja dawka wiedzy na dziś 💊</p>`
    + `<div class="pills"><span class="pill fire${st.n ? '' : ' off'}">🔥 ${st.n} ${plural(st.n, 'dzień', 'dni', 'dni')} z rzędu</span>`
    + `<span class="pill">🎯 ${gl.week.done}/${gl.week.goal} w tygodniu</span></div></section>`
    + `${news}${login}${pause}${sunday}${main}${rev}${back}<div id="qbox"></div>${week}`
    + '<div class="qlinks"><a class="btn soft" href="#/lek">🎯 Tryb LEK</a><a class="btn soft" href="#/szybko">⚡ Szybka powtórka</a></div>';
  wirePause(viewHome);
  /* 📣 „Co nowego” znika po potwierdzeniu i nie wraca aż do następnej aktualizacji */
  $('#newsOk')?.addEventListener('click', () => { store.setSetting('seenNews', LATEST); viewHome(); });
  /* 🎧 przycisk „Posłuchaj” wprost z ekranu Dziś – pełny artykuł (fiszki, rozdziały), bo plan dnia ma tylko wpis ze spisu */
  if (p.main) article(p.main.id).then(full => { if (view === '/') listenCard(full); }).catch(() => {});
  /* 🎧 „Posłuchaj zaległych” – pojawia się, gdy nagranie ma co najmniej dwa nieprzeczytane artykuły z planu */
  queueCard([p.main, ...p.backlog].filter(Boolean).map(a => a.id));
}
async function queueCard(ids) {
  const box = $('#qbox'); if (!box || !ids.length) return;
  const man = await pl.manifest().catch(() => null);
  const have = ids.filter(id => man?.items?.[id]?.url);
  if (view !== '/' || have.length < 2 || !$('#qbox')) return;
  const min = Math.round(have.reduce((s, id) => s + (man.items[id].dur || 0), 0) / 60);
  $('#qbox').innerHTML = `<section class="card qcard"><div><b>🎧 Posłuchaj po kolei</b>`
    + `<small>${have.length} ${have.length < 5 ? 'artykuły' : 'artykułów'} z planu · razem ok. ${min} min – gra też przy zgaszonym ekranie</small></div>`
    + '<button class="btn soft" id="qPlay">▶ Włącz</button></section>';
  $('#qPlay').addEventListener('click', () => playQueue(have));
}

/* ---------- Artykuł ---------- */
/* ⤢ tabela na pełnym ekranie: kopia tabeli na całą szerokość, przewijana w obie strony (na telefonie i tak trzeba przewijać w poziomie) */
function tableFull(tw) {
  let ov = $('#tfull');
  if (!ov) { ov = document.createElement('div'); ov.id = 'tfull'; ov.className = 'tfull'; ov.hidden = true; document.body.append(ov); }
  const cap = tw.querySelector('caption')?.textContent || 'Tabela';
  ov.innerHTML = `<div class="tfbar"><b>${esc(cap)}</b><button data-tf="x" aria-label="Zamknij tabelę">✕</button></div><div class="tfbody prose"></div>`;
  const copy = tw.querySelector('table').cloneNode(true);
  copy.querySelectorAll('mark.hl, .gl').forEach(el => el.replaceWith(...el.childNodes)); /* w kopii nie zakreślamy – oryginał zostaje nietknięty */
  copy.querySelector('caption')?.remove();
  $('.tfbody', ov).append(copy);
  ov.hidden = false; document.body.classList.add('noscroll');
  $('[data-tf]', ov).addEventListener('click', closeTable);
}
function closeTable() { const ov = $('#tfull'); if (ov) ov.hidden = true; document.body.classList.remove('noscroll'); }
/* 🖼️ rycina na pełnym ekranie – przy zdjęciu klinicznym szczegół bywa ważniejszy niż cały obraz */
function figFull(fig) {
  let ov = $('#tfull');
  if (!ov) { ov = document.createElement('div'); ov.id = 'tfull'; ov.className = 'tfull'; ov.hidden = true; document.body.append(ov); }
  const cap = fig.querySelector('figcaption')?.textContent || 'Rycina';
  ov.innerHTML = `<div class="tfbar"><b>${esc(cap)}</b><button data-tf="x" aria-label="Zamknij rycinę">✕</button></div><div class="tfbody figfull"></div>`;
  const copy = fig.querySelector('img, .figsvg').cloneNode(true);
  if (copy.tagName === 'IMG') copy.loading = 'eager';
  $('.tfbody', ov).append(copy);
  ov.hidden = false; document.body.classList.add('noscroll');
  $('[data-tf]', ov).addEventListener('click', closeTable);
}

/* 🎯 tryb skupienia: na ekranie zostaje sam tekst i pasek „następny rozdział” */
function focusMode(on) {
  document.body.classList.toggle('focus', on);
  let fb = $('#focusbar');
  if (on) {
    if (!fb) { fb = document.createElement('div'); fb.id = 'focusbar'; fb.className = 'focusbar'; document.body.append(fb); }
    fb.innerHTML = '<button data-f="out">✕ Wyjdź</button><button data-f="next" class="main">Następny rozdział ›</button>';
    fb.hidden = false;
    fb.onclick = e => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      if (b.dataset.f === 'out') { focusMode(false); return; }
      /* następny tytuł rozdziału poniżej górnej krawędzi; na końcu – koniec tekstu */
      const heads = [...document.querySelectorAll('#prose h2')].filter(h => h.getBoundingClientRect().top > 80);
      if (heads.length) heads[0].scrollIntoView({behavior: 'smooth', block: 'start'});
      else { scrollTo({top: document.documentElement.scrollHeight, behavior: 'smooth'}); toast('To już ostatni rozdział'); }
    };
    toast('🎯 Tryb skupienia – sam tekst');
  } else if (fb) { fb.hidden = true; }
}

function blockHtml(b, i) {
  const en = b.en && (Array.isArray(b.en) ? b.en.length : true);
  const enBtn = en ? `<button class="enb" data-en="${i}" aria-pressed="false" aria-label="Pokaż oryginał akapitu">EN</button>` : '';
  const enBox = txt => `<div class="en" id="en${i}" hidden>${txt}</div>`;
  switch (b.t) {
    case 'h': return `<h2 id="s${i}" data-k="${i}">${rich(b.pl)}${enBtn}</h2>${en ? enBox(rich(b.en)) : ''}`;
    case 'h3': return `<h3 data-k="${i}">${rich(b.pl)}${enBtn}</h3>${en ? enBox(rich(b.en)) : ''}`;
    case 'p': return `<p data-k="${i}">${rich(b.pl)}${enBtn}</p>${en ? enBox(rich(b.en)) : ''}`;
    case 'ul': case 'ol': {
      const items = b.pl.map(x => `<li>${rich(x)}</li>`).join('');
      return `<${b.t} data-k="${i}">${items}</${b.t}>${en ? `<p style="margin:-.3em 0 .4em;text-align:right">${enBtn}</p>`
        + enBox(`<${b.t}>${b.en.map(x => `<li>${rich(x)}</li>`).join('')}</${b.t}>`) : ''}`;
    }
    case 'more': {
      const inner = (b.blocks || []).map((x, j) => blockHtml(x, `${i}_${j}`)).join('');
      const sum = String(b.sum || '').split(/\n\n+/).map(x => `<p>${rich(x)}</p>`).join('');
      return `<section class="more" id="s${i}"><h2 data-k="${i}">${rich(b.title)}</h2><div class="msum"><b class="lbl">W skrócie</b>${sum}</div>`
        + `<button class="mbtn" data-more="${i}" aria-expanded="false">📖 Cały rozdział po polsku${b.min ? ` · ${b.min} min` : ''}</button>`
        + `<div class="mfull" id="mf${i}" hidden>${inner}<button class="mbtn" data-less="${i}">▲ Zwiń rozdział</button></div></section>`;
    }
    /* 🖼️ pomysł 1: rycina albo zdjęcie kliniczne. `src` = plik w articles/img/<id>/ (WebP, ładowany dopiero przy przewinięciu),
       `svg` = schemat narysowany od zera (działa offline i w ciemnym motywie). `alt` jest obowiązkowy – czyta go czytnik ekranu
       i lektor. `credit` mówi, czyja to rycina i na jakiej licencji; przy zdjęciu z pracy „ND” nie wolno go przerabiać. */
    case 'figure': {
      const body = b.svg ? `<div class="figsvg">${b.svg}</div>`
        /* pliki rycin leżą w articles/img/<id>/… – `src` w artykule jest względem articles/, jak sam plik artykułu */
        : `<img src="articles/${esc(b.src)}" alt="${esc(b.alt || '')}" loading="lazy" decoding="async"${b.w ? ` width="${+b.w}"` : ''}${b.h ? ` height="${+b.h}"` : ''}>`;
      return `<figure class="fig" data-k="${i}"><button class="figx" data-fig="${i}" aria-label="Powiększ rycinę">⤢</button>${body}`
        + `<figcaption>${b.cap ? rich(b.cap) : esc(b.alt || '')}${b.credit ? `<small>${rich(b.credit)}</small>` : ''}</figcaption></figure>`;
    }
    /* 🪜 pomysł 2: „krok po kroku” – do odhaczania przy zabiegu. Odhaczenia żyją tylko w tej sesji (sessionStorage),
       nie idą do chmury: to notatka na teraz, a nie postęp nauki. */
    case 'steps': {
      const items = (b.items || []).map((x, j) => `<li><label><input type="checkbox" data-step="${i}_${j}">`
        + `<span><b>${rich(x.s || '')}</b>${x.d ? `<small>${rich(x.d)}</small>` : ''}</span></label></li>`).join('');
      return `<section class="steps" data-k="${i}"><b class="lbl">🪜 ${b.title ? rich(b.title) : 'Krok po kroku'}</b><ol>${items}</ol>`
        + '<p class="mini">Odhaczenia znikają po zamknięciu aplikacji – to lista na teraz, nie postęp nauki.</p></section>';
    }
    case 'table': {
      const head = b.head ? `<thead><tr>${b.head.map(h => `<th>${rich(h)}</th>`).join('')}</tr></thead>` : '';
      const rows = b.rows.map(r => `<tr>${r.map(c => `<td>${rich(c)}</td>`).join('')}</tr>`).join('');
      /* przycisk ⤢ poza .tw – w środku uciekałby w bok razem z przewijaną tabelą */
      return `<div class="twbox"><button class="twx" data-tw="${i}" aria-label="Pokaż tabelę na pełnym ekranie">⤢ Pełny ekran</button>`
        + `<div class="tw" data-k="${i}"><table>${b.cap ? `<caption>${rich(b.cap)}</caption>` : ''}${head}<tbody>${rows}</tbody></table></div></div>`
        + (b.note ? `<p class="tnote">${rich(b.note)}</p>` : '');
    }
    default: return '';
  }
}
const listBox = (title, items, cls = '') => items?.length
  ? `<h3>${title}</h3><ul class="${cls}">${items.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : '';

/* 💬 rating: 👍/👎 and the level (goes to plan/ustawienia.json for the weekly automat) */
function rateHtml(id) {
  const r = store.rateOf(id), b = (k, v, l) => `<button data-rk="${k}" data-rv="${v}" aria-pressed="${r[k] === v}">${l}</button>`;
  return '<h2>💬 Jak Ci się czytało?</h2>'
    + `<div class="rrow"><span>Artykuł</span><div class="opts">${b('like', 1, '👍 Dobry')}${b('like', -1, '👎 Słaby')}</div></div>`
    + `<div class="rrow"><span>Poziom</span><div class="opts">${b('level', 'easy', 'Za łatwy')}${b('level', 'ok', 'W sam raz')}`
    + `${b('level', 'hard', 'Za trudny')}</div></div><p class="mini">Oceny pomagają automatowi dobierać kolejne artykuły.</p>`;
}
function wireRate(id) {
  $$('#rate [data-rk]').forEach(btn => btn.addEventListener('click', () => {
    const k = btn.dataset.rk, v = k === 'like' ? +btn.dataset.rv : btn.dataset.rv, cur = store.rateOf(id)[k];
    store.setRate(id, k, cur === v ? (k === 'like' ? 0 : '') : v);
    $('#rate').innerHTML = rateHtml(id); wireRate(id);
    if (cur !== v) toast('Dzięki za ocenę 🙂');
  }));
}
/* 🃏 own flash cards of this article */
function myCardsHtml(id) {
  const l = store.myCardsOf(id);
  return l.length ? `<h3>🃏 Moje fiszki (${l.length})</h3><ul class="mycards">${l.map(c => `<li><span><b>${esc(c.front)}</b>`
    + `<small>${esc(c.back)}</small></span><button data-del="${esc(c.k)}" aria-label="Usuń fiszkę">✕</button></li>`).join('')}</ul>` : '';
}
function wireMyCards(id) {
  $$('#myCards [data-del]').forEach(b => b.addEventListener('click', () => {
    store.removeMyCard(b.dataset.del); $('#myCards').innerHTML = myCardsHtml(id); wireMyCards(id); toast('Usunięto fiszkę');
  }));
}
function cardSheet(a, txt) {
  const sh = sheet(`<h3>🃏 Nowa fiszka</h3><label class="fl">Pytanie (przód)<textarea id="cfF" rows="2" `
    + `placeholder="np. Jaki próg RV/LV oznacza przeciążenie prawej komory?"></textarea></label>`
    + `<label class="fl">Odpowiedź (tył)<textarea id="cfB" rows="4">${esc(txt)}</textarea></label>`
    + '<div class="two"><button class="btn soft" data-close>Anuluj</button><button class="btn" id="cfS">Zapisz fiszkę</button></div>');
  $('#cfF', sh).focus();
  $('#cfS', sh).addEventListener('click', () => {
    const f = $('#cfF', sh).value.trim(), b = $('#cfB', sh).value.trim();
    if (!f || !b) { toast('Wpisz pytanie i odpowiedź'); return; }
    store.addMyCard(a.id, f, b); sh.hidden = true;
    $('#myCards').innerHTML = myCardsHtml(a.id); wireMyCards(a.id);
    toast('Fiszka dodana – wróci jutro w powtórkach 🔁');
  });
}
function toNotes(a, txt) {
  store.appendNote(a.id, `„${txt}”`); $('#note').value = store.noteOf(a.id); $('#noteSt').textContent = 'Dodano do notatek ✓';
  toast('Dodano do notatek 📝');
}
const hlName = c => colorName(c, store.settings().hlNames);
const dots = (cur = '') => COLORS.map(x => `<button class="dot" data-c="${x.c}" aria-pressed="${x.c === cur}">`
  + `<i data-c="${x.c}"></i>${esc(hlName(x.c))}</button>`).join('');
function highlight(a, txt, c = store.settings().hlLast || 'y') {
  const root = $('#app'), had = store.hlOf(a.id).some(x => x.t === txt);
  store.addHl(a.id, txt, c);
  if (had) recolor(root, txt, c); else applyMarks(root, [{t: txt, c}]);
  refreshHl(a);
}
/* „Moje zakreślenia” in the notes card, grouped by colour */
function hlListHtml(id) {
  const l = store.hlOf(id);
  if (!l.length) return '';
  return `<h3>🖍️ Moje zakreślenia (${l.length})</h3>` + COLORS.filter(x => l.some(h => h.c === x.c)).map(x =>
    `<div class="hlg" data-c="${x.c}"><b><i></i>${esc(hlName(x.c))}</b>${l.filter(h => h.c === x.c)
      .map(h => `<button class="hli" data-go="${esc(h.t)}">${esc(h.t)}</button>`).join('')}</div>`).join('')
    + '<p class="mini">Wszystkie zakreślenia ze wszystkich artykułów: <a href="#/zakreslenia">🖍️ Zakreślenia</a></p>';
}
function refreshHl(a) {
  const box = $('#hlList'); if (!box) return;
  box.innerHTML = hlListHtml(a.id);
  $$('[data-go]', box).forEach(b => b.addEventListener('click', () => {
    const m = [...$$('#prose mark.hl')].find(x => x.dataset.hl === b.dataset.go);
    if (m) { m.closest('.mfull')?.removeAttribute('hidden'); m.scrollIntoView({behavior: 'smooth', block: 'center'});
      m.classList.add('flash'); setTimeout(() => m.classList.remove('flash'), 1600); }
  }));
}
function markSheet(a, txt) {
  const cur = store.hlOf(a.id).find(x => x.t === txt)?.c || 'y';
  const sh = sheet(`<h3>🖍️ Zakreślony fragment</h3><blockquote class="q" data-c="${cur}">${esc(txt)}</blockquote>`
    + `<p class="mini" style="margin:0 0 4px">Kolor:</p><div class="dots">${dots(cur)}</div>`
    + '<div class="acts"><button class="btn soft" data-a="note">📝 Do notatek</button><button class="btn soft" data-a="card">🃏 Zrób fiszkę</button>'
    + '<button class="btn soft no" data-a="del">🗑️ Usuń zakreślenie</button></div><button class="btn soft" data-close>Zamknij</button>');
  $$('.dot', sh).forEach(b => b.addEventListener('click', () => {
    highlight(a, txt, b.dataset.c); sh.hidden = true; toast(`Kolor: ${hlName(b.dataset.c)}`);
  }));
  $$('[data-a]', sh).forEach(b => b.addEventListener('click', () => {
    sh.hidden = true;
    if (b.dataset.a === 'note') toNotes(a, txt);
    else if (b.dataset.a === 'card') cardSheet(a, txt);
    else { store.removeHl(a.id, txt); clearMarks($('#app'), txt); refreshHl(a); toast('Usunięto zakreślenie'); }
  }));
}
/* selecting text in the article shows a small bar: 🖍️ / 📝 / 🃏 */
function wireSelection(a, prose) {
  let hb = $('#hlbar');
  if (!hb) {
    hb = document.createElement('div'); hb.id = 'hlbar'; hb.className = 'hlbar'; hb.hidden = true;
    document.body.append(hb);
  }
  hb.innerHTML = `<div class="dots" role="toolbar" aria-label="Zakreśl kolorem">${dots()}</div>`
    + '<div class="hacts"><button data-h="note">📝 Do notatek</button><button data-h="card">🃏 Fiszka</button></div>';
  let pending = '', t = 0;
  const onSel = () => { clearTimeout(t); t = setTimeout(() => {
    const s = selectedIn(prose); if (s && s.length >= 3) { pending = s; hb.hidden = false; } else if (!hb.contains(document.activeElement)) hb.hidden = true;
  }, 250); };
  const act = e => {
    const b = e.target.closest('[data-h], .dot'); if (!b || !pending) return;
    e.preventDefault();
    const txt = pending; pending = ''; hb.hidden = true;
    highlight(a, txt, b.dataset.c || store.settings().hlLast || 'y'); getSelection()?.removeAllRanges();
    if (b.dataset.h === 'note') toNotes(a, txt);
    else if (b.dataset.h === 'card') cardSheet(a, txt);
    else toast(`🖍️ ${hlName(b.dataset.c)} – dotknij zakreślenia, żeby zmienić kolor lub zrobić fiszkę`);
  };
  const keep = e => e.preventDefault(); /* tapping the bar must not clear the selection first */
  document.addEventListener('selectionchange', onSel);
  hb.addEventListener('pointerdown', keep); hb.addEventListener('mousedown', keep); hb.addEventListener('click', act);
  return () => {
    document.removeEventListener('selectionchange', onSel); clearTimeout(t); hb.hidden = true;
    hb.removeEventListener('pointerdown', keep); hb.removeEventListener('mousedown', keep); hb.removeEventListener('click', act);
  };
}

let stopScroll = null;
async function viewArticle(id) {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: 'Artykuł', back: true, aa: true}); tab('');
  document.body.classList.add('reading');
  if (gone()) return;
  app.innerHTML = '<p class="mini">Ładowanie artykułu…</p>';
  let a;
  try { a = await article(id); } catch (e) {
    /* 🔒 treść prywatnego artykułu leży w chmurze właściciela, nie w repozytorium. Gdy nikt nie jest zalogowany, aplikacja nie wie nawet,
       że taki artykuł istnieje (i o to chodzi) – więc samo „nie ma pliku” przy wylogowanym koncie też znaczy „zaloguj się”. */
    const lock = needsLogin(id) || (!cloud?.currentUser() && /\b404\b/.test(e.message || ''));
    if (gone()) return;
    app.innerHTML = `<section class="card empty"><div class="big">${lock ? '🔒' : '📡'}</div><p>`
      + (lock ? 'Tego artykułu nie ma na tym telefonie. Jeśli to artykuł prywatny, jego treść jest tylko w Twojej chmurze – zaloguj się.'
        : 'Nie udało się wczytać artykułu. Sprawdź internet i spróbuj ponownie.')
      + '</p>' + (lock ? '<a class="btn" href="#/ustawienia">⚙️ Zaloguj się</a>' : '') + '</section>';
    return;
  }
  const d = domain(a.domain), done = store.isRead(a.id);
  header({title: d.icon + ' ' + d.name, sub: `${a.minutes} min · ${kind(a.kind).name}`, back: true, aa: true});
  const src = a.source || {};
  const links = [src.doi && `<a href="https://doi.org/${esc(src.doi)}" target="_blank" rel="noopener">DOI</a>`,
    src.pmcid && `<a href="https://pmc.ncbi.nlm.nih.gov/articles/${esc(src.pmcid)}/" target="_blank" rel="noopener">PMC (oryginał)</a>`,
    src.pmid && `<a href="https://pubmed.ncbi.nlm.nih.gov/${esc(src.pmid)}/" target="_blank" rel="noopener">PubMed</a>`,
    src.url && `<a href="${esc(src.url)}" target="_blank" rel="noopener">Dokument źródłowy</a>`].filter(Boolean).join(' · ');
  const notes = (a.readerNotes || []).length
    ? `<section class="note warn hlzone"><b class="h">🧐 Czytaj krytycznie</b><ul>${a.readerNotes.map(x => `<li>${rich(x)}</li>`).join('')}</ul></section>` : '';
  /* 💡 artykuł zrobiony na życzenie ma w sobie jego temat – skreślamy je wtedy z kolejki, żeby Mati nie musiał tego robić ręcznie */
  if (a.wish) store.delWish(store.wishClean(a.wish));
  /* ⚠️ raz na kwartał automat sprawdza, czy nie wyszły nowsze wytyczne – wtedy artykuł dostaje pole `stale` (pomysł 33) */
  const stale = a.stale ? `<section class="note stale hlzone"><b class="h">⚠️ Uwaga: coś się zmieniło od publikacji</b>`
    + `<p>${rich(a.stale.why || '')}</p><p class="mini">Sprawdzone ${esc(plDate(a.stale.at || a.date, {day: 'numeric', month: 'long', year: 'numeric'}))}.`
    + ' Tekst pracy zostaje bez zmian – poprawka jest tylko tutaj.</p></section>' : '';
  /* 🇵🇱 stała rubryka „Jak to wygląda w Polsce” – NFZ, refundacja, dostępność leku (pomysł 34) */
  /* 💊 pomysł 11: nazwy leków z pola `drugs` prowadzą do Rejestru Produktów Leczniczych (ChPL) – jednym dotknięciem
     z artykułu do oficjalnej charakterystyki, zamiast przepisywania nazwy do wyszukiwarki. */
  const rpl = n => `https://rejestrymedyczne.ezdrowie.gov.pl/rpl/search/public?nazwaProduktu=${encodeURIComponent(n)}`;
  const leki = (a.drugs || []).length
    ? `<p class="drugs">${a.drugs.map(n => `<a href="${esc(rpl(n))}" target="_blank" rel="noopener">💊 ${esc(n)}</a>`).join('')}`
      + '<small>Rejestr Produktów Leczniczych – oficjalna ChPL</small></p>' : '';
  const poland = (a.poland || []).length || leki
    ? `<section class="note pl hlzone"><b class="h">🇵🇱 Jak to wygląda w Polsce</b>`
      + ((a.poland || []).length ? `<ul>${a.poland.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : '') + leki + '</section>' : '';
  const hasMore = a.blocks.some(b => b.t === 'more');
  const orig = src.pmcid ? `https://pmc.ncbi.nlm.nih.gov/articles/${src.pmcid}/` : src.doi ? `https://doi.org/${src.doi}` : '';
  const origBtn = orig ? `<a class="btn soft orig" href="${esc(orig)}" target="_blank" rel="noopener">🔗 Oryginał po angielsku${src.pmcid ? ' (PMC)' : ''}</a>`
    : src.url ? `<a class="btn soft orig" href="${esc(src.url)}" target="_blank" rel="noopener">📄 Dokument źródłowy (PDF)</a>` : '';
  const scope = a.scope && (!a.scope.full || hasMore) ? `<section class="note info"><b class="h">${a.scope.full ? '📖 Pełne tłumaczenie' : '✂️ Skrót artykułu'}</b>`
    + `${rich(a.scope.text)}${hasMore ? `<p class="mini" style="margin:6px 0 0">Rozdziały oznaczone „W skrócie” to skondensowane omówienie – `
      + `przycisk „📖 Cały rozdział” pokazuje pełne tłumaczenie. Cała praca: ok. ${a.minutesFull || a.minutes} min.</p>` : ''}</section>` : '';
  const fav = store.isFav(a.id);
  /* 📑 table of contents (3+ chapters): jump to a chapter, the summary or the quiz */
  const heads = a.blocks.map((b, i) => [b, i]).filter(([b]) => b.t === 'h' || b.t === 'more');
  const toc = heads.length >= 3 ? `<details class="card toc"><summary>📑 Spis treści · ${heads.length} `
    + `${plural(heads.length, 'rozdział', 'rozdziały', 'rozdziałów')}</summary><ol>${heads.map(([b, i]) => `<li><button data-to="s${i}">`
      + `${rich(b.t === 'more' ? b.title : b.pl)}${b.t === 'more' ? ' <small>· w skrócie</small>' : ''}</button></li>`).join('')}</ol>`
    + `<p class="tocx"><button data-to="sumCard">📌 Podsumowanie</button>${store.settings().quiz ? '<button data-to="quiz">🧩 Quiz</button>' : ''}`
    + '<button data-to="noteCard">📝 Notatki</button></p></details>' : '';
  /* 🔗 pomysł 4: „Przeczytaj też” – artykuły, które mocno się zazębiają (ropień okołoodbytniczy ↔ Fournier ↔ zakażenia martwicze) */
  const spis = await list().catch(() => []);
  const bliskie = (a.related || []).map(id => spis.find(x => x.id === id)).filter(x => x && x.date <= today());
  const rel = bliskie.length ? `<section class="card"><h2 class="ch">🔗 Przeczytaj też</h2>${bliskie.map(rowOf).join('')}</section>` : '';
  if (gone()) return;
  app.innerHTML = `<section class="card art-head" style="--h:${d.hue}">`
    + `<button class="favb" id="favBtn" aria-pressed="${fav}" aria-label="Ulubione">${fav ? '★' : '☆'}</button>`
    + `<button class="focb" id="focBtn" aria-label="Tryb skupienia – sam tekst">🎯</button>${chips(a)}<h1 class="atitle" data-k="top">${esc(a.title)}</h1><p class="otitle">${esc(a.titleOrig)}</p><div id="listen"></div>`
    + `<div class="why hlzone"><b class="lbl">Dlaczego warto</b>${rich(a.why)}</div>`
    + `<div class="meta">${esc(src.authors || '')}<br><i>${esc(src.journal || '')}</i> ${esc(String(src.year || ''))}<br>${links}</div></section>`
    + stale + scope + notes + poland + toc
    /* 🧰 narzędzia artykułu: ściąga na dyżur (9), wszystkie oryginały naraz (26), same tabele (27) */
    + '<p class="tools">' + '<button id="duty">🩺 Na dyżur</button>'
    + (a.blocks.some(b => b.t === 'table') ? '<button id="onlyTab">📊 Same tabele</button>' : '')
    + (a.blocks.some(b => b.en && (Array.isArray(b.en) ? b.en.length : true)) ? '<button id="allEn" aria-pressed="false">🇬🇧 Wszystkie oryginały</button>' : '')
    + '</p>'
    + `<article class="prose hlzone" id="prose">${a.blocks.map(blockHtml).join('')}</article>`
    + `<section class="card sum hlzone" id="sumCard" data-k="sum"><h2>📌 Podsumowanie</h2>${listBox('🎯 Najważniejsze wnioski', a.keyPoints)}`
    + listBox('🩺 Co to zmienia w praktyce', a.practice) + listBox('⚠️ Bezpieczeństwo', a.safety) + '</section>'
    + `<button class="btn${done ? ' done' : ''}" id="readBtn">${done ? '✓ Przeczytane – cofnij oznaczenie' : '✓ Oznacz jako przeczytane'}</button>`
    + (store.settings().quiz ? '<section class="card quiz" id="quiz"></section>' : '')
    + `<section class="card rate" id="rate">${rateHtml(a.id)}</section>`
    + `<section class="card notes" id="noteCard"><h2>📝 Moje notatki</h2><textarea id="note" rows="4" `
    + `placeholder="Co chcesz zapamiętać? Co sprawdzić na oddziale?">${esc(store.noteOf(a.id))}</textarea>`
    + `<p class="mini" id="noteSt">Zapisuje się samo. 🖍️ Zaznacz zdanie w tekście, żeby je zakreślić jednym z 8 kolorów, dodać tutaj albo zrobić z niego fiszkę.</p>`
    + `<div id="hlList"></div><div id="myCards">${myCardsHtml(a.id)}</div></section>`
    + rel
    + origBtn + `<section class="cite"><p><b>Źródło:</b> ${esc(src.citation || '')}</p><p><b>Licencja:</b> `
    + `<a href="${esc(a.license?.url || '#')}" target="_blank" rel="noopener">${esc(a.license?.name || '')}</a>. ${rich(a.license?.changes || '')}</p>`
    + `<p>Tłumaczenie przygotowała AI (Claude). Przy dawkach leków i decyzjach klinicznych sprawdzaj ChPL i aktualne wytyczne.</p></section>`;
  $$('.toc [data-to]', app).forEach(btn => btn.addEventListener('click', () => {
    $('#' + btn.dataset.to)?.scrollIntoView({behavior: 'smooth', block: 'start'}); btn.closest('details').open = false;
    if (LISTEN?.it && pl.playingId() === a.id) pl.seekKey(a, LISTEN.it, btn.dataset.to === 'sumCard' ? 'sum' : btn.dataset.to.slice(1));
  }));
  listenCard(a);
  $$('[data-more]', app).forEach(btn => btn.addEventListener('click', () => {
    const f = $('#mf' + btn.dataset.more); f.hidden = false; btn.hidden = true;
  }));
  $$('[data-less]', app).forEach(btn => btn.addEventListener('click', () => {
    const f = $('#mf' + btn.dataset.less), open = $(`[data-more="${btn.dataset.less}"]`);
    f.hidden = true; open.hidden = false; open.scrollIntoView({block: 'center'});
  }));
  $$('#prose .enb').forEach(btn => btn.addEventListener('click', () => {
    const box = $('#en' + btn.dataset.en), on = box.hidden;
    box.hidden = !on; btn.setAttribute('aria-pressed', String(on));
  }));
  /* 🇬🇧 pomysł 26: wszystkie oryginały naraz – przy sprawdzaniu tłumaczenia akapit po akapicie klikanie EN 40 razy to udręka */
  $('#allEn')?.addEventListener('click', () => {
    const btn = $('#allEn'), on = btn.getAttribute('aria-pressed') !== 'true';
    $$('#prose .en').forEach(b => { b.hidden = !on; });
    $$('#prose .enb').forEach(b => b.setAttribute('aria-pressed', String(on)));
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? '🇬🇧 Schowaj oryginały' : '🇬🇧 Wszystkie oryginały';
  });
  /* 📊 pomysł 27: same tabele – przy progach i dawkach zwykle szuka się właśnie tabeli */
  $('#onlyTab')?.addEventListener('click', () => {
    const t = a.blocks.map((b, i) => [b, i]).filter(([b]) => b.t === 'table');
    sheet(`<h3>📊 Tabele w tym artykule <small>(${t.length})</small></h3>`
      + `<div class="prose sheetTab">${t.map(([b, i]) => blockHtml({...b, en: null}, 't' + i)).join('')}</div>`
      + '<button class="btn soft" data-close>Zamknij</button>');
    $$('[data-tw]', $('#sheet')).forEach(b => b.addEventListener('click', ev => {
      ev.preventDefault(); $('#sheet').hidden = true; tableFull($('.tw', b.closest('.twbox')));
    }));
  });
  /* 🩺 pomysł 9: ściąga na dyżur – bez wstępu, metod i dyskusji; to, co sprawdza się przy chorym */
  $('#duty')?.addEventListener('click', () => {
    const kroki = a.blocks.filter(b => b.t === 'steps'), tab = a.blocks.filter(b => b.t === 'table');
    const li = (t, l) => l?.length ? `<h3>${t}</h3><ul>${l.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : '';
    sheet(`<h3>🩺 Na dyżur <small>${esc(a.title)}</small></h3><div class="prose duty">`
      + li('🎯 Najważniejsze', a.keyPoints) + li('🩺 W praktyce', a.practice) + li('⚠️ Bezpieczeństwo', a.safety)
      + kroki.map((b, i) => blockHtml(b, 'd' + i)).join('')
      + (tab.length ? `<p class="mini">W artykule są też tabele (${tab.length}) – otwórz „📊 Same tabele”.</p>` : '')
      + ((a.drugs || []).length ? `<p class="drugs">${a.drugs.map(n => '<a href="https://rejestrymedyczne.ezdrowie.gov.pl/rpl/search/public?'
        + `nazwaProduktu=${encodeURIComponent(n)}" target="_blank" rel="noopener">💊 ${esc(n)}</a>`).join('')}</p>` : '')
      + '</div><button class="btn soft" data-close>Zamknij</button>');
  });
  $('#readBtn').addEventListener('click', () => {
    const was = store.isRead(a.id), btn = $('#readBtn');
    store.markRead(a.id, !was, (a.cards || []).length);
    if (!was) checkBadges();
    btn.classList.toggle('done', !was);
    btn.textContent = !was ? '✓ Przeczytane – cofnij oznaczenie' : '✓ Oznacz jako przeczytane';
    if (!was) {
      toast('Brawo! Artykuł zaliczony 🎉 Teraz quiz');
      if ($('#quiz')) setTimeout(() => $('#quiz').scrollIntoView({behavior: 'smooth', block: 'start'}), 500);
    }
  });
  if ($('#quiz')) quizCard($('#quiz'), a, () => { if (!store.isRead(a.id)) $('#readBtn').click(); else checkBadges(); });
  $('#focBtn').addEventListener('click', () => focusMode(!document.body.classList.contains('focus')));
  $('#favBtn').addEventListener('click', e => {
    const b = e.currentTarget, on = store.toggleFav(a.id);
    b.textContent = on ? '★' : '☆'; b.setAttribute('aria-pressed', String(on));
    toast(on ? 'Dodano do ulubionych ⭐' : 'Usunięto z ulubionych');
  });
  const note = $('#note');
  note.addEventListener('input', () => { store.setNote(a.id, note.value); $('#noteSt').textContent = 'Zapisano ✓'; });
  wireRate(a.id); wireMyCards(a.id);
  /* 🖍️ highlights, then 📖 glossary (so a highlight never splits a term) */
  const prose = $('#prose');
  applyMarks(app, store.hlOf(a.id)); refreshHl(a);
  const dict = {...GLOSS, ...(a.gloss || {})};
  /* 🛟 B9b: ramki 🇵🇱 „Jak to wygląda w Polsce” i ⚠️ „Coś się zmieniło” też dostają podkreślone skróty – wcześniej jako jedyne nie */
  for (const el of [$('.art-head .why', app), $('.note.warn', app), $('.note.pl', app), $('.note.stale', app), prose, $('.sum', app)])
    if (el) annotate(el, a.gloss || {});
  /* 🪜 odhaczone kroki trzymamy na czas sesji – przerysowanie artykułu (np. po quizie) nie kasuje listy przy zabiegu */
  const stepKey = 'dw-steps-' + a.id;
  let stepsOn = JSON.parse(sessionStorage.getItem(stepKey) || '[]');
  $$('[data-step]', app).forEach(c => {
    c.checked = stepsOn.includes(c.dataset.step);
    c.addEventListener('change', () => {
      stepsOn = stepsOn.filter(k => k !== c.dataset.step);
      if (c.checked) stepsOn.push(c.dataset.step);
      try { sessionStorage.setItem(stepKey, JSON.stringify(stepsOn)); } catch (err) { /* tryb prywatny – lista żyje do przerysowania */ }
    });
  });
  const onTap = e => {
    const tw = e.target.closest('[data-tw]'); if (tw) { e.preventDefault(); tableFull($('.tw', tw.closest('.twbox'))); return; }
    const fg = e.target.closest('[data-fig]'); if (fg) { e.preventDefault(); figFull(fg.closest('.fig')); return; }
    const m = e.target.closest('mark.hl');
    const g = e.target.closest('.gl');
    if (g) { e.preventDefault(); glossSheet(g.dataset.g, dict, m ? () => markSheet(a, m.dataset.hl) : null); return; }
    if (m && !selectedIn(app)) markSheet(a, m.dataset.hl);
  };
  app.addEventListener('click', onTap);
  const stopSel = wireSelection(a, app), stopTap = () => app.removeEventListener('click', onTap);
  /* reading progress: the bar at the top + where to continue next time */
  const bar = $('#bar'), fill = $('#bar i'); bar.hidden = false;
  const pos = store.posOf(a.id);
  const total = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  /* czekamy na czcionki: wcześniej miejsce liczyło się przed ich doczytaniem, więc tekst potrafił się przesunąć
     (zapasowy limit 600 ms, żeby przy kiepskim łączu nie czekać w nieskończoność) */
  const wroc = () => { if (pos > 0.03 && pos < 0.98) { scrollTo(0, pos * total()); toast('Wracasz tam, gdzie skończyłeś'); } else scrollTo(0, 0); };
  if (pos > 0.03 && pos < 0.98) {
    scrollTo(0, 0);
    Promise.race([document.fonts?.ready || Promise.resolve(), new Promise(r => setTimeout(r, 600))])
      .then(() => requestAnimationFrame(() => { if (location.hash.includes(encodeURIComponent(a.id))) wroc(); }));
  } else requestAnimationFrame(() => scrollTo(0, 0));
  /* ✓ dojechanie do końca zalicza artykuł samo – tak samo jak wysłuchanie go do końca. Liczy się dopiero po minucie
     na ekranie, żeby szybkie zjechanie na sam dół („co tu jest?”) niczego nie zaliczyło; toast pozwala cofnąć. */
  const opened = Date.now();
  let selfRead = false;
  const onScroll = () => {
    const f = Math.min(1, scrollY / total()); fill.style.width = (f * 100).toFixed(1) + '%'; store.setPos(a.id, f);
    if (f < 0.985 || selfRead || store.isRead(a.id) || Date.now() - opened < 60000) return;
    selfRead = true; $('#readBtn').click();
    /* po zaliczeniu lecą jeszcze komunikaty o quizie i odznakach – podpowiedź o cofnięciu pokazujemy na końcu, żeby jej nie przykryły */
    setTimeout(() => toast('✓ Koniec artykułu – zaliczony sam. Przycisk na dole cofa.'), 2800);
  };
  addEventListener('scroll', onScroll, {passive: true});
  /* ⏱️ pomysł 25: licznik realnego czasu czytania – chodzi tylko wtedy, gdy ekran artykułu jest na wierzchu */
  let od = document.visibilityState === 'visible' ? Date.now() : 0;
  const zlicz = () => { if (od) { store.addTime(a.id, (Date.now() - od) / 1000); od = 0; } };
  const przelacz = () => { if (document.visibilityState === 'visible') od = Date.now(); else zlicz(); };
  addEventListener('visibilitychange', przelacz);
  stopScroll = () => { removeEventListener('scroll', onScroll); store.flushPos(); /* 🛟 B4 */
    zlicz(); removeEventListener('visibilitychange', przelacz);
    bar.hidden = true; fill.style.width = '0'; stopSel(); stopTap(); LISTEN = null; pl.refresh(); };
}

/* ---------- 🎧 Lektor ---------- */
let LISTEN = null; /* {a, it} of the article on screen */
const isHead = (a, k) => k === 'sum' || (/^\d+$/.test(k) && ['h', 'more'].includes(a.blocks[+k]?.t));
pl.init({
  toast, isHead,
  viewing: () => view === 'article' && LISTEN ? LISTEN.a.id : '',
  find: k => {
    const el = app.querySelector(`[data-k="${k}"]`); if (!el) return null;
    const f = el.closest('.mfull'); if (f?.hidden) $(`[data-more="${f.id.slice(2)}"]`)?.click();
    return el;
  },
  ended: async id => {
    if (store.isRead(id)) { toast('🎧 Wysłuchane do końca'); return; }
    /* 🎧 przy słuchaniu w tle LISTEN jest już pusty – liczbę fiszek bierzemy z samego artykułu, inaczej nie powstałaby żadna */
    let n = LISTEN?.a.id === id ? (LISTEN.a.cards || []).length : 0;
    if (!n) n = await article(id).then(a => (a.cards || []).length).catch(() => 0);
    if (store.isRead(id)) return; /* mogło się zaliczyć, gdy czekaliśmy na artykuł */
    store.markRead(id, true, n); checkBadges();
    toast('🎧 Wysłuchane – artykuł zaliczony 🎉');
    const b = LISTEN?.a.id === id && $('#readBtn'); if (b) { b.classList.add('done'); b.textContent = '✓ Przeczytane – cofnij oznaczenie'; }
  },
  changed: () => paintListen(),
  /* 🎧 kolejka: artykuł z kolejki trzeba najpierw wczytać razem z jego nagraniem */
  playNext: async id => {
    try {
      const [a, it] = await Promise.all([article(id), pl.itemOf(id)]);
      if (it?.url) { pl.play(a, it, 0); toast('🎧 Następny: ' + a.title); }
    } catch (e) { toast('Nie udało się włączyć następnego nagrania'); }
  },
});

/* 🎧 „Posłuchaj zaległych”: bieżący artykuł gra od razu, reszta czeka w kolejce */
async function playQueue(ids) {
  const first = ids[0];
  const [a, it] = await Promise.all([article(first), pl.itemOf(first)]);
  if (!it?.url) { toast('Ten artykuł nie ma jeszcze nagrania'); return; }
  pl.setQueue(ids.slice(1));
  pl.play(a, it);
  toast(ids.length > 1 ? `🎧 Gramy ${ids.length} ${ids.length < 5 ? 'artykuły' : 'artykułów'} po kolei` : '🎧 Odtwarzam');
}
async function listenCard(a) {
  LISTEN = null;
  const it = await pl.itemOf(a.id);
  if (!it?.url) return; /* 🔒 prywatne artykuły nie mają jeszcze nagrania – po prostu nie ma karty lektora */
  const saved = await pl.isSaved(it.url);
  /* 🏁 ekran mógł się w międzyczasie przerysować (B6) – wtedy ten kafelek już nie istnieje i nie ma czego podpinać */
  const box = $('#listen');
  if (!box) return;
  LISTEN = {a, it, saved};
  box.className = 'listen';
  box.innerHTML = '<button class="btn" id="lsPlay"></button><div class="lsrow"><span class="mini" id="lsInfo"></span>'
    + '<button class="lsoff" id="lsOff"></button></div>';
  box.querySelector('#lsPlay').addEventListener('click', () => { if (pl.playingId() === a.id) pl.toggle(); else pl.play(a, it); });
  box.querySelector('#lsOff').addEventListener('click', async () => {
    const b = $('#lsOff');
    if (LISTEN.saved) { await pl.dropOffline(it.url); LISTEN.saved = false; toast('Usunięto nagranie z telefonu'); }
    else {
      b.disabled = true; b.textContent = '⏳ Pobieram…';
      try { await pl.saveOffline(it.url); LISTEN.saved = true; toast('✓ Nagranie jest na telefonie – zagra też bez internetu'); }
      catch (e) { toast('Nie udało się pobrać nagrania – sprawdź internet'); }
      b.disabled = false;
    }
    paintListen();
  });
  paintListen();
}
function paintListen() {
  if (!LISTEN || !$('#lsPlay')) return;
  const {a, it} = LISTEN, on = pl.playingId() === a.id, playing = pl.isPlaying(a.id), p = pl.posOf(a.id);
  $('#lsPlay').textContent = playing ? '⏸ Pauza' : on ? '▶ Słuchaj dalej' : p > 10 ? `▶ Słuchaj dalej (od ${pl.fmt(p)})` : `🎧 Posłuchaj · ${Math.round(it.dur / 60)} min`;
  $('#lsInfo').textContent = LISTEN.saved ? '📱 Nagranie na telefonie' : `Lektor · ${(it.kb / 1024).toFixed(1).replace('.', ',')} MB`;
  $('#lsOff').textContent = LISTEN.saved ? '🗑️ Usuń z telefonu' : '⬇️ Na offline';
}

/* ---------- Archiwum ---------- */
let filt = 'all', query = '', searchT = 0, SEARCH = null;
/* search ignores case and Polish letters (ł → l, ą → a …) */
const norm = t => String(t || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
async function viewArchive() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: 'Archiwum'}); tab('archive');
  const all = (await list()).filter(a => a.date <= today());
  const F = [['all', 'Wszystkie'], ['unread', 'Nieprzeczytane'], ['lek', '🎯 Pod LEK'], ['fav', '⭐ Ulubione'], ['notes', '📝 Z notatkami'], ['hl', '🖍️ Z zakreśleniami'],
    ['podstawy', '🧱 Podstawy'], ['nowosci', '✨ Nowości'],
    /* 🎚️ pomysł 6: filtr po poziomie – pokazuje się dopiero wtedy, gdy są artykuły z tym poziomem */
    ...Object.entries(LEVELS).filter(([k]) => all.some(a => a.level === k)).map(([k, l]) => ['lvl:' + k, l]),
    ...DOMAINS.filter(d => all.some(a => a.domain === d.id)).map(d => [d.id, d.icon + ' ' + d.name])];
  const pick = a => filt === 'all' ? true : filt === 'unread' ? !store.isRead(a.id) : filt === 'lek' ? !!a.lek : filt === 'fav' ? store.isFav(a.id)
    : filt === 'notes' ? !!store.noteOf(a.id) : filt === 'hl' ? store.hlOf(a.id).length > 0
      : filt.startsWith('lvl:') ? a.level === filt.slice(4) : filt === a.kind || filt === a.domain;
  const q = norm(query.trim()), words = q.split(/\s+/).filter(Boolean);
  /* B18: gdy search.json się nie pobierze, NIE zapamiętujemy pustki – inaczej szukanie w treściach milczałoby do końca sesji */
  let searchFail = false;
  if (q.length >= 3 && !SEARCH) {
    try { SEARCH = await searchIndex(); } /* publiczne + 🔒 prywatne w jednym spisie słów */
    catch (e) { SEARCH = null; searchFail = true; }
  }
  const meta = a => norm([a.title, a.titleOrig, a.why, domain(a.domain).name, store.noteOf(a.id), ...store.hlOf(a.id).map(h => h.t)].join(' '));
  const inText = a => q.length >= 3 && words.every(w => (SEARCH?.[a.id] || '').includes(w));
  const hit = a => !q || words.every(w => meta(a).includes(w)) || inText(a);
  const shown = all.filter(a => pick(a) && hit(a));
  if (gone()) return;
  app.innerHTML = `<div class="search"><span>🔎</span><input type="search" id="q" placeholder="Szukaj w tekstach, notatkach, zakreśleniach…" `
    + `value="${esc(query)}" aria-label="Szukaj w archiwum"></div><a class="card cloudtip" href="#/slowniczek">📖 <span><b>Słowniczek</b> – skróty i terminy z artykułów</span> ›</a><div class="seg" role="toolbar">${F.map(([k, l]) => `<button data-f="${k}" aria-pressed="${filt === k}">${esc(l)}</button>`).join('')}</div>`
    + (shown.length ? `<section class="card">${shown.map(rowOf).join('')}</section>`
      : '<section class="card empty"><div class="big">🗂️</div><p>Nic tu jeszcze nie ma.</p></section>')
    + (searchFail ? '<p class="mini" style="text-align:center">📡 Bez internetu szukam tylko w tytułach, notatkach i zakreśleniach – '
      + 'szukanie w całych tekstach wróci po połączeniu.</p>' : '')
    + `<p class="mini" style="text-align:center">${all.length} ${plural(all.length, 'artykuł', 'artykuły', 'artykułów')} · przeczytane: `
    + `${all.filter(a => store.isRead(a.id)).length}</p>`;
  $$('.seg button', app).forEach(b => b.addEventListener('click', () => { filt = b.dataset.f; viewArchive(); }));
  const qi = $('#q');
  qi.addEventListener('input', () => {
    query = qi.value; clearTimeout(searchT);
    searchT = setTimeout(async () => { await viewArchive(); const n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250);
  });
}

/* ---------- 📚 Dodatkowe: pakiety tematyczne (articles/packs.json), poza planem dnia ---------- */
async function viewExtras() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: 'Dodatkowe'}); tab('extra');
  /* jak w Archiwum i Działach: artykuł z przyszłą datą jeszcze się nie pojawia */
  const P = await packs(), idx = Object.fromEntries((await list()).filter(a => a.date <= today()).map(a => [a.id, a]));
  const ids = p => p.groups.flatMap(g => g.items).filter(id => idx[id]);
  /* 🛟 B3: wcześniej szło tu ok. 3 MB przy każdym wejściu (wszystkie artykuły ze wszystkich pakietów). Teraz zapas offline
     obejmuje najbliższy nieprzeczytany artykuł z każdego pakietu – resztę aplikacja pobierze, gdy ją otworzysz. */
  warm(P.map(p => ids(p).find(id => !store.isRead(id))).filter(Boolean).slice(0, 5));
  /* 📚 pomysł 7: pakiet jest całością, a nie tylko listą – ma swój postęp, quiz z całości i stan „ukończony” */
  const d = store.data();
  const one = p => {
    const all = ids(p), done = all.filter(id => store.isRead(id)).length;
    const umiem = all.filter(id => known(d, id)).length;
    const q = store.packQuizOf(p.id);
    const pelny = all.length > 0 && done === all.length;
    return `<div class="h2">${esc(p.icon)} ${esc(p.title)}${pelny ? ' <span class="chip ok">✓ Ukończony</span>' : ''}</div>`
      + `<section class="card"><p>${rich(p.intro)}</p>`
      + `<p class="mini"><b>Przeczytane: ${done}/${all.length}</b>${umiem ? ` · 🟢 umiem: ${umiem}` : ''}`
      + `${q ? ` · 🧩 quiz pakietu: ${q.best}/${q.total}` : ''}</p>${bar(done, all.length)}`
      + (done >= 2 ? `<a class="btn soft" href="#/pakiet/${encodeURIComponent(p.id)}">🧩 Quiz z całego pakietu`
        + `${q ? ' – popraw wynik' : ''}</a>` : '<p class="mini">Quiz z całego pakietu odblokuje się po dwóch przeczytanych artykułach.</p>')
      + '</section>'
      + p.groups.map(g => `<section class="card"><div class="eyebrow">${esc(g.title)}</div>`
        + g.items.filter(id => idx[id]).map(id => rowOf(idx[id])).join('') + '</section>').join('');
  };
  if (gone()) return;
  app.innerHTML = '<section class="hello"><h1>📚 Dodatkowe</h1><p>Pakiety tematyczne – czytasz, kiedy chcesz. Nie zmieniają planu dnia, '
    + 'ale liczą się do serii dni, a pytania trafiają do quizów, Trybu LEK i powtórek.</p></section>'
    + (P.length ? P.map(one).join('') : '<section class="card empty"><div class="big">📚</div><p>Na razie pusto.</p></section>');
}

/* 🛟 B9a: przy pustym celu (pakiet, w którym wszystkie artykuły mają jeszcze przyszłą datę) wychodziło width:NaN% */
const bar = (done, goal) => `<span class="gbar"><i style="width:${goal > 0 ? Math.min(100, done / goal * 100) : 0}%"></i></span>`;
/* ⏸️ the break buttons (Dziś, Ustawienia) */
function wirePause(again) {
  $$('[data-pause]', app).forEach(b => b.addEventListener('click', () => {
    const on = b.dataset.pause === '1'; store.setPause(on);
    toast(on ? '⏸️ Przerwa włączona – nadrabiaj spokojnie' : '▶️ Wracają artykuły dnia'); again();
  }));
}

/* ---------- 🗃️ Działy: every article by field – date added, quiz result, progress ---------- */
async function viewFields() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: 'Działy'}); tab('fields');
  const all = (await list()).filter(a => a.date <= today()), d = store.data(), fs = fieldScores(d, all);
  const read = all.filter(a => d.read[a.id]).length;
  /* minuty z nieprzeczytanych – „63 do przeczytania” mówiło to samo, co „0/63 przeczytane” */
  const mLeft = all.filter(a => !d.read[a.id]).reduce((s, a) => s + (a.minutes || 0), 0);
  const hLeft = mLeft >= 60 ? `${Math.round(mLeft / 60)} h` : `${mLeft} min`;
  const qz = all.map(a => d.quiz[a.id]).filter(q => q?.total), qs = qz.reduce((x, q) => x + q.best, 0), qt = qz.reduce((x, q) => x + q.total, 0);
  const line = a => {
    const q = d.quiz[a.id], r = store.rateOf(a.id), dm = domain(a.domain), ok = store.isRead(a.id), pos = store.posOf(a.id);
    const st = ok ? `✓ przeczytane ${esc(plDate(d.read[a.id].at, {day: 'numeric', month: 'short'}))}`
      : pos > 0.03 ? `📖 przeczytane w ${Math.round(pos * 100)}%` : 'do przeczytania';
    const fx = [q?.total ? `🧩 ${q.best}/${q.total}${q.tries > 1 ? ` (ost. ${q.last})` : ''}` : ok ? '🧩 quiz czeka' : '',
      r.like === 1 ? '👍' : r.like === -1 ? '👎' : '', {easy: 'za łatwy', ok: 'w sam raz', hard: 'za trudny'}[r.level] || '',
      store.isFav(a.id) ? '⭐' : '', store.noteOf(a.id) ? '📝' : '', store.hlOf(a.id).length ? '🖍️' : ''].filter(Boolean).join(' · ');
    return `<a class="row" href="#/a/${encodeURIComponent(a.id)}"><span class="ic" style="--h:${dm.hue}">${ok ? '✅' : a.extra ? '📚' : kind(a.kind).icon}</span>`
      + `<span class="tx"><b>${esc(a.title)}</b><small>dodano ${esc(plDate(a.date, {day: 'numeric', month: 'short', year: 'numeric'}))} · ${a.minutes} min · `
      + `${esc(kind(a.kind).name)}${a.extra ? ' · 📚 dodatkowe' : ''}</small><small class="fx${ok ? ' ok' : ''}">${st}${fx ? ' · ' + fx : ''}</small></span></a>`;
  };
  const groups = DOMAINS.map(x => ({...x, arts: all.filter(a => a.domain === x.id)})).filter(x => x.arts.length);
  if (gone()) return;
  app.innerHTML = '<section class="hello"><h1>🗃️ Działy</h1><p>Wszystkie artykuły według dziedzin – z datą dodania, wynikami quizów i postępem. '
    + 'Nic tu nie znika.</p></section>'
    + `<div class="stats"><div class="stat"><b>${read}/${all.length}</b><small>przeczytane</small></div>`
    + `<div class="stat"><b>${hLeft}</b><small>czytania przed Tobą</small></div>`
    + `<div class="stat"><b>${qt ? Math.round(qs / qt * 100) + '%' : '–'}</b><small>quizy (najlepsze)</small></div></div>`
    + (d.settings.pause ? `<a class="card cloudtip" href="#/">⏸️ <span><b>Trwa przerwa na nadrabianie</b> – od `
      + `${esc(plDate(d.settings.pause, {day: 'numeric', month: 'short'}))}</span> ›</a>` : '')
    + groups.map(g => {
      const n = g.arts.filter(a => d.read[a.id]).length, f = fs[g.id], left = g.arts.length - n;
      /* „Chirurgia 22” to w większości pakiety 📚 Dodatkowe – bez tego podziału statystyka wyglądała na przekrzywioną */
      const ex = g.arts.filter(a => a.extra).length;
      return `<details class="card dz"><summary><span class="ic" style="--h:${g.hue}">${g.icon}</span><span class="tx"><b>${esc(g.name)}</b>`
        + `<small>${n}/${g.arts.length} przeczytane${ex ? ` (${g.arts.length - ex} z planu dnia + ${ex} 📚)` : ''}`
        + `${left ? ` · ${left} do przeczytania` : ' ✓'}${f ? ` · 🎯 ${f.pct}%` : ''}</small>`
        + `${bar(n, g.arts.length)}</span></summary>${g.arts.map(line).join('')}`
        + (f ? `<a class="btn soft" href="#/lek/${g.id}">🎯 Poćwicz: ${esc(g.name)} (Tryb LEK)</a>` : '') + '</details>';
    }).join('')
    + '<p class="mini center">🧩 quiz: najlepszy wynik (i ostatni) · 🎯 % w dziedzinie: ostatnie próby quizów i Tryb LEK</p>';
}

/* ---------- Postępy ---------- */
/* ---------- 📊 Statystyka pytań ---------- */
/* Które pytania wracają najczęściej (licznik pomyłek i łatwość fiszki) i jak idą dziedziny
   w ostatnich 30 dniach w porównaniu z wcześniejszymi. Liczone wyłącznie z dat, które naprawdę są w danych. */
async function viewQuestions() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '📊 Statystyka pytań', back: true}); tab('');
  const [all, st] = await Promise.all([list(), study().catch(() => ({}))]);
  const d = store.data(), idx = Object.fromEntries(all.map(a => [a.id, a]));
  const miss = Object.entries(d.cards || {}).filter(([k]) => k.startsWith('quiz#')).map(([k, c]) => {
    const {id, i} = parse(k.slice(5));
    return {k, id, i, c, q: st[id]?.quiz?.[i] || null, art: idx[id] || null};
  }).filter(x => x.q && x.art)
    .sort((a, b) => (b.c.miss || 1) - (a.c.miss || 1) || (a.c.ef || 2.5) - (b.c.ef || 2.5) || a.k.localeCompare(b.k));
  const tr = Object.entries(fieldTrend(d, all)).filter(([, x]) => x.now.n || x.before.n)
    .sort((a, b) => (b[1].diff ?? -999) - (a[1].diff ?? -999));
  const strzalka = x => x.diff == null ? '<span class="tn">–</span>'
    : x.diff > 2 ? `<span class="tn up">▲ +${x.diff} pkt</span>` : x.diff < -2 ? `<span class="tn dn">▼ ${x.diff} pkt</span>` : '<span class="tn">bez zmian</span>';
  if (gone()) return;
  app.innerHTML = `<section class="card"><h2 class="ch">❌ Pytania, które wracają</h2>`
    + (miss.length ? `<p class="mini" style="margin:0 0 8px">Pytania z quizów, w których się pomyliłeś – najpierw te mylone najczęściej. `
      + 'Dotknij, żeby otworzyć artykuł, z którego pochodzą.</p>'
      + miss.slice(0, 30).map(x => { const dm = domain(x.art.domain), n = x.c.miss || 1;
        return `<a class="qrow" href="#/a/${encodeURIComponent(x.id)}"><span class="ic" style="--h:${dm.hue}">${dm.icon}</span>`
          + `<span class="tx"><b>${esc(String(x.q.q).slice(0, 120))}</b><small>${esc(x.art.title.slice(0, 60))}`
          + ` · pomyłek: ${n} · wraca ${x.c.iv && x.c.iv > 1 ? `co ${x.c.iv} ${plural(x.c.iv, 'dzień', 'dni', 'dni')}` : 'jutro'}</small></span></a>`;
      }).join('')
      + (miss.length > 30 ? `<p class="mini">…i jeszcze ${miss.length - 30}. Wszystkie wracają w 🔁 Powtórkach.</p>` : '')
      : '<p class="mini">Nie masz pomylonych pytań – albo jeszcze nie rozwiązywałeś quizów. Każde błędne pytanie wraca tu i w powtórkach.</p>')
    + '</section>'
    + `<section class="card"><h2 class="ch">📈 Dziedziny: ostatnie 30 dni</h2>`
    + (tr.length ? `<div class="trend">${tr.map(([id, x]) => { const dm = domain(id);
      return `<div class="r"><span class="d">${dm.icon} ${esc(dm.name)}</span>`
        + `<span class="v">${x.before.pct == null ? '—' : x.before.pct + '%'} → <b>${x.now.pct == null ? '—' : x.now.pct + '%'}</b></span>`
        + strzalka(x) + '</div>'; }).join('')}</div>`
      + '<p class="mini">Po lewej wyniki sprzed ponad 30 dni, po prawej z ostatnich 30. Liczone z dat quizów i sesji Trybu LEK '
      + '(aplikacja pamięta 30 ostatnich sesji), więc „—” znaczy tylko tyle, że z tego okresu nie ma jeszcze odpowiedzi.</p>'
      : '<p class="mini">Tu pojawi się porównanie, gdy rozwiążesz quizy w dwóch różnych miesiącach.</p>')
    + '</section><a class="btn soft" href="#/powtorki">🔁 Powtórz dzisiejsze fiszki</a>'
    + '<a class="btn soft" href="#/postepy">↩ Wróć do Postępów</a>';
}

async function viewProgress() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: 'Postępy'}); tab('progress');
  const all = await list(), d = store.data(), day = today();
  const read = all.filter(a => d.read[a.id]);
  const mins = read.reduce((x, a) => x + (a.minutes || 0), 0);
  const st = streak(d, day), gl = goals(d, day), c = counters(d, all, day);
  const per = DOMAINS.map(x => ({...x, n: read.filter(a => a.domain === x.id).length})).filter(x => x.n).sort((a, b) => b.n - a.n);
  const mx = Math.max(1, ...per.map(x => x.n));
  const base = read.filter(a => a.kind === 'podstawy').length;
  const qz = Object.values(d.quiz || {}), qs = qz.reduce((x, r) => x + r.best, 0), qt = qz.reduce((x, r) => x + r.total, 0);
  /* „umiem” = fiszka, która wraca najwcześniej za dwa tygodnie (dawniej: pudełko ≥ 3, czyli dokładnie te 14 dni) */
  const cards = Object.values(d.cards), learned = cards.filter(k => (k.iv || STEPS[k.box || 0] || 0) >= 14).length;
  const got = new Set(Object.keys(d.badges));
  const bdg = b => `<div class="badge${got.has(b.id) ? ' on' : ''}" title="${esc(b.desc)}"><span>${b.icon}</span><b>${esc(b.name)}</b>`
    + `<small>${esc(b.desc)}</small></div>`;
  const fsl = Object.entries(fieldScores(d, all)).sort((a, b) => a[1].pct - b[1].pct);
  const umiem = knownCount(d, all.filter(a => d.read[a.id]));
  /* ⏱️ pomysł 25: realny czas czytania – sumujemy sekundy zebrane na ekranach artykułów */
  const realne = Math.round(all.reduce((x, a) => x + store.timeOf(a.id), 0) / 60);
  /* 📅 pomysł 39: oś czasu – co było przeczytane w ostatnich 8 tygodniach */
  const tl = timeline(d, all, monday(day), 8).filter(w => w.items.length);
  const oneTimeline = tl.length ? '<section class="card"><h2 class="ch">📅 Co czytałeś tydzień po tygodniu</h2>'
    + `<div class="tline">${tl.reverse().map(w => `<div class="tw"><b>${plDate(w.od, true)} – ${plDate(w.do, true)}`
      + `<small>${w.items.length} ${plural(w.items.length, 'artykuł', 'artykuły', 'artykułów')}</small></b>`
      + `<ul>${w.items.map(x => `<li><a href="#/a/${esc(x.id)}">${domain(x.a.domain).icon} ${esc(x.a.title)}</a></li>`).join('')}</ul></div>`).join('')}</div>`
    + '<p class="mini">Widać przerwy i tygodnie z nadrabianiem – przydaje się przy planowaniu nauki przed LEK-iem.</p></section>' : '';
  /* 📉 pomysł 19: krzywa zapominania – ile fiszek wraca w kolejnych dniach */
  const dni = Array.from({length: 14}, (_, i) => addDays(day, i));
  const wraca = dni.map(x => Object.values(d.cards).filter(c => (c.due || '') <= x && (c.due || '') >= (x === day ? '' : x)).length);
  const mxw = Math.max(1, ...wraca);
  const forget = Object.keys(d.cards).length ? '<section class="card"><h2 class="ch">📉 Kiedy wracają fiszki</h2>'
    + `<div class="curve" role="img" aria-label="Wykres: ile fiszek wraca w kolejnych 14 dniach">${wraca.map((n, i) => `<span style="height:${Math.round(n / mxw * 100)}%" `
      + `title="${plDate(dni[i], {day: 'numeric', month: 'short'})}: ${n}"><i>${n || ''}</i></span>`).join('')}</div>`
    + `<p class="mini">Dziś i przez najbliższe dwa tygodnie. Słupek po lewej to dziś (${wraca[0]}). `
    + 'Algorytm sam rozkłada powtórki tak, żeby trudne wracały często, a dobrze utrwalone coraz rzadziej.</p></section>' : '';
  if (gone()) return;
  app.innerHTML = `<section class="card streak"><div class="flame">🔥</div><div><b>${st.n}</b> ${plural(st.n, 'dzień', 'dni', 'dni')} z rzędu`
    + `<small>${st.todayDone ? 'Dzisiaj zaliczone ✓' : st.n ? 'Przeczytaj dziś, żeby nie przerwać serii' : 'Zacznij serię od artykułu dnia'}`
    + ` · najdłuższa: ${c.best}<br>🛡️ Dzień ochronny w tym tygodniu: ${st.shieldUsed ? 'wykorzystany' : 'dostępny'}</small></div></section>`
    + `<section class="card"><h2 class="ch">🎯 Cele</h2><div class="goal"><span>Ten tydzień</span>${bar(gl.week.done, gl.week.goal)}`
    + `<b>${gl.week.done}/${gl.week.goal}</b></div><div class="goal"><span>Ten miesiąc</span>${bar(gl.month.done, gl.month.goal)}<b>${gl.month.done}/${gl.month.goal}</b></div>`
    + `<p class="mini" style="margin:6px 0 0">${gl.week.done >= gl.week.goal ? 'Cel tygodnia osiągnięty – brawo! 🎉'
      : `Do celu tygodnia: ${gl.week.goal - gl.week.done} ${plural(gl.week.goal - gl.week.done, 'artykuł', 'artykuły', 'artykułów')}.`} Cele zmienisz w Ustawieniach.</p></section>`
    + `<div class="stats"><div class="stat"><b>${read.length}</b><small>${plural(read.length, 'artykuł', 'artykuły', 'artykułów')}</small></div>`
    + `<div class="stat"><b>${realne || mins}</b><small>minut lektury${realne ? '' : ' (szacowane)'}</small></div>`
    + `<div class="stat"><b>${c.reviews}</b><small>powtórzonych fiszek</small></div></div>`
    + (realne ? `<p class="mini" style="text-align:center;margin:-4px 0 0">⏱️ Tyle naprawdę spędziłeś w artykułach. `
      + `Szacowany czas tych lektur to ${mins} min – ${realne > mins * 1.15 ? 'czytasz wolniej, niż zakłada aplikacja'
        : realne < mins * 0.7 ? 'czytasz szybciej, niż zakłada aplikacja' : 'mniej więcej zgodnie z szacunkiem'}.</p>` : '')
    /* 23 odznaki, w większości szare, zajmowały pół ekranu – zdobyte widać od razu, reszta czeka pod rozwinięciem */
    + `<section class="card"><h2 class="ch">🏅 Odznaki <span class="mini">${got.size}/${BADGES.length}</span></h2>`
    + (got.size ? `<div class="badges">${BADGES.filter(b => got.has(b.id)).map(bdg).join('')}</div>` : '')
    + (got.size < BADGES.length ? `<details class="fold plain"><summary>${got.size ? 'Jeszcze do zdobycia' : 'Co można zdobyć'}`
      + `<small>${BADGES.length - got.size} ${plural(BADGES.length - got.size, 'odznaka', 'odznaki', 'odznak')}</small></summary>`
      + `<div class="badges">${BADGES.filter(b => !got.has(b.id)).map(bdg).join('')}</div></details>` : '')
    + '</section>'
    + `<section class="card"><h2 class="ch">Dziedziny</h2>`
    + (per.length ? `<div class="bars">${per.map(x => `<div class="r"><span>${x.icon} ${esc(x.name)}</span><span class="t"><i style="width:${x.n / mx * 100}%"></i></span>`
      + `<span class="n">${x.n}</span></div>`).join('')}</div><p class="mini">Podstawy: ${base} · Nowości: ${read.length - base}</p>`
      : '<p class="mini">Tu zobaczysz, z czego czytasz najwięcej. Zacznij od artykułu dnia!</p>')
    + `</section><section class="card"><h2 class="ch">🧩 Quizy i 🔁 fiszki</h2>`
    + (qz.length ? `<p style="margin:0 0 4px">Quizy: <b>${qz.length}</b> · najlepsze wyniki łącznie: <b>${qs}/${qt}</b> (${Math.round(qs / qt * 100)}%)</p>`
      : '<p class="mini" style="margin:0 0 4px">Po każdym artykule czeka 5 pytań – tu zobaczysz wyniki.</p>')
    + `<p style="margin:0">Fiszki: <b>${cards.length}</b> · dobrze utrwalone (≥ 2 tygodnie): <b>${learned}</b></p>`
    + `<p class="mini" style="margin:6px 0 0">🟢 <b>Umiem</b>: ${umiem} z ${read.length} przeczytanych – `
    + `to artykuły z quizem co najmniej ${KNOWN_PCT}% i fiszkami, które wracają najwcześniej za ${KNOWN_IV} dni.</p>`
    + `<a class="btn soft" href="#/quiz-tygodnia">📆 Quiz z bieżącego tygodnia</a></section>`
    + `<section class="card"><h2 class="ch">🎯 Wyniki w dziedzinach</h2>` + (fsl.length ? `<div class="bars fs">${fsl.map(([id, x]) => {
      const dm = domain(id), weak = x.n >= 3 && x.pct < 60;
      return `<a class="r${weak ? ' weak' : ''}" href="#/lek/${id}"><span>${dm.icon} ${esc(dm.name)}</span><span class="t"><i style="width:${x.pct}%"></i></span>`
        + `<span class="n">${x.pct}%</span></a>`; }).join('')}</div><p class="mini">Ostatnia próba każdego quizu i odpowiedzi w Trybie LEK. `
      + '<b class="wk">Czerwone</b> = poniżej 60% – dotknij, żeby poćwiczyć tę dziedzinę; automat dobierze z niej trochę więcej artykułów.</p>'
      : '<p class="mini">Po pierwszych quizach zobaczysz tu, które dziedziny idą Ci najlepiej, a które warto poćwiczyć.</p>')
    + '<a class="btn soft" href="#/pytania">📊 Statystyka pytań</a>'
    + '<div class="two"><a class="btn soft" href="#/lek">🎯 Tryb LEK</a><a class="btn soft" href="#/szybko">⚡ Szybka powtórka</a></div></section>'
    + oneTimeline + forget
    + '<a class="btn soft" href="#/mapa">🗺️ Mapa pokrycia LEK</a>'
    + '<a class="btn soft" href="#/tydzien">📊 Podsumowanie tygodnia</a><a class="btn soft" href="#/zakreslenia">🖍️ Moje zakreślenia</a>'
    + '<a class="btn soft" href="#/slowniczek">📖 Słowniczek skrótów</a><a class="btn soft" href="#/eksport">📄 Notatki do pliku i kopia zapasowa</a>';
}

/* ---------- 📚 Quiz z całego pakietu (pomysł 7) ---------- */
async function viewPackQuiz(id) {
  const gone = painter();
  header({title: '🧩 Quiz pakietu', back: true}); tab('');
  const P = await packs(), p = P.find(x => x.id === id);
  const idx = Object.fromEntries((await list()).filter(a => a.date <= today()).map(a => [a.id, a]));
  const czyt = p ? p.groups.flatMap(g => g.items).filter(x => idx[x] && store.isRead(x)) : [];
  if (!p || czyt.length < 2) {
    if (gone()) return;
    app.innerHTML = '<section class="card empty"><div class="big">📚</div>'
      + `<p>${p ? 'Przeczytaj najpierw co najmniej dwa artykuły z tego pakietu.' : 'Nie ma takiego pakietu.'}</p>`
      + '<a class="btn soft" href="#/dodatkowe">Wróć do Dodatkowych</a></section>';
    return;
  }
  /* z każdego przeczytanego artykułu bierzemy 2 pytania, potem mieszamy całość – jak w quizie tygodnia */
  const S = await study().catch(() => ({}));
  const Q = [];
  for (const aid of czyt) {
    const qs = (S[aid]?.quiz || []).map((q, qi) => ({...q, from: idx[aid].title, aid, qi}));
    if (!qs.length) continue;
    const o = order(qs.length);
    Q.push(...o.slice(0, 2).map(i => qs[i]));
  }
  if (!Q.length) {
    if (gone()) return;
    app.innerHTML = '<section class="card empty"><div class="big">🧩</div><p>Do tych artykułów nie ma jeszcze pytań.</p>'
      + '<a class="btn soft" href="#/dodatkowe">Wróć do Dodatkowych</a></section>';
    return;
  }
  { const o = order(Q.length), mix = o.map(i => Q[i]); Q.length = 0; Q.push(...mix); }
  if (gone()) return;
  app.innerHTML = `<section class="hello"><h1>${esc(p.icon)} ${esc(p.title)}</h1>`
    + `<p>Pytania z ${czyt.length} przeczytanych ${plural(czyt.length, 'artykułu', 'artykułów', 'artykułów')} tego pakietu.</p></section>`
    + '<section class="card quiz" id="pq"></section>';
  quizCard($('#pq'), {id: 'pack-' + p.id, quiz: Q.slice(0, 12)}, () => checkBadges(),
    {title: `🧩 ${p.title}`, prev: store.packQuizOf(p.id), save: (sc, t) => store.savePackQuiz(p.id, sc, t)});
}

/* ---------- 🗺️ Mapa pokrycia LEK (pomysł 5) ---------- */
async function viewLekMap() {
  const gone = painter();
  header({title: '🗺️ Mapa LEK', back: true}); tab('');
  const all = (await list()).filter(a => a.date <= today()), d = store.data();
  const cov = coverage(all, id => !!d.read[id], id => known(d, id));
  const pkt = Math.round(cov.reduce((x, c) => x + c.pkt, 0));
  const bezArt = cov.filter(c => !c.off && !c.n);
  if (gone()) return;
  app.innerHTML = '<section class="card"><h2 class="ch">🗺️ Ile LEK-u masz już w kieszeni</h2>'
    + `<p>Z <b>${PYTAN}</b> pytań egzaminu na dziedziny, z których czytasz, przypada `
    + `<b>${cov.filter(c => !c.off).reduce((x, c) => x + c.q, 0)}</b> pytań. Opanowane (🟢 umiem) artykuły pokrywają z tego `
    + `orientacyjnie <b>${pkt}</b>.</p>`
    + '<p class="mini">To zgrubna miara, nie prognoza wyniku: liczy, jaką część artykułów danego działu już umiesz, '
    + 'i przelicza to na udział działu w egzaminie. Liczby pytań – rozporządzenie Ministra Zdrowia w sprawie LEK i LDEK '
    + '(Dz.U. 2021 poz. 828). Jeśli przepis się zmieni, poprawiamy je w jednym miejscu.</p></section>'
    + `<section class="card"><h2 class="ch">Działy egzaminu</h2><div class="bars fs">${cov.map(c => {
      const w = c.off ? 'off' : c.n ? '' : 'weak';
      const inner = `<span>${c.icon} ${esc(c.name)} <small>${c.q} ${plural(c.q, 'pytanie', 'pytania', 'pytań')}</small></span>`
        + `<span class="t"><i style="width:${c.pct}%"></i></span><span class="n">${c.n ? c.pct + '%' : '–'}</span>`;
      return c.fields.length === 1 ? `<a class="r ${w}" href="#/lek/${c.fields[0]}">${inner}</a>` : `<div class="r ${w}">${inner}</div>`;
    }).join('')}</div>`
    + `<p class="mini">Słupek = ile artykułów z tego działu już umiesz. Liczba w nawiasie to waga działu na egzaminie. `
    + 'Dotknij dział z jedną dziedziną, żeby poćwiczyć z niego pytania.</p></section>'
    + '<section class="note info"><b class="h">Czego tu nie ma</b>'
    + '<p>🧩 Psychiatrii nie czytasz z własnego wyboru (14 pytań). Bioetyki i prawa medycznego, orzecznictwa i zdrowia publicznego '
    + '(razem 25 pytań) aplikacja nie obejmuje – to wiedza z rozporządzeń i podręczników, a nie z prac naukowych; '
    + `na egzaminie to razem ${14 + 25} z ${PYTAN} pytań, więc warto je przerobić osobno.</p>`
    + (bezArt.length ? `<p>Dziedziny bez ani jednego artykułu: ${bezArt.map(c => esc(c.name)).join(', ')}.</p>` : '')
    + '</section>'
    + '<div class="two"><a class="btn soft" href="#/lek">🎯 Tryb LEK</a><a class="btn soft" href="#/dzialy">🗃️ Działy</a></div>';
}

/* ---------- Powtórki (fiszki) ---------- */
async function viewReview() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '🔁 Powtórki', back: true}); tab('');
  const keys = todayKeys(store.data()).keys;
  if (!keys.length) {
    if (gone()) return;
    app.innerHTML = `<section class="card empty"><div class="big">✅</div><p><b>Na dziś wszystko powtórzone.</b></p>`
      + '<p>Fiszki z przeczytanych artykułów, Twoje fiszki i pytania z błędnymi odpowiedziami z quizów wracają w odstępach '
      + 'dobranych do każdej z osobna: łatwa oddala się coraz bardziej, trudna wraca często.</p>'
      + `<a class="btn soft" href="#/">Wróć do Dziś</a></section>`;
    return;
  }
  const arts = {}, mine = store.data().mine, idx = Object.fromEntries((await list()).map(m => [m.id, m]));
  const P = k => k.startsWith('quiz#') ? {k, ...parse(k.slice(5)), miss: true} : {k, ...parse(k)};
  /* 🛟 B9d: wszystkie naraz zamiast jeden po drugim – bez internetu każdy artykuł czekał po 6 s, czyli do 3 minut na nic */
  const potrzebne = [...new Set(keys.filter(k => !k.startsWith('mine#')).map(k => P(k).id))];
  const pobrane = await Promise.all(potrzebne.map(id => article(id).catch(() => null)));
  potrzebne.forEach((id, i) => { arts[id] = pobrane[i]; });
  const cards = keys.map(k => k.startsWith('mine#') ? (mine[k] ? {k, own: mine[k]} : null) : P(k))
    .filter(x => x && (x.own || (x.miss ? arts[x.id]?.quiz?.[x.i] : arts[x.id]?.cards?.[x.i])));
  /* 🛟 B9e: gdy nie udało się wczytać żadnego artykułu, to nie jest „wszystko powtórzone”, tylko brak internetu */
  if (!cards.length && potrzebne.length && pobrane.every(x => !x)) {
    if (gone()) return;
    app.innerHTML = '<section class="card empty"><div class="big">📡</div><p><b>Nie udało się wczytać fiszek.</b></p>'
      + `<p>Masz na dziś ${keys.length} ${plural(keys.length, 'fiszkę', 'fiszki', 'fiszek')}, ale treści artykułów nie ma `
      + 'na tym telefonie. Sprawdź internet i spróbuj ponownie – powtórki nigdzie nie uciekną.</p>'
      + '<a class="btn soft" href="#/">Wróć do Dziś</a></section>';
    return;
  }
  let n = 0, ok = 0, hard = 0;
  const show = () => {
    if (n >= cards.length) {
      if (gone()) return;
      app.innerHTML = `<section class="card empty"><div class="big">🎉</div><p><b>Gotowe! ${cards.length} ${plural(cards.length, 'fiszka', 'fiszki', 'fiszek')}.</b></p>`
        + `<p>Pamiętałeś ${ok} z ${cards.length}${hard ? ` (w tym ${hard} z trudem – ${plural(hard, 'ta wróci', 'te wrócą', 'te wrócą')} szybciej)` : ''}.`
        + ` Te, których nie pamiętałeś, wrócą jutro.</p><a class="btn" href="#/">Wróć do Dziś</a></section>`;
      checkBadges(); return;
    }
    const x = cards[n], a = x.own ? (idx[x.own.art] || {id: x.own.art, title: 'artykuł', domain: 'poz'}) : arts[x.id];
    const q = x.miss ? a.quiz[x.i] : null, ord = q ? order(q.options.length) : [];
    const c = x.own || (q ? {front: q.q, back: `**${L[ord.indexOf(q.correct)]}. ${q.options[q.correct]}**\n\n${q.explain}`} : a.cards[x.i]);
    const dm = domain(a.domain), kc = store.data().cards[x.k] || {};
    const dni = g => { const n = revNext(kc, g).iv; return n === 1 ? 'jutro' : `za ${n} ${plural(n, 'dzień', 'dni', 'dni')}`; };
    if (gone()) return;
    app.innerHTML = `<div class="revtop"><span>${n + 1} / ${cards.length}</span><span class="gbar"><i style="width:${n / cards.length * 100}%"></i></span></div>`
      + `<section class="card flash" style="--h:${dm.hue}"><span class="chip dom" style="--h:${dm.hue}">${dm.icon} ${esc(dm.name)}</span>`
      + (x.own ? ' <span class="chip">🃏 Twoja fiszka</span>' : q ? ' <span class="chip bad">❌ Pytanie z quizu</span>' : '')
      + `<p class="front">${x.own ? esc(c.front) : rich(c.front)}</p>`
      + (q ? `<ol class="qlist">${ord.map(k => `<li>${rich(q.options[k])}</li>`).join('')}</ol><p class="mini">Wybierz w myślach odpowiedź.</p>` : '')
      + `<div id="ans" hidden><hr><div class="backt">${x.own ? esc(c.back).replace(/\n/g, '<br>')
        : String(c.back).split(/\n\n/).map(t => `<p>${rich(t)}</p>`).join('')}</div>`
      + `<p class="mini">z artykułu: <a href="#/a/${encodeURIComponent(a.id)}">${esc(a.title)}</a></p></div>`
      + `<button class="btn soft" id="reveal">Pokaż odpowiedź</button><div class="grade" id="grade" hidden>`
      + `<button class="btn no" data-ok="0">😕 Nie pamiętam<small>${dni(0)}</small></button>`
      + `<button class="btn hard" data-ok="1">🤔 Z trudem<small>${dni(1)}</small></button>`
      + `<button class="btn yes" data-ok="2">🙂 Pamiętam<small>${dni(2)}</small></button></div></section>`;
    $('#reveal').addEventListener('click', () => { $('#ans').hidden = false; $('#reveal').hidden = true; $('#grade').hidden = false; });
    $$('#grade button').forEach(b => b.addEventListener('click', () => {
      const g = +b.dataset.ok; store.reviewCard(x.k, g); if (g) ok++; if (g === 1) hard++; n++; show();
    }));
  };
  show();
}

/* ---------- Quiz z tygodnia (niedziela) ---------- */
async function viewWeekQuiz() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '📆 Quiz z tygodnia', back: true}); tab('');
  const all = await list(), d = store.data(), day = today(), w = weekQs(all, d, day);
  if (!w.arts.length) {
    if (gone()) return;
    app.innerHTML = `<section class="card empty"><div class="big">📆</div><p>W tym tygodniu nie ma jeszcze przeczytanych artykułów.</p>`
      + `<a class="btn soft" href="#/">Wróć do Dziś</a></section>`;
    return;
  }
  const Q = [];
  for (const meta of w.arts) {
    const a = await article(meta.id).catch(() => null);
    /* tasujemy przez order() (Fisher–Yates); sort(() => Math.random() - .5) nie losuje równomiernie */
    const qs = (a?.quiz || []).map((q, qi) => ({...q, from: a.title, aid: a.id, qi}));
    const o = order(qs.length);
    Q.push(...o.slice(0, w.arts.length > 4 ? 2 : 3).map(i => qs[i]));
  }
  { const o = order(Q.length), mixed = o.map(i => Q[i]); Q.length = 0; Q.push(...mixed); }
  if (gone()) return;
  app.innerHTML = '<section class="card quiz" id="wq"></section>';
  quizCard($('#wq'), {id: 'week-' + w.mon, quiz: Q.slice(0, 12)}, () => checkBadges(),
    {title: '📆 Quiz z tygodnia', prev: d.weekQuiz[w.mon] || null, save: (sc, t) => store.saveWeekQuiz(w.mon, sc, t)});
}

/* ---------- 📊 Podsumowanie tygodnia ---------- */
const DAYS_LONG = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const delta = (a, b) => a === b ? '<small class="dl">= bez zmian</small>'
  : `<small class="dl ${a > b ? 'up' : 'down'}">${a > b ? '▲' : '▼'} ${Math.abs(a - b)}</small>`;
async function viewWeek(mon) {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '📊 Podsumowanie tygodnia', back: true}); tab('');
  const all = await list(), d = store.data(), day = today(), cur = monday(day);
  mon = /^\d{4}-\d{2}-\d{2}$/.test(mon || '') ? monday(mon) : cur;
  if (mon > cur) mon = cur;
  const w = weekStats(d, all, mon), p = weekStats(d, all, addDays(mon, -7)), hist = lastWeeks(d, mon, 6);
  const goal = d.settings.goalWeek || 5, mx = Math.max(10, ...w.days.map(x => x.min));
  const range = `${plDate(mon, {day: 'numeric', month: 'short'})} – ${plDate(addDays(mon, 6), {day: 'numeric', month: 'short'})}`;
  const bars = w.days.map(x => {
    const tip = `${DAYS_LONG[weekday(x.d)]}: ${x.min} min, ${x.n} ${plural(x.n, 'artykuł', 'artykuły', 'artykułów')}, ${x.rev} ${plural(x.rev, 'fiszka', 'fiszki', 'fiszek')}`;
    return `<button class="wb${x.d === day ? ' now' : ''}" data-tip="${esc(tip)}" aria-label="${esc(tip)}" style="--v:${x.min / mx}">`
      + `<span class="bv">${x.min || ''}</span><i></i><span class="bl">${DAYS_SHORT[weekday(x.d)]}</span></button>`;
  }).join('');
  const hm = Math.max(goal, ...hist.map(x => x.n), 1);
  const wbars = hist.map(x => {
    const tip = `tydzień od ${plDate(x.mon, {day: 'numeric', month: 'short'})}: ${x.n} ${plural(x.n, 'artykuł', 'artykuły', 'artykułów')}`;
    return `<button class="wb${x.mon === mon ? ' now' : ' past'}" data-tip="${esc(tip)}" aria-label="${esc(tip)}" style="--v:${x.n / hm}">`
      + `<span class="bv">${x.n || ''}</span><i></i><span class="bl">${esc(plDate(x.mon, {day: 'numeric', month: 'numeric'}))}</span></button>`;
  }).join('');
  const fields = Object.entries(w.fields).sort((a, b) => b[1] - a[1])
    .map(([id, n]) => { const x = domain(id); return `<span class="chip dom" style="--h:${x.hue}">${x.icon} ${esc(x.name)} · ${n}</span>`; }).join('');
  const msg = !w.read ? 'Ten tydzień był spokojny – nic straconego. Zacznij od jednego krótkiego artykułu 🌱'
    : w.read >= goal ? `Cel tygodnia osiągnięty (${w.read}/${goal}) – świetna robota! 🎉`
      : `Przeczytane ${w.read} z ${goal}. ${mon === cur ? 'Jeszcze możesz dobić do celu 💪' : 'Następny tydzień będzie lepszy 💪'}`;
  if (gone()) return;
  app.innerHTML = `<div class="wnav"><a class="hb" href="#/tydzien/${addDays(mon, -7)}" aria-label="Poprzedni tydzień">‹</a>`
    + `<b>${esc(range)}</b>${mon < cur ? `<a class="hb" href="#/tydzien/${addDays(mon, 7)}" aria-label="Następny tydzień">›</a>` : '<span></span>'}</div>`
    + `<section class="card"><p style="margin:0">${msg}</p></section>`
    + `<div class="stats"><div class="stat"><b>${w.read}</b><small>${plural(w.read, 'artykuł', 'artykuły', 'artykułów')}</small>${delta(w.read, p.read)}</div>`
    + `<div class="stat"><b>${w.min}</b><small>minut lektury</small>${delta(w.min, p.min)}</div>`
    + `<div class="stat"><b>${w.rev}</b><small>powtórzonych fiszek</small>${delta(w.rev, p.rev)}</div></div>`
    + '<p class="mini center" style="margin:-6px 0 0">▲▼ – zmiana wobec poprzedniego tygodnia</p>'
    + `<section class="card"><h2 class="ch">⏱️ Minuty lektury dzień po dniu</h2><div class="wchart">${bars}</div>`
    + `<p class="mini wtip" id="tip1">Dotknij słupka, żeby zobaczyć szczegóły.</p></section>`
    + `<section class="card"><h2 class="ch">📚 Artykuły w ostatnich 6 tygodniach</h2><div class="wchart six" style="--g:${goal / hm}">`
    + `<span class="goal-line"><em>cel ${goal}</em></span>${wbars}</div><p class="mini wtip" id="tip2">Linia przerywana = Twój cel tygodniowy.</p></section>`
    + `<section class="card"><h2 class="ch">🧩 Quizy</h2><p style="margin:0">${w.quizPct === null ? 'W tym tygodniu bez quizów po artykułach.'
      : `Średni wynik quizów po artykułach: <b>${w.quizPct}%</b>${p.quizPct !== null ? ` (tydzień wcześniej: ${p.quizPct}%)` : ''}.`}</p>`
    + `<p style="margin:6px 0 0">Quiz z tygodnia: ${w.weekQuiz ? `<b>${w.weekQuiz.best}/${w.weekQuiz.total}</b>` : 'jeszcze nie'}</p>`
    + (mon === cur ? '<a class="btn soft" href="#/quiz-tygodnia">📆 Quiz z tygodnia</a>' : '') + '</section>'
    + (fields ? `<section class="card"><h2 class="ch">🗂️ Dziedziny w tym tygodniu</h2><div class="chips">${fields}</div></section>` : '');
  $$('.wchart', app).forEach((ch, i) => $$('.wb', ch).forEach(b => b.addEventListener('click', () => {
    $$('.wb', ch).forEach(x => x.classList.toggle('sel', x === b)); $('#tip' + (i + 1)).textContent = b.dataset.tip;
  })));
}

/* ---------- 🖍️ Wszystkie zakreślenia ---------- */
let hlF = 'all';
async function viewHighlights() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '🖍️ Zakreślenia', back: true}); tab('');
  const idx = Object.fromEntries((await list()).map(m => [m.id, m])), H = store.data().hl;
  const items = Object.entries(H).flatMap(([id, l]) => store.hlNorm(l).map(h => ({...h, id}))).filter(h => idx[h.id]);
  const used = COLORS.filter(x => items.some(h => h.c === x.c));
  const shown = items.filter(h => hlF === 'all' || h.c === hlF);
  const byArt = [...new Set(shown.map(h => h.id))].sort((x, y) => idx[y].date.localeCompare(idx[x].date));
  if (gone()) return;
  app.innerHTML = `<div class="seg" role="toolbar"><button data-f="all" aria-pressed="${hlF === 'all'}">Wszystkie · ${items.length}</button>`
    + used.map(x => `<button data-f="${x.c}" aria-pressed="${hlF === x.c}"><i class="sw8" data-c="${x.c}"></i>${esc(hlName(x.c))} · `
      + `${items.filter(h => h.c === x.c).length}</button>`).join('') + '</div>'
    + (byArt.length ? byArt.map(id => `<section class="card hlart"><a class="ht" href="#/a/${encodeURIComponent(id)}">${esc(idx[id].title)} ›</a>`
      + shown.filter(h => h.id === id).map(h => `<blockquote class="q" data-c="${h.c}">${esc(h.t)}<small>${esc(hlName(h.c))}</small></blockquote>`).join('')
      + '</section>').join('')
      : `<section class="card empty"><div class="big">🖍️</div><p>Jeszcze nic nie zakreśliłeś.</p><p class="mini">W artykule zaznacz palcem zdanie `
        + `i wybierz kolor – tu zobaczysz wszystko w jednym miejscu, np. same zielone „Na LEK” przed egzaminem.</p></section>`);
  $$('.seg button', app).forEach(b => b.addEventListener('click', () => { hlF = b.dataset.f; viewHighlights(); }));
}

/* ---------- 📄 Notatki do pliku + kopia zapasowa ---------- */
const download = (name, text, type) => {
  const u = URL.createObjectURL(new Blob([text], {type})), l = document.createElement('a');
  l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
};
/* 🃏 Eksport fiszek do Anki: plik tekstowy rozdzielany tabulatorami, z nagłówkami, które Anki rozumie od wersji 2.1.50.
   Kolumny: przód, tył, znaczniki. Pogrubienia i kursywa idą jako HTML, bo Anki je wyświetli. */
function ankiRow(front, back, tags) {
  const html = t => esc(String(t || '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/_(.+?)_/g, '<i>$1</i>')
    .replace(/\r?\n/g, '<br>').replace(/\t/g, ' ').trim();
  return [html(front), html(back), tags.join(' ')].join('\t');
}
async function ankiFile() {
  const d = store.data(), all = await list(), byId = Object.fromEntries(all.map(a => [a.id, a]));
  const st = await study().catch(() => ({}));
  const keys = Object.keys(d.cards || {});
  const ids = [...new Set(keys.filter(k => !k.startsWith('mine#')).map(k => parse(k.startsWith('quiz#') ? k.slice(5) : k).id))];
  const arts = {}; /* 🛟 B9d: równolegle, nie jeden po drugim */
  const chce = ids.filter(id => byId[id]);
  const maja = await Promise.all(chce.map(id => article(id).catch(() => null)));
  chce.forEach((id, i) => { arts[id] = maja[i]; });
  const rows = [], tagOf = id => ['dawka-wiedzy', (domain(byId[id]?.domain || '').name || '').toLowerCase().replace(/\s+/g, '-')].filter(Boolean);
  let pom = 0, moje = 0, zwy = 0;
  for (const k of keys) {
    if (k.startsWith('mine#')) { const c = d.mine[k]; if (c) { rows.push(ankiRow(c.front, c.back, ['dawka-wiedzy', 'moje'])); moje++; } continue; }
    if (k.startsWith('quiz#')) {
      const {id, i} = parse(k.slice(5)), q = st[id]?.quiz?.[i] || arts[id]?.quiz?.[i];
      if (!q) continue;
      rows.push(ankiRow(q.q + '\n\n' + q.options.map((o, j) => `${L[j]}. ${o}`).join('\n'),
        `**${L[q.correct]}. ${q.options[q.correct]}**\n\n${q.explain}`, [...tagOf(id), 'pytanie-z-quizu'])); pom++; continue;
    }
    const {id, i} = parse(k), c = arts[id]?.cards?.[i];
    if (c) { rows.push(ankiRow(c.front, c.back, tagOf(id))); zwy++; }
  }
  const head = ['#separator:tab', '#html:true', '#deck:Dawka Wiedzy', '#notetype:Basic', '#columns:Przód\tTył\tZnaczniki', '#tags column:3'];
  return {text: head.join('\n') + '\n' + rows.join('\n') + '\n', n: rows.length, zwy, pom, moje};
}

async function viewExport() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '📄 Notatki i kopia', back: true}); tab('');
  const all = await list(), d = store.data();
  const ids = all.map(a => a.id).filter(id => store.noteOf(id) || store.hlOf(id).length || store.myCardsOf(id).length);
  const byId = Object.fromEntries(all.map(a => [a.id, a]));
  const md = ['# Dawka Wiedzy – moje notatki', `_${plDate(today(), {day: 'numeric', month: 'long', year: 'numeric'})}_`, ''];
  const html = ids.map(id => {
    const a = byId[id], hl = store.hlOf(id), my = store.myCardsOf(id), n = store.noteOf(id);
    md.push(`## ${a.title}`, `${plDate(a.date, {day: 'numeric', month: 'long', year: 'numeric'})} · ${domain(a.domain).name}`, '');
    if (n) md.push('**Notatki:**', n, '');
    if (hl.length) { md.push('**Zakreślenia:**'); COLORS.forEach(c => hl.filter(h => h.c === c.c).forEach(h => md.push(`- [${hlName(c.c)}] ${h.t}`))); md.push(''); }
    if (my.length) { md.push('**Moje fiszki:**'); my.forEach(c => md.push(`- ${c.front} → ${c.back}`)); md.push(''); }
    return `<section class="card exp"><h2>${esc(a.title)}</h2><p class="mini">${esc(plDate(a.date, {day: 'numeric', month: 'long'}))} · `
      + `${esc(domain(a.domain).name)}</p>${n ? `<h3>📝 Notatki</h3><p class="nt">${esc(n)}</p>` : ''}`
      + (hl.length ? `<h3>🖍️ Zakreślenia</h3>${COLORS.filter(c => hl.some(h => h.c === c.c)).map(c => hl.filter(h => h.c === c.c)
        .map(h => `<blockquote class="q" data-c="${c.c}">${esc(h.t)}<small>${esc(hlName(c.c))}</small></blockquote>`).join('')).join('')}` : '')
      + (my.length ? `<h3>🃏 Moje fiszki</h3><ul>${my.map(c => `<li><b>${esc(c.front)}</b> – ${esc(c.back)}</li>`).join('')}</ul>` : '')
      + '</section>';
  }).join('');
  if (gone()) return;
  app.innerHTML = `<section class="card noprint"><h2 class="ch">📄 Notatki do pliku</h2><p class="mini" style="margin:0 0 8px">Wszystkie notatki, zakreślenia `
    + `i Twoje fiszki z ${ids.length} ${plural(ids.length, 'artykułu', 'artykułów', 'artykułów')} – do nauki przed LEK-iem.</p>`
    + `<div class="two"><button class="btn soft" id="pdf">🖨️ PDF / druk</button><button class="btn soft" id="md">⬇️ Plik tekstowy</button></div></section>`
    + `<section class="card noprint"><h2 class="ch">💾 Kopia zapasowa</h2><p class="mini" style="margin:0 0 8px">Cały Twój postęp (przeczytane, quizy, fiszki, `
    + `notatki, zakreślenia, ustawienia) w jednym pliku. Wczytanie kopii <b>łączy</b> ją z tym, co jest w telefonie – nic nie ginie.</p>`
    + `<div class="two"><button class="btn soft" id="bk">⬇️ Zapisz kopię</button><label class="btn soft">⬆️ Wczytaj kopię<input type="file" id="rs" `
    + `accept=".json,application/json" hidden></label></div></section>`
    + `<section class="card noprint"><h2 class="ch">🃏 Fiszki do Anki</h2><p class="mini" style="margin:0 0 8px">Wszystkie Twoje fiszki `
    + `(z artykułów, własne i pomylone pytania z quizów) jako plik do wczytania w Anki: <b>Plik → Importuj</b>. `
    + `Trafią do talii „Dawka Wiedzy”, ze znacznikiem dziedziny. Odstępy powtórek zaczynają się w Anki od nowa.</p>`
    + `<button class="btn soft" id="anki">⬇️ Pobierz plik dla Anki</button></section>`
    + (cloud?.currentUser() ? `<section class="card noprint"><h2 class="ch">🔒 Prywatne artykuły</h2><p class="mini" style="margin:0 0 8px">`
      + (privList().length ? `Masz ich ${privList().length} – to treści, których nie wolno udostępniać dalej, więc są wyłącznie `
        + 'w Twojej chmurze, nigdy w repozytorium. ' : 'Tu wczytasz artykuły, których nie wolno udostępniać dalej – ich treść trafi '
        + 'wyłącznie do Twojej chmury, nigdy do repozytorium. ')
      + 'Plik dostajesz ode mnie; wczytanie <b>dokłada</b> artykuły do tych, które już masz.</p>'
      + `<div class="two"><label class="btn soft">⬆️ Wczytaj prywatne artykuły<input type="file" id="privIn" accept=".json,application/json" hidden></label>`
      + (privList().length ? '<button class="btn soft" id="priv">⬇️ Zapisz do pliku</button>' : '') + '</div></section>' : '')
    + (ids.length ? html : '<section class="card empty"><div class="big">📝</div><p>Jeszcze nie ma notatek ani zakreśleń.</p></section>');
  $('#pdf').addEventListener('click', () => print());
  $('#anki').addEventListener('click', async () => {
    const b = $('#anki'); b.disabled = true; b.textContent = '⏳ Zbieram fiszki…';
    try {
      const f = await ankiFile();
      if (!f.n) toast('Nie masz jeszcze żadnych fiszek – przeczytaj artykuł, a pojawią się następnego dnia.');
      else { download(`dawka-wiedzy-anki-${today()}.txt`, f.text, 'text/tab-separated-values');
        toast(`✓ ${f.n} ${plural(f.n, 'fiszka', 'fiszki', 'fiszek')}: ${f.zwy} z artykułów, `
          + `${f.moje} ${plural(f.moje, 'własna', 'własne', 'własnych')}, ${f.pom} ${plural(f.pom, 'z quizu', 'z quizów', 'z quizów')}`); }
    } catch (e) { toast('Nie udało się przygotować pliku: ' + e.message); }
    b.disabled = false; b.textContent = '⬇️ Pobierz plik dla Anki';
  });
  $('#md').addEventListener('click', () => download(`dawka-wiedzy-notatki-${today()}.md`, md.join('\n'), 'text/markdown'));
  $('#privIn')?.addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    const lab = e.target.closest('label'), txt = lab.firstChild;
    txt.textContent = '⏳ Wysyłam do chmury…';
    try {
      const j = JSON.parse(await f.text());
      const arts = j.articles || (Array.isArray(j) ? j : [j]);
      const {put} = await import('./private.js');
      const r = await put(arts, j.packs || []);
      setPrivate(await import('./private.js')); /* spis trzeba złożyć na nowo – doszły nowe artykuły */
      toast(`Wczytano ${r.dodane} ${plural(r.dodane, 'artykuł', 'artykuły', 'artykułów')} ✓ Razem: ${r.razem}`);
      await viewExport();
      return;
    } catch (err) { toast('Nie udało się wczytać: ' + err.message); }
    txt.textContent = '⬆️ Wczytaj prywatne artykuły';
    e.target.value = '';
  });
  $('#priv')?.addEventListener('click', async () => {
    const b = $('#priv'); b.disabled = true; b.textContent = '⏳ Pobieram z chmury…';
    try {
      const arts = [];
      for (const m of privList()) { const a = await article(m.id).catch(() => null); if (a) arts.push(a); }
      download(`dawka-wiedzy-prywatne-${today()}.json`, JSON.stringify({app: 'dawka-wiedzy-priv', v: 1, articles: arts}), 'application/json');
      toast(`Zapisano ${arts.length} ${plural(arts.length, 'artykuł', 'artykuły', 'artykułów')} ✓`);
    } catch (e) { toast('Nie udało się: ' + e.message); }
    b.disabled = false; b.textContent = '⬇️ Zapisz do pliku';
  });
  $('#bk').addEventListener('click', () => download(`dawka-wiedzy-kopia-${today()}.json`, JSON.stringify({app: 'dawka-wiedzy', v: 1, data: d}), 'application/json'));
  $('#rs').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text()), x = j.data || j;
      if (!x || typeof x !== 'object' || !x.settings) throw new Error('to nie jest kopia Dawki Wiedzy');
      const {merge} = await import('./merge.js');
      store.importData(merge(store.data(), x)); toast('Kopia wczytana i połączona ✓'); viewExport();
    } catch (err) { toast('Nie udało się wczytać: ' + err.message); }
  });
}

/* ---------- 🎯 Tryb LEK: random questions from all articles ---------- */
const lekOpt = {dom: 'all', n: 20, src: 'all'};
async function viewLek(dom) {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '🎯 Tryb LEK', back: true}); tab('');
  if (dom) lekOpt.dom = DOMAINS.some(x => x.id === dom) ? dom : 'all';
  const all = (await list()).filter(a => a.date <= today()), st = await study(), d = store.data();
  const pool = o => all.filter(a => (o.dom === 'all' || a.domain === o.dom) && (o.src === 'all' || store.isRead(a.id)))
    .flatMap(a => (st[a.id]?.quiz || []).map((q, qi) => ({...q, from: a.title, aid: a.id, qi, dom: a.domain})));
  const doms = DOMAINS.filter(x => all.some(a => a.domain === x.id)), runs = (d.lek || []).slice(-5).reverse();
  const draw = () => {
    const P = pool(lekOpt), n = Math.min(lekOpt.n, P.length);
    const b = (k, v, l) => `<button data-lk="${k}" data-lv="${esc(String(v))}" aria-pressed="${lekOpt[k] === v}">${l}</button>`;
    if (gone()) return;
    app.innerHTML = `<section class="card set lek"><p class="mini" style="margin:0 0 8px">Losowe pytania z artykułów – jak na egzaminie: odpowiedzi `
      + `w losowej kolejności, wyjaśnienie po każdej. Błędne wracają w powtórkach.</p><p class="lbl2">Dziedzina</p>`
      + `<div class="seg wrap">${b('dom', 'all', 'Wszystkie')}${doms.map(x => b('dom', x.id, x.icon + ' ' + esc(x.name))).join('')}</div>`
      + `<div class="it"><span>Pytania</span><div class="opts">${b('src', 'all', 'Wszystkie')}${b('src', 'read', 'Z przeczytanych')}</div></div>`
      + `<div class="it"><span>Ile pytań</span><div class="opts">${[10, 20, 30].map(x => b('n', x, String(x))).join('')}</div></div>`
      + (n ? `<button class="btn" id="lekGo">Start – ${n} ${plural(n, 'pytanie', 'pytania', 'pytań')}</button>`
        : '<p class="mini">Brak pytań w tym wyborze – zmień dziedzinę albo wybierz „Wszystkie”.</p>')
      + (n && P.length < lekOpt.n ? `<p class="mini">Na razie w bazie: ${P.length} ${plural(P.length, 'pytanie', 'pytania', 'pytań')} – `
        + 'z każdym artykułem przybywa 5.</p>' : '') + '</section>'
      + (runs.length ? `<section class="card"><h2 class="ch">Ostatnie podejścia</h2>${runs.map(r => `<p class="lrun"><span>`
        + `${esc(plDate(r.at, {day: 'numeric', month: 'short'}))} · ${esc(r.dom === 'all' ? 'wszystkie dziedziny' : domain(r.dom).name)}</span>`
        + `<b>${r.s}/${r.t} · ${Math.round(r.s / r.t * 100)}%</b></p>`).join('')}</section>` : '');
    $$('[data-lk]', app).forEach(x => x.addEventListener('click', () => {
      const k = x.dataset.lk; lekOpt[k] = k === 'n' ? +x.dataset.lv : x.dataset.lv; draw();
    }));
    $('#lekGo')?.addEventListener('click', () => {
      const Q = order(P.length).slice(0, n).map(i => P[i]), dm = lekOpt.dom;
      if (gone()) return;
      app.innerHTML = '<section class="card quiz" id="lq"></section>';
      quizCard($('#lq'), {id: 'lek', quiz: Q}, () => checkBadges(), {title: '🎯 Tryb LEK', prev: null,
        save: (sc, t) => store.saveLek(dm, sc, t), onAnswer: (q, ok) => store.lekAnswer(q.dom, ok)});
      $('#lq [data-go]')?.click(); scrollTo(0, 0);
    });
  };
  draw();
}

/* ---------- ⚡ Szybka powtórka: only the summaries, one under another ---------- */
let qrDom = 'all', qrRead = true;
async function viewQuick() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '⚡ Szybka powtórka', back: true}); tab('');
  const all = (await list()).filter(a => a.date <= today()), st = await study();
  const doms = DOMAINS.filter(x => all.some(a => a.domain === x.id));
  const shown = all.filter(a => (qrDom === 'all' || a.domain === qrDom) && (!qrRead || store.isRead(a.id)));
  const ul = (t, l) => l?.length ? `<h3>${t}</h3><ul>${l.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : '';
  if (gone()) return;
  app.innerHTML = '<p class="mini" style="margin:0 0 8px">Same podsumowania – wnioski, praktyka i bezpieczeństwo – jedno pod drugim. Np. przed dyżurem.</p>'
    + `<div class="seg" role="toolbar"><button data-r="1" aria-pressed="${qrRead}">✓ Przeczytane</button>`
    + `<button data-r="0" aria-pressed="${!qrRead}">Wszystkie</button></div><div class="seg" role="toolbar">`
    + `<button data-d="all" aria-pressed="${qrDom === 'all'}">Każda dziedzina</button>`
    + doms.map(x => `<button data-d="${x.id}" aria-pressed="${qrDom === x.id}">${x.icon} ${esc(x.name)}</button>`).join('') + '</div>'
    + (shown.length ? shown.map(a => { const s = st[a.id] || {}, dm = domain(a.domain);
      return `<section class="card sum quick"><a class="ht" href="#/a/${encodeURIComponent(a.id)}">${dm.icon} ${esc(a.title)} ›</a>`
        + ul('🎯 Najważniejsze wnioski', s.keyPoints) + ul('🩺 Co to zmienia w praktyce', s.practice) + ul('⚠️ Bezpieczeństwo', s.safety) + '</section>';
    }).join('') : `<section class="card empty"><div class="big">⚡</div><p>${qrRead ? 'Nie ma tu jeszcze przeczytanych artykułów – wybierz „Wszystkie”.'
      : 'Brak artykułów w tej dziedzinie.'}</p></section>`);
  $$('[data-r]', app).forEach(b => b.addEventListener('click', () => { qrRead = b.dataset.r === '1'; viewQuick(); }));
  $$('[data-d]', app).forEach(b => b.addEventListener('click', () => { qrDom = b.dataset.d; viewQuick(); }));
}

/* ---------- 📖 Słowniczek ---------- */
let gq = '';
/* 🎧 Lektor: what is recorded, what is on the phone; below – the voice samples (scripts/tts-probki.mjs → audio/probki/glosy.json) */
async function viewVoices() {
  const gone = painter(); /* 🛟 B6: nie rysuj, jeśli w międzyczasie weszliśmy gdzie indziej */
  header({title: '🎧 Lektor', back: true}); tab('');
  const [man, all, saved] = await Promise.all([pl.manifest(), list().catch(() => []), pl.savedList()]);
  const items = man.items || {}, n = all.filter(a => items[a.id]).length;
  const byUrl = Object.fromEntries(Object.entries(items).map(([id, it]) => [it.url, id])), title = id => all.find(a => a.id === id)?.title || id;
  const total = saved.reduce((s, x) => s + x.kb, 0);
  let html = `<section class="card"><h2 class="ch">🎧 Lektor</h2><p style="margin:0 0 6px">Nagrane artykuły: <b>${n} z ${all.length}</b>`
    + `${man.voice ? ` · głos ${esc(man.voice.split('-').slice(2).join(' '))}` : ''}.</p><p class="mini" style="margin:0">Przycisk „🎧 Posłuchaj” jest na górze artykułu. `
    + 'Nagranie gra dalej, gdy przechodzisz do innych ekranów albo zablokujesz telefon – sterujesz nim z ekranu blokady i słuchawek. '
    + 'Nowe artykuły robot nagrywa sam, zwykle w ciągu godziny od dodania.</p></section>'
    + `<section class="card set"><h2>📱 Na telefonie (offline)</h2>${saved.length ? saved.map(x => `<div class="it"><span>${esc(title(byUrl[x.url]))}`
      + `<small>${(x.kb / 1024).toFixed(1).replace('.', ',')} MB</small></span><button class="lsoff" data-drop="${esc(x.url)}">🗑️</button></div>`).join('')
      + `<p class="mini" style="margin:8px 0 0">Razem ${(total / 1024).toFixed(1).replace('.', ',')} MB.</p>`
      : '<p class="mini" style="margin:0">Nic jeszcze nie pobrano. W artykule: „⬇️ Na offline” – np. przed jazdą bez zasięgu.</p>'}</section>`;
  let d = null;
  try { const r = await fetch('audio/probki/glosy.json', {cache: 'no-cache'}); if (r.ok) d = await r.json(); } catch (e) { d = null; }
  if (d?.voices?.length) {
    const nm = v => v.name.split('-').pop(), g = v => v.gender === 'MALE' ? '👨 męski' : v.gender === 'FEMALE' ? '👩 kobiecy' : '';
    html += `<details class="card"><summary><b>🎙️ Próbki głosów</b></summary><p class="mini">Ten sam fragment w różnych głosach: <i>„${esc(d.text)}”</i></p>`
      + d.voices.filter(v => v.file).map(v => `<div class="voice"><b>${esc(v.kind)} ${esc(nm(v))}</b> <span class="mini">${g(v)}`
        + `${man.voice === v.name ? ' · ✓ wybrany' : ''}</span><audio controls preload="none" src="audio/probki/${encodeURIComponent(v.file)}"></audio></div>`).join('')
      + '</details>';
  }
  if (gone()) return;
  app.innerHTML = html;
  $$('[data-drop]', app).forEach(b => b.addEventListener('click', async () => { await pl.dropOffline(b.dataset.drop); toast('Usunięto z telefonu'); viewVoices(); }));
}

function viewGlossary() {
  header({title: '📖 Słowniczek', back: true}); tab('');
  const keys = Object.keys(GLOSS).sort((a, b) => a.localeCompare(b, 'pl', {sensitivity: 'base'}));
  const draw = () => {
    const q = norm(gq.trim());
    const hits = keys.filter(k => !q || norm(k + ' ' + GLOSS[k]).includes(q));
    $('#gl').innerHTML = hits.length ? hits.map(k => `<div class="gi"><b>${esc(k)}</b><span>${esc(GLOSS[k])}</span></div>`).join('')
      : '<p class="mini">Nie ma takiego hasła. Napisz do Claude, co dodać 🙂</p>';
  };
  app.innerHTML = `<div class="search"><span>🔎</span><input type="search" id="gq" placeholder="Szukaj skrótu lub słowa…" value="${esc(gq)}" `
    + `aria-label="Szukaj w słowniczku"></div><section class="card glist" id="gl"></section>`
    + `<p class="mini center">${keys.length} haseł · w artykułach skróty są podkreślone kropkami – dotknij, żeby zobaczyć wyjaśnienie.</p>`;
  draw();
  $('#gq').addEventListener('input', e => { gq = e.target.value; draw(); });
}

/* ---------- Ustawienia ---------- */
const opt = (k, val, label) => `<button data-k="${k}" data-v="${esc(JSON.stringify(val))}" aria-pressed="${JSON.stringify(store.settings()[k]) === JSON.stringify(val)}">${label}</button>`;
const sw = (k, label, sub = '') => `<div class="it"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span>`
  + `<button class="sw" role="switch" data-sw="${k}" aria-checked="${!!store.settings()[k]}" aria-label="${esc(label)}"></button></div>`;
function viewSettings() {
  header({title: 'Ustawienia'}); tab('settings');
  const s = store.settings();
  const W = [[0, 'Mniej'], [1, 'Normalnie'], [2, 'Więcej']];
  const order = [1, 2, 3, 4, 5, 6, 0];
  app.innerHTML = accountCard() + pushCard()
    + `<a class="card cloudtip" href="#/lektor">🎧 <span><b>Lektor</b> – artykuły czytane na głos, nagrania na offline.</span> ›</a>`
    + `<section class="card set"><h2>📖 Czytanie</h2>`
    + `<div class="it"><span>Rozmiar tekstu</span><div class="opts">${opt('size', 1, 'A−')}${opt('size', 2, 'A')}${opt('size', 3, 'A+')}${opt('size', 4, 'A++')}</div></div>`
    + `<div class="it"><span>Motyw</span><div class="opts">${opt('theme', 'auto', 'Auto')}`
    + `${opt('theme', 'light', 'Jasny')}${opt('theme', 'sepia', 'Sepia')}${opt('theme', 'dark', 'Ciemny')}</div></div>`
    + `<div class="it"><span>Czcionka tekstu</span><div class="opts">${opt('font', 'serif', 'Książkowa')}${opt('font', 'sans', 'Prosta')}</div></div>`
    + sw('showEn', 'Przyciski „EN” przy akapitach', 'Podgląd oryginału, żeby porównać tłumaczenie') + '</section>'
    + `<section class="card set"><h2>⏰ Twój dzień</h2><p class="mini newset">🗓️ Czas czytania, dni, dłuższe lektury i wszystko w „Treściach” `
    + `działa od <b>nowych</b> artykułów: automat układa je w czwartek nad ranem na kolejny tydzień (ustawienia odczytuje w środę wieczorem). `
    + `Godziny powiadomień i wygląd działają od razu.</p>`
    + `<div class="it"><span>Czas na czytanie<small>Od tego zależy długość artykułów</small></span><div class="opts">`
    + `${opt('minutes', 10, '10 min')}${opt('minutes', 20, '20 min')}${opt('minutes', 30, '30 min')}</div></div>`
    + `<div class="it"><span>Artykuł dnia o godzinie</span><input type="time" data-t="pushAt" value="${esc(s.pushAt)}"></div>`
    + sw('remindOn', 'Przypomnienie wieczorem', 'Tylko gdy artykuł nie jest jeszcze przeczytany')
    + `<div class="it"${s.remindOn ? '' : ' hidden'}><span>Przypomnienie o godzinie</span><input type="time" data-t="remindAt" value="${esc(s.remindAt)}"></div>`
    + `<div class="it"><span>Dni z artykułem</span><div class="days">${order.map(d => `<button data-day="${d}" aria-pressed="${s.days.includes(d)}">${DAYS_SHORT[d]}</button>`).join('')}</div></div>`
    + sw('sundayQuiz', 'Niedziela = quiz z tygodnia', 'Zamiast nowego artykułu krótkie powtórzenie')
    + `<div class="it"><span>Dłuższe lektury<small>Ponad Twój czas dzienny – tylko gdy naprawdę warto</small></span><div class="opts">`
    + `${opt('longPerWeek', 0, 'Nie')}${opt('longPerWeek', 1, '1× / tydz.')}${opt('longPerWeek', 2, '2× / tydz.')}</div></div>`
    + `<div class="it"${s.longPerWeek ? '' : ' hidden'}><span>Najchętniej w dzień</span><div class="days">`
    + `${order.map(d => opt('longDay', d, DAYS_SHORT[d])).join('')}</div></div></section>`
    + `<section class="card set" id="pause"><h2>⏸️ Przerwa na nadrabianie</h2><p class="mini" style="margin:0 0 8px">Gdy zaległości rosną: `
    + `zamiast artykułu dnia dostajesz po kolei najstarsze nieprzeczytane, automat nie dokłada nowych artykułów (od najbliższego tygodnia), `
    + `nie ma wieczornych przypomnień, a dni przerwy nie przerywają serii. Wszystkie artykuły czekają w zakładce 🗃️ Działy.</p>`
    + (s.pause ? `<p style="margin:0 0 8px">Włączona od <b>${esc(plDate(s.pause))}</b>.</p><button class="btn" data-pause="0">▶️ Zakończ przerwę</button>`
      : '<button class="btn soft" data-pause="1">⏸️ Włącz przerwę</button>') + '</section>'
    + `<section class="card set"><h2>🔁 Powtórki fiszek</h2><div class="it"><span>Najwyżej dziennie<small>Reszta poczeka na kolejne dni</small></span>`
    + `<div class="opts">${opt('revMax', 20, '20')}${opt('revMax', 30, '30')}${opt('revMax', 50, '50')}${opt('revMax', 0, 'Bez limitu')}</div></div>`
    + `<div class="it"><span>Nowych dziennie<small>Fiszki z nowych artykułów i błędy z quizów</small></span>`
    + `<div class="opts">${opt('newMax', 10, '10')}${opt('newMax', 15, '15')}${opt('newMax', 20, '20')}${opt('newMax', 0, 'Bez limitu')}</div></div>`
    + `<p class="mini" style="margin:4px 0 0">Najpierw wracają fiszki, które już znasz (żeby nie wypadły z pamięci), potem nowe.</p></section>`
    + `<section class="card set"><h2>🎯 Cele</h2><div class="it"><span>Artykułów w tygodniu</span><div class="opts">`
    + [3, 4, 5, 6, 7].map(n => opt('goalWeek', n, String(n))).join('') + `</div></div><div class="it"><span>Artykułów w miesiącu</span><div class="opts">`
    + [10, 15, 20, 25].map(n => opt('goalMonth', n, String(n))).join('') + `</div></div>`
    + `<p class="mini" style="margin:4px 0 0">🛡️ Raz w tygodniu jeden opuszczony dzień nie przerywa serii (dzień ochronny).</p></section>`
    + `<section class="card set"><h2>🧭 Treści</h2><div class="split"><span>🧱 Podstawy ${s.basics}%</span><span>✨ Nowości ${100 - s.basics}%</span></div>`
    + `<input type="range" min="20" max="80" step="10" value="${s.basics}" id="basics" aria-label="Proporcja podstaw i nowości">`
    + `<p class="mini" style="margin:2px 0 8px">Podstawy: patofizjologia, farmakologia, diagnostyka i leczenie najczęstszych stanów. `
    + `Nowości: zmiany w wytycznych i ważne badania.</p>`
    /* 15 dziedzin to pół ekranu, a zmienia się je raz na kilka miesięcy – chowamy je w rozwijanej sekcji.
       Nazwa dziedziny ma własny wiersz, bo przy 9 z 15 przyciski i tak łamały się na dwie linie i wyglądało to nierówno. */
    + `<details class="fold"><summary>🧪 Ile czego czytać – ${DOMAINS.length} dziedzin`
      + `<small>${DOMAINS.filter(d => (s.weights[d.id] ?? 1) === 2).length} × więcej · `
      + `${DOMAINS.filter(d => (s.weights[d.id] ?? 1) === 0).length} × mniej</small></summary>`
    + DOMAINS.map(d => `<div class="dom"><span>${d.icon} ${esc(d.name)}</span><div class="opts">`
      + W.map(([w, l]) => `<button data-w="${d.id}" data-wv="${w}" aria-pressed="${(s.weights[d.id] ?? 1) === w}">${l}</button>`).join('') + '</div></div>').join('')
    + '</details>'
    + sw('quiz', 'Quiz po artykule', '5 pytań w stylu LEK-u z wyjaśnieniami') + '</section>'
    + `<section class="card set"><details class="fold plain"><summary>🖍️ Kolory zakreślacza<small>Znaczenie każdego koloru</small></summary>`
    + `<p class="mini" style="margin:0 0 6px">Możesz zmienić znaczenie każdego koloru `
    + `(puste pole = domyślne).</p>${COLORS.map(x => `<div class="it hln"><span><i class="sw8" data-c="${x.c}"></i></span>`
      + `<input type="text" data-hln="${x.c}" maxlength="28" placeholder="${esc(x.name)}" value="${esc(s.hlNames?.[x.c] || '')}"></div>`).join('')}</details></section>`
    + wishCard()
    + `<section class="card set"><h2>🙂 O Tobie</h2><div class="it"><span>Jak się do Ciebie zwracać</span>`
    + `<input type="text" id="name" maxlength="24" placeholder="np. Mati" value="${esc(s.name)}"></div></section>`
    + `<p class="mini" style="text-align:center">Dawka Wiedzy · ${VERSION}<br>Artykuły z licencjami Creative Commons, przetłumaczone przez AI.</p>`;
  wireAccount(); wirePush(); wirePause(viewSettings); wireWishes(viewSettings);
  $$('[data-k]', app).forEach(b => b.addEventListener('click', () => {
    store.setSetting(b.dataset.k, JSON.parse(b.dataset.v)); applyLook(); viewSettings();
  }));
  $$('[data-sw]', app).forEach(b => b.addEventListener('click', () => {
    store.setSetting(b.dataset.sw, !store.settings()[b.dataset.sw]); applyLook(); viewSettings();
  }));
  $$('[data-t]', app).forEach(i => i.addEventListener('change', () => { if (i.value) { store.setSetting(i.dataset.t, i.value); toast('Zapisano ✓'); } }));
  $$('[data-day]', app).forEach(b => b.addEventListener('click', () => {
    const d = +b.dataset.day, cur = store.settings().days;
    const nx = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d];
    if (!nx.length) { toast('Zostaw przynajmniej jeden dzień 🙂'); return; }
    store.setSetting('days', nx); viewSettings();
  }));
  $$('[data-w]', app).forEach(b => b.addEventListener('click', () => { store.setWeight(b.dataset.w, +b.dataset.wv); viewSettings(); }));
  const r = $('#basics');
  r.addEventListener('input', () => { $('.split', app).innerHTML = `<span>🧱 Podstawy ${r.value}%</span><span>✨ Nowości ${100 - r.value}%</span>`; });
  r.addEventListener('change', () => store.setSetting('basics', +r.value));
  $('#name').addEventListener('change', e => store.setSetting('name', e.target.value.trim()));
  $$('[data-hln]', app).forEach(i => i.addEventListener('change', () => {
    store.setSetting('hlNames', {...store.settings().hlNames, [i.dataset.hln]: i.value.trim()}); toast('Zapisano ✓');
  }));
}

/* ---------- konto (Firebase) ---------- */
function accountCard() {
  const u = cloud?.currentUser();
  if (!cloud || !cloud.isReady()) return `<section class="card set acct"><h2>☁️ Konto</h2><p class="mini">${cloud ? 'Łączenie…'
    : 'Chmura jest teraz niedostępna (brak internetu?). Wszystko zapisuje się na tym telefonie.'}</p></section>`;
  if (u) {
    const p = cloud.cloudProblem();
    /* 📏 największy dokument wobec limitu Firestore (1 MB) – dane rosną latami, więc lepiej to widzieć z wyprzedzeniem */
    const sz = cloud.sizes ? cloud.sizes(store.data()) : null;
    const pct = sz ? Math.round(sz.max / 1048576 * 100) : 0;
    return `<section class="card set acct"><h2>☁️ Konto</h2><p style="margin:2px 0 8px">Zalogowano: <b>${esc(u.email)}</b><br>`
      + (p ? `<span class="mini err">🚨 ${p === 'save' ? 'Ostatnie zmiany nie zapisały się w chmurze' : 'Nie udało się odczytać chmury'}`
        + ' – dane są bezpieczne na telefonie. Sprawdź internet; aplikacja spróbuje ponownie przy następnej zmianie.</span>'
        : '<span class="mini">✓ Postępy, notatki, quizy i ustawienia zapisują się w chmurze – na każdym telefonie te same.</span>')
      + (sz ? `<br><span class="mini">📏 Największy dokument: ${Math.round(sz.max / 1024)} KB z 1024 KB (${pct}%)`
        + `${pct >= 70 ? ' – zrobiło się dużo, powiedz mi o tym' : ''}.</span>` : '')
      + (privList().length ? `<br><span class="mini">🔒 Prywatnych artykułów: ${privList().length} – ich treść jest tylko tutaj, `
        + 'w Twojej chmurze, nigdy w repozytorium.</span>' : '') + '</p>'
      + '<div id="bkBox"></div>'
      + `<button class="btn soft" id="logout">Wyloguj</button></section>`;
  }
  return `<section class="card set acct"><h2>☁️ Zaloguj się</h2><p class="mini" style="margin:0 0 8px">Konto z Firebase (Authentication → Users). `
    + `Po zalogowaniu wszystko z tego telefonu trafi do chmury – nic nie zginie.</p>`
    + `<form id="loginF" class="loginf"><input type="email" id="em" autocomplete="username" placeholder="e-mail" required>`
    + `<input type="password" id="pw" autocomplete="current-password" placeholder="hasło" required>`
    + `<button class="btn" type="submit">Zaloguj</button><button type="button" class="linkb" id="reset">Nie pamiętam hasła</button>`
    + `<p class="mini err" id="lerr" hidden></p></form></section>`;
}
function wireAccount() {
  backupsCard();
  $('#logout')?.addEventListener('click', async () => { await cloud.logout(); toast('Wylogowano – dane zostają na tym telefonie'); });
  $('#loginF')?.addEventListener('submit', async e => {
    e.preventDefault();
    const er = $('#lerr'), btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Logowanie…'; er.hidden = true;
    try { await cloud.login($('#em').value, $('#pw').value); toast('Zalogowano ✓ Dane są w chmurze'); }
    catch (x) { er.textContent = cloud.errText(x); er.hidden = false; btn.disabled = false; btn.textContent = 'Zaloguj'; }
  });
  $('#reset')?.addEventListener('click', async () => {
    const em = $('#em').value.trim(), er = $('#lerr');
    if (!em) { er.textContent = 'Wpisz najpierw swój e-mail.'; er.hidden = false; return; }
    try { await cloud.resetPassword(em); toast('Wysłano e-mail do zmiany hasła 📬'); }
    catch (x) { er.textContent = cloud.errText(x); er.hidden = false; }
  });
}

/* ---------- powiadomienia ---------- */
let pushMod = null, pushState = '';
function pushCard() {
  if (!cloud?.currentUser()) return '';
  const st = pushState, s = store.settings();
  const txt = {on: '✓ Włączone na tym telefonie.', off: 'Wyłączone na tym telefonie.', denied: 'Zablokowane w ustawieniach telefonu.',
    unsupported: 'Ta przeglądarka nie obsługuje powiadomień.', '': 'Sprawdzam…'}[st] || '';
  const ios = pushMod?.standaloneNeeded() ? '<p class="mini">📱 Na iPhonie: najpierw dodaj aplikację do ekranu początkowego (Udostępnij → Do ekranu '
    + 'początkowego) i otwórz ją stamtąd.</p>' : '';
  return `<section class="card set"><h2>🔔 Powiadomienia</h2><p style="margin:0 0 6px">${txt}</p>`
    + `<p class="mini" style="margin:0 0 6px">Rano o ${esc(s.pushAt)} – artykuł dnia, ${s.remindOn ? `wieczorem o ${esc(s.remindAt)} – przypomnienie, jeśli dziś nic nie było` : 'bez przypomnień wieczorem'}. `
    + `Godziny zmienisz niżej. GitHub potrafi spóźnić automat nawet o kilka godzin – wtedy poranne przyjdzie później `
    + `(najpóźniej do 13:00), a gdy dziś już coś zrobiłeś, nie przyjdzie wcale.</p>${ios}`
    + (st === 'on' ? '<button class="btn soft" id="pushOff">Wyłącz na tym telefonie</button>'
      : st === 'off' ? '<button class="btn" id="pushOn">🔔 Włącz powiadomienia</button>' : '')
    + '<p class="mini err" id="perr" hidden></p></section>';
}
async function wirePush() {
  if (!cloud?.currentUser()) return;
  if (!pushMod) { try { pushMod = await import('./push.js'); } catch (e) { pushState = 'unsupported'; return; } }
  const st = await pushMod.status();
  if (st !== pushState) { pushState = st; if (view === '/ustawienia') { const y = scrollY; viewSettings(); scrollTo(0, y); } return; }
  $('#pushOn')?.addEventListener('click', async e => {
    e.target.disabled = true; e.target.textContent = 'Włączam…';
    try { await pushMod.enable(); pushState = 'on'; toast('Powiadomienia włączone 🔔'); }
    catch (x) { const er = $('#perr'); er.textContent = pushMod.errText(x); er.hidden = false; e.target.disabled = false; e.target.textContent = '🔔 Włącz powiadomienia'; return; }
    const y = scrollY; viewSettings(); scrollTo(0, y);
  });
  $('#pushOff')?.addEventListener('click', async () => { await pushMod.disable(); pushState = 'off'; toast('Wyłączono'); const y = scrollY; viewSettings(); scrollTo(0, y); });
}

/* 💡 Kolejka życzeń: „chcę artykuł o hiponatremii” albo cały pakiet tematyczny. Automat czyta ją raz w tygodniu
   z plan/zyczenia.json i w podsumowaniu pisze, które życzenia zrealizował; zrobione znikają same (artykuł ma wtedy pole `wish`). */
function wishCard() {
  const w = store.wishes();
  return `<section class="card set"><h2>💡 Życzenia</h2><p class="mini" style="margin:0 0 8px">Napisz, o czym chcesz przeczytać. `
    + `Automat zajrzy tu w czwartek i w miarę możliwości dołoży to do przyszłego tygodnia `
    + `(najwyżej ${store.WISH_MAX} naraz; zrealizowane znikają same).</p>`
    + `<form id="wishF" class="wishf"><input type="text" id="wishT" maxlength="80" placeholder="np. hiponatremia – rozpoznanie i leczenie">`
    + `<label class="wchk"><input type="checkbox" id="wishP"> cały pakiet na ten temat (kilka artykułów)</label>`
    + `<button class="btn soft" type="submit">Dodaj życzenie</button></form>`
    + (w.length ? `<div class="wlist">${w.map(x => `<div class="wi"><span>${x.pack ? '📚' : '💡'} ${esc(x.t)}`
      + `<small>dodane ${esc(plDate(x.at, {day: 'numeric', month: 'short'}))}${x.pack ? ' · cały pakiet' : ''}</small></span>`
      + `<button class="wx" data-wdel="${esc(x.t)}" aria-label="Usuń życzenie">✕</button></div>`).join('')}</div>`
      : '<p class="mini">Na razie pusto – kolejka jest Twoja.</p>') + '</section>';
}
function wireWishes(again) {
  $('#wishF')?.addEventListener('submit', e => {
    e.preventDefault();
    const t = $('#wishT').value;
    if (!store.addWish(t, $('#wishP').checked)) { toast('Napisz temat – przynajmniej trzy litery'); return; }
    toast('💡 Zapisane – automat zajrzy tu w czwartek'); again();
  });
  $$('[data-wdel]', app).forEach(b => b.addEventListener('click', () => { store.delWish(b.dataset.wdel); toast('Skreślone'); again(); }));
}

/* 💾 Tygodniowe kopie postępów w chmurze (robi je automat w środę) – lista i przywracanie.
   Przywrócenie ŁĄCZY kopię z dzisiejszymi danymi, więc nic nowszego nie znika; to ratunek po nadpisaniu, nie cofanie czasu. */
async function backupsCard() {
  const box = $('#bkBox'); if (!box || !cloud?.backups) return;
  let lista = [];
  try { lista = await cloud.backups(); } catch (e) { box.innerHTML = '<p class="mini">Nie udało się odczytać kopii z chmury.</p>'; return; }
  if (!$('#bkBox')) return;
  if (!lista.length) {
    $('#bkBox').innerHTML = '<p class="mini">💾 Kopie tygodniowe: jeszcze żadnej. Automat robi je w środę wieczorem.</p>';
    return;
  }
  $('#bkBox').innerHTML = `<p class="mini" style="margin:8px 0 4px">💾 <b>Kopie tygodniowe w chmurze: ${lista.length}</b> `
    + `(najnowsza ${esc(plDate(lista[0].day, {day: 'numeric', month: 'long'}))}). Przywrócenie <b>łączy</b> kopię z dzisiejszymi `
    + 'danymi – nic nowszego nie znika.</p>'
    + `<div class="bklist">${lista.map(b => `<button class="bki" data-bk="${esc(b.day)}">`
      + `${esc(plDate(b.day, {day: 'numeric', month: 'short', year: 'numeric'}))}</button>`).join('')}</div>`;
  $$('#bkBox [data-bk]').forEach(b => b.addEventListener('click', async () => {
    const day = b.dataset.bk;
    if (!confirm(`Przywrócić kopię z ${plDate(day, {day: 'numeric', month: 'long'})}? Zostanie połączona z dzisiejszymi danymi – nic nie zginie.`)) return;
    b.disabled = true; b.textContent = '⏳';
    try { await cloud.restoreBackup(day); toast('✓ Kopia połączona z Twoimi danymi'); viewSettings(); }
    catch (e) { toast('Nie udało się przywrócić: ' + e.message); b.disabled = false; b.textContent = day; }
  }));
}

/* ---------- Aa sheet (text look while reading) ---------- */
function openLook() {
  const sh = $('#sheet');
  const draw = () => {
    sh.innerHTML = `<h3>Wygląd tekstu</h3><div class="set"><div class="it"><span>Rozmiar</span><div class="opts">`
      + `${opt('size', 1, 'A−')}${opt('size', 2, 'A')}${opt('size', 3, 'A+')}${opt('size', 4, 'A++')}</div></div>`
      + `<div class="it"><span>Motyw</span><div class="opts">${opt('theme', 'auto', 'Auto')}`
      + `${opt('theme', 'light', 'Jasny')}${opt('theme', 'sepia', 'Sepia')}${opt('theme', 'dark', 'Ciemny')}`
      + `${opt('theme', 'oled', '🌑 Czarny')}</div></div>`
      + `<div class="it"><span>Czcionka</span><div class="opts">${opt('font', 'serif', 'Książkowa')}${opt('font', 'sans', 'Prosta')}</div></div>`
      + `</div><button class="btn soft" id="closeLook">Gotowe</button>`;
    $$('[data-k]', sh).forEach(b => b.addEventListener('click', () => { store.setSetting(b.dataset.k, JSON.parse(b.dataset.v)); applyLook(); draw(); }));
    $('#closeLook').addEventListener('click', () => { sh.hidden = true; });
  };
  draw(); sh.hidden = false;
}

/* ---------- router ---------- */
/* 🛟 B6: każde przejście ma swój numer. Ekran, który czekał na dane, sprawdza przed narysowaniem, czy wciąż jest aktualny –
   wcześniej wolniejszy ekran potrafił narysować się po nowszym i zostawał na wierzchu. */
let gen = 0;                                                   /* numer bieżącego przejścia – podbija go tylko route() */
const painter = () => { const my = gen; return () => my !== gen; };
async function route() {
  gen++;
  const gone = painter();
  app.classList.remove('in'); void app.offsetWidth; app.classList.add('in');
  if (stopScroll) { stopScroll(); stopScroll = null; }
  document.body.classList.remove('reading');
  focusMode(false); closeTable();
  $('#sheet').hidden = true; $('#toast').hidden = true;
  const h = decodeURIComponent(location.hash.slice(1) || '/');
  try {
    view = h.startsWith('/a/') ? 'article' : h;
    if (h.startsWith('/a/')) await viewArticle(h.slice(3));
    else { scrollTo(0, 0);
      if (h === '/archiwum') await viewArchive();
      else if (h === '/dzialy') await viewFields();
      else if (h === '/postepy') await viewProgress();
      else if (h === '/pytania') await viewQuestions();
      else if (h === '/mapa') await viewLekMap();
      else if (h.startsWith('/pakiet/')) await viewPackQuiz(h.slice(8));
      else if (h === '/dodatkowe') await viewExtras();
      else if (h === '/powtorki') await viewReview();
      else if (h === '/quiz-tygodnia') await viewWeekQuiz();
      else if (h.startsWith('/tydzien')) await viewWeek(h.slice(9));
      else if (h === '/lek' || h.startsWith('/lek/')) await viewLek(h.slice(5));
      else if (h === '/szybko') await viewQuick();
      else if (h === '/slowniczek') viewGlossary();
      else if (h === '/lektor') await viewVoices();
      else if (h === '/zakreslenia') await viewHighlights();
      else if (h === '/eksport') await viewExport();
      else if (h === '/ustawienia') viewSettings();
      else await viewHome(); }
  } catch (e) {
    console.error(e);
    if (gone()) return;
    app.innerHTML = `<section class="card empty"><div class="big">📡</div><p>Coś poszło nie tak przy wczytywaniu. Sprawdź internet i odśwież.</p></section>`;
  }
}
/* „‹” goes back inside the app; opened straight on an article (e.g. from a notification) it goes to „Dziś” */
/* 🛟 B9f: licznik maleje przy cofaniu – wcześniej rósł bez końca, więc po kilku skokach „‹” potrafiło wyjść z aplikacji */
let moves = 0, wracamy = false;
$('#back').addEventListener('click', () => { if (moves > 0) { wracamy = true; history.back(); } else location.hash = '#/'; });
$('#aa').addEventListener('click', openLook);
addEventListener('hashchange', () => {
  if (wracamy) { moves = Math.max(0, moves - 1); wracamy = false; } else moves++;
  route();
});
applyLook();
/* 📣 pomysł 46: świeża instalacja nie dostaje listy zmian, których i tak nie zna – zaczyna od bieżącej wersji */
if (!store.settings().seenNews && !Object.keys(store.data().read).length) store.setSetting('seenNews', LATEST);
route();
/* 🛟 B4: pozycja czytania zapisuje się najwyżej raz na 10 s – przy zgaszeniu ekranu albo zamknięciu aplikacji dopisujemy resztę */
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.flushPos(); });
addEventListener('pagehide', () => store.flushPos());

/* the cloud: loaded after the first screen; when the login or the data from the cloud changes, redraw (never while reading or typing) */
const redraw = () => {
  applyLook();
  const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (view !== 'article' && !typing) route();
};
checkBadges();
import('./cloud.js').then(m => {
  cloud = m;
  m.onUser(async u => {
    /* 🔒 prywatne artykuły czyta tylko właściciel – moduł dociągamy dopiero po zalogowaniu, a po wylogowaniu odpinamy */
    try { setPrivate(u ? await import('./private.js') : null); } catch (e) { setPrivate(null); }
    redraw();
  });
  m.onProblem(() => redraw());
  store.onChange((S, origin) => { if (origin === 'cloud') redraw(); });
}).catch(e => console.warn('Chmura niedostępna', e));

/* offline + updates: the service worker keeps one complete version; a new one reloads the page when nothing is being read */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || document.body.classList.contains('reading')) return;
    reloaded = true; location.reload();
  });
}
