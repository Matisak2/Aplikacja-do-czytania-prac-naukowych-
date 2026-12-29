# Dawka Wiedzy

Codziennie jeden artykuł naukowy z medycyny – przetłumaczony na polski, z podsumowaniem, uwagami „Czytaj krytycznie”, quizem i fiszkami.
Aplikacja na telefon (PWA) bez frameworków; artykuły w `articles/`.

- Opis architektury, formatu artykułów i zasad doboru: `CLAUDE.md`; plan etapów: `PLAN.md`.
- Testy: `npm test` albo po kolei `node tests/logic.mjs`, `node tests/articles.mjs`, `node tests/private.mjs`,
  `node tests/speech.mjs`, `node tests/rules.mjs`, `node tests/links.mjs`, `node tests/screens.mjs`,
  `node tests/cache.mjs <commit>`. `ONLINE=1 node tests/links.mjs` naprawdę puka pod każdy DOI i PMC
  (raz w tygodniu robi to robot `links.yml`); `ALL=1 node tests/rules.mjs` sprawdza zasady na całym dorobku,
  a nie tylko na ostatnich 8 tygodniach.
- Nowy artykuł: plik `articles/<data>-<slug>.json`, potem `node tools/build-index.mjs`.

Artykuły pochodzą z PubMed Central i są udostępniane na licencjach Creative Commons podanych przy każdym z nich (autorzy, źródło i zakres zmian
w stopce artykułu). Tłumaczenia przygotowuje AI (Claude) – przy decyzjach klinicznych sprawdzaj ChPL i aktualne wytyczne.
