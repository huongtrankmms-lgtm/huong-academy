/* Trang Bài tập & Thi: đọc content/assignments.json (tab BAI_TAP của Google Sheet), lọc theo môn */
(function () {
  "use strict";
  var H = window.HA, esc = H.esc;
  var root = H.$("#bt-root"), jump = H.$("#bt-jump"), fCourse = H.$("#f-course");
  var KINDS = [
    { k: "nhom", title: "Bài tập nhóm", tag: "Nhóm" },
    { k: "ca-nhan", title: "Bài tập quá trình cá nhân", tag: "Cá nhân" },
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

  var grouped = false;
  function card(it) {
    var c = names[it.course] || it.course;
    var eb = grouped ? "" : esc(c) + " · ";
    var kind = KINDS.filter(function (x) { return x.k === it.kind; })[0] || KINDS[0];
    if (it.locked) {
      // thẻ gọn: 1 dòng, không chiếm chỗ
      return '<article class="task bt-card bt-locked">' +
        (grouped ? "" : '<span class="eyebrow">' + eb + esc(kind.tag) + "</span>") +
        '<p class="bt-lock-line">🔒 <b>' + esc(it.title) + '</b><span class="bt-lock-sub"><span class="muted">Chưa mở</span>' +
        (it.id && grouped ? ' · <a class="bt-pinlink" href="' + H.url("giao-vien/index.html#chia-se=" + encodeURIComponent(it.id)) + '">CHIA SẺ CHO SINH VIÊN →</a>' : "") +
        (it.id && H.config.contentGateUrl && !grouped ? ' · <a class="bt-pinlink" href="' + H.url("bai-tap/nop.html?bt=" + encodeURIComponent(it.id)) + '">Có mã PIN? Vào nộp bài →</a>' : "") + "</span></p>" +
        "</article>";
    }
    var meta = [];
    if (it.weight) meta.push('<span class="tag tag-lime">' + esc(it.weight) + "</span>");
    if (it.due) meta.push(dueTag(it.due));
    var lesson = it.lesson && it.lesson.id ? '<a class="bt-lesson" href="' + H.url("courses/lesson.html?course=" + encodeURIComponent(it.course) + "&id=" + encodeURIComponent(it.lesson.id)) + '">Xem Bài ' + esc(it.lesson.number || "") + " →</a>" : "";
    var btns = [];
    if (it.brief) btns.push('<a class="btn btn-ghost btn-sm" href="' + esc(H.resolve(it.brief)) + '" target="_blank" rel="noopener">Xem đề ↗</a>');
    if (grouped) { /* Giảng viên: không hiện nút nộp của sinh viên */ }
    else if (it.submit) btns.push('<a class="btn btn-gold btn-sm" href="' + esc(H.resolve(it.submit)) + '" target="_blank" rel="noopener">Nộp bài ↗</a>');
    else if (it.id && H.config.contentGateUrl) btns.push('<a class="btn btn-lime btn-sm" href="' + H.url("bai-tap/nop.html?bt=" + encodeURIComponent(it.id)) + '">NỘP BÀI</a>');
    return '<article class="task bt-card">' +
      (grouped ? "" : '<span class="eyebrow">' + eb + esc(kind.tag) + "</span>") +
      "<h3>" + esc(it.title) + "</h3>" +
      (meta.length ? '<div class="bt-meta">' + meta.join("") + "</div>" : "") +
      (it.steps && it.steps.length ? "<ol>" + it.steps.map(function (s) { return "<li>" + H.rich(s) + "</li>"; }).join("") + "</ol>" : "") +
      (it.deliverable ? '<p class="bt-deliv"><b class="gold">Sản phẩm:</b> ' + H.rich(it.deliverable) + "</p>" : "") +
      (grouped ? '<div class="bt-foot">' + (it.id ? '<a class="btn btn-lime btn-sm" href="' + H.url("giao-vien/index.html#chia-se=" + encodeURIComponent(it.id)) + '">CHIA SẺ CHO SINH VIÊN</a>' +
        '<a class="btn btn-ghost btn-sm" href="' + H.url("giao-vien/index.html#cham=" + encodeURIComponent(it.id)) + '">BÀI NỘP &amp; CHẤM ĐIỂM</a>' : "") + lesson + "</div>" :
      '<div class="bt-foot">' + (btns.length ? btns.join("") : '<small class="muted">Đề và mã nộp bài giảng viên đưa trên lớp.</small>') + lesson + "</div>") +
      "</article>";
  }

  // Giảng viên: chia theo MÔN, trong mỗi môn chia 4 mục: nhóm · quá trình cá nhân · giữa kỳ · cuối kỳ
  // Mục nào đang mở / đóng: máy nhớ (lần đầu: mở môn, đóng các mục bên trong)
  var OPEN_KEY = "ha.btOpen", openMap;
  try { openMap = JSON.parse(localStorage.getItem(OPEN_KEY) || "{}") || {}; } catch (e) { openMap = {}; }
  function isOpen(id, def) { return openMap.hasOwnProperty(id) ? !!openMap[id] : def; }
  function courseBlock(c, list) {
    var mine = list.filter(function (it) { return it.course === c.id; }), cid = "mon-" + c.id;
    return '<details class="bt-course" id="' + esc(cid) + '"' + (isOpen(cid, true) ? " open" : "") + '>' +
      '<summary class="bt-course-head ha-fold"><h2>' + esc(c.title) + '</h2><span class="bt-count">' + mine.length + " BÀI</span></summary>" +
      KINDS.map(function (k) {
        var sub = mine.filter(function (it) { return it.kind === k.k; }), gid = "bt-" + c.id + "-" + k.k;
        return '<details class="bt-group" id="' + esc(gid) + '"' + (isOpen(gid, false) ? " open" : "") + '>' +
          '<summary class="bt-kind ha-fold">' + esc(k.title) + ' <span class="bt-count">' + sub.length + "</span></summary>" +
          (sub.length ? '<div class="bt-list">' + sub.map(card).join("") + "</div>"
            : '<p class="bt-none">Chưa có bài. Giảng viên sẽ cập nhật khi đến lịch.</p>') +
          "</details>";
      }).join("") + "</details>";
  }
  function bindFold() {
    H.$all("details.bt-course, details.bt-group", root).forEach(function (d) {
      d.addEventListener("toggle", function () { openMap[d.id] = d.open; try { localStorage.setItem(OPEN_KEY, JSON.stringify(openMap)); } catch (e) {} });
    });
  }
  // bấm nút nhảy tới một mục (THI GIỮA KỲ (1)…): mở mục đó và môn chứa nó
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#bt-"], a[href^="#mon-"]'); if (!a) return;
    var t = document.getElementById(a.getAttribute("href").slice(1));
    for (var d = t; d; d = d.parentElement && d.parentElement.closest("details")) { if (d.tagName === "DETAILS") d.open = true; }
  }, true);

  function draw() {
    var show = courses.filter(function (c) { return state.course === "all" || c.id === state.course; });
    if (show.length === 1) {
      jump.innerHTML = KINDS.map(function (k) {
        var n = items.filter(function (it) { return it.course === show[0].id && it.kind === k.k; }).length;
        return '<a class="chip" href="#bt-' + esc(show[0].id) + "-" + k.k + '">' + esc(k.title) + " (" + n + ")</a>";
      }).join("");
    } else jump.innerHTML = ""; // "Tất cả môn": các nút môn ở trên đã đủ, không lặp lại
    root.innerHTML = show.map(function (c) { return courseBlock(c, items); }).join("");
    bindFold();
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
      courses = r[0].slice(); // đủ 3 môn, kể cả môn chưa có bài
      r[0].forEach(function (c) { names[c.id] = c.title; });
      items = (r[1].items || []).filter(function (it) { return names[it.course]; });
      var TI = window.HA_SHEET && window.HA_SHEET.teacherInfo && window.HA_SHEET.teacherInfo();
      if (!TI) { student(); return; }
      var hb = document.querySelector(".page-hero .btn-row");
      if (hb) hb.innerHTML = '<a class="btn btn-lime" href="' + H.url("giao-vien/index.html#gv-tasks") + '">MỞ NỘP BÀI &amp; CHẤM ĐIỂM</a>';
      chips();
      grouped = true;
      var note = document.createElement("div");
      note.className = "bt-gv-note";
      note.innerHTML = "<b>BẠN ĐANG XEM NHƯ GIẢNG VIÊN.</b> Xem đề bài, rồi bấm <b>CHIA SẺ CHO SINH VIÊN</b> để hiện mã QR, mã PIN và link nộp bài. Sinh viên chỉ thấy đề và nút NỘP BÀI.";
      root.parentNode.insertBefore(note, fCourse.closest(".filters") || root);
      if (!items.length) { root.innerHTML = '<div class="state"><h3>Chưa có bài tập</h3><p style="margin:0">Giảng viên sẽ đưa bài tập và lịch thi lên khi đến lịch.</p></div>'; jump.innerHTML = ""; return; }
      draw();
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    }).catch(function (e) { H.showError(root, e.message, load); });
  }
  load();
})();
