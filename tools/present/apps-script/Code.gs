/**
 * HUONG ACADEMY – "Người gác cổng" cho việc tự cập nhật trình chiếu.
 * Chạy trong tài khoản Google của cô Hương (Web app: Execute as Me, Anyone).
 * Chỉ trả lời khi người gọi đưa được "giấy chứng nhận" OIDC do GitHub ký cho đúng repo
 * huong-academy (nhánh main). Không ai khác đọc được PPT hay mã giảng viên.
 *
 *  op=list  -> danh sách file PPT trong thư mục riêng tư + md5 + mã giảng viên
 *  op=chunk -> một đoạn (≤ 8 MB) của một file PPT, dạng base64
 *  GET ?op=upload&key=SETUP_KEY&folder=..&name=..&size=.. -> link tải lên (chỉ dùng khi cài đặt)
 */
var FOLDER_ID = '__FOLDER_ID__';        // thư mục "HUONG ACADEMY – PPT TRÌNH CHIẾU (riêng tư)"
var TEACHER_CODE = '__TEACHER_CODE__';  // mã giảng viên (khóa mã hóa slide) – PHẢI TRÙNG mã trong Cổng nội dung (Góc giảng viên)
var SETUP_KEY = '__SETUP_KEY__';        // chỉ dùng để tải PPT lớn lên lúc cài đặt
var REPO = 'huongtrankmms-lgtm/huong-academy';
var REPO_ID = '1480483156';
var AUDIENCE = 'huong-academy-present';
var ISSUER = 'https://token.actions.githubusercontent.com';

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    verifyGithub_(req.jwt);
    if (req.op === 'list') return json_({ pass: TEACHER_CODE, files: listPpt_() });
    if (req.op === 'chunk') return json_({ data: chunk_(req.id, req.start, req.end) });
    return json_({ error: 'op?' });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

function doGet(e) {
  try {
    var p = e.parameter || {};
    if (p.op === 'upload' && SETUP_KEY.length >= 20 && p.key === SETUP_KEY) return json_({ url: uploadSession_(p.folder, p.name, Number(p.size)) });
    if (p.op === 'ping') return json_({ ok: true });
    return json_({ error: 'not allowed' });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

/* ---------- Drive ---------- */
function listPpt_() {
  var out = [], subs = DriveApp.getFolderById(FOLDER_ID).getFolders();
  while (subs.hasNext()) {
    var sub = subs.next(), token = null;
    do {
      var url = 'https://www.googleapis.com/drive/v3/files?pageSize=200&fields=nextPageToken,files(id,name,md5Checksum,modifiedTime,size)' +
        '&q=' + encodeURIComponent("'" + sub.getId() + "' in parents and trashed=false and mimeType!='application/vnd.google-apps.folder'") +
        (token ? '&pageToken=' + token : '');
      var r = JSON.parse(api_(url).getContentText());
      (r.files || []).forEach(function (f) {
        if (f.md5Checksum) out.push({ id: f.id, name: f.name, folder: sub.getName(), md5: f.md5Checksum, modified: f.modifiedTime, size: f.size });
      });
      token = r.nextPageToken;
    } while (token);
  }
  return out;
}

function chunk_(id, start, end) {
  // chỉ cho đọc file nằm trong thư mục riêng tư
  var f = DriveApp.getFileById(id), ok = false, ps = f.getParents();
  while (ps.hasNext()) { var p = ps.next(), pp = p.getParents(); if (pp.hasNext() && pp.next().getId() === FOLDER_ID) ok = true; }
  if (!ok) throw new Error('file not in folder');
  var r = api_('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media', { headers: { Range: 'bytes=' + start + '-' + end } });
  return Utilities.base64Encode(r.getBlob().getBytes());
}

function uploadSession_(folderName, name, size) {
  var subs = DriveApp.getFolderById(FOLDER_ID).getFoldersByName(folderName);
  if (!subs.hasNext()) throw new Error('no folder ' + folderName);
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Length': String(size),
      'X-Upload-Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
    payload: JSON.stringify({ name: name, parents: [subs.next().getId()] })
  });
  if (r.getResponseCode() !== 200) throw new Error('upload ' + r.getResponseCode() + ' ' + r.getContentText());
  return r.getHeaders().Location || r.getHeaders().location;
}

function api_(url, opt) {
  opt = opt || {};
  opt.headers = opt.headers || {};
  opt.headers.Authorization = 'Bearer ' + ScriptApp.getOAuthToken();
  opt.muteHttpExceptions = true;
  var r = UrlFetchApp.fetch(url, opt);
  if (r.getResponseCode() >= 300) throw new Error('Drive ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200));
  return r;
}

/* ---------- Kiểm tra "giấy chứng nhận" của GitHub (JWT RS256) ---------- */
function verifyGithub_(jwt) {
  if (!jwt) throw new Error('no token');
  var parts = String(jwt).split('.');
  if (parts.length !== 3) throw new Error('bad token');
  var head = JSON.parse(b64str_(parts[0])), body = JSON.parse(b64str_(parts[1]));
  var now = Date.now() / 1000;
  if (head.alg !== 'RS256') throw new Error('alg');
  if (body.iss !== ISSUER) throw new Error('iss');
  if (body.aud !== AUDIENCE) throw new Error('aud');
  if (body.repository !== REPO || String(body.repository_id) !== REPO_ID) throw new Error('repo');
  if (body.ref !== 'refs/heads/main') throw new Error('ref');
  if (!(body.exp > now - 30) || !(body.nbf === undefined || body.nbf < now + 60)) throw new Error('expired');
  var key = jwk_(head.kid);
  if (!rsaVerify_(parts[0] + '.' + parts[1], b64bytes_(parts[2]), key)) throw new Error('signature');
  return body;
}

function jwk_(kid) {
  var cache = CacheService.getScriptCache(), raw = cache.get('jwks');
  var find = function (txt) { return (JSON.parse(txt).keys || []).filter(function (k) { return k.kid === kid; })[0]; };
  var k = raw && find(raw);
  if (!k) {
    raw = UrlFetchApp.fetch(ISSUER + '/.well-known/jwks').getContentText();
    cache.put('jwks', raw, 21600);
    k = find(raw);
  }
  if (!k) throw new Error('unknown key');
  return k;
}

function rsaVerify_(signingInput, sig, jwk) {
  var n = big_(b64bytes_(jwk.n)), e = big_(b64bytes_(jwk.e));
  var klen = Math.ceil(n.toString(16).length / 2);
  var em = modpow_(big_(sig), e, n).toString(16);
  while (em.length < klen * 2) em = '0' + em;
  var digest = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, signingInput, Utilities.Charset.UTF_8));
  var tail = '003031300d060960864801650304020105000420' + digest;
  var pad = '';
  for (var i = 0; i < klen - 2 - tail.length / 2; i++) pad += 'ff';
  return em === '0001' + pad + tail;
}

function modpow_(b, e, m) {
  var r = BigInt(1);
  b = b % m;
  while (e > BigInt(0)) {
    if (e & BigInt(1)) r = (r * b) % m;
    e = e >> BigInt(1);
    b = (b * b) % m;
  }
  return r;
}

function b64fix_(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return s; }
function b64bytes_(s) { return Utilities.base64Decode(b64fix_(s)); }
function b64str_(s) { return Utilities.newBlob(b64bytes_(s)).getDataAsString('UTF-8'); }
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function big_(bytes) { var h = hex_(bytes); return BigInt('0x' + (h || '0')); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Bấm ▶ Chạy hàm này một lần trong trình soạn thảo để cấp quyền và kiểm tra. */
function kiemTra() {
  Logger.log(JSON.stringify(listPpt_().map(function (f) { return f.folder + ' / ' + f.name; }), null, 1));
}
