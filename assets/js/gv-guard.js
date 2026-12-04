/* Trang công cụ của giảng viên: máy chưa nhập mã giảng viên thì chuyển về Góc giảng viên.
   (Chỉ để gom gọn, không phải bảo mật: các công cụ này không chứa nội dung bài học.) */
(function () {
  var gv = null;
  try { gv = localStorage.getItem("ha.gv"); if (sessionStorage.getItem("ha.xem")) gv = null; } catch (e) {}
  if (gv) return;
  var root = document.documentElement.getAttribute("data-root") || "";
  var here = location.pathname.split("/").slice(-2).join("/");
  location.replace(root + "giao-vien/index.html?next=" + encodeURIComponent(here + location.search));
})();
