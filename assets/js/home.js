/* Trang chủ (theo mẫu PERSONAL LMS): đọc content/home.json + content/courses.json */
(function () {
  "use strict";
  var H = window.HA, I = H.icons, esc = H.esc;
  var heroEl = H.$("#hero"), courseEl = H.$("#course-grid"), modEl = H.$("#module-grid"), howEl = H.$("#howto");
  var DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M5 13l7 7 7-7"/></svg>';

  function renderHero(h) {
    heroEl.innerHTML =
      '<div class="lms-top"><h1 class="lms-title">' + esc(h.title || "HUONG ACADEMY") + "</h1>" +
        (h.badge ? '<span class="pill-lms">' + esc(h.badge) + "</span>" : "") + "</div>" +
      (h.subtitle ? '<p class="lms-sub">' + esc(h.subtitle) + "</p>" : "") +
      '<div class="stage-wrap"><div class="lms-stage tilt tilt-soft">' +
        '<img src="' + esc(H.resolve(h.image || "assets/img/hero.svg")) + '" alt="' + esc(h.image_alt || "") + '" width="1376" height="618" fetchpriority="high">' +
      "</div></div>" +
      '<div class="lms-bottom"><div>' +
        '<p class="lms-tagline">' + esc(h.tagline_1 || "") + ' <span class="hl">' + esc(h.tagline_2 || "") + "</span></p>" +
        '<ul class="pillars">' + (h.pillars || []).map(function (p) { return "<li><b>" + esc(p) + "</b></li>"; }).join("") + "</ul>" +
        '<div class="btn-row">' +
          (h.primary ? '<a class="btn btn-lime" href="' + esc(H.resolve(h.primary.href)) + '">' + esc(h.primary.label) + I.arrow + "</a>" : "") +
          (h.secondary ? '<a class="btn btn-ghost" href="' + esc(H.resolve(h.secondary.href)) + '">' + I.clock + esc(h.secondary.label) + "</a>" : "") +
        "</div></div>" +
        '<button class="scroll-down" type="button" aria-label="Xem các lớp học">' + DOWN + "</button>" +
      "</div>";
    H.done(heroEl);
    // Kiểu Kahoot: sinh viên gõ mã PIN giảng viên đưa trên lớp là vào thẳng bài đó
    if (window.HA_SHEET && window.HA_SHEET.gate && window.HA_PIN) {
      var row = H.$(".btn-row", heroEl), pb = document.createElement("a");
      pb.className = "btn btn-blue"; pb.textContent = "ĐIỂM DANH"; pb.href = H.url("diem-danh/index.html");
      row.appendChild(pb);
    }
    H.$(".scroll-down", heroEl).addEventListener("click", function () { H.$("#courses").scrollIntoView({ behavior: "smooth" }); });
    var img = H.$(".lms-stage img", heroEl);
    img.addEventListener("error", function () {
      // ảnh .webp lỗi (máy rất cũ) → thử bản .jpg cùng tên, rồi mới về hình vẽ sẵn
      if (/\.webp$/.test(img.src)) img.src = img.src.replace(/\.webp$/, ".jpg");
      else if (!/hero\.svg$/.test(img.src)) img.src = H.resolve("assets/img/hero.svg");
    });
  }

  // Thông báo từ tab THONG_BAO của Sheet (cô tự ghi, không cần sửa code)
  function renderNotices() {
    if (!window.HA_SHEET || !window.HA_SHEET.load) return;
    window.HA_SHEET.load().then(function (d) {
      var list = d && d.notices || [];
      if (!list.length) return;
      var box = document.createElement("div");
      box.className = "container notice-box";
      box.setAttribute("role", "status");
      box.innerHTML = list.map(function (n) {
        var lk = /^https:\/\//i.test(String(n.link || "").trim()) ? ' <a href="' + esc(String(n.link).trim()) + '" target="_blank" rel="noopener">XEM →</a>' : "";
        return '<p class="notice">📣 ' + (n.ngay ? "<b>" + esc(n.ngay) + "</b> · " : "") + H.rich(n.noi_dung) + lk + "</p>";
      }).join("");
      var sec = H.$("#courses");
      sec.insertBefore(box, sec.firstChild);
    }).catch(function () {});
  }

  // Khu XU HƯỚNG: 4 mục mới nhất (tab TAI_LIEU, ma_mon = xu-huong) + nút XEM TẤT CẢ sang trang xu-huong/
  var TREND_HOME = 10; // trang chủ: 5 video một hàng trên laptop, nhiều hơn thì kéo ngang
  function renderTrends() {
    var sec = H.$("#trends"), row = H.$("#trend-row"), more = H.$("#trend-more");
    if (!sec || !row || !window.HA_TRENDS) return;
    window.HA_TRENDS.load().then(function (list) {
      if (!list.length) { sec.hidden = !H.$(".xh-add", sec); return; }
      window.HA_TRENDS.draw(row, list.slice(0, TREND_HOME));
      if (more) more.innerHTML = '<a class="btn btn-lime" href="' + H.url("xu-huong/index.html") + '">XEM TẤT CẢ (' + list.length + ")" + I.arrow + "</a>";
      sec.hidden = false;
      if (location.hash === "#trends") setTimeout(function () { sec.scrollIntoView({ behavior: "smooth" }); }, 50);
    }).catch(function () { sec.hidden = !H.$(".xh-add", sec); });
  }

  // Phần đầu trang (ảnh lớn, ô chức năng, hướng dẫn) hiện ngay khi có home.json,
  // không chờ cổng Apps Script (2–5 giây). Danh sách môn học điền vào sau.
  function renderCourses(courses) {
    courseEl.innerHTML = courses.length ? courses.map(H.courseCard).join("") :
      '<div class="state"><h3>Chưa có lớp học nào</h3><p>Giảng viên thêm môn trong file content/courses.json.</p></div>';
    H.done(courseEl);
    H.reveal(document);
  }
  function renderTop(home) {
    renderHero(home.hero || {});
    renderNotices();
    renderTrends();
    modEl.innerHTML = (home.modules || []).map(function (m, i) {
      return '<a class="card tile-card tilt reveal" style="transition-delay:' + (i * 80) + 'ms" href="' + esc(H.resolve(m.href)) + '">' +
        '<div class="tile tile-' + (i % 3 + 1) + '"><span class="tile-icon">' + (I[m.icon] || I.book) + "</span>" +
          '<h3 class="tile-word">' + esc(m.title) + "</h3>" + "" + "</div>" +
        '<div class="tile-foot"><p>' + esc(m.text || "") + '</p><span class="arrow">' + I.arrow + "</span></div></a>";
    }).join("");
    var hw = home.howto;
    howEl.innerHTML = hw ? '<div class="card reveal" style="padding:28px">' +
      "<h2>" + esc(hw.title) + "</h2>" +
      '<ol style="margin:14px 0 0">' + (hw.steps || []).map(function (s) { return "<li>" + H.rich(s) + "</li>"; }).join("") + "</ol></div>" : "";
    H.reveal(document);
  }

  function load() {
    H.showLoading(courseEl, "Đang tải danh sách lớp học…");
    var homeP = H.loadJSON("content/home.json"), top = false;
    homeP.then(function (home) { renderTop(home); top = true; }, function () {});
    Promise.all([homeP, H.getCourses()])
      .then(function (r) { if (!top) { renderTop(r[0]); top = true; } renderCourses(r[1]); })
      .catch(function (e) {
        if (!top) {
          heroEl.innerHTML = '<div class="lms-top"><h1 class="lms-title">HUONG ACADEMY</h1><span class="pill-lms">PERSONAL LMS</span></div>';
          modEl.innerHTML = ""; howEl.innerHTML = "";
        }
        H.showError(courseEl, e.message, load);
      });
  }
  load();
})();
