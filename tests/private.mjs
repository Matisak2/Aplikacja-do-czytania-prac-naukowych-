/* 🤖 Robot: 🔒 prywatne artykuły. Spis publiczny i prywatny składają się w jedną całość, treść idzie z właściwego miejsca
   (plik z repozytorium albo chmura właściciela), a po wylogowaniu prywatne znikają z aplikacji.
   Bez internetu i bez Firebase – udajemy tu i serwer, i chmurę.   node tests/private.mjs */
import {shards, build, badArticle, entry} from '../js/artindex.js';

const bad = [];
const ok = (w, c) => { if (!c) bad.push(w); };
const eq = (w, a, b) => ok(`${w}: wyszło ${JSON.stringify(a)}, miało być ${JSON.stringify(b)}`, JSON.stringify(a) === JSON.stringify(b));

/* udawany serwer – oddaje tylko to, co naprawdę leżałoby w repozytorium */
const PUB = {
  'articles/index.json': {articles: [
    {id: '2027-01-04-aaa', date: '2027-01-04', domain: 'kardiologia', title: 'Publiczny A', minutes: 10},
    {id: '2027-01-02-bbb', date: '2027-01-02', domain: 'chirurgia', title: 'Publiczny B', minutes: 10}]},
  'articles/study.json': {'2027-01-04-aaa': {quiz: ['pub']}},
  'articles/search.json': {'2027-01-04-aaa': ' rana szew '},
  'articles/packs.json': {packs: [{id: 'jelitowka', title: 'Jelitówka'}]},
  'articles/2027-01-02-bbb.json': {id: '2027-01-02-bbb', title: 'Publiczny B'}
};
let pobrane = [];
globalThis.fetch = async u => { pobrane.push(String(u)); const d = PUB[String(u)];
  return d ? {ok: true, json: async () => d} : {ok: false, status: 404}; };

/* udawana chmura właściciela (js/private.js) */
let zalogowany = true, zChmury = 0;
const CLOUD = {
  index: async () => zalogowany ? [{id: '2027-01-03-ccc', date: '2027-01-03', domain: 'chirurgia', title: 'Prywatny C', minutes: 20}] : [],
  article: async id => { zChmury++; if (!zalogowany) throw new Error('zaloguj się'); return {id, title: 'Prywatny C', blocks: []}; },
  study: async () => ({'2027-01-03-ccc': {quiz: ['priv']}}),
  search: async () => ({'2027-01-03-ccc': ' plat v-y '}),
  packs: async () => [{id: 'szycie', title: 'Szycie ran i plastyki'}]
};
const A = await import('../js/articles.js');

/* 1. nikt niezalogowany – aplikacja działa jak dawniej, same publiczne artykuły */
eq('bez logowania spis', (await A.list()).map(a => a.id), ['2027-01-04-aaa', '2027-01-02-bbb']);
ok('bez logowania nic nie jest prywatne', !A.isPrivate('2027-01-03-ccc'));

/* 2. po zalogowaniu prywatny wchodzi do spisu na swoje miejsce według daty */
A.setPrivate(CLOUD);
const spis = await A.list();
eq('spis po zalogowaniu', spis.map(a => a.id), ['2027-01-04-aaa', '2027-01-03-ccc', '2027-01-02-bbb']);
eq('tylko prywatny ma plakietkę', spis.filter(a => a.priv).map(a => a.id), ['2027-01-03-ccc']);
ok('isPrivate rozpoznaje prywatny', A.isPrivate('2027-01-03-ccc') && !A.isPrivate('2027-01-02-bbb'));
ok('zalogowany nie potrzebuje logowania', !A.needsLogin('2027-01-03-ccc'));

/* 3. treść idzie z właściwego miejsca – prywatna z chmury, publiczna z pliku (bez niepotrzebnego pukania do serwera) */
pobrane = [];
eq('treść prywatna', (await A.article('2027-01-03-ccc')).title, 'Prywatny C');
eq('prywatnego nie szukamy w repozytorium', pobrane, []);
eq('treść publiczna', (await A.article('2027-01-02-bbb')).title, 'Publiczny B');
eq('publiczny pobrany z pliku', pobrane, ['articles/2027-01-02-bbb.json']);
await A.article('2027-01-03-ccc'); await A.article('2027-01-02-bbb');
eq('prywatny czytany z chmury tylko raz', zChmury, 1);
eq('publiczny pobierany z sieci tylko raz', pobrane.length, 1);

/* 4. quizy, wyszukiwarka i pakiety widzą jedno i drugie */
eq('study', Object.keys(await A.study()).sort(), ['2027-01-03-ccc', '2027-01-04-aaa']);
eq('wyszukiwarka', Object.keys(await A.searchIndex()).sort(), ['2027-01-03-ccc', '2027-01-04-aaa']);
eq('pakiety', (await A.packs()).map(p => p.id), ['jelitowka', 'szycie']);

/* 5. prywatny artykuł wchodzi do planu dnia normalnie, tak jak publiczny */
const p = A.plan(spis, {}, '2027-01-03');
eq('plan dnia bierze prywatny artykuł', p.main.id, '2027-01-03-ccc');

/* 6. wylogowanie – prywatne treści znikają z aplikacji, nie zostają w pamięci */
A.setPrivate(null);
eq('po wylogowaniu spis', (await A.list()).map(a => a.id), ['2027-01-04-aaa', '2027-01-02-bbb']);
eq('po wylogowaniu study', Object.keys(await A.study()), ['2027-01-04-aaa']);
eq('po wylogowaniu pakiety', (await A.packs()).map(p2 => p2.id), ['jelitowka']);
let wyjatek = '';
await A.article('2027-01-03-ccc').catch(e => { wyjatek = e.message; });
ok('po wylogowaniu prywatnej treści nie ma: ' + wyjatek, /404/.test(wyjatek));

/* 7. gdy chmura milczy (brak internetu), publiczne artykuły działają dalej */
A.setPrivate({...CLOUD, index: async () => { throw new Error('offline'); }});
eq('chmura milczy – publiczne zostają', (await A.list()).map(a => a.id), ['2027-01-04-aaa', '2027-01-02-bbb']);
A.setPrivate(null);

/* 8. dzielenie dużych spisów na dokumenty – żaden nie może przekroczyć limitu Firestore */
{
  const duzy = Object.fromEntries(Array.from({length: 50}, (_, i) => ['a' + i, 'x'.repeat(1000)]));
  const cz = shards(duzy, 5000);
  eq('wszystkie wpisy po podziale', cz.reduce((n, c) => n + Object.keys(c).length, 0), 50);
  ok('żadna część nie przekracza limitu', cz.every(c => Buffer.byteLength(JSON.stringify(c), 'utf8') <= 5000 + 1100));
  eq('pusty spis to jedna pusta część', shards({}, 5000), [{}]);
}

/* 9. składanie spisów przed wysłaniem do chmury – nowe artykuły dokładają się do tych, które już tam są */
{
  const a1 = {id: '2027-02-01-a', date: '2027-02-01', kind: 'podstawy', domain: 'chirurgia', minutes: 10, title: 'Pierwszy',
    titleOrig: 'First', why: 'Bo tak.', quiz: [{q: 'p?'}], keyPoints: ['k'], practice: ['pr'], safety: ['s'],
    blocks: [{t: 'p', pl: 'Szew śródskórny i plastyka V-Y.', en: 'Subcuticular suture.'}]};
  const a2 = {...a1, id: '2027-02-03-b', date: '2027-02-03', title: 'Drugi', blocks: [{t: 'p', pl: 'Ropień okołoodbytniczy.'}]};
  const b1 = build([a1]);
  eq('spis z jednego artykułu', b1.index.map(x => x.id), ['2027-02-01-a']);
  ok('wpis spisu ma plakietkę prywatnego', b1.index[0].priv === true);
  ok('słowa do wyszukiwarki są po polsku i bez ogonków', / srodskorny /.test(b1.search['2027-02-01-a']));
  ok('angielski oryginał nie wchodzi do wyszukiwarki', !/subcuticular/.test(b1.search['2027-02-01-a']));
  const b2 = build([a2], b1);
  eq('drugi artykuł dokłada się do pierwszego (nowszy na górze)', b2.index.map(x => x.id), ['2027-02-03-b', '2027-02-01-a']);
  eq('quizy obu artykułów zostają', Object.keys(b2.study).sort(), ['2027-02-01-a', '2027-02-03-b']);
  const b3 = build([{...a1, title: 'Pierwszy poprawiony'}], b2);
  eq('poprawka nie duplikuje wpisu', b3.index.length, 2);
  eq('poprawiony tytuł wchodzi do spisu', b3.index.find(x => x.id === '2027-02-01-a').title, 'Pierwszy poprawiony');
  ok('wpis spisu nie niesie treści artykułu', !('blocks' in entry(a1)) && !('quiz' in entry(a1)));
}
/* 10. zanim cokolwiek pójdzie do chmury: plik musi naprawdę wyglądać na prywatny artykuł */
{
  const dobry = {id: '2027-02-01-a', date: '2027-02-01', title: 'T', domain: 'chirurgia', priv: true, blocks: [{t: 'p', pl: 'x'}]};
  eq('poprawny artykuł przechodzi', badArticle(dobry), '');
  ok('bez priv odrzucony', /priv/.test(badArticle({...dobry, priv: undefined})));
  ok('złe id odrzucone', /id/.test(badArticle({...dobry, id: 'bzdura'})));
  ok('bez treści odrzucony', /treści/.test(badArticle({...dobry, blocks: []})));
  ok('nie-obiekt odrzucony', badArticle(null) !== '' && badArticle('tekst') !== '');
}

if (bad.length) { console.log('❌ Prywatne artykuły:\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('✅ Prywatne artykuły: spis, treść, quizy, wyszukiwarka, pakiety, plan dnia, wylogowanie, podział na dokumenty,\n'
  + '   składanie spisów przed wysyłką i sprawdzanie wczytywanego pliku.');
