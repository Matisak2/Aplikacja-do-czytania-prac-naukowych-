// 🎧 Lektor: nagrania artykułów głosem Google Cloud Text-to-Speech (konto usługi z sekretu FIREBASE_SA).
// Tryb „probki”: lista polskich głosów i krótka próbka każdego wybranego → audio/probki/ (ekran #/lektor w aplikacji).
import {cert} from 'firebase-admin/app';
import {mkdirSync, writeFileSync} from 'node:fs';

const API = 'https://texttospeech.googleapis.com/v1';
const OUT = 'audio/probki';
/* the same fragment for every voice: numbers with a decimal comma, a dose, an abbreviation – to hear how each voice copes */
const TEXT = 'Martwicze zakażenia tkanek miękkich. Triada objawów to obrzęk, zaczerwienienie i ból niewspółmierny do zmian w badaniu '
  + 'przedmiotowym. Wynik w skali LRINEC co najmniej 8 punktów oznacza około 75-procentowe ryzyko zakażenia martwiczego, ale niski wynik '
  + 'go nie wyklucza. Tomografia komputerowa ma czułość 88,5 procent i swoistość 93,3 procent. Operacja w ciągu 6 godzin zmniejsza '
  + 'śmiertelność z 32 do 19 procent. U chorego niestabilnego podajemy piperacylinę z tazobaktamem 4,5 grama co 6 godzin, '
  + 'linezolid 600 miligramów co 12 godzin i klindamycynę.';
const CHIRP = ['Aoede', 'Kore', 'Leda', 'Zephyr', 'Charon', 'Puck', 'Orus']; /* a few Chirp 3 HD voices, not all thirty */

let sa = null;
try { sa = JSON.parse(process.env.FIREBASE_SA || ''); } catch (e) { sa = null; }
if (!sa?.project_id) { console.log('⏭️  Brak sekretu FIREBASE_SA – pomijam.'); process.exit(0); }
const {access_token: tok} = await cert(sa).getAccessToken();
const H = {Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json; charset=utf-8'};

async function api(path, body) {
  const r = await fetch(API + path, body ? {method: 'POST', headers: H, body: JSON.stringify(body)} : {headers: H});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${j.error?.message || ''}`.trim());
  return j;
}
const kind = n => /Chirp3-HD/.test(n) ? 'Chirp 3 HD' : /Chirp-HD/.test(n) ? 'Chirp HD' : /Wavenet/.test(n) ? 'WaveNet'
  : /Neural2/.test(n) ? 'Neural2' : /Studio/.test(n) ? 'Studio' : /Standard/.test(n) ? 'Standard' : 'inny';

let voices;
try { voices = (await api('/voices?languageCode=pl-PL')).voices || []; }
catch (e) { console.error('❌ Nie udało się pobrać listy głosów:', e.message, '\nCzy usługa Cloud Text-to-Speech API jest włączona?'); process.exit(1); }
voices = voices.filter(v => v.languageCodes.includes('pl-PL'));
console.log(`Polskie głosy (${voices.length}):`); for (const v of voices) console.log(' ', v.name, v.ssmlGender);
const pick = voices.filter(v => ['WaveNet', 'Neural2', 'Studio', 'Chirp HD'].includes(kind(v.name))
  || (kind(v.name) === 'Chirp 3 HD' && CHIRP.some(c => v.name.endsWith('-' + c))));

mkdirSync(OUT, {recursive: true});
const list = [];
for (const v of pick) {
  const e = {name: v.name, kind: kind(v.name), gender: v.ssmlGender, file: v.name + '.mp3'};
  try {
    const j = await api('/text:synthesize', {input: {text: TEXT}, voice: {languageCode: 'pl-PL', name: v.name}, audioConfig: {audioEncoding: 'MP3'}});
    writeFileSync(`${OUT}/${e.file}`, Buffer.from(j.audioContent, 'base64'));
    console.log('✓', v.name);
  } catch (err) { e.err = err.message; e.file = null; console.log('✗', v.name, err.message); }
  list.push(e);
}
writeFileSync(`${OUT}/glosy.json`, JSON.stringify({text: TEXT, chars: TEXT.length * list.filter(x => x.file).length,
  all: voices.map(v => `${v.name} (${v.ssmlGender})`), voices: list}, null, 1) + '\n');
console.log(`Znaków w próbkach: ${TEXT.length} × ${list.filter(x => x.file).length}`);
if (!list.some(x => x.file)) process.exit(1);
