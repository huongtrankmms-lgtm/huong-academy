/* Trang Điểm danh (menu sinh viên): ô nhập mã PIN + MSSV + họ tên */
(function () {
  "use strict";
  var box = document.getElementById("pin-box");
  if (!(window.HA_SHEET && window.HA_SHEET.gate)) {
    box.innerHTML = '<div class="state"><h3>Chưa mở điểm danh</h3><p style="margin:0">Giảng viên đang cài đặt. Bạn quay lại sau nhé.</p></div>';
    return;
  }
  window.HA_PIN.render(box, { pin: (window.HA.param("pin") || "").replace(/\D/g, "") });
})();
