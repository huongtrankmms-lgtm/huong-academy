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
        '<img src="' + esc(H.resolve(h.image || "assets/img/hero.svg")) + '" alt="' + esc(h.image_alt || "") + '" width="1600" height="680" fetchpriority="high">' +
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
    if (window.HA_SHEET && window.HA_SHEET.gate) {
      var row = H.$(".btn-row", heroEl), pb = document.createElement("button");
      pb.type = "button"; pb.className = "btn btn-blue"; pb.textContent = "NHẬP MÃ PIN";
      row.appendChild(pb);
      pb.addEventListener("click", pinModal);
    }
    H.$(".scroll-down", heroEl).addEventListener("click", function () { H.$("#courses").scrollIntoView({ behavior: "smooth" }); });
    var img = H.$(".lms-stage img", heroEl);
    img.addEventListener("error", function () { if (!/hero\.svg$/.test(img.src)) img.src = H.resolve("assets/img/hero.svg"); });
  }

  function pinModal() {
    var m = H.modal("Vào bài bằng mã PIN",
      '<p class="muted" style="margin:0">Gõ 6 số giảng viên đưa trên lớp.</p><input class="pin-input" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000" aria-label="Mã PIN"><p class="gv-err" role="alert" hidden></p>',
      '<button class="btn btn-lime btn-sm" type="button" data-go>VÀO BÀI</button>');
    var input = H.$(".pin-input", m), err = H.$(".gv-err", m), btn = H.$("[data-go]", m);
    try { input.focus(); } catch (e) {}
    function go() {
      if (input.value.replace(/\D/g, "").length !== 6 || btn.disabled) return;
      btn.disabled = true; btn.textContent = "ĐANG KIỂM TRA…"; err.hidden = true;
      window.HA_SHEET.unlock(input.value).then(function (lesson) {
        var p = lesson.split("/");
        location.href = H.url("courses/lesson.html?course=" + encodeURIComponent(p[0]) + "&id=" + encodeURIComponent(p[1]));
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = "VÀO BÀI";
        err.textContent = /không đúng|đã đóng|quá nhiều/i.test(e.message) ? e.message : "Không kiểm tra được mã. Kiểm tra mạng rồi thử lại.";
        err.hidden = false;
      });
    }
    btn.addEventListener("click", go);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    input.addEventListener("input", function () { if (input.value.replace(/\D/g, "").length === 6) go(); });
  }

  function render(home, courses) {
    renderHero(home.hero || {});
    courseEl.innerHTML = courses.length ? courses.map(H.courseCard).join("") :
      '<div class="state"><h3>Chưa có lớp học nào</h3><p>Giảng viên thêm môn trong file content/courses.json.</p></div>';
    H.done(courseEl);
    modEl.innerHTML = (home.modules || []).map(function (m, i) {
      return '<a class="card tile-card tilt reveal" style="transition-delay:' + (i * 80) + 'ms" href="' + esc(H.resolve(m.href)) + '">' +
        '<div class="tile tile-' + (i % 3 + 1) + '"><span class="tile-icon">' + (I[m.icon] || I.book) + "</span>" +
          '<h3 class="tile-word">' + esc(m.title) + "</h3>" + (m.soon ? '<span class="tag tag-soon">Đợt 2</span>' : "") + "</div>" +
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
    Promise.all([H.loadJSON("content/home.json"), H.getCourses()])
      .then(function (r) { render(r[0], r[1]); })
      .catch(function (e) {
        heroEl.innerHTML = '<div class="lms-top"><h1 class="lms-title">HUONG ACADEMY</h1><span class="pill-lms">PERSONAL LMS</span></div>';
        H.showError(courseEl, e.message, load);
        modEl.innerHTML = ""; howEl.innerHTML = "";
      });
  }
  load();
})();
