/* =========================================================
   HUONG ACADEMY – PHÒNG GAME CẢ LỚP · màn chiếu giảng viên (games/live.html?bo=...)
   Máy giảng viên mở phòng → mã 6 số + QR → sinh viên vào bằng điện thoại (games/vao.html).
   Mỗi câu: 3 giây đọc đề → 4 ô đáp án + đồng hồ + nhạc → cả lớp trả lời xong (hoặc hết giờ) thì tự hiện đáp án
   → thống kê lớp chọn + TOP 5 → CÂU TIẾP. Hết câu: BỤC VINH DANH (hạng 3 → 2 → 1) + bảng đầy đủ.
   Máy chủ (Cổng nội dung: lvnew / lvgo / lvstat) chấm điểm và tính giờ. Kết quả ghi vào tab BANG_XEP_HANG (chế độ "Cả lớp").
   ========================================================= */
(function () {
  window.HA_FORCE_GV = true; // màn chiếu: luôn gửi mã giảng viên
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc;
  var root = $("#lv"), setId = H.param("bo") || "";
  var KEYS = ["A", "B", "C", "D"];
  var R = null;        // trạng thái phòng mới nhất từ máy chủ
  var pollT = null, tickT = null, busy = false, shown = "", qShownAt = 0, local = { t0: 0, ends: 0 };

  function gate(op, extra, tries) {
    return window.HA_SHEET.fetchGate(op, (extra || "") + "&t=" + Date.now(), tries == null ? 3 : tries, { timeout: 20000 });
  }
  function q_(o) { return Object.keys(o).map(function (k) { return "&" + k + "=" + encodeURIComponent(o[k]); }).join(""); }
  function playURL(pin) { return new URL("vao.html?pin=" + pin, location.href).href; }
  function qrSVG(text) { var q = window.qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 8, margin: 1, scalable: true }); }
  function fmt(n) { return Number(n || 0).toLocaleString("vi-VN"); }

  /* ---------- nhạc (tự tổng hợp bằng Web Audio: không có file nhạc, không bản quyền) ---------- */
  var Mu = (function () {
    var ctx = null, bus = null, on = H.store.get("lvMusic", "1") !== "0", mode = "", step = 0, nextT = 0, timer = null, fast = false;
    function ac() {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      if (!ctx) { ctx = new A(); bus = ctx.createGain(); bus.gain.value = 0.5; bus.connect(ctx.destination); }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
    function note(t, f, d, type, v, to) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.03);
    }
    var nb = null;
    function hat(t, v, len) {
      if (!nb) { nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate); var d = nb.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; f.type = "highpass"; f.frequency.value = 7500;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + len + 0.02);
    }
    // Vòng câu hỏi: La thứ, dồn dập (Am – F – C – G), móc kép 150 nhịp/phút; 5 giây cuối lên 180
    var QB = [45, 41, 48, 43], QA = [[69, 72, 76], [65, 69, 72], [67, 72, 76], [67, 71, 74]];
    var QM = [[81, 0, 79, 76, 0, 76, 79, 81], [77, 0, 76, 72, 0, 72, 74, 76], [79, 0, 76, 72, 74, 76, 79, 84], [83, 81, 79, 74, 0, 79, 81, 83]];
    // Vòng phòng chờ: nhẹ, vui (C – G – Am – F), 112 nhịp/phút
    var LB = [36, 43, 45, 41], LM = [[72, 0, 76, 0, 79, 0, 76, 0], [74, 0, 79, 0, 83, 0, 79, 0], [76, 0, 72, 0, 69, 0, 72, 0], [77, 0, 72, 0, 69, 0, 65, 0]];
    function play(t, i, sl) {
      var bar = Math.floor(i / 8) % 4, k = i % 8;
      if (mode === "q") {
        if (k % 2 === 0) note(t, 150, 0.16, "sine", 0.6, 45);
        hat(t + sl / 2, 0.07, 0.04); if (k % 4 === 2) hat(t, 0.1, 0.1);
        note(t, hz(QB[bar] + (k % 2 ? 12 : 0)), sl * 0.85, "triangle", 0.3);
        if (k === 0 || k === 3 || k === 6) QA[bar].forEach(function (n) { note(t, hz(n), sl * 1.4, "sawtooth", 0.02); });
        var m = QM[bar][k]; if (m) note(t, hz(m), sl * 0.8, "square", fast ? 0.06 : 0.04);
        if (fast && k % 2) note(t, hz(93), 0.05, "square", 0.03);
      } else {
        if (k % 4 === 0) note(t, 130, 0.14, "sine", 0.4, 50);
        if (k % 2 === 1) hat(t, 0.04, 0.05);
        if (k % 4 === 0) note(t, hz(LB[bar]), sl * 3.5, "triangle", 0.25);
        var n2 = LM[bar][k]; if (n2) note(t, hz(n2), sl * 1.6, "triangle", 0.09);
      }
    }
    function loop() {
      if (!ctx || !mode) return;
      var sl = mode === "q" ? 60 / (fast ? 180 : 150) / 2 : 60 / 112 / 2;
      while (nextT < ctx.currentTime + 0.25) { play(nextT, step, sl); nextT += sl; step++; }
    }
    function start(m) {
      if (mode === m) return; stop();
      if (!on || !ac()) return;
      mode = m; step = 0; fast = false; nextT = ctx.currentTime + 0.05; timer = setInterval(loop, 60); loop();
    }
    function stop() { mode = ""; if (timer) clearInterval(timer); timer = null; }
    function fx(kind) {
      if (!on || !ac()) return; var t = ctx.currentTime + 0.02;
      if (kind === "gong") { [523, 659, 784, 1047].forEach(function (f, i) { note(t + i * 0.07, f, 0.5, "triangle", 0.18); }); note(t, 110, 0.6, "sine", 0.5, 60); }
      if (kind === "join") note(t, 880, 0.12, "triangle", 0.12, 1320);
      if (kind === "go") { [392, 523, 659, 784].forEach(function (f, i) { note(t + i * 0.09, f, 0.18, "square", 0.06); }); }
      if (kind === "drum") for (var i = 0; i < 14; i++) note(t + i * 0.07, 120, 0.08, "sine", 0.12 + i * 0.02, 60);
      if (kind === "win") [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { note(t + i * 0.13, f, i === 6 ? 0.9 : 0.2, "triangle", 0.22); note(t + i * 0.13, f / 2, 0.2, "square", 0.04); });
    }
    return { start: start, stop: stop, fx: fx, isOn: function () { return on; }, setFast: function (v) { fast = v; }, unlock: ac,
      toggle: function (cur) { on = !on; H.store.set("lvMusic", on ? "1" : "0"); if (!on) stop(); else if (cur) start(cur); return on; } };
  })();

  function musicBtn() { return '<button type="button" class="lv-pill" data-act="music" aria-pressed="' + Mu.isOn() + '">♪ NHẠC</button>'; }
  function resetBtns() { if (!R || R.r == null) return ""; /* máy chủ cũ chưa có REPLAY/RESTART: ẩn nút */ return '<button type="button" class="lv-pill" data-act="redo" title="Làm lại câu này">↺ REPLAY</button><button type="button" class="lv-pill" data-act="restart" title="Chơi lại từ câu 1">⟲ RESTART</button>'; }
  function fullBtn() { return '<button type="button" class="lv-pill" data-act="full" title="Toàn màn hình">⛶</button>'; }
  function render(html) { root.innerHTML = html; }

  /* ---------- 0) chọn cài đặt và mở phòng ---------- */
  H.showLoading(root, "Đang tải bộ câu hỏi…");
  G.find(setId).then(function (set) {
    H.done(root);
    if (!G.isTeacher()) {
      render('<div class="lv-center"><div class="lv-title">LIVE GAME</div><p class="lv-muted lv-H" style="font-size:1.3rem">Trang này dành cho máy giảng viên.</p><a class="lv-btn" href="vao.html">JOIN GAME</a></div>');
      return;
    }
    if (!set) { render('<div class="lv-center"><div class="lv-title">KHÔNG TÌM THẤY BỘ CÂU HỎI</div><a class="lv-btn" href="index.html">BACK</a></div>'); return; }
    document.title = set.title + " · Live · HUONG ACADEMY";
    // lỡ tải lại trang giữa chừng: quay lại đúng phòng đang chơi
    var old = null; try { old = JSON.parse(sessionStorage.getItem("ha.lvRoom") || "null"); } catch (x) {}
    if (old && old.bo === set.id && old.pin) {
      gate("lvstat", q_({ pin: old.pin }), 1).then(function (d) {
        if (!d.ok || d.st === "end") throw new Error("x");
        R = { pin: old.pin, st: "" }; apply(d); poll();
      }).catch(function () { try { sessionStorage.removeItem("ha.lvRoom"); } catch (x) {} setup(set); });
      return;
    }
    setup(set);
  }).catch(function () {
    H.showError(root, "Không tải được bộ câu hỏi. Kiểm tra mạng rồi thử lại.", function () { location.reload(); });
  });

  function setup(set) {
    var cur = H.store.get("quizSec", "20"); if (cur === "0" || !cur) cur = "20";
    var opts = [["10", "10 GIÂY"], ["15", "15 GIÂY"], ["20", "20 GIÂY"], ["30", "30 GIÂY"], ["45", "45 GIÂY"], ["60", "60 GIÂY"]];
    render('<div class="lv-top"><a class="lv-pill" href="index.html">← GAMES</a><span class="lv-sp"></span>' + fullBtn() + "</div>" +
      '<div class="lv-center" style="gap:22px"><div class="lv-kicker">LIVE · ' + set.questions.length + " CÂU</div>" +
      '<div class="lv-title" style="text-align:center">' + esc(set.title) + "</div>" +
      '<label class="lv-H lv-muted" for="lv-sec" style="font-size:1.3rem">⏱ GIÂY MỖI CÂU</label>' +
      '<select id="lv-sec" class="input" style="width:auto;font-size:1.3rem;padding:12px 16px">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
      '<label class="switch" style="font-size:1.2rem"><input type="checkbox" id="lv-mix" checked> TRỘN THỨ TỰ CÂU</label>' +
      '<button class="lv-btn" type="button" id="lv-open">START ▶</button><p class="lv-err" id="lv-err"></p></div>');
    $("#lv-open").addEventListener("click", function () {
      var b = this, sec = $("#lv-sec").value; H.store.set("quizSec", sec); Mu.unlock();
      b.disabled = true; b.textContent = "• • •";
      gate("lvnew", q_({ bo: set.id, title: set.title, sec: sec, mix: $("#lv-mix").checked ? 1 : 0 }), 1).then(function (d) {
        if (!d.ok) throw new Error(d.error || "Chưa mở được phòng");
        try { sessionStorage.setItem("ha.lvRoom", JSON.stringify({ pin: d.pin, bo: set.id })); } catch (x) {}
        R = { pin: d.pin, st: "lobby", title: d.title, n: d.n, players: 0, names: [] };
        lobby(); poll();
      }).catch(function (e) { b.disabled = false; b.textContent = "START ▶"; $("#lv-err").textContent = e.message || "Mạng chậm, thử lại"; });
    });
  }

  /* ---------- hỏi máy chủ đều đặn ---------- */
  function poll() {
    clearTimeout(pollT);
    if (!R || R.st === "end") return;
    var wait = R.st === "q" ? 1200 : R.st === "lobby" ? 1000 : 4000;
    pollT = setTimeout(function () {
      if (busy) return poll();
      gate("lvstat", q_({ pin: R.pin }), 1).then(function (d) { pollFail(false); if (!busy) apply(d); }).catch(function (e) { pollFail(true, e); }).then(poll);
    }, wait);
  }
  var lastR = null;
  // hỏi máy chủ lỗi liên tục: hiện dòng báo nhỏ (không im lặng nữa)
  var fails = 0;
  function pollFail(bad, e) {
    fails = bad ? fails + 1 : 0;
    var n = document.getElementById("lv-net");
    if (fails >= 3) {
      if (!n) { n = document.createElement("div"); n.id = "lv-net"; n.className = "lv-net"; document.body.appendChild(n); }
      n.textContent = e && e.gate && /Mã giảng viên|sai mã/i.test(e.message) ? "MÁY NÀY CHƯA ĐĂNG NHẬP GÓC GIẢNG VIÊN (" + e.message + "). MỞ GÓC GIẢNG VIÊN, NHẬP MÃ RỒI TẢI LẠI TRANG NÀY." : "MẠNG CHẬM, ĐANG THỬ LẠI… " + (e && e.gate ? "(" + e.message + ")" : "");
    } else if (n) n.remove();
  }
  function pinPill() { return R && R.pin ? '<span class="lv-pill lv-pinpill" title="Sinh viên vào muộn: nhập PIN này">PIN <b>' + R.pin + "</b></span>" : ""; }
  function apply(d) {
    var was = R; R = d;
    // vừa REPLAY / RESTART: vẽ lại màn hình từ đầu
    if (d.r != null) { if (lastR != null && d.r !== lastR) { shown = ""; host.qi = -1; clearTimeout(tickT); } lastR = d.r; }
    if (d.st === "lobby") { if (shown !== "lobby") lobby(); else lobbyNames(was); return; }
    if (d.st === "q") {
      if (shown !== "q" + d.qi) question(d);
      else {
        var a = $("#lv-answered"); if (a) a.textContent = d.answered + " / " + d.players + " ĐÃ TRẢ LỜI"; var ac = $("#lv-acount"); if (ac) ac.textContent = d.answered;
        // cả lớp đã trả lời: hiện đáp án luôn, không chờ hết giờ
        if (d.players > 0 && d.answered >= d.players && Date.now() >= local.t0) go("rev");
      }
      return;
    }
    if (d.st === "rev" && shown !== "rev" + d.qi && shown !== "board" + d.qi) reveal(d);
    if (d.st === "end" && shown !== "end") podium(d);
  }
  function go(act) {
    if (busy || !R) return; busy = true;
    var btn = $("#lv-next"), btnTx = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "• • •"; }
    clearTimeout(pollT);
    // bấm là đổi màn ngay (chờ máy chủ phía sau), không để màn hình đứng yên
    if ((act === "next" || act === "start") && R.n) {
      var nq = act === "start" ? 1 : (R.qi || 0) + 2;
      shown = "splash"; Mu.stop(); Mu.fx("go");
      render('<div class="lv-splash"><small>CÂU</small><b>' + nq + '</b><i>/ ' + R.n + '</i><div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div></div>');
    }
    return gate("lvgo", q_({ pin: R.pin, act: act }), 2).then(function (d) { busy = false; apply(d); poll(); })
      .catch(function (e) { busy = false; if (shown === "splash") { shown = ""; apply(R); } else if (btn) { btn.disabled = false; btn.textContent = btnTx; } H.toast("Mạng chậm: " + (e.message || "thử lại"), "err"); poll(); });
  }

  /* ---------- 1) phòng chờ ---------- */
  function lobby() {
    shown = "lobby"; Mu.start("lobby");
    var url = playURL(R.pin);
    render('<div class="lv-top"><span class="lv-pill">' + esc(R.title) + '</span><span class="lv-sp"></span><span class="lv-pill l" id="lv-count">' + R.players + " PLAYERS</span>" + musicBtn() + fullBtn() + "</div>" +
      '<div class="lv-banner"><div class="lv-bjoin"><small>JOIN AT</small><b>' + esc(url.replace(/^https?:\/\//, "").replace(/\?pin=\d+$/, "")) + '</b><button type="button" class="lv-copy" data-copy="' + esc(url) + '">COPY LINK</button></div>' +
      '<div class="lv-bpin"><small>GAME PIN</small><b class="lv-pin">' + R.pin + '</b><button type="button" class="lv-copy" data-copy="' + R.pin + '">COPY PIN</button></div>' +
      '<div class="lv-qr">' + qrSVG(url) + "</div></div>" +
      '<div class="lv-lobby"><div class="lv-title">' + esc(R.title) + '</div><div class="lv-kicker">' + R.n + " CÂU · QUÉT QR HOẶC NHẬP GAME PIN</div>" +
      '<div class="lv-pcount"><b id="lv-pnum">' + R.players + '</b><small>PLAYERS</small></div><div class="lv-wait" id="lv-wait">WAITING FOR PLAYERS…</div><div class="lv-names" id="lv-names"></div></div>' +
      '<div class="lv-foot"><button type="button" class="lv-btn ghost" data-act="huy">END</button><button type="button" class="lv-btn" id="lv-next">LET’S GO ▶</button></div>');
    lobbyNames(null);
    $("#lv-next").addEventListener("click", function () { if (!R.players && !window.confirm("Chưa có sinh viên nào vào phòng. Vẫn bắt đầu?")) return; Mu.fx("go"); go("start"); });
  }
  function lobbyNames(was) {
    var box = $("#lv-names"), c = $("#lv-count"); if (!box) return;
    if (c) c.textContent = R.players + " PLAYERS"; var pn = $("#lv-pnum"); if (pn) pn.textContent = R.players; var wt = $("#lv-wait"); if (wt) wt.hidden = R.players > 0;
    var lb = box.parentNode; if (lb) { lb.classList.toggle("many", R.players > 12); lb.classList.toggle("lots", R.players > 30); lb.classList.toggle("packed", R.players > 44); }
    var names = R.names || [], before = was && was.names ? was.names.length : 0;
    if (names.length > before && before) Mu.fx("join");
    // chỉ thêm tên mới (tên cũ đứng yên, không nháy lại)
    var have = {}; H.$all("span[data-n]", box).forEach(function (sp) { have[sp.getAttribute("data-n")] = sp; });
    var show = names.slice(-60), keep = {};
    show.forEach(function (n) {
      var key = String(n); keep[key] = 1;
      if (!have[key]) { var sp = document.createElement("span"); sp.setAttribute("data-n", key); var w = key.split(" "), av = /^[^\wÀ-ỹ]+$/.test(w[0]) && w.length > 1 ? w.shift() + " " : ""; sp.textContent = av + w.slice(-2).join(" "); box.insertBefore(sp, $("#lv-more")); }
    });
    Object.keys(have).forEach(function (k) { if (!keep[k]) have[k].remove(); });
    var more = $("#lv-more"); if (!more) { more = document.createElement("span"); more.id = "lv-more"; box.appendChild(more); }
    more.textContent = "+" + (R.players - show.length); more.hidden = R.players <= show.length;
  }

  /* ---------- 2) câu hỏi ---------- */
  function question(d) {
    shown = "q" + d.qi; qShownAt = Date.now();
    local.t0 = Date.now() + (d.wait || 0); local.ends = local.t0 + d.sec * 1000; // giờ theo máy chủ, quy về đồng hồ máy này
    var q = d.q || { q: "(Câu hỏi vừa bị sửa)", opts: [] }, tf = q.tf;
    render('<div class="lv-top"><div class="lv-clock ready" id="lv-clock"><b>…</b></div><span class="lv-pill">CÂU ' + (d.qi + 1) + " / " + d.n + '</span>' + pinPill() + '<span class="lv-sp"></span><span class="lv-pill l" id="lv-answered">' + (d.answered || 0) + " / " + d.players + " ĐÃ TRẢ LỜI</span>" + resetBtns() + musicBtn() + fullBtn() + "</div>" +
      '<div class="lv-q">' + H.rich(q.q) + "</div>" +
      '<div class="lv-bar" id="lv-bar"><i></i></div>' +
      '<div class="lv-qrow">' +
      '<div class="lv-mid">' + (q.img ? '<img class="lv-q-img" src="' + esc(imgUrl(q.img)) + '" alt="Hình minh họa" referrerpolicy="no-referrer">' : '<div class="lv-logo">HUONG<i>ACADEMY</i></div>') + "</div>" +
      '<div class="lv-cnt"><b id="lv-acount">' + (d.answered || 0) + '</b><small>ANSWERS</small></div></div>' +
      '<div class="lv-ans hide" id="lv-ans">' + q.opts.map(function (o, k) {
        return '<div class="lv-t c' + k + '" data-k="' + k + '" role="button" tabindex="0"><span class="k">' + (tf ? (k ? "S" : "Đ") : KEYS[k]) + '</span><span class="tx">' + esc(o) + "</span></div>";
      }).join("") + "</div>" +
      '<div class="lv-foot"><button type="button" class="lv-btn ghost" id="lv-next">SKIP ▶</button></div>');
    $("#lv-next").addEventListener("click", function () { go("rev"); });
    $("#lv-ans").addEventListener("click", function (e) { var t = e.target.closest(".lv-t[data-k]"); if (t) hostAnswer(d.qi, Number(t.getAttribute("data-k"))); });
    Mu.stop(); Mu.fx("go");
    tick();
  }
  /* máy giảng viên cũng bấm chọn được (vào phòng như một người chơi tên GIẢNG VIÊN) */
  var host = { u: "", pin: "", qi: -1 };
  function hostAnswer(qi, k) {
    if (!R || R.st !== "q" || R.qi !== qi || host.qi === qi) return;
    if (Date.now() < local.t0) return;
    host.qi = qi;
    H.$all("#lv-ans .lv-t", root).forEach(function (t) { var me = Number(t.getAttribute("data-k")) === k; t.classList.toggle("mine", me); t.classList.toggle("dim", !me); });
    var join = host.u && host.pin === R.pin ? Promise.resolve() : gate("lvjoin", q_({ pin: R.pin, ten: "🎓 GIẢNG VIÊN", mssv: "GIANGVIEN01" }), 2).then(function (j) {
      if (!j.ok) throw new Error(j.error || "Chưa vào được"); host.u = j.u; host.pin = R.pin;
    });
    join.then(function () { return gate("lvans", q_({ pin: R.pin, u: host.u, qi: qi, a: k }), 2); }).then(function (r) {
      if (r && !r.ok && !r.late) throw new Error(r.error || "Chưa gửi được");
    }).catch(function (err) {
      host.qi = -1; H.$all("#lv-ans .lv-t", root).forEach(function (t) { t.classList.remove("mine", "dim"); });
      H.toast("Chưa ghi được đáp án: " + (err.message || "mạng chậm"), "err");
    });
  }
  function tick() {
    clearTimeout(tickT);
    if (!R || R.st !== "q" || shown !== "q" + R.qi) return;
    var now = Date.now(), clock = $("#lv-clock"), bar = $("#lv-bar"), ans = $("#lv-ans");
    if (!clock) return;
    if (now < local.t0) { tickT = setTimeout(tick, 100); return; }
    if (ans && ans.classList.contains("hide")) { ans.classList.remove("hide"); clock.classList.remove("ready"); Mu.start("q"); }
    var total = local.ends - local.t0, left = Math.max(0, local.ends - now), sec = Math.ceil(left / 1000);
    clock.style.setProperty("--p", (left / total).toFixed(3));
    clock.querySelector("b").textContent = sec;
    if (bar) bar.querySelector("i").style.transform = "scaleX(" + (left / total).toFixed(3) + ")";
    var low = sec <= 5; clock.classList.toggle("low", low); if (bar) bar.classList.toggle("low", low); Mu.setFast(low);
    if (left <= 0) { Mu.stop(); setTimeout(function () { if (R && R.st === "q") go("rev"); }, 1200); return; } // chờ đáp án cuối về máy chủ
    tickT = setTimeout(tick, 100);
  }
  function imgUrl(u) {
    var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/.exec(u);
    return m ? "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1200" : u;
  }

  /* ---------- 3) đáp án + TOP 5 ---------- */
  function reveal(d) {
    shown = "rev" + d.qi; clearTimeout(tickT); Mu.stop(); Mu.fx("gong");
    var q = d.q || { opts: [] }, tf = q.tf, dist = d.dist || [0, 0, 0, 0];
    var right = dist[q.correct] || 0, pct = Math.round(right / Math.max(1, d.players) * 100), last = d.qi + 1 >= d.n;
    render('<div class="lv-top"><span class="lv-pill">CÂU ' + (d.qi + 1) + " / " + d.n + '</span>' + pinPill() + '<span class="lv-sp"></span>' + resetBtns() + musicBtn() + fullBtn() + "</div>" +
      // cả câu hỏi + 4 đáp án cùng cỡ chữ (đúng sáng, sai mờ, số người chọn) để giảng viên giảng vì sao đúng/sai
      '<div class="lv-q lv-q-rev">' + H.rich(q.q || "") + "</div>" +
      '<div class="lv-ans lv-ans-rev' + (tf ? " tf" : "") + '">' + q.opts.map(function (o, k) {
        var ok = k === q.correct;
        return '<div class="lv-t c' + k + (ok ? " ok" : " dim") + '"><span class="k">' + (tf ? (k ? "S" : "Đ") : KEYS[k]) + '</span><span class="tx">' + esc(o) + '</span><span class="lv-n">' + (ok ? "✓ " : "") + dist[k] + "</span></div>";
      }).join("") + "</div>" +
      '<div class="lv-rev-foot"><div class="lv-ok-line">' + pct + "% CẢ LỚP TRẢ LỜI ĐÚNG</div>" +
      (q.explain ? '<div class="lv-explain">' + H.rich(q.explain) + "</div>" : "") + "</div>" +
      '<div class="lv-foot"><button type="button" class="lv-btn" id="lv-next">' + (last ? "PODIUM 🏆" : "SCOREBOARD ▶") + "</button></div>");
    $("#lv-next").addEventListener("click", function () { if (last) go("end"); else scoreboard(d); });
    $("#lv-next").focus({ preventScroll: true });
  }
  /* bảng xếp hạng riêng (sau màn đáp án, trước câu tiếp theo) */
  function scoreboard(d) {
    shown = "board" + d.qi;
    render('<div class="lv-top"><span class="lv-pill">CÂU ' + (d.qi + 1) + " / " + d.n + '</span>' + pinPill() + '<span class="lv-sp"></span>' + resetBtns() + musicBtn() + fullBtn() + "</div>" +
      '<div class="lv-sb"><div class="lv-board lv-board-big"><h3>SCOREBOARD · TOP 5</h3>' + board(d.top || []) + "</div></div>" +
      '<div class="lv-foot"><button type="button" class="lv-btn" id="lv-next">NEXT ▶</button></div>');
    $("#lv-next").addEventListener("click", function () { stopTalk(); go("next"); });
    $("#lv-next").focus({ preventScroll: true });
    if ((d.qi + 1) % 5 === 0) cheer(d.top || [], d.qi);
  }
  /* cứ 5 câu: chúc mừng 3 bạn dẫn đầu (chữ to + đọc tên bằng giọng máy nếu đang bật NHẠC) */
  var CHEER = [
    ["NHÌN 3 BẠN NHẤT, NHÌ, BA KÌA!", "CÁC BẠN KHÁC CỐ LÊN!"],
    ["TOP 3 ĐANG BỨT PHÁ!", "VẪN CÒN CƠ HỘI LẬT NGƯỢC, CỐ LÊN NÀO!"],
    ["VỖ TAY CHO 3 BẠN DẪN ĐẦU!", "CÁC BẠN CÒN LẠI ĐUỔI THEO NHÉ!"],
    ["3 CAO THỦ CỦA LỚP ĐÂY RỒI!", "CÂU SAU AI SẼ VƯỢT LÊN?"]
  ];
  function plain(t) { return String(t || "").replace(/[^\wÀ-ỹ\s]/g, "").replace(/\s+/g, " ").trim(); }
  function stopTalk() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
  function cheer(top, qi) {
    var t3 = top.filter(function (r) { return !/GIẢNG VIÊN/i.test(r.ten); }).slice(0, 3);
    var b = root.querySelector(".lv-board"); if (!t3.length || !b) return;
    var line = CHEER[Math.floor(qi / 5) % CHEER.length], md = ["🥇", "🥈", "🥉"];
    var el = document.createElement("div"); el.className = "lv-cheer";
    el.innerHTML = '<div class="lv-cheer-t">🎉 ' + line[0] + "</div>" + t3.map(function (r, i) {
      return '<div class="lv-cheer-n" style="animation-delay:' + (0.5 + i * 0.6) + 's">' + md[i] + " " + esc(r.ten) + "</div>"; }).join("") +
      '<div class="lv-cheer-s">' + line[1] + "</div>";
    b.appendChild(el); Mu.fx("win");
    setTimeout(function () { el.classList.add("out"); }, 7000);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 7600);
    // đọc tên (giọng tiếng Việt của máy; không có giọng Việt thì im lặng)
    try {
      if (!Mu.isOn() || !window.speechSynthesis) return;
      var say = function () {
        var v = speechSynthesis.getVoices().filter(function (x) { return /^vi/i.test(x.lang); })[0]; if (!v) return;
        var names = t3.map(function (r) { return plain(r.ten); }).filter(Boolean);
        var u = new SpeechSynthesisUtterance("Chúc mừng " + names.join(", ") + "! Các bạn khác cố lên!");
        u.voice = v; u.lang = v.lang; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u);
      };
      if (speechSynthesis.getVoices().length) setTimeout(say, 600); else speechSynthesis.onvoiceschanged = function () { speechSynthesis.onvoiceschanged = null; setTimeout(say, 300); };
    } catch (e) {}
  }
  function board(top) {
    if (!top.length) return '<p class="lv-muted lv-H" style="font-size:1.3rem">CHƯA CÓ AI TRẢ LỜI</p>';
    return top.map(function (r, i) {
      return '<div class="lv-li' + (i === 0 ? " g1" : "") + '"><span class="r">' + (i + 1) + '</span><span class="n">' + esc(r.ten) + "</span>" +
        (r.up > 0 ? '<span class="up">▲' + r.up + "</span>" : "") + "<span>" + fmt(r.score) + "</span></div>";
    }).join("");
  }

  /* ---------- 4) bục vinh danh ---------- */
  function podium(d) {
    shown = "end"; clearTimeout(tickT); clearTimeout(pollT); Mu.stop();
    var t = d.top || [], p = function (i) { return t[i] ? '<div class="nm">' + esc(t[i].ten) + '</div><div class="pt">' + fmt(t[i].score) + " điểm</div>" : '<div class="nm">—</div>'; };
    render('<div class="lv-top"><span class="lv-pill">' + esc(d.title) + '</span><span class="lv-sp"></span>' + musicBtn() + fullBtn() + "</div>" +
      '<div style="text-align:center"><div class="lv-kicker">KẾT QUẢ · ' + d.players + ' SINH VIÊN</div><div class="lv-title" style="color:var(--lime);text-shadow:0 0 50px rgba(212,255,36,.45);margin:.1em 0 0">BỤC VINH DANH</div></div>' +
      '<div class="lv-pod"><div class="lv-pc lv-p2" id="pd2">' + p(1) + '<div class="lv-blk">2</div></div><div class="lv-pc lv-p1" id="pd1">' + p(0) + '<div class="lv-blk">1</div></div><div class="lv-pc lv-p3" id="pd3">' + p(2) + '<div class="lv-blk">3</div></div></div>' +
      '<div class="lv-foot"><button type="button" class="lv-btn ghost" id="lv-all">FULL RESULTS</button><a class="lv-btn ghost" href="index.html">BACK</a><a class="lv-btn" href="live.html?bo=' + encodeURIComponent(d.bo || setId) + '">PLAY AGAIN</a></div>' +
      '<div class="lv-full" id="lv-full" hidden></div>');
    Mu.fx("drum");
    setTimeout(function () { $("#pd3").classList.add("on"); }, 1100);
    setTimeout(function () { $("#pd2").classList.add("on"); }, 2200);
    setTimeout(function () { $("#pd1").classList.add("on"); Mu.fx("win"); G.confetti(true); }, 3500);
    $("#lv-all").addEventListener("click", function () {
      var f = $("#lv-full"); f.hidden = !f.hidden;
      f.innerHTML = t.map(function (r, i) { return '<div class="lv-li"><span class="r">' + (i + 1) + '</span><span class="n">' + esc(r.ten) + "</span><span>" + fmt(r.score) + " · " + r.right + "/" + d.n + "</span></div>"; }).join("");
      if (!f.hidden) f.scrollIntoView({ behavior: "smooth" });
    });
    try { sessionStorage.removeItem("ha.lvRoom"); } catch (x) {}
  }

  // quay lại tab/cửa sổ màn chiếu (vd. vừa mở thử trang sinh viên): trình duyệt có thể đã hỏi máy chủ chậm lại, hỏi ngay
  function wake() {
    if (document.hidden || !R || !R.pin || R.st === "end" || busy) return;
    clearTimeout(pollT);
    gate("lvstat", q_({ pin: R.pin }), 1).then(function (d) { if (!busy) apply(d); }).catch(function () {}).then(poll);
  }
  document.addEventListener("visibilitychange", wake); window.addEventListener("focus", wake); window.addEventListener("pageshow", wake);

  /* ---------- nút chung + phím tắt ---------- */
  root.addEventListener("click", function (e) {
    var cp = e.target.closest("[data-copy]");
    if (cp) {
      var txt = cp.getAttribute("data-copy"), lb = cp.textContent;
      var done = function () { cp.classList.add("done"); cp.textContent = "COPIED ✓"; setTimeout(function () { cp.classList.remove("done"); cp.textContent = lb; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallback(); });
      else fallback();
      function fallback() { var ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (x) {} ta.remove(); }
      return;
    }
    var b = e.target.closest("[data-act]"); if (!b) return;
    var a = b.getAttribute("data-act");
    if (a === "full") G.toggleFull(document.documentElement);
    if (a === "music") { var on = Mu.toggle(shown === "lobby" ? "lobby" : (shown.charAt(0) === "q" && Date.now() >= local.t0 ? "q" : "")); b.setAttribute("aria-pressed", on); }
    if ((a === "redo" || a === "restart") && R && !busy) {
      var ask = a === "redo" ? "Làm lại CÂU " + (R.qi + 1) + "? Đáp án và điểm câu này của cả lớp sẽ bị xóa." : "Chơi lại TỪ CÂU 1? Điểm của cả lớp về 0, mọi người vẫn ở trong phòng.";
      if (!window.confirm(ask)) return;
      busy = true; clearTimeout(pollT); clearTimeout(tickT); Mu.stop();
      if (a === "redo") { shown = "splash"; render('<div class="lv-splash"><small>REPLAY · CÂU</small><b>' + (R.qi + 1) + '</b><i>/ ' + R.n + '</i><div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div></div>'); }
      gate("lvgo", q_({ pin: R.pin, act: a }), 2).then(function (d) { busy = false; apply(d); poll(); })
        .catch(function (e) { busy = false; shown = ""; apply(R); H.toast("Chưa làm lại được: " + (e.message || "mạng chậm"), "err"); poll(); });
    }
    if (a === "huy" && window.confirm("Hủy phòng này? Điểm sẽ KHÔNG được ghi.")) {
      gate("lvgo", q_({ pin: R.pin, act: "huy" }), 2).then(function () { location.href = "index.html"; }).catch(function () { location.href = "index.html"; });
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || /input|select|textarea/i.test(e.target.tagName)) return;
    var nb = $("#lv-next");
    if ((e.key === "Enter" || e.key === " " || e.key === "ArrowRight") && nb && !nb.disabled && document.activeElement !== nb) { e.preventDefault(); nb.click(); }
    if (e.key === "f" || e.key === "F") G.toggleFull(document.documentElement);
  });
  window.addEventListener("beforeunload", function (e) { if (R && R.st && R.st !== "end") { e.preventDefault(); e.returnValue = ""; } });
})();
