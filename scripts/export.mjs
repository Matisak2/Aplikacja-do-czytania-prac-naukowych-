// 📤 Before the weekly automat (Saturday afternoon): the content settings from the app → plan/ustawienia.json in the repository,
// so the Claude task knows the daily time, proportions, fields, long-read rule and where quizzes go worse.
// Only these preferences are exported – nothing personal (no notes, no reading history).
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {db} from './common.mjs';

const F = db();
const index = JSON.parse(readFileSync(new URL('../articles/index.json', import.meta.url), 'utf8')).articles;
const dom = Object.fromEntries(index.map(a => [a.id, a.domain]));
const users = (await F.collection('users').get()).docs.map(d => d.data()).filter(x => x.settings);
if (!users.length) { console.log('– brak ustawień w chmurze (nikt się nie zalogował) – zostają domyślne'); process.exit(0); }
const S = users.sort((a, b) => (b.updated || 0) - (a.updated || 0))[0], s = S.settings;
/* fields where quizzes went below 60% → a little more from them */
const per = {};
for (const [id, q] of Object.entries(S.quiz || {})) if (dom[id] && q.total) { const p = per[dom[id]] ||= [0, 0]; p[0] += q.best; p[1] += q.total; }
const weak = Object.entries(per).filter(([, [a, b]]) => a / b < 0.6).map(([d]) => d);
const out = {
  minutes: s.minutes, basics: s.basics, weights: s.weights, days: s.days, sundayQuiz: s.sundayQuiz,
  longPerWeek: s.longPerWeek, longDay: s.longDay, weakFields: weak,
};
mkdirSync(new URL('../plan/', import.meta.url), {recursive: true});
writeFileSync(new URL('../plan/ustawienia.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('✓ plan/ustawienia.json', JSON.stringify(out));
process.exit(0);
