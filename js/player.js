// 🎧 Lektor: odtwarzacz nagrań artykułów (spis: articles/audio.json, pliki MP3 w Firebase Storage – nagrywa robot scripts/tts.mjs).
// Jeden <audio> na całą aplikację: gra dalej przy przechodzeniu między ekranami i przy zablokowanym ekranie (przyciski na ekranie blokady).
// Podświetla czytany akapit (znaczniki czasu m: [[klucz, sekunda]] ↔ data-k w artykule), pamięta miejsce, po wysłuchaniu zalicza artykuł.
// „Na offline”: plik w pamięci podręcznej dawka-audio; gra się wtedy z pamięci telefonu (blob), także bez internetu.
import {$} from './util.js';

const ICON = {play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 5h3.6v14H7zm6.4 0H17v14h-3.6z"/></svg>'};
const SPEEDS = [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const POS = 'dw_listen', SPD = 'dw_speed', BOX = 'dawka-audio';
let MAN = null, manAt = 0, cur = null, blobUrl = '', hooks = {}, lastKey = '', followOff = 0, posT = 0;
let queue = [], qOn = false; /* 🎧 kolejka: identyfikatory artykułów do puszczenia po bieżącym („posłuchaj zaległych”) */
const audio = document.createElement('audio');
audio.preload = 'metadata';
const bar = document.createElement('div');
bar.id = 'player'; bar.className = 'player'; bar.hidden = true;

const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
export const fmt = s => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

export async function manifest() {
  if (MAN && Date.now() - manAt < 10 * 60e3) return MAN;
  try { const r = await fetch('articles/audio.json', {cache: 'no-cache'}); if (r.ok) { MAN = await r.json(); manAt = Date.now(); } } catch (e) { /* offline */ }
  return MAN || {items: {}};
}
export const itemOf = async id => (await manifest()).items?.[id] || null;
export const playingId = () => cur?.id || '';

/* ---------- offline copies ---------- */
export async function isSaved(url) { try { return !!(await (await caches.open(BOX)).match(url)); } catch (e) { return false; } }
export async function saveOffline(url) {
  const r = await fetch(url, {mode: 'cors'});
  if (!r.ok) throw new Error('HTTP ' + r.status);
  await (await caches.open(BOX)).put(url, r);
}
export async function dropOffline(url) { try { await (await caches.open(BOX)).delete(url); } catch (e) { /* nothing to drop */ } }
export async function savedList() {
  try { const c = await caches.open(BOX); return Promise.all((await c.keys()).map(async k => ({url: k.url, kb: Math.round((await (await c.match(k)).blob()).size / 1024)}))); }
  catch (e) { return []; }
}

/* ---------- playback ---------- */
export function init(h) {
  hooks = h; document.body.append(audio, bar);
  audio.playbackRate = lsGet(SPD, 1);
  audio.addEventListener('timeupdate', tick);
  audio.addEventListener('play', paint); audio.addEventListener('pause', () => { paint(); keepPos(true); });
  audio.addEventListener('loadedmetadata', paint);
  audio.addEventListener('ended', () => {
    const c = cur; if (!c) return;
    const p = lsGet(POS, {}); delete p[c.id]; lsSet(POS, p);
    paint(); hooks.ended?.(c.id);
    /* 🎧 kolejka: następny artykuł startuje sam od początku (aplikacja dostarczy treść i nagranie) */
    const nx = queue.shift();
    if (nx) hooks.playNext?.(nx);
    else if (qOn) { qOn = false; hooks.toast?.('🎧 Koniec kolejki – wszystko wysłuchane 🎉'); }
  });
  audio.addEventListener('error', () => { if (cur) hooks.toast?.('Nie udało się odtworzyć nagrania – sprawdź internet albo pobierz je na offline.'); paint(); });
  bar.addEventListener('click', onBar);
  bar.addEventListener('input', e => { if (e.target.id === 'plSeek') audio.currentTime = Number(e.target.value); });
  /* the reader scrolls on their own → stop following for a while */
  for (const ev of ['touchmove', 'wheel']) addEventListener(ev, () => { followOff = Date.now() + 8000; }, {passive: true});
  const ms = navigator.mediaSession;
  if (ms) {
    const set = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) { /* not supported here */ } };
    set('play', () => audio.play()); set('pause', () => audio.pause());
    set('seekbackward', d => skip(-(d?.seekOffset || 15))); set('seekforward', d => skip(d?.seekOffset || 15));
    set('seekto', d => { if (d?.seekTime != null) audio.currentTime = d.seekTime; });
    set('previoustrack', () => chapter(-1)); set('nexttrack', () => chapter(1));
  }
}

/* a = article (id, title, cards…), it = its entry from audio.json */
export async function play(a, it, at = null) {
  if (cur?.id !== a.id) {
    keepPos(true);
    cur = {id: a.id, title: a.title, it, heads: (it.m || []).filter(([k]) => hooks.isHead?.(a, k))};
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = ''; }
    let src = it.url;
    try { const m = await (await caches.open(BOX)).match(it.url); if (m) { blobUrl = URL.createObjectURL(await m.blob()); src = blobUrl; } } catch (e) { /* online copy */ }
    audio.src = src;
    const p = lsGet(POS, {})[a.id];
    const from = at ?? (p > 10 && p < (it.dur || 1e9) - 10 ? p : 0);
    if (from) { audio.currentTime = from; if (at == null) hooks.toast?.('🎧 Wracasz tam, gdzie skończyłeś słuchać'); }
    if (navigator.mediaSession && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({title: a.title, artist: 'Dawka Wiedzy · lektor',
        artwork: [{src: 'icon-512.png', sizes: '512x512', type: 'image/png'}, {src: 'icon-192.png', sizes: '192x192', type: 'image/png'}]});
    }
  } else if (at != null) audio.currentTime = at;
  audio.playbackRate = lsGet(SPD, 1);
  bar.hidden = false; document.body.classList.add('playing');
  try { await audio.play(); } catch (e) { /* iPhone may want one more tap */ }
  paint();
}
/* 🎧 kolejka odtwarzania – bez bieżącego artykułu, sam ogonek */
export const setQueue = ids => { queue = [...ids]; qOn = !!queue.length; paint(); };
export const queueLeft = () => queue.length;
export const clearQueue = () => { queue = []; qOn = false; paint(); hooks.toast?.('Kolejka wyczyszczona'); };
export const toggle = () => { if (!cur) return; if (audio.paused) audio.play().catch(() => {}); else audio.pause(); };
export const isPlaying = id => cur?.id === id && !audio.paused;
const skip = s => { audio.currentTime = Math.max(0, Math.min((audio.duration || 1e9) - 1, audio.currentTime + s)); };
function chapter(dir) {
  const hs = cur?.heads || [], t = audio.currentTime;
  if (!hs.length) return skip(dir * 60);
  if (dir < 0) { const prev = hs.filter(([, s]) => s < t - 3).pop(); audio.currentTime = prev ? prev[1] : 0; }
  else { const nx = hs.find(([, s]) => s > t + 1); if (nx) audio.currentTime = nx[1]; }
}
/* jump to a paragraph (key) of the article that is playing (or start it there) */
export function seekKey(a, it, k) {
  const m = (it.m || []).find(([x]) => x === k);
  if (m) play(a, it, Math.max(0, m[1] - 0.3));
}
function close() {
  keepPos(true); audio.pause(); audio.removeAttribute('src'); audio.load();
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = ''; }
  cur = null; queue = []; qOn = false; bar.hidden = true; document.body.classList.remove('playing'); unmark(); hooks.changed?.();
}
function keepPos(now) {
  if (!cur || (!now && Date.now() - posT < 5000)) return;
  posT = Date.now(); const p = lsGet(POS, {}); p[cur.id] = Math.round(audio.currentTime); lsSet(POS, p);
}
export const posOf = id => lsGet(POS, {})[id] || 0;

function onBar(e) {
  const b = e.target.closest('[data-pl]'); if (!b) return;
  const k = b.dataset.pl;
  if (k === 'pp') toggle();
  else if (k === 'back') skip(-15);
  else if (k === 'fwd') skip(15);
  else if (k === 'prev') chapter(-1);
  else if (k === 'next') chapter(1);
  else if (k === 'x') close();
  else if (k === 'q') clearQueue();
  else if (k === 'spd') {
    const i = (SPEEDS.indexOf(audio.playbackRate) + 1) % SPEEDS.length;
    audio.playbackRate = SPEEDS[i < 0 ? 1 : i]; lsSet(SPD, audio.playbackRate); paint();
  } else if (k === 'open' && cur) location.hash = '#/a/' + encodeURIComponent(cur.id);
}
function paint() {
  if (!cur) return;
  const d = audio.duration || cur.it.dur || 0, t = audio.currentTime || 0, here = hooks.viewing?.() === cur.id;
  if (!$('#plSeek', bar)) {
    bar.innerHTML = `<div class="plrow"><button class="plt" data-pl="open"></button><button class="plx" data-pl="x" aria-label="Zamknij odtwarzacz">✕</button></div>`
      + `<input id="plSeek" type="range" min="0" step="1" aria-label="Przewiń nagranie"><div class="plrow">`
      + `<span class="plc" id="plT"></span><button data-pl="prev" aria-label="Poprzedni rozdział">⏮</button><button data-pl="back" aria-label="15 sekund wstecz">↺15</button>`
      + `<button class="plpp" data-pl="pp" aria-label="Odtwarzaj lub pauza"></button><button data-pl="fwd" aria-label="15 sekund do przodu">15↻</button>`
      + `<button data-pl="next" aria-label="Następny rozdział">⏭</button><button class="plspd" data-pl="spd" aria-label="Prędkość"></button></div>`
      + '<div class="plq" hidden></div>';
  }
  const q = $('.plq', bar);
  q.hidden = !queue.length;
  if (queue.length) q.innerHTML = `<span>🎧 W kolejce jeszcze ${queue.length} ${queue.length === 1 ? 'artykuł'
    : queue.length < 5 ? 'artykuły' : 'artykułów'}</span><button data-pl="q">Wyczyść</button>`;
  $('.plt', bar).textContent = (here ? '' : '🎧 ') + cur.title;
  $('.plt', bar).classList.toggle('here', here);
  const s = $('#plSeek', bar); s.max = String(Math.round(d)); if (document.activeElement !== s) s.value = String(Math.round(t));
  $('#plT', bar).textContent = `${fmt(t)} / ${fmt(d)}`;
  $('.plpp', bar).innerHTML = audio.paused ? ICON.play : ICON.pause;
  $('.plspd', bar).textContent = String(audio.playbackRate).replace('.', ',') + '×';
  hooks.changed?.();
}
function unmark() { document.querySelectorAll('.speaking').forEach(x => x.classList.remove('speaking')); lastKey = ''; }
function tick() {
  if (!cur) return;
  paint(); keepPos(false);
  const ms = navigator.mediaSession;
  if (ms?.setPositionState && audio.duration) { try { ms.setPositionState({duration: audio.duration, playbackRate: audio.playbackRate, position: audio.currentTime}); } catch (e) { /* ignore */ } }
  if (hooks.viewing?.() !== cur.id) return;
  const t = audio.currentTime; let k = '';
  for (const [x, s] of cur.it.m || []) { if (s <= t + 0.2) k = x; else break; }
  if (k === lastKey) return;
  unmark(); lastKey = k;
  const el = hooks.find?.(k); if (!el) return;
  el.classList.add('speaking');
  if (!audio.paused && Date.now() > followOff) {
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 170) el.scrollIntoView({behavior: 'smooth', block: 'center'});
  }
}
export const refresh = () => { unmark(); if (cur) { paint(); tick(); } };
