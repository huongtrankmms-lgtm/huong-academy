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
    { id: "vung-khac", icon: "🔗", title: "LINK & GOOGLE", sub: "Link sinh viên · Thoát · Sheet, Drive (ít dùng)" }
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
  var KEY = "ha.gvZonesOpen", openSet;
  try { openSet = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { openSet = null; }
  if (!openSet || typeof openSet !== "object") openSet = { "vung-tren-lop": true };
  function saveOpen() { try { localStorage.setItem(KEY, JSON.stringify(openSet)); } catch (e) {} }
  function reveal(el) {
    var z = el && el.closest && el.closest("details.gv-zone");
    if (z && !z.open) z.open = true;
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
      // vùng nào cũng đóng / mở được; máy nhớ vùng cô đang mở (lần đầu: chỉ mở vùng 1)
      var sec = document.createElement("details");
      sec.className = "gv-zone"; sec.id = z.id;
      if (openSet[z.id]) sec.open = true;
      sec.addEventListener("toggle", function () { openSet[z.id] = sec.open; saveOpen(); });
      var headHTML = '<span class="gv-zone-n">' + (i + 1) + '</span><span class="gv-zone-t"><b>' + z.icon + " " + z.title + "</b><small>" + z.sub + "</small></span>";
      var head = document.createElement("summary");
      head.className = "gv-zone-head"; head.innerHTML = headHTML + '<span class="gv-zone-more"></span>';
      sec.appendChild(head);
      var body = document.createElement("div"); body.className = "gv-zone-body";
      buckets[z.id].forEach(function (el) { body.appendChild(el); });
      var foot = document.createElement("div"); foot.className = "gv-zone-foot";
      foot.innerHTML = '<button type="button" class="btn btn-ghost gv-zone-close">▲ THU GỌN</button>';
      foot.firstChild.addEventListener("click", function () { sec.open = false; sec.scrollIntoView({ block: "start" }); });
      body.appendChild(foot);
      sec.appendChild(body);
      wrap.appendChild(sec);
    });
    root.innerHTML = "";
    top.forEach(function (el) { root.appendChild(el); });
    root.appendChild(nav);
    root.appendChild(wrap);
    // bấm link tới một chỗ nằm trong vùng đang đóng (thanh chọn vùng, ô số liệu, nút THÊM · SỬA · XÓA…): tự mở vùng đó
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      reveal(document.getElementById(a.getAttribute("href").slice(1)));
    }, true);
    if (location.hash) reveal(document.getElementById(location.hash.slice(1)));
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
  window.HA_ZONES = { apply: apply, enabled: enabled, reveal: reveal };
})();
