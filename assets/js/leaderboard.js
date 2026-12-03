/* =========================================================
   HUONG ACADEMY – Bảng xếp hạng game (games/bang-xep-hang.html?bo=...&mode=timed|practice)
   - Ai cũng xem được TOP 10 (chỉ tên + điểm), tự cập nhật 10 giây/lần, chiếu toàn màn hình được.
   - Máy giảng viên (đã nhập mã ở Góc giảng viên): thêm bảng ĐẦY ĐỦ mọi lượt chơi
     (MSSV, họ tên, điểm, số câu đúng, thời gian, từng câu Đ/S), nút TẢI EXCEL và LÀM MỚI BẢNG.
   - Dữ liệu: tab BANG_XEP_HANG trong Sheet trò chơi (Cổng nội dung ghi, điểm do máy chủ cộng).
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc, I = H.icons;
  var stage = $("#stage"), bo = H.param("bo") || "", mode = H.param("mode") === "practice" ? "practice" : "timed";
  var isGV = false; try { isGV = !!localStorage.getItem("ha.gv") && !(window.HA_SHEET.asStudent && window.HA_SHEET.asStudent()); } catch (e) {}
  var timer = null, title = "", lastFull = null;

  if (!G.lb.ok()) { stage.innerHTML = '<div class="g-center"><h2>Chưa bật bảng xếp hạng</h2><p class="lead">Trang cần Cổng nội dung.</p></div>'; return; }

  H.showLoading(stage, "Đang tải…");
  G.load().then(function (d) {
    H.done(stage);
    var sets = (d && d.sets) || [];
    if (!bo) return pickSet(sets);
    var s = sets.filter(function (x) { return x.id === bo; })[0];
    title = s ? s.title : bo;
    document.title = "Bảng xếp hạng · " + title + " · HUONG ACADEMY";
    var crumb = $("#crumb-title"); if (crumb) crumb.textContent = "Bảng xếp hạng";
    board();
  }).catch(function () {
    H.showError(stage, "Không tải được danh sách trò chơi. Kiểm tra mạng rồi thử lại.", function () { location.reload(); });
  });

  function pickSet(sets) {
    stage.innerHTML = '<div class="g-center"><span class="eyebrow">Game Zone</span><h1>BẢNG XẾP HẠNG</h1><p class="lead">Chọn bộ câu hỏi</p></div>' +
      (sets.length ? '<div class="lb-pick">' + sets.map(function (s) {
        return '<a class="card lb-pick-item" href="bang-xep-hang.html?bo=' + encodeURIComponent(s.id) + '"><h3>' + esc(s.title) + '</h3><p class="muted">' + s.questions.length + " câu</p></a>";
      }).join("") + "</div>" : '<p class="muted g-center">Chưa có bộ câu hỏi nào đang mở.</p>');
  }

  function board() {
    stage.innerHTML =
      '<div class="q-top"><span class="q-count">🏆 Bảng xếp hạng</span><div class="q-tools">' +
        '<button class="icon-btn" type="button" id="lb-full" aria-label="Toàn màn hình" title="Chiếu toàn màn hình">' + I.expand + "</button></div></div>" +
      '<div class="g-center"><h1 class="lb-title">' + esc(title) + "</h1>" +
      '<div class="mode-tabs lb-tabs" role="tablist">' +
        '<button type="button" role="tab" data-m="timed" aria-selected="' + (mode === "timed") + '">⏱ THỬ THÁCH</button>' +
        '<button type="button" role="tab" data-m="practice" aria-selected="' + (mode === "practice") + '">📘 LUYỆN TẬP</button></div></div>' +
      '<div id="lb-top" class="lb-big" aria-live="polite"><p class="muted g-center">Đang tải…</p></div>' +
      '<p class="muted g-center lb-foot" id="lb-foot"></p>' +
      '<div class="btn-row" style="justify-content:center;margin-top:12px"><a class="btn btn-gold" href="play.html?bo=' + encodeURIComponent(bo) + '">' + I.arrow + " Chơi bộ này</a>" +
      '<a class="btn btn-ghost" href="index.html">Trò chơi khác</a></div>' +
      (isGV ? '<div class="lb-gv card" id="lb-gv"><span class="eyebrow">Chỉ máy giảng viên</span><h2>ĐIỂM <span class="hl">TỪNG BẠN</span></h2>' +
        '<p class="muted">Mọi lượt chơi từ lần làm mới gần nhất. Mỗi bạn có thể có nhiều lượt; bảng TOP 10 lấy lượt cao nhất.</p>' +
        '<div class="btn-row"><button class="btn btn-lime" type="button" id="lb-xlsx" disabled>⬇ TẢI EXCEL</button>' +
        '<button class="btn btn-ghost" type="button" id="lb-reload">TẢI LẠI</button>' +
        '<button class="btn btn-ghost" type="button" id="lb-reset">LÀM MỚI BẢNG (BUỔI MỚI)</button></div>' +
        '<div id="lb-table"><p class="muted">Đang tải…</p></div></div>' : "");
    $("#lb-full").addEventListener("click", function () { G.toggleFull(stage); });
    H.$all("[data-m]", stage).forEach(function (b) {
      b.addEventListener("click", function () {
        mode = b.getAttribute("data-m");
        H.$all("[data-m]", stage).forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
        try { history.replaceState(null, "", "?bo=" + encodeURIComponent(bo) + "&mode=" + mode); } catch (e) {}
        $("#lb-top").innerHTML = '<p class="muted g-center">Đang tải…</p>';
        loadTop(); if (isGV) loadFull();
      });
    });
    if (isGV) {
      $("#lb-reload").addEventListener("click", function () { loadTop(); loadFull(); });
      $("#lb-xlsx").addEventListener("click", excel);
      var armed = false, rb = $("#lb-reset");
      rb.addEventListener("click", function () {
        if (!armed) { armed = true; rb.textContent = "BẤM LẦN NỮA ĐỂ LÀM MỚI"; rb.classList.add("btn-danger"); setTimeout(function () { armed = false; rb.textContent = "LÀM MỚI BẢNG (BUỔI MỚI)"; rb.classList.remove("btn-danger"); }, 4000); return; }
        armed = false; rb.disabled = true; rb.textContent = "Đang làm mới…";
        G.lb.reset(bo).then(function (d) {
          if (!d.ok) throw new Error(d.error || "");
          H.toast("Đã làm mới bảng. Các lượt cũ vẫn còn trong Sheet (tab BANG_XEP_HANG).");
          loadTop(); loadFull();
        }).catch(function (e) { H.toast("Chưa làm mới được: " + (e && e.message || "mạng chậm") + ". Thử lại."); })
          .then(function () { rb.disabled = false; rb.textContent = "LÀM MỚI BẢNG (BUỔI MỚI)"; });
      });
      loadFull();
    }
    loadTop();
    clearInterval(timer);
    timer = setInterval(function () { if (!document.hidden) loadTop(); }, 10000);
  }

  function loadTop() {
    var m = mode;
    G.lb.top(bo, m).then(function (d) {
      if (m !== mode) return;
      var top = (d && d.top) || [], box = $("#lb-top");
      box.innerHTML = top.length ? '<ol class="lb-list lb-list-big">' + top.map(function (r, i) {
        return '<li class="r' + (i + 1) + '"><span class="lb-rank">' + (["🥇", "🥈", "🥉"][i] || i + 1) + '</span><span class="lb-n">' + esc(r.ten) +
          '</span><span class="lb-c">' + r.dung + "/" + r.tong + '</span><span class="lb-s">' + Number(r.diem).toLocaleString("vi-VN") + "</span></li>";
      }).join("") + "</ol>" : '<p class="lead g-center">Chưa có ai chơi. Vào chơi để lên bảng!</p>';
      $("#lb-foot").textContent = (d.players ? d.players + " người đã chơi · " : "") + "Tự cập nhật mỗi 10 giây" + (d.since ? " · tính từ " + new Date(d.since).toLocaleString("vi-VN") : "");
    }).catch(function () { $("#lb-foot").textContent = "Mạng chậm, đang thử lại…"; });
  }

  function loadFull() {
    var m = mode, box = $("#lb-table"), xb = $("#lb-xlsx");
    xb.disabled = true;
    G.lb.full(bo, m).then(function (d) {
      if (m !== mode) return;
      if (!d.ok) throw new Error(d.error || "");
      lastFull = d.rows || [];
      xb.disabled = !lastFull.length;
      box.innerHTML = lastFull.length ? '<div class="table-wrap"><table class="lb-table"><thead><tr><th>#</th><th>MSSV</th><th>Họ tên</th><th>Điểm</th><th>Đúng</th><th>Thời gian</th><th>Từng câu</th><th>Lúc chơi</th></tr></thead><tbody>' +
        lastFull.map(function (r, i) {
          return "<tr><td>" + (i + 1) + "</td><td>" + esc(r.mssv || "—") + "</td><td>" + esc(r.ten) + "</td><td><b>" + r.diem.toLocaleString("vi-VN") + "</b></td><td>" + r.dung + "/" + r.tong +
            "</td><td>" + fmtSec(r.giay) + '</td><td class="lb-tung">' + esc(r.tung) + "</td><td>" + (r.t ? new Date(r.t).toLocaleString("vi-VN") : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="muted">Chưa có lượt chơi nào.</p>';
    }).catch(function (e) {
      box.innerHTML = '<p class="muted">Không tải được bảng đầy đủ' + (e && e.message ? " (" + esc(e.message) + ")" : "") + '. Mở Góc giảng viên nhập lại mã rồi thử lại.</p>';
    });
  }
  function fmtSec(s) { s = Number(s) || 0; return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }

  function excel() {
    if (!lastFull || !lastFull.length || !window.HA_XLSX) return;
    var out = [["Hạng", "MSSV", "Họ tên", "Điểm", "Số câu đúng", "Số câu", "Thời gian chơi (giây)", "Từng câu", "Lúc chơi", "Bộ câu hỏi", "Chế độ"]];
    lastFull.forEach(function (r, i) {
      out.push([i + 1, String(r.mssv || ""), r.ten, r.diem, r.dung, r.tong, r.giay, r.tung, r.t ? new Date(r.t).toLocaleString("vi-VN") : "", title, mode === "timed" ? "Thử thách" : "Luyện tập"]);
    });
    window.HA_XLSX.download("bang-xep-hang-" + bo + "-" + new Date().toISOString().slice(0, 10) + ".xlsx", "Bảng xếp hạng", out, [6, 13, 26, 9, 11, 8, 12, 40, 20, 30, 11]);
  }
})();
