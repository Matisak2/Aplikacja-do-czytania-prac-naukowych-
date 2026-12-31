# Plan budowy – Dawka Wiedzy

Kolejny etap zaczynamy dopiero na wyraźną komendę Matiego. Po każdym etapie: pokazać efekt na telefonie.

## Ustalenia z właścicielem
- Stażysta, LEK; do 30 min dziennie; tłumaczenia **poprawne, po polsku**; tylko dla Matiego.
- Dziedziny: interna (kardiologia, diabetologia, endokrynologia, nefrologia, gastroenterologia, pulmonologia), choroby zakaźne, medycyna ratunkowa,
  farmakologia kliniczna, pediatria, neurologia, geriatria, **ginekologia i położnictwo**, **chirurgia i POZ (więcej)**. **Bez psychiatrii.**
- Proporcje: 60% podstaw / 40% nowości (suwak). Dobór przez AI z uzasadnieniem; klasyki, jeśli wciąż aktualne.
- **Dłuższe lektury** (ponad dzienny czas): tylko gdy naprawdę warto, domyślnie 1× w tygodniu (maks. 2), najlepiej w sobotę.
- Godziny: artykuł 6:30, przypomnienie 20:30 (do zmiany). Niedziela = quiz z tygodnia. Zaległe maks. 3, 1 dzień ochronny w tygodniu.
- Tylko powiadomienia w aplikacji (bez maili). Koszty: **opcja A** – przez subskrypcję Claude (zaplanowane zadanie), 0 zł dodatkowo.
- Firebase: **osobny, trzeci projekt** (obok Budżetu i Kalendarza), darmowy plan.

## Etap 1 – szkielet ✅ (czeka na ocenę Matiego)
- [x] Aplikacja PWA: Dziś, czytnik artykułu (przycisk EN przy akapicie, postęp czytania, powrót w to samo miejsce, wygląd tekstu Aa),
      Archiwum, Postępy (podstawowe), Ustawienia (wszystkie ustawienia planu dnia i treści, zapisywane na telefonie).
- [x] 3 przykładowe artykuły przetłumaczone w całości/skrócie: nadnercza (podstawy), wyrostek (chirurgia), nadciśnienie ESC 2024 (nowości, skrót).
- [x] Robot testów (artykuły, ekrany, wersja CACHE).
- [x] Wysłane na gałąź roboczą. [ ] Publikacja na GitHub Pages (zgoda na `main` albo ustawienie Pages).
- [x] Firebase: logowanie e-mail/hasło + Firestore (ustawienia, postępy, notatki, quizy w chmurze, łączenie z danymi z telefonu).

## Etap 2 – czytnik, quiz, notatki, archiwum ✅
- [x] Quiz po artykule: pytanie po pytaniu, od razu dobrze/źle + wyjaśnienie, wynik i najlepszy wynik zapisane; po quizie artykuł zaliczony.
- [x] Notatki do artykułu (zapis automatyczny), ⭐ ulubione.
- [x] Archiwum: wyszukiwarka (tytuł, temat, notatki; bez polskich znaków też działa), filtry Ulubione i Z notatkami.
- [x] Postępy: wyniki quizów.

## Etap 3 – motywacja ✅
- [x] Seria dni z rzędu (liczy się artykuł, quiz tygodnia lub powtórki) + 🛡️ dzień ochronny raz w tygodniu; dni bez artykułu nie przerywają.
- [x] Cele tygodniowe i miesięczne (Ustawienia), 23 odznaki z powiadomieniem o nowej.
- [x] Powtórki fiszek: 1, 3, 7, 14, 30, 60 dni („Pamiętam” / „Nie pamiętam”), karta „Powtórki na dziś”.
- [x] Niedzielny quiz z tygodnia (pytania z przeczytanych artykułów), dostępny też z Postępów.

## Etap 4 – automaty
- [x] Powiadomienia push (GitHub Actions co 30 min + Web Push): rano artykuł dnia (+ fiszki), wieczorem przypomnienie z serią, tylko gdy
      dziś nic nie zrobiono; niedziela – quiz z tygodnia. Włączanie w ⚙️ → Powiadomienia.
- [x] Eksport ustawień treści → `plan/ustawienia.json` (środa wieczorem) dla automatu.
- [x] Mati: sekret `FIREBASE_SA` na GitHubie (działa – powiadomienia zapisane na telefonie).
- [x] Cotygodniowe zaplanowane zadanie Claude (czwartek 4:07): artykuły na pn–sb wg `CLAUDE.md` i `plan/ustawienia.json`.

## Etap 5 – testy i dopracowanie ✅
- [x] Robot GitHub: składnia, artykuły, logika, wersja CACHE, wszystkie ekrany (jasny/ciemny) – zielony.
- [x] Automaty bez sekretu kończą się spokojnie (bez maili o błędach).
- [x] Artykuły na 30.11–2.12 przygotowane ręcznie (pierwszy tydzień), dalej automat.
- [x] Mati: konektor PubMed w zaplanowanym zadaniu (claude.ai), sekret FIREBASE_SA, nowe reguły Firestore, powiadomienia na telefonie.

## Udoskonalenia (zgoda Matiego) ✅
- [x] 🖍️ Zakreślacz: zaznacz zdanie → zakreśl, dodaj do notatek albo zrób własną fiszkę (wraca w powtórkach).
- [x] 💬 Ocena artykułu 👍/👎 + „za łatwy / w sam raz / za trudny” → `plan/ustawienia.json` (`feedback`) dla automatu.
- [x] 📖 Słowniczek skrótów i terminów: dotknij podkreślonego skrótu → wyjaśnienie; cały słowniczek z wyszukiwarką.
- [x] 📊 Podsumowanie tygodnia z wykresami (minuty dzień po dniu, 6 ostatnich tygodni vs cel, quizy, dziedziny) – w niedzielę na ekranie Dziś.
- [x] 🖍️ Zakreślacz w 8 kolorach ze znaczeniami (do zmiany w ⚙️), lista zakreśleń w artykule i ekran „Zakreślenia” z filtrem koloru.
- [x] 📖 Pełne tłumaczenia: rozdziały poza dziennym czasem jako „W skrócie” + „Cały rozdział po polsku”; przycisk „Oryginał (PMC)”.
      Dotychczasowe skróty (nadciśnienie, BSG, wodorowęglan, ZUM, zatorowość) uzupełnione.
- [x] Automat w czwartek 4:07 (eksport ustawień i ocen w środę wieczorem) + kontrola jakości tłumaczeń.
- [x] ❌ Bank błędów z quizów w powtórkach, 📶 artykuły tydzień wstecz i naprzód offline, 🔎 wyszukiwanie w całych tekstach,
      📄 notatki i zakreślenia do PDF/pliku, 💾 kopia zapasowa (zapis i wczytanie z łączeniem), poprawka przycisków w ciemnym motywie.

## Przegląd v11 (zgoda Matiego, 29.11) ✅
- [x] Quizy bez podpowiedzi: 45 pytań przepisanych (4 wiarygodne odpowiedzi podobnej długości), kolejność odpowiedzi losowa, robot pilnuje.
- [x] Powiadomienia: szerokie okna jak w Budżecie (rano do 13:00, wieczorem do 23:30); nic, gdy dziś już zrobione.
- [x] Bezpieczeństwo: automaty tylko dla konta właściciela, eksport tylko liczb. [ ] Mati: wyłączyć zakładanie kont w konsoli Firebase.
- [x] Limity fiszek (ile dziennie, ile nowych), opis w Ustawieniach, od kiedy działają zmiany treści.
- [x] Notatki: przy łączeniu telefonu z chmurą wygrywa nowsza.
- [x] Automat: rotacja dziedzin, lepsze czasopisma, zasady quizów (CLAUDE.md).
- [x] 🎯 Tryb LEK, 🎯 wyniki w dziedzinach, 📑 spis treści, ⚡ szybka powtórka, 🌙 motyw „Auto”.
- [x] 🎧 Czytanie na głos (lektor): nagrania WaveNet w Firebase Storage, odtwarzacz w tle, ekran blokady, podświetlanie akapitu.
- [ ] Na później (do decyzji): zwinięcie siatki odznak.

## Etap 6A: 🔒 Prywatne artykuły (zgoda Matiego, 29.12) ✅
Repozytorium jest publiczne, więc pełne tłumaczenie pracy z klauzulą „ND” byłoby jej rozpowszechnianiem.
Rozwiązanie: kod zostaje publiczny, a treści, których nie wolno udostępniać, idą do prywatnej części chmury Matiego –
tam jest to naprawdę użytek osobisty, więc tłumaczenie może być pełne i wierne, z przyciskiem **EN** przy każdym akapicie.
- [x] `js/private.js` – czytanie z Firestore `users/<uid>/arts` (spis, pakiety, quizy, wyszukiwarka, treść artykułu).
- [x] `js/articles.js` – jeden spis z publicznych i prywatnych; treść z właściwego miejsca; po wylogowaniu prywatne znikają.
- [x] ⬆️ Wczytanie prywatnych artykułów **w aplikacji** (⚙️ → 📄 → 🔒) – jedyna droga, która działa od ręki: klucz Firebase jest
      sekretem GitHub Actions, a prywatne treści nie przechodzą przez repozytorium, więc automat nie wyśle ich sam.
- [x] `scripts/arts.mjs` – ta sama wysyłka z lokalnego folderu `private/`, na wypadek gdyby automat kiedyś dostał klucz; nigdy nie kasuje sam.
- [x] `js/artindex.js` – spisy liczone tak samo w przeglądarce i w Node, żeby obie drogi dały identyczny wynik.
- [x] 🏁 Przy okazji naprawiony wyścig z raportu (B6): karta lektora podpinała przyciski po dwóch `await`, więc przy przerysowaniu
      ekranu w tym czasie aplikacja rzucała błędem „Cannot read properties of null”. Znalazł to test w przeglądarce.
- [x] Aplikacja: plakietka 🔒, „zaloguj się” zamiast „sprawdź internet”, licznik w ⚙️, zapis własnej kopii do pliku.
- [x] Powiadomienia (`notify.mjs`) widzą prywatny artykuł dnia.
- [x] Roboty: `tests/private.mjs` (nowy) i `tests/articles.mjs` sprawdzający folder `private/` tak samo jak publiczny.
- [x] Zasady w `CLAUDE.md`: dwie drogi licencyjne – publiczna (tylko CC) i prywatna (pełne tłumaczenie na użytek własny).
- [ ] Lektor 🎧 prywatnych artykułów – wymaga osobnych reguł Firebase Storage (nagranie z samym linkiem jest dostępne dla każdego, kto go ma).
- [ ] Mati: zalogować się w aplikacji na telefonie, żeby prywatne artykuły były widoczne.

## Etap 6C: 🛟 Poprawki i pomysły z przeglądu (komenda Matiego, 29.12) ✅
Raport z przeglądu wskazał 9 błędów (B1–B9) i 47 pomysłów. Mati wybrał błędy B1–B9 oraz pomysły
1–12, 17, 19, 20, 25–27, 39 i 40–47. Wszystko gotowe i opublikowane na `main`.

**Błędy.** B1 chmura nie składa całości, dopóki nie odezwą się wszystkie dokumenty części (fiszki i notatki
nie znikają już na moment przy pierwszym logowaniu). B2 każde ustawienie ma datę zmiany – wygrywa nowsza,
więc zmiana bez internetu nie przepada, a przywrócenie starej kopii nie cofa ustawień. B3 zapas offline z ~2,5 MB
na start do ok. 400 KB. B4 pozycja czytania zapisuje się najwyżej raz na 10 s, w osobnym dokumencie.
B5 cofnięcie „przeczytane” zabiera fiszki artykułu. B6 każde przejście ma swój numer – stary ekran nie nadpisuje
nowszego (przy okazji naprawiony realny błąd karty lektora). B7 → pomysł 42. B8 alarm planu nie budzi o 23:50.
B9a–B9g siedem drobiazgów.

**Format artykułu i treść.** 🖼️ ryciny i zdjęcia kliniczne (blok `figure`, ⤢ pełny ekran, obrazy w pamięci na stałe),
🪜 „krok po kroku” do odhaczania przy zabiegu, 🩺 winiety kliniczne w quizie (zasada + robot), 🔗 „Przeczytaj też”,
🎚️ poziom trudności (plakietka + filtr), 📖 słowniczek mówi też po polsku (59 terminów chirurgicznych, rozpoznawane
także z wielkiej litery), 💊 leki prowadzą do Rejestru Produktów Leczniczych, 🇵🇱 rubryka o realiach w Polsce wraca
do życia (dotąd 0 z 70 prac).

**Nauka.** 🗺️ mapa pokrycia LEK (10 działów egzaminu, 200 pytań wg rozporządzenia; mówi wprost, że bioetyki,
orzecznictwa i zdrowia publicznego – 25 pytań – aplikacja nie obejmuje), 📚 pakiet jako całość (własny quiz,
„ukończony”), 🩺 ściąga na dyżur, 🟢 „umiem” ≠ „przeczytane”, 📉 kiedy wracają fiszki, 📅 oś tygodni,
⏱️ realny czas czytania, 🇬🇧 wszystkie oryginały jednym przyciskiem, 📊 same tabele.

**Niezawodność.** 📶 B7: `search.json` i `study.json` w kawałkach z odciskiem w nazwie – tygodniowo dociąga się
jeden kawałek zamiast ~1,3 MB. 🎧 `tests/speech.mjs` (120 sprawdzeń; znalazł, że „RR 128/80 mm Hg” lektor czytał
jako „ryzyko względne”). 🔗 `tests/links.mjs` + cotygodniowy robot pukający pod każdy DOI i PMC.
🤖 `tests/rules.mjs` pilnujący zasad z `CLAUDE.md` (znalazł pracę z MDPI bez wymaganego punktu o czasopiśmie).
🖥️ robot przeglądarkowy sprawdza wreszcie kopię zapasową i dwa nowe ekrany. 📣 „Co nowego” po aktualizacji.
🆘 tryb awaryjny, gdy automat nie dostarczył artykułów.

**Zostało z raportu (nie było w komendzie):** pomysły 13–16, 18, 21–24, 28–38 oraz 🎧 lektor prywatnych artykułów.

## Etap 6B: ✂️ Zmiana tematyki na chirurgiczną + ryciny (komenda Matiego, 30.12.2026)
- [x] **Decyzja o dziedzinie: osobna** `malachirurgia` – 🪡 „Mała chirurgia i technika” (hue 220, waga 2).
      Powód: przy 4 dniach chirurgii w tygodniu jedna wspólna „Chirurgia” zabrałaby ok. 2/3 wszystkich artykułów,
      przez co 🎯 wyniki w dziedzinach i 🗺️ Mapa LEK przestałyby cokolwiek mówić (duża chirurgia i szycie ran
      to pod LEK zupełnie inny materiał). W Mapie LEK obie wchodzą do działu „Chirurgia” (27 pytań).
      Gdyby Mati wolał jedną dziedzinę – to jedna linia w `js/domains.js` i pole `domain` w artykułach.
- [x] `CLAUDE.md`, zasada 3: **4 dni chirurgii (pn, wt, czw, sb) + 2 dni interny/POZ pod LEK (śr, pt)**,
      co najmniej 2 z 4 dni chirurgicznych z `malachirurgia`. Sobota zostaje dniem dłuższej lektury.
- [x] ⚠️ Skutek uboczny opisany wprost w `CLAUDE.md`: przy 2 dniach interny 13 pozostałych dziedzin wraca
      średnio raz na 6–7 tygodni. Rotacja „raz na 4 tygodnie” dotyczy teraz tylko chirurgii, reszta idzie
      kolejką „kto najdawniej”; szerokość pod LEK nadrabiają 📚 pakiety w Dodatkowych.
- [x] `tests/rules.mjs`: pilnuje 4 dni chirurgii w tygodniu (błąd), ≥ 2 artykułów małej chirurgii (uwaga),
      nowego okna rotacji oraz tego, że **artykuł z `malachirurgia` ma rycinę i „krok po kroku”** (błąd).
      Obowiązuje od `CHIR_OD` = 2027-01-04, czyli od pierwszego tygodnia po zmianie.
- [x] 🖼️ Ryciny **dorysowane do 5 artykułów, które już są w aplikacji** (prośba Matiego z 30.12):
      ropień okołoodbytniczy (4 umiejscowienia), głębokość NSTI (warstwy powłok), klasyfikacja Hincheya I–IV,
      pomiar QT i wzór Bazetta, umiejscowienie szczeliny odbytu. Wszystkie w `currentColor`, więc działają
      w jasnym, ciemnym i czarnym motywie; sprawdzone w przeglądarce przy 390 px.
- [ ] 📦 Pakiet „Szycie ran i plastyki”, potem 📦 „Ropnie i mała chirurgia skóry” – **dopiero gdy będą artykuły**
      (pakiet wskazuje istniejące id, robot tego pilnuje). Pierwsze artykuły małej chirurgii robi automat
      z czwartku 31.12 na tydzień 2027-01-04…09.
- [x] 📷 **Prawdziwe zdjęcia kliniczne – rozwiązane** (30.12). PMC blokuje automaty i nie obchodzimy tego,
      ale pliki rycin leżą w oficjalnym otwartym mirrorze PMC na AWS `pmc-oa-opendata.s3.amazonaws.com`
      (host dozwolony). Przepis zapisany w `CLAUDE.md`, zasada 7: jak znaleźć katalog, jak czytać podpisy
      z `.xml`, jak odrzucić ryciny cudze („reprinted / with permission”), konwersja do WebP i obejrzenie
      pliku przed publikacją.
- [x] 4 **zdjęcia endoskopowe** w `2026-12-16-krwawienie-z-gornego-odcinka-endoskopia` (CC BY 4.0, Turk J
      Gastroenterol): przyczyny krwawienia, narzędzia i techniki hemostazy, żylaki przełyku i żołądka, GAVE.
      Podpisy były już przetłumaczone, więc zamieniły się w podpisy rycin. Razem 177 kB.
- [x] 🐛 Przy okazji **błąd**: aplikacja nie dodawała przedrostka `articles/` do `src` ryciny, więc każde
      zdjęcie dawało 404 (dotąd wszystkie ryciny były w SVG, więc nikt tego nie zauważył). Naprawione,
      a `tests/screens.mjs` sprawdza teraz, że pliki naprawdę się wczytały – sprawdzone przez zepsucie ścieżki.
- [x] 📸 **7 zdjęć klinicznych i dermoskopowych** w `2026-12-23-wlosy-2-golenie-depilacja-wrastajace-wlosy`:
      wnikanie ostrych końców włosów, penetracja pozamieszkowa i przezmieszkowa, uwięziony włos,
      końce włosów po goleniu na sucho, grudki i krostki na szyi oraz bliznowce, tępe końce po kremie
      do depilacji. Dawny akapit opisujący ryciny słowami zastąpiony notą o rycinie 8.
      ✅ **Zgoda Matiego na licencję CC BY-NC 3.0 w tym artykule – 30.12.2026** (dotyczy tej jednej pracy;
      przy innej pracy na 3.0 nadal trzeba zapytać). Kadry obejmują tylko żuchwę i szyję, bez oczu –
      pacjenci nierozpoznawalni; w plikach nie ma żadnych metadanych aparatu.
- [x] 🧠 **6 obrazów radiologicznych** w `2026-12-29-trombektomia-mechaniczna-udar-niedokrwienny`
      (CC BY-NC 4.0, BMJ Medicine): angiografie mTICI 0–3, niedrożność M1 z aspiracją skrzepliny,
      ASPECTS w TK, perfuzja TK z niezgodnością, pc-ASPECTS w MR dyfuzyjnym, wskaźnik most–śródmózgowie.
      Sprawdzone: w obrazach nie ma danych pacjenta, tylko napisy programu (RAPID, CBF, Tmax).
- [x] 🫁 **Zdjęcie urządzenia** do treningu mięśni wdechowych w `2027-01-02-prehabilitacja-przed-operacja`,
      a rycinę ćwiczeń oddechowych (w oryginale z angielskimi napisami w obrazie) **narysowałem po polsku** –
      wcześniej jej treść była ścięta do jednego zdania.
- [x] Przejrzane **wszystkie 65 prac z PMCID**: 40 ma pliki rycin, 15 pozostałych (wytyczne WSES i kilka innych)
      nie ma ich w ogóle. Z tych 40 prawdziwe zdjęcia i obrazy radiologiczne są w 5 pracach – wszystkie już
      wykorzystane. Reszta to schematy blokowe, wykresy leśne i diagramy PRISMA, bo czytamy głównie wytyczne
      i metaanalizy; przedruk angielskiego schematu niewiele daje, lepiej rysować po polsku.
- [x] 🖍️ **Trzy angielskie schematy przerysowane po polsku** (30.12, na prośbę Matiego): przestrzeń
      Virchowa-Robina (`2026-12-02-wodoroweglan-sodu-ostra-kwasica`), cykl wzrostu włosa z czynnikami
      przesuwającymi równowagę anagen–telogen (`2026-12-23-wlosy-1-…`) i poziomy węzłów chłonnych szyi
      I–VI (`2026-12-22-guzki-tarczycy-…`). Wszystkie w `currentColor`, więc działają w każdym motywie,
      i zastąpiły dawne akapity „opis słowny”.
      ⚠️ Rycina 3 oryginału ETA jest „modified from reference 15”, czyli przeróbką cudzej – dlatego
      narysowana od zera, nie przedrukowana.
      🐛 Przy okazji: mój szablon SVG podwajał początek `viewBox` (`"0 0 0 0 400 318"`), przez co
      przeglądarka ignorowała wymiary i rysunki były przycięte. Wykryte dopiero po obejrzeniu zrzutów –
      robot tego nie łapie, bo SVG jest formalnie poprawnym tekstem.
- [ ] Ryciny cudze, odrzucone świadomie: `PMC6006983` Fig. 1 (wskaźnik zrostów otrzewnowych – „reproduced
      with permission”), `PMC6484575` Fig. 1 (laser w torbieli włosowej – „reprinted with permission”).
- 📌 Kandydat na pierwszy artykuł małej chirurgii (sprawdzona licencja **CC BY 4.0**):
      Niederstätter IM, Schiefer JL, Fuchs PC. *Surgical Strategies to Promote Cutaneous Healing.*
      Med Sci (Basel) 2021;9(2):45. PMID 34208722, PMC8293365, doi 10.3390/medsci9020045 – podział ran,
      oczyszczanie chirurgiczne, dobór nici i techniki szwu, czas zamknięcia, drabina rekonstrukcyjna, STSG.
      ⚠️ MDPI (wydawnictwo masowe) → obowiązkowy punkt o czasopiśmie w „Czytaj krytycznie” i maks. 1 taka praca
      w tygodniu.

## 📅 Tydzień 2027-01-04 – 2027-01-09 (automat, 31.12.2026)
- [x] Sześć artykułów: pon. 🪡 ropne zapalenie apokrynowe (wytyczne australijskie), wt. ✂️ przepuklina
      uwięźnięta (WSES 2017), śr. 👶 zapalenie oskrzelików (wytyczne włoskie), czw. 🪡 keloidy,
      pt. 🫘 ostra hiperkaliemia, sob. ✂️ wrzód trawienny perforowany i krwawiący (WSES 2020, dłuższa lektura).
      Plan 4 + 2 zachowany (2 × mała chirurgia), żadna dziedzina dzień po dniu.
- [x] Siedem własnych schematów po polsku (filary i mapa ropnego zapalenia apokrynowego, blizna przerostowa
      a keloid, drabina leczenia keloidów, ewolucja EKG w hiperkaliemii, klasy Forresta) oraz sześć bloków
      🪜 „krok po kroku”.
- [x] Słowniczek: **+30 haseł** (IHS4, HiSCR, HiSQoL, DLQI, ABSS, RDAI, HFCWC, AGREE II, TEP, TAPP, PULP,
      ATLS, ESBL, VRE, UBT, BRASH, QRS i in.), `ACS` dopisany do `AMBIG` (trzy znaczenia). `CACHE` → `dawka-v29`.
- [ ] 💡 `plan/zyczenia.json` **nie istnieje** – w tym tygodniu nie było żadnego życzenia do zrealizowania.
- [ ] 🔄 Przegląd kwartalny wypada **2027-01-07** – czyli w następnym uruchomieniu automatu.
- 📌 Kandydat na przyszłą dłuższą lekturę (licencja **CC BY-NC 4.0**, sprawdzona): konsensus o oparzeniach
      II stopnia, *Burns & Trauma* 2024, PMC10858447 – 21 408 słów, za duże na jeden tydzień razem z resztą.
- ⚠️ Nowsze prace *World Journal of Emergency Surgery* (2025–2026) są już na **CC BY-NC-ND** (PMC13602663,
      PMC13685332) – do publicznego folderu się nie nadają. Roczniki 2017 i 2020 są na CC BY 4.0.
