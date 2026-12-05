/* Trang Điểm danh
   - Máy sinh viên: ô nhập mã PIN + MSSV + họ tên (như cũ).
   - Máy giảng viên (đã nhập mã, không bật xem như SINH VIÊN): KHÔNG hiện ô của sinh viên.
     Thay bằng nút QR CUỐI BUỔI + danh sách sinh viên đã có mặt HÔM NAY (tự cập nhật),
     số đếm, và ai vắng nếu Sheet có tab DANH_SACH. */
(function () {
  "use strict";
  var H = window.HA, S = window.HA_SHEET, esc = H.esc;
  var box = document.getElementById("pin-box");
  if (!(S && S.gate)) {
    box.innerHTML = '<div class="state"><h3>Chưa mở điểm danh</h3><p style="margin:0">Giảng viên đang cài đặt. Bạn quay lại sau nhé.</p></div>';
    return;
  }
  var isTeacher = !!H.store.get("gv") && !(S.asStudent && S.asStudent());
  if (!isTeacher) {
    window.HA_PIN.render(box, { pin: (H.param("pin") || "").replace(/\D/g, "") });
    return;
  }

  /* ================= MÁY GIẢNG VIÊN ================= */
  var STUDENT_URL = "https://huongtrankmms-lgtm.github.io/huong-academy/";
  var card = box.closest(".pin-card") || box.parentNode;
  var lead = document.querySelector(".page-hero .lead");
  if (lead) lead.textContent = "Bấm QR cuối buổi · Xem ai đã có mặt hôm nay.";
  card.classList.remove("pin-card");
  card.classList.add("dd-gv");
  card.innerHTML =
    '<div class="dd-qr">' +
      '<label class="gv-field"><span>Bài vừa dạy</span><select id="dd-pick" disabled><option>Đang tải…</option></select></label>' +
      '<label class="gv-field"><span>Mã dùng trong</span><select id="dd-min"><option value="2">2 phút</option><option value="3">3 phút</option><option value="5">5 phút</option><option value="10">10 phút</option></select></label>' +
      '<button class="btn btn-lime" type="button" id="dd-go" disabled>📱 QR CUỐI BUỔI</button>' +
    "</div>" +
    '<div class="dd-head"><h2>CÓ MẶT HÔM NAY <span class="hl" id="dd-count">…</span></h2><span class="muted" id="dd-upd"></span></div>' +
    '<div class="btn-row dd-tools"><button type="button" class="btn btn-lime btn-sm" id="dd-csv">⬇ TẢI EXCEL HÔM NAY</button><a class="btn btn-ghost btn-sm" href="../giao-vien/#gv-lessons">📊 TỔNG HỢP CẢ MÔN (MỖI BẠN ĐI MẤY BUỔI)</a></div>' +
    '<div id="dd-list"><div class="state" role="status">Đang tải…</div></div>';

  var pick = document.getElementById("dd-pick"), minSel = document.getElementById("dd-min"), go = document.getElementById("dd-go");
  var listBox = document.getElementById("dd-list"), countEl = document.getElementById("dd-count"), updEl = document.getElementById("dd-upd");
  var state = null, pins = {};
  function gate(op, extra) { return S.fetchGate(op, extra); }
  function hm(t) { return new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }); }
  function lessonName(key) {
    var L = state && Object.keys(state.lessons).filter(function (k) { return k.toLowerCase() === key; }).map(function (k) { return state.lessons[k]; })[0];
    return L ? (L.number ? "Bài " + L.number : L.title) : key.split("/")[1];
  }
  function courseName(key) {
    var c = state && state.courses.filter(function (x) { return x.id === key.split("/")[0]; })[0];
    return c ? c.title : "";
  }

  /* ---- chọn bài + mở QR ---- */
  S.clearCache();
  S.load().then(function (d) {
    state = d;
    var info = S.teacherInfo && S.teacherInfo();
    if (info) info.pins.forEach(function (p) { pins[p.lesson] = p; });
    if (!d) throw new Error("Chưa đọc được danh sách bài");
    var html = "";
    d.courses.forEach(function (c) {
      var ls = [];
      (d.detail[c.id].chapters || []).forEach(function (ch) { (ch.lessons || []).forEach(function (l) { ls.push(l); }); });
      if (!ls.length) return;
      html += '<optgroup label="' + esc(c.title) + '">' + ls.map(function (l) {
        return '<option value="' + esc((c.id + "/" + l.id).toLowerCase()) + '">' + esc((l.number ? "Bài " + l.number + " – " : "") + l.title) + "</option>";
      }).join("") + "</optgroup>";
    });
    pick.innerHTML = html || "<option>Chưa có bài học</option>";
    var last = H.store.get("gvLast") || "";
    if (last && pick.querySelector('option[value="' + last.replace(/"/g, "") + '"]')) pick.value = last;
    pick.disabled = !html; go.disabled = !html;
    if (!info) { go.disabled = true; go.textContent = "MÃ GIẢNG VIÊN CHƯA ĐÚNG"; }
    drawList();
  }).catch(function (e) { pick.innerHTML = "<option>" + esc(e.message) + "</option>"; });
  minSel.value = H.store.get("gvMinutes", "5");
  minSel.onchange = function () { H.store.set("gvMinutes", minSel.value); };
  pick.onchange = function () { H.store.set("gvLast", pick.value); };
  go.onclick = function () {
    var key = pick.value, p = pins[key];
    H.store.set("gvLast", key);
    if (p && p.exp > Date.now()) { showPin(key); return; }
    go.disabled = true; go.textContent = "ĐANG MỞ…";
    gate("open", "&lesson=" + encodeURIComponent(key) + "&minutes=" + encodeURIComponent(minSel.value)).then(function (d) {
      pins[key] = d; showPin(key);
    }).catch(function (e) { H.toast("Không mở được: " + e.message, "err"); })
      .then(function () { go.disabled = false; go.textContent = "📱 QR CUỐI BUỔI"; });
  };

  function qrSVG(text) { var q = window.qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }
  function showPin(key) {
    var pin = pins[key]; if (!pin) return;
    var p = key.split("/"), link = STUDENT_URL + "courses/lesson.html?course=" + encodeURIComponent(p[0]) + "&id=" + encodeURIComponent(p[1]) + "&pin=" + pin.pin;
    var el = document.createElement("div"), timer;
    el.className = "pin-show"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Mã QR điểm danh cuối buổi");
    el.innerHTML = '<div class="ps-title">' + esc(lessonName(key) + " · " + courseName(key)) + "</div>" +
      '<div class="ps-row"><div class="ps-qr">' + qrSVG(link) + "</div>" +
      '<div><div class="ps-help">Quét QR bằng camera điện thoại<br>hoặc vào web → menu <b>Điểm danh</b>, gõ mã</div><div class="ps-pin">' + esc(pin.pin) + "</div>" +
      '<div class="ps-help">Còn <b class="ps-left">…</b> · Đã điểm danh: <b class="ps-count">0</b></div></div></div>' +
      '<div class="ps-names" aria-live="polite"></div>' +
      '<div class="btn-row"><button class="btn btn-lime" data-x>XONG</button><button class="btn btn-ghost" data-fs>TOÀN MÀN HÌNH</button></div>';
    document.body.appendChild(el);
    var left = el.querySelector(".ps-left"), cnt = el.querySelector(".ps-count"), names = el.querySelector(".ps-names"), poll, known = {};
    /* tên sinh viên hiện ra ngay khi các bạn điểm danh (như phòng chờ game), hỏi máy chủ mỗi 4 giây */
    function live() {
      gate("attendance", "&pin=" + encodeURIComponent(pin.pin)).then(function (d) {
        var seen = {}, rs = (d.rows || []).filter(function (r) { if (seen[r.mssv]) return false; seen[r.mssv] = 1; return true; });
        cnt.textContent = rs.length;
        names.innerHTML = rs.slice().reverse().map(function (r) { var n = !known[r.mssv]; known[r.mssv] = 1; return "<span" + (n ? ' class="is-new"' : "") + ">" + esc(r.ten || r.mssv) + "</span>"; }).join("");
      }).catch(function () {});
    }
    poll = setInterval(function () { if (pin.exp > Date.now() - 5000) live(); }, 4000); live();
    function tick() {
      var ms = pin.exp - Date.now();
      if (ms <= 0) { left.textContent = "0:00 (hết giờ)"; clearInterval(timer); return; }
      var s = Math.ceil(ms / 1000); left.textContent = Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
    }
    timer = setInterval(tick, 1000); tick();
    function bye() { clearInterval(timer); clearInterval(poll); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} el.remove(); document.removeEventListener("keydown", onKey); refresh(); }
    function onKey(e) { if (e.key === "Escape") bye(); }
    document.addEventListener("keydown", onKey);
    el.querySelector("[data-x]").addEventListener("click", bye);
    el.querySelector("[data-fs]").addEventListener("click", function () { try { el.requestFullscreen(); } catch (e) {} });
    refresh();
  }

  /* ---- danh sách có mặt hôm nay, tự cập nhật ---- */
  var lastRows = null, lastRoster = [], busy = false;
  function refresh() {
    if (busy) return; busy = true;
    gate("today").then(function (d) {
      lastRows = d.rows || []; lastRoster = d.roster || [];
      updEl.textContent = "Cập nhật lúc " + hm(Date.now());
      drawList();
    }).catch(function (e) {
      if (!lastRows) listBox.innerHTML = '<div class="state error"><h3>Chưa tải được danh sách</h3><p style="margin:0">' + esc(e.message) + "</p></div>";
    }).then(function () { busy = false; });
  }
  function drawList() {
    if (!lastRows) return;
    var seen = {}, rows = [];
    lastRows.forEach(function (r) { if (!seen[r.mssv]) { seen[r.mssv] = 1; rows.push(r); } });
    countEl.textContent = rows.length + (lastRoster.length ? "/" + lastRoster.length : "") + " bạn";
    /* chia theo BUỔI (mỗi lần mở QR = 1 buổi), buổi mới nhất ở trên; đổi "Bài vừa dạy" không làm mất danh sách */
    var groups = {}, order = [];
    lastRows.forEach(function (r) { if (!groups[r.pin]) { groups[r.pin] = []; order.push(r.pin); } if (!groups[r.pin].some(function (x) { return x.mssv === r.mssv; })) groups[r.pin].push(r); });
    var html = rows.length ?
      order.slice().reverse().map(function (pinNo) {
        var g = groups[pinNo], lop = g.filter(function (r) { return r.lop; }).map(function (r) { return r.lop; })[0] || "";
        return '<section class="dd-sess-card"><h3 class="dd-sess">' + esc(lessonName(g[0].lesson)) + " · " + esc(courseName(g[0].lesson)) + (lop ? " · LỚP " + esc(lop) : "") + " · MỞ LÚC " + hm(g[0].t) + ' · <span class="hl">' + g.length + " BẠN</span></h3>" +
          '<table class="gv-table"><thead><tr><th>#</th><th>MSSV</th><th>Họ và tên</th><th>Giờ</th></tr></thead><tbody>' +
          g.slice().reverse().map(function (r, i) {
            return "<tr><td>" + (g.length - i) + "</td><td>" + esc(r.mssv) + "</td><td>" + esc(r.ten) + (r.may === "GV" ? ' <small class="muted">(tay)</small>' : "") + "</td><td>" + hm(r.t) + "</td></tr>";
          }).join("") + "</tbody></table></section>";
      }).join("")
      : '<div class="state"><h3>Hôm nay chưa có ai điểm danh</h3><p style="margin:0">Cuối buổi cô bấm <b>QR CUỐI BUỔI</b>, tên sinh viên sẽ hiện ở đây.</p></div>';
    if (lastRoster.length) {
      var absent = lastRoster.filter(function (s) { return !seen[s.mssv]; });
      html += '<h3 class="dd-absent-h">VẮNG <span class="hl">' + absent.length + "</span></h3>" +
        (absent.length ? '<p class="dd-absent">' + absent.map(function (s) { return "<span>" + esc(s.ten || s.mssv) + ' <small>' + esc(s.mssv) + "</small></span>"; }).join("") + "</p>" : '<p class="muted">Đủ cả lớp.</p>');
    }
    listBox.innerHTML = html;
  }
  document.getElementById("dd-csv").onclick = function () {
    if (!lastRows || !lastRows.length) { H.toast("Hôm nay chưa có ai điểm danh.", "err"); return; }
    var q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var lines = [["STT", "MSSV", "Họ và tên", "Lớp", "Môn", "Bài", "Ngày", "Giờ", "Cách"].map(q).join(",")].concat(lastRows.map(function (r, i) {
      return [i + 1, r.mssv, r.ten, r.lop || "", courseName(r.lesson), lessonName(r.lesson), new Date(r.t).toLocaleDateString("vi-VN"), hm(r.t), r.may === "GV" ? "Tay" : "Quét QR"].map(q).join(",");
    }));
    var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "diem-danh-hom-nay-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  };
  refresh();
  setInterval(function () { if (!document.hidden) refresh(); }, 10000);
})();
