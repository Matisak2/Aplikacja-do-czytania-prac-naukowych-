// 🎧 Lektor: artykuł → tekst do czytania na głos (SSML dla Google Text-to-Speech), w kawałkach ≤ 4800 bajtów.
// Każdy blok dostaje znacznik <mark name="k<nr>"/> – robot zapisuje jego czas, a aplikacja podświetla czytany akapit.
// Klucze jak w aplikacji (data-k): blok główny „12”, rozdział pod przyciskiem „12_3”, „why” (Dlaczego warto), „sum” (Podsumowanie).
// Rozdziały „more” czytamy w wersji skróconej (pole `sum`) – dokładnie tyle, ile deklaruje `minutes`; pełny rozdział zostaje do czytania.

const plural = (n, one, few, many) => {
  const a = Math.abs(n), d = a % 10, t = a % 100;
  return a === 1 ? one : d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
};
/* units after a number: [1, 2–4, 5+, ułamek] */
const U = {
  'mg': ['miligram', 'miligramy', 'miligramów', 'miligrama'], 'g': ['gram', 'gramy', 'gramów', 'grama'],
  'μg': ['mikrogram', 'mikrogramy', 'mikrogramów', 'mikrograma'], 'µg': ['mikrogram', 'mikrogramy', 'mikrogramów', 'mikrograma'],
  'mcg': ['mikrogram', 'mikrogramy', 'mikrogramów', 'mikrograma'], 'kg': ['kilogram', 'kilogramy', 'kilogramów', 'kilograma'],
  'ml': ['mililitr', 'mililitry', 'mililitrów', 'mililitra'], 'l': ['litr', 'litry', 'litrów', 'litra'],
  'dl': ['decylitr', 'decylitry', 'decylitrów', 'decylitra'],
  'mmol': ['milimol', 'milimole', 'milimoli', 'milimola'], 'μmol': ['mikromol', 'mikromole', 'mikromoli', 'mikromola'],
  'fl': ['femtolitr', 'femtolitry', 'femtolitrów', 'femtolitra'], 'pg': ['pikogram', 'pikogramy', 'pikogramów', 'pikograma'],
  'h': ['godzina', 'godziny', 'godzin', 'godziny'], 'godz.': ['godzina', 'godziny', 'godzin', 'godziny'],
  'min': ['minuta', 'minuty', 'minut', 'minuty'], 's': ['sekunda', 'sekundy', 'sekund', 'sekundy'],
  'cm': ['centymetr', 'centymetry', 'centymetrów', 'centymetra'], 'mm': ['milimetr', 'milimetry', 'milimetrów', 'milimetra'],
  'mm Hg': ['milimetr słupa rtęci', 'milimetry słupa rtęci', 'milimetrów słupa rtęci', 'milimetra słupa rtęci'],
  'mmHg': ['milimetr słupa rtęci', 'milimetry słupa rtęci', 'milimetrów słupa rtęci', 'milimetra słupa rtęci'],
  'j.': ['jednostka', 'jednostki', 'jednostek', 'jednostki'], 'IU': ['jednostka', 'jednostki', 'jednostek', 'jednostki'],
  '°C': ['stopień Celsjusza', 'stopnie Celsjusza', 'stopni Celsjusza', 'stopnia Celsjusza'],
  '%': ['procent', 'procent', 'procent', 'procent'], 'tys.': ['tysiąc', 'tysiące', 'tysięcy', 'tysiąca'],
  'mln': ['milion', 'miliony', 'milionów', 'miliona'],
};
/* „/x” after a unit: „mg/kg” → „miligramów na kilogram” */
const PER = [['24 h', 'na dobę'], ['24h', 'na dobę'], ['d', 'na dobę'], ['dobę', 'na dobę'], ['kg', 'na kilogram'], ['l', 'na litr'], ['ml', 'na mililitr'],
  ['dl', 'na decylitr'], ['100 ml', 'na 100 mililitrów'], ['min', 'na minutę'], ['h', 'na godzinę'], ['mm³', 'na milimetr sześcienny'],
  ['m²', 'na metr kwadratowy'], ['m2', 'na metr kwadratowy'], ['dawkę', 'na dawkę'], ['tydz.', 'na tydzień'], ['μl', 'na mikrolitr'], ['µl', 'na mikrolitr'], ['mm3', 'na milimetr sześcienny']];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NUM = '(\\d+(?:[ ,]\\d+)*)';
const unitRe = new RegExp(NUM + '\\s?(' + Object.keys(U).sort((a, b) => b.length - a.length).map(u => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  + ')((?:/(?:' + PER.map(p => p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')){0,2})(?=$|[\\s,.;:)\\]–—!?”])', 'g');
const perOf = Object.fromEntries(PER);

/* plain Polish text for the ear (no markup yet) */
export function speak(t) {
  let s = String(t || '');
  s = s.replace(/\*/g, '').replace(/(^|[\s(„[])_([^_]+?)_(?=$|[\s,.;:)\]”!?–-])/g, '$1$2');
  s = s.replace(/\s*\((?:ang\.|łac\.)[^()]*\)/g, ''); /* „(ang. negative appendectomy rate, NAR)” – English in a Polish voice only confuses */
  s = s.replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/[\u200d\uFE0F]/g, '');
  const W = [[/\bnp\./g, 'na przykład'], [/\bm\.in\./g, 'między innymi'], [/\btzw\./g, 'tak zwany'], [/\btj\./g, 'to jest'],
    [/\bitd\./g, 'i tak dalej'], [/\bitp\./g, 'i tym podobne'], [/\bwsp\./g, 'współpracownicy'], [/\bok\.(?=\s*\d)/g, 'około'],
    [/\bvs\.?(?=\s)/g, 'wobec'], [/\bi\.v\./g, 'dożylnie'], [/\bp\.o\./g, 'doustnie'], [/\bs\.c\./g, 'podskórnie'], [/\bi\.m\./g, 'domięśniowo'],
    [/\bmies\./g, 'miesięcy'], [/\bpkt\b\.?/g, 'punktów'], [/\bmc\./g, 'masy ciała'],
    /* „z 2018 r.” na końcu zdania: kropka po „r.” jest kropką zdania – bez tego znikała pauza i psuło się dzielenie na zdania */
    [/(\d{4}) r\.(?=\s*$|\s+[A-ZĄĆĘŁŃÓŚŹŻ„])/g, '$1 roku.'], [/(\d{4}) r\./g, '$1 roku'],
    [/\bryc\./g, 'rycina'], [/\btab\./g, 'tabela'],
    [/\bzob\./g, 'zobacz'], [/\bwg\b/g, 'według'], [/\bdr\b\.?/g, 'doktor'], [/\bprof\./g, 'profesor'],
    [/\bOR(?=\s*[\d=])/g, 'iloraz szans'],
    /* ⚠️ Po polsku „RR” to najczęściej ciśnienie tętnicze (Riva-Rocci), a nie ryzyko względne – lektor czytał
       „RR 140/90 mm Hg” jako „ryzyko względne 140/90”, czyli mówił nieprawdę. Rozstrzygamy po tym, co stoi dalej:
       140/90 albo mm Hg to ciśnienie, ułamek (0,8) albo „=” to ryzyko względne, a gdy nie wiadomo – zostają same litery.
       Tak samo „HR”: 90/min to częstość akcji serca, 0,7 to hazard względny. */
    [/\bRR(?=\s*\d+\s?\/\s?\d)/g, 'ciśnienie tętnicze'], [/\bRR(?=\s*\d+(?:,\d+)?\s*mm\s?Hg)/g, 'ciśnienie tętnicze'],
    [/\bRR(?=\s*=?\s*\d+,\d)/g, 'ryzyko względne'], [/\bRR(?=\s*=\s*\d)/g, 'ryzyko względne'],
    [/\bHR(?=\s*\d+\s?\/\s?min)/g, 'częstość akcji serca'],
    [/\bHR(?=\s*=?\s*\d+,\d)/g, 'hazard względny'], [/\bHR(?=\s*=\s*\d)/g, 'hazard względny'],
    [/(\d)\s?% CI\b/g, '$1-procentowy przedział ufności'], [/\bCI\b/g, 'przedział ufności'], [/\bn = /g, 'n równe '], [/\s=\s/g, ' równe ']];
  for (const [a, b] of W) s = s.replace(a, b);
  /* lata: „w latach 2015–2020” samo „do” brzmi jak urwane – dokładamy „od” */
  s = s.replace(/\b(w )?(lat(?:ach|a)|roku) (\d{4})\s?[–—-]\s?(\d{4})/g, (m, w, l, a, b) => `${w || ''}${l} od ${a} do ${b}`);
  s = s.replace(/(\d)\s?[–—-]\s?(\d)/g, '$1 do $2');
  s = s.replace(/≥\s?/g, 'co najmniej ').replace(/≤\s?/g, 'co najwyżej ').replace(/(^|[\s(])>\s?(?=\d)/g, '$1powyżej ')
    .replace(/(^|[\s(])<\s?(?=\d)/g, '$1poniżej ').replace(/±\s?/g, 'plus minus ').replace(/\s?×\s?(?=\d)/g, ' razy ')
    .replace(/\s?→\s?/g, ', a dalej ').replace(/\s?↑/g, ' wzrost').replace(/\s?↓/g, ' spadek');
  /* „w ciągu 24 h” to „w ciągu 24 godzin”, nie „24 godziny” – te przyimki rządzą dopełniaczem (forma „wielu”) */
  const GEN = /(?:w ciągu|do|od|powyżej|poniżej|około|przeszło|blisko|niespełna|średnio)\s*$/i;
  s = s.replace(unitRe, (m, n, u, per, offset, whole) => {
    const v = n.replace(/\s/g, ''), f = U[u], dec = v.includes(',');
    const w = dec ? f[3] : GEN.test(whole.slice(Math.max(0, offset - 24), offset))
      ? f[2] : plural(parseInt(v.replace(/,/g, ''), 10), f[0], f[1], f[2]);
    const pp = (per || '').split('/').filter(Boolean).map(x => perOf[x]).join(' ');
    /* jednostki z kropką w nazwie („tys.”, „godz.”, „j.”) zjadały kropkę kończącą zdanie – znikała pauza
       i dwa zdania zlewały się w jedno. Oddajemy ją, gdy dalej naprawdę kończy się zdanie. */
    const dalej = whole.slice(offset + m.length);
    const kropka = u.endsWith('.') && (dalej === '' || /^\s+[A-ZĄĆĘŁŃÓŚŹŻ„]/.test(dalej)) ? '.' : '';
    return `${n} ${w}${pp ? ' ' + pp : ''}${kropka}`;
  });
  s = s.replace(/(\d)\/(μl|µl|mm³|kg|l|min|h|d)\b/g, (m, d, u) => `${d} ${perOf[u]}`).replace(/(\p{L})\/(\p{L})/gu, '$1 lub $2');
  s = s.replace(/\s+[–—]\s+/g, ', ').replace(/\s{2,}/g, ' ').trim();
  return s;
}

const MAX = 4800; /* Google: ≤ 5000 bytes of input per request */
const bytes = s => Buffer.byteLength(s, 'utf8');
/* a long paragraph is cut at sentence ends */
function sentences(s) {
  const out = []; let cur = '';
  for (const x of s.split(/(?<=[.!?…])\s+/)) {
    if (cur && bytes(cur + ' ' + x) > MAX - 400) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x;
  }
  if (cur) out.push(cur);
  return out;
}

/* article → [{ssml, chars}] ; each piece: <speak> … </speak> with marks and pauses */
export function ssmlChunks(a) {
  const parts = []; /* [key|null, ssml fragment] */
  const say = t => esc(speak(t));
  const P = (k, txt, pause = 350) => { for (const [n, x] of sentences(say(txt)).entries()) parts.push([n ? null : k, `${x}<break time="${pause}ms"/>`]); };
  const H = (k, txt) => parts.push([k, `<break time="500ms"/>${say(txt)}.<break time="700ms"/>`]);
  const L = (k, items) => items.forEach((x, n) => { let t = speak(x); if (!/[.!?:;]$/.test(t)) t += '.'; parts.push([n ? null : k, `${esc(t)}<break time="350ms"/>`]); });
  const block = (b, k) => {
    if (b.t === 'h') H(k, b.pl);
    else if (b.t === 'h3') H(k, b.pl);
    else if (b.t === 'p') P(k, b.pl);
    else if (b.t === 'ul' || b.t === 'ol') L(k, b.pl || []);
    else if (b.t === 'table') parts.push([k, `${say(b.cap || 'Tabela')}.<break time="300ms"/>Szczegóły w tabeli na ekranie.<break time="600ms"/>`]);
    /* 🖼️ rycina: na głos idzie jej opis (`alt`) i podpis – bez tego słuchacz nie wie, że coś mu umyka */
    else if (b.t === 'figure') parts.push([k, `Rycina. ${say(b.cap || b.alt || '')}.<break time="300ms"/>`
      + `Obraz do obejrzenia na ekranie.<break time="600ms"/>`]);
    /* 🪜 krok po kroku: czytamy wszystkie kroki po kolei, bo to najbardziej „do słuchania” część artykułu */
    else if (b.t === 'steps') {
      H(k, b.title || 'Krok po kroku');
      (b.items || []).forEach((x, j) => parts.push([j ? null : null,
        `${say(x.s || '')}.<break time="250ms"/>${x.d ? say(x.d) + '.<break time="450ms"/>' : ''}`]));
    }
    else if (b.t === 'more') {
      /* 📖 rozdział poza dziennym czasem: na głos idzie omówienie („W skrócie”) – to samo, co aplikacja pokazuje domyślnie
         i co liczy pole `minutes`. Pełny rozdział zostaje do czytania pod przyciskiem. */
      H(k, b.title);
      const sum = String(b.sum || '').split(/\n\n+/).map(x => x.trim()).filter(Boolean);
      if (sum.length) { parts.push([null, 'W skrócie.<break time="400ms"/>']); sum.forEach(x => P(null, x, 500)); }
      else (b.blocks || []).forEach((x, j) => block(x, `${k}_${j}`));
    }
  };
  parts.push(['top', `${say(a.title)}.<break time="800ms"/>`]);
  if (a.why) { parts.push(['why', 'Dlaczego warto.<break time="400ms"/>']); P(null, a.why, 700); }
  a.blocks.forEach((b, i) => block(b, String(i)));
  const sumL = (title, items) => { if (items?.length) { H(null, title); L(null, items); } };
  if (a.keyPoints?.length || a.practice?.length || a.safety?.length) {
    parts.push(['sum', '<break time="600ms"/>Podsumowanie.<break time="600ms"/>']);
    sumL('Najważniejsze wnioski', a.keyPoints); sumL('Co to zmienia w praktyce', a.practice); sumL('Bezpieczeństwo', a.safety);
  }
  parts.push([null, '<break time="500ms"/>Koniec artykułu.']);
  const chunks = []; let cur = '';
  const close = () => { if (cur) { const ssml = `<speak>${cur}</speak>`; chunks.push({ssml, chars: ssml.length}); cur = ''; } };
  for (const [k, x] of parts) {
    const piece = (k ? `<mark name="k${k}"/>` : '') + x;
    if (bytes(cur + piece) + 20 > MAX) close();
    cur += piece;
  }
  close();
  return chunks;
}
