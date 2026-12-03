/**
 * HUONG ACADEMY – "Cổng nội dung": khóa bài học thật, chạy trên máy chủ Google của cô Hương.
 * Web app: Execute as Me · Who has access: Anyone.
 *
 * - Sheet nội dung, Sheet trò chơi, thư mục PDF: RIÊNG TƯ. Website chỉ lấy được qua cổng này.
 * - Bài mở cho cả lớp: cột mo_cho_sv = Có (như trước).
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

var LOCK_RE = /^(không|khong|no|0|đóng|dong|chưa|chua)$/i;
var HIDE_RE = /^(không|khong|ẩn|an|no|0|false)$/i;
var LOCKED_KEEP = ['ma_mon', 'chuong', 'so_bai', 'ma_bai', 'ten_bai', 'hien'];

/* ================= Web app ================= */
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    var who = viewer_(p);
    switch (p.op) {
      case 'content': return json_(contentFor_(who));
      case 'games': return json_(gamesFor_(who));
      case 'file': return json_(fileFor_(who, p.id));
      case 'unlock': return json_(unlock_(p.pin, p.dev, p.mssv, p.ten));
      case 'open': teacherOnly_(who); return json_(openPin_(p.lesson, Number(p.minutes) || PIN_MINUTES));
      case 'attendance': teacherOnly_(who); return json_(attendance_(p.pin, p.lesson));
      case 'close': teacherOnly_(who); return json_(closePin_(p.lesson));
      case 'pins': teacherOnly_(who); return json_({ pins: activePins_() });
      case 'ping': return json_({ ok: true, teacher: who.teacher });
    }
    return json_({ error: 'op?' });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Ai đang xem: giảng viên (đúng mã) hoặc sinh viên với các vé hợp lệ */
function viewer_(p) {
  var teacher = !!(p.gv && TEACHER_CODE.length >= 6 && String(p.gv).trim().toUpperCase() === TEACHER_CODE.trim().toUpperCase());
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40), passes = {};
  if (dev.length >= 16) String(p.p || '').split(',').forEach(function (x) {
    var i = x.lastIndexOf('.');
    if (i > 0 && sign_(x.slice(0, i), dev) === x.slice(i + 1)) passes[x.slice(0, i)] = true;
  });
  return { teacher: teacher, passes: passes, dev: dev };
}
function teacherOnly_(who) { if (!who.teacher) throw new Error('Mã giảng viên chưa đúng'); }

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
  return Object.keys(pins).map(function (pin) { return { pin: pin, lesson: pins[pin].lesson, exp: pins[pin].exp }; });
}
function openPin_(lesson, minutes) {
  lesson = String(lesson || '').toLowerCase();
  if (!/^[a-z0-9-]+\/[\w-]+$/.test(lesson)) throw new Error('Mã bài không đúng');
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var pins = pins_();
    Object.keys(pins).forEach(function (k) { if (pins[k].lesson === lesson) delete pins[k]; });
    var pin;
    do { pin = String(Math.floor(100000 + Math.random() * 900000)); } while (pins[pin]);
    var exp = Date.now() + Math.min(Math.max(minutes, 1), 180) * 60 * 1000;
    pins[pin] = { lesson: lesson, exp: exp, at: Date.now() };
    savePins_(pins);
    return { pin: pin, lesson: lesson, exp: exp };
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
  // chống đoán mò: quá nhiều lần sai trong 1 phút thì tạm khóa
  var c = CacheService.getScriptCache(), slot = 'fail:' + Math.floor(Date.now() / 60000);
  var fails = Number(c.get(slot) || 0);
  if (fails > 120) throw new Error('Nhập sai quá nhiều, thử lại sau 1 phút');
  pin = String(pin || '').replace(/\D/g, '');
  var hit = pins_()[pin];
  if (!hit) { c.put(slot, String(fails + 1), 120); return { ok: false, error: 'Mã PIN không đúng hoặc đã hết 5 phút' }; }
  var pass = hit.lesson + '.' + sign_(hit.lesson, dev);

  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    // mỗi buổi (mỗi PIN): 1 máy = 1 MSSV, 1 MSSV = 1 máy
    var byDev = 'd:' + pin + ':' + dev, byId = 'm:' + pin + ':' + mssv;
    var devHas = c.get(byDev), idHas = c.get(byId);
    if (devHas && devHas !== mssv) return { ok: false, error: 'Máy này đã điểm danh cho MSSV ' + devHas + ' trong buổi này' };
    if (idHas && idHas !== dev) return { ok: false, error: 'MSSV ' + mssv + ' đã điểm danh trên một máy khác' };
    if (!devHas) {
      var sh = attendSheet_(), row = [new Date(), hit.lesson.split('/')[0], hit.lesson.split('/')[1], mssv, ten, pin, dev.slice(0, 8)];
      sh.appendRow(row.map(function (v, i) { return (i === 3 || i === 4) ? "'" + v : v; }));
      c.put(byDev, mssv, 21600); c.put(byId, dev, 21600);
    }
  } finally { lock.releaseLock(); }
  return { ok: true, lesson: hit.lesson, pass: pass, mssv: mssv };
}
function attendSheet_() {
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), sh = ss.getSheetByName(ATTEND_TAB);
  if (!sh) {
    sh = ss.insertSheet(ATTEND_TAB);
    sh.appendRow(['thoi_gian', 'ma_mon', 'ma_bai', 'mssv', 'ho_ten', 'ma_pin', 'may']);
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
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues(), out = [];
  pin = String(pin || ''); lesson = String(lesson || '').toLowerCase();
  v.forEach(function (r) {
    var key = String(r[1]).toLowerCase() + '/' + String(r[2]);
    if ((pin && String(r[5]) === pin) || (!pin && lesson && key === lesson))
      out.push({ t: r[0] instanceof Date ? r[0].getTime() : String(r[0]), mssv: String(r[3]).replace(/^'/, ''), ten: String(r[4]).replace(/^'/, ''), pin: String(r[5]) });
  });
  return { rows: out };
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
    var t = { MON_HOC: readTab_(ss, 'MON_HOC'), BAI_HOC: readTab_(ss, 'BAI_HOC'), TAI_LIEU: readTab_(ss, 'TAI_LIEU'), BAI_TAP: readTab_(ss, 'BAI_TAP') };
    var openAll = {}, byNo = {}, fileLesson = {};
    t.BAI_HOC.forEach(function (r) {
      var key = mon_(r.ma_mon) + '/' + String(r.ma_bai || '').trim();
      if (!LOCK_RE.test(String(r.mo_cho_sv || '').trim())) openAll[key] = true;
      byNo[mon_(r.ma_mon) + '#' + String(r.so_bai || '').trim()] = key;
      [r.link_slide].concat(urls_(r.doc_them)).map(fileId_).filter(String).forEach(function (id) { fileLesson[id] = key; });
    });
    return { tabs: t, openAll: openAll, byNo: byNo, fileLesson: fileLesson };
  });
}
function can_(who, f, key) { return !key || who.teacher || f.openAll[key] || who.passes[key]; }
function rowLesson_(f, r) {
  if (r.so_bai && f.byNo[mon_(r.ma_mon) + '#' + String(r.so_bai).trim()]) return f.byNo[mon_(r.ma_mon) + '#' + String(r.so_bai).trim()];
  var id = fileId_(r.link || r.link_de || '');
  return id ? f.fileLesson[id] || '' : '';
}

// Bài tập/thi mở khi: giảng viên xem; hoặc cột mo_cho_sv của dòng = "Có";
// hoặc dòng gắn với một bài (so_bai) mà máy này đã được mở, và mo_cho_sv của dòng không ghi "Không".
// Thi giữa kỳ/cuối kỳ không gắn bài thì luôn khoá cho tới khi ghi "Có".
var TASK_KEEP = ['ma_mon', 'loai', 'tieu_de', 'so_bai', 'han_nop'];
function isExam_(r) { return /giữa|giua|cuối|cuoi/i.test(String(r.loai || '')); }
function taskOpen_(who, f, r) {
  if (who.teacher) return true;
  var m = String(r.mo_cho_sv || '').trim().toLowerCase();
  if (m === 'có' || m === 'co') return true;
  if (m === 'không' || m === 'khong') return false;
  if (isExam_(r)) return false;
  var key = rowLesson_(f, r);
  return !!key && can_(who, f, key);
}

function contentFor_(who) {
  var f = full_(), t = f.tabs;
  var bai = t.BAI_HOC.map(function (r) {
    var key = mon_(r.ma_mon) + '/' + String(r.ma_bai || '').trim();
    if (can_(who, f, key)) {
      var o = JSON.parse(JSON.stringify(r)); o.mo_cho_sv = 'Có';
      // đề thi gắn bài này còn khoá thì không gửi phần "Nhiệm vụ" (thường chép lại đề)
      if (t.BAI_TAP.some(function (x) { return isExam_(x) && rowLesson_(f, x) === key && !taskOpen_(who, f, x); })) o.nhiem_vu = '';
      return o;
    }
    var s = {}; LOCKED_KEEP.forEach(function (k) { s[k] = r[k] || ''; }); s.mo_cho_sv = 'Không';
    return s; // bài chưa mở: chỉ còn tên bài
  });
  var lockedTaskFiles = {};
  t.BAI_TAP.forEach(function (r) { var id = fileId_(r.link_de || ''); if (id && !taskOpen_(who, f, r)) lockedTaskFiles[id] = 1; });
  var keep = function (r) { return can_(who, f, rowLesson_(f, r)) && !lockedTaskFiles[fileId_(r.link || '')]; };
  // Bài tập & thi: giữ trong Sheet, chỉ trả nội dung khi đã mở; chưa mở thì chỉ còn tên + "khoa".
  var bt = t.BAI_TAP.map(function (r) {
    if (taskOpen_(who, f, r)) return r;
    var s = {}; TASK_KEEP.forEach(function (k) { s[k] = r[k] || ''; }); s.khoa = 'Có';
    return s;
  });
  var out = { tabs: { MON_HOC: t.MON_HOC, BAI_HOC: bai, TAI_LIEU: t.TAI_LIEU.filter(keep), BAI_TAP: bt }, teacher: who.teacher };
  if (who.teacher) { out.openAll = Object.keys(f.openAll); out.pins = activePins_(); }
  return out;
}

function gamesFor_(who) {
  var f = full_();
  var rows = cached_('games', function () { return readTab_(SpreadsheetApp.openById(GAMES_SHEET_ID), 'TRO_CHOI'); });
  // Trò chơi gắn với một bài (cột so_bai) chỉ hiện khi bài đó mở. Không ghi so_bai = trò chơi chung.
  return { rows: rows.filter(function (r) { return !r.so_bai || can_(who, f, f.byNo[mon_(r.ma_mon) + '#' + String(r.so_bai).trim()] || ''); }) };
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
  lockDown();
  var f = full_();
  console.log('Xong. Bài học: ' + f.tabs.BAI_HOC.length + ' · mở cho cả lớp: ' + Object.keys(f.openAll).length);
}
