/* 🤖 Robot: every article file has everything the app needs (format: CLAUDE.md → „Format artykułu”) and the index matches the files.
   node tests/articles.mjs   – exit code 1 and a list of problems when something is wrong. */
import {readdirSync, readFileSync, existsSync} from 'node:fs';
import {DOMAINS, KINDS} from '../js/domains.js';
import {GLOSS, AMBIG} from '../js/glossary.js';

const dir = new URL('../articles/', import.meta.url);
const pdir = new URL('../private/', import.meta.url); /* 🔒 prywatne artykuły – poza repozytorium, sprawdzane tak samo */
const bad = [];
const err = (f, m) => bad.push(`${f}: ${m}`);
const str = x => typeof x === 'string' && x.trim().length > 0;
const LICENSES = /^CC (BY|BY-SA|BY-NC|BY-NC-SA) [34]\.0$|^CC0 1\.0$/; /* no „ND” – a translation is an adaptation; 3.0 only with Mati's consent */
const wc = t => String(t).split(/\s+/).filter(Boolean).length;
const bw = b => wc(b.t === 'table' ? b.rows.flat().join(' ') : [].concat(b.pl).join(' '));
/* default reading = main blocks + the compressed reviews; full = main blocks + the full chapters */
const words = a => a.blocks.reduce((s, b) => s + (b.t === 'more' ? wc(b.title) + wc(b.sum) : bw(b)), 0);
const wordsFull = a => a.blocks.reduce((s, b) => s + (b.t === 'more' ? (b.blocks || []).reduce((x, y) => x + bw(y), 0) : bw(b)), 0);

const skip = ['index.json', 'search.json', 'study.json', 'packs.json', 'audio.json'];
/* 🛟 B7: kawałki wyszukiwarki i quizów (search-0-ab12cd34.json) to pliki budowane, nie artykuły */
const kawalek = /^(search|study)-\d+-[0-9a-f]{8}\.json$/;
const pick = d => { try { return readdirSync(d).filter(f => !skip.includes(f) && !kawalek.test(f) && f.endsWith('.json')); } catch (e) { return []; } };
/* 🔒 artykuły z folderu private/ przechodzą dokładnie te same testy formatu – różni je tylko licencja (patrz niżej) */
const files = [...pick(dir).map(f => ({f, d: dir, priv: false})), ...pick(pdir).map(f => ({f, d: pdir, priv: true}))];
const ids = new Set();
const all = [];
for (const {f, d, priv} of files) {
  let a;
  try { a = JSON.parse(readFileSync(new URL(f, d), 'utf8')); } catch (e) { err(f, 'to nie jest poprawny JSON – ' + e.message); continue; }
  a.__priv = priv;
  all.push(a);
  if (priv && a.priv !== true) err(f, 'prywatny artykuł musi mieć "priv": true – dopiero wtedy aplikacja szuka treści w chmurze');
  if (!priv && a.priv !== undefined) err(f, 'pole "priv" tylko w prywatnych artykułach (folder private/)');
  if (a.id + '.json' !== f) err(f, `id „${a.id}” nie zgadza się z nazwą pliku`);
  if (!/^\d{4}-\d\d-\d\d$/.test(a.date || '') || !a.id?.startsWith(a.date)) err(f, 'data (YYYY-MM-DD) musi być początkiem id');
  if (ids.has(a.id)) err(f, 'powtórzone id'); ids.add(a.id);
  if (!KINDS[a.kind]) err(f, `nieznany rodzaj „${a.kind}” (podstawy / nowosci)`);
  if (!DOMAINS.some(d => d.id === a.domain)) err(f, `nieznana dziedzina „${a.domain}” (lista: js/domains.js)`);
  for (const k of ['title', 'titleOrig', 'why']) if (!str(a[k])) err(f, `brak pola ${k}`);
  if (!Number.isInteger(a.minutes) || a.minutes < 3 || a.minutes > 120) err(f, 'minutes: liczba całkowita 3–120');
  if (!a.scope || typeof a.scope.full !== 'boolean' || !str(a.scope.text)) err(f, 'scope: {full: true/false, text}');
  const s = a.source || {};
  /* 🏛️ official documents (e.g. PSO – Komunikat GIS) are not protected by copyright (art. 4 ustawy o prawie autorskim) → link to the source */
  const official = /^Dokument urzędowy/.test(a.license?.name || '');
  if (!str(s.citation) || !str(s.journal) || !s.year || !(s.doi || s.pmid || (official && /^https:\/\//.test(s.url || ''))))
    err(f, 'source: citation, journal, year i doi lub pmid (dokument urzędowy: url)');
  /* 🔒 prywatny artykuł to tłumaczenie wyłącznie na użytek właściciela, nieudostępniane dalej – licencja nie musi na to pozwalać.
     Źródło i opis zmian muszą być tak samo, żeby zawsze było wiadomo, skąd tekst pochodzi i co w nim zmieniono. */
  const okLic = priv ? str(a.license?.name) : official ? /^https:\/\//.test(a.license?.url || '')
    : LICENSES.test(a.license?.name || '') && /^https:\/\/creativecommons\.org\//.test(a.license?.url || '');
  if (!okLic || !str(a.license?.changes)) err(f, `licencja „${a.license?.name}” niedozwolona lub niepełna (bez ND; potrzebne url i opis zmian)`);
  if (!Array.isArray(a.blocks) || a.blocks.length < 3) err(f, 'za mało bloków tekstu');
  const check = (b, at) => {
    if (['h', 'h3', 'p'].includes(b.t)) { if (!str(b.pl)) err(f, at + ': brak pl'); if (b.en !== undefined && !str(b.en)) err(f, at + ': puste en'); }
    else if (['ul', 'ol'].includes(b.t)) {
      if (!Array.isArray(b.pl) || !b.pl.length || !b.pl.every(str)) err(f, at + ': pl musi być listą tekstów');
      if (b.en && (!Array.isArray(b.en) || b.en.length !== b.pl.length)) err(f, at + ': en musi mieć tyle punktów co pl');
    } else if (b.t === 'table') {
      if (!Array.isArray(b.rows) || !b.rows.length) err(f, at + ': brak wierszy');
      const n = b.head?.length;
      if (n && b.rows.some(r => r.length !== n)) err(f, at + ': wiersze mają inną liczbę kolumn niż nagłówek');
    } else if (b.t === 'figure') {
      /* 🖼️ rycina: albo plik (articles/img/<id>/…), albo narysowany schemat; `alt` obowiązkowy – czyta go czytnik ekranu i lektor */
      if (!str(b.src) && !str(b.svg)) err(f, at + ': rycina potrzebuje src (plik) albo svg (schemat)');
      if (b.src && b.svg) err(f, at + ': rycina ma mieć src albo svg, nie oba naraz');
      if (b.src && !/^img\/[\w.-]+\/[\w.-]+\.(webp|png|jpg|svg)$/.test(b.src))
        err(f, at + ': src ma wyglądać tak: img/<id artykułu>/<plik>.webp');
      if (!str(b.alt) || b.alt.trim().length < 10) err(f, at + ': brak opisu alt (co widać na rycinie), co najmniej 10 znaków');
      if (b.credit !== undefined && !str(b.credit)) err(f, at + ': puste credit (czyja rycina i na jakiej licencji)');
    } else if (b.t === 'steps') {
      if (!Array.isArray(b.items) || b.items.length < 2) err(f, at + ': „krok po kroku” potrzebuje co najmniej 2 kroków');
      (b.items || []).forEach((x, j) => { if (!str(x?.s)) err(f, `${at} › krok ${j + 1}: brak treści kroku (s)`);
        if (x?.d !== undefined && !str(x.d)) err(f, `${at} › krok ${j + 1}: puste objaśnienie (d)`); });
    } else if (b.t === 'more' && !at.includes('›')) {
      if (!str(b.title) || !str(b.sum)) err(f, at + ': rozdział „more” potrzebuje title i sum (omówienie)');
      if (!Array.isArray(b.blocks) || !b.blocks.length) err(f, at + ': rozdział „more” bez pełnego tekstu (blocks)');
      (b.blocks || []).forEach((x, j) => check(x, `${at} › ${j} (${x.t})`));
      if (wc(b.sum) > 0.8 * (b.blocks || []).reduce((x, y) => x + bw(y), 0)) err(f, at + ': omówienie dłuższe niż 80% pełnego rozdziału');
    } else err(f, at + ': nieznany typ bloku');
  };
  (a.blocks || []).forEach((b, i) => check(b, `blok ${i} (${b.t})`));
  for (const k of ['keyPoints', 'practice']) if (!Array.isArray(a[k]) || a[k].length < 3 || !a[k].every(str)) err(f, `${k}: co najmniej 3 punkty`);
  if (!Array.isArray(a.quiz) || a.quiz.length < 3) err(f, 'quiz: co najmniej 3 pytania');
  (a.quiz || []).forEach((q, i) => {
    if (!str(q.q) || !Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(str)) err(f, `quiz ${i + 1}: pytanie i 4 odpowiedzi`);
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) err(f, `quiz ${i + 1}: correct 0–3`);
    if (!str(q.explain)) err(f, `quiz ${i + 1}: brak wyjaśnienia`);
  });
  /* 🎯 the right answer must not be guessable: not always the same letter, not usually the longest option */
  const Qz = (a.quiz || []).filter(q => Array.isArray(q.options) && q.options.length === 4);
  if (Qz.length >= 4 && new Set(Qz.map(q => q.correct)).size < 2) err(f, 'quiz: poprawna odpowiedź zawsze na tej samej pozycji');
  const longest = Qz.filter(q => { const l = q.options.map(o => String(o).length), m = l[q.correct];
    return l.every((x, k) => k === q.correct || m > x * 1.15); }).length;
  if (longest > 2) err(f, `quiz: poprawna odpowiedź wyraźnie najdłuższa w ${longest} pytaniach (najwyżej 2) – wyrównaj długość odpowiedzi`);
  if (!Array.isArray(a.cards) || a.cards.length < 4 || !a.cards.every(c => str(c.front) && str(c.back))) err(f, 'cards: co najmniej 4 fiszki');
  /* reading time ~150 words a minute (careful reading of a medical text) */
  if (a.blocks) { const est = words(a) / 150; if (Math.abs(est - a.minutes) > Math.max(4, a.minutes * 0.25))
    err(f, `minutes=${a.minutes}, a tekst ma ok. ${Math.round(est)} min czytania`); }
  if (a.blocks?.some(b => b.t === 'more')) {
    const est = wordsFull(a) / 150;
    if (!Number.isInteger(a.minutesFull) || Math.abs(est - a.minutesFull) > Math.max(4, a.minutesFull * 0.25))
      err(f, `minutesFull=${a.minutesFull}, a pełny tekst ma ok. ${Math.round(est)} min czytania`);
  }
  if (a.long !== true && a.minutes > 35) err(f, 'ponad 35 min – oznacz long: true (dłuższa lektura)');
}

/* 📚 packs.json: every extra article sits in a pack, every pack item has a file */
try {
  const pub = JSON.parse(readFileSync(new URL('packs.json', dir), 'utf8')).packs;
  /* 🔒 pakiety z prywatnych artykułów mają własny private/packs.json – inaczej ich identyfikatory trafiłyby do publicznego repozytorium */
  let priv = [];
  try { priv = JSON.parse(readFileSync(new URL('packs.json', pdir), 'utf8')).packs || []; } catch (e) { priv = []; }
  const P = [...pub, ...priv];
  const privId = new Set(all.filter(a => a.__priv).map(a => a.id));
  for (const p of pub) for (const g of p.groups || []) for (const id of g.items || [])
    if (privId.has(id)) err('packs.json', `${p.id}: ${id} jest prywatny – przenieś go do private/packs.json`);
  const inPacks = new Set();
  for (const p of P) {
    for (const k of ['id', 'icon', 'title', 'intro']) if (!str(p[k])) err('packs.json', `pakiet bez pola ${k}`);
    if (!Array.isArray(p.groups) || !p.groups.length) err('packs.json', `${p.id}: brak grup`);
    for (const g of p.groups || []) { if (!str(g.title)) err('packs.json', `${p.id}: grupa bez tytułu`);
      for (const id of g.items || []) { inPacks.add(id); if (!ids.has(id)) err('packs.json', `${p.id}: brak pliku ${id}`); } }
  }
  for (const a of all) {
    if (a.extra && !P.some(p => p.id === a.extra)) err(a.id, `extra „${a.extra}” – nie ma takiego pakietu w packs.json`);
    if (a.extra && !inPacks.has(a.id)) err(a.id, 'artykuł dodatkowy nie jest w żadnej grupie packs.json');
  }
} catch (e) { err('packs.json', 'brak lub błędny – ' + e.message); }

/* Pola nieobowiązkowe sprawdzamy osobno, nie w bloku pakietów: zepsuty packs.json nie może po cichu
   wyłączyć sprawdzania artykułów (robot ma mówić o wszystkim, co znalazł, a nie o pierwszej przeszkodzie). */
for (const a of all) {
  /* 🇵🇱 „Jak to wygląda w Polsce”, ⚠️ „coś się zmieniło od publikacji” i 💡 artykuł na życzenie – wszystkie pola są nieobowiązkowe,
     ale gdy już są, muszą mieć właściwy kształt (aplikacja rysuje z nich osobne ramki). */
  if (a.poland !== undefined && (!Array.isArray(a.poland) || !a.poland.length || a.poland.some(x => typeof x !== 'string' || !x.trim())))
    err(a.id, 'poland – ma być niepustą listą zdań o realiach w Polsce (NFZ, refundacja, dostępność)');
  if (a.stale !== undefined) {
    if (typeof a.stale !== 'object' || !a.stale || typeof a.stale.why !== 'string' || a.stale.why.trim().length < 20)
      err(a.id, 'stale – ma być {why: "co się zmieniło", at: "RRRR-MM-DD"}; `why` co najmniej 20 znaków');
    else if (a.stale.at !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(a.stale.at)) err(a.id, 'stale.at – zła data');
  }
  if (a.wish !== undefined && (typeof a.wish !== 'string' || a.wish.trim().length < 3 || a.wish.length > 80))
    err(a.id, 'wish – temat życzenia, 3–80 znaków');
  /* 🎚️ poziom trudności, 🔗 powiązane artykuły, 💊 leki do ChPL – wszystkie nieobowiązkowe, ale o ustalonym kształcie */
  if (a.level !== undefined && !['podstawowy', 'sredni', 'zaawansowany'].includes(a.level))
    err(a.id, 'level – podstawowy / sredni / zaawansowany');
  if (a.related !== undefined) {
    if (!Array.isArray(a.related) || !a.related.length) err(a.id, 'related – lista id powiązanych artykułów');
    else for (const id of a.related) {
      if (!ids.has(id)) err(a.id, `related: nie ma artykułu ${id}`);
      if (id === a.id) err(a.id, 'related: artykuł nie może wskazywać sam na siebie');
    }
  }
  if (a.drugs !== undefined && (!Array.isArray(a.drugs) || !a.drugs.length || !a.drugs.every(x => str(x) && x.length <= 60)))
    err(a.id, 'drugs – lista nazw leków (do 60 znaków), prowadzą do Rejestru Produktów Leczniczych');

}

/* index.json = the files (node tools/build-index.mjs) */
try {
  const idx = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')).articles;
  /* w index.json są tylko publiczne artykuły – spis prywatnych robi `node scripts/arts.mjs` i leży w chmurze właściciela */
  const want = new Set(all.filter(a => !a.__priv).map(a => a.id)), have = new Set(idx.map(a => a.id));
  for (const id of want) if (!have.has(id)) err('index.json', `brak ${id} – uruchom node tools/build-index.mjs`);
  for (const id of have) if (!want.has(id)) err('index.json', `${id} nie ma pliku`);
  for (const e of idx) { const a = all.find(x => x.id === e.id);
    if (a && (a.title !== e.title || a.minutes !== e.minutes || a.date !== e.date || a.kind !== e.kind || a.domain !== e.domain || (a.extra || null) !== (e.extra || null)))
      err('index.json', `${e.id} nieaktualny – uruchom node tools/build-index.mjs`); }
  /* the long-read rule: at most 2 longer articles in any Monday–Sunday week */
  const weeks = {};
  for (const a of all.filter(x => x.long && !x.extra)) { const d = new Date(a.date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
    const k = d.toISOString().slice(0, 10); weeks[k] = (weeks[k] || 0) + 1; }
  for (const [k, n] of Object.entries(weeks)) if (n > 2) err('index.json', `tydzień od ${k}: ${n} długie artykuły (maks. 2)`);
  /* 🎯 study.json (quizy i podsumowania) – budowany razem ze spisem, od B7 w kawałkach z odciskiem w nazwie */
  const czytaj = n => { const m = JSON.parse(readFileSync(new URL(n + '.json', dir), 'utf8'));
    if (!Array.isArray(m?.parts)) return m;
    for (const f of m.parts) if (!existsSync(new URL(f, dir))) err(n + '.json', `brak kawałka ${f} – uruchom node tools/build-index.mjs`);
    return Object.assign({}, ...m.parts.filter(f => existsSync(new URL(f, dir)))
      .map(f => JSON.parse(readFileSync(new URL(f, dir), 'utf8')))); };
  const st = czytaj('study'), sr = czytaj('search');
  for (const id of want) if (!(id in sr)) err('search.json', `${id} nie ma w wyszukiwarce – uruchom node tools/build-index.mjs`);
  for (const id of Object.keys(sr)) if (!want.has(id)) err('search.json', `${id} nie ma pliku – uruchom node tools/build-index.mjs`);
  for (const id of want) {
    const a = JSON.parse(readFileSync(new URL(id + '.json', dir), 'utf8'));
    if (JSON.stringify(st[id]?.quiz) !== JSON.stringify(a.quiz) || JSON.stringify(st[id]?.keyPoints) !== JSON.stringify(a.keyPoints || []))
      err('study.json', `${id} nieaktualny – uruchom node tools/build-index.mjs`);
  }
} catch (e) { err('index.json', 'brak lub błędny – ' + e.message); }

/* 📖 słowniczek: jeden skrót = jedno wyjaśnienie. Dotknięcie skrótu w artykule, który sam go nie definiuje, bierze opis z GLOSS –
   gdyby ten sam skrót znaczył gdzie indziej co innego, aplikacja medyczna pokazywałaby nieprawdę. Skróty naprawdę wieloznaczne
   są wypisane w AMBIG (ich hasło w GLOSS wymienia wszystkie znaczenia) i tylko one mogą mieć w artykułach własne opisy. */
{
  const opisy = new Map(); /* skrót → Map(opis → [artykuły]) */
  for (const a of all) for (const [k, v] of Object.entries(a.gloss || {})) {
    if (!opisy.has(k)) opisy.set(k, new Map());
    const m = opisy.get(k);
    m.set(v, [...(m.get(v) || []), a.id]);
  }
  for (const [k, m] of opisy) {
    if (AMBIG.includes(k)) continue;
    if (m.size > 1) err('słowniczek', `„${k}” ma ${m.size} różne opisy w artykułach (${[...m.values()].flat().join(', ')}) `
      + '– zostaw jeden albo dopisz skrót do AMBIG w js/glossary.js');
    const v = [...m.keys()][0];
    if (k in GLOSS && v !== GLOSS[k]) err('słowniczek', `„${k}” jest opisany inaczej w GLOSS i w artykule `
      + `(${[...m.values()].flat().join(', ')}) – ujednolić albo dopisać do AMBIG`);
  }
  for (const k of AMBIG) if (!(k in GLOSS)) err('słowniczek', `„${k}” jest na liście AMBIG, ale nie ma go w GLOSS`);
  for (const k of AMBIG) if (!/;| albo /.test(GLOSS[k] || '')) err('słowniczek', `„${k}” jest wieloznaczny, `
    + 'więc jego hasło w GLOSS musi wymieniać wszystkie znaczenia');
}

if (bad.length) { console.log('❌ Problemy z artykułami:\n- ' + bad.join('\n- ')); process.exit(1); }
console.log(`✅ Artykuły w porządku (${all.length}).`);
