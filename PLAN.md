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

## Etap 6B: ✂️ Zmiana tematyki na chirurgiczną + zdjęcia (do zaczęcia na komendę)
- [ ] `CLAUDE.md`: 4 dni chirurgii (pn, wt, śr, pt) + 2 dni interny/POZ pod LEK (czw, sb), niedziela bez zmian.
- [ ] Zdjęcia kliniczne i ryciny w artykułach (`articles/img/<id>/`, WebP do ok. 150 KB, ładowane przy przewinięciu, podpis i źródło).
- [ ] 📦 Pakiet „Szycie ran i plastyki”, potem 📦 „Ropnie i mała chirurgia skóry”.
- [ ] Decyzja: osobna dziedzina `chirurgia-tech` („Chirurgia: technika i mała chirurgia”) czy jedna „Chirurgia”.
