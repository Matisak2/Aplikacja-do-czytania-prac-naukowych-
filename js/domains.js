// The fields of medicine the app draws from (the weekly automat reads the same list, see CLAUDE.md) and the two kinds of articles.
// hue: the pastel colour of the field (chips, icon tiles). weight: 0 = less, 1 = normal, 2 = more (the default for surgery and primary care – the owner's wish).
export const DOMAINS = [
  {id: 'kardiologia', hue: 350, name: 'Kardiologia', icon: '❤️'},
  {id: 'diabetologia', hue: 10, name: 'Diabetologia', icon: '🩸'},
  {id: 'endokrynologia', hue: 275, name: 'Endokrynologia', icon: '🦋'},
  {id: 'nefrologia', hue: 25, name: 'Nefrologia', icon: '🫘'},
  {id: 'gastroenterologia', hue: 40, name: 'Gastroenterologia', icon: '🌀'},
  {id: 'pulmonologia', hue: 200, name: 'Pulmonologia', icon: '🫁'},
  {id: 'zakazne', hue: 140, name: 'Choroby zakaźne', icon: '🦠'},
  {id: 'ratunkowa', hue: 0, name: 'Medycyna ratunkowa', icon: '🚑'},
  {id: 'farmakologia', hue: 250, name: 'Farmakologia kliniczna', icon: '💊'},
  {id: 'pediatria', hue: 45, name: 'Pediatria', icon: '🧸'},
  {id: 'neurologia', hue: 300, name: 'Neurologia', icon: '🧠'},
  {id: 'geriatria', hue: 30, name: 'Geriatria', icon: '🧓'},
  {id: 'ginekologia', hue: 325, name: 'Ginekologia i położnictwo', icon: '🤰'},
  {id: 'chirurgia', hue: 185, name: 'Chirurgia', icon: '✂️', weight: 2},
  {id: 'malachirurgia', hue: 220, name: 'Mała chirurgia i technika', icon: '🪡', weight: 2},
  {id: 'poz', hue: 160, name: 'POZ / medycyna rodzinna', icon: '🏡', weight: 2},
];
export const domain = id => DOMAINS.find(d => d.id === id) || {id, name: id, icon: '📄', hue: 170};
export const KINDS = {
  podstawy: {name: 'Podstawy', cls: 'base', icon: '🧱'},
  nowosci: {name: 'Nowości', cls: 'new', icon: '✨'},
};
export const kind = id => KINDS[id] || {name: id, cls: '', icon: '📄'};
