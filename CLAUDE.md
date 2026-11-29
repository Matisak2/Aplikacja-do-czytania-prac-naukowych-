# Dawka Wiedzy – kontekst projektu dla Claude

Aplikacja (PWA na telefon), która codziennie podsuwa właścicielowi **jeden artykuł naukowy z medycyny po polsku** i motywuje do przeczytania:
licznik dni, przypomnienia, quiz, powtórki (fiszki), notatki, archiwum, cele.
Właściciel: Mati – **lekarz stażysta**, przygotowuje się do LEK-u, chce być bardzo biegły w podstawach. **Nie programuje.**

## Jak pracować z właścicielem
- Pisz po polsku, prosto, krok po kroku („za rączkę”) przy każdej czynności technicznej.
- Większe zmiany: najpierw krótki plan; **kolejny etap z `PLAN.md` zaczynaj dopiero na wyraźną komendę** („zaczynaj”).
- Niczego nie twórz bez jego zgody (np. zaplanowanych zadań, projektów Firebase).
- Estetyka jak w jego innych aplikacjach (Budżet M&W): delikatne pastele, zaokrąglone kształty, Nunito, czytelność.
- Krótkie linie w kodzie (≤ ok. 200 znaków), komentarz w środku linii tylko `/* */`.

## Architektura
- Bez build stepu i frameworków. `index.html`, `style.css`, moduły ES w `js/`:
  `app.js` (ekrany i nawigacja `#/`, `#/a/<id>`, `#/archiwum`, `#/postepy`, `#/ustawienia`), `articles.js` (wczytywanie artykułów, plan dnia),
  `store.js` (ustawienia i postępy – na razie `localStorage` `dw_v1`; później Firestore `users/<uid>`), `domains.js` (dziedziny i rodzaje),
  `util.js` (daty w Polsce, odmiana, escapowanie), `quiz.js` (quiz po artykule i quiz tygodnia), `progress.js` (seria dni, dzień ochronny, cele, odznaki),
  `review.js` (fiszki: 1, 3, 7, 14, 30, 60 dni; własne fiszki Matiego mają klucz `mine#<ts>`, treść w `store.mine`;
  ❌ błędne odpowiedzi z quizów wracają jako `quiz#<artykuł>#<nr pytania>`), `merge.js` (łączenie dwóch kopii danych – chmura i plik kopii),
  `#/eksport` (notatki/zakreślenia do PDF i pliku .md, kopia zapasowa .json do zapisania i wczytania), wyszukiwarka w archiwum szuka też
  w całych tekstach (`articles/search.json`, budowany razem z indeksem),
  `glossary.js` (📖 słowniczek skrótów – `GLOSS`, w artykule podkreślone kropkami, ekran `#/slowniczek`),
  `marks.js` (🖍️ zakreślacz: zaznaczenie → zakreślenie / do notatek / własna fiszka; `store.hl`),
  ocena artykułu 👍/👎 + „za łatwy / w sam raz / za trudny” (`store.rate`), 📊 podsumowanie tygodnia `#/tydzien` (`progress.weekStats`),
  `cloud.js` (Firebase, ładowany leniwie: logowanie e-mail/hasło, Firestore `users/<uid>` = ten sam obiekt co w `store.js`;
  po zalogowaniu kopia z telefonu i z chmury są **łączone** – nic przeczytanego, rozwiązanego ani zanotowanego nie ginie).
- **Firebase**: projekt `aplikacja-do-czytania-prac` (osobny od Budżetu i Kalendarza), SDK z gstatic, wersja zamrożona 10.14.1.
  Reguły Firestore: `firebase/firestore.rules` (wklejone w konsoli) – każdy czyta i zapisuje tylko swój dokument.
- `sw.js`: offline. Pliki aplikacji (`SHELL`) zawsze komplet jednej wersji. **Przy każdej zmianie pliku z `SHELL` podbij `CACHE`** (`dawka-vN`) –
  robot `tests/cache.mjs` to sprawdza. Artykuły (`articles/*.json`): najpierw sieć, bez internetu ostatnia kopia.
- Artykuły to pliki w repozytorium: `articles/<data>-<slug>.json` + `articles/index.json` (budowany: `node tools/build-index.mjs`).
  Repo jest publiczne – dlatego **tylko prace z licencją pozwalającą na tłumaczenie i udostępnianie** (niżej). Prywatne dane (postępy, notatki)
  nigdy nie trafiają do repo – tylko telefon / Firebase.
- Ikony: `python3 tools/icons.py`.
- 🔔 **Powiadomienia**: `js/push.js` (zgoda, adres telefonu w `users/<uid>/push/<id>`), `sw.js` pokazuje je i otwiera właściwy ekran.
  Wysyła `scripts/notify.mjs` (robot `.github/workflows/notify.yml` co 30 min; kiedy i co – `scripts/when.mjs`, testy w `tests/logic.mjs`).
  Klucze Web Push tworzy automat sam: prywatny `srv/vapid` (zamknięty), publiczny `pub/vapid`. Dziennik wysyłki: `users/<uid>/srv/pushlog`.
- 📤 `scripts/export.mjs` (robot `export.yml`, środa 21:13 zimą): ustawienia treści → `plan/ustawienia.json` (tylko preferencje, bez historii).
- Sekret GitHuba **`FIREBASE_SA`** = klucz konta usługi Firebase (Ustawienia projektu → Konta usługi → Wygeneruj klucz prywatny,
  cały plik JSON wklejony w GitHub → Settings → Secrets and variables → Actions).

## Format artykułu (`articles/<id>.json`)
`id` = `YYYY-MM-DD-slug` (data = dzień, w którym artykuł jest „artykułem dnia”), `date`, `kind` (`podstawy` | `nowosci`), `domain` (id z `js/domains.js`),
`minutes` (≈ słowa PL / 150), `long` (true = dłuższa lektura), `lek` (przydatne do LEK-u), `title` (PL), `titleOrig`, `why` (2–3 zdania „dlaczego warto”),
`scope` `{full, text}` (pełny tekst czy skrót i co pominięto), `readerNotes` (lista: „Czytaj krytycznie” – nieścisłości, ograniczenia, różnice z wytycznymi,
jednostki), `source` `{authors, journal, year, doi, pmid, pmcid, citation}`, `license` `{name, url, changes}`,
`blocks` – tekst akapit po akapicie: `{t:'h'|'h3'|'p', pl, en}`, `{t:'ul'|'ol', pl:[…], en:[…]}`, `{t:'table', cap, head:[…], rows:[[…]], note}`;
w tekście wolno `**pogrubienie**` i `_kursywa_`. `keyPoints`, `practice` („co to zmienia w praktyce”), `safety`,
`quiz` (5 pytań w stylu LEK-u: `{q, options:[4], correct:0–3, explain}`), `cards` (6–8 fiszek `{front, back}`).
Rozdziały poza dziennym czasem: blok `{t:'more', title, sum, min, blocks:[…]}` – `sum` to skondensowane, ale **kompletne** omówienie
(wszystkie liczby i wnioski rozdziału, akapity rozdziela `\n\n`), `blocks` – pełne tłumaczenie rozdziału (rozwijane przyciskiem); wtedy też `minutesFull`
(cała praca), a `minutes` = główny tekst + omówienia.
Opcjonalnie `gloss` (`{"SKRÓT": "wyjaśnienie"}`) – skróty spoza `js/glossary.js` (nowe, częste skróty lepiej dopisać od razu do `GLOSS`).
Robot `node tests/articles.mjs` sprawdza wszystko powyżej.

## 🤖 Cotygodniowy automat (etap 4) – jak przygotować artykuły
Raz w tygodniu (**czwartek ok. 4:07** – limit tygodniowy Matiego odnawia się w środę wieczorem; zadanie budzi tę samą sesję Claude) zaplanowane zadanie Claude przygotowuje artykuły na **poniedziałek–sobotę** następnego tygodnia (4 dni zapasu na poprawki)
(niedziela = quiz z tygodnia; daty, których brakuje w `articles/index.json`). Ustawienia bierze z `plan/ustawienia.json`
(czas `minutes`, proporcje `basics`, wagi `weights` 0/1/2, `longPerWeek`/`longDay`, `weakFields` – dziedziny ze słabszymi quizami → trochę więcej,
`feedback` – oceny Matiego: `up/down` (👍/👎), `easy/ok/hard` i to samo w `byField`; więcej „za trudny” → prostsze przeglądy i podstawy,
więcej „za łatwy” → bardziej zaawansowane; dziedzina z przewagą 👎 → mniej lub inny typ prac).
Nie powtarzaj tematów z ostatnich tygodni (sprawdź tytuły w indeksie). Publikuj od razu na `main` (zgoda właściciela). Zasady:
1. **Źródła**: PubMed / PubMed Central (konektor PubMed). Najpierw artykuły przeglądowe, wytyczne i ich omówienia, przełomowe badania,
   metaanalizy; także klasyki, jeśli nadal aktualne. Wolą renomowane czasopisma; prace jednego autora w słabszych czasopismach tylko z ramką krytyczną.
2. **Licencja**: pełne tłumaczenie tylko dla CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA 4.0 lub CC0 (sprawdź `get_copyright_status`;
   brak potwierdzonej licencji = nie publikuj). **Bez „ND”** (zakaz utworów zależnych). W `license.changes` opisz zmiany.
3. **Proporcje**: domyślnie 60% podstaw / 40% nowości (ustawienie `basics`). Dziedziny wg wag z ustawień (chirurgia i POZ = „więcej”),
   ginekologia i położnictwo tak, **psychiatria – nie**. Nastawienie na LEK i na to, co potrzebne każdemu lekarzowi.
4. **Długość**: zgodnie z ustawieniem `minutes` (10/20/30; ok. 150 słów PL na minutę). **Zawsze tłumacz całą pracę** (bez bibliografii) – nic nie
   pomijamy (życzenie Matiego). Gdy całość przekracza dzienny czas: najważniejsze rozdziały (LEK, praktyka, dawki, wnioski) w tekście głównym,
   pozostałe jako bloki `more` (omówienie + pełny rozdział pod przyciskiem); `scope.full = true`, w `scope.text` napisz, co jest w omówieniach.
   Wyjątkowo wartościowa praca może być **dłuższą lekturą** (`long: true`): najwyżej `longPerWeek` (domyślnie 1, maks. 2) w tygodniu,
   najlepiej w `longDay` (domyślnie sobota). Zalecenia powtarzane w treści (np. wytyczne) wystarczy podać raz – zaznacz to.
5. **Niedziela** (gdy `sundayQuiz`): bez nowego artykułu – quiz z tygodnia. Dni bez artykułu wg ustawienia `days`.
6. **Tłumaczenie**: wierne, pełne zdania, poprawna polska terminologia medyczna (przy pierwszym użyciu angielski termin w nawiasie, np.
   „odsetek negatywnych appendektomii (ang. _negative appendectomy rate_, NAR)”). Liczby, dawki, jednostki i progi **dokładnie jak w oryginale**
   (polski zapis: przecinek dziesiętny). Cudzysłowy polskie „…”. Pomijamy bibliografię i numery odnośników. Ryciny opisujemy słownie.
7. **Dodatki**: „Dlaczego warto”, „Czytaj krytycznie” (nieścisłości, różnice z aktualnymi wytycznymi ESC/ESH/KDIGO/PTD itd., jednostki w Polsce),
   wnioski, praktyka, bezpieczeństwo, 5 pytań, 6–8 fiszek.
8. **Kontrola jakości** (po każdym artykule, przed commitem): jeszcze raz przejdź oryginał akapit po akapicie i porównaj z tłumaczeniem
   wszystkie liczby, dawki, jednostki, progi, przedziały ufności, nazwy badań i leków, autorów (z `get_article_metadata`), DOI/PMID/PMCID,
   oraz czy żadne zdanie nie zginęło (także w blokach `more`). Odpowiedzi w quizie i fiszkach muszą wynikać z tekstu. Błędy popraw,
   a wątpliwości oryginału (literówki, sprzeczności) opisz w „Czytaj krytycznie”. W podsumowaniu dla Matiego napisz, co poprawiono.
9. Słowniczek: nowe skróty z artykułów dopisz do `js/glossary.js` (wtedy podbij `CACHE` w `sw.js`) albo do pola `gloss` artykułu.
10. Po dodaniu: `node tools/build-index.mjs` (buduje też `search.json`), `node tests/articles.mjs`, commit i push.

## Testowanie
- `node tests/logic.mjs` – seria dni, dzień ochronny, cele, odznaki, fiszki, plan dnia (przykłady policzone ręcznie).
- `node tests/articles.mjs` – format, licencje, czas czytania, zgodność indeksu, maks. 2 długie artykuły w tygodniu.
- `node tests/screens.mjs` – wszystkie ekrany w niewidocznej przeglądarce jak na telefonie (jasny i ciemny motyw): błędy JS, nic poza ekranem,
  przycisk EN, „przeczytane”, zapis ustawień. Zrzuty: `SHOTS=<katalog> node tests/screens.mjs`.
- `node tests/cache.mjs <commit przed zmianą>` – podbity `CACHE` w `sw.js` przy zmianie plików aplikacji.
- Robot `.github/workflows/test.yml` uruchamia to przy każdym push.
