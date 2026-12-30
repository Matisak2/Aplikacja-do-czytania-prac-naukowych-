/* 🤖 Robot: zasady z CLAUDE.md, których dotąd nikt nie sprawdzał (pomysł 44).
   Format artykułu pilnuje tests/articles.mjs. Tutaj sprawdzamy to, co łatwo przeoczyć przy pisaniu artykułów:
   dzienny czas, rotację dziedzin, wydawnictwa masowe, winiety kliniczne w quizie i to, czy 🎯 „Pod LEK”
   nie jest zaznaczone wszędzie (wtedy filtr staje się bezużyteczny).
   Zasady dotyczą tego, co automat ma dopiero dołożyć, więc stary dorobek nie może wywracać testu:
   domyślnie sprawdzamy OSTATNIE 8 TYGODNI. `ALL=1` sprawdza wszystko (do przeglądu), `WEEKS=n` zmienia okno.
   node tests/rules.mjs */
import {readdirSync, readFileSync} from 'node:fs';
import {DOMAINS} from '../js/domains.js';

const dir = new URL('../articles/', import.meta.url);
const bad = [];
const uwagi = [];
const err = m => bad.push(m);
const files = readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f));
const all = files.map(f => JSON.parse(readFileSync(new URL(f, dir), 'utf8'))).sort((a, b) => a.date.localeCompare(b.date));

let ust = {minutes: 30, longPerWeek: 1, weights: {}};
try { ust = {...ust, ...JSON.parse(readFileSync(new URL('../plan/ustawienia.json', import.meta.url), 'utf8'))}; } catch (e) { /* domyślne */ }
const wagi = {...Object.fromEntries(DOMAINS.map(d => [d.id, d.weight ?? 1])), ...(ust.weights || {})};

const dzien = ms => new Date(ms).toISOString().slice(0, 10);
const tygodni = Number(process.env.WEEKS || 8);
const odKiedy = process.env.ALL === '1' ? '0000-00-00' : dzien(Date.now() - tygodni * 7 * 86400000);
const nowe = all.filter(a => a.date >= odKiedy && !a.extra);
/* 📅 Zasady dopisane do CLAUDE.md 29.12.2026 (winiety kliniczne w quizie, 🇵🇱 „Jak to wygląda w Polsce”) obowiązują
   artykuły od pierwszego poniedziałku, na który pracuje automat po tej zmianie. Starszych nie przepisujemy wstecz –
   robot ma pilnować tego, co dopiero powstaje, a nie wywracać się na dorobku sprzed zasady. */
const NOWE_OD = '2027-01-04';
const podNoweZasady = nowe.filter(a => a.date >= NOWE_OD);
const dzisiaj = dzien(Date.now());
const zakres = process.env.ALL === '1' ? 'wszystkie artykuły' : `ostatnie ${tygodni} tyg. (od ${odKiedy})`;

/* ---------- 1. dzienny czas czytania ---------- */
/* CLAUDE.md: „Długość: zgodnie z ustawieniem minutes”. Dajemy zapas w górę na dłuższe lektury (`long`). */
for (const a of nowe) {
  const limit = a.long ? ust.minutes * 2 : Math.round(ust.minutes * 1.2);
  if (a.minutes > limit) err(`${a.id}: ${a.minutes} min przy ustawieniu ${ust.minutes} min`
    + `${a.long ? ' (dłuższa lektura, limit podwójny)' : ' – albo skróć, albo oznacz long: true'}`);
  if (a.minutes < Math.round(ust.minutes * 0.5)) uwagi.push(`${a.id}: tylko ${a.minutes} min przy ustawieniu ${ust.minutes} min`);
}

/* ---------- 2. wydawnictwa masowe: najwyżej 1 w tygodniu i zawsze z ramką „Czytaj krytycznie” ---------- */
const MASOWE = [['MDPI', /\b(MDPI|J Clin Med|Journal of Clinical Medicine|Int J Environ Res|Nutrients|Diagnostics|Medicina|Cancers|Biomedicines|Life|Children|Healthcare|Microorganisms|Antibiotics|Vaccines|Pharmaceuticals|Pharmaceutics|Viruses|Cells|Biology|Metabolites|Toxins)\b/i],
  ['Frontiers', /\bFrontiers? in\b|\bFront\.? [A-Z]/], ['Cureus', /\bCureus\b/i], ['Hindawi', /\bHindawi\b/i]];
const tydzienOd = iso => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
const masoweWTyg = {};
for (const a of nowe) {
  const czas = String(a.source?.journal || '');
  const kto = MASOWE.find(([, re]) => re.test(czas));
  if (!kto) continue;
  const t = tydzienOd(a.date);
  (masoweWTyg[t] ||= []).push(`${a.id} (${kto[0]})`);
  const krytycznie = [].concat(a.readerNotes || []).join(' ');
  if (!new RegExp(kto[0], 'i').test(krytycznie) && !/czasopism|wydawnictw|recenzj/i.test(krytycznie))
    err(`${a.id}: praca z ${kto[0]} bez punktu o czasopiśmie w „Czytaj krytycznie”`);
}
for (const [t, l] of Object.entries(masoweWTyg)) if (l.length > 1) {
  /* tygodnia, który już minął, nie da się poprawić – mówimy o tym, ale nie wywracamy testu */
  const m = `tydzień od ${t}: ${l.length} prace z wydawnictw masowych (maks. 1) – ${l.join(', ')}`;
  (t >= tydzienOd(dzisiaj) ? bad : uwagi).push(m);
}

/* ---------- 3. rotacja dziedzin ---------- */
/* CLAUDE.md od 29.12.2026: chirurgia i mała chirurgia co najmniej raz na 4 tygodnie (są 4 dni w tygodniu),
   reszta dziedzin z wagą ≥ 1 – kolejka „kto najdawniej”, czyli co najmniej raz na 7 tygodni (2 dni w tygodniu
   na 13 dziedzin). Dziedzina z wagą 0 nadal najwyżej raz na 4 tygodnie. */
const CHIR = ['chirurgia', 'malachirurgia'];
if (nowe.length >= 20) {
  const okno = (dni, fil) => all.filter(a => a.date >= dzien(Date.now() - dni * 86400000) && !a.extra && fil(a));
  const policz = lista => lista.reduce((m, a) => ({...m, [a.domain]: (m[a.domain] || 0) + 1}), {});
  const ile28 = policz(okno(28, () => true));
  const ile49 = policz(okno(49, () => true));
  for (const d of DOMAINS) {
    const w = wagi[d.id] ?? 1;
    const chir = CHIR.includes(d.id);
    const n = chir ? (ile28[d.id] || 0) : (ile49[d.id] || 0);
    if (w >= 1 && !n) uwagi.push(`rotacja: ${d.name} (waga ${w}) nie było od ${chir ? 4 : 7} tygodni`);
    if (w === 0 && (ile28[d.id] || 0) > 1) uwagi.push(`rotacja: ${d.name} (waga 0 – „mniej”) aż ${ile28[d.id]} razy w 4 tygodnie`);
  }
}

/* ---------- 3b. 4 dni chirurgii + 2 dni interny w tygodniu (decyzja Matiego, obowiązuje od CHIR_OD) ---------- */
/* Tygodnie liczymy od poniedziałku; sprawdzamy tylko pełne tygodnie z co najmniej 5 artykułami planu dnia. */
const CHIR_OD = '2027-01-04';
const tygodnie = {};
for (const a of nowe.filter(x => x.date >= CHIR_OD)) {
  const d = new Date(a.date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  (tygodnie[dzien(d.getTime())] ||= []).push(a);
}
for (const [pon, lista] of Object.entries(tygodnie)) {
  if (lista.length < 5 || lista.some(a => a.date > dzisiaj)) continue;
  const chir = lista.filter(a => CHIR.includes(a.domain)).length;
  const mala = lista.filter(a => a.domain === 'malachirurgia').length;
  if (chir < 4) err(`tydzień od ${pon}: tylko ${chir} dni chirurgii (CLAUDE.md: 4 z 6)`);
  if (mala < 2) uwagi.push(`tydzień od ${pon}: tylko ${mala} art. z małej chirurgii (CLAUDE.md: co najmniej 2 z 4)`);
}

/* ---------- 3c. mała chirurgia musi mieć rycinę i „krok po kroku” ---------- */
for (const a of nowe.filter(x => x.domain === 'malachirurgia' && x.date >= CHIR_OD)) {
  if (!a.blocks.some(b => b.t === 'figure')) err(`${a.id}: mała chirurgia bez ryciny (CLAUDE.md, zasada 7)`);
  if (!a.blocks.some(b => b.t === 'steps')) err(`${a.id}: mała chirurgia bez bloku „krok po kroku” (CLAUDE.md, zasada 7)`);
}
/* psychiatria: wyraźne życzenie właściciela – nie ma jej wcale */
for (const a of nowe) if (a.domain === 'psychiatria') err(`${a.id}: psychiatria – właściciel sobie tego nie życzy (CLAUDE.md)`);

/* ---------- 4. nie dwa artykuły z tej samej dziedziny dzień po dniu (poza „Więcej”) ---------- */
for (let i = 1; i < nowe.length; i++) {
  const a = nowe[i], b = nowe[i - 1];
  if (a.domain !== b.domain || (wagi[a.domain] ?? 1) >= 2) continue;
  const roznica = (new Date(a.date) - new Date(b.date)) / 86400000;
  if (roznica === 1) err(`${b.id} i ${a.id}: dwa dni z rzędu ta sama dziedzina (${a.domain})`);
}

/* ---------- 5. 🎯 „Pod LEK” z umiarem ---------- */
if (nowe.length >= 10) {
  const lek = nowe.filter(a => a.lek).length, pct = Math.round(lek / nowe.length * 100);
  if (pct > 85) err(`🎯 Pod LEK zaznaczone w ${pct}% artykułów (${lek}/${nowe.length}) – filtr przestaje cokolwiek znaczyć, celuj w ok. 50%`);
  if (pct < 15) uwagi.push(`🎯 Pod LEK tylko w ${pct}% artykułów – a przygotowujesz się do LEK-u`);
}

/* ---------- 6. winiety kliniczne w quizie (CLAUDE.md, zasada 7) ---------- */
/* Pytanie-winieta zaczyna się od chorego: wiek albo „pacjent/chory/kobieta/mężczyzna/dziecko/niemowlę”. */
const WINIETA = /(\b\d{1,3}[-\s]?(lat|letni|letnia|miesięczn|tygodni|dni)|pacjent|chora?\b|chory\b|kobiet|mężczyzn|dziecko|dziewczynk|chłopiec|niemowl|noworod|zgłasza się|trafia|przywieziono|przyjęt)/i;
for (const a of podNoweZasady) {
  const q = a.quiz || [];
  if (q.length < 5) continue;
  const w = q.filter(x => WINIETA.test(String(x.q))).length;
  if (w < 2) err(`${a.id}: tylko ${w} z ${q.length} pytań to winieta kliniczna (CLAUDE.md wymaga co najmniej 2)`);
}

/* ---------- 7. 🇵🇱 rubryka „Jak to wygląda w Polsce” ---------- */
if (podNoweZasady.length >= 6) {
  const zPolska = podNoweZasady.filter(a => (a.poland || []).length || (a.drugs || []).length).length;
  if (!zPolska) err(`🇵🇱 żaden z ${podNoweZasady.length} artykułów od ${NOWE_OD} nie ma rubryki „Jak to wygląda w Polsce” ani leków do ChPL`);
  else if (zPolska < podNoweZasady.length / 3) uwagi.push(`🇵🇱 tylko ${zPolska} z ${podNoweZasady.length} artykułów mówi o realiach w Polsce`);
}

/* ---------- 8. dłuższe lektury ---------- */
const dlugieWTyg = {};
for (const a of nowe) if (a.long) { const t = tydzienOd(a.date); (dlugieWTyg[t] ||= []).push(a.id); }
for (const [t, l] of Object.entries(dlugieWTyg))
  if (l.length > (ust.longPerWeek || 1)) err(`tydzień od ${t}: ${l.length} dłuższe lektury (ustawienie: ${ust.longPerWeek || 1}) – ${l.join(', ')}`);

console.log(`🔎 Zasady z CLAUDE.md – sprawdzam ${zakres}: ${nowe.length} ${nowe.length === 1 ? 'artykuł' : 'artykułów'}`
  + ` (winiety kliniczne i 🇵🇱 tylko od ${NOWE_OD}: ${podNoweZasady.length}).`);
if (uwagi.length) { console.log('⚠️ Do przemyślenia (nie wywracam testu):'); for (const u of uwagi) console.log('- ' + u); }
if (bad.length) {
  console.log('❌ Złamane zasady:');
  for (const b of bad) console.log('- ' + b);
  process.exit(1);
}
console.log('✅ Zasady: czas czytania, wydawnictwa, rotacja, 4 dni chirurgii, psychiatria, „Pod LEK”, winiety, 🇵🇱 i dłuższe lektury.');
