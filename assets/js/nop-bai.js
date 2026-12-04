/* =========================================================
   HUONG ACADEMY – Nộp bài (bai-tap/nop.html)
   1) Sinh viên nhập mã PIN nộp bài (giảng viên chiếu trên lớp) + MSSV + họ tên.
   2) Cổng nội dung kiểm tra mã, trả đề bài; sinh viên chọn file (hoặc dán link) rồi bấm NỘP BÀI.
      File gửi lần lượt từng file vào thư mục Drive riêng tư của giảng viên.
   3) Nhận MÃ BIÊN NHẬN 6 ký tự: dùng cùng MSSV để xem điểm khi giảng viên công bố.
   Sinh viên không bao giờ thấy bài hay điểm của bạn khác.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, S = window.HA_SHEET, esc = H.esc;
  var box = document.getElementById("nb-box"), look = document.getElementById("nb-look");
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function receipts() { try { return JSON.parse(ls("ha.receipts") || "[]") || []; } catch (e) { return []; } }
  function mb(n) { return (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + " MB"; }
  function when(t) {
    var d = new Date(t);
    return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " ngày " + d.toLocaleDateString("vi-VN");
  }
  var ERR = /PIN|MSSV|họ và tên|quá nhiều|danh sách lớp|file|link|thiết bị|nộp|đóng|MB|cam kết|PDF|thắc mắc|lý do|chốt|công bố/i;
  function nice(e) { return e && ERR.test(e.message) ? e.message : "Không kết nối được. Kiểm tra mạng rồi bấm lại."; }

  if (!S || !S.gate) {
    box.innerHTML = '<div class="state"><h3>Chưa bật nộp bài trực tuyến</h3><p style="margin:0">Giảng viên sẽ hướng dẫn cách nộp trên lớp.</p></div>';
    look.hidden = true;
    return;
  }

  /* ---------- Bước 1: mã PIN + MSSV + họ tên ---------- */
  function step1(msg, pin) {
    var mssv = ls("ha.mssv") || "", ten = ls("ha.ten") || "";
    pin = pin || H.param("pin") || "";
    box.innerHTML =
      "<h2>NHẬP MÃ NỘP BÀI</h2>" +
      '<p class="muted">Mã PIN 6 số giảng viên đưa cho bài tập hoặc bài thi này.</p>' +
      '<div class="pin-fields">' +
        '<label class="gv-field"><span>Mã PIN nộp bài</span><input class="pin-input" name="pin" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000000" value="' + esc(pin) + '"></label>' +
        '<label class="gv-field"><span>MSSV</span><input name="mssv" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="15" value="' + esc(mssv) + '"></label>' +
        '<label class="gv-field"><span>Họ và tên</span><input name="ten" autocomplete="name" maxlength="60" value="' + esc(ten) + '"></label>' +
      "</div>" +
      '<p class="gv-err" role="alert"' + (msg ? "" : " hidden") + ">" + esc(msg || "") + "</p>" +
      '<button class="btn btn-lime nb-go" type="button" data-go>TIẾP TỤC</button>' +
      '<p class="pin-privacy">MSSV, họ tên và file bài nộp chỉ giảng viên xem được, lưu trong Google Drive và Google Sheet riêng của giảng viên.</p>';
    var f = function (n) { return box.querySelector("[name=" + n + "]"); };
    var err = box.querySelector(".gv-err"), btn = box.querySelector("[data-go]");
    function show(m) { err.textContent = m; err.hidden = !m; }
    var first = !f("pin").value ? f("pin") : !f("mssv").value ? f("mssv") : !f("ten").value ? f("ten") : btn;
    try { first.focus(); } catch (e) {}
    function go() {
      var p = f("pin").value.replace(/\D/g, ""), id = f("mssv").value.trim(), name = f("ten").value.trim();
      if (p.length !== 6) { show("Mã PIN gồm 6 số."); f("pin").focus(); return; }
      if (id.replace(/[^0-9A-Za-z]/g, "").length < 5) { show("Nhập MSSV."); f("mssv").focus(); return; }
      if (name.length < 4) { show("Nhập họ và tên."); f("ten").focus(); return; }
      if (btn.disabled) return;
      btn.disabled = true; btn.textContent = "ĐANG KIỂM TRA…"; show("");
      ls("ha.mssv", id); ls("ha.ten", name);
      S.fetchGate("examcheck", "&pin=" + encodeURIComponent(p) + "&mssv=" + encodeURIComponent(id) + "&ten=" + encodeURIComponent(name), 0, { timeout: 45000 })
        .then(function (d) {
          if (!d.ok) throw Object.assign(new Error(d.error || "Mã PIN không đúng"), { gate: true });
          S.addPass("bt/" + d.task, d.pass);
          if (d.ten) ls("ha.ten", d.ten);
          d.pin = p;
          try { sessionStorage.setItem("ha.nbPin", p); } catch (e) {}
          step2(d);
        })
        .catch(function (e) { btn.disabled = false; btn.textContent = "TIẾP TỤC"; show(nice(e)); });
    }
    btn.addEventListener("click", go);
    box.querySelectorAll("input").forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); }); });
  }

  /* ---------- Bước 2: xem đề, chọn file, nộp ---------- */
  function step2(x) {
    var files = [], timer = null, busy = false;
    var kind = x.nhom ? "Bài nhóm" : /giữa|giua/i.test(x.loai) ? "Thi giữa kỳ" : /cuối|cuoi/i.test(x.loai) ? "Thi cuối kỳ" : "Bài tập";
    var desc = String(x.mo_ta || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    box.classList.add("nb-wide");
    box.innerHTML =
      '<span class="eyebrow">' + esc(kind) + "</span>" +
      '<h2 class="nb-title">' + esc(x.tieu_de) + "</h2>" +
      '<p class="nb-who">' + esc(x.mssv) + " · " + esc(x.ten) + (x.lop ? " · " + esc(x.lop) : "") + ' <button type="button" class="pin-notme" data-back>Đổi</button></p>' +
      '<p class="nb-clock" aria-live="polite"></p>' +
      (desc.length ? '<div class="nb-desc">' + desc.map(function (s) { return "<p>" + H.rich(s.replace(/^[-•*]\s+/, "• ").replace(/^=>\s*/, "Sản phẩm: ")) + "</p>"; }).join("") + "</div>" : "") +
      (x.link_de ? '<p><button class="btn btn-ghost btn-sm" type="button" data-de>XEM ĐỀ</button></p>' : "") +
      (x.prev ? '<p class="callout">Bạn đã nộp bài này ' + x.prev + " lần. Nộp lại sẽ là lần " + (x.prev + 1) + ", giảng viên chấm bản mới nhất.</p>" : "") +
      '<div class="nb-drop" tabindex="0" role="button" aria-label="Chọn file bài làm"><b>CHỌN FILE PDF</b><span>Chỉ nhận PDF, mỗi file tối đa ' + x.maxMb + " MB · tối đa " + x.maxFiles + ' file · có thể kéo thả vào đây</span><input type="file" accept="application/pdf,.pdf" multiple hidden></div>' +
      '<ul class="nb-files"></ul>' +
      (x.nhom ? '<label class="nb-field"><span>MSSV các bạn cùng nhóm (cách nhau bằng dấu phẩy). Chỉ một bạn nộp cho cả nhóm.</span><textarea name="members" rows="2" placeholder="VD: 2251010001, 2251010002"></textarea></label>' : "") +
      '<label class="nb-pledge"><input type="checkbox" name="pledge"> <span>Tôi cam kết đây là <b>bài làm của chính tôi' + (x.nhom ? " và nhóm" : "") + '</b>, không sao chép của người khác, không nhờ người khác làm hộ. Tôi chịu trách nhiệm nếu vi phạm.</span></label>' +
      '<p class="gv-err" role="alert" hidden></p>' +
      '<div class="nb-progress" hidden><div class="dl-bar"><i></i></div><p class="nb-pct" role="status"></p></div>' +
      '<button class="btn btn-lime nb-go" type="button" data-send>NỘP BÀI</button>';
    var $ = function (s) { return box.querySelector(s); };
    var err = $(".gv-err"), input = $("input[type=file]"), drop = $(".nb-drop"), list = $(".nb-files");
    function show(m) { err.textContent = m; err.hidden = !m; }
    $("[data-back]").addEventListener("click", function () { clearInterval(timer); box.classList.remove("nb-wide"); step1("", x.pin); });
    if ($("[data-de]")) $("[data-de]").addEventListener("click", function () { H.openPDF({ url: x.link_de, title: x.tieu_de }); });

    var clock = $(".nb-clock");
    function tick() {
      var ms = x.exp - Date.now();
      if (ms > 0) {
        clock.className = "nb-clock" + (ms < 60000 ? " is-soon is-urgent" : ms < 5 * 60000 ? " is-soon" : "");
        var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
        clock.innerHTML = ms < 864e5
          ? "Còn <b>" + (h ? h + ":" : "") + ("0" + m).slice(-2) + ":" + ("0" + sec).slice(-2) + "</b> để nộp (đóng lúc " + when(x.exp) + ")"
          : "Nộp trước <b>" + when(x.exp) + "</b>";
      } else if (ms > -x.grace * 60000) {
        clock.className = "nb-clock is-late";
        clock.innerHTML = "Đã quá giờ. Vẫn nộp được thêm <b>" + Math.ceil((ms + x.grace * 60000) / 60000) + " phút</b> nhưng sẽ ghi <b>NỘP MUỘN</b>.";
      } else {
        clock.className = "nb-clock is-late";
        clock.innerHTML = "<b>Đã đóng nộp bài.</b> Cần nộp bù thì báo giảng viên mở lại mã.";
        clearInterval(timer);
        if (!busy) { send.disabled = true; send.textContent = "ĐÃ ĐÓNG NỘP BÀI"; }
      }
    }
    var send = $("[data-send]");
    timer = setInterval(tick, 1000); tick();

    function draw() {
      list.innerHTML = files.map(function (f, i) {
        return '<li><span class="nb-fn">' + esc(f.file.name) + '</span><small>' + mb(f.file.size) + "</small>" +
          (f.id ? '<span class="tag tag-lime">Đã gửi</span>' : f.pct != null ? '<span class="tag">' + f.pct + "%</span>" : "") +
          (busy ? "" : '<button type="button" class="nb-x" data-rm="' + i + '" aria-label="Bỏ file ' + esc(f.file.name) + '">✕</button>') + "</li>";
      }).join("");
    }
    function add(fl) {
      show("");
      Array.prototype.forEach.call(fl || [], function (file) {
        if (files.length >= x.maxFiles) { show("Tối đa " + x.maxFiles + " file."); return; }
        if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== "application/pdf")) { show("“" + file.name + "” không phải file PDF. Chỉ nhận PDF: hãy Xuất / Lưu thành PDF rồi chọn lại."); return; }
        if (file.size > x.maxMb * 1048576) { show("“" + file.name + "” nặng " + mb(file.size) + ", quá " + x.maxMb + " MB. Hãy giảm dung lượng PDF (xuất lại chất lượng thấp hơn hoặc dùng trang nén PDF) rồi chọn lại."); return; }
        if (!file.size) { show("“" + file.name + "” trống."); return; }
        if (files.some(function (f) { return f.file.name === file.name && f.file.size === file.size; })) return;
        files.push({ file: file });
      });
      draw();
    }
    drop.addEventListener("click", function () { if (!busy) input.click(); });
    drop.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!busy) input.click(); } });
    input.addEventListener("change", function () { add(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add("is-over"); }); });
    ["dragleave", "drop"].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove("is-over"); }); });
    drop.addEventListener("drop", function (e) { if (!busy && e.dataTransfer) add(e.dataTransfer.files); });
    list.addEventListener("click", function (e) { var b = e.target.closest("[data-rm]"); if (b && !busy) { files.splice(+b.dataset.rm, 1); draw(); } });

    // đang gửi file mà lỡ bấm đóng/tải lại trang: trình duyệt hỏi lại
    function stay(e) { e.preventDefault(); e.returnValue = ""; return ""; }
    var prog = $(".nb-progress"), bar = $(".nb-progress i"), pct = $(".nb-pct");
    function base() { return { pin: x.pin, mssv: x.mssv, ten: x.ten }; }
    function readB64(file) {
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(",") + 1)); };
        r.onerror = function () { rej(new Error("Không đọc được file " + file.name)); };
        r.readAsDataURL(file);
      });
    }
    // gửi 1 file (fetch thường, không gắn theo dõi % tải lên vì sẽ làm trình duyệt hỏi trước – Google không trả lời);
    // mạng chập chờn thì thử lại 2 lần
    function sendOne(f, onPct, attempt) {
      attempt = attempt || 0;
      var fake = 5, t = setInterval(function () { fake = Math.min(95, fake + Math.max(1, (95 - fake) / 12)); onPct(Math.round(fake)); }, Math.min(1500, Math.max(300, f.file.size / 20000)));
      return readB64(f.file).then(function (b64) {
        var body = base(); body.op = "upload"; body.name = f.file.name; body.mime = f.file.type || ""; body.b64 = b64;
        return S.postGate(body, { timeout: 300000 });
      }).then(function (d) { clearInterval(t); return d; }, function (e) { clearInterval(t); throw e; }).catch(function (e) {
        if (e.gate || attempt >= 2) throw e;
        return new Promise(function (r) { setTimeout(r, 1500 * (attempt + 1)); }).then(function () { return sendOne(f, onPct, attempt + 1); });
      });
    }
    send.addEventListener("click", function () {
      if (busy) return;
      var link = "", members = $("[name=members]") ? $("[name=members]").value : "";
      if (!files.length) { show("Chọn ít nhất 1 file PDF bài làm."); return; }
      if (!$("[name=pledge]").checked) { show("Hãy tick ô cam kết bài làm của chính mình trước khi nộp."); $("[name=pledge]").focus(); return; }
      if (x.nhom && !members.trim() && !window.confirm("Bạn chưa ghi MSSV các bạn cùng nhóm. Vẫn nộp?")) return;
      busy = true; show(""); send.disabled = true; prog.hidden = false; draw();
      window.addEventListener("beforeunload", stay);
      var total = files.reduce(function (n, f) { return n + (f.id ? 0 : f.file.size); }, 0) || 1, doneBytes = 0;
      var chain = Promise.resolve();
      files.forEach(function (f, i) {
        if (f.id) return;
        chain = chain.then(function () {
          pct.textContent = "Đang gửi file " + (i + 1) + "/" + files.length + ": " + f.file.name + " … đừng tắt trang";
          return sendOne(f, function (p) {
            f.pct = p; draw();
            bar.style.width = Math.round((doneBytes + f.file.size * p / 100) * 100 / total) + "%";
          }).then(function (d) { f.id = d.id; f.pct = null; doneBytes += f.file.size; bar.style.width = Math.round(doneBytes * 100 / total) + "%"; draw(); });
        });
      });
      chain.then(function () {
        pct.textContent = "Đang ghi tên vào danh sách nộp bài…";
        var body = base(); body.op = "submit"; body.files = files.map(function (f) { return f.id; }); body.link = link; body.members = members; body.pledge = true;
        return S.postGate(body, { timeout: 60000 });
      }).then(function (d) {
        clearInterval(timer); window.removeEventListener("beforeunload", stay);
        var r = receipts(); r.unshift({ code: d.code, title: d.tieu_de, at: d.at, mssv: x.mssv }); ls("ha.receipts", JSON.stringify(r.slice(0, 30)));
        done(d);
      }).catch(function (e) {
        window.removeEventListener("beforeunload", stay);
        busy = false; send.disabled = false; draw();
        pct.textContent = "";
        show(nice(e) + (files.some(function (f) { return f.id; }) ? " Các file đã gửi xong được giữ lại, bấm NỘP BÀI để gửi tiếp." : ""));
      });
    });
  }

  /* ---------- Bước 3: biên nhận ---------- */
  function done(d) {
    box.innerHTML =
      '<div class="nb-ok">✓</div><h2>ĐÃ NỘP BÀI</h2>' +
      '<p class="nb-title-sm">' + esc(d.tieu_de) + "</p>" +
      '<p class="muted">Lúc ' + esc(when(d.at)) + (d.lan > 1 ? " · lần nộp thứ " + d.lan : "") + (d.late ? ' · <b class="nb-late">NỘP MUỘN ' + d.late + " PHÚT</b>" : "") + "</p>" +
      '<p class="muted" style="margin:18px 0 4px">MÃ BIÊN NHẬN</p><div class="nb-code">' + esc(d.code) + "</div>" +
      '<p style="margin:8px 0 0"><button class="btn btn-ghost btn-sm" type="button" data-copy>SAO CHÉP MÃ</button></p>' +
      '<p class="pin-privacy">Chụp màn hình hoặc ghi lại mã này. Dùng MSSV + mã biên nhận để xem điểm khi giảng viên công bố.</p>' +
      (d.files && d.files.length ? '<ul class="nb-files is-done">' + d.files.map(function (n) { return '<li><span class="nb-fn">' + esc(n) + '</span><span class="tag tag-lime">Đã nhận</span></li>'; }).join("") + "</ul>" : "") +
      (d.link ? '<p class="muted" style="overflow-wrap:anywhere">Link: ' + esc(d.link) + "</p>" : "") +
      (d.members && d.members.length ? '<p class="muted">Nhóm: ' + esc(d.members.join(", ")) + "</p>" : "") +
      '<div class="btn-row" style="justify-content:center;margin-top:18px"><a class="btn btn-ghost" href="index.html">VỀ BÀI TẬP &amp; THI</a></div>';
    var cp = box.querySelector("[data-copy]");
    if (cp) cp.addEventListener("click", function () {
      var okc = function () { cp.textContent = "ĐÃ SAO CHÉP ✓"; };
      if (navigator.clipboard) navigator.clipboard.writeText(d.code).then(okc, function () {}); 
    });
    drawLook();
    try { box.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
  }

  /* ---------- Thắc mắc điểm: trong hạn 24/48 giờ sau khi công bố, mỗi bạn 1 lần ---------- */
  function queryBox(d) {
    var w = d.win; if (!w || d.diem === "") return "";
    if (w.closed) return '<p class="nb-final">ĐIỂM ĐÃ CHỐT</p>' + (d.query ? '<p class="muted">Em đã gửi thắc mắc lúc ' + esc(when(d.query.t)) + ".</p>" : "");
    var until = '<p class="muted">Hạn thắc mắc: đến <b>' + esc(when(w.until)) + "</b>. Sau đó điểm được chốt.</p>";
    if (d.query) return until + '<div class="nb-q-sent"><b>ĐÃ GỬI THẮC MẮC</b> lúc ' + esc(when(d.query.t)) + '<p class="nb-nx">' + esc(d.query.ly_do) + "</p><small class=\"muted\">Giảng viên sẽ xem và trả lời trên lớp hoặc sửa điểm tại đây.</small></div>";
    return until + '<div class="nb-q"><label class="gv-field"><span>THẮC MẮC ĐIỂM (nếu có)</span>' +
      '<textarea name="q-why" rows="3" maxlength="1000" placeholder="Ghi rõ phần nào, vì sao em nghĩ điểm chưa đúng."></textarea></label>' +
      '<p class="gv-err nb-q-err" role="alert" hidden></p><button type="button" class="btn btn-ghost btn-sm" data-q>GỬI THẮC MẮC</button></div>';
  }

  /* ---------- Xem điểm ---------- */
  function drawLook() {
    var r = receipts(), mssv = ls("ha.mssv") || "";
    look.id = "xem-diem";
    look.innerHTML = "<h2>XEM ĐIỂM</h2>" +
      '<p class="muted">Nhập MSSV và mã biên nhận nhận được khi nộp bài. Điểm chỉ hiện khi giảng viên đã công bố.</p>' +
      '<p class="nb-rule"><b>LƯU Ý:</b> Điểm chỉ xem tại đây. Thắc mắc về điểm gửi qua form bên dưới, trong 24–48 giờ sau khi công bố (mỗi bạn 1 lần). Không giải quyết qua tin nhắn. Hết hạn thì điểm được chốt.</p>' +
      (r.length ? '<div class="nb-rc">' + r.slice(0, 6).map(function (x) {
        return '<button type="button" class="chip" data-rc="' + esc(x.code) + '" data-ms="' + esc(x.mssv || "") + '">' + esc(x.code) + " · " + esc(String(x.title || "").slice(0, 40)) + "</button>";
      }).join("") + "</div>" : "") +
      '<div class="pin-fields">' +
        '<label class="gv-field"><span>MSSV</span><input name="lk-mssv" autocomplete="off" autocapitalize="characters" maxlength="15" value="' + esc(mssv) + '"></label>' +
        '<label class="gv-field"><span>Mã biên nhận (6 ký tự)</span><input name="lk-code" autocomplete="off" autocapitalize="characters" maxlength="6"></label>' +
      "</div>" +
      '<p class="gv-err" role="alert" hidden></p><div class="nb-result" aria-live="polite"></div>' +
      '<button class="btn btn-ghost nb-go" type="button" data-look>XEM ĐIỂM</button>';
    var q = function (s) { return look.querySelector(s); }, err = q(".gv-err"), out = q(".nb-result"), btn = q("[data-look]");
    H.$all("[data-rc]", look).forEach(function (b) { b.addEventListener("click", function () { q("[name=lk-code]").value = b.dataset.rc; if (b.dataset.ms) q("[name=lk-mssv]").value = b.dataset.ms; go(); }); });
    function go() {
      var id = q("[name=lk-mssv]").value.trim(), code = q("[name=lk-code]").value.trim().toUpperCase();
      err.hidden = true; out.innerHTML = "";
      if (id.length < 5 || code.length !== 6) { err.textContent = "Nhập MSSV và mã biên nhận 6 ký tự."; err.hidden = false; return; }
      btn.disabled = true; btn.textContent = "ĐANG TÌM…";
      S.fetchGate("lookup", "&mssv=" + encodeURIComponent(id) + "&code=" + encodeURIComponent(code), 0, { timeout: 30000 }).then(function (d) {
        btn.disabled = false; btn.textContent = "XEM ĐIỂM";
        if (!d.ok) { err.textContent = d.error || "Không tìm thấy"; err.hidden = false; return; }
        out.innerHTML = '<div class="nb-score"><p class="nb-title-sm">' + esc(d.tieu_de) + '</p><p class="muted">Nộp lúc ' + esc(when(d.t)) + " · " + esc(d.late) + "</p>" +
          (d.published ? (d.diem !== "" ? '<div class="nb-code">' + esc(d.diem) + "</div>" : "<p><b>Bài này chưa có điểm.</b></p>") + (d.nx ? '<p class="nb-nx">' + esc(d.nx) + "</p>" : "") + queryBox(d)
            : "<p><b>Giảng viên chưa công bố điểm bài này.</b></p>") + "</div>";
        var qb = out.querySelector("[data-q]");
        if (qb) qb.addEventListener("click", function () {
          var why = out.querySelector("[name=q-why]").value.trim(), qe = out.querySelector(".nb-q-err");
          qe.hidden = true;
          if (why.length < 10) { qe.textContent = "Ghi rõ lý do thắc mắc (ít nhất 10 ký tự)."; qe.hidden = false; return; }
          if (!window.confirm("Gửi thắc mắc? Mỗi bạn chỉ gửi được 1 lần cho bài này.")) return;
          qb.disabled = true; qb.textContent = "ĐANG GỬI…";
          S.postGate({ op: "query", mssv: id, code: code, ly_do: why }, { timeout: 60000 }).then(function (x) {
            if (!x.ok) { qb.disabled = false; qb.textContent = "GỬI THẮC MẮC"; qe.textContent = x.error || "Chưa gửi được"; qe.hidden = false; return; }
            go();
          }).catch(function (e) { qb.disabled = false; qb.textContent = "GỬI THẮC MẮC"; qe.textContent = nice(e); qe.hidden = false; });
        });
      }).catch(function (e) { btn.disabled = false; btn.textContent = "XEM ĐIỂM"; err.textContent = nice(e); err.hidden = false; });
    }
    btn.addEventListener("click", go);
    H.$all("input", look).forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); }); });
  }

  var keep = ""; try { keep = sessionStorage.getItem("ha.nbPin") || ""; } catch (e) {}
  step1("", H.param("pin") || keep);
  drawLook();
  if (location.hash === "#xem-diem") setTimeout(function () { try { look.scrollIntoView(); } catch (e) {} }, 50);
})();
