/* 🤖 Robot: 🎧 lektor (scripts/speech.mjs). Najbardziej ryzykowny kod w projekcie – zamienia liczby, dawki i progi
   na słowa, które słychać. Jedna literówka w wyrażeniu regularnym i lektor zacznie czytać dawki błędnie,
   a tego nie widać na ekranie. Dlatego sprawdzamy każdą jednostkę i każdą regułę z osobna.
   node tests/speech.mjs */
import {speak, ssmlChunks} from '../scripts/speech.mjs';

let bad = 0;
const eq = (name, got, want) => { if (got !== want) { bad++; console.log(`❌ ${name}\n   jest:          „${got}”\n   powinno być:   „${want}”`); } };
const ma = (name, got, frag) => { if (!String(got).includes(frag)) { bad++; console.log(`❌ ${name}: w „${got}” brakuje „${frag}”`); } };
const nie = (name, got, frag) => { if (String(got).includes(frag)) { bad++; console.log(`❌ ${name}: w „${got}” nie powinno być „${frag}”`); } };

/* ---------- 1. Odmiana jednostek: 1 / 2–4 / 5+ / ułamek ---------- */
for (const [u, [one, few, many, dec]] of [
  ['mg', ['miligram', 'miligramy', 'miligramów', 'miligrama']], ['g', ['gram', 'gramy', 'gramów', 'grama']],
  ['kg', ['kilogram', 'kilogramy', 'kilogramów', 'kilograma']], ['ml', ['mililitr', 'mililitry', 'mililitrów', 'mililitra']],
  ['l', ['litr', 'litry', 'litrów', 'litra']], ['mmol', ['milimol', 'milimole', 'milimoli', 'milimola']],
  ['h', ['godzina', 'godziny', 'godzin', 'godziny']], ['min', ['minuta', 'minuty', 'minut', 'minuty']],
  ['cm', ['centymetr', 'centymetry', 'centymetrów', 'centymetra']], ['mm', ['milimetr', 'milimetry', 'milimetrów', 'milimetra']],
  ['pg', ['pikogram', 'pikogramy', 'pikogramów', 'pikograma']], ['fl', ['femtolitr', 'femtolitry', 'femtolitrów', 'femtolitra']],
]) {
  eq(`1 ${u}`, speak(`Dawka 1 ${u}.`), `Dawka 1 ${one}.`);
  eq(`3 ${u}`, speak(`Dawka 3 ${u}.`), `Dawka 3 ${few}.`);
  eq(`8 ${u}`, speak(`Dawka 8 ${u}.`), `Dawka 8 ${many}.`);
  eq(`2,5 ${u}`, speak(`Dawka 2,5 ${u}.`), `Dawka 2,5 ${dec}.`);
  eq(`22 ${u} (końcówka 2)`, speak(`Dawka 22 ${u}.`), `Dawka 22 ${few}.`);
  eq(`12 ${u} (nastka)`, speak(`Dawka 12 ${u}.`), `Dawka 12 ${many}.`);
}
eq('procent się nie odmienia', speak('Wzrost o 1%, 3% i 15%.'), 'Wzrost o 1 procent, 3 procent i 15 procent.');
eq('stopnie Celsjusza', speak('Gorączka 38,5 °C.'), 'Gorączka 38,5 stopnia Celsjusza.');
eq('milimetry słupa rtęci', speak('Ciśnienie 140/90 mm Hg.'), 'Ciśnienie 140/90 milimetrów słupa rtęci.');
eq('jednostki międzynarodowe', speak('Podano 5000 IU.'), 'Podano 5000 jednostek.');
eq('tysiące', speak('Płytki 150 tys.'), 'Płytki 150 tysięcy.');
eq('tysiące w środku zdania', speak('Płytki 150 tys. w normie.'), 'Płytki 150 tysięcy w normie.');
eq('godziny ze skrótem z kropką', speak('Czas 6 godz. Potem kontrola.'), 'Czas 6 godzin. Potem kontrola.');

/* ---------- 2. „na coś”: mg/kg, mg/kg/dawkę, mg/kg mc. ---------- */
eq('na kilogram', speak('15 mg/kg'), '15 miligramów na kilogram');
eq('na kilogram na dawkę', speak('15 mg/kg/dawkę'), '15 miligramów na kilogram na dawkę');
eq('na dobę', speak('2 g/24 h'), '2 gramy na dobę');
eq('na litr', speak('CRP 150 mg/l'), 'CRP 150 miligramów na litr');
eq('na decylitr', speak('Hb 13 g/dl'), 'Hb 13 gramów na decylitr');
eq('na minutę', speak('100 ml/min'), '100 mililitrów na minutę');
eq('masa ciała', speak('10 mg/kg mc.'), '10 miligramów na kilogram masy ciała');
eq('komórki na mikrolitr', speak('Leukocyty 12000/μl.'), 'Leukocyty 12000 na mikrolitr.');
eq('ukośnik między słowami to „lub”', speak('ból/gorączka'), 'ból lub gorączka');

/* ---------- 3. Progi i znaki matematyczne ---------- */
eq('co najmniej', speak('CRP ≥ 150 mg/l'), 'CRP co najmniej 150 miligramów na litr');
eq('co najwyżej', speak('Wiek ≤ 40 lat'), 'Wiek co najwyżej 40 lat');
eq('powyżej', speak('Temperatura > 38 °C'), 'Temperatura powyżej 38 stopni Celsjusza');
eq('poniżej', speak('Hb < 13,5 g/dl'), 'Hb poniżej 13,5 grama na decylitr');
eq('plus minus', speak('Średnio 42 ± 8 lat'), 'Średnio 42 plus minus 8 lat');
eq('razy', speak('Ryzyko ×3 większe'), 'Ryzyko razy 3 większe');
eq('zakres liczb', speak('Od 25–30 mg'), 'Od 25 do 30 miligramów');
eq('strzałka', speak('Rozpoznanie → leczenie'), 'Rozpoznanie, a dalej leczenie');
eq('wzrost i spadek', speak('CRP ↑, Hb ↓'), 'CRP wzrost, Hb spadek');

/* ---------- 4. Skróty i zapis naukowy ---------- */
eq('na przykład', speak('np. amoksycylina'), 'na przykład amoksycylina');
eq('między innymi', speak('m.in. cefalosporyny'), 'między innymi cefalosporyny');
eq('dożylnie', speak('Podano i.v.'), 'Podano dożylnie');
eq('doustnie', speak('Lek p.o.'), 'Lek doustnie');
eq('podskórnie', speak('Heparyna s.c.'), 'Heparyna podskórnie');
eq('około', speak('ok. 30 min'), 'około 30 minut');
eq('wobec', speak('19% vs 32%'), '19 procent wobec 32 procent');
eq('iloraz szans', speak('OR 2,1'), 'iloraz szans 2,1');
/* ⚠️ „RR” po polsku to najczęściej ciśnienie tętnicze, a nie ryzyko względne – lektor nie może zgadywać */
eq('RR jako ciśnienie', speak('RR 140/90 mm Hg.'), 'ciśnienie tętnicze 140/90 milimetrów słupa rtęci.');
eq('RR jako ciśnienie bez ukośnika', speak('RR 120 mm Hg.'), 'ciśnienie tętnicze 120 milimetrów słupa rtęci.');
eq('RR jako ryzyko względne', speak('RR 0,8'), 'ryzyko względne 0,8');
eq('RR jako ryzyko względne z równaniem', speak('RR = 2 w badaniu'), 'ryzyko względne równe 2 w badaniu');
eq('RR niejednoznaczne zostaje skrótem', speak('Zmierzono RR i tętno.'), 'Zmierzono RR i tętno.');
eq('HR jako tętno', speak('HR 90/min.'), 'częstość akcji serca 90 na minutę.');
eq('HR jako hazard względny', speak('HR 0,72'), 'hazard względny 0,72');
eq('przedział ufności', speak('95% CI 1,2–3,4'), '95-procentowy przedział ufności 1,2 do 3,4');
eq('liczebność', speak('n = 120'), 'n równe 120');
eq('według', speak('wg wytycznych'), 'według wytycznych');
eq('punkty', speak('8 pkt w skali'), '8 punktów w skali');
eq('rycina', speak('ryc. 2 pokazuje'), 'rycina 2 pokazuje');

/* ---------- 5. Lata i rok ---------- */
eq('zakres lat', speak('W latach 2015–2020 odsetek wzrósł.'), 'W latach od 2015 do 2020 odsetek wzrósł.');
eq('rok na końcu zdania', speak('Wytyczne z 2018 r.'), 'Wytyczne z 2018 roku.');
eq('rok w środku zdania', speak('Zgodnie z wytycznymi z 2018 r. należy operować.'), 'Zgodnie z wytycznymi z 2018 roku należy operować.');
eq('rok przed nowym zdaniem', speak('Badanie z 2018 r. Kolejne prace to potwierdziły.'), 'Badanie z 2018 roku. Kolejne prace to potwierdziły.');

/* ---------- 6. Dopełniacz po przyimku („w ciągu 24 godzin”, nie „24 godziny”) ---------- */
eq('w ciągu', speak('Objawy ustąpiły w ciągu 24 h.'), 'Objawy ustąpiły w ciągu 24 godzin.');
eq('samo 24 h', speak('Leczenie trwało 24 h.'), 'Leczenie trwało 24 godziny.');
eq('do', speak('Podawać do 72 h.'), 'Podawać do 72 godzin.');
eq('powyżej z jednostką', speak('Trwało powyżej 48 h.'), 'Trwało powyżej 48 godzin.');

/* ---------- 7. Czego lektor czytać NIE może ---------- */
eq('bez gwiazdek', speak('To jest **ważne**.'), 'To jest ważne.');
eq('bez podkreśleń kursywy', speak('Termin _in situ_ oznacza.'), 'Termin in situ oznacza.');
eq('bez angielskiego w nawiasie', speak('odsetek (ang. _negative appendectomy rate_, NAR) wynosił 19%'), 'odsetek wynosił 19 procent');
eq('bez łaciny w nawiasie', speak('zapalenie (łac. appendicitis) wyrostka'), 'zapalenie wyrostka');
nie('bez emoji', speak('⚠️ Uwaga na dawkę.'), '⚠');
eq('myślnik wtrącenia to przecinek', speak('Lek — podany wcześnie — działa.'), 'Lek, podany wcześnie, działa.');
eq('bez podwójnych spacji', speak('Dawka   15 mg.'), 'Dawka 15 miligramów.');

/* ---------- 8. Liczby, których nie wolno ruszyć ---------- */
eq('przecinek dziesiętny zostaje', speak('Wartość 13,5 g/dl'), 'Wartość 13,5 grama na decylitr');
eq('liczba bez jednostki zostaje', speak('Przebadano 1248 chorych.'), 'Przebadano 1248 chorych.');
eq('liczba w środku słowa nietknięta', speak('Skala APACHE II.'), 'Skala APACHE II.');
eq('data nietknięta', speak('Dnia 12.03 przyjęto.'), 'Dnia 12.03 przyjęto.');

/* ---------- 9. SSML: znaczniki akapitów i limit bajtów ---------- */
{
  const art = {title: 'Szycie ran', why: 'Bo to podstawa.',
    blocks: [{t: 'h', pl: 'Wstęp'}, {t: 'p', pl: 'Nić 5-0 na twarzy.'}, {t: 'ul', pl: ['Punkt pierwszy', 'Punkt drugi']},
      {t: 'table', cap: 'Dobór nici', head: ['a'], rows: [['b']]}],
    keyPoints: ['Wniosek'], practice: ['Praktyka'], safety: ['Ostrożnie']};
  const ssml = ssmlChunks(art).map(c => c.ssml).join('');
  for (const k of ['k top', 'k why', 'k 0', 'k 1', 'k 2', 'k 3', 'k sum'].map(x => x.replace(' ', ''))) ma('znacznik ' + k, ssml, `<mark name="${k}"/>`);
  ma('tabela tylko z tytułu', ssml, 'Szczegóły w tabeli na ekranie');
  ma('koniec artykułu', ssml, 'Koniec artykułu');
  eq('każdy kawałek jest poprawnym SSML', ssmlChunks(art).every(c => c.ssml.startsWith('<speak>') && c.ssml.endsWith('</speak>')), true);
}
{
  /* 📏 Google przyjmuje ≤ 5000 bajtów na żądanie – długi artykuł musi się pokroić, a żaden kawałek nie może przekroczyć limitu */
  const duzy = {title: 'Długi', blocks: Array.from({length: 120}, (_, i) => ({t: 'p', pl: `Akapit numer ${i + 1}. `.repeat(12)}))};
  const cz = ssmlChunks(duzy);
  eq('długi artykuł pokrojony na kawałki', cz.length > 1, true);
  eq('żaden kawałek nie przekracza 5000 bajtów', cz.every(c => Buffer.byteLength(c.ssml, 'utf8') <= 5000), true);
  ma('pierwszy akapit ma swój znacznik', cz[0].ssml, '<mark name="k0"/>');
}
{
  /* 📖 rozdział „more”: na głos idzie omówienie, pełny rozdział zostaje do czytania */
  const zSum = {title: 'T', blocks: [{t: 'more', title: 'Metody', sum: 'Krótko o metodach.', blocks: [{t: 'p', pl: 'Pełny opis metod.'}]}]};
  const t1 = ssmlChunks(zSum).map(c => c.ssml).join('');
  ma('omówienie rozdziału', t1, 'Krótko o metodach');
  nie('pełny rozdział nie idzie na głos', t1, 'Pełny opis metod');
  const bezSum = {title: 'T', blocks: [{t: 'more', title: 'Metody', blocks: [{t: 'p', pl: 'Pełny opis metod.'}]}]};
  ma('bez omówienia czytamy pełny rozdział', ssmlChunks(bezSum).map(c => c.ssml).join(''), 'Pełny opis metod');
}

if (bad) { console.log(`\n❌ ${bad} błędów w lektorze`); process.exit(1); }
console.log('✅ Lektor: odmiana jednostek, dawki „na coś”, progi, skróty, lata, dopełniacz, czyszczenie tekstu, SSML i limit bajtów.');
