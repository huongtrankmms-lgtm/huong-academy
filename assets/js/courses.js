/* Danh sách môn học: đọc content/courses.json (số môn tùy ý) */
(function () {
  "use strict";
  var H = window.HA, el = H.$("#course-grid");
  function load() {
    H.showLoading(el, "Đang tải danh sách môn học…");
    H.getCourses().then(function (list) {
      el.innerHTML = list.length ? list.map(H.courseCard).join("") :
        '<div class="state"><h3>Chưa có môn học nào</h3><p>Giảng viên thêm môn trong file content/courses.json.</p></div>';
      H.done(el); H.reveal(el);
    }).catch(function (e) { H.showError(el, e.message, load); });
  }
  load();
})();
