/* Trang Điểm danh
   - Máy sinh viên: ô nhập mã PIN + MSSV + họ tên (như cũ).
   - Máy giảng viên (đã nhập mã, không bật xem như SINH VIÊN): KHÔNG hiện ô của sinh viên.
     Thay bằng nút QR CUỐI BUỔI + danh sách sinh viên đã có mặt HÔM NAY (tự cập nhật),
     số đếm, và ai vắng nếu Sheet có tab DANH_SACH. */
(function () {
  "use strict";
  var H = window.HA, S = window.HA_SHEET, esc = H.esc;
  var MAX_MISS = 0.3; // được nghỉ tối đa 30% số buổi của môn
  var RULE_HTML = '<p class="dd-rule">⚠️ Mỗi bạn chỉ được nghỉ tối đa <b>30% số buổi</b> của môn. Nghỉ quá 30% sẽ bị <b>cấm thi, phải học lại môn này</b>.</p>';
  var box = document.getElementById("pin-box");
  if (!(S && S.gate)) {
    box.innerHTML = '<div class="state"><h3>Chưa mở điểm danh</h3><p style="margin:0">Giảng viên đang cài đặt. Bạn quay lại sau nhé.</p></div>';
    return;
  }
  var isTeacher = !!H.store.get("gv") && !(S.asStudent && S.asStudent());
  if (!isTeacher) {
    window.HA_PIN.render(box, { pin: (H.param("pin") || "").replace(/\D/g, "") });
    /* Sinh viên: nhắc quy định nghỉ tối đa 30% + số buổi đã đi / đã nghỉ của CHÍNH MÌNH (máy này) */
    var mine = document.createElement("div");
    mine.className = "dd-mine";
    mine.innerHTML = RULE_HTML + '<div id="dd-mine-list"></div><div id="dc-mine-list"></div>';
    (box.closest(".pin-card") || box).insertAdjacentElement("afterend", mine);
    Promise.all([S.fetchGate("myatt"), S.load().catch(function () { return null; })]).then(function (res) {
      var list = (res[0] && res[0].mon) || [], d = res[1];
      if (!list.length) return;
      function cname(id) { var c = d && d.courses.filter(function (x) { return x.id === id; })[0]; return c ? c.title : id; }
      document.getElementById("dd-mine-list").innerHTML = '<h2 class="dd-mine-h">ĐIỂM DANH CỦA BẠN</h2>' + list.map(function (m) {
        var pct = m.tong ? m.vang / m.tong : 0, over = pct > MAX_MISS;
        return '<div class="dd-mine-card' + (over ? " is-over" : "") + '"><div class="dd-mine-t">' + esc(cname(m.mon)) + (m.lop ? " · LỚP " + esc(m.lop) : "") + '</div>' +
          '<div class="dd-mine-who">' + esc(m.ten) + " · " + esc(m.mssv) + "</div>" +
          '<div class="dd-mine-n"><span>ĐÃ ĐI <b class="dd-ok">' + m.di + "/" + m.tong + '</b> buổi</span><span>ĐÃ NGHỈ <b class="dd-miss">' + m.vang + "</b> buổi (" + Math.round(pct * 100) + "%)</span></div>" +
          (over ? '<p class="dd-mine-warn">Bạn đã nghỉ QUÁ 30% số buổi. Gặp Giảng viên ngay.</p>' : "") + "</div>";
      }).join("") + '<p class="muted" style="margin-top:10px">Số buổi tính theo các buổi Giảng viên đã điểm danh đến hôm nay.</p>';
    }).catch(function () {});
    /* ĐIỂM CỘNG CỦA BẠN (06/12): mỗi lần Giảng viên cộng = 1 dòng ngày + lý do. Chỉ thấy điểm của mình. */
    Promise.all([S.fetchGate("mydc"), S.load().catch(function () { return null; })]).then(function (res) {
      var list = (res[0] && res[0].list) || [], d = res[1];
      if (!list.length) return;
      function cname(id) { var c = d && d.courses.filter(function (x) { return x.id === id; })[0]; return c ? c.title : id; }
      function dm(t) { var x = new Date(t); return ("0" + x.getDate()).slice(-2) + "/" + ("0" + (x.getMonth() + 1)).slice(-2); }
      document.getElementById("dc-mine-list").innerHTML = '<h2 class="dd-mine-h">ĐIỂM CỘNG CỦA BẠN</h2>' + list.map(function (m) {
        return '<div class="dc-mine-card"><div class="dd-mine-t">' + esc(cname(m.mon)) + (m.lop ? " · LỚP " + esc(m.lop) : "") + "</div>" +
          '<div class="dd-mine-who">' + esc(m.ten) + " · " + esc(m.mssv) + "</div>" +
          '<div class="dc-mine-tot">' + (m.tong > 0 ? "+" : "") + m.tong + "</div>" +
          '<table class="dc-mine-tbl"><tbody>' + m.rows.map(function (r) { return "<tr><td>" + dm(r.t) + "</td><td>" + esc(r.ly_do) + "</td><td>" + (r.diem > 0 ? "+" : "") + r.diem + "</td></tr>"; }).join("") + "</tbody></table></div>";
      }).join("") + '<p class="muted" style="margin-top:10px">Chỉ Giảng viên cộng hoặc sửa được điểm cộng.</p>';
    }).catch(function () {});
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
    '<div class="dd-tabs" id="dd-tabs" role="tablist"></div>' +
    '<div class="dd-qr">' +
      '<label class="gv-field"><span>Bài vừa dạy</span><select id="dd-pick" disabled><option>Đang tải…</option></select></label>' +
      '<label class="gv-field"><span>Mã dùng trong</span><select id="dd-min"><option value="2">2 phút</option><option value="3">3 phút</option><option value="5">5 phút</option><option value="10">10 phút</option></select></label>' +
      '<button class="btn btn-lime" type="button" id="dd-go" disabled>📱 QR CUỐI BUỔI</button>' +
    "</div>" +
    '<div class="btn-row dd-tools"><button type="button" class="btn btn-lime btn-sm" id="dd-xls">⬇ TẢI EXCEL CẢ MÔN</button><button type="button" class="btn btn-ghost btn-sm" id="dd-csv">⬇ EXCEL HÔM NAY</button></div>' +
    '<div id="dd-stats" class="dd-stats"></div>' +
    '<div class="dd-head"><h2><span id="dd-title">CÓ MẶT HÔM NAY</span> <span class="hl" id="dd-count">…</span></h2><span class="muted" id="dd-upd"></span></div>' +
    '<div id="dd-list"><div class="state" role="status">Đang tải…</div></div>';

  var pick = document.getElementById("dd-pick"), minSel = document.getElementById("dd-min"), go = document.getElementById("dd-go");
  var listBox = document.getElementById("dd-list"), countEl = document.getElementById("dd-count"), updEl = document.getElementById("dd-upd");
  var state = null, pins = {}, courseOpts = {}, tabsBox = document.getElementById("dd-tabs");
  function setCourse(cid, want, quiet) {
    if (!cid || !courseOpts[cid]) { pick.innerHTML = "<option>Chưa có bài học</option>"; return; }
    pick.innerHTML = courseOpts[cid];
    var keep = want && want.split("/")[0] === cid ? want : H.store.get("gvLast:" + cid, "");
    if (keep && pick.querySelector('option[value="' + keep.replace(/"/g, "") + '"]')) pick.value = keep;
    H.$all(".dd-tab", tabsBox).forEach(function (b) { var on = b.getAttribute("data-cid") === cid; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    H.store.set("gvLast", pick.value); H.store.set("gvLast:" + cid, pick.value);
    if (!quiet) { drawList(); loadStats(); }
  }
  tabsBox.addEventListener("click", function (e) { var b = e.target.closest(".dd-tab"); if (b) setCourse(b.getAttribute("data-cid")); });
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
    /* CHIA THEO MÔN (05/12): chọn môn ở hàng nút trên cùng → ô bài, danh sách, thống kê, Excel chỉ của môn đó */
    var html = "";
    d.courses.forEach(function (c) {
      var ls = [];
      (d.detail[c.id].chapters || []).forEach(function (ch) { (ch.lessons || []).forEach(function (l) { ls.push(l); }); });
      if (!ls.length) return;
      courseOpts[c.id] = ls.map(function (l) {
        return '<option value="' + esc((c.id + "/" + l.id).toLowerCase()) + '">' + esc((l.number ? "Bài " + l.number + " – " : "") + l.title) + "</option>";
      }).join("");
      html += '<button type="button" class="dd-tab" role="tab" data-mf="' + esc(c.id) + '" data-cid="' + esc(c.id) + '">' + esc(c.title) + "</button>";
    });
    tabsBox.innerHTML = html;
    var last = H.store.get("gvLast") || "", cid0 = last.split("/")[0];
    setCourse(courseOpts[cid0] ? cid0 : Object.keys(courseOpts)[0], last, true);
    pick.disabled = !html; go.disabled = !html;
    if (!info) { go.disabled = true; go.textContent = "MÃ GIẢNG VIÊN CHƯA ĐÚNG"; }
    drawList(); loadStats();
  }).catch(function (e) { pick.innerHTML = "<option>" + esc(e.message) + "</option>"; });
  minSel.value = H.store.get("gvMinutes", "5");
  minSel.onchange = function () { H.store.set("gvMinutes", minSel.value); };
  pick.onchange = function () { H.store.set("gvLast", pick.value); H.store.set("gvLast:" + pick.value.split("/")[0], pick.value); drawList(); loadStats(); };
  go.onclick = function () {
    var key = pick.value, p = pins[key];
    H.store.set("gvLast", key);
    if (p && p.exp > Date.now()) { showPin(key); return; }
    go.disabled = true; go.textContent = "ĐANG MỞ…";
    var lop = H.store.get("gvLop:" + key.split("/")[0], ""); // cùng LỚP cô đã chọn ở Góc giảng viên
    /* 08/12: chờ tối đa ~40 giây (2 lần x 20 giây) rồi báo rõ, không để nút kẹt 2 phút */
    S.fetchGate("open", "&lesson=" + encodeURIComponent(key) + "&minutes=" + encodeURIComponent(minSel.value) + (lop ? "&lop=" + encodeURIComponent(lop) : ""), 2, { timeout: 20000 }).then(function (d) {
      pins[key] = d; showPin(key);
    }).catch(function (e) { H.toast(e && e.gate ? "Không mở được: " + e.message : "Mạng chậm, chưa tạo được QR. Cô đổi sang 4G điện thoại (Hotspot) rồi bấm lại nhé.", "err"); })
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
    function bye() { clearInterval(timer); clearInterval(poll); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} el.remove(); document.removeEventListener("keydown", onKey); refresh(); loadStats(); }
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
      drawList(); if (statAll) drawStats();
    }).catch(function (e) {
      if (!lastRows) listBox.innerHTML = '<div class="state error"><h3>Chưa tải được danh sách</h3><p style="margin:0">' + esc(e.message) + "</p></div>";
    }).then(function () { busy = false; });
  }
  function drawList() {
    if (!lastRows) return;
    /* chỉ hiện bài đang chọn ở ô "Bài vừa dạy" (cô chọn Bài 2 thì Bài 1 ẩn đi; xem lại cả môn ở bảng thống kê / Excel) */
    var key = pick.value || "", src = lastRows.filter(function (r) { return r.lesson === key; });
    /* 09/12: hôm nay bài này chưa ai điểm danh → hiện BUỔI GẦN NHẤT của bài (vd. hôm qua), ghi rõ ngày */
    var titleEl = document.getElementById("dd-title"), past = false;
    if (!src.length && statAll && statCid === key.split("/")[0]) {
      src = statAll.filter(function (r) { return r.lesson === key && typeof r.t === "number"; });
      past = src.length > 0;
    }
    if (titleEl) titleEl.textContent = past ? "BUỔI GẦN NHẤT · " + new Date(Math.max.apply(null, src.map(function (r) { return r.t; }))).toLocaleDateString("vi-VN") : "CÓ MẶT HÔM NAY";
    /* chỉ BUỔI MỚI NHẤT của bài này (cô thấy số bạn khớp với số dòng); các buổi trước xem ở thống kê / Excel */
    var lastPin = "", lastT = -1;
    src.forEach(function (r) { if (r.t > lastT) { lastT = r.t; lastPin = r.pin; } });
    src = src.filter(function (r) { return r.pin === lastPin; });
    var seen = {}, rows = [];
    src.forEach(function (r) { if (!seen[r.mssv]) { seen[r.mssv] = 1; rows.push(r); } });
    countEl.textContent = "· " + (state && key ? lessonName(key).toUpperCase() + " · " : "") + (lastPin ? "BUỔI MỞ " + hm(lastT && src.reduce(function (m, r) { return Math.min(m, r.t); }, lastT)) + " · " + (src[0] && src[0].lop ? "LỚP " + src[0].lop + " · " : "") : "") + rows.length + (lastRoster.length ? "/" + lastRoster.length : "") + " bạn";
    /* 1 bảng duy nhất, mới nhất ở trên; cột BUỔI cho biết bạn điểm danh ở buổi nào (không chia khung) */
    var first = {}, all = [];
    src.forEach(function (r) { if (!first[r.pin] || r.t < first[r.pin]) first[r.pin] = r.t; });
    var dup = {};
    src.forEach(function (r) { var k = r.pin + "|" + r.mssv; if (!dup[k]) { dup[k] = 1; all.push(r); } });
    all.sort(function (a, b) { return b.t - a.t; });
    var html = rows.length ?
      '<table class="gv-table"><thead><tr><th>#</th><th>MSSV</th><th>Họ và tên</th><th>Giờ</th><th>Xóa</th></tr></thead><tbody>' +
      all.map(function (r, i) {
        return "<tr><td>" + (all.length - i) + "</td><td>" + esc(r.mssv) + "</td><td>" + esc(r.ten) + (r.may === "GV" ? ' <small class="muted">(tay)</small>' : "") + "</td><td>" + hm(r.t) + '</td><td><button type="button" class="dd-del" data-pin="' + esc(r.pin) + '" data-mssv="' + esc(r.mssv) + '" data-ten="' + esc(r.ten) + '">XÓA</button></td></tr>';
      }).join("") + "</tbody></table>"
      : '<p class="dd-empty">CHƯA CÓ AI ĐIỂM DANH</p>';
    if (lastRoster.length) {
      var absent = lastRoster.filter(function (s) { return !seen[s.mssv]; });
      html += '<h3 class="dd-absent-h">VẮNG <span class="hl">' + absent.length + "</span></h3>" +
        (absent.length ? '<p class="dd-absent">' + absent.map(function (s) { return "<span>" + esc(s.ten || s.mssv) + ' <small>' + esc(s.mssv) + "</small></span>"; }).join("") + "</p>" : '<p class="muted">Đủ cả lớp.</p>');
    }
    listBox.innerHTML = html;
  }
  document.getElementById("dd-csv").onclick = function () {
    var cidNow = (pick.value || "").split("/")[0], todayC = (lastRows || []).filter(function (r) { return r.lesson.split("/")[0] === cidNow; });
    if (!todayC.length) { H.toast("Hôm nay môn này chưa có ai điểm danh.", "err"); return; }
    var q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var lines = [["STT", "MSSV", "Họ và tên", "Lớp", "Môn", "Bài", "Ngày", "Giờ", "Cách"].map(q).join(",")].concat(todayC.map(function (r, i) {
      return [i + 1, r.mssv, r.ten, r.lop || "", courseName(r.lesson), lessonName(r.lesson), new Date(r.t).toLocaleDateString("vi-VN"), hm(r.t), r.may === "GV" ? "Tay" : "Quét QR"].map(q).join(",");
    }));
    var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "diem-danh-hom-nay-" + cidNow + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  };

  /* ---- THỐNG KÊ CẢ MÔN (môn của bài đang chọn): mỗi buổi có mặt/vắng, mỗi bạn đi/vắng mấy buổi ----
     Sĩ số lớp = DANH_SACH (nếu cô có) + mọi bạn từng điểm danh ở lớp đó. Chỉ ĐỌC (op attendance từng bài). */
  var statBox = document.getElementById("dd-stats"), statAll = null, statCid = "", statLop = null, statBusy = false;
  function lessonsOf(cid) {
    var out = [];
    ((state && state.detail[cid] && state.detail[cid].chapters) || []).forEach(function (ch) { (ch.lessons || []).forEach(function (l) { out.push((cid + "/" + l.id).toLowerCase()); }); });
    return out;
  }
  function loadStats() {
    if (!state || !pick.value || statBusy) return;
    var cid = pick.value.split("/")[0];
    if (cid !== statCid) { statAll = null; statLop = null; statBox.innerHTML = '<div class="state" role="status">Đang tải thống kê…</div>'; }
    statCid = cid; statBusy = true;
    var dcP = gate("dclog", "&mon=" + encodeURIComponent(cid)).then(function (d) { return d.log || []; }).catch(function () { return null; });
    Promise.all(lessonsOf(cid).map(function (k) { return gate("attendance", "&lesson=" + encodeURIComponent(k)).then(function (d) { return d.rows || []; }); }))
      .then(function (lists) { return dcP.then(function (log) { return [lists, log]; }); })
      .then(function (res) {
        if (cid !== statCid) return;
        statAll = [].concat.apply([], res[0]);
        if (res[1]) { if (dcCid !== cid) dcLog = []; dcCid = cid; dcLog = res[1].concat(dcLog.filter(function (x) { return /^tmp/.test(x.ma); })); dcOk = true; }
        else if (dcCid !== cid) { dcLog = []; dcCid = cid; dcOk = false; }
        drawStats(); drawList();
      })
      .catch(function (e) { if (!statAll) statBox.innerHTML = '<div class="state error"><h3>Chưa tải được thống kê</h3><p style="margin:0">' + esc(e.message) + "</p></div>"; })
      .then(function () { statBusy = false; });
  }
  function calcStats() {
    var all = statAll || [], lops = [];
    all.forEach(function (r) { if (r.lop && lops.indexOf(r.lop) < 0) lops.push(r.lop); });
    lops.sort(); if (lops.length && all.some(function (r) { return !r.lop; })) lops.push("");
    if (statLop === null || lops.indexOf(statLop) < 0) statLop = lops.length ? lops[0] : "";
    var rows = all.filter(function (r) { return !lops.length || (r.lop || "") === statLop; });
    var sess = {}, order = [], people = {}, plist = [];
    function person(id, ten, lop) { if (!people[id]) { people[id] = { mssv: id, ten: ten, lop: lop || "", n: {} }; plist.push(people[id]); } return people[id]; }
    (lastRoster || []).forEach(function (s) { if (!lops.length || !s.lop || s.lop === statLop) person(s.mssv, s.ten, s.lop); });
    rows.forEach(function (r) {
      if (!sess[r.pin]) { sess[r.pin] = { pin: r.pin, t: r.t, lesson: r.lesson, ids: {} }; order.push(sess[r.pin]); }
      if (r.t < sess[r.pin].t) sess[r.pin].t = r.t;
      sess[r.pin].ids[r.mssv] = 1;
      person(r.mssv, r.ten, r.lop).n[r.pin] = 1;
    });
    order.sort(function (a, b) { return a.t - b.t; });
    plist.forEach(function (p) { p.count = Object.keys(p.n).length; p.miss = order.length - p.count; });
    plist.sort(function (a, b) { return a.miss - b.miss || String(a.mssv).localeCompare(String(b.mssv)); });
    return { lops: lops, order: order, plist: plist };
  }
  function day(t) { return new Date(t).toLocaleDateString("vi-VN"); }
  function drawStats() {
    var st = calcStats(), n = st.plist.length, cName = courseName(statCid + "/");
    var head = '<div class="dd-stats-head"><h2>THỐNG KÊ CẢ MÔN <span class="hl">' + esc(cName) + "</span></h2>" +
      (st.lops.length ? '<label class="gv-field dd-stats-lop"><span>LỚP</span><select id="dd-stat-lop">' + st.lops.map(function (l) { return '<option value="' + esc(l) + '"' + (l === statLop ? " selected" : "") + ">" + (l ? esc(l) : "(chưa ghi lớp)") + "</option>"; }).join("") + "</select></label>" : "") + "</div>" +
      RULE_HTML;
    if (!st.order.length) { statBox.innerHTML = head + '<p class="dd-empty">CHƯA CÓ BUỔI ĐIỂM DANH</p>'; bindLop(); return; }
    statBox.innerHTML = head + '<div class="dd-stats-grid">' +
      '<section class="dd-sess-card"><h3 class="dd-sess">MỖI BUỔI</h3><table class="gv-table"><thead><tr><th>Buổi</th><th>Ngày</th><th>Bài</th><th>Đi học</th><th>Vắng</th></tr></thead><tbody>' +
      st.order.map(function (s, i) { var c = Object.keys(s.ids).length; return "<tr><td>" + (i + 1) + "</td><td>" + day(s.t) + "</td><td>" + esc(lessonName(s.lesson)) + '</td><td><b class="dd-ok">' + c + '</b></td><td><b class="dd-miss">' + (n - c) + "</b></td></tr>"; }).join("") + "</tbody></table></section>" +
      '<section class="dd-sess-card"><h3 class="dd-sess">MỖI BẠN</h3><table class="gv-table"><thead><tr><th>MSSV</th><th>Họ và tên</th><th>Đi</th><th>Vắng</th><th>ĐIỂM CỘNG</th></tr></thead><tbody>' +
      st.plist.map(function (p) {
        var pt = dcSum(p.mssv);
        return "<tr><td>" + esc(p.mssv) + "</td><td>" + esc(p.ten) + '</td><td><b class="dd-ok">' + p.count + "</b>/" + st.order.length + "</td><td>" + (p.miss ? '<b class="dd-miss">' + p.miss + " buổi</b>" + (p.miss / st.order.length > MAX_MISS ? ' <span class="dd-over">QUÁ 30%</span>' : "") : '<span class="tag tag-lime">ĐỦ</span>') + "</td>" +
          '<td class="dc-cell">' + (dcOk ? '<button type="button" class="dc-num' + (pt ? "" : " is-zero") + '" data-dch="' + esc(p.mssv) + '" data-ten="' + esc(p.ten) + '" title="Xem lịch sử">' + (pt > 0 ? "+" : "") + pt + '</button><button type="button" class="dc-plus" data-dcp="' + esc(p.mssv) + '" data-ten="' + esc(p.ten) + '" aria-label="Cộng điểm cho ' + esc(p.ten) + '">+</button>' : '<span class="muted">…</span>') + "</td></tr>";
      }).join("") + "</tbody></table></section></div>";
    bindLop();
  }
  function bindLop() { var sel = document.getElementById("dd-stat-lop"); if (sel) sel.onchange = function () { statLop = sel.value; drawStats(); }; }
  document.getElementById("dd-xls").onclick = function () {
    if (!statAll) { H.toast("Thống kê đang tải, cô chờ chút nhé.", "err"); return; }
    var st = calcStats(), q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var head = ["STT", "MSSV", "Họ và tên", "Lớp"].concat(st.order.map(function (s, i) { return "Buổi " + (i + 1) + " (" + day(s.t) + " · " + lessonName(s.lesson) + ")"; })).concat(["Số buổi đi học", "Số buổi vắng", "Tổng số buổi", "Đi đủ", "Điểm cộng"]);
    var lines = [head.map(q).join(",")].concat(st.plist.map(function (p, i) {
      return [i + 1, p.mssv, p.ten, p.lop].concat(st.order.map(function (s) { return p.n[s.pin] ? "x" : "vắng"; })).concat([p.count, p.miss, st.order.length, p.miss ? "" : "Đủ", dcSum(p.mssv)]).map(q).join(",");
    }));
    lines.push(["", "", "Số bạn đi học", ""].concat(st.order.map(function (s) { return Object.keys(s.ids).length; })).map(q).join(","));
    lines.push(["", "", "Số bạn vắng", ""].concat(st.order.map(function (s) { return st.plist.length - Object.keys(s.ids).length; })).map(q).join(","));
    var ids = {}; st.plist.forEach(function (p) { ids[p.mssv] = 1; });
    var hist = dcLog.filter(function (x) { return ids[x.mssv] && !/^tmp/.test(x.ma); }).sort(function (a, b) { return a.t - b.t; });
    if (hist.length) {
      lines.push(""); lines.push(["", "LỊCH SỬ ĐIỂM CỘNG"].map(q).join(","));
      lines.push(["", "MSSV", "Họ và tên", "Ngày", "Giờ", "Lý do", "Điểm"].map(q).join(","));
      hist.forEach(function (x) { lines.push(["", x.mssv, x.ten, day(x.t), hm(x.t), x.ly_do, x.diem].map(q).join(",")); });
    }
    var blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "thong-ke-diem-danh-" + statCid + (statLop ? "-" + statLop.replace(/[^\w-]/g, "") : "") + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  };
  /* ---- ĐIỂM CỘNG (06/12): nút + cạnh tên ở bảng MỖI BẠN. Mỗi lần cộng = 1 dòng ngày + lý do (tab DIEM_CONG).
     Sinh viên tự xem điểm của mình ở trang này. Đi học đủ: chỉ hiện ĐỦ, web không tự cộng. ---- */
  var dcLog = [], dcCid = "", dcOk = false, dcTmp = 0, dcToastT = null;
  var DC_OPTS = [[1, "PHAT_BIEU", "Phát biểu"], [4, "GAME", "Game · Nhất"], [3, "GAME", "Game · Nhì"], [2, "GAME", "Game · Ba"]];
  function dcSum(mssv) { return dcLog.reduce(function (n, x) { return x.mssv === mssv ? n + x.diem : n; }, 0); }
  function dcAdd(mssv, ten, d, loai, lyDo) {
    var cid = statCid, tmp = { t: Date.now(), mon: cid, lop: statLop || "", mssv: mssv, ten: ten, loai: loai, diem: d, ly_do: lyDo, ma: "tmp" + (++dcTmp) };
    dcLog.push(tmp); drawStats();
    var p = gate("dcadd", "&mon=" + encodeURIComponent(cid) + "&lop=" + encodeURIComponent(statLop || "") + "&list=" + encodeURIComponent(JSON.stringify([{ m: mssv, t: ten, d: d, l: loai, r: lyDo }]))).then(function (r) {
      dcLog = dcLog.filter(function (x) { return x !== tmp; }).concat(r.added || []); if (statCid === cid) drawStats();
      return r.added || [];
    }).catch(function (e) {
      dcLog = dcLog.filter(function (x) { return x !== tmp; }); if (statCid === cid) drawStats();
      H.toast("Chưa cộng được: " + e.message, "err"); throw e;
    });
    dcUndo((d > 0 ? "+" : "") + d + " " + lyDo + " · " + ten, p);
    return p;
  }
  function dcDel(ma) { return gate("dcdel", "&ma=" + encodeURIComponent(ma)).then(function () { dcLog = dcLog.filter(function (x) { return x.ma !== ma; }); drawStats(); }); }
  function dcUndo(msg, p) {
    var t = document.getElementById("dc-toast");
    if (!t) { t = document.createElement("div"); t.id = "dc-toast"; t.className = "dc-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.innerHTML = "<span>" + esc(msg) + '</span><button type="button">HOÀN TÁC</button>'; t.hidden = false;
    clearTimeout(dcToastT); dcToastT = setTimeout(function () { t.hidden = true; }, 7000);
    t.querySelector("button").onclick = function () {
      t.hidden = true;
      p.then(function (added) { return Promise.all(added.map(function (x) { return dcDel(x.ma); })); })
        .then(function () { H.toast("Đã hoàn tác", "ok"); }, function (e) { if (e && e.message) H.toast("Chưa hoàn tác được: " + e.message, "err"); });
    };
  }
  function dcPopClose() { var o = document.getElementById("dc-pop"); if (o) o.remove(); document.removeEventListener("mousedown", dcOutside, true); }
  function dcOutside(e) { var o = document.getElementById("dc-pop"); if (o && !o.contains(e.target) && !e.target.closest("[data-dcp]")) dcPopClose(); }
  function dcPop(btn) {
    var open = document.getElementById("dc-pop"), same = open && open.getAttribute("data-for") === btn.getAttribute("data-dcp");
    dcPopClose(); if (same) return;
    var mssv = btn.getAttribute("data-dcp"), ten = btn.getAttribute("data-ten"), o = document.createElement("div");
    o.id = "dc-pop"; o.className = "dc-pop"; o.setAttribute("data-for", mssv);
    o.innerHTML = '<div class="dc-pop-h">' + esc(ten) + "</div>" + DC_OPTS.map(function (x, i) { return '<button type="button" data-i="' + i + '"><b>+' + x[0] + "</b>" + esc(x[2]) + "</button>"; }).join("");
    document.body.appendChild(o);
    var r = btn.getBoundingClientRect(), w = o.offsetWidth, h = o.offsetHeight;
    var left = Math.max(10, Math.min(window.innerWidth - w - 10, r.right - w)), top = r.bottom + 8;
    if (top + h > window.innerHeight - 90) top = Math.max(10, r.top - h - 8); // không bị thanh Dock che
    o.style.left = (left + window.scrollX) + "px"; o.style.top = (top + window.scrollY) + "px";
    o.addEventListener("click", function (e) {
      var b = e.target.closest("[data-i]"); if (!b) return;
      var x = DC_OPTS[Number(b.getAttribute("data-i"))]; dcPopClose();
      dcAdd(mssv, ten, x[0], x[1], x[2]).catch(function () {});
    });
    document.addEventListener("mousedown", dcOutside, true);
  }
  function dcHistory(mssv, ten) {
    var rows = dcLog.filter(function (x) { return x.mssv === mssv; }).sort(function (a, b) { return b.t - a.t; }), sum = dcSum(mssv);
    var m = H.modal("Điểm cộng · " + ten + " · " + mssv,
      '<div class="dc-hsum">TỔNG <b>' + (sum > 0 ? "+" : "") + sum + "</b></div>" +
      '<div class="dc-other"><label><span>CỘNG KHÁC</span><input id="dc-o-d" type="number" min="-20" max="20" step="1" value="1"></label><label class="dc-o-r"><span>LÝ DO</span><input id="dc-o-r" maxlength="60" placeholder="Ví dụ: Đi học đủ cả khóa"></label><button type="button" class="btn btn-lime" id="dc-o-go">CỘNG</button></div>' +
      (rows.length ? '<table class="dc-htbl"><thead><tr><th>NGÀY</th><th>LÝ DO</th><th>ĐIỂM</th><th></th></tr></thead><tbody>' + rows.map(function (x) {
        return "<tr><td>" + day(x.t) + " " + hm(x.t) + "</td><td>" + esc(x.ly_do) + '</td><td class="dc-d">' + (x.diem > 0 ? "+" : "") + x.diem + "</td><td>" + (/^tmp/.test(x.ma) ? "" : '<button type="button" class="btn btn-ghost btn-sm" data-del="' + esc(x.ma) + '">XÓA</button>') + "</td></tr>";
      }).join("") + "</tbody></table>" : '<p class="muted">Chưa có điểm cộng.</p>'));
    m.querySelector("#dc-o-go").onclick = function () {
      var d = Math.round(Number(m.querySelector("#dc-o-d").value)), r = m.querySelector("#dc-o-r").value.trim();
      if (!d || Math.abs(d) > 20) { H.toast("Số điểm từ -20 đến 20", "err"); return; }
      if (r.length < 2) { H.toast("Cô gõ lý do để sinh viên xem được nhé", "err"); m.querySelector("#dc-o-r").focus(); return; }
      H.closeModal(); dcAdd(mssv, ten, d, "KHAC", r).catch(function () {});
    };
    H.$all("[data-del]", m).forEach(function (b) {
      b.onclick = function () {
        b.disabled = true; b.textContent = "…";
        dcDel(b.getAttribute("data-del")).then(function () { H.toast("Đã xóa", "ok"); dcHistory(mssv, ten); }, function (e) { b.disabled = false; b.textContent = "XÓA"; H.toast("Chưa xóa được: " + e.message, "err"); });
      };
    });
  }
  statBox.addEventListener("click", function (e) {
    var p = e.target.closest("[data-dcp]"); if (p) { dcPop(p); return; }
    var h = e.target.closest("[data-dch]"); if (h) dcHistory(h.getAttribute("data-dch"), h.getAttribute("data-ten"));
  });
  window.addEventListener("scroll", dcPopClose, { passive: true });
  setInterval(function () { if (!document.hidden) loadStats(); }, 30000);
  /* XÓA 1 lượt điểm danh (bạn điểm danh xong rồi về). Máy chủ chép dòng sang tab DIEM_DANH_DA_XOA, không mất dấu. */
  listBox.addEventListener("click", function (e) {
    var b = e.target.closest(".dd-del"); if (!b) return;
    var ten = b.getAttribute("data-ten"), mssv = b.getAttribute("data-mssv");
    if (!window.confirm("Xóa điểm danh của " + ten + " (" + mssv + ") trong buổi này?")) return;
    b.disabled = true; b.textContent = "ĐANG XÓA…";
    gate("delatt", "&pin=" + encodeURIComponent(b.getAttribute("data-pin")) + "&mssv=" + encodeURIComponent(mssv)).then(function (d) {
      H.toast(d.n ? "Đã xóa điểm danh của " + ten + "." : "Không thấy dòng này nữa (có thể đã xóa).", "ok");
      lastRows = (lastRows || []).filter(function (r) { return !(r.pin === b.getAttribute("data-pin") && r.mssv === mssv); });
      drawList(); refresh(); loadStats();
    }).catch(function (e2) {
      b.disabled = false; b.textContent = "XÓA";
      if (/op\?/.test(e2.message)) {
        /* máy chủ chưa có nút XÓA: tạm thời xóa thẳng trong Google Sheet (tab DIEM_DANH) */
        H.modal("Xóa trong Google Sheet", '<p style="font-size:1.25rem;line-height:1.6;margin:0 0 14px">Tạm thời cô xóa trong Google Sheet:<br>1. Bấm nút dưới đây (mở bằng Chrome đã đăng nhập Gmail <b>huong</b>).<br>2. Chọn tab <b>DIEM_DANH</b> ở dưới cùng.<br>3. Tìm dòng có MSSV <b>' + esc(mssv) + '</b>, bấm chuột phải vào số dòng bên trái → <b>Xóa hàng</b>.</p>' +
          '<a class="btn btn-lime" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/1eR433X4ddvZlGn4_L5z0P9754qtMr7fsQScr7eoRIhc/edit">MỞ GOOGLE SHEET</a>');
      } else H.toast("Chưa xóa được: " + e2.message, "err");
    });
  });
  refresh();
  setInterval(function () { if (!document.hidden) refresh(); }, 10000);
})();
