# Hướng dẫn sửa nội dung (dành cho giảng viên)

Mọi chữ, link video, link tài liệu đều nằm trong thư mục `content/`. Bạn **không cần sửa HTML hay JavaScript**.

Từ 02/12/2026, **môn học, bài học, slide, video và tài liệu** được sửa trong một file Google Sheet, không cần GitHub.

## Mọi thứ ở 1 nơi: thư mục Google Drive "HUONG ACADEMY"
Link: https://drive.google.com/drive/folders/15bHJfw5ommfW73v8FWR0Pj_KRkI8Zy3W
Trong thư mục có file Sheet nội dung (bản chính) và slide PDF của từng bài (mỗi môn một thư mục con). Thư mục chia sẻ **Bất kỳ ai có đường liên kết – Người xem**, nên file nào đặt vào đây sinh viên cũng xem được.
- **Thay slide một bài:** chuột phải vào file PDF trên Drive → **Quản lý phiên bản** → **Tải phiên bản mới lên**. Link giữ nguyên, không phải sửa Sheet; khoảng 5 phút sau web hiện slide mới.
- **Thêm slide mới:** tải PDF vào thư mục môn → chuột phải → Chia sẻ → Sao chép đường liên kết → dán vào cột `link_slide` (BAI_HOC) hoặc `link` (TAI_LIEU).
- GitHub chỉ cần khi đổi giao diện hay tính năng.

## Cách sửa chính: Google Sheet "HUONG ACADEMY – Nội dung website"
Link: https://docs.google.com/spreadsheets/d/1eR433X4ddvZlGn4_L5z0P9754qtMr7fsQScr7eoRIhc/edit

1. Mở file, sửa như Excel. Tab **HUONG_DAN** trong file giải thích từng cột.
2. Tab **MON_HOC**: mỗi dòng một môn. Tab **BAI_HOC**: mỗi dòng một bài (thứ tự dòng = thứ tự bài). Tab **TAI_LIEU**: slide, video, tài liệu của môn (hiện cả ở trang Media). Tab **BAI_TAP**: trang Bài tập & Thi.
3. Chờ khoảng 1–5 phút rồi tải lại trang web là thấy thay đổi.
4. Ẩn một môn/bài: ghi `Không` ở cột `hien`.
5. **Cuối buổi: QR điểm danh + mở bài (từ 03/12/2026):** vào Góc giảng viên (`/giao-vien/`), bấm **QR CUỐI BUỔI** ở bài vừa dạy → chiếu mã QR + PIN trong 5 phút. Sinh viên quét, nhập MSSV + họ tên là được điểm danh (tab DIEM_DANH) và mở bài, tải PDF. Mỗi lần bấm là mã mới. Muốn mở cho cả lớp (kể cả bạn vắng) thì dùng cột `mo_cho_sv` như dưới.
5b. **Mở bài cho cả lớp:** bấm nút **🔓 MỞ CẢ LỚP** / **🔒 KHÓA LẠI** cạnh bài ở Góc giảng viên, hoặc sửa cột `mo_cho_sv` ở tab BAI_HOC. Chỉ chữ `Có` mới mở; ô **trống hoặc gõ sai đều coi là KHÓA** (từ 03/12/2026).
5c. **Điểm danh tay** (bạn không mang điện thoại): trên màn hình QR hoặc danh sách điểm danh bấm **+ ĐIỂM DANH TAY**, gõ MSSV + họ tên. Danh sách mỗi buổi có nút **TẢI EXCEL (CSV)**.
5d. **Danh sách lớp (không bắt buộc):** thêm tab `DANH_SACH` với 3 cột `mssv | ho_ten | lop`. Có tab này thì chỉ MSSV trong danh sách mới điểm danh được, và tên lấy đúng theo danh sách.
5e. **Thông báo trang chủ:** thêm tab `THONG_BAO` với cột `noi_dung | ngay | hien`. Tối đa 3 dòng đầu hiện ở Trang chủ; ghi `Không` ở `hien` để tắt.
5g. **Khu XU HƯỚNG ở Trang chủ (từ 04/12/2026):** ở tab **TAI_LIEU**, thêm một dòng mới ở cuối: `ma_mon` = `xu-huong`, `loai` = `Video` (link YouTube) hoặc `Bài viết` (link trang báo, tạp chí), `tieu_de` = tên hiện trên thẻ, `link` = đường link, `ghi_chu` = một câu mô tả ngắn. Dòng ở **cuối cùng hiện đầu tiên** (mới nhất lên trước). Bỏ một mục: ghi `Không` ở cột `hien` hoặc xóa dòng. Không còn dòng `xu-huong` nào thì khu này tự ẩn. Thêm 2 cột không bắt buộc: `chu_de` (vd: In ấn, Bao bì, POSM, Màu sắc; trang XU HƯỚNG tự tạo nút lọc theo chủ đề) và `thoi_luong` (vd: 6:41). Trang chủ hiện 4 mục mới nhất + nút XEM TẤT CẢ; trang **XU HƯỚNG** (menu ngay sau Trang chủ) hiện tất cả. Video ở khu này tự bật phụ đề (ưu tiên tiếng Việt). Sinh viên thấy ngay khi vào Trang chủ, không cần mở bài.
5f. **Sao lưu:** mỗi Chủ nhật 22h cổng tự chép Sheet vào thư mục Drive "HUONG ACADEMY – Sao lưu Sheet" (giữ 10 bản gần nhất).
6. **Bài tập & Thi:** tab **BAI_TAP**, mỗi dòng một bài tập. Cột `loai`: Nhóm / Cá nhân / Giữa kỳ / Cuối kỳ. `so_bai`: bài học liên quan (bài chưa mở thì bài tập cũng khoá). **Đề thi (Giữa kỳ / Cuối kỳ) luôn khoá**, sinh viên chỉ thấy tên + "Chưa mở", cho tới khi cô thêm cột `mo_cho_sv` vào tab BAI_TAP và ghi **Có** ở dòng đề đó. Ghi **Không** để khoá một bài tập bất kỳ. Khi đề thi còn khoá, phần "Nhiệm vụ" của bài gắn kèm cũng được ẩn. `ty_le`: trọng số điểm, `han_nop`: hạn nộp (ghi dạng 20/12/2026 thì trang tự đếm "còn N ngày"). Dán link đề (PDF/Drive) vào `link_de`, link Google Form hoặc thư mục Drive nộp bài vào `link_nop` thì trang hiện nút "Xem đề", "Nộp bài".
7. Khi đã cài Cổng nội dung: Sheet và thư mục PDF để **riêng tư** (cổng tự khóa mỗi giờ), web đọc qua cổng. Chưa cài cổng: Sheet phải chia sẻ **Bất kỳ ai có đường liên kết – Người xem**. Slide/tài liệu trên Drive muốn sinh viên mở được cũng phải chia sẻ như vậy.
8. Slide PDF (Kỹ thuật in, Bao bì) nằm trong thư mục Drive "HUONG ACADEMY" (xem mục trên). Bản cũ trong `assets/docs/` của repo không còn được dùng.

Nếu web không đọc được Sheet (mất mạng, file bị đổi quyền), web tự dùng bản dự phòng trong `content/*.json`. Bản dự phòng chỉ cập nhật khi tải phiên bản web mới lên GitHub.

Kỹ thuật: mã Sheet nằm ở `assets/js/config.js` (`contentSheetId`), bộ đọc ở `assets/js/sheet.js` (đọc tab qua `docs.google.com/.../gviz/tq?tqx=out:csv`). Để trống `contentSheetId` thì web quay về đọc `content/*.json` như trước.

## Thu bài và chấm điểm (tab BAI_TAP, NOP_BAI)
- Mỗi bài tập/bài thi là 1 dòng ở tab `BAI_TAP`; cột `ma_bt` do hệ thống tự điền, không cần sửa.
- Thu bài: Góc giảng viên → NỘP BÀI & CHẤM ĐIỂM → MỞ NỘP BÀI → chiếu mã. Chấm: bấm BÀI NỘP, gõ điểm và nhận xét. Muốn sinh viên xem điểm: CÔNG BỐ ĐIỂM.
- Tab `NOP_BAI` là sổ nộp bài (tự tạo). Có thể sửa điểm/nhận xét ngay trong Sheet; không xóa cột `ma_nop`, `ma_bien_nhan`.

## Trò chơi: Google Sheet "HUONG ACADEMY – Trò chơi"
- Nằm trong thư mục Drive HUONG ACADEMY. Tab **TRO_CHOI**: mỗi dòng là một câu hỏi. Các dòng cùng `ten_bo` = cùng một trò chơi.
- `loai`: *4 đáp án* hoặc *Đúng/Sai*. `dap_an_dung`: A, B, C, D (hoặc Đúng / Sai). `giay`: số giây đếm ngược của câu đó (5–240, để trống = 20 giây), dùng cho cả Luyện tập và Thử thách. Trên máy giảng viên (đã nhập mã), màn chọn chế độ có thêm ô **Giây mỗi câu** (10–90 giây) để đổi nhanh cho cả lượt chơi. `hien`: ghi *Không* để ẩn câu.
- Sửa chữ, thêm dòng, xóa dòng → khoảng 1 phút sau tải lại trang Games là thấy.
- Có sẵn câu hỏi ở Kahoot, Blooket, Word: vào web → Games → **Thêm bộ câu hỏi**, dán vào, bấm Sao chép rồi dán vào dòng trống đầu tiên của tab TRO_CHOI.

## Cách cũ: sửa file JSON trên GitHub (chỉ còn dùng cho Trang chủ `content/home.json`)
1. Mở repo trên GitHub → vào thư mục `content/` → bấm vào file cần sửa (ví dụ `printing.json`).
2. Bấm biểu tượng **cây bút** (Edit this file).
3. Sửa chữ **bên trong dấu ngoặc kép**. Giữ nguyên dấu `"`, dấu `,`, dấu `[ ]` và `{ }`.
4. Bấm **Commit changes**. Sau 1–2 phút trang web tự cập nhật.

> Nếu lỡ làm sai dấu, trang sẽ báo “File nội dung bị sai định dạng JSON” kèm tên file. Mở lại file, kiểm tra dấu phẩy và dấu ngoặc kép, hoặc vào tab *History* để khôi phục bản trước.

Mẹo: viết `**chữ**` để in đậm.

## File nào chứa gì
| File | Nội dung |
| --- | --- |
| `content/home.json` | Trang chủ: tiêu đề HUONG ACADEMY, nhãn PERSONAL LMS, ảnh lớn, câu “One platform. All your classrooms.”, nút, 3 ô công cụ (Media, Games, Timer) |
| `content/courses.json` | Danh sách lớp học (số môn tùy ý): tên, mô tả ngắn, ảnh bìa |
| `content/printing.json` (và `packaging.json`, `posm.json`) | Trang môn: giới thiệu, mục tiêu, chương và bài, slide, video, hình, tài liệu đọc, giữa kỳ, cuối kỳ, rubric |
| `content/printing/p1-01.json` … | Từng bài học: mục tiêu, video, nội dung, hình, PDF, nhiệm vụ |
| `content/media.json` | Thư viện Media |

## Thêm hoặc bớt một môn học
Bạn dạy bao nhiêu môn cũng được. Ba môn đang có (Kỹ thuật in, Thiết kế bao bì, Vật phẩm điểm bán) chỉ là **môn mẫu**.
1. Mở `content/courses.json`, thêm một khối vào danh sách `courses`:
   ```json
   { "id": "typography", "code": "Typography", "title": "Nghệ thuật chữ", "short": "Mô tả ngắn hiện trên thẻ.", "cover": "assets/img/cover-printing.svg", "lessons": 4, "weeks": 15 }
   ```
   `id` chỉ gồm chữ thường không dấu, số và dấu gạch ngang.
2. Sao chép `content/printing.json` thành `content/typography.json` (trùng `id`) và sửa nội dung; tạo thư mục `content/typography/` cho các bài học.
3. Bớt môn: xóa khối của môn đó trong `courses.json`. Môn sẽ biến mất khỏi Trang chủ, trang Môn học, Media và chân trang.
4. Dòng `"sample": true` hiện nhãn “Nội dung mẫu” trên thẻ; xóa dòng này khi đã thay nội dung thật.
5. (Không bắt buộc) `"badge": "Chuyên gia Typography"`: tên huy hiệu “Chuyên gia môn” sinh viên nhận ở Đợt 2. Bỏ trống thì trang tự ghép “Chuyên gia ” + tên môn.

## Đổi ảnh lớn ở Trang chủ
Tải ảnh của bạn (ảnh ngang, rộng khoảng 1600px, dưới 400 KB) vào `assets/img/`, rồi sửa `"image": "assets/img/ten-anh.jpg"` trong `content/home.json`. Trên máy tính ảnh hiển thị dạng màn ảnh rộng (khoảng 2,35:1), trên điện thoại cắt hai bên thành 16:9, nên đặt nội dung chính ở giữa ảnh. Nếu ảnh bị lỗi, trang tự dùng lại hình vẽ sẵn `assets/img/hero.svg`.

Ảnh hiện tại (`hero-huong-v10.webp`, kèm bản `.jpg` dự phòng; thay từ 03/12/2026, bản sắc tím) là ảnh thương hiệu HUONG ACADEMY của giảng viên, đã cắt bỏ dòng chữ phía trên vì trang đã có sẵn tiêu đề.

## Ví dụ: sửa một bài học
Mở `content/printing/p1-01.json`:
```json
"title": "Bốn phương pháp in: Offset, Flexo, Gravure, Digital",
"duration": "45 phút",
```
Đổi chữ trong ngoặc kép rồi Commit.

Một mục nội dung (section) trong bài:
```json
{
  "heading": "Tiêu đề mục",
  "paragraphs": ["Đoạn văn thứ nhất.", "Đoạn văn thứ hai."],
  "bullets": ["Ý 1", "Ý 2"],
  "image": { "src": "assets/img/ten-hinh.jpg", "caption": "Chú thích hình" },
  "callout": "**Mẹo:** một dòng nhấn mạnh."
}
```
Các phần `bullets`, `image`, `callout` có thể bỏ nếu không cần.

## Thêm một bài học mới
1. Trong file môn (ví dụ `printing.json`), thêm một dòng vào danh sách `lessons` của chương:
   `{ "id": "p2-03", "title": "Tên bài", "summary": "Mô tả ngắn", "duration": "40 phút" }`
2. Tạo file mới `content/printing/p2-03.json` (sao chép một bài có sẵn rồi sửa).
   `id` chỉ dùng chữ không dấu, số và dấu gạch ngang, và phải trùng tên file.

## Video YouTube
Dán link video vào `"youtube": "https://www.youtube.com/watch?v=…"`. Video phải để **Công khai** hoặc **Không công khai (unlisted)** mới nhúng được.

## PDF và slide
- **Cách 1 (khuyên dùng cho file nhỏ):** tải file PDF vào `assets/docs/` (GitHub: *Add file → Upload files*), rồi ghi `"url": "assets/docs/ten-file.pdf"`.
- **Cách 2: Google Drive.** Mở file trên Drive → Chia sẻ → *Bất kỳ ai có đường liên kết đều xem được* → Sao chép link → dán vào `"url"`. Link Google Slides, Docs cũng dùng được.
  Nếu quên bật chia sẻ, trang sẽ hiện ghi chú nhắc sinh viên báo giảng viên.
- Trong `printing.json` có một link Drive **mẫu** (không có thật) để minh họa cách trang báo lỗi. Hãy thay bằng link thật hoặc xóa dòng đó.

## Hình ảnh
Nén hình dưới 300 KB (ví dụ bằng squoosh.app), tải lên `assets/img/`, rồi ghi `"src": "assets/img/ten-hinh.jpg"`.

## Nhạc nền
Thay file `assets/audio/bg-music.mp3` bằng file nhạc không lời khác (giữ đúng tên file, nên dưới 1 MB). Nhạc luôn **tắt khi mở trang**, sinh viên tự bật bằng nút nốt nhạc.

## Những gì KHÔNG được đưa lên repo
Repo là công khai. Không đưa lên: đáp án quiz, danh sách sinh viên, điểm, mật khẩu, khóa bí mật.
