/* =========================================================
   HUONG ACADEMY – PREVIEW (chạy thử 1 mình, như Kahoot) · games/thu-live.html?bo=...
   Bên trái: màn chiếu. Bên phải: điện thoại đã vào sẵn phòng (không PIN, không QR, không gõ).
   Chạy hoàn toàn trên máy này: KHÔNG gọi máy chủ phòng game, KHÔNG ghi điểm / bảng xếp hạng.
   ========================================================= */
(function () {
  window.HA_FORCE_GV = true; // màn chiếu: luôn gửi mã giảng viên
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc;
  var root = $("#pv"), setId = H.param("bo") || "";
  var KEYS = ["A", "B", "C", "D"], READY = 3000;
  var set = null, sec = 20, P = null, tickT = null, revT = null, Mu = window.HA_LIVE_MUSIC;

  function fmt(n) { return Number(n || 0).toLocaleString("vi-VN"); }
  function lbl(k, tf) { return tf ? (k ? "SAI" : "ĐÚNG") : KEYS[k]; }
  function sfx(n) { try { if (G.sfx && G.sfx[n]) G.sfx[n](); } catch (e) {} }

  H.showLoading(root, "Đang tải bộ câu hỏi…");
  G.find(setId).then(function (s) {
    H.done(root);
    if (!G.isTeacher()) { root.innerHTML = '<div class="lv-wrap lv-host"><div class="lv-center"><div class="lv-title">PREVIEW</div><p class="lv-muted lv-H" style="font-size:1.3rem">Trang này dành cho máy giảng viên.</p><a class="lv-btn" href="index.html">BACK</a></div></div>'; return; }
    if (!s || !s.questions.length || s.questions.some(function (q) { return q.correct < 0; })) {
      root.innerHTML = '<div class="lv-wrap lv-host"><div class="lv-center"><div class="lv-title">KHÔNG TÌM THẤY BỘ CÂU HỎI</div><a class="lv-btn" href="index.html">BACK</a></div></div>'; return;
    }
    set = s; document.title = s.title + " · Preview · HUONG ACADEMY";
    sec = parseInt(H.store.get("quizSec", "20"), 10) || 20;
    start();
  }).catch(function () { H.showError(root, "Không tải được bộ câu hỏi. Kiểm tra mạng rồi thử lại.", function () { location.reload(); }); });

  function frame() {
    root.innerHTML =
      '<div class="pv-bar"><a class="lv-pill" href="index.html">← GAMES</a><span class="lv-pill l">PREVIEW · KHÔNG GHI ĐIỂM</span><span class="lv-sp"></span>' +
      '<button type="button" class="lv-pill" id="pv-restart">↺ RESTART</button><a class="lv-pill" href="live.html?bo=' + encodeURIComponent(set.id) + '">▶ LIVE</a>' + Mu.btn() + "</div>" +
      '<div class="pv-stage"><div class="pv-host-slot"><div class="lv-wrap lv-host pv-host" id="pv-host"></div></div>' +
      '<div class="pv-phone-slot"><div class="pv-phone"><div class="lv-wrap lv-phone pv-ph" id="pv-ph"></div></div></div></div>';
    $("#pv-restart").addEventListener("click", start);
    root.querySelector('[data-act="music"]').addEventListener("click", function () {
      var on = Mu.toggle(P && P.phase === "lobby" ? "lobby" : P && P.phase === "q" ? "q" : P && P.phase === "rev" ? "lobby" : "");
      this.setAttribute("aria-pressed", on); this.textContent = Mu.label();
    });
  }
  function home() { return "index.html"; } // về trang Games chính (JOIN GAME + các môn)
  function hostTop(right) { return '<div class="lv-top">' + (right || "") + "</div>"; }
  function phTop(left) { return '<div class="lv-ptop"><span>' + esc(left) + '</span><span class="l">' + fmt(P.score) + "</span></div>"; }

  /* ---------- bắt đầu: phòng chờ có sẵn 1 người chơi ---------- */
  function start() {
    clearTimeout(tickT); clearTimeout(revT);
    P = { qi: -1, score: 0, right: 0, streak: 0, phase: "lobby", pick: -1, gain: 0, t0: 0, ends: 0, ava: H.store.get("avatar", "") || "🦊", ten: H.store.get("ten", "") || "Bạn" };
    frame();
    $("#pv-host").innerHTML = hostTop('<span class="lv-pill">' + esc(set.title) + '</span><span class="lv-sp"></span><span class="lv-pill l">1 PLAYERS</span>') +
      '<div class="lv-banner"><div class="lv-bjoin"><small>PREVIEW</small><b>Chơi thử ở điện thoại bên phải</b></div><div class="lv-bpin"><small>GAME PIN</small><b class="lv-pin">000000</b></div></div>' +
      '<div class="lv-lobby"><div class="lv-title">' + esc(set.title) + '</div><div class="lv-kicker">' + set.questions.length + ' CÂU</div><div class="lv-names"><span>' + esc(P.ava + " " + P.ten) + "</span></div></div>" +
      '<div class="lv-foot"><button type="button" class="lv-btn" id="pv-go">LET’S GO ▶</button></div>';
    $("#pv-ph").innerHTML = phTop("HUONG ACADEMY") + '<div class="lv-center"><div class="lv-big">YOU’RE IN!</div><div class="lv-H lv-muted" style="font-size:1.1rem">' + esc(P.ava + " " + P.ten) + '</div><div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div><p class="lv-H" style="font-size:1rem">CHỜ GIẢNG VIÊN BẮT ĐẦU</p></div>';
    Mu.start("lobby");
    $("#pv-go").addEventListener("click", function () { Mu.stop(); Mu.fx("go"); next(); });
  }

  /* ---------- câu hỏi ---------- */
  function next() {
    clearTimeout(revT); Mu.stop();
    P.qi++; if (P.qi >= set.questions.length) { podium(); return; }
    var q = set.questions[P.qi], s = q.time || sec;
    P.phase = "ready"; P.pick = -1; P.gain = 0; P.t0 = Date.now() + READY; P.ends = P.t0 + s * 1000; P.sec = s;
    var tf = q.type === "tf";
    $("#pv-host").innerHTML = hostTop('<div class="lv-clock ready" id="pv-clock"><b>…</b></div><span class="lv-pill">CÂU ' + (P.qi + 1) + " / " + set.questions.length + '</span><span class="lv-sp"></span>') +
      '<div class="lv-q">' + H.rich(q.q) + '</div><div class="lv-bar" id="pv-bar"><i></i></div>' +
      '<div class="lv-qrow"><div class="lv-mid"><div class="lv-logo">HUONG<i>ACADEMY</i></div></div><div class="lv-cnt"><b id="pv-acount">0</b><small>ANSWERS</small></div></div>' +
      '<div class="lv-ans hide" id="pv-ans">' + q.options.map(function (o, k) {
        return '<div class="lv-t c' + k + '" data-k="' + k + '" role="button" tabindex="0"><span class="k">' + lbl(k, tf).charAt(0) + '</span><span class="tx">' + esc(o) + "</span></div>";
      }).join("") + '</div><div class="lv-foot"><button type="button" class="lv-btn ghost" id="pv-skip">SKIP ▶</button></div>';
    $("#pv-skip").addEventListener("click", reveal);
    $("#pv-ans").addEventListener("click", function (e) { var t = e.target.closest("[data-k]"); if (t) answer(Number(t.getAttribute("data-k"))); });
    phReady();
    tick();
  }
  function phReady() {
    $("#pv-ph").innerHTML = phTop("CÂU " + (P.qi + 1) + " / " + set.questions.length) + '<div class="lv-ready has-q"><small>GET READY</small><b id="pv-rd">3</b><div class="lv-pq">' + H.rich(set.questions[P.qi].q) + "</div></div>";
  }
  function phTiles() {
    var q = set.questions[P.qi], tf = q.type === "tf";
    $("#pv-ph").innerHTML = phTop("CÂU " + (P.qi + 1) + " / " + set.questions.length) + '<div class="lv-pbar" id="pv-pbar"><i></i></div>' +
      '<div class="lv-pq">' + H.rich(q.q) + "</div>" +
      '<div class="lv-pg big has-q' + (tf ? " tf" : " txt") + '" id="pv-pg">' + q.options.map(function (o, k) { return '<button type="button" class="c' + k + '" data-k="' + k + '">' + (tf ? lbl(k, tf) : "<i>" + lbl(k, tf) + "</i><span>" + esc(o) + "</span>") + "</button>"; }).join("") + "</div>";
    var pg = $("#pv-pg");
    function hit(e) { var b = e.target.closest("button[data-k]"); if (!b) return; e.preventDefault(); answer(Number(b.getAttribute("data-k"))); }
    pg.addEventListener("pointerdown", hit); pg.addEventListener("click", hit);
  }
  function tick() {
    clearTimeout(tickT);
    if (P.phase !== "ready" && P.phase !== "q") return;
    var now = Date.now(), clock = $("#pv-clock");
    if (P.phase === "ready") {
      var rd = $("#pv-rd"); if (rd) rd.textContent = Math.max(1, Math.ceil((P.t0 - now) / 1000));
      if (now >= P.t0) { P.phase = "q"; $("#pv-ans").classList.remove("hide"); if (clock) clock.classList.remove("ready"); phTiles(); Mu.start("q"); }
      else { tickT = setTimeout(tick, 100); return; }
    }
    var total = P.ends - P.t0, left = Math.max(0, P.ends - now), s = Math.ceil(left / 1000), f = (left / total).toFixed(3);
    if (clock) { clock.style.setProperty("--p", f); clock.querySelector("b").textContent = s; clock.classList.toggle("low", s <= 5); }
    Mu.setFast(s <= 5);
    var bar = $("#pv-bar i"); if (bar) bar.style.transform = "scaleX(" + f + ")";
    var pb = $("#pv-pbar i"); if (pb) pb.style.transform = "scaleX(" + f + ")";
    if (left <= 0) { reveal(); return; }
    tickT = setTimeout(tick, 100);
  }
  function answer(k) {
    if (P.phase !== "q" || P.pick >= 0) return;
    var q = set.questions[P.qi], now = Date.now();
    P.pick = k;
    if (k === q.correct) { P.gain = Math.round(1000 * (1 - Math.min(1, (now - P.t0) / (P.ends - P.t0)) / 2)); P.streak++; if (P.streak >= 3) P.gain += 100; P.score += P.gain; P.right++; }
    else { P.gain = 0; P.streak = 0; }
    if (navigator.vibrate) navigator.vibrate(30);
    H.$all("#pv-ans .lv-t", root).forEach(function (t) { var me = Number(t.getAttribute("data-k")) === k; t.classList.toggle("mine", me); t.classList.toggle("dim", !me); });
    var ac = $("#pv-acount"); if (ac) ac.textContent = "1";
    var tf = q.type === "tf";
    $("#pv-ph").innerHTML = phTop("CÂU " + (P.qi + 1) + " / " + set.questions.length) + '<div class="lv-sent c' + k + '"><b>' + lbl(k, tf) + '</b><div class="lv-big">ANSWER SENT!</div><div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div><p>Chờ cả lớp trả lời…</p></div>';
    // cả lớp (1 người) đã trả lời → tự hiện đáp án như phòng thật
    revT = setTimeout(reveal, 900);
  }

  /* ---------- đáp án + TOP ---------- */
  function reveal() {
    if (P.phase !== "q" && P.phase !== "ready") return;
    clearTimeout(tickT); clearTimeout(revT); P.phase = "rev"; Mu.stop(); Mu.fx("gong");
    var q = set.questions[P.qi], tf = q.type === "tf", last = P.qi + 1 >= set.questions.length, ok = P.pick === q.correct;
    sfx(ok ? "right" : "wrong");
    $("#pv-host").innerHTML = hostTop('<span class="lv-pill">CÂU ' + (P.qi + 1) + " / " + set.questions.length + '</span><span class="lv-sp"></span><span class="lv-pill l">ĐÁP ÁN: ' + (tf ? esc(q.options[q.correct]) : KEYS[q.correct]) + "</span>") +
      '<div class="lv-q lv-q-rev">' + H.rich(q.q) + "</div>" +
      '<div class="lv-res lv-res2"><div class="lv-dist"><div class="lv-ans lv-ans-rev">' + q.options.map(function (o, k) {
        var n = P.pick === k ? 1 : 0, good = k === q.correct;
        return '<div class="lv-t c' + k + (good ? " ok" : " dim") + '"><span class="k">' + lbl(k, tf).charAt(0) + '</span><span class="tx">' + esc(o) + '</span><span class="lv-n">' + (good ? "✓ " : "") + n + "</span></div>";
      }).join("") + "</div>" + '<div class="lv-ok-line">' + (ok ? 100 : 0) + "% CẢ LỚP TRẢ LỜI ĐÚNG</div>" + (q.explain ? '<div class="lv-explain">' + H.rich(q.explain) + "</div>" : "") + "</div>" +
      '<div class="lv-board"><h3>TOP 5 SAU CÂU ' + (P.qi + 1) + '</h3><div class="lv-li g1"><span class="r">1</span><span class="n">' + esc(P.ava + " " + P.ten) + "</span><span>" + fmt(P.score) + "</span></div></div></div>" +
      '<div class="lv-foot"><button type="button" class="lv-btn" id="pv-next">' + (last ? "PODIUM 🏆" : "NEXT ▶") + "</button></div>";
    $("#pv-next").addEventListener("click", next);
    var title = ok ? "CORRECT!" : P.pick < 0 ? "TIME’S UP!" : "INCORRECT";
    $("#pv-ph").innerHTML = phTop("CÂU " + (P.qi + 1) + " / " + set.questions.length) + '<div class="lv-center lv-fb ' + (ok ? "ok" : "bad") + '"><div class="lv-big">' + title + "</div>" +
      (ok ? '<div class="lv-gain">+' + fmt(P.gain) + "</div>" : '<div class="lv-H lv-muted" style="font-size:1.1rem">XEM ĐÁP ÁN TRÊN MÀN CHIẾU</div>') +
      (P.streak >= 2 ? '<div class="lv-streak">🔥 ' + P.streak + " CÂU ĐÚNG LIÊN TIẾP</div>" : "") + '<div class="lv-rank" style="margin-top:16px">BẠN ĐANG HẠNG 1 / 1</div></div>';
  }

  /* ---------- bục vinh danh ---------- */
  function podium() {
    P.phase = "end"; var n = set.questions.length;
    $("#pv-host").innerHTML = hostTop('<span class="lv-pill">' + esc(set.title) + '</span><span class="lv-sp"></span><a class="lv-pill lv-exit" href="' + home() + '">✕ THOÁT</a>') +
      '<div style="text-align:center"><div class="lv-kicker">KẾT QUẢ · 1 SINH VIÊN</div><div class="lv-title" style="color:var(--lime);margin:.1em 0 0">BỤC VINH DANH</div></div>' +
      '<div class="lv-pod"><div class="lv-pc lv-p2 on"><div class="nm">—</div><div class="lv-blk">2</div></div><div class="lv-pc lv-p1" id="pv-p1"><div class="nm">' + esc(P.ava + " " + P.ten) + '</div><div class="pt">' + fmt(P.score) + ' điểm</div><div class="lv-blk">1</div></div><div class="lv-pc lv-p3 on"><div class="nm">—</div><div class="lv-blk">3</div></div></div>' +
      '<div class="lv-foot"><button type="button" class="lv-btn ghost" id="pv-again">PLAY AGAIN</button><a class="lv-btn ghost" href="live.html?bo=' + encodeURIComponent(set.id) + '">▶ LIVE VỚI LỚP</a><a class="lv-btn lv-exit-btn" href="' + home() + '">✕ THOÁT</a></div>';
    $("#pv-again").addEventListener("click", start);
    Mu.fx("drum");
    setTimeout(function () { var p1 = $("#pv-p1"); if (p1) p1.classList.add("on"); Mu.fx("win"); try { G.confetti(true); } catch (e) {} }, 1200);
    $("#pv-ph").innerHTML = phTop("KẾT QUẢ") + '<div class="lv-center"><div class="lv-big">GAME OVER!</div><div class="lv-rank" style="font-size:2rem;color:var(--lime)">BẠN XẾP HẠNG 1 / 1</div>' +
      '<div class="lv-gain">' + fmt(P.score) + '</div><div class="lv-H" style="font-size:1.2rem">' + P.right + " / " + n + " CÂU ĐÚNG</div><p class=\"lv-muted\">Preview: không ghi điểm.</p></div>";
  }

  document.addEventListener("keydown", function (e) {
    if (/input|select|textarea/i.test(e.target.tagName)) return;
    if (e.key === "Enter" || e.key === "ArrowRight") { var b = $("#pv-next") || $("#pv-go"); if (b) { e.preventDefault(); b.click(); } }
  });
})();
