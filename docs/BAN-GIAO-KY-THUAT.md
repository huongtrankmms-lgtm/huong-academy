# HUONG ACADEMY – Sổ tay bàn giao kỹ thuật

> Dành cho **người hoặc AI tiếp quản** website này. Đọc hết file này trước khi sửa bất cứ thứ gì.
> Cập nhật: 07/12/2026 (khớp mã nguồn `main` ngày 07/12/2026, Apps Script "Cổng nội dung" phiên bản 32).
>
> Repo này **công khai**. Không bao giờ ghi vào repo: mã giảng viên, mật khẩu, khóa bí mật, email cá nhân, danh sách sinh viên, điểm.

---

## 0. Tóm tắt trong 1 phút

- **Website:** https://huongtrankmms-lgtm.github.io/huong-academy/ (GitHub Pages, nhánh `main`, thư mục gốc).
- **Là gì:** "Personal LMS" của một Giảng viên ngành thiết kế: môn học → bài học, tài liệu PDF, trình chiếu bài giảng có hiệu ứng, điểm danh bằng QR, nộp bài + chấm điểm, điểm cộng, game kiểu Kahoot cả lớp, Timer, vòng quay, đua vịt.
- **Công nghệ:** HTML + CSS + **JavaScript thuần (vanilla)**. Không framework, không bước build, không npm. Mở file là sửa được.
- **Máy chủ:** không có máy chủ riêng. Mọi dữ liệu và mọi việc "cần khóa" đi qua **Google Apps Script** chạy bằng tài khoản Google của Giảng viên ("Cổng nội dung", file `tools/cong-noi-dung/Code.gs`), đọc/ghi **2 Google Sheet riêng tư** + **Drive**.
- **Không dùng:** Supabase, Firebase, cơ sở dữ liệu, API AI lúc chạy (chi phí token = 0). Các chỗ "Supabase / Đợt 2 / features.xp" trong `config.js` và `README.md` là dấu vết kế hoạch cũ, **chưa từng bật**.
- **Người dùng:** Giảng viên (không rành kỹ thuật, chỉ dùng **máy Mac**, không dùng điện thoại để làm việc) và sinh viên (điện thoại hoặc laptop).

---

## 1. Kiến trúc

```
 Trình duyệt (SV / Giảng viên)
   │  HTML/CSS/JS tĩnh  ←── GitHub Pages (repo này, nhánh main)
   │
   │  fetch GET ?op=...  /  POST (text/plain JSON) {op: ...}
   ▼
 Apps Script "Cổng nội dung"  (tools/cong-noi-dung/Code.gs, URL /exec trong assets/js/config.js → contentGateUrl)
   │  chạy với quyền tài khoản Giảng viên ("Execute as Me", "Anyone")
   ├── Google Sheet "HUONG ACADEMY – Nội dung website"   (CONTENT_SHEET_ID)  RIÊNG TƯ
   ├── Google Sheet "HUONG ACADEMY – Trò chơi"            (GAMES_SHEET_ID)    RIÊNG TƯ
   ├── Drive: thư mục PDF "HUONG ACADEMY" (DOC_FOLDER_ID)                     RIÊNG TƯ
   ├── Drive: "HUONG ACADEMY – Bài nộp" (bài nộp của SV)                       RIÊNG TƯ
   ├── Drive: "HUONG ACADEMY – Sao lưu Sheet" (sao lưu hằng tuần)
   ├── ScriptProperties (PIN đang mở, khóa ký vé, danh sách lớp...)
   └── CacheService (phòng game LIVE, bộ đếm chống dò mã, cache nội dung 60 giây)

 Trình chiếu bài giảng:
   PPT trong Drive riêng tư ──(GitHub Action mỗi 10 phút + Apps Script "người gác cổng" thứ 2)──►
   ảnh WebP mã hóa AES-GCM trong assets/present/  ──► present/index.html giải mã bằng mã giảng viên
```

### 1.1 Hai loại người xem

| | Sinh viên | Giảng viên |
|---|---|---|
| Link | Trang gốc `/` | `/giao-vien/` (Góc giảng viên) |
| Đăng nhập | Không có tài khoản. Máy được nhận diện bằng mã thiết bị ngẫu nhiên lưu ở trình duyệt | Gõ **mã giảng viên** một lần, lưu ở `localStorage` `ha.gv`, gửi kèm mọi lệnh lên cổng (tham số `gv`) |
| Thấy bài học | Chỉ bài đã mở (xem mục 3) | Tất cả |
| Kiểm tra quyền | **Trên máy chủ** (cổng). Giao diện ẩn/hiện chỉ để gọn | Cổng so mã với `TEACHER_CODE` cho mọi lệnh giảng viên (`teacherOnly_`) |

Nút "xem như SV" trên header (máy giảng viên) đặt `ha.asStudent=1` → web thôi gửi `gv`. Các trang game LIVE ép `window.HA_FORCE_GV = true` để không bị ảnh hưởng.

### 1.2 Link xem thử (khách)
`?xem=<mã dài>` (tab `XEM_THU`, ô A2 = mã, xóa ô A2 = tắt; có hạn tự tắt). Khách thấy bài/tài liệu nhưng không thấy slide, đề thi, không điểm danh/nộp/chơi. Chặn bằng `GUEST_BLOCK_RE` trong Code.gs. Hàm tạo link: `taoLinkXemThu()` (chạy tay trong trình sửa Apps Script).

---

## 2. Thư mục và trang

```
index.html               Trang chủ (hero, thông báo, XU HƯỚNG, thư viện ảnh)
courses/                 index.html (danh sách môn), course.html?id=, lesson.html?course=&id=
media/index.html         TÀI LIỆU (PDF: XEM + CHIA SẺ CHO SV trên máy giảng viên)
bai-tap/index.html       BÀI TẬP & THI (một danh sách, nhóm theo môn → Nhóm / Cá nhân / Giữa kỳ / Cuối kỳ)
bai-tap/nop.html?pin=    Sinh viên nộp bài (PDF ≤10 MB, tick cam kết)
diem-danh/index.html     Điểm danh (SV: của mình; GV: thống kê cả môn, XÓA, ĐIỂM CỘNG, Excel)
giao-vien/index.html     GÓC GIẢNG VIÊN (5 vùng gập/mở: TRÊN LỚP / BÀI TẬP & ĐIỂM / THÔNG BÁO / QUẢN LÝ / LINK & GOOGLE)
present/index.html       Trình chiếu bài giảng (chỉ giảng viên)
games/index.html         Danh sách bộ câu hỏi (GV: LIVE / PREVIEW / SỬA / GỠ BỘ; SV: JOIN GAME)
games/live.html?bo=      Màn chiếu game cả lớp (kiểu Kahoot)  – live-host.js
games/vao.html?pin=      Điện thoại SV vào phòng game           – live-play.js
games/thu-live.html      PREVIEW (giảng viên chơi thử một mình) – live-preview.js
games/sua-bo.html?bo=    Sửa bộ câu hỏi (mỗi câu có nút 💾 LƯU riêng)
games/chuyen-doi.html    Thêm bộ câu hỏi (dán từ Kahoot/Blooket/Word) → LƯU LÊN WEB
games/play.html          Chế độ chơi một mình (đang TẮT, mã giữ lại; SV bị chuyển sang vao.html)
games/bang-xep-hang.html Bảng xếp hạng
games/vong-quay.html, dua-vit.html   Vòng quay / Đua vịt gọi tên (danh sách lớp chỉ lưu trong trình duyệt)
timer/index.html         Timer (nhạc tổng hợp bằng Web Audio, không file nhạc)
xu-huong/index.html      XU HƯỚNG (video/bài viết, lấy từ TAI_LIEU ma_mon = xu-huong)
thu-vien-anh/index.html  THƯ VIỆN ẢNH (ẩn cho tới khi có ảnh; content/gallery.json)
404.html                 Trang lỗi GitHub Pages (tự đặt <base>)
sw.js                    Service worker (offline)
assets/css/              main.css (chung), games.css, live.css, present.css
assets/js/               xem bảng dưới
assets/present/          Bản trình chiếu đã mã hóa (meta.json + pack-<salt>-N.bin mỗi bài), index.json
assets/subs/             Phụ đề tiếng Việt tự làm cho video XU HƯỚNG
content/*.json           Dữ liệu dự phòng / trang chủ (home.json). Nội dung thật nằm trong Sheet
tools/cong-noi-dung/     Code.gs (CỔNG – bản trong repo có TEACHER_CODE giả), KiemThu.gs (bộ test, không triển khai)
tools/present/           Dựng trình chiếu: build_present.py, shrink_deck.py, encrypt_deck.py, sync.py, apps-script/Code.gs, fonts/
.github/workflows/present-sync.yml   Tự dựng lại trình chiếu khi PPT trên Drive đổi
docs/                    Tài liệu (file này, CHANGELOG, hướng dẫn sửa nội dung, trình chiếu)
```

### 2.1 JavaScript (mỗi trang nạp theo thứ tự `config.js → offline.js → sheet.js → core.js → <trang>.js`)

| File | Việc |
|---|---|
| `config.js` | Cấu hình: `contentGateUrl` (link /exec của cổng), id Sheet, link XEM THỬ |
| `offline.js` | Đăng ký `sw.js`; máy giảng viên tự lưu sẵn mọi trang, 19 bản trình chiếu, nội dung, PDF để dạy khi mất mạng. `window.HA_OFFLINE` |
| `sheet.js` | Đọc nội dung qua cổng (`op=content`), cache 60 giây trong `localStorage ha.sheetCache`, gửi `gv`, `dev`, vé `p` |
| `core.js` | Header/menu/footer, toast, modal, video YouTube, PDF, trạng thái đang tải/lỗi. `window.HA` |
| `teacher.js` | Góc giảng viên (lớn nhất): QR cuối buổi, mở/khóa bài, nộp bài & chấm, công bố điểm, thông báo, bảng điều khiển |
| `gv-zones.js` | Xếp Góc giảng viên thành 5 vùng gập/mở (chỉ di chuyển node có sẵn) |
| `quan-ly.js` | Bảng QUẢN LÝ NỘI DUNG: thêm/sửa/ẩn/xóa/khôi phục dòng Sheet mà không mở Google |
| `diem-danh.js` | Trang Điểm danh + Điểm cộng |
| `assignments.js`, `nop-bai.js` | Bài tập & Thi; nộp bài, tra điểm, thắc mắc điểm |
| `course.js`, `courses.js`, `lesson.js`, `media.js`, `home.js`, `trends.js`, `gallery.js` | Các trang nội dung |
| `pin.js` | Ô nhập PIN 6 số (điểm danh + mở bài) |
| `present.js` | Trình chiếu: giải mã AES-GCM bằng mã giảng viên, phím →/←/F/B |
| `games-data.js` | Bộ nạp câu hỏi, âm thanh, danh sách tên |
| `live-host.js`, `live-play.js`, `live-preview.js`, `live-music.js` | Game LIVE kiểu Kahoot (màn chiếu / điện thoại / chơi thử / nhạc chỉ trên máy giảng viên) |
| `sua-bo.js`, `convert.js`, `games-index.js`, `leaderboard.js`, `quiz.js`, `wheel.js`, `race.js`, `timer.js` | Game và công cụ lớp học |
| `gv-guard.js` | Trang công cụ giảng viên: máy chưa có mã thì chuyển về Góc giảng viên (chỉ để gọn, không phải bảo mật) |
| `xlsx-mini.js`, `vendor-qrcode.js` | Xuất Excel thật, vẽ QR (thư viện nhúng sẵn, không CDN) |

### 2.2 localStorage quan trọng
`ha.gv` (mã giảng viên trên máy GV), `ha.asStudent`, `ha.passes` (vé mở bài của SV), `ha.receipts` (biên nhận nộp bài), `ha.sheetCache`, `ha.gvZonesOpen`, `ha.btOpen`, `ha.gameShut`, `lvMusic`. Mã thiết bị (`dev`) ≥ 16 ký tự, sinh ngẫu nhiên.

---

## 3. Cơ chế khóa bài (luật quan trọng nhất)

- Sinh viên chỉ được vào **từng bài một**. Bài chưa mở: cổng chỉ trả **tên bài**, không trả nội dung, PDF, bài tập, câu hỏi.
- Một bài mở khi:
  1. Cột `mo_cho_sv` của bài = `Có` (mở cả lớp). Ô trống / gõ sai / "Không" = **KHÓA** (regex `OPEN_RE`).
  2. Hoặc máy đó có **vé** (`pass`) của bài: cuối buổi giảng viên bấm **QR CUỐI BUỔI** → PIN 6 số + QR, sống **5 phút** (`PIN_MINUTES`). SV quét, nhập MSSV + họ tên → **điểm danh** (tab `DIEM_DANH`) **và** nhận vé ký HMAC (`sign_`, khóa `SECRET` trong ScriptProperties). Một máy = một MSSV mỗi buổi.
- Đề thi Giữa kỳ / Cuối kỳ luôn khóa cho tới khi dòng BAI_TAP có `mo_cho_sv = Có` hoặc SV nhập đúng PIN nộp bài của đề đó (vé `bt/<ma_bt>`).
- Bộ game khóa với SV; game LIVE không cần mở (SV chỉ thấy câu hỏi qua phòng).
- **Đáp án game không bao giờ gửi xuống máy SV**: chấm trên máy chủ (`op=check`, `lvans`).
- Chống dò mã giảng viên: mỗi máy sai 10 lần / 15 phút bị khóa; toàn hệ thống 300 lần / giờ, nhưng máy giảng viên đã đăng nhập đúng trước đó (`GV_DEVS`) không bị khóa chung.
- Trigger mỗi giờ `lockDown()` đặt lại quyền RIÊNG TƯ cho thư mục PDF và 2 Sheet.

---

## 4. Google Sheet: tab và cột

Tên cột viết thường, không dấu, nối bằng `_`. Cổng đọc theo **tên cột** (thứ tự cột không quan trọng). **Không đổi tên cột / tên tab** – web và cổng phụ thuộc vào chúng. Cột `hien = Không` ẩn một dòng ở mọi tab nội dung.

### 4.1 Sheet "Nội dung website" (`CONTENT_SHEET_ID`)

| Tab | Cột chính | Ghi chú |
|---|---|---|
| `MON_HOC` | ma_mon, ten_mon, ten_ngan, hoc_ky, so_tuan, mo_ta_ngan, gioi_thieu, muc_tieu, kiem_tra, huy_hieu, anh_bia, hien | Mọi trang đọc danh sách môn từ đây. Hiện có `printing`, `packaging`, `posm`. Tối đa 4 môn (có thể thêm `do-an-bao-bi`). Không xóa môn, chỉ ẩn |
| `BAI_HOC` | ma_mon, chuong, so_bai, ma_bai, ten_bai, thoi_luong, tom_tat, gioi_thieu, muc_tieu, noi_dung, nhiem_vu, link_video, ten_video, link_slide, ten_slide, doc_them, **mo_cho_sv**, **trang_thai**, hien | `ma_bai` (vd `in-01`, `bb-03`, `pm-06`) là khóa của điểm danh và vé – **không đổi** sau khi tạo. `trang_thai` = HOÀN TẤT / ĐANG HỌC / CHƯA HỌC (GV bấm) |
| `TAI_LIEU` | ma_mon, so_bai, loai, tieu_de, link, ghi_chu, chu_de, thoi_luong, hien | `ma_mon = xu-huong` → khu XU HƯỚNG trang chủ (dòng cuối hiện trước) |
| `BAI_TAP` | ma_mon, loai (Nhóm / Cá nhân / Giữa kỳ / Cuối kỳ), tieu_de, so_bai, ty_le, han_nop, link_de, link_nop, mo_cho_sv, **ma_bt**, hien | `ma_bt` do cổng tự điền (vd `printing-gk`), **không đổi** khi đã có bài nộp |
| `THONG_BAO` | ngay, noi_dung, hien, link | Dòng trên cùng = mới nhất; trang chủ hiện 3 dòng. Nội dung có tiền tố `[Môn · Lớp]` |
| `DIEM_DANH` | thoi_gian, ma_mon, ma_bai, mssv, ho_ten, ma_pin, may, lop | Tự tạo. Xóa trên web → chuyển sang `DIEM_DANH_DA_XOA` |
| `DANH_SACH` | mssv, ho_ten, lop | Không bắt buộc. Có thì chỉ MSSV trong danh sách điểm danh được |
| `NOP_BAI` | thoi_gian, ma_nop, ma_bt, ma_mon, tieu_de, mssv, ho_ten, lop, thanh_vien, so_file, ten_file, link_thu_muc, link_ngoai, tre_han, lan_nop, cam_ket, diem, nhan_xet, ma_bien_nhan, may, id_file | Mỗi lần nộp 1 dòng. Không xóa `ma_nop`, `ma_bien_nhan` |
| `LICH_SU_DIEM` | thoi_gian, viec, ma_nop, ma_bt, mssv, ho_ten, diem_cu, diem_moi, nhan_xet_cu, nhan_xet_moi | Nhật ký mọi lần sửa/xóa điểm |
| `THAC_MAC` | thoi_gian, ma_bt, tieu_de, ma_nop, mssv, ho_ten, diem_luc_gui, ly_do, trang_thai | Thắc mắc điểm (24/48 giờ sau công bố) |
| `LUU_TRU_DIEM` | luu_luc, nam, ma_mon, mon, lop, ma_bt, tieu_de, mssv, ho_ten, thanh_vien, thoi_gian_nop, tre_han, lan_nop, diem, nhan_xet, thac_mac, cong_bo_luc, chot_luc, ma_nop, ma_bien_nhan | Tự tạo. Bảng điểm của mỗi đợt khi hết hạn thắc mắc (ĐIỂM ĐÃ CHỐT). Chỉ thêm dòng; sửa điểm sau chốt thì dòng tương ứng cập nhật theo `ma_nop` |
| `DIEM_CONG` | thoi_gian, ma_mon, lop, mssv, ho_ten, loai, diem, ly_do, ma | Xóa → `DIEM_CONG_DA_XOA` |
| `THUNG_RAC` | thoi_gian, tab, tieu_de, du_lieu | Dòng bị XÓA từ bảng QUẢN LÝ (khôi phục được) |
| `LICH_SU_SUA` | thoi_gian, viec, tab, truoc, sau | Nhật ký mọi lần sửa qua QUẢN LÝ (giờ ghi theo múi giờ dự án Apps Script) |
| `XEM_THU` | ma_xem_thu (A2), ghi_chu, han (C2), het_han_gio_VN | Link khách |
| `HUONG_DAN` | – | Giải thích cột cho người sửa tay |

### 4.2 Sheet "Trò chơi" (`GAMES_SHEET_ID`)

| Tab | Cột | Ghi chú |
|---|---|---|
| `TRO_CHOI` | ten_bo, ma_mon, loai (`4 đáp án` / `Đúng/Sai`), cau_hoi, dap_an_a..dap_an_d, dap_an_dung (A–D / Đúng / Sai), giay, giai_thich, hinh, hien, (so_bai, mo_cho_sv tùy chọn) | Các dòng cùng `ten_bo` = một bộ. Mã bộ (`bo`) = slug của `ten_bo` ⇒ **đổi tên bộ = đổi mã**, dòng cũ ở BANG_XEP_HANG không còn khớp. Không có cột id câu: câu nhận diện bằng nội dung (qid) |
| `BANG_XEP_HANG` | thoi_gian, ma_bo, ten_bo, che_do (Luyện tập / Thử thách / Cả lớp), mssv, ho_ten, diem, so_cau_dung, so_cau, thoi_gian_choi_giay, tung_cau, may | Không xóa dòng; "reset" = mốc thời gian trong `LB_RESET` |

Hiện có 9 bộ game (Kỹ thuật in 4, Bao bì 3, POSM 2), ~20 câu mỗi bộ. Bản dự phòng Blooket CSV nằm ngoài repo (thư mục dự án).

### 4.3 ScriptProperties của cổng (không nằm trong Sheet)
`SECRET` (khóa ký vé – **không xóa**, xóa là mọi vé cũ mất hiệu lực), `PINS` (PIN mở bài đang sống), `XPINS` (PIN nộp bài), `GV_DEVS` (máy giảng viên tin cậy), `LOPS` (`{ma_mon: [tên lớp…]}` – Giảng viên tự gõ, có năm trong tên, vd "… - 2027"), `GAME_OPEN`, `LB_RESET`, `XDOT` (`{ma_bt: [{at, h, arch, n, lops}]}` – mỗi lần CÔNG BỐ ĐIỂM là 1 **đợt**, chỉ gồm bài nộp trước lúc bấm; `arch` = lúc đã chép sang `LUU_TRU_DIEM`), `XPUB` / `XWIN` (bản sao đợt mới nhất chưa chốt, giữ cho tương thích), `XROOT`, `XF2:<ma_bt>:<năm>:<lớp>` (thư mục bài theo NĂM → MÔN → LỚP → BÀI, từ 07/12/2026), `XF:<ma_bt>` (thư mục mới nhất của bài; bài nộp trước 07/12 nằm ở thư mục cũ `<ma_bt> · <tên bài>`).

---

## 5. Các lệnh (op) của cổng

Gọi: `GET <contentGateUrl>?op=<op>&dev=<mã máy>&gv=<mã GV nếu có>&p=<vé>&...` hoặc `POST` thân là JSON (Content-Type `text/plain` để tránh CORS preflight – Apps Script không trả lời preflight). Trả JSON; lỗi = `{error: "..."}`.

**Ai cũng gọi được:** `content` (nội dung theo quyền), `games`, `check` (chấm 1 câu), `ping`, `file` (PDF base64 nếu có quyền), `unlock` (PIN → điểm danh + vé), `examcheck` (PIN nộp bài), `lookup` (tra điểm bằng MSSV + mã biên nhận), `myatt`, `mydc`, `lb`, `lbstart`/`lbq`/`lbsave` (chơi một mình, đang tắt), `lvjoin`/`lvme`/`lvans` (điện thoại trong phòng LIVE).
**POST ai cũng gọi:** `upload` (từng file PDF), `submit` (chốt bài nộp), `query` (thắc mắc điểm).

**Chỉ giảng viên (`teacherOnly_`):** `open`/`close`/`pins` (QR cuối buổi), `manual` (điểm danh tay), `attendance`, `today`, `delatt`, `setopen` (mở/khóa bài cả lớp), `setstatus`, `lops`/`setlops`, `tasks`, `examopen`/`examclose`, `subs`, `grade`, `delsub`, `publish`, `notice`, `setgame`, `lbfull`, `lbreset`, `lvnew`/`lvgo`/`lvstat` (điều khiển phòng LIVE), `dclog`/`dcadd`/`dcdel` (điểm cộng).
**POST chỉ giảng viên:** `admrows`, `admsave`, `admdel`, `admtrash`, `admrestore` – bảng QUẢN LÝ, chỉ các tab trong `ADM_TABS` (BAI_HOC, BAI_TAP, TAI_LIEU, THONG_BAO, MON_HOC không xóa, TRO_CHOI). Dòng nhận diện bằng số dòng + "dấu vân" MD5 nội dung: ai đó vừa sửa chỗ khác thì từ chối. Chữ ghi có tiền tố `'` để Sheet không tự đổi thành ngày/công thức.

Phòng game LIVE: trạng thái chỉ nằm trong **CacheService** (không bền, đủ cho 1 buổi). `lvNew_` chụp bộ câu hỏi lúc mở phòng và đóng phòng cũ. Kết thúc (`lvgo act=end`) mới ghi BANG_XEP_HANG "Cả lớp".

---

## 6. Triển khai

### 6.1 Website (frontend)
1. Sửa file → **kiểm tra cú pháp mọi file JS đã sửa** (vd `node -e "new (require('vm').Script)(require('fs').readFileSync('assets/js/x.js','utf8'))"`). Từng có lỗi dấu `'` trong chuỗi làm treo màn chiếu game. Trong chuỗi JS dùng `’` thay vì `'`.
2. **Cache busting:** đổi `?v=YYYYMMDDHHMM` ở **mọi** file HTML (cùng một số cho tất cả JS/CSS; `offline.js` tự đăng ký `sw.js?v=` theo số của chính nó). Không đổi `?v` = trình duyệt giữ bản cũ (service worker lấy bản đã lưu theo `?v`).
3. File tĩnh mới (ảnh, JS, trang) phải thêm vào danh sách lưu sẵn trong `sw.js` / `offline.js` để chạy offline.
4. Commit và **push thẳng lên `main`** → GitHub Pages tự đăng sau 1–2 phút. HTML có max-age 600 giây trên Pages; `sw.js` lấy trang với `cache: 'no-cache'` nên thường thấy ngay.
5. Ghi một dòng vào `docs/CHANGELOG.md` nếu thay đổi đáng kể.

### 6.2 Cổng nội dung (Apps Script)
- Dự án Apps Script tên **"HUONG ACADEMY - Cong noi dung"** trong tài khoản Google của Giảng viên (mở ở https://script.google.com).
- Bản trong repo = bản đang chạy **trừ dòng `TEACHER_CODE`** (repo để `'__TEACHER_CODE__'`). Khi dán mã mới vào trình sửa: **giữ nguyên dòng TEACHER_CODE thật**, so khớp nội dung trình sửa với repo trước khi dán (tránh ghi đè sửa đổi chưa có trong repo).
- Lưu xong phải **Triển khai → Quản lý các bản triển khai → (bút chì) Sửa → Phiên bản: Phiên bản mới → Triển khai**. Làm cách này để **giữ nguyên URL /exec** (đừng tạo "bản triển khai mới" – sẽ ra URL khác và web hỏng). Quyền: Execute as **Me**, Who has access **Anyone**.
- Bước bấm "Triển khai" phải do **Giảng viên tự bấm** (công cụ tự động thường bị chặn ở bước này). Hướng dẫn cô bằng link trực tiếp + từng bước trên **Chrome của cô**.
- Lần đầu cài mới hoàn toàn: dán Code.gs, điền TEACHER_CODE (≥ 6 ký tự), chạy hàm `setup` (tạo trigger `lockDown` mỗi giờ + `backupWeekly` Chủ nhật 22 giờ, khóa quyền thư mục), rồi triển khai Web app và đặt URL /exec vào `config.js → contentGateUrl`.
- Lịch sử phiên bản: V32 (07/12/2026) là bản hiện tại. Lùi bản: Quản lý bản triển khai → chọn phiên bản cũ.

### 6.3 Trình chiếu (tự cập nhật)
- PPT nằm trong thư mục Drive riêng tư "HUONG ACADEMY – PPT TRÌNH CHIẾU (riêng tư)", mỗi môn một thư mục con; tên file chứa "Bài N"; bản mới nhất mỗi bài thắng.
- `.github/workflows/present-sync.yml` chạy mỗi 10 phút: `tools/present/sync.py check` hỏi Apps Script thứ 2 ("HUONG ACADEMY - Tu cap nhat trinh chieu", URL trong `tools/present/config.json`, xác thực bằng **GitHub OIDC**, không có secret) → PPT nào đổi thì LibreOffice dựng từng bước hiệu ứng → WebP 1280px → mã hóa AES-GCM bằng mã giảng viên → commit vào `assets/present/`.
- Mã giảng viên trong Apps Script trình chiếu **phải trùng** mã trong Cổng nội dung. Đổi mã = sửa cả hai + triển khai cả hai; workflow tự mã hóa lại tối đa 5 bài/lần chạy.
- Lịch cron GitHub hay trễ; chạy tay: Actions → "Tự cập nhật trình chiếu" → Run workflow (ô `force` = `printing/in-04` hoặc `all`).
- Chi tiết: `docs/TRINH-CHIEU.md`.

### 6.4 Kiểm thử
- Không có bộ test trong repo cho frontend. Cách đã dùng: **mô phỏng Apps Script bằng Node** (chạy Code.gs thật với SpreadsheetApp/CacheService/PropertiesService giả, mã GV giả) + **Playwright** điều khiển trang thật (giảng viên + nhiều điện thoại giả). Dựng lại khi cần.
- `tools/cong-noi-dung/KiemThu.gs`: test trên dữ liệu TEST ngay trong Apps Script (`ktSetup → ktRun → ktCleanup`, so ảnh chụp trước/sau). Không triển khai file này.
- Trước khi báo xong: tự kiểm như một Giảng viên thật, cả luồng từ đầu đến cuối.

---

## 7. Quy tắc mã nguồn (đã trả giá mới có)

1. **Code.gs viết ES5** (`var`, `function`, không arrow, không template string, không `let/const`) – an toàn với mọi runtime Apps Script.
2. **Mọi lệnh thêm dòng mới vào Sheet dùng `appendSafe_`** (khóa ngắn + `setValues` + `flush`). `appendRow` đồng thời làm mất dòng (thử 40 máy mất 34/40). Không gọi `appendSafe_` khi đang giữ ScriptLock (nó tự nhả khóa) – trong QUẢN LÝ dùng `admAppend_`.
3. **Không dùng tham số URL tên `sid`** với giá trị dài: Apps Script /exec trả 400 không CORS.
4. Upload từ trình duyệt dùng `fetch` POST `text/plain`, **không** dùng XHR có listener upload (gây preflight, Apps Script từ chối).
5. **Không đổi tên trường dữ liệu**, tên tab, `ma_bai`, `ma_bt`, `ma_mon`.
6. Không xóa / thay chức năng đang chạy. Chỉ thêm lên trên. Không viết lại.
7. Mọi thao tác có 3 trạng thái: đang tải / thành công / lỗi (có chữ rõ ràng, nút TẢI LẠI).
8. Repo công khai: không đặt dữ liệu sinh viên, điểm, mã, email vào repo. Danh sách lớp cho vòng quay/đua vịt chỉ ở `localStorage`.
9. Ghi chú trong mã bằng tiếng Việt, dễ hiểu (người tiếp quản có thể là người Việt không chuyên).
10. CSP: mỗi trang có thẻ `Content-Security-Policy`. Thêm dịch vụ ngoài mới thì thêm tên miền vào thẻ ở **tất cả** trang.

---

## 8. Luật và sở thích của Giảng viên (bắt buộc tuân theo)

**Cách làm việc**
- **Giữ nguyên website như hiện tại.** Không tự ý đổi giao diện/nội dung, không viết lại, không đổi công nghệ khi chưa chứng minh cần. Thay đổi kiến trúc hoặc có rủi ro → đề xuất và **chờ duyệt**.
- Mỗi tính năng: lập checklist đầy đủ → làm hết trong một đợt → **tự kiểm thử đầu-cuối** (cả người chơi giả) → báo **một lần** để cô thử. Không đẩy từng mảnh rồi nhờ cô thử. Cô rất mệt khi tự phát hiện lỗi.
- Báo cáo tách rõ: đã làm / đã kiểm / chưa kiểm trong điều kiện thật.
- Cô **không rành kỹ thuật**: tiếng Việt rất đơn giản, từng bước một; làm hộ cô khi có thể. Cô làm việc giảng viên **chỉ trên Mac**.
- Ưu tiên: quản lý web (thêm/sửa/xóa) phải dễ, **làm ngay trên web từ máy Mac, không phải vào Google Sheet / đăng nhập Google** (cô sợ khóa tài khoản, sợ hộp thoại passkey).
- Góp ý từ ChatGPT/Gemini: đánh giá có lý lẽ, không làm theo mù quáng.
- Game: **đã đóng băng tính năng** (06/12/2026). Chỉ sửa lỗi, gom theo tuần. Blooket là phương án dự phòng.

**Chữ và giao diện**
- Luôn "**Giảng viên**", không bao giờ "giáo viên" (đường dẫn `/giao-vien/` giữ nguyên). Game gọi sinh viên là "**bạn**".
- Tên web "HUONG ACADEMY", nhãn "**Personal LMS**" (giữ, không đổi thành Teaching Hub).
- Không ghi tên Giảng viên, Khoa, Trường ở bất cứ đâu trên web.
- Nhãn, menu, nút, tên bài **VIẾT HOA**, độ đậm vừa, giãn chữ nhẹ; đoạn mô tả dài viết thường nhưng **chữ to**. Cô khó đọc chữ nhỏ.
- Màu: nền gần đen #030407 + navy, xanh hoàng gia #1558C9, vàng chanh #D4FF24; font Raleway (tiêu đề) / Inter (nội dung); nền "aura" gradient. Thiết kế đã được duyệt – giữ.
- Không thêm câu hướng dẫn / chữ thừa trong giao diện. Trạng thái trống = 1 dòng ngắn mờ. Gập/mở dùng mũi tên ▶ / ▼ (class `summary.ha-fold`), không viết "BẤM ĐỂ MỞ". Không làm mờ/ẩn nút chính; nút lưu đặt ngay chỗ đang sửa.
- Game: nút tiếng Anh kiểu Kahoot (START, NEXT, LET’S GO, JOIN GAME, PODIUM…). Âm thanh chỉ ở Game/Timer, phát trên máy giảng viên.

**Nghiệp vụ**
- Nguồn sự thật nội dung môn: **Đề cương môn học (ĐCMH) + slide của cô** (trong máy Mac của cô). Luôn đối chiếu trước khi viết nội dung. Trọng số: In ấn 20/30/50 · Bao bì 15/25/60 · POSM 10/20/70. Cả 3 môn hiển thị 11 tuần. Tên môn POSM: "Nghệ thuật sắp đặt và trưng bày sản phẩm POSM".
- SV mở bài từng bài (mục 3). Điện thoại cấm trong lớp trừ game, nộp bài, điểm danh.
- Phía SV gọn: giới thiệu + tóm tắt bài, trạng thái bài, bằng chứng điểm danh, biên nhận nộp bài. Tài liệu/game/điểm chỉ hiện khi cô mở. Video chỉ dùng trong lớp.
- Nộp bài: chỉ PDF, ≤ 10 MB, bắt buộc tick cam kết. Điểm ẩn tới khi cô CÔNG BỐ; SV chỉ xem điểm của mình (MSSV + mã biên nhận); cửa sổ thắc mắc 24/48 giờ rồi "ĐIỂM ĐÃ CHỐT".
- Điểm danh: có nút XÓA (dòng xóa sang `DIEM_DANH_DA_XOA`); SV xem được điểm danh của mình; quy tắc vắng 30%.
- Điểm cộng: phát biểu +1; game nhất +4 / nhì +3 / ba +2; "đi đủ" chỉ đánh dấu ĐI ĐỦ, cô tự quyết. **Không** tự động cộng từ game. Game vào bằng **tên**, không MSSV.
- Lớp học phần quản lý theo năm: tên lớp có năm, hết kỳ xóa tên khỏi danh sách lớp, dữ liệu vẫn giữ.
- Offline: chỉ máy giảng viên (không làm mạng LAN cho SV); offline phải trông giống hệt online.
- Tối đa 4 môn.

---

## 9. Việc còn mở (07/12/2026)

1. ~~Công bố điểm theo lớp/năm~~ – đã xử lý 07/12/2026: công bố theo **đợt** (bài nộp sau lần công bố trước là "chưa công bố"), hết hạn thắc mắc → tự lưu `LUU_TRU_DIEM`, sau 7 ngày bài của đợt rời danh sách BÀI NỘP (xem ở nút LƯU TRỮ). Thư mục Drive mới: `HUONG ACADEMY – Bài nộp/NĂM yyyy/<MÔN>/LỚP <tên>/<ma_bt> · <bài>/<MSSV – tên>` (năm lấy từ tên lớp, không có thì `NĂM HỌC yyyy-yyyy`).
2. Đổi tên bộ game đổi luôn mã bộ → bảng xếp hạng cũ không khớp; sửa nội dung câu đổi qid → nên tránh sửa câu khi phòng LIVE đang chạy.
3. Chưa thử tải thật 40 điện thoại trên cổng thật (giới hạn Apps Script ≈ 30 lần chạy đồng thời / tài khoản). Đã thử mô phỏng.
4. Chờ Giảng viên kiểm trong lớp thật: offline trên laptop, bảng điều khiển, điểm danh, nhạc Timer.
5. Hỏi nhà trường: có được lưu MSSV / họ tên / điểm trên Google của cá nhân không.
6. Có thể thêm môn thứ 4 "Đồ án bao bì" (`do-an-bao-bi`, cần ảnh bìa SVG).
7. Tên game Bao bì / POSM là tạm thời.
8. `README.md` mô tả "Đợt 1 / Supabase" đã cũ – dùng file này làm chuẩn.
9. Bản dự phòng (`content/*.json`) cũ hơn Sheet; chỉ dùng khi cổng lỗi.

---

## 10. Hỏi Giảng viên những gì (người tiếp quản không tự có)
- Mã giảng viên (cô tự gõ; **không bao giờ** đọc, in ra hay ghi lại mã).
- Quyền tài khoản Google (Apps Script, Sheet, Drive) và quyền ghi repo GitHub `huongtrankmms-lgtm/huong-academy`.
- Bấm "Triển khai" phiên bản Apps Script mới.
- File gốc: ĐCMH, slide PPT (trong máy Mac của cô và Drive riêng tư).
