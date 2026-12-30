// 每次發布新版時變更 VERSION，使已安裝的網站重建快取。
const VERSION = 'v3.0.0'
const prefix = 'formosa-flora:' + self.registration.scope + ':'
const key = prefix + VERSION
// 安裝時一次存好的教材本體
const files = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './js/app.js',
  './js/content.js',
  './js/data.js',
  './js/facilities.js',
  './js/island.js',
  './js/map.js',
  './js/narrator.js',
  './js/physics.js',
  './js/sound.js',
  './vendor/OrbitControls.js',
  './vendor/Tone.js',
  './vendor/gsap.min.js',
  './vendor/three.core.min.js',
  './vendor/three.module.min.js',
]
// 體積較大，等首頁閒置後再存。立體地圖需要線上圖磚，不預先快取。
const later = ['./vendor/rapier.mjs']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(key)
      .then((cache) => cache.addAll(files.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((list) => Promise.all(list.filter((k) => k.startsWith(prefix) && k !== key).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('message', (event) => {
  if (event.data !== 'warm') return
  event.waitUntil(
    caches.open(key).then(async (cache) => {
      for (const f of later) if (!(await cache.match(f))) await cache.add(f).catch(() => {})
    }),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  // 只處理本站檔案，地圖圖磚等外部資源直接走網路
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith(
    caches.open(key).then(async (cache) => {
      const saved = await cache.match(request, { ignoreSearch: true })
      if (saved) return saved
      try {
        return await fetch(request)
      } catch {
        return (request.mode === 'navigate' && (await cache.match('./index.html'))) || Response.error()
      }
    }),
  )
})
