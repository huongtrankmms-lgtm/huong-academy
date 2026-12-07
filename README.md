# HUONG ACADEMY – Teaching Hub

> **Người hoặc AI tiếp quản: đọc [`docs/BAN-GIAO-KY-THUAT.md`](docs/BAN-GIAO-KY-THUAT.md) trước tiên.** Phần dưới đây là mô tả ban đầu (Đợt 1), một số chỗ đã cũ.

**Personal LMS** – One platform. All your classrooms. Website học tập cá nhân cho mọi lớp học của giảng viên; số môn tùy ý, thêm/bớt trong `content/courses.json` (3 môn hiện có là môn mẫu).
Thiết kế theo *Tài liệu thiết kế kỹ thuật v3* (TDD v3, 02/12/2026).

**Trạng thái: Đợt 1** – Trang chủ, 3 trang môn học, Media, Timer, nhạc nền. Chưa dùng Supabase.

## Công nghệ
- HTML5, CSS3, JavaScript thuần. Không framework, không bước build.
- Hosting: GitHub Pages (repo công khai, không chứa khóa bí mật hay dữ liệu sinh viên).
- Video: YouTube (nhúng khi bấm phát). Tài liệu: PDF trong repo hoặc Google Drive.
- Giao diện: nền #030407 + navy, chữ trắng; nhấn xanh hoàng gia #1558C9 và vàng chanh #D4FF24 (nút chính, điểm nhấn).
- Font: Raleway (tiêu đề, logo), Inter (nội dung, câu hỏi, số Timer) từ Google Fonts.

## Cấu trúc thư mục
```
index.html              Trang chủ
courses/                index.html (danh sách), course.html?id=…, lesson.html?course=…&id=…
media/index.html        Thư viện Media (lọc theo môn, loại)
games/index.html        Giới thiệu Games (mở ở Đợt 2)
timer/index.html        Timer: Đếm ngược, Đếm lên, Lớp học
404.html                Trang lỗi cho GitHub Pages
content/                NỘI DUNG (giảng viên sửa ở đây)
  home.json, courses.json, media.json
  courses.json            danh sách lớp học (số môn tùy ý)
  <mã môn>.json           nội dung từng môn (mẫu: printing, packaging, posm)
  <mã môn>/*.json         từng bài học
assets/css/main.css     Giao diện chung
assets/js/              config.js (cấu hình, chỗ cắm Supabase Đợt 2), core.js (dùng chung), home/courses/course/lesson/media/timer.js
assets/img/             Hình minh họa (SVG, nhẹ)
assets/audio/           bg-music.mp3 (nhạc nền), timer-end.mp3
assets/docs/            Slide PDF mẫu
docs/                   Hướng dẫn sửa nội dung, kiểm thử, nhật ký thay đổi
```

## Chạy thử trên máy
Cần một máy chủ tĩnh (trình duyệt chặn đọc JSON khi mở file trực tiếp):
```
python3 -m http.server 8000
```
rồi mở http://localhost:8000

## Đưa lên GitHub Pages
Settings → Pages → Source: *Deploy from a branch* → Branch `main`, thư mục `/ (root)` → Save.

**Lưu ý về `404.html`:** trang lỗi tự đặt `<base href>` bằng thư mục đầu tiên của đường dẫn khi chạy trên `*.github.io`. Cách này chỉ đúng với **project site** dạng `https://<tài-khoản>.github.io/huong-academy/`. Nếu sau này dùng **user site** (`<tài-khoản>.github.io` không có thư mục con) hoặc **tên miền riêng**, phải sửa đoạn script trong `404.html` thành `<base href="/">` (và cập nhật mã băm `sha256` trong thẻ Content-Security-Policy của `404.html`).

**Bảo mật (CSP):** mọi trang có thẻ `<meta http-equiv="Content-Security-Policy">` chỉ cho phép tải từ chính trang, Google Fonts, YouTube, Google Drive/Docs, Supabase (`*.supabase.co`), Cloudflare Turnstile và jsDelivr. Thêm dịch vụ mới thì phải thêm tên miền vào thẻ này ở tất cả các trang.

## Đợt 2 và 3 cắm vào đâu
- `assets/js/config.js`: điền `supabaseUrl`, `supabasePublishableKey`; bật `features.games`, `features.xp`, `features.profile`, `features.teacher`. Thư viện `supabase-js` tải từ jsDelivr với **phiên bản cố định và thuộc tính `integrity` (SRI)**, ghi trong `config.js` mục `supabaseJs`; chỉ nạp khi Đợt 2 bật.
- `content/courses.json`: mỗi môn có thể thêm trường `badge` (tên huy hiệu “Chuyên gia môn”, ví dụ `"badge": "Chuyên gia In ấn"`); bỏ trống thì Đợt 2 tự dùng “Chuyên gia ” + tên môn (TDD v3.2).
- Thư mục dự kiến theo TDD: `games/`, `progress/`, `assignments/`, `teacher/`, `supabase/` (SQL + Edge Function).
- Ở Đợt 1, các chỗ game, quick check, nộp bài hiển thị “Sắp có” (không có nút chết).

Xem `docs/HUONG-DAN-SUA-NOI-DUNG.md` để sửa nội dung.
