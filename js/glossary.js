// 📖 Słowniczek: skróty i terminy w artykułach. Dotknięcie podkreślonego skrótu → wyjaśnienie.
// Artykuł może dodać własne hasła w polu `gloss` ({"SKRÓT": "wyjaśnienie"}) – mają pierwszeństwo.
// Skróty dopasowujemy dokładnie (wielkość liter), jako całe słowa, raz na akapit.

export const GLOSS = {
  /* badania i obrazowanie */
  'TK': 'Tomografia komputerowa (ang. CT).', 'Angio-TK': 'Angiografia tomografii komputerowej – TK z kontrastem do oceny naczyń.',
  'MR': 'Rezonans magnetyczny (ang. MRI).', 'USG': 'Ultrasonografia.', 'EKG': 'Elektrokardiogram.',
  'POCUS': 'Ultrasonografia przyłóżkowa (ang. point-of-care ultrasound) – USG wykonywane przez lekarza przy łóżku chorego.',
  'ONSD': 'Średnica osłonki nerwu wzrokowego (ang. optic nerve sheath diameter) – w USG; poszerzona przy podwyższonym ICP.',
  'FIT': 'Immunochemiczny test na krew utajoną w kale (ang. faecal immunochemical test).',
  'ALARA': 'Zasada „tak nisko, jak to rozsądnie możliwe” (ang. as low as reasonably achievable) – minimalizowanie dawki promieniowania.',
  'LC-MS': 'Chromatografia cieczowa ze spektrometrią mas – dokładna metoda oznaczania np. hormonów steroidowych.',
  /* laboratorium */
  'CRP': 'Białko C-reaktywne – marker stanu zapalnego.', 'WBC': 'Leukocyty (ang. white blood cells) – liczba krwinek białych.',
  'MCV': 'Średnia objętość krwinki czerwonej; < 80 fl = mikrocytoza.', 'MCH': 'Średnia masa hemoglobiny w krwince czerwonej.',
  'Retic-Hb': 'Zawartość hemoglobiny w retikulocytach – wczesny wskaźnik dostępności żelaza dla erytropoezy.',
  'TSAT': 'Wysycenie transferyny żelazem; < 20% sugeruje niedobór żelaza.', 'SF': 'Ferrytyna w surowicy (ang. serum ferritin).',
  'HbA1c': 'Hemoglobina glikowana – średnia glikemia z ok. 3 miesięcy.', 'BNP': 'Peptyd natriuretyczny typu B – marker przeciążenia komór serca.',
  'NT-proBNP': 'N-końcowy fragment propeptydu natriuretycznego typu B – marker przeciążenia komór; zależy od wieku i czynności nerek.',
  'NGAL': 'Lipokalina związana z żelatynazą neutrofilów – marker uszkodzenia nerek.',
  'GDF-15': 'Czynnik różnicowania wzrostu 15 – cytokina uwalniana przy przeciążeniu i niedokrwieniu serca.',
  'ACTH': 'Hormon adrenokortykotropowy (kortykotropina) z przysadki – pobudza korę nadnerczy do wydzielania kortyzolu.',
  'CRH': 'Kortykoliberyna – hormon podwzgórza pobudzający wydzielanie ACTH.', 'DHEA': 'Dehydroepiandrosteron – androgen nadnerczowy.',
  'DHEAS': 'Siarczan dehydroepiandrosteronu – androgen nadnerczowy; niski m.in. w niedoczynności kory nadnerczy.',
  'CBG': 'Globulina wiążąca kortyzol (transkortyna).', 'ADH': 'Hormon antydiuretyczny (wazopresyna).', 'AVP': 'Wazopresyna argininowa (ADH).',
  'PaCO₂': 'Ciśnienie parcjalne CO₂ we krwi tętniczej; norma ok. 35–45 mm Hg.', 'PCO₂': 'Ciśnienie parcjalne dwutlenku węgla.',
  'EtCO₂': 'Stężenie CO₂ w powietrzu końcowowydechowym (kapnografia); zwykle kilka mm Hg niższe niż PaCO₂.',
  'SpO₂': 'Wysycenie hemoglobiny tlenem mierzone pulsoksymetrem.',
  'NAGMA': 'Kwasica metaboliczna z prawidłową luką anionową (ang. normal anion gap metabolic acidosis), np. po biegunce.',
  'DKA': 'Cukrzycowa kwasica ketonowa.', 'THAM': 'Trometamol – bufor zasadowy niezawierający sodu.',
  /* skale i wskaźniki */
  'GCS': 'Skala śpiączki Glasgow (3–15 pkt); ≤ 8 – zwykle wskazanie do zabezpieczenia dróg oddechowych.',
  'PESI': 'Wskaźnik ciężkości zatorowości płucnej (ang. Pulmonary Embolism Severity Index), klasy I–V.',
  'sPESI': 'Uproszczony PESI – 6 kryteriów po 1 pkt; 0 pkt = niskie ryzyko zgonu w 30 dni.',
  'AIRS': 'Skala odpowiedzi zapalnej w zapaleniu wyrostka (ang. Appendicitis Inflammatory Response Score).',
  'APSI': 'Skala ciężkości zapalenia wyrostka (ang. Appendicitis Severity Index).',
  'CURB-65': 'Skala ciężkości pozaszpitalnego zapalenia płuc: splątanie, mocznik, oddechy, ciśnienie, wiek ≥ 65.',
  'CHA₂DS₂-VA': 'Skala ryzyka udaru w migotaniu przedsionków (wersja bez kryterium płci, ESC 2024).',
  'SCORE2': 'Skala ESC ryzyka 10-letniego zdarzeń sercowo-naczyniowych u osób 40–69 lat.',
  'MAP': 'Średnie ciśnienie tętnicze (ang. mean arterial pressure).', 'CPP': 'Ciśnienie perfuzji mózgowej = MAP − ICP.',
  'SBP': 'Ciśnienie skurczowe (ang. systolic blood pressure).', 'ICP': 'Ciśnienie wewnątrzczaszkowe (ang. intracranial pressure); norma 5–15 mm Hg.',
  /* statystyka */
  'NNT': 'Liczba pacjentów, których trzeba leczyć, by jeden odniósł korzyść (ang. number needed to treat).',
  'NNH': 'Liczba pacjentów, których trzeba leczyć, by jeden doznał szkody (ang. number needed to harm).',
  'PU': 'Przedział ufności (zwykle 95%) – zakres, w którym z dużym prawdopodobieństwem leży prawdziwa wartość.',
  'RR': 'W statystyce: ryzyko względne (ang. relative risk). W opisie pacjenta: ciśnienie tętnicze (od Riva-Rocciego).',
  'HR': 'W statystyce: hazard względny (ang. hazard ratio). W opisie pacjenta: częstość rytmu serca (ang. heart rate).',
  'IRR': 'Iloraz częstości zdarzeń (ang. incidence rate ratio).', 'OR': 'Iloraz szans (ang. odds ratio).',
  'NPV': 'Ujemna wartość predykcyjna – szansa, że wynik ujemny oznacza brak choroby.',
  'PPV': 'Dodatnia wartość predykcyjna – szansa, że wynik dodatni oznacza chorobę.',
  'AUROC': 'Pole pod krzywą ROC – miara trafności testu (0,5 = jak rzut monetą, 1 = idealny).',
  'ITT': 'Analiza zgodna z zamiarem leczenia (ang. intention-to-treat).', 'NS': 'Różnica nieistotna statystycznie.',
  'GRADE': 'System oceny jakości dowodów i siły zaleceń.',
  /* choroby i stany */
  'ZP': 'Zatorowość płucna.', 'ZUM': 'Zakażenie układu moczowego.', 'IDA': 'Niedokrwistość z niedoboru żelaza (ang. iron deficiency anaemia).',
  'ID': 'Niedobór żelaza (ang. iron deficiency).', 'AKI': 'Ostre uszkodzenie nerek (ang. acute kidney injury).',
  'PChN': 'Przewlekła choroba nerek.', 'ChSN': 'Choroba sercowo-naczyniowa.', 'NChZJ': 'Nieswoiste choroby zapalne jelit (choroba Leśniowskiego-Crohna, WZJG).',
  'POChP': 'Przewlekła obturacyjna choroba płuc.', 'TBI': 'Urazowe uszkodzenie mózgu (ang. traumatic brain injury).',
  'HHD': 'Nadciśnieniowa choroba serca (ang. hypertensive heart disease).', 'LVH': 'Przerost lewej komory (ang. left ventricular hypertrophy).',
  'HFpEF': 'Niewydolność serca z zachowaną frakcją wyrzutową (≥ 50%).', 'HFrEF': 'Niewydolność serca z obniżoną frakcją wyrzutową (≤ 40%).',
  'HFmrEF': 'Niewydolność serca z łagodnie obniżoną frakcją wyrzutową (41–49%).', 'AF': 'Migotanie przedsionków (ang. atrial fibrillation).',
  'CTEPH': 'Przewlekłe zakrzepowo-zatorowe nadciśnienie płucne.', 'RVD': 'Dysfunkcja prawej komory (ang. right ventricular dysfunction).',
  'OHCA': 'Pozaszpitalne nagłe zatrzymanie krążenia.', 'IHCA': 'Wewnątrzszpitalne nagłe zatrzymanie krążenia.',
  'NZK': 'Nagłe zatrzymanie krążenia.', 'ROSC': 'Powrót spontanicznego krążenia (ang. return of spontaneous circulation).',
  'RKO': 'Resuscytacja krążeniowo-oddechowa.', 'AAS': 'Ostra niewydolność nadnerczy / przełom nadnerczowy (ang. acute adrenal crisis).',
  'HPA': 'Oś podwzgórze–przysadka–nadnercza.', 'NAR': 'Odsetek negatywnych appendektomii – usunięty wyrostek okazał się zdrowy.',
  /* serce i krążenie */
  'RV': 'Prawa komora serca.', 'LV': 'Lewa komora serca.', 'IVC': 'Żyła główna dolna (ang. inferior vena cava).',
  'ECMO': 'Pozaustrojowe utlenowanie krwi (ang. extracorporeal membrane oxygenation).',
  'CDT': 'Leczenie przezcewnikowe (ang. catheter-directed therapy) – np. tromboliza podana cewnikiem do tętnicy płucnej.',
  'USAT': 'Tromboliza przezcewnikowa wspomagana ultradźwiękami.',
  'PERT': 'Zespół szybkiego reagowania w zatorowości płucnej (ang. Pulmonary Embolism Response Team).',
  'EVD': 'Zewnętrzny drenaż komorowy – cewnik w komorze mózgu do pomiaru ICP i odprowadzania płynu.',
  'RSI': 'Intubacja w szybkiej sekwencji (ang. rapid sequence intubation).',
  'HTS': 'Hipertoniczny roztwór chlorku sodu (ang. hypertonic saline).', 'NaCl': 'Chlorek sodu.',
  'RAA': 'Układ renina–angiotensyna–aldosteron.', 'QT': 'Odstęp QT w EKG; wydłużony grozi arytmią typu torsade de pointes.',
  /* leki */
  'GLP-1': 'Glukagonopodobny peptyd 1 – hormon jelitowy; jego analogi (np. semaglutyd) obniżają glikemię i masę ciała.',
  'GLP-1RA': 'Agonista receptora GLP-1 (np. semaglutyd, liraglutyd, dulaglutyd); spowalnia opróżnianie żołądka.',
  'GIP': 'Zależny od glukozy peptyd insulinotropowy – hormon jelitowy.', 'GIPRA': 'Agonista receptora GIP (tirzepatyd działa na GIP i GLP-1).',
  'SGLT2': 'Kotransporter sodowo-glukozowy 2; jego inhibitory (flozyny, np. dapagliflozyna) – cukrzyca, niewydolność serca, PChN.',
  'ACEI': 'Inhibitor konwertazy angiotensyny (np. ramipryl, perindopryl).', 'ACE': 'Konwertaza angiotensyny.',
  'ARB': 'Antagonista receptora angiotensyny II – sartan (np. walsartan, telmisartan).',
  'CCB': 'Antagonista wapnia (ang. calcium channel blocker), np. amlodypina.',
  'DOAC': 'Doustny antykoagulant niebędący antagonistą witaminy K (np. apiksaban, rywaroksaban, dabigatran).', 'NOAC': 'To samo co DOAC.',
  'HDCz': 'Heparyna drobnocząsteczkowa (np. enoksaparyna).', 'HNF': 'Heparyna niefrakcjonowana – dożylnie, krótko działa, odwracana protaminą.',
  'NLPZ': 'Niesteroidowe leki przeciwzapalne (np. ibuprofen, naproksen).', 'ASA': 'Kwas acetylosalicylowy.',
  'ChPL': 'Charakterystyka Produktu Leczniczego – oficjalna informacja o leku (dawki, przeciwwskazania).',
  'OIT': 'Oddział intensywnej terapii.', 'SOR': 'Szpitalny oddział ratunkowy.', 'POZ': 'Podstawowa opieka zdrowotna.',
  'LEK': 'Lekarski Egzamin Końcowy.',
  /* towarzystwa i wytyczne */
  'ESC': 'Europejskie Towarzystwo Kardiologiczne.', 'ESH': 'Europejskie Towarzystwo Nadciśnienia Tętniczego.',
  'AHA': 'American Heart Association – amerykańskie towarzystwo kardiologiczne.', 'ACC': 'American College of Cardiology.',
  'ACCP': 'American College of Chest Physicians – amerykańskie towarzystwo pulmonologów.',
  'NICE': 'Brytyjski Narodowy Instytut Zdrowia i Doskonałości Klinicznej – wydaje wytyczne dla NHS.',
  'SIGN': 'Szkocka sieć wytycznych międzyuczelnianych (ang. Scottish Intercollegiate Guidelines Network).',
  'UKHSA': 'Brytyjska Agencja Bezpieczeństwa Zdrowotnego.', 'NHS': 'Brytyjska publiczna służba zdrowia.',
  'WSES': 'Światowe Towarzystwo Chirurgii Ratunkowej (ang. World Society of Emergency Surgery).',
  'ERC': 'Europejska Rada Resuscytacji.', 'ANZCA': 'Australijsko-nowozelandzkie towarzystwo anestezjologów.',
  'NCS': 'Neurocritical Care Society – towarzystwo neurointensywnej terapii.', 'SIBICC': 'Konsensus z Seattle dotyczący leczenia ciężkiego urazu mózgu (2019).',
  'BSG': 'Brytyjskie Towarzystwo Gastroenterologiczne.', 'EAU': 'Europejskie Towarzystwo Urologiczne.', 'AUA': 'Amerykańskie Towarzystwo Urologiczne.',
  'ESCMID': 'Europejskie Towarzystwo Mikrobiologii Klinicznej i Chorób Zakaźnych.', 'WHO': 'Światowa Organizacja Zdrowia.',
  'FDA': 'Amerykańska Agencja Żywności i Leków.', 'KDIGO': 'Międzynarodowe wytyczne nefrologiczne (Kidney Disease: Improving Global Outcomes).',
  'PTD': 'Polskie Towarzystwo Diabetologiczne.', 'PTK': 'Polskie Towarzystwo Kardiologiczne.',
  /* statystyka i metodologia */
  'RCT': 'Badanie z randomizacją (ang. randomised controlled trial).', 'CI': 'Przedział ufności (ang. confidence interval), zwykle 95%.',
  'SD': 'Odchylenie standardowe.', 'IQR': 'Rozstęp międzykwartylowy (od 25. do 75. percentyla).',
  'VAS': 'Wizualna skala analogowa – np. nasilenie bólu na odcinku 0–10 lub 0–100.', 'CONSORT': 'Standard raportowania badań z randomizacją.',
  /* choroby, leki i zabiegi z artykułów 7–12 XII 2026 */
  'RSV': 'Syncytialny wirus oddechowy – główna przyczyna zapalenia oskrzelików u niemowląt.', 'ZDDO': 'Zakażenie dolnych dróg oddechowych.',
  'RT-PCR': 'Reakcja łańcuchowa polimerazy z odwrotną transkrypcją – wykrywanie RNA wirusa.', 'BMI': 'Wskaźnik masy ciała (kg/m²).',
  'MACE': 'Poważne niepożądane zdarzenia sercowo-naczyniowe (zgon sercowo-naczyniowy, zawał, udar).',
  'UACR': 'Stosunek albuminy do kreatyniny w moczu (mg/g lub mg/mmol) – marker uszkodzenia nerek.',
  'DKD': 'Cukrzycowa choroba nerek (ang. diabetic kidney disease).', 'ESKD': 'Schyłkowa niewydolność nerek (ang. end-stage kidney disease).',
  'MASLD': 'Stłuszczeniowa choroba wątroby związana z zaburzeniami metabolicznymi (dawniej NAFLD).',
  'T1DM': 'Cukrzyca typu 1.', 'T2DM': 'Cukrzyca typu 2.', 'SSTI': 'Zakażenia skóry i tkanek miękkich.',
  'MRSA': 'Gronkowiec złocisty oporny na metycylinę.', 'ESBL': 'β-laktamazy o rozszerzonym spektrum – oporność pałeczek Gram-ujemnych na cefalosporyny.',
  'IWGDF': 'Międzynarodowa grupa robocza ds. stopy cukrzycowej (wytyczne).', 'IDSA': 'Amerykańskie Towarzystwo Chorób Zakaźnych (wytyczne).',
  'ELC': 'Wczesna cholecystektomia laparoskopowa (zwykle do 7 dni od przyjęcia, najlepiej do 72 h od początku objawów).',
  'DLC': 'Odroczona cholecystektomia laparoskopowa (po ok. 6 tygodniach).', 'ILC': 'Cholecystektomia laparoskopowa w okresie pośrednim (po 7–10 dniach).',
  'PTGBD': 'Przezskórny drenaż pęcherzyka żółciowego (cholecystostomia).', 'CBDS': 'Kamica przewodu żółciowego wspólnego.',
  'ECPW': 'Endoskopowa cholangiopankreatografia wsteczna (ERCP).', 'MRCP': 'Cholangiopankreatografia rezonansu magnetycznego.',
  /* 📚 ostry brzuch: wyrostek */
  'OZWR': 'Ostre zapalenie wyrostka robaczkowego (ang. acute appendicitis, AA).', 'AA': 'Ostre zapalenie wyrostka robaczkowego (ang. acute appendicitis).',
  'AIR': 'Skala Appendicitis Inflammatory Response – objawy + leukocyty, odsetek neutrofilów, CRP; 0–12 pkt.',
  'PAS': 'Pediatric Appendicitis Score (Samuel) – skala ryzyka OZWR u dzieci, 0–10 pkt.',
  'NOM': 'Leczenie nieoperacyjne (ang. non-operative management) – np. antybiotyki zamiast operacji.',
  'LA': 'Appendektomia laparoskopowa (ang. laparoscopic appendectomy).', 'OA': 'Appendektomia otwarta (ang. open appendectomy).',
  'PCT': 'Prokalcytonina – marker zakażenia bakteryjnego.',
  'ANC': 'Bezwzględna liczba neutrofilów (ang. absolute neutrophil count).',
  'ROC': 'Krzywa ROC – czułość vs 1 − swoistość; pole pod nią (AUC) 0,5 = przypadek, 1 = test idealny.',
  'EUS': 'Ultrasonografia endoskopowa.', 'IOC': 'Śródoperacyjna cholangiografia.', 'LUS': 'Śródoperacyjne USG laparoskopowe.',
  'GnRH': 'Gonadoliberyna; analogi i antagoniści GnRH hamują czynność jajników.', 'ESHRE': 'Europejskie Towarzystwo Rozrodu Człowieka i Embriologii.',
  /* badania kliniczne (nazwy) */
  'PEITHO': 'Badanie z randomizacją: tenekteplaza + heparyna vs heparyna w ZP pośredniego ryzyka (2014) – mniej dekompensacji, więcej krwawień.',
  'CRASH-1': 'Badanie (10 008 chorych): sterydy w urazie mózgu zwiększały śmiertelność.',
  'BICAR-ICU': 'Badanie z randomizacją: wodorowęglan sodu w ciężkiej kwasicy metabolicznej na OIT.',
  /* terminy */
  'McConnella': 'Objaw McConnella – w echo akineza wolnej ściany prawej komory z zachowaną kurczliwością koniuszka; typowy dla ostrej ZP.',
  'Monro-Kelliego': 'Doktryna Monro-Kelliego: objętość czaszki jest stała – wzrost jednego składnika (krew, płyn, mózg, guz) musi wyprzeć inny.',
  'Glasgow-Blatchford': 'Skala Glasgow-Blatchford – ryzyko w krwawieniu z górnego odcinka przewodu pokarmowego.',
  /* 💉 szczepienia (PSO) */
  'PSO': 'Program Szczepień Ochronnych – coroczny komunikat Głównego Inspektora Sanitarnego (kalendarz szczepień w Polsce).',
  'GIS': 'Główny Inspektor Sanitarny.', 'IKSz': 'Indywidualny kalendarz szczepień – plan szczepień wyrównawczych ustalany przez lekarza.',
  'NOP': 'Niepożądany odczyn poszczepienny.', 'BCG': 'Szczepionka przeciw gruźlicy (bacillus Calmette–Guérin) – żywa, podawana noworodkom.',
  'DTP': 'Szczepionka błoniczo-tężcowo-krztuścowa z pełnokomórkowym komponentem krztuśca (wP).',
  'DTaP': 'Szczepionka błoniczo-tężcowo-krztuścowa z bezkomórkowym (acellular) komponentem krztuśca – dawka dziecięca.',
  'Tdap': 'Szczepionka przeciw tężcowi, błonicy i krztuścowi ze zmniejszoną zawartością komponentu błoniczego i krztuścowego (dla starszych dzieci i dorosłych).',
  'Td': 'Szczepionka tężcowo-błonicza ze zmniejszoną zawartością komponentu błoniczego (dorośli, 19. r.ż.).',
  'DT': 'Szczepionka błoniczo-tężcowa (dawka dziecięca) – gdy są przeciwwskazania do szczepienia przeciw krztuścowi.',
  'IPV': 'Inaktywowana szczepionka przeciw poliomyelitis (typy 1, 2, 3).', 'Hib': 'Haemophilus influenzae typu b.',
  'PCV': 'Skoniugowana szczepionka przeciw pneumokokom (np. PCV13, PCV20, PCV21 – liczba = liczba serotypów).',
  'PPSV23': 'Polisacharydowa 23-walentna szczepionka przeciw pneumokokom.', 'MMR': 'Szczepionka przeciw odrze, śwince i różyczce (żywa).',
  'VZV': 'Wirus ospy wietrznej i półpaśca (varicella-zoster virus); też szczepionka przeciw ospie wietrznej.',
  'HBV': 'Wirus zapalenia wątroby typu B.', 'HAV': 'Wirus zapalenia wątroby typu A.', 'WZW': 'Wirusowe zapalenie wątroby.',
  'HBIG': 'Swoista immunoglobulina anty-HBs (profilaktyka bierna WZW typu B).', 'HBsAg': 'Antygen powierzchniowy HBV – marker zakażenia.',
  'KZM': 'Kleszczowe zapalenie mózgu.', 'HPV': 'Ludzki wirus brodawczaka.',
  'MenB': 'Szczepionka białkowa przeciw meningokokom grupy B.', 'MenACWY': 'Skoniugowana szczepionka przeciw meningokokom grup A, C, W, Y.',
  'LIT': 'Ludzka immunoglobulina przeciwtężcowa (antytoksyna, 250/500 j.m.).',
  'SCID': 'Ciężki złożony niedobór odporności (ang. severe combined immunodeficiency) – przeciwwskazanie do szczepionek żywych.',
  'HSCT': 'Przeszczepienie krwiotwórczych komórek macierzystych.', 'HIV': 'Ludzki wirus niedoboru odporności.',
};

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let cache = null;
const rx = terms => new RegExp(`(?<![\\p{L}\\p{N}_-])(${terms.sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\p{N}_-])`, 'gu');

/* wrap known terms in <button class="gl"> inside root: once per paragraph/list item/cell; skips links, buttons, EN boxes */
export function annotate(root, extra = {}) {
  const dict = {...GLOSS, ...extra};
  const re = Object.keys(extra).length ? rx(Object.keys(dict)) : (cache ||= rx(Object.keys(GLOSS)));
  const blocks = root.querySelectorAll('p, li, td, th, h2, h3, caption');
  for (const bl of blocks) {
    if (bl.closest('.en, .cite, .gl, a, button')) continue;
    const seen = new Set();
    const walker = document.createTreeWalker(bl, NodeFilter.SHOW_TEXT, {acceptNode: n =>
      n.parentElement.closest('a, button, .en, mark.gl, .gl') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const t = node.nodeValue; re.lastIndex = 0;
      let m, last = 0, frag = null;
      while ((m = re.exec(t))) {
        if (seen.has(m[1])) continue;
        seen.add(m[1]); frag ||= document.createDocumentFragment();
        frag.append(t.slice(last, m.index));
        const b = document.createElement('button'); b.className = 'gl'; b.type = 'button'; b.dataset.g = m[1]; b.textContent = m[1];
        frag.append(b); last = m.index + m[1].length;
      }
      if (frag) { frag.append(t.slice(last)); node.replaceWith(frag); }
    }
  }
  return dict;
}
