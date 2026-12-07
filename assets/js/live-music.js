/* =========================================================
   HUONG ACADEMY – NHẠC GAME LIVE (màn chiếu giảng viên + PREVIEW)
   Tự tổng hợp bằng Web Audio: không có file nhạc, không bản quyền, chạy cả khi offline.
   Chỉ phát trên máy giảng viên; điện thoại sinh viên không phát nhạc.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA;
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

  // trình duyệt chỉ cho phát tiếng sau một lần bấm: bấm bất kỳ đâu trên trang là mở tiếng (kể cả khi tải lại trang giữa ván)
  function wake() { if (Mu.isOn()) Mu.unlock(); }
  document.addEventListener("pointerdown", wake, true); document.addEventListener("keydown", wake, true);
  Mu.label = function () { return "♪ NHẠC " + (Mu.isOn() ? "BẬT" : "TẮT"); };
  Mu.btn = function () { return '<button type="button" class="lv-pill lv-music" data-act="music" aria-pressed="' + Mu.isOn() + '">' + Mu.label() + "</button>"; };
  window.HA_LIVE_MUSIC = Mu;
})();
