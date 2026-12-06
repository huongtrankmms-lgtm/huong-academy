/* =========================================================
   HUONG ACADEMY – Đọc nội dung từ Google Sheet của giảng viên
   Giảng viên sửa Google Sheet (tab MON_HOC, BAI_HOC, TAI_LIEU)
   → website tự cập nhật, không cần tải lại file lên GitHub.
   Mã file đặt ở config.js: contentSheetId.
   Nếu không đọc được Sheet (mất mạng, file chưa chia sẻ…)
   website tự dùng lại các file content/*.json như cũ.
   ========================================================= */
(function () {
  "use strict";
  var CFG = window.HA_CONFIG || {};
  var SHEET_ID = (CFG.contentSheetId || "").trim();
  // Cổng nội dung (Apps Script của giảng viên): khi có, web KHÔNG đọc Sheet trực tiếp nữa.
  // Cổng chỉ trả bài đã mở (mo_cho_sv = Có); bài chưa mở chỉ còn tên bài. Sheet để riêng tư.
  var GATE = (CFG.contentGateUrl || "").trim();
  var teacherInfo = null; // chỉ có khi cổng xác nhận mã giảng viên
  var TABS = ["MON_HOC", "BAI_HOC", "TAI_LIEU"];
  var CACHE_KEY = "ha.sheetCache";
  var CACHE_MS = 60 * 1000; // trong 1 phút dùng lại bản đã tải để chuyển trang nhanh
  // Bấm nút QUAY LẠI của trình duyệt: hiện ngay bản đã tải trong 10 phút (không chờ cổng 2–5 giây),
  // tắt hiệu ứng hiện dần để trang về tức thì. Tải trang bình thường vẫn lấy bản mới sau 1 phút.
  var BACK = (function () { try { var n = performance.getEntriesByType("navigation")[0]; return !!n && n.type === "back_forward"; } catch (e) { return false; } })();
  var CACHE_BACK_MS = 10 * 60 * 1000;
  if (BACK) { try { document.documentElement.classList.add("ha-back"); } catch (e) {} }

  /* ---------- đọc CSV (chuẩn RFC 4180: ô có dấu phẩy, xuống dòng, ngoặc kép) ---------- */
  function parseCSV(text) {
    var rows = [], row = [], cell = "", q = false, i, ch;
    text = String(text || "").replace(/^﻿/, "");
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function toObjects(rows) {
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, i) { if (h) o[h] = String(r[i] == null ? "" : r[i]).trim(); });
      return o;
    }).filter(function (o) {
      var anyVal = Object.keys(o).some(function (k) { return o[k] !== ""; });
      var hidden = /^(không|khong|ẩn|an|no|0|false)$/i.test(o.hien || "");
      return anyVal && !hidden;
    });
  }
  function lines(s) { return String(s || "").split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function slug(s) { return String(s || "").trim().toLowerCase(); }

  function fetchTab(name) {
    var url = "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(SHEET_ID) +
      "/gviz/tq?tqx=out:csv&headers=1&sheet=" + encodeURIComponent(name) + "&_=" + Math.floor(Date.now() / CACHE_MS);
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, credentials: "omit" })
      .then(function (r) {
        if (!r.ok) throw new Error("sheet " + r.status);
        return r.text();
      })
      .then(function (t) {
        // file chưa chia sẻ công khai: Google trả về trang HTML đăng nhập thay vì CSV
        if (/^\s*</.test(t)) throw new Error("sheet not public");
        return toObjects(parseCSV(t));
      })
      .finally(function () { clearTimeout(timer); });
  }

  /* ---------- đọc từ Cổng nội dung (JSON) ---------- */
  /* Mỗi máy có một mã thiết bị ngẫu nhiên; "vé" mở bài (do cổng ký) lưu trong máy này */
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function device() {
    var d = ls("ha.dev");
    if (!d || d.length < 16) {
      var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      d = Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      ls("ha.dev", d);
    }
    return d;
  }
  // Link XEM THỬ: mã nằm trong sessionStorage của thẻ này (xem config.js); cổng chỉ cho xem.
  function xemCode() { try { return sessionStorage.getItem("ha.xem") || ""; } catch (e) { return ""; } }
  function passes() { try { return JSON.parse(ls("ha.passes") || "{}") || {}; } catch (e) { return {}; } }
  // Máy giảng viên bấm "Xem như sinh viên": gửi lên như một máy sinh viên mới (không mã giảng viên, không vé)
  // để cô thấy đúng màn hình sinh viên. Góc giảng viên và Trình chiếu luôn dùng quyền giảng viên.
  var PAGE_ID = document.documentElement.getAttribute("data-page") || "";
  // màn chiếu game (live.html, thu-live.html) luôn là máy giảng viên: không theo nút "xem như sinh viên"
  function asStudent() { return !window.HA_FORCE_GV && PAGE_ID !== "giao-vien" && PAGE_ID !== "present" && !!ls("ha.gv") && ls("ha.asStudent") === "1"; }
  function whoPasses() { return asStudent() ? {} : passes(); }
  function who() {
    var q = "&dev=" + encodeURIComponent(device());
    var p = whoPasses(), list = Object.keys(p).map(function (k) { return p[k]; });
    if (list.length) q += "&p=" + encodeURIComponent(list.join(","));
    var gv = asStudent() ? "" : ls("ha.gv"); if (gv) q += "&gv=" + encodeURIComponent(gv);
    var xem = xemCode(); if (xem && !gv) q += "&xem=" + encodeURIComponent(xem);
    return q;
  }
  // bộ nhớ đệm gắn với vé + mã giảng viên: nhận vé mới là tải lại
  function cacheId() { return GATE ? GATE + "|" + Object.keys(whoPasses()).sort().join(",") + "|" + (ls("ha.gv") && !asStudent() ? "gv" : "") + (xemCode() ? "|xem" : "") : SHEET_ID; }
  function clearCache() { try { sessionStorage.removeItem(CACHE_KEY); sessionStorage.removeItem(CACHE_KEY + ".fail"); sessionStorage.removeItem("ha.gamesCache"); } catch (e) {} dataPromise = null; }
  // Nhập mã PIN giảng viên đưa trên lớp → nhận vé của bài đó
  function unlock(pin, mssv, ten, onRetry) {
    return fetchGate("unlock", "&pin=" + encodeURIComponent(String(pin || "").replace(/\D/g, "")) +
      "&mssv=" + encodeURIComponent(mssv || "") + "&ten=" + encodeURIComponent(ten || ""), 0, { timeout: 45000, onRetry: onRetry }).then(function (d) {
      if (!d.ok) throw new Error(d.error || "Mã PIN không đúng");
      var p = passes(); p[d.lesson] = d.pass; ls("ha.passes", JSON.stringify(p));
      if (d.ten) ls("ha.ten", d.ten); // có danh sách lớp: lưu đúng họ tên trong danh sách
      if (d.mssv) ls("ha.mssv", d.mssv); // nhớ MSSV để game không bắt gõ lại
      clearCache();
      return d.lesson; // "mã môn/mã bài"
    });
  }
  // Đọc câu trả lời từng phần để báo "% đã tải" (file PDF lớn)
  function readJSON(r, onProgress) {
    if (!onProgress || !r.body || !r.body.getReader) return r.json();
    var total = Number(r.headers.get("content-length")) || 0, got = 0, chunks = [], reader = r.body.getReader();
    function pump() {
      return reader.read().then(function (x) {
        if (x.done) {
          var all = new Uint8Array(got), off = 0;
          chunks.forEach(function (c) { all.set(c, off); off += c.length; });
          return JSON.parse(new TextDecoder().decode(all));
        }
        chunks.push(x.value); got += x.value.length;
        try { onProgress(got, total); } catch (e) {}
        return pump();
      });
    }
    return pump();
  }
  // Lưu "vé" do cổng ký (vd. vé xem đề sau khi nhập đúng PIN nộp bài)
  function addPass(key, pass) { var p = passes(); p[key] = pass; ls("ha.passes", JSON.stringify(p)); clearCache(); }
  // Gửi dữ liệu lớn (file bài nộp) lên cổng bằng POST. text/plain để trình duyệt không hỏi trước (CORS).
  function postGate(body, opt) {
    opt = opt || {};
    body.dev = device();
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, opt.timeout || 180000);
    return fetch(GATE, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "text/plain;charset=utf-8" }, signal: ctrl ? ctrl.signal : undefined, credentials: "omit", redirect: "follow" })
      .then(function (r) { if (!r.ok) throw new Error("gate " + r.status); return r.json(); })
      .then(function (d) { if (!d || d.error) { var e = new Error(d && d.error || "gate"); e.gate = true; throw e; } return d; })
      .finally(function () { clearTimeout(timer); });
  }
  var lastError = null;
  // Máy giảng viên: nội dung, câu hỏi game, danh sách hôm nay, file PDF được lưu lại trên máy (assets/js/offline.js).
  // Mất mạng (hoặc wifi không vào được mạng) thì dùng bản đã lưu thay vì báo lỗi.
  function fetchGate(op, extra, attempt, opt) {
    var O = window.HA_OFFLINE, name = O && O.cacheName(op, extra);
    if (!name) return fetchGateNet(op, extra, attempt, opt);
    opt = opt || {};
    return O.read(name).then(function (c) {
      var fresh = c && Date.now() - c.at < 864e5;
      // PDF đã lưu trong ngày: mở ngay (file lớn tải qua cổng mất cả phút); mất mạng: dùng bản đã lưu
      if (c && ((op === "file" && fresh) || O.isDown())) { lastError = null; return c.d; }
      var o2 = opt;
      if (c && op !== "file" && op !== "today") { o2 = {}; for (var k in opt) o2[k] = opt[k]; o2.timeout = Math.min(opt.timeout || 30000, 8000); }
      return fetchGateNet(op, extra, c ? 3 : attempt, o2).then(function (d) {
        O.save(name, d); O.markUp(); return d;
      }, function (e) {
        if (e && e.gate) throw e;
        O.markDown();
        if (!c) throw e;
        lastError = null; return c.d;
      });
    });
  }
  // opt: { timeout: mili giây, progress: function(đã tải, tổng) }
  function fetchGateNet(op, extra, attempt, opt) {
    opt = opt || {};
    var url = GATE + (GATE.indexOf("?") < 0 ? "?" : "&") + "op=" + op + (extra || "") + who() + "&_=" + Math.floor(Date.now() / CACHE_MS);
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, opt.timeout || 30000);
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("gate " + r.status); return readJSON(r, opt.progress); })
      .then(function (d) { if (!d || d.error) { var e = new Error(d && d.error || "gate"); e.gate = true; throw e; } return d; })
      .finally(function () { clearTimeout(timer); })
      .catch(function (e) {
        // cả lớp cùng bấm một lúc: Google có thể từ chối vài yêu cầu, thử lại sau chốc lát
        attempt = attempt || 0;
        if (e.gate && !/quá nhiều|too many|invoked/i.test(e.message)) throw e;
        if (attempt >= 3) { if (!e.gate) lastError = e; throw e; }
        if (opt.onRetry) try { opt.onRetry(attempt + 1); } catch (x) {}
        return new Promise(function (res) { setTimeout(res, 600 + Math.random() * 1400 * (attempt + 1)); }).then(function () { return fetchGateNet(op, extra, attempt + 1, opt); });
      })
      .then(function (d) { lastError = null; return d; });
  }

  /* ---------- chuyển nội dung ô "noi_dung" thành các mục của bài ---------- */
  function sections(text) {
    var out = [], cur = null;
    function ensure() { if (!cur) { cur = { heading: "Nội dung", paragraphs: [], bullets: [] }; out.push(cur); } return cur; }
    lines(text).forEach(function (ln) {
      if (/^#/.test(ln)) { cur = { heading: ln.replace(/^#+\s*/, ""), paragraphs: [], bullets: [] }; out.push(cur); }
      else if (/^[-•*]\s+/.test(ln)) ensure().bullets.push(ln.replace(/^[-•*]\s+/, ""));
      else if (/^>/.test(ln)) { var c = ensure(); c.callout = (c.callout ? c.callout + " " : "") + ln.replace(/^>\s*/, ""); }
      else ensure().paragraphs.push(ln);
    });
    return out;
  }
  function links(text, note) {
    return lines(text).map(function (ln) {
      var p = ln.split("|");
      var u = (p.length > 1 ? p.slice(1).join("|") : p[0]).trim();
      return { title: (p.length > 1 ? p[0] : u).trim(), url: u, note: note };
    }).filter(function (x) { return /^https?:\/\//i.test(x.url); });
  }
  function task(text) {
    var ls = lines(text);
    if (!ls.length) return null;
    var t = { type: "Nhiệm vụ", title: "", steps: [] };
    ls.forEach(function (ln) {
      if (/^=>/.test(ln)) t.deliverable = ln.replace(/^=>\s*/, "");
      else if (/^[-•*]\s+/.test(ln)) t.steps.push(ln.replace(/^[-•*]\s+/, ""));
      else if (!t.title) t.title = ln;
      else t.steps.push(ln);
    });
    if (!t.steps.length) delete t.steps;
    return t;
  }
  function typeOf(loai, url) {
    var l = slug(loai);
    if (/video/.test(l) || /youtu/.test(url)) return "video";
    if (/hình|hinh|ảnh|anh|image/.test(l)) return "image";
    if (/audio|âm thanh|am thanh|nhạc|nhac/.test(l)) return "audio";
    if (/slide/.test(l)) return "slide";
    return "doc";
  }

  /* ---------- dựng dữ liệu giống hệt cấu trúc các file content/*.json ---------- */
  function build(t) {
    var monRows = t.MON_HOC, baiRows = t.BAI_HOC, tlRows = t.TAI_LIEU;
    var courses = [], detail = {}, lessons = {}, media = [], lockedUrls = {}, byNo = {}, assignments = [];
    monRows.forEach(function (r) {
      var id = slug(r.ma_mon);
      if (!/^[a-z0-9-]+$/.test(id) || detail[id]) return;
      var title = r.ten_mon || id;
      courses.push({
        id: id, code: r.ten_ngan || title, title: title, short: r.mo_ta_ngan || "",
        cover: r.anh_bia || "assets/img/cover-" + id + ".svg", weeks: r.so_tuan || "", badge: r.huy_hieu || ""
      });
      detail[id] = {
        id: id, code: r.ten_ngan || title, title: title, semester: r.hoc_ky || "",
        cover: r.anh_bia || "assets/img/cover-" + id + ".svg",
        tagline: r.mo_ta_ngan || "", intro: lines(r.gioi_thieu), objectives: lines(r.muc_tieu),
        assessment: lines(r.kiem_tra), chapters: [], slides: [], videos: [], readings: [], images: []
      };
    });
    baiRows.forEach(function (r) {
      var cid = slug(r.ma_mon), c = detail[cid], lid = String(r.ma_bai || "").trim();
      if (!c || !/^[\w-]+$/.test(lid) || lessons[cid + "/" + lid]) return;
      var chTitle = r.chuong || "Bài học";
      var ch = c.chapters[c.chapters.length - 1];
      if (!ch || ch.title !== chTitle) { ch = { title: chTitle, lessons: [] }; c.chapters.push(ch); }
      // Cột mo_cho_sv: chỉ "Có" mới mở cho cả lớp. Để trống, "Không" hay gõ khác = khóa (sinh viên chỉ thấy tên bài).
      var locked = !/^(có|co|yes|mở|mo|x)$/i.test(String(r.mo_cho_sv || "").trim());
      byNo[cid + "#" + String(r.so_bai || "").trim()] = { id: lid, locked: locked };
      // trạng thái do giảng viên tự bấm (cột trang_thai): Hoàn tất / Đang học / (trống = chưa học)
      var tt = String(r.trang_thai || "").toLowerCase(), status = /ho[aà]n|xong|done/.test(tt) ? "done" : /đang|dang|doing/.test(tt) ? "doing" : "";
      if (locked) {
        ch.lessons.push({ id: lid, title: r.ten_bai || lid, summary: "", duration: "", number: r.so_bai || "", locked: true, status: status });
        lessons[cid + "/" + lid] = { id: lid, course: cid, title: r.ten_bai || lid, number: r.so_bai || "", locked: true };
        if (r.link_slide) lockedUrls[String(r.link_slide).trim()] = 1;
        return;
      }
      ch.lessons.push({ id: lid, title: r.ten_bai || lid, summary: r.tom_tat || "", duration: r.thoi_luong || "", number: r.so_bai || "", status: status });
      var L = {
        id: lid, course: cid, title: r.ten_bai || lid, number: r.so_bai || "", duration: r.thoi_luong || "",
        intro: r.gioi_thieu || "", objectives: lines(r.muc_tieu), sections: sections(r.noi_dung),
        pdf: r.link_slide ? [{ title: r.ten_slide || "Slide bài giảng", url: r.link_slide, note: "Slide bài giảng" }] : [],
        readings: links(r.doc_them, "Tài liệu đọc thêm")
      };
      if (r.link_video) L.video = { title: r.ten_video || r.ten_bai || "Video bài giảng", youtube: r.link_video, source: "YouTube" };
      var tk = task(r.nhiem_vu); if (tk) L.task = tk;
      lessons[cid + "/" + lid] = L;
    });
    var trends = []; // tab TAI_LIEU, cột ma_mon = "xu-huong": khu XU HƯỚNG ở Trang chủ (video YouTube hoặc link bài viết)
    tlRows.forEach(function (r) {
      var cid = slug(r.ma_mon), url = (r.link || "").trim();
      if (!url) return;
      if (/^xu[\s_-]*h(ư|u)(ớ|o)ng$/.test(cid)) {
        if (!/^(không|khong|ẩn|no)$/i.test(String(r.hien || "").trim()))
          trends.push({ type: typeOf(r.loai, url) === "video" ? "video" : "link", title: r.tieu_de || "", url: url, note: r.ghi_chu || "", topic: r.chu_de || "", duration: String(r.thoi_luong || "").trim().replace(/^(\d{1,2}:\d{2}):00$/, "$1").replace(/^0(\d:)/, "$1") });
        return;
      }
      var kind = typeOf(r.loai, url), title = r.tieu_de || "Tài liệu", note = r.ghi_chu || "";
      // Tài liệu thuộc bài chưa mở (cột so_bai, ghi chú "Bài N", hoặc là slide của bài khóa): hiện 🔒 Chưa mở, không xem/tải.
      // (Máy sinh viên vốn không nhận các dòng này từ cổng; máy giảng viên nhận đủ nhưng cũng thấy khóa như sinh viên.)
      var no = String(r.so_bai || "").trim() || ((/b[àa]i\s*(\d+)/i.exec(note) || [])[1] || "");
      var ref = no ? byNo[cid + "#" + no] : null, lk = !!(lockedUrls[url] || (ref && ref.locked));
      var c = detail[cid];
      if (c) {
        if (kind === "video") c.videos.push({ title: title, youtube: url, source: note || "YouTube", locked: lk });
        else if (kind === "slide") c.slides.push({ title: title, url: url, note: note || "Slide bài giảng", locked: lk });
        else if (kind === "image") { if (!lk) c.images.push({ src: url, caption: title }); }
        else c.readings.push({ title: title, url: url, note: note, locked: lk });
      }
      media.push({ type: kind === "slide" || kind === "doc" ? "pdf" : kind, course: c ? cid : "chung", title: title, url: url, note: note, locked: lk, lesson: ref ? ref.id : "" });
    });
    // Tab BAI_TAP (không bắt buộc): bài tập nhóm, cá nhân, giữa kỳ, cuối kỳ
    (t.BAI_TAP || []).forEach(function (r) {
      var cid = slug(r.ma_mon), l = slug(r.loai), kind = null;
      if (!detail[cid] || !r.tieu_de) return;
      if (/nhóm|nhom/.test(l)) kind = "nhom";
      else if (/cá nhân|ca nhan|cánhân/.test(l)) kind = "ca-nhan";
      else if (/giữa|giua/.test(l)) kind = "giua-ky";
      else if (/cuối|cuoi/.test(l)) kind = "cuoi-ky";
      if (!kind) return;
      var no = String(r.so_bai || "").trim(), ref = no ? byNo[cid + "#" + no] : null;
      // Khoá: cổng nội dung đánh dấu "khoa"; khi chưa có cổng thì tự xét: dòng ghi mo_cho_sv "Có" mới mở,
      // ghi "Không" là khoá, để trống thì theo bài gắn kèm (thi giữa/cuối kỳ không gắn bài = khoá).
      var mo = slug(r.mo_cho_sv);
      var exam = kind === "giua-ky" || kind === "cuoi-ky"; // đề thi: chỉ mở khi dòng đó ghi "Có"
      var open = GATE ? r.khoa !== "Có" : (/^c[oó]$/.test(mo) ? true : /^kh[oô]ng$/.test(mo) || exam ? false : !!(ref && !ref.locked));
      if (!open) {
        // đề thi còn khoá: ẩn luôn phần "Nhiệm vụ" của bài gắn kèm (thường chép lại đề)
        if (exam && ref && lessons[cid + "/" + ref.id]) delete lessons[cid + "/" + ref.id].task;
        assignments.push({ id: slug(r.ma_bt), course: cid, kind: kind, title: r.tieu_de, locked: true, due: r.han_nop || "",
          lesson: ref && !ref.locked ? { id: ref.id, number: no } : null, steps: [], deliverable: "", weight: "", brief: "", submit: "" });
        return;
      }
      var tk = task(r.tieu_de + "\n" + (r.mo_ta || "")) || {};
      assignments.push({
        id: slug(r.ma_bt), course: cid, kind: kind, title: r.tieu_de, lesson: ref ? { id: ref.id, number: no } : null,
        steps: tk.steps || [], deliverable: tk.deliverable || "", weight: r.ty_le || "", due: r.han_nop || "",
        brief: (r.link_de || "").trim(), submit: (r.link_nop || "").trim()
      });
    });
    courses.forEach(function (c) {
      c.lessons = detail[c.id].chapters.reduce(function (n, ch) { return n + ch.lessons.length; }, 0);
    });
    return { courses: courses, detail: detail, lessons: lessons, media: media, assignments: assignments, notices: (t.THONG_BAO || []).filter(function (r) { return r && r.noi_dung; }), trends: trends.reverse() };
  }

  var dataPromise = null;
  function load() {
    if (!SHEET_ID && !GATE) return Promise.resolve(null);
    if (dataPromise) return dataPromise;
    try {
      var cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (cached && cached.id === cacheId() && Date.now() - cached.at < (BACK ? CACHE_BACK_MS : CACHE_MS)) { if (cached.ti) teacherInfo = cached.ti; dataPromise = Promise.resolve(build(cached.tabs)); return dataPromise; }
      var failAt = Number(sessionStorage.getItem(CACHE_KEY + ".fail") || 0);
      if (Date.now() - failAt < CACHE_MS) { dataPromise = Promise.resolve(null); return dataPromise; }
    } catch (e) {}
    var idAtStart = cacheId();
    var getTabs = GATE ? fetchGate("content").then(function (d) {
      var t = d.tabs || {};
      if (d.teacher) { teacherInfo = { openAll: d.openAll || [], pins: d.pins || [] }; }
      return { MON_HOC: t.MON_HOC || [], BAI_HOC: t.BAI_HOC || [], TAI_LIEU: t.TAI_LIEU || [], BAI_TAP: t.BAI_TAP || [], THONG_BAO: t.THONG_BAO || [] };
    }) : Promise.all(TABS.map(fetchTab).concat([fetchTab("BAI_TAP").catch(function () { return []; })])).then(function (res) {
      var tabs = {}; TABS.forEach(function (n, i) { tabs[n] = res[i]; });
      tabs.BAI_TAP = res[TABS.length] || [];
      return tabs;
    });
    dataPromise = getTabs.then(function (tabs) {
      if (!tabs.MON_HOC.length) throw new Error("sheet empty");
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ id: idAtStart, at: Date.now(), tabs: tabs, ti: teacherInfo })); } catch (e) {}
      return build(tabs);
    }).catch(function (e) {
      try { sessionStorage.setItem(CACHE_KEY + ".fail", String(Date.now())); } catch (x) {}
      if (window.console) console.warn("[HUONG ACADEMY] Không đọc được Google Sheet nội dung, dùng file content/*.json.", e && e.message);
      if (GATE) { lastError = e || new Error("gate"); try { document.dispatchEvent(new CustomEvent("ha:gate-down")); } catch (x) {} }
      return null;
    });
    return dataPromise;
  }

  /* Trả về dữ liệu cho một đường dẫn content/... hoặc null nếu Sheet không có */
  function get(path) {
    return load().then(function (d) {
      if (!d) return null;
      var m;
      if (path === "content/courses.json") return { courses: d.courses };
      if (path === "content/media.json") return { items: d.media };
      if (path === "content/assignments.json") return { items: d.assignments };
      if ((m = /^content\/([a-z0-9-]+)\.json$/.exec(path))) return d.detail[m[1]] || null;
      if ((m = /^content\/([a-z0-9-]+)\/([\w-]+)\.json$/.exec(path))) return d.lessons[m[1] + "/" + m[2]] || null;
      return null;
    });
  }
  function handles(path) {
    return !!(SHEET_ID || GATE) && /^content\/(courses|media|[a-z0-9-]+|[a-z0-9-]+\/[\w-]+)\.json$/.test(path) && path !== "content/home.json";
  }

  window.HA_SHEET = { asStudent: asStudent, gateDown: function () { return !!lastError; }, handles: handles, get: get, gate: GATE, fetchGate: fetchGate, postGate: postGate, addPass: addPass, device: device, load: load, unlock: unlock, clearCache: clearCache, teacherInfo: function () { return teacherInfo; }, cacheId: cacheId, _parseCSV: parseCSV, _build: build };
})();
