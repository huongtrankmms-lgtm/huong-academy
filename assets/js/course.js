/* Trang môn học: courses/course.html?id=<mã môn>
   Mã môn phải có trong content/courses.json; nội dung đọc từ content/<mã môn>.json.
   Mỗi phần chỉ hiện khi file có dữ liệu, nên môn nào cũng dùng chung trang này. */
(function () {
  "use strict";
  var H = window.HA, I = H.icons, esc = H.esc;
  var id = (H.param("id") || "").toLowerCase();
  var main = H.$("#course-root");

  function resource(r, kind) {
    if (r.locked) {
      return '<div class="resource is-locked" aria-disabled="true"><span class="r-ico pdf">🔒</span><span class="r-body"><b>' + esc(r.title) +
        '</b><small>Bài chưa mở · điểm danh cuối buổi để mở</small></span><span class="lock-tag">Chưa mở</span></div>';
    }
    var isPdf = kind === "pdf" || /\.pdf($|\?)/i.test(r.url || "") || H.isDrive(r.url);
    var ico = isPdf ? '<span class="r-ico pdf">PDF</span>' : '<span class="r-ico link">LINK</span>';
    var sub = esc(r.note || (H.isDrive(r.url) ? "Google Drive" : isPdf ? "Tài liệu PDF" : "Trang web"));
    if (isPdf) {
      return '<button class="resource" type="button" data-pdf="' + esc(r.url) + '" data-title="' + esc(r.title) + '">' + ico +
        '<span class="r-body"><b>' + esc(r.title) + "</b><small>" + sub + '</small></span><span class="r-act">Xem</span></button>';
    }
    return '<a class="resource" href="' + esc(H.resolve(r.url)) + '" target="_blank" rel="noopener">' + ico +
      '<span class="r-body"><b>' + esc(r.title) + "</b><small>" + sub + '</small></span><span class="r-act">Mở ↗</span></a>';
  }

  function block(key, num, title, inner) {
    return '<section class="block reveal" id="' + key + '"><h2><span class="num">' + num + "</span>" + esc(title) + "</h2>" + inner + "</section>";
  }

  function render(c) {
    document.title = c.code + " – " + c.title + " · HUONG ACADEMY";
    var sections = [];
    var n = 0;
    function add(key, title, html) { n++; sections.push({ key: key, title: title, html: block(key, (n < 10 ? "0" : "") + n, title, html) }); }

    if (c.intro && c.intro.length) add("gioi-thieu", "Giới thiệu", (c.intro || []).map(function (p) { return "<p>" + H.rich(p) + "</p>"; }).join(""));
    if (c.objectives && c.objectives.length)
      add("muc-tieu", "Mục tiêu môn học", '<ul class="objectives">' + c.objectives.map(function (o) { return "<li>" + H.rich(o) + "</li>"; }).join("") + "</ul>");

    var lessonNo = 0;
    // Trạng thái bài do giảng viên tự bấm (HOÀN TẤT | ĐANG HỌC | CHƯA HỌC), lưu ở cột trang_thai; sinh viên chỉ xem
    var TI = window.HA_SHEET && window.HA_SHEET.teacherInfo && window.HA_SHEET.teacherInfo();
    var cnt = { total: 0, done: 0, doing: 0 };
    var ST = [["done", "Hoàn tất"], ["doing", "Đang học"], ["", "Chưa học"]];
    function stSwitch(l) {
      return '<div class="st-switch" role="group" aria-label="Trạng thái bài ' + esc(l.title) + '" data-lesson="' + esc(c.id + "/" + l.id) + '">' + ST.map(function (x) {
        return '<button type="button" data-st="' + x[0] + '" aria-pressed="' + ((l.status || "") === x[0]) + '">' + x[1] + "</button>";
      }).join("") + "</div>";
    }
    function mark(l) {
      cnt.total++;
      if (l.status === "done") cnt.done++; else if (l.status === "doing") cnt.doing++;
      if (l.status === "doing" && !cnt.cur) cnt.cur = l; // bài lớp đang học (để sinh viên biết lớp học tới đâu)
      if (TI) return "";
      if (l.status === "done") return '<span class="prog-tag done">✓ Hoàn tất</span>';
      if (l.status === "doing") return '<span class="prog-tag doing"><i class="half" aria-hidden="true"></i>Đang học</span>';
      return '<span class="prog-tag todo">Chưa học</span>';
    }
    if (!(c.chapters || []).some(function (ch) { return ch.lessons && ch.lessons.length; }))
      add("chuong-bai", "Chương và bài học", '<div class="state soon"><h3>Bài giảng đang được cập nhật</h3><p style="margin:0">Giảng viên sẽ sớm đưa bài giảng của môn này lên.</p></div>');
    else add("chuong-bai", "Chương và bài học", "<!--PROG-->" + (c.chapters || []).map(function (ch, ci) {
      // mở sẵn chương có bài lớp đang học (không có thì chương 1)
      var hasDoing = function (x) { return (x.lessons || []).some(function (l) { return l.status === "doing"; }); };
      var openIt = (c.chapters || []).some(hasDoing) ? hasDoing(ch) : ci === 0;
      return '<details class="chapter"' + (openIt ? " open" : "") + "><summary>" +
        '<span class="ch-no">CH. ' + (ci + 1) + "</span><h3>" + esc(ch.title) + ' <small class="ch-count">· ' + (ch.lessons || []).length + " bài</small></h3>" + I.chev + "</summary>" +
        '<ul class="lesson-list">' + (ch.lessons || []).map(function (l) {
          lessonNo++;
          var no = l.number ? String(l.number) : (lessonNo < 10 ? "0" : "") + lessonNo;
          // bài khóa: không bấm được (không dẫn tới màn nhập mã)
          var pm = mark(l);
          var cls = l.status === "doing" ? " is-doing" : "";
          if (l.locked) return '<li class="' + cls.trim() + '"><div class="lesson-link locked" aria-disabled="true">' +
            '<span class="l-no">' + esc(no.length < 2 ? "0" + no : no) + "</span>" +
            '<span class="l-body"><b>' + esc(l.title) + '</b><small>' + (l.status && pm ? "🔒 Chưa mở" : "Giảng viên sẽ mở bài trên lớp") + "</small></span>" + (l.status && pm ? pm : '<span class="lock-tag">🔒 Chưa mở</span>') + "</div></li>";
          return '<li class="' + ((TI ? "has-st" : "") + cls).trim() + '"><a class="lesson-link" href="' + H.url("courses/lesson.html?course=" + c.id + "&id=" + encodeURIComponent(l.id)) + '">' +
            '<span class="l-no">' + esc(no.length < 2 ? "0" + no : no) + "</span>" +
            '<span class="l-body"><b>' + esc(l.title) + "</b><small>" + esc(l.summary || "") + (l.duration ? " · " + esc(l.duration) : "") + "</small></span>" + pm + I.arrow + "</a>" + (TI ? stSwitch(l) : "") + "</li>";
        }).join("") + "</ul></details>";
    }).join(""));

    if (c.slides && c.slides.length)
      add("slide", "Slide bài giảng", '<div class="resource-list">' + c.slides.map(function (r) { return resource(r, "pdf"); }).join("") + "</div>");
    if (c.videos && c.videos.length)
      add("video", "Video", '<div class="grid grid-2">' + c.videos.map(function (v) {
        return v.locked ? '<div class="resource is-locked" aria-disabled="true"><span class="r-ico link">🔒</span><span class="r-body"><b>' + esc(v.title) + '</b><small>Video của bài chưa mở</small></span><span class="lock-tag">Chưa mở</span></div>'
          : "<div>" + H.videoHTML(v) + "</div>";
      }).join("") + "</div>");
    if (c.images && c.images.length)
      add("hinh-anh", "Hình ảnh minh họa", '<div class="gallery cols-3">' + c.images.map(function (im) {
        return '<figure class="figure"><button type="button" data-img="' + esc(im.src) + '" data-title="' + esc(im.caption) + '" aria-label="Phóng to: ' + esc(im.caption) + '">' +
          '<img loading="lazy" src="' + esc(H.resolve(im.src)) + '" alt="' + esc(im.caption) + '"></button><figcaption>' + esc(im.caption) + "</figcaption></figure>";
      }).join("") + "</div>");
    if (c.readings && c.readings.length)
      add("tai-lieu", "Tài liệu đọc", '<div class="resource-list">' + c.readings.map(function (r) { return resource(r, r.type); }).join("") + "</div>");

    if (c.exams) {
      var ex = function (e, label) {
        if (!e) return "";
        return '<div class="exam"><div class="tag tag-gold">' + esc(label) + '</div><div class="weight" style="margin-top:12px">' + esc(e.weight) + "</div>" +
          '<small class="muted">trọng số điểm</small><dl>' +
          "<dt>Hình thức</dt><dd>" + esc(e.format) + "</dd>" +
          "<dt>Thời gian</dt><dd>" + esc(e.time) + "</dd>" +
          "<dt>Nội dung</dt><dd>" + H.rich(e.content) + "</dd>" +
          "<dt>Cách nộp</dt><dd>" + esc(e.submit) + "</dd></dl></div>";
      };
      add("kiem-tra", "Thông tin giữa kỳ và cuối kỳ", '<div class="exam-grid">' + ex(c.exams.midterm, "Giữa kỳ") + ex(c.exams.final, "Cuối kỳ") + "</div>" +
        '<p class="muted" style="margin-top:14px;font-size:.9rem">Trang nộp bài và đề chi tiết sẽ mở ở Đợt 3 (Assignments). Hiện tại nộp bài theo hướng dẫn của giảng viên trên lớp.</p>');
    }

    if (!c.exams && c.assessment && c.assessment.length)
      add("kiem-tra", "Kiểm tra và đánh giá", c.assessment.map(function (p) { return "<p>" + H.rich(p) + "</p>"; }).join(""));

    if (c.rubric && c.rubric.criteria) {
      var levels = c.rubric.levels || [];
      add("rubric", "Rubric tham khảo", '<p class="muted">' + esc(c.rubric.title || "") + "</p>" +
        '<div class="table-wrap"><table><thead><tr><th>Tiêu chí</th><th>Trọng số</th>' + levels.map(function (lv) { return "<th>" + esc(lv) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        c.rubric.criteria.map(function (cr) {
          return "<tr><td><b>" + esc(cr.name) + "</b></td><td>" + esc(cr.weight) + "</td>" + (cr.levels || []).map(function (d) { return "<td><small>" + esc(d) + "</small></td>"; }).join("") + "</tr>";
        }).join("") + "</tbody></table></div>");
    }

    if (TI) add("games", "Game ôn bài", '<p style="margin:0 0 14px">Trắc nghiệm 4 đáp án, Đúng/Sai và thử thách bấm giờ cho các bài đã học.</p>' +
      '<a class="btn btn-lime btn-sm" href="' + H.url("games/index.html#mon-" + encodeURIComponent(c.id)) + '">' + I.game.replace("<svg", '<svg width="16" height="16"') + " Chơi game ôn bài</a>");

    sections.forEach(function (sec) { if (sec.key === "chuong-bai") sec.html = sec.html.replace("<!--PROG-->", progBar()); });
    function progBar() {
      if (!cnt.total || (!TI && !cnt.done && !cnt.doing)) return "";
      var pct = Math.round(cnt.done / cnt.total * 100);
      var cur = cnt.cur ? '<span class="cp-cur"><i class="half" aria-hidden="true"></i>Lớp đang học: <b>' + esc(cnt.cur.title) + "</b></span>" : "";
      return '<div class="course-prog">' + cur + '<div class="cp-text"><span>Hoàn tất <b>' + cnt.done + "/" + cnt.total + "</b> bài" +
        (TI && cnt.doing ? " · đang học " + cnt.doing : "") + "</span>" + (TI ? "<small>Cô bấm HOÀN TẤT / ĐANG HỌC / CHƯA HỌC ở từng bài, sinh viên thấy nhãn ngay</small>" : "") +
        '</div><div class="cp-bar"><i style="width:' + pct + '%"></i></div></div>';
    }
    var toc = sections.map(function (s) { return '<a href="#' + s.key + '">' + esc(s.title) + "</a>"; }).join("");
    var chips = sections.map(function (s) { return '<a class="chip" href="#' + s.key + '">' + esc(s.title) + "</a>"; }).join("");

    main.innerHTML =
      '<section class="page-hero"><div class="container">' +
        '<nav class="breadcrumb" aria-label="Đường dẫn"><a href="' + H.url("index.html") + '">Trang chủ</a><span aria-hidden="true">/</span><a href="' + H.url("courses/index.html") + '">Môn học</a><span aria-hidden="true">/</span><span>' + esc(c.title || c.code) + "</span></nav>" +
        '<div class="hero-grid" style="gap:28px">' +
          "<div><span class=\"eyebrow\">" + esc(c.code) + " · " + esc(c.semester || "") + "</span><h1>" + esc(c.title) + '</h1><p class="lead">' + H.rich(c.tagline) + "</p>" +
          '<div class="btn-row" style="margin-top:22px"><a class="btn btn-gold" href="#chuong-bai">Xem các bài học ' + I.arrow + '</a></div></div>' +
          '<div class="figure" style="max-width:520px;width:100%;justify-self:center"><img src="' + esc(H.resolve(c.cover)) + '" alt=""></div>' +
        "</div>" +
      "</div></section>" +
      '<div class="container" style="padding-top:28px">' +
        '<nav class="chip-scroll toc-mobile" aria-label="Mục lục">' + chips + "</nav>" +
        '<div class="layout-side"><nav class="toc" aria-label="Mục lục">' + toc + "</nav><div>" + sections.map(function (s) { return s.html; }).join("") + "</div></div>" +
      "</div>";
    H.done(main);
    bind();
  }

  function bind() {
    H.bindVideos(main);
    H.reveal(main);
    H.$all("[data-pdf]", main).forEach(function (b) { b.addEventListener("click", function () { H.openPDF({ url: b.dataset.pdf, title: b.dataset.title }); }); });
    H.$all("[data-img]", main).forEach(function (b) { b.addEventListener("click", function () { H.openImage(b.dataset.img, b.dataset.title); }); });
    H.$all(".st-switch button", main).forEach(function (b) { b.addEventListener("click", function () { setStatus(b); }); });
    // đánh dấu mục đang xem trong mục lục
    var links = H.$all(".toc a", main);
    if ("IntersectionObserver" in window && links.length) {
      var obs = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id); });
        });
      }, { rootMargin: "-30% 0px -60% 0px" });
      H.$all(".block", main).forEach(function (b) { obs.observe(b); });
    }
  }

  // Máy giảng viên: bấm trạng thái → ghi vào Sheet (cột trang_thai) qua cổng
  function setStatus(btn) {
    var box = btn.parentNode, prev = box.querySelector('[aria-pressed="true"]'), val = btn.getAttribute("data-st");
    if (prev === btn || box.classList.contains("busy")) return;
    box.classList.add("busy");
    H.$all("button", box).forEach(function (x) { x.setAttribute("aria-pressed", String(x === btn)); });
    window.HA_SHEET.fetchGate("setstatus", "&lesson=" + encodeURIComponent(box.getAttribute("data-lesson")) + "&value=" + encodeURIComponent(val), 0, { timeout: 30000 })
      .then(function () { window.HA_SHEET.clearCache(); H.toast("Đã lưu: " + btn.textContent); })
      .catch(function (e) {
        H.$all("button", box).forEach(function (x) { x.setAttribute("aria-pressed", String(x === prev)); });
        H.toast("Chưa lưu được trạng thái: " + (e && e.message || "mạng chậm") + ". Thử lại.", "err");
      })
      .then(function () { box.classList.remove("busy"); });
  }

  function load() {
    var wrap = document.createElement("div");
    wrap.className = "container section";
    main.innerHTML = ""; main.appendChild(wrap);
    H.showLoading(wrap, "Đang tải nội dung môn học…");
    H.findCourse(id).then(function (meta) {
      if (!meta) {
        main.innerHTML = '<div class="container section"><div class="state error"><h3>Không có môn học này</h3><p>Đường link có thể bị gõ sai, hoặc môn đã được gỡ khỏi danh sách.</p><a class="btn btn-gold btn-sm" href="' + H.url("courses/index.html") + '">Xem danh sách môn</a></div></div>';
        return;
      }
      return H.loadJSON("content/" + id + ".json").then(render);
    }).catch(function (e) { H.showError(wrap, e.message, load); });
  }
  load();
})();
