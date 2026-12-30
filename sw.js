/* Dawka Wiedzy – service worker: the app opens without internet and an update never mixes old and new files.
   App files (SHELL): always the complete set of one version from this cache. A new version = a new CACHE name: the new worker
   downloads the WHOLE set first (one failed file = the install fails and the old version stays), then takes over.
   CACHE must go up with every change of a SHELL file (the robot checks it – tests/cache.mjs).
   Articles (articles/*.json): network first, the last copy from the cache without internet (read on the tram).
   Wyjątek – search.json i study.json (duże, a zmieniają się raz w tygodniu): najpierw pamięć, świeża kopia dociąga się w tle
   (stale-while-revalidate), żeby szukanie i Tryb LEK ruszały od razu i nie pobierały kilkuset kilobajtów w każdej sesji.
   Fonts and the Firebase SDK (versioned URLs): cache first. Firestore/Auth traffic is never touched. */
const CACHE = 'dawka-v28';
const SHELL = ['./', './index.html', './style.css', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './apple-touch-icon.png', './js/app.js', './js/util.js', './js/domains.js', './js/store.js', './js/articles.js', './js/quiz.js', './js/cloud.js', './js/progress.js', './js/review.js', './js/push.js',
  './js/glossary.js', './js/marks.js', './js/merge.js', './js/player.js', './js/parts.js', './js/private.js', './js/artindex.js', './js/lekmap.js', './js/news.js'];
const SHELL_URLS = new Set(SHELL.map(u => new URL(u, self.location.href).pathname));
const DATA = 'dawka-articles';
const BIGDATA = /\/articles\/(search|study)\.json$/; /* spisy kawałków – z pamięci, odświeżane w tle */
/* 🛟 B7: kawałek ma odcisk zawartości w nazwie, więc jego treść nigdy się nie zmienia – raz pobrany zostaje na zawsze */
const BIGPART = /\/articles\/(search|study)-\d+-[0-9a-f]{8}\.json$/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== DATA && k !== 'dawka-audio') await caches.delete(k);
    /* dawka-audio: recordings downloaded for offline listening (js/player.js) – they stay across app versions */
    await self.clients.claim();
  })());
});

async function shellFirst(req, key) {
  const c = await caches.open(CACHE);
  const hit = await c.match(key, {ignoreSearch: true}) || (key === './index.html' && await c.match('./'));
  return hit || networkFirst(req, CACHE);
}

async function networkFirst(req, name) {
  const c = await caches.open(name);
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 6000);
    const res = await fetch(req, {signal: ctl.signal, cache: 'no-cache'});
    clearTimeout(t);
    if (res.ok) await c.put(req, res.clone());
    return res;
  } catch (err) {
    return (await c.match(req, {ignoreSearch: true})) || Response.error();
  }
}

/* 📶 z pamięci od razu, a w tle pobieramy świeższą kopię na następny raz */
async function staleWhileRevalidate(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req, {ignoreSearch: true});
  const fresh = fetch(req, {cache: 'no-cache'}).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
  if (hit) return hit;
  return (await fresh) || Response.error();
}

async function cacheFirst(req, name = CACHE) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) await c.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  /* 🎧 recordings: straight to the network – iPhone plays audio with Range requests, which a cached whole file would break */
  if (url.origin === location.origin && url.pathname.includes('/audio/')) return;
  if (req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(shellFirst(req, './index.html'));
  } else if (url.origin === location.origin && BIGDATA.test(url.pathname)) {
    e.respondWith(staleWhileRevalidate(req, DATA));
  } else if (url.origin === location.origin && BIGPART.test(url.pathname)) {
    e.respondWith(cacheFirst(req, DATA));
  } else if (url.origin === location.origin && /\/articles\/img\//.test(url.pathname)) {
    /* 🖼️ ryciny i zdjęcia: raz pobrane nigdy się nie zmieniają (nowa wersja = nowa nazwa pliku) – z pamięci, bez pytania sieci */
    e.respondWith(cacheFirst(req, DATA));
  } else if (url.origin === location.origin && url.pathname.includes('/articles/')) {
    e.respondWith(networkFirst(req, DATA));
  } else if (url.origin === location.origin) {
    e.respondWith(SHELL_URLS.has(url.pathname) ? shellFirst(req, req) : networkFirst(req, CACHE));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.href.startsWith('https://www.gstatic.com/firebasejs/10.14.1/')) {
    e.respondWith(cacheFirst(req));
  }
});

/* 🔔 notifications from the automat (stage 4): show them; a tap opens the app at the right place */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {body: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Dawka Wiedzy', {
    body: d.body || '', icon: './icon-192.png', badge: './icon-192.png', tag: d.tag || 'dawka', renotify: true, data: {url: d.url || './'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    for (const c of all) if (c.url.startsWith(self.registration.scope)) { await c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  })());
});
