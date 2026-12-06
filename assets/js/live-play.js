/* =========================================================
   HUONG ACADEMY – PHÒNG GAME CẢ LỚP · điện thoại sinh viên (games/vao.html?pin=...)
   Nhập mã phòng + tên + MSSV → chờ → mỗi câu chỉ có 4 ô màu to (A B C D) hoặc ĐÚNG / SAI.
   Câu hỏi đọc trên màn chiếu. Máy chủ chấm + tính giờ; điện thoại chỉ gửi ô đã bấm.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, $ = H.$, esc = H.esc;
  var root = $("#lv"), KEYS = ["A", "B", "C", "D"];
  var me = null;   // { pin, u, ten }
  var S = null, shown = "", pollT = null, barT = null, fails = 0, sending = false, picked = -1, localEnds = 0, localT0 = 0;

  // tries = số lần ĐÃ dùng (sheet.js thử lại tới lần thứ 3): 0 = được thử lại 3 lần, 3 = không thử lại
  function gate(op, o, tries) {
    var extra = Object.keys(o).map(function (k) { return "&" + k + "=" + encodeURIComponent(o[k]); }).join("") + "&t=" + Date.now();
    return window.HA_SHEET.fetchGate(op, extra, tries == null ? 3 : tries, { timeout: 12000 });
  }
  var AVA = ["🦊", "🐼", "🐯", "🐸", "🐵", "🐧", "🐙", "🦄", "🐷", "🐰", "🦖", "🐳", "🐨", "🦁", "🐶", "🐱"];
  function guestId() {
    var g = H.store.get("lvGuest", "");
    if (!g) { g = "KHACH"; for (var i = 0; i < 8; i++) g += "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".charAt(Math.floor(Math.random() * 32)); H.store.set("lvGuest", g); }
    return g;
  }
  function fmt(n) { return Number(n || 0).toLocaleString("vi-VN"); }
  function render(html) { root.innerHTML = html; }
  function top(right) { return '<div class="lv-ptop"><span>' + esc(right || "HUONG ACADEMY") + "</span>" + (S && S.qi >= 0 ? '<span class="l">' + fmt(S.score) + "</span>" : "") + "</div>"; }
  function net(on) {
    var n = $("#lv-net");
    if (on && !n) { n = document.createElement("div"); n.id = "lv-net"; n.className = "lv-net"; n.textContent = "Mạng yếu… đang thử lại"; document.body.appendChild(n); }
    if (!on && n) n.remove();
  }

  /* ---------- 1) vào phòng ---------- */
  function joinForm(err, fresh) {
    var saved = null; try { saved = JSON.parse(sessionStorage.getItem("ha.lvMe") || "null"); } catch (e) {}
    // phòng cũ đã đóng: không điền sẵn PIN cũ (bỏ luôn ?pin= cũ trên đường link)
    if (fresh) { try { history.replaceState(null, "", location.pathname); } catch (e) {} }
    var pin = fresh ? "" : (H.param("pin") || (saved && saved.pin) || "").replace(/\D/g, "").slice(0, 6);
    shown = "join";
    var ava = H.store.get("avatar", "") || AVA[Math.floor(Math.random() * AVA.length)];
    render(top() + '<div class="lv-title" style="text-align:center;font-size:2rem;margin:26px 0 0">JOIN GAME</div>' + (err && fresh ? '<p class="lv-err" style="margin:10px 0 0;font-size:1.15rem">' + esc(err) + "</p>" : "") +
      '<form class="lv-form" id="lv-form" autocomplete="off">' +
      '<label for="f-pin">GAME PIN (6 SỐ TRÊN MÀN CHIẾU)</label><input id="f-pin" class="pin" inputmode="numeric" maxlength="7" placeholder="000000" value="' + esc(pin) + '">' +
      '<label for="f-ten">TÊN CỦA BẠN</label><input id="f-ten" maxlength="40" autocomplete="name" placeholder="VD: Nguyễn Thị Lan" value="' + esc(H.store.get("ten", "")) + '">' +
      '<label>CHỌN AVATAR</label><div class="lv-ava" id="f-ava" role="radiogroup" aria-label="Chọn avatar">' + AVA.map(function (x) { return '<button type="button" role="radio" aria-checked="' + (x === ava) + '" data-a="' + x + '">' + x + "</button>"; }).join("") + "</div>" +
      '<div id="f-mssv-box" hidden><label for="f-mssv">MSSV</label><input id="f-mssv" maxlength="15" inputmode="numeric" autocapitalize="off" spellcheck="false" placeholder="VD: 22158001" value="' + esc(H.store.get("mssv", "")) + '"></div>' +
      '<button class="lv-btn" type="submit" id="f-go">ENTER ▶</button><p class="lv-err" id="f-err" role="alert">' + esc(fresh ? "" : err || "") + "</p></form>");
    var f = $("#lv-form");
    $("#f-ava").addEventListener("click", function (e) {
      var bt = e.target.closest("[data-a]"); if (!bt) return; ava = bt.getAttribute("data-a");
      H.$all("[data-a]", this).forEach(function (x) { x.setAttribute("aria-checked", x === bt); });
    });
    (pin.length === 6 ? (H.store.get("ten", "") ? $("#f-go") : $("#f-ten")) : $("#f-pin")).focus();
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = $("#f-pin").value.replace(/\D/g, ""), ten = $("#f-ten").value.replace(/\s+/g, " ").trim(), mssv = $("#f-mssv").value.replace(/\s+/g, "").toUpperCase(), askId = !$("#f-mssv-box").hidden;
      var er = $("#f-err");
      if (p.length !== 6) { er.textContent = "Mã phòng gồm 6 số trên màn chiếu."; $("#f-pin").focus(); return; }
      if (ten.length < 2) { er.textContent = "Bạn nhập tên nhé."; $("#f-ten").focus(); return; }
      // không bắt nhập MSSV: dùng MSSV máy đã lưu (điểm danh / nộp bài), nếu chưa có thì mã khách riêng của máy
      if (askId) { if (mssv.replace(/[^A-Z0-9]/g, "").length < 5) { er.textContent = "Bạn nhập MSSV (ít nhất 5 ký tự)."; $("#f-mssv").focus(); return; } H.store.set("mssv", mssv); }
      else mssv = H.store.get("mssv", "") || guestId();
      H.store.set("ten", ten); H.store.set("avatar", ava);
      var b = $("#f-go"); b.disabled = true; b.textContent = "• • •"; er.textContent = "";
      gate("lvjoin", { pin: p, ten: ava + " " + ten, mssv: mssv }, 1).then(function (d) {
        if (!d.ok) throw new Error(d.error || "Chưa vào được");
        me = { pin: p, u: d.u, ten: d.ten };
        try { sessionStorage.setItem("ha.lvMe", JSON.stringify(me)); } catch (x) {}
        S = null; waitLobby(d.title); poll(0);
      }).catch(function (e2) {
        b.disabled = false; b.textContent = "ENTER ▶"; er.textContent = e2.message || "Mạng chậm, bạn thử lại.";
        if (/danh sách lớp|MSSV/i.test(e2.message || "")) { $("#f-mssv-box").hidden = false; $("#f-mssv").focus(); }
      });
    });
  }

  /* ---------- hỏi máy chủ ---------- */
  function poll(ms) {
    clearTimeout(pollT);
    pollT = setTimeout(function () {
      if (!me) return;
      gate("lvme", { pin: me.pin, u: me.u }, 0).then(function (d) {
        fails = 0; net(false);
        if (!d.ok) { if (d.gone) { forget(); joinForm(d.error, true); if (navigator.vibrate) navigator.vibrate(120); return; } throw new Error(d.error); }
        apply(d);
      }).catch(function (e) {
        fails++; if (fails >= 2) net(true);
        if (e && e.gate && /Không có phòng|đã đóng|đã kết thúc|chưa vào phòng/i.test(e.message)) { forget(); joinForm(e.message, true); if (navigator.vibrate) navigator.vibrate(120); return; }
        poll(Math.min(6000, 1500 + fails * 800));
      });
    }, ms == null ? 1600 + Math.random() * 600 : ms);
  }
  function wake() { if (!document.hidden && me && shown !== "end") poll(0); }
  document.addEventListener("visibilitychange", wake); window.addEventListener("focus", wake); window.addEventListener("pageshow", wake);
  function forget() { me = null; try { sessionStorage.removeItem("ha.lvMe"); } catch (x) {} }
  var lastR = null;
  function apply(d) {
    S = d;
    // giảng viên vừa bấm REPLAY / RESTART: làm lại câu (hoặc về phòng chờ)
    if (d.r != null) { if (lastR != null && d.r !== lastR) { shown = ""; picked = -1; sending = false; clearTimeout(barT); } lastR = d.r; }
    if (d.st === "lobby") { if (shown !== "lobby") waitLobby(d.title); poll(1400 + Math.random() * 600); return; }
    if (d.st === "q") {
      if (shown !== "q" + d.qi && shown !== "sent" + d.qi) {
        localT0 = Date.now() + (d.wait || 0); localEnds = localT0 + (d.left || 0) - (d.wait || 0);
        if (d.done) sent(d.qi); else pad(d);
      }
      // sắp mở câu: hỏi lại đúng lúc mở; đã bấm rồi thì hỏi thưa hơn (cả lớp đỡ dồn máy chủ)
      if (d.wait > 0) poll(Math.min(d.wait + 150, 3200));
      else if (d.done || shown === "sent" + d.qi) poll(Math.max(2000, Math.min(3000, localEnds - Date.now() + 400)) + Math.random() * 500);
      else poll();
      return;
    }
    if (d.st === "rev" && shown !== "rev" + d.qi) result(d);
    if (d.st === "end") { final(d); return; }
    poll();
  }

  /* ---------- 2) chờ ---------- */
  function waitLobby(title) {
    shown = "lobby";
    render(top(me.ten) + '<div class="lv-center"><div class="lv-big">YOU’RE IN!</div>' +
      (title ? '<div class="lv-H lv-muted" style="font-size:1.2rem">' + esc(title) + "</div>" : "") +
      (me && me.pin ? '<div class="lv-H lv-muted" style="font-size:1rem;letter-spacing:.12em">GAME PIN ' + esc(me.pin) + "</div>" : "") +
      '<div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div><p class="lv-H" style="font-size:1.1rem">NHÌN LÊN MÀN CHIẾU<br>CHỜ GIẢNG VIÊN BẮT ĐẦU</p></div>');
  }

  /* ---------- 3) bấm đáp án (kiểu game show: chuẩn bị → 4 ô to kín màn hình → bấm là đổi màn ngay) ---------- */
  var curD = null;
  function lbl(k, tf) { return tf ? (k ? "SAI" : "ĐÚNG") : KEYS[k]; }
  function pad(d) {
    curD = d; picked = -1;
    if (Date.now() < localT0) { readyScreen(d); } else tiles(d);
    bar();
  }
  function readyScreen(d) {
    shown = "q" + d.qi; root.setAttribute("data-mode", "ready");
    render(top("CÂU " + (d.qi + 1) + " / " + d.n) + '<div class="lv-ready' + (d.q ? " has-q" : "") + '"><small>GET READY</small><b id="lv-rd">' + Math.max(1, Math.ceil((localT0 - Date.now()) / 1000)) + "</b>" +
      (d.q ? '<div class="lv-pq">' + H.rich(d.q) + "</div>" : "<p>ĐỌC CÂU HỎI TRÊN MÀN CHIẾU</p>") + "</div>");
  }
  function tiles(d) {
    shown = "q" + d.qi; root.setAttribute("data-mode", "tiles");
    var n = d.tf ? 2 : Math.max(2, d.nopt || 4);
    var txt = !d.tf && d.opts && d.opts.length >= n; // máy chủ gửi kèm chữ đáp án (không có đáp án đúng)
    render(top("CÂU " + (d.qi + 1) + " / " + d.n) + '<div class="lv-pbar" id="lv-pbar"><i></i></div>' +
      (d.q ? '<div class="lv-pq">' + H.rich(d.q) + "</div>" : "") +
      '<div class="lv-pg big' + (d.tf ? " tf" : "") + (txt ? " txt" : "") + (d.q ? " has-q" : "") + '" id="lv-pg">' + Array.apply(null, { length: n }).map(function (_, k) {
        return '<button type="button" class="c' + k + '" data-k="' + k + '" aria-label="Đáp án ' + lbl(k, d.tf) + (txt ? ": " + esc(d.opts[k]) : "") + '">' +
          (txt ? '<i>' + lbl(k, d.tf) + "</i><span>" + esc(d.opts[k]) + "</span>" : lbl(k, d.tf)) + "</button>";
      }).join("") + "</div>");
    var pg = $("#lv-pg");
    function hit(e) { var b = e.target.closest("button[data-k]"); if (!b) return; e.preventDefault(); send(d.qi, Number(b.getAttribute("data-k"))); }
    pg.addEventListener("pointerdown", hit); pg.addEventListener("click", hit);
    if (navigator.vibrate) navigator.vibrate(40);
  }
  function bar() {
    clearTimeout(barT);
    if (!S || !curD || shown !== "q" + curD.qi) return;
    var now = Date.now();
    if (root.getAttribute("data-mode") === "ready") {
      if (now >= localT0) tiles(curD);
      else { var rd = $("#lv-rd"); if (rd) rd.textContent = Math.max(1, Math.ceil((localT0 - now) / 1000)); barT = setTimeout(bar, 150); return; }
    }
    var el = $("#lv-pbar i"); if (!el) return;
    var total = Math.max(1, (S.sec || 20) * 1000), left = Math.max(0, localEnds - now);
    el.style.transform = "scaleX(" + (left / total).toFixed(3) + ")";
    if (left <= 0) return;
    barT = setTimeout(bar, 150);
  }
  function send(qi, k) {
    if (sending || picked >= 0) return;
    sending = true; picked = k;
    var b = $('#lv-pg button[data-k="' + k + '"]'); if (b) b.classList.add("picked");
    if (navigator.vibrate) navigator.vibrate(30);
    setTimeout(function () { if (picked === k) sent(qi); }, 120); // đổi màn ngay, không chờ máy chủ
    gate("lvans", { pin: me.pin, u: me.u, qi: qi, a: k }, 0).then(function (d) {
      sending = false;
      if (!d.ok) { if (d.late) { sent(qi, "TIME’S UP!"); return; } throw new Error(d.error); }
    }).catch(function (e) {
      sending = false; picked = -1;
      if (curD && curD.qi === qi && S && S.st === "q") { tiles(curD); bar(); var pb = $("#lv-pbar"); if (pb) pb.insertAdjacentHTML("afterend", '<div class="lv-hint" style="color:#ffb38f">CHƯA GỬI ĐƯỢC. BẠN BẤM LẠI!</div>'); }
      void e;
    });
  }
  function sent(qi, msg) {
    shown = "sent" + qi; clearTimeout(barT); root.setAttribute("data-mode", "");
    var tf = S && S.tf, c = picked >= 0 && !msg ? " c" + picked : "";
    render(top("CÂU " + (qi + 1) + " / " + (S ? S.n : "")) + '<div class="lv-sent' + c + '">' +
      (c ? "<b>" + lbl(picked, tf) + "</b>" : "") + '<div class="lv-big">' + (msg || "ANSWER SENT!") + "</div>" +
      '<div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div><p>Chờ cả lớp trả lời…</p></div>');
  }


  /* ---------- 4) kết quả câu ---------- */
  function result(d) {
    shown = "rev" + d.qi; clearTimeout(barT);
    var r = d.res || { ok: false, k: -1, gain: 0 };
    var title = r.ok ? "CORRECT!" : r.k < 0 ? "TIME’S UP!" : "INCORRECT";
    render(top("CÂU " + (d.qi + 1) + " / " + d.n) + '<div class="lv-center lv-fb ' + (r.ok ? "ok" : "bad") + '">' +
      '<div style="font-size:4.4rem;line-height:1">' + (r.ok ? "✓" : "✗") + '</div><div class="lv-big">' + title + "</div>" +
      (r.ok ? '<div class="lv-gain">+' + fmt(r.gain) + "</div>" : '<div class="lv-H lv-muted" style="font-size:1.1rem">XEM ĐÁP ÁN TRÊN MÀN CHIẾU</div>') +
      (r.ok && d.streak >= 2 ? '<div class="lv-streak">🔥 ' + d.streak + " CÂU ĐÚNG LIÊN TIẾP</div>" : "") +
      (d.rank ? '<div class="lv-rank" style="margin-top:16px">BẠN ĐANG HẠNG ' + d.rank + " / " + d.of + "</div>" : "") +
      '<div class="lv-H" style="font-size:1.1rem">' + fmt(d.score) + " ĐIỂM</div></div>");
    if (navigator.vibrate) navigator.vibrate(r.ok ? [40, 60, 40] : 120);
  }

  /* ---------- 5) kết thúc ---------- */
  function final(d) {
    if (shown === "end") return; shown = "end"; clearTimeout(pollT); clearTimeout(barT); forget();
    var medal = ["🥇", "🥈", "🥉"][d.rank - 1] || "🎉";
    render(top(d.ten) + '<div class="lv-center"><div style="font-size:5rem;line-height:1">' + medal + '</div><div class="lv-big">GAME OVER!</div>' +
      (d.rank ? '<div class="lv-rank" style="font-size:2rem;color:var(--lime)">BẠN XẾP HẠNG ' + d.rank + " / " + d.of + "</div>" : "") +
      '<div class="lv-gain">' + fmt(d.score) + " ĐIỂM</div>" +
      (d.right != null ? '<div class="lv-H" style="font-size:1.2rem">' + d.right + " / " + d.n + " CÂU ĐÚNG</div>" : "") +
      '<p class="lv-muted">Điểm của bạn đã được ghi lại cho giảng viên.</p><a class="lv-btn ghost" href="index.html" style="margin-top:12px">VỀ GAMES</a></div>');
    if (d.rank && d.rank <= 3 && window.HA_GAMES) window.HA_GAMES.confetti(d.rank === 1);
  }

  /* ---------- bắt đầu: đang ở trong phòng (tải lại trang) thì vào lại luôn ---------- */
  var saved = null; try { saved = JSON.parse(sessionStorage.getItem("ha.lvMe") || "null"); } catch (e) {}
  var pinQ = (H.param("pin") || "").replace(/\D/g, "");
  if (saved && saved.u && (!pinQ || pinQ === saved.pin)) { me = saved; render(top(me.ten) + '<div class="lv-center"><div class="lv-dots"><i></i><i></i><i></i></div></div>'); poll(0); }
  else joinForm();
})();
