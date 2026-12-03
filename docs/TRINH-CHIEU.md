# Trình chiếu bài giảng có hiệu ứng (chỉ giảng viên)

## Cô dùng thế nào
1. Có bản trình chiếu cho Kỹ thuật in Bài 1–7 và Bao bì Bài 1–6. Mở trang bài học trên máy ở lớp.
2. Lần đầu trên một máy: mở `present/index.html?course=printing&id=in-04`
   (hoặc trang bài học có thêm `&gv=1`), nhập **mã giảng viên**, để tick "Ghi nhớ trên máy này".
   Từ đó trên máy này, trang bài học có nút **▶ Trình chiếu**.
3. Bấm **F** để toàn màn hình. Remote / mũi tên phải / PageDown: hiện ý tiếp theo, hết ý thì sang slide.
   Mũi tên trái / PageUp: lùi. **B**: màn đen. Gõ số + Enter: nhảy tới slide. **?**: xem phím tắt.

Sinh viên không thấy nút, và có link cũng không xem được: ảnh slide được mã hóa (AES-256-GCM,
khóa sinh từ mã giảng viên bằng PBKDF2 250.000 vòng). Mã giảng viên KHÔNG nằm trong repo.

## Thêm một bài mới (người làm kỹ thuật)
Công cụ ở `tools/present/` (thường không cần làm tay nữa, xem mục Tự cập nhật):
1. `build_present.py bai.pptx out/<id> 1600` – LibreOffice dựng ảnh từng bước click.
   Cần font của bài (Raleway…) cài trong máy dựng. Hiện hỗ trợ hiệu ứng xuất hiện (entrance);
   mọi kiểu xuất hiện đều được chiếu thành "bay lên từ dưới".
2. `encrypt_deck.py out/<id> assets/present/<môn>/<id> <MÃ GIẢNG VIÊN>` → meta.json + pack-…-N.bin
3. Thêm dòng `"<môn>/<id>": {...}` vào `assets/present/index.json`.

## Tự cập nhật khi cô sửa PPT (không cần Claude)
**Cô chỉ cần:** sửa bài PPT rồi đưa bản mới vào thư mục Google Drive
**"HUONG ACADEMY – PPT TRÌNH CHIẾU (riêng tư)"** (thư mục con *Kỹ thuật in* hoặc *Bao bì*).
- Cách gọn nhất: trong Drive, bấm chuột phải vào file cũ → *Quản lý phiên bản* (Manage versions) → *Tải phiên bản mới lên*.
- Hoặc kéo file mới vào thư mục. Tên file phải có chữ **"Bài N"** (Bai 4, BÀI 4…). Nếu có 2 file cùng "Bài 4", máy lấy file mới hơn.
- Bài mới (vd "Bài 8") cũng tự có bản trình chiếu.

Khoảng 10–20 phút sau (bài lớn có thể 30–40 phút) web tự có bản trình chiếu mới. Không sửa gì thì không chạy gì.
Thư mục này **riêng tư**: đừng chia sẻ công khai (sinh viên không được tải PPT gốc).

**Cách hoạt động (người làm kỹ thuật):**
1. `.github/workflows/present-sync.yml` chạy 10 phút/lần trên GitHub (miễn phí cho repo công khai).
2. `tools/present/sync.py check` hỏi Apps Script trong tài khoản Google của cô (`tools/present/apps-script/Code.gs`,
   web app "Execute as me / Anyone") danh sách PPT + md5. So với `tools/present/state.json`: không đổi → dừng (vài giây).
3. Có đổi → cài LibreOffice + font trong `tools/present/fonts/` (OFL), tải PPT qua Apps Script, chạy
   `build_present.py` → `shrink_deck.py` (WebP 1280px q55) → `encrypt_deck.py`, cập nhật `assets/present/index.json`, commit lên main.
4. Không có secret nào trên GitHub: Apps Script chỉ trả lời khi GitHub gửi kèm token OIDC (ký RS256) của đúng repo
   `huongtrankmms-lgtm/huong-academy`, nhánh main. Mã giảng viên nằm trong Apps Script của cô.
5. Tên file pack đổi mỗi lần dựng (`pack-<mã>-N.bin`) nên trình duyệt không dùng nhầm bản cũ trong bộ nhớ đệm.
6. Dựng lại bằng tay: GitHub → Actions → "Tự cập nhật trình chiếu" → Run workflow (ô force: `printing/in-04` hoặc `all`).
7. Thêm môn: thêm dòng vào `tools/present/config.json` (`courses`) và tạo thư mục con cùng tên trên Drive.

## File liên quan
present/index.html · assets/js/present.js · assets/css/present.css · assets/present/** ·
nút trong assets/js/lesson.js (hàm addPresentButton).


## Một mã duy nhất (03/12/2026)
- Trình chiếu dùng CHUNG mã Góc giảng viên (`ha.gv`). Máy đã đăng nhập Góc giảng viên thì bấm ▶ Trình chiếu là mở thẳng, không hỏi mã.
- Mã khoá slide do Apps Script "Tu cap nhat trinh chieu" giữ (`TEACHER_CODE`) và phải trùng mã trong Cổng nội dung.
- Đổi mã: sửa `TEACHER_CODE` trong Apps Script đó + triển khai phiên bản mới. `sync.py check` tự thấy bài nào không mở được bằng mã mới
  và khoá lại (dựng lại) tối đa 5 bài mỗi lần chạy, 10 phút/lần, cho tới khi hết.
