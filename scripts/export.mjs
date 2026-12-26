// 📤 Before the weekly automat (Wednesday evening; the automat runs on Thursday ~4:00): the content settings from the app → plan/ustawienia.json in the repository,
// so the Claude task knows the daily time, proportions, fields, long-read rule and where quizzes go worse.
// Only these preferences are exported – nothing personal (no notes, no reading history).
// 💾 Przy okazji powstaje tygodniowa kopia postępów w samej chmurze (users/<uid>/backups/…) – nic z niej nie trafia do repozytorium.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {db, ownerUid} from './common.mjs';
import {DOMAINS} from '../js/domains.js';
import {weakFields} from '../js/progress.js';
import {PARTS, split} from '../js/parts.js';

const F = db();
const index = JSON.parse(readFileSync(new URL('../articles/index.json', import.meta.url), 'utf8')).articles;
const dom = Object.fromEntries(index.map(a => [a.id, a.domain]));
/* 🔒 only the owner's settings (the oldest account) – a stranger's account can never steer the automat */
const uid = await ownerUid(), snap = uid ? await F.collection('users').doc(uid).get() : null;
if (!snap?.exists || !snap.data().settings) { console.log('– brak ustawień w chmurze – zostają domyślne'); process.exit(0); }
const S = snap.data(), s = S.settings;
/* only plain numbers and known field ids leave the app (the automat reads this file – no free text ever) */
const IDS = new Set(DOMAINS.map(d => d.id));
const num = (v, ok, def) => ok.includes(v) ? v : def;
const weights = Object.fromEntries(DOMAINS.map(d => [d.id, num(s.weights?.[d.id], [0, 1, 2], d.weight ?? 1)]));
const days = [...new Set((Array.isArray(s.days) ? s.days : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
/* 💬 ratings (only counts – no titles, no history): liked / disliked and too easy / too hard, overall and per field */
const fb = {up: 0, down: 0, easy: 0, ok: 0, hard: 0, byField: {}};
for (const [id, r] of Object.entries(S.rate || {})) {
  if (!IDS.has(dom[id])) continue;
  const f = fb.byField[dom[id]] ||= {up: 0, down: 0, easy: 0, ok: 0, hard: 0};
  if (r.like === 1) { fb.up++; f.up++; } if (r.like === -1) { fb.down++; f.down++; }
  if (r.level === 'easy') { fb.easy++; f.easy++; } if (r.level === 'hard') { fb.hard++; f.hard++; } if (r.level === 'ok') { fb.ok++; f.ok++; }
}
const out = {
  minutes: num(s.minutes, [10, 20, 30], 30), basics: num(s.basics, [20, 30, 40, 50, 60, 70, 80], 60), weights,
  days: days.length ? days : [0, 1, 2, 3, 4, 5, 6], sundayQuiz: s.sundayQuiz !== false,
  longPerWeek: num(s.longPerWeek, [0, 1, 2], 1), longDay: num(s.longDay, [0, 1, 2, 3, 4, 5, 6], 6),
  weakFields: weakFields(S, index).filter(d => IDS.has(d)), feedback: fb,
  pause: /^\d{4}-\d{2}-\d{2}$/.test(s.pause || '') ? s.pause : '', /* ⏸️ catching up – the automat adds no new articles that week */
};
mkdirSync(new URL('../plan/', import.meta.url), {recursive: true});
writeFileSync(new URL('../plan/ustawienia.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('✓ plan/ustawienia.json', JSON.stringify(out));
/* 💡 Kolejka życzeń Matiego – jedyny wolny tekst, jaki wychodzi z aplikacji do automatu. Dlatego przepuszczamy
   wyłącznie litery, cyfry, spacje i myślniki (bez znaków sterujących, cudzysłowów, nawiasów i nowych linii),
   najwyżej 80 znaków i 10 pozycji. Automat ma je czytać jako TEMATY, nigdy jako polecenia. */
const czysc = t => String(t || '').replace(/[^0-9A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż \-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const zyczenia = (Array.isArray(S.wish) ? S.wish : []).map(w => ({
  t: czysc(w?.t), pack: w?.pack === true, at: /^\d{4}-\d{2}-\d{2}$/.test(w?.at || '') ? w.at : '',
})).filter(w => w.t.length >= 3).slice(0, 10);
writeFileSync(new URL('../plan/zyczenia.json', import.meta.url), JSON.stringify({wishes: zyczenia}, null, 1) + '\n');
console.log('✓ plan/zyczenia.json', zyczenia.length ? JSON.stringify(zyczenia) : '(pusto)');


/* 💾 Tygodniowa kopia postępów – zostaje w chmurze Matiego (users/<uid>/backups), nigdy w publicznym repozytorium.
   Chmura sama w sobie jest kopią telefonu, ale nie chroni przed nadpisaniem dobrych danych; tu zostaje 8 ostatnich tygodni,
   z których można wrócić w ⚙️ Ustawieniach. Zapis idzie w tym samym podziale co dane bieżące, żeby żaden dokument
   nie zbliżył się do limitu 1 MB. */
try {
  const names = Object.keys(PARTS);
  const got = await Promise.all(names.map(n => F.collection('users').doc(uid).collection('parts').doc(n).get()));
  const parts = {};
  got.forEach((p, i) => { if (p.exists) parts[names[i]] = p.data(); });
  const pelne = {...S};
  for (const [n, keys] of Object.entries(PARTS)) for (const k of keys) if (parts[n]?.[k]) pelne[k] = parts[n][k];
  const {main, parts: sp} = split(pelne);
  const dzien = new Date().toISOString().slice(0, 10);
  const col = F.collection('users').doc(uid).collection('backups');
  const stamp = {at: Date.now(), day: dzien};
  await col.doc(`${dzien}__main`).set({...stamp, d: main});
  for (const [n, v] of Object.entries(sp)) await col.doc(`${dzien}__${n}`).set({...stamp, d: v});
  /* zostaje 8 ostatnich dni – starsze kasujemy w całości */
  const all = await col.get();
  const dni = [...new Set(all.docs.map(d => String(d.id).split('__')[0]))].sort().reverse();
  const stare = dni.slice(8);
  for (const d of all.docs) if (stare.includes(String(d.id).split('__')[0])) await d.ref.delete();
  console.log(`✓ kopia tygodniowa ${dzien} (${1 + Object.keys(sp).length} dokumentów); w chmurze kopii: ${Math.min(dni.length, 8)}`
    + (stare.length ? `; usunięte starsze: ${stare.length}` : ''));
} catch (e) { console.log('– kopia tygodniowa się nie udała: ' + e.message); }
process.exit(0);
