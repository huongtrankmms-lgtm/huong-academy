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

  function card(it) {
    var c = names[it.course] || it.course;
    var kind = KINDS.filter(function (x) { return x.k === it.kind; })[0] || KINDS[0];
    if (it.locked) {
      return '<article class="task bt-card bt-locked">' +
        '<span class="eyebrow">' + esc(c) + " · " + esc(kind.tag) + "</span>" +
        "<h3>🔒 " + esc(it.title) + "</h3>" +
        (it.due ? '<div class="bt-meta"><span class="tag">Hạn: ' + esc(it.due) + "</span></div>" : "") +
        '<div class="bt-foot"><small class="muted">Chưa mở. Giảng viên sẽ mở đề trên lớp khi đến lịch.</small></div>' +
        "</article>";
    }
    var meta = [];
    if (it.weight) meta.push('<span class="tag tag-lime">' + esc(it.weight) + "</span>");
    if (it.due) meta.push('<span class="tag">Hạn: ' + esc(it.due) + "</span>");
    var lesson = it.lesson && it.lesson.id ? '<a class="bt-lesson" href="' + H.url("courses/lesson.html?course=" + encodeURIComponent(it.course) + "&id=" + encodeURIComponent(it.lesson.id)) + '">Xem Bài ' + esc(it.lesson.number || "") + " →</a>" : "";
    var btns = [];
    if (it.brief) btns.push('<a class="btn btn-ghost btn-sm" href="' + esc(H.resolve(it.brief)) + '" target="_blank" rel="noopener">Xem đề ↗</a>');
    if (it.submit) btns.push('<a class="btn btn-gold btn-sm" href="' + esc(H.resolve(it.submit)) + '" target="_blank" rel="noopener">Nộp bài ↗</a>');
    return '<article class="task bt-card">' +
      '<span class="eyebrow">' + esc(c) + " · " + esc(kind.tag) + "</span>" +
      "<h3>" + esc(it.title) + "</h3>" +
      (meta.length ? '<div class="bt-meta">' + meta.join("") + "</div>" : "") +
      (it.steps && it.steps.length ? "<ol>" + it.steps.map(function (s) { return "<li>" + H.rich(s) + "</li>"; }).join("") + "</ol>" : "") +
      (it.deliverable ? '<p class="bt-deliv"><b class="gold">Sản phẩm:</b> ' + H.rich(it.deliverable) + "</p>" : "") +
      '<div class="bt-foot">' + (btns.length ? btns.join("") : '<small class="muted">Đề và link nộp bài giảng viên gửi trên lớp.</small>') + lesson + "</div>" +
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

  function load() {
    H.showLoading(root, "Đang tải bài tập…");
    Promise.all([H.getCourses(), H.loadJSON("content/assignments.json")]).then(function (r) {
      var have = {};
      (r[1].items || []).forEach(function (it) { have[it.course] = true; });
      courses = r[0].filter(function (c) { return have[c.id]; });
      r[0].forEach(function (c) { names[c.id] = c.title; });
      items = (r[1].items || []).filter(function (it) { return names[it.course]; });
      chips();
      if (!items.length) { root.innerHTML = '<div class="state"><h3>Chưa có bài tập</h3><p style="margin:0">Giảng viên sẽ đưa bài tập và lịch thi lên khi đến lịch.</p></div>'; jump.innerHTML = ""; return; }
      draw();
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    }).catch(function (e) { H.showError(root, e.message, load); });
  }
  load();
})();
