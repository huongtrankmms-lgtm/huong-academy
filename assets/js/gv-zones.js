/* =========================================================
   HUONG ACADEMY – Góc giảng viên: BỐ CỤC CHIA VÙNG (05/12/2026)
   Không bỏ, không viết lại phần nào: chỉ GOM các khối đang có vào 5 vùng
   rõ ràng + thanh chọn vùng ở đầu trang. Mọi nút giữ nguyên chức năng.
   Bật: mặc định từ khi cô duyệt; xem bố cục cũ: thêm ?bo-cuc=cu vào link.
   ========================================================= */
(function () {
  "use strict";
  var ZONES = [
    { id: "vung-tren-lop", icon: "🎓", title: "TRÊN LỚP", sub: "Điểm danh · Mở bài · Game · Trình chiếu · Công cụ" },
    { id: "vung-bai-tap", icon: "📝", title: "BÀI TẬP & ĐIỂM", sub: "Mở nộp bài · Xem bài nộp · Chấm · Công bố điểm" },
    { id: "vung-thong-bao", icon: "📣", title: "THÔNG BÁO", sub: "Đăng tin cho lớp · Sửa · Ẩn · Xóa" },
    { id: "vung-quan-ly", icon: "✏️", title: "QUẢN LÝ NỘI DUNG", sub: "Thêm · Sửa · Xóa bài học" },
    { id: "vung-khac", icon: "🔗", title: "LINK & GOOGLE", sub: "Link sinh viên · Thoát · Sheet, Drive (ít dùng)", closed: true }
  ];
  window.HA_ZONES_DEFAULT = true; // cô duyệt 05/12/2026 12:03
  function enabled() {
    if (/[?&]bo-cuc=cu\b/.test(location.search)) return false;
    return window.HA_ZONES_DEFAULT === true || /[?&]bo-cuc=moi\b/.test(location.search);
  }
  // khối nào thuộc vùng nào (dựa vào id / class / tiêu đề đang có)
  function zoneOf(el, last) {
    var cl = el.classList, id = el.id;
    if (cl.contains("gv-dash")) return "top";
    if (id === "gv-notice-box") return "vung-thong-bao";
    if (id === "gv-ql") return "vung-quan-ly";
    if (cl.contains("gv-edit") || cl.contains("gv-share")) return "vung-khac";
    if (id === "gv-qr-box" || id === "gv-games-box") return "vung-tren-lop";
    if (cl.contains("section-head")) {
      var t = (el.textContent || "").toUpperCase();
      if (/NỘP BÀI|CHẤM/.test(t)) return "vung-bai-tap";
      if (/TÀI LIỆU/.test(t)) return "vung-khac";
      return "vung-tren-lop";
    }
    return last;
  }
  function apply(root) {
    if (!root || !enabled() || root.querySelector(".gv-zones")) return;
    var kids = Array.prototype.slice.call(root.children), last = "vung-tren-lop", buckets = {}, top = [];
    ZONES.forEach(function (z) { buckets[z.id] = []; });
    kids.forEach(function (el) {
      var z = zoneOf(el, last);
      if (el.classList.contains("section-head")) last = z;
      if (z === "top") top.push(el); else buckets[z].push(el);
    });
    var nav = document.createElement("nav");
    nav.className = "gv-zone-nav"; nav.setAttribute("aria-label", "Các vùng của Góc giảng viên");
    nav.innerHTML = ZONES.map(function (z, i) {
      return '<a href="#' + z.id + '" data-zone="' + z.id + '"><span class="gv-zn-i" aria-hidden="true">' + z.icon + "</span><b>" + (i + 1) + ". " + z.title + "</b></a>";
    }).join("");
    var wrap = document.createElement("div");
    wrap.className = "gv-zones";
    ZONES.forEach(function (z, i) {
      var sec = document.createElement(z.closed ? "details" : "section");
      sec.className = "gv-zone"; sec.id = z.id;
      var headHTML = '<span class="gv-zone-n">' + (i + 1) + '</span><span class="gv-zone-t"><b>' + z.icon + " " + z.title + "</b><small>" + z.sub + "</small></span>";
      var head = document.createElement(z.closed ? "summary" : "div");
      head.className = "gv-zone-head"; head.innerHTML = headHTML + (z.closed ? '<span class="gv-zone-more">BẤM ĐỂ MỞ</span>' : "");
      sec.appendChild(head);
      var body = document.createElement("div"); body.className = "gv-zone-body";
      buckets[z.id].forEach(function (el) { body.appendChild(el); });
      sec.appendChild(body);
      wrap.appendChild(sec);
    });
    root.innerHTML = "";
    top.forEach(function (el) { root.appendChild(el); });
    root.appendChild(nav);
    root.appendChild(wrap);
    nav.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-zone]"); if (!a) return;
      var t = document.getElementById(a.getAttribute("data-zone"));
      if (t && t.tagName === "DETAILS") t.open = true;
    });
    // tô sáng vùng đang xem trên thanh chọn vùng
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          Array.prototype.forEach.call(nav.children, function (a) { a.classList.toggle("on", a.getAttribute("data-zone") === en.target.id); });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      Array.prototype.forEach.call(wrap.children, function (s) { io.observe(s); });
    }
  }
  window.HA_ZONES = { apply: apply, enabled: enabled };
})();
