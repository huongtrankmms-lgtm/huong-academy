/* Trang Bài tập & Thi: đọc content/assignments.json (tab BAI_TAP của Google Sheet), lọc theo môn */
(function () {
  "use strict";
  var H = window.HA, esc = H.esc;
  var root = H.$("#bt-root"), jump = H.$("#bt-jump"), fCourse = H.$("#f-course");
  var KINDS = [
    { k: "nhom", title: "Bài tập nhóm", tag: "Nhóm" },
    { k: "ca-nhan", title: "Bài tập cá nhân", tag: "Cá nhân" },
    { k: "giua-ky", title: "Thi giữa kỳ", tag: "Giữa kỳ" },
    { k: "cuoi-ky", title: "Thi cuối kỳ", tag: "Cuối kỳ" }
  ];
  var courses = [], names = {}, items = [];
  var state = { course: H.param("course") || "all" };

  // Hạn nộp: hiểu dd/mm/yyyy, dd/mm, yyyy-mm-dd → "Còn N ngày"
  function dueTag(due) {
    if (!due) return "";
    var m = String(due).match(/(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/), d = null, now = new Date();
    var iso = String(due).match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) d = new Date(+iso[1], iso[2] - 1, +iso[3]);
    else if (m) { var y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : now.getFullYear(); d = new Date(y, m[2] - 1, +m[1]); }
    var left = "";
    if (d && !isNaN(d)) {
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var n = Math.round((d - today) / 864e5);
      left = n > 1 ? " · còn " + n + " ngày" : n === 1 ? " · còn 1 ngày" : n === 0 ? " · HÔM NAY" : " · đã qua hạn";
      return '<span class="tag' + (n >= 0 && n <= 3 ? " tag-due" : "") + '">Hạn: ' + esc(due) + left + "</span>";
    }
    return '<span class="tag">Hạn: ' + esc(due) + "</span>";
  }

  function card(it) {
    var c = names[it.course] || it.course;
    var kind = KINDS.filter(function (x) { return x.k === it.kind; })[0] || KINDS[0];
    if (it.locked) {
      // thẻ gọn: 1 dòng, không chiếm chỗ
      return '<article class="task bt-card bt-locked">' +
        '<span class="eyebrow">' + esc(c) + " · " + esc(kind.tag) + "</span>" +
        '<p class="bt-lock-line">🔒 <b>' + esc(it.title) + "</b> · <span class=\"muted\">Chưa mở</span>" +
        (it.id && H.config.contentGateUrl ? ' · <a class="bt-pinlink" href="' + H.url("bai-tap/nop.html?bt=" + encodeURIComponent(it.id)) + '">Có mã PIN? Vào nộp bài →</a>' : "") + "</p>" +
        "</article>";
    }
    var meta = [];
    if (it.weight) meta.push('<span class="tag tag-lime">' + esc(it.weight) + "</span>");
    if (it.due) meta.push(dueTag(it.due));
    var lesson = it.lesson && it.lesson.id ? '<a class="bt-lesson" href="' + H.url("courses/lesson.html?course=" + encodeURIComponent(it.course) + "&id=" + encodeURIComponent(it.lesson.id)) + '">Xem Bài ' + esc(it.lesson.number || "") + " →</a>" : "";
    var btns = [];
    if (it.brief) btns.push('<a class="btn btn-ghost btn-sm" href="' + esc(H.resolve(it.brief)) + '" target="_blank" rel="noopener">Xem đề ↗</a>');
    if (it.submit) btns.push('<a class="btn btn-gold btn-sm" href="' + esc(H.resolve(it.submit)) + '" target="_blank" rel="noopener">Nộp bài ↗</a>');
    else if (it.id && H.config.contentGateUrl) btns.push('<a class="btn btn-lime btn-sm" href="' + H.url("bai-tap/nop.html?bt=" + encodeURIComponent(it.id)) + '">NỘP BÀI</a>');
    return '<article class="task bt-card">' +
      '<span class="eyebrow">' + esc(c) + " · " + esc(kind.tag) + "</span>" +
      "<h3>" + esc(it.title) + "</h3>" +
      (meta.length ? '<div class="bt-meta">' + meta.join("") + "</div>" : "") +
      (it.steps && it.steps.length ? "<ol>" + it.steps.map(function (s) { return "<li>" + H.rich(s) + "</li>"; }).join("") + "</ol>" : "") +
      (it.deliverable ? '<p class="bt-deliv"><b class="gold">Sản phẩm:</b> ' + H.rich(it.deliverable) + "</p>" : "") +
      '<div class="bt-foot">' + (btns.length ? btns.join("") : '<small class="muted">Đề và mã nộp bài giảng viên đưa trên lớp.</small>') + lesson + "</div>" +
      "</article>";
  }

  function draw() {
    var list = items.filter(function (it) { return state.course === "all" || it.course === state.course; });
    jump.innerHTML = KINDS.map(function (k) {
      var n = list.filter(function (it) { return it.kind === k.k; }).length;
      return '<a class="chip" href="#bt-' + k.k + '">' + esc(k.title) + " (" + n + ")</a>";
    }).join("");
    root.innerHTML = KINDS.map(function (k) {
      var sub = list.filter(function (it) { return it.kind === k.k; });
      return '<section class="bt-group" id="bt-' + k.k + '"><h2>' + esc(k.title) + "</h2>" +
        (sub.length ? '<div class="bt-list">' + sub.map(card).join("") + "</div>"
          : '<div class="state bt-empty"><p style="margin:0">Chưa có ' + esc(k.title.toLowerCase()) + (state.course === "all" ? "" : " cho môn này") + ". Giảng viên sẽ cập nhật khi đến lịch.</p></div>") +
        "</section>";
    }).join("");
  }

  function chips() {
    var map = [{ id: "all", title: "Tất cả môn" }].concat(courses);
    if (!map.some(function (c) { return c.id === state.course; })) state.course = "all";
    fCourse.innerHTML = map.map(function (c) {
      return '<button class="chip" type="button" data-k="' + esc(c.id) + '" aria-pressed="' + (state.course === c.id) + '">' + esc(c.title) + "</button>";
    }).join("");
    fCourse.onclick = function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return;
      state.course = b.dataset.k;
      H.$all("[data-k]", fCourse).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      history.replaceState(null, "", location.pathname + (state.course !== "all" ? "?course=" + encodeURIComponent(state.course) : ""));
      draw();
    };
  }

  // Sinh viên: trang gọn. Chỉ bài đang mở + bài em đã nộp (biên nhận lưu trên máy này). Bài chưa mở không hiện.
  function receipts() { try { return JSON.parse(localStorage.getItem("ha.receipts") || "[]") || []; } catch (e) { return []; } }
  function student() {
    var f = fCourse && fCourse.closest(".filters"); if (f) f.style.display = "none";
    jump.innerHTML = ""; jump.style.display = "none";
    var lead = H.$(".page-hero .lead"); if (lead) lead.textContent = "Nộp bài bằng mã PIN giảng viên đưa trên lớp.";
    var open = items.filter(function (it) { return !it.locked; });
    var mine = receipts();
    var html = "";
    if (open.length) html += '<section class="bt-group"><h2>Bài đang mở</h2><div class="bt-list">' + open.map(card).join("") + "</div></section>";
    if (mine.length) html += '<section class="bt-group"><h2>Bài em đã nộp</h2><div class="bt-list">' + mine.map(function (r) {
      var at = r.at ? new Date(r.at) : null;
      return '<article class="task bt-card bt-mine"><h3>' + esc(r.title || "Bài nộp") + "</h3>" +
        '<p class="bt-lock-line">Mã biên nhận <b class="bt-code">' + esc(r.code || "") + "</b>" +
        (at && !isNaN(at) ? ' · <span class="muted">' + esc(at.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })) + "</span>" : "") + "</p></article>";
    }).join("") + "</div></section>";
    root.innerHTML = html || '<div class="state"><h3>Chưa có bài nào đang mở</h3><p style="margin:0">Khi giảng viên mở bài trên lớp, em bấm Nộp bài và nhập mã PIN.</p></div>';
  }

  function load() {
    H.showLoading(root, "Đang tải bài tập…");
    Promise.all([H.getCourses(), H.loadJSON("content/assignments.json")]).then(function (r) {
      var have = {};
      (r[1].items || []).forEach(function (it) { have[it.course] = true; });
      courses = r[0].filter(function (c) { return have[c.id]; });
      r[0].forEach(function (c) { names[c.id] = c.title; });
      items = (r[1].items || []).filter(function (it) { return names[it.course]; });
      var TI = window.HA_SHEET && window.HA_SHEET.teacherInfo && window.HA_SHEET.teacherInfo();
      if (!TI) { student(); return; }
      var hb = document.querySelector(".page-hero .btn-row");
      if (hb) hb.innerHTML = '<a class="btn btn-lime" href="' + H.url("giao-vien/index.html#gv-tasks") + '">MỞ NỘP BÀI &amp; CHẤM ĐIỂM</a>';
      chips();
      if (!items.length) { root.innerHTML = '<div class="state"><h3>Chưa có bài tập</h3><p style="margin:0">Giảng viên sẽ đưa bài tập và lịch thi lên khi đến lịch.</p></div>'; jump.innerHTML = ""; return; }
      draw();
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    }).catch(function (e) { H.showError(root, e.message, load); });
  }
  load();
})();
