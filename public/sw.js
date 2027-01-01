// Keeps the app working offline. The build fills in the version and the list of files.
const VERSION = '__VERSION__', FILES = '__FILES__'
const APP = 'app-' + VERSION, SAVED = 'saved'
// The app, its fonts and every surah are saved at once. A translation, the camera tracker and a masjid photo are saved the first time they are used.
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES.split('\n').map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== APP && k !== SAVED).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
const keep = async (req) => {
  const res = await fetch(req)
  if (res.ok) (await caches.open(SAVED)).put(req, res.clone())
  return res
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('./'))); return }
  e.respondWith(caches.match(e.request).then((hit) => {
    // Saved translations and tracker: the saved copy at once, refreshed for next time.
    if (hit && /\/(t|mp)\//.test(e.request.url)) e.waitUntil(keep(e.request).catch(() => {}))
    return hit || keep(e.request)
  }))
})
