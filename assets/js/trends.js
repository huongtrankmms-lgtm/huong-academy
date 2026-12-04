/* XU HƯỚNG: thẻ video/bài viết dùng chung cho Trang chủ (4 mục mới nhất) và trang xu-huong/ (tất cả, lọc theo chủ đề).
   Dữ liệu: tab TAI_LIEU của Sheet, dòng có ma_mon = xu-huong (xem sheet.js). Cột thêm (không bắt buộc): chu_de, thoi_luong. */
(function () {
  "use strict";
  var H = window.HA, I = H.icons, esc = H.esc;
  function card(t, i) {
    var meta = '<span class="trend-meta">' + (t.topic ? '<span class="trend-topic">' + esc(t.topic) + "</span>" : "") + "</span>";
    if (t.type === "video") {
      var id = H.youtubeId(t.url);
      return '<button class="card media-card trend-card" type="button" data-t="' + i + '">' +
        '<span class="thumb"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + id + '/mqdefault.jpg"><span class="trend-play">' + I.play + "</span>" +
        '<span class="type tag tag-gold">Video</span>' + (t.duration ? '<span class="trend-dur">' + esc(t.duration) + "</span>" : "") + "</span>" +
        '<span class="body">' + meta + "<b>" + esc(t.title) + "</b>" + (t.note ? "<small>" + esc(t.note) + "</small>" : "") + "</span></button>";
    }
    var host = ""; try { host = new URL(t.url).hostname.replace(/^www\./, ""); } catch (e) {}
    return '<a class="card media-card trend-card" href="' + esc(t.url) + '" target="_blank" rel="noopener">' +
      '<span class="thumb"><span class="ph">' + I.book + '</span><span class="type tag tag-gold">Bài viết</span>' + (t.duration ? '<span class="trend-dur">' + esc(t.duration) + "</span>" : "") + "</span>" +
      '<span class="body">' + meta + "<b>" + esc(t.title) + "</b><small>" + esc(t.note || host) + (t.note && host ? " · " + esc(host) : "") + " ↗</small></span></a>";
  }
  function open(t) {
    var m = H.modal(t.title, H.videoHTML({ title: t.title, youtube: t.url, source: t.note || "YouTube", vi: true }));
    H.$(".modal-box", m).classList.add("trend-modal"); /* khung video lớn */
    H.bindVideos(H.$("#ha-modal"));
    var f = H.$("#ha-modal .video-facade"); if (f) f.click();
  }
  function draw(host, list) {
    host.innerHTML = list.map(card).join("");
    H.$all(".trend-card .thumb img", host).forEach(function (img) { img.addEventListener("error", function () { img.remove(); }); });
    host.onclick = function (e) { var b = e.target.closest("[data-t]"); if (b) open(list[+b.dataset.t]); };
  }
  function load() {
    if (!window.HA_SHEET || !window.HA_SHEET.load) return Promise.resolve([]);
    return window.HA_SHEET.load().then(function (d) {
      return (d && d.trends || []).filter(function (t) { return t.type === "link" || H.youtubeId(t.url); });
    });
  }
  window.HA_TRENDS = { load: load, draw: draw };

  // trang xu-huong/: tất cả mục + lọc theo chủ đề
  var grid = H.$("#trend-grid");
  if (!grid) return;
  var chipsEl = H.$("#f-topic"), countEl = H.$("#trend-count"), all = [], cur = "all";
  function render() {
    var list = cur === "all" ? all : all.filter(function (t) { return t.topic.toLowerCase() === cur; });
    countEl.textContent = list.length + " mục";
    if (!list.length) { grid.innerHTML = '<div class="state" style="grid-column:1/-1"><h3>Chưa có mục nào</h3></div>'; return; }
    draw(grid, list);
  }
  function go() {
    H.showLoading(grid, "Đang tải xu hướng…");
    load().then(function (list) {
      all = list; H.done(grid);
      var topics = [];
      all.forEach(function (t) { var k = t.topic.toLowerCase(); if (t.topic && !topics.some(function (x) { return x.k === k; })) topics.push({ k: k, label: t.topic }); });
      var fl = H.$(".filters");
      if (topics.length < 2) { if (fl) fl.style.display = "none"; }
      else {
        chipsEl.innerHTML = [{ k: "all", label: "Tất cả" }].concat(topics).map(function (x) {
          return '<button class="chip" type="button" data-k="' + esc(x.k) + '" aria-pressed="' + (x.k === cur) + '">' + esc(x.label) + "</button>";
        }).join("");
        chipsEl.onclick = function (e) {
          var b = e.target.closest("[data-k]"); if (!b) return;
          cur = b.dataset.k;
          H.$all("[data-k]", chipsEl).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          render();
        };
      }
      render();
    }).catch(function (e) { countEl.textContent = ""; H.showError(grid, e && e.message || "Không tải được", go); });
  }
  go();
})();
