// 🗺️ Mapa pokrycia LEK (pomysł 5): które dziedziny egzaminu już mamy w aplikacji, a które są puste.
// Liczby pytań pochodzą z rozporządzenia Ministra Zdrowia w sprawie LEK i LDEK (Dz.U. 2021 poz. 828, § 6):
// razem 200 pytań. Rozporządzenie bywa nowelizowane – jeśli liczby się zmienią, poprawiamy tu jedno miejsce.
// `fields` to dziedziny z js/domains.js przypisane do danego działu egzaminu; dziedzina może liczyć się do dwóch działów
// (np. farmakologia kliniczna ratuje i interny, i medycyny rodzinnej) – dlatego sumujemy artykuły bez podwajania.

export const LEK = [
  {id: 'wew', q: 39, name: 'Choroby wewnętrzne', icon: '🫀',
    fields: ['kardiologia', 'diabetologia', 'endokrynologia', 'nefrologia', 'gastroenterologia', 'pulmonologia', 'zakazne', 'farmakologia', 'geriatria']},
  {id: 'ped', q: 29, name: 'Pediatria', icon: '🧸', fields: ['pediatria']},
  {id: 'chir', q: 27, name: 'Chirurgia', icon: '✂️', fields: ['chirurgia', 'malachirurgia']},
  {id: 'gin', q: 26, name: 'Położnictwo i ginekologia', icon: '🤰', fields: ['ginekologia']},
  {id: 'rodz', q: 20, name: 'Medycyna rodzinna', icon: '🏡', fields: ['poz', 'farmakologia']},
  {id: 'rat', q: 20, name: 'Medycyna ratunkowa i intensywna terapia', icon: '🚑', fields: ['ratunkowa']},
  {id: 'psych', q: 14, name: 'Psychiatria', icon: '🧩', fields: [], off: true},
  {id: 'bio', q: 10, name: 'Bioetyka i prawo medyczne', icon: '⚖️', fields: [], off: true},
  {id: 'orz', q: 7, name: 'Orzecznictwo lekarskie', icon: '📋', fields: [], off: true},
  {id: 'zdr', q: 8, name: 'Zdrowie publiczne', icon: '🏥', fields: [], off: true},
];
export const PYTAN = LEK.reduce((s, x) => s + x.q, 0); /* 200 – robot w tests/logic.mjs tego pilnuje */

/* 🗺️ ile artykułów, ile przeczytanych i ile „umiem” przypada na każdy dział egzaminu */
export function coverage(list, isRead, isKnown) {
  return LEK.map(d => {
    const arts = list.filter(a => d.fields.includes(a.domain));
    const read = arts.filter(a => isRead(a.id)).length;
    const known = arts.filter(a => isKnown(a.id)).length;
    /* udział działu w egzaminie razy to, ile z niego umiemy – stąd „ile punktów LEK-u masz już zebrane” */
    const pct = arts.length ? Math.round(known / arts.length * 100) : 0;
    return {...d, n: arts.length, read, known, pct, pkt: arts.length ? d.q * known / arts.length : 0};
  });
}
