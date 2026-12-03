/* =========================================================
   HUONG ACADEMY – Góc giảng viên (giao-vien/index.html)
   - Vào bằng MÃ GIẢNG VIÊN (cùng mã với Trình chiếu). Mã được kiểm tra
     bằng cách thử giải mã một bản trình chiếu, nên mã không nằm trong web.
   - Lưu ý: cửa này chỉ để gom công cụ cho gọn. Việc KHÓA BÀI thật
     do "Cổng nội dung" (Apps Script trên Google) làm, không phải trang này.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, CFG = window.HA_CONFIG || {}, esc = H.esc;
  var root = document.getElementById("gv-root");
  var STUDENT_URL = "https://huongtrankmms-lgtm.github.io/huong-academy/";
  var TEACHER_URL = STUDENT_URL + "giao-vien/";
  var LINKS = [
    { icon: "📗", title: "Sheet nội dung website", text: "Mở/khóa bài (cột mo_cho_sv), sửa bài học, tài liệu, bài tập.", href: "https://docs.google.com/spreadsheets/d/" + (CFG.contentSheetId || "") + "/edit" },
    { icon: "🎮", title: "Sheet trò chơi", text: "Thêm, sửa câu hỏi trắc nghiệm (tab TRO_CHOI).", href: "https://docs.google.com/spreadsheets/d/" + (CFG.gamesSheetId || "") + "/edit" },
    { icon: "📂", title: "Thư mục PDF bài giảng", text: "Slide PDF cho sinh viên tải (Drive HUONG ACADEMY).", href: "https://drive.google.com/drive/folders/15bHJfw5ommfW73v8FWR0Pj_KRkI8Zy3W" },
    { icon: "🎞️", title: "Thư mục PPT trình chiếu", text: "Thả PPT mới vào đây, bản trình chiếu tự cập nhật.", href: "https://drive.google.com/drive/folders/1zFz3RGxG3pZdMMGBsktB7Z6RkUBtdm07" },
    { icon: "🗺️", title: "Bản đồ tài liệu", text: "Mọi thứ của HUONG ACADEMY nằm ở đâu.", href: "https://docs.google.com/document/d/1GiYE8-aH0Lw9r8RIWTnRI0ian10t6WC9z3uQ804KAvM/edit" }
  ];
  var TOOLS = [
    { icon: "🎡", title: "Vòng quay gọi tên", text: "Dán danh sách lớp, quay ra một bạn.", href: "games/vong-quay.html" },
    { icon: "🦆", title: "Đua vịt", text: "Mỗi bạn một chú vịt, vịt về nhất được gọi.", href: "games/dua-vit.html" },
    { icon: "⏰", title: "Timer lớp học", text: "Đếm ngược, đếm lên, chiếu lớp.", href: "timer/index.html" },
    { icon: "🔁", title: "Thêm bộ câu hỏi", text: "Chuyển câu hỏi Kahoot, Blooket, Word sang trò chơi.", href: "games/chuyen-doi.html" }
  ];

  /* ---------- kiểm tra mã giảng viên ---------- */
  function hex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  // Mã đúng khi Cổng nội dung (Apps Script) xác nhận, hoặc mở được bản trình chiếu. Không phân biệt hoa/thường.
  function checkCode(code) {
    var G = window.HA_SHEET && window.HA_SHEET.gate;
    var viaGate = G ? fetch(G + (G.indexOf("?") < 0 ? "?" : "&") + "op=ping&gv=" + encodeURIComponent(String(code).trim()), { credentials: "omit" })
      .then(function (r) { return r.json(); }).then(function (d) { return d && d.locked ? "locked" : !!(d && d.teacher); }).catch(function () { return false; }) : Promise.resolve(false);
    return viaGate.then(function (ok) { return ok || checkDeck(code).catch(function () { return false; }); });
  }
  function checkDeck(code) {
    return fetch(H.url("assets/present/index.json"), { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (list) {
      var first = Object.keys(list).filter(function (k) { return k.charAt(0) !== "_"; })[0];
      return fetch(H.url("assets/present/" + first + "/meta.json"), { cache: "no-cache" }).then(function (r) { return r.json(); });
    }).then(function (meta) {
      var enc = new TextEncoder().encode(String(code).trim().toUpperCase());
      return crypto.subtle.importKey("raw", enc, "PBKDF2", false, ["deriveKey"]).then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: hex(meta.salt), iterations: meta.iter, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      }).then(function (key) {
        var b = hex(meta.check);
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12)).then(function () { return true; }, function () { return false; });
      });
    });
  }

  function lockScreen(msg, keep) {
    root.innerHTML =
      '<form class="card gv-login" method="post" action="#" autocomplete="on">' +
        "<h2>NHẬP MÃ GIẢNG VIÊN</h2>" +
        '<p class="muted">Nhập một lần, máy này sẽ nhớ. Trình duyệt sẽ hỏi <b>Lưu mật khẩu</b>: cô bấm Lưu để lần sau dùng vân tay hoặc Face ID.</p>' +
        '<input type="text" name="username" value="giaovien" autocomplete="username" readonly tabindex="-1" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none">' +
        '<label class="gv-field"><span>Mã giảng viên</span><span class="gv-pw"><input name="password" id="gv-code" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Mã của cô"><button class="gv-eye" type="button" aria-label="Hiện mã">👁</button></span></label>' +
        (msg ? '<p class="gv-err" role="alert">' + esc(msg) + "</p>" : "") +
        '<button class="btn btn-lime" type="submit">VÀO GÓC GIẢNG VIÊN</button>' +
      "</form>";
    var form = root.querySelector("form"), input = root.querySelector("#gv-code"), btn = root.querySelector(".btn-lime");
    root.querySelector(".gv-eye").addEventListener("click", function () { input.type = input.type === "password" ? "text" : "password"; input.focus(); });
    if (keep) { input.value = keep; try { input.select(); } catch (e) {} }
    try { input.focus(); } catch (e) {}
    function submit() {
      var code = input.value;
      if (!code.trim() || btn.disabled) return;
      btn.disabled = true; btn.textContent = "ĐANG KIỂM TRA…";
      checkCode(code).then(function (ok) {
        if (ok === "locked") { lockScreen("Nhập sai quá nhiều lần. Cô chờ 15 phút rồi thử lại nhé."); return; }
        if (!ok) { lockScreen("Mã chưa đúng. Cô kiểm tra lại giúp em nhé.", code); return; }
        H.store.set("gv", code.trim()); H.store.set("gvAt", String(Date.now()));
        if (window.HA_SHEET) window.HA_SHEET.clearCache();
        var next = H.param("next");
        if (next && /^[a-z0-9\-\/]+(\.html|\/)(\?[\w=&%.-]*)?$/i.test(next) && next.indexOf("//") < 0) { location.href = H.url(next); return; }
        render();
      }).catch(function () { lockScreen("Không kiểm tra được mã (mạng hoặc trình duyệt). Thử lại bằng Chrome hoặc Safari."); });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
  }

  /* ---------- nội dung trang ---------- */
  function tile(t, ext) {
    return '<a class="card g-tool tilt" href="' + esc(ext ? t.href : H.url(t.href)) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + '><div class="card-icon">' + t.icon + "</div><h3>" + esc(t.title) + "</h3><p>" + esc(t.text) + "</p></a>";
  }
  function head(eyebrow, title) { return '<div class="section-head" style="margin-top:56px"><span class="eyebrow">' + esc(eyebrow) + "</span><h2>" + title + "</h2></div>"; }

  function render() {
    root.innerHTML =
      '<div class="gv-qr card">' +
        '<span class="eyebrow">Cuối buổi học</span><h2>TẠO <span class="hl">QR ĐIỂM DANH</span></h2>' +
        '<p class="muted" style="margin:0 0 14px">Chọn bài vừa dạy rồi bấm nút. Mã QR + PIN hiện to trên màn hình. Đếm nhanh số bạn trong lớp và so với số đã điểm danh trên màn.</p>' +
        '<label class="gv-field"><span>Bài vừa dạy</span><select id="gv-pick" disabled><option>Đang tải danh sách bài…</option></select></label>' +
        '<label class="gv-field"><span>Mã dùng trong (ngắn hơn = khó gửi mã cho bạn vắng)</span><select id="gv-min"><option value="2">2 phút</option><option value="3">3 phút</option><option value="5">5 phút</option><option value="10">10 phút</option></select></label>' +
        '<button class="btn btn-lime gv-qr-go" type="button" id="gv-qr-go" disabled>📱 TẠO QR CUỐI BUỔI</button>' +
      "</div>" +
      '<div class="gv-share card">' +
        '<div><span class="eyebrow">Gửi cho sinh viên</span><p class="gv-url">' + esc(STUDENT_URL) + '</p><p class="muted" style="margin:0">Sinh viên chỉ thấy bài cô đã mở. Link trang này (' + esc(TEACHER_URL) + ") đừng gửi cho sinh viên.</p></div>" +
        '<div class="btn-row"><button class="btn btn-lime btn-sm" type="button" data-copy="' + esc(STUDENT_URL) + '">SAO CHÉP LINK SINH VIÊN</button><button class="btn btn-ghost btn-sm" type="button" id="gv-out">THOÁT TRÊN MÁY NÀY</button></div>' +
      "</div>" +
      head("Cuối buổi học", 'ĐIỂM DANH <span class="hl">&amp; MỞ BÀI</span>') +
      '<p class="callout"><b>Cuối buổi:</b> bấm <b>QR CUỐI BUỔI</b> ở bài vừa dạy → chiếu mã QR + PIN (2–10 phút tùy cô chọn). Sinh viên quét hoặc gõ mã, nhập MSSV và họ tên: được điểm danh và mở bài, tải tài liệu. Mỗi lần bấm là mã mới. Danh sách nằm ở nút <b>ĐIỂM DANH</b> và tab DIEM_DANH trong Sheet. <b>Mở cho cả lớp</b> (kể cả bạn vắng): bấm <b>🔓 MỞ CẢ LỚP</b> ở bài đó (hoặc ghi <b>Có</b> ở cột mo_cho_sv). Ô để trống = bài khóa. Bạn không có điện thoại: bấm <b>+ ĐIỂM DANH TAY</b>.</p>' +
      '<div class="btn-row" style="margin-bottom:20px"><a class="btn btn-ghost" target="_blank" rel="noopener" href="' + esc(LINKS[0].href) + '">MỞ SHEET</a><button class="btn btn-ghost" type="button" id="gv-reload">TẢI LẠI TRẠNG THÁI</button></div>' +
      '<div id="gv-lessons"></div>' +
      head("Trên lớp", 'CÔNG CỤ <span class="hl">LỚP HỌC</span>') +
      '<div class="g-tools">' + TOOLS.map(function (t) { return tile(t, false); }).join("") + "</div>" +
      head("Trình chiếu có hiệu ứng", 'TRÌNH <span class="hl">CHIẾU</span>') +
      '<div id="gv-decks"></div>' +
      head("Quản lý", 'TÀI LIỆU <span class="hl">CỦA CÔ</span>') +
      '<div class="g-tools">' + LINKS.map(function (t) { return tile(t, true); }).join("") + "</div>";
    H.$all("[data-copy]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-copy");
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { H.toast("Đã sao chép link sinh viên"); }, function () { window.prompt("Sao chép link này:", t); });
      });
    });
    document.getElementById("gv-out").addEventListener("click", function () {
      try { localStorage.removeItem("ha.gv"); } catch (e) {}
      if (window.HA_SHEET) window.HA_SHEET.clearCache();
      lockScreen("");
    });
    document.getElementById("gv-reload").addEventListener("click", function () {
      loadState();
    });
    loadState();
  }

  var state = null, pins = {}, openAll = null;
  var GATE = window.HA_SHEET && window.HA_SHEET.gate;
  function gate(op, extra) { return window.HA_SHEET.fetchGate(op, extra); }

  function lessonRows() {
    var out = [];
    state.courses.forEach(function (c) {
      var all = [];
      (state.detail[c.id].chapters || []).forEach(function (ch) { (ch.lessons || []).forEach(function (l) { all.push(l); }); });
      out.push({ c: c, all: all });
    });
    return out;
  }
  function statusOf(cid, l) {
    var key = (cid + "/" + l.id).toLowerCase();
    if (openAll ? openAll.indexOf(key) >= 0 : !l.locked) return { all: true };
    return { pin: pins[key] };
  }
  function drawPick() {
    var sel = document.getElementById("gv-pick"), go = document.getElementById("gv-qr-go");
    if (!sel) return;
    var last = H.store.get("gvLast") || "", html = "", first = "";
    lessonRows().forEach(function (g) {
      if (!g.all.length) return;
      html += '<optgroup label="' + esc(g.c.title) + '">' + g.all.map(function (l) {
        var key = (g.c.id + "/" + l.id).toLowerCase(); if (!first) first = key;
        return '<option value="' + esc(key) + '">' + esc((l.number ? "Bài " + l.number + " – " : "") + l.title) + "</option>";
      }).join("") + "</optgroup>";
    });
    sel.innerHTML = html || "<option>Chưa có bài học</option>";
    if (last && sel.querySelector('option[value="' + last.replace(/"/g, "") + '"]')) sel.value = last;
    var minSel = document.getElementById("gv-min");
    if (minSel) { minSel.value = H.store.get("gvMin", "3"); minSel.onchange = function () { H.store.set("gvMin", minSel.value); }; }
    sel.disabled = !html; go.disabled = !html || !GATE;
    if (!GATE) go.textContent = "CHƯA BẬT CỔNG NỘI DUNG";
    sel.onchange = function () { H.store.set("gvLast", sel.value); };
    go.onclick = function () {
      var key = sel.value; H.store.set("gvLast", key);
      var p = pins[key];
      if (p && p.exp > Date.now()) showPin(key); else openPin(key, go);
    };
  }
  function drawLessons() {
    drawPick();
    var box = document.getElementById("gv-lessons");
    box.innerHTML = lessonRows().map(function (g) {
      if (!g.all.length) return "";
      var n = g.all.filter(function (l) { return statusOf(g.c.id, l).all; }).length;
      return '<div class="course-block"><h2>' + esc(g.c.title) + ' <span class="tag">' + n + "/" + g.all.length + " bài mở cả lớp</span></h2><ul class=\"gv-lessons\">" +
        g.all.map(function (l) {
          var st = statusOf(g.c.id, l), key = (g.c.id + "/" + l.id).toLowerCase(), act;
          act = st.all ? '<span class="tag tag-lime">Mở cả lớp</span>' : '<span class="lock-tag">Chỉ bạn đã điểm danh</span>';
          if (GATE) act += '<button class="btn btn-ghost btn-sm" data-toggle="' + esc(key) + '" data-to="' + (st.all ? "Không" : "Có") + '">' + (st.all ? "🔒 KHÓA LẠI" : "🔓 MỞ CẢ LỚP") + "</button>";
          if (GATE) {
            if (st.pin && st.pin.exp > Date.now()) act += '<span class="gv-pin">PIN ' + esc(st.pin.pin) + '</span><button class="btn btn-lime btn-sm" data-show="' + esc(key) + '">CHIẾU LẠI MÃ</button>';
            else act += '<button class="btn btn-lime btn-sm" data-open="' + esc(key) + '">QR CUỐI BUỔI</button>';
            act += '<button class="btn btn-ghost btn-sm" data-list="' + esc(key) + '">ĐIỂM DANH</button>';
          }
          return '<li><span class="gv-no">' + esc(l.number || "") + '</span><span class="gv-t">' + esc(l.title) + '</span><span class="gv-act">' + act + "</span></li>";
        }).join("") + "</ul></div>";
    }).join("") || '<div class="state"><h3>Chưa có bài học</h3></div>';
  }
  function titleOf(key) {
    var p = key.split("/"), L = state && (state.lessons[key] || Object.keys(state.lessons).filter(function (k) { return k.toLowerCase() === key; }).map(function (k) { return state.lessons[k]; })[0]);
    var c = state && state.courses.filter(function (x) { return x.id === p[0]; })[0];
    return (L ? (L.number ? "Bài " + L.number + " – " : "") + L.title : p[1]) + (c ? " · " + c.title : "");
  }
  function lessonLink(key, pin) {
    var p = key.split("/");
    return STUDENT_URL + "courses/lesson.html?course=" + encodeURIComponent(p[0]) + "&id=" + encodeURIComponent(p[1]) + (pin ? "&pin=" + pin : "");
  }
  function qrSVG(text) {
    var q = window.qrcode(0, "M"); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  }
  function hm(t) { return new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }); }
  function showPin(key) {
    var pin = pins[key]; if (!pin) return;
    var el = document.createElement("div"), timer = null, poll = null;
    el.className = "pin-show"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Mã QR điểm danh cuối buổi");
    el.innerHTML = '<div class="ps-title">' + esc(titleOf(key)) + '</div>' +
      '<div class="ps-row"><div class="ps-qr">' + qrSVG(lessonLink(key, pin.pin)) + '</div>' +
      '<div><div class="ps-help">Quét QR bằng camera điện thoại<br>hoặc vào web → menu <b>Điểm danh</b>, gõ mã</div><div class="ps-pin">' + esc(pin.pin.slice(0, 3) + " " + pin.pin.slice(3)) + "</div>" +
      '<div class="ps-help">Còn <b class="ps-left">…</b> · Đã điểm danh: <b class="ps-count">0</b></div></div></div>' +
      '<div class="ps-names"></div>' +
      '<div class="btn-row"><button class="btn btn-ghost" data-manual>+ ĐIỂM DANH TAY</button><button class="btn btn-ghost" data-hide>ẨN TÊN</button><button class="btn btn-ghost" data-x>THU NHỎ</button><button class="btn btn-ghost" data-fs>TOÀN MÀN HÌNH</button><button class="btn btn-ghost" data-closepin>KẾT THÚC SỚM</button></div>' +
      '<p class="ps-note">Máy dùng chung ở phòng học? Xong buổi nhớ bấm “Thoát trên máy này” ở Góc giảng viên.</p>';
    document.body.appendChild(el);
    var left = el.querySelector(".ps-left"), count = el.querySelector(".ps-count"), names = el.querySelector(".ps-names");
    function tick() {
      var ms = pin.exp - Date.now();
      if (ms <= 0) {
        clearInterval(timer);
        el.querySelector(".ps-row").innerHTML = '<div><div class="ps-pin">HẾT GIỜ</div><div class="ps-help">Đã điểm danh: <b>' + esc(count.textContent) + '</b> bạn</div>' +
          '<div class="btn-row" style="justify-content:center;margin-top:16px"><button class="btn btn-lime" data-again>MỞ THÊM (MÃ MỚI)</button></div></div>';
        el.querySelector("[data-again]").addEventListener("click", function (e) { bye(); openPin(key, e.target); });
        setTimeout(refresh, 1500);
        return;
      }
      var sec = Math.ceil(ms / 1000);
      left.textContent = Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
    }
    function refresh() {
      gate("attendance", "&pin=" + encodeURIComponent(pin.pin)).then(function (d) {
        var rows = d.rows || [];
        el.querySelectorAll(".ps-count").forEach(function (c) { c.textContent = rows.length; });
        names.innerHTML = rows.slice(-12).reverse().map(function (r) { return "<span>" + esc(r.ten) + "</span>"; }).join("");
      }).catch(function () {});
    }
    timer = setInterval(tick, 1000); tick();
    poll = setInterval(function () { if (pin.exp > Date.now() - 2000) refresh(); }, 5000); refresh();
    function bye() { clearInterval(timer); clearInterval(poll); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} el.remove(); document.removeEventListener("keydown", esc1); drawLessons(); }
    function esc1(e) { if (e.key === "Escape") bye(); }
    document.addEventListener("keydown", esc1);
    el.querySelector("[data-x]").addEventListener("click", bye);
    el.querySelector("[data-manual]").addEventListener("click", function () { manualAdd(pin.pin, refresh); });
    el.querySelector("[data-hide]").addEventListener("click", function (e) { var h = names.classList.toggle("is-hidden"); e.target.textContent = h ? "HIỆN TÊN" : "ẨN TÊN"; });
    el.querySelector("[data-fs]").addEventListener("click", function () { try { el.requestFullscreen(); } catch (e) {} });
    el.querySelector("[data-closepin]").addEventListener("click", function () { bye(); closePin(key); });
  }
  /* Danh sách điểm danh của một bài, chia theo buổi (mỗi lần mở QR là một buổi) */
  function showList(key) {
    var m = H.modal("Điểm danh · " + titleOf(key), '<div class="state" role="status">Đang tải…</div>',
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(LINKS[0].href) + '">MỞ SHEET (tab DIEM_DANH)</a>');
    var body = m.querySelector(".modal-body") || m;
    gate("attendance", "&lesson=" + encodeURIComponent(key)).then(function (d) {
      var rows = d.rows || [], groups = {}, order = [];
      rows.forEach(function (r) { if (!groups[r.pin]) { groups[r.pin] = []; order.push(r.pin); } groups[r.pin].push(r); });
      body.innerHTML = order.length ? order.reverse().map(function (pinNo) {
        var g = groups[pinNo], d0 = new Date(g[0].t);
        return '<div class="gv-sess"><h3 style="margin-top:18px">Buổi ' + d0.toLocaleDateString("vi-VN") + " · " + hm(g[0].t) + " · " + g.length + ' bạn</h3>' +
          '<span class="btn-row"><button class="btn btn-ghost btn-sm" data-man="' + esc(pinNo) + '">+ ĐIỂM DANH TAY</button><button class="btn btn-ghost btn-sm" data-csv="' + esc(pinNo) + '">TẢI EXCEL (CSV)</button></span></div>' +
          '<table class="gv-table"><thead><tr><th>#</th><th>MSSV</th><th>Họ và tên</th><th>Lớp</th><th>Giờ</th></tr></thead><tbody>' +
          g.map(function (r, i) { return "<tr><td>" + (i + 1) + "</td><td>" + esc(r.mssv) + "</td><td>" + esc(r.ten) + (r.may === "GV" ? ' <small class="muted">(tay)</small>' : "") + "</td><td>" + esc(r.lop || "") + "</td><td>" + hm(r.t) + "</td></tr>"; }).join("") + "</tbody></table>";
      }).join("") : '<div class="state"><h3>Chưa có buổi điểm danh nào</h3><p>Bấm "QR cuối buổi" để bắt đầu.</p></div>';
      H.$all("[data-man]", body).forEach(function (b) { b.addEventListener("click", function () { manualAdd(b.getAttribute("data-man"), function () { showList(key); }); }); });
      H.$all("[data-csv]", body).forEach(function (b) { b.addEventListener("click", function () { csv(key, groups[b.getAttribute("data-csv")]); }); });
    }).catch(function (e) { body.innerHTML = '<div class="state error"><h3>Không tải được</h3><p>' + esc(e.message) + "</p></div>"; });
  }
  /* Điểm danh tay cho bạn không có điện thoại / hết pin */
  function manualAdd(pinNo, after) {
    var id = (window.prompt("MSSV của bạn cần điểm danh tay:", "") || "").trim();
    if (!id) return;
    var ten = (window.prompt("Họ và tên (để trống nếu Sheet đã có danh sách lớp):", "") || "").trim();
    gate("manual", "&pin=" + encodeURIComponent(pinNo) + "&mssv=" + encodeURIComponent(id) + "&ten=" + encodeURIComponent(ten || id)).then(function (d) {
      H.toast(d.dup ? "Bạn này đã có trong danh sách." : "Đã điểm danh tay: " + (d.ten || id), "ok");
      if (after) after();
    }).catch(function (e) { H.toast("Chưa ghi được: " + e.message, "err"); });
  }
  function csv(key, rows) {
    var q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var lines = [["STT", "MSSV", "Họ và tên", "Lớp", "Ngày", "Giờ", "Cách"].map(q).join(",")].concat((rows || []).map(function (r, i) {
      var d = new Date(r.t);
      return [i + 1, r.mssv, r.ten, r.lop || "", d.toLocaleDateString("vi-VN"), hm(r.t), r.may === "GV" ? "Tay" : "Quét QR"].map(q).join(",");
    }));
    var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"), d0 = rows && rows[0] ? new Date(rows[0].t) : new Date();
    a.href = URL.createObjectURL(blob);
    a.download = "diem-danh-" + key.replace("/", "-") + "-" + d0.toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  }
  /* Mở/Khóa cả lớp ngay trên web (ghi vào cột mo_cho_sv của Sheet) */
  function toggleOpen(key, to, btn) {
    btn.disabled = true; btn.textContent = "ĐANG LƯU…";
    gate("setopen", "&lesson=" + encodeURIComponent(key) + "&value=" + encodeURIComponent(to)).then(function (d) {
      if (openAll) { openAll = openAll.filter(function (k) { return k !== key; }); if (d.open) openAll.push(key); }
      H.toast(d.open ? "Đã MỞ bài cho cả lớp (khoảng 1 phút sau sinh viên thấy)." : "Đã KHÓA lại bài.", "ok");
      drawLessons();
    }).catch(function (e) { H.toast("Chưa lưu được: " + e.message, "err"); drawLessons(); });
  }
  function openPin(key, btn) {
    btn.disabled = true; btn.textContent = "ĐANG MỞ…";
    var mins = (document.getElementById("gv-min") || {}).value || H.store.get("gvMin", "3");
    gate("open", "&lesson=" + encodeURIComponent(key) + "&minutes=" + encodeURIComponent(mins)).then(function (d) {
      pins[key] = d; drawLessons(); showPin(key);
    }).catch(function (e) { H.toast("Không mở được: " + e.message, "err"); drawLessons(); });
  }
  function closePin(key) {
    gate("close", "&lesson=" + encodeURIComponent(key)).then(function () {
      delete pins[key]; drawLessons(); H.toast("Đã kết thúc. Bạn nào đã điểm danh vẫn giữ bài.");
    }).catch(function (e) { H.toast("Không đóng được: " + e.message, "err"); });
  }

  function loadState() {
    var box = document.getElementById("gv-lessons"), dbox = document.getElementById("gv-decks");
    H.showLoading(box, "Đang đọc trạng thái các bài…");
    if (window.HA_SHEET) window.HA_SHEET.clearCache();
    var dataP = window.HA_SHEET ? window.HA_SHEET.load() : Promise.resolve(null);
    var decksP = fetch(H.url("assets/present/index.json"), { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    Promise.all([dataP, decksP]).then(function (res) {
      H.done(box);
      state = res[0];
      var decks = res[1], info = window.HA_SHEET && window.HA_SHEET.teacherInfo && window.HA_SHEET.teacherInfo();
      if (info) { openAll = info.openAll; pins = {}; info.pins.forEach(function (p) { pins[p.lesson] = p; }); }
      if (!state) {
        box.innerHTML = '<div class="state error"><h3>Chưa đọc được trạng thái bài</h3><p>Kiểm tra mạng rồi bấm "Tải lại trạng thái".</p></div>';
      } else {
        if (GATE && !info) box.insertAdjacentHTML("beforebegin", '<p class="gv-err">Cổng nội dung chưa nhận mã giảng viên trên máy này. Bấm "Thoát trên máy này" rồi nhập lại mã.</p>');
        drawLessons();
      }
      var keys = Object.keys(decks).filter(function (k) { return k.charAt(0) !== "_"; });
      var groups = {};
      keys.forEach(function (k) { var p = k.split("/"); (groups[p[0]] = groups[p[0]] || []).push(p[1]); });
      dbox.innerHTML = Object.keys(groups).map(function (course) {
        var c = state && state.courses.filter(function (x) { return x.id === course; })[0];
        return '<div class="course-block"><h2>' + esc(c ? c.title : course) + '</h2><div class="set-list">' +
          groups[course].map(function (id) {
            var L = state && state.lessons[course + "/" + id];
            var t = L ? (L.number ? "Bài " + L.number + " – " : "") + L.title : id;
            return '<a class="card set-card tilt" href="' + esc(H.url("present/index.html?course=" + encodeURIComponent(course) + "&id=" + encodeURIComponent(id))) + '"><h3>' + esc(t) + '</h3><div class="meta"><span>' + (decks[course + "/" + id].slides || "") + ' slide</span></div><span class="go">▶ Trình chiếu</span></a>';
          }).join("") + "</div></div>";
      }).join("") || '<div class="state"><h3>Chưa có bản trình chiếu</h3></div>';
    }).catch(function () {
      H.showError(box, "Không tải được trạng thái các bài.", loadState);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-open],[data-close],[data-show],[data-list],[data-toggle]");
    if (!b || !root.contains(b)) return;
    if (b.dataset.toggle) toggleOpen(b.dataset.toggle, b.dataset.to, b);
    else if (b.dataset.open) openPin(b.dataset.open, b);
    else if (b.dataset.close) closePin(b.dataset.close);
    else if (b.dataset.show) showPin(b.dataset.show);
    else if (b.dataset.list) showList(b.dataset.list);
  });

  if (H.store.get("gv")) render(); else lockScreen("");
})();
