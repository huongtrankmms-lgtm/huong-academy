/* HUONG ACADEMY – Trang Games: danh sách bộ câu hỏi theo môn */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc;
  var box = $("#sets");
  function load() {
    H.showLoading(box, "Đang tải các bộ trò chơi…");
    Promise.all([G.load(), H.getCourses().catch(function () { return []; })]).then(function (res) {
      H.done(box);
      var teacher = G.isTeacher(), sets = res[0].sets || [], courses = res[1];
      // 06/12 (cô chốt): sinh viên chỉ vào game bằng GAME PIN / QR → trang Games bên SV chỉ còn nút JOIN GAME.
      // Chế độ tự chơi cũ (Luyện tập / Thử thách) được ẩn, code vẫn giữ: đặt SOLO = true để hiện lại.
      var SOLO = false;
      if (!teacher && !SOLO) {
        var hd = document.querySelector(".section-head"), br = box.previousElementSibling;
        if (hd) hd.style.display = "none"; if (br && br.classList.contains("btn-row")) br.style.display = "none";
        box.innerHTML = ""; return;
      }
      if (!sets.length && !teacher) {
        if (teacher) { box.innerHTML = '<div class="state soon"><h3>Chưa có bộ câu hỏi nào</h3><p style="margin:0">Thêm câu hỏi vào tab TRO_CHOI của Sheet trò chơi.</p></div>'; return; }
        // sinh viên, chưa có bộ nào mở: chỉ 1 dòng thông báo (cô duyệt 04/12), không nút bảng xếp hạng
        var row = box.previousElementSibling; if (row && row.classList.contains("btn-row")) row.style.display = "none";
        box.innerHTML = '<div class="state"><h3>GIẢNG VIÊN SẼ MỞ TRÒ CHƠI TRÊN LỚP</h3></div>'; return;
      }
      var order = courses.map(function (c) { return c.id; });
      var groups = {};
      sets.forEach(function (s) { (groups[s.course] = groups[s.course] || []).push(s); });
      var keys = Object.keys(groups).sort(function (a, b) {
        var ia = order.indexOf(a), ib = order.indexOf(b);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
      });
      // máy giảng viên: mỗi môn là 1 thư mục đóng/mở (đủ mọi môn, kể cả môn chưa có bộ nào)
      if (teacher) order.forEach(function (id) { if (keys.indexOf(id) < 0) keys.push(id); });
      keys.sort(function (a, b) { var ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
      var shut = {}; try { shut = JSON.parse(H.store.get("gameShut") || "{}") || {}; } catch (e) {}
      box.innerHTML = keys.map(function (k) {
        var c = courses.filter(function (x) { return x.id === k; })[0], list = groups[k] || [];
        if (teacher) return '<details class="gv-folder gm-folder" data-mf="' + esc(k) + '" id="mon-' + esc(k) + '"' + (shut[k] ? "" : " open") + '><summary><span class="gv-folder-ic" aria-hidden="true">🎮</span><span class="gv-folder-t">' +
          esc(c ? c.title : "Chung") + '</span><span class="tag">' + list.length + ' BỘ</span><span class="gv-folder-chev" aria-hidden="true">▾</span></summary><div class="gm-body">' +
          (list.length ? '<div class="set-list">' + list.map(card).join("") + "</div>" : '<p class="dd-empty">CHƯA CÓ BỘ CÂU HỎI</p>') +
          '<a class="btn btn-lime gm-add" href="sua-bo.html?moi=1&mon=' + encodeURIComponent(k) + '">＋ THÊM BỘ CÂU HỎI</a></div></details>';
        return '<div class="course-block" id="mon-' + esc(k) + '"><h2>' + esc(c ? c.title : "Chung") + '</h2><div class="set-list">' + list.map(card).join("") + "</div></div>";
      }).join("");
      function card(s) {
            // sinh viên: bộ chưa mở chỉ hiện tên + 🔒, không bấm vào được
            if (s.locked) return ""; // sinh viên: bộ chưa mở thì không hiện gì
            var n = s.questions.length, tf = s.questions.filter(function (q) { return q.type === "tf"; }).length;
            var kind = tf === n ? "Đúng/Sai" : tf ? "4 đáp án + Đúng/Sai" : "4 đáp án";
            var best = Number(H.store.get("best." + s.id, "0"));
            // sinh viên: chỉ tên bộ + nút chơi
            var card = '<a class="card set-card tilt" href="play.html?bo=' + encodeURIComponent(s.id) + '"><h3>' + esc(s.title) + "</h3>" +
              (teacher ? '<div class="meta"><span>' + n + " câu</span><span>" + kind + "</span>" + (best ? "<span>🏆 " + best.toLocaleString("vi-VN") + "</span>" : "") + "</div>" : "") +
              '<span class="go">' + (teacher ? "Xem / chiếu →" : "Chơi ngay →") + "</span></a>";
            if (!teacher) return card;
            if (!SOLO) return '<div class="set-wrap"><div class="card set-card"><h3>' + esc(s.title) + '</h3><div class="meta"><span>' + n + " câu</span><span>" + kind + "</span></div></div>" +
              '<a class="btn btn-lime btn-sm gm-live" href="live.html?bo=' + encodeURIComponent(s.id) + '">▶ LIVE</a>' +
              '<a class="btn btn-ghost btn-sm gm-live" href="thu-live.html?bo=' + encodeURIComponent(s.id) + '">👁 PREVIEW</a>' +
              '<a class="btn btn-ghost btn-sm gm-live gm-edit" href="sua-bo.html?bo=' + encodeURIComponent(s.id) + '">✏️ SỬA NỘI DUNG</a>' +
              '<button type="button" class="btn btn-ghost btn-sm gm-del" data-del="' + esc(s.id) + '" data-t="' + esc(s.title) + '">🗑 GỠ BỘ</button></div>';
            // máy giảng viên: công tắc MỞ | KHÓA cho sinh viên
            return '<div class="set-wrap">' + card + '<div class="st-switch game-switch" role="group" aria-label="Cho sinh viên chơi bộ ' + esc(s.title) + '" data-bo="' + esc(s.id) + '">' +
              '<button type="button" data-on="1" aria-pressed="' + !!s.open + '">🔓 Mở cho SV</button><button type="button" data-on="0" aria-pressed="' + !s.open + '">🔒 Khóa</button></div>' +
              '<a class="btn btn-lime btn-sm gm-live" href="live.html?bo=' + encodeURIComponent(s.id) + '">▶ LIVE</a>' +
              '<a class="btn btn-ghost btn-sm gm-live" href="thu-live.html?bo=' + encodeURIComponent(s.id) + '">👁 PREVIEW</a>' +
              '<a class="btn btn-ghost btn-sm gm-live gm-edit" href="sua-bo.html?bo=' + encodeURIComponent(s.id) + '">✏️ SỬA NỘI DUNG</a>' +
              '<button type="button" class="btn btn-ghost btn-sm gm-del" data-del="' + esc(s.id) + '" data-t="' + esc(s.title) + '">🗑 GỠ BỘ</button></div>';
      }
      H.$all(".gm-folder", box).forEach(function (d) {
        d.addEventListener("toggle", function () { shut[d.getAttribute("data-mf")] = !d.open; H.store.set("gameShut", JSON.stringify(shut)); });
      });
      H.reveal(box);
      H.$all(".gm-del", box).forEach(function (b) { b.addEventListener("click", function () { removeSet(b); }); });
      H.$all(".game-switch button", box).forEach(function (b) { b.addEventListener("click", function () { toggle(b); }); });
      // đến từ trang môn (#mon-printing): cuộn tới đúng môn
      var hit = location.hash && document.getElementById(location.hash.slice(1));
      if (hit && hit.tagName === "DETAILS") hit.open = true;
      if (hit) setTimeout(function () { hit.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    }).catch(function () {
      H.showError(box, "Không tải được danh sách trò chơi.", load);
    });
  }
  function removeSet(btn) {
    var t = btn.getAttribute("data-t");
    if (!window.confirm("Gỡ bộ \"" + t + "\" khỏi web?\n\nCác câu hỏi sẽ vào THÙNG RÁC (Góc giảng viên → QUẢN LÝ), khôi phục lại được.")) return;
    H.$all(".gm-del", box).forEach(function (x) { x.disabled = true; });
    G.removeSet(btn.getAttribute("data-del"), function (i, n) { btn.textContent = "ĐANG GỠ " + i + "/" + n + "…"; })
      .then(function () { H.toast("Đã gỡ bộ " + t); load(); })
      .catch(function (e) { H.toast("Chưa gỡ xong: " + (e && e.message || "mạng chậm") + ". Bấm lại để gỡ nốt.", "err"); load(); });
  }
  function toggle(btn) {
    var sw = btn.parentNode, prev = sw.querySelector('[aria-pressed="true"]'), on = btn.getAttribute("data-on") === "1";
    if (prev === btn || sw.classList.contains("busy")) return;
    sw.classList.add("busy");
    H.$all("button", sw).forEach(function (x) { x.setAttribute("aria-pressed", String(x === btn)); });
    G.setOpen(sw.getAttribute("data-bo"), on).then(function () { H.toast(on ? "Đã MỞ bộ này cho sinh viên" : "Đã KHÓA bộ này"); })
      .catch(function (e) {
        H.$all("button", sw).forEach(function (x) { x.setAttribute("aria-pressed", String(x === prev)); });
        H.toast("Chưa lưu được: " + (e && e.message || "mạng chậm") + ". Thử lại.", "err");
      }).then(function () { sw.classList.remove("busy"); });
  }
  load();
})();
