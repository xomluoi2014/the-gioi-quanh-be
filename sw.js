/**
 * ============================================================================
 * SERVICE WORKER PWA — THẾ GIỚI QUANH BÉ (sw.js v11)
 * - Cache toàn bộ khung giao diện để mở tức thì ~0,3s & chạy Offline thực thụ
 * - Không bao giờ can thiệp vào API POST (Google Apps Script) hay âm thanh TTS
 * ============================================================================
 */
var CACHE_NAME = 'hl-pwa-shell-v12';
var CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=12',
  './config.js?v=10',
  './api-bridge.js?v=11',
  './app.js?v=12',
  './tv-features.js?v=12',
  './memory-award.js?v=12',
  './seek-game.js?v=12',
  './admin.js?v=11',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return Promise.all(
        CORE_ASSETS.map(function(url) {
          return cache.add(url).catch(function() { return null; });
        })
      );
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k.indexOf('hl-pwa-shell-') === 0 && k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  // Chỉ cache tài nguyên cùng tên miền GitHub Pages (bỏ qua Apps Script, Google TTS, ảnh ngoài)
  if (url.origin !== self.location.origin) return;

  var isNav = (req.mode === 'navigate') || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  var isConfig = url.pathname.endsWith('/config.js');

  // Network-first cho index.html và config.js để nhận bản mới nhanh chóng; rớt mạng dùng ngay bản lưu
  if (isNav || isConfig) {
    event.respondWith(
      fetch(req).then(function(netResp) {
        if (netResp && netResp.ok) {
          var copy = netResp.clone();
          caches.open(CACHE_NAME).then(function(c) { c.put(req, copy); }).catch(function() {});
        }
        return netResp;
      }).catch(function() {
        return caches.match(req).then(function(hit) {
          return hit || (isNav ? caches.match('./index.html') : undefined);
        });
      })
    );
    return;
  }

  // Cache-first + tự làm mới nền (Stale-While-Revalidate) cho CSS/JS/SVG/Manifest -> mở tức thì 0,3s!
  event.respondWith(
    caches.match(req).then(function(cached) {
      var netFetch = fetch(req).then(function(netResp) {
        if (netResp && netResp.ok) {
          var copy = netResp.clone();
          caches.open(CACHE_NAME).then(function(c) { c.put(req, copy); }).catch(function() {});
        }
        return netResp;
      }).catch(function() { return cached; });
      return cached || netFetch;
    })
  );
});
