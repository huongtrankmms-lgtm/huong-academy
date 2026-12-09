/* =========================================================
   HUONG ACADEMY – Dạy được khi mất mạng (máy Giảng viên)
   1) Đăng ký service worker (sw.js) cho mọi máy: trang đã mở thì mở lại được khi mất mạng.
   2) Máy Giảng viên (đã nhập mã Góc giảng viên), khi có mạng: tự lưu sẵn TẤT CẢ
      (các trang, timer, vòng quay, đua vịt, 19 bản trình chiếu, nội dung môn/bài,
      câu hỏi game, PDF bài giảng). Cô chỉ cần mở trang chủ một lần.
      Máy sinh viên KHÔNG lưu nội dung bài học (bài chưa mở vẫn khóa ở máy chủ).
   3) Bấm "Thoát trên máy này" ở Góc giảng viên: xoá dữ liệu bài học đã lưu.
   Không cần thư viện. Dùng: window.HA_OFFLINE
   ========================================================= */
(function () {
  "use strict";
  if (window.HA_OFFLINE) return;
  var DOC = document.documentElement;
  var ROOT = DOC.getAttribute("data-root") || "";
  var PAGE = DOC.getAttribute("data-page") || "";
  var BASE = new URL(ROOT || "./", location.href).href;
  var me = document.currentScript && document.currentScript.src || "";
  var V = (/[?&]v=(\w+)/.exec(me) || [])[1] || "0";
  var DATA = "ha-data", SHELL = "ha-shell", DECKS = "ha-decks";
  var HAS_CACHE = "caches" in window;
  var DAY = 864e5;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function lj(k, d) { try { return JSON.parse(ls(k) || "null") || d; } catch (e) { return d; } }
  function isTeacher() { return !!ls("ha.gv"); }
  // Đang xem với quyền giảng viên (không bật công tắc "SINH VIÊN")
  function teacherView() { return isTeacher() && (PAGE === "giao-vien" || PAGE === "present" || ls("ha.asStudent") !== "1"); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function hm(t) { return new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }); }
  function dayOf(t) { var d = new Date(t); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function toast(m, k) { if (window.HA && window.HA.toast) window.HA.toast(m, k); }

  /* ---------- 1) service worker ---------- */
  var swOk = "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1");
  if (swOk) {
    navigator.serviceWorker.register(BASE + "sw.js?v=" + V, { scope: BASE, updateViaCache: "none" }).then(function (reg) {
      // bản mới tải xong nhưng còn "chờ" (bản cũ đang bận): nhắc bản mới thay ngay, không phải mở trang lần hai
      function nudge(w) { if (w) w.postMessage({ type: "skip" }); }
      nudge(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener("statechange", function () { if (w.state === "installed") nudge(w); });
      });
    }).catch(function (e) {
      if (window.console) console.warn("[HUONG ACADEMY] Không bật được chế độ mất mạng:", e && e.message);
    });
  }
  // Máy đã thoát mã giảng viên: xóa dữ liệu bài học đã lưu (giữ trang + trình chiếu đã mã hóa)
  if (HAS_CACHE && !isTeacher()) { try { caches.delete(DATA); } catch (e) {} }

  /* ---------- 2) kho dữ liệu cổng (chỉ máy giảng viên) ---------- */
  function dkey(name) { return BASE + "__ha/" + name; }
  function save(name, obj) {
    if (!HAS_CACHE || !isTeacher()) return Promise.resolve();
    return caches.open(DATA).then(function (c) {
      return c.put(dkey(name), new Response(JSON.stringify({ at: Date.now(), d: obj }), { headers: { "Content-Type": "application/json" } }));
    }).catch(function () {});
  }
  function drop(name) {
    if (!HAS_CACHE) return Promise.resolve();
    return caches.open(DATA).then(function (c) { return c.delete(dkey(name)); }).catch(function () {});
  }
  function read(name) {
    if (!HAS_CACHE || !isTeacher()) return Promise.resolve(null);
    return caches.open(DATA).then(function (c) { return c.match(dkey(name)); })
      .then(function (r) { return r ? r.json() : null; }).catch(function () { return null; });
  }
  // Các lệnh cổng được lưu để dùng khi mất mạng
  function cacheName(op, extra) {
    if (!teacherView()) return null;
    if (op === "content" || op === "games" || op === "today" || op === "tasks") return op;
    if (op === "file") { var m = /[?&]id=([\w-]+)/.exec(extra || ""); return m ? "file/" + m[1] : null; }
    return null;
  }
  var downAt = 0;
  function isDown() { return navigator.onLine === false || Date.now() - downAt < 60000; }
  function markDown() { var was = isDown(); downAt = Date.now(); if (!was) paint(); }
  function markUp() { if (downAt) { downAt = 0; paint(); } }
  window.addEventListener("offline", function () { paint(); });
  window.addEventListener("online", function () { downAt = 0; paint(); });

  function gate(op, extra, opt) { return window.HA_SHEET.fetchGate(op, extra, 3, opt || { timeout: 30000 }); }

  /* ---------- 4) lưu sẵn mọi thứ trên máy giảng viên ---------- */
  var PAGES = ["index.html", "404.html", "courses/index.html", "courses/course.html", "courses/lesson.html", "media/index.html", "xu-huong/index.html", "thu-vien-anh/index.html",
    "diem-danh/index.html", "bai-tap/index.html", "bai-tap/nop.html", "games/index.html", "games/play.html", "games/vong-quay.html",
    "games/dua-vit.html", "games/bang-xep-hang.html", "games/chuyen-doi.html", "games/sua-bo.html", "timer/index.html", "giao-vien/index.html", "present/index.html"];
  var ST = "ha.offState";
  var job = null; // { pct, label }
  function keyOf(u) {
    var x = new URL(u, BASE);
    if (/\/$/.test(x.pathname)) x.pathname += "index.html";
    if (/\.html$/.test(x.pathname)) x.search = "";
    x.hash = ""; return x.href;
  }
  function pool(items, n, fn) {
    var i = 0;
    function next() { if (i >= items.length) return Promise.resolve(); var it = items[i++]; return Promise.resolve().then(function () { return fn(it); }).catch(function () {}).then(next); }
    var w = []; for (var k = 0; k < Math.min(n, items.length); k++) w.push(next()); return Promise.all(w);
  }
  function grab(cache, url, force) {
    var key = keyOf(url);
    return (force ? Promise.resolve(null) : cache.match(key)).then(function (hit) {
      if (hit) return hit.clone().text().catch(function () { return ""; });
      return fetch(url, { cache: "no-cache", credentials: "same-origin" }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        var c2 = r.clone();
        return cache.put(key, c2).then(function () { return /\.(html|css|js|json)(\?|$)/.test(url) ? r.text() : ""; });
      });
    });
  }
  function shell(step) {
    return caches.open(SHELL).then(function (cache) {
      var seen = {}, assets = [], fonts = [];
      function add(u) { var k = keyOf(u); if (k.indexOf(BASE) === 0 && !seen[k] && !/\/sw\.js/.test(k) && !/\/__ha\//.test(k)) { seen[k] = 1; assets.push(u); } }
      // trang: luôn tải bản mới nhất
      return pool(PAGES, 3, function (p) {
        var pu = BASE + p;
        return grab(cache, pu, true).then(function (html) {
          var re = /(?:src|href)="([^"#]+)"/g, m;
          while ((m = re.exec(html))) {
            var ref = m[1];
            if (/^https:\/\/fonts\.googleapis\.com\/css/.test(ref)) { if (fonts.indexOf(ref) < 0) fonts.push(ref.replace(/&amp;/g, "&")); continue; }
            if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(ref)) continue;
            add(new URL(ref, pu).href);
          }
        });
      }).then(function () {
        step(0.4);
        ["content/courses.json", "content/home.json", "content/media.json", "content/games.json", "content/assignments.json",
          "content/printing.json", "content/packaging.json", "content/posm.json", "content/gallery.json", "assets/audio/timer-end.mp3", "assets/audio/bg-music.mp3",
          "favicon.ico", "manifest.webmanifest"].forEach(function (p) { add(BASE + p); });
        // tải file JS/CSS/JSON rồi tìm thêm ảnh, nhạc bên trong
        var more = [];
        return pool(assets.slice(), 4, function (u) {
          return grab(cache, u, !/[?&]v=/.test(u) && /\.(json|webmanifest)$/.test(u.split("?")[0])).then(function (txt) {
            if (!txt) return;
            var re = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g, m;
            if (/\.css(\?|$)/.test(u)) while ((m = re.exec(txt))) if (!/^(data:|https?:)/.test(m[1])) more.push(new URL(m[1], u).href);
            var re2 = /assets\/(?:img|audio)\/[\w.-]+\.(?:png|jpe?g|webp|svg|gif|mp3|ico)/g;
            while ((m = re2.exec(txt))) more.push(BASE + m[0]);
          });
        }).then(function () {
          var extra = []; more.forEach(function (u) { var k = keyOf(u); if (!seen[k]) { seen[k] = 1; extra.push(u); } });
          return pool(extra, 4, function (u) { return grab(cache, u, false); });
        });
      }).then(function () {
        // phông chữ: nhờ service worker tải (trang bị CSP chặn)
        if (fonts.length && navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: "fonts", urls: fonts });
        else if (fonts.length) ls("ha.offFonts", JSON.stringify(fonts));
        // dọn file phiên bản cũ (?v= khác bản hiện tại)
        return cache.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { var v = /[?&]v=(\w+)/.exec(k.url); if (v && v[1] !== V) return cache.delete(k); }));
        });
      });
    });
  }
  function decks(step, st) {
    return caches.open(DECKS).then(function (cache) {
      return fetch(BASE + "assets/present/index.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); var c = r.clone(); cache.put(keyOf(BASE + "assets/present/index.json"), c); return r.json(); }).then(function (idx) {
        var keys = Object.keys(idx).filter(function (k) { return /^[\w-]+\/[\w-]+$/.test(k); }), want = {}, done = 0, ok = 0;
        return pool(keys, 2, function (k) {
          var base = BASE + "assets/present/" + k + "/";
          return fetch(base + "meta.json", { cache: "no-cache" }).then(function (r) {
            if (!r.ok) throw new Error(r.status);
            var c = r.clone(); return cache.put(keyOf(base + "meta.json"), c).then(function () { return r.json(); });
          }).then(function (meta) {
            var parts = meta.parts || ["pack.bin"];
            parts.forEach(function (p) { want[keyOf(base + p)] = 1; });
            return Promise.all(parts.map(function (p) { return grab(cache, base + p, false); })).then(function () { ok++; });
          }).then(function () { done++; step(done / keys.length); }, function () { done++; step(done / keys.length); });
        }).then(function () {
          st.decks = ok; st.deckTotal = keys.length;
          if (ok !== keys.length) return; // thiếu bài: chưa dọn, lần sau tải tiếp
          return cache.keys().then(function (all) { return Promise.all(all.map(function (r) { if (/\.bin$/.test(r.url) && !want[r.url]) return cache.delete(r); })); });
        });
      });
    });
  }
  function driveFileId(u) {
    u = String(u || "");
    if (!/(?:drive|docs)\.google\.com/.test(u) || /presentation|document|spreadsheets/.test(u)) return null;
    var m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
    return m ? m[1] : null;
  }
  function pdfs(step, st, force) {
    return read("content").then(function (c) {
      var t = (c && c.d && c.d.tabs) || {}, ids = [];
      (t.BAI_HOC || []).forEach(function (r) { var id = driveFileId(r.link_slide); if (id && ids.indexOf(id) < 0) ids.push(id); });
      (t.TAI_LIEU || []).forEach(function (r) {
        if (/video|youtu|hình|hinh|ảnh|anh|image|audio|nhạc|nhac/i.test((r.loai || "") + " " + (r.link || ""))) return;
        var id = driveFileId(r.link); if (id && ids.indexOf(id) < 0) ids.push(id);
      });
      var done = 0, ok = 0;
      st.pdfTotal = ids.length;
      // Apps Script chậm: tải lần lượt từng file. 09/12: file ĐÃ CÓ trên máy thì giữ 7 ngày mới tải lại
      // (trước đây mỗi sáng tải lại hết vài chục MB, chiếm hết mạng lớp/4G). Bấm LƯU LẠI NGAY: tải lại file cũ hơn 1 ngày.
      var maxAge = force ? DAY : 7 * DAY;
      return ids.reduce(function (pr, id) {
        return pr.then(function () {
          return read("file/" + id).then(function (hit) {
            if (hit && Date.now() - hit.at < maxAge) return true;
            return gate("file", "&id=" + encodeURIComponent(id), { timeout: 150000 }).then(function () { return true; }, function (e) { return !!hit; });
          }).then(function (good) { if (good) ok++; done++; st.pdfs = ok; step(done / Math.max(1, ids.length)); });
        });
      }, Promise.resolve());
    });
  }
  function prefetch(force) {
    if (job || !HAS_CACHE || !isTeacher() || navigator.onLine === false || !(window.HA_SHEET && window.HA_SHEET.gate)) return;
    var st = lj(ST, {});
    if (!force && st.v === V && st.ok && Date.now() - st.at < 12 * 3600e3) return;
    st = { v: V, at: 0, ok: false, decks: 0, deckTotal: 0, pdfs: 0, pdfTotal: 0 };
    job = { pct: 0 };
    function phase(from, span) { return function (f) { job.pct = Math.round(from + span * Math.min(1, f)); paint(); }; }
    paint();
    var errs = [];
    shell(phase(0, 15)).catch(function (e) { errs.push("trang"); })
      .then(function () { phase(15, 0)(1); return gate("content").then(function () { return gate("games").catch(function () {}); }).then(function () { return gate("today").catch(function () {}); }).then(function () { return gate("tasks").catch(function () {}); }); })
      .catch(function () { errs.push("nội dung"); })
      .then(function () { phase(20, 0)(1); return decks(phase(20, 45), st); }).catch(function () { errs.push("trình chiếu"); })
      .then(function () { return pdfs(phase(65, 35), st, force); }).catch(function () { errs.push("PDF"); })
      .then(function () {
        st.at = Date.now();
        st.ok = !errs.length && st.decks === st.deckTotal && st.pdfs === st.pdfTotal;
        st.err = errs.join(", ");
        ls(ST, JSON.stringify(st));
        job = null; justDone = st.ok; paint();
        setTimeout(function () { justDone = false; paint(); }, 6000);
      });
  }

  /* ---------- 5) nút trạng thái nhỏ ở góc màn hình (chỉ máy giảng viên) ---------- */
  var pill = null, justDone = false; // báo "đã lưu xong" vài giây rồi tự ẩn
  // trang chiếu lên màn hình lớn: không hiện nút
  var QUIET = PAGE === "present" || /\/timer\//.test(location.pathname) || (/\/games\//.test(location.pathname) && !/\/games\/(index\.html)?$/.test(location.pathname));
  function paint() {
    if (!document.body) return;
    var st = lj(ST, {}), text = "", cls = "";
    if (!isTeacher() || QUIET) text = "";
    // mất mạng: KHÔNG hiện gì thêm, trang giống hệt lúc có mạng
    else if (job) { text = "⏳ Đang lưu để dạy khi mất mạng… " + job.pct + "%"; cls = "busy"; }
    else if (justDone) { text = "✓ Đã lưu xong · dạy được khi mất mạng"; cls = "ok"; }
    else if (st.v && !st.ok && PAGE === "giao-vien") { text = "⚠ Mới lưu được một phần · bấm để xem"; cls = "warn"; }
    if (!text) { if (pill) pill.hidden = true; return; }
    if (!pill) {
      var css = document.createElement("style");
      css.textContent = ".ha-off{position:fixed;left:12px;bottom:12px;z-index:90;max-width:calc(100vw - 24px);font:600 13px/1.3 Inter,system-ui,sans-serif;" +
        "color:#fff;background:rgba(10,14,28,.92);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:8px 14px;cursor:pointer;" +
        "box-shadow:0 6px 24px rgba(0,0,0,.4);backdrop-filter:blur(8px)}.ha-off.ok{color:#D4FF24}.ha-off.down{background:#2a1606;border-color:#ffb547;color:#ffd79a}" +
        ".ha-off.warn{color:#ffd79a}.ha-off[hidden]{display:none}@media print{.ha-off{display:none}}";
      document.head.appendChild(css);
      pill = document.createElement("button");
      pill.type = "button"; pill.className = "ha-off";
      pill.addEventListener("click", details);
      document.body.appendChild(pill);
    }
    pill.hidden = false; pill.className = "ha-off " + cls; pill.textContent = text;
  }
  function details() {
    var st = lj(ST, {});
    var body = (st.at ?
      "<p>Máy này đã lưu lúc <b>" + hm(st.at) + " " + new Date(st.at).toLocaleDateString("vi-VN") + "</b>: các trang, Timer, Vòng quay, Đua vịt, Game, <b>" + (st.decks || 0) + "/" + (st.deckTotal || 0) + "</b> bài trình chiếu, <b>" + (st.pdfs || 0) + "/" + (st.pdfTotal || 0) + "</b> file PDF.</p>" +
      (st.ok ? "" : "<p>Chưa lưu đủ" + (st.err ? " (" + esc(st.err) + ")" : "") + ". Khi có wifi, mở lại trang chủ để máy lưu tiếp.</p>")
      : "<p>Máy chưa lưu xong. Cứ để trang mở khi có wifi, máy tự lưu.</p>") +
      "<p>Mất mạng vẫn dùng được: trình chiếu, Timer, Vòng quay, Đua vịt, game trên máy cô, PDF bài giảng. <b>Video YouTube, QR điểm danh và nộp bài vẫn cần mạng.</b></p>";
    if (!(window.HA && window.HA.modal)) return;
    var m = window.HA.modal("DẠY KHI MẤT MẠNG", body, '<button class="btn btn-lime btn-sm" type="button" data-off-now>LƯU LẠI NGAY</button>');
    var b = (m && m.querySelector ? m : document).querySelector("[data-off-now]");
    if (b) b.addEventListener("click", function () {
      if (navigator.onLine === false) { toast("Đang không có mạng. Có wifi rồi bấm lại nhé.", "err"); return; }
      window.HA.closeModal(); downAt = 0; prefetch(true);
    });
  }
  // Thoát mã giảng viên: xoá nội dung bài học đã lưu (trang + trình chiếu đã mã hóa thì giữ)
  function clear() {
    ls(ST, null); job = null; paint();
    if (HAS_CACHE) return caches.delete(DATA).catch(function () {});
    return Promise.resolve();
  }

  function start() {
    paint();
    if (!isTeacher()) return;
    var pend = lj("ha.offFonts", null);
    if (pend && navigator.serviceWorker) navigator.serviceWorker.ready.then(function (reg) { if (reg.active) { reg.active.postMessage({ type: "fonts", urls: pend }); ls("ha.offFonts", null); } });
    // đợi trang tải xong phần chính rồi mới lưu ngầm (không làm chậm lúc cô đang dùng)
    /* trang Điểm danh: không tải ngầm (08/12: mạng lớp yếu, tải ngầm chiếm hết mạng làm nút QR kẹt "ĐANG MỞ…") */
    setTimeout(function () { if (PAGE !== "present" && PAGE !== "diem-danh") prefetch(false); }, 6000);
  }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);

  window.HA_OFFLINE = {
    version: V, cacheName: cacheName, read: read, drop: drop, save: save, isDown: isDown, markDown: markDown, markUp: markUp,
    prefetch: prefetch, clear: clear, state: function () { return lj(ST, {}); }, busy: function () { return !!job; }
  };
})();
