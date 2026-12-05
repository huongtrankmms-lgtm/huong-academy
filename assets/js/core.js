/* =========================================================
   HUONG ACADEMY – core.js
   Dùng chung cho mọi trang: header, footer, nhạc nền,
   tải nội dung JSON (đang tải / thành công / lỗi), toast,
   cửa sổ xem (modal), video YouTube, PDF/Google Drive.
   JavaScript thuần, không framework, không bước build.
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.HA_CONFIG || { features: {}, music: {} };
  var ROOT = document.documentElement.getAttribute("data-root") || "";
  var PAGE = document.documentElement.getAttribute("data-page") || "";

  /* ---------- tiện ích ---------- */
  function url(path) { return ROOT + path; }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  // **đậm** trong file JSON → <b>đậm</b> (mọi thứ khác đều được escape)
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function param(name) { return new URLSearchParams(location.search).get(name); }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("ha." + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("ha." + k, v); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ } }
  };
  var session = {
    get: function (k, d) { try { var v = sessionStorage.getItem("ha." + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { sessionStorage.setItem("ha." + k, v); } catch (e) {} }
  };

  function isExternal(u) { return /^https?:\/\//i.test(u || ""); }
  function resolve(u) { return isExternal(u) ? u : url(u); }

  /* ---------- biểu tượng ---------- */
  var I = {
    music: '<svg class="ico-music" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg>',
    external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
    game: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6l-.6 6A3 3 0 0 0 5 18c1 0 1.5-.5 2-1l1.4-1.4a2 2 0 0 1 1.4-.6h4.4a2 2 0 0 1 1.4.6L17 17c.5.5 1 1 2 1a3 3 0 0 0 3-3.4l-.7-6A4 4 0 0 0 17.3 5z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
    headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>'
  };

  /* ---------- header / footer ---------- */
  var NAV = [
    { id: "home", label: "Trang chủ", href: "index.html", sub: "Giới thiệu" },
    { id: "xu-huong", label: "Xu hướng", href: "xu-huong/index.html", sub: "Video, bài viết xu hướng mới nhất" },
    { id: "diem-danh", label: "Điểm danh", href: "diem-danh/index.html", sub: "Quét QR / nhập mã cuối buổi để mở bài" },
    { id: "courses", label: "Môn học", href: "courses/index.html", sub: "Giới thiệu và bài học của từng môn" },
    { id: "media", label: "Tài liệu", href: "media/index.html", sub: "Tài liệu của các bài đã mở" },
    { id: "bai-tap", label: "Bài tập & Thi", href: "bai-tap/index.html", sub: "Nhóm · cá nhân · giữa kỳ · cuối kỳ" },
    { id: "games", label: "Games", href: "games/index.html", sub: "Trắc nghiệm, Đúng/Sai" }
  ];
  // Mã giảng viên nhớ trên máy tối đa 30 ngày (quên bấm Thoát ở máy phòng học thì tự hết hạn)
  (function () {
    var at = Number(store.get("gvAt") || 0);
    if (store.get("gv") && (!at || Date.now() - at > 30 * 864e5)) {
      if (!at) store.set("gvAt", String(Date.now())); // máy đã đăng nhập từ trước: bắt đầu tính 30 ngày từ hôm nay
      else { try { localStorage.removeItem("ha.gv"); localStorage.removeItem("ha.pv"); localStorage.removeItem("ha.gvAt"); } catch (e) {} }
    }
  })();
  // Máy của giảng viên (đã nhập mã giảng viên) thấy thêm mục "Giảng viên"
  // Đang bấm SINH VIÊN (xem như sinh viên) thì ẩn mục này, để màn hình chiếu cho lớp không lộ Bảng điều khiển
  if (store.get("gv") && (store.get("asStudent") !== "1" || PAGE === "giao-vien")) NAV.push({ id: "giao-vien", label: "Bảng điều khiển", href: "giao-vien/index.html", sub: "Mở bài · trình chiếu · công cụ lớp học" });

  function renderHeader() {
    var host = document.getElementById("site-header");
    if (!host) return;
    var links = NAV.map(function (n) {
      return '<a href="' + url(n.href) + '"' + (PAGE === n.id ? ' aria-current="page"' : "") + ">" + n.label + "</a>";
    }).join("");
    var mlinks = NAV.map(function (n) {
      return '<a href="' + url(n.href) + '"' + (PAGE === n.id ? ' aria-current="page"' : "") + ">" + n.label + "<span>" + n.sub + "</span></a>";
    }).join("");
    host.className = "site-header";
    host.innerHTML =
      '<div class="container">' +
        '<a class="brand" href="' + url("index.html") + '" aria-label="HUONG ACADEMY – Trang chủ">' +
          '<span class="brand-mark"><img src="' + url("assets/img/logo-tile-96-v2.png") + '" alt="" width="36" height="36"></span>' +
          '<span class="brand-text"><b>HUONG ACADEMY</b><small>Personal LMS</small></span>' +
        "</a>" +
        '<nav class="nav" aria-label="Điều hướng chính">' + links + "</nav>" +
        // Nhạc nền chỉ có trong trang Games (theo ý giảng viên 03/12/2026)
        (PAGE === "games" ? '<button class="icon-btn music-btn" type="button" aria-pressed="false" aria-label="Bật nhạc nền" title="Bật nhạc nền">' +
          I.music + '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
        "</button>" : "") +
        roleSwitchHTML() +
        '<button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Mở menu">' + I.menu + "</button>" +
      "</div>";
    var mnav = document.createElement("nav");
    mnav.id = "mobile-nav";
    mnav.className = "mobile-nav";
    mnav.setAttribute("aria-label", "Menu");
    mnav.innerHTML = mlinks;
    host.after(mnav);

    var mb = $(".menu-btn", host);
    // bấm "Xu hướng" khi đang ở Trang chủ: chỉ cuộn xuống, nên tự đóng menu điện thoại
    mnav.addEventListener("click", function (e) { if (e.target.closest("a") && mnav.classList.contains("open")) mb.click(); });
    mb.addEventListener("click", function () {
      var open = mnav.classList.toggle("open");
      mb.setAttribute("aria-expanded", open ? "true" : "false");
      mb.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
      mb.innerHTML = open ? I.close : I.menu;
      document.body.classList.toggle("nav-lock", open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mnav.classList.contains("open")) mb.click();
    });
    if ($(".music-btn", host)) Music.bind($(".music-btn", host));
    H_bindRoleSwitch(host);
  }
  /* Máy đã nhập mã giảng viên: công tắc SINH VIÊN | GIẢNG VIÊN trên thanh đầu trang (như đổi ngôn ngữ).
     SINH VIÊN = thấy đúng như sinh viên (bài khóa hiện khóa). Máy sinh viên không thấy công tắc này. */
  function roleSwitchHTML() {
    if (!store.get("gv") || PAGE === "giao-vien" || PAGE === "present") return "";
    var stu = store.get("asStudent") === "1";
    return '<div class="role-switch" role="group" aria-label="Xem trang với vai">' +
      '<button type="button" data-role="sv" aria-pressed="' + stu + '" title="Xem đúng như sinh viên thấy">SINH VIÊN</button>' +
      '<button type="button" data-role="gv" aria-pressed="' + !stu + '" title="Quyền giảng viên: thấy mọi bài">GIẢNG VIÊN</button></div>';
  }
  function H_bindRoleSwitch(host) {
    $all(".role-switch button", host).forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.getAttribute("aria-pressed") === "true") return;
        try { if (b.getAttribute("data-role") === "sv") localStorage.setItem("ha.asStudent", "1"); else localStorage.removeItem("ha.asStudent"); } catch (e) {}
        if (window.HA_SHEET && window.HA_SHEET.clearCache) window.HA_SHEET.clearCache();
        location.reload();
      });
    });
  }

  function renderFooter() {
    var host = document.getElementById("site-footer");
    if (!host) return;
    host.className = "site-footer";
    getCourses().then(function (list) {
      var el = document.getElementById("footer-courses");
      if (el) el.innerHTML = list.slice(0, 6).map(function (c) { return '<a href="' + url("courses/course.html?id=" + encodeURIComponent(c.id)) + '">' + esc(c.title) + "</a>"; }).join("");
    }).catch(function () {});
    host.innerHTML =
      '<div class="container">' +
        '<div class="footer-grid">' +
          "<div><h4>HUONG ACADEMY</h4><p>One platform. All your classrooms. Bài học, tài liệu, game kiến thức, bài tập và điểm danh, dùng tốt trên điện thoại.</p></div>" +
          '<div><h4>Lớp học</h4><span id="footer-courses"></span><a href="' + url("courses/index.html") + '">Tất cả môn học →</a></div>' +
          "<div><h4>Công cụ</h4>" +
            '<a href="' + url("bai-tap/index.html") + '">Bài tập & Thi</a>' +
            '<a href="' + url("diem-danh/index.html") + '">Điểm danh</a>' +
            '<a href="' + url("media/index.html") + '">Tài liệu</a>' +
            '<a href="' + url("games/index.html") + '">Games</a>' +
          "</div>" +
        "</div>" +
        '<div class="copy"><span>© ' + new Date().getFullYear() + " HUONG ACADEMY</span></div>" +
      "</div>";
  }

  /* ---------- nhạc nền: mặc định tắt, không tự phát ---------- */
  var Music = (function () {
    var audio = null, btn = null, waiting = false, wantResume = false;
    function ensure() {
      if (audio) return audio;
      audio = new Audio();
      audio.src = url((CFG.music && CFG.music.src) || "assets/audio/bg-music.mp3");
      audio.loop = true;
      audio.preload = "none";
      audio.volume = (CFG.music && CFG.music.volume) || 0.35;
      audio.addEventListener("playing", function () { setUI(true); });
      audio.addEventListener("pause", function () { setUI(false); });
      audio.addEventListener("waiting", function () { if (btn) btn.setAttribute("aria-busy", "true"); });
      audio.addEventListener("canplay", function () { if (btn) btn.removeAttribute("aria-busy"); });
      audio.addEventListener("error", function () {
        setUI(false);
        toast("Không tải được file nhạc nền. Kiểm tra mạng rồi thử lại.", "err");
      });
      var t = parseFloat(session.get("musicTime", "0"));
      if (t > 0) audio.addEventListener("loadedmetadata", function () { try { audio.currentTime = t % (audio.duration || 1); } catch (e) {} }, { once: true });
      window.addEventListener("pagehide", function () { if (audio && !audio.paused) session.set("musicTime", String(audio.currentTime)); });
      return audio;
    }
    function setUI(playing) {
      if (!btn) return;
      btn.classList.toggle("is-playing", playing);
      btn.classList.toggle("is-waiting", !playing && waiting);
      btn.setAttribute("aria-pressed", playing ? "true" : "false");
      var label = playing ? "Tắt nhạc nền" : (waiting ? "Nhạc nền đang chờ: chạm bất kỳ đâu để tiếp tục" : "Bật nhạc nền");
      btn.setAttribute("aria-label", label);
      btn.title = label;
    }
    function play(fromUser) {
      var a = ensure();
      waiting = false;
      var p = a.play();
      if (p && p.catch) p.catch(function () {
        setUI(false);
        if (fromUser) toast("Trình duyệt chưa cho phát nhạc. Bấm lại nút nhạc để thử lần nữa.", "err");
      });
      store.set("music", "on");
    }
    function stop() {
      waiting = false;
      if (audio) { session.set("musicTime", String(audio.currentTime)); audio.pause(); }
      store.set("music", "off");
      setUI(false);
    }
    function bind(b) {
      btn = b;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (audio && !audio.paused) stop(); else play(true);
      });
      // Đã bật ở trang trước: KHÔNG tự phát; chỉ tiếp tục sau lần chạm/bấm đầu tiên của người dùng.
      if (store.get("music", "off") === "on") {
        waiting = true; wantResume = true; setUI(false);
        var resume = function (e) {
          if (!wantResume) return;
          wantResume = false;
          document.removeEventListener("pointerdown", resume, true);
          document.removeEventListener("keydown", resume, true);
          if (e && btn.contains(e.target)) return; // nút nhạc tự xử lý
          if (store.get("music", "off") === "on") play(false);
        };
        document.addEventListener("pointerdown", resume, true);
        document.addEventListener("keydown", resume, true);
      }
    }
    // Tạm dừng nhạc khi xem video (không đổi lựa chọn đã lưu)
    function pauseForMedia() { if (audio && !audio.paused) { audio.pause(); } wantResume = false; waiting = false; setUI(false); }
    return { bind: bind, play: play, stop: stop, pauseForMedia: pauseForMedia };
  })();

  /* ---------- tải JSON: đang tải / thành công / lỗi ---------- */
  // Nội dung môn/bài/media: ưu tiên Google Sheet của giảng viên (assets/js/sheet.js), lỗi thì dùng file JSON
  function loadJSON(path, timeoutMs) {
    if (window.HA_SHEET && window.HA_SHEET.handles(path)) {
      return window.HA_SHEET.get(path).then(function (d) { return d || loadFile(path, timeoutMs); }, function () { return loadFile(path, timeoutMs); });
    }
    return loadFile(path, timeoutMs);
  }
  function loadFile(path, timeoutMs) {
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs || 12000);
    return fetch(resolve(path), { cache: "no-cache", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status === 404 ? "Không tìm thấy file nội dung (" + path + ")." : "Máy chủ trả lỗi " + r.status + ".");
        return r.text();
      })
      .then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error("File nội dung bị sai định dạng JSON (" + path + "). Kiểm tra dấu phẩy và dấu ngoặc kép."); }
      })
      .catch(function (e) {
        if (e.name === "AbortError") throw new Error("Mạng chậm, quá thời gian chờ tải nội dung.");
        if (e instanceof TypeError) throw new Error("Không kết nối được. Kiểm tra mạng rồi thử lại.");
        throw e;
      })
      .finally(function () { clearTimeout(timer); });
  }

  // Danh sách môn học (dùng chung, chỉ tải một lần). Thêm/bớt môn trong content/courses.json
  var coursesPromise = null;
  function getCourses(fresh) {
    if (fresh) coursesPromise = null;
    if (!coursesPromise) {
      coursesPromise = loadJSON("content/courses.json").then(function (d) {
        return (d.courses || []).filter(function (c) { return c && /^[a-z0-9-]+$/.test(c.id || ""); });
      });
      coursesPromise.catch(function () { coursesPromise = null; });
    }
    return coursesPromise;
  }
  function findCourse(id) {
    return getCourses().then(function (list) {
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    });
  }

  // Thẻ môn học dùng chung (Trang chủ, trang Môn học)
  function courseCard(c, i) {
    var meta = [];
    if (c.lessons) meta.push(esc(c.lessons) + " bài");
    if (c.weeks) meta.push(esc(c.weeks) + " tuần");
    return '<a class="card course-card tilt reveal" style="transition-delay:' + ((i || 0) % 3 * 80) + 'ms" href="' + url("courses/course.html?id=" + encodeURIComponent(c.id)) + '">' +
      '<div class="cover">' + (c.sample ? '<span class="tag tag-sample">Nội dung mẫu</span>' : "") +
      (c.cover ? '<img loading="lazy" src="' + esc(resolve(c.cover)) + '" alt="" onerror="this.remove()">' : "") + "</div>" +
      '<div class="body">' + (c.code ? '<span class="code">' + esc(c.code) + "</span>" : "") + "<h3>" + esc(c.title) + "</h3><p>" + esc(c.short || "") + "</p>" +
      '<div class="meta">' + meta.map(function (m) { return "<span>" + m + "</span>"; }).join("") + "</div>" +
      '<span class="arrow">Vào lớp ' + I.arrow + "</span></div></a>";
  }

  function showLoading(el, text) {
    el.setAttribute("aria-busy", "true");
    el.innerHTML = '<div class="state" role="status"><div class="spinner"></div><p>' + esc(text || "Đang tải nội dung…") + "</p></div>";
  }
  function showError(el, message, onRetry) {
    el.removeAttribute("aria-busy");
    el.innerHTML = '<div class="state error" role="alert"><h3>Chưa tải được nội dung</h3><p>' + esc(message) + "</p>" +
      (onRetry ? '<button class="btn btn-ghost btn-sm" type="button">' + I.reset + "Thử lại</button>" : "") + "</div>";
    if (onRetry) $("button", el).addEventListener("click", onRetry);
  }
  function done(el) { el.removeAttribute("aria-busy"); }

  /* ---------- toast ---------- */
  function toast(msg, kind) {
    var wrap = $(".toast-wrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.className = "toast-wrap"; wrap.setAttribute("aria-live", "polite"); document.body.appendChild(wrap); }
    var t = document.createElement("div");
    t.className = "toast " + (kind || "");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () { t.style.transition = "opacity .3s"; t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 320); }, 3600);
  }

  /* ---------- modal ---------- */
  var lastFocus = null;
  function modal(title, bodyHTML, actionsHTML) {
    var m = $("#ha-modal");
    if (!m) {
      m = document.createElement("div");
      m.id = "ha-modal"; m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
      m.innerHTML = '<div class="modal-box"><div class="modal-head"><h3></h3><span class="m-actions btn-row"></span><button class="icon-btn m-close" type="button" aria-label="Đóng">' + I.close + '</button></div><div class="modal-body"></div></div>';
      document.body.appendChild(m);
      m.addEventListener("click", function (e) { if (e.target === m) closeModal(); });
      $(".m-close", m).addEventListener("click", closeModal);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && m.classList.contains("open")) closeModal(); });
    }
    lastFocus = document.activeElement;
    $("h3", m).textContent = title;
    $(".m-actions", m).innerHTML = actionsHTML || "";
    $(".modal-body", m).innerHTML = bodyHTML;
    m.classList.add("open");
    document.body.style.overflow = "hidden";
    $(".m-close", m).focus();
    return m;
  }
  function closeModal() {
    var m = $("#ha-modal");
    if (!m) return;
    m.classList.remove("open");
    $(".modal-box", m).classList.remove("trend-modal");
    $(".modal-body", m).innerHTML = ""; // dừng video/audio đang phát
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- YouTube (tải nhẹ: chỉ nhúng khi bấm phát) ---------- */
  function youtubeId(v) {
    if (!v) return null;
    v = String(v).trim();
    if (/^[\w-]{11}$/.test(v)) return v;
    var m = v.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  function videoHTML(v) {
    var id = youtubeId(v.youtube || v.url);
    if (!id) {
      return '<div class="inline-error" role="alert">' + I.alert + "<span>Link video “" + esc(v.title || "") + "” không đúng định dạng YouTube. Giảng viên kiểm tra lại link trong file nội dung.</span></div>";
    }
    return '<div class="video" data-yt="' + id + '" data-title="' + esc(v.title || "") + '"' + (v.vi ? ' data-vi="1"' : "") + '>' +
      (v.sample ? '<span class="tag tag-sample video-sample">Nội dung mẫu</span>' : "") +
      '<button class="video-facade" type="button" aria-label="Phát video: ' + esc(v.title || "") + '">' +
        '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg">' +
        '<span class="play">' + I.play + "</span>" +
        '<span class="v-title">' + esc(v.title || "") + "</span>" +
      "</button></div>" +
      '<div class="video-meta"><span>' + esc(v.duration ? "Thời lượng " + v.duration : (v.source || "YouTube")) + "</span>" +
      '<a href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener">Mở trên YouTube ↗</a></div>';
  }
  function bindVideos(root) {
    $all(".video[data-yt]", root).forEach(function (box) {
      var btn = $(".video-facade", box);
      if (!btn || btn.dataset.bound) return;
      btn.dataset.bound = "1";
      var img = $("img", btn);
      img.addEventListener("error", function () {
        img.remove();
        var n = document.createElement("span"); n.className = "v-note"; n.textContent = "Không tải được ảnh xem trước. Bấm để thử phát video.";
        btn.appendChild(n);
      });
      btn.addEventListener("click", function () {
        Music.pauseForMedia();
        var id = box.getAttribute("data-yt");
        var f = document.createElement("iframe");
        var vi = box.getAttribute("data-vi") === "1";
        // video XU HƯỚNG: bật phụ đề, ưu tiên tiếng Việt; nếu video chỉ có phụ đề tiếng Anh thì nhờ YouTube tự dịch sang tiếng Việt
        f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1&modestbranding=1" +
          (vi ? "&cc_load_policy=0&iv_load_policy=3&fs=0&enablejsapi=1&origin=" + encodeURIComponent(location.origin) : "");
        f.title = box.getAttribute("data-title") || "Video YouTube";
        f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
        f.allowFullscreen = true;
        f.referrerPolicy = "strict-origin-when-cross-origin";
        box.innerHTML = "";
        box.appendChild(f);
        if (vi) viCaptions(f, box);
      });
    });
  }

  // Gửi lệnh cho trình phát YouTube: phụ đề tiếng Việt (tự dịch). Gửi vài lần vì trình phát cần thời gian khởi động.
  // Video XU HƯỚNG: tắt phụ đề YouTube, tự hiện phụ đề tiếng Việt, nút PHÓNG TO (phóng cả video + phụ đề).
  function viCaptions(f, box) {
    var wrap = document.createElement("div");
    wrap.className = "vfs";
    box.parentNode.insertBefore(wrap, box);
    wrap.appendChild(box);
    var bar = document.createElement("div");
    bar.className = "vsub"; bar.innerHTML = '<span class="vsub-t"></span>';
    wrap.appendChild(bar);
    var tools = document.createElement("div");
    tools.className = "vfs-tools";
    tools.innerHTML = '<button type="button" class="btn btn-primary btn-sm vfs-btn">⛶ Phóng to</button>';
    wrap.appendChild(tools);
    var fsBtn = tools.firstChild;
    function isFs() { return (document.fullscreenElement || document.webkitFullscreenElement) === wrap || wrap.classList.contains("vfs-on"); }
    function syncBtn() { fsBtn.textContent = isFs() ? "✕ Thu nhỏ" : "⛶ Phóng to"; wrap.classList.toggle("is-fs", isFs()); }
    fsBtn.addEventListener("click", function () {
      if (isFs()) {
        if (wrap.classList.contains("vfs-on")) wrap.classList.remove("vfs-on");
        else if (document.exitFullscreen) document.exitFullscreen(); else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        var rq = wrap.requestFullscreen || wrap.webkitRequestFullscreen;
        if (rq) { try { var pr = rq.call(wrap); if (pr && pr.catch) pr.catch(function () { wrap.classList.add("vfs-on"); syncBtn(); }); } catch (e) { wrap.classList.add("vfs-on"); } }
        else wrap.classList.add("vfs-on"); /* iPhone: phóng to bằng cách phủ kín màn hình */
        setTimeout(function () { if (!isFs()) { wrap.classList.add("vfs-on"); syncBtn(); } }, 700); /* trình duyệt không cho toàn màn hình: phủ kín trang */
      }
      setTimeout(syncBtn, 50);
    });
    document.addEventListener("fullscreenchange", syncBtn);
    document.addEventListener("webkitfullscreenchange", syncBtn);

    var st = { rate: 1, cues: null };
    var n = 0, cmd = function (func, args) {
      try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: args || [] }), "*"); } catch (e) {}
    };
    var t = setInterval(function () {
      if (!f.isConnected || ++n > 600) { clearInterval(t); return; } /* lặp suốt lúc xem: quảng cáo xong YouTube bật lại phụ đề/tốc độ */
      try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); } catch (e) {}
      cmd("unloadModule", ["captions"]); /* tắt phụ đề tự động của YouTube */
      if (st.rate !== 1) cmd("setPlaybackRate", [st.rate]); /* tốc độ chậm riêng cho từng video (trong file phụ đề) */
    }, 2000);
    viSubs(f, bar, st);
  }

  // Phụ đề tiếng Việt tự làm: assets/subs/<mã video>.json = {"rate":0.75,"cues":[[giây bắt đầu, giây kết thúc, "câu"], ...]}
  // (rate không bắt buộc). Hiện 1 câu mỗi lần, nền tối. Không có file thì không hiện gì.
  function viSubs(f, bar, st) {
    var m = /embed\/([\w-]{11})/.exec(f.src); if (!m) return;
    fetch(url("assets/subs/" + m[1] + ".json")).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      var cues = data && (data.cues || data);
      if (data && data.rate) st.rate = +data.rate || 1;
      if (!cues || !cues.length || !f.isConnected) return;
      bar.classList.add("has");
      var txt = bar.firstChild, cur = 0, at = 0, state = -1, rate = 1, ad = false, shown = null;
      function onMsg(e) {
        if (e.source !== f.contentWindow) return;
        var d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (x) { return; }
        var i = d && d.info; if (!i || typeof i !== "object") return;
        if (typeof i.currentTime === "number") { cur = i.currentTime; at = Date.now(); }
        if (typeof i.playerState === "number") { state = i.playerState; at = Date.now(); }
        if (typeof i.playbackRate === "number") rate = i.playbackRate;
        if (i.videoData && i.videoData.video_id) ad = i.videoData.video_id !== m[1];
      }
      window.addEventListener("message", onMsg);
      var tick = setInterval(function () {
        if (!f.isConnected) { clearInterval(tick); window.removeEventListener("message", onMsg); return; }
        var now = state === 1 ? cur + (Date.now() - at) / 1000 * rate : cur, s = "";
        if (!ad && at && state >= 1 && state <= 3) for /* quảng cáo: YouTube không báo giờ, nên không hiện phụ đề */ (var k = 0; k < cues.length; k++) { if (now >= cues[k][0] && now < cues[k][1]) { s = cues[k][2]; break; } }
        if (s !== shown) { shown = s; txt.textContent = s; bar.classList.toggle("on", !!s); }
      }, 200);
    }).catch(function () {});
  }

  /* ---------- PDF: file trong repo hoặc Google Drive ---------- */
  function driveId(u) {
    var m = String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/) ||
            String(u || "").match(/docs\.google\.com\/(?:presentation|document|spreadsheets)\/d\/([\w-]{20,})/);
    return m ? m[1] : null;
  }
  function isDrive(u) { return /(?:drive|docs)\.google\.com/.test(u || ""); }
  function checkExists(u) {
    if (isExternal(u)) return Promise.resolve(true);
    return fetch(resolve(u), { method: "HEAD", cache: "no-cache" }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }
  function openPDF(item) {
    var u = item.url || "";
    var title = item.title || "Tài liệu";
    if (isDrive(u) && window.HA_SHEET && window.HA_SHEET.gate && !/presentation|document|spreadsheets/.test(u) && driveId(u)) {
      // File PDF riêng tư: lấy qua Cổng nội dung (chỉ được khi bài đã mở với máy này)
      // Hộp chờ có % đã tải (file lớn qua mạng trường có thể mất cả phút)
      var wait = modal(title, '<div class="state" role="status"><h3>Đang tải tài liệu…</h3><p class="dl-pct" style="margin:0">Chuẩn bị…</p>' +
        '<div class="dl-bar"><i></i></div><p class="muted" style="margin:10px 0 0;font-size:.86rem">File lớn có thể mất 30–60 giây. Đừng tắt trang.</p></div>');
      var pct = $(".dl-pct", wait), bar = $(".dl-bar i", wait);
      window.HA_SHEET.fetchGate("file", "&id=" + encodeURIComponent(driveId(u)), 0, { timeout: 90000, progress: function (got, total) {
        var mb = (got / 1048576).toFixed(1);
        if (total) { var p = Math.min(99, Math.round(got * 100 / total)); pct.textContent = p + "% · " + mb + " MB"; bar.style.width = p + "%"; }
        else { pct.textContent = "Đã tải " + mb + " MB"; bar.style.width = Math.min(95, got / 120000) + "%"; }
      } }).then(function (d) {
        closeModal();
        var bin = atob(d.b64), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var blob = new Blob([arr], { type: d.mime || "application/pdf" }), href = URL.createObjectURL(blob);
        var fname = d.name || (title + ".pdf");
        var dl = '<a class="btn btn-lime btn-sm" href="' + href + '" download="' + esc(fname) + '">' + I.download + "Tải về</a>";
        if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 720) {
          modal(title, '<p style="margin:0 0 6px">Tài liệu đã sẵn sàng. Bấm <b>Tải về</b> để lưu vào máy và mở bằng trình đọc PDF.</p>', dl);
        } else {
          modal(title, '<iframe class="pdf-frame" src="' + href + '" title="' + esc(title) + '"></iframe>', dl);
        }
      }).catch(function (e) {
        closeModal();
        toast(/chưa mở/i.test(e && e.message) ? "Bài này chưa mở. Nhập mã PIN giảng viên đưa trên lớp nhé." : "Không tải được tài liệu. Kiểm tra mạng rồi thử lại.", "err");
      });
      return;
    }
    if (isDrive(u)) {
      var id = driveId(u);
      if (!id) { toast("Link Google Drive của “" + title + "” không đúng định dạng.", "err"); return; }
      var isSlides = /presentation/.test(u), isDoc = /document/.test(u), isSheet = /spreadsheets/.test(u);
      var base = isSlides ? "https://docs.google.com/presentation/d/" : isDoc ? "https://docs.google.com/document/d/" : isSheet ? "https://docs.google.com/spreadsheets/d/" : "https://drive.google.com/file/d/";
      var preview = base + id + "/preview";
      var view = isSlides || isDoc || isSheet ? base + id + "/edit?usp=sharing" : base + id + "/view";
      modal(title,
        '<iframe class="pdf-frame" src="' + preview + '" title="' + esc(title) + '" allow="autoplay"></iframe>' +
        '<p class="muted" style="margin:12px 0 0;font-size:.86rem">Nếu khung trên báo lỗi hoặc yêu cầu quyền truy cập: file chưa được chia sẻ “Bất kỳ ai có đường liên kết đều xem được”. Hãy báo giảng viên.</p>',
        '<a class="btn btn-ghost btn-sm" href="' + view + '" target="_blank" rel="noopener">' + I.external + "Mở tab mới</a>");
      return;
    }
    // file PDF trong repo: kiểm tra tồn tại trước để báo lỗi thân thiện
    toast("Đang mở tài liệu…");
    checkExists(u).then(function (ok) {
      if (!ok) { toast("Không tìm thấy file “" + title + "”. Link có thể đã hỏng, hãy báo giảng viên.", "err"); return; }
      var full = resolve(u);
      if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 720) {
        // điện thoại: mở trực tiếp để trình đọc PDF của máy hiển thị đủ trang
        var w = window.open(full, "_blank", "noopener");
        if (!w) location.href = full;
        return;
      }
      modal(title,
        '<iframe class="pdf-frame" src="' + full + '" title="' + esc(title) + '"></iframe>',
        '<a class="btn btn-ghost btn-sm" href="' + full + '" download>' + I.download + 'Tải về</a><a class="btn btn-ghost btn-sm" href="' + full + '" target="_blank" rel="noopener">' + I.external + "Tab mới</a>");
    });
  }
  function openImage(src, title) {
    var full = resolve(src);
    var m = modal(title || "Hình ảnh", '<img src="' + esc(full) + '" alt="' + esc(title || "") + '">',
      '<a class="btn btn-ghost btn-sm" href="' + esc(full) + '" download>' + I.download + "Tải về</a>");
    var img = $(".modal-body img", m);
    img.addEventListener("error", function () {
      $(".modal-body", m).innerHTML = '<div class="state error"><h3>Không tải được hình</h3><p>File hình có thể đã bị đổi tên hoặc xóa. Hãy báo giảng viên.</p></div>';
    });
  }

  /* ---------- hiệu ứng xuất hiện nhẹ ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  function reveal(root) {
    $all(".reveal:not(.in)", root).forEach(function (el) { if (io) io.observe(el); else el.classList.add("in"); });
  }

  /* ---------- hiệu ứng nghiêng 3D (chỉ máy tính có chuột) ---------- */
  function bindTilt() {
    var mm = window.matchMedia;
    if (!mm || !mm("(hover: hover) and (pointer: fine)").matches || mm("(prefers-reduced-motion: reduce)").matches) return;
    var cur = null;
    function reset() { if (cur) { cur.style.transform = ""; cur.classList.remove("tilting"); cur = null; } }
    document.addEventListener("pointermove", function (e) {
      var el = e.target && e.target.closest ? e.target.closest(".tilt") : null;
      if (cur && cur !== el) reset();
      if (!el || (el.classList.contains("reveal") && !el.classList.contains("in"))) return;
      cur = el;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      var max = el.classList.contains("tilt-soft") ? 3 : 7;
      el.classList.add("tilting");
      el.style.transform = "perspective(1000px) rotateX(" + (-y * max).toFixed(2) + "deg) rotateY(" + (x * max).toFixed(2) + "deg) translateY(-4px)";
      el.style.setProperty("--mx", ((x + 0.5) * 100).toFixed(1) + "%");
      el.style.setProperty("--my", ((y + 0.5) * 100).toFixed(1) + "%");
    }, { passive: true });
    document.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
  }

  /* ---------- khởi động ---------- */
  /* Cổng nội dung không trả lời: báo cho sinh viên biết thay vì để mọi bài trông như "Chưa mở" */
  function gateBanner() {
    var S = window.HA_SHEET;
    if (!S || !S.gate || PAGE === "present") return;
    S.load().then(function (d) {
      if (d || $(".gate-down")) return;
      var b = document.createElement("div");
      b.className = "gate-down"; b.setAttribute("role", "alert");
      b.innerHTML = '<div class="container"><span>⚠️ Chưa kết nối được máy chủ bài học, nên các bài có thể hiện "Chưa mở". Kiểm tra mạng rồi thử lại.</span>' +
        '<button class="btn btn-ghost btn-sm" type="button">Thử lại</button></div>';
      var host = document.getElementById("site-header");
      if (host && host.parentNode) host.parentNode.insertBefore(b, host.nextSibling); else document.body.prepend(b);
      $("button", b).addEventListener("click", function () { S.clearCache(); location.reload(); });
    }).catch(function () {});
  }

  function boot() {
    bindTilt();
    renderHeader();
    renderFooter();
    gateBanner();
    reveal(document);
    bindVideos(document);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.HA = {
    config: CFG, url: url, resolve: resolve, esc: esc, rich: rich, $: $, $all: $all, param: param, store: store,
    icons: I, loadJSON: loadJSON, getCourses: getCourses, findCourse: findCourse, courseCard: courseCard, showLoading: showLoading, showError: showError, done: done,
    toast: toast, modal: modal, closeModal: closeModal, videoHTML: videoHTML, bindVideos: bindVideos,
    youtubeId: youtubeId, openPDF: openPDF, openImage: openImage, isDrive: isDrive, driveId: driveId, reveal: reveal, music: Music
  };
})();
