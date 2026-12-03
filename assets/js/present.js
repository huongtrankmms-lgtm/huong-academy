/* =========================================================
   HUONG ACADEMY – Trình chiếu bài giảng (chỉ giảng viên)
   present/index.html?course=<mã môn>&id=<mã bài>
   - Ảnh slide được mã hóa (AES-GCM). Cần MÃ GIẢNG VIÊN để mở.
   - Mỗi lần bấm remote/mũi tên hiện thêm một bước (hiệu ứng
     bay lên giống PowerPoint), hết bước thì sang slide sau.
   - Phím: → ↓ PageDown Space Enter = tới · ← ↑ PageUp = lùi
     F = toàn màn hình · B hoặc . = màn đen · W hoặc , = màn trắng
     số + Enter = nhảy tới slide · Home/End = đầu/cuối · ? = trợ giúp
   ========================================================= */
(function () {
  "use strict";
  var ROOT = document.documentElement.getAttribute("data-root") || "";
  var root = document.getElementById("pv-root");
  var qs = new URLSearchParams(location.search);
  var course = (qs.get("course") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  var id = (qs.get("id") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  var base = ROOT + "assets/present/" + course + "/" + id + "/";
  var lessonUrl = ROOT + "courses/lesson.html?course=" + encodeURIComponent(course) + "&id=" + encodeURIComponent(id);
  var KEY_STORE = "ha.gv"; // dùng CHUNG mã Góc giảng viên: máy đã đăng nhập Góc giảng viên thì mở thẳng
  var OLD_STORE = "ha.pv"; // mã trình chiếu riêng kiểu cũ (bỏ dần)
  var POS_STORE = "ha.pv." + course + "." + id;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function sstore(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function hex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }

  /* ---------- giải mã ---------- */
  var meta, aesKey, deck;
  function deriveKey(code) {
    var enc = new TextEncoder().encode(String(code).trim().toUpperCase());
    return crypto.subtle.importKey("raw", enc, "PBKDF2", false, ["deriveKey"]).then(function (k) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: hex(meta.salt), iterations: meta.iter, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    });
  }
  function decrypt(buf, key) {
    var b = new Uint8Array(buf);
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key || aesKey, b.slice(12));
  }
  // Cả bài nằm trong 1 file pack.bin (ít file để dễ tải lên GitHub). Tải một lần, có báo phần trăm.
  var packBuf = null, packP = null;
  function loadPack(onProgress) {
    if (packP) return packP;
    var parts = meta.parts || ["pack.bin"], total = meta.size || 0, got = 0;
    var out = new Uint8Array(total), off = 0;
    function fetchPart(name) {
      return fetch(base + name, { cache: "force-cache" }).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        if (!r.body || !r.body.getReader) return r.arrayBuffer().then(function (b) { got += b.byteLength; return new Uint8Array(b); });
        var rd = r.body.getReader(), chunks = [];
        return (function pump() {
          return rd.read().then(function (x) {
            if (x.done) { var n = 0; chunks.forEach(function (c) { n += c.length; }); var u = new Uint8Array(n), p = 0; chunks.forEach(function (c) { u.set(c, p); p += c.length; }); return u; }
            chunks.push(x.value); got += x.value.length;
            if (onProgress && total) onProgress(Math.min(1, got / total));
            return pump();
          });
        })();
      });
    }
    // tải các phần lần lượt rồi ghép lại thành một khối
    packP = parts.reduce(function (pr, name) {
      return pr.then(function () {
        return fetchPart(name).then(function (u) {
          if (off + u.length > out.length) { var n = new Uint8Array(off + u.length); n.set(out.subarray(0, off)); out = n; }
          out.set(u, off); off += u.length;
        });
      });
    }, Promise.resolve()).then(function () { packBuf = out.buffer.slice(0, off); return packBuf; }, function (e) { packP = null; throw e; });
    return packP;
  }
  function getBin(ref) { return loadPack().then(function (buf) { return buf.slice(ref.o, ref.o + ref.l); }); }
  function tryCode(code) {
    return deriveKey(code).then(function (k) {
      return decrypt(hex(meta.check).buffer, k).then(function () { return k; }, function () { return null; });
    });
  }
  var urls = {}, pending = {};
  function imgUrl(o) {
    var k = o.o + ":" + o.l;
    if (urls[k]) return Promise.resolve(urls[k]);
    if (!pending[k]) pending[k] = getBin(o).then(decrypt).then(function (d) {
      urls[k] = URL.createObjectURL(new Blob([d], { type: o.t }));
      return urls[k];
    });
    return pending[k];
  }
  function slideUrls(i) {
    var s = deck.slides[i];
    if (!s) return Promise.resolve();
    return Promise.all([imgUrl(s.img)].concat(s.steps.map(function (st) { return imgUrl(st.img); })));
  }
  function preload(img) { return new Promise(function (res) { var im = new Image(); im.onload = im.onerror = function () { (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(res); }; im.src = img; }); }

  /* ---------- màn hình nhập mã ---------- */
  function lockScreen(msg) {
    root.className = "pv pv-lock";
    root.innerHTML =
      '<form class="pv-card pv-form" action="#" autocomplete="on" onsubmit="return false">' +
        '<input type="text" name="username" value="giaovien" autocomplete="username" readonly tabindex="-1" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none">' +
        '<span class="pv-pill">GIẢNG VIÊN</span>' +
        "<h1>TRÌNH CHIẾU BÀI GIẢNG</h1>" +
        '<p class="pv-sub">Dùng đúng mã cô vẫn vào Góc giảng viên. Nhập một lần, lần sau máy tự mở.</p>' +
        '<label class="pv-field"><span>Mã giảng viên</span><input name="code" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Mã Góc giảng viên" required></label>' +
        '<label class="pv-check"><input type="checkbox" name="remember" checked> Ghi nhớ trên máy này</label>' +
        (msg ? '<p class="pv-err" role="alert">' + esc(msg) + "</p>" : "") +
        '<button class="pv-btn" type="button">MỞ BÀI GIẢNG</button>' +
        '<a class="pv-link" href="' + esc(lessonUrl) + '">← Quay lại trang bài học</a>' +
      "</form>";
    // Không dùng <form submit>: một số khung xem (app, iframe sandbox) chặn submit.
    var f = root.querySelector(".pv-form");
    var input = f.querySelector("input[name=code]"), remember = f.querySelector("input[name=remember]");
    var btn = f.querySelector("button");
    try { input.focus(); } catch (e) {}
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    btn.addEventListener("click", submit);
    function submit() {
      var code = input.value;
      if (!code.trim()) { input.focus(); return; }
      if (btn.disabled) return;
      btn.disabled = true; btn.textContent = "ĐANG KIỂM TRA…";
      tryCode(code).then(function (k) {
        if (!k) {
          return isTeacher(code).then(function (ok) {
            if (ok) { store(KEY_STORE, code.trim()); store(OLD_STORE, null); waitScreen(); }
            else lockScreen("Mã chưa đúng. Cô kiểm tra lại giúp em nhé.");
          });
        }
        if (remember.checked) { store(KEY_STORE, code.trim()); store(OLD_STORE, null); }
        aesKey = k; openDeck();
      }).catch(function () { lockScreen("Trình duyệt không hỗ trợ giải mã. Hãy mở bằng Chrome, Edge hoặc Safari."); });
    }
  }

  function isTeacher(code) {
    var C = window.HA_CONFIG || {}, G = (C.contentGateUrl || "").trim();
    if (!G) return Promise.resolve(false);
    return fetch(G + (G.indexOf("?") < 0 ? "?" : "&") + "op=ping&gv=" + encodeURIComponent(String(code).trim()) + (window.HA_SHEET && window.HA_SHEET.device ? "&dev=" + encodeURIComponent(window.HA_SHEET.device()) : ""), { credentials: "omit" })
      .then(function (r) { return r.json(); }).then(function (d) { return !!(d && d.teacher); }).catch(function () { return false; });
  }
  function waitScreen() {
    root.className = "pv pv-lock";
    root.innerHTML =
      '<div class="pv-card">' +
        '<span class="pv-pill">GIẢNG VIÊN</span>' +
        "<h1>BÀI NÀY ĐANG CẬP NHẬT</h1>" +
        '<p class="pv-sub">Máy đã nhận đúng mã giảng viên của cô, không cần gõ lại. Bài này đang được khoá lại bằng mã mới, vài phút nữa sẽ tự mở.</p>' +
        '<button class="pv-btn" type="button">THỬ LẠI</button>' +
        '<a class="pv-link" href="' + esc(lessonUrl) + '">← Quay lại trang bài học</a>' +
      "</div>";
    root.querySelector("button").addEventListener("click", function () { location.reload(); });
    setTimeout(function () { location.reload(); }, 120000);
  }

  function fatal(title, msg) {
    root.className = "pv pv-lock";
    root.innerHTML = '<div class="pv-card"><span class="pv-pill">TRÌNH CHIẾU</span><h1>' + esc(title) + '</h1><p class="pv-sub">' + esc(msg) + '</p><a class="pv-btn" href="' + esc(lessonUrl) + '">VỀ TRANG BÀI HỌC</a></div>';
  }

  /* ---------- trình chiếu ---------- */
  var cur = 0, step = 0, anims = [], stage, slideEl, hud, counter, numBuf = "", numTimer, hideTimer, ended = false, busy = 0;

  // Giữ màn hình máy chiếu không tự tắt khi đang giảng
  var wake = null;
  function keepAwake() {
    if (!("wakeLock" in navigator) || wake) return;
    navigator.wakeLock.request("screen").then(function (w) { wake = w; w.addEventListener("release", function () { wake = null; }); }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && root.classList.contains("pv-show")) keepAwake(); });
  function openDeck() {
    keepAwake();
    root.className = "pv pv-loading";
    root.innerHTML = '<div class="pv-spin" role="status">Đang tải bài giảng… <b class="pv-pct">0%</b></div>';
    var pct = root.querySelector(".pv-pct");
    loadPack(function (f) { if (pct) pct.textContent = Math.round(f * 100) + "%"; }).then(function () {
      return getBin(meta.deck);
    }).then(decrypt).then(function (d) {
      deck = JSON.parse(new TextDecoder().decode(d));
      buildUI();
      var saved = (sstore(POS_STORE) || "").split(":");
      var si = Math.min(Math.max(parseInt(saved[0], 10) || 0, 0), deck.slides.length - 1);
      go(si, Math.min(parseInt(saved[1], 10) || 0, deck.slides[si].steps.length), false);
    }).catch(function () {
      lockScreen("Không mở được bài giảng (mạng chập chờn hoặc mã đã đổi). Cô thử lại hoặc nhập lại mã giảng viên nhé.");
    });
  }

  function buildUI() {
    root.className = "pv pv-show";
    root.innerHTML =
      '<div class="pv-stage" tabindex="-1" aria-live="polite"></div>' +
      '<div class="pv-curtain" hidden></div>' +
      '<div class="pv-hud" role="toolbar" aria-label="Điều khiển trình chiếu">' +
        '<a class="pv-ic" href="' + esc(lessonUrl) + '" title="Thoát trình chiếu" aria-label="Thoát">' + ico("x") + "</a>" +
        '<button class="pv-ic" data-act="prev" title="Lùi (←)" aria-label="Lùi">' + ico("l") + "</button>" +
        '<span class="pv-count"></span>' +
        '<button class="pv-ic" data-act="next" title="Tới (→)" aria-label="Tới">' + ico("r") + "</button>" +
        '<button class="pv-ic" data-act="black" title="Màn đen (B)" aria-label="Màn đen">' + ico("b") + "</button>" +
        '<button class="pv-ic" data-act="full" title="Toàn màn hình (F)" aria-label="Toàn màn hình">' + ico("f") + "</button>" +
        '<button class="pv-ic" data-act="help" title="Phím tắt (?)" aria-label="Phím tắt">?</button>' +
      "</div>" +
      '<div class="pv-help" hidden><div class="pv-card"><h2>PHÍM TẮT</h2><dl>' +
        "<dt>→ ↓ PageDown Space Enter</dt><dd>Hiện ý tiếp theo / slide sau</dd>" +
        "<dt>← ↑ PageUp</dt><dd>Lùi lại</dd>" +
        "<dt>F</dt><dd>Toàn màn hình</dd>" +
        "<dt>B hoặc .</dt><dd>Màn đen (bấm lại để tắt)</dd>" +
        "<dt>W hoặc ,</dt><dd>Màn trắng</dd>" +
        "<dt>Số + Enter</dt><dd>Nhảy tới slide số đó</dd>" +
        "<dt>Home / End</dt><dd>Slide đầu / cuối</dd>" +
      '</dl><button class="pv-btn" data-act="help">ĐÃ HIỂU</button></div></div>' +
      '<div class="pv-jump" hidden></div>';
    stage = root.querySelector(".pv-stage");
    hud = root.querySelector(".pv-hud");
    counter = root.querySelector(".pv-count");
    root.querySelectorAll("[data-act]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); act(b.dataset.act); });
    });
    stage.addEventListener("click", function () { next(); });
    stage.addEventListener("contextmenu", function (e) { e.preventDefault(); prev(); });
    var tx = null;
    stage.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 40) { e.preventDefault(); dx < 0 ? next() : prev(); }
    });
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousemove", showHud);
    window.addEventListener("resize", fit);
    document.addEventListener("fullscreenchange", fit);
    fit(); showHud();
  }

  function ico(n) {
    var p = { x: '<path d="M6 6l12 12M18 6L6 18"/>', l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>',
      b: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15h18"/>',
      f: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' }[n];
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>";
  }

  function fit() {
    if (!stage || !deck) return;
    var r = deck.ratio || 16 / 9, W = window.innerWidth, H = window.innerHeight;
    var w = Math.min(W, H * r), h = w / r;
    stage.style.width = w + "px"; stage.style.height = h + "px";
  }

  function showHud() {
    if (!hud) return;
    root.classList.add("pv-hud-on");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { root.classList.remove("pv-hud-on"); }, 2200);
  }

  function updateCount() {
    var s = deck.slides[cur];
    counter.textContent = (cur + 1) + " / " + deck.slides.length + (s.steps.length ? "  ·  ý " + step + "/" + s.steps.length : "");
    sstore(POS_STORE, cur + ":" + step);
  }

  function finishAnims() { anims.forEach(function (a) { try { a.finish(); } catch (e) {} }); anims = []; }

  function overlayEl(st, src) {
    var im = document.createElement("img");
    im.className = "pv-ov"; im.alt = ""; im.draggable = false; im.src = src;
    im.style.left = st.x * 100 + "%"; im.style.top = st.y * 100 + "%";
    im.style.width = st.w * 100 + "%"; im.style.height = st.h * 100 + "%";
    return im;
  }

  // Dựng slide i ở bước k (không hiệu ứng cho các bước đã có)
  function go(i, k, fade) {
    if (i < 0 || i >= deck.slides.length) return;
    finishAnims(); ended = false;
    var token = ++busy;
    var s = deck.slides[i];
    slideUrls(i).then(function (u) {
      return preload(u[0]).then(function () { return u; });
    }).then(function (u) {
      if (token !== busy) return;
      var el = document.createElement("div");
      el.className = "pv-slide";
      var img = document.createElement("img");
      img.className = "pv-base"; img.alt = "Slide " + (i + 1); img.draggable = false; img.src = u[0];
      el.appendChild(img);
      for (var j = 0; j < k; j++) el.appendChild(overlayEl(s.steps[j], u[j + 1]));
      var old = slideEl;
      stage.appendChild(el);
      slideEl = el; cur = i; step = k;
      if (old) {
        if (fade !== false) {
          el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }).finished.then(function () { old.remove(); }, function () { old.remove(); });
        } else old.remove();
      }
      updateCount();
      // tải trước 2 slide kế tiếp và slide trước
      slideUrls(i + 1).then(function () { return slideUrls(i + 2); }).then(function () { return slideUrls(i - 1); }).catch(function () {});
    }).catch(function () {
      if (token === busy) counter.textContent = "Lỗi tải slide " + (i + 1) + " – bấm lại để thử";
      pending = {};
    });
  }

  function next() {
    if (!deck) return;
    if (curtainOn()) { curtain(null); return; }
    if (anims.length) { finishAnims(); return; }
    var s = deck.slides[cur];
    if (step < s.steps.length) {
      var st = s.steps[step];
      step++;
      imgUrl(st.img).then(function (src) {
        var im = overlayEl(st, src);
        slideEl.appendChild(im);
        var dist = stage.clientHeight * (1 - st.y);
        var a = im.animate([{ transform: "translateY(" + dist + "px)" }, { transform: "translateY(0)" }],
          { duration: 500, easing: "cubic-bezier(.2,.7,.25,1)" });
        anims.push(a);
        a.finished.then(function () { anims = anims.filter(function (x) { return x !== a; }); }, function () {});
      });
      updateCount();
    } else if (cur < deck.slides.length - 1) {
      go(cur + 1, 0);
    } else if (!ended) {
      ended = true;
      curtain("end");
    }
  }

  function prev() {
    if (!deck) return;
    if (curtainOn()) { curtain(null); if (ended) { ended = false; return; } return; }
    finishAnims();
    if (step > 0) {
      var ovs = slideEl.querySelectorAll(".pv-ov");
      if (ovs.length) ovs[ovs.length - 1].remove();
      step--; updateCount();
    } else if (cur > 0) {
      go(cur - 1, deck.slides[cur - 1].steps.length);
    }
  }

  function curtainOn() { var c = root.querySelector(".pv-curtain"); return c && !c.hidden; }
  function curtain(kind) {
    var c = root.querySelector(".pv-curtain");
    if (!kind || (curtainOn() && c.dataset.kind === kind)) { c.hidden = true; c.dataset.kind = ""; return; }
    c.hidden = false; c.dataset.kind = kind;
    c.className = "pv-curtain pv-" + kind;
    c.innerHTML = kind === "end" ? "<p>Hết bài trình chiếu. Bấm ← để quay lại.</p>" : "";
  }

  function toggleFull() {
    var d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else { var e = d.documentElement; var f = e.requestFullscreen || e.webkitRequestFullscreen; if (f) f.call(e); }
  }

  function act(a) {
    if (a === "next") next();
    else if (a === "prev") prev();
    else if (a === "full") toggleFull();
    else if (a === "black") curtain("black");
    else if (a === "help") { var h = root.querySelector(".pv-help"); h.hidden = !h.hidden; }
  }

  function jumpShow() {
    var j = root.querySelector(".pv-jump");
    j.hidden = !numBuf; j.textContent = "Đi tới slide " + numBuf;
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    var help = root.querySelector(".pv-help");
    if (help && !help.hidden && (k === "Escape" || k === "?" || k === "Enter")) { help.hidden = true; e.preventDefault(); return; }
    if (/^[0-9]$/.test(k)) {
      numBuf = (numBuf + k).slice(-3); jumpShow();
      clearTimeout(numTimer); numTimer = setTimeout(function () { numBuf = ""; jumpShow(); }, 2500);
      e.preventDefault(); return;
    }
    if (k === "Enter" && numBuf) {
      var n = parseInt(numBuf, 10) - 1; numBuf = ""; jumpShow();
      if (n >= 0 && n < deck.slides.length) { curtain(null); go(n, 0); }
      e.preventDefault(); return;
    }
    switch (k) {
      case "ArrowRight": case "ArrowDown": case "PageDown": case " ": case "Enter": case "n": case "N":
        next(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "Backspace": case "p": case "P":
        prev(); break;
      case "Home": curtain(null); go(0, 0); break;
      case "End": curtain(null); go(deck.slides.length - 1, 0); break;
      case "f": case "F": case "F5": toggleFull(); break;
      case "b": case "B": case ".": curtain("black"); break;
      case "w": case "W": case ",": curtain("white"); break;
      case "?": case "h": case "H": act("help"); break;
      default: return;
    }
    e.preventDefault();
  }

  /* ---------- khởi động ---------- */
  if (!course || !id) { fatal("THIẾU THÔNG TIN BÀI", "Đường dẫn trình chiếu chưa có mã môn và mã bài."); return; }
  if (!window.crypto || !crypto.subtle) { fatal("TRÌNH DUYỆT CHƯA HỖ TRỢ", "Hãy mở bằng Chrome, Edge hoặc Safari bản mới (trang phải chạy qua https)."); return; }
  root.innerHTML = '<div class="pv-spin" role="status">Đang tải…</div>';
  fetch(base + "meta.json", { cache: "no-cache" }).then(function (r) {
    if (!r.ok) throw new Error("nf"); return r.json();
  }).then(function (m) {
    meta = m;
    var gv = store(KEY_STORE), old = store(OLD_STORE);
    if (!gv && !old) { lockScreen(); return; }
    // Thử mã Góc giảng viên trước; mã trình chiếu kiểu cũ chỉ dùng tạm khi bài chưa được khoá lại bằng mã mới.
    (gv ? tryCode(gv) : Promise.resolve(null)).then(function (k) {
      return k || (old && old !== gv ? tryCode(old) : null);
    }).then(function (k) {
      if (k) { aesKey = k; openDeck(); return; }
      // Mã trên máy là mã giảng viên đúng (máy chủ xác nhận) -> bài chỉ đang được khoá lại bằng mã mới: KHÔNG bắt gõ lại.
      return (gv ? isTeacher(gv) : Promise.resolve(false)).then(function (ok) {
        if (ok) waitScreen();
        else lockScreen("Bài này chưa mở được bằng mã đang lưu trên máy. Cô nhập mã giảng viên (mã vào Góc giảng viên) nhé.");
      });
    }).catch(function () { lockScreen("Trình duyệt không hỗ trợ giải mã. Hãy mở bằng Chrome, Edge hoặc Safari."); });
  }).catch(function () {
    fatal("BÀI NÀY CHƯA CÓ BẢN TRÌNH CHIẾU", "Hiện chỉ có slide PDF. Bản trình chiếu có hiệu ứng sẽ được thêm sau.");
  });
})();
