/* Trang bài học: courses/lesson.html?course=<mã môn>&id=<mã bài>
   Đọc content/<course>.json (để biết thứ tự bài) và content/<course>/<id>.json */
(function () {
  "use strict";
  var H = window.HA, I = H.icons, esc = H.esc;
  var course = (H.param("course") || "").toLowerCase();
  var id = H.param("id") || "";
  var main = H.$("#lesson-root");

  function flatLessons(c) {
    var out = [];
    (c.chapters || []).forEach(function (ch, ci) { (ch.lessons || []).forEach(function (l) { out.push({ id: l.id, title: l.title, number: l.number, chapter: ch.title, chapterNo: ci + 1 }); }); });
    return out;
  }

  function isLocked(c) {
    return (c.chapters || []).some(function (ch) { return (ch.lessons || []).some(function (l) { return l.id === id && l.locked; }); });
  }

  function render(c, L) {
    var all = flatLessons(c);
    var idx = all.findIndex(function (x) { return x.id === id; });
    var meta = all[idx] || {};
    var prev = all[idx - 1], next = all[idx + 1];
    var no = L.number || meta.number || (idx + 1);
    document.title = L.title + " · " + c.code + " · HUONG ACADEMY";
    var lessonUrl = function (x) { return H.url("courses/lesson.html?course=" + c.id + "&id=" + encodeURIComponent(x.id)); };

    var body = "";
    if (L.objectives && L.objectives.length)
      body += '<h2>Mục tiêu bài học</h2><ul class="objectives">' + L.objectives.map(function (o) { return "<li>" + H.rich(o) + "</li>"; }).join("") + "</ul>";
    if (L.video) body += "<h2>Video bài giảng</h2>" + H.videoHTML(L.video);
    if ((L.sections || []).length) body += '<h2>Tóm tắt bài học</h2>';
    (L.sections || []).forEach(function (s) {
      body += '<h3 class="sum-h">' + esc(s.heading) + "</h3>";
      (s.paragraphs || []).forEach(function (p) { body += "<p>" + H.rich(p) + "</p>"; });
      if (s.bullets && s.bullets.length) body += "<ul>" + s.bullets.map(function (b) { return "<li>" + H.rich(b) + "</li>"; }).join("") + "</ul>";
      if (s.image) body += '<figure class="figure" style="margin:0 0 1.2em"><button type="button" data-img="' + esc(s.image.src) + '" data-title="' + esc(s.image.caption) + '" aria-label="Phóng to hình"><img loading="lazy" src="' + esc(H.resolve(s.image.src)) + '" alt="' + esc(s.image.caption) + '"></button><figcaption>' + esc(s.image.caption) + "</figcaption></figure>";
      if (s.callout) body += '<p class="callout">' + H.rich(s.callout) + "</p>";
    });
    var docs = (L.pdf || []).map(function (r) {
      return '<button class="resource" type="button" data-pdf="' + esc(r.url) + '" data-title="' + esc(r.title) + '"><span class="r-ico pdf">PDF</span><span class="r-body"><b>Slide đầy đủ (PDF)</b><small>' + esc(r.title || r.note || "Slide / tài liệu PDF") + '</small></span><span class="r-act">Xem</span></button>';
    }).concat((L.readings || []).map(function (r) {
      return '<a class="resource" href="' + esc(H.resolve(r.url)) + '" target="_blank" rel="noopener"><span class="r-ico link">LINK</span><span class="r-body"><b>' + esc(r.title) + "</b><small>" + esc(r.note || "Tài liệu đọc thêm") + '</small></span><span class="r-act">Mở ↗</span></a>';
    }));
    if (docs.length) body += '<h2>Slide và tài liệu đọc</h2><div class="resource-list">' + docs.join("") + "</div>";

    body += '<h2>Quick check và game</h2><div class="state soon"><h3>Sắp có ở Đợt 2</h3><p style="margin:0">Câu hỏi nhanh và game của bài này (trắc nghiệm 4 lựa chọn, Đúng/Sai) sẽ được chấm tự động và cộng XP từ Đợt 2.</p></div>';

    if (L.task) {
      body += '<h2>Nhiệm vụ</h2><div class="task"><span class="eyebrow">' + esc(L.task.type || "Nhiệm vụ cuối bài") + "</span><h3>" + esc(L.task.title) + "</h3>" +
        (L.task.steps ? "<ol>" + L.task.steps.map(function (s) { return "<li>" + H.rich(s) + "</li>"; }).join("") + "</ol>" : "") +
        (L.task.deliverable ? '<p style="margin:0"><b class="gold">Sản phẩm:</b> ' + H.rich(L.task.deliverable) + "</p>" : "") + "</div>";
    }

    var nav = '<nav class="lesson-nav" aria-label="Bài trước và bài sau">' +
      (prev ? '<a href="' + lessonUrl(prev) + '"><small>← Bài trước</small>' + esc(prev.title) + "</a>" : '<a href="' + H.url("courses/course.html?id=" + c.id) + '"><small>← Quay lại</small>Trang môn ' + esc(c.title) + "</a>") +
      (next ? '<a class="next" href="' + lessonUrl(next) + '"><small>Bài sau →</small>' + esc(next.title) + "</a>" : '<a class="next" href="' + H.url("courses/course.html?id=" + c.id) + '"><small>Hoàn thành môn →</small>Về trang môn ' + esc(c.title) + "</a>") +
      "</nav>";

    main.innerHTML =
      '<section class="page-hero"><div class="container">' +
        '<nav class="breadcrumb" aria-label="Đường dẫn"><a href="' + H.url("index.html") + '">Trang chủ</a><span aria-hidden="true">/</span><a href="' + H.url("courses/course.html?id=" + c.id) + '">' + esc(c.code) + '</a><span aria-hidden="true">/</span><span>Bài ' + esc(no) + "</span></nav>" +
        '<span class="eyebrow">' + esc(c.code) + " · Bài " + esc(no) + "</span>" +
        "<h1>" + esc(L.title) + "</h1>" +
        (L.intro ? '<p class="lead">' + H.rich(L.intro) + "</p>" : "") +
        '<div class="btn-row" style="margin-top:14px">' + (L.duration ? '<span class="tag">' + I.clock.replace("<svg", '<svg width="14" height="14"') + " " + esc(L.duration) + "</span>" : "") + '<span class="tag tag-gold">' + esc(meta.chapter || "") + "</span></div>" +
      "</div></section>" +
      '<div class="container section" style="padding-top:36px"><article class="lesson-body">' + body + nav + "</article></div>";
    H.done(main);
    H.bindVideos(main);
    addPresentButton(H.$(".page-hero .btn-row", main));
    H.$all("[data-pdf]", main).forEach(function (b) { b.addEventListener("click", function () { H.openPDF({ url: b.dataset.pdf, title: b.dataset.title }); }); });
    H.$all("[data-img]", main).forEach(function (b) { b.addEventListener("click", function () { H.openImage(b.dataset.img, b.dataset.title); }); });
    window.scrollTo(0, 0);
  }

  // Nút "Trình chiếu" chỉ hiện trên máy giảng viên (đã nhập mã giảng viên một lần,
  // hoặc mở trang với ?gv=1). Ảnh trình chiếu được mã hóa nên SV có link cũng không xem được.
  // Hiện cả khi bài đang khóa với SV, vì giảng viên trình chiếu trước khi mở bài.
  function addPresentButton(row) {
    if (!row || (!H.store.get("gv") && H.param("gv") !== "1")) return;
    fetch(H.url("assets/present/index.json"), { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (list) {
      if (!list[course + "/" + id] || row.querySelector(".present-btn")) return;
      var a = document.createElement("a");
      a.className = "btn btn-gold btn-sm present-btn";
      a.href = H.url("present/index.html?course=" + encodeURIComponent(course) + "&id=" + encodeURIComponent(id));
      a.textContent = "▶ Trình chiếu";
      a.title = "Trình chiếu bài giảng có hiệu ứng (chỉ giảng viên)";
      row.insertBefore(a, row.firstChild);
    }).catch(function () {});
  }

  function fail(title, msg) {
    main.innerHTML = '<div class="container section"><div class="state error"><h3>' + esc(title) + "</h3><p>" + esc(msg) + '</p><a class="btn btn-gold btn-sm" href="' + H.url(course ? "courses/course.html?id=" + encodeURIComponent(course) : "courses/index.html") + '">Về trang môn học</a></div></div>';
    var st = H.$(".state", main);
    if (st && /^[a-z0-9-]+$/.test(course) && /^[\w-]+$/.test(id)) addPresentButton(st);
  }

  function load() {
    if (!/^[a-z0-9-]+$/.test(course) || !/^[\w-]+$/.test(id)) { fail("Không tìm thấy bài học", "Đường link bài học không đúng."); return; }
    var wrap = document.createElement("div"); wrap.className = "container section";
    main.innerHTML = ""; main.appendChild(wrap);
    H.showLoading(wrap, "Đang tải bài học…");
    H.findCourse(course).then(function (meta) {
      if (!meta) { fail("Không tìm thấy môn học", "Môn này không có trong danh sách môn học."); return; }
      return H.loadJSON("content/" + course + ".json");
    }).then(function (c) {
      if (!c) return;
      if (!flatLessons(c).some(function (x) { return x.id === id; })) { fail("Không tìm thấy bài học", "Bài này không có trong danh sách của môn " + c.title + "."); return; }
      if (isLocked(c)) { fail("Bài này chưa mở", "Bài học sẽ mở sau buổi học trên lớp. Hẹn gặp bạn ở lớp nhé!"); return; }
      return H.loadJSON("content/" + course + "/" + id + ".json").then(function (L) {
        if (!L || L.locked) { fail("Bài này chưa mở", "Bài học sẽ mở sau buổi học trên lớp. Hẹn gặp bạn ở lớp nhé!"); return; }
        render(c, L);
      });
    }).catch(function (e) { H.showError(wrap, e.message, load); });
  }
  load();
})();
