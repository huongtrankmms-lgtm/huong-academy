/* Link XEM THỬ (?xem=mã): chỉ trong THẺ trình duyệt này. Máy nào (kể cả máy giảng viên) mở link
   cũng thấy đúng như người xem thử: bỏ qua mã giảng viên, vé bài, chế độ SINH VIÊN đã lưu (chỉ đọc, không xóa).
   ?xem=0 để thoát. */
(function () {
  try {
    var x = new URLSearchParams(location.search).get("xem");
    try { localStorage.removeItem("ha.xem"); } catch (e) {} // bản cũ lưu lâu dài: bỏ
    if (x === "0") sessionStorage.removeItem("ha.xem");
    else if (x && /^[\w-]{20,64}$/.test(x)) sessionStorage.setItem("ha.xem", x);
    if (!sessionStorage.getItem("ha.xem")) return;
    window.HA_GUEST = true;
    var HIDE = { "ha.gv": 1, "ha.pv": 1, "ha.asStudent": 1, "ha.passes": 1 };
    var orig = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) { return HIDE[k] ? null : orig.call(this, k); };
  } catch (e) {}
})();
/* =========================================================
   HUONG ACADEMY – Cấu hình chung
   Đợt 1: chưa dùng Supabase. Đợt 2 chỉ cần điền 2 dòng
   supabaseUrl / supabasePublishableKey và bật các "features".
   KHÔNG BAO GIỜ đặt service_role key hay khóa bí mật ở đây
   (file này công khai trên GitHub).
   ========================================================= */
window.HA_CONFIG = {
  wave: 1,
  siteName: "HUONG ACADEMY",
  // Mã Google Sheet chứa nội dung (môn học, bài học, tài liệu). Giảng viên sửa Sheet là web tự cập nhật.
  // Sheet phải chia sẻ "Bất kỳ ai có đường liên kết – Người xem". Để trống "" = dùng các file content/*.json.
  contentSheetId: "1eR433X4ddvZlGn4_L5z0P9754qtMr7fsQScr7eoRIhc",
  // Mã Google Sheet "HUONG ACADEMY – Trò chơi" (tab TRO_CHOI, mỗi dòng một câu hỏi). Để trống "" = dùng content/games.json.
  gamesSheetId: "1hDoGQecR1fkBwJt00_slGkMpX96vib41BL0ytUKF9ho",
  // Đợt 2: Project URL + publishable (anon) key của Supabase
  // Link /exec của "Cổng nội dung" (Apps Script của giảng viên, tools/cong-noi-dung/Code.gs).
  // Có link này: web đọc nội dung qua cổng, bài chưa mở bị khóa thật trên máy chủ Google.
  contentGateUrl: "https://script.google.com/macros/s/AKfycbyPR78dviklD-wTK6kHz23t3O_NugAUde4-O3s007ngULSLQMeWK37rHQe6XxA0RIzzxA/exec",
  supabaseUrl: "",
  supabasePublishableKey: "",
  // Thư viện supabase-js: phiên bản cố định + mã kiểm tra SRI (chỉ nạp khi Đợt 2 bật).
  // Mã băm tính từ gói npm @supabase/supabase-js@2.45.4 (dist/umd/supabase.js), giống file jsDelivr phục vụ.
  // Nâng phiên bản = đổi cả url lẫn integrity, rồi kiểm thử lại.
  supabaseJs: {
    url: "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js",
    integrity: "sha384-0w2KAL2YHP6wKOkUDzkCDGgVvfmHnj02DHeQ6XcHOgTfFsGyonKOpShMH1x6nk9o"
  },
  // Bật dần theo từng đợt (mục 10 của TDD v3)
  features: {
    games: true,        // Đợt 2: quiz MCQ, Đúng/Sai, Timed Challenge (chơi không cần tài khoản)
    xp: false,          // Đợt 2: XP, cấp độ, huy hiệu, bảng xếp hạng
    profile: false,     // Đợt 2: hồ sơ ẩn danh, mã lớp, mã khôi phục
    assignments: false, // Đợt 3: bài tập, giữa kỳ, cuối kỳ
    teacher: false      // Đợt 2 tối thiểu, Đợt 3 đầy đủ
  },
  music: {
    src: "assets/audio/bg-music.mp3",
    volume: 0.35
  }
};
