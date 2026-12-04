/* =========================================================
   HUONG ACADEMY – Ô "Điểm danh & vào bài" (mã PIN/QR cuối buổi)
   Sinh viên nhập PIN 6 số + MSSV + họ tên (máy nhớ MSSV, họ tên cho lần sau).
   Cổng nội dung ghi điểm danh vào Sheet của giảng viên và trả "vé" mở bài.
   Dùng: HA_PIN.render(hộp chứa, { pin: "123456", msg: "", auto: true })
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, esc = H.esc;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var ERR = /không đúng|hết giờ|hết 5 phút|quá nhiều|MSSV|họ và tên|điểm danh|danh sách lớp|xem thử/i;

  function render(box, opt) {
    opt = opt || {};
    var mssv = ls("ha.mssv") || "", ten = ls("ha.ten") || "";
    box.innerHTML =
      '<div class="pin-fields">' +
        '<label class="gv-field"><span>Mã PIN (6 số trên màn hình)</span><input class="pin-input" name="pin" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000000" value="' + esc(opt.pin || "") + '"></label>' +
        '<label class="gv-field"><span>MSSV' + (mssv ? ' <button type="button" class="pin-notme">Không phải bạn? Xóa</button>' : "") + '</span><input name="mssv" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="15" value="' + esc(mssv) + '"></label>' +
        '<label class="gv-field"><span>Họ và tên</span><input name="ten" autocomplete="name" maxlength="60" value="' + esc(ten) + '"></label>' +
      "</div>" +
      '<p class="gv-err" role="alert"' + (opt.msg ? "" : " hidden") + ">" + esc(opt.msg || "") + "</p>" +
      '<button class="btn btn-lime" type="button" data-go>ĐIỂM DANH &amp; VÀO BÀI</button>' +
      '<p class="pin-privacy">MSSV và họ tên chỉ dùng để điểm danh môn học, lưu trong Google Sheet riêng của giảng viên và xóa sau khi kết thúc học kỳ. Máy này nhớ MSSV để lần sau không phải gõ lại.</p>';
    var f = function (n) { return box.querySelector("[name=" + n + "]"); };
    var err = box.querySelector(".gv-err"), btn = box.querySelector("[data-go]");
    var first = !f("pin").value ? f("pin") : !f("mssv").value ? f("mssv") : !f("ten").value ? f("ten") : null;
    try { (first || btn).focus(); } catch (e) {}
    function show(m) { err.textContent = m; err.hidden = !m; }
    var notme = box.querySelector(".pin-notme");
    if (notme) notme.addEventListener("click", function (e) {
      e.preventDefault();
      try { localStorage.removeItem("ha.mssv"); localStorage.removeItem("ha.ten"); } catch (x) {}
      f("mssv").value = ""; f("ten").value = ""; notme.remove(); f("mssv").focus();
    });
    function go() {
      var pin = f("pin").value.replace(/\D/g, ""), id = f("mssv").value.trim(), name = f("ten").value.trim();
      if (pin.length !== 6) { show("Mã PIN gồm 6 số."); f("pin").focus(); return; }
      if (id.replace(/[^0-9A-Za-z]/g, "").length < 5) { show("Nhập MSSV."); f("mssv").focus(); return; }
      if (name.length < 4) { show("Nhập họ và tên."); f("ten").focus(); return; }
      if (btn.disabled) return;
      btn.disabled = true; btn.textContent = "ĐANG ĐIỂM DANH…"; show("");
      ls("ha.mssv", id); ls("ha.ten", name);
      // cả lớp bấm cùng lúc: báo đang xếp hàng để không ai tắt máy hay bấm lại
      var slow = setTimeout(function () { btn.textContent = "ĐANG XẾP HÀNG… ĐỪNG TẮT MÁY"; }, 6000);
      window.HA_SHEET.unlock(pin, id, name, function () { btn.textContent = "MÁY CHỦ ĐANG BẬN, ĐANG THỬ LẠI…"; }).then(function (lesson) {
        clearTimeout(slow);
        var p = lesson.split("/");
        H.toast("Đã điểm danh. Mở bài…");
        location.replace(H.url("courses/lesson.html?course=" + encodeURIComponent(p[0]) + "&id=" + encodeURIComponent(p[1])));
      }).catch(function (e) {
        clearTimeout(slow);
        btn.disabled = false; btn.innerHTML = "ĐIỂM DANH &amp; VÀO BÀI";
        show(ERR.test(e.message) ? e.message : "Không kết nối được. Kiểm tra mạng rồi bấm lại.");
      });
    }
    btn.addEventListener("click", go);
    box.querySelectorAll("input").forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); }); });
    // quét QR và máy đã nhớ MSSV, họ tên: điểm danh luôn, không phải gõ gì
    if (opt.auto && opt.pin && mssv && ten) go();
  }
  window.HA_PIN = { render: render };
})();
