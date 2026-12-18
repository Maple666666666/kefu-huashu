/* 客服话术宝典 离线缓存 */
const CACHE = 'kf-v6';
const PRE = [
  './', 'index.html', 'app-icon.png',
  'img-01-charging.webp', 'img-02-accessory.webp', 'img-03-accessory.webp',
  'img-04-accessory.webp', 'img-05-accessory.webp', 'img-06-accessory.webp',
  'img-07-accessory.webp', 'img-08-accessory.webp', 'img-09-review.webp',
  'poster-v1.jpg', 'poster-v2.jpg', 'poster-v3.jpg'
];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(PRE.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.mp4$/i.test(url.pathname)) return;

  const isHTML = req.mode === 'navigate' || /\.html?$/i.test(url.pathname) || url.pathname.endsWith('/');

  if (isHTML) {
    // 页面文件：先走网络，保证一有更新立刻生效；断网时用缓存兜底
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          const cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put('index.html', cp); });
        }
        return res;
      }).catch(function () {
        return caches.match('index.html').then(function (hit) { return hit || caches.match('./'); });
      })
    );
    return;
  }

  // 图片等静态素材：先用缓存，同时后台更新
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      const net = fetch(req).then(function (res) {
        if (res && res.ok && res.status === 200) {
          const cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cp); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});