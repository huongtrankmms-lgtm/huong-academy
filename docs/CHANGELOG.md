# Nhật ký thay đổi

## Ảnh lớn Trang chủ bản thoáng của giảng viên – 05/12/2026
- `hero-huong-v10`: ảnh Gemini mới cô tự làm (ít vật hơn, thoáng hơn), cắt khung 1376×618 (bỏ phần phản chiếu dưới cùng và dấu Gemini), làm nét x2 (2752×1236). Chữ trong ảnh đã đúng, không cần sửa. v9 giữ trong kho.

## Ảnh lớn Trang chủ: logo + chữ cân giữa quả cầu – 05/12/2026
- `hero-huong-v9` (từ v6): xoá chữ HUONG ACADEMY và nét cong cũ, vẽ lại nhỏ hơn (~70%), tách xa logo H, cả cụm logo + chữ + nét cong canh giữa quả cầu; logo giữ ánh tím cạnh trái. v8 giữ trong kho.

## Ảnh lớn Trang chủ: chữ ACADEMY nhỏ lại, ánh tím cạnh trái logo – 05/12/2026
- `hero-huong-v8` (từ v6): chữ ACADEMY trong quả cầu vẽ lại nhỏ hơn (~2/3, giãn chữ); logo H giữa quả cầu có ánh tím ở cạnh trái. v7, v6 giữ trong kho.

## Ảnh lớn Trang chủ: logo H giữa quả cầu – 05/12/2026
- `hero-huong-v7` (từ v6): đặt logo H (navy + chanh, viền trắng mảnh) giữa quả cầu, ngay trên chữ HUONG ACADEMY. Còn lại giữ nguyên; v6 giữ trong kho để quay lại.

## Ảnh lớn Trang chủ: thêm chữ trên kệ – 04/12/2026
- `hero-huong-v6` (từ v5): thêm bảng chân kệ trưng bày "FROM SHELF / TO CART" (chữ trắng + chanh, gạch cong như bảng HUONG ACADEMY trên đầu kệ). Còn lại giữ nguyên. Ảnh v5 giữ trong kho để quay lại.

## Ảnh lớn Trang chủ bản sắc tím – 03/12/2026
- Ảnh Gemini bản nhiều sắc tím (`hero-huong-v5`, 2752×1236, làm nét x2 bằng EDSR cho màn hình lớn/máy chiếu, kèm `.jpg` dự phòng), cắt dải chữ PERSONAL LMS phía trên. Sửa chữ trong ảnh: túi "PACKAGE MATTER" → MATTERS; lon "MUONG ACAREHY" → HUONG ACADEMY; làm mờ chữ rác trên 6 cuốn ở kệ, tạp chí mở, chồng tờ rơi, kệ mica, 2 dòng nhỏ trên bìa sách. Ảnh cũ giữ ở `hero-huong-v4.*`. `?v=202612032145` để máy giảng viên tự lưu lại ảnh mới cho lúc mất mạng.

## Dạy được khi mất mạng (laptop Giảng viên) – 03/12/2026
- Máy đã vào Góc giảng viên: có mạng thì mở trang chủ một lần, máy tự lưu các trang, Timer, Vòng quay, Đua vịt, game, 19 bản trình chiếu, nội dung môn/bài và PDF bài giảng. Mất mạng (hoặc wifi không vào được mạng) thì mở bản đã lưu, giống hệt lúc có mạng. Video YouTube, QR điểm danh, nộp bài vẫn cần mạng.
- File mới: `sw.js` (service worker), `assets/js/offline.js`. `sheet.js`: lệnh cổng content/games/today/tasks/file trên máy giảng viên được lưu và dùng lại khi mất mạng. Máy sinh viên không lưu nội dung bài.
- Bấm "Thoát trên máy này" thì xoá dữ liệu bài đã lưu. Mỗi lần đổi `?v=` là service worker mới tự thay bản cũ.
- Sao lưu: tag `backup-truoc-offline-20261203` (main ngay trước khi đưa lên).

## Đáp án trắc nghiệm chấm trên máy chủ – 03/12/2026
- Máy sinh viên không còn nhận đáp án đúng và giải thích (xem mã nguồn trang cũng không thấy). Chọn xong, trang hỏi Cổng nội dung (`op=check`) rồi mới hiện đúng/sai; điểm tốc độ tính lúc bấm, không tính thời gian chờ. Máy giảng viên (đã nhập mã) vẫn nhận đủ đáp án để chiếu lớp không phải chờ.
- Nộp bài: hết giờ thì nút NỘP BÀI tự khóa; đang gửi file mà lỡ đóng trang thì trình duyệt hỏi lại; nút SAO CHÉP MÃ biên nhận.

## Ảnh lớn Trang chủ bản xanh lá – 03/12/2026
- Ảnh Gemini bản xanh lá/chanh (`hero-huong-v4`): túi "PACKAGE MATTER" → MATTERS; làm mờ chữ lỗi trên bìa sách ở kệ và tờ rơi kệ mica.

## Nộp bài & chấm điểm (Bài tập & Thi) – 03/12/2026
- Mỗi dòng tab `BAI_TAP` có mã riêng ở cột `ma_bt` (cổng tự điền, ví dụ `printing-gk`). Đừng đổi mã khi đã có bài nộp.
- Góc giảng viên → **NỘP BÀI & CHẤM ĐIỂM**: chọn thời gian (30 phút … 14 ngày) → **MỞ NỘP BÀI** → chiếu QR + PIN 6 số riêng của bài đó. Hết giờ nhận thêm 10 phút, ghi "Muộn N phút". **ĐÓNG NỘP** để dừng sớm.
- Sinh viên: Bài tập & Thi → **NỘP BÀI** (`bai-tap/nop.html`): PIN + MSSV + họ tên → xem đề → tải tối đa 10 file (mỗi file ≤ 20 MB) và/hoặc dán link; bài nhóm ghi MSSV các bạn cùng nhóm. Nhận **mã biên nhận** 6 ký tự.
- File vào thư mục Drive riêng tư "HUONG ACADEMY – Bài nộp / <mã bài> · <tên bài> / <MSSV> – <họ tên>"; mỗi lần nộp là 1 dòng ở tab `NOP_BAI` (nộp lại = lần 2, 3…, giảng viên chấm bản mới nhất).
- **BÀI NỘP (n)**: mở file, nhập điểm + nhận xét (tự lưu vào cột `diem`, `nhan_xet`), xóa bài nộp nhầm, **TẢI EXCEL** (.xlsx thật), **CÔNG BỐ ĐIỂM**. Sinh viên chỉ xem điểm của mình bằng MSSV + mã biên nhận, sau khi công bố.

## Ảnh lớn Trang chủ bản sạch – 03/12/2026
- **Một mã cho tất cả (03/12):** Trình chiếu dùng chung mã Góc giảng viên, máy đã đăng nhập thì mở thẳng; bỏ "mã trình chiếu" riêng; ô mã không còn tự viết HOA. Bài cũ tự khoá lại bằng mã mới khi mã trong Apps Script trình chiếu đổi.
- Ảnh Gemini bản mới của giảng viên (`hero-huong-v3`), sửa tay 3 chữ sai trong ảnh: lon "HOONG AORBSITY" → HUONG ACADEMY, túi "RACGAGE" → PACKAGE, hộp "BEYONO" → BEYOND.

## Ảnh lớn Trang chủ mới – 03/12/2026
- Thay ảnh chính bằng ảnh Gemini mới của giảng viên (quả cầu HUONG ACADEMY + kệ POSM): `hero-huong-v2.webp` (+ `.jpg` dự phòng), đã cắt dải chữ PERSONAL LMS phía trên vì trang đã có sẵn.

## Sửa 27 mục theo Hội đồng đánh giá – 03/12/2026
- **An toàn khóa bài:** chỉ chữ `Có` ở `mo_cho_sv` mới mở bài; ô trống hoặc gõ sai = khóa. Mã bài không phân biệt hoa/thường.
- **40 bạn quét QR cùng lúc:** bỏ hàng đợi khóa của máy chủ, máy sinh viên chờ tới 45 giây và tự thử lại, nút báo "Đang xếp hàng… đừng tắt máy".
- **Chống đoán mã:** sai mã giảng viên 10 lần/15 phút thì tạm khóa; sai PIN nhiều lần trong 1 phút thì chặn. Mã giảng viên trên máy tự hết hạn sau 30 ngày.
- **Góc giảng viên:** chọn PIN sống 2/3/5/10 phút (mặc định 3), nút Mở cả lớp / Khóa lại, Điểm danh tay, Ẩn tên trên màn chiếu, Tải Excel (CSV), cột Lớp. Tab `DANH_SACH` (không bắt buộc) để chỉ MSSV trong lớp mới điểm danh được. Sao lưu Sheet tự động mỗi Chủ nhật.
- **Sinh viên:** thông báo về dữ liệu điểm danh + nút "Không phải bạn? Xóa"; trang bài khóa hiện đúng tên bài; báo rõ khi máy chủ không trả lời; thanh % khi tải PDF; menu điện thoại phủ kín màn hình; tab `THONG_BAO` hiện thông báo ở Trang chủ; Bài tập: thẻ chưa mở gọn 1 dòng, hạn nộp đếm "còn N ngày"; Tài liệu ẩn nút lọc trống; nhãn tiếng Việt; đường dẫn dùng tên môn tiếng Việt.
- **Games:** quiz tự cuộn lên câu tiếp; điểm cập nhật ngay; vòng quay và đua vịt hiện tên gọi (không cắt "Nguyễn Thị T…"), nhiều lớp (chọn/thêm/đổi tên/xóa lớp); đua vịt vừa màn hình. Trang môn có nút "Game ôn bài" thay chữ "Đợt 2".
- **Trình chiếu:** ô "Mã trình chiếu" để trình duyệt lưu mật khẩu, màn hình không tự tắt khi đang chiếu, nút to hơn.
- Dọn `__pycache__`, thêm `.gitignore`.

## Đổi chữ "giáo viên" → "giảng viên", nền aura đồng bộ – 03/12/2026
- Mọi chữ hiển thị "giáo viên" đổi thành "giảng viên" (đường dẫn /giao-vien/ giữ nguyên để link cũ vẫn chạy).
- 3 kiểu nền ô Trang chủ dùng cho mọi thẻ và khung có nền (biến --aura-1/2/3 trong main.css).

## Link sinh viên và Góc giáo viên, khóa bài bằng mã PIN – 03/12/2026
- **Link sinh viên** (trang chủ) chỉ còn: Môn học, Bài tập & Thi, Media, Games (trắc nghiệm). **Góc giáo viên** `giao-vien/` (nhập mã giảng viên, cùng mã Trình chiếu): mở bài bằng PIN, trình chiếu, vòng quay, đua vịt, Timer, thêm bộ câu hỏi, link Sheet/Drive/Bản đồ tài liệu. Các trang công cụ tự chuyển về Góc giáo viên nếu máy chưa nhập mã.
- **Cổng nội dung** (`tools/cong-noi-dung/Code.gs`, Apps Script chạy trong Google của giảng viên): Sheet nội dung, Sheet trò chơi và thư mục PDF để riêng tư; web chỉ nhận bài đã mở. Bài mở khi: cột `mo_cho_sv` = Có (cả lớp), hoặc máy đó đã nhập mã PIN của bài. Bài chưa mở: chỉ có tên bài, không nội dung, không PDF, không bài tập, không trò chơi.
- **QR cuối buổi = điểm danh + mở bài:** giảng viên bấm **QR CUỐI BUỔI** → mã QR + PIN 6 số sống **5 phút** (mỗi lần bấm là mã mới). Sinh viên quét QR hoặc bấm "Điểm danh / Nhập mã" ở Trang chủ, nhập MSSV + họ tên (máy nhớ cho lần sau) → được ghi vào tab **DIEM_DANH** của Sheet nội dung và mở bài, tải tài liệu. Mỗi buổi: 1 máy chỉ điểm danh 1 MSSV, 1 MSSV chỉ 1 máy. Màn hình QR đếm ngược và hiện số bạn đã điểm danh; nút ĐIỂM DANH ở Góc giáo viên xem danh sách từng buổi.
- Trò chơi gắn với bài: thêm cột `so_bai` vào tab TRO_CHOI (trống = trò chơi chung, luôn hiện).
- Đã xóa khỏi web các bản nội dung bài học cũ (`content/printing/*`, `content/packaging/*`, PDF trong `assets/docs/`); bản dự phòng chỉ còn tên bài (đều "Chưa mở").

## Games: trắc nghiệm, vòng quay, đua vịt – 03/12/2026
- Trang Games mở thật (Đợt 2, phần không cần tài khoản). Trắc nghiệm 4 đáp án và Đúng/Sai, 2 chế độ: **Luyện tập** (có giải thích) và **Thử thách bấm giờ** (đúng và nhanh nhiều điểm, chuỗi 3 câu đúng +100). Âm thanh đúng/sai, nút toàn màn hình để chiếu lớp, chơi lại câu sai, kỷ lục lưu trên máy (`games/play.html?bo=…`, `assets/js/quiz.js`).
- Câu hỏi nằm trong Google Sheet mới **"HUONG ACADEMY – Trò chơi"** (thư mục Drive HUONG ACADEMY, tab `TRO_CHOI`, mỗi dòng một câu; mã trong `config.js` → `gamesSheetId`). Dự phòng: `content/games.json`.
- **Vòng quay gọi tên** (`games/vong-quay.html`) và **Đua vịt** (`games/dua-vit.html`): dán danh sách lớp (dán thẳng từ Excel, tự bỏ cột STT/MSSV), không gọi lại người đã gọi. Danh sách chỉ lưu trên máy đang dùng.
- **Thêm bộ câu hỏi** (`games/chuyen-doi.html`): dán file mẫu Kahoot, CSV Blooket hoặc chữ từ Word/PDF (Câu 1… A. B. C. D. Đáp án: B) → chơi thử → sao chép dán vào Sheet.
- Hai bộ mẫu soạn từ bài giảng Kỹ thuật in (12 câu 4 đáp án, 10 câu Đúng/Sai). XP và bảng xếp hạng nối sau khi có Supabase.

## Mọi thứ ở 1 thư mục Google Drive – 02/12/2026
- Slide PDF 13 bài (In ấn, Bao bì) chuyển sang thư mục Google Drive "HUONG ACADEMY", cùng chỗ với Sheet nội dung mới, tất cả trong Drive của giảng viên (mã mới trong `config.js`). Thay slide trên Drive bằng "Tải phiên bản mới lên" là web tự cập nhật, không cần GitHub. 4 file lớn (In Bài 1, 3; Bao bì Bài 1, 5) được nén hình nhẹ để tải lên.
- Trình chiếu có hiệu ứng cho giảng viên (Kỹ thuật in Bài 4), xem `docs/TRINH-CHIEU.md`.

## Menu "Bài tập & Thi" thay cho Timer – 02/12/2026
- Menu trên cùng: Trang chủ · Môn học · **Bài tập & Thi** · Media · Games. Timer vẫn dùng được: thẻ "Timer lớp học" ở trang Games, ô Timer ở Trang chủ và link ở chân trang.
- Trang mới `bai-tap/index.html`: 4 mục Bài tập nhóm, Bài tập cá nhân, Thi giữa kỳ, Thi cuối kỳ, lọc theo môn. Nội dung lấy từ tab mới **BAI_TAP** của Google Sheet (dự phòng: `content/assignments.json`). Có link đề và link nộp bài thì hiện nút "Xem đề", "Nộp bài".

## Trang bài học rõ hơn, mở bài theo buổi học – 02/12/2026
- Cột mới `mo_cho_sv` ở tab BAI_HOC của Sheet: "Không" = bài chưa dạy, sinh viên chỉ thấy tên bài với nhãn "Chưa mở", không xem được tóm tắt và slide. Dạy xong bài nào đổi bài đó thành "Có".
- Phần chữ của bài có tiêu đề "Tóm tắt bài học" (ý chính rút từ slide); nút PDF ghi "Slide đầy đủ (PDF)" (nguyên bộ slide của giảng viên).

## Google Sheet nội dung mới – 02/12/2026
- Sheet nội dung mới đủ môn In ấn (7 bài) và Bao bì (6 bài); mã mới trong `config.js`. Môn POSM tạm ngưng, hiện "Bài giảng đang được cập nhật".

## Toàn bộ 6 bài Nguyên lý thiết kế bao bì – 02/12/2026
- Môn Nguyên lý thiết kế bao bì có đủ 6 bài theo bài giảng mới của giảng viên (thư mục "To web 2"): Bài 1 Tổng quan, Bài 2 Chức năng của bao bì, Bài 3 Công thái học và kết cấu, Bài 4 Vật liệu bao bì, Bài 5 Tư duy thiết kế, Bài 6 In ấn và thành phẩm. Thông tin môn (Năm 3 · HK5, 11 tuần, đánh giá 20% – 20% – 60%) lấy theo slide giảng viên.
- Slide PDF nằm trong `assets/docs/packaging/bai-1.pdf` … `bai-6.pdf`; Bài 4 không còn dùng link Google Drive riêng. Đã bỏ số điện thoại ở slide Bài 1.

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
- 2026-12-03: Khoá đề thi & bài tập: Giữa kỳ/Cuối kỳ chỉ hiện tên + "Chưa mở" tới khi dòng BAI_TAP ghi mo_cho_sv = Có; phần Nhiệm vụ của bài gắn đề thi cũng ẩn. Cổng nội dung làm tương tự ở phía máy chủ và chặn tải file đề.

## 03/12/2026 (chiều) – Game: đồng hồ, bảng xếp hạng, hoa giấy
- Game trắc nghiệm: cả 2 chế độ đều có đồng hồ đếm ngược (mặc định 20 giây, cột `giay` từng câu), kêu tích tắc mỗi giây, 5 giây cuối kêu cao + nhấp nháy đỏ. Máy giảng viên chọn nhanh "Giây mỗi câu" 10–90.
- Bỏ dòng "điểm trò chơi không phải điểm chính thức".
- Bảng xếp hạng: sinh viên nhập tên + MSSV trước khi chơi; điểm do Cổng nội dung cộng (op lbstart / check kèm sid / lbsave), ghi tab BANG_XEP_HANG (Sheet trò chơi). Trang games/bang-xep-hang.html: top 10 tự cập nhật, chiếu toàn màn hình; máy giảng viên xem mọi lượt chơi (MSSV, điểm, từng câu Đ/S), tải Excel, "Làm mới bảng" theo buổi (không xóa dữ liệu).
- Xong lượt chơi: hoa giấy + kèn mừng (3 sao hoành tráng hơn), chỉ trong game, theo nút 🔔.
- Góc giảng viên: hộp SỬA NỘI DUNG đầu trang (Sheet nội dung, Sheet game, PPT, PDF, Bài nộp, Apps Script, Bản đồ).

## 03/12 chiều (tiếp): chống gian lận game + tiến độ bài học
- Game có bảng xếp hạng: máy chủ tự đo thời gian trả lời (ghi giờ lúc câu hiện, op `lbq`), không tin số giây máy gửi lên. Bỏ bước ghi giờ = chỉ được điểm tối thiểu. Câu của bộ khác không được cộng. Mỗi câu chấm 1 lần.
- Bảng xếp hạng bắt buộc MSSV; có DANH_SACH thì tên lấy theo danh sách lớp, MSSV lạ bị chặn. Cột tung_cau ghi số giây từng câu, VD `1Đ(4s) 2S(12s)`.
- Trang môn: trạng thái bài do GIẢNG VIÊN TỰ BẤM trên máy giảng viên (HOÀN TẤT | ĐANG HỌC | CHƯA HỌC, lưu cột `trang_thai` của BAI_HOC, op `setstatus`); sinh viên chỉ xem nhãn + thanh "Hoàn tất x/y bài". Bài khóa vẫn 🔒 Chưa mở.
- Thử 40 máy cùng lúc trên dữ liệu TEST: appendRow song song làm MẤT dòng (40 điểm danh chỉ còn 6 dòng; nộp bài mất 24/40; bảng xếp hạng mất 29/40). Sửa: mọi lần ghi dòng mới xếp hàng qua khóa ngắn `appendSafe_`. Thử lại 120 lượt cùng lúc: lưu đủ 100%. Dữ liệu TEST đã xóa, Sheet giống hệt trước kiểm thử (so mã băm từng tab).
