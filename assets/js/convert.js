/* =========================================================
   HUONG ACADEMY – Chuyển câu hỏi sang trò chơi (games/chuyen-doi.html)
   Nhận: • file mẫu bảng tính của Kahoot (Question, Answer 1–4, Time limit, Correct answer)
         • file CSV mẫu của Blooket (Question Text, Answer 1–4, Time Limit, Correct Answer)
         • chữ dán từ Word/PDF:  Câu 1: … / A. … B. … C. … D. … / Đáp án: B
         • dòng đã đúng mẫu Sheet TRO_CHOI
   Trả ra: các dòng đúng mẫu tab TRO_CHOI để dán vào Google Sheet.
   Mọi thứ xử lý ngay trên máy, không gửi đi đâu.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, G = window.HA_GAMES, $ = H.$, esc = H.esc;
  var COLS = ["ten_bo", "ma_mon", "loai", "cau_hoi", "dap_an_a", "dap_an_b", "dap_an_c", "dap_an_d", "dap_an_dung", "giay", "giai_thich", "hinh", "hien"];
  var src = $("#src"), out = $("#out"), result = [];

  /* ---------- đọc bảng (dán từ Excel/Sheets = tab; file CSV = dấu phẩy) ---------- */
  function table(text) {
    text = String(text || "").replace(/^\ufeff/, "");
    if (/\t/.test(text)) return G_parseTSV(text);
    return window.HA_SHEET._parseCSV(text);
  }
  function G_parseTSV(text) {
    // ô có xuống dòng được Excel/Sheets bọc trong "…"
    var rows = [], row = [], cell = "", q = false, i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"' && cell === "") q = true;
      else if (ch === "\t") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function low(s) { return String(s || "").trim().toLowerCase(); }

  function isTFpair(a, b) {
    var x = G.slugify(a), y = G.slugify(b);
    return (/^(true|dung|d)$/.test(x) && /^(false|sai|s)$/.test(y)) || (/^(false|sai)$/.test(x) && /^(true|dung)$/.test(y));
  }
  function makeRow(base, q, opts, correctIdx, time, explain, image) {
    opts = opts.map(function (o) { return String(o || "").trim(); });
    while (opts.length && !opts[opts.length - 1]) opts.pop();
    var r = { cau_hoi: String(q || "").trim(), giay: time ? String(time) : base.giay, giai_thich: explain || "", hinh: image || "" };
    if (opts.length === 2 && isTFpair(opts[0], opts[1]) && correctIdx >= 0) {
      var right = G.slugify(opts[correctIdx]);
      r.loai = "Đúng/Sai"; r.dap_an_dung = /^(true|dung|d)$/.test(right) ? "Đúng" : "Sai";
    } else {
      r.loai = "4 đáp án";
      r.dap_an_a = opts[0] || ""; r.dap_an_b = opts[1] || ""; r.dap_an_c = opts[2] || ""; r.dap_an_d = opts[3] || "";
      r.dap_an_dung = correctIdx >= 0 ? "ABCD"[correctIdx] : "";
      if (opts.length > 4) r._note = "Có hơn 4 đáp án, chỉ giữ 4 đáp án đầu";
    }
    return r;
  }

  /* ---------- 1. bảng Kahoot / Blooket / mẫu TRO_CHOI ---------- */
  function fromTable(rows, base) {
    var hi = -1, head;
    for (var i = 0; i < Math.min(rows.length, 15); i++) {
      var h = rows[i].map(low);
      if (h.indexOf("cau_hoi") >= 0 || (h.some(function (c) { return /question/.test(c) && !/#|number/.test(c); }) && h.some(function (c) { return /answer\s*1/.test(c); }))) { hi = i; head = h; break; }
    }
    if (hi < 0) return null;
    var out = [];
    if (head.indexOf("cau_hoi") >= 0) { // đã đúng mẫu Sheet
      rows.slice(hi + 1).forEach(function (r) {
        var o = {}; head.forEach(function (k, j) { o[k] = String(r[j] || "").trim(); });
        if (o.cau_hoi) out.push(o);
      });
      return out;
    }
    var qc = head.findIndex(function (c) { return /question/.test(c) && !/#|number/.test(c); });
    var ac = [1, 2, 3, 4].map(function (n) { return head.findIndex(function (c) { return new RegExp("answer\\s*" + n + "\\b").test(c); }); });
    var tc = head.findIndex(function (c) { return /time/.test(c); });
    var cc = head.findIndex(function (c) { return /correct/.test(c); });
    var ic = head.findIndex(function (c) { return /image|hình|link ảnh/.test(c); });
    rows.slice(hi + 1).forEach(function (r) {
      var q = r[qc];
      if (!q || !String(q).trim()) return;
      var opts = ac.map(function (j) { return j >= 0 ? r[j] : ""; });
      var cv = String(r[cc] || "").trim(), ci = -1, m = /\d/.exec(cv);
      if (m) ci = Number(m[0]) - 1;
      else if (cv) ci = opts.map(G.slugify).indexOf(G.slugify(cv));
      var row = makeRow(base, q, opts, ci, parseInt(r[tc], 10) || 0, "", ic >= 0 ? r[ic] : "");
      if (/[,;]/.test(cv)) row._note = "Bộ gốc có nhiều đáp án đúng, web chỉ giữ đáp án " + "ABCD"[ci];
      out.push(row);
    });
    return out;
  }

  /* ---------- 2. chữ dán từ Word/PDF ---------- */
  function fromText(text, base) {
    var out = [], cur = null;
    var reQ = /^\s*(?:câu|cau|question|q)\s*\d+\s*[:.)\-–]?\s*(.*)$/i, reQnum = /^\s*\d+\s*[.)]\s+(.+)$/;
    var reOpt = /^\s*([A-Da-d])\s*[.)\]:\-–]\s*(.+)$/, reAns = /^\s*(?:đáp án(?: đúng)?|dap an(?: dung)?|đa|answer|key)\s*[:\-–]?\s*(.+)$/i;
    var reExp = /^\s*(?:giải thích|giai thich|explanation|vì|gợi ý)\s*[:\-–]\s*(.+)$/i;
    function push() {
      if (!cur || !cur.q) return;
      var ci = cur.ans;
      if (ci == null && cur.opts.length) ci = cur.marked;
      var row;
      if (!cur.opts.length && cur.tf) { row = { loai: "Đúng/Sai", cau_hoi: cur.q, dap_an_dung: cur.tf, giay: base.giay, giai_thich: cur.exp || "", hinh: "" }; }
      else row = makeRow(base, cur.q, cur.opts, ci == null ? -1 : ci, 0, cur.exp);
      out.push(row);
    }
    String(text || "").split(/\r?\n/).forEach(function (line) {
      var t = line.trim(), m;
      if (!t) return;
      if ((m = reAns.exec(t)) && cur) {
        var v = m[1].trim(), s = G.slugify(v);
        if (/^[a-d]\b/i.test(v)) cur.ans = "abcd".indexOf(v[0].toLowerCase());
        else if (/^(dung|true|d)$/.test(s)) { cur.tf = "Đúng"; cur.ans = cur.opts.map(G.slugify).indexOf("dung"); if (cur.ans < 0) cur.ans = cur.opts.map(G.slugify).indexOf("true"); }
        else if (/^(sai|false|s)$/.test(s)) { cur.tf = "Sai"; cur.ans = cur.opts.map(G.slugify).indexOf("sai"); if (cur.ans < 0) cur.ans = cur.opts.map(G.slugify).indexOf("false"); }
        else { var k = cur.opts.map(G.slugify).indexOf(s); if (k >= 0) cur.ans = k; }
        if (cur.ans < 0) cur.ans = null;
        return;
      }
      if ((m = reExp.exec(t)) && cur) { cur.exp = m[1].trim(); return; }
      if ((m = reOpt.exec(t)) && cur) {
        var txt = m[2].trim(), mark = /^\*|\*$|\(\s*(đúng|dung|x)\s*\)$|✓$|✔$/i.test(txt);
        txt = txt.replace(/^\*\s*|\s*\*$|\s*\(\s*(đúng|dung|x)\s*\)$|\s*[✓✔]$/gi, "").trim();
        if (mark) cur.marked = cur.opts.length;
        cur.opts.push(txt);
        return;
      }
      if ((m = reQ.exec(t)) || (m = reQnum.exec(t))) { push(); cur = { q: m[1].trim(), opts: [], ans: null, marked: null }; return; }
      if (cur && !cur.opts.length) cur.q += (cur.q ? " " : "") + t; // câu hỏi dài nhiều dòng
    });
    push();
    return out;
  }

  /* ---------- kiểm tra từng dòng ---------- */
  function check(r) {
    var q = G.rowToQuestion(r);
    if (q) return "";
    if (!r.cau_hoi) return "Thiếu câu hỏi";
    if (!r.dap_an_dung) return "Chưa có đáp án đúng";
    return "Thiếu đáp án hoặc đáp án đúng không khớp";
  }

  function convert() {
    var text = src.value, base = { ten_bo: $("#set-name").value.trim() || "Bộ câu hỏi mới", ma_mon: $("#set-course").value, giay: String(parseInt($("#set-time").value, 10) || 20) };
    if (!text.trim()) { H.toast("Hãy dán câu hỏi hoặc chọn file trước.", "error"); return; }
    var rows = fromTable(table(text), base);
    var kind = rows ? "bảng tính (Kahoot/Blooket/Sheet)" : "chữ dán từ Word/PDF";
    if (!rows) rows = fromText(text, base);
    result = rows.map(function (r) {
      var o = {}; COLS.forEach(function (k) { o[k] = r[k] != null ? String(r[k]) : ""; });
      if (!r.ten_bo) o.ten_bo = base.ten_bo;
      if (!r.ma_mon) o.ma_mon = base.ma_mon;
      if (!o.giay) o.giay = base.giay;
      o._err = check(o); o._note = r._note || "";
      return o;
    });
    renderResult(kind);
  }

  function renderResult(kind) {
    var ok = result.filter(function (r) { return !r._err; }).length;
    if (!result.length) {
      out.innerHTML = '<div class="state error"><h3>Chưa nhận ra câu hỏi nào</h3><p>Kiểm tra lại: mỗi câu bắt đầu bằng "Câu 1:", các đáp án bắt đầu bằng "A." "B." …, và có dòng "Đáp án: B". Hoặc dán nguyên bảng tính có dòng tiêu đề Question, Answer 1…</p></div>';
      return;
    }
    out.innerHTML =
      '<div class="callout"><b>Nhận dạng: ' + esc(kind) + ".</b> Đọc được " + result.length + " câu, " + ok + " câu dùng được" + (ok < result.length ? ", " + (result.length - ok) + " câu cần sửa (dòng đỏ)" : "") + ".</div>" +
      '<div class="btn-row" style="margin:16px 0">' +
        '<button class="btn btn-gold" type="button" id="play"' + (ok ? "" : " disabled") + ">▶ Chơi thử ngay</button>" +
        '<button class="btn btn-lime" type="button" id="save"' + (ok ? "" : " disabled") + ">💾 LƯU LÊN WEB</button>" +
        '<button class="btn btn-ghost" type="button" id="dl">Tải file CSV</button></div>' +
      '<div class="table-wrap"><table><thead><tr><th>#</th><th>Loại</th><th>Câu hỏi</th><th>Đáp án</th><th>Đúng</th><th>Ghi chú</th></tr></thead><tbody>' +
      result.map(function (r, i) {
        var opts = r.loai === "Đúng/Sai" ? "Đúng / Sai" : ["a", "b", "c", "d"].map(function (k) { return r["dap_an_" + k]; }).filter(Boolean).map(function (o, j) { return "ABCD"[j] + ". " + esc(o); }).join("<br>");
        return '<tr class="' + (r._err ? "bad" : "") + '"><td>' + (i + 1) + "</td><td>" + esc(r.loai) + "</td><td>" + esc(r.cau_hoi) + "</td><td>" + opts + '</td><td class="ok">' + esc(r.dap_an_dung) + "</td><td>" + esc(r._err || r._note) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    $("#play").addEventListener("click", function () {
      var d = G.fromRows(result.filter(function (r) { return !r._err; }));
      var set = d.sets[0]; if (!set) return;
      set.id = "__thu";
      try { sessionStorage.setItem("ha.trialSet", JSON.stringify(set)); } catch (e) {}
      window.open("play.html?bo=__thu", "_blank");
    });
    $("#save").addEventListener("click", saveRows);
    $("#dl").addEventListener("click", download);
  }

  function cellTSV(v) { v = String(v || ""); return /[\t\n\r"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function cellCSV(v) { v = String(v || ""); return /[,\n\r"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function copyRows() {
    var text = result.map(function (r) { return COLS.map(function (k) { return cellTSV(r[k]); }).join("\t"); }).join("\n");
    var done = function () { H.toast("Đã sao chép " + result.length + " dòng. Mở Google Sheet, bấm vào ô cột A của dòng trống đầu tiên rồi dán (Cmd+V hoặc Ctrl+V).", "success"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    function fallback() {
      var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); done(); } catch (e) { H.toast("Không sao chép được, hãy dùng nút Tải file CSV.", "error"); }
      t.remove();
    }
  }
  // Lưu thẳng lên web (không mở Google Sheet): mỗi câu thành 1 dòng tab TRO_CHOI qua Cổng nội dung
  function saveRows() {
    var btn = $("#save"), rows = result.filter(function (r) { return !r._err; }).map(function (r) { var o = {}; COLS.forEach(function (k) { o[k] = r[k] || ""; }); return o; });
    var name = String($("#set-name").value || "").trim();
    if (!name) { H.toast("Cô gõ tên bộ trò chơi trước nhé.", "err"); $("#set-name").focus(); return; }
    if (!rows.length) return;
    btn.disabled = true; btn.textContent = "ĐANG KIỂM TRA…";
    // file chỉ có 1 bộ: lưu theo tên cô gõ. Nhiều bộ (mỗi dòng 1 tên): giữ tên từng dòng, kiểm tra từng tên.
    var names = {}; rows.forEach(function (r) { if (r.ten_bo) names[r.ten_bo] = 1; });
    if (Object.keys(names).length <= 1) { rows.forEach(function (r) { r.ten_bo = name; }); names = {}; names[name] = 1; }
    G.setNames().then(function (have) {
      Object.keys(names).forEach(function (n) { if (have[G.slugify(n)]) throw new Error("Tên bộ \"" + n + "\" đã có. Cô đặt tên khác nhé."); });
      return G.addRows(rows, function (i, n) { btn.textContent = "ĐANG LƯU " + i + "/" + n + "…"; });
    }).then(function (n) {
      btn.textContent = "✓ ĐÃ LƯU " + n + " CÂU";
      H.toast("Đã lưu bộ " + name + ". Bộ mới đang KHÓA, cô bấm MỞ CHO SV khi chơi.", "success");
      setTimeout(function () { location.href = "index.html#mon-" + encodeURIComponent(rows[0].ma_mon || ""); }, 1500);
    }).catch(function (e) {
      H.toast("Chưa lưu được: " + (e && e.message || "mạng chậm"), "err");
      btn.disabled = false; btn.textContent = "💾 LƯU LÊN WEB";
    });
  }
  function download() {
    var csv = "﻿" + [COLS.join(",")].concat(result.map(function (r) { return COLS.map(function (k) { return cellCSV(r[k]); }).join(","); })).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = G.slugify($("#set-name").value || "bo-cau-hoi") + ".csv";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- file ---------- */
  $("#file").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) { H.toast("File Excel: hãy mở file, chọn hết (Cmd+A / Ctrl+A), sao chép rồi dán vào ô bên dưới.", "error"); e.target.value = ""; return; }
    var rd = new FileReader();
    rd.onload = function () {
      src.value = String(rd.result || "");
      // file bản sao (cột ten_bo, 1 bộ): lấy đúng tên bộ trong file
      var rows = fromTable(table(src.value), {}), names = {};
      if (Array.isArray(rows)) rows.forEach(function (r) { if (r.ten_bo) names[r.ten_bo] = 1; });
      var one = Object.keys(names);
      if (one.length === 1) $("#set-name").value = one[0];
      else if (!$("#set-name").value) $("#set-name").value = f.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " ");
      convert();
    };
    rd.readAsText(f, "utf-8");
  });
  $("#convert").addEventListener("click", convert);

  // danh sách môn + link Sheet
  H.getCourses().then(function (list) {
    var want = H.param("mon") || "";
    $("#set-course").innerHTML = list.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === want ? " selected" : "") + ">" + esc(c.title) + "</option>"; }).join("") + '<option value="chung">Chung (không thuộc môn nào)</option>';
  }).catch(function () { $("#set-course").innerHTML = '<option value="chung">Chung</option>'; });
  var sid = (H.config.gamesSheetId || "").trim(), link = $("#sheet-link");
  if (sid && link) link.href = "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(sid) + "/edit";
  else if (link) link.parentNode.style.display = "none";
})();
