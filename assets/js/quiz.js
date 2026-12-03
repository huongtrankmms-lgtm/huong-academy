/* =========================================================
   HUONG ACADEMY – Màn chơi trắc nghiệm (games/play.html?bo=...)
   2 kiểu câu: 4 đáp án (chọn 1) · Đúng/Sai
   2 chế độ: Luyện tập (không giới hạn giờ, có giải thích)
             Thử thách bấm giờ (mỗi câu có giờ, trả lời nhanh nhiều điểm)
   Điểm ở đây chỉ để vui trên lớp (lưu kỷ lục trên máy này).
   XP/bảng xếp hạng dùng Supabase sẽ nối vào sau (Đợt 2b).
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc, I = H.icons;
  var stage = $("#stage"), setId = H.param("bo") || "";
  var DEFAULT_TIME = 20;
  var S0sec = 0; // số giây giảng viên chọn cho lượt chơi này (0 = theo Sheet)
  var S = null; // trạng thái lượt chơi

  function render(html) { stage.innerHTML = html; }
  function toolsHTML() {
    return '<div class="q-tools">' +
      '<button class="icon-btn" type="button" data-act="sfx" aria-label="Bật/tắt âm thanh đúng sai" title="Âm thanh đúng/sai">' + (G.sfx.isOn() ? "🔔" : "🔕") + '</button>' +
      '<button class="icon-btn" type="button" data-act="full" aria-label="Toàn màn hình" title="Chiếu toàn màn hình">' + I.expand + "</button></div>";
  }

  /* ---------- tải bộ câu hỏi ---------- */
  H.showLoading(stage, "Đang tải bộ câu hỏi…");
  G.find(setId).then(function (set) {
    H.done(stage);
    if (!set) {
      render('<div class="g-center"><h2>Không tìm thấy bộ câu hỏi</h2><p class="lead">Bộ này có thể đã đổi tên hoặc đang ẩn.</p><a class="btn btn-gold" href="index.html">Về danh sách trò chơi</a></div>');
      return;
    }
    document.title = set.title + " · Games · HUONG ACADEMY";
    var crumb = $("#crumb-title"); if (crumb) crumb.textContent = set.title;
    intro(set);
  }).catch(function () {
    H.showError(stage, "Không tải được bộ câu hỏi. Kiểm tra mạng rồi thử lại.", function () { location.reload(); });
  });

  /* ---------- màn mở đầu ---------- */
  function intro(set) {
    var n = set.questions.length, tf = set.questions.filter(function (q) { return q.type === "tf"; }).length;
    var kind = tf === n ? "Đúng/Sai" : tf ? "4 đáp án + Đúng/Sai" : "4 đáp án";
    var best = Number(H.store.get("best." + set.id, "0"));
    render(
      '<div class="q-top"><span class="q-count">' + esc(kind) + " · " + n + " câu</span>" + toolsHTML() + "</div>" +
      '<div class="g-center"><span class="eyebrow">Game Zone</span><h1>' + esc(set.title) + "</h1>" +
      (best ? '<p class="muted">Kỷ lục trên máy này: <b class="q-score">' + best.toLocaleString("vi-VN") + "</b> điểm</p>" : "") +
      '<div class="mode-pick">' +
        '<button class="card" type="button" data-mode="practice"><div class="card-icon">📘</div><h3>Luyện tập</h3><p>Mỗi câu có đồng hồ đếm ngược. Đúng được 100 điểm, xem đáp án và giải thích.</p></button>' +
        '<button class="card" type="button" data-mode="timed"><div class="card-icon">⏱</div><h3>Thử thách bấm giờ</h3><p>Mỗi câu có giờ. Trả lời đúng và càng nhanh càng nhiều điểm.</p></button>' +
      "</div>" +
      secPickHTML() +
      '<div class="opt-row"><label class="switch"><input type="checkbox" id="opt-shuffle" checked> Trộn thứ tự câu</label>' +
      '<label class="switch"><input type="checkbox" id="opt-shuffle-ans"> Trộn đáp án</label></div></div>'
    );
    stage.querySelectorAll("[data-mode]").forEach(function (b) {
      b.addEventListener("click", function () {
        G.sfx.unlock();
        S0sec = secOverride();
        start(set, b.getAttribute("data-mode"), $("#opt-shuffle").checked, $("#opt-shuffle-ans").checked);
      });
    });
  }

  /* Giảng viên chọn số giây mỗi câu (chiếu lên lớp). "Theo Sheet" = cột giay của từng câu, trống thì 20 giây. */
  function secPickHTML() {
    if (!G.isTeacher || !G.isTeacher()) return "";
    var cur = H.store.get("quizSec", "0");
    var opts = [["0", "Theo Sheet (cột giay, trống = " + DEFAULT_TIME + " giây)"], ["10", "10 giây"], ["15", "15 giây"], ["20", "20 giây"], ["30", "30 giây"], ["45", "45 giây"], ["60", "60 giây"], ["90", "90 giây"]];
    return '<div class="opt-row"><label class="switch" for="opt-sec">⏱ Giây mỗi câu:</label> <select id="opt-sec" class="input" style="width:auto">' +
      opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></div>";
  }
  function secOverride() {
    var el = $("#opt-sec"); if (!el) return 0;
    H.store.set("quizSec", el.value); return Number(el.value) || 0;
  }

  function prepare(q, shuffleAns) {
    var idx = q.options.map(function (_, i) { return i; });
    if (shuffleAns && q.type === "mcq") idx = G.shuffle(idx);
    return { src: q, map: idx, type: q.type, q: q.q, image: q.image, explain: q.explain, time: S0sec || q.time || DEFAULT_TIME,
      options: idx.map(function (i) { return q.options[i]; }), correct: q.correct >= 0 ? idx.indexOf(q.correct) : -1 };
  }

  function start(set, mode, shuffleQ, shuffleAns, onlyThese) {
    var qs = onlyThese || set.questions;
    if (shuffleQ) qs = G.shuffle(qs);
    S = { set: set, mode: mode, list: qs.map(function (q) { return prepare(q, shuffleAns); }), i: 0, score: 0, right: 0, streak: 0, wrong: [], timer: null, opts: [shuffleQ, shuffleAns] };
    if (mode === "timed") countdown(3); else G.sfx.start(), show();
  }

  function countdown(n) {
    render('<div class="g-center"><div class="countdown-big" aria-live="assertive">' + (n || "BẮT ĐẦU!") + "</div></div>");
    if (n) { G.sfx.tick(); setTimeout(function () { countdown(n - 1); }, 800); }
    else { G.sfx.start(); setTimeout(show, 650); }
  }

  /* ---------- một câu hỏi ---------- */
  function show() {
    var q = S.list[S.i], n = S.list.length;
    var keys = q.type === "tf" ? ["Đ", "S"] : ["A", "B", "C", "D"];
    render(
      '<div class="q-progress"><i style="width:' + (S.i / n * 100) + '%"></i></div>' +
      '<div class="q-top"><span class="q-count">Câu ' + (S.i + 1) + " / " + n + "</span>" +
      '<span class="q-score q-clock" id="q-clock" aria-live="off" title="Thời gian còn lại">⏱ ' + q.time + "s</span>" +
      '<span class="q-score" id="q-pts">' + S.score.toLocaleString("vi-VN") + " điểm</span>" + toolsHTML() + "</div>" +
      '<div class="q-bar" id="q-bar"><i></i></div>' +
      '<h2 class="q-text">' + H.rich(q.q) + "</h2>" +
      (q.image ? '<img class="q-img" src="' + esc(imgUrl(q.image)) + '" alt="Hình minh họa câu hỏi" loading="eager" referrerpolicy="no-referrer">' : "") +
      '<div class="answers' + (q.type === "tf" ? " tf" : "") + '" role="group" aria-label="Các đáp án">' +
      q.options.map(function (o, k) {
        return '<button class="ans ans-' + k + '" type="button" data-k="' + k + '"><span class="key">' + keys[k] + "</span><span>" + esc(o) + '</span><span class="mark" aria-hidden="true"></span></button>';
      }).join("") + "</div>" +
      '<div id="fb" aria-live="polite"></div>'
    );
    stage.querySelectorAll(".ans").forEach(function (b) {
      b.addEventListener("click", function () { answer(Number(b.getAttribute("data-k"))); });
    });
    // điện thoại: câu mới luôn nằm trọn trong màn hình (không bị khuất sau khi bấm "Câu tiếp" ở cuối trang)
    var top = stage.getBoundingClientRect().top, head = document.getElementById("site-header");
    var hh = head ? head.getBoundingClientRect().height : 0;
    if (top < hh || top > window.innerHeight * 0.5) window.scrollTo(0, Math.max(0, window.pageYOffset + top - hh - 8));
    S.t0 = performance.now(); S.locked = false;
    runClock(q); // cả 2 chế độ đều có đồng hồ đếm ngược
    var first = stage.querySelector(".ans"); if (first && !matchMedia("(hover: none)").matches) first.focus({ preventScroll: true });
  }

  function imgUrl(u) {
    var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/.exec(u);
    return m ? "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1200" : u;
  }

  function runClock(q) {
    var bar = $("#q-bar i"), clock = $("#q-clock"), total = q.time * 1000, lastSec = q.time;
    G.sfx.clock(); // kêu ngay từ giây đầu tiên cho gay cấn
    function frame() {
      if (S.locked) return;
      var left = Math.max(0, total - (performance.now() - S.t0)), sec = Math.ceil(left / 1000);
      if (bar) bar.style.transform = "scaleX(" + (left / total) + ")";
      if (sec !== lastSec) {
        lastSec = sec; if (clock) clock.textContent = "⏱ " + sec + "s";
        if (sec <= 5 && sec > 0) { G.sfx.urgent(); $("#q-bar").classList.add("low"); if (clock) clock.classList.add("low"); }
        else if (sec > 5) G.sfx.clock();
      }
      if (left <= 0) { answer(-1); return; }
      S.timer = requestAnimationFrame(frame);
    }
    S.timer = requestAnimationFrame(frame);
  }

  function answer(k) {
    if (S.locked) return;
    S.locked = true; cancelAnimationFrame(S.timer);
    var q = S.list[S.i];
    var usedMs = performance.now() - S.t0; // tính giờ ngay lúc bấm, không tính thời gian chờ máy chủ
    if (q.correct < 0 && q.src.qid) {
      // đáp án nằm trên máy chủ: hỏi rồi mới hiện đúng/sai
      var box0 = stage.querySelector(".answers"); box0.classList.add("locked");
      box0.querySelectorAll(".ans").forEach(function (b, j) { b.disabled = true; if (j === k) b.classList.add("is-picked"); });
      var fb0 = $("#fb"); fb0.innerHTML = '<div class="feedback"><div class="fb-text"><b>Đang chấm…</b></div></div>';
      var cur = S;
      G.check(q.src.qid, k >= 0 ? q.map[k] : -1).then(function (d) {
        if (cur !== S) return;
        q.src.correct = d.correct; q.correct = q.map.indexOf(d.correct);
        if (d.explain) { q.src.explain = d.explain; q.explain = d.explain; }
        reveal(q, k, usedMs);
      }).catch(function (e) {
        if (cur !== S) return;
        fb0.innerHTML = '<div class="feedback bad"><div class="fb-text"><b>Chưa chấm được câu này</b>' + esc(e && e.gate ? e.message : "Mạng chậm hoặc mất kết nối.") +
          '</div><button class="btn btn-gold" type="button" id="retry">Thử lại</button></div>';
        $("#retry").addEventListener("click", function () { S.locked = false; S.t0 = performance.now() - usedMs; answer(k); });
      });
      return;
    }
    reveal(q, k, usedMs);
  }

  function reveal(q, k, usedMs) {
    var ok = k === q.correct, gain = 0;
    var box = stage.querySelector(".answers"); box.classList.add("locked");
    box.querySelectorAll(".ans").forEach(function (b, j) {
      b.disabled = true;
      if (j === q.correct) { b.classList.add("is-right"); b.querySelector(".mark").textContent = "✓"; }
      if (j === k) { b.classList.add("is-picked"); if (!ok) { b.classList.add("is-wrong"); b.querySelector(".mark").textContent = "✗"; } }
    });
    if (ok) {
      S.right++; S.streak++;
      if (S.mode === "timed") {
        var used = usedMs / (q.time * 1000);
        gain = Math.round(500 + 500 * Math.max(0, 1 - used)) + (S.streak >= 3 ? 100 : 0);
      } else gain = 100;
      S.score += gain; G.sfx.right();
      var pts = $("#q-pts"); if (pts) pts.textContent = S.score.toLocaleString("vi-VN") + " điểm";
    } else { S.streak = 0; S.wrong.push(q.src); G.sfx.wrong(); }
    var last = S.i >= S.list.length - 1;
    var title = ok ? "Chính xác!" + (S.streak >= 3 ? " 🔥 " + S.streak + " câu liền" : "") : k < 0 ? "Hết giờ!" : "Chưa đúng";
    var fb = $("#fb");
    fb.innerHTML = '<div class="feedback ' + (ok ? "ok" : "bad") + '"><div class="fb-text"><b>' + title + (gain ? ' <span class="gain">+' + gain + "</span>" : "") + "</b>" +
      (!ok ? "Đáp án đúng: <strong>" + esc(q.options[q.correct]) + "</strong>" : "") +
      (q.explain ? '<div class="muted" style="margin-top:4px">' + H.rich(q.explain) + "</div>" : "") +
      '</div><button class="btn btn-gold" type="button" id="next">' + (last ? "Xem kết quả" : "Câu tiếp") + " " + I.arrow + "</button></div>";
    var nb = $("#next"); nb.focus({ preventScroll: true });
    nb.addEventListener("click", function () { if (last) finish(); else { S.i++; show(); } });
    if (window.innerWidth < 640) fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ---------- kết quả ---------- */
  function finish() {
    var n = S.list.length, pct = S.right / n, key = "best." + S.set.id;
    var best = Number(H.store.get(key, "0")), record = S.mode === "timed" && S.score > best;
    if (record) H.store.set(key, String(S.score));
    var stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    var msg = pct === 1 ? "Tuyệt đối! Không sai câu nào." : pct >= 0.7 ? "Rất tốt! Ôn lại vài câu sai là hoàn hảo." : pct >= 0.4 ? "Khá ổn. Chơi lại các câu sai để nhớ lâu hơn." : "Cố lên! Xem lại bài học rồi chơi lại nhé.";
    G.sfx.win();
    render(
      '<div class="q-top"><span class="q-count">Kết quả</span>' + toolsHTML() + "</div>" +
      '<div class="g-center"><div class="stars" aria-label="' + stars + ' sao">' + "★★★".slice(0, stars) + '<span style="opacity:.25">' + "★★★".slice(stars) + "</span></div>" +
      '<div class="big-score">' + S.right + "/" + n + "</div>" +
      '<p class="lead" style="margin-top:12px">' + msg + "</p>" +
      '<p class="q-score">' + S.score.toLocaleString("vi-VN") + " điểm" + (record ? " · KỶ LỤC MỚI 🏆" : "") + "</p>" +
      '<div class="btn-row" style="justify-content:center;margin-top:18px">' +
        '<button class="btn btn-gold" type="button" id="again">' + I.reset + " Chơi lại</button>" +
        (S.wrong.length ? '<button class="btn btn-blue" type="button" id="again-wrong">Chơi lại ' + S.wrong.length + " câu sai</button>" : "") +
        '<a class="btn btn-ghost" href="index.html">Trò chơi khác</a></div>' +
      (S.wrong.length ? '<div class="review"><h3>Ôn lại câu sai</h3>' + S.wrong.map(function (q) {
        return '<div class="item">' + H.rich(q.q) + "<br>→ <b>" + esc(q.options[q.correct]) + "</b>" + (q.explain ? '<div class="muted">' + H.rich(q.explain) + "</div>" : "") + "</div>";
      }).join("") + "</div>" : "") + "</div>"
    );
    $("#again").addEventListener("click", function () { start(S.set, S.mode, S.opts[0], S.opts[1]); });
    var aw = $("#again-wrong");
    if (aw) aw.addEventListener("click", function () { start(S.set, S.mode, S.opts[0], S.opts[1], S.wrong.slice()); });
  }

  /* ---------- nút chung + bàn phím ---------- */
  stage.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b) return;
    if (b.getAttribute("data-act") === "full") G.toggleFull(stage);
    if (b.getAttribute("data-act") === "sfx") { G.sfx.set(!G.sfx.isOn()); b.textContent = G.sfx.isOn() ? "🔔" : "🔕"; }
  });
  document.addEventListener("keydown", function (e) {
    if (!S || e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target.tagName)) return;
    var q = S.list[S.i];
    if (!S.locked && q) {
      var k = "1234".indexOf(e.key);
      if (k < 0) k = "abcd".indexOf(e.key.toLowerCase());
      if (q.type === "tf") { if (/^[đd]$/i.test(e.key)) k = 0; else if (/^s$/i.test(e.key)) k = 1; }
      if (k >= 0 && k < q.options.length) { e.preventDefault(); answer(k); }
    } else if (e.key === "Enter" && $("#next") && document.activeElement !== $("#next")) { $("#next").click(); }
  });
})();
