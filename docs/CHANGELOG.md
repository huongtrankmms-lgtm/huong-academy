# Nhật ký thay đổi

## Toàn bộ 7 bài Kỹ thuật in ấn – 02/12/2026
- Môn Kỹ thuật in ấn có đủ 7 bài theo bài giảng mới của giảng viên (thư mục "To Web"): Bài 1 Tổng quan ngành in, Bài 2 File in, Bài 3 Màu sắc, Bài 4 Phương pháp in, Bài 5 Công nghệ in hiện đại, Bài 6 Dàn trang – gấp – đóng sách, Bài 7 Hoàn thiện bề mặt – tính giá thành. Giới thiệu, mục tiêu và cách đánh giá (20% – 30% – 50%) lấy theo đề cương môn học.
- Slide PDF cho sinh viên ("To student") nằm trong `assets/docs/printing/bai-1.pdf` … `bai-7.pdf`, sinh viên xem và tải ngay trên web, không cần chia sẻ Google Drive. Trang bìa Bài 1 đã bỏ số điện thoại.
- File Google Sheet nội dung được tạo lại (mã mới trong `config.js`); file cũ không còn dùng.

## Nội dung thật + tự sửa bằng Google Sheet – 02/12/2026
- Web đọc nội dung môn, bài, tài liệu từ Google Sheet của giảng viên (`assets/js/sheet.js`, `contentSheetId` trong `config.js`); không đọc được thì dùng bản dự phòng `content/*.json`.
- Thay nội dung mẫu bằng bài giảng thật lấy từ Google Drive: Kỹ thuật in ấn Bài 4 (Các phương pháp in phổ biến cho bao bì), Bài 5 (Công nghệ in hiện đại và tổng kết); Nguyên lý thiết kế bao bì Bài 4 (Vật liệu bao bì). Xóa 12 bài mẫu cũ. Môn POSM hiện "Bài giảng đang được cập nhật".
- Bài học hiển thị đúng số bài của giảng viên (cột `so_bai`); trang môn có mục "Kiểm tra và đánh giá" dạng văn bản (cột `kiem_tra`).
- CSP: thêm `https://docs.google.com` vào `connect-src`.

## Đợt 1, bản 5 – 02/12/2026 (theo kết luận Hội đồng: Đợt 1 đạt, sửa nhỏ trước khi đưa lên mạng)
- Tài liệu: `KIEM-THU-DOT-1.md` cập nhật bảng màu v3.1; bỏ nhắc “hướng dẫn nhanh” trong hướng dẫn sửa nội dung; README ghi rõ mẹo `<base href>` của `404.html` chỉ đúng với project site `<tài-khoản>.github.io/huong-academy/`.
- Điện thoại: vùng chạm tối thiểu 44 px cho link chân trang, breadcrumb, “Mở trên YouTube”, link trong ô thông báo (vd. “Xem trước ý tưởng game”).
- Timer trên điện thoại: rút gọn phần đầu trang, nút mốc thời gian xếp một hàng cuộn ngang, vòng đồng hồ nhỏ lại; nút Bắt đầu hiện ngay không cần cuộn (360×780).
- Video YouTube mẫu (bên thứ ba) có nhãn “Nội dung mẫu” (trường `"sample": true` trong file nội dung; xóa khi thay video của giảng viên).
- Chuẩn bị Đợt 2: thẻ Content-Security-Policy trên mọi trang (chỉ cho phép chính trang, Google Fonts, YouTube, Google Drive/Docs, Supabase, Cloudflare Turnstile, jsDelivr); `config.js` ghi sẵn `supabase-js@2.45.4` kèm mã SRI; `courses.json` thêm trường `badge` (huy hiệu “Chuyên gia môn”, TDD v3.2).

## Đợt 1, bản 4 – 02/12/2026
- Ảnh chính Trang chủ thay bằng ảnh thương hiệu **HUONG ACADEMY** của giảng viên (`hero-huong.jpg`, đã cắt dải chữ phía trên); xóa ảnh kệ “Say GLO” của đơn vị khác khỏi kho mã.
- Đổi tên 3 môn theo giảng viên: **Kỹ thuật in ấn**, **Nguyên lý thiết kế bao bì**, **Nghệ thuật trưng bày và sắp đặt vật phẩm quảng cáo POSM tại điểm bán** (sửa trong `content/courses.json` và file từng môn, ảnh bìa). Mã `id` giữ nguyên (`printing`, `packaging`, `posm`) để không gãy link.
- Ảnh bìa 3 môn viết hoa toàn bộ, môn POSM ghi “NGHỆ THUẬT TRƯNG BÀY & SẮP ĐẶT POSM”; nhãn “Nội dung mẫu” dời sang góc phải để không đè chữ.
- Nhãn trên thẻ đổi từ “Môn mẫu” thành “Nội dung mẫu” (bài học vẫn là nội dung mẫu cho tới khi giảng viên thay).
- Nhạc nền mới: tự soạn theo phong cách K-pop/EDM sôi động, 128 BPM, không lời, dài 60 giây, lặp liền mạch (`assets/audio/bg-music.mp3`). Không dùng bài hát của ca sĩ nào nên không vướng bản quyền. Mã tạo nhạc: `docs/nhac-nen-kpop.py`.

## Đợt 1, bản 3 – 02/12/2026 (góp ý lần 2)
- Bỏ các ô số liệu ở Trang chủ (số lớp, số bài, 24/7) vì số này thay đổi theo thời gian.
- Mọi tiêu đề viết CHỮ HOA; tiêu đề lớn có chuyển tông trắng sang xanh nhạt, chữ nhấn chuyển vàng chanh sang xanh lá.
- Chiều sâu 3D: thẻ có viền gradient và bóng nhiều lớp, nghiêng theo chuột trên máy tính (tắt trên điện thoại và khi máy bật “giảm chuyển động”), ánh sáng chạy theo chuột; ảnh chính có quầng sáng tím, xanh, vàng chanh và bóng đổ dưới sàn.
- Chuyển tông: nền có các mảng màu tím, xanh hoàng gia và vàng chanh; thẻ công cụ (Media, Games, Timer) dạng ô màu loang tím/xanh sang vàng chanh.
- Cắt bớt chữ: bỏ đoạn giới thiệu dài, bỏ phần “Hướng dẫn nhanh” ở Trang chủ, mô tả công cụ chỉ còn một dòng; bỏ nút sao chép link và nhãn chữ trên ảnh.
- Ảnh chính: ảnh kệ trưng bày do giảng viên gửi (đã xóa biểu tượng chia sẻ, lưu và nhãn trang web). `home.json`: bỏ trường `lead`, `image_tag`, `howto` (không còn dùng); thêm lại thì trang vẫn chạy.

## Đợt 1, bản 2 – 02/12/2026 (theo góp ý của giảng viên)
- Bỏ cố định 3 môn: số môn tùy ý, đọc từ `content/courses.json`; trang môn, bài học, Media, chân trang tự lấy danh sách. 3 môn cũ giữ làm **môn mẫu** (nhãn “Môn mẫu”).
- Giao diện mới theo mẫu “HUONG ACADEMY / PERSONAL LMS”: tiêu đề lớn chữ trắng, nhãn PERSONAL LMS, phụ đề in hoa, ảnh sân khấu lớn bo góc, “One platform. All your classrooms.”, “Learn · Explore · Play · Create · Submit · Achieve”.
- Bảng màu: #030407 (nền), navy, xanh hoàng gia #1558C9, vàng chanh #D4FF24 (nút chính, điểm nhấn). Bỏ màu vàng gold.
- Font: Raleway cho tiêu đề và logo; Inter cho nội dung, câu hỏi và số Timer.
- Ảnh sân khấu mới (SVG tự vẽ, thay được bằng ảnh thật qua `home.json`); nút sao chép link trang; nút cuộn xuống lớp học.

## Đợt 1 – 02/12/2026
Theo TDD v3, mục 9.1, 9.2, 9.3, 9.5 và 10.1.

- Trang chủ: giới thiệu, lối vào 3 môn, Media, Games, Timer; nội dung đọc từ `content/home.json`.
- 3 trang môn học (Printing, Packaging, POSM): giới thiệu, mục tiêu, chương và bài, slide PDF, video, hình, tài liệu đọc, giữa kỳ, cuối kỳ, rubric tham khảo; chỗ game và quick check ghi “Sắp có ở Đợt 2”.
- 12 bài học mẫu (4 bài mỗi môn): mục tiêu, video, nội dung, hình minh họa, PDF, tài liệu đọc, nhiệm vụ, bài trước/bài sau.
- Media: thư viện video, audio, hình, PDF; lọc theo môn và loại; bộ lọc lưu trên đường link.
- Timer: Đếm ngược, Đếm lên, Lớp học (số cực lớn, toàn màn hình, giữ màn hình sáng, mốc 1/3/5/10/15 phút); Start/Pause/Reset; âm báo + nháy màn hình + rung khi hết giờ; tính theo đồng hồ hệ thống.
- Nhạc nền: nút bật/tắt, mặc định tắt, không tự phát, nhớ lựa chọn.
- Trạng thái đang tải / thành công / lỗi (có nút Thử lại) cho mọi nội dung; báo lỗi thân thiện khi link PDF, hình, video hỏng.
- 14 hình minh họa SVG, 3 slide PDF mẫu, nhạc nền không lời tự tạo (không vướng bản quyền).
- Chỗ cắm Đợt 2: `assets/js/config.js` (Supabase URL, publishable key, features).
