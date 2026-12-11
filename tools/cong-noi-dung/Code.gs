/**
 * HUONG ACADEMY – "Cổng nội dung": khóa bài học thật, chạy trên máy chủ Google của cô Hương.
 * Web app: Execute as Me · Who has access: Anyone.
 *
 * - Sheet nội dung, Sheet trò chơi, thư mục PDF: RIÊNG TƯ. Website chỉ lấy được qua cổng này.
 * - Bài mở cho cả lớp: cột mo_cho_sv = Có. Để trống hoặc ghi khác = KHÓA (từ 03/12/2026).
 * - Cuối buổi giảng viên bấm "Mở bài" ở Góc giảng viên → mã PIN 6 số + QR, sống 5 phút.
 *   Sinh viên quét QR/gõ PIN + MSSV + họ tên → được ĐIỂM DANH (tab DIEM_DANH) và máy đó nhận
 *   "vé" của bài (chữ ký HMAC, chỉ cổng tạo được) để xem và tải tài liệu. Mỗi máy chỉ điểm danh
 *   1 MSSV mỗi buổi, mỗi MSSV chỉ 1 máy. Ai đã có vé thì vẫn vào được bài đó về sau.
 * - Bài chưa có vé: cổng chỉ trả tên bài. Không trả nội dung, PDF, bài tập, câu hỏi trò chơi.
 *
 * Cài đặt một lần: dán file này vào dự án Apps Script mới, sửa dòng TEACHER_CODE,
 * chọn hàm setup → Run → cho phép quyền → Deploy → New deployment → Web app
 * (Execute as: Me, Who has access: Anyone) → Deploy → gửi link /exec.
 */
var TEACHER_CODE = '__TEACHER_CODE__';                                  // mã giảng viên (giống mã Trình chiếu)
var CONTENT_SHEET_ID = '1eR433X4ddvZlGn4_L5z0P9754qtMr7fsQScr7eoRIhc';  // HUONG ACADEMY – Nội dung website
var GAMES_SHEET_ID = '1hDoGQecR1fkBwJt00_slGkMpX96vib41BL0ytUKF9ho';    // HUONG ACADEMY – Trò chơi
var DOC_FOLDER_ID = '15bHJfw5ommfW73v8FWR0Pj_KRkI8Zy3W';                // thư mục Drive HUONG ACADEMY (PDF)
var PIN_MINUTES = 5;      // mã QR/PIN cuối buổi sống 5 phút
var ATTEND_TAB = 'DIEM_DANH'; // tab điểm danh trong Sheet nội dung (riêng tư)

// Bài chỉ MỞ cho cả lớp khi cột mo_cho_sv ghi đúng "Có". Để trống, gõ sai, "Không"… đều là KHÓA (an toàn).
var OPEN_RE = /^(có|co|yes|mở|mo|x)$/i;
var ROSTER_TAB = 'DANH_SACH';   // (không bắt buộc) danh sách lớp: mssv | ho_ten | lop
var BACKUP_FOLDER = 'HUONG ACADEMY – Sao lưu Sheet';
var HIDE_RE = /^(không|khong|ẩn|an|no|0|false)$/i;
var LOCKED_KEEP = ['ma_mon', 'chuong', 'so_bai', 'ma_bai', 'ten_bai', 'hien'];
// Link XEM THỬ: tab XEM_THU, ô A2 = mã dài, ô C2 = hạn dùng (ngày giờ). Hết hạn hoặc xóa ô A2 là link tắt (chậm nhất 1 phút).
// Người xem thử thấy mọi bài, tài liệu, trò chơi; KHÔNG thấy slide/trình chiếu, đề thi, không nộp/điểm danh/chơi lấy điểm.
var GUEST_TAB = 'XEM_THU';
var GUEST_BLOCK_RE = /^(unlock|examcheck|lookup|lbstart|lbq|lbsave|lvnew|lvjoin|lvans|lvgo)$/;

/* ================= Web app ================= */
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    var who = viewer_(p);
    // Link XEM THỬ (lãnh đạo Khoa): chỉ xem, không làm gì được
    if (who.guest && GUEST_BLOCK_RE.test(String(p.op || ''))) return json_({ error: 'Link xem thử chỉ để xem' });
    if (who.guest && (p.op === 'lb' || p.op === 'lbfull')) return json_({ ok: true, since: 0, players: 0, top: [] }); // không lộ tên sinh viên
    switch (p.op) {
      case 'content': return json_(contentFor_(who));
      case 'games': return json_(gamesFor_(who));
      case 'check': return json_(checkAnswer_(who, p.q, p.a, p.run, p.u));
      // Bảng xếp hạng game (xem phần "BẢNG XẾP HẠNG" cuối file)
      case 'lbstart': return json_(lbStart_(who, p));
      case 'setgame': teacherOnly_(who); return json_(setGame_(p.bo, p.on));
      case 'lbq': return json_(lbQ_(who, p.run, p.q));
      case 'lbsave': return json_(lbSave_(p.run));
      case 'lb': return json_(lbTop_(p.bo, p.mode, false));
      case 'lbfull': teacherOnly_(who); return json_(lbTop_(p.bo, p.mode, true));
      case 'lbreset': teacherOnly_(who); return json_(lbReset_(p.bo));
      // Phòng game cả lớp (xem phần "PHÒNG GAME CẢ LỚP" cuối file)
      case 'lvnew': teacherOnly_(who); return json_(lvNew_(who, p));
      case 'lvgo': teacherOnly_(who); return json_(lvGo_(p));
      case 'lvstat': teacherOnly_(who); return json_(lvStat_(p));
      case 'lvjoin': return json_(lvJoin_(who, p));
      case 'lvme': return json_(lvMe_(p));
      case 'lvans': return json_(lvAns_(p));
      case 'file': return json_(fileFor_(who, p.id));
      case 'photos': return json_(photosPublic_()); // THƯ VIỆN ẢNH: ảnh cô tự thêm (công khai, như trang thư viện)
      case 'unlock': return json_(unlock_(p.pin, p.dev, p.mssv, p.ten));
      case 'manual': teacherOnly_(who); return json_(manual_(p.pin, p.mssv, p.ten));
      case 'setopen': teacherOnly_(who); return json_(setOpen_(p.lesson, p.value));
      case 'setstatus': teacherOnly_(who); return json_(setStatus_(p.lesson, p.value));
      case 'open': teacherOnly_(who); return json_(openPin_(p.lesson, Number(p.minutes) || PIN_MINUTES, p.lop));
      case 'lops': teacherOnly_(who); return json_({ lops: lops_() });
      case 'setlops': teacherOnly_(who); return json_(setLops_(p.mon, p.list));
      case 'attendance': teacherOnly_(who); return json_(attendance_(p.pin, p.lesson));
      case 'today': teacherOnly_(who); return json_(today_());
      case 'delatt': teacherOnly_(who); return json_(delAttend_(p.pin, p.mssv));
      case 'close': teacherOnly_(who); return json_(closePin_(p.lesson));
      case 'pins': teacherOnly_(who); return json_({ pins: activePins_() });
      case 'ping': return json_({ ok: true, teacher: who.teacher, locked: who.gvLocked || false });
      // Bài tập & Thi: nộp bài, chấm điểm (xem phần "NỘP BÀI" cuối file)
      case 'examcheck': return json_(examCheck_(p.pin, who.dev, p.mssv, p.ten));
      case 'lookup': return json_(lookup_(p.mssv, p.code, who.dev));
      case 'myatt': if (who.guest) return json_({ ok: true, mon: [] }); return json_(myAttend_(who.dev));
      case 'tasks': teacherOnly_(who); return json_(tasks_());
      case 'examopen': teacherOnly_(who); return json_(examOpen_(p.task, Number(p.minutes) || 60, p.lop));
      case 'examclose': teacherOnly_(who); return json_(examClose_(p.task, p.pin));
      case 'subs': teacherOnly_(who); return json_(subs_(p.task));
      case 'grade': teacherOnly_(who); return json_(grade_(p.id, p.diem, p.nx));
      case 'delsub': teacherOnly_(who); return json_(delSub_(p.id));
      case 'notice': teacherOnly_(who); return json_(addNotice_(p.text, p.link));
      case 'publish': teacherOnly_(who); return json_(publish_(p.task, p.on, p.hours));
      case 'archive': teacherOnly_(who); return json_(archList_(p.task));
      // ĐIỂM CỘNG (xem phần "ĐIỂM CỘNG" cuối file)
      case 'dclog': teacherOnly_(who); return json_({ ok: true, log: dcLog_(mon_(p.mon)) });
      case 'dcadd': teacherOnly_(who); return json_(dcAdd_(p.mon, p.lop, p.list));
      case 'dcdel': teacherOnly_(who); return json_(dcDel_(p.ma));
      case 'mydc': if (who.guest) return json_({ ok: true, list: [] }); return json_(myDc_(who.dev));
    }
    return json_({ error: 'op?' });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Ai đang xem: giảng viên (đúng mã) hoặc sinh viên với các vé hợp lệ */
function viewer_(p) {
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40), passes = {};
  var teacher = false, gvLocked = false;
  if (p.gv) {
    // chống dò mã giảng viên: mỗi máy sai 10 lần / 15 phút, toàn hệ thống sai 300 lần / giờ thì tạm khóa
    // (máy không gửi mã thiết bị chỉ bị tính vào giới hạn chung, để không ai khóa được máy giảng viên bằng cách gửi bừa)
    var c = CacheService.getScriptCache(), kDev = dev.length >= 16 ? 'gvf:' + dev : '', kAll = 'gvf:all:' + Math.floor(Date.now() / 3600000);
    var nDev = kDev ? Number(c.get(kDev) || 0) : 0, nAll = Number(c.get(kAll) || 0);
    // Máy giảng viên đã đăng nhập đúng trước đó (GV_DEVS) không bị khóa chung khi có người dò mã từ máy khác.
    var known = dev.length >= 16 && !!gvDevs_()[dev];
    if (nDev >= 10 || (nAll >= 300 && !known)) gvLocked = true;
    else if (TEACHER_CODE.length >= 6 && String(p.gv).trim().toUpperCase() === TEACHER_CODE.trim().toUpperCase()) { teacher = true; if (!known) gvDevAdd_(dev); }
    else { if (kDev) c.put(kDev, String(nDev + 1), 900); c.put(kAll, String(nAll + 1), 3700); }
  }
  if (dev.length >= 16) String(p.p || '').split(',').forEach(function (x) {
    var i = x.lastIndexOf('.');
    if (i > 0 && sign_(x.slice(0, i), dev) === x.slice(i + 1)) passes[x.slice(0, i)] = true;
  });
  var guest = !teacher && !!p.xem && guestOk_(p.xem);
  return { teacher: teacher, passes: guest ? {} : passes, dev: dev, gvLocked: gvLocked, guest: guest };
}
function guestToken_() {
  var c = CacheService.getScriptCache(), v = c.get('xemthu');
  if (v == null) {
    v = '';
    try {
      var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(GUEST_TAB);
      if (sh) {
        var row = sh.getRange('A2:C2').getValues()[0], han = row[2];
        // bắt buộc có hạn dùng hợp lệ; thiếu hạn hoặc đã quá hạn = tắt
        if (han instanceof Date && !isNaN(han.getTime()) && han.getTime() > Date.now()) v = String(row[0] || '').trim() + '|' + han.getTime();
      }
    } catch (e) {}
    c.put('xemthu', v, 60);
  }
  return v;
}
function guestOk_(x) {
  var t = guestToken_(), i = t.lastIndexOf('|');
  if (i < 20 || Number(t.slice(i + 1)) <= Date.now()) return false;
  return String(x).trim() === t.slice(0, i);
}
/* Đặt hạn link XEM THỬ = 7 ngày kể từ lúc chạy (ô C2). Không đổi mã. */
function giaHanXemThu7Ngay() {
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(GUEST_TAB);
  if (!sh) throw new Error('Chưa có tab XEM_THU: chạy taoLinkXemThu trước');
  var han = new Date(Date.now() + 7 * 864e5);
  sh.getRange('C1').setValue('het_han');
  sh.getRange('C2').setValue(han).setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange('D1:D2').setValues([['het_han_gio_VN'], ['Tự tắt lúc ' + Utilities.formatDate(han, 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM/yyyy') + ' (giờ Việt Nam)']]);
  CacheService.getScriptCache().remove('xemthu');
  console.log('Link xem thử dùng tới: ' + han);
}
/* Chạy 1 lần trong trình soạn Apps Script: tạo tab XEM_THU + mã mới, in link xem thử ra Nhật ký. */
function taoLinkXemThu() {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(GUEST_TAB) || ss.insertSheet(GUEST_TAB);
  var t = Utilities.getUuid().replace(/-/g, '').slice(0, 24);
  sh.getRange('A1:B2').setValues([['ma_xem_thu', 'ghi_chu'], [t, 'Link xem thử cho lãnh đạo Khoa. XÓA ô A2 là link tắt.']]);
  CacheService.getScriptCache().remove('xemthu');
  giaHanXemThu7Ngay();
  console.log('https://huongtrankmms-lgtm.github.io/huong-academy/?xem=' + t);
}
function gvDevs_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('GV_DEVS') || '{}'); } catch (e) { return {}; } }
function gvDevAdd_(dev) {
  if (dev.length < 16) return;
  var d = gvDevs_(), now = Date.now();
  d[dev] = now;
  // giữ tối đa 20 máy, bỏ máy không dùng quá 60 ngày
  var keys = Object.keys(d).filter(function (k) { return now - d[k] < 60 * 864e5; }).sort(function (a, b) { return d[b] - d[a]; }).slice(0, 20), out = {};
  keys.forEach(function (k) { out[k] = d[k]; });
  try { PropertiesService.getScriptProperties().setProperty('GV_DEVS', JSON.stringify(out)); } catch (e) {}
}
function teacherOnly_(who) {
  if (who.gvLocked) throw new Error('Nhập sai mã quá nhiều lần, thử lại sau 15 phút');
  if (!who.teacher) throw new Error('Mã giảng viên chưa đúng');
}

/* ================= Vé & mã PIN ================= */
function secret_() {
  var pr = PropertiesService.getScriptProperties(), s = pr.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); pr.setProperty('SECRET', s); }
  return s;
}
function sign_(lesson, dev) {
  var mac = Utilities.computeHmacSha256Signature('pass|' + lesson + '|' + dev, secret_());
  return Utilities.base64EncodeWebSafe(mac).replace(/=+$/, '').slice(0, 22);
}
function pins_() {
  var raw = PropertiesService.getScriptProperties().getProperty('PINS');
  var all = raw ? JSON.parse(raw) : {}, now = Date.now(), out = {};
  Object.keys(all).forEach(function (pin) { if (all[pin].exp > now) out[pin] = all[pin]; });
  return out;
}
function savePins_(pins) { PropertiesService.getScriptProperties().setProperty('PINS', JSON.stringify(pins)); }
function activePins_() {
  var pins = pins_();
  return Object.keys(pins).map(function (pin) { return { pin: pin, lesson: pins[pin].lesson, exp: pins[pin].exp, lop: pins[pin].lop || '' }; });
}
/* LỚP HỌC PHẦN: giảng viên tự gõ tên lớp cho từng môn (đổi mỗi học kỳ), lưu ở thuộc tính LOPS = { ma_mon: [tên lớp…] } */
function cleanLop_(s) { return String(s || '').replace(/[\u0000-\u001f<>=+@"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30); }
function lops_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('LOPS') || '{}'); } catch (e) { return {}; } }
function setLops_(mon, list) {
  mon = mon_(mon);
  if (!/^[a-z0-9-]{1,30}$/.test(mon)) throw new Error('Mã môn không đúng');
  var arr = []; try { arr = JSON.parse(list || '[]'); } catch (e) { throw new Error('Danh sách lớp không đúng'); }
  var seen = {}, out = [];
  (Array.isArray(arr) ? arr : []).forEach(function (x) { x = cleanLop_(x); if (x && !seen[x.toUpperCase()] && out.length < 30) { seen[x.toUpperCase()] = 1; out.push(x); } });
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var all = lops_();
    if (out.length) all[mon] = out; else delete all[mon];
    PropertiesService.getScriptProperties().setProperty('LOPS', JSON.stringify(all));
    return { ok: true, lops: all };
  } finally { lock.releaseLock(); }
}
function openPin_(lesson, minutes, lop) {
  lesson = String(lesson || '').toLowerCase();
  if (!/^[a-z0-9-]+\/[\w-]+$/.test(lesson)) throw new Error('Mã bài không đúng');
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var pins = pins_();
    Object.keys(pins).forEach(function (k) { if (pins[k].lesson === lesson) delete pins[k]; });
    var pin;
    do { pin = String(Math.floor(100000 + Math.random() * 900000)); } while (pins[pin]);
    var exp = Date.now() + Math.min(Math.max(minutes, 1), 180) * 60 * 1000;
    lop = cleanLop_(lop);
    pins[pin] = { lesson: lesson, exp: exp, at: Date.now() };
    if (lop) pins[pin].lop = lop;
    savePins_(pins);
    return { pin: pin, lesson: lesson, exp: exp, lop: lop };
  } finally { lock.releaseLock(); }
}
function closePin_(lesson) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var pins = pins_();
    Object.keys(pins).forEach(function (k) { if (pins[k].lesson === lesson) delete pins[k]; });
    savePins_(pins);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function cleanId_(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15); }
function cleanName_(s) { return String(s || '').replace(/[\u0000-\u001f<>=+@]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }

/* Quét QR / gõ PIN cuối buổi: điểm danh + nhận vé của bài */
function unlock_(pin, dev, mssv, ten) {
  dev = String(dev || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (dev.length < 16) throw new Error('Thiết bị không hợp lệ');
  mssv = cleanId_(mssv); ten = cleanName_(ten);
  if (mssv.length < 5) return { ok: false, error: 'Nhập MSSV (ít nhất 5 ký tự)' };
  if (ten.length < 4) return { ok: false, error: 'Nhập họ và tên' };
  // chống đoán mò: mỗi máy sai quá 8 lần/phút thì tạm khóa máy đó (không ảnh hưởng cả lớp)
  var c = CacheService.getScriptCache(), slot = 'fail:' + dev + ':' + Math.floor(Date.now() / 60000);
  var fails = Number(c.get(slot) || 0);
  if (fails > 8) return { ok: false, error: 'Nhập sai quá nhiều lần, chờ 1 phút rồi thử lại' };
  pin = String(pin || '').replace(/\D/g, '');
  var hit = pins_()[pin];
  if (!hit) { c.put(slot, String(fails + 1), 120); return { ok: false, error: 'Mã PIN không đúng hoặc đã hết giờ' }; }
  // có danh sách lớp: MSSV phải có trong danh sách, lấy đúng họ tên + lớp
  var lop = '', roster = roster_();
  if (roster.count) {
    var st = roster.byId[mssv];
    if (!st) return { ok: false, error: 'MSSV ' + mssv + ' không có trong danh sách lớp. Kiểm tra lại MSSV hoặc báo giảng viên.' };
    ten = st.ten || ten; lop = st.lop || '';
  }
  if (hit.lop) lop = hit.lop; // lớp cô chọn khi tạo QR
  var pass = hit.lesson + '.' + sign_(hit.lesson, dev);
  // mỗi buổi (mỗi PIN): 1 máy = 1 MSSV, 1 MSSV = 1 máy. Không khóa toàn bộ máy chủ nên cả lớp bấm cùng lúc vẫn nhanh.
  var byDev = 'd:' + pin + ':' + dev, byId = 'm:' + pin + ':' + mssv;
  var devHas = c.get(byDev), idHas = c.get(byId);
  if (devHas && devHas !== mssv) return { ok: false, error: 'Máy này đã điểm danh cho MSSV ' + devHas + ' trong buổi này' };
  if (idHas && idHas !== dev) return { ok: false, error: 'MSSV ' + mssv + ' đã điểm danh trên một máy khác' };
  if (!devHas) {
    // đánh dấu TRƯỚC khi ghi (06/12/2026): máy gửi lại lần 2 khi lần 1 còn đang xếp hàng sẽ không ghi thêm dòng trùng.
    // Ghi lỗi thì gỡ dấu để bấm lại vẫn ghi được.
    c.put(byDev, mssv, 21600); c.put(byId, dev, 21600);
    try { writeAttend_(hit.lesson, mssv, ten, pin, dev.slice(0, 8), lop); }
    catch (err) { c.remove(byDev); c.remove(byId); throw err; }
  }
  return { ok: true, lesson: hit.lesson, pass: pass, mssv: mssv, ten: ten };
}
/* Ghi thêm 1 dòng an toàn khi cả lớp gửi cùng lúc.
   Thử 40 máy (03/12): appendRow chạy song song làm MẤT dòng (40 bạn điểm danh "thành công" nhưng chỉ còn 6 dòng).
   Nên mọi lần ghi dòng mới đều xếp hàng qua 1 khóa ngắn (chỉ bước ghi, không đọc gì trong khóa). */
function appendSafe_(sh, row) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new Error('Đang có quá nhiều người gửi cùng lúc, máy sẽ tự thử lại');
  try {
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}
function writeAttend_(lesson, mssv, ten, pin, may, lop) {
  var row = [new Date(), lesson.split('/')[0], lesson.split('/')[1], "'" + mssv, "'" + ten, pin, may, lop || ''];
  appendSafe_(attendSheet_(), row);
}
/* Giảng viên điểm danh tay cho bạn không có điện thoại (trong buổi đang mở hoặc buổi đã qua) */
function manual_(pin, mssv, ten) {
  pin = String(pin || '').replace(/\D/g, '');
  var lesson = '';
  var hit = pins_()[pin];
  var pinLop = '';
  if (hit) { lesson = hit.lesson; pinLop = hit.lop || ''; }
  else {
    var past = attendance_(pin, '').rows; // buổi đã hết giờ: lấy bài từ dòng điểm danh cũ
    if (past.length) { lesson = past[0].lesson; pinLop = past[0].lop || ''; }
  }
  if (!lesson) throw new Error('Không tìm thấy buổi học có mã ' + pin);
  mssv = cleanId_(mssv); ten = cleanName_(ten);
  var roster = roster_(), lop = '';
  if (roster.count && roster.byId[mssv]) { ten = roster.byId[mssv].ten || ten; lop = roster.byId[mssv].lop || ''; }
  if (pinLop) lop = pinLop;
  if (mssv.length < 5) throw new Error('MSSV chưa đúng');
  if (ten.length < 2) throw new Error('Nhập họ và tên');
  if (attendance_(pin, '').rows.some(function (r) { return r.mssv === mssv; })) return { ok: true, dup: true, ten: ten };
  writeAttend_(lesson, mssv, ten, pin, 'GV', lop);
  return { ok: true, ten: ten };
}
function roster_() {
  return cached_('roster', function () {
    var rows = readTab_(SpreadsheetApp.openById(CONTENT_SHEET_ID), ROSTER_TAB), byId = {}, n = 0;
    rows.forEach(function (r) { var id = cleanId_(r.mssv); if (id) { byId[id] = { ten: cleanName_(r.ho_ten || r.ten || ''), lop: String(r.lop || '').trim() }; n++; } });
    return { byId: byId, count: n };
  });
}
/* Giảng viên bấm Mở/Khóa cho cả lớp ngay trên Góc giảng viên: ghi vào cột mo_cho_sv của Sheet */
function setOpen_(lesson, value) {
  lesson = String(lesson || '').toLowerCase();
  var open = OPEN_RE.test(String(value || '').trim());
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName('BAI_HOC');
  var v = sh.getDataRange().getDisplayValues(), head = v[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var cm = head.indexOf('ma_mon'), cb = head.indexOf('ma_bai'), co = head.indexOf('mo_cho_sv');
  if (cm < 0 || cb < 0) throw new Error('Sheet BAI_HOC thiếu cột ma_mon/ma_bai');
  if (co < 0) { co = head.length; sh.getRange(1, co + 1).setValue('mo_cho_sv'); }
  for (var r = 1; r < v.length; r++) {
    if (mon_(v[r][cm]) + '/' + String(v[r][cb]).trim().toLowerCase() === lesson) {
      sh.getRange(r + 1, co + 1).setValue(open ? 'Có' : 'Không');
      clearCache_('full');
      return { ok: true, open: open };
    }
  }
  throw new Error('Không thấy bài ' + lesson + ' trong Sheet');
}
/* Giảng viên tự bấm trạng thái bài: HOÀN TẤT | ĐANG HỌC | CHƯA HỌC → cột trang_thai của BAI_HOC (sinh viên chỉ xem) */
function setStatus_(lesson, value) {
  lesson = String(lesson || '').toLowerCase();
  var label = value === 'done' ? 'Hoàn tất' : value === 'doing' ? 'Đang học' : '';
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName('BAI_HOC');
  var v = sh.getDataRange().getDisplayValues(), head = v[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var cm = head.indexOf('ma_mon'), cb = head.indexOf('ma_bai'), ct = head.indexOf('trang_thai');
  if (cm < 0 || cb < 0) throw new Error('Sheet BAI_HOC thiếu cột ma_mon/ma_bai');
  for (var r = 1; r < v.length; r++) {
    if (mon_(v[r][cm]) + '/' + String(v[r][cb]).trim().toLowerCase() === lesson) {
      if (ct < 0) { ct = head.length; sh.getRange(1, ct + 1).setValue('trang_thai'); }
      sh.getRange(r + 1, ct + 1).setValue(label);
      clearCache_('full');
      return { ok: true, status: value === 'done' || value === 'doing' ? value : '' };
    }
  }
  throw new Error('Không thấy bài ' + lesson + ' trong Sheet');
}
function clearCache_(key) {
  var c = CacheService.getScriptCache(), keys = [key + ':n'];
  for (var i = 0; i < 20; i++) keys.push(key + ':' + i);
  c.removeAll(keys);
}
function attendSheet_() {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(ATTEND_TAB);
  if (!sh) {
    sh = ss.insertSheet(ATTEND_TAB);
    sh.appendRow(['thoi_gian', 'ma_mon', 'ma_bai', 'mssv', 'ho_ten', 'ma_pin', 'may', 'lop']);
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sh.getRange('D:D').setNumberFormat('@');
  }
  return sh;
}
/* Danh sách điểm danh của một buổi (theo PIN) hoặc mọi buổi của một bài (cho Góc giảng viên) */
function attendance_(pin, lesson) {
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(ATTEND_TAB);
  if (!sh || sh.getLastRow() < 2) return { rows: [] };
  var nc = Math.min(Math.max(sh.getLastColumn(), 6), 8);
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, nc).getValues(), out = [];
  pin = String(pin || ''); lesson = String(lesson || '').toLowerCase();
  v.forEach(function (r) {
    var key = String(r[1]).toLowerCase() + '/' + String(r[2]).toLowerCase();
    if ((pin && String(r[5]) === pin) || (!pin && lesson && key === lesson))
      out.push({ t: r[0] instanceof Date ? r[0].getTime() : String(r[0]), mssv: String(r[3]).replace(/^'/, ''), ten: String(r[4]).replace(/^'/, ''), pin: String(r[5]),
        lesson: key, may: String(r[6] || ''), lop: String(r[7] || '') });
  });
  return { rows: out };
}

/* Điểm danh HÔM NAY (mọi bài) + danh sách lớp DANH_SACH (nếu có) – cho trang Điểm danh trên máy giảng viên */
function today_() {
  var tz = Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', day = Utilities.formatDate(new Date(), tz, 'yyyyMMdd'), rows = [];
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(ATTEND_TAB);
  if (sh && sh.getLastRow() >= 2) {
    var start = Math.max(2, sh.getLastRow() - 1999);
    var nc = Math.min(Math.max(sh.getLastColumn(), 6), 8);
    var v = sh.getRange(start, 1, sh.getLastRow() - start + 1, nc).getValues();
    v.forEach(function (r) {
      if (!(r[0] instanceof Date) || Utilities.formatDate(r[0], tz, 'yyyyMMdd') !== day) return;
      rows.push({ t: r[0].getTime(), mssv: String(r[3]).replace(/^'/, ''), ten: String(r[4]).replace(/^'/, ''), pin: String(r[5]),
        lesson: String(r[1]).toLowerCase() + '/' + String(r[2]).toLowerCase(), may: String(r[6] || ''), lop: String(r[7] || '') });
    });
  }
  var ro = roster_(), list = [];
  for (var id in ro.byId) if (ro.byId.hasOwnProperty(id)) list.push({ mssv: id, ten: ro.byId[id].ten, lop: ro.byId[id].lop });
  return { day: day, rows: rows, roster: list };
}

/* Giảng viên XÓA 1 lượt điểm danh (bạn điểm danh xong rồi về, 05/12/2026).
   Không mất dấu: dòng bị xóa được chép sang tab DIEM_DANH_DA_XOA kèm giờ xóa. */
function delAttend_(pin, mssv) {
  pin = String(pin || '').replace(/\D/g, ''); mssv = cleanId_(mssv);
  if (!pin || mssv.length < 3) throw new Error('Thiếu mã buổi hoặc MSSV');
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(ATTEND_TAB);
  if (!sh || sh.getLastRow() < 2) return { ok: true, n: 0 };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new Error('Máy chủ đang bận, cô bấm lại nhé');
  try {
    var nc = sh.getLastColumn(), v = sh.getRange(2, 1, sh.getLastRow() - 1, nc).getValues(), hits = [];
    v.forEach(function (r, i) { if (String(r[5]) === pin && String(r[3]).replace(/^'/, '') === mssv) hits.push(i + 2); });
    if (!hits.length) return { ok: true, n: 0 };
    var log = ss.getSheetByName(ATTEND_TAB + '_DA_XOA');
    if (!log) { log = ss.insertSheet(ATTEND_TAB + '_DA_XOA'); log.appendRow(['gio_xoa', 'thoi_gian', 'ma_mon', 'ma_bai', 'mssv', 'ho_ten', 'ma_pin', 'may', 'lop']); log.setFrozenRows(1); }
    hits.slice().reverse().forEach(function (row) {
      var vals = sh.getRange(row, 1, 1, nc).getValues()[0];
      log.appendRow([new Date()].concat(vals));
      sh.deleteRow(row);
    });
    SpreadsheetApp.flush();
    // bạn đó có thể điểm danh lại trong buổi này nếu cô muốn
    CacheService.getScriptCache().remove('m:' + pin + ':' + mssv);
    return { ok: true, n: hits.length };
  } finally { lock.releaseLock(); }
}

/* Sinh viên xem điểm danh CỦA MÌNH (05/12/2026): chỉ các MSSV đã từng điểm danh trên CHÍNH máy này
   (cột may = 8 ký tự đầu mã máy), nên không xem được của bạn khác. Mỗi môn: số buổi đi / tổng số buổi của lớp mình. */
function myAttend_(dev) {
  dev = String(dev || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (dev.length < 16) return { ok: true, mon: [] };
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(ATTEND_TAB);
  if (!sh || sh.getLastRow() < 2) return { ok: true, mon: [] };
  var nc = Math.min(Math.max(sh.getLastColumn(), 6), 8), d8 = dev.slice(0, 8);
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, nc).getValues(), ids = {}, rows = [];
  v.forEach(function (r) {
    var row = { mon: String(r[1]).toLowerCase(), mssv: String(r[3]).replace(/^'/, ''), ten: String(r[4]).replace(/^'/, ''), pin: String(r[5]), may: String(r[6] || ''), lop: String(r[7] || ''), t: r[0] instanceof Date ? r[0].getTime() : 0 };
    rows.push(row);
    if (row.may === d8 && row.mssv) ids[row.mssv] = row.ten;
  });
  var out = [];
  Object.keys(ids).forEach(function (mssv) {
    var mons = {};
    rows.forEach(function (r) { if (r.mssv === mssv) { mons[r.mon] = mons[r.mon] || { lop: '', di: {} }; mons[r.mon].di[r.pin] = 1; if (r.lop) mons[r.mon].lop = r.lop; } });
    Object.keys(mons).forEach(function (mon) {
      var m = mons[mon], all = {};
      rows.forEach(function (r) { if (r.mon === mon && (!m.lop || !r.lop || r.lop === m.lop)) all[r.pin] = 1; });
      var tong = Object.keys(all).length, di = Object.keys(m.di).length;
      out.push({ mssv: mssv, ten: ids[mssv], mon: mon, lop: m.lop, di: di, tong: tong, vang: tong - di });
    });
  });
  return { ok: true, mon: out };
}

/* ================= Đọc Sheet ================= */
function readTab_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh) return [];
  var v = sh.getDataRange().getDisplayValues();
  if (v.length < 2) return [];
  var head = v[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var out = [];
  for (var r = 1; r < v.length; r++) {
    var o = {}, any = false;
    for (var i = 0; i < head.length; i++) {
      if (!head[i]) continue;
      var val = String(v[r][i] == null ? '' : v[r][i]).trim();
      o[head[i]] = val;
      if (val) any = true;
    }
    if (any && !HIDE_RE.test(o.hien || '')) out.push(o);
  }
  return out;
}
function cached_(key, fn) {
  var c = CacheService.getScriptCache(), n = c.get(key + ':n');
  if (n) {
    var keys = []; for (var i = 0; i < Number(n); i++) keys.push(key + ':' + i);
    var got = c.getAll(keys), s = '';
    for (var j = 0; j < keys.length; j++) { if (got[keys[j]] == null) { s = null; break; } s += got[keys[j]]; }
    if (s) return JSON.parse(s);
  }
  var data = fn(), str = JSON.stringify(data), parts = {}, k = 0;
  for (var off = 0; off < str.length; off += 90000) parts[key + ':' + (k++)] = str.substr(off, 90000);
  parts[key + ':n'] = String(k);
  try { c.putAll(parts, 60); } catch (x) {}
  return data;
}
function mon_(s) { return String(s || '').trim().toLowerCase(); }
function fileId_(url) { var m = /\/d\/([\w-]{20,})/.exec(url || '') || /[?&]id=([\w-]{20,})/.exec(url || ''); return m ? m[1] : ''; }
function urls_(text) { return String(text || '').match(/https?:\/\/[^\s|]+/g) || []; }

/* Toàn bộ Sheet + bảng tra: bài nào mở cho cả lớp, số bài → mã bài, file → bài */
function full_() {
  return cached_('full', function () {
    var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID);
    var t = { MON_HOC: readTab_(ss, 'MON_HOC'), BAI_HOC: readTab_(ss, 'BAI_HOC'), TAI_LIEU: readTab_(ss, 'TAI_LIEU'), BAI_TAP: readTab_(ss, 'BAI_TAP'), THONG_BAO: readTab_(ss, 'THONG_BAO') };
    var openAll = {}, byNo = {}, fileLesson = {};
    t.BAI_HOC.forEach(function (r) {
      var key = mon_(r.ma_mon) + '/' + String(r.ma_bai || '').trim().toLowerCase();
      if (OPEN_RE.test(String(r.mo_cho_sv || '').trim())) openAll[key] = true;
      byNo[mon_(r.ma_mon) + '#' + String(r.so_bai || '').trim()] = key;
      [r.link_slide].concat(urls_(r.doc_them)).map(fileId_).filter(String).forEach(function (id) { fileLesson[id] = key; });
    });
    return { tabs: t, openAll: openAll, byNo: byNo, fileLesson: fileLesson };
  });
}
function can_(who, f, key) { key = String(key || '').toLowerCase(); return !key || who.teacher || who.guest || f.openAll[key] || who.passes[key]; }
function rowLesson_(f, r) {
  if (r.so_bai && f.byNo[mon_(r.ma_mon) + '#' + String(r.so_bai).trim()]) return f.byNo[mon_(r.ma_mon) + '#' + String(r.so_bai).trim()];
  var id = fileId_(r.link || r.link_de || '');
  if (id && f.fileLesson[id]) return f.fileLesson[id];
  // tài liệu không ghi so_bai nhưng ghi chú "dùng trong Bài 4" → coi như thuộc Bài 4 (khóa theo bài đó)
  var m = /b[àa]i\s*(\d+)/i.exec(String(r.ghi_chu || ''));
  if (m && f.byNo[mon_(r.ma_mon) + '#' + m[1]]) return f.byNo[mon_(r.ma_mon) + '#' + m[1]];
  return '';
}

// Bài tập/thi mở khi: giảng viên xem; hoặc cột mo_cho_sv của dòng = "Có";
// hoặc dòng gắn với một bài (so_bai) mà máy này đã được mở, và mo_cho_sv của dòng không ghi "Không".
// Thi giữa kỳ/cuối kỳ không gắn bài thì luôn khoá cho tới khi ghi "Có".
var TASK_KEEP = ['ma_mon', 'loai', 'tieu_de', 'so_bai', 'han_nop', 'ma_bt'];
function isExam_(r) { return /giữa|giua|cuối|cuoi/i.test(String(r.loai || '')); }
function taskOpen_(who, f, r) {
  if (who.teacher) return true;
  if (who.guest) return !isExam_(r); // xem thử: thấy bài tập, không thấy đề thi
  // đã nhập đúng mã PIN nộp bài của đề này: được xem đề
  if (r.ma_bt && who.passes['bt/' + String(r.ma_bt).trim().toLowerCase()]) return true;
  var m = String(r.mo_cho_sv || '').trim().toLowerCase();
  if (m === 'có' || m === 'co') return true;
  if (m === 'không' || m === 'khong') return false;
  if (isExam_(r)) return false;
  var key = rowLesson_(f, r);
  return !!key && can_(who, f, key);
}

// Tab THONG_BAO (không bắt buộc): noi_dung | ngay | hien | link. Ghi "Không" ở cột hien để tắt một dòng.
// Dòng trên cùng = mới nhất (Bảng điều khiển chèn thông báo mới vào ngay dưới dòng tiêu đề).
function notices_(rows) {
  return (rows || []).filter(function (r) {
    return String(r.noi_dung || '').trim() && !/^(không|khong|no)$/i.test(String(r.hien || '').trim());
  }).slice(0, 3).map(function (r) { return { noi_dung: r.noi_dung, ngay: r.ngay || '', link: /^https:\/\//i.test(String(r.link || '').trim()) ? String(r.link).trim() : '' }; });
}
/* Bảng điều khiển: giảng viên gõ 1 dòng → thêm thông báo lên ĐẦU tab THONG_BAO (chỉ giảng viên gọi được) */
function addNotice_(text, link) {
  text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  link = String(link || '').trim();
  if (!text) throw new Error('Chưa có nội dung thông báo');
  if (link && !/^https:\/\/[^\s"<>]+$/i.test(link)) link = '';
  if (/^[=+\-@]/.test(text)) text = "'" + text; // không để Sheet hiểu là công thức
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName('THONG_BAO');
  if (!sh) { sh = ss.insertSheet('THONG_BAO'); sh.getRange(1, 1, 1, 4).setValues([['ngay', 'noi_dung', 'hien', 'link']]); }
  var head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  ['ngay', 'noi_dung', 'hien', 'link'].forEach(function (h) { if (head.indexOf(h) < 0) { head.push(h); sh.getRange(1, head.length).setValue(h); } });
  var ngay = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
  var row = head.map(function (h) { return h === 'ngay' ? "'" + ngay : h === 'noi_dung' ? text : h === 'hien' ? 'Có' : h === 'link' ? link : ''; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { sh.insertRowBefore(2); sh.getRange(2, 1, 1, row.length).setValues([row]); SpreadsheetApp.flush(); }
  finally { lock.releaseLock(); }
  clearCache_('full');
  return { ok: true, ngay: ngay, noi_dung: text.replace(/^'/, ''), link: link };
}

function contentFor_(who) {
  var f = full_(), t = f.tabs;
  var bai = t.BAI_HOC.map(function (r) {
    var key = mon_(r.ma_mon) + '/' + String(r.ma_bai || '').trim().toLowerCase();
    if (can_(who, f, key)) {
      var o = JSON.parse(JSON.stringify(r)); o.mo_cho_sv = 'Có';
      if (who.guest) { o.link_slide = ''; o.ten_slide = ''; } // xem thử: không có slide
      // đề thi gắn bài này còn khoá thì không gửi phần "Nhiệm vụ" (thường chép lại đề)
      if (t.BAI_TAP.some(function (x) { return isExam_(x) && rowLesson_(f, x) === key && !taskOpen_(who, f, x); })) o.nhiem_vu = '';
      return o;
    }
    var s = {}; LOCKED_KEEP.forEach(function (k) { s[k] = r[k] || ''; }); s.mo_cho_sv = 'Không';
    return s; // bài chưa mở: chỉ còn tên bài
  });
  var lockedTaskFiles = {};
  t.BAI_TAP.forEach(function (r) { var id = fileId_(r.link_de || ''); if (id && !taskOpen_(who, f, r)) lockedTaskFiles[id] = 1; });
  var keep = function (r) { return can_(who, f, rowLesson_(f, r)) && !lockedTaskFiles[fileId_(r.link || '')] && !(who.guest && isSlide_(f, r)); };
  // Bài tập & thi: giữ trong Sheet, chỉ trả nội dung khi đã mở; chưa mở thì chỉ còn tên + "khoa".
  var bt = t.BAI_TAP.map(function (r) {
    if (taskOpen_(who, f, r)) return r;
    var s = {}; TASK_KEEP.forEach(function (k) { s[k] = r[k] || ''; }); s.khoa = 'Có';
    return s;
  });
  var out = { tabs: { MON_HOC: t.MON_HOC, BAI_HOC: bai, TAI_LIEU: t.TAI_LIEU.filter(keep), BAI_TAP: bt, THONG_BAO: notices_(t.THONG_BAO) }, teacher: who.teacher, guest: !!who.guest };
  if (who.teacher) { out.openAll = Object.keys(f.openAll); out.pins = activePins_(); }
  return out;
}

// Slide bài giảng: file ở cột link_slide của BAI_HOC, hoặc dòng TAI_LIEU loại slide/ppt
function isSlide_(f, r) {
  var id = fileId_(r.link || '');
  if (id && f.tabs.BAI_HOC.some(function (b) { return fileId_(b.link_slide) === id; })) return true;
  return /slide|ppt|trình chiếu|trinh chieu/i.test(String(r.loai || '') + ' ' + String(r.ghi_chu || ''));
}
function gameRowsAll_() { return cached_('games', function () { return readTab_(SpreadsheetApp.openById(GAMES_SHEET_ID), 'TRO_CHOI'); }); }
/* Bộ trò chơi MỞ cho sinh viên: giảng viên bấm MỞ trên trang Games (lưu GAME_OPEN), hoặc ghi "Có" ở cột mo_cho_sv
   của bất kỳ dòng nào trong bộ. Mặc định: KHÓA (sinh viên không thấy câu hỏi, không chơi được). */
function gameOpenProp_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('GAME_OPEN') || '{}'); } catch (e) { return {}; } }
function gameOpen_() {
  var o = gameOpenProp_(), out = {};
  Object.keys(o).forEach(function (k) { out[k] = true; });
  gameRowsAll_().forEach(function (r) { if (OPEN_RE.test(String(r.mo_cho_sv || '').trim())) out[lbSlug_(r.ten_bo)] = true; });
  return out;
}
function setGame_(bo, on) {
  bo = lbClean_(bo); if (!bo) return { ok: false, error: 'Thiếu bộ câu hỏi' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var o = gameOpenProp_();
    if (String(on) === '1') o[bo] = Date.now(); else delete o[bo];
    PropertiesService.getScriptProperties().setProperty('GAME_OPEN', JSON.stringify(o));
  } finally { lock.releaseLock(); }
  return { ok: true, open: !!gameOpen_()[bo] };
}
function gameRows_(who) {
  var f = full_(), rows = gameRowsAll_();
  if (who.teacher) return rows;
  if (who.guest) return rows; // xem thử: thấy mọi bộ (không có đáp án)
  var open = gameOpen_();
  // Sinh viên: chỉ bộ giảng viên đã mở; trò chơi gắn với một bài (cột so_bai) còn cần bài đó mở.
  return rows.filter(function (r) {
    return open[lbSlug_(r.ten_bo)] && (!r.so_bai || can_(who, f, f.byNo[mon_(r.ma_mon) + '#' + String(r.so_bai).trim()] || ''));
  });
}

// Sinh viên KHÔNG nhận đáp án đúng và giải thích: mỗi câu có mã qid, chọn xong máy hỏi lại cổng (op=check).
// Giảng viên (đã nhập mã) vẫn nhận đủ để chiếu lớp không phải chờ.
function gamesFor_(who) {
  var rows = gameRows_(who);
  if (who.teacher) return { rows: rows, open: Object.keys(gameOpen_()) };
  var out = [], shown = {}, locked = {};
  rows.forEach(function (r) { shown[lbSlug_(r.ten_bo)] = 1; });
  // bộ chưa mở: chỉ gửi tên bộ + số câu (để hiện 🔒), không gửi câu hỏi
  gameRowsAll_().forEach(function (r) {
    var id = lbSlug_(r.ten_bo); if (!String(r.ten_bo || '').trim() || shown[id]) return;
    if (!locked[id]) locked[id] = { id: id, title: String(r.ten_bo).trim(), ma_mon: r.ma_mon || '', n: 0 };
    locked[id].n++;
  });
  rows.forEach(function (r) {
    var k = answerKey_(r);
    if (!k) return; // câu thiếu đáp án: bỏ qua như trước
    var o = {};
    Object.keys(r).forEach(function (h) { if (h !== 'dap_an_dung' && h !== 'giai_thich') o[h] = r[h]; });
    o.qid = k.qid; o.kieu = k.tf ? 'tf' : 'mcq';
    out.push(o);
  });
  return { rows: out, check: true, locked: Object.keys(locked).map(function (k) { return locked[k]; }) };
}

function checkAnswer_(who, qid, a, sid, u) {
  qid = String(qid || '');
  var rows = gameRows_(who);
  for (var i = 0; i < rows.length; i++) {
    var k = answerKey_(rows[i]);
    if (k && k.qid === qid) {
      var res = { ok: true, correct: k.correct, right: Number(a) === k.correct, explain: String(rows[i].giai_thich || '').trim() };
      if (sid) lbScore_(sid, qid, res.right, rows[i], u, res);
      return res;
    }
  }
  return { error: 'Không tìm thấy câu hỏi (bộ câu hỏi vừa được sửa?). Tải lại trang.' };
}

/* Đáp án đúng của một dòng TRO_CHOI (giống cách web đọc: A–D, 1–4, Đúng/Sai hoặc ghi nguyên văn) */
function plain_(s) {
  s = String(s || '').toLowerCase();
  var map = { a: 'àáạảãâầấậẩẫăằắặẳẵ', e: 'èéẹẻẽêềếệểễ', i: 'ìíịỉĩ', o: 'òóọỏõôồốộổỗơờớợởỡ', u: 'ùúụủũưừứựửữ', y: 'ỳýỵỷỹ', d: 'đ' };
  Object.keys(map).forEach(function (k) { s = s.replace(new RegExp('[' + map[k] + ']', 'g'), k); });
  return s.replace(/[^a-z0-9]/g, '');
}
function answerKey_(r) {
  var q = String(r.cau_hoi || '').trim(), set = String(r.ten_bo || '').trim();
  if (!q || !set) return null;
  var ans = String(r.dap_an_dung || '').trim(), n = plain_(ans), correct = -1;
  var opts = [r.dap_an_a, r.dap_an_b, r.dap_an_c, r.dap_an_d].map(function (x) { return String(x || '').trim(); });
  var filled = opts.filter(String).length, loai = plain_(r.loai);
  var tfv = /^(dung|d|true|t|yes|co|1)$/.test(n) ? 0 : /^(sai|s|false|f|no|khong|0|2)$/.test(n) ? 1 : -1;
  var tf = (/dungsai|truefalse|ds|tf/.test(loai) && !/4/.test(loai)) || (filled === 0 && tfv >= 0);
  if (tf) { correct = tfv; }
  else {
    while (opts.length && !opts[opts.length - 1]) opts.pop();
    if (opts.length < 2 || opts.some(function (o) { return !o; })) return null;
    var m;
    if ((m = /^[A-Da-d]\b/.exec(ans))) correct = 'abcd'.indexOf(m[0].toLowerCase());
    else if ((m = /^([1-4])\b/.exec(ans))) correct = Number(m[1]) - 1;
    if (correct < 0 || correct >= opts.length) correct = opts.map(plain_).indexOf(n);
  }
  if (correct < 0) return null;
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, set + '|' + q, Utilities.Charset.UTF_8);
  var qid = Utilities.base64EncodeWebSafe(d).replace(/=+$/, '').slice(0, 14);
  return { qid: qid, tf: tf, correct: correct };
}

/* PDF: chỉ gửi khi file thuộc bài người xem được mở (hoặc tài liệu chung) */
function fileFor_(who, id) {
  id = String(id || '');
  var f = full_(), allowed = false;
  if (f.fileLesson[id]) allowed = can_(who, f, f.fileLesson[id]);
  else allowed = f.tabs.TAI_LIEU.some(function (r) { return fileId_(r.link) === id && can_(who, f, rowLesson_(f, r)); });
  // file đề thi/bài tập: chỉ khi dòng BAI_TAP đó đã mở (kể cả khi file cũng nằm trong TAI_LIEU)
  var tasks = f.tabs.BAI_TAP.filter(function (r) { return fileId_(r.link_de || '') === id; });
  if (tasks.length) allowed = tasks.some(function (r) { return taskOpen_(who, f, r); });
  if (who.guest && f.tabs.BAI_HOC.some(function (b) { return fileId_(b.link_slide) === id; })) allowed = false;
  if (who.guest && f.tabs.TAI_LIEU.some(function (r) { return fileId_(r.link) === id && isSlide_(f, r); })) allowed = false;
  if (!allowed) return { error: 'Bài này chưa mở' };
  var file = DriveApp.getFileById(id), blob = file.getBlob();
  if (blob.getBytes().length > 30 * 1024 * 1024) return { error: 'File quá lớn' };
  return { name: file.getName(), mime: blob.getContentType(), b64: Utilities.base64Encode(blob.getBytes()) };
}

/* ================= Khóa thư mục & Sheet (riêng tư) ================= */
function lockDown() {
  var priv = function (x) {
    try { if (x.getSharingAccess() !== DriveApp.Access.PRIVATE) x.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); }
    catch (err) { console.warn('Không đổi được quyền: ' + x.getName() + ' – ' + err); }
  };
  (function walk(folder) {
    priv(folder);
    var fs = folder.getFiles(); while (fs.hasNext()) priv(fs.next());
    var ds = folder.getFolders(); while (ds.hasNext()) walk(ds.next());
  })(DriveApp.getFolderById(DOC_FOLDER_ID));
  [CONTENT_SHEET_ID, GAMES_SHEET_ID].forEach(function (id) { priv(DriveApp.getFileById(id)); });
}

/* ================= Chạy một lần ================= */
function setup() {
  if (TEACHER_CODE.indexOf('__') === 0) throw new Error('Chưa điền TEACHER_CODE ở dòng đầu file');
  secret_();
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('lockDown').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('backupWeekly').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(22).create();
  lockDown();
  ensureTaskIds_();
  submitSheet_();
  var f = full_();
  console.log('Xong. Bài học: ' + f.tabs.BAI_HOC.length + ' · mở cho cả lớp: ' + Object.keys(f.openAll).length);
}

/* ================= Sao lưu hằng tuần (Chủ nhật 22 giờ) ================= */
// Tạo bản sao Sheet NỘI DUNG (gồm cả tab DIEM_DANH) và Sheet TRÒ CHƠI (TRO_CHOI + BANG_XEP_HANG, từ 06/12/2026)
// trong thư mục riêng, mỗi loại giữ 10 bản gần nhất.
function backupWeekly() {
  var it = DriveApp.getFoldersByName(BACKUP_FOLDER);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_FOLDER);
  var day = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  [['Sao lưu nội dung ', CONTENT_SHEET_ID], ['Sao lưu trò chơi ', GAMES_SHEET_ID]].forEach(function (k) {
    DriveApp.getFileById(k[1]).makeCopy(k[0] + day, folder);
    var files = [], fs = folder.getFiles();
    while (fs.hasNext()) { var f = fs.next(); if (f.getName().indexOf(k[0]) === 0) files.push(f); }
    files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
    files.slice(10).forEach(function (f) { f.setTrashed(true); });
  });
}

/* =====================================================================
   NỘP BÀI & CHẤM ĐIỂM (Bài tập & Thi)
   - Mỗi dòng tab BAI_TAP có mã riêng ở cột ma_bt (cổng tự điền nếu trống).
   - Giảng viên bấm "MỞ NỘP BÀI" ở Góc giảng viên → mã PIN 6 số + QR, sống trong thời gian cô chọn.
   - Sinh viên nhập PIN + MSSV + họ tên → xem đề, tải file lên. File nằm trong thư mục Drive RIÊNG TƯ
     "HUONG ACADEMY – Bài nộp / <mã bài> · <tên bài> / <MSSV> – <họ tên>" của cô.
   - Mỗi lần nộp ghi 1 dòng ở tab NOP_BAI (Sheet nội dung). Nộp lại = thêm dòng mới (lần 2, 3…).
   - Nộp sau giờ đóng (trong 10 phút ân hạn) vẫn nhận nhưng ghi "Muộn N phút".
   - Cô chấm điểm + nhận xét ngay trên Góc giảng viên (ghi vào cột diem, nhan_xet).
   - Sinh viên chỉ xem được điểm của mình, bằng MSSV + mã biên nhận, và chỉ khi cô đã bấm "CÔNG BỐ ĐIỂM".
   ===================================================================== */
var SUBMIT_TAB = 'NOP_BAI';
var SUBMIT_FOLDER = 'HUONG ACADEMY – Bài nộp';
var SUBMIT_GRACE_MIN = 10;   // phút ân hạn sau giờ đóng (ghi "Muộn")
var SUBMIT_MAX_MB = 10;      // mỗi file PDF tối đa 10 MB (giảng viên chọn 03/12/2026)
var SUBMIT_MAX_FILES = 10;
var SUB_HEAD = ['thoi_gian', 'ma_nop', 'ma_bt', 'ma_mon', 'tieu_de', 'mssv', 'ho_ten', 'lop', 'thanh_vien', 'so_file',
  'ten_file', 'link_thu_muc', 'link_ngoai', 'tre_han', 'lan_nop', 'cam_ket', 'diem', 'nhan_xet', 'ma_bien_nhan', 'may', 'id_file'];

function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (b.op === 'upload') return json_(upload_(b));
    if (b.op === 'submit') return json_(submit_(b));
    if (b.op === 'query') return json_(query_(b));
    // QUẢN LÝ (Góc giảng viên): thêm / sửa / xóa / khôi phục dòng nội dung. Chỉ giảng viên.
    if (/^adm/.test(String(b.op || ''))) { var who = viewer_(b); teacherOnly_(who); return json_(admin_(b)); }
    return json_({ error: 'op?' });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

function cleanTask_(s) { return String(s || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40); }
function kindCode_(loai) {
  var l = String(loai || '').toLowerCase();
  if (/nhóm|nhom/.test(l)) return 'nhom';
  if (/cá nhân|ca nhan/.test(l)) return 'cn';
  if (/giữa|giua/.test(l)) return 'gk';
  if (/cuối|cuoi/.test(l)) return 'ck';
  return 'bt';
}
function isGroup_(r) { return /nhóm|nhom/i.test(String(r.loai || '')); }

/* Điền mã bài (cột ma_bt) cho các dòng BAI_TAP còn trống. Mã cũ giữ nguyên. */
function ensureTaskIds_() {
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName('BAI_TAP');
  if (!sh || sh.getLastRow() < 1) return 0;
  var v = sh.getDataRange().getDisplayValues(), head = v[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var cm = head.indexOf('ma_mon'), cl = head.indexOf('loai'), ct = head.indexOf('tieu_de'), ci = head.indexOf('ma_bt');
  if (cm < 0 || ct < 0) return 0;
  if (ci < 0) { ci = head.length; sh.getRange(1, ci + 1).setValue('ma_bt'); }
  var used = {}, n = 0;
  for (var r = 1; r < v.length; r++) { var x = cleanTask_(v[r][ci]); if (x) used[x] = 1; }
  for (r = 1; r < v.length; r++) {
    if (cleanTask_(v[r][ci]) || !String(v[r][ct]).trim() || !String(v[r][cm]).trim()) continue;
    var base = cleanTask_(mon_(v[r][cm]) + '-' + kindCode_(cl >= 0 ? v[r][cl] : '')), id = base, k = 1;
    while (used[id]) id = base + (++k);
    used[id] = 1; sh.getRange(r + 1, ci + 1).setValue(id); n++;
  }
  if (n) clearCache_('full');
  return n;
}
function taskById_(id) {
  id = cleanTask_(id);
  var rows = full_().tabs.BAI_TAP;
  for (var i = 0; i < rows.length; i++) if (cleanTask_(rows[i].ma_bt) === id) return rows[i];
  return null;
}

/* Mã PIN nộp bài: lưu riêng với mã điểm danh */
function xpins_() {
  var raw = PropertiesService.getScriptProperties().getProperty('XPINS');
  var all = raw ? JSON.parse(raw) : {}, now = Date.now(), out = {};
  Object.keys(all).forEach(function (pin) { if (all[pin].exp + SUBMIT_GRACE_MIN * 60000 > now) out[pin] = all[pin]; });
  return out;
}
function saveXpins_(x) { PropertiesService.getScriptProperties().setProperty('XPINS', JSON.stringify(x)); }
function examOpen_(task, minutes, lop) {
  task = cleanTask_(task);
  var r = taskById_(task);
  if (!r) { ensureTaskIds_(); r = taskById_(task); }
  if (!r) throw new Error('Không thấy bài ' + task + ' trong tab BAI_TAP');
  examFolder_(task, r, lop); // tạo sẵn thư mục để cả lớp nộp cùng lúc không bị trùng thư mục
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var x = xpins_(), lessonPins = pins_();
    lop = cleanLop_(lop);
    // mỗi LỚP một mã riêng: mở cho lớp B không làm mất mã của lớp A đang nộp
    Object.keys(x).forEach(function (k) { if (x[k].task === task && String(x[k].lop || '') === lop) delete x[k]; });
    var pin;
    do { pin = String(Math.floor(100000 + Math.random() * 900000)); } while (x[pin] || lessonPins[pin]);
    var exp = Date.now() + Math.min(Math.max(minutes, 5), 20160) * 60000; // 5 phút … 14 ngày
    x[pin] = { task: task, exp: exp, at: Date.now() };
    if (lop) x[pin].lop = lop;
    saveXpins_(x);
    return { pin: pin, task: task, exp: exp, lop: lop };
  } finally { lock.releaseLock(); }
}
function examClose_(task, pin) {
  task = cleanTask_(task); pin = String(pin || '').replace(/\D/g, '');
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var x = xpins_();
    // có pin: chỉ đóng mã của 1 lớp; không có: đóng hết như trước
    Object.keys(x).forEach(function (k) { if (x[k].task === task && (!pin || k === pin)) delete x[k]; });
    saveXpins_(x);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* Kiểm tra PIN + MSSV cho mọi bước nộp bài. Trả bài, hạn, họ tên chuẩn (theo danh sách lớp nếu có). */
function examGate_(pin, dev, mssv, ten) {
  dev = String(dev || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (dev.length < 16) throw new Error('Thiết bị không hợp lệ, tải lại trang');
  mssv = cleanId_(mssv); ten = cleanName_(ten);
  if (mssv.length < 5) throw new Error('Nhập MSSV (ít nhất 5 ký tự)');
  if (ten.length < 4) throw new Error('Nhập họ và tên');
  var c = CacheService.getScriptCache(), slot = 'xfail:' + dev + ':' + Math.floor(Date.now() / 60000);
  var fails = Number(c.get(slot) || 0);
  if (fails > 8) throw new Error('Nhập sai quá nhiều lần, chờ 1 phút rồi thử lại');
  pin = String(pin || '').replace(/\D/g, '');
  var hit = xpins_()[pin];
  if (!hit) { c.put(slot, String(fails + 1), 120); throw new Error('Mã PIN nộp bài không đúng hoặc đã đóng'); }
  var r = taskById_(hit.task);
  if (!r) throw new Error('Bài này không còn trong Sheet');
  var lop = '', roster = roster_();
  if (roster.count) {
    var st = roster.byId[mssv];
    if (!st) throw new Error('MSSV ' + mssv + ' không có trong danh sách lớp. Kiểm tra lại MSSV hoặc báo giảng viên.');
    ten = st.ten || ten; lop = st.lop || '';
  }
  if (hit.lop) lop = hit.lop; // lớp cô chọn khi mở nộp bài
  var late = Math.max(0, Math.ceil((Date.now() - hit.exp) / 60000));
  return { pin: pin, hit: hit, r: r, task: hit.task, dev: dev, mssv: mssv, ten: ten, lop: lop, late: late };
}

function examCheck_(pin, dev, mssv, ten) {
  var g;
  try { g = examGate_(pin, dev, mssv, ten); } catch (err) { return { ok: false, error: String(err.message || err) }; }
  var key = 'bt/' + g.task, prev = subRows_(g.task).filter(function (s) { return s.mssv === g.mssv; }).length;
  return {
    ok: true, task: g.task, pass: key + '.' + sign_(key, g.dev), mssv: g.mssv, ten: g.ten, lop: g.lop,
    ma_mon: g.r.ma_mon || '', loai: g.r.loai || '', tieu_de: g.r.tieu_de || '', mo_ta: g.r.mo_ta || '',
    link_de: g.r.link_de || '', han_nop: g.r.han_nop || '', nhom: isGroup_(g.r),
    exp: g.hit.exp, grace: SUBMIT_GRACE_MIN, late: g.late, prev: prev, maxMb: SUBMIT_MAX_MB, maxFiles: SUBMIT_MAX_FILES
  };
}

/* Thư mục Drive (riêng tư, của giảng viên) */
function submitRoot_() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('XROOT');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var it = DriveApp.getFoldersByName(SUBMIT_FOLDER), root = null;
  while (it.hasNext()) { var c = it.next(); if (!c.isTrashed()) { root = c; break; } }
  if (!root) root = DriveApp.createFolder(SUBMIT_FOLDER);
  pr.setProperty('XROOT', root.getId());
  return root;
}
/* Thư mục bài nộp theo NĂM → MÔN → LỚP → BÀI → "MSSV – tên" (cô chốt 07/12/2026).
   Năm lấy từ tên lớp (vd "DH23TK1 - 2027" → NĂM 2027); tên lớp không có năm → năm học hiện tại.
   Bài nộp TRƯỚC ngày này vẫn nằm ở thư mục cũ "<ma_bt> · <tên bài>" (không di chuyển, không xóa). */
function yearOf_(lop, when) {
  var m = String(lop || '').match(/20\d\d/g);
  if (m) return 'NĂM ' + m[m.length - 1];
  var d = when instanceof Date ? when : new Date(), tz = 'Asia/Ho_Chi_Minh';
  var y = Number(Utilities.formatDate(d, tz, 'yyyy')), mo = Number(Utilities.formatDate(d, tz, 'M'));
  return 'NĂM HỌC ' + (mo >= 8 ? y + '-' + (y + 1) : (y - 1) + '-' + y);
}
function monName_(ma) {
  ma = mon_(ma);
  var r = (full_().tabs.MON_HOC || []).filter(function (x) { return mon_(x.ma_mon) === ma; })[0];
  return cleanName_(r && r.ten_mon || ma || 'CHƯA RÕ MÔN').toUpperCase().slice(0, 60);
}
function childFolder_(parent, name) {
  var it = parent.getFoldersByName(name);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return parent.createFolder(name);
}
function examFolder_(task, r, lop) {
  lop = cleanLop_(lop || '');
  var pr = PropertiesService.getScriptProperties(), year = yearOf_(lop), key = 'XF2:' + task + ':' + year + ':' + lop;
  var id = pr.getProperty(key);
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  // cả lớp nộp cùng lúc: chỉ 1 người tạo thư mục, người khác dùng lại (không sinh thư mục trùng tên)
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Đang có quá nhiều người gửi cùng lúc, máy sẽ tự thử lại');
  try {
    id = pr.getProperty(key);
    if (id) { try { var f2 = DriveApp.getFolderById(id); if (!f2.isTrashed()) return f2; } catch (x) {} }
    var folder = childFolder_(childFolder_(childFolder_(childFolder_(submitRoot_(), year), monName_(r.ma_mon)), lop ? 'LỚP ' + lop : 'CHƯA CHỌN LỚP'),
      task + ' · ' + cleanName_(r.tieu_de || '').slice(0, 50));
    pr.setProperty(key, folder.getId());
    pr.setProperty('XF:' + task, folder.getId()); // nút THƯ MỤC DRIVE: thư mục mới nhất của bài
    return folder;
  } finally { lock.releaseLock(); }
}
function studentFolder_(g) {
  var ex = examFolder_(g.task, g.r, g.lop), name = g.mssv + ' – ' + g.ten, it = ex.getFoldersByName(name);
  return it.hasNext() ? it.next() : ex.createFolder(name);
}

/* Tải 1 file lên (gửi lần lượt từng file) */
function upload_(b) {
  var g = examGate_(b.pin, b.dev, b.mssv, b.ten);
  var c = CacheService.getScriptCache(), k = 'xup:' + g.dev + ':' + Math.floor(Date.now() / 600000), n = Number(c.get(k) || 0);
  if (n >= 40) throw new Error('Tải lên quá nhiều lần, chờ 10 phút rồi thử lại');
  c.put(k, String(n + 1), 700);
  var bytes = Utilities.base64Decode(String(b.b64 || ''));
  if (!bytes.length) throw new Error('File trống');
  if (bytes.length > SUBMIT_MAX_MB * 1024 * 1024) throw new Error('File quá ' + SUBMIT_MAX_MB + ' MB. Hãy giảm dung lượng PDF rồi nộp lại.');
  // chỉ nhận PDF thật: tên .pdf và nội dung bắt đầu bằng %PDF
  if (!/\.pdf$/i.test(String(b.name || '')) || bytes[0] !== 37 || bytes[1] !== 80 || bytes[2] !== 68 || bytes[3] !== 70) throw new Error('Chỉ nhận file PDF');
  var name = String(b.name || 'bai-nop').replace(/[\u0000-\u001f\\\/:*?"<>|]/g, '_').slice(0, 120) || 'bai-nop';
  var mime = 'application/pdf';
  var file = studentFolder_(g).createFile(Utilities.newBlob(bytes, mime, name));
  return { ok: true, id: file.getId(), name: file.getName(), size: bytes.length };
}

/* Bấm "NỘP BÀI": ghi 1 dòng vào NOP_BAI */
function submit_(b) {
  var g = examGate_(b.pin, b.dev, b.mssv, b.ten);
  var folder = studentFolder_(g), fid = folder.getId(), ids = [], names = [];
  (b.files || []).slice(0, SUBMIT_MAX_FILES).forEach(function (id) {
    id = String(id || '').replace(/[^\w-]/g, '');
    if (!id) return;
    var f = DriveApp.getFileById(id), ok = false, ps = f.getParents();
    while (ps.hasNext()) if (ps.next().getId() === fid) ok = true;
    if (ok) { ids.push(id); names.push(f.getName()); }
  });
  var link = String(b.link || '').trim().split(/\s+/)[0] || '';
  if (link && !/^https:\/\/[^\s<>"']+$/.test(link)) throw new Error('Link phải bắt đầu bằng https://');
  link = link.slice(0, 500);
  if (!ids.length) throw new Error('Chưa có file PDF nào để nộp');
  if (b.pledge !== true) throw new Error('Hãy tick ô cam kết bài làm của chính mình');
  // thành viên nhóm: MSSV cách nhau bởi dấu phẩy, chấm phẩy hoặc xuống dòng
  var roster = roster_(), seen = {}, mem = [];
  seen[g.mssv] = 1;
  String(b.members || '').split(/[\s,;]+/).forEach(function (x) {
    var id = cleanId_(x);
    if (id.length < 5 || seen[id] || mem.length >= 12) return;
    seen[id] = 1;
    mem.push(id + (roster.count && roster.byId[id] ? ' ' + roster.byId[id].ten : ''));
  });
  var code = receipt_(), maNop = Utilities.getUuid().replace(/-/g, '').slice(0, 12), now = new Date();
  // Đọc ngoài khóa, chỉ bước ghi dòng mới xếp hàng (bản cũ giữ khóa cả lúc đọc → 40 máy: 14 bạn lỗi "chờ khóa quá lâu").
  var sh = submitSheet_(), head = subHead_(sh);
  var lan = subRows_(g.task, sh).filter(function (s) { return s.mssv === g.mssv; }).length + 1;
  var o = { thoi_gian: now, ma_nop: maNop, ma_bt: g.task, ma_mon: g.r.ma_mon || '', tieu_de: "'" + String(g.r.tieu_de || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 200),
    mssv: "'" + g.mssv, ho_ten: "'" + g.ten, lop: g.lop, thanh_vien: mem.length ? "'" + mem.join('; ') : '',
    so_file: ids.length, ten_file: names.length ? "'" + names.join(' | ').replace(/^[=+@-]/, '') : '',
    link_thu_muc: folder.getUrl(), link_ngoai: link ? "'" + link : '', tre_han: g.late ? 'Muộn ' + g.late + ' phút' : 'Đúng hạn',
    lan_nop: lan, cam_ket: 'Đã cam kết ' + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'), diem: '', nhan_xet: '', ma_bien_nhan: code, may: g.dev.slice(0, 8), id_file: ids.join(',') };
  appendSafe_(sh, head.map(function (h) { return o.hasOwnProperty(h) ? o[h] : ''; }));
  return { ok: true, code: code, at: now.getTime(), late: g.late, lan: lan, files: names, link: link, members: mem, tieu_de: g.r.tieu_de || '' };
}
function receipt_() {
  var a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', s = '';
  for (var i = 0; i < 6; i++) s += a.charAt(Math.floor(Math.random() * a.length));
  return s;
}

/* Tab NOP_BAI */
function submitSheet_() {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(SUBMIT_TAB);
  if (!sh) {
    sh = ss.insertSheet(SUBMIT_TAB);
    sh.appendRow(SUB_HEAD);
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sh.getRange('F:F').setNumberFormat('@');
  }
  return sh;
}
function subHead_(sh) {
  var head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var miss = SUB_HEAD.filter(function (h) { return head.indexOf(h) < 0; });
  if (miss.length) { sh.getRange(1, head.length + 1, 1, miss.length).setValues([miss]); head = head.concat(miss); }
  return head;
}
function subRows_(task, sh) {
  sh = sh || SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(SUBMIT_TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  var head = subHead_(sh), v = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues(), out = [];
  var tz = Session.getScriptTimeZone();
  v.forEach(function (row, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, j) { if (h) o[h] = row[j]; });
    if (task && cleanTask_(o.ma_bt) !== task) return;
    o.t = o.thoi_gian instanceof Date ? o.thoi_gian.getTime() : String(o.thoi_gian || '');
    ['ma_nop', 'ma_bt', 'mssv', 'ho_ten', 'lop', 'thanh_vien', 'ten_file', 'link_thu_muc', 'link_ngoai', 'tre_han', 'nhan_xet', 'ma_bien_nhan', 'id_file', 'tieu_de', 'ma_mon']
      .forEach(function (k) { o[k] = String(o[k] == null ? '' : o[k]).replace(/^'/, ''); });
    o.mssv = cleanId_(o.mssv);
    out.push(o);
  });
  return out;
}

/* Góc giảng viên: danh sách bài tập & thi + trạng thái mở nộp + số bài đã nộp */
function tasks_() {
  ensureTaskIds_();
  var rows = full_().tabs.BAI_TAP, x = xpins_(), dots = archiveDue_(), byTask = {}, info = {}, subsBy = {}, qs = queryRows_('');
  var byTaskAll = {};
  Object.keys(x).forEach(function (pin) {
    (byTaskAll[x[pin].task] = byTaskAll[x[pin].task] || []).push({ pin: pin, exp: x[pin].exp, lop: x[pin].lop || '', at: x[pin].at || 0 });
  });
  Object.keys(byTaskAll).forEach(function (t) { byTaskAll[t].sort(function (a, b) { return a.at - b.at; }); byTask[t] = byTaskAll[t][byTaskAll[t].length - 1]; });
  subRows_('').forEach(function (s) { var t = cleanTask_(s.ma_bt); (subsBy[t] = subsBy[t] || []).push(s); });
  function inf(id) { return info[id] || (info[id] = liveInfo_(id, dots[id] || [], subsBy[id] || [], qs)); }
  return {
    grace: SUBMIT_GRACE_MIN,
    tasks: rows.filter(function (r) { return cleanTask_(r.ma_bt); }).map(function (r) {
      var id = cleanTask_(r.ma_bt), p = byTask[id];
      return { id: id, ma_mon: mon_(r.ma_mon), loai: r.loai || '', tieu_de: r.tieu_de || '', han_nop: r.han_nop || '', nhom: isGroup_(r),
        pin: p ? p.pin : '', exp: p ? p.exp : 0, lop: p ? p.lop : '', pins: byTaskAll[id] || [], count: inf(id).count, published: !!inf(id).win, closed: !!(inf(id).win && inf(id).win.closed),
        pending: inf(id).pending, queries: inf(id).queries.length, arch: (dots[id] || []).filter(function (d) { return d.arch; }).length };
    })
  };
}
function subs_(task) {
  task = cleanTask_(task);
  var folderUrl = '';
  try { var id = PropertiesService.getScriptProperties().getProperty('XF:' + task); if (id) folderUrl = DriveApp.getFolderById(id).getUrl(); } catch (x) {}
  var dl = archiveDue_()[task] || [], info = liveInfo_(task, dl, subRows_(task), queryRows_(task));
  return {
    folder: folderUrl, published: !!info.win, win: info.win, pending: info.pending, queries: info.queries,
    arch: dl.filter(function (x) { return x.arch; }).map(function (x) { return { at: x.at, until: dotEnd_(x), n: x.n || 0, lops: x.lops || [] }; }),
    rows: info.live.map(function (s) {
      var d = s.diem;
      return { id: s.ma_nop, t: s.t, mssv: s.mssv, ten: s.ho_ten, lop: s.lop, members: s.thanh_vien, files: s.ten_file ? s.ten_file.split(' | ') : [],
        ids: s.id_file ? s.id_file.split(',') : [], folder: s.link_thu_muc, link: s.link_ngoai, late: s.tre_han, lan: Number(s.lan_nop) || 1,
        diem: d === '' || d == null ? '' : String(d), nx: s.nhan_xet, code: s.ma_bien_nhan, pledge: String(s.cam_ket || '') };
    })
  };
}
function findSub_(id) {
  id = String(id || '').replace(/[^\w]/g, '');
  if (!id) throw new Error('Thiếu mã bài nộp');
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(SUBMIT_TAB);
  var rows = subRows_('', sh).filter(function (s) { return s.ma_nop === id; });
  if (!rows.length) throw new Error('Không thấy bài nộp này (có thể đã bị xóa trong Sheet)');
  return { sh: sh, row: rows[0], head: subHead_(sh) };
}
function grade_(id, diem, nx) {
  var f = findSub_(id), d = String(diem == null ? '' : diem).trim().replace(',', '.'), val = '';
  if (d !== '') {
    val = Number(d);
    if (isNaN(val) || val < 0 || val > 100) throw new Error('Điểm phải là số (ví dụ 8.5)');
  }
  nx = cleanName_(String(nx || '').slice(0, 500)).slice(0, 500);
  var oldD = f.row.diem === '' || f.row.diem == null ? '' : String(f.row.diem), oldN = f.row.nhan_xet || '';
  if (oldD === String(val) && oldN === nx) return { ok: true, diem: oldD, nx: nx };
  audit_('Chấm điểm', f.row, oldD, String(val), oldN, nx);
  f.sh.getRange(f.row._row, f.head.indexOf('diem') + 1).setValue(val);
  f.sh.getRange(f.row._row, f.head.indexOf('nhan_xet') + 1).setValue(nx ? "'" + nx : '');
  try { archSync_(f.row.ma_nop, val, nx); } catch (x) {}
  return { ok: true, diem: val === '' ? '' : String(val), nx: nx };
}
function delSub_(id) {
  var f = findSub_(id);
  var folder = null;
  String(f.row.id_file || '').split(',').forEach(function (fid) {
    if (!fid) return;
    try { var file = DriveApp.getFileById(fid), ps = file.getParents(); if (ps.hasNext()) folder = ps.next(); file.setTrashed(true); } catch (x) {}
  });
  audit_('Xóa bài nộp', f.row, f.row.diem === '' || f.row.diem == null ? '' : String(f.row.diem), '', f.row.nhan_xet || '', '');
  f.sh.deleteRow(f.row._row);
  // thư mục của sinh viên không còn file nào thì bỏ luôn
  try { if (folder && !folder.getFiles().hasNext() && !folder.getFolders().hasNext()) folder.setTrashed(true); } catch (x) {}
  return { ok: true };
}
/* Nhật ký mọi lần chấm/sửa/xóa điểm (tab LICH_SU_DIEM): chỉ thêm dòng, không sửa dòng cũ */
function audit_(viec, row, d0, d1, n0, n1) {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName('LICH_SU_DIEM');
  if (!sh) {
    sh = ss.insertSheet('LICH_SU_DIEM');
    sh.appendRow(['thoi_gian', 'viec', 'ma_nop', 'ma_bt', 'mssv', 'ho_ten', 'diem_cu', 'diem_moi', 'nhan_xet_cu', 'nhan_xet_moi']);
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
  }
  appendSafe_(sh, [new Date(), viec, row.ma_nop, row.ma_bt, "'" + row.mssv, "'" + row.ho_ten, d0, d1, n0 ? "'" + n0 : '', n1 ? "'" + n1 : '']);
}
function published_() {
  var raw = PropertiesService.getScriptProperties().getProperty('XPUB');
  return raw ? JSON.parse(raw) : {};
}
/* ===== ĐỢT CÔNG BỐ ĐIỂM + LƯU TRỮ (07/12/2026) =====
 * Mỗi lần bấm CÔNG BỐ ĐIỂM = 1 ĐỢT, chỉ gồm các bài nộp TRƯỚC lúc bấm. Bài nộp sau đó (lớp khác, năm sau,
 * cùng ma_bt) là "chưa công bố" cho tới khi cô bấm CÔNG BỐ ĐIỂM lần nữa → lớp/năm sau tự bắt đầu lại.
 * Hết hạn thắc mắc = ĐIỂM ĐÃ CHỐT → bảng điểm của đợt được chép sang tab LUU_TRU_DIEM (chỉ thêm dòng).
 * Sau khi chốt KEEP_DAYS ngày, bài của đợt rời danh sách BÀI NỘP, xem lại ở nút LƯU TRỮ.
 * Thuộc tính XDOT = { ma_bt: [{ at, h, arch, n, lops }] }. XPUB/XWIN vẫn giữ = đợt mới nhất chưa chốt (như cũ).
 * Không xóa dòng nào trong NOP_BAI, THAC_MAC. */
var ARCH_TAB = 'LUU_TRU_DIEM';
var ARCH_HEAD = ['luu_luc', 'nam', 'ma_mon', 'mon', 'lop', 'ma_bt', 'tieu_de', 'mssv', 'ho_ten', 'thanh_vien', 'thoi_gian_nop', 'tre_han', 'lan_nop',
  'diem', 'nhan_xet', 'thac_mac', 'cong_bo_luc', 'chot_luc', 'ma_nop', 'ma_bien_nhan'];
var KEEP_DAYS = 7;
function dotEnd_(x) { return x.at + (Number(x.h) || 48) * 3600000; }
function dots_() {
  var d = {};
  try { d = JSON.parse(PropertiesService.getScriptProperties().getProperty('XDOT') || '{}'); } catch (e) { d = {}; }
  // dữ liệu cũ (trước 07/12): XPUB/XWIN = 1 đợt
  var p = published_(), w = winHours_();
  Object.keys(p).forEach(function (t) {
    var at = Number(p[t]) || 0;
    if (!at) return;
    d[t] = d[t] || [];
    if (!d[t].some(function (x) { return x.at === at; })) d[t].push({ at: at, h: Number(w[t]) || 48 });
  });
  Object.keys(d).forEach(function (t) { d[t].sort(function (a, b) { return a.at - b.at; }); });
  return d;
}
function saveDots_(d) {
  var p = {}, w = {}, pr = PropertiesService.getScriptProperties();
  Object.keys(d).forEach(function (t) {
    var open = d[t].filter(function (x) { return !x.arch; });
    if (open.length) { p[t] = open[open.length - 1].at; w[t] = open[open.length - 1].h; }
  });
  pr.setProperty('XDOT', JSON.stringify(d));
  pr.setProperty('XPUB', JSON.stringify(p));
  pr.setProperty('XWIN', JSON.stringify(w));
}
function subT_(s) { return typeof s.t === 'number' ? s.t : 0; }
/* Bài nộp thuộc đợt nào: đợt đầu tiên công bố SAU lúc nộp (null = chưa công bố) */
function dotOf_(list, t) {
  for (var i = 0; i < (list || []).length; i++) if (t <= list[i].at) return list[i];
  return null;
}
function winOf_(x) {
  if (!x) return null;
  var until = dotEnd_(x);
  return { at: x.at, hours: Number(x.h) || 48, until: until, closed: Date.now() > until, arch: x.arch || 0 };
}
/* Các đợt đã chốt quá KEEP_DAYS ngày: bài của chúng không còn trong danh sách BÀI NỘP */
function liveCut_(list) {
  var cut = -Infinity, now = Date.now();
  (list || []).forEach(function (x) { if (x.arch && now > dotEnd_(x) + KEEP_DAYS * 864e5) cut = x.at; });
  return cut;
}
/* Tình trạng hiện tại của 1 bài cho Góc giảng viên */
function liveInfo_(task, list, rows, qs) {
  var cut = liveCut_(list), live = rows.filter(function (s) { return subT_(s) > cut; });
  var dl = (list || []).filter(function (x) { return x.at > cut; }), last = dl.length ? dl[dl.length - 1] : null;
  var lastAt = last ? last.at : -Infinity, pend = {}, all = {};
  live.forEach(function (s) { all[s.mssv] = 1; if (subT_(s) > lastAt) pend[s.mssv] = 1; });
  var from = dl.length ? dl[0].at : Infinity;
  return { live: live, win: winOf_(last), pending: Object.keys(pend).length, count: Object.keys(all).length,
    queries: qs.filter(function (q) { return q.ma_bt === task && typeof q.t === 'number' && q.t >= from; }) };
}
/* Hết hạn thắc mắc → chép bảng điểm của đợt sang tab LUU_TRU_DIEM (1 lần cho mỗi đợt) */
function archiveDue_() {
  var d = dots_(), now = Date.now(), due = false;
  Object.keys(d).forEach(function (t) { d[t].forEach(function (x) { if (!x.arch && now > dotEnd_(x)) due = true; }); });
  if (!due) return d;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return d;
  try {
    d = dots_();
    var subs = null, qs = null, out = [], stamp = new Date();
    Object.keys(d).forEach(function (t) {
      d[t].forEach(function (x, i) {
        if (x.arch || now <= dotEnd_(x)) return;
        subs = subs || subRows_(''); qs = qs || queryRows_('');
        var prev = i ? d[t][i - 1].at : -Infinity, latest = {}, lops = {};
        subs.forEach(function (s) { if (cleanTask_(s.ma_bt) === t && subT_(s) > prev && subT_(s) <= x.at) latest[s.mssv] = s; });
        var tk = taskById_(t), mon = tk ? mon_(tk.ma_mon) : '';
        Object.keys(latest).forEach(function (m) {
          var s = latest[m], q = qs.filter(function (q) { return q.ma_bt === t && q.mssv === m && typeof q.t === 'number' && q.t >= x.at; })[0];
          var ma = mon || mon_(s.ma_mon), tieu = tk && tk.tieu_de || s.tieu_de;
          if (s.lop) lops[s.lop] = 1;
          out.push([stamp, yearOf_(s.lop, typeof s.t === 'number' ? new Date(s.t) : stamp), ma, "'" + monName_(ma), s.lop ? "'" + s.lop : '', t, "'" + tieu,
            "'" + s.mssv, "'" + s.ho_ten, s.thanh_vien ? "'" + s.thanh_vien : '', typeof s.t === 'number' ? new Date(s.t) : s.t, s.tre_han, Number(s.lan_nop) || 1,
            s.diem === '' || s.diem == null ? '' : s.diem, s.nhan_xet ? "'" + s.nhan_xet : '', q ? "'" + q.ly_do : '',
            new Date(x.at), new Date(dotEnd_(x)), s.ma_nop, s.ma_bien_nhan]);
        });
        x.arch = now; x.n = Object.keys(latest).length; x.lops = Object.keys(lops);
      });
    });
    if (out.length) {
      var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(ARCH_TAB);
      if (!sh) {
        sh = ss.insertSheet(ARCH_TAB); sh.appendRow(ARCH_HEAD); sh.setFrozenRows(1);
        sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm'); sh.getRange('K:K').setNumberFormat('dd/MM/yyyy HH:mm');
        sh.getRange('Q:R').setNumberFormat('dd/MM/yyyy HH:mm');
      }
      sh.getRange(sh.getLastRow() + 1, 1, out.length, ARCH_HEAD.length).setValues(out);
      SpreadsheetApp.flush();
    }
    saveDots_(d);
  } finally { lock.releaseLock(); }
  return d;
}
/* Sửa điểm của bài đã lưu trữ (vd xử lý thắc mắc sau khi chốt): cập nhật luôn dòng trong LUU_TRU_DIEM */
function archSync_(maNop, diem, nx) {
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(ARCH_TAB);
  if (!sh || sh.getLastRow() < 2) return;
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var cId = head.indexOf('ma_nop'), cD = head.indexOf('diem'), cN = head.indexOf('nhan_xet');
  if (cId < 0 || cD < 0 || cN < 0) return;
  var ids = sh.getRange(2, cId + 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === maNop) {
    sh.getRange(i + 2, cD + 1).setValue(diem);
    sh.getRange(i + 2, cN + 1).setValue(nx ? "'" + nx : '');
  }
}
/* Góc giảng viên: bảng điểm đã lưu trữ của 1 bài, theo từng đợt */
function archList_(task) {
  task = cleanTask_(task);
  archiveDue_();
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(ARCH_TAB), by = {}, order = [];
  if (sh && sh.getLastRow() >= 2) {
    var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), head = v[0].map(function (h) { return String(h).trim(); });
    for (var i = 1; i < v.length; i++) {
      var o = {}; head.forEach(function (h, j) { o[h] = v[i][j]; });
      if (cleanTask_(o.ma_bt) !== task) continue;
      var at = o.cong_bo_luc instanceof Date ? o.cong_bo_luc.getTime() : 0, k = String(at);
      if (!by[k]) { by[k] = { at: at, until: o.chot_luc instanceof Date ? o.chot_luc.getTime() : 0, nam: String(o.nam || ''), mon: String(o.mon || '').replace(/^'/, ''), rows: [] }; order.push(k); }
      by[k].rows.push({ mssv: String(o.mssv).replace(/^'/, ''), ten: String(o.ho_ten).replace(/^'/, ''), lop: String(o.lop || '').replace(/^'/, ''),
        members: String(o.thanh_vien || '').replace(/^'/, ''), t: o.thoi_gian_nop instanceof Date ? o.thoi_gian_nop.getTime() : 0, late: String(o.tre_han || ''),
        lan: Number(o.lan_nop) || 1, diem: o.diem === '' || o.diem == null ? '' : String(o.diem), nx: String(o.nhan_xet || '').replace(/^'/, ''),
        q: String(o.thac_mac || '').replace(/^'/, '') });
    }
  }
  return { ok: true, dots: order.map(function (k) { return by[k]; }).sort(function (a, b) { return b.at - a.at; }) };
}
function publish_(task, on, hours) {
  task = cleanTask_(task);
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var d = dots_(), list = d[task] = d[task] || [];
    var info = liveInfo_(task, list, subRows_(task), []);
    if (String(on) === '1') {
      if (!info.pending) throw new Error('Không có bài mới nào để công bố');
      list.push({ at: Date.now(), h: Number(hours) === 24 ? 24 : 48 });
    } else {
      var last = list[list.length - 1];
      if (!last || last.arch || Date.now() > dotEnd_(last)) throw new Error('Điểm đã chốt, không ẩn được nữa');
      list.pop();
    }
    if (!list.length) delete d[task];
    saveDots_(d);
    info = liveInfo_(task, d[task] || [], subRows_(task), []);
    return { ok: true, published: !!info.win, win: info.win, pending: info.pending };
  } finally { lock.releaseLock(); }
}

/* ===== THẮC MẮC ĐIỂM (04/12/2026) =====
 * Công bố điểm = mở hạn thắc mắc 24 hoặc 48 giờ (giảng viên chọn). Trong hạn, mỗi sinh viên gửi
 * tối đa 1 thắc mắc cho mỗi bài (tab THAC_MAC). Hết hạn: điểm ĐÃ CHỐT, không nhận thắc mắc nữa.
 * Máy chủ tự kiểm tra hạn, MSSV + mã biên nhận; sinh viên không thấy điểm hay thắc mắc của bạn khác. */
var QUERY_TAB = 'THAC_MAC';
var QUERY_HEAD = ['thoi_gian', 'ma_bt', 'tieu_de', 'ma_nop', 'mssv', 'ho_ten', 'diem_luc_gui', 'ly_do', 'trang_thai'];
function winHours_() {
  var raw = PropertiesService.getScriptProperties().getProperty('XWIN');
  return raw ? JSON.parse(raw) : {};
}
function gradeWin_(task) {
  var list = dots_()[task] || [];
  return winOf_(list[list.length - 1]);
}
function queryRows_(task) {
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(QUERY_TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), head = v[0].map(function (h) { return String(h).trim(); }), out = [];
  for (var i = 1; i < v.length; i++) {
    var o = {}; head.forEach(function (h, j) { o[h] = v[i][j]; });
    o.ma_bt = cleanTask_(o.ma_bt); o.mssv = cleanId_(String(o.mssv).replace(/^'/, ''));
    if (task && o.ma_bt !== task) continue;
    o.t = o.thoi_gian instanceof Date ? o.thoi_gian.getTime() : String(o.thoi_gian || '');
    out.push({ t: o.t, ma_bt: o.ma_bt, ma_nop: String(o.ma_nop || ''), mssv: o.mssv, ten: String(o.ho_ten || '').replace(/^'/, ''),
      diem: String(o.diem_luc_gui == null ? '' : o.diem_luc_gui), ly_do: String(o.ly_do || '').replace(/^'/, ''), tt: String(o.trang_thai || '') });
  }
  return out;
}
/* Tìm bài nộp đúng MSSV + mã biên nhận (cùng cách với xem điểm) */
function subByCode_(mssv, code) {
  return subRows_('').filter(function (s) {
    var mem = s.thanh_vien.split(';').map(function (m) { return cleanId_(String(m).trim().split(' ')[0]); });
    return s.ma_bien_nhan === code && (s.mssv === mssv || mem.indexOf(mssv) >= 0);
  })[0];
}
function query_(b) {
  var dev = String(b.dev || '').replace(/[^\w-]/g, '').slice(0, 40) || 'x';
  var c = CacheService.getScriptCache(), slot = 'qy:' + dev + ':' + Math.floor(Date.now() / 600000), n = Number(c.get(slot) || 0);
  if (n >= 8) return { ok: false, error: 'Gửi quá nhiều lần, chờ 10 phút rồi thử lại' };
  c.put(slot, String(n + 1), 700);
  var mssv = cleanId_(b.mssv), code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var why = String(b.ly_do || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[=+@-]+/, '').slice(0, 1000);
  if (mssv.length < 5 || code.length !== 6) return { ok: false, error: 'Nhập MSSV và mã biên nhận 6 ký tự' };
  if (why.length < 10) return { ok: false, error: 'Ghi rõ lý do thắc mắc (ít nhất 10 ký tự)' };
  {
    var hit = subByCode_(mssv, code);
    if (!hit) return { ok: false, error: 'Không thấy bài nộp với MSSV và mã biên nhận này' };
    var task = cleanTask_(hit.ma_bt), dot = dotOf_(archiveDue_()[task], subT_(hit)), w = winOf_(dot);
    if (!w) return { ok: false, error: 'Giảng viên chưa công bố điểm bài này' };
    if (w.closed) return { ok: false, error: 'Đã hết hạn thắc mắc. Điểm đã chốt.' };
    if (queryRows_(task).some(function (q) { return q.mssv === mssv && typeof q.t === 'number' && q.t >= dot.at; })) return { ok: false, error: 'Em đã gửi thắc mắc cho bài này rồi (mỗi bạn 1 lần)' };
    var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(QUERY_TAB);
    if (!sh) { sh = ss.insertSheet(QUERY_TAB); sh.appendRow(QUERY_HEAD); sh.setFrozenRows(1); sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm'); }
    var t = taskById_(task), name = hit.mssv === mssv ? hit.ho_ten : mssv;
    appendSafe_(sh, [new Date(), task, "'" + (t && t.tieu_de || hit.tieu_de), hit.ma_nop, "'" + mssv, "'" + name, hit.diem === '' ? '' : hit.diem, "'" + why, 'Chờ xem']);
    return { ok: true };
  }
}

/* Sinh viên xem điểm của mình: MSSV + mã biên nhận (6 ký tự nhận khi nộp) */
function lookup_(mssv, code, dev) {
  dev = String(dev || '').replace(/[^\w-]/g, '').slice(0, 40) || 'x';
  var c = CacheService.getScriptCache(), slot = 'lk:' + dev + ':' + Math.floor(Date.now() / 600000), n = Number(c.get(slot) || 0);
  if (n >= 15) return { ok: false, error: 'Tra cứu quá nhiều lần, chờ 10 phút rồi thử lại' };
  c.put(slot, String(n + 1), 700);
  mssv = cleanId_(mssv); code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (mssv.length < 5 || code.length !== 6) return { ok: false, error: 'Nhập MSSV và mã biên nhận 6 ký tự' };
  var hit = subByCode_(mssv, code);
  if (!hit) return { ok: false, error: 'Không thấy bài nộp với MSSV và mã biên nhận này' };
  var tid = cleanTask_(hit.ma_bt), dot = dotOf_(archiveDue_()[tid], subT_(hit)), w = winOf_(dot), shown = !!w;
  var task = taskById_(hit.ma_bt);
  var mine = shown ? queryRows_(tid).filter(function (q) { return q.mssv === mssv && typeof q.t === 'number' && q.t >= dot.at; })[0] : null;
  return { ok: true, tieu_de: task && task.tieu_de || hit.tieu_de, t: hit.t, late: hit.tre_han, files: hit.ten_file ? hit.ten_file.split(' | ').length : 0,
    published: shown, diem: shown && hit.diem !== '' ? String(hit.diem) : '', nx: shown ? hit.nhan_xet : '',
    win: shown ? { hours: w.hours, until: w.until, closed: w.closed } : null,
    query: mine ? { t: mine.t, ly_do: mine.ly_do, tt: mine.tt } : null };
}


/* ================= BẢNG XẾP HẠNG GAME =================
 * Sinh viên nhập tên (MSSV nếu có) trước khi chơi → lbstart cấp mã lượt chơi (sid).
 * Mỗi câu trả lời đi qua op=check kèm sid: MÁY CHỦ tự cộng điểm (không tin điểm máy gửi lên),
 * mỗi câu chỉ tính 1 lần. Xong lượt → lbsave ghi 1 dòng vào tab BANG_XEP_HANG (Sheet trò chơi).
 * Giảng viên bấm "Làm mới bảng" = bảng chỉ tính các lượt chơi SAU thời điểm đó (không xóa dòng nào).
 */
// Lưu ý: KHÔNG đặt tên tham số "sid" trong URL (Google chặn, trả lỗi 400) → dùng "run".
var LB_TAB = 'BANG_XEP_HANG';
function lbClean_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80); }
function lbStart_(who, p) {
  var bo = lbClean_(p.bo), ten = cleanName_(p.ten), mssv = cleanId_(p.mssv);
  var mode = p.mode === 'timed' ? 'timed' : 'practice';
  if (!bo) return { ok: false, error: 'Thiếu bộ câu hỏi' };
  if (ten.length < 2) return { ok: false, error: 'Nhập tên để lên bảng xếp hạng' };
  if (mssv.length < 5) return { ok: false, error: 'Nhập MSSV (ít nhất 5 ký tự) để lên bảng xếp hạng' };
  if (!who.teacher && !gameOpen_()[bo]) return { ok: false, error: 'Bộ này chưa mở' };
  // có danh sách lớp: lấy họ tên chuẩn theo MSSV (không mạo tên người khác được)
  var roster = roster_();
  if (roster.count) {
    if (!roster.byId[mssv]) return { ok: false, error: 'MSSV ' + mssv + ' không có trong danh sách lớp' };
    ten = roster.byId[mssv].ten || ten;
  }
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40);
  // chống spam: mỗi máy tối đa 30 lượt chơi / 10 phút
  var c = CacheService.getScriptCache(), k = 'lbn:' + (dev || 'x') + ':' + Math.floor(Date.now() / 600000), n = Number(c.get(k) || 0);
  if (n >= 30) return { ok: false, error: 'Chơi quá nhiều lượt, chờ vài phút' };
  c.put(k, String(n + 1), 700);
  var sid = Utilities.getUuid().replace(/-/g, '');
  var st = { bo: bo, title: cleanName_(p.title).slice(0, 60), ten: ten, mssv: mssv, mode: mode, dev: dev.slice(0, 8), t0: Date.now(), last: Date.now(), done: {}, qs: {}, sec: [], order: [], score: 0, right: 0, streak: 0, saved: false };
  c.put('lb:' + sid, JSON.stringify(st), 7200);
  return { ok: true, sid: sid, ten: ten };
}
/* Slug tên bộ, giống slugify() ở web (games-data.js) */
function lbSlug_(s) {
  s = String(s || '').toLowerCase();
  var map = { a: 'àáạảãâầấậẩẫăằắặẳẵ', e: 'èéẹẻẽêềếệểễ', i: 'ìíịỉĩ', o: 'òóọỏõôồốộổỗơờớợởỡ', u: 'ùúụủũưừứựửữ', y: 'ỳýỵỷỹ', d: 'đ' };
  Object.keys(map).forEach(function (k) { s = s.replace(new RegExp('[' + map[k] + ']', 'g'), k); });
  return s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'bo';
}
function lbState_(sid) {
  sid = String(sid || '').replace(/[^a-f0-9]/g, '').slice(0, 40);
  var raw = sid && CacheService.getScriptCache().get('lb:' + sid);
  return raw ? { sid: sid, st: JSON.parse(raw) } : null;
}
function lbPut_(x) { CacheService.getScriptCache().put('lb:' + x.sid, JSON.stringify(x.st), 7200); }
/* Câu hỏi vừa hiện trên máy sinh viên: máy chủ ghi giờ (mỗi câu chỉ 1 lần, không ghi đè).
   Thời gian trả lời = giờ máy chủ nhận đáp án − giờ này → không sửa được bằng DevTools. */
function lbQ_(who, sid, qid) {
  var x = lbState_(sid); qid = String(qid || '');
  if (!x || x.st.saved) return { ok: false };
  var st = x.st;
  if (st.qs[qid] || st.done[qid] != null) return { ok: true };
  var rows = gameRows_(who), inSet = false;
  for (var i = 0; i < rows.length && !inSet; i++) {
    var k = answerKey_(rows[i]);
    if (k && k.qid === qid && lbSlug_(rows[i].ten_bo) === st.bo) inSet = true;
  }
  if (!inSet) return { ok: false, error: 'Câu không thuộc bộ này' };
  if (Object.keys(st.qs).length >= 200) return { ok: false };
  st.qs[qid] = Date.now(); lbPut_(x);
  return { ok: true };
}
var LB_GRACE_MS = 1000; // bù thời gian mạng của lần gửi đáp án
function lbScore_(sid, qid, right, row, u, res) {
  var x = lbState_(sid);
  if (!x) return;
  var st = x.st;
  if (st.saved || st.done[qid] != null) { res.score = st.score; return; }
  if (lbSlug_(row.ten_bo) !== st.bo) { res.score = st.score; res.gain = 0; return; } // câu của bộ khác: không cộng
  var now = Date.now();
  var limit = parseInt(row.giay, 10); limit = (limit >= 5 && limit <= 240 ? limit : 20) * 1000;
  // Giờ do MÁY CHỦ đo: từ lúc câu hiện (lbq) đến lúc nhận đáp án. Không có giờ hiện câu = tính như hết giờ.
  var used = st.qs[qid] ? Math.max(now - st.qs[qid] - LB_GRACE_MS, Math.max(Number(u) || 0, 0)) : limit;
  var gain = 0;
  if (right && used <= limit + 1500) {
    st.right++; st.streak++;
    gain = st.mode === 'timed' ? Math.round(500 + 500 * Math.max(0, 1 - used / limit)) + (st.streak >= 3 ? 100 : 0) : 100;
  } else st.streak = 0;
  st.score += gain; st.done[qid] = right ? 1 : 0; st.order.push(right ? 'Đ' : 'S');
  st.sec = st.sec || []; st.sec.push(Math.min(999, Math.round(used / 1000))); st.last = now;
  lbPut_(x);
  res.gain = gain; res.score = st.score;
}
function lbSheet_() {
  var ss = SpreadsheetApp.openById(GAMES_SHEET_ID), sh = ss.getSheetByName(LB_TAB);
  if (!sh) {
    sh = ss.insertSheet(LB_TAB);
    sh.appendRow(['thoi_gian', 'ma_bo', 'ten_bo', 'che_do', 'mssv', 'ho_ten', 'diem', 'so_cau_dung', 'so_cau', 'thoi_gian_choi_giay', 'tung_cau', 'may']);
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sh.getRange('E:E').setNumberFormat('@');
  }
  return sh;
}
function lbSave_(sid) {
  sid = String(sid || '').replace(/[^a-f0-9]/g, '').slice(0, 40);
  var c = CacheService.getScriptCache(), raw = c.get('lb:' + sid);
  if (!raw) return { ok: false, error: 'Lượt chơi đã hết hạn' };
  var st = JSON.parse(raw);
  if (!st.saved) {
    if (!st.order.length) return { ok: false, error: 'Chưa trả lời câu nào' };
    var safe = function (x) { x = String(x || ''); return /^[=+\-@]/.test(x) ? "'" + x : x; };
    appendSafe_(lbSheet_(), [new Date(), st.bo, safe(st.title), st.mode === 'timed' ? 'Thử thách' : 'Luyện tập', st.mssv, safe(st.ten), st.score, st.right, st.order.length,
      Math.round((Date.now() - st.t0) / 1000), st.order.map(function (x, i) { return (i + 1) + x + (st.sec && st.sec[i] != null ? '(' + st.sec[i] + 's)' : ''); }).join(' '), st.dev]);
    st.saved = true; c.put('lb:' + sid, JSON.stringify(st), 7200); // ghi xong mới đánh dấu đã lưu
    c.remove('lbtop:' + st.bo + ':' + st.mode);
  }
  return { ok: true, score: st.score, right: st.right, total: st.order.length };
}
function lbResets_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('LB_RESET') || '{}'); } catch (e) { return {}; } }
function lbReset_(bo) {
  bo = lbClean_(bo); if (!bo) return { ok: false, error: 'Thiếu bộ câu hỏi' };
  var r = lbResets_(); r[bo] = Date.now();
  PropertiesService.getScriptProperties().setProperty('LB_RESET', JSON.stringify(r));
  var c = CacheService.getScriptCache(); c.remove('lbtop:' + bo + ':timed'); c.remove('lbtop:' + bo + ':practice'); c.remove('lbtop:' + bo + ':live');
  return { ok: true, since: r[bo] };
}
// full=false: top 10, mỗi người lấy lượt điểm cao nhất (chỉ tên + điểm). full=true (giảng viên): mọi lượt chơi, đủ cột.
function lbTop_(bo, mode, full) {
  bo = lbClean_(bo); mode = mode === 'practice' ? 'practice' : mode === 'live' ? 'live' : 'timed';
  var c = CacheService.getScriptCache(), ck = 'lbtop:' + bo + ':' + mode;
  if (!full) { var hit = c.get(ck); if (hit) return JSON.parse(hit); }
  var since = lbResets_()[bo] || 0, sh = SpreadsheetApp.openById(GAMES_SHEET_ID).getSheetByName(LB_TAB), rows = [];
  if (sh && sh.getLastRow() > 1) {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues(), want = mode === 'timed' ? 'Thử thách' : mode === 'live' ? 'Cả lớp' : 'Luyện tập';
    v.forEach(function (r) {
      var t = r[0] instanceof Date ? r[0].getTime() : 0;
      if (String(r[1]) !== bo || String(r[3]) !== want || t < since) return;
      rows.push({ t: t, mssv: String(r[4]), ten: String(r[5]).replace(/^'/, ''), diem: Number(r[6]) || 0, dung: Number(r[7]) || 0, tong: Number(r[8]) || 0, giay: Number(r[9]) || 0, tung: String(r[10]) });
    });
  }
  var sortFn = function (a, b) { return b.diem - a.diem || a.giay - b.giay || a.t - b.t; };
  if (full) { rows.sort(sortFn); return { ok: true, since: since, rows: rows }; }
  var best = {};
  rows.forEach(function (r) { var key = r.mssv || r.ten.toLowerCase(); if (!best[key] || sortFn(r, best[key]) < 0) best[key] = r; });
  var top = Object.keys(best).map(function (k) { return best[k]; }).sort(sortFn);
  var out = { ok: true, since: since, players: top.length, top: top.slice(0, 10).map(function (r) { return { ten: r.ten, diem: r.diem, dung: r.dung, tong: r.tong }; }) };
  try { c.put(ck, JSON.stringify(out), 10); } catch (e) {}
  return out;
}


/* ================= QUẢN LÝ: thêm / sửa / xóa nội dung ngay trên Góc giảng viên =================
   Cô không cần mở Google Sheet. Mọi thay đổi vẫn ghi vào Sheet của cô (Sheet là kho + bản lưu).
   - Chỉ các tab trong ADM_TABS. Dòng được nhận diện bằng số dòng + "dấu vân" (nội dung hiện tại):
     nếu ai đó vừa sửa dòng đó ở chỗ khác thì từ chối, không ghi nhầm.
   - XÓA = chuyển dòng sang tab THUNG_RAC (khôi phục được). Mọi lần sửa ghi vào tab LICH_SU_SUA. */
var ADM_TABS = {
  BAI_HOC: { sheet: CONTENT_SHEET_ID, del: true },
  BAI_TAP: { sheet: CONTENT_SHEET_ID, del: true },
  TAI_LIEU: { sheet: CONTENT_SHEET_ID, del: true },
  THONG_BAO: { sheet: CONTENT_SHEET_ID, del: true, top: true },
  MON_HOC: { sheet: CONTENT_SHEET_ID, del: false },
  TRO_CHOI: { sheet: GAMES_SHEET_ID, del: true },
  THU_VIEN_ANH: { sheet: CONTENT_SHEET_ID, del: true }
};
var ADM_TRASH = 'THUNG_RAC', ADM_LOG = 'LICH_SU_SUA';
function admin_(b) {
  switch (b.op) {
    case 'admrows': return admRows_(b.tab);
    case 'admsave': return admSave_(b.tab, Number(b.r) || 0, b.h, b.data || {});
    case 'admdel': return admDel_(b.tab, Number(b.r) || 0, b.h);
    case 'admtrash': return admTrash_();
    case 'admrestore': return admRestore_(Number(b.r) || 0, b.h);
    case 'admphoto': return admPhoto_(b);
  }
  throw new Error('op?');
}
function admSheet_(tab) {
  var t = ADM_TABS[String(tab || '')];
  if (!t) throw new Error('Không quản lý được mục này');
  var sh = tab === PHOTO_TAB ? photoSheet_() : SpreadsheetApp.openById(t.sheet).getSheetByName(tab);
  if (!sh) throw new Error('Sheet chưa có tab ' + tab);
  return { t: t, sh: sh };
}
function admHead_(sh) {
  return sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getDisplayValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
}
function admHash_(vals) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(vals.map(String)), Utilities.Charset.UTF_8);
  return d.map(function (x) { return ((x + 256) % 256).toString(16); }).join('').slice(0, 16);
}
function admRows_(tab) {
  var a = admSheet_(tab), sh = a.sh, head = admHead_(sh), n = sh.getLastRow(), rows = [];
  if (n >= 2) {
    var v = sh.getRange(2, 1, n - 1, head.length).getDisplayValues();
    for (var i = 0; i < v.length; i++) {
      if (!v[i].some(function (x) { return String(x).trim() !== ''; })) continue;
      rows.push({ r: i + 2, v: v[i], h: admHash_(v[i]) });
    }
  }
  return { ok: true, tab: tab, head: head, rows: rows, del: a.t.del };
}
// Giá trị ghi vào ô: số giữ là số; chữ thì ghi dạng chữ (không để Sheet tự đổi thành ngày/công thức)
function admCell_(x) {
  x = String(x == null ? '' : x).replace(/\r\n?/g, '\n').slice(0, 45000);
  var t = x.trim();
  if (t === '') return '';
  if (/^-?\d{1,9}(\.\d+)?$/.test(t) && !/^-?0\d/.test(t)) return Number(t);
  return "'" + x;
}
// đã giữ khóa ScriptLock ở hàm gọi → ghi thẳng, không lấy khóa lần nữa
function admAppend_(sh, row) { sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setValues([row]); }
function admLog_(viec, tab, cu, moi) {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(ADM_LOG);
  if (!sh) { sh = ss.insertSheet(ADM_LOG); sh.appendRow(['thoi_gian', 'viec', 'tab', 'truoc', 'sau']); sh.setFrozenRows(1); sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss'); }
  admAppend_(sh, [new Date(), viec, tab, cu ? "'" + JSON.stringify(cu).slice(0, 45000) : '', moi ? "'" + JSON.stringify(moi).slice(0, 45000) : '']);
}
function admObj_(head, vals) { var o = {}; head.forEach(function (h, i) { if (h && String(vals[i] || '') !== '') o[h] = vals[i]; }); return o; }
function admCheck_(sh, head, r, h) {
  if (r < 2 || r > sh.getLastRow()) throw new Error('Dòng này không còn. Bấm TẢI LẠI rồi thử lại.');
  var cur = sh.getRange(r, 1, 1, head.length).getDisplayValues()[0];
  if (admHash_(cur) !== h) throw new Error('Dòng này vừa được sửa ở chỗ khác. Bấm TẢI LẠI rồi thử lại.');
  return cur;
}
function admDone_(tab) { clearCache_('full'); if (tab === PHOTO_TAB) clearCache_('photos'); if (tab === 'TRO_CHOI') clearCache_('games'); try { SpreadsheetApp.flush(); } catch (e) {} }
function admSave_(tab, r, h, data) {
  var a = admSheet_(tab), sh = a.sh;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var head = admHead_(sh);
    // chỉ ghi các cột đã có; cột lạ bỏ qua
    var keys = Object.keys(data).map(function (k) { return String(k).trim().toLowerCase(); }).filter(function (k) { return k && head.indexOf(k) >= 0; });
    if (!keys.length) throw new Error('Chưa có nội dung để lưu');
    var out;
    if (r === 0) {
      var row = head.map(function (k) { return k && data.hasOwnProperty(k) ? admCell_(data[k]) : ''; });
      if (!row.some(function (x) { return x !== ''; })) throw new Error('Chưa có nội dung để lưu');
      if (a.t.top) { sh.insertRowBefore(2); r = 2; } else r = sh.getLastRow() + 1;
      sh.getRange(r, 1, 1, row.length).setValues([row]);
      admLog_('Thêm', tab, null, admObj_(head, row.map(function (x) { return String(x).replace(/^'/, ''); })));
      out = { ok: true, r: r };
    } else {
      var cur = admCheck_(sh, head, r, h), next = cur.slice();
      keys.forEach(function (k) {
        var i = head.indexOf(k), nv = String(data[k] == null ? '' : data[k]).replace(/\r\n?/g, '\n');
        if (nv !== String(cur[i])) { sh.getRange(r, i + 1).setValue(admCell_(nv)); next[i] = nv; }
      });
      admLog_('Sửa', tab, admObj_(head, cur), admObj_(head, next));
      out = { ok: true, r: r };
    }
    admDone_(tab);
    var now = sh.getRange(r, 1, 1, head.length).getDisplayValues()[0];
    out.v = now; out.h = admHash_(now);
    return out;
  } finally { lock.releaseLock(); }
}
function admTrashSheet_() {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(ADM_TRASH);
  if (!sh) { sh = ss.insertSheet(ADM_TRASH); sh.appendRow(['thoi_gian', 'tab', 'tieu_de', 'du_lieu']); sh.setFrozenRows(1); sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss'); }
  return sh;
}
function admTitle_(o) { return String((o.anh ? 'Ảnh · ' + (o.nhom || '') + ' · ' + (o.chu_thich || '') : '') || o.ten_bai || o.tieu_de || o.noi_dung || o.cau_hoi || o.ten_mon || o.ma_bai || '').slice(0, 120); }
function admDel_(tab, r, h) {
  var a = admSheet_(tab), sh = a.sh;
  if (!a.t.del) throw new Error('Mục này không xóa được, chỉ sửa hoặc ẩn');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var head = admHead_(sh), cur = admCheck_(sh, head, r, h), o = admObj_(head, cur);
    admAppend_(admTrashSheet_(), [new Date(), tab, "'" + admTitle_(o), "'" + JSON.stringify(o)]);
    admLog_('Xóa', tab, o, null);
    sh.deleteRow(r);
    admDone_(tab);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function admTrash_() {
  var sh = admTrashSheet_(), n = sh.getLastRow(), out = [];
  if (n >= 2) {
    var v = sh.getRange(2, 1, n - 1, 4).getDisplayValues();
    for (var i = v.length - 1; i >= 0 && out.length < 100; i--) {
      if (!v[i][3]) continue;
      out.push({ r: i + 2, h: admHash_(v[i]), luc: v[i][0], tab: v[i][1], tieu_de: v[i][2] });
    }
  }
  return { ok: true, rows: out };
}
function admRestore_(r, h) {
  var tr = admTrashSheet_();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (r < 2 || r > tr.getLastRow()) throw new Error('Không còn trong thùng rác. Bấm TẢI LẠI.');
    var cur = tr.getRange(r, 1, 1, 4).getDisplayValues()[0];
    if (admHash_(cur) !== h) throw new Error('Thùng rác vừa thay đổi. Bấm TẢI LẠI rồi thử lại.');
    var tab = cur[1], o = JSON.parse(cur[3]), a = admSheet_(tab), sh = a.sh, head = admHead_(sh);
    var row = head.map(function (k) { return k && o.hasOwnProperty(k) ? admCell_(o[k]) : ''; });
    var at;
    if (a.t.top) { sh.insertRowBefore(2); at = 2; } else at = sh.getLastRow() + 1;
    sh.getRange(at, 1, 1, row.length).setValues([row]);
    tr.deleteRow(r);
    admLog_('Khôi phục', tab, null, o);
    admDone_(tab);
    return { ok: true, tab: tab };
  } finally { lock.releaseLock(); }
}


/* ================= THƯ VIỆN ẢNH: cô tự thêm ảnh trên Góc giảng viên (11/12/2026) =================
   Máy cô tự thu nhỏ ảnh (bỏ luôn thông tin vị trí) rồi gửi lên đây. Ảnh lưu vào Drive của cô, thư mục
   "HUONG ACADEMY – Thư viện ảnh", để "ai có link thì xem được" (trang thư viện ảnh vốn công khai).
   Mỗi ảnh 1 dòng ở tab THU_VIEN_ANH: khu | nhom | chu_thich | anh (mã file Drive, hoặc đường dẫn ảnh có sẵn trên web) | hien.
   Ảnh có sẵn trên web chỉ ẨN được (dòng hien = Không); ảnh cô thêm thì ẨN hoặc XÓA (vào THÙNG RÁC). */
var PHOTO_TAB = 'THU_VIEN_ANH', PHOTO_HEAD = ['thoi_gian', 'khu', 'nhom', 'chu_thich', 'anh', 'hien'];
var PHOTO_FOLDER = 'HUONG ACADEMY – Thư viện ảnh', PHOTO_MAX_MB = 6;
function photoSheet_() {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(PHOTO_TAB);
  if (!sh) { sh = ss.insertSheet(PHOTO_TAB); sh.appendRow(PHOTO_HEAD); sh.setFrozenRows(1); sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss'); }
  return sh;
}
function photoFolder_() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('PHOTO_ROOT');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var it = DriveApp.getFoldersByName(PHOTO_FOLDER), root = null;
  while (it.hasNext()) { var c = it.next(); if (!c.isTrashed()) { root = c; break; } }
  if (!root) root = DriveApp.createFolder(PHOTO_FOLDER);
  pr.setProperty('PHOTO_ROOT', root.getId());
  return root;
}
function admPhoto_(b) {
  var khu = String(b.khu || '').trim(), nhom = String(b.nhom || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  var cap = String(b.chu_thich || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!/^[a-z0-9-]{1,40}$/.test(khu)) throw new Error('Cô chưa chọn khu');
  if (!nhom) throw new Error('Cô chưa chọn nhóm');
  var row;
  if (b.anh) {
    // ẩn một ảnh có sẵn trên web (chỉ ảnh trong thư mục assets/img của trang)
    var src = String(b.anh);
    if (!/^assets\/img\/gallery-[\w.-]+$/.test(src)) throw new Error('Ảnh không hợp lệ');
    row = [new Date(), khu, "'" + nhom, cap ? "'" + cap : '', src, 'Không'];
  } else {
    var mime = /^image\/(jpeg|webp|png)$/.test(String(b.mime)) ? String(b.mime) : 'image/jpeg';
    var bytes = Utilities.base64Decode(String(b.b64 || ''));
    if (!bytes.length) throw new Error('Không đọc được ảnh');
    if (bytes.length > PHOTO_MAX_MB * 1024 * 1024) throw new Error('Ảnh quá lớn');
    var f = photoFolder_().createFile(Utilities.newBlob(bytes, mime, khu + ' · ' + nhom + ' · ' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd-HHmmss') + (mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg')));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    row = [new Date(), khu, "'" + nhom, cap ? "'" + cap : '', f.getId(), 'Có'];
  }
  var sh = photoSheet_(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var head = admHead_(sh), out = head.map(function (h) { var i = PHOTO_HEAD.indexOf(h); return i < 0 ? '' : row[i]; });
    admAppend_(sh, out);
    admLog_('Thêm', PHOTO_TAB, null, admObj_(head, out.map(function (x) { return String(x).replace(/^'/, ''); })));
    admDone_(PHOTO_TAB);
    return { ok: true, anh: row[4] };
  } finally { lock.releaseLock(); }
}
function photosPublic_() {
  var c = CacheService.getScriptCache(), hit = c.get('photos:0');
  if (hit) return JSON.parse(hit);
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(PHOTO_TAB), out = [];
  if (sh && sh.getLastRow() >= 2) {
    var head = admHead_(sh), v = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getDisplayValues();
    v.forEach(function (r) {
      var o = {}; head.forEach(function (h, i) { o[h] = String(r[i] || '').trim(); });
      if (!o.anh || !o.khu) return;
      out.push({ khu: o.khu, nhom: o.nhom, cap: o.chu_thich, anh: o.anh, an: HIDE_RE.test(o.hien) ? 1 : 0 });
    });
  }
  var res = { ok: true, photos: out };
  try { c.put('photos:0', JSON.stringify(res), 300); } catch (e) {}
  return res;
}


/* ================= PHÒNG GAME CẢ LỚP (chiếu lên màn hình, sinh viên bấm trên điện thoại) =================
 * Giảng viên mở phòng (lvnew) → mã phòng 6 số + QR. Sinh viên vào phòng (lvjoin) bằng tên + MSSV.
 * Máy giảng viên điều khiển: lvgo act=start|next (câu mới), rev (hiện đáp án + TOP 5), end (bục vinh danh, ghi điểm), huy (hủy, không ghi).
 * Điện thoại hỏi trạng thái (lvme) vài giây một lần, chọn đáp án (lvans). MÁY CHỦ chấm và tính giờ, không tin điện thoại.
 * Mọi thứ nằm trong bộ nhớ đệm (CacheService, 3 giờ), không ghi Sheet trong lúc chơi → nhanh khi cả lớp bấm cùng lúc.
 * Kết thúc (end): mỗi sinh viên 1 dòng vào tab BANG_XEP_HANG, che_do = "Cả lớp".
 * Mỗi sinh viên chỉ ghi vào ô nhớ của riêng mình (lvu:pin:pid) → không giành nhau ghi đè.
 */
var LV_TTL = 10800;          // phòng sống 3 giờ
var LV_READY_MS = 3000;      // câu mới: 3 giây đọc đề trước khi được bấm
var LV_LAG_MS = 800;         // bù thời gian mạng khi tính điểm nhanh
var LV_MAX = 120;            // tối đa sinh viên mỗi phòng
function lvC_() { return CacheService.getScriptCache(); }
function lvPin_(s) { return String(s || '').replace(/\D/g, '').slice(0, 6); }
function lvPid_(s) { return String(s || '').replace(/[^a-z0-9]/g, '').slice(0, 16); }
function lvGet_(k) { var v = lvC_().get(k); return v ? JSON.parse(v) : null; }
function lvPut_(k, o) { lvC_().put(k, JSON.stringify(o), LV_TTL); }
function lvRoom_(pin) { var r = lvGet_('lvr:' + lvPin_(pin)); if (!r) throw new Error('Không có phòng ' + lvPin_(pin) + ' (sai mã hoặc phòng đã đóng)'); return r; }
function lvList_(pin) { return lvGet_('lvp:' + pin) || []; }
function lvPlayers_(pin) {
  var list = lvList_(pin), keys = list.map(function (x) { return 'lvu:' + pin + ':' + x.u; });
  var got = keys.length ? lvC_().getAll(keys) : {}, out = [];
  list.forEach(function (x, i) { var v = got[keys[i]]; if (v) { var o = JSON.parse(v); o.u = x.u; out.push(o); } });
  return out;
}
/* Câu hỏi của phòng (đọc từ TRO_CHOI theo qid) */
function lvRowMap_(bo) {
  var map = {};
  gameRowsAll_().forEach(function (r) {
    if (lbSlug_(r.ten_bo) !== bo) return;
    var k = answerKey_(r); if (k) map[k.qid] = { r: r, k: k };
  });
  return map;
}
/* Bản chụp bộ câu hỏi lúc mở phòng (06/12): sửa/xóa câu hoặc đổi tên bộ trong lúc đang chơi không làm hỏng ván */
function lvSnap_(pin) { return lvGet_('lvs:' + pin); }
function lvQ_(room, qi, withAns) {
  var sn = lvSnap_(room.pin), y = sn && sn[qi];
  if (y) {
    var oy = { q: y.q, img: y.img || '', tf: !!y.tf, opts: y.opts.slice() };
    if (withAns) { oy.correct = y.c; oy.explain = y.e || ''; }
    return oy;
  }
  var x = lvRowMap_(room.bo)[room.qids[qi]];
  if (!x) return null;
  var r = x.r, o = { q: String(r.cau_hoi || '').trim(), img: String(r.hinh || '').trim(), tf: x.k.tf };
  o.opts = x.k.tf ? ['Đúng', 'Sai'] : [r.dap_an_a, r.dap_an_b, r.dap_an_c, r.dap_an_d].map(function (s) { return String(s || '').trim(); }).filter(String);
  if (withAns) { o.correct = x.k.correct; o.explain = String(r.giai_thich || '').trim(); }
  return o;
}
function lvNew_(who, p) {
  var bo = lbClean_(p.bo); if (!bo) return { ok: false, error: 'Thiếu bộ câu hỏi' };
  var rows = gameRowsAll_().filter(function (r) { return lbSlug_(r.ten_bo) === bo; }), qs = [];
  rows.forEach(function (r) {
    var k = answerKey_(r); if (!k) return;
    var opts = k.tf ? ['Đúng', 'Sai'] : [r.dap_an_a, r.dap_an_b, r.dap_an_c, r.dap_an_d].map(function (s) { return String(s || '').trim(); }).filter(String);
    qs.push({ id: k.qid, tf: k.tf, n: opts.length, giay: parseInt(r.giay, 10), c: k.correct,
      s: { q: String(r.cau_hoi || '').trim(), img: String(r.hinh || '').trim(), tf: k.tf ? 1 : 0, opts: opts, c: k.correct, e: String(r.giai_thich || '').trim() } });
  });
  if (!qs.length) return { ok: false, error: 'Bộ này chưa có câu hỏi đủ đáp án' };
  if (String(p.mix) === '1') for (var i = qs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = qs[i]; qs[i] = qs[j]; qs[j] = t; }
  var sec = parseInt(p.sec, 10) || 0, c = lvC_(), pin = '';
  for (var tries = 0; tries < 20 && !pin; tries++) { var x = String(100000 + Math.floor(Math.random() * 900000)); if (!c.get('lvr:' + x)) pin = x; }
  if (!pin) return { ok: false, error: 'Chưa tạo được phòng, thử lại' };
  var room = { pin: pin, bo: bo, title: cleanName_(p.title || rows[0].ten_bo), st: 'lobby', qi: -1, t0: 0, ends: 0, made: Date.now(), saved: false,
    qids: qs.map(function (q) { return q.id; }), tf: qs.map(function (q) { return q.tf ? 1 : 0; }), nopt: qs.map(function (q) { return q.n; }),
    sec: qs.map(function (q) { var s = sec || q.giay; return s >= 5 && s <= 240 ? s : 20; }), prev: {},
    ans: qs.map(function (q) { return q.c; }) }; // đáp án đúng chỉ nằm trong máy chủ, không bao giờ gửi xuống điện thoại
  var snap = JSON.stringify(qs.map(function (q) { return q.s; }));
  if (snap.length < 90000) lvC_().put('lvs:' + pin, snap, LV_TTL);
  lvPut_('lvr:' + pin, room); lvPut_('lvp:' + pin, []);
  // chỉ 1 phòng mở một lúc: mở phòng mới thì phòng cũ đóng (điện thoại còn ở phòng cũ được báo vào lại bằng PIN mới)
  var old = c.get('lvlast');
  if (old && old !== pin) {
    var orm = lvGet_('lvr:' + old);
    if (orm && orm.st !== 'end') {
      if (orm.qi >= 0 && !orm.saved) { try { lvSave_(orm, lvPlayers_(old)); } catch (x) {} }
      orm.st = 'end'; orm.closed = true; orm.saved = true; lvPut_('lvr:' + old, orm);
    }
  }
  c.put('lvlast', pin, LV_TTL);
  return { ok: true, pin: pin, n: room.qids.length, title: room.title };
}
function lvJoin_(who, p) {
  var pin = lvPin_(p.pin), room = lvRoom_(pin);
  if (room.st === 'end') return { ok: false, error: room.closed ? 'Phòng này đã đóng. Bạn nhập GAME PIN mới trên màn chiếu.' : 'Phòng này đã kết thúc' };
  var ten = cleanName_(p.ten), mssv = cleanId_(p.mssv);
  if (ten.length < 2) return { ok: false, error: 'Bạn nhập tên trước nhé' };
  if (mssv.length < 5) return { ok: false, error: 'Bạn nhập MSSV (ít nhất 5 ký tự)' };
  var roster = roster_();
  if (roster.count) {
    if (!roster.byId[mssv]) return { ok: false, error: 'MSSV ' + mssv + ' không có trong danh sách lớp' };
    ten = roster.byId[mssv].ten || ten;
  }
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40), u = '';
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('Đông người vào quá, máy sẽ tự thử lại');
  try {
    var list = lvList_(pin);
    for (var i = 0; i < list.length; i++) if (list[i].m === mssv) { u = list[i].u; break; } // vào lại (tải lại trang, đổi máy)
    if (!u) {
      if (list.length >= LV_MAX) return { ok: false, error: 'Phòng đã đủ người' };
      u = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      list.push({ u: u, m: mssv });
      lvPut_('lvu:' + pin + ':' + u, { ten: ten, mssv: mssv, dev: dev.slice(0, 8), score: 0, right: 0, a: {} });
      lvPut_('lvp:' + pin, list);
    }
  } finally { lock.releaseLock(); }
  var me = lvGet_('lvu:' + pin + ':' + u);
  if (me && me.ten !== ten) { me.ten = ten; lvPut_('lvu:' + pin + ':' + u, me); }
  return { ok: true, u: u, ten: ten, title: room.title };
}
/* Điện thoại hỏi: phòng đang ở bước nào, em đã trả lời chưa, kết quả câu vừa rồi */
function lvMe_(p) {
  var pin = lvPin_(p.pin), room = lvRoom_(pin), u = lvPid_(p.u), me = lvGet_('lvu:' + pin + ':' + u);
  if (!me) return { ok: false, error: 'Bạn chưa vào phòng này', gone: true };
  if (room.closed) return { ok: false, error: 'Phòng này đã đóng. Bạn nhập GAME PIN mới trên màn chiếu.', gone: true, closed: true };
  var now = Date.now(), qi = room.qi, o = { ok: true, st: room.st, qi: qi, r: room.r || 0, n: room.qids.length, score: me.score, ten: me.ten, title: room.title };
  if (qi >= 0 && qi < room.qids.length) {
    o.tf = room.tf[qi]; o.nopt = room.nopt[qi]; o.sec = room.sec[qi];
    o.wait = Math.max(0, room.t0 - now); o.left = Math.max(0, room.ends - now);
    // điện thoại hiện cả câu hỏi + 4 đáp án (KHÔNG có đáp án đúng); lưu đệm theo phòng/câu để cả lớp hỏi không phải đọc Sheet
    var qk = 'lvq:' + pin + ':' + qi, qq = lvGet_(qk);
    if (!qq) { qq = lvQ_(room, qi, false) || { q: '', opts: [] }; lvPut_(qk, { q: qq.q, opts: qq.opts, img: qq.img || '' }); }
    o.q = qq.q; o.opts = qq.opts; o.img = qq.img || '';
    var a = me.a[qi]; o.done = !!a;
    if (room.st === 'rev' || room.st === 'end') {
      o.res = a ? { k: a[0], ok: !!a[1], gain: a[2] } : { k: -1, ok: false, gain: 0 };
      var rk = lvGet_('lvk:' + pin); if (rk && rk.r[u]) { o.rank = rk.r[u]; o.of = rk.n; }
      o.streak = me.streak || 0; o.right = me.right;
    }
  }
  return o;
}
function lvAns_(p) {
  var pin = lvPin_(p.pin), room = lvRoom_(pin), u = lvPid_(p.u), key = 'lvu:' + pin + ':' + u, me = lvGet_(key);
  if (!me) return { ok: false, error: 'Bạn chưa vào phòng này', gone: true };
  var qi = Number(p.qi), k = Number(p.a), now = Date.now();
  if (room.st !== 'q' || qi !== room.qi) return { ok: false, late: true, error: 'Câu này đã đóng' };
  if (me.a[qi]) return { ok: true, dup: true };
  if (now < room.t0 - 300) return { ok: false, error: 'Chưa tới giờ bấm' };
  if (now > room.ends + 1500) return { ok: false, late: true, error: 'Hết giờ rồi' };
  var correct = room.ans ? room.ans[qi] : -1;
  if (!(correct >= 0)) { var x = lvRowMap_(room.bo)[room.qids[qi]]; if (!x) return { ok: false, error: 'Câu hỏi vừa bị sửa, chờ câu sau' }; correct = x.k.correct; }
  var limit = room.sec[qi] * 1000, used = Math.min(limit, Math.max(0, now - room.t0 - LV_LAG_MS));
  var right = k === correct, gain = 0;
  var prevOk = qi === 0 || (me.a[qi - 1] && me.a[qi - 1][1]);
  if (right) {
    me.streak = prevOk ? (me.streak || 0) + 1 : 1; me.right++;
    gain = Math.round(500 + 500 * Math.max(0, 1 - used / limit)) + (me.streak >= 3 ? 100 : 0);
  } else me.streak = 0;
  me.score += gain;
  me.a[qi] = [k, right ? 1 : 0, gain, Math.round(used / 100) / 10];
  lvPut_(key, me);
  return { ok: true };
}
function lvRank_(players) {
  return players.slice().sort(function (a, b) { return b.score - a.score || b.right - a.right || (a.ten < b.ten ? -1 : 1); });
}
/* Máy giảng viên hỏi: số người vào, số người đã trả lời; khi hiện đáp án: thống kê + TOP 5 */
function lvStat_(p) {
  var pin = lvPin_(p.pin), room = lvRoom_(pin), pl = lvPlayers_(pin), qi = room.qi, now = Date.now();
  var o = { ok: true, pin: pin, st: room.st, qi: qi, r: room.r || 0, n: room.qids.length, title: room.title, bo: room.bo, players: pl.length,
    names: room.st === 'lobby' ? pl.map(function (x) { return x.ten; }).slice(-60) : [] };
  if (qi >= 0 && qi < room.qids.length) {
    o.sec = room.sec[qi]; o.wait = Math.max(0, room.t0 - now); o.left = Math.max(0, room.ends - now);
    o.answered = pl.filter(function (x) { return x.a[qi]; }).length;
    o.q = lvQ_(room, qi, room.st !== 'q');
    if (room.st !== 'q') {
      var dist = [0, 0, 0, 0];
      pl.forEach(function (x) { var a = x.a[qi]; if (a && a[0] >= 0 && a[0] < 4) dist[a[0]]++; });
      o.dist = dist;
    }
  }
  if (room.st === 'rev' || room.st === 'end') {
    var rk = lvRank_(pl);
    o.top = rk.slice(0, room.st === 'end' ? 200 : 5).map(function (x, i) {
      var pr = room.prev[x.u]; return { ten: x.ten, score: x.score, right: x.right, up: pr ? pr - (i + 1) : 0 };
    });
  }
  return o;
}
function lvGo_(p) {
  var pin = lvPin_(p.pin), act = String(p.act || '');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('Máy chủ bận, thử lại');
  try {
    var room = lvRoom_(pin), now = Date.now();
    if (room.st === 'end') return lvStat_(p); // phòng đã xong: không làm gì nữa
    // REPLAY: làm lại câu đang chơi (xóa đáp án + điểm câu này của mọi người, ai cũng ở lại phòng)
    if (act === 'redo' && room.qi >= 0 && (room.st === 'q' || room.st === 'rev')) {
      var qi = room.qi;
      lvPlayers_(pin).forEach(function (x) {
        var a = x.a[qi];
        if (a) { x.score = Math.max(0, x.score - (a[2] || 0)); if (a[1]) x.right = Math.max(0, x.right - 1); delete x.a[qi]; }
        var st = 0; for (var j = qi - 1; j >= 0 && x.a[j] && x.a[j][1]; j--) st++; x.streak = st;
        var u = x.u; delete x.u; lvPut_('lvu:' + pin + ':' + u, x);
      });
      room.st = 'q'; room.t0 = now + LV_READY_MS; room.ends = room.t0 + room.sec[qi] * 1000; room.r = (room.r || 0) + 1;
      lvC_().remove('lvk:' + pin); lvPut_('lvr:' + pin, room);
      return lvStat_(p);
    }
    // RESTART: chơi lại từ câu 1 với đúng những người đang trong phòng, điểm về 0 (quay về phòng chờ)
    if (act === 'restart') {
      lvPlayers_(pin).forEach(function (x) {
        x.score = 0; x.right = 0; x.streak = 0; x.a = {};
        var u = x.u; delete x.u; lvPut_('lvu:' + pin + ':' + u, x);
      });
      room.st = 'lobby'; room.qi = -1; room.t0 = 0; room.ends = 0; room.prev = {}; room.r = (room.r || 0) + 1;
      lvC_().remove('lvk:' + pin); lvPut_('lvr:' + pin, room);
      return lvStat_(p);
    }
    if (act === 'start' || act === 'next') {
      if (room.st === 'q') return lvStat_(p); // bấm 2 lần: bỏ qua
      if (room.qi + 1 >= room.qids.length) act = 'end';
      else {
        if (room.st === 'rev') { // ghi lại hạng trước để hiện mũi tên lên hạng
          var prev = {}; lvRank_(lvPlayers_(pin)).forEach(function (x, i) { prev[x.u] = i + 1; }); room.prev = prev;
        }
        room.qi++; room.st = 'q'; room.t0 = now + LV_READY_MS; room.ends = room.t0 + room.sec[room.qi] * 1000;
      }
    }
    if (act === 'rev' && room.st === 'q') {
      room.st = 'rev'; room.ends = Math.min(room.ends, now);
    }
    if (act === 'rev' || act === 'end') {
      var rk = lvRank_(lvPlayers_(pin)), map = {};
      rk.forEach(function (x, i) { map[x.u] = i + 1; });
      lvPut_('lvk:' + pin, { r: map, n: rk.length });
    }
    if (act === 'end') {
      if (room.st === 'q') room.ends = Math.min(room.ends, now);
      room.st = 'end';
      if (!room.saved) { lvSave_(room, lvPlayers_(pin)); room.saved = true; }
    }
    if (act === 'huy') { room.st = 'end'; room.saved = true; room.closed = true; }
    lvPut_('lvr:' + pin, room);
  } finally { lock.releaseLock(); }
  return lvStat_(p);
}
function lvSave_(room, pl) {
  var played = room.qi + 1; if (!played || !pl.length) return;
  var safe = function (x) { x = String(x || ''); return /^[=+\-@]/.test(x) ? "'" + x : x; };
  var rows = pl.map(function (x) {
    var tung = [], secs = 0;
    for (var i = 0; i < played; i++) { var a = x.a[i]; tung.push((i + 1) + (a ? (a[1] ? 'Đ' : 'S') + '(' + Math.round(a[3]) + 's)' : '-')); if (a) secs += a[3]; }
    return [new Date(), room.bo, safe(room.title), 'Cả lớp', x.mssv, safe(x.ten), x.score, x.right, played, Math.round(secs), tung.join(' '), x.dev || ''];
  });
  var sh = lbSheet_();
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows); // đang giữ khóa của lvGo_
  SpreadsheetApp.flush();
  lvC_().remove('lbtop:' + room.bo + ':live');
}

/* ================= ĐIỂM CỘNG (06/12/2026) =================
 * Cô bấm "+" cạnh tên sinh viên ở bảng MỖI BẠN (trang Điểm danh, máy giảng viên): +1 phát biểu, +4/+3/+2 game.
 * Mỗi lần cộng = 1 dòng tab DIEM_CONG (ngày giờ + lý do) → sinh viên tự xem lịch sử của mình, hết cãi nhau.
 * Bấm nhầm: HOÀN TÁC / XÓA → dòng chép sang tab DIEM_CONG_DA_XOA rồi mới xóa (không mất dấu).
 * Đi học đủ: web KHÔNG tự cộng (cô dặn 06/12), chỉ hiện ĐỦ; cuối khóa cô tự xét.
 */
var DC_TAB = 'DIEM_CONG';
var DC_HEAD = ['thoi_gian', 'ma_mon', 'lop', 'mssv', 'ho_ten', 'loai', 'diem', 'ly_do', 'ma'];
function dcSheet_(name, head) {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
  }
  return sh;
}
function dcStr_(v) { return String(v == null ? '' : v).replace(/^'/, ''); }
/* Nhật ký điểm cộng (mon rỗng = mọi môn) */
function dcLog_(mon) {
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(DC_TAB), out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, DC_HEAD.length).getValues().forEach(function (r) {
    if (mon && mon_(r[1]) !== mon) return;
    out.push({ t: r[0] instanceof Date ? r[0].getTime() : 0, mon: mon_(r[1]), lop: dcStr_(r[2]), mssv: dcStr_(r[3]), ten: dcStr_(r[4]), loai: String(r[5]),
      diem: Number(r[6]) || 0, ly_do: dcStr_(r[7]), ma: String(r[8]) });
  });
  return out;
}
/* Cộng điểm: list = [{m: mssv, t: họ tên, d: điểm, l: loại, r: lý do}] */
function dcAdd_(mon, lop, list) {
  mon = mon_(mon); lop = cleanLop_(lop);
  if (!/^[a-z0-9-]{1,30}$/.test(mon)) throw new Error('Mã môn không đúng');
  var arr = []; try { arr = JSON.parse(list || '[]'); } catch (e) { throw new Error('Dữ liệu cộng điểm không đúng'); }
  if (!Array.isArray(arr) || !arr.length || arr.length > 200) throw new Error('Chưa chọn sinh viên');
  var rows = [], out = [], now = new Date();
  arr.forEach(function (x) {
    var mssv = cleanId_(x.m), d = Math.round(Number(x.d)), loai = String(x.l || 'KHAC').toUpperCase().replace(/[^A-Z_]/g, '').slice(0, 12) || 'KHAC';
    if (mssv.length < 3 || !isFinite(d) || d === 0 || Math.abs(d) > 20) return;
    var ten = cleanName_(x.t || ''), lyDo = cleanName_(x.r || '') || 'Cộng điểm', ma = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    rows.push([now, mon, lop, "'" + mssv, "'" + ten, loai, d, "'" + lyDo, ma]);
    out.push({ t: now.getTime(), mon: mon, lop: lop, mssv: mssv, ten: ten, loai: loai, diem: d, ly_do: lyDo, ma: ma });
  });
  if (!rows.length) throw new Error('Số điểm không đúng');
  var sh = dcSheet_(DC_TAB, DC_HEAD), lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new Error('Máy chủ đang bận, cô bấm lại nhé');
  try { sh.getRange(sh.getLastRow() + 1, 1, rows.length, DC_HEAD.length).setValues(rows); SpreadsheetApp.flush(); }
  finally { lock.releaseLock(); }
  return { ok: true, added: out };
}
/* Xóa 1 lần cộng (bấm nhầm): chép sang DIEM_CONG_DA_XOA rồi mới xóa */
function dcDel_(ma) {
  ma = String(ma || '').replace(/[^a-f0-9]/g, '').slice(0, 12);
  if (ma.length < 8) throw new Error('Thiếu mã');
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(DC_TAB);
  if (!sh || sh.getLastRow() < 2) return { ok: true, n: 0 };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new Error('Máy chủ đang bận, cô bấm lại nhé');
  try {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, DC_HEAD.length).getValues(), n = 0;
    for (var i = v.length - 1; i >= 0; i--) {
      if (String(v[i][8]) !== ma) continue;
      dcSheet_(DC_TAB + '_DA_XOA', ['gio_xoa'].concat(DC_HEAD)).appendRow([new Date()].concat(v[i]));
      sh.deleteRow(i + 2); n++;
    }
    SpreadsheetApp.flush();
    return { ok: true, n: n };
  } finally { lock.releaseLock(); }
}
/* Sinh viên xem điểm cộng CỦA MÌNH: chỉ MSSV đã từng điểm danh trên CHÍNH máy này (giống myatt) */
function myDc_(dev) {
  dev = String(dev || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (dev.length < 16) return { ok: true, list: [] };
  var sh = SpreadsheetApp.openById(CONTENT_SHEET_ID).getSheetByName(ATTEND_TAB), ids = {};
  if (sh && sh.getLastRow() >= 2) {
    var nc = Math.min(Math.max(sh.getLastColumn(), 6), 8), d8 = dev.slice(0, 8);
    sh.getRange(2, 1, sh.getLastRow() - 1, nc).getValues().forEach(function (r) { if (String(r[6] || '') === d8) ids[cleanId_(dcStr_(r[3]))] = 1; });
  }
  var by = {};
  dcLog_('').forEach(function (x) {
    if (!ids[x.mssv]) return;
    var k = x.mssv + '|' + x.mon;
    if (!by[k]) by[k] = { mssv: x.mssv, ten: x.ten, mon: x.mon, lop: x.lop, tong: 0, rows: [] };
    by[k].tong += x.diem; by[k].rows.push({ t: x.t, ly_do: x.ly_do, diem: x.diem });
  });
  var list = []; for (var key in by) if (by.hasOwnProperty(key)) { by[key].rows.sort(function (a, b) { return b.t - a.t; }); list.push(by[key]); }
  return { ok: true, list: list };
}
