/* =========================================================
   HUONG ACADEMY – Đua vịt gọi tên (games/dua-vit.html)
   Mỗi tên là một chú vịt. Vịt về đích đầu tiên được gọi.
   Người thắng được chọn ngẫu nhiên đều ngay từ đầu, rồi cuộc đua
   được dựng để vịt đó về nhất (mọi người có cơ hội như nhau).
   Danh sách lớp chỉ lưu trên máy đang dùng.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$;
  var ta = $("#names"), cnt = $("#names-count"), canvas = $("#track"), btn = $("#go"), hist = $("#history"), podium = $("#podium");
  var optRemove = $("#opt-remove"), ctx = canvas.getContext("2d");
  var COLORS = ["#D4FF24", "#5fb4ff", "#b49bff", "#ffb547", "#5fe0a6", "#ff8fb1", "#ffffff", "#7ee8ff"];
  var names = [], picked = [], racing = false, ducks = [], W = 0, Hh = 0, dpr = 1, wave = 0;

  ta.value = G.names.get();
  function refresh() {
    var all = G.names.parse(ta.value);
    names = optRemove.checked ? all.filter(function (n) { return picked.indexOf(n) < 0; }) : all;
    cnt.textContent = all.length ? all.length + " người" + (optRemove.checked && picked.length ? " · còn " + names.length + " chưa gọi" : "") : "Chưa có tên nào";
    btn.disabled = names.length < 2 || racing;
    if (!racing) { setup(); draw(); }
  }
  ta.addEventListener("input", function () { G.names.set(ta.value); picked = []; renderHistory(); refresh(); });
  if (G.names.mountPicker) G.names.mountPicker(ta, function () { picked = []; renderHistory(); refresh(); });
  optRemove.addEventListener("change", refresh);
  $("#reset-picked").addEventListener("click", function () { picked = []; renderHistory(); refresh(); });

  // đường đua vừa một màn hình chiếu kể cả lớp 40–60 bạn
  function laneH() { var n = Math.max(names.length, 4), room = Math.max(320, (window.innerHeight || 768) - 230); return Math.max(14, Math.min(64, room / n)); }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = canvas.parentNode.getBoundingClientRect().width;
    var cssH = Math.max(names.length, 4) * laneH() + 40;
    canvas.style.height = cssH + "px";
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
    W = cssW; Hh = cssH; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function setup() {
    size();
    var shortN = G.names.labels(names);
    ducks = names.map(function (n, i) { return { name: n, label: shortN[i], x: 0, lane: i, color: COLORS[i % COLORS.length], bob: Math.random() * 6, done: 0 }; });
  }
  var START = 0.03, FINISH = 0.9;
  function draw() {
    var lh = laneH(), top = 20;
    ctx.clearRect(0, 0, W, Hh);
    // mặt nước
    var g = ctx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, "#0b2a5c"); g.addColorStop(1, "#071a3a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    for (var i = 0; i < Math.max(names.length, 4); i++) {
      var y = top + i * lh;
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.12)"; ctx.fillRect(0, y, W, lh);
      // gợn sóng
      ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.lineWidth = 1; ctx.beginPath();
      for (var x = 0; x < W; x += 8) ctx.lineTo(x, y + lh - 3 + Math.sin((x + wave * 40 + i * 30) / 18) * 1.5);
      ctx.stroke();
    }
    // vạch đích (ô cờ)
    var fx = W * FINISH, sq = 8;
    for (var yy = top, k = 0; yy < Hh - 20; yy += sq, k++) {
      ctx.fillStyle = k % 2 ? "#ffffff" : "#030407"; ctx.fillRect(fx, yy, sq, sq);
      ctx.fillStyle = k % 2 ? "#030407" : "#ffffff"; ctx.fillRect(fx + sq, yy, sq, sq);
    }
    ctx.fillStyle = "#D4FF24"; ctx.font = "800 12px Raleway, system-ui"; ctx.textAlign = "center"; ctx.fillText("ĐÍCH", fx + sq, 14);
    ctx.textAlign = "left";
    if (!names.length) {
      ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = "600 16px Inter, system-ui"; ctx.textAlign = "center";
      ctx.fillText("Dán danh sách lớp vào ô bên cạnh để bắt đầu", W / 2, Hh / 2 + 6); ctx.textAlign = "left";
      return;
    }
    ducks.forEach(function (d) {
      var y = top + d.lane * lh + lh / 2, x = W * (START + (FINISH - START) * d.x);
      var s = Math.min(lh * 0.42, 22), bob = Math.sin(wave * 6 + d.bob) * (racing ? s * 0.12 : 0);
      drawDuck(x, y + bob, s, d.color);
      ctx.font = "700 " + Math.max(11, Math.min(15, lh * 0.42)) + "px Inter, system-ui";
      ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.textBaseline = "middle";
      var label = d.label || d.name, tx = x + s * 1.35, maxW = Math.max(60, W * FINISH - tx - 10);
      if (d.done) { label = d.done + ". " + label; ctx.fillStyle = d.done === 1 ? "#D4FF24" : "#ffffff"; }
      if (ctx.measureText(label).width > maxW) { while (ctx.measureText(label + "…").width > maxW && label.length > 3) label = label.slice(0, -1); label += "…"; }
      ctx.fillText(label, tx, y);
    });
  }
  function drawDuck(x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, s * 0.55, s * 1.05, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; // thân
    ctx.beginPath(); ctx.ellipse(-s * 0.1, s * 0.12, s, s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 1.05, 0); ctx.lineTo(-s * 1.35, -s * 0.35); ctx.lineTo(-s * 0.7, -s * 0.05); ctx.fill(); // đuôi
    ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.42, s * 0.42, 0, Math.PI * 2); ctx.fill(); // đầu
    ctx.fillStyle = "#ff8a00"; ctx.beginPath(); ctx.moveTo(s * 0.98, -s * 0.45); ctx.lineTo(s * 1.38, -s * 0.33); ctx.lineTo(s * 0.98, -s * 0.22); ctx.fill(); // mỏ
    ctx.fillStyle = "#030407"; ctx.beginPath(); ctx.arc(s * 0.74, -s * 0.52, s * 0.08, 0, Math.PI * 2); ctx.fill(); // mắt
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(-s * 0.2, s * 0.05, s * 0.45, s * 0.22, -0.3, 0, Math.PI * 2); ctx.fill(); // cánh
    ctx.restore();
  }

  /* ---------- cuộc đua ---------- */
  function race() {
    if (racing || names.length < 2) return;
    G.sfx.unlock(); racing = true; btn.disabled = true; ta.disabled = true; podium.innerHTML = "";
    setup();
    var n = ducks.length, winner = Math.floor(Math.random() * n);
    var DUR = 9000 + Math.random() * 2000;
    // mỗi vịt có "kế hoạch" tốc độ riêng (vài nhịp tăng/giảm tốc); vịt thắng về đích lúc DUR, các vịt khác chậm hơn chút
    ducks.forEach(function (d, i) {
      d.finishAt = i === winner ? DUR : DUR * (1.02 + Math.random() * 0.22);
      d.wob = [Math.random() * 0.06, Math.random() * 0.05, Math.random() * 6, Math.random() * 6];
    });
    var order = 0;
    countdown(3, function () {
      var t0 = performance.now();
      G.sfx.quack();
      (function frame(now) {
        var t = now - t0; wave = t / 1000;
        ducks.forEach(function (d) {
          var p = Math.min(1, t / d.finishAt);
          // dao động làm vịt vượt nhau, nhưng luôn về 0 ở vạch xuất phát và vạch đích
          var wob = (d.wob[0] * Math.sin(p * Math.PI * 3 + d.wob[2]) + d.wob[1] * Math.sin(p * Math.PI * 7 + d.wob[3])) * Math.sin(p * Math.PI);
          d.x = Math.max(0, Math.min(1, p + wob));
          if (p >= 1 && !d.done) { d.done = ++order; if (order === 1) G.sfx.win(); }
        });
        draw();
        if (order < Math.min(3, n)) requestAnimationFrame(frame);
        else finish(ducks.filter(function (d) { return d.done; }).sort(function (a, b) { return a.done - b.done; }));
      })(t0);
    });
  }
  function countdown(k, then) {
    draw();
    ctx.fillStyle = "rgba(3,4,7,0.55)"; ctx.fillRect(0, 0, W, Hh);
    ctx.fillStyle = "#D4FF24"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 " + Math.min(120, Hh * 0.5) + "px Raleway, system-ui";
    ctx.fillText(k ? String(k) : "XUẤT PHÁT!", W / 2, Hh / 2); ctx.textAlign = "left";
    if (k) { G.sfx.tick(); setTimeout(function () { countdown(k - 1, then); }, 700); } else setTimeout(then, 400);
  }
  function finish(top3) {
    racing = false; ta.disabled = false;
    var w = top3[0].name;
    picked.push(w); renderHistory();
    podium.innerHTML = top3.map(function (d, i) { return "<span>" + ["🥇", "🥈", "🥉"][i] + " " + H.esc(d.name) + "</span>"; }).join("");
    var root = document.fullscreenElement || document.body;
    var pop = document.createElement("div");
    pop.className = "winner-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-modal", "true");
    pop.innerHTML = '<div class="box"><div class="label">Vịt về nhất 🦆 Mời bạn</div><div class="name">' + H.esc(G.names.split(w).ten) + "</div>" +
      (G.names.split(w).mssv ? '<div class="mssv">MSSV ' + H.esc(G.names.split(w).mssv) + "</div>" : "") + '<div class="btn-row"><button class="btn btn-gold" type="button" data-x="again">Đua tiếp</button><button class="btn btn-ghost" type="button" data-x="close">Đóng</button></div></div>';
    root.appendChild(pop);
    function close(again) { pop.remove(); document.removeEventListener("keydown", onKey); refresh(); if (again) setTimeout(race, 150); else btn.focus(); }
    function onKey(e) { if (e.key === "Escape") close(false); }
    document.addEventListener("keydown", onKey);
    pop.addEventListener("click", function (e) {
      var x = e.target.getAttribute && e.target.getAttribute("data-x");
      if (x === "again") close(true); else if (x === "close" || e.target === pop) close(false);
    });
    pop.querySelector("[data-x=again]").focus();
  }
  function renderHistory() {
    hist.innerHTML = picked.length ? picked.map(function (n, i) { return "<span>" + (i + 1) + ". " + H.esc(n) + "</span>"; }).join("") : '<span style="background:none;border:0;color:var(--faint);padding:0">Chưa gọi ai</span>';
  }

  btn.addEventListener("click", race);
  $("#full").addEventListener("click", function () { G.toggleFull($("#stage")); });
  window.addEventListener("resize", function () { if (!racing) { size(); draw(); } });
  document.addEventListener("fullscreenchange", function () { setTimeout(function () { size(); draw(); }, 60); });
  renderHistory(); refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!racing) draw(); });
})();
