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
  var ERR = /không đúng|hết 5 phút|quá nhiều|MSSV|họ và tên|điểm danh/i;

  function render(box, opt) {
    opt = opt || {};
    var mssv = ls("ha.mssv") || "", ten = ls("ha.ten") || "";
    box.innerHTML =
      '<div class="pin-fields">' +
        '<label class="gv-field"><span>Mã PIN (6 số trên màn hình)</span><input class="pin-input" name="pin" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000000" value="' + esc(opt.pin || "") + '"></label>' +
        '<label class="gv-field"><span>MSSV</span><input name="mssv" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="15" value="' + esc(mssv) + '"></label>' +
        '<label class="gv-field"><span>Họ và tên</span><input name="ten" autocomplete="name" maxlength="60" value="' + esc(ten) + '"></label>' +
      "</div>" +
      '<p class="gv-err" role="alert"' + (opt.msg ? "" : " hidden") + ">" + esc(opt.msg || "") + "</p>" +
      '<button class="btn btn-lime" type="button" data-go>ĐIỂM DANH &amp; VÀO BÀI</button>';
    var f = function (n) { return box.querySelector("[name=" + n + "]"); };
    var err = box.querySelector(".gv-err"), btn = box.querySelector("[data-go]");
    var first = !f("pin").value ? f("pin") : !f("mssv").value ? f("mssv") : !f("ten").value ? f("ten") : null;
    try { (first || btn).focus(); } catch (e) {}
    function show(m) { err.textContent = m; err.hidden = !m; }
    function go() {
      var pin = f("pin").value.replace(/\D/g, ""), id = f("mssv").value.trim(), name = f("ten").value.trim();
      if (pin.length !== 6) { show("Mã PIN gồm 6 số."); f("pin").focus(); return; }
      if (id.replace(/[^0-9A-Za-z]/g, "").length < 5) { show("Nhập MSSV."); f("mssv").focus(); return; }
      if (name.length < 4) { show("Nhập họ và tên."); f("ten").focus(); return; }
      if (btn.disabled) return;
      btn.disabled = true; btn.textContent = "ĐANG ĐIỂM DANH…"; show("");
      ls("ha.mssv", id); ls("ha.ten", name);
      window.HA_SHEET.unlock(pin, id, name).then(function (lesson) {
        var p = lesson.split("/");
        H.toast("Đã điểm danh. Mở bài…");
        location.replace(H.url("courses/lesson.html?course=" + encodeURIComponent(p[0]) + "&id=" + encodeURIComponent(p[1])));
      }).catch(function (e) {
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
