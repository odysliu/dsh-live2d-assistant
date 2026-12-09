/* BD2 角色资源本地缓存 Service Worker
 *
 * 上游 2026-12-04 迁移：站点换成 Cloudflare Pages（bd2l2dviewer.jelosus1.dev），
 * 素材路径改成内容寻址的 /assets/spine/prototype/<revision>/<id>/*，清单在 /data/**。
 * 策略：
 *   - /assets/spine/**、/assets/audio/**  → 缓存优先（URL 带 revision，内容不可变）
 *   - /data/**                            → 网络优先，离线/失败时回退缓存（清单会随发版变化）
 */
var CACHE = 'bd2-assets-v2';
var HOST = 'bd2l2dviewer.jelosus1.dev';

function inScope(url) {
  if (url.indexOf(HOST) === -1) return false;
  var path = '';
  try { path = new URL(url).pathname; } catch (e) { return false; }
  return path.indexOf('/assets/spine/') === 0 ||
    path.indexOf('/assets/audio/') === 0 ||
    path.indexOf('/data/') === 0;
}

function cacheKey(req) {
  // 只保留 URL 作为键，避免 Range/CORS 变体导致缓存不命中
  return req.url;
}

function cacheFirst(req) {
  return caches.open(CACHE).then(function (cache) {
    return cache.match(cacheKey(req)).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) cache.put(cacheKey(req), res.clone());
        return res;
      });
    });
  });
}

function networkFirst(req) {
  return caches.open(CACHE).then(function (cache) {
    return fetch(req).then(function (res) {
      if (res && res.ok) cache.put(cacheKey(req), res.clone());
      return res;
    }).catch(function () {
      return cache.match(cacheKey(req)).then(function (hit) {
        return hit || new Response('', { status: 504, statusText: 'offline' });
      });
    });
  });
}

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = req.url;
  if (!inScope(url)) return;
  e.respondWith(url.indexOf('/data/') !== -1 ? networkFirst(req) : cacheFirst(req));
});
