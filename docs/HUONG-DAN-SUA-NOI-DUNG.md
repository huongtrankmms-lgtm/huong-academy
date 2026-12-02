# Hướng dẫn sửa nội dung (dành cho giảng viên)

Mọi chữ, link video, link tài liệu đều nằm trong thư mục `content/`. Bạn **không cần sửa HTML hay JavaScript**.

Từ 02/12/2026, **môn học, bài học, slide, video và tài liệu** được sửa trong một file Google Sheet, không cần GitHub.

## Cách sửa chính: Google Sheet "HUONG ACADEMY – Nội dung website"
Link: https://docs.google.com/spreadsheets/d/1256xnjovqUhDdMq7bR-f2ZMEbU0YcnRB9tg6CmJm18Q/edit

1. Mở file, sửa như Excel. Tab **HUONG_DAN** trong file giải thích từng cột.
2. Tab **MON_HOC**: mỗi dòng một môn. Tab **BAI_HOC**: mỗi dòng một bài (thứ tự dòng = thứ tự bài). Tab **TAI_LIEU**: slide, video, tài liệu của môn (hiện cả ở trang Media).
3. Chờ khoảng 1–5 phút rồi tải lại trang web là thấy thay đổi.
4. Ẩn một môn/bài: ghi `Không` ở cột `hien`.
5. File Sheet phải chia sẻ **Bất kỳ ai có đường liên kết – Người xem**. Slide/tài liệu trên Drive muốn sinh viên mở được cũng phải chia sẻ như vậy.
6. Slide PDF của môn Kỹ thuật in nằm sẵn trên web (`assets/docs/printing/bai-1.pdf` … `bai-7.pdf`). Muốn thay slide: tải file PDF mới lên GitHub đúng tên cũ, hoặc dán link Google Drive (đã chia sẻ) vào cột `link_slide`.

Nếu web không đọc được Sheet (mất mạng, file bị đổi quyền), web tự dùng bản dự phòng trong `content/*.json`. Bản dự phòng chỉ cập nhật khi tải phiên bản web mới lên GitHub.

Kỹ thuật: mã Sheet nằm ở `assets/js/config.js` (`contentSheetId`), bộ đọc ở `assets/js/sheet.js` (đọc tab qua `docs.google.com/.../gviz/tq?tqx=out:csv`). Để trống `contentSheetId` thì web quay về đọc `content/*.json` như trước.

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

Ảnh hiện tại (`hero-huong.jpg`) là ảnh thương hiệu HUONG ACADEMY của giảng viên, đã cắt bỏ dòng chữ phía trên vì trang đã có sẵn tiêu đề.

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
