/* Thư viện Media: đọc content/media.json, lọc theo môn và loại */
(function () {
  "use strict";
  var H = window.HA, I = H.icons, esc = H.esc;
  var grid = H.$("#media-grid"), countEl = H.$("#media-count");
  var COURSES = { all: "Tất cả môn" }; // các môn được thêm từ content/courses.json
  var TYPES = { all: "Tất cả", video: "Video", audio: "Audio", image: "Hình ảnh", pdf: "PDF" };
  var TYPE_ICO = { video: I.film, audio: I.headphones, image: I.image, pdf: I.file };
  var items = [];
  var state = { course: H.param("course") || "all", type: H.param("type") || "all" };
  if (!TYPES[state.type]) state.type = "all";

  function chips(host, map, key) {
    host.innerHTML = Object.keys(map).map(function (k) {
      return '<button class="chip" type="button" data-k="' + k + '" aria-pressed="' + (state[key] === k) + '">' + map[k] + "</button>";
    }).join("");
    host.addEventListener("click", function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return;
      state[key] = b.dataset.k;
      H.$all("[data-k]", host).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var q = new URLSearchParams();
      if (state.course !== "all") q.set("course", state.course);
      if (state.type !== "all") q.set("type", state.type);
      history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : ""));
      draw();
    });
  }

  function thumb(it) {
    if (it.type === "video") {
      var id = H.youtubeId(it.url);
      if (id) return '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + id + '/mqdefault.jpg"><span class="ph">' + I.film + "</span>";
    }
    if (it.type === "image") return '<img loading="lazy" alt="" src="' + esc(H.resolve(it.url)) + '"><span class="ph">' + I.image + "</span>";
    return '<span class="ph">' + (TYPE_ICO[it.type] || I.file) + "</span>";
  }

  function draw() {
    var list = items.filter(function (it) {
      return (state.course === "all" || it.course === state.course) && (state.type === "all" || it.type === state.type);
    });
    countEl.textContent = list.length ? list.length + " mục" : "";
    if (!list.length) {
      grid.innerHTML = '<div class="state" style="grid-column:1/-1"><h3>Chưa có mục nào</h3><p>Không có tài liệu khớp bộ lọc. Thử chọn “Tất cả”.</p></div>';
      return;
    }
    grid.innerHTML = list.map(function (it) {
      var i = items.indexOf(it);
      if (it.locked) return '<div class="card media-card is-locked" aria-disabled="true"><span class="thumb"><span class="ph" style="font-size:2rem">🔒</span><span class="type tag">Chưa mở</span></span>' +
        '<span class="body"><b>' + esc(it.title) + "</b><small>" + esc(COURSES[it.course] || it.course) + " · bài chưa mở</small></span></div>";
      return '<button class="card media-card" type="button" data-i="' + i + '">' +
        '<span class="thumb">' + thumb(it) + '<span class="type tag tag-gold">' + esc(TYPES[it.type] || it.type) + "</span>" + (it.sample ? '<span class="tag tag-sample media-sample">Nội dung mẫu</span>' : "") + "</span>" +
        '<span class="body"><b>' + esc(it.title) + "</b><small>" + esc(COURSES[it.course] || it.course) + (it.note ? " · " + esc(it.note) : "") + "</small></span></button>";
    }).join("");
    // ảnh thumbnail trên nút: lớp phủ icon chỉ hiện khi ảnh lỗi
    H.$all(".media-card .thumb", grid).forEach(function (t) { var img = t.querySelector("img"); var ph = t.querySelector(".ph"); if (img && ph) { if (img.complete && !img.naturalWidth) { img.parentNode.removeChild(img); return; } ph.style.display = "none"; img.addEventListener("error", function () { img.remove(); ph.style.display = ""; }); } });
  }

  function open(it) {
    if (it.type === "video") {
      H.modal(it.title, H.videoHTML({ title: it.title, youtube: it.url, source: it.note, sample: it.sample }));
      H.bindVideos(H.$("#ha-modal"));
      var f = H.$("#ha-modal .video-facade"); if (f) f.click(); // người dùng đã bấm mở → phát luôn
    } else if (it.type === "image") {
      H.openImage(it.url, it.title);
    } else if (it.type === "pdf") {
      H.openPDF(it);
    } else if (it.type === "audio") {
      H.music.pauseForMedia();
      var m = H.modal(it.title, '<audio controls preload="metadata" src="' + esc(H.resolve(it.url)) + '"></audio><p class="muted" style="margin:12px 0 0;font-size:.88rem">' + esc(it.note || "") + "</p>",
        '<a class="btn btn-ghost btn-sm" href="' + esc(H.resolve(it.url)) + '" download>' + I.download + "Tải về</a>");
      var a = H.$("audio", m);
      a.addEventListener("error", function () { H.$(".modal-body", m).innerHTML = '<div class="state error"><h3>Không tải được file âm thanh</h3><p>File có thể đã bị đổi tên hoặc xóa. Hãy báo giảng viên.</p></div>'; });
      var p = a.play(); if (p && p.catch) p.catch(function () {});
    }
  }

  grid.addEventListener("click", function (e) {
    var b = e.target.closest("[data-i]"); if (!b) return;
    open(items[+b.dataset.i]);
  });

  var chipsReady = false;
  function load() {
    H.showLoading(grid, "Đang tải thư viện…");
    Promise.all([H.loadJSON("content/media.json"), H.getCourses()]).then(function (r) {
      r[1].forEach(function (c) { COURSES[c.id] = c.title; });
      items = (r[0].items || []).filter(function (it) { return it && it.url && TYPES[it.type]; });
      // sinh viên không xem video ngoài lớp (video chỉ chiếu trên lớp); máy giảng viên thấy đủ
      var TI = window.HA_SHEET && window.HA_SHEET.teacherInfo && window.HA_SHEET.teacherInfo();
      if (!TI) items = items.filter(function (it) { return it.type !== "video"; });
      if (items.some(function (it) { return !COURSES[it.course]; })) COURSES.chung = "Chung";
      items.forEach(function (it) { if (!COURSES[it.course]) it.course = "chung"; });
      if (!COURSES[state.course]) state.course = "all";
      if (!chipsReady) {
        // chỉ hiện các loại đang có tài liệu (ẩn nút lọc trống)
        var used = { all: TYPES.all };
        Object.keys(TYPES).forEach(function (t) { if (t !== "all" && items.some(function (it) { return it.type === t; })) used[t] = TYPES[t]; });
        if (!used[state.type]) state.type = "all";
        chips(H.$("#f-course"), COURSES, "course"); chips(H.$("#f-type"), used, "type"); chipsReady = true;
      }
      H.done(grid);
      draw();
    }).catch(function (e) { countEl.textContent = ""; H.showError(grid, e.message, load); });
  }
  load();
})();
