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
  function joinForm(err) {
    var saved = null; try { saved = JSON.parse(sessionStorage.getItem("ha.lvMe") || "null"); } catch (e) {}
    var pin = (H.param("pin") || (saved && saved.pin) || "").replace(/\D/g, "").slice(0, 6);
    shown = "join";
    var ava = H.store.get("avatar", "") || AVA[Math.floor(Math.random() * AVA.length)];
    render(top() + '<div class="lv-title" style="text-align:center;font-size:2rem;margin:26px 0 0">JOIN GAME</div>' +
      '<form class="lv-form" id="lv-form" autocomplete="off">' +
      '<label for="f-pin">GAME PIN (6 SỐ TRÊN MÀN CHIẾU)</label><input id="f-pin" class="pin" inputmode="numeric" maxlength="7" placeholder="000 000" value="' + esc(pin) + '">' +
      '<label for="f-ten">TÊN CỦA BẠN</label><input id="f-ten" maxlength="40" autocomplete="name" placeholder="VD: Nguyễn Thị Lan" value="' + esc(H.store.get("ten", "")) + '">' +
      '<label>CHỌN AVATAR</label><div class="lv-ava" id="f-ava" role="radiogroup" aria-label="Chọn avatar">' + AVA.map(function (x) { return '<button type="button" role="radio" aria-checked="' + (x === ava) + '" data-a="' + x + '">' + x + "</button>"; }).join("") + "</div>" +
      '<div id="f-mssv-box" hidden><label for="f-mssv">MSSV</label><input id="f-mssv" maxlength="15" inputmode="numeric" autocapitalize="off" spellcheck="false" placeholder="VD: 22158001" value="' + esc(H.store.get("mssv", "")) + '"></div>' +
      '<button class="lv-btn" type="submit" id="f-go">ENTER ▶</button><p class="lv-err" id="f-err" role="alert">' + esc(err || "") + "</p></form>");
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
      var b = $("#f-go"); b.disabled = true; b.textContent = "ĐANG VÀO…"; er.textContent = "";
      gate("lvjoin", { pin: p, ten: ava + " " + ten, mssv: mssv }, 3).then(function (d) {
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
        if (!d.ok) { if (d.gone) { forget(); joinForm(d.error); return; } throw new Error(d.error); }
        apply(d);
      }).catch(function (e) {
        fails++; if (fails >= 2) net(true);
        if (e && e.gate && /Không có phòng/.test(e.message)) { forget(); joinForm(e.message); return; }
        poll(Math.min(6000, 1500 + fails * 800));
      });
    }, ms == null ? 1600 + Math.random() * 600 : ms);
  }
  function forget() { me = null; try { sessionStorage.removeItem("ha.lvMe"); } catch (x) {} }
  function apply(d) {
    S = d;
    if (d.st === "lobby") { if (shown !== "lobby") waitLobby(d.title); poll(); return; }
    if (d.st === "q") {
      if (shown !== "q" + d.qi && shown !== "sent" + d.qi) {
        localT0 = Date.now() + (d.wait || 0); localEnds = localT0 + (d.left || 0) - (d.wait || 0);
        if (d.done) sent(d.qi); else pad(d);
      }
      // sắp mở câu: hỏi lại đúng lúc mở
      poll(d.wait > 0 ? Math.min(d.wait + 150, 3200) : null); return;
    }
    if (d.st === "rev" && shown !== "rev" + d.qi) result(d);
    if (d.st === "end") { final(d); return; }
    poll();
  }

  /* ---------- 2) chờ ---------- */
  function waitLobby(title) {
    shown = "lobby";
    render(top(me.ten) + '<div class="lv-center"><div class="lv-big">BẠN ĐÃ VÀO PHÒNG!</div>' +
      (title ? '<div class="lv-H lv-muted" style="font-size:1.2rem">' + esc(title) + "</div>" : "") +
      '<div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div><p class="lv-H" style="font-size:1.1rem">NHÌN LÊN MÀN CHIẾU<br>CHỜ GIẢNG VIÊN BẮT ĐẦU</p></div>');
  }

  /* ---------- 3) bấm đáp án ---------- */
  function pad(d) {
    shown = "q" + d.qi; picked = -1;
    var n = d.tf ? 2 : Math.max(2, d.nopt || 4);
    render(top("CÂU " + (d.qi + 1) + " / " + d.n) + '<div class="lv-pbar" id="lv-pbar"><i></i></div>' +
      '<div class="lv-hint" id="lv-hint">' + (d.wait > 0 ? "SẴN SÀNG… ĐỌC CÂU HỎI TRÊN MÀN CHIẾU" : "NHÌN CÂU HỎI TRÊN MÀN CHIẾU RỒI BẤM") + "</div>" +
      '<div class="lv-pg' + (d.tf ? " tf" : "") + '" id="lv-pg">' + Array.apply(null, { length: n }).map(function (_, k) {
        return '<button type="button" class="c' + k + '" data-k="' + k + '"' + (d.wait > 0 ? " disabled" : "") + ' aria-label="Đáp án ' + (d.tf ? (k ? "Sai" : "Đúng") : KEYS[k]) + '">' + (d.tf ? (k ? "SAI" : "ĐÚNG") : KEYS[k]) + "</button>";
      }).join("") + "</div>");
    H.$all("#lv-pg button", root).forEach(function (b) { b.addEventListener("click", function () { send(d.qi, Number(b.getAttribute("data-k"))); }); });
    bar();
  }
  function bar() {
    clearTimeout(barT);
    var el = $("#lv-pbar i"); if (!el || !S) return;
    var now = Date.now();
    if (now >= localT0) {
      var pg = $("#lv-pg"); if (pg && pg.querySelector("button:disabled") && picked < 0) { H.$all("#lv-pg button", root).forEach(function (b) { b.disabled = false; }); var h = $("#lv-hint"); if (h) h.textContent = "NHÌN CÂU HỎI TRÊN MÀN CHIẾU RỒI BẤM"; if (navigator.vibrate) navigator.vibrate(40); }
      var total = Math.max(1, (S.sec || 20) * 1000), left = Math.max(0, localEnds - now);
      el.style.transform = "scaleX(" + (left / total).toFixed(3) + ")";
      if (left <= 0) return;
    }
    barT = setTimeout(bar, 150);
  }
  function send(qi, k) {
    if (sending || picked >= 0) return;
    sending = true; picked = k;
    H.$all("#lv-pg button", root).forEach(function (b, j) { b.disabled = true; if (j === k) b.classList.add("picked"); });
    if (navigator.vibrate) navigator.vibrate(30);
    gate("lvans", { pin: me.pin, u: me.u, qi: qi, a: k }, 3).then(function (d) {
      sending = false;
      if (!d.ok) { if (d.late) { sent(qi, "HẾT GIỜ RỒI!"); return; } throw new Error(d.error); }
      sent(qi);
    }).catch(function (e) {
      sending = false; picked = -1;
      H.$all("#lv-pg button", root).forEach(function (b) { b.disabled = false; b.classList.remove("picked"); });
      var h = $("#lv-hint"); if (h) h.textContent = "CHƯA GỬI ĐƯỢC (" + (e.message || "mạng yếu") + "). BẠN BẤM LẠI!";
    });
  }
  function sent(qi, msg) {
    shown = "sent" + qi; clearTimeout(barT);
    render(top("CÂU " + (qi + 1) + " / " + (S ? S.n : "")) + '<div class="lv-center"><div class="lv-big">' + (msg || "ĐÃ GỬI ĐÁP ÁN!") + "</div>" +
      (picked >= 0 && !msg ? '<div class="lv-pg' + (S && S.tf ? " tf" : "") + '" style="min-height:0;flex:none;width:50%;grid-template-columns:1fr"><button type="button" class="c' + picked + ' picked" disabled style="min-height:120px;font-size:3.4rem">' + (S && S.tf ? (picked ? "SAI" : "ĐÚNG") : KEYS[picked]) + "</button></div>" : "") +
      '<div class="lv-dots" aria-hidden="true"><i></i><i></i><i></i></div><p class="lv-muted" style="font-size:1.15rem">Chờ cả lớp trả lời xong…</p></div>');
  }

  /* ---------- 4) kết quả câu ---------- */
  function result(d) {
    shown = "rev" + d.qi; clearTimeout(barT);
    var r = d.res || { ok: false, k: -1, gain: 0 };
    var title = r.ok ? "CHÍNH XÁC!" : r.k < 0 ? "HẾT GIỜ!" : "CHƯA ĐÚNG";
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
    render(top(d.ten) + '<div class="lv-center"><div style="font-size:5rem;line-height:1">' + medal + '</div><div class="lv-big">KẾT THÚC!</div>' +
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
