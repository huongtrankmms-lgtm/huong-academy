/* =========================================================
   HUONG ACADEMY – Service worker: dạy được khi mất mạng
   - Trang (HTML): lấy mạng trước, mạng chậm/mất thì dùng bản đã lưu.
   - File có ?v=... (JS/CSS): lấy bản đã lưu (mỗi lần đổi ?v là file mới).
   - Bản trình chiếu (đã mã hóa): lưu một lần, đổi bài là tên file đổi.
   - Ảnh, nhạc, JSON: lấy mạng trước, mất mạng dùng bản đã lưu.
   - Cổng nội dung (script.google.com) KHÔNG đi qua đây: dữ liệu bài học
     chỉ được lưu trên máy Giảng viên (assets/js/offline.js).
   Cập nhật: trang đăng ký "sw.js?v=<cùng số ?v của các file JS>", nên mỗi
   lần đổi ?v (quy tắc cache) là trình duyệt tự nhận service worker mới.
   ========================================================= */
"use strict";
var VERSION = new URL(self.location.href).searchParams.get("v") || "0";
var SHELL = "ha-shell", DECKS = "ha-decks", FONTS = "ha-fonts";
var BASE = new URL("./", self.location.href).href; // https://…/huong-academy/
var NET_WAIT = 4000; // mạng "có wifi nhưng không vào được": chờ tối đa 4 giây rồi dùng bản đã lưu

self.addEventListener("install", function (e) { e.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // dọn bộ nhớ của các bản thử cũ (nếu có), giữ 4 kho đang dùng
    return Promise.all(keys.filter(function (k) { return /^ha-/.test(k) && [SHELL, DECKS, FONTS, "ha-data"].indexOf(k) < 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function keyOf(url) {
  // "giao-vien/" và "giao-vien/index.html" là một trang; trang HTML lưu không kèm ?…
  var u = new URL(url);
  if (/\/$/.test(u.pathname)) u.pathname += "index.html";
  if (/\.html$/.test(u.pathname)) u.search = "";
  u.hash = "";
  return u.href;
}
function timeout(p, ms) {
  return new Promise(function (res, rej) {
    var t = setTimeout(function () { rej(new Error("timeout")); }, ms);
    p.then(function (x) { clearTimeout(t); res(x); }, function (x) { clearTimeout(t); rej(x); });
  });
}
function clean(res) {
  // trang bị chuyển hướng (vd. /giao-vien → /giao-vien/) không dùng lại được cho lần mở trang: chép thành bản mới
  if (!res || !res.redirected) return res;
  return res.blob().then(function (b) { return new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers }); });
}
function put(cacheName, key, res) {
  if (!res || (res.type === "opaque" ? cacheName !== FONTS : !res.ok)) return;
  var copy = res.clone();
  caches.open(cacheName).then(function (c) { return c.put(key, copy); }).catch(function () {});
}
function fromCache(cacheName, key, loose) {
  return caches.open(cacheName).then(function (c) {
    return c.match(key).then(function (r) { return r || (loose ? c.match(key, { ignoreSearch: true }) : null); });
  });
}
// Mạng trước; mất mạng hoặc quá NET_WAIT thì dùng bản đã lưu
function networkFirst(req, cacheName, key, loose) {
  var net = fetch(req).then(clean);
  var offline = self.navigator && self.navigator.onLine === false;
  return (offline ? Promise.reject(new Error("offline")) : timeout(net, NET_WAIT)).then(function (res) {
    put(cacheName, key, res); return res;
  }, function () {
    return fromCache(cacheName, key, loose).then(function (r) {
      if (r) { net.then(function (res) { put(cacheName, key, res); }).catch(function () {}); return r; }
      return offline ? Promise.reject(new Error("offline")) : net.then(function (res) { put(cacheName, key, res); return res; });
    });
  });
}
// Bản đã lưu trước; chưa có thì lấy mạng rồi lưu
function cacheFirst(req, cacheName, key, loose) {
  return fromCache(cacheName, key, false).then(function (r) {
    if (r) return r;
    return fetch(req).then(function (res) { put(cacheName, key, res); return res; }, function (err) {
      return loose ? fromCache(cacheName, key, true).then(function (r2) { if (r2) return r2; throw err; }) : Promise.reject(err);
    });
  });
}
function offlinePage() {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Chưa có mạng</title><body style="font-family:system-ui,sans-serif;background:#030407;color:#fff;display:grid;place-items:center;min-height:90vh;text-align:center;padding:24px">' +
    '<div><h1 style="font-size:1.6rem">CHƯA CÓ MẠNG</h1><p style="color:#bbb;max-width:30em">Trang này chưa được lưu trên máy. Khi có wifi, mở lại trang chủ HUONG ACADEMY một lần là máy tự lưu.</p>' +
    '<p><a style="color:#D4FF24" href="' + BASE + 'index.html">Về trang chủ</a></p></div></body>', { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  // Phông chữ Google: lưu một lần
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(cacheFirst(req, FONTS, req.url, false).catch(function () { return new Response("", { status: 504 }); }));
    return;
  }
  if (url.origin !== self.location.origin || req.url.indexOf(BASE) !== 0) return; // cổng nội dung, YouTube, Drive…: không đụng tới
  if (url.pathname.indexOf("/__ha/") >= 0) return;
  var path = req.url.slice(BASE.length).split("?")[0];
  if (path === "sw.js") return;

  // Mở trang
  if (req.mode === "navigate") {
    // hỏi lại máy chủ mỗi lần (không dùng bản trình duyệt giữ 10 phút) để cô sửa xong là thấy ngay, không cần Cmd + Shift + R
    var fresh = new Request(req.url, { cache: "no-cache", credentials: "same-origin" });
    e.respondWith(networkFirst(fresh, SHELL, keyOf(req.url), false).catch(function () {
      return fromCache(SHELL, keyOf(req.url), true).then(function (r) { return r || offlinePage(); });
    }));
    return;
  }
  // Trình chiếu: file pack-<mã>.bin không bao giờ đổi nội dung → lưu một lần
  if (/^assets\/present\//.test(path)) {
    if (/\.bin$/.test(path)) e.respondWith(cacheFirst(req, DECKS, keyOf(req.url), false));
    else e.respondWith(networkFirst(req, DECKS, keyOf(req.url), false));
    return;
  }
  // Có ?v=… : file cố định theo phiên bản
  if (url.searchParams.has("v")) {
    e.respondWith(cacheFirst(req, SHELL, keyOf(req.url), true));
    return;
  }
  // Nhạc/âm thanh: trình duyệt hay xin từng đoạn (Range) → trả cả file đã lưu
  if (req.headers.has("range")) {
    e.respondWith(fetch(req).catch(function () {
      return fromCache(SHELL, keyOf(req.url), true).then(function (r) { if (r) return r; throw new Error("offline"); });
    }));
    return;
  }
  e.respondWith(networkFirst(req, SHELL, keyOf(req.url), true));
});

// Trang nhờ lưu phông chữ (trang không tự tải được vì quy tắc bảo mật CSP)
self.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.type === "skip") { self.skipWaiting(); return; }
  if (d.type !== "fonts" || !Array.isArray(d.urls)) return;
  e.waitUntil(caches.open(FONTS).then(function (c) {
    return Promise.all(d.urls.slice(0, 6).map(function (u) {
      if (!/^https:\/\/fonts\.googleapis\.com\//.test(u)) return null;
      return fetch(u).then(function (r) {
        if (!r.ok) return null;
        c.put(u, r.clone());
        return r.text().then(function (css) {
          var files = css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || [];
          return Promise.all(files.map(function (f) {
            return c.match(f).then(function (hit) { return hit || fetch(f, { mode: "cors" }).then(function (fr) { if (fr.ok) return c.put(f, fr); }); });
          }));
        });
      }).catch(function () {});
    }));
  }));
});
