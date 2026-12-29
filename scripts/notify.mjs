// 🔔 Notifications (GitHub Actions every 30 min): the article of the day in the morning, a reminder in the evening when nothing was done.
// Times come from each user's settings (⚙️ in the app). Sends each message at most once a day (users/<uid>/srv/pushlog).
// MODE=test → a test notification to every phone now. Secrets: FIREBASE_SA (service account JSON of project aplikacja-do-czytania-prac).
import webpush from 'web-push';
import {readFileSync} from 'node:fs';
import {db, ensureVapid, ownerUid} from './common.mjs';
import {slots, message, warsaw} from './when.mjs';
import {PARTS, join} from '../js/parts.js';

const mode = process.env.MODE || 'auto';
const F = db();
const keys = await ensureVapid(F);
webpush.setVapidDetails('https://matisak2.github.io/Aplikacja-do-czytania-prac-naukowych-/', keys.pub, keys.priv);
const index = JSON.parse(readFileSync(new URL('../articles/index.json', import.meta.url), 'utf8')).articles;
const {day, now} = warsaw();

let sent = 0, gone = 0, users = 0;
const uid = await ownerUid();
for (const u of uid ? [await F.collection('users').doc(uid).get()] : []) {
  if (!u.exists) continue;
  const subs = (await u.ref.collection('push').get()).docs.filter(d => d.data().sub?.endpoint);
  if (!subs.length) continue;
  /* the big maps live in users/<uid>/parts/* (js/parts.js) – the evening reminder counts the flash cards due, so they are needed here */
  const names = Object.keys(PARTS), got = await Promise.all(names.map(n => u.ref.collection('parts').doc(n).get()));
  const parts = {};
  got.forEach((p, i) => { if (p.exists) parts[names[i]] = p.data(); });
  const S = join(u.data(), parts);
  /* 🔒 prywatne artykuły nie leżą w repozytorium, tylko w users/<uid>/arts – bez nich powiadomienia pomijałyby artykuł dnia */
  let idx = index;
  try {
    const pi = await u.ref.collection('arts').doc('_index').get();
    if (pi.exists && pi.data().json) idx = [...index, ...JSON.parse(pi.data().json)];
  } catch (e) { console.log('⚠️ Nie udało się odczytać spisu prywatnych artykułów:', e.message); }
  users++;
  const logRef = u.ref.collection('srv').doc('pushlog'), log = (await logRef.get()).data() || {};
  const todo = mode === 'test' ? ['test'] : slots({S, day, now, log, index: idx});
  for (const slot of todo) {
    const msg = slot === 'test' ? {title: '🔔 Próba powiadomień', body: 'Działa! Rano przyjdzie artykuł dnia, wieczorem – przypomnienie. 💊',
      url: './', tag: 'test'} : message(slot, {S, day, index: idx});
    /* „sent” is written first: a crash half-way never sends the same message twice */
    const byl = log[slot];
    if (slot !== 'test') await logRef.set({[slot]: day}, {merge: true});
    if (!msg) continue;
    let ok = 0, ponow = 0;
    for (const d of subs) {
      try { await webpush.sendNotification(d.data().sub, JSON.stringify(msg), {TTL: 6 * 3600, urgency: 'normal'}); sent++; ok++; }
      catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) { await d.ref.delete(); gone++; }
        else { ponow++; console.log('– nie udało się wysłać (' + (e.statusCode || e.message) + ')'); }
      }
    }
    /* 🔁 nikomu nie dotarło, a błąd był przejściowy (nie 404/410) → cofamy znacznik, żeby kolejny start za pół godziny
       spróbował jeszcze raz, póki okno slotu trwa. Gdy choć jeden telefon dostał wiadomość, znacznik zostaje – żadnych dubli. */
    if (slot !== 'test' && !ok && ponow) {
      await logRef.set({[slot]: byl ?? null}, {merge: true});
      console.log(`↻ ${slot}: nie dotarło do nikogo – spróbuję ponownie przy kolejnym starcie`);
    }
  }
}
console.log(`✓ ${day} ${Math.floor(now / 60)}:${String(now % 60).padStart(2, '0')} · użytkownicy z powiadomieniami: ${users} · wysłane: ${sent}`
  + (gone ? ` · usunięte nieaktywne: ${gone}` : ''));
process.exit(0);
