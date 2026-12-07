/* HUONG ACADEMY – SỬA BỘ CÂU HỎI (games/sua-bo.html?bo=<mã bộ>), chỉ máy giảng viên.
   Sửa tên bộ, câu hỏi, đáp án, đáp án đúng, giải thích; thêm / xóa câu ngay trên web.
   Ghi thẳng vào tab TRO_CHOI qua Cổng nội dung (op admrows / admsave / admdel — có sẵn, không cần triển khai lại).
   XÓA = chuyển vào THÙNG RÁC (khôi phục được ở Góc giảng viên → QUẢN LÝ). */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc;
  var box = $("#ed"), id = H.param("bo") || "";
  var KEYS = ["a", "b", "c", "d"], LET = ["A", "B", "C", "D"];
  var S = { head: [], list: [], name: "", base: {}, busy: false, uid: 0 };
  // BỘ MỚI (07/12): sua-bo.html?moi=1&mon=<môn> — gõ tên bộ, gõ từng câu, 💾 LƯU từng câu như khi sửa
  var NEW_MON = H.param("moi") ? (H.param("mon") || "") : null;
  if (NEW_MON === "") { location.replace("chuyen-doi.html"); return; }
  function blank() { return { r: 0, h: "", o: { cau_hoi: "", dap_an_a: "", dap_an_b: "", dap_an_c: "", dap_an_d: "", dap_an_dung: "A", giai_thich: "" }, tf: false, dirty: true }; }

  function adm(op, body) {
    body = body || {}; body.op = op; body.tab = "TRO_CHOI";
    try { body.gv = localStorage.getItem("ha.gv") || ""; } catch (e) { body.gv = ""; }
    return window.HA_SHEET.postGate(body, { timeout: 60000 });
  }
  function isTF(o) { return /đúng\s*\/\s*sai|true|false/i.test(o.loai || "") || (!o.dap_an_a && !o.dap_an_b && /^(đúng|sai)$/i.test(String(o.dap_an_dung || "").trim())); }
  function sig(o) { return JSON.stringify(S.head.map(function (h) { return String(o[h] == null ? "" : o[h]); })); }
  function obj(head, v) { var o = {}; head.forEach(function (h, i) { o[h] = String(v[i] == null ? "" : v[i]); }); return o; }

  /* ---------- tải ---------- */
  function load() {
    H.showLoading(box, "Đang tải bộ câu hỏi…");
    adm("admrows").then(function (d) {
      H.done(box);
      S.head = d.head;
      if (NEW_MON != null) {
        S.isNew = true; S.name = ""; S.base = { ma_mon: NEW_MON, hien: "", giay: "20" };
        S.list = [blank()]; draw(); var n = $("#sb-name"); if (n) n.focus(); return;
      }
      var rows = d.rows.map(function (r) { return { r: r.r, h: r.h, o: obj(d.head, r.v) }; })
        .filter(function (x) { return G.slugify(String(x.o.ten_bo || "").trim()) === id; });
      if (!rows.length) { box.innerHTML = '<div class="state"><h3>KHÔNG TÌM THẤY BỘ NÀY</h3><p><a class="btn btn-ghost" href="index.html">✕ THOÁT</a></p></div>'; return; }
      S.name = rows[0].o.ten_bo.trim();
      S.base = { ma_mon: rows[0].o.ma_mon || "", hien: rows[0].o.hien || "", giay: rows[0].o.giay || "" };
      S.list = rows.map(function (x) { return { r: x.r, h: x.h, o: x.o, sig: sig(x.o), o0: x.o.cau_hoi, tf: isTF(x.o), dirty: false }; });
      draw();
    }).catch(function (e) {
      var m = e && e.message || "";
      if (/giảng viên/i.test(m)) { box.innerHTML = '<div class="state"><h3>CHỈ MÁY ĐÃ ĐĂNG NHẬP GÓC GIẢNG VIÊN MỚI SỬA ĐƯỢC</h3><p><a class="btn btn-lime" href="../giao-vien/index.html">GÓC GIẢNG VIÊN</a></p></div>'; return; }
      H.showError(box, "Không tải được bộ câu hỏi (" + (m || "mạng chậm") + ").", load);
    });
  }

  /* ---------- vẽ ---------- */
  function draw() {
    document.title = "Sửa: " + S.name + " · HUONG ACADEMY";
    var c = $("#crumb-title"); if (c) c.textContent = S.name || "BỘ MỚI";
    box.innerHTML =
      '<p class="sb-backrow"><a class="btn btn-ghost sb-back" href="index.html">✕ THOÁT</a>' +
      (S.isNew ? ' <a class="btn btn-ghost sb-paste" href="chuyen-doi.html?mon=' + encodeURIComponent(S.base.ma_mon) + '">📋 DÁN NHIỀU CÂU CÙNG LÚC</a>' : "") + '</p>' +
      '<label class="ql-field sb-name"><span>TÊN BỘ</span><span class="sb-namerow"><input type="text" id="sb-name" value="' + esc(S.name) + '" maxlength="80"><button type="button" class="btn btn-lime btn-sm" id="sb-savename">💾 LƯU</button></span></label>' +
      '<div id="sb-list"></div>' +
      '<div class="sb-end"></div>' +
      '<div class="sb-bar"><a class="btn btn-ghost sb-back" href="index.html">✕ THOÁT</a><span class="sb-st" id="sb-st"></span>' +
      '<button type="button" class="btn btn-ghost" id="sb-dl">⬇ TẢI BẢN SAO</button>' +
      '<a class="btn btn-ghost" href="thu-live.html?bo=' + encodeURIComponent(id) + '" id="sb-pv">👁 PREVIEW</a>' +
      '<button type="button" class="btn btn-lime" id="sb-add">＋ THÊM CÂU</button></div>';
    $("#sb-name").addEventListener("input", function () { status(); });
    H.$all(".sb-back", box).forEach(function (a) { a.addEventListener("click", function (e) { if (dirtyCount()) { e.preventDefault(); askLeave(); } }); });
    $("#sb-add").addEventListener("click", function () {
      S.list.push(blank());
      drawList(); var all = H.$all(".sb-q", box), last = all[all.length - 1];
      last.scrollIntoView({ block: "center" }); last.querySelector("textarea").focus();
    });
    $("#sb-savename").addEventListener("click", function (e) { e.preventDefault(); saveTap(null); });
    $("#sb-dl").addEventListener("click", function () { backup(); });
    $("#sb-pv").addEventListener("click", function (e) { if (dirtyCount()) { e.preventDefault(); H.toast("Bấm 💾 LƯU ở câu đang sửa trước, rồi xem PREVIEW", "err"); } });
    drawList();
  }
  // vẽ lại mà KHÔNG nhảy trang lên đầu (07/12: lưu câu mới xong trang nhảy lên đầu, tưởng bị tắt)
  function keepScroll(fn) {
    var y = window.scrollY || window.pageYOffset || 0, h = document.documentElement.style.minHeight;
    document.documentElement.style.minHeight = document.documentElement.scrollHeight + "px";
    fn();
    document.documentElement.style.minHeight = h;
    window.scrollTo(0, y);
  }
  function drawList() {
    var L = $("#sb-list"); if (L && L.children.length) { var y = window.scrollY || 0; L.style.minHeight = L.offsetHeight + "px"; }
    $("#sb-list").innerHTML = S.list.map(function (q, i) { return card(q, i); }).join("");
    H.$all(".sb-q", box).forEach(wire);
    if (L) { L.style.minHeight = ""; if (y != null) window.scrollTo(0, y); }
    status();
  }
  function card(q, i) {
    var o = q.o, ok = String(o.dap_an_dung || "").trim(), n = "sb-ok-" + i;
    var body = q.tf
      ? '<div class="sb-tf">' + ["Đúng", "Sai"].map(function (v) {
          return '<label class="sb-tfo"><input type="radio" name="' + n + '" value="' + v + '"' + (ok.toLowerCase() === v.toLowerCase() ? " checked" : "") + "><b>" + v.toUpperCase() + "</b></label>"; }).join("") + "</div>"
      : KEYS.map(function (k, j) {
          return '<label class="sb-opt c' + j + '"><input type="radio" name="' + n + '" value="' + LET[j] + '"' + (ok.toUpperCase() === LET[j] ? " checked" : "") + ' title="Chọn làm đáp án đúng">' +
            '<i>' + LET[j] + '</i><input type="text" class="sb-o" data-k="' + k + '" value="' + esc(o["dap_an_" + k] || "") + '" placeholder="' + (j < 2 ? "Đáp án " + LET[j] : "Đáp án " + LET[j] + " (có thể bỏ trống)") + '"></label>'; }).join("");
    if (!q.u) q.u = ++S.uid;
    if (q.del) return '<div class="sb-q sb-gone" data-i="' + i + '" data-u="' + q.u + '"><b>CÂU ' + (i + 1) + "</b> · ĐANG XÓA…</div>";
    return '<div class="sb-q' + (q.dirty ? " dirty" : "") + '" data-i="' + i + '" data-u="' + q.u + '">' +
      '<div class="sb-qh"><b>CÂU ' + (i + 1) + '</b>' +
      '<span class="sb-type" role="group"><button type="button" data-tf="0" aria-pressed="' + !q.tf + '">4 ĐÁP ÁN</button><button type="button" data-tf="1" aria-pressed="' + q.tf + '">ĐÚNG / SAI</button></span>' +
      '<span class="sb-sp"></span><button type="button" class="btn btn-lime btn-sm sb-save1">💾 LƯU</button><button type="button" class="btn btn-ghost btn-sm sb-del">🗑 XÓA CÂU</button></div>' +
      '<label class="ql-field"><span>CÂU HỎI</span><textarea rows="2" class="sb-text">' + esc(o.cau_hoi || "") + "</textarea></label>" +
      '<div class="ql-field"><span>ĐÁP ÁN · CHẤM TRÒN = ĐÁP ÁN ĐÚNG</span>' + body + "</div>" +
      '<label class="ql-field"><span>GIẢI THÍCH (KHÔNG BẮT BUỘC)</span><textarea rows="2" class="sb-exp">' + esc(o.giai_thich || "") + "</textarea></label></div>";
  }
  function wire(el) {
    var u = +el.getAttribute("data-u"), q = byU(u);
    if (!q || q.del) return;
    function mark() { q.dirty = true; el.classList.add("dirty"); status(); }
    el.querySelector(".sb-text").addEventListener("input", function () { q.o.cau_hoi = this.value; mark(); });
    el.querySelector(".sb-exp").addEventListener("input", function () { q.o.giai_thich = this.value; mark(); });
    H.$all(".sb-o", el).forEach(function (inp) { inp.addEventListener("input", function () { q.o["dap_an_" + inp.getAttribute("data-k")] = inp.value; mark(); }); });
    H.$all('input[type="radio"]', el).forEach(function (r) { r.addEventListener("change", function () { q.o.dap_an_dung = r.value; mark(); }); });
    H.$all(".sb-type button", el).forEach(function (b) {
      b.addEventListener("click", function () {
        var tf = b.getAttribute("data-tf") === "1"; if (tf === q.tf) return;
        q.tf = tf; q.o.dap_an_dung = tf ? "Đúng" : "A"; q.dirty = true; drawList();
      });
    });
    el.querySelector(".sb-del").addEventListener("click", function () { del(S.list.indexOf(q)); });
    el.querySelector(".sb-save1").addEventListener("click", function () { saveTap(q); });
  }
  // nút LƯU luôn sáng (cả trên từng câu lẫn thanh dưới): chưa sửa gì thì nhắc, có sửa thì lưu tất cả
  // q = một câu (nút 💾 LƯU của câu đó, chỉ lưu câu đó); null = nút LƯU cạnh TÊN BỘ (lưu tên mới cho cả bộ)
  function saveTap(q) {
    if (S.busy) return;
    if (S.isNew) return startNew(q);
    var need = q ? (q.dirty || !q.r) : nameNow() !== S.name;
    if (!need) { H.toast("✓ ĐÃ LƯU", "success"); status(); return; }
    save(q || null);
  }
  /* TẢI BẢN SAO cả bộ về máy (file .csv đúng mẫu TRO_CHOI).
     Khôi phục: Games → CHUYỂN ĐỔI → chọn file này → LƯU LÊN WEB. */
  var COLS = ["ten_bo", "ma_mon", "loai", "cau_hoi", "dap_an_a", "dap_an_b", "dap_an_c", "dap_an_d", "dap_an_dung", "giay", "giai_thich", "hinh", "hien"];
  function backup() {
    if (dirtyCount()) { H.toast("Bấm 💾 LƯU ở câu đang sửa trước, rồi tải bản sao", "err"); return; }
    var rows = S.list.filter(function (q) { return q.r && !q.del; });
    if (!rows.length) return;
    var cell = function (v) { v = String(v == null ? "" : v); return /[,\n\r"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var csv = "\ufeff" + [COLS.join(",")].concat(rows.map(function (q) {
      return COLS.map(function (k) { return cell(k === "ten_bo" ? S.name : q.o[k]); }).join(",");
    })).join("\r\n");
    var d = new Date(), p = function (n) { return ("0" + n).slice(-2); };
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = id + "-ban-sao-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + ".csv";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    H.toast("Đã tải bản sao " + rows.length + " câu về máy", "success");
  }
  function byU(u) { return S.list.filter(function (q) { return q.u === u; })[0]; }
  function countNow() { return S.list.filter(function (q) { return !q.del; }).length; }
  function title() {
    var t = $("#sb-title"), n = nameNow() || S.name, c = countNow();
    if (t && S.isNew) { t.innerHTML = esc(n || "BỘ CÂU HỎI MỚI") + ' <span class="sb-count">· MỚI</span>'; return; }
    if (t) t.innerHTML = esc(n) + ' <span class="sb-count">· ' + c + " CÂU</span>";
  }
  // bộ mới: câu đầu tiên được lưu thì bộ mới thành thật (đặt tên, kiểm tra trùng tên)
  function startNew(q) {
    var nm = nameNow();
    if (nm.length < 2) { H.toast("Cô gõ TÊN BỘ trước nhé", "err"); $("#sb-name").focus(); return; }
    if (!q) { H.toast("Gõ câu 1 rồi bấm 💾 LƯU của câu đó, bộ sẽ được lưu cùng tên này"); return; }
    var e = check(q, S.list.indexOf(q));
    if (e) { H.toast(e, "err"); status("⚠️ " + e.toUpperCase()); return; }
    S.busy = true; status("ĐANG KIỂM TRA TÊN BỘ…");
    G.setNames().then(function (have) {
      S.busy = false;
      if (have[G.slugify(nm)]) { H.toast("Đã có bộ tên \"" + nm + "\". Cô đặt tên khác nhé.", "err"); status("⚠️ TÊN BỘ ĐÃ CÓ"); $("#sb-name").focus(); return; }
      S.isNew = false; S.name = nm; id = G.slugify(nm);
      history.replaceState(null, "", "sua-bo.html?bo=" + encodeURIComponent(id));
      save(q);
    }).catch(function (er) { S.busy = false; fail(er, "LƯU"); });
  }
  function dirtyCount() { return S.list.filter(function (q) { return q.dirty && !q.del && (!S.isNew || String(q.o.cau_hoi || "").trim()); }).length + (!S.isNew && nameNow() !== S.name ? 1 : 0); }
  function nameNow() { var n = $("#sb-name"); return n ? n.value.replace(/\s+/g, " ").trim() : S.name; }
  function status(msg) {
    var n = dirtyCount(), st = $("#sb-st"); if (!st) return;
    st.classList.remove("err");
    H.$all(".sb-save1, #sb-savename", box).forEach(function (x) { x.disabled = !!S.busy; });
    st.textContent = msg || (n ? n + " THAY ĐỔI CHƯA LƯU" : countNow() + " CÂU · ĐÃ LƯU");
    title();
    st.classList.toggle("warn", !!n && !msg);
  }
  // VỀ GAMES khi còn câu chưa lưu: hỏi LƯU HẾT RỒI VỀ / VỀ KHÔNG LƯU / Ở LẠI
  function askLeave() {
    var old = $("#sb-leave"); if (old) old.remove();
    var n = dirtyCount(), m = document.createElement("div");
    m.id = "sb-leave"; m.className = "sb-leave";
    m.innerHTML = '<div class="sb-leave-box"><h3>CÒN ' + n + ' THAY ĐỔI CHƯA LƯU</h3>' +
      '<div class="btn-row"><button type="button" class="btn btn-lime" data-l="save">💾 LƯU HẾT RỒI THOÁT</button>' +
      '<button type="button" class="btn btn-ghost" data-l="go">THOÁT, KHÔNG LƯU</button>' +
      '<button type="button" class="btn btn-ghost" data-l="stay">Ở LẠI</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener("click", function (e) {
      var b = e.target.closest("[data-l]"); if (!b && e.target !== m) return;
      var a = b ? b.getAttribute("data-l") : "stay";
      if (a === "stay") { m.remove(); return; }
      if (a === "go") { S.leaving = true; location.href = "index.html"; return; }
      b.disabled = true; b.textContent = "ĐANG LƯU…";
      save(null).then(function (ok) {
        if (ok && !dirtyCount()) { S.leaving = true; location.href = "index.html"; }
        else m.remove(); // lỗi: báo đỏ ở thanh dưới như khi lưu thường
      });
    });
  }
  window.addEventListener("beforeunload", function (e) { if (dirtyCount() && !S.leaving) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- kiểm tra + lưu ---------- */
  function check(q, i) {
    var o = q.o, t = "Câu " + (i + 1) + ": ";
    if (!String(o.cau_hoi || "").trim()) return t + "chưa có câu hỏi";
    if (q.tf) return /^(đúng|sai)$/i.test(String(o.dap_an_dung || "").trim()) ? "" : t + "chọn ĐÚNG hoặc SAI";
    var v = KEYS.map(function (k) { return String(o["dap_an_" + k] || "").trim(); });
    if (!v[0] || !v[1]) return t + "cần ít nhất đáp án A và B";
    if ((!v[2] && v[3])) return t + "đang trống đáp án C mà có D — điền C hoặc chuyển D lên C";
    var k = LET.indexOf(String(o.dap_an_dung || "").trim().toUpperCase());
    if (k < 0 || !v[k]) return t + "chưa chọn đáp án đúng (chấm tròn) ở ô có chữ";
    return "";
  }
  function payload(q, rename) {
    var o = q.o, d = { cau_hoi: o.cau_hoi.trim(), giai_thich: String(o.giai_thich || "").trim() };
    if (q.tf) { d.loai = "Đúng/Sai"; d.dap_an_dung = /^đ/i.test(o.dap_an_dung.trim()) ? "Đúng" : "Sai"; KEYS.forEach(function (k) { d["dap_an_" + k] = ""; }); }
    else { d.loai = "4 đáp án"; d.dap_an_dung = o.dap_an_dung.trim().toUpperCase(); KEYS.forEach(function (k) { d["dap_an_" + k] = String(o["dap_an_" + k] || "").trim(); }); }
    if (!q.r) { d.ten_bo = rename || S.name; d.ma_mon = S.base.ma_mon; if (S.base.hien) d.hien = S.base.hien; if (S.base.giay) d.giay = S.base.giay; }
    else if (rename) d.ten_bo = rename;
    return d;
  }
  /* Trước khi ghi: đọc lại Sheet, tìm đúng dòng của từng câu theo nội dung đã tải (số dòng có thể đổi do thêm/xóa ở chỗ khác) */
  function locate(fresh, used) {
    return function (q) {
      if (!q.r) return;
      var hit = fresh.filter(function (x) { return x.r === q.r && x.sig === q.sig; })[0] ||
        fresh.filter(function (x) { return !used[x.r] && x.sig === q.sig; })[0] ||
        fresh.filter(function (x) { return !used[x.r] && x.o.cau_hoi === q.o0 && G.slugify(String(x.o.ten_bo || "").trim()) === id; })[0];
      if (!hit) throw new Error("Không tìm thấy câu \"" + String(q.o0 || "").slice(0, 40) + "\" trong Sheet. Bấm TẢI LẠI.");
      used[hit.r] = 1; q.r = hit.r; q.h = hit.h;
    };
  }
  function fresh() {
    return adm("admrows").then(function (d) {
      S.head = d.head;
      return d.rows.map(function (r) { var o = obj(d.head, r.v); return { r: r.r, h: r.h, o: o, sig: sig(o) }; });
    });
  }
  // ĐỌC LẠI Sheet sau khi lưu/xóa: chỉ báo ĐÃ LƯU / ĐÃ XÓA khi Sheet thật sự khớp với màn hình
  function verify(saved, gone) {
    status("ĐANG KIỂM TRA LẠI SHEET…");
    return fresh().then(function (rows) {
      var has = {}; rows.forEach(function (x) { has[x.sig] = (has[x.sig] || 0) + 1; });
      saved.forEach(function (q) {
        if (!has[q.sig]) throw new Error("Sheet chưa nhận câu \"" + String(q.o.cau_hoi || "").slice(0, 40) + "\". Bấm 💾 LƯU lần nữa.");
      });
      var keep = {}; S.list.forEach(function (q) { if (!q.del && !q.gone && q.sig) keep[q.sig] = (keep[q.sig] || 0) + 1; });
      gone.forEach(function (q) {
        if ((has[q.sig] || 0) > (keep[q.sig] || 0)) throw new Error("Câu \"" + String(q.o0 || "").slice(0, 40) + "\" vẫn còn trong Sheet. Bấm TẢI LẠI rồi xóa lại.");
      });
      return true;
    });
  }
  function fail(er, what) {
    S.busy = false;
    var m = (er && er.message) || "mạng chậm", st = $("#sb-st");
    status(); if (st) { st.innerHTML = "⚠️ CHƯA " + what + ": " + esc(m) + ' <button type="button" class="btn btn-ghost btn-sm" id="sb-reload">TẢI LẠI</button>'; st.classList.add("err"); var b = $("#sb-reload"); if (b) b.addEventListener("click", function () { S.list.forEach(function (q) { q.dirty = false; }); load(); }); }
    H.toast("Chưa " + what.toLowerCase() + " được: " + m, "err");
  }
  // trả về Promise: true = đã lưu xong (hoặc không có gì để lưu)
  function save(only) {
    if (S.busy) return Promise.resolve(false);
    if (S.delBusy) return new Promise(function (ok) { setTimeout(function () { ok(save(only)); }, 400); });
    var nm = nameNow(), keepName = only && nm !== S.name ? nm : null;
    if (only) nm = S.name; // lưu 1 câu: không đổi tên bộ
    if (nm.length < 2) { H.toast("Bộ cần có tên", "err"); $("#sb-name").focus(); return Promise.resolve(false); }
    for (var i = 0; i < S.list.length; i++) {
      if (only && S.list[i] !== only) continue;
      var e = !S.list[i].del && (S.list[i].dirty || !S.list[i].r) ? check(S.list[i], i) : "";
      if (e) { H.toast(e, "err"); status("⚠️ " + e.toUpperCase()); var el = box.querySelector('.sb-q[data-i="' + i + '"]'); if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("bad"); } return Promise.resolve(false); }
    }
    var rename = nm !== S.name ? nm : "";
    var todo = only ? [only] : S.list.filter(function (q) { return !q.del && (q.dirty || rename); });
    if (!todo.length) return Promise.resolve(true);
    todo.sort(function (a, b) { return (a.r ? 0 : 1) - (b.r ? 0 : 1); }); // sửa trước, thêm mới sau
    var k = 0;
    S.busy = true; status("ĐANG LƯU…");
    var chk = rename ? G.setNames().then(function (names) {
      if (names[G.slugify(rename)] && G.slugify(rename) !== id) throw new Error("đã có bộ tên \"" + rename + "\", đặt tên khác nhé");
    }) : Promise.resolve();
    return chk.then(fresh).then(function (rows) {
      todo.forEach(locate(rows, {}));
      return todo.reduce(function (p, q) {
        return p.then(function () {
          return adm("admsave", { r: q.r, h: q.h, data: payload(q, rename) }).then(function (res) {
            q.r = res.r; q.h = res.h; q.o = obj(S.head, res.v); q.sig = sig(q.o); q.o0 = q.o.cau_hoi; q.tf = isTF(q.o); q.dirty = false;
            k++; status("ĐANG LƯU " + k + "/" + todo.length + "…");
          });
        });
      }, Promise.resolve());
    }).then(function () { return verify(todo, []); }).then(function () {
      S.busy = false; G.reset(); dropCache();
      if (rename) { S.name = rename; id = G.slugify(rename); history.replaceState(null, "", "sua-bo.html?bo=" + encodeURIComponent(id)); }
      H.toast("✓ Đã lưu " + (rename ? "tên bộ" : k + " câu"), "success"); keepScroll(draw); if (keepName != null) $("#sb-name").value = keepName; status(rename ? "✓ ĐÃ LƯU TÊN BỘ · " + countNow() + " CÂU" : "✓ ĐÃ LƯU CÂU · " + countNow() + " CÂU");
      return true;
    }).catch(function (er) { S.busy = false; drawList(); fail(er, "LƯU"); return false; });
  }
  function dropCache() { try { if (window.HA_OFFLINE && window.HA_OFFLINE.drop) window.HA_OFFLINE.drop("games"); } catch (e) {} }
  /* XÓA: bấm 1 lần là xóa (vào THÙNG RÁC, khôi phục được). Bấm nhiều câu liền nhau: xếp hàng, xóa lần lượt. */
  function del(i) {
    var q = S.list[i];
    if (!q || q.del) return;
    if (!q.r) { S.list.splice(i, 1); drawList(); return; }
    if (S.list.filter(function (x) { return x.r && !x.del; }).length <= 1) { H.toast("Bộ phải còn ít nhất 1 câu. Muốn bỏ cả bộ thì dùng GỠ BỘ.", "err"); return; }
    q.del = true;
    var el = box.querySelector('.sb-q[data-u="' + q.u + '"]');
    if (el) { el.outerHTML = card(q, i); }
    status(); pump();
  }
  function pump() {
    if (S.delBusy) return;
    if (S.busy) { setTimeout(pump, 400); return; }
    var q = S.list.filter(function (x) { return x.del && !x.gone; })[0];
    if (!q) {
      var n = S.list.filter(function (x) { return x.gone; }).length;
      if (n) {
        var gone = S.list.filter(function (x) { return x.gone; });
        S.list = S.list.filter(function (x) { return !x.gone; }); G.reset(); dropCache(); drawList();
        S.delBusy = true;
        verify([], gone).then(function () { S.delBusy = false; H.toast("✓ Đã xóa " + n + " câu"); status("✓ ĐÃ XÓA " + n + " CÂU · " + countNow() + " CÂU"); pump(); })
          .catch(function (er) { S.delBusy = false; fail(er, "XÓA"); });
      }
      return;
    }
    // còn chữ sửa dở ở câu khác → lưu trước, rồi xóa
    if (dirtyCount()) { save().then(function (ok) { if (ok) pump(); else { S.list.forEach(function (x) { if (x.del && !x.gone) x.del = false; }); drawList(); } }); return; }
    S.delBusy = true; status("ĐANG XÓA…");
    fresh().then(function (rows) {
      var used = {}; S.list.forEach(function (x) { if (x.gone) used[x.r] = 1; });
      locate(rows, {})(q);
      return adm("admdel", { r: q.r, h: q.h });
    }).then(function () { q.gone = true; S.delBusy = false; pump(); })
      .catch(function (er) {
        S.delBusy = false;
        S.list.forEach(function (x) { if (x.del && !x.gone) x.del = false; });
        S.list = S.list.filter(function (x) { return !x.gone; });
        drawList(); fail(er, "XÓA");
      });
  }

  load();
})();
