/* =========================================================
   HUONG ACADEMY – QUẢN LÝ · THƯ VIỆN ẢNH (Góc giảng viên, 11/12/2026)
   Cô chọn KHU + NHÓM (hoặc nhóm mới), chọn ảnh trên máy, gõ chú thích, bấm LƯU LÊN WEB.
   Máy tự thu nhỏ ảnh (cạnh dài 1600px, JPG) nên thông tin vị trí trong ảnh gốc bị bỏ.
   Ảnh lưu vào Drive của cô qua Cổng nội dung (op admphoto), danh sách ở tab THU_VIEN_ANH.
   Ảnh có sẵn trên web: ẨN / HIỆN LẠI. Ảnh cô thêm: ẨN / HIỆN LẠI / XÓA (vào thùng rác).
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, esc = H.esc;
  var TAB = "THU_VIEN_ANH", MAXW = 1600, NEW = "__moi__";
  var st = { khu: "", nhom: "", files: [] }, body, call, json, rows;

  function hidden(v) { return /^(không|khong|ẩn|an|no|0|false)$/i.test(String(v || "").trim()); }
  function obj(head, v) { var o = {}; head.forEach(function (h, i) { if (h) o[h] = v[i] == null ? "" : String(v[i]); }); return o; }
  function driveImg(id, w) { return "https://lh3.googleusercontent.com/d/" + encodeURIComponent(id) + "=w" + w; }
  function thumbOf(p) { return p.thumb || String(p.src).replace(/\.(webp|jpe?g|png)$/i, "-t.$1"); }

  // gộp ảnh có sẵn (gallery.json) + ảnh cô thêm (Sheet) theo khu → nhóm
  function model() {
    var head = rows.head, out = [];
    var sheet = rows.rows.map(function (r) { var o = obj(head, r.v); o._r = r; return o; });
    (json.albums || []).forEach(function (a) {
      var A = { id: a.id, title: a.title, groups: [] };
      function grp(t) {
        var T = String(t || "").toUpperCase(), g = A.groups.filter(function (x) { return x.title.toUpperCase() === T; })[0];
        if (!g) { g = { title: T, items: [] }; A.groups.push(g); }
        return g;
      }
      var base = a.groups || (a.photos && a.photos.length ? [{ title: a.short || a.title, photos: a.photos }] : []);
      base.forEach(function (g) {
        var G = grp(g.title);
        (g.photos || []).forEach(function (p) {
          var ov = sheet.filter(function (o) { return o.anh === p.src; }).pop();
          G.items.push({ web: true, g: G.title, src: p.src, thumb: H.resolve(thumbOf(p)), cap: p.caption || "", an: ov ? hidden(ov.hien) : false, row: ov && ov._r });
        });
      });
      sheet.forEach(function (o) {
        if (o.khu !== a.id || !o.anh || /^assets\//.test(o.anh)) return;
        grp(o.nhom).items.push({ web: false, src: o.anh, thumb: driveImg(o.anh, 400), cap: o.chu_thich || "", an: hidden(o.hien), row: o._r, nhom: o.nhom });
      });
      out.push(A);
    });
    return out;
  }

  function load() {
    body.innerHTML = '<div class="state" role="status">Đang tải ảnh…</div>';
    return Promise.all([
      fetch(H.resolve("content/gallery.json"), { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("Không tải được thư viện"); return r.json(); }),
      call("admrows", { tab: TAB })
    ]).then(function (x) { json = x[0]; rows = x[1]; draw(); })
      .catch(function (e) {
        var msg = e && (e.notReady || /Không quản lý được mục này/.test(e.message)) ? "Máy chủ chưa bật phần THƯ VIỆN ẢNH. Cô cập nhật Apps Script theo hướng dẫn rồi tải lại trang." : (e && e.message) || "Lỗi";
        body.innerHTML = '<p class="gv-err" role="alert">' + esc(msg) + '</p><button type="button" class="btn btn-ghost" data-qa-retry>THỬ LẠI</button>';
        body.querySelector("[data-qa-retry]").onclick = load;
      });
  }

  function draw() {
    var M = model();
    if (!st.khu || !M.some(function (a) { return a.id === st.khu; })) st.khu = M[0] ? M[0].id : "";
    var A = M.filter(function (a) { return a.id === st.khu; })[0] || { groups: [] };
    if (st.nhom !== NEW && !A.groups.some(function (g) { return g.title === st.nhom; })) st.nhom = A.groups.length ? A.groups[A.groups.length - 1].title : NEW;
    var total = M.reduce(function (n, a) { return n + a.groups.reduce(function (m, g) { return m + g.items.length; }, 0); }, 0);
    body.innerHTML =
      '<div class="qa">' +
      '<div class="qa-row">' +
        '<label class="ql-field"><span>KHU</span><select data-qa-khu>' + M.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === st.khu ? " selected" : "") + ">" + esc(a.title) + "</option>"; }).join("") + "</select></label>" +
        '<label class="ql-field"><span>NHÓM</span><select data-qa-nhom>' + A.groups.map(function (g) { return '<option value="' + esc(g.title) + '"' + (g.title === st.nhom ? " selected" : "") + ">" + esc(g.title) + "</option>"; }).join("") +
          '<option value="' + NEW + '"' + (st.nhom === NEW ? " selected" : "") + ">＋ NHÓM MỚI</option></select></label>" +
        '<label class="ql-field"' + (st.nhom === NEW ? "" : " hidden") + '><span>TÊN NHÓM MỚI</span><input data-qa-ten maxlength="80" value="' + esc(st.ten || "") + '"></label>' +
      "</div>" +
      '<label class="btn btn-ghost qa-pick">CHỌN ẢNH TRÊN MÁY<input type="file" accept="image/*" multiple data-qa-file hidden></label>' +
      '<div class="qa-pv">' + st.files.map(function (f, i) {
        return '<figure><img src="' + f.url + '" alt=""><button type="button" class="qa-x" data-qa-rm="' + i + '" aria-label="Bỏ ảnh này">✕</button>' +
          '<input data-qa-cap="' + i + '" maxlength="200" placeholder="CHÚ THÍCH" value="' + esc(f.cap || "") + '"></figure>';
      }).join("") + "</div>" +
      (st.files.length ? '<button type="button" class="btn btn-lime qa-save" data-qa-save>LƯU LÊN WEB (' + st.files.length + " ẢNH)</button>" : "") +
      '<p class="gv-err" role="alert" data-qa-err hidden></p>' +
      A.groups.map(function (g) {
        return '<details class="ql-group" data-g="' + esc(g.title) + '"' + (g.title === st.nhom ? " open" : "") + '><summary class="ha-fold">' + esc(g.title) + ' <span class="ql-count">' + g.items.length + " ẢNH</span></summary>" +
          (g.items.length ? '<ul class="ql-list qa-list">' + g.items.map(function (it, i) {
            return '<li' + (it.an ? ' class="qa-off"' : "") + '><div class="qa-mini"><img loading="lazy" src="' + esc(it.thumb) + '" alt=""><div class="ql-t"><b>' + (it.an ? "ĐANG ẨN · " : "") + esc(it.cap || "(không chú thích)") + "</b></div></div>" +
              '<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm ql-hide" data-qa-hide="' + esc(g.title) + "|" + i + '">' + (it.an ? "HIỆN LẠI" : "ẨN") + "</button>" +
              (!it.web && i > firstUp(g) ? '<button type="button" class="btn btn-ghost btn-sm" data-qa-top="' + esc(g.title) + "|" + i + '">LÊN ĐẦU</button>' : "") +
              (it.web ? "" : '<button type="button" class="btn btn-ghost btn-sm ql-del" data-qa-del="' + esc(g.title) + "|" + i + '">XÓA</button>') + "</div></li>";
          }).join("") + "</ul>" : '<p class="dd-empty" style="padding:0 16px">CHƯA CÓ ẢNH</p>') + "</details>";
      }).join("") +
      '<p class="ql-count qa-total">CẢ THƯ VIỆN: ' + total + " ẢNH</p></div>";

    function item(key) { var k = key.split("|"), g = A.groups.filter(function (x) { return x.title === k[0]; })[0]; return g && g.items[+k[1]]; }
    body.querySelector("[data-qa-khu]").onchange = function () { st.khu = this.value; st.nhom = ""; draw(); };
    body.querySelector("[data-qa-nhom]").onchange = function () { st.nhom = this.value; draw(); };
    var ten = body.querySelector("[data-qa-ten]"); if (ten) ten.oninput = function () { st.ten = this.value; };
    body.querySelector("[data-qa-file]").onchange = function () { add(this.files); this.value = ""; };
    H.$all("[data-qa-cap]", body).forEach(function (el) { el.oninput = function () { st.files[+el.getAttribute("data-qa-cap")].cap = el.value; }; });
    H.$all("[data-qa-rm]", body).forEach(function (b) { b.onclick = function () { st.files.splice(+b.getAttribute("data-qa-rm"), 1); draw(); }; });
    var sv = body.querySelector("[data-qa-save]"); if (sv) sv.onclick = function () { save(sv); };
    H.$all("[data-qa-hide]", body).forEach(function (b) { b.onclick = function () { toggle(item(b.getAttribute("data-qa-hide")), b); }; });
    H.$all("[data-qa-del]", body).forEach(function (b) { b.onclick = function () { del(item(b.getAttribute("data-qa-del")), b); }; });
    H.$all("[data-qa-top]", body).forEach(function (b) { b.onclick = function () {
      var k = b.getAttribute("data-qa-top").split("|"), g = A.groups.filter(function (x) { return x.title === k[0]; })[0];
      if (g) toTop(g.items[+k[1]], g.items[firstUp(g)], b);
    }; });
  }

  // đọc ảnh → thu nhỏ → JPG (bỏ thông tin vị trí)
  function shrink(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, MAXW / Math.max(w, h));
        var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        res({ url: c.toDataURL("image/jpeg", 0.85), name: file.name, cap: "" });
      };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error(file.name)); };
      img.src = u;
    });
  }
  function add(list) {
    var fs = Array.prototype.slice.call(list || []).slice(0, 30), bad = [];
    Promise.all(fs.map(function (f) { return shrink(f).catch(function () { bad.push(f.name); return null; }); })).then(function (xs) {
      xs.forEach(function (x) { if (x) st.files.push(x); });
      draw();
      if (bad.length) err("Máy không đọc được: " + bad.join(", ") + ". Cô mở ảnh đó, xuất ra dạng JPG rồi chọn lại.");
    });
  }
  function err(m) { var e = body.querySelector("[data-qa-err]"); if (e) { e.textContent = m; e.hidden = !m; } }

  // lưu 3 ảnh cùng lúc (mỗi ảnh qua Google mất ~10 giây); ảnh lỗi giữ lại để bấm lưu lần nữa
  function save(btn) {
    var nhom = st.nhom === NEW ? String(st.ten || "").trim() : st.nhom;
    if (!nhom) return err("Cô gõ TÊN NHÓM MỚI trước nhé.");
    nhom = nhom.toUpperCase();
    var list = st.files.slice(), total = list.length, done = 0, fail = [], pos = 0, running = 0;
    if (!total) return;
    btn.disabled = true; err("");
    var show = function () { btn.textContent = "ĐANG LƯU… ĐÃ XONG " + done + " / " + total + " ẢNH"; };
    show();
    var lastErr = "";
    function one() {
      if (pos >= list.length) { if (!running) finish(); return; }
      var f = list[pos++]; running++;
      call("admphoto", { khu: st.khu, nhom: nhom, chu_thich: f.cap || "", mime: "image/jpeg", b64: f.url.split(",")[1] }).then(function () {
        done++;
      }, function (e) { fail.push(f); lastErr = (e && e.message) || "lỗi mạng"; }).then(function () { running--; show(); one(); });
    }
    function finish() {
      st.files = fail; st.nhom = nhom; st.ten = "";
      if (!fail.length) { H.toast("Đã lưu " + done + " ảnh lên web"); load(); return; }
      load().then(function () { err("Đã lưu " + done + " ảnh. Còn " + fail.length + " ảnh chưa lưu được (" + lastErr + "). Cô bấm LƯU LÊN WEB lần nữa."); });
    }
    for (var i = 0; i < Math.min(3, total); i++) one();
  }

  // vị trí ảnh cô thêm đầu tiên trong nhóm (ảnh có sẵn trên web luôn đứng trước)
  function firstUp(g) { for (var i = 0; i < g.items.length; i++) if (!g.items[i].web) return i; return -1; }
  // LÊN ĐẦU: đổi chỗ nội dung 2 dòng (ảnh, chú thích, ẩn/hiện) → ảnh này đứng đầu nhóm, làm ảnh bìa
  function toTop(it, first, btn) {
    if (!it || !first || it === first || !it.row || !first.row) return;
    btn.disabled = true; btn.textContent = "ĐANG LƯU…";
    var a = { anh: it.src, chu_thich: it.cap, hien: it.an ? "Không" : "Có" }, b = { anh: first.src, chu_thich: first.cap, hien: first.an ? "Không" : "Có" };
    call("admsave", { tab: TAB, r: first.row.r, h: first.row.h, data: a })
      .then(function () { return call("admsave", { tab: TAB, r: it.row.r, h: it.row.h, data: b }); })
      .then(function () { H.toast("Đã đưa ảnh lên đầu"); load(); })
      .catch(function (e) { H.toast("Chưa lưu được: " + e.message, "err"); load(); });
  }
  function toggle(it, btn) {
    if (!it) return;
    btn.disabled = true; btn.textContent = "ĐANG LƯU…";
    var to = it.an ? "Có" : "Không", p;
    if (it.row) p = call("admsave", { tab: TAB, r: it.row.r, h: it.row.h, data: { hien: to } });
    else p = call("admphoto", { khu: st.khu, nhom: it.g, anh: it.src, chu_thich: it.cap });
    p.then(function () { H.toast(it.an ? "Đã hiện lại" : "Đã ẩn ảnh"); load(); })
      .catch(function (e) { btn.disabled = false; btn.textContent = it.an ? "HIỆN LẠI" : "ẨN"; H.toast("Chưa lưu được: " + e.message, "err"); });
  }
  function del(it, btn) {
    if (!it || !it.row) return;
    if (!window.confirm("Xóa ảnh này?\n\n" + (it.cap || "") + "\n\nẢnh vào THÙNG RÁC, cô khôi phục lại được.")) return;
    btn.disabled = true; btn.textContent = "ĐANG XÓA…";
    call("admdel", { tab: TAB, r: it.row.r, h: it.row.h }).then(function () { H.toast("Đã chuyển vào thùng rác"); load(); })
      .catch(function (e) { btn.disabled = false; btn.textContent = "XÓA"; H.toast("Chưa xóa được: " + e.message, "err"); });
  }

  window.HA_QL_ANH = { draw: function (el, fn) { body = el; call = fn; load(); } };
})();
