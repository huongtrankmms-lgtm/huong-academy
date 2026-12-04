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
  // Hộp "SỬA NỘI DUNG" đầu trang: bấm thẳng tới chỗ sửa (chỉ trên Góc giảng viên)
  var EDIT = [
    { icon: "📗", label: "Bài học · Bài tập · Môn", href: LINKS[0].href },
    { icon: "🎮", label: "Câu hỏi game", href: LINKS[1].href },
    { icon: "🏆", label: "Bảng xếp hạng (Sheet)", href: LINKS[1].href },
    { icon: "🎞️", label: "PPT trình chiếu", href: LINKS[3].href },
    { icon: "📂", label: "PDF bài giảng", href: LINKS[2].href },
    { icon: "📥", label: "Bài nộp (Drive)", href: "https://drive.google.com/drive/search?q=" + encodeURIComponent('"HUONG ACADEMY – Bài nộp"') },
    { icon: "⚙️", label: "Apps Script (cổng)", href: "https://script.google.com/home/projects/1O5-L6t_1Kk2LNfui1EtY9tCVidDD9oqMRidbp0rf8hosqdFmfHULyy2B/edit" },
    { icon: "🗺️", label: "Bản đồ tài liệu", href: LINKS[4].href }
  ];
  var TOOLS = [
    { icon: "🎡", title: "Vòng quay gọi tên", text: "Dán danh sách lớp, quay ra một bạn.", href: "games/vong-quay.html" },
    { icon: "🦆", title: "Đua vịt", text: "Mỗi bạn một chú vịt, vịt về nhất được gọi.", href: "games/dua-vit.html" },
    { icon: "⏰", title: "Timer lớp học", text: "Đếm ngược, đếm lên, chiếu lớp.", href: "timer/index.html" },
    { icon: "🔁", title: "Thêm bộ câu hỏi", text: "Chuyển câu hỏi Kahoot, Blooket, Word sang trò chơi.", href: "games/chuyen-doi.html" },
    { icon: "🏆", title: "Bảng xếp hạng game", text: "Chiếu top 10, xem điểm từng bạn, tải Excel, làm mới bảng.", href: "games/bang-xep-hang.html" }
  ];

  /* ---------- kiểm tra mã giảng viên ---------- */
  function hex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  // Mã đúng khi Cổng nội dung (Apps Script) xác nhận, hoặc mở được bản trình chiếu. Không phân biệt hoa/thường.
  function checkCode(code) {
    var G = window.HA_SHEET && window.HA_SHEET.gate;
    var viaGate = G ? fetch(G + (G.indexOf("?") < 0 ? "?" : "&") + "op=ping&gv=" + encodeURIComponent(String(code).trim()) + (window.HA_SHEET && window.HA_SHEET.device ? "&dev=" + encodeURIComponent(window.HA_SHEET.device()) : ""), { credentials: "omit" })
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

  /* ---------- BẢNG ĐIỀU KHIỂN: 4 con số tóm tắt ở đầu trang (chỉ thêm, các phần cũ giữ nguyên) ---------- */
  function dashTile(id, target, label) {
    return '<a class="gv-dt" href="#' + target + '" id="gv-dt-' + id + '"><b class="gv-dt-n">…</b><span>' + esc(label) + "</span></a>";
  }
  /* ---------- THÔNG BÁO CHO LỚP: lưu vào tab THONG_BAO (cổng: op notice) + chép tin cho Zalo ---------- */
  var NOTICE_TPL = [
    ["Đổi lịch học", "ĐỔI LỊCH HỌC: "],
    ["Lịch thi", "LỊCH THI: "],
    ["Đã có điểm", "ĐÃ CÓ ĐIỂM: "]
  ];
  function zaloText(text, link) { return "[HUONG ACADEMY] " + text + "\nXem: " + (link || STUDENT_URL); }
  function copyText(t) {
    try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return false; }); } catch (e) {}
    return Promise.resolve(false);
  }
  // Dùng chung cho phần khác (vd. CÔNG BỐ ĐIỂM): HA_ANNOUNCE.add("Đã có điểm …", link?) → Promise
  function addAnnouncement(text, link) {
    return gate("notice", "&text=" + encodeURIComponent(text) + (link ? "&link=" + encodeURIComponent(link) : ""));
  }
  window.HA_ANNOUNCE = { add: addAnnouncement, zaloText: zaloText };
  function bindNotice() {
    var ta = document.getElementById("gv-notice-text"), go = document.getElementById("gv-notice-go"), out = document.getElementById("gv-notice-out");
    if (!ta) return;
    H.$all("[data-tpl]", root).forEach(function (b) {
      b.addEventListener("click", function () { var t = NOTICE_TPL[Number(b.dataset.tpl)][1]; if (ta.value.indexOf(t) !== 0) ta.value = t + ta.value; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
    });
    go.addEventListener("click", function () {
      var text = ta.value.replace(/\s+/g, " ").trim();
      if (!text) { H.toast("Cô gõ nội dung thông báo trước nhé", "err"); ta.focus(); return; }
      var msg = zaloText(text);
      var copied = copyText(msg); // chép ngay lúc bấm (trình duyệt chỉ cho chép khi vừa bấm)
      go.disabled = true; go.textContent = "ĐANG ĐĂNG…";
      addAnnouncement(text).then(function () {
        ta.value = "";
        if (window.HA_SHEET) window.HA_SHEET.clearCache();
        return copied.then(function (ok) {
          out.hidden = false;
          out.innerHTML = "✅ Đã đăng lên Trang chủ. " + (ok ? "<b>Tin Zalo đã được chép</b>: mở nhóm lớp, nhấn giữ ô chat → Dán." : "Chép tin này dán vào nhóm Zalo:") +
            '<span class="gv-notice-msg">' + esc(msg).replace(/\n/g, "<br>") + '</span><button type="button" class="btn btn-ghost btn-sm" id="gv-notice-copy">CHÉP LẠI TIN ZALO</button>';
          document.getElementById("gv-notice-copy").onclick = function () { copyText(msg).then(function (k) { if (k) H.toast("Đã chép tin Zalo"); else window.prompt("Sao chép tin này:", msg); }); };
          H.toast("Đã đăng thông báo", "ok");
        });
      }).catch(function (e) { H.toast("Chưa đăng được: " + e.message, "err"); })
        .then(function () { go.disabled = false; go.textContent = "📣 ĐĂNG THÔNG BÁO"; });
    });
  }
  function setTile(id, text) { var b = document.getElementById("gv-dt-" + id); if (b) b.querySelector(".gv-dt-n").textContent = text; }

  function render() {
    root.innerHTML =
      '<div class="gv-dash card"><div class="gv-dash-head"><span class="eyebrow">Bảng điều khiển</span><button class="btn btn-ghost btn-sm" type="button" id="gv-dash-reload">↻ TẢI LẠI</button></div>' +
        '<div class="gv-dash-tiles">' +
          dashTile("today", "gv-qr-box", "có mặt hôm nay") + dashTile("open", "gv-lessons", "bài mở cả lớp") +
          dashTile("games", "gv-games-box", "bộ game đang mở") + dashTile("subs", "gv-tasks", "bài đang mở nộp") +
        "</div></div>" +
      '<div class="gv-notice card" id="gv-notice-box"><span class="eyebrow">Thông báo cho lớp</span>' +
        '<p class="muted" style="margin:6px 0 10px">Gõ 1 dòng rồi bấm ĐĂNG: thông báo hiện ở đầu Trang chủ của sinh viên, và tin nhắn cho nhóm Zalo được chép sẵn, cô chỉ cần dán vào nhóm lớp.</p>' +
        '<div class="btn-row gv-notice-tpl">' + NOTICE_TPL.map(function (t, i) { return '<button type="button" class="btn btn-ghost btn-sm" data-tpl="' + i + '">' + esc(t[0]) + "</button>"; }).join("") + "</div>" +
        '<textarea id="gv-notice-text" rows="2" maxlength="300" placeholder="Ví dụ: Thứ 5 tuần này nghỉ, học bù sáng thứ 7 phòng A305"></textarea>' +
        '<div class="btn-row"><button type="button" class="btn btn-lime" id="gv-notice-go">📣 ĐĂNG THÔNG BÁO</button>' +
        '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + esc(LINKS[0].href) + '">SỬA / ẨN TRONG SHEET</a></div>' +
        '<p class="gv-notice-out" id="gv-notice-out" hidden></p>' +
      "</div>" +
      '<div class="gv-edit card"><span class="eyebrow">Sửa nội dung</span><div class="gv-edit-row">' +
        EDIT.map(function (e) { return '<a class="gv-edit-btn" target="_blank" rel="noopener" href="' + esc(e.href) + '"><span aria-hidden="true">' + e.icon + "</span>" + esc(e.label) + "</a>"; }).join("") +
      "</div></div>" +
      '<div class="gv-qr card" id="gv-qr-box">' +
        '<span class="eyebrow">Cuối buổi học</span><h2>TẠO <span class="hl">QR ĐIỂM DANH</span></h2>' +
        '<p class="muted" style="margin:0 0 14px">Chọn bài vừa dạy rồi bấm nút: mã QR + PIN hiện to trên màn hình.</p>' +
        '<label class="gv-field"><span>Bài vừa dạy</span><select id="gv-pick" disabled><option>Đang tải danh sách bài…</option></select></label>' +
        '<label class="gv-field"><span>Mã dùng trong (ngắn hơn = khó gửi mã cho bạn vắng)</span><select id="gv-min"><option value="2">2 phút</option><option value="3">3 phút</option><option value="5">5 phút</option><option value="10">10 phút</option></select></label>' +
        '<button class="btn btn-lime gv-qr-go" type="button" id="gv-qr-go" disabled>📱 TẠO QR CUỐI BUỔI</button>' +
        '<p style="margin:12px 0 0;text-align:center"><a href="' + esc(H.url("diem-danh/index.html")) + '">Xem ai đã có mặt hôm nay →</a></p>' +
      "</div>" +
      '<div class="gv-share card">' +
        '<div><span class="eyebrow">Gửi cho sinh viên</span><p class="gv-url">' + esc(STUDENT_URL) + '</p><p class="muted" style="margin:0">Sinh viên chỉ thấy bài cô đã mở. Link trang này (' + esc(TEACHER_URL) + ") đừng gửi cho sinh viên.</p></div>" +
        '<div class="btn-row"><button class="btn btn-lime btn-sm" type="button" data-copy="' + esc(STUDENT_URL) + '">SAO CHÉP LINK SINH VIÊN</button><button class="btn btn-ghost btn-sm" type="button" id="gv-out">THOÁT TRÊN MÁY NÀY</button></div>' +
      "</div>" +
      head("Cuối buổi học", 'ĐIỂM DANH <span class="hl">&amp; MỞ BÀI</span>') +
      '<p class="callout">Mỗi lần bấm <b>QR CUỐI BUỔI</b> là một mã mới: sinh viên quét để điểm danh và mở bài đó. <b>🔓 MỞ CẢ LỚP</b> = mở cho cả bạn vắng. Bạn không có điện thoại: bấm <b>ĐIỂM DANH</b> → <b>+ ĐIỂM DANH TAY</b>.</p>' +
      '<div class="btn-row" style="margin-bottom:20px"><a class="btn btn-ghost" target="_blank" rel="noopener" href="' + esc(LINKS[0].href) + '">MỞ SHEET</a><button class="btn btn-ghost" type="button" id="gv-reload">TẢI LẠI TRẠNG THÁI</button></div>' +
      '<div id="gv-lessons"></div>' +
      head("Bài tập & Thi", 'NỘP BÀI <span class="hl">&amp; CHẤM ĐIỂM</span>') +
      '<p class="callout">Bấm <b>MỞ NỘP BÀI</b> → chiếu mã cho lớp. Sinh viên nộp file PDF (tối đa 10 MB). Bấm <b>BÀI NỘP</b> để xem file, chấm điểm, tải Excel. Sinh viên chỉ thấy điểm khi cô bấm <b>CÔNG BỐ ĐIỂM</b>.</p>' +
      '<div class="btn-row gv-task-bar"><label class="gv-field gv-dur"><span>Thời gian nộp khi bấm MỞ NỘP BÀI</span><select id="gv-dur">' +
        [[30, "30 phút"], [45, "45 phút"], [60, "60 phút"], [90, "90 phút"], [120, "2 giờ"], [180, "3 giờ"], [1440, "1 ngày"], [4320, "3 ngày"], [10080, "7 ngày"], [20160, "14 ngày"]]
          .map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("") +
      '</select></label><button class="btn btn-ghost" type="button" id="gv-task-reload">TẢI LẠI</button></div>' +
      '<div id="gv-tasks"></div>' +
      '<div id="gv-games-box">' + head("Cho sinh viên chơi", 'MỞ / KHÓA <span class="hl">BỘ GAME</span>') +
      '<p class="callout">Bộ đang <b>🔒 KHÓA</b> thì sinh viên không thấy. Bấm <b>🔓 MỞ CHO SV</b> khi muốn cả lớp chơi (giống nút ở trang Games).</p>' +
      '<div class="btn-row" style="margin-bottom:20px"><button class="btn btn-ghost" type="button" id="gv-game-reload">TẢI LẠI</button></div>' +
      '<div id="gv-games"></div></div>' +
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
      // máy dùng chung: xoá luôn bài giảng đã lưu để dạy khi mất mạng
      if (window.HA_OFFLINE) window.HA_OFFLINE.clear();
      lockScreen("");
    });
    document.getElementById("gv-reload").addEventListener("click", function () {
      loadState();
    });
    var dur = document.getElementById("gv-dur");
    dur.value = H.store.get("gvDur", "60"); dur.onchange = function () { H.store.set("gvDur", dur.value); };
    document.getElementById("gv-task-reload").addEventListener("click", loadTasks);
    bindNotice();
    document.getElementById("gv-dash-reload").addEventListener("click", function () { loadState(); loadTasks(); loadToday(); loadGames(); });
    document.getElementById("gv-game-reload").addEventListener("click", loadGames);
    loadState();
    loadTasks();
    loadToday();
    loadGames();
    if (!todayTimer) todayTimer = setInterval(function () { if (!document.hidden && document.getElementById("gv-dt-today")) loadToday(); }, 60000);
    if (location.hash) setTimeout(function () { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ block: "start" }); }, 1500);
  }

  /* số bạn có mặt hôm nay (cổng: op today, như trang Điểm danh) */
  var todayTimer = null;
  function loadToday() {
    if (!window.HA_SHEET || !window.HA_SHEET.gate) { setTile("today", "–"); return; }
    gate("today").then(function (d) {
      var seen = {}, n = 0;
      (d.rows || []).forEach(function (r) { if (!seen[r.mssv]) { seen[r.mssv] = 1; n++; } });
      setTile("today", n + (d.roster && d.roster.length ? "/" + d.roster.length : ""));
    }).catch(function () { setTile("today", "?"); });
  }
  /* MỞ / KHÓA bộ game: dùng lại HA_GAMES.load + HA_GAMES.setOpen (cổng: op games, setgame) như trang Games */
  function loadGames() {
    var box = document.getElementById("gv-games"), G = window.HA_GAMES;
    if (!box) return;
    if (!G) { box.innerHTML = '<div class="state"><h3>Chưa tải được phần Games</h3></div>'; setTile("games", "–"); return; }
    H.showLoading(box, "Đang đọc các bộ trò chơi…");
    if (G.reset) G.reset();
    Promise.all([G.load(), H.getCourses().catch(function () { return []; })]).then(function (res) {
      H.done(box);
      var sets = (res[0] && res[0].sets) || [], courses = res[1] || [];
      var cname = function (id) { var c = courses.filter(function (x) { return x.id === id; })[0]; return c ? c.title : (id === "chung" ? "Chung" : id); };
      setTile("games", sets.filter(function (x) { return x.open; }).length + "/" + sets.length);
      if (!sets.length) { box.innerHTML = '<div class="state"><h3>Chưa có bộ câu hỏi nào</h3><p style="margin:0">Thêm câu hỏi vào tab TRO_CHOI của Sheet trò chơi.</p></div>'; return; }
      var groups = {}, order = [];
      sets.forEach(function (x) { if (!groups[x.course]) { groups[x.course] = []; order.push(x.course); } groups[x.course].push(x); });
      box.innerHTML = order.map(function (cid) {
        return '<div class="course-block"><h2>' + esc(cname(cid)) + '</h2><ul class="gv-lessons">' + groups[cid].map(function (x) {
          return '<li><span class="gv-no">🎮</span><span class="gv-t">' + esc(x.title) + ' <small class="muted">· ' + x.questions.length + ' câu</small></span><span class="gv-act">' +
            '<span class="st-switch game-switch" role="group" aria-label="Cho sinh viên chơi bộ ' + esc(x.title) + '" data-bo="' + esc(x.id) + '">' +
            '<button type="button" data-on="1" aria-pressed="' + !!x.open + '">🔓 Mở cho SV</button><button type="button" data-on="0" aria-pressed="' + !x.open + '">🔒 Khóa</button></span>' +
            '<a class="btn btn-ghost btn-sm" href="' + esc(H.url("games/play.html?bo=" + encodeURIComponent(x.id))) + '">XEM / CHIẾU</a></span></li>';
        }).join("") + "</ul></div>";
      }).join("");
    }).catch(function () { setTile("games", "?"); H.showError(box, "Không tải được danh sách trò chơi.", loadGames); });
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".game-switch button");
    if (!btn || !root.contains(btn)) return;
    var sw = btn.parentNode, prev = sw.querySelector('[aria-pressed="true"]'), on = btn.getAttribute("data-on") === "1";
    if (prev === btn || sw.classList.contains("busy")) return;
    sw.classList.add("busy");
    H.$all("button", sw).forEach(function (x) { x.setAttribute("aria-pressed", String(x === btn)); });
    window.HA_GAMES.setOpen(sw.getAttribute("data-bo"), on).then(function () {
      H.toast(on ? "Đã MỞ bộ này cho sinh viên" : "Đã KHÓA bộ này");
      var all = H.$all(".game-switch", root);
      setTile("games", all.filter(function (x) { return x.querySelector('[data-on="1"][aria-pressed="true"]'); }).length + "/" + all.length);
    }).catch(function (err) {
      H.$all("button", sw).forEach(function (x) { x.setAttribute("aria-pressed", String(x === prev)); });
      H.toast("Chưa lưu được: " + (err && err.message || "mạng chậm") + ". Thử lại.", "err");
    }).then(function () { sw.classList.remove("busy"); });
  });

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
    if (minSel) { minSel.value = H.store.get("gvMinutes", "5"); minSel.onchange = function () { H.store.set("gvMinutes", minSel.value); }; }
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
    var nAll = 0, nOpen = 0;
    lessonRows().forEach(function (g) { g.all.forEach(function (l) { nAll++; if (statusOf(g.c.id, l).all) nOpen++; }); });
    setTile("open", nOpen + "/" + nAll);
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
    var mins = (document.getElementById("gv-min") || {}).value || H.store.get("gvMinutes", "5");
    gate("open", "&lesson=" + encodeURIComponent(key) + "&minutes=" + encodeURIComponent(mins)).then(function (d) {
      pins[key] = d; drawLessons(); showPin(key);
    }).catch(function (e) { H.toast("Không mở được: " + e.message, "err"); drawLessons(); });
  }
  function closePin(key) {
    gate("close", "&lesson=" + encodeURIComponent(key)).then(function () {
      delete pins[key]; drawLessons(); H.toast("Đã kết thúc. Bạn nào đã điểm danh vẫn giữ bài.");
    }).catch(function (e) { H.toast("Không đóng được: " + e.message, "err"); });
  }

  /* =========================================================
     BÀI TẬP & THI: mở nộp bài bằng PIN riêng, xem bài nộp, chấm điểm, xuất Excel
     ========================================================= */
  var tasks = null;
  var KIND_TAG = function (t) { return t.nhom ? "Nhóm" : /giữa|giua/i.test(t.loai) ? "Giữa kỳ" : /cuối|cuoi/i.test(t.loai) ? "Cuối kỳ" : /cá nhân|ca nhan/i.test(t.loai) ? "Cá nhân" : (t.loai || "Bài tập"); };
  function dt(t) { var d = new Date(t), z = function (n) { return ("0" + n).slice(-2); }; return z(d.getDate()) + "/" + z(d.getMonth() + 1) + " " + hm(t); }
  var COURSE_LIST = null; // tên môn đầy đủ (tải riêng để không hiện "printing")
  function courseName(id) {
    var list = (state && state.courses) || COURSE_LIST || [];
    var c = list.filter(function (x) { return x.id === id; })[0]; return c ? c.title : id;
  }
  function loadTasks() {
    var box = document.getElementById("gv-tasks");
    if (!box) return;
    if (!GATE) { box.innerHTML = '<div class="state"><h3>Chưa bật Cổng nội dung</h3></div>'; return; }
    H.showLoading(box, "Đang đọc danh sách bài tập & thi…");
    H.getCourses().then(function (l) { COURSE_LIST = l; if (tasks) drawTasks(); }).catch(function () {});
    gate("tasks").then(function (d) { tasks = d.tasks || []; drawTasks(); hashAction(); })
      .catch(function (e) { setTile("subs", "?"); H.showError(box, "Chưa đọc được bài tập & thi: " + e.message, loadTasks); });
  }
  // Từ trang Bài tập & Thi: #chia-se=<mã bài> → mở nộp + hiện QR, PIN, link; #cham=<mã bài> → mở bài nộp để chấm
  function hashAction() {
    var m = /^#(chia-se|cham)=(.+)$/.exec(location.hash || ""); if (!m) return;
    var id = decodeURIComponent(m[2]), t = taskOf(id);
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (!t) { H.toast("Không thấy bài này trong danh sách nộp bài.", "err"); return; }
    if (m[1] === "cham") { showSubs(id); return; }
    if (t.pin && t.exp > Date.now()) showExam(id); else examOpen(id, {});
  }
  function taskOf(id) { return (tasks || []).filter(function (t) { return t.id === id; })[0]; }
  function drawTasks() {
    var box = document.getElementById("gv-tasks");
    if (!box || !tasks) return;
    H.done(box);
    setTile("subs", String(tasks.filter(function (t) { return t.pin && t.exp > Date.now(); }).length));
    if (!tasks.length) { box.innerHTML = '<div class="state"><h3>Chưa có bài tập hay bài thi</h3><p style="margin:0">Thêm dòng vào tab BAI_TAP của Sheet (ma_mon, loai, tieu_de…), rồi bấm Tải lại.</p></div>'; return; }
    // Cùng cách chia như trang Bài tập & Thi: MÔN → nhóm · quá trình cá nhân · giữa kỳ · cuối kỳ
    var KINDS = [["Nhóm", "Bài tập nhóm"], ["Cá nhân", "Bài tập quá trình cá nhân"], ["Giữa kỳ", "Thi giữa kỳ"], ["Cuối kỳ", "Thi cuối kỳ"]];
    function kindOf(t) { var l = t.loai || ""; return /giữa|giua/i.test(l) ? "Giữa kỳ" : /cuối|cuoi/i.test(l) ? "Cuối kỳ" : /cá nhân|ca nhan/i.test(l) ? "Cá nhân" : "Nhóm"; }
    var groups = {}, order = [];
    tasks.forEach(function (t) { if (!groups[t.ma_mon]) { groups[t.ma_mon] = []; order.push(t.ma_mon); } groups[t.ma_mon].push(t); });
    var known = ((state && state.courses) || COURSE_LIST || []).map(function (c) { return c.id; });
    order.sort(function (x, y) { var a = known.indexOf(x), b = known.indexOf(y); return (a < 0 ? 99 : a) - (b < 0 ? 99 : b); });
    function row(t) {
        var open = t.pin && t.exp > Date.now() - 600000, act = "";
        if (open) act += '<span class="gv-pin">PIN ' + esc(t.pin) + "</span>" + '<small class="muted">' + (t.exp > Date.now() ? "đến " + dt(t.exp) : "đang ân hạn") + "</small>" +
          '<button class="btn btn-lime btn-sm" data-xshow="' + esc(t.id) + '">CHIẾU MÃ</button><button class="btn btn-ghost btn-sm" data-xcopy="' + esc(t.id) + '">SAO CHÉP LINK</button><button class="btn btn-ghost btn-sm" data-xclose="' + esc(t.id) + '">ĐÓNG NỘP</button>';
        else act += '<button class="btn btn-lime btn-sm" data-xopen="' + esc(t.id) + '">MỞ NỘP BÀI</button>';
        act += '<button class="btn btn-ghost btn-sm" data-xsubs="' + esc(t.id) + '">BÀI NỘP (' + t.count + ")</button>";
        act += t.published ? '<span class="tag tag-lime">Đã công bố điểm</span>' : "";
        act += t.queries ? '<button class="gv-qtag" data-xsubs="' + esc(t.id) + '">THẮC MẮC (' + t.queries + ")</button>" : "";
        return '<li><span class="gv-t">' + esc(t.tieu_de) +
          (t.han_nop ? ' <small class="muted">· hạn ' + esc(t.han_nop) + "</small>" : "") + '</span><span class="gv-act">' + act + "</span></li>";
    }
    var live = tasks.filter(function (t) { return t.pin && t.exp > Date.now() - 600000; });
    var head = (live.length ? '<h3 class="gv-kind">ĐANG MỞ NỘP (' + live.length + ')</h3><ul class="gv-lessons">' + live.map(function (t) {
        return row(t).replace('<span class="gv-t">', '<span class="gv-t"><small class="muted">' + esc(courseName(t.ma_mon)) + "</small><br>");
      }).join("") + "</ul>" : '<p class="gv-task-hint">Chưa có bài nào đang mở nộp.</p>') +
      '<p class="gv-task-hint">Cách dễ nhất: vào <a href="' + H.url("bai-tap/index.html") + '">BÀI TẬP &amp; THI</a>, xem đề rồi bấm <b>CHIA SẺ CHO SINH VIÊN</b>.</p>';
    box.innerHTML = head + '<details class="gv-all"><summary>DANH SÁCH TẤT CẢ BÀI (' + tasks.length + ")</summary>" + order.map(function (cid) {
      return '<div class="course-block gv-task-course"><h2>' + esc(courseName(cid)) + "</h2>" + KINDS.map(function (k) {
        var sub = groups[cid].filter(function (t) { return kindOf(t) === k[0]; });
        if (!sub.length) return "";
        return '<h3 class="gv-kind">' + esc(k[1]) + " (" + sub.length + ')</h3><ul class="gv-lessons">' + sub.map(row).join("") + "</ul>";
      }).join("") + "</div>";
    }).join("") + "</details>";
  }
  function examOpen(id, btn) {
    var mins = (document.getElementById("gv-dur") || {}).value || H.store.get("gvDur", "60");
    btn.disabled = true; btn.textContent = "ĐANG MỞ…";
    gate("examopen", "&task=" + encodeURIComponent(id) + "&minutes=" + encodeURIComponent(mins)).then(function (d) {
      var t = taskOf(id); if (t) { t.pin = d.pin; t.exp = d.exp; }
      drawTasks(); showExam(id);
    }).catch(function (e) { H.toast("Không mở được: " + e.message, "err"); drawTasks(); });
  }
  function examClose(id) {
    if (!window.confirm("Đóng nộp bài? Sinh viên sẽ không nộp thêm được bằng mã này.")) return;
    gate("examclose", "&task=" + encodeURIComponent(id)).then(function () {
      var t = taskOf(id); if (t) { t.pin = ""; t.exp = 0; }
      drawTasks(); H.toast("Đã đóng nộp bài.", "ok");
    }).catch(function (e) { H.toast("Chưa đóng được: " + e.message, "err"); });
  }
  /* Màn chiếu mã nộp bài (nền trắng, chữ to như QR điểm danh) */
  /* Link nộp bài (có sẵn mã PIN) để gửi nhóm lớp: sinh viên dùng laptop bấm link là vào thẳng */
  function examLink(t) { return STUDENT_URL + "bai-tap/nop.html?pin=" + t.pin; }
  function copyLink(link) {
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () {
      H.toast("Đã sao chép link nộp bài. Dán vào nhóm lớp để sinh viên mở trên laptop.", "ok");
    }, function () { window.prompt("Sao chép link nộp bài này:", link); });
  }
  function showExam(id) {
    var t = taskOf(id); if (!t || !t.pin) return;
    var link = examLink(t);
    var el = document.createElement("div"), timer = null, poll = null;
    el.className = "pin-show"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Mã nộp bài");
    el.innerHTML = '<div class="ps-title">NỘP BÀI · ' + esc(t.tieu_de) + "</div>" +
      '<div class="ps-row"><div class="ps-qr">' + qrSVG(link) + "</div>" +
      '<div><div class="ps-help">Vào web → <b>Bài tập &amp; Thi</b> → <b>Nộp bài</b><br>gõ mã PIN</div><div class="ps-pin">' + esc(t.pin.slice(0, 3) + " " + t.pin.slice(3)) + "</div>" +
      '<div class="ps-help"><span class="ps-left">…</span> · Đã nộp: <b class="ps-count">' + t.count + "</b></div></div></div>" +
      '<div class="ps-link"><span class="ps-help">Dùng laptop? Mở link:</span> <b class="ps-url">' + esc(link.replace(/^https:\/\//, "")) + '</b></div>' +
      '<div class="ps-names"></div>' +
      '<div class="btn-row"><button class="btn btn-lime" data-copylink>SAO CHÉP LINK NỘP BÀI</button><button class="btn btn-ghost" data-hide>ẨN TÊN</button><button class="btn btn-ghost" data-x>THU NHỎ</button><button class="btn btn-ghost" data-fs>TOÀN MÀN HÌNH</button><button class="btn btn-ghost" data-end>ĐÓNG NỘP BÀI</button></div>';
    document.body.appendChild(el);
    var left = el.querySelector(".ps-left"), count = el.querySelector(".ps-count"), names = el.querySelector(".ps-names");
    function tick() {
      var ms = t.exp - Date.now();
      if (ms > 864e5) { left.innerHTML = "Nộp đến <b>" + esc(dt(t.exp)) + "</b>"; return; }
      if (ms <= 0) { left.innerHTML = ms > -600000 ? "<b>Hết giờ</b> (còn nhận muộn " + Math.ceil((ms + 600000) / 60000) + " phút)" : "<b>Đã đóng</b>"; return; }
      var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600);
      left.innerHTML = "Còn <b>" + (h ? h + ":" : "") + ("0" + Math.floor(s % 3600 / 60)).slice(-2) + ":" + ("0" + (s % 60)).slice(-2) + "</b>";
    }
    function refresh() {
      gate("subs", "&task=" + encodeURIComponent(id)).then(function (d) {
        var seen = {}, rows = (d.rows || []).filter(function (r) { if (seen[r.mssv]) return false; seen[r.mssv] = 1; return true; });
        count.textContent = rows.length; t.count = rows.length;
        names.innerHTML = rows.slice(-12).reverse().map(function (r) { return "<span>" + esc(r.ten) + "</span>"; }).join("");
      }).catch(function () {});
    }
    timer = setInterval(tick, 1000); tick();
    poll = setInterval(refresh, 10000); refresh();
    function bye() { clearInterval(timer); clearInterval(poll); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} el.remove(); document.removeEventListener("keydown", k); drawTasks(); }
    function k(e) { if (e.key === "Escape") bye(); }
    document.addEventListener("keydown", k);
    el.querySelector("[data-x]").addEventListener("click", bye);
    el.querySelector("[data-hide]").addEventListener("click", function (e) { var h = names.classList.toggle("is-hidden"); e.target.textContent = h ? "HIỆN TÊN" : "ẨN TÊN"; });
    el.querySelector("[data-fs]").addEventListener("click", function () { try { el.requestFullscreen(); } catch (e) {} });
    el.querySelector("[data-end]").addEventListener("click", function () { bye(); examClose(id); });
    el.querySelector("[data-copylink]").addEventListener("click", function () { copyLink(link); });
  }
  /* Danh sách bài nộp: mở file, chấm điểm, nhận xét (tự lưu), xuất Excel, công bố điểm */
  function showSubs(id) {
    var t = taskOf(id) || { id: id, tieu_de: id };
    var m = H.modal("Bài nộp · " + t.tieu_de, '<div class="state" role="status">Đang tải…</div>', "");
    var body = m.querySelector(".modal-body"), acts = m.querySelector(".m-actions");
    m.querySelector(".modal-box").classList.add("gv-wide");
    gate("subs", "&task=" + encodeURIComponent(id)).then(function (d) {
      var rows = d.rows || [], latest = {}, showOld = false;
      rows.forEach(function (r) { latest[r.mssv] = r.id; }); // dòng sau = lần nộp mới hơn
      function cur() { return rows.filter(function (r) { return latest[r.mssv] === r.id; }); }
      acts.innerHTML = (d.folder ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(d.folder) + '">THƯ MỤC DRIVE</a>' : "") +
        '<button class="btn btn-ghost btn-sm" data-xls>TẢI EXCEL</button>' +
        '<label class="gv-hours"' + (d.published ? " hidden" : "") + '>Hạn thắc mắc <select data-hours><option value="48">48 giờ</option><option value="24">24 giờ</option></select></label>' +
        '<button class="btn btn-' + (d.published ? "ghost" : "lime") + ' btn-sm" data-pub>' + (d.published ? "ẨN ĐIỂM" : "CÔNG BỐ ĐIỂM") + "</button>";
      var queries = d.queries || [], asked = {};
      queries.forEach(function (q) { asked[q.mssv] = q; });
      function draw() {
        var list = showOld ? rows : cur(), old = rows.length - cur().length;
        var graded = cur().filter(function (r) { return r.diem !== ""; }).length;
        body.innerHTML = '<p class="muted" style="margin:0 0 12px">' + cur().length + " bạn đã nộp · đã chấm " + graded + "/" + cur().length +
          (d.published ? ' · <b class="gold">điểm đang công bố</b>' + (d.win ? (d.win.closed ? " · <b>ĐIỂM ĐÃ CHỐT</b>" : " · hạn thắc mắc đến " + esc(dt(d.win.until))) : "") : " · điểm chưa công bố") +
          (old ? ' · <button type="button" class="pin-notme" data-old>' + (showOld ? "Ẩn" : "Hiện") + " " + old + " lần nộp cũ</button>" : "") + "</p>" +
          (queries.length ? '<div class="gv-queries"><h4>Thắc mắc điểm (' + queries.length + ')</h4><ul>' + queries.map(function (q) {
            return "<li><b>" + esc(q.ten) + "</b> · " + esc(q.mssv) + ' <small class="muted">· ' + esc(dt(q.t)) + (q.diem !== "" ? " · điểm lúc gửi " + esc(q.diem) : "") + "</small><br>" + esc(q.ly_do) + "</li>";
          }).join("") + '</ul><small class="muted">Sửa điểm ngay trong bảng dưới nếu cần (mọi lần sửa đều được ghi lại). Thắc mắc lưu ở tab THAC_MAC của Sheet.</small></div>' : "") +
          (list.length ? '<div class="gv-scroll"><table class="gv-table gv-grade"><thead><tr><th>#</th><th>Sinh viên</th><th>Bài nộp</th><th>Lúc nộp</th><th>Điểm</th><th>Nhận xét</th><th></th></tr></thead><tbody>' +
          list.map(function (r, i) {
            var files = r.ids.map(function (fid, j) { return '<a target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + encodeURIComponent(fid) + '/view">' + esc(r.files[j] || "file " + (j + 1)) + "</a>"; });
            if (r.link) files.push('<a target="_blank" rel="noopener" href="' + esc(/^https:\/\//.test(r.link) ? r.link : "#") + '">🔗 Link bài làm</a>');
            var isOld = latest[r.mssv] !== r.id;
            return '<tr' + (isOld ? ' class="is-old"' : "") + "><td>" + (i + 1) + "</td><td><b>" + esc(r.ten) + "</b><br><small>" + esc(r.mssv) + (r.lop ? " · " + esc(r.lop) : "") + "</small>" +
              (r.members ? '<br><small class="muted">Nhóm: ' + esc(r.members) + "</small>" : "") + (asked[r.mssv] ? '<br><span class="gv-qtag">THẮC MẮC</span>' : "") + "</td>" +
              '<td class="gv-files">' + files.join("<br>") + "</td>" +
              "<td>" + esc(dt(r.t)) + (r.lan > 1 ? "<br><small>lần " + r.lan + (isOld ? " (cũ)" : "") + "</small>" : "") + (/muộn/i.test(r.late) ? '<br><span class="lock-tag">' + esc(r.late) + "</span>" : "") + "</td>" +
              '<td><input class="gv-score" data-id="' + esc(r.id) + '" data-f="diem" inputmode="decimal" maxlength="5" value="' + esc(r.diem) + '" aria-label="Điểm của ' + esc(r.ten) + '"></td>' +
              '<td><textarea class="gv-nx" data-id="' + esc(r.id) + '" data-f="nx" rows="2" maxlength="500" aria-label="Nhận xét cho ' + esc(r.ten) + '">' + esc(r.nx) + "</textarea></td>" +
              '<td><button type="button" class="nb-x" data-del="' + esc(r.id) + '" title="Xóa bài nộp này" aria-label="Xóa bài nộp của ' + esc(r.ten) + '">✕</button></td></tr>';
          }).join("") + "</tbody></table></div>" : '<div class="state"><h3>Chưa có bài nộp</h3><p style="margin:0">Bấm MỞ NỘP BÀI để thu bài.</p></div>');
        var o = body.querySelector("[data-old]"); if (o) o.addEventListener("click", function () { showOld = !showOld; draw(); });
      }
      function save(el) {
        var r = rows.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!r) return;
        var row = el.closest("tr"), diem = row.querySelector("[data-f=diem]").value.trim(), nx = row.querySelector("[data-f=nx]").value.trim();
        if (diem === r.diem && nx === r.nx) return;
        if (diem && !/^\d{1,3}([.,]\d{1,2})?$/.test(diem)) { H.toast("Điểm phải là số, ví dụ 8.5", "err"); el.focus(); return; }
        el.classList.add("is-saving");
        gate("grade", "&id=" + encodeURIComponent(r.id) + "&diem=" + encodeURIComponent(diem) + "&nx=" + encodeURIComponent(nx)).then(function (x) {
          r.diem = x.diem; r.nx = x.nx; el.classList.remove("is-saving"); el.classList.add("is-saved");
          H.$all("[data-f]", row).forEach(function (f) { delete f.dataset.dirty; });
          setTimeout(function () { el.classList.remove("is-saved"); }, 1500);
        }).catch(function (e) { el.classList.remove("is-saving"); H.toast("Chưa lưu được: " + e.message, "err"); });
      }
      body.addEventListener("change", function (e) { if (e.target.dataset && e.target.dataset.f) save(e.target); });
      // đang gõ điểm/nhận xét chưa lưu mà rời trang: trình duyệt hỏi lại
      body.addEventListener("input", function (e) { if (e.target.dataset && e.target.dataset.f) e.target.dataset.dirty = "1"; });
      window.addEventListener("beforeunload", function (e) { if (body.isConnected && body.querySelector("[data-dirty]")) { e.preventDefault(); e.returnValue = ""; } });
      body.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.classList.contains("gv-score")) { e.preventDefault(); save(e.target); var n = e.target.closest("tr").nextElementSibling; if (n) n.querySelector(".gv-score").focus(); } });
      body.addEventListener("click", function (e) {
        var b = e.target.closest("[data-del]"); if (!b) return;
        var r = rows.filter(function (x) { return x.id === b.dataset.del; })[0];
        if (!r || !window.confirm("Xóa bài nộp của " + r.ten + " (" + r.mssv + ")? File của lần nộp này sẽ vào Thùng rác Drive.")) return;
        gate("delsub", "&id=" + encodeURIComponent(r.id)).then(function () {
          rows = rows.filter(function (x) { return x.id !== r.id; });
          latest = {}; rows.forEach(function (x) { latest[x.mssv] = x.id; });
          draw(); H.toast("Đã xóa.", "ok"); loadTasks();
        }).catch(function (e2) { H.toast("Chưa xóa được: " + e2.message, "err"); });
      });
      acts.querySelector("[data-xls]").addEventListener("click", function () {
        var out = [["STT", "MSSV", "Họ và tên", "Lớp", "Thành viên nhóm", "Thời gian nộp", "Đúng hạn / Muộn", "Lần nộp", "Số file", "Cam kết", "Điểm", "Nhận xét", "Link bài làm", "Thư mục Drive"]];
        cur().forEach(function (r, i) {
          var dnum = r.diem === "" ? "" : Number(r.diem);
          out.push([i + 1, r.mssv, r.ten, r.lop || "", r.members || "", dt(r.t).replace(" ", "/" + new Date(r.t).getFullYear() + " "), r.late, r.lan, r.ids.length, r.pledge || "", isNaN(dnum) ? r.diem : dnum, r.nx || "", r.link || "", r.folder || ""]);
        });
        window.HA_XLSX.download("diem-" + id + "-" + new Date().toISOString().slice(0, 10) + ".xlsx", String(t.tieu_de || id), out, [5, 13, 26, 10, 30, 18, 14, 8, 7, 22, 7, 40, 30, 30]);
      });
      acts.querySelector("[data-pub]").addEventListener("click", function (e) {
        var on = !d.published, btn = e.target;
        var hours = (acts.querySelector("[data-hours]") || {}).value || "48";
        if (on && !window.confirm("Công bố điểm? Mỗi sinh viên chỉ xem được ĐIỂM CỦA MÌNH bằng MSSV + mã biên nhận. Sinh viên được gửi thắc mắc trong " + hours + " giờ, sau đó điểm được chốt.")) return;
        // Công bố: tự đăng thông báo "Đã có điểm" lên trang chủ + chép sẵn tin cho nhóm Zalo
        var ann = "Đã có điểm " + (t.tieu_de || id) + ". Xem điểm bằng MSSV + mã biên nhận. Thắc mắc gửi qua form trong " + hours + " giờ, không nhắn tin riêng.";
        var annLink = STUDENT_URL + "bai-tap/nop.html#xem-diem", copied = Promise.resolve(false);
        if (on && window.HA_ANNOUNCE) { var zt = window.HA_ANNOUNCE.zaloText(ann, annLink); copied = (navigator.clipboard ? navigator.clipboard.writeText(zt).then(function () { return true; }, function () { return false; }) : Promise.resolve(false)); }
        btn.disabled = true;
        gate("publish", "&task=" + encodeURIComponent(id) + "&on=" + (on ? 1 : 0) + "&hours=" + hours).then(function (x) {
          if (on && x.published && window.HA_ANNOUNCE) {
            window.HA_ANNOUNCE.add(ann, annLink).then(function () {
              return copied.then(function (ok) { H.toast("Đã đăng thông báo \"Đã có điểm\" lên trang chủ." + (ok ? " Tin nhắn cho nhóm Zalo đã được chép, chỉ cần dán." : ""), "ok"); });
            }, function (e3) { H.toast("Đã công bố điểm nhưng chưa đăng được thông báo: " + e3.message, "err"); });
          }
          d.published = x.published; d.win = x.win || null; var tt = taskOf(id); if (tt) tt.published = x.published;
          var hl = acts.querySelector(".gv-hours"); if (hl) hl.hidden = !!x.published;
          btn.disabled = false; btn.textContent = x.published ? "ẨN ĐIỂM" : "CÔNG BỐ ĐIỂM"; btn.className = "btn btn-" + (x.published ? "ghost" : "lime") + " btn-sm";
          draw(); drawTasks(); H.toast(x.published ? "Đã công bố điểm." : "Đã ẩn điểm.", "ok");
        }).catch(function (e2) { btn.disabled = false; H.toast("Chưa lưu được: " + e2.message, "err"); });
      });
      draw();
    }).catch(function (e) { body.innerHTML = '<div class="state error"><h3>Không tải được</h3><p>' + esc(e.message) + "</p></div>"; });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-xopen],[data-xshow],[data-xclose],[data-xsubs],[data-xcopy]");
    if (!b || !root.contains(b)) return;
    if (b.dataset.xopen) examOpen(b.dataset.xopen, b);
    else if (b.dataset.xshow) showExam(b.dataset.xshow);
    else if (b.dataset.xcopy) { var tc = taskOf(b.dataset.xcopy); if (tc && tc.pin) copyLink(examLink(tc)); }
    else if (b.dataset.xclose) examClose(b.dataset.xclose);
    else if (b.dataset.xsubs) showSubs(b.dataset.xsubs);
  });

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
      Object.keys(groups).forEach(function (c) { groups[c].sort(function (a, b) { return a.localeCompare(b, "vi", { numeric: true }); }); });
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
      setTile("open", "?");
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
