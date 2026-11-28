// Small helpers: escaping, simple text formatting, dates in Poland (Europe/Warsaw), Polish plurals.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
/* article text: **bold**, _italic_ (nothing else is interpreted – the text is always escaped first) */
export const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(„])_(.+?)_(?=[\s.,;:)”]|$)/g, '$1<i>$2</i>');

const WAW = 'Europe/Warsaw';
/* today's date in Poland as YYYY-MM-DD */
export function today(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: WAW, year: 'numeric', month: '2-digit', day: '2-digit'})
    .formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export const hourNow = (d = new Date()) => +new Intl.DateTimeFormat('en-GB', {timeZone: WAW, hour: '2-digit', hour12: false}).format(d) % 24;
const at12 = iso => new Date(iso + 'T12:00:00Z');
export const addDays = (iso, n) => { const d = at12(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/* 0 = Sunday … 6 = Saturday */
export const weekday = iso => at12(iso).getUTCDay();
export const plDate = (iso, opt = {weekday: 'long', day: 'numeric', month: 'long'}) =>
  at12(iso).toLocaleDateString('pl-PL', {timeZone: 'UTC', ...opt});
/* Monday of the week of a date */
export const monday = iso => addDays(iso, -((weekday(iso) + 6) % 7));
export const DAYS_SHORT = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];

/* 1 artykuł, 2 artykuły, 5 artykułów */
export function plural(n, one, few, many) {
  const a = Math.abs(n), d = a % 10, t = a % 100;
  return a === 1 ? one : d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}
export const minutes = n => `${n} ${plural(n, 'minuta', 'minuty', 'minut')}`;
