/* =========================================================
   HUONG ACADEMY – QUẢN LÝ NỘI DUNG (trên Góc giảng viên)
   Thêm / sửa / xóa ngay trên web, chỉ cần mã giảng viên.
   Không mở Google Sheet. Dữ liệu vẫn ghi vào Sheet của cô qua Cổng nội dung
   (op admrows / admsave / admdel / admtrash / admrestore, chỉ giảng viên).
   XÓA = chuyển vào THÙNG RÁC, khôi phục được.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, esc = H.esc;

  // Mỗi mục quản lý: tab trong Sheet + các ô cô thấy khi sửa.
  // big = ô to nhiều dòng; hint = giải thích ngắn; ro = chỉ đặt khi thêm mới, không sửa sau (dữ liệu khác đang dựa vào).
  var KINDS = {
    BAI_HOC: {
      label: "BÀI HỌC", one: "bài", group: "ma_mon", id: "ma_bai",
      title: function (o) { return (o.so_bai ? "BÀI " + o.so_bai + " · " : "") + (o.ten_bai || o.ma_bai || "(chưa có tên)"); },
      sub: function (o) { return (/^(không|khong|ẩn|an|no)$/i.test(o.hien || "") ? "ĐANG ẨN · " : "") + (o.chuong || ""); },
      fields: [
        { k: "ten_bai", l: "Tên bài" },
        { k: "so_bai", l: "Số bài", small: true },
        { k: "chuong", l: "Chương / phần", hint: "Các bài cùng chương nằm chung một nhóm." },
        { k: "thoi_luong", l: "Thời lượng", small: true, hint: "Ví dụ: 3 tiết" },
        { k: "tom_tat", l: "Tóm tắt ngắn (hiện ở danh sách bài)", big: 2 },
        { k: "gioi_thieu", l: "Giới thiệu bài", big: 3 },
        { k: "muc_tieu", l: "Mục tiêu", big: 4, hint: "Mỗi dòng một mục tiêu." },
        { k: "noi_dung", l: "Nội dung bài", big: 14, hint: "Dòng bắt đầu bằng # là TIÊU ĐỀ MỤC. Dòng bắt đầu bằng - là gạch đầu dòng. Dòng bắt đầu bằng > là ô lưu ý." },
        { k: "nhiem_vu", l: "Nhiệm vụ / hoạt động trên lớp", big: 5, hint: "Dòng đầu là tên nhiệm vụ. Các dòng - là các bước. Dòng => là sản phẩm cần nộp." },
        { k: "link_video", l: "Link video YouTube" },
        { k: "ten_video", l: "Tên video" },
        { k: "link_slide", l: "Link slide PDF (Google Drive)" },
        { k: "ten_slide", l: "Tên slide" },
        { k: "doc_them", l: "Tài liệu đọc thêm", big: 3, hint: "Mỗi dòng một link. Muốn đặt tên: Tên tài liệu | https://…" },
        { k: "hien", l: "Hiện trên web", yesno: true }
      ],
      system: ["mo_cho_sv", "trang_thai"] // đã có nút riêng ở phần MỞ BÀI, không sửa ở đây
    }
  };
  KINDS.THONG_BAO = {
    label: "THÔNG BÁO", one: "thông báo", group: null, id: null, noAdd: true,  plain: true,
    groupTitle: "THÔNG BÁO ĐÃ ĐĂNG · MỚI NHẤT Ở TRÊN",
    note: "Thông báo mới thì cô đăng ở ô THÔNG BÁO CHO LỚP phía trên (để có tin chép sẵn cho Zalo). Trang chủ chỉ hiện 3 thông báo mới nhất đang HIỆN.",
    title: function (o) { var t = String(o.noi_dung || "(trống)"); return t.length > 110 ? t.slice(0, 110) + "…" : t; },
    sub: function (o) { return (/^(không|khong|ẩn|an|no)$/i.test(o.hien || "") ? "ĐANG ẨN · " : "") + (o.ngay || ""); },
    fields: [
      { k: "noi_dung", l: "Nội dung thông báo", big: 3 },
      { k: "link", l: "Link kèm theo (không bắt buộc)", hint: "Bắt đầu bằng https://" },
      { k: "ngay", l: "Ngày", small: true },
      { k: "hien", l: "Hiện trên Trang chủ", yesno: true }
    ]
  };
  KINDS.MON_HOC = {
    label: "MÔN HỌC", one: "môn", group: null, id: "ma_mon", need: "ten_mon", plain: true,
    groupTitle: "CÁC MÔN ĐANG DẠY",
    title: function (o) { return o.ten_mon || o.ma_mon || "(chưa có tên)"; },
    sub: function (o) { return (/^(không|khong|ẩn|an|no)$/i.test(o.hien || "") ? "ĐANG ẨN · " : "") + (o.hoc_ky || ""); },
    fields: [
      { k: "ten_mon", l: "Tên môn" },
      { k: "ten_ngan", l: "Tên ngắn", small: true },
      { k: "hoc_ky", l: "Năm · học kỳ", small: true },
      { k: "so_tuan", l: "Số tuần", small: true },
      { k: "mo_ta_ngan", l: "Mô tả ngắn", big: 2 },
      { k: "gioi_thieu", l: "Giới thiệu môn", big: 4 },
      { k: "muc_tieu", l: "Mục tiêu", big: 4 },
      { k: "kiem_tra", l: "Kiểm tra · đánh giá", big: 4 },
      { k: "huy_hieu", l: "Huy hiệu", small: true },
      { k: "anh_bia", l: "Ảnh bìa" },
      { k: "hien", l: "Hiện trên web", yesno: true }
    ]
  };
  var ORDER = ["BAI_HOC", "MON_HOC", "THONG_BAO"];
  function slugVi(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40); }

  var box, state = { kind: "BAI_HOC", data: null, courses: [], open: {} };

  function gv() { try { return localStorage.getItem("ha.gv") || ""; } catch (e) { return ""; } }
  function call(op, body) {
    body = body || {}; body.op = op; body.gv = gv();
    return window.HA_SHEET.postGate(body, { timeout: 60000 }).catch(function (e) {
      if (e && /^op\?$/.test(e.message)) { e.notReady = true; e.message = "Máy chủ chưa bật phần QUẢN LÝ."; }
      throw e;
    });
  }
  function obj(head, v) { var o = {}; head.forEach(function (h, i) { if (h) o[h] = v[i] == null ? "" : String(v[i]); }); return o; }
  function cname(id) { var c = state.courses.filter(function (x) { return x.id === id; })[0]; return c ? c.title : (id || "Chưa chọn môn"); }
  function busy(msg) { box.querySelector(".ql-body").innerHTML = '<div class="state" role="status">' + esc(msg || "Đang tải…") + "</div>"; }

  function frame() {
    box.innerHTML =
      '<div class="card ql"><div class="ql-head"><span class="eyebrow">Quản lý nội dung</span>' +
        '<div class="btn-row ql-tabs">' + ORDER.map(function (k) { return '<button type="button" class="btn btn-ghost btn-sm" data-ql-kind="' + k + '" aria-pressed="' + (k === state.kind) + '">' + KINDS[k].label + "</button>"; }).join("") +
        (window.HA_QL_ANH ? '<button type="button" class="btn btn-ghost btn-sm" data-ql-anh aria-pressed="false">THƯ VIỆN ẢNH</button>' : "") +
        '<button type="button" class="btn btn-ghost btn-sm" data-ql-trash aria-pressed="false">🗑 THÙNG RÁC</button></div></div>' +
        '<p class="muted ql-lead">Thêm, sửa, xóa ngay tại đây. Không cần mở Google Sheet. Bấm LƯU là sinh viên thấy bản mới sau khoảng 1 phút.</p>' +
        '<div class="ql-body"></div></div>';
    box.querySelector(".ql-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      H.$all("button", box.querySelector(".ql-tabs")).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      if (b.hasAttribute("data-ql-anh")) { state.kind = "ANH"; window.HA_QL_ANH.draw(box.querySelector(".ql-body"), call); return; }
      if (b.hasAttribute("data-ql-trash")) trash(); else { state.kind = b.getAttribute("data-ql-kind"); list(); }
    });
  }

  /* ---------- danh sách ---------- */
  function list(force) {
    var K = KINDS[state.kind];
    if (state.data && state.data.tab === state.kind && !force) return drawList();
    busy("Đang tải danh sách " + K.label.toLowerCase() + "…");
    call("admrows", { tab: state.kind }).then(function (d) { state.data = d; drawList(); })
      .catch(function (e) {
        // máy chủ vừa cập nhật có thể chậm 1 phút: thử lại vài lần rồi mới ẩn
        if (e.notReady) { if ((state.tries = (state.tries || 0) + 1) < 4) { setTimeout(function () { list(true); }, 20000); return; } box.innerHTML = ""; var go = document.getElementById("gv-ql-go"); if (go) go.hidden = true; return; }
        box.querySelector(".ql-body").innerHTML = '<p class="gv-err" role="alert">' + esc(e.message) + '</p><button type="button" class="btn btn-ghost" data-ql-retry>THỬ LẠI</button>'; box.querySelector("[data-ql-retry]").onclick = function () { list(true); }; });
  }
  function drawList() {
    var K = KINDS[state.kind], d = state.data, groups = {}, order = [];
    if (K.group) state.courses.forEach(function (c) { groups[c.id] = []; order.push(c.id); });
    else { groups._ = []; order.push("_"); if (state.open._ == null) state.open._ = true; }
    d.rows.forEach(function (row) {
      var o = obj(d.head, row.v), g = K.group ? String(o[K.group] || "").trim().toLowerCase() : "_";
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push({ row: row, o: o });
    });
    var html = (K.note ? '<p class="callout">' + esc(K.note) + "</p>" : "") + '<div class="btn-row" style="margin:0 0 14px"><button type="button" class="btn btn-ghost btn-sm" data-ql-reload>↻ TẢI LẠI</button></div>';
    order.forEach(function (g) {
      if (!groups[g].length && g !== "_" && !state.courses.some(function (c) { return c.id === g; })) return;
      html += '<details class="ql-group" data-g="' + esc(g) + '"' + (state.open[g] ? " open" : "") + "><summary class=\"ha-fold\">" + esc(g === "_" ? K.groupTitle : cname(g)) + ' <span class="ql-count">' + groups[g].length + " " + K.one.toUpperCase() + "</span></summary>" +
        (groups[g].length ? "" : '<p class="muted" style="padding:0 16px">Chưa có ' + K.one + " nào.</p>") + '<ul class="ql-list">' + groups[g].map(function (x) {
          return '<li><div class="ql-t' + (K.plain ? " ql-plain" : "") + '"><b>' + esc(K.title(x.o)) + "</b>" + (K.sub(x.o) ? '<span class="muted">' + esc(K.sub(x.o)) + "</span>" : "") + "</div>" +
            '<div class="btn-row"><button type="button" class="btn btn-lime btn-sm" data-ql-edit="' + x.row.r + '">✏️ SỬA</button>' +
            (d.head.indexOf("hien") >= 0 ? '<button type="button" class="btn btn-ghost btn-sm ql-hide" data-ql-hide="' + x.row.r + '">' + (HIDDEN.test(x.o.hien || "") ? "👁 HIỆN LẠI" : "🙈 ẨN") + "</button>" : "") +
            (d.del ? '<button type="button" class="btn btn-ghost btn-sm ql-del" data-ql-del="' + x.row.r + '">🗑 XÓA</button>' : "") + "</div></li>";
        }).join("") + "</ul>" +
        (K.noAdd ? '<div style="height:14px"></div>' : '<button type="button" class="btn btn-ghost ql-add" data-ql-add="' + esc(g) + '">＋ THÊM ' + K.one.toUpperCase() + " MỚI" + (K.group ? " VÀO MÔN NÀY" : "") + "</button>") + "</details>";
    });
    var body = box.querySelector(".ql-body");
    body.innerHTML = html;
    body.querySelector("[data-ql-reload]").onclick = function () { list(true); };
    H.$all("details.ql-group", body).forEach(function (el) { el.addEventListener("toggle", function () { state.open[el.getAttribute("data-g")] = el.open; }); });
    H.$all("[data-ql-edit]", body).forEach(function (b) { b.onclick = function () { edit(findRow(b.getAttribute("data-ql-edit"))); }; });
    H.$all("[data-ql-hide]", body).forEach(function (b) { b.onclick = function () { toggleHide(findRow(b.getAttribute("data-ql-hide")), b); }; });
    H.$all("[data-ql-del]", body).forEach(function (b) { b.onclick = function () { del(findRow(b.getAttribute("data-ql-del")), b); }; });
    H.$all("[data-ql-add]", body).forEach(function (b) { b.onclick = function () { edit(null, b.getAttribute("data-ql-add")); }; });
  }
  function findRow(r) { return state.data.rows.filter(function (x) { return String(x.r) === String(r); })[0]; }

  /* ---------- sửa / thêm ---------- */
  function nextNo(group) {
    var K = KINDS[state.kind], max = 0;
    state.data.rows.forEach(function (row) { var o = obj(state.data.head, row.v); if (String(o[K.group]).trim().toLowerCase() === group) { var n = parseInt(o.so_bai, 10); if (n > max) max = n; } });
    return max + 1;
  }
  function newId(group, no) {
    var K = KINDS[state.kind], used = {}, prefix = "";
    state.data.rows.forEach(function (row) {
      var o = obj(state.data.head, row.v), id = String(o[K.id] || "").trim();
      used[id.toLowerCase()] = 1;
      if (!prefix && String(o[K.group]).trim().toLowerCase() === group) { var m = /^([a-z]+)-\d+$/i.exec(id); if (m) prefix = m[1].toLowerCase(); }
    });
    if (!prefix) prefix = (group || "bai").replace(/[^a-z]/g, "").slice(0, 4) || "bai";
    var n = no, id;
    do { id = prefix + "-" + (n < 10 ? "0" : "") + n; n++; } while (used[id]);
    return id;
  }
  function edit(row, group) {
    var K = KINDS[state.kind], d = state.data, isNew = !row, o = row ? obj(d.head, row.v) : {};
    if (isNew && !K.group) { o.hien = "Có"; state.open._ = true; }
    else if (isNew) {
      o[K.group] = group; o.so_bai = String(nextNo(group)); o[K.id] = newId(group, Number(o.so_bai)); o.hien = "Có";
      // chương: lấy theo bài cuối của môn (cô sửa được)
      d.rows.forEach(function (x) { var y = obj(d.head, x.v); if (String(y[K.group]).trim().toLowerCase() === group && y.chuong) o.chuong = y.chuong; });
      state.open[group] = true;
    }
    var known = {}; K.fields.forEach(function (f) { known[f.k] = 1; }); if (K.group) known[K.group] = 1; if (K.id) known[K.id] = 1; (K.system || []).forEach(function (k) { known[k] = 1; });
    // cột có trong Sheet mà chưa có trong danh sách trên: vẫn cho sửa, để không mất gì
    var extra = d.head.filter(function (h) { return h && !known[h]; }).map(function (h) { return { k: h, l: h, big: String(o[h] || "").length > 80 ? 4 : 0 }; });
    var fields = K.fields.filter(function (f) { return d.head.indexOf(f.k) >= 0; }).concat(extra);
    function field(f) {
      var v = o[f.k] || "", id = "ql-f-" + f.k;
      var input = f.yesno
        ? '<select id="' + id + '" data-k="' + f.k + '"><option value="Có"' + (/^(không|khong|ẩn|an|no)$/i.test(v) ? "" : " selected") + '>CÓ, HIỆN</option><option value="Không"' + (/^(không|khong|ẩn|an|no)$/i.test(v) ? " selected" : "") + ">KHÔNG, ẨN ĐI</option></select>"
        : f.big ? '<textarea id="' + id + '" data-k="' + f.k + '" rows="' + f.big + '">' + esc(v) + "</textarea>"
        : '<input id="' + id + '" data-k="' + f.k + '" type="text" value="' + esc(v) + '"' + (f.small ? ' class="ql-small"' : "") + ">";
      return '<label class="ql-field" for="' + id + '"><span>' + esc(f.l) + "</span>" + (f.hint ? '<em class="muted">' + esc(f.hint) + "</em>" : "") + input + "</label>";
    }
    var courseSel = '<label class="ql-field" for="ql-f-grp"><span>Môn</span><select id="ql-f-grp" data-k="' + K.group + '">' +
      state.courses.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === String(o[K.group]).toLowerCase() ? " selected" : "") + ">" + esc(c.title) + "</option>"; }).join("") + "</select></label>";
    var idField = '<label class="ql-field" for="ql-f-id"><span>Mã ' + K.one + "</span>" +
      (isNew ? '<em class="muted">Máy tự đặt. Chỉ chữ thường không dấu, số và dấu gạch ngang.</em><input id="ql-f-id" data-k="' + K.id + '" type="text" class="ql-small" value="' + esc(o[K.id]) + '">'
             : '<em class="muted">Không đổi được (điểm danh và tài liệu đang dựa vào mã này).</em><input id="ql-f-id" type="text" class="ql-small" value="' + esc(o[K.id]) + '" readonly>') + "</label>";
    box.querySelector(".ql-body").innerHTML =
      '<form class="ql-form" novalidate><div class="btn-row ql-bar"><button type="button" class="btn btn-ghost" data-ql-back>← QUAY LẠI DANH SÁCH</button></div>' +
      "<h3>" + (isNew ? "THÊM " + K.one.toUpperCase() + " MỚI" : "SỬA: " + esc(K.title(o))) + "</h3>" +
      (K.group ? courseSel : "") + (K.id ? idField : "") + fields.map(field).join("") +
      '<p class="gv-err" role="alert" hidden></p>' +
      '<div class="btn-row ql-bar ql-save-bar"><button type="submit" class="btn btn-lime">💾 LƯU</button><button type="button" class="btn btn-ghost" data-ql-back>HỦY</button></div></form>';
    var form = box.querySelector(".ql-form"), err = form.querySelector(".gv-err"), save = form.querySelector("[type=submit]");
    var start = collect(form);
    H.$all("[data-ql-back]", form).forEach(function (b) { b.onclick = function () { if (changed() && !window.confirm("Cô chưa bấm LƯU. Bỏ các thay đổi?")) return; drawList(); box.scrollIntoView({ block: "start" }); }; });
    function changed() { return JSON.stringify(collect(form)) !== JSON.stringify(start); }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (save.disabled) return;
      var data = collect(form), send = {};
      if (isNew) {
        if (!K.group && !String(data[K.id] || "").trim()) data[K.id] = slugVi(data[K.need]);
        var nid = String(data[K.id] || "").trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9-]*$/.test(nid)) return showErr("Mã " + K.one + " chỉ gồm chữ thường không dấu, số và dấu gạch ngang (ví dụ in-08).");
        if (d.rows.some(function (x) { return String(obj(d.head, x.v)[K.id] || "").trim().toLowerCase() === nid; })) return showErr("Mã " + nid + " đã có. Cô đổi số khác nhé.");
        data[K.id] = nid;
        if (!String(data[K.need || "ten_bai"] || "").trim()) return showErr("Cô gõ tên " + K.one + " trước nhé.");
        send = data;
      } else Object.keys(data).forEach(function (k) { if (data[k] !== start[k]) send[k] = data[k]; });
      if (!isNew && !Object.keys(send).length) { H.toast("Chưa có gì thay đổi"); return; }
      save.disabled = true; save.textContent = "ĐANG LƯU…"; err.hidden = true;
      call("admsave", { tab: state.kind, r: isNew ? 0 : row.r, h: isNew ? "" : row.h, data: send }).then(function (res) {
        if (window.HA_SHEET) window.HA_SHEET.clearCache();
        H.toast(isNew ? (state.kind === "BAI_HOC" ? "Đã thêm. Bài mới đang KHÓA, cô mở ở phần MỞ BÀI khi dạy." : "Đã thêm") : "Đã lưu");
        if (state.kind === "MON_HOC") H.getCourses(true).then(function (cs) { state.courses = cs || state.courses; }, function () {});
        state.data = null; list(true); box.scrollIntoView({ block: "start" });
      }).catch(function (e2) { showErr("Chưa lưu được: " + e2.message); save.disabled = false; save.textContent = "💾 LƯU"; });
    });
    function showErr(m) { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: "center" }); }
    box.scrollIntoView({ block: "start" });
  }
  function collect(form) {
    var o = {};
    H.$all("[data-k]", form).forEach(function (el) { o[el.getAttribute("data-k")] = el.value.replace(/\r\n?/g, "\n").replace(/\s+$/, ""); });
    return o;
  }

  // ẨN = không hiện cho sinh viên nữa nhưng vẫn giữ (cột hien = Không). HIỆN LẠI = Có.
  var HIDDEN = /^(không|khong|ẩn|an|no)$/i;
  function toggleHide(row, btn) {
    var o = obj(state.data.head, row.v), hide = !HIDDEN.test(o.hien || "");
    btn.disabled = true; btn.textContent = hide ? "ĐANG ẨN…" : "ĐANG HIỆN…";
    call("admsave", { tab: state.kind, r: row.r, h: row.h, data: { hien: hide ? "Không" : "Có" } }).then(function () {
      if (window.HA_SHEET) window.HA_SHEET.clearCache();
      H.toast(hide ? "Đã ẩn. Sinh viên không thấy nữa, cô bấm HIỆN LẠI khi cần." : "Đã hiện lại"); list(true);
    }).catch(function (e) { H.toast("Chưa đổi được: " + e.message, "err"); btn.disabled = false; btn.textContent = hide ? "🙈 ẨN" : "👁 HIỆN LẠI"; });
  }

  /* ---------- xóa / thùng rác ---------- */
  function del(row, btn) {
    var K = KINDS[state.kind], o = obj(state.data.head, row.v);
    if (!window.confirm("Xóa " + K.one + " này?\n\n" + K.title(o) + "\n\nSẽ vào THÙNG RÁC, cô khôi phục lại được.")) return;
    btn.disabled = true; btn.textContent = "ĐANG XÓA…";
    call("admdel", { tab: state.kind, r: row.r, h: row.h }).then(function () {
      if (window.HA_SHEET) window.HA_SHEET.clearCache();
      H.toast("Đã chuyển vào thùng rác"); list(true);
    }).catch(function (e) { H.toast("Chưa xóa được: " + e.message, "err"); btn.disabled = false; btn.textContent = "🗑 XÓA"; });
  }
  var TAB_NAME = { BAI_HOC: "Bài học", BAI_TAP: "Bài tập", TAI_LIEU: "Tài liệu", THONG_BAO: "Thông báo", TRO_CHOI: "Câu hỏi game", MON_HOC: "Môn", THU_VIEN_ANH: "Thư viện ảnh" };
  function trash() {
    busy("Đang mở thùng rác…");
    call("admtrash").then(function (d) {
      var body = box.querySelector(".ql-body");
      body.innerHTML = '<p class="muted">Những gì cô đã xóa nằm ở đây. Bấm KHÔI PHỤC là nó trở lại như cũ.</p>' +
        (d.rows.length ? '<ul class="ql-list">' + d.rows.map(function (x) {
          return '<li><div class="ql-t"><b>' + esc(x.tieu_de || "(không tên)") + '</b><span class="muted">' + esc((TAB_NAME[x.tab] || x.tab) + " · xóa lúc " + x.luc) + "</span></div>" +
            '<div class="btn-row"><button type="button" class="btn btn-lime btn-sm" data-ql-restore="' + x.r + '" data-h="' + esc(x.h) + '">↩ KHÔI PHỤC</button></div></li>';
        }).join("") + "</ul>" : '<p class="state">Thùng rác trống.</p>');
      H.$all("[data-ql-restore]", body).forEach(function (b) {
        b.onclick = function () {
          b.disabled = true; b.textContent = "ĐANG KHÔI PHỤC…";
          call("admrestore", { r: b.getAttribute("data-ql-restore"), h: b.getAttribute("data-h") }).then(function () {
            if (window.HA_SHEET) window.HA_SHEET.clearCache();
            state.data = null; H.toast("Đã khôi phục"); trash();
          }).catch(function (e) { H.toast("Chưa khôi phục được: " + e.message, "err"); b.disabled = false; b.textContent = "↩ KHÔI PHỤC"; });
        };
      });
    }).catch(function (e) { box.querySelector(".ql-body").innerHTML = '<p class="gv-err" role="alert">' + esc(e.message) + "</p>"; });
  }

  function mount(el) {
    if (!el || !window.HA_SHEET || !window.HA_SHEET.gate) return;
    box = el; state.data = null;
    frame(); busy();
    H.getCourses().catch(function () { return []; }).then(function (cs) { state.courses = cs || []; list(true); });
  }
  // mở thẳng một mục (vd. nút SỬA · XÓA THÔNG BÁO ở ô Thông báo cho lớp)
  function show(kind) {
    if (!box || !KINDS[kind]) return;
    state.kind = kind; state.data = null;
    H.$all(".ql-tabs button", box).forEach(function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-ql-kind") === kind)); });
    if (window.HA_ZONES && window.HA_ZONES.reveal) window.HA_ZONES.reveal(box);
    list(true); box.scrollIntoView({ block: "start" });
  }
  window.HA_QL = { mount: mount, show: show, stale: function () { if (state.kind === "THONG_BAO" && box && box.querySelector(".ql-list, .ql-group")) list(true); else state.data = null; } };
})();
