/* 🤖 Robot: 🔗 odnośniki do źródeł (pomysł 43). Artykuł bez działającego DOI/PMC to artykuł, którego nie da się sprawdzić
   u źródła – a przy pracy naukowej to połowa wartości. Bez internetu sprawdzamy sam kształt identyfikatorów
   (to działa zawsze, także w tym kontenerze); z `ONLINE=1` robot naprawdę puka pod każdy adres.
   node tests/links.mjs            ONLINE=1 node tests/links.mjs */
import {readdirSync, readFileSync} from 'node:fs';

const dir = new URL('../articles/', import.meta.url);
const pdir = new URL('../private/', import.meta.url);
const bad = [];
const err = (f, m) => bad.push(`${f}: ${m}`);
const pick = d => { try { return readdirSync(d).filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f)); } catch (e) { return []; } };
const all = [...pick(dir).map(f => ({f, d: dir})), ...pick(pdir).map(f => ({f, d: pdir}))]
  .map(({f, d}) => JSON.parse(readFileSync(new URL(f, d), 'utf8')));

const DOI = /^10\.\d{4,9}\/[^\s"<>]+$/;
const PMID = /^\d{4,9}$/;
const PMCID = /^PMC\d{4,9}$/;
const cele = []; /* [id artykułu, adres, co to jest] – do sprawdzenia w sieci */

for (const a of all) {
  const s = a.source || {}, urzad = String(a.license?.name || '').startsWith('Dokument urzędowy');
  if (urzad) {
    /* dokument urzędowy nie ma DOI – musi mieć działający odnośnik do PDF-u */
    for (const [k, v] of [['source.url', s.url], ['license.url', a.license?.url]]) {
      if (!v) { err(a.id, `${k}: dokument urzędowy musi mieć odnośnik do pliku źródłowego`); continue; }
      if (!/^https:\/\//.test(v)) err(a.id, `${k}: adres musi zaczynać się od https://`);
      else cele.push([a.id, v, k]);
    }
    continue;
  }
  if (!s.doi && !s.pmid && !s.pmcid) err(a.id, 'source: brak DOI, PMID i PMCID – nie ma jak dojść do oryginału');
  if (s.doi !== undefined) {
    if (!DOI.test(String(s.doi))) err(a.id, `doi „${s.doi}” nie wygląda na DOI (10.xxxx/…)`);
    else cele.push([a.id, 'https://doi.org/' + s.doi, 'DOI']);
  }
  if (s.pmid !== undefined && !PMID.test(String(s.pmid))) err(a.id, `pmid „${s.pmid}” to nie jest numer PubMed`);
  if (s.pmcid !== undefined) {
    if (!PMCID.test(String(s.pmcid))) err(a.id, `pmcid „${s.pmcid}” ma wyglądać tak: PMC1234567`);
    else cele.push([a.id, `https://pmc.ncbi.nlm.nih.gov/articles/${s.pmcid}/`, 'PMC']);
  }
  const lu = a.license?.url;
  if (lu && !/^https:\/\/creativecommons\.org\//.test(lu)) err(a.id, `license.url „${lu}” powinien prowadzić do creativecommons.org`);
}

const uwagi = []; /* rzeczy, które nie są winą artykułu (sieć, blokada wydawcy) – mówimy o nich, ale nie wywracamy testu */
if (process.env.ONLINE === '1') {
  /* 🌐 pukamy pod każdy adres. HEAD bywa odrzucany przez wydawców, więc przy błędzie próbujemy GET.
     ⚠️ Rozróżniamy dwie rzeczy: „404/410” to zły odnośnik w artykule (błąd), a brak połączenia, 403 albo 5xx
     to kłopot po drugiej stronie albo zablokowany host (uwaga, nie błąd) – inaczej padnięta sieć wywracałaby cały test. */
  const puk = async url => {
    for (const method of ['HEAD', 'GET']) {
      try {
        const c = new AbortController();
        const t = setTimeout(() => c.abort(), 20000);
        const r = await fetch(url, {method, redirect: 'follow', signal: c.signal,
          headers: {'user-agent': 'Dawka-Wiedzy-link-check'}});
        clearTimeout(t);
        if (r.ok) return null;
        if (method === 'GET') return {zle: r.status === 404 || r.status === 410, co: `HTTP ${r.status}`};
      } catch (e) {
        if (method === 'GET') return {zle: false, co: e.name === 'AbortError' ? 'brak odpowiedzi w 20 s' : e.message};
      }
    }
    return {zle: false, co: 'nie udało się sprawdzić'};
  };
  console.log(`🌐 Sprawdzam ${cele.length} odnośników…`);
  for (let i = 0; i < cele.length; i += 4) {
    const grupa = cele.slice(i, i + 4);
    const wyniki = await Promise.all(grupa.map(([, url]) => puk(url)));
    grupa.forEach(([id, url, co], j) => {
      const w = wyniki[j]; if (!w) return;
      (w.zle ? bad : uwagi).push(`${id}: ${co} ${w.zle ? 'nie istnieje' : 'nie odpowiada'} (${url}) – ${w.co}`);
    });
  }
}

if (bad.length) {
  console.log('❌ Problemy z odnośnikami do źródeł:');
  for (const b of bad) console.log('- ' + b);
  process.exit(1);
}
if (uwagi.length) {
  console.log(`⚠️ ${uwagi.length} ${uwagi.length === 1 ? 'odnośnik' : 'odnośników'} nie dało się sprawdzić `
    + '(sieć, blokada wydawcy albo chwilowa awaria serwera – nie jest to błąd w artykule):');
  for (const u of uwagi.slice(0, 20)) console.log('- ' + u);
  if (uwagi.length > 20) console.log(`  …i ${uwagi.length - 20} podobnych.`);
}
console.log(`✅ Odnośniki do źródeł w porządku (${all.length} ${all.length === 1 ? 'artykuł' : 'artykułów'}`
  + `, ${cele.length} ${process.env.ONLINE === '1' ? 'sprawdzonych adresów' : 'adresów – sam kształt; pełne sprawdzenie: ONLINE=1'}).`);
