# Kiểm thử Đợt 1 – 02/12/2026

Đối chiếu checklist nghiệm thu mục 10.1 của TDD v3.1 (cập nhật lần cuối 02/12/2026, sau góp ý giao diện lần 2). Kiểm thử tự động bằng Chromium (Playwright) ở chiều rộng 360 px (điện thoại) và 1366 px (máy tính).

| Mục 10.1 | Kết quả | Ghi chú |
| --- | --- | --- |
| Không vỡ bố cục ở 360 px | Đạt | 9 trang, không có thanh cuộn ngang |
| Chạy đúng trên Chrome máy tính | Đạt | Không lỗi JavaScript |
| iPhone Safari, Android Chrome, Edge | **Cần bạn kiểm tra trên máy thật** | Code dùng chuẩn web chung; iPhone đã xử lý mở khóa âm thanh và toàn màn hình thay thế |
| Phong cách PERSONAL LMS: nền `#030407`/navy, chữ trắng, nhấn xanh `#1558C9` và vàng chanh `#D4FF24`, Raleway (tiêu đề, logo) + Inter (nội dung, số); tiêu đề chữ hoa | Đạt | |
| Thêm/bớt môn bằng `content/courses.json` | Đạt | Số môn tùy ý; trang chủ, trang môn, Media, chân trang tự cập nhật |
| Nút bấm trên điện thoại đủ lớn (≥ 44 px) | Đạt | Link chân trang, breadcrumb, “Mở trên YouTube”, link trong ô thông báo |
| 3 trang môn đủ mục với nội dung mẫu | Đạt | 12/12 bài học mở được; thẻ môn và video mẫu có nhãn “Nội dung mẫu” |
| Video YouTube và PDF hiển thị; link hỏng có thông báo lỗi | Đạt | PDF trong repo, Drive, link YouTube sai, file thiếu, JSON lỗi đều có thông báo |
| Timer 3 chế độ, Start/Pause/Reset | Đạt | Pause giữ nguyên, Reset đúng, phím Space/R |
| Lệch dưới 1 giây sau 10 phút, kể cả khi chuyển tab | Đạt (theo thiết kế) | Tính theo `performance.now()`, không đếm từng giây; thử 10 giây khi chuyển tab lệch 44 ms |
| Âm báo và nháy màn hình khi hết giờ | Đạt | Âm báo trên iPhone cần thử trên máy thật (tắt công tắc im lặng) |
| Nhạc nền tắt mặc định, không tự phát | Đạt | Sang trang khác chỉ tiếp tục sau khi người dùng chạm |
| Repo không chứa khóa bí mật hay dữ liệu SV | Đạt | `config.js` để trống Supabase |
| Bạn tự sửa được một bài học theo hướng dẫn | **Chờ bạn thử** | Xem `docs/HUONG-DAN-SUA-NOI-DUNG.md` |

Lưu ý: video YouTube mẫu là video tiếng Anh công khai trên YouTube, dùng để minh họa; nên thay bằng video của giảng viên.
