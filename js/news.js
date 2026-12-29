// 📣 „Co nowego” (pomysł 46): po aktualizacji aplikacja pokazuje raz, co się zmieniło.
// Aplikacja aktualizuje się sama w tle (service worker), więc bez tego nowe rzeczy pojawiają się bez słowa wyjaśnienia.
// Dopisuj NA GÓRZE. `v` musi rosnąć; `store.settings.seenNews` pamięta ostatnią obejrzaną wersję.

export const NEWS = [
  {v: 3, date: '2026-12-29', title: 'Mapa LEK, „umiem” i ściąga na dyżur', items: [
    '🗺️ <b>Mapa pokrycia LEK</b> (Postępy → Mapa): dziesięć działów egzaminu z liczbą pytań i tym, ile z każdego już umiesz.',
    '🟢 <b>„Umiem”</b> to nie to samo co „przeczytane”: artykuł dostaje zieloną kropkę, gdy quiz poszedł na co najmniej 80%, a jego fiszki wracają najwcześniej za 3 tygodnie.',
    '🩺 <b>Na dyżur</b> – w artykule przycisk z samymi wnioskami, praktyką, bezpieczeństwem i krokami.',
    '📊 <b>Same tabele</b> i 🇬🇧 <b>wszystkie oryginały</b> jednym przyciskiem.',
    '📚 Pakiety mają własny <b>quiz z całości</b> i plakietkę „ukończony”.',
    '📅 W Postępach <b>oś tygodni</b> (co czytałeś kiedy) i 📉 wykres, kiedy wracają fiszki.',
    '⏱️ Licznik <b>realnego czasu czytania</b> – zobaczysz, czy czytasz szybciej, czy wolniej, niż zakłada aplikacja.',
  ]},
  {v: 2, date: '2026-12-29', title: 'Ryciny, kroki i polski słowniczek', items: [
    '🖼️ Artykuły mogą mieć <b>ryciny i zdjęcia kliniczne</b> – dotknij ⤢, żeby obejrzeć na pełnym ekranie.',
    '🪜 Opisy zabiegów dostają listę <b>krok po kroku</b> do odhaczania.',
    '📖 Słowniczek rozumie też <b>polskie terminy</b>, nie tylko skróty – płaty, przeszczepy, rodzaje szwów, ropnie.',
    '💊 Nazwy leków w rubryce 🇵🇱 prowadzą prosto do <b>Rejestru Produktów Leczniczych</b> (oficjalna ChPL).',
    '🔗 Pod artykułem „<b>Przeczytaj też</b>” – prace, które się mocno zazębiają.',
  ]},
  {v: 1, date: '2026-12-28', title: 'Prywatne artykuły i poprawki', items: [
    '🔒 <b>Prywatne artykuły</b>: prace, których licencja nie pozwala udostępniać dalej, leżą wyłącznie w Twojej chmurze. Wczytasz je w ⚙️ → 📄.',
    '☁️ Chmura nie gubi już fiszek i notatek przy pierwszym logowaniu, a ustawienia zmienione bez internetu nie znikają.',
    '📶 Aplikacja pobiera na zapas dużo mniej – zamiast kilku megabajtów przy każdym starcie.',
    '🎧 Lektor czyta poprawnie „RR 128/80 mm Hg” (ciśnienie, a nie ryzyko względne).',
  ]},
];
export const LATEST = Math.max(...NEWS.map(x => x.v));
/* co pokazać komuś, kto ostatnio widział wersję `seen`. Świeża instalacja dostaje `seenNews = LATEST` przy starcie
   (patrz js/app.js), więc nikogo nowego nie witamy listą zmian, których i tak nie zna. */
export const freshFor = seen => NEWS.filter(x => x.v > (seen || 0));
