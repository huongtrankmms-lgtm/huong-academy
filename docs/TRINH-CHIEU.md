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
Công cụ ở thư mục dự án `site/trinh-chieu/tools/` (không đưa lên GitHub):
1. `build_present.py bai.pptx out/<id> 1600` – LibreOffice dựng ảnh từng bước click.
   Cần font của bài (Raleway…) cài trong máy dựng. Hiện hỗ trợ hiệu ứng xuất hiện (entrance);
   mọi kiểu xuất hiện đều được chiếu thành "bay lên từ dưới".
2. `encrypt_deck.py out/<id> assets/present/<môn>/<id> <MÃ GIẢNG VIÊN>` → 2 file: meta.json + pack.bin (ít file để tải lên GitHub web)
3. Thêm dòng `"<môn>/<id>": {...}` vào `assets/present/index.json`.

## File liên quan
present/index.html · assets/js/present.js · assets/css/present.css · assets/present/** ·
nút trong assets/js/lesson.js (hàm addPresentButton).
