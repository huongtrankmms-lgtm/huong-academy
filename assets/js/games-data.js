/* =========================================================
   HUONG ACADEMY – Dữ liệu trò chơi + tiện ích chung cho Games
   - Câu hỏi đọc từ Google Sheet "HUONG ACADEMY – Trò chơi"
     (tab TRO_CHOI, mỗi dòng một câu). Mã file: config.gamesSheetId.
   - Không đọc được Sheet → dùng content/games.json.
   - Chỉ 2 kiểu câu: 4 đáp án (chọn 1) và Đúng/Sai (TDD v3).
   - Âm thanh đúng/sai, tích tắc: Web Audio, không cần file.
   ========================================================= */
(function () {
  "use strict";
  var CFG = window.HA_CONFIG || {};
  var SHEET_ID = (CFG.gamesSheetId || "").trim();
  var TAB = "TRO_CHOI";
  var CACHE_KEY = "ha.gamesCache", CACHE_MS = 60 * 1000;

  function slugify(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "bo";
  }
  function norm(s) { return slugify(s).replace(/-/g, ""); }
  function isTF(loai) { var n = norm(loai); return /dungsai|truefalse|ds|tf/.test(n) && !/4/.test(n); }
  function tfValue(v) {
    var n = norm(v);
    if (/^(dung|d|true|t|yes|co|1)$/.test(n)) return 0;
    if (/^(sai|s|false|f|no|khong|0|2)$/.test(n)) return 1;
    return -1;
  }
  function letterIndex(v, count) {
    var s = String(v || "").trim(), m;
    if (!s) return -1;
    if ((m = /^[A-Da-d]\b/.exec(s))) return "abcd".indexOf(m[0].toLowerCase());
    if ((m = /^([1-4])\b/.exec(s))) return Number(m[1]) - 1;
    return -1;
  }

  /* Một dòng (đã đổi tiêu đề sang chữ thường) → câu hỏi chuẩn, hoặc null nếu thiếu */
  function rowToQuestion(r) {
    var q = (r.cau_hoi || "").trim();
    if (!q) return null;
    var time = parseInt(r.giay, 10);
    var base = { q: q, time: time >= 5 && time <= 240 ? time : 0, explain: (r.giai_thich || "").trim(), image: (r.hinh || "").trim() };
    // Sinh viên: cổng không gửi đáp án; chọn xong mới hỏi máy chủ (check) bằng mã câu qid
    if (r.qid && r.dap_an_dung == null) {
      base.qid = String(r.qid); base.correct = -1;
      if (r.kieu === "tf") { base.type = "tf"; base.options = ["Đúng", "Sai"]; return base; }
      var o2 = [r.dap_an_a, r.dap_an_b, r.dap_an_c, r.dap_an_d].map(function (x) { return String(x || "").trim(); });
      while (o2.length && !o2[o2.length - 1]) o2.pop();
      if (o2.length < 2) return null;
      base.type = "mcq"; base.options = o2; return base;
    }
    var opts = [r.dap_an_a, r.dap_an_b, r.dap_an_c, r.dap_an_d].map(function (x) { return String(x || "").trim(); });
    var filled = opts.filter(Boolean).length;
    var tf = isTF(r.loai) || (filled === 0 && tfValue(r.dap_an_dung) >= 0);
    if (tf) {
      var v = tfValue(r.dap_an_dung);
      if (v < 0) return null;
      base.type = "tf"; base.options = ["Đúng", "Sai"]; base.correct = v;
      return base;
    }
    // giữ vị trí A–D như giảng viên soạn, bỏ ô trống ở cuối
    while (opts.length && !opts[opts.length - 1]) opts.pop();
    if (opts.length < 2 || opts.some(function (o) { return !o; })) return null;
    var c = letterIndex(r.dap_an_dung, opts.length);
    if (c < 0 || c >= opts.length) {
      // cho phép ghi nguyên văn đáp án đúng
      var want = norm(r.dap_an_dung);
      c = opts.map(norm).indexOf(want);
    }
    if (c < 0) return null;
    base.type = "mcq"; base.options = opts; base.correct = c;
    return base;
  }

  function fromRows(rows) {
    var sets = [], byId = {};
    rows.forEach(function (r) {
      var title = (r.ten_bo || "").trim();
      if (!title) return;
      var id = slugify(title), q = rowToQuestion(r);
      if (!byId[id]) { byId[id] = { id: id, title: title, course: slugify(r.ma_mon || "chung"), questions: [], skipped: 0 }; sets.push(byId[id]); }
      if (q) byId[id].questions.push(q); else byId[id].skipped++;
    });
    return { sets: sets.filter(function (s) { return s.questions.length; }) };
  }

  // open: mã các bộ đang mở (chỉ máy giảng viên nhận); locked: bộ chưa mở (sinh viên chỉ thấy tên + số câu)
  function withMeta(d, m) {
    m = m || {};
    if (m.open) { var o = {}; m.open.forEach(function (k) { o[k] = 1; }); d.sets.forEach(function (st) { st.open = !!o[st.id]; }); }
    d.locked = (m.locked || []).map(function (x) { return { id: x.id, title: x.title, course: slugify(x.ma_mon || "chung"), n: x.n, locked: true }; });
    return d;
  }
  // Giảng viên bấm MỞ / KHÓA một bộ
  function setOpen(id, on) {
    return window.HA_SHEET.fetchGate("setgame", "&bo=" + encodeURIComponent(id) + "&on=" + (on ? 1 : 0), 0, { timeout: 30000 }).then(function (d) {
      try { sessionStorage.removeItem(CACHE_KEY); } catch (e) {} promise = null; return d;
    });
  }
  function fetchSheet() {
    var url = "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(SHEET_ID) +
      "/gviz/tq?tqx=out:csv&headers=1&sheet=" + encodeURIComponent(TAB) + "&_=" + Math.floor(Date.now() / CACHE_MS);
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("sheet " + r.status); return r.text(); })
      .then(function (t) {
        if (/^\s*</.test(t)) throw new Error("sheet not public");
        var rows = window.HA_SHEET._parseCSV(t);
        if (!rows.length) return [];
        var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
        return rows.slice(1).map(function (r) {
          var o = {}; head.forEach(function (h, i) { if (h) o[h] = String(r[i] == null ? "" : r[i]).trim(); }); return o;
        }).filter(function (o) { return !/^(không|khong|ẩn|an|no|0|false)$/i.test(o.hien || ""); });
      })
      .finally(function () { clearTimeout(timer); });
  }

  var promise = null;
  function load() {
    if (promise) return promise;
    var fallback = function () {
      return window.HA.loadJSON("content/games.json").then(function (d) { return { sets: d.sets || [], source: "file" }; });
    };
    var GATE = window.HA_SHEET && window.HA_SHEET.gate;
    if ((!SHEET_ID && !GATE) || !window.HA_SHEET) { promise = fallback(); return promise; }
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (c && c.id === (GATE ? window.HA_SHEET.cacheId() : SHEET_ID) && Date.now() - c.at < CACHE_MS) { teacherFlag = !!c.t; promise = Promise.resolve(withMeta(fromRows(c.rows), c.meta)); return promise; }
    } catch (e) {}
    // Có Cổng nội dung: chỉ nhận câu hỏi của bài đã mở (máy chủ lọc), Sheet trò chơi để riêng tư.
    var idAtStart = GATE ? window.HA_SHEET.cacheId() : SHEET_ID;
    var meta = {};
    var getRows = GATE ? window.HA_SHEET.fetchGate("games").then(function (d) {
      teacherFlag = !d.check && (!!(d.rows || []).length || Array.isArray(d.open));
      meta = { open: d.open || null, locked: d.locked || [] };
      return d.rows || [];
    }) : fetchSheet();
    promise = getRows.then(function (rows) {
      var d = withMeta(fromRows(rows), meta);
      // Có cổng: bộ chưa mở thì thôi (KHÔNG lấy bộ mẫu content/games.json, kẻo sinh viên chơi được bộ chưa mở)
      if (!d.sets.length && !GATE) throw new Error("no games");
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ id: idAtStart, at: Date.now(), rows: rows, t: teacherFlag, meta: meta })); } catch (e) {}
      d.source = "sheet";
      return d;
    }).catch(function (e) {
      if (GATE) throw e; // cổng lỗi mạng: báo lỗi, không dùng bộ mẫu
      if (window.console) console.warn("[HUONG ACADEMY] Không đọc được Sheet trò chơi, dùng content/games.json.", e && e.message);
      return fallback();
    });
    promise.catch(function () { promise = null; });
    return promise;
  }
  function find(id) {
    if (id === "__thu") { // bộ chơi thử từ trang Chuyển đổi
      try { var d = JSON.parse(sessionStorage.getItem("ha.trialSet") || "null"); if (d) return Promise.resolve(d); } catch (e) {}
    }
    return load().then(function (d) { return d.sets.filter(function (s) { return s.id === id; })[0] || null; });
  }

  /* ---------- âm thanh trò chơi ---------- */
  var Sfx = (function () {
    var ctx = null, on = window.HA ? window.HA.store.get("sfx", "1") !== "0" : true;
    function unlock() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function tone(freq, start, dur, type, vol, slideTo) {
      if (!on || !unlock()) return;
      var t = ctx.currentTime + (start || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
    }
    return {
      unlock: unlock,
      isOn: function () { return on; },
      set: function (v) { on = !!v; if (window.HA) window.HA.store.set("sfx", on ? "1" : "0"); },
      right: function () { tone(660, 0, 0.14, "triangle", 0.25); tone(880, 0.1, 0.14, "triangle", 0.25); tone(1320, 0.2, 0.28, "triangle", 0.22); },
      wrong: function () { tone(220, 0, 0.35, "sawtooth", 0.12, 140); tone(165, 0.12, 0.4, "square", 0.06, 110); },
      tick: function () { tone(1200, 0, 0.05, "square", 0.05); },
      tock: function () { tone(800, 0, 0.05, "square", 0.04); },
      // đồng hồ game: "tích" mỗi giây; 5 giây cuối kêu cao, to và dồn dập hơn
      clock: function () { tone(950, 0, 0.06, "square", 0.06); },
      urgent: function () { tone(1500, 0, 0.07, "square", 0.09); tone(1500, 0.25, 0.07, "square", 0.07); },
      start: function () { tone(523, 0, 0.12, "triangle", 0.2); tone(659, 0.12, 0.12, "triangle", 0.2); tone(784, 0.24, 0.12, "triangle", 0.2); tone(1047, 0.36, 0.35, "triangle", 0.22); },
      win: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i * 0.12, 0.22, "triangle", 0.22); }); },
      // kèn mừng chiến thắng (3 sao: dài và rộn ràng hơn)
      fanfare: function (big) {
        var seq = big ? [[523, 0], [523, 0.14], [523, 0.28], [698, 0.42], [880, 0.7], [784, 0.98], [880, 1.12], [1047, 1.3]] : [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.46]];
        seq.forEach(function (n, i) { var last = i === seq.length - 1; tone(n[0], n[1], last ? 0.7 : 0.16, "triangle", 0.24); tone(n[0] / 2, n[1], last ? 0.7 : 0.16, "square", 0.05); });
        if (big) [1568, 2093, 2637].forEach(function (f, i) { tone(f, 1.5 + i * 0.09, 0.12, "sine", 0.08); });
      },
      quack: function () { tone(520, 0, 0.12, "sawtooth", 0.08, 380); tone(500, 0.13, 0.14, "sawtooth", 0.08, 340); }
    };
  })();

  /* ---------- danh sách tên (vòng quay, đua vịt): chỉ lưu trên máy này ---------- */
  // Nhiều lớp: mỗi lớp một danh sách (lưu trên máy, khóa ha.classes). Danh sách cũ (ha.names) thành "Lớp 1".
  function classes() {
    var st = null;
    try { st = JSON.parse(window.HA.store.get("classes", "") || "null"); } catch (e) {}
    if (!st || !st.lists) {
      st = { cur: "Lớp 1", lists: { "Lớp 1": window.HA.store.get("names", "") } };
    }
    if (!(st.cur in st.lists)) st.cur = Object.keys(st.lists)[0] || "Lớp 1";
    if (!(st.cur in st.lists)) st.lists[st.cur] = "";
    return st;
  }
  function saveClasses(st) { window.HA.store.set("classes", JSON.stringify(st)); }
  /* Tên trên vòng quay/vịt: ĐỦ HỌ TÊN (lớp có nhiều bạn trùng tên), kèm 4 số cuối MSSV nếu danh sách có MSSV.
     Chữ tự thu nhỏ / xuống dòng cho vừa ô. */
  function fullLabels(list) {
    return list.map(function (n) {
      var m = /^(.*?)\s·\s(\S+)$/.exec(String(n));
      return m ? m[1] + " · " + m[2].slice(-4) : String(n);
    });
  }
  // tách "Họ tên · MSSV" để popup hiện to họ tên và đủ MSSV
  function splitName(n) { var m = /^(.*?)\s·\s(\S+)$/.exec(String(n)); return m ? { ten: m[1], mssv: m[2] } : { ten: String(n), mssv: "" }; }
  function shortLabels(list) {
    var words = list.map(function (n) { return String(n).replace(/\s*\(\d+\)$/, "").split(/\s+/); });
    var pick = function (w, k) { return w.slice(-k).join(" "); };
    var out = words.map(function (w) { return pick(w, 1); });
    for (var k = 2; k <= 4; k++) {
      var count = {};
      out.forEach(function (x) { count[x] = (count[x] || 0) + 1; });
      var changed = false;
      out = out.map(function (x, i) { if (count[x] > 1 && words[i].length >= k) { changed = true; return pick(words[i], k); } return x; });
      if (!changed) break;
    }
    var seen = {};
    return out.map(function (x, i) { var m = /\((\d+)\)$/.exec(list[i]); seen[x] = (seen[x] || 0) + 1; return m ? x + " (" + m[1] + ")" : x; });
  }
  var Names = {
    get: function () { return classes().lists[classes().cur] || ""; },
    set: function (t) { var st = classes(); st.lists[st.cur] = t; saveClasses(st); },
    labels: fullLabels, shortLabels: shortLabels, split: splitName,
    /* Ô chọn lớp phía trên ô danh sách: đổi lớp, thêm lớp, đổi tên, xóa */
    mountPicker: function (ta, onChange) {
      var wrap = document.createElement("div");
      wrap.className = "class-pick";
      ta.parentNode.insertBefore(wrap, ta.parentNode.querySelector('label[for="' + ta.id + '"]') || ta);
      function draw() {
        var st = classes(), esc = window.HA.esc;
        wrap.innerHTML = '<label class="gv-field" style="margin:0"><span>Lớp</span><select aria-label="Chọn lớp">' +
          Object.keys(st.lists).map(function (k) { return '<option' + (k === st.cur ? " selected" : "") + ">" + esc(k) + "</option>"; }).join("") +
          '</select></label><div class="btn-row"><button class="btn btn-ghost btn-sm" type="button" data-c="add">+ Lớp mới</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-c="ren">Đổi tên</button>' +
          (Object.keys(st.lists).length > 1 ? '<button class="btn btn-ghost btn-sm" type="button" data-c="del">Xóa lớp</button>' : "") +
          (window.HA_SHEET && window.HA_SHEET.gate && window.HA.store.get("gv") ? '<button class="btn btn-lime btn-sm" type="button" data-c="today">📋 Lấy tên đã điểm danh hôm nay</button>' : "") + "</div>";
        wrap.querySelector("select").addEventListener("change", function (e) { var st2 = classes(); st2.cur = e.target.value; saveClasses(st2); ta.value = Names.get(); onChange(); });
        wrap.querySelectorAll("[data-c]").forEach(function (b) {
          b.addEventListener("click", function () {
            var st2 = classes(), act = b.getAttribute("data-c"), nm;
            if (act === "today") {
              b.disabled = true; b.textContent = "ĐANG LẤY…";
              window.HA_SHEET.fetchGate("today").then(function (d) {
                var seen = {}, list = (d.rows || []).filter(function (r) { if (seen[r.mssv]) return false; seen[r.mssv] = 1; return true; });
                if (!list.length) list = d.roster || [];
                if (!list.length) { window.HA.toast("Hôm nay chưa có ai điểm danh.", "err"); return; }
                ta.value = list.map(function (r) { return (r.ten || r.mssv) + (r.mssv ? "\t" + r.mssv : ""); }).join("\n");
                Names.set(ta.value); onChange();
                window.HA.toast("Đã lấy " + list.length + " bạn.", "ok");
              }).catch(function (e) { window.HA.toast("Chưa lấy được: " + e.message, "err"); })
                .then(function () { b.disabled = false; b.textContent = "📋 Lấy tên đã điểm danh hôm nay"; });
              return;
            }
            if (act === "add") {
              nm = (window.prompt("Tên lớp mới (ví dụ: DH22TK1):", "") || "").trim();
              if (!nm) return; if (!(nm in st2.lists)) st2.lists[nm] = ""; st2.cur = nm;
            } else if (act === "ren") {
              nm = (window.prompt("Đổi tên lớp:", st2.cur) || "").trim();
              if (!nm || nm === st2.cur) return; st2.lists[nm] = st2.lists[st2.cur]; delete st2.lists[st2.cur]; st2.cur = nm;
            } else if (act === "del") {
              if (!window.confirm("Xóa lớp " + st2.cur + " khỏi máy này?")) return;
              delete st2.lists[st2.cur]; st2.cur = Object.keys(st2.lists)[0];
            }
            saveClasses(st2); draw(); ta.value = Names.get(); onChange();
          });
        });
      }
      draw();
    },
    /* Dán từ Excel/Sheet: mỗi dòng 1 người. Nhiều cột → bỏ cột số (STT, MSSV), ghép các cột chữ (Họ lót + Tên). */
    parse: function (text) {
      var seen = {}, out = [];
      String(text || "").split(/\r?\n/).forEach(function (line) {
        var cells = line.split(/\t|;/).map(function (c) { return c.trim(); }).filter(Boolean);
        // bỏ dòng tiêu đề của bảng (STT, MSSV, Họ và tên…)
        if (cells.some(function (c) { return /^(stt|tt|mssv|mã sv|mã số sinh viên|họ và tên|họ tên|họ lót|họ đệm|tên|lớp|ghi chú)$/i.test(c); })) return;
        // giữ MSSV (nếu có) để phân biệt người trùng họ tên: "Nguyễn Thị Hương · 22158123"
        var id = "";
        if (cells.length > 1) {
          cells.forEach(function (c) { if (!id && /^[A-Z]{0,3}\d{5,}$/i.test(c)) id = c.toUpperCase(); });
          cells = cells.filter(function (c) { return !/^[\d\s.\-_/]+$/.test(c) && !/^[A-Z]{0,3}\d{5,}$/i.test(c); });
        }
        var name = cells.join(" ").replace(/^\d+[.)]\s*/, "").replace(/\s+/g, " ").trim();
        if (name && id) name += " · " + id;
        if (!name || /^(stt|họ và tên|ho va ten|họ tên|tên|mssv|họ lót)$/i.test(name)) return;
        var base = name, n = 1;
        while (seen[name.toLowerCase()]) { n++; name = base + " (" + n + ")"; }
        seen[name.toLowerCase()] = 1; out.push(name);
      });
      return out;
    }
  };

  /* ---------- toàn màn hình (chiếu lớp) ---------- */
  function toggleFull(el) {
    var d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) req.call(el); else document.body.classList.toggle("pseudo-full");
  }

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // Hỏi cổng đáp án đúng của 1 câu (a = vị trí đáp án gốc đã chọn, -1 = hết giờ)
  // sid = mã lượt chơi trên bảng xếp hạng (máy chủ tự cộng điểm), u = số mili-giây đã dùng cho câu này
  function check(qid, a, sid, u) {
    return window.HA_SHEET.fetchGate("check", "&q=" + encodeURIComponent(qid) + "&a=" + encodeURIComponent(a) +
      (sid ? "&run=" + encodeURIComponent(sid) + "&u=" + Math.round(u || 0) : ""), 2, { timeout: 15000 });
  }
  /* ---------- bảng xếp hạng (Cổng nội dung, tab BANG_XEP_HANG) ---------- */
  function q_(o) { return Object.keys(o).map(function (k) { return "&" + k + "=" + encodeURIComponent(o[k] == null ? "" : o[k]); }).join(""); }
  var LB = {
    ok: function () { return !!(window.HA_SHEET && window.HA_SHEET.gate); },
    start: function (set, mode, ten, mssv) { return window.HA_SHEET.fetchGate("lbstart", q_({ bo: set.id, title: set.title, mode: mode, ten: ten, mssv: mssv }), 1, { timeout: 15000 }); },
    // câu vừa hiện: máy chủ ghi giờ để tự đo thời gian trả lời (chống sửa giờ trên máy)
    q: function (sid, qid) { return window.HA_SHEET.fetchGate("lbq", q_({ run: sid, q: qid }), 2, { timeout: 15000 }); },
    save: function (sid) { return window.HA_SHEET.fetchGate("lbsave", q_({ run: sid }), 1, { timeout: 40000 }); },
    top: function (bo, mode) { return window.HA_SHEET.fetchGate("lb", q_({ bo: bo, mode: mode, t: Date.now() }), 1, { timeout: 20000 }); },
    full: function (bo, mode) { return window.HA_SHEET.fetchGate("lbfull", q_({ bo: bo, mode: mode, t: Date.now() }), 1, { timeout: 30000 }); },
    reset: function (bo) { return window.HA_SHEET.fetchGate("lbreset", q_({ bo: bo, t: Date.now() }), 0, { timeout: 20000 }); }
  };

  /* ---------- tung hoa giấy (chỉ trong game) ---------- */
  function confetti(big) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var cv = document.createElement("canvas"), ctx = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.className = "confetti-layer"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    var W = cv.width = innerWidth * dpr, Hh = cv.height = innerHeight * dpr;
    var cols = ["#D4FF24", "#1558C9", "#5fb4ff", "#b49bff", "#ffb547", "#ff8fb1", "#ffffff"], parts = [], n = big ? 260 : 140;
    for (var i = 0; i < n; i++) {
      var fromLeft = i % 2 === 0;
      parts.push({ x: fromLeft ? 0 : W, y: Hh * (0.55 + Math.random() * 0.3), vx: (fromLeft ? 1 : -1) * (6 + Math.random() * 12) * dpr, vy: -(12 + Math.random() * 14) * dpr,
        w: (6 + Math.random() * 8) * dpr, h: (8 + Math.random() * 10) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[i % cols.length] });
    }
    var t0 = performance.now(), dur = big ? 4200 : 3000;
    (function frame(now) {
      var el = now - t0; ctx.clearRect(0, 0, W, Hh);
      parts.forEach(function (p) {
        p.vy += 0.42 * dpr; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - el / dur);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); ctx.restore();
      });
      if (el < dur) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  // máy giảng viên (cổng trả đủ đáp án) → được chọn số giây mỗi câu trước khi chơi
  var teacherFlag = false;
  function isTeacher() { return teacherFlag; }
  /* Giảng viên gỡ / thêm bộ câu hỏi ngay trên web (Cổng nội dung: admrows / admdel / admsave, tab TRO_CHOI).
     GỠ = chuyển từng câu vào THÙNG RÁC (khôi phục được ở QUẢN LÝ → THÙNG RÁC). */
  function adm(op, body) {
    body = body || {}; body.op = op; body.tab = "TRO_CHOI";
    try { body.gv = localStorage.getItem("ha.gv") || ""; } catch (e) { body.gv = ""; }
    return window.HA_SHEET.postGate(body, { timeout: 60000 });
  }
  function seq(list, fn, prog) {
    var i = 0;
    function next() { if (i >= list.length) return Promise.resolve(list.length); var x = list[i++]; if (prog) prog(i, list.length); return fn(x).then(next); }
    return next();
  }
  function removeSet(id, prog) {
    return adm("admrows").then(function (d) {
      var ci = d.head.indexOf("ten_bo");
      var rows = d.rows.filter(function (r) { return slugify(String(r.v[ci] || "").trim()) === id; }).sort(function (a, b) { return b.r - a.r; });
      if (!rows.length) throw new Error("Không tìm thấy bộ này. Tải lại trang rồi thử lại.");
      return seq(rows, function (r) { return adm("admdel", { r: r.r, h: r.h }); }, prog);
    }).then(function (n) { reset(); return n; });
  }
  function addRows(rows, prog) {
    return seq(rows, function (r) { return adm("admsave", { r: 0, h: "", data: r }); }, prog).then(function (n) { reset(); return n; });
  }
  function setNames() { return adm("admrows").then(function (d) { var ci = d.head.indexOf("ten_bo"), o = {}; d.rows.forEach(function (r) { o[slugify(String(r.v[ci] || "").trim())] = 1; }); return o; }); }
  function reset() { promise = null; try { sessionStorage.removeItem(CACHE_KEY); } catch (e) {} }
  window.HA_GAMES = { removeSet: removeSet, addRows: addRows, setNames: setNames, reset: reset, isTeacher: isTeacher, setOpen: setOpen, lb: LB, confetti: confetti, check: check, load: load, find: find, fromRows: fromRows, rowToQuestion: rowToQuestion, slugify: slugify, sfx: Sfx, names: Names, toggleFull: toggleFull, shuffle: shuffle };
})();
