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
    return { unlock: unlock, chime: chime, ctx: function () { if (!ctx) unlock(); return ctx; } };
  })();

  /* ---------- nhạc vui (tự tạo bằng Web Audio: không cần file, không bản quyền, chạy cả khi mất mạng) ----------
     - Nhạc vào game: đoạn kèn hiệu ~5 giây để báo cả lớp "chơi game nào!".
     - Nhạc nền khi đếm giờ: vòng nhạc sôi động, 10 giây cuối nhanh dần.
     Mặc định TẮT; Giảng viên tự bật. */
  var Music = (function () {
    var bus = null, timer = null, step = 0, nextT = 0, fast = false, playing = false;
    var jingleBus = null, jingleEnd = 0;
    function ac() { return Sound.ctx(); }
    function out() {
      var c = ac(); if (!c) return null;
      if (!bus) { bus = c.createGain(); bus.gain.value = 0.55; bus.connect(c.destination); }
      return bus;
    }
    function note(dest, t, freq, dur, type, vol) {
      var c = ac(), o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
    }
    function kick(dest, t, vol) {
      var c = ac(), o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.2);
    }
    var noiseBuf = null;
    function hat(dest, t, vol, len) {
      var c = ac();
      if (!noiseBuf) {
        noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.3), c.sampleRate);
        var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 7000;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (len || 0.05));
      s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + (len || 0.05) + 0.02);
    }
    function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); } // số MIDI → tần số

    /* Vòng nhạc nền: 4 nhịp × 4 hợp âm (C – Am – F – G), mỗi nhịp 8 nốt móc kép */
    var CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
    var BASS = [36, 33, 29, 31];
    var MEL = [ // 8 nốt mỗi hợp âm (0 = nghỉ)
      [72, 0, 76, 79, 0, 76, 74, 72], [69, 0, 72, 76, 0, 74, 72, 69],
      [65, 69, 72, 0, 74, 72, 69, 0], [67, 71, 74, 79, 77, 74, 71, 67]];
    function playStep(t, i, sl) {
      var d = out(), bar = Math.floor(i / 8) % 4, k = i % 8;
      if (k % 2 === 0) kick(d, t, k === 0 ? 0.55 : 0.4);
      hat(d, t + sl / 2, 0.06);
      if (k % 4 === 2) hat(d, t, 0.09, 0.12);
      note(d, t, hz(BASS[bar] + (k % 2 ? 12 : 0)), sl * 0.9, "triangle", 0.28);
      if (k === 0 || k === 3 || k === 6) CHORDS[bar].forEach(function (n) { note(d, t, hz(n), sl * 1.6, "sawtooth", 0.022); });
      var m = MEL[bar][k]; if (m) note(d, t, hz(m), sl * 0.85, "square", 0.045);
    }
    function schedule() {
      var c = ac(); if (!c || !playing) return;
      var sl = 60 / (fast ? 168 : 132) / 2; // độ dài 1 nốt móc đơn
      var ahead = document.hidden ? 1.5 : 0.25;
      while (nextT < c.currentTime + ahead) { playStep(nextT, step, sl); nextT += sl; step++; }
    }
    function startLoop() {
      var c = ac(); if (!c || playing) return;
      if (c.state === "suspended") c.resume();
      out().gain.cancelScheduledValues(c.currentTime); out().gain.setValueAtTime(0.55, c.currentTime);
      playing = true; step = 0; nextT = c.currentTime + 0.08; schedule();
      timer = setInterval(schedule, 40);
    }
    function stopLoop() {
      if (!playing) return;
      playing = false; clearInterval(timer); timer = null; fast = false;
      var c = ac(), old = bus; bus = null; // các nốt đã hẹn trước tắt dần nhanh
      old.gain.setValueAtTime(old.gain.value, c.currentTime);
      old.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.15);
      setTimeout(function () { try { old.disconnect(); } catch (e) {} }, 400);
    }
    function setFast(on) { fast = !!on; }

    /* Nhạc vào game: trống dồn + kèn đi lên + hợp âm kết */
    function jingle() {
      var c = ac(); if (!c) return 0;
      if (c.state === "suspended") c.resume();
      stopJingle();
      var d = c.createGain(); d.gain.value = 0.6; d.connect(c.destination); jingleBus = d;
      var t = c.currentTime + 0.06, i;
      for (i = 0; i < 16; i++) { // trống dồn nhanh dần
        var tt = t + i * (0.11 - i * 0.003);
        hat(d, tt, 0.05 + i * 0.012, 0.07); if (i % 4 === 0) kick(d, tt, 0.5);
      }
      t += 1.55;
      var up = [60, 64, 67, 72, 76, 79, 84]; // đi lên rộn ràng
      up.forEach(function (n, k) {
        note(d, t + k * 0.09, hz(n), 0.22, "square", 0.07);
        note(d, t + k * 0.09, hz(n - 12), 0.22, "triangle", 0.18);
      });
      t += up.length * 0.09 + 0.05;
      var fan = [[67, 0.16], [67, 0.16], [67, 0.16], [72, 0.6], [0, 0.12], [69, 0.16], [71, 0.16], [72, 1.1]];
      fan.forEach(function (f) {
        if (f[0]) {
          note(d, t, hz(f[0]), f[1] * 0.95, "square", 0.08);
          note(d, t, hz(f[0] + 4), f[1] * 0.95, "sawtooth", 0.03);
          note(d, t, hz(f[0] - 24), f[1] * 0.95, "triangle", 0.25);
          kick(d, t, 0.45); hat(d, t, 0.12, 0.1);
        }
        t += f[1];
      });
      [48, 60, 64, 67, 72].forEach(function (n) { note(d, t - 1.1, hz(n), 1.6, "sawtooth", 0.035); });
      hat(d, t - 1.1, 0.2, 1.2); // chũm chọe
      jingleEnd = t + 0.6;
      return (jingleEnd - c.currentTime) * 1000;
    }
    function stopJingle() {
      if (!jingleBus) return;
      var c = ac(), old = jingleBus; jingleBus = null;
      old.gain.setValueAtTime(old.gain.value, c.currentTime);
      old.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.12);
      setTimeout(function () { try { old.disconnect(); } catch (e) {} }, 300);
    }
    return { start: startLoop, stop: stopLoop, fast: setFast, isOn: function () { return playing; }, jingle: jingle, stopJingle: stopJingle, jingleOn: function () { return !!jingleBus; } };
  })();

  var musicOn = H.store.get("timer.music", "off") === "on"; // mặc định tắt
  var musicBox = $("#opt-music");
  musicBox.checked = musicOn;
  function syncMusic() {
    var c = mode === "classroom" ? cr : mode === "countup" ? cu : cd;
    if (musicOn && c && c.state === "running") {
      Music.fast(c.kind === "down" && c.remaining() <= 10000);
      Music.start();
    } else Music.stop();
  }
  musicBox.addEventListener("change", function () {
    Sound.unlock();
    musicOn = musicBox.checked;
    H.store.set("timer.music", musicOn ? "on" : "off");
    H.toast(musicOn ? "Đã bật nhạc nền: nhạc chạy khi đồng hồ đếm ngược." : "Đã tắt nhạc nền.", "ok");
    syncMusic();
  });
  var jingleBtn = $("#opt-jingle"), jingleT = null;
  function drawJingle(on) { jingleBtn.innerHTML = (on ? "■ Dừng nhạc" : "♫ Nhạc vào game"); jingleBtn.classList.toggle("is-on", on); }
  drawJingle(false);
  jingleBtn.addEventListener("click", function () {
    Sound.unlock();
    clearTimeout(jingleT);
    if (Music.jingleOn()) { Music.stopJingle(); drawJingle(false); return; }
    var ms = Music.jingle(); drawJingle(true);
    jingleT = setTimeout(function () { Music.stopJingle(); drawJingle(false); }, ms);
  });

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
    Music.stop();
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
    if (musicOn || Music.isOn()) syncMusic();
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
