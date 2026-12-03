/* HUONG ACADEMY – Trang Games: danh sách bộ câu hỏi theo môn */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc;
  var box = $("#sets");
  function load() {
    H.showLoading(box, "Đang tải các bộ trò chơi…");
    Promise.all([G.load(), H.getCourses().catch(function () { return []; })]).then(function (res) {
      H.done(box);
      var sets = res[0].sets || [], courses = res[1];
      if (!sets.length) { box.innerHTML = '<div class="state soon"><h3>Chưa có bộ trò chơi nào</h3><p style="margin:0">Giảng viên thêm câu hỏi vào Google Sheet "HUONG ACADEMY – Trò chơi" là bộ mới hiện ở đây.</p></div>'; return; }
      var order = courses.map(function (c) { return c.id; });
      var groups = {};
      sets.forEach(function (s) { (groups[s.course] = groups[s.course] || []).push(s); });
      var keys = Object.keys(groups).sort(function (a, b) {
        var ia = order.indexOf(a), ib = order.indexOf(b);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
      });
      box.innerHTML = keys.map(function (k) {
        var c = courses.filter(function (x) { return x.id === k; })[0];
        return '<div class="course-block"><h2>' + esc(c ? c.title : "Chung") + '</h2><div class="set-list">' +
          groups[k].map(function (s) {
            var n = s.questions.length, tf = s.questions.filter(function (q) { return q.type === "tf"; }).length;
            var kind = tf === n ? "Đúng/Sai" : tf ? "4 đáp án + Đúng/Sai" : "4 đáp án";
            var best = Number(H.store.get("best." + s.id, "0"));
            return '<a class="card set-card tilt" href="play.html?bo=' + encodeURIComponent(s.id) + '"><h3>' + esc(s.title) + '</h3><div class="meta"><span>' + n + " câu</span><span>" + kind + "</span>" +
              (best ? "<span>🏆 " + best.toLocaleString("vi-VN") + "</span>" : "") + '</div><span class="go">Chơi ngay →</span></a>';
          }).join("") + "</div></div>";
      }).join("");
      H.reveal(box);
    }).catch(function () {
      H.showError(box, "Không tải được danh sách trò chơi.", load);
    });
  }
  load();
})();
