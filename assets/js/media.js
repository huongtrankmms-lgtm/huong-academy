/* Thư viện Media: đọc content/media.json, lọc theo môn và loại */
(function () {
  "use strict";
  var H = window.HA, I = H.icons, esc = H.esc;
  var grid = H.$("#media-grid"), countEl = H.$("#media-count");
  var COURSES = { all: "Tất cả môn" }; // các môn được thêm từ content/courses.json
  var TYPES = { all: "Tất cả", video: "Video", audio: "Audio", image: "Hình ảnh", pdf: "PDF" };
  var TYPE_ICO = { video: I.film, audio: I.headphones, image: I.image, pdf: I.file };
  var items = [], TI = null;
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
      grid.innerHTML = TI || items.length ? '<div class="state" style="grid-column:1/-1"><h3>Chưa có mục nào</h3><p>Không có tài liệu khớp bộ lọc. Thử chọn “Tất cả”.</p></div>'
        : '<div class="state" style="grid-column:1/-1"><h3>Chưa có tài liệu nào được mở</h3></div>';
      return;
    }
    // GỌN: mỗi môn 1 thư mục, mỗi tài liệu 1 dòng nhỏ (không còn ô ảnh to trống)
    grid.className = "media-list";
    function row(it) {
      var i = items.indexOf(it), ico = '<span class="ml-ico">' + (it.type === "video" ? thumb(it) : (TYPE_ICO[it.type] || I.file)) + "</span>";
      var typeTag = '<span class="tag tag-gold ml-type">' + esc(TYPES[it.type] || it.type) + "</span>";
      if (it.locked) return '<div class="ml-row is-locked" aria-disabled="true"><span class="ml-ico">🔒</span><span class="ml-body"><b>' + esc(it.title) + "</b><small>bài chưa mở</small></span></div>";
      if (TI && it.type === "pdf") return '<div class="ml-row gv-media">' + ico + '<span class="ml-body"><b>' + esc(it.title) + "</b>" + typeTag + "</span>" +
        '<span class="gv-acts"><button class="btn btn-lime btn-sm" type="button" data-i="' + i + '">XEM</button><button class="btn btn-ghost btn-sm" type="button" data-share="' + i + '">CHIA SẺ CHO SV</button></span></div>';
      return '<button class="ml-row" type="button" data-i="' + i + '">' + ico + '<span class="ml-body"><b>' + esc(it.title) + "</b>" + typeTag +
        (it.sample ? '<span class="tag tag-sample">Nội dung mẫu</span>' : "") + (it.note ? "<small>" + esc(it.note) + "</small>" : "") + '</span><span class="ml-go">' + (it.type === "video" ? "▶ XEM" : "XEM") + "</span></button>";
    }
    var order = Object.keys(COURSES).filter(function (k) { return k !== "all"; }), groups = {};
    list.forEach(function (it) { var c = it.course || "khac"; (groups[c] = groups[c] || []).push(it); if (order.indexOf(c) < 0) order.push(c); });
    var shut = {}; try { shut = JSON.parse(localStorage.getItem("ha.mediaShut") || "{}") || {}; } catch (e) {}
    grid.innerHTML = order.filter(function (c) { return groups[c]; }).map(function (c) {
      return '<details class="gv-folder ml-folder" data-mf="' + esc(c) + '"' + (shut[c] ? "" : " open") + '><summary><span class="gv-folder-ic" aria-hidden="true">📁</span><span class="gv-folder-t">' +
        esc(COURSES[c] || c) + '</span><span class="tag">' + groups[c].length + ' MỤC</span><span class="gv-folder-chev" aria-hidden="true">▾</span></summary><div class="ml-rows">' +
        groups[c].map(row).join("") + "</div></details>";
    }).join("");
    H.$all(".ml-folder", grid).forEach(function (d) {
      d.addEventListener("toggle", function () { shut[d.getAttribute("data-mf")] = !d.open; try { localStorage.setItem("ha.mediaShut", JSON.stringify(shut)); } catch (e) {} });
    });
    // ảnh thumbnail trên nút: lớp phủ icon chỉ hiện khi ảnh lỗi
    H.$all(".ml-ico", grid).forEach(function (t) { var img = t.querySelector("img"); var ph = t.querySelector(".ph"); if (img && ph) { if (img.complete && !img.naturalWidth) { img.parentNode.removeChild(img); return; } ph.style.display = "none"; img.addEventListener("error", function () { img.remove(); ph.style.display = ""; }); } });
  }

  function open(it) {
    if (it.type === "video") {
      H.modal(it.title, H.videoHTML({ title: it.title, youtube: it.url, source: it.note, sample: it.sample }));
      H.bindVideos(H.$("#ha-modal"));
      var f = H.$("#ha-modal .video-facade"); if (f) f.click(); // người dùng đã bấm mở → phát luôn
    } else if (it.type === "image") {
      H.openImage(it.url, it.title);
    } else if (it.type === "pdf") {
      if (TI && H.driveId(it.url)) {
        // máy giảng viên: xem ngay bằng trình xem của Google Drive (cô là chủ file), không tải về
        var base = /presentation/.test(it.url) ? "https://docs.google.com/presentation/d/" : /document/.test(it.url) ? "https://docs.google.com/document/d/" : "https://drive.google.com/file/d/";
        H.modal(it.title, '<iframe class="pdf-frame" src="' + base + H.driveId(it.url) + '/preview" title="' + esc(it.title) + '"></iframe>');
      } else H.openPDF(it);
    } else if (it.type === "audio") {
      H.music.pauseForMedia();
      var m = H.modal(it.title, '<audio controls preload="metadata" src="' + esc(H.resolve(it.url)) + '"></audio><p class="muted" style="margin:12px 0 0;font-size:.88rem">' + esc(it.note || "") + "</p>",
        '<a class="btn btn-ghost btn-sm" href="' + esc(H.resolve(it.url)) + '" download>' + I.download + "Tải về</a>");
      var a = H.$("audio", m);
      a.addEventListener("error", function () { H.$(".modal-body", m).innerHTML = '<div class="state error"><h3>Không tải được file âm thanh</h3><p>File có thể đã bị đổi tên hoặc xóa. Hãy báo giảng viên.</p></div>'; });
      var p = a.play(); if (p && p.catch) p.catch(function () {});
    }
  }

  // Chia sẻ cho sinh viên (1 nút): mở bài chứa tài liệu này cho cả lớp (cột mo_cho_sv = Có) + chép link trang bài để dán vào Zalo.
  // Sinh viên chỉ xem được bài đã chia sẻ; bài khác vẫn khóa.
  function share(it) {
    var link = new URL(it.lesson ? H.url("courses/lesson.html?course=" + encodeURIComponent(it.course) + "&id=" + encodeURIComponent(it.lesson)) : H.url("media/index.html?course=" + encodeURIComponent(it.course)), location.href).href;
    var copied = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { copied = true; var c = H.$("#sh-copy"); if (c) c.textContent = "✓ ĐÃ CHÉP LINK"; }, function () {}); } catch (e) {}
    var m = H.modal("Chia sẻ cho sinh viên",
      '<p class="sh-status" style="margin:0 0 12px">' + (it.lesson ? "Đang mở bài này cho cả lớp…" : "Link trang tài liệu của môn:") + "</p>" +
      '<input class="input sh-link" readonly value="' + esc(link) + '" aria-label="Link gửi sinh viên" style="width:100%">' +
      '<p class="muted" style="margin:10px 0 0;font-size:.88rem">Dán link vào nhóm Zalo của lớp. Sinh viên chỉ xem được bài cô đã chia sẻ.</p>',
      '<button class="btn btn-lime btn-sm" type="button" id="sh-copy">CHÉP LINK</button>' + (navigator.share ? '<button class="btn btn-ghost btn-sm" type="button" id="sh-native">GỬI QUA…</button>' : ""));
    var inp = H.$(".sh-link", m), st = H.$(".sh-status", m);
    H.$("#sh-copy", m).addEventListener("click", function () {
      var btn = this; inp.select();
      var ok = function () { btn.textContent = "✓ ĐÃ CHÉP LINK"; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(ok, function () { try { document.execCommand("copy"); ok(); } catch (e) {} });
      else { try { document.execCommand("copy"); ok(); } catch (e) {} }
    });
    var nat = H.$("#sh-native", m); if (nat) nat.addEventListener("click", function () { navigator.share({ title: it.title, url: link }).catch(function () {}); });
    if (!it.lesson) return;
    var key = it.course + "/" + it.lesson, info = TI || {};
    if ((info.openAll || []).indexOf(key) >= 0) { st.innerHTML = "✓ Bài này <b>đã mở</b> cho cả lớp."; return; }
    window.HA_SHEET.fetchGate("setopen", "&lesson=" + encodeURIComponent(key) + "&value=" + encodeURIComponent("Có")).then(function () {
      if (info.openAll) info.openAll.push(key);
      st.innerHTML = "✓ Đã <b>mở bài này cho cả lớp</b> (khoảng 1 phút sau sinh viên thấy).";
    }).catch(function (e) { st.innerHTML = '<span style="color:#ffb0b0">Chưa mở được bài: ' + esc(e && e.message || "mạng chậm") + ". Cô bấm Chia sẻ lại nhé.</span>"; });
  }
  grid.addEventListener("click", function (e) {
    var sh = e.target.closest("[data-share]"); if (sh) { share(items[+sh.dataset.share]); return; }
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
      TI = window.HA_SHEET && window.HA_SHEET.teacherInfo && window.HA_SHEET.teacherInfo();
      if (!TI) items = items.filter(function (it) { return it.type !== "video"; });
      // sinh viên: trang gọn, không bộ lọc
      if (!TI) { var fl = H.$(".filters"); if (fl) fl.style.display = "none"; state.course = "all"; state.type = "all"; }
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
