/* 🤖 Robot: every screen in an invisible browser at phone size – no JavaScript errors, nothing wider than the screen,
   the main actions work (open the article, show the original, mark as read, settings). Screenshots → SHOTS dir (optional).
   node tests/screens.mjs            SHOTS=/tmp/x node tests/screens.mjs */
import {createRequire} from 'node:module';
import {serve} from './server.mjs';
import {mkdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';

/* playwright: from node_modules (CI) or the globally installed copy (NODE_PATH) */
const {chromium} = await import('playwright').catch(() => createRequire(import.meta.url)('playwright'));
const {srv, url} = await serve();
const shots = process.env.SHOTS || '';
if (shots) mkdirSync(shots, {recursive: true});
const browser = await chromium.launch();
const problems = [];
let n = 0;

async function phone(theme) {
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: shots ? 2 : 1, locale: 'pl-PL',
    timezoneId: 'Europe/Warsaw', serviceWorkers: 'block', acceptDownloads: true});
  const page = await ctx.newPage();
  await page.route(u => !u.href.startsWith(url), r => r.abort()); /* no outside internet in the test (fonts fall back) */
  page.on('pageerror', e => problems.push(`[${theme}] błąd JS: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`[${theme}] konsola: ${m.text()}`); });
  if (theme !== 'light') await page.addInitScript(t => {
    if (!localStorage.getItem('dw_v1')) localStorage.setItem('dw_v1', JSON.stringify({settings: {theme: t, size: 3, font: 'sans'}}));
  }, theme);
  return {ctx, page};
}
async function check(page, name, theme) {
  await page.waitForTimeout(250);
  const wide = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, out = [];
    for (const el of document.querySelectorAll('main *')) {
      if (el.closest('.tw') || el.closest('.seg')) continue; /* tables and chips scroll sideways on purpose */
      const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) out.push(el.tagName + '.' + el.className);
    }
    return {page: document.documentElement.scrollWidth > W + 1, els: out.slice(0, 3)};
  });
  if (wide.page || wide.els.length) problems.push(`[${theme}] ${name}: coś wychodzi poza ekran ${wide.els.join(', ')}`);
  if (shots) await page.screenshot({path: `${shots}/${String(++n).padStart(2, '0')}-${theme}-${name}.png`});
}

for (const theme of ['light', 'dark', 'oled']) { /* 🌑 czarny motyw sprawdzamy tak samo jak pozostałe */
  const {ctx, page} = await phone(theme);
  await page.goto(url);
  await page.waitForSelector('.today, .empty');
  await check(page, 'dzis', theme);
  const first = await page.locator('.today a.btn').getAttribute('href');
  await page.click('.today a.btn');
  await page.waitForSelector('#prose');
  await check(page, 'artykul', theme);
  await page.locator('.enb').nth(1).click();
  if (await page.locator('.en:not([hidden])').count() !== 1) problems.push(`[${theme}] przycisk EN nie pokazuje oryginału`);
  await page.locator('.en:not([hidden])').scrollIntoViewIfNeeded();
  await check(page, 'oryginal', theme);
  await page.locator('.tw').first().scrollIntoViewIfNeeded().catch(() => {});
  await check(page, 'tabela', theme);
  await page.locator('.sum').scrollIntoViewIfNeeded();
  await check(page, 'podsumowanie', theme);
  const id = decodeURIComponent(first.slice(4));
  /* 📑 table of contents jumps to a chapter */
  if (await page.locator('.toc').count()) {
    await page.click('.toc summary'); await check(page, 'spis-tresci', theme);
    await page.locator('.toc [data-to]').nth(1).click(); await page.waitForTimeout(600);
    if (await page.evaluate(() => scrollY) < 200) problems.push(`[${theme}] spis treści: nie przenosi do rozdziału`);
    await page.evaluate(() => scrollTo(0, 0));
  }
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('dw_v1') || '{}'));
  /* 📖 glossary: a term is marked and opens its explanation */
  if (!await page.locator('#prose .gl').count()) problems.push(`[${theme}] słowniczek: brak podkreślonych skrótów`);
  else {
    await page.locator('#prose .gl').first().scrollIntoViewIfNeeded(); await page.locator('#prose .gl').first().click();
    if (!await page.locator('#sheet .glx').isVisible() || !(await page.locator('#sheet .glx').textContent()).trim())
      problems.push(`[${theme}] słowniczek: wyjaśnienie się nie pokazuje`);
    await check(page, 'slowniczek-skrot', theme);
    await page.click('#sheet [data-close]');
  }
  /* 🖍️ select a sentence → highlight, then a flash card from it */
  const pick = () => page.evaluate(() => {
    const p = [...document.querySelectorAll('#prose p')].find(x => x.firstChild?.nodeType === 3 && x.firstChild.nodeValue.length > 60);
    p.scrollIntoView({block: 'center'});
    const r = document.createRange(); r.setStart(p.firstChild, 0); r.setEnd(p.firstChild, 40);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r); return s.toString().trim();
  });
  const frag = await pick();
  await page.waitForSelector('#hlbar:not([hidden])', {timeout: 2000}).catch(() => {});
  if (!await page.locator('#hlbar').isVisible()) problems.push(`[${theme}] zakreślacz: pasek nie pojawia się po zaznaczeniu`);
  else {
    await check(page, 'zakreslacz', theme);
    await page.click('#hlbar .dot[data-c=g]'); await page.waitForTimeout(300);
    if (!(await saved()).hl?.[id]?.some(h => h.t === frag && h.c === 'g') || !await page.locator('#prose mark.hl[data-c=g]').count())
      problems.push(`[${theme}] zakreślenie (zielone) się nie zapisało`);
    if (!await page.locator('#hlList .hli').count()) problems.push(`[${theme}] brak listy „Moje zakreślenia”`);
    await page.locator('#prose mark.hl').first().click();
    await page.click('#sheet [data-a=card]');
    await page.fill('#cfF', 'Pytanie testowe?'); await check(page, 'nowa-fiszka', theme); await page.click('#cfS');
    await page.waitForTimeout(300);
    const sv = await saved(), mk = Object.keys(sv.mine || {})[0];
    if (!mk || !sv.cards?.[mk] || !await page.locator('#myCards li').count()) problems.push(`[${theme}] własna fiszka się nie zapisała`);
  }
  /* 💬 rating */
  await page.locator('#rate').scrollIntoViewIfNeeded();
  await page.click('#rate [data-rk=like][data-rv="1"]'); await page.click('#rate [data-rk=level][data-rv=hard]');
  await page.waitForTimeout(200);
  const rt = (await saved()).rate?.[id];
  if (rt?.like !== 1 || rt?.level !== 'hard') problems.push(`[${theme}] ocena artykułu się nie zapisała`);
  await check(page, 'ocena', theme);
  await page.click('#readBtn');
  await page.waitForTimeout(300);
  if (!(await saved()).read?.[id]) problems.push(`[${theme}] artykuł nie został zapisany jako przeczytany`);
  /* quiz: answer all questions (always the first option), a result is saved */
  await page.click('#quiz [data-go]');
  for (let i = 0; i < 10 && await page.locator('#quiz .qo').count(); i++) {
    await page.locator('#quiz .qo').first().click();
    if (i === 0) { await page.locator('#quiz .qexp').scrollIntoViewIfNeeded(); await check(page, 'quiz', theme); }
    await page.click('#quiz [data-next]');
  }
  await page.waitForSelector('#quiz .qres');
  await check(page, 'quiz-wynik', theme);
  const sv = await saved();
  if (!sv.quiz?.[id]?.total) problems.push(`[${theme}] wynik quizu się nie zapisał`);
  if (sv.quiz[id].best < sv.quiz[id].total && !Object.keys(sv.cards || {}).some(k => k.startsWith('quiz#' + id)))
    problems.push(`[${theme}] błędna odpowiedź z quizu nie trafiła do powtórek`);
  /* note + favourite */
  await page.fill('#note', 'Sprawdzić normy kortyzolu – zebrazebra');
  await page.click('#favBtn');
  await page.waitForTimeout(600);
  const sv2 = await saved();
  if (!sv2.notes?.[id] || !sv2.fav?.[id]) problems.push(`[${theme}] notatka lub ulubione się nie zapisały`);
  await page.locator('.notes').scrollIntoViewIfNeeded();
  await check(page, 'notatki', theme);
  /* archive search finds the article by its note (Polish letters ignored) */
  await page.goto(url + '#/archiwum'); await page.waitForSelector('#q');
  await page.fill('#q', 'zebrazebra'); await page.waitForTimeout(500);
  if (await page.locator('main .row').count() !== 1) problems.push(`[${theme}] wyszukiwanie po notatce nie działa`);
  await page.fill('#q', 'niedoczynnosc kory'); await page.waitForTimeout(500);
  /* other articles may mention both words too – it is enough that the right one is found */
  const adr = 'main .row[href="#/a/2026-11-28-niedoczynnosc-kory-nadnerczy"]';
  if (await page.locator(adr).count() !== 1) problems.push(`[${theme}] wyszukiwanie bez polskich znaków nie działa`);
  /* 🛟 B7: szukanie w całych tekstach – słowo „obowiązują” jest tylko w treści jednego artykułu,
     więc znajdzie je wyłącznie wyszukiwarka pełnotekstowa (czyli kawałki articles/search-*.json) */
  await page.fill('#q', 'obowiazuja'); await page.waitForTimeout(700);
  if (await page.locator('main .row[href="#/a/2026-12-19-wses-ostre-zapalenie-uchylkow"]').count() !== 1)
    problems.push(`[${theme}] szukanie w całych tekstach nie działa (kawałki search-*.json)`);
  await page.fill('#q', ''); await page.waitForTimeout(400);
  await check(page, 'szukaj', theme);
  await page.fill('#q', 'alvarado'); await page.waitForTimeout(700);
  if (!await page.locator('main .row').count()) problems.push(`[${theme}] wyszukiwanie w treści artykułów nie działa`);
  await page.fill('#q', ''); await page.waitForTimeout(400);
  /* flash cards: pretend tomorrow came (cards due today), review them all */
  await page.evaluate(() => { const S = JSON.parse(localStorage.getItem('dw_v1'));
    for (const c of Object.values(S.cards)) c.due = '2000-01-01'; localStorage.setItem('dw_v1', JSON.stringify(S)); });
  await page.goto(url + '#/'); await page.reload(); await page.waitForSelector('.revcard');
  await check(page, 'dzis-powtorki', theme);
  await page.click('.revcard .btn'); await page.waitForSelector('#reveal');
  await page.click('#reveal');
  if (!await page.locator('#ans').isVisible()) problems.push(`[${theme}] fiszka: odpowiedź się nie pokazuje`);
  await check(page, 'fiszka', theme);
  for (let i = 0; i < 20 && await page.locator('#grade').count(); i++) {
    if (await page.locator('#reveal').isVisible()) await page.click('#reveal');
    await page.locator(`#grade button[data-ok="${i % 2}"]`).click();
  }
  await page.waitForSelector('.empty .big');
  if (!Object.values((await saved()).revLog || {}).some(n => n > 0)) problems.push(`[${theme}] powtórki fiszek się nie zapisały`);
  /* weekly quiz (any day from Postępy) */
  await page.goto(url + '#/quiz-tygodnia'); await page.waitForSelector('#wq [data-go]');
  await page.click('#wq [data-go]');
  for (let i = 0; i < 15 && await page.locator('#wq .qo').count(); i++) {
    await page.locator('#wq .qo').nth(1).click();
    if (i === 0) await check(page, 'quiz-tygodnia', theme);
    await page.click('#wq [data-next]');
  }
  await page.waitForSelector('#wq .qres');
  if (!Object.keys((await saved()).weekQuiz || {}).length) problems.push(`[${theme}] wynik quizu tygodnia się nie zapisał`);
  if (!Object.keys((await saved()).badges || {}).includes('first')) problems.push(`[${theme}] brak odznaki „Pierwszy krok”`);
  /* 🎯 LEK mode: random questions from all articles, answers counted per field */
  await page.goto(url + '#/lek'); await page.waitForSelector('#lekGo'); await check(page, 'tryb-lek', theme);
  await page.click('[data-lk=n][data-lv="10"]'); await page.click('#lekGo'); await page.waitForSelector('#lq .qo');
  for (let i = 0; i < 12 && await page.locator('#lq .qo').count(); i++) {
    await page.locator('#lq .qo').nth(2).click(); if (i === 0) await check(page, 'tryb-lek-pytanie', theme);
    await page.click('#lq [data-next]');
  }
  await page.waitForSelector('#lq .qres');
  const lk = await saved();
  if (lk.lek?.length !== 1 || lk.lek[0].t !== 10 || !Object.values(lk.lekStat || {}).some(x => x.n > 0)) problems.push(`[${theme}] Tryb LEK: wynik się nie zapisał`);
  /* ⚡ quick review: the summary of the article read above */
  await page.goto(url + '#/szybko'); await page.waitForSelector('main .card');
  if (!await page.locator('.quick').count()) problems.push(`[${theme}] szybka powtórka: brak podsumowań przeczytanych artykułów`);
  await check(page, 'szybka-powtorka', theme);
  await page.goto(url + '#/postepy'); await page.waitForSelector('main .card');
  if (!await page.locator('.bars.fs .r').count()) problems.push(`[${theme}] Postępy: brak wyników w dziedzinach`);
  await page.goto(url + '#/');
  await page.waitForSelector('.today, .empty');
  await check(page, 'dzis-po', theme);
  /* 🖼️ zdjęcia w artykule: `src` jest względem articles/, więc łatwo o literówkę w ścieżce.
     Sprawdzamy, że każdy plik naprawdę się wczytał (naturalWidth > 0), a nie tylko że tag jest w HTML. */
  await page.goto(url + '#/a/2026-12-16-krwawienie-z-gornego-odcinka-endoskopia');
  await page.waitForSelector('.fig img');
  for (const f of await page.$$('.fig')) { await f.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); }
  const zdjecia = await page.evaluate(() => [...document.querySelectorAll('.fig img')]
    .map(i => ({ok: i.complete && i.naturalWidth > 0, src: i.getAttribute('src')})));
  if (!zdjecia.length) problems.push(`[${theme}] artykuł ze zdjęciami nie pokazał żadnej ryciny`);
  for (const z of zdjecia) if (!z.ok) problems.push(`[${theme}] zdjęcie się nie wczytało: ${z.src}`);

  for (const [hash, name] of [['#/archiwum', 'archiwum'], ['#/dzialy', 'dzialy'], ['#/dodatkowe', 'dodatkowe'], ['#/postepy', 'postepy'], ['#/tydzien', 'tydzien'], ['#/slowniczek', 'slowniczek'], ['#/lektor', 'lektor'], ['#/zakreslenia', 'zakreslenia'], ['#/eksport', 'eksport'],
    ['#/ustawienia', 'ustawienia'], ['#/pytania', 'pytania'], ['#/mapa', 'mapa-lek']]) {
    await page.goto(url + hash); await page.waitForSelector('main .card'); await check(page, name, theme);
  }
  await page.goto(url + '#/tydzien'); await page.waitForSelector('.wchart .wb');
  if (await page.locator('.wchart').first().locator('.wb').count() !== 7) problems.push(`[${theme}] podsumowanie tygodnia: brak 7 słupków`);
  await page.locator('.wchart .wb').nth(2).click();
  if (!/min/.test(await page.locator('#tip1').textContent())) problems.push(`[${theme}] podsumowanie tygodnia: słupek nie pokazuje szczegółów`);
  await page.goto(url + '#/slowniczek'); await page.waitForSelector('#gq'); await page.fill('#gq', 'zatorowosc');
  if (!await page.locator('.gi').count()) problems.push(`[${theme}] słowniczek: wyszukiwanie nie działa`);
  await page.goto(url + '#/ustawienia'); await page.waitForSelector('main .card');
  /* a setting sticks after reload */
  await page.click('[data-k=minutes][data-v="20"]');
  await page.reload(); await page.waitForSelector('main .card');
  if (await page.locator('[data-k=minutes][data-v="20"]').getAttribute('aria-pressed') !== 'true') problems.push(`[${theme}] ustawienie nie zapisało się`);
  /* ⏸️ break for catching up: on in Ustawienia → banner on Dziś; Działy open with every field */
  await page.click('[data-pause="1"]'); await page.goto(url + '#/'); await page.waitForSelector('.pausecard');
  if (!/Przerwa na nadrabianie/.test(await page.locator('.pausecard').textContent())) problems.push(`[${theme}] przerwa: brak paska na Dziś`);
  await check(page, 'dzis-przerwa', theme);
  await page.goto(url + '#/dzialy'); await page.waitForSelector('.dz'); await page.locator('.dz summary').first().click();
  if (!await page.locator('.dz[open] .row').count()) problems.push(`[${theme}] Działy: dział się nie rozwija`);
  await check(page, 'dzialy-otwarte', theme);
  /* 🗺️ mapa pokrycia LEK: wszystkie działy egzaminu i suma pytań */
  await page.goto(url + '#/mapa'); await page.waitForSelector('.bars.fs .r');
  if (await page.locator('.bars.fs .r').count() !== 10) problems.push(`[${theme}] mapa LEK: nie ma 10 działów egzaminu`);
  if (!/200/.test(await page.locator('main').textContent())) problems.push(`[${theme}] mapa LEK: brak liczby pytań egzaminu`);
  /* 📊 statystyka pytań – ekran dotąd nieodwiedzany przez robota */
  await page.goto(url + '#/pytania'); await page.waitForSelector('main .card');
  /* 💾 kopia zapasowa: zapis do pliku i wczytanie z powrotem (pomysł 45) */
  await page.goto(url + '#/eksport'); await page.waitForSelector('#bk');
  const plik = await Promise.all([page.waitForEvent('download'), page.click('#bk')]).then(([d]) => d);
  const sciezka = await plik.path();
  const tresc = JSON.parse(await readFile(sciezka, 'utf8'));
  if (tresc.app !== 'dawka-wiedzy') problems.push(`[${theme}] kopia zapasowa: plik nie wygląda na kopię aplikacji`);
  if (!tresc.data?.read) problems.push(`[${theme}] kopia zapasowa: w pliku nie ma przeczytanych artykułów`);
  await page.setInputFiles('#rs', sciezka);
  await page.waitForTimeout(400);
  if (!/wczytana i połączona/.test(await page.locator('#toast').textContent()))
    problems.push(`[${theme}] kopia zapasowa: wczytanie pliku nic nie powiedziało`);

  /* 📣 „Co nowego” pokazuje się po aktualizacji i znika po potwierdzeniu (pomysł 46) */
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dw_v1')); d.settings.seenNews = 1;
    localStorage.setItem('dw_v1', JSON.stringify(d));
  });
  await page.goto(url + '#/'); await page.reload(); await page.waitForSelector('.today, .empty');
  if (!await page.locator('.newscard').count()) problems.push(`[${theme}] „Co nowego” nie pokazało się po aktualizacji`);
  await check(page, 'co-nowego', theme);
  await page.click('#newsOk'); await page.waitForTimeout(300);
  if (await page.locator('.newscard').count()) problems.push(`[${theme}] „Co nowego” nie znika po potwierdzeniu`);
  await page.reload(); await page.waitForSelector('.today, .empty');
  if (await page.locator('.newscard').count()) problems.push(`[${theme}] „Co nowego” wraca po odświeżeniu`);

  await page.goto(url + '#/ustawienia'); await page.waitForSelector('[data-pause="0"]'); await page.click('[data-pause="0"]');
  /* 🌙 „Auto” follows the phone's dark mode */
  await page.emulateMedia({colorScheme: 'dark'}); await page.click('[data-k=theme][data-v=\'"auto"\']');
  if (await page.evaluate(() => document.body.dataset.theme) !== 'dark') problems.push(`[${theme}] motyw Auto nie idzie za telefonem`);
  await ctx.close();
}
await browser.close(); srv.close();
if (problems.length) { console.log('❌ Ekrany:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('✅ Ekrany jak na telefonie: bez błędów (jasny, ciemny i czarny motyw).');
