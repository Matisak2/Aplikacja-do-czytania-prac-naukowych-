// 🎧 Lektor: nagrywa artykuły głosem Google Cloud Text-to-Speech (WaveNet – w całości w darmowym limicie) i wgrywa MP3 do Firebase Storage.
// Spis nagrań: articles/audio.json {voice, items: {<id>: {h, url, dur, kb, m: [[klucz akapitu, sekunda], …]}}} – aplikacja z niego gra i podświetla.
// Nagrywa tylko nowe lub zmienione artykuły (h = skrót tekstu, głosu i jakości – zmiana BR sama wymusza ponowne nagranie, stary plik kasuje się). 🔒 Limit: licznik znaków w miesiącu (srv/tts), domyślnie 3,5 mln
// (darmowe 4 mln dla WaveNet) – po jego osiągnięciu robot czeka do następnego miesiąca.
import {initializeApp, cert} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getStorage} from 'firebase-admin/storage';
import {readFileSync, writeFileSync, readdirSync, mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ssmlChunks} from './speech.mjs';

const VOICE = process.env.TTS_VOICE || 'pl-PL-Wavenet-G';
const LIMIT = Number(process.env.TTS_LIMIT || 3_500_000);
const MAN = 'articles/audio.json', RATE = 24000, VER = 1;
const BR = Number(process.env.TTS_BITRATE || 24); /* kb/s MP3, mowa mono – 24 starcza, a plik jest 2× lżejszy niż przy 40 */
const SITE = 'https://matisak2.github.io';

let sa = null;
try { sa = JSON.parse(process.env.FIREBASE_SA || ''); } catch (e) { sa = null; }
if (!sa?.project_id) { console.log('⏭️  Brak sekretu FIREBASE_SA – pomijam.'); process.exit(0); }
initializeApp({credential: cert(sa)});
const F = getFirestore();

/* the bucket made in the console (Storage → Rozpocznij): new projects *.firebasestorage.app, older *.appspot.com */
let bucket = null;
for (const name of [process.env.TTS_BUCKET, `${sa.project_id}.firebasestorage.app`, `${sa.project_id}.appspot.com`].filter(Boolean)) {
  const b = getStorage().bucket(name);
  try { if ((await b.exists())[0]) { bucket = b; break; } } catch (e) { console.log(`(${name}: ${e.message})`); }
}
if (!bucket) {
  console.log('⏭️  Brak miejsca na nagrania: w konsoli Firebase → Storage → „Rozpocznij” (tryb produkcyjny). Pomijam.');
  process.exit(0);
}
/* CORS once: the app (github.io) may download a recording for offline listening */
try {
  const [meta] = await bucket.getMetadata();
  if (!(meta.cors || []).some(c => (c.origin || []).includes(SITE))) {
    await bucket.setCorsConfiguration([{origin: [SITE], method: ['GET', 'HEAD'], maxAgeSeconds: 3600,
      responseHeader: ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges', 'Range']}]);
    console.log('✓ CORS dla', SITE);
  }
} catch (e) { console.log('⚠️  Nie udało się ustawić CORS (pobieranie na offline może nie działać):', e.message); }

let tok = null, tokAt = 0;
async function token() {
  if (!tok || Date.now() - tokAt > 40 * 60e3) { tok = (await cert(sa).getAccessToken()).access_token; tokAt = Date.now(); }
  return tok;
}
async function synth(ssml, tries = 4) {
  const body = {input: {ssml}, voice: {languageCode: 'pl-PL', name: VOICE},
    audioConfig: {audioEncoding: 'LINEAR16', sampleRateHertz: RATE}, enableTimePointing: ['SSML_MARK']};
  for (let i = 1; ; i++) {
    const r = await fetch('https://texttospeech.googleapis.com/v1beta1/text:synthesize', {method: 'POST',
      headers: {Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json; charset=utf-8'}, body: JSON.stringify(body)});
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    if (i >= tries || ![429, 500, 502, 503, 504].includes(r.status)) throw new Error(`${r.status} ${j.error?.message || ''}`);
    await new Promise(res => setTimeout(res, 2000 * i * i));
  }
}
/* WAV → raw 16-bit samples (the "data" chunk) */
function pcm(wav) {
  let o = 12;
  while (o + 8 <= wav.length) {
    const id = wav.toString('ascii', o, o + 4), n = wav.readUInt32LE(o + 4);
    if (id === 'data') return wav.subarray(o + 8, o + 8 + n);
    o += 8 + n + (n % 2);
  }
  return wav.subarray(44);
}

const man = (() => { try { return JSON.parse(readFileSync(MAN, 'utf8')); } catch (e) { return {voice: VOICE, items: {}}; } })();
man.voice = VOICE; man.items ||= {};
/* one line per article – readable diffs */
const saveMan = () => writeFileSync(MAN, `{"voice":${JSON.stringify(man.voice)},"items":{\n`
  + Object.keys(man.items).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(man.items[k])).join(',\n') + '\n}}\n');

const month = new Date().toISOString().slice(0, 7), cnt = F.collection('srv').doc('tts');
let used = 0;
{ const d = (await cnt.get()).data(); used = d?.month === month ? d.chars || 0 : 0; }
console.log(`Głos ${VOICE}; w tym miesiącu zużyto ${used.toLocaleString('pl')} z ${LIMIT.toLocaleString('pl')} znaków.`);

const ids = readdirSync('articles').filter(f => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f)).map(f => f.slice(0, -5)).sort().reverse();
const tmp = mkdtempSync(join(tmpdir(), 'tts-'));
let made = 0, stop = false;
for (const id of ids) {
  const a = JSON.parse(readFileSync(`articles/${id}.json`, 'utf8'));
  const chunks = ssmlChunks(a);
  const h = createHash('sha1').update(VER + VOICE + BR + chunks.map(c => c.ssml).join('')).digest('hex').slice(0, 12);
  if (man.items[id]?.h === h) continue;
  const need = chunks.reduce((s, c) => s + c.chars, 0);
  if (used + need > LIMIT) { console.log(`⏸️  Limit miesiąca – ${id} i kolejne poczekają do następnego miesiąca.`); stop = true; break; }
  /* 4 pieces at a time; marks get the time of the piece start added */
  const res = new Array(chunks.length);
  for (let i = 0; i < chunks.length; i += 4) {
    await Promise.all(chunks.slice(i, i + 4).map((c, j) => synth(c.ssml).then(r => { res[i + j] = r; })));
  }
  used += need;
  await cnt.set({month, chars: used, at: Date.now()}, {merge: true});
  let t = 0; const marks = [], bufs = [];
  for (const r of res) {
    const p = pcm(Buffer.from(r.audioContent, 'base64'));
    for (const m of r.timepoints || []) marks.push([m.markName.replace(/^k/, ''), Math.round((t + m.timeSeconds) * 10) / 10]);
    bufs.push(p); t += p.length / 2 / RATE;
  }
  const raw = join(tmp, 'a.pcm'), mp3 = join(tmp, 'a.mp3');
  writeFileSync(raw, Buffer.concat(bufs));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', raw,
    '-codec:a', 'libmp3lame', '-b:a', `${BR}k`, '-id3v2_version', '3', '-metadata', `title=${a.title}`, '-metadata', 'artist=Dawka Wiedzy', mp3]);
  const buf = readFileSync(mp3), path = `audio/${id}-${h}.mp3`, dl = randomUUID();
  await bucket.file(path).save(buf, {resumable: false, metadata: {contentType: 'audio/mpeg', cacheControl: 'public, max-age=31536000, immutable',
    metadata: {firebaseStorageDownloadTokens: dl}}});
  const old = man.items[id]?.p;
  if (old && old !== path) await bucket.file(old).delete().catch(() => {});
  man.items[id] = {h, p: path, url: `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${dl}`,
    dur: Math.round(t), kb: Math.round(buf.length / 1024), m: marks};
  saveMan(); made++;
  console.log(`✓ ${id}: ${Math.round(t / 60)} min, ${Math.round(buf.length / 1024)} KB, ${need.toLocaleString('pl')} znaków`);
}
for (const id of Object.keys(man.items)) if (!ids.includes(id)) delete man.items[id];
saveMan();

/* 🧹 Sprzątanie Storage: do tej pory usunięcie artykułu kasowało wpis w spisie, ale plik MP3 zostawał w Storage na zawsze
   (a każdy taki plik to ok. 5 MB z darmowych 5 GB). Kasujemy pliki z audio/, do których nie prowadzi żaden wpis spisu.
   Zostawiamy nietknięte wszystko spoza audio/ i pliki młodsze niż dobę – nagranie może właśnie powstawać w równoległym starcie. */
try {
  const zyje = new Set(Object.values(man.items).map(x => x.p).filter(Boolean));
  const [pliki] = await bucket.getFiles({prefix: 'audio/'});
  const doba = Date.now() - 24 * 3600 * 1000;
  let skas = 0, mb = 0;
  for (const f of pliki) {
    if (zyje.has(f.name)) continue;
    const t = Date.parse(f.metadata?.timeCreated || 0);
    if (t && t > doba) continue;
    mb += Number(f.metadata?.size || 0) / 1048576;
    await f.delete().catch(e => { console.log(`(nie udało się skasować ${f.name}: ${e.message})`); skas--; });
    skas++;
  }
  if (skas > 0) console.log(`🧹 Usunięte osierocone nagrania: ${skas} (${mb.toFixed(0)} MB odzyskane).`);
  else console.log(`🧹 Osieroconych nagrań nie ma (${pliki.length} ${pliki.length === 1 ? 'plik' : 'plików'} w audio/, wszystkie w spisie).`);
} catch (e) { console.log('(sprzątanie Storage pominięte: ' + e.message + ')'); }
await cnt.set({month, chars: used, at: Date.now(), last: made}, {merge: true});
console.log(`Gotowe: nagrano ${made}; zużyto w tym miesiącu ${used.toLocaleString('pl')} znaków.${stop ? ' Reszta w kolejnym miesiącu.' : ''}`);
