/* Bộ kiểm thử thao tác giảng viên trên dữ liệu TEST (chạy trong trình sửa Apps Script, KHÔNG triển khai).
   ktSetup → ktRun → (ktOpenLoad, thử 40 máy, ktCountLoad) → ktCleanup (xóa sạch + so khớp ảnh chụp trước). */

/* ===== KIỂM THỬ TẠM (không triển khai; xóa sau khi kiểm) ===== */
var KT_LESSON = 'test-kt', KT_SET = 'TEST KIỂM THỬ', KT_TITLE = 'TEST KIỂM THỬ (sẽ xóa)';
function ktHash_(o) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(o), Utilities.Charset.UTF_8)); }
function ktSnap_() {
  var out = {};
  [['ND', CONTENT_SHEET_ID], ['TC', GAMES_SHEET_ID]].forEach(function (x) {
    SpreadsheetApp.openById(x[1]).getSheets().forEach(function (sh) {
      var v = sh.getDataRange().getValues();
      out[x[0] + ':' + sh.getName()] = { rows: v.length, cols: v[0] ? v[0].length : 0, h: ktHash_(v) };
    });
  });
  var pr = PropertiesService.getScriptProperties();
  ['XPUB', 'XDOT', 'LB_RESET'].forEach(function (k) { out['PROP:' + k] = { h: ktHash_(pr.getProperty(k) || '') }; });
  return out;
}
function ktAppend_(ss, tab, obj) {
  var sh = ss.getSheetByName(tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  sh.appendRow(head.map(function (h) { return obj.hasOwnProperty(h) ? obj[h] : ''; }));
}
function ktClear_() {
  clearCache_('full'); clearCache_('games'); clearCache_('roster');
}
function ktSetup() {
  var pr = PropertiesService.getScriptProperties();
  if (pr.getProperty('KT_SNAP0')) throw new Error('Đã có ảnh chụp trước, chạy ktCleanup trước');
  pr.setProperty('KT_SNAP0', JSON.stringify(ktSnap_()));
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), gs = SpreadsheetApp.openById(GAMES_SHEET_ID);
  var mon = readTab_(ss, 'BAI_HOC').filter(function (r) { return mon_(r.ma_mon) === 'printing'; })[0].ma_mon;
  ktAppend_(ss, 'BAI_HOC', { ma_mon: mon, chuong: KT_TITLE, so_bai: '99', ma_bai: KT_LESSON, ten_bai: KT_TITLE, mo_cho_sv: '' });
  ktAppend_(ss, 'BAI_TAP', { ma_bt: KT_LESSON, ma_mon: mon, loai: 'Cá nhân', tieu_de: KT_TITLE });
  ktAppend_(gs, 'TRO_CHOI', { ten_bo: KT_SET, ma_mon: mon, so_bai: '99', loai: 'Đúng/Sai', cau_hoi: 'TEST câu 1', dap_an_dung: 'Đúng', giay: '20' });
  ktAppend_(gs, 'TRO_CHOI', { ten_bo: KT_SET, ma_mon: mon, so_bai: '99', loai: 'Đúng/Sai', cau_hoi: 'TEST câu 2', dap_an_dung: 'Sai', giay: '20' });
  var rs = ss.getSheetByName(ROSTER_TAB), hasRoster = rs && rs.getLastRow() > 1;
  if (hasRoster) for (var i = 1; i <= 45; i++) ktAppend_(ss, ROSTER_TAB, { mssv: 'TEST' + ('000' + i).slice(-4), ho_ten: 'TEST SV ' + i, lop: 'TEST' });
  ktClear_();
  Logger.log('KT_SETUP ' + JSON.stringify({ ok: true, roster: !!hasRoster }));
}
function ktRun() {
  var R = [], ok = function (name, cond, d) { R.push((cond ? 'PASS ' : 'FAIL ') + name + (d ? ' :: ' + d : '')); };
  var L = 'printing/' + KT_LESSON, sv = { teacher: false, passes: {}, dev: '' }, gv = { teacher: true, passes: {}, dev: '' };
  var find = function (who) { return contentFor_(who).tabs.BAI_HOC.filter(function (r) { return String(r.ma_bai).trim() === KT_LESSON; })[0]; };
  try {
    ok('SV thấy bài TEST đang khóa', find(sv).mo_cho_sv === 'Không');
    ok('GV thấy đủ bài TEST', find(gv).mo_cho_sv === 'Có');
    setOpen_(L, 'Có'); ok('GV bấm MỞ cho cả lớp → SV vào được', find(sv).mo_cho_sv === 'Có');
    setOpen_(L, 'Không'); ok('GV bấm KHÓA lại → SV bị khóa', find(sv).mo_cho_sv === 'Không');
    var P = openPin_(L, 5), A = 'devAAAAAAAAAAAAAAAAAA', B = 'devBBBBBBBBBBBBBBBBBB';
    var u1 = unlock_(P.pin, A, 'TEST0001', 'TEST SV 1'); ok('Điểm danh bằng PIN', u1.ok, u1.error);
    var whoP = viewer_({ dev: A, p: u1.pass }); ok('Vé mở bài hợp lệ trên đúng máy', !!whoP.passes[L]);
    ok('Vé chép sang máy khác không dùng được', !viewer_({ dev: B, p: u1.pass }).passes[L]);
    ok('Cùng MSSV máy khác bị chặn', !unlock_(P.pin, B, 'TEST0001', 'TEST SV 1').ok);
    ok('Cùng máy MSSV khác bị chặn', !unlock_(P.pin, A, 'TEST0003', 'TEST SV 3').ok);
    ok('Quét lại lần 2 không thêm dòng', unlock_(P.pin, A, 'TEST0001', 'TEST SV 1').ok && attendance_(P.pin, '').rows.length === 1);
    ok('PIN sai bị từ chối', !unlock_('000000', B, 'TEST0002', 'TEST SV 2').ok);
    var m = manual_(P.pin, 'TEST0002', 'TEST SV 2'); ok('GV điểm danh tay', m.ok);
    ok('Danh sách buổi có 2 bạn', attendance_(P.pin, '').rows.length === 2);
    setStatus_(L, 'done'); ok('GV bấm HOÀN TẤT → SV thấy Hoàn tất', find(gv).trang_thai === 'Hoàn tất');
    setStatus_(L, ''); ok('GV bấm CHƯA HỌC → xóa trạng thái', !find(gv).trang_thai);
    closePin_(L); ok('Đóng PIN → không điểm danh được nữa', !unlock_(P.pin, B, 'TEST0004', 'TEST SV 4').ok);
    var X = examOpen_(KT_LESSON, 5), D = 'devXXXXXXXXXXXXXXXXXX';
    var ec = examCheck_(X.pin, D, 'TEST0001', 'TEST SV 1'); ok('Mở nộp bài, SV vào đề', ec.ok, ec.error);
    var s1 = submit_({ pin: X.pin, dev: D, mssv: 'TEST0001', ten: 'TEST SV 1', link: 'https://example.com/test-bai-nop' });
    ok('SV nộp bài (link)', s1.ok && s1.code.length === 6);
    var s2 = submit_({ pin: X.pin, dev: D, mssv: 'TEST0001', ten: 'TEST SV 1', link: 'https://example.com/test-lan-2' }); ok('Nộp lại = lần 2', s2.lan === 2);
    var bad = ''; try { submit_({ pin: X.pin, dev: D, mssv: 'TEST0001', ten: 'TEST SV 1', link: 'javascript:alert(1)' }); } catch (e) { bad = e.message; } ok('Link độc bị chặn', !!bad);
    var rows = subs_(KT_LESSON).rows; ok('GV thấy 2 lượt nộp', rows.length === 2);
    var id = rows[0].id; grade_(id, '8,5', 'TEST nhận xét');
    var lk = lookup_('TEST0001', s1.code, D); ok('Chưa công bố: SV chưa thấy điểm', lk.ok && lk.diem === '' && !lk.published);
    publish_(KT_LESSON, '1'); var lk2 = lookup_('TEST0001', rows[0].code, D); ok('Công bố: SV thấy điểm 8.5', lk2.diem === '8.5', JSON.stringify(lk2));
    ok('Mã biên nhận sai không xem được', !lookup_('TEST0001', 'ZZZZZZ', D).ok);
    ok('MSSV khác + mã đúng không xem được', !lookup_('TEST0009', s1.code, D).ok);
    publish_(KT_LESSON, '0'); ok('Thu hồi công bố', !lookup_('TEST0001', rows[0].code, D).published);
    examClose_(KT_LESSON); var late = ''; try { submit_({ pin: X.pin, dev: D, mssv: 'TEST0001', ten: 'TEST SV 1', link: 'https://example.com/x' }); } catch (e) { late = e.message; }
    ok('Đóng nộp → nộp sau giờ bị chặn', /PIN/.test(late), late);
    delSub_(rows[1].id); ok('GV xóa 1 lượt nộp', subs_(KT_LESSON).rows.length === 1);
    var gset = gamesFor_(sv).rows.filter(function (r) { return r.ten_bo === KT_SET; }).length; ok('Game của bài khóa ẩn với SV', gset === 0);
    var g = gamesFor_(gv).rows.filter(function (r) { return r.ten_bo === KT_SET; }); ok('GV thấy game TEST + đáp án', g.length === 2 && g[0].dap_an_dung === 'Đúng');
    var st = lbStart_(gv, { bo: 'test-kiem-thu', ten: 'TEST SV 1', mssv: 'TEST0001', mode: 'timed', dev: A, title: KT_SET }); ok('Bắt đầu lượt game', st.ok, st.error);
    var q1 = answerKey_(g[0]).qid, q2 = answerKey_(g[1]).qid;
    lbQ_(gv, st.sid, q1); var c1 = checkAnswer_(gv, q1, 0, st.sid, 0); ok('Chấm câu 1 (giờ máy chủ)', c1.right && c1.gain >= 500, 'gain ' + c1.gain);
    var c2 = checkAnswer_(gv, q2, 1, st.sid, 0); ok('Bỏ bước ghi giờ: điểm tối thiểu', c2.gain === 500, 'gain ' + c2.gain);
    var c3 = checkAnswer_(gv, q1, 0, st.sid, 0); ok('Gửi lại câu cũ không cộng', c3.gain === undefined);
    var sv1 = lbSave_(st.sid); lbSave_(st.sid);
    var full = lbTop_('test-kiem-thu', 'timed', true); ok('Bảng đầy đủ cho GV: 1 dòng, có giây từng câu', full.rows.length === 1 && /\(\d+s\)/.test(full.rows[0].tung), full.rows[0] && full.rows[0].tung);
    lbReset_('test-kiem-thu'); ok('Làm mới bảng', lbTop_('test-kiem-thu', 'timed', true).rows.length === 0);
  } catch (e) { R.push('LỖI ' + e.message + ' @ ' + (e.stack || '')); }
  Logger.log('KT_RUN\n' + R.join('\n'));
}
function ktOpenLoad() {
  var P = openPin_('printing/' + KT_LESSON, 15), X = examOpen_(KT_LESSON, 15);
  Logger.log('KT_LOAD ' + JSON.stringify({ pin: P.pin, xpin: X.pin }));
}
function ktCountLoad() {
  var att = attendance_('', 'printing/' + KT_LESSON).rows, sub = subRows_(KT_LESSON);
  var dupA = att.length - Object.keys(att.reduce(function (m, r) { m[r.mssv] = 1; return m; }, {})).length;
  Logger.log('KT_COUNT ' + JSON.stringify({ attendRows: att.length, attendDup: dupA, subRows: sub.length }));
  closePin_('printing/' + KT_LESSON); examClose_(KT_LESSON);
}
function ktCleanup() {
  var pr = PropertiesService.getScriptProperties(), snap0 = JSON.parse(pr.getProperty('KT_SNAP0') || 'null');
  if (!snap0) throw new Error('Không có ảnh chụp trước');
  var ss = SpreadsheetApp.openById(CONTENT_SHEET_ID), gs = SpreadsheetApp.openById(GAMES_SHEET_ID), log = [];
  var del = function (book, tab, test) {
    var sh = book.getSheetByName(tab); if (!sh || sh.getLastRow() < 2) return;
    var v = sh.getDataRange().getValues(), head = v[0].map(function (h) { return String(h).trim().toLowerCase(); }), n = 0;
    for (var r = v.length - 1; r >= 1; r--) {
      var o = {}; head.forEach(function (h, j) { o[h] = String(v[r][j]).replace(/^'/, ''); });
      if (test(o)) { sh.deleteRow(r + 1); n++; }
    }
    log.push(tab + ': xóa ' + n);
  };
  closePin_('printing/' + KT_LESSON); examClose_(KT_LESSON);
  del(ss, 'BAI_HOC', function (o) { return o.ma_bai.trim() === KT_LESSON; });
  del(ss, 'BAI_TAP', function (o) { return cleanTask_(o.ma_bt) === KT_LESSON; });
  del(ss, ROSTER_TAB, function (o) { return /^TEST\d{4}$/.test(o.mssv) && o.lop === 'TEST'; });
  del(ss, ATTEND_TAB, function (o) { return o.ma_bai === KT_LESSON; });
  del(ss, SUBMIT_TAB, function (o) { return cleanTask_(o.ma_bt) === KT_LESSON; });
  del(ss, 'LICH_SU_DIEM', function (o) { return cleanTask_(o.ma_bt) === KT_LESSON; });
  del(gs, 'TRO_CHOI', function (o) { return o.ten_bo === KT_SET; });
  del(gs, LB_TAB, function (o) { return o.ma_bo === 'test-kiem-thu'; });
  // tab do kiểm thử tạo ra (trước đó chưa có) và giờ chỉ còn dòng tiêu đề: xóa tab
  [['ND', ss], ['TC', gs]].forEach(function (x) { x[1].getSheets().forEach(function (sh) {
    if (!snap0[x[0] + ':' + sh.getName()] && sh.getLastRow() <= 1) { log.push('xóa tab mới ' + sh.getName()); x[1].deleteSheet(sh); }
  }); });
  var fid = pr.getProperty('XF:' + KT_LESSON);
  if (fid) { try { DriveApp.getFolderById(fid).setTrashed(true); log.push('thư mục nộp TEST → thùng rác'); } catch (e) {} pr.deleteProperty('XF:' + KT_LESSON); }
  var lr = lbResets_(); if (lr['test-kiem-thu']) { delete lr['test-kiem-thu']; pr.setProperty('LB_RESET', JSON.stringify(lr)); }
  var xp = published_(); if (xp[KT_LESSON]) { delete xp[KT_LESSON]; pr.setProperty('XPUB', JSON.stringify(xp)); }
  if (pr.getProperty('LB_RESET') === '{}' && snap0['PROP:LB_RESET'].h === ktHash_('')) pr.deleteProperty('LB_RESET');
  if (pr.getProperty('XPUB') === '{}' && snap0['PROP:XPUB'].h === ktHash_('')) pr.deleteProperty('XPUB');
  ktClear_();
  var now = ktSnap_(), diff = [];
  Object.keys(snap0).concat(Object.keys(now)).forEach(function (k) {
    if (diff.some(function (d) { return d.k === k; })) return;
    var a = snap0[k], b = now[k];
    if (!a || !b || a.h !== b.h) diff.push({ k: k, truoc: a ? a.rows : null, sau: b ? b.rows : null });
  });
  if (!diff.length) pr.deleteProperty('KT_SNAP0');
  Logger.log('KT_CLEAN ' + JSON.stringify({ log: log, giongHetTruocKiemThu: !diff.length, khac: diff }));
}
