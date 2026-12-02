/* =========================================================
   Timer lớp học: Đếm ngược · Đếm lên · Lớp học (chiếu)
   - Tính theo đồng hồ hệ thống (performance.now), không đếm
     từng giây, nên không chậm khi tab chạy nền.
   - Âm báo bằng Web Audio, mở khóa khi bấm Bắt đầu (iPhone).
   - Hết giờ luôn kèm nháy màn hình + rung (nếu máy hỗ trợ).
   - Không lưu database; chỉ nhớ thời lượng gần nhất và
     bật/tắt âm trong LocalStorage.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, I = H.icons, $ = H.$;
  var now = function () { return performance.now(); };

  /* ---------- âm thanh ---------- */
  var Sound = (function () {
    var ctx = null;
    function unlock() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") ctx.resume();
      // phát một buffer im lặng ngay trong thao tác chạm để iOS cho phép âm thanh về sau
      var b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
    }
    function bell(t, freq) {
      [1, 2.01, 3.02].forEach(function (mult, k) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = freq * mult;
        var peak = [0.32, 0.12, 0.05][k];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 1.4);
      });
    }
    function chime() {
      if (!ctx) unlock();
      if (!ctx) { // trình duyệt rất cũ: dùng file âm thanh
        try { new Audio(H.url("assets/audio/timer-end.mp3")).play(); } catch (e) {}
        return;
      }
      if (ctx.state === "suspended") ctx.resume();
      var t = ctx.currentTime + 0.05;
      for (var r = 0; r < 3; r++) { bell(t + r * 1.1, 880); bell(t + r * 1.1 + 0.22, 1174.66); }
    }
    return { unlock: unlock, chime: chime };
  })();

  var soundOn = H.store.get("timer.sound", "on") !== "off";
  var soundBox = $("#opt-sound");
  soundBox.checked = soundOn;
  soundBox.addEventListener("change", function () {
    soundOn = soundBox.checked;
    H.store.set("timer.sound", soundOn ? "on" : "off");
    H.toast(soundOn ? "Đã bật âm báo hết giờ." : "Đã tắt âm báo. Màn hình vẫn nháy khi hết giờ.", "ok");
  });
  $("#opt-test").addEventListener("click", function () { Sound.unlock(); Sound.chime(); });

  /* ---------- đồng hồ dùng chung ---------- */
  function Clock(kind, durationMs) {
    this.kind = kind;           // "down" | "up"
    this.duration = durationMs; // chỉ dùng cho "down"
    this.acc = 0;               // thời gian đã chạy trước lần bấm gần nhất
    this.t0 = 0;
    this.state = "idle";        // idle | running | paused | done
  }
  Clock.prototype.elapsed = function () { return this.acc + (this.state === "running" ? now() - this.t0 : 0); };
  Clock.prototype.remaining = function () { return Math.max(0, this.duration - this.elapsed()); };
  Clock.prototype.start = function () { if (this.state === "running") return; if (this.state === "done") this.acc = 0; this.t0 = now(); this.state = "running"; };
  Clock.prototype.pause = function () { if (this.state !== "running") return; this.acc += now() - this.t0; this.state = "paused"; };
  Clock.prototype.reset = function () { this.acc = 0; this.state = "idle"; };

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(ms, ceil) {
    var s = ceil ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ":" + pad(m) : pad(m)) + ":" + pad(sec);
  }
  function setBtn(btn, st) {
    var map = { idle: [I.play, "Bắt đầu"], running: [I.pause, "Tạm dừng"], paused: [I.play, "Tiếp tục"], done: [I.reset, "Bắt đầu lại"] };
    btn.innerHTML = map[st][0] + map[st][1];
  }
  var STATUS = { idle: "Sẵn sàng", running: "Đang chạy", paused: "Tạm dừng", done: "Hết giờ!" };

  function finish(panel) {
    if (soundOn) Sound.chime();
    var fl = $("#flash");
    fl.classList.remove("on"); void fl.offsetWidth; fl.classList.add("on");
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 600]);
    $("#timer-announce").textContent = "Hết giờ!";
    panel.classList.add("is-done");
  }

  /* ---------- 1. Đếm ngược ---------- */
  var cdMin = $("#cd-min"), cdSec = $("#cd-sec");
  var savedCd = parseInt(H.store.get("timer.cd", "300"), 10);
  if (!(savedCd > 0)) savedCd = 300;
  cdMin.value = Math.floor(savedCd / 60); cdSec.value = savedCd % 60;
  var cd = new Clock("down", savedCd * 1000);
  var cdPanel = $("#panel-countdown"), cdDigits = $("#cd-digits"), cdBar = $("#cd-bar"), cdStatus = $("#cd-status");
  var cdStart = $("#cd-start"), cdReset = $("#cd-reset");
  var CIRC = 339.292;

  function readInputs() {
    var m = Math.min(180, Math.max(0, parseInt(cdMin.value, 10) || 0));
    var s = Math.min(59, Math.max(0, parseInt(cdSec.value, 10) || 0));
    cdMin.value = m; cdSec.value = s;
    return m * 60 + s;
  }
  function setDuration(sec) {
    cd.reset(); cd.duration = sec * 1000; cdPanel.classList.remove("is-done");
    H.store.set("timer.cd", String(sec));
    drawCd();
  }
  function lockInputs(lock) { H.$all("#cd-set input, #cd-set button", cdPanel).forEach(function (el) { el.disabled = lock; }); }
  function drawCd() {
    var rem = cd.remaining();
    cdDigits.textContent = fmt(rem, true);
    var frac = cd.duration ? rem / cd.duration : 0;
    cdBar.style.strokeDashoffset = String(CIRC * (1 - frac));
    cdStatus.textContent = STATUS[cd.state];
    setBtn(cdStart, cd.state);
    lockInputs(cd.state === "running" || cd.state === "paused");
  }
  [cdMin, cdSec].forEach(function (inp) { inp.addEventListener("change", function () { setDuration(readInputs()); }); });
  H.$all("[data-step]", cdPanel).forEach(function (b) {
    b.addEventListener("click", function () {
      var p = b.dataset.step.split(":"), inp = p[0] === "min" ? cdMin : cdSec;
      var v = (parseInt(inp.value, 10) || 0) + parseInt(p[1], 10);
      if (p[0] === "sec") { // 55 giây + 5 → 1 phút 00
        var total = (parseInt(cdMin.value, 10) || 0) * 60 + v;
        total = Math.max(0, Math.min(180 * 60, total));
        cdMin.value = Math.floor(total / 60); cdSec.value = total % 60;
      } else inp.value = Math.max(0, Math.min(180, v));
      setDuration(readInputs());
    });
  });
  $("#cd-presets").innerHTML = [1, 3, 5, 10, 15, 30].map(function (m) { return '<button class="chip" type="button" data-min="' + m + '">' + m + " phút</button>"; }).join("");
  $("#cd-presets").addEventListener("click", function (e) {
    var b = e.target.closest("[data-min]"); if (!b) return;
    cdMin.value = b.dataset.min; cdSec.value = 0;
    setDuration(+b.dataset.min * 60);
  });
  function cdToggle() {
    Sound.unlock();
    if (cd.state === "running") cd.pause();
    else {
      if (cd.state === "idle" || cd.state === "done") {
        var sec = readInputs();
        if (sec <= 0) { H.toast("Hãy đặt thời gian lớn hơn 0 giây.", "err"); return; }
        cd.duration = sec * 1000; H.store.set("timer.cd", String(sec));
      }
      cdPanel.classList.remove("is-done");
      cd.start();
    }
    drawCd();
  }
  cdStart.addEventListener("click", cdToggle);
  cdReset.addEventListener("click", function () { cd.reset(); cdPanel.classList.remove("is-done"); drawCd(); });
  cdReset.innerHTML = I.reset + "Đặt lại";

  /* ---------- 2. Đếm lên ---------- */
  var cu = new Clock("up", 0);
  var cuDigits = $("#cu-digits"), cuStatus = $("#cu-status"), cuStart = $("#cu-start"), cuReset = $("#cu-reset");
  function drawCu() {
    var e = cu.elapsed();
    cuDigits.innerHTML = fmt(e, false) + '<span class="frac">.' + Math.floor((e % 1000) / 100) + "</span>";
    cuStatus.textContent = cu.state === "idle" ? "Sẵn sàng" : STATUS[cu.state];
    setBtn(cuStart, cu.state);
  }
  function cuToggle() { Sound.unlock(); if (cu.state === "running") cu.pause(); else cu.start(); drawCu(); }
  cuStart.addEventListener("click", cuToggle);
  cuReset.addEventListener("click", function () { cu.reset(); drawCu(); });
  cuReset.innerHTML = I.reset + "Đặt lại";

  /* ---------- 3. Lớp học (chiếu) ---------- */
  var savedCr = parseInt(H.store.get("timer.cr", "5"), 10);
  if ([1, 3, 5, 10, 15].indexOf(savedCr) < 0) savedCr = 5;
  var cr = new Clock("down", savedCr * 60000);
  var crStage = $("#cr-stage"), crDigits = $("#cr-digits"), crBar = $("#cr-bar"), crStatus = $("#cr-status");
  var crStart = $("#cr-start"), crReset = $("#cr-reset"), crFull = $("#cr-full");
  var crPresets = $("#cr-presets");
  crPresets.innerHTML = [1, 3, 5, 10, 15].map(function (m) { return '<button class="chip" type="button" data-min="' + m + '" aria-pressed="' + (m === savedCr) + '">' + m + " phút</button>"; }).join("");
  crPresets.addEventListener("click", function (e) {
    var b = e.target.closest("[data-min]"); if (!b) return;
    H.$all("[data-min]", crPresets).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    cr.reset(); cr.duration = +b.dataset.min * 60000; crStage.classList.remove("is-done");
    H.store.set("timer.cr", b.dataset.min);
    releaseWake(); drawCr();
  });
  function drawCr() {
    var rem = cr.remaining();
    crDigits.textContent = fmt(rem, true);
    crDigits.classList.toggle("end", cr.state === "done");
    crDigits.classList.toggle("warn", cr.state !== "done" && cr.state !== "idle" && rem <= 60000 && cr.duration > 60000);
    crBar.style.transform = "scaleX(" + (cr.duration ? rem / cr.duration : 0) + ")";
    crStatus.textContent = cr.state === "idle" ? "Chọn mốc thời gian rồi bấm Bắt đầu" : STATUS[cr.state];
    setBtn(crStart, cr.state);
  }
  function crToggle() {
    Sound.unlock();
    if (cr.state === "running") { cr.pause(); releaseWake(); }
    else { crStage.classList.remove("is-done"); cr.start(); requestWake(); }
    drawCr();
  }
  crStart.addEventListener("click", crToggle);
  crReset.addEventListener("click", function () { cr.reset(); crStage.classList.remove("is-done"); releaseWake(); drawCr(); });
  crReset.innerHTML = I.reset + "Đặt lại";

  // giữ màn hình sáng khi chiếu
  var wake = null;
  function requestWake() {
    if (!("wakeLock" in navigator)) return;
    navigator.wakeLock.request("screen").then(function (w) { wake = w; }).catch(function () { wake = null; });
  }
  function releaseWake() { if (wake) { wake.release().catch(function () {}); wake = null; } }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && cr.state === "running" && !wake) requestWake();
    tick(); // cập nhật ngay khi quay lại tab
  });

  // toàn màn hình (iPhone không hỗ trợ: dùng chế độ phủ kín trang)
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement) || document.body.classList.contains("pseudo-full"); }
  function drawFullBtn() { crFull.innerHTML = I.expand + (isFull() ? "Thoát toàn màn hình" : "Toàn màn hình"); }
  function toggleFull() {
    if (isFull()) {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
      document.body.classList.remove("pseudo-full");
    } else {
      var req = crStage.requestFullscreen || crStage.webkitRequestFullscreen;
      if (req) {
        var p = req.call(crStage);
        if (p && p.catch) p.catch(function () { document.body.classList.add("pseudo-full"); drawFullBtn(); });
      } else document.body.classList.add("pseudo-full");
    }
    setTimeout(drawFullBtn, 60);
  }
  crFull.addEventListener("click", toggleFull);
  document.addEventListener("fullscreenchange", drawFullBtn);
  document.addEventListener("webkitfullscreenchange", drawFullBtn);
  drawFullBtn();

  /* ---------- chuyển chế độ ---------- */
  var tabs = H.$all(".mode-tabs [role=tab]");
  var mode = H.store.get("timer.mode", "countdown");
  function showMode(m, focus) {
    if (["countdown", "countup", "classroom"].indexOf(m) < 0) m = "countdown";
    mode = m; H.store.set("timer.mode", m);
    $(".timer-shell").classList.toggle("wide", m === "classroom");
    tabs.forEach(function (t) {
      var on = t.dataset.mode === m;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      $("#panel-" + t.dataset.mode).classList.toggle("hidden", !on);
      if (on && focus) t.focus();
    });
    if (m !== "classroom" && document.body.classList.contains("pseudo-full")) toggleFull();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { showMode(t.dataset.mode); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        var n = (i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
        showMode(tabs[n].dataset.mode, true);
      }
    });
  });
  showMode(mode);

  /* ---------- phím tắt ---------- */
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === " " || e.code === "Space") {
      if (tag === "button") return; // nút đang được chọn tự xử lý phím Space
      e.preventDefault();
      if (mode === "countdown") cdToggle(); else if (mode === "countup") cuToggle(); else crToggle();
    } else if (e.key === "r" || e.key === "R") {
      (mode === "countdown" ? cdReset : mode === "countup" ? cuReset : crReset).click();
    } else if ((e.key === "f" || e.key === "F") && mode === "classroom") {
      toggleFull();
    } else if (e.key === "Escape" && document.body.classList.contains("pseudo-full")) {
      toggleFull();
    }
  });

  /* ---------- vòng cập nhật ---------- */
  var baseTitle = document.title;
  function tick() {
    if (cd.state === "running" && cd.remaining() <= 0) { cd.acc = cd.duration; cd.state = "done"; finish(cdPanel); drawCd(); }
    if (cr.state === "running" && cr.remaining() <= 0) { cr.acc = cr.duration; cr.state = "done"; finish(crStage); releaseWake(); drawCr(); }
    if (mode === "countdown") drawCd(); else if (mode === "countup") drawCu(); else drawCr();
    var active = mode === "countdown" ? cd : mode === "classroom" ? cr : cu;
    document.title = active.state === "running" ? (active.kind === "down" ? fmt(active.remaining(), true) : fmt(active.elapsed(), false)) + " · Timer" :
      active.state === "done" ? "⏰ Hết giờ! · Timer" : baseTitle;
  }
  function loop() { tick(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  // requestAnimationFrame dừng khi tab chạy nền: setInterval vẫn kiểm tra hết giờ
  setInterval(function () { if (document.hidden) tick(); }, 250);

  window.addEventListener("beforeunload", function (e) {
    if (cd.state === "running" || cr.state === "running" || cu.state === "running") { e.preventDefault(); e.returnValue = ""; }
  });

  drawCd(); drawCu(); drawCr();
  // expose cho kiểm thử tự động
  window.HA_TIMER = { cd: cd, cu: cu, cr: cr, tick: tick };
})();
