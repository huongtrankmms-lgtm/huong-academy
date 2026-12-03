/* =========================================================
   HUONG ACADEMY – Vòng quay gọi tên (games/vong-quay.html)
   Danh sách lớp chỉ lưu trên máy đang dùng (không gửi đi đâu).
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$;
  var ta = $("#names"), cnt = $("#names-count"), canvas = $("#wheel"), hub = $("#spin"), hist = $("#history");
  var optRemove = $("#opt-remove"), ctx = canvas.getContext("2d");
  var COLORS = ["#1558C9", "#5b2bff", "#D4FF24", "#2a6ff0", "#8a5cff", "#f08c00", "#0f9ed5", "#c2ea12"];
  var DARK_TEXT = { "#D4FF24": 1, "#c2ea12": 1, "#f08c00": 1 };
  var names = [], picked = [], angle = 0, spinning = false;

  ta.value = G.names.get();
  function refresh() {
    var all = G.names.parse(ta.value);
    names = optRemove.checked ? all.filter(function (n) { return picked.indexOf(n) < 0; }) : all;
    cnt.textContent = all.length ? all.length + " người" + (optRemove.checked && picked.length ? " · còn " + names.length + " chưa gọi" : "") : "Chưa có tên nào";
    hub.disabled = names.length < 2 || spinning;
    draw();
  }
  ta.addEventListener("input", function () { G.names.set(ta.value); picked = []; renderHistory(); refresh(); });
  if (G.names.mountPicker) G.names.mountPicker(ta, function () { picked = []; renderHistory(); refresh(); });
  optRemove.addEventListener("change", refresh);
  $("#reset-picked").addEventListener("click", function () { picked = []; renderHistory(); refresh(); });

  function size() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    draw();
  }
  function draw() {
    var W = canvas.width, R = W / 2 - 6 * (W / 600), c = W / 2;
    ctx.clearRect(0, 0, W, W);
    var list = names.length ? G.names.labels(names) : ["", "", "", "", "", ""];
    var n = list.length, seg = Math.PI * 2 / n;
    // viền ngoài
    ctx.beginPath(); ctx.arc(c, c, R + 4 * (W / 600), 0, Math.PI * 2); ctx.fillStyle = "#0b1222"; ctx.fill();
    for (var i = 0; i < n; i++) {
      var a0 = angle + i * seg, col = COLORS[i % COLORS.length];
      if (n % COLORS.length === 1 && i === n - 1) col = COLORS[3]; // tránh 2 ô cạnh nhau trùng màu
      ctx.beginPath();
      if (n === 1) ctx.arc(c, c, R, 0, Math.PI * 2); // 1 tên: cả vòng một màu, không có vạch chia lẻ loi
      else { ctx.moveTo(c, c); ctx.arc(c, c, R, a0, a0 + seg); ctx.closePath(); }
      ctx.fillStyle = names.length ? col : (i % 2 ? "#18223d" : "#111a31"); ctx.fill();
      if (n > 1) { ctx.strokeStyle = "rgba(3,4,7,0.55)"; ctx.lineWidth = Math.max(1, W / 600); ctx.stroke(); }
      // chữ
      ctx.save(); ctx.translate(c, c); ctx.rotate(a0 + seg / 2);
      // đủ họ tên: thu nhỏ chữ cho vừa; ô đủ cao thì xuống 2 dòng; cùng lắm mới cắt "…"
      var fs = Math.max(9, Math.min(W / 22, seg * R * 0.55)), minFs = Math.max(8, W / 75);
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillStyle = names.length && DARK_TEXT[col] ? "#0b1020" : "#ffffff";
      var label = list[i], maxW = R * 0.66, setF = function (f) { ctx.font = "700 " + f + "px Inter, system-ui, sans-serif"; };
      setF(fs);
      while (ctx.measureText(label).width > maxW && fs > minFs) { fs -= 1; setF(fs); }
      var x0 = R - Math.max(8, fs * 0.6), room = (n === 1 ? R : seg * R * 0.8);
      if (ctx.measureText(label).width > maxW && room > fs * 2.3 && label.indexOf(" ") > 0) {
        var words = label.split(" "), l1 = "", l2 = "", half = label.length / 2;
        words.forEach(function (w) { if ((l1 + " " + w).trim().length <= half || !l1) l1 = (l1 + " " + w).trim(); else l2 = (l2 + " " + w).trim(); });
        [l1, l2].forEach(function (t, k) {
          while (ctx.measureText(t).width > maxW && t.length > 3) t = t.slice(0, -2) + "…";
          ctx.fillText(t, x0, (k ? 0.55 : -0.55) * fs);
        });
      } else {
        if (ctx.measureText(label).width > maxW) {
          while (ctx.measureText(label + "…").width > maxW && label.length > 3) label = label.slice(0, -1);
          label += "…";
        }
        ctx.fillText(label, x0, 0);
      }
      ctx.restore();
    }
    // ánh sáng
    var g = ctx.createRadialGradient(c * 0.7, c * 0.6, R * 0.1, c, c, R);
    g.addColorStop(0, "rgba(255,255,255,0.18)"); g.addColorStop(0.6, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    if (!names.length) { // vòng trống: một dòng hướng dẫn rõ ràng
      ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "600 " + Math.round(W / 30) + "px Inter, system-ui, sans-serif";
      ctx.fillText("Dán danh sách lớp", c, c - R * 0.55); ctx.fillText("vào ô bên trái", c, c - R * 0.55 + W / 24);
    }
  }

  /* kim chỉ ở bên phải (góc 0). Ô đang chỉ = ô chứa góc 0 sau khi quay */
  function indexAtPointer() {
    var n = names.length, seg = Math.PI * 2 / n;
    var a = ((-angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(a / seg) % n;
  }

  function spin() {
    if (spinning || names.length < 2) return;
    G.sfx.unlock();
    spinning = true; hub.disabled = true;
    var n = names.length, seg = Math.PI * 2 / n;
    var target = Math.floor(Math.random() * n); // chọn trước bằng ngẫu nhiên đều, rồi quay tới đúng ô đó
    var within = (0.15 + Math.random() * 0.7) * seg;
    var finalA = -(target * seg + within);
    var start = angle, turns = 6 + Math.floor(Math.random() * 3);
    var cur = ((start % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    var end = start - cur + finalA - turns * Math.PI * 2;
    if (end > start) end -= Math.PI * 2;
    var dur = 5200 + Math.random() * 1200, t0 = performance.now(), lastIdx = indexAtPointer();
    function ease(t) { return 1 - Math.pow(1 - t, 4); }
    function frame(now) {
      var t = Math.min(1, (now - t0) / dur);
      angle = start + (end - start) * ease(t);
      draw();
      var idx = indexAtPointer();
      if (idx !== lastIdx) { lastIdx = idx; G.sfx.tick(); }
      if (t < 1) requestAnimationFrame(frame);
      else done(names[target]);
    }
    requestAnimationFrame(frame);
  }
  function done(name) {
    spinning = false;
    picked.push(name); renderHistory();
    G.sfx.win(); celebrate(name, function () { refresh(); });
  }
  function renderHistory() {
    hist.innerHTML = picked.length ? picked.map(function (n, i) { return "<span>" + (i + 1) + ". " + H.esc(n) + "</span>"; }).join("") : '<span style="background:none;border:0;color:var(--faint);padding:0">Chưa gọi ai</span>';
  }

  /* ---------- popup chúc mừng + pháo giấy ---------- */
  function celebrate(name, onClose) {
    var root = document.fullscreenElement || document.body;
    var pop = document.createElement("div");
    pop.className = "winner-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-modal", "true");
    pop.innerHTML = '<div class="box"><div class="label">Mời bạn</div><div class="name">' + H.esc(G.names.split(name).ten) + "</div>" +
      (G.names.split(name).mssv ? '<div class="mssv">MSSV ' + H.esc(G.names.split(name).mssv) + "</div>" : "") + '<div class="btn-row"><button class="btn btn-gold" type="button" data-x="again">Quay tiếp</button><button class="btn btn-ghost" type="button" data-x="close">Đóng</button></div></div>';
    root.appendChild(pop);
    var stop = confetti(root);
    function close(again) { stop(); pop.remove(); document.removeEventListener("keydown", onKey); onClose(); if (again) setTimeout(spin, 150); else hub.focus(); }
    function onKey(e) { if (e.key === "Escape") close(false); }
    document.addEventListener("keydown", onKey);
    pop.addEventListener("click", function (e) {
      var x = e.target.getAttribute && e.target.getAttribute("data-x");
      if (x === "again") close(true); else if (x === "close" || e.target === pop) close(false);
    });
    pop.querySelector("[data-x=again]").focus();
  }
  function confetti(root) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return function () {};
    var cv = document.createElement("canvas"); cv.className = "confetti"; root.appendChild(cv);
    var c = cv.getContext("2d"), W = cv.width = innerWidth, Hh = cv.height = innerHeight, on = true;
    var cols = ["#D4FF24", "#1558C9", "#5b2bff", "#ffffff", "#f08c00"];
    var ps = Array.from({ length: 160 }, function () {
      return { x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: Hh * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 16 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, col: cols[Math.floor(Math.random() * cols.length)] };
    });
    var t0 = performance.now();
    (function f(now) {
      if (!on) return;
      c.clearRect(0, 0, W, Hh);
      ps.forEach(function (p) { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += 0.2;
        c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.col; c.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); c.restore(); });
      if (now - t0 < 4000) requestAnimationFrame(f); else cv.remove();
    })(t0);
    return function () { on = false; cv.remove(); };
  }

  hub.addEventListener("click", spin);
  document.addEventListener("keydown", function (e) {
    if ((e.key === " " || e.key === "Enter") && document.activeElement === document.body && !document.querySelector(".winner-pop")) { e.preventDefault(); spin(); }
  });
  $("#full").addEventListener("click", function () { G.toggleFull($("#stage")); });
  window.addEventListener("resize", size);
  document.addEventListener("fullscreenchange", function () { setTimeout(size, 50); });
  renderHistory(); size(); refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
