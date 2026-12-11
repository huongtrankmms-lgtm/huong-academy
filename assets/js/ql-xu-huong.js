/* =========================================================
   HUONG ACADEMY – nút ＋ THÊM XU HƯỚNG (11/12/2026)
   Góc phải khu XU HƯỚNG (Trang chủ) và trang xu-huong/, chỉ hiện trên máy Giảng viên.
   Bấm → ô thêm video YouTube / bài viết ngay tại chỗ; danh sách mục cũ có ẨN / HIỆN LẠI / XÓA.
   Ghi vào tab TAI_LIEU (ma_mon = xu-huong) qua Cổng nội dung (admrows / admsave / admdel), không mở Google Sheet.
   Mục mới (dòng cuối) hiện đầu tiên trên web.
   ========================================================= */
(function () {
  "use strict";
  var H = window.HA, esc = H.esc, TAB = "TAI_LIEU", box, body, rows, dirty = false;

  function gvCode() {
    try { var g = localStorage.getItem("ha.gv") || ""; return g && !(window.HA_SHEET && window.HA_SHEET.asStudent()) ? g : ""; } catch (e) { return ""; }
  }
  function call(op, b) {
    b = b || {}; b.op = op; b.gv = gvCode();
    return window.HA_SHEET.postGate(b, { timeout: 60000 }).then(function (d) { if (op !== "admrows") dirty = true; return d; });
  }
  function hidden(v) { return /^(không|khong|ẩn|an|no)$/i.test(String(v || "").trim()); }
  function isTrend(o) { return /^xu[\s_-]*h(ư|u)(ớ|o)ng$/i.test(String(o.ma_mon || "").trim()); }
  function obj(head, v) { var o = {}; head.forEach(function (h, i) { if (h) o[h] = v[i] == null ? "" : String(v[i]); }); return o; }

  function load() {
    body.innerHTML = '<div class="state" role="status">Đang tải…</div>';
    call("admrows", { tab: TAB }).then(function (d) { rows = d; draw(); }).catch(function (e) {
      body.innerHTML = '<p class="gv-err" role="alert">' + esc((e && e.message) || "Lỗi") + '</p><button type="button" class="btn btn-ghost" data-xh-retry>THỬ LẠI</button>';
      body.querySelector("[data-xh-retry]").onclick = load;
    });
  }
  function items() {
    return rows.rows.map(function (r) { var o = obj(rows.head, r.v); o._r = r; return o; }).filter(isTrend).reverse();
  }
  function draw(msg) {
    var list = items(), topics = {};
    list.forEach(function (o) { if (o.chu_de) topics[o.chu_de] = 1; });
    var hasTopic = rows.head.indexOf("chu_de") >= 0;
    body.innerHTML =
      '<form class="xh-form" novalidate>' +
        '<div class="qa-row">' +
          '<label class="ql-field"><span>LOẠI</span><select name="loai"><option value="Video">VIDEO YOUTUBE</option><option value="Bài viết">BÀI VIẾT</option></select></label>' +
          '<label class="ql-field xh-wide"><span>LINK</span><input name="link" type="url" placeholder="https://"></label>' +
        "</div>" +
        '<label class="ql-field"><span>TIÊU ĐỀ</span><input name="tieu_de" maxlength="160"></label>' +
        '<label class="ql-field"><span>DÒNG GIỚI THIỆU NGẮN</span><input name="ghi_chu" maxlength="200"></label>' +
        (hasTopic ? '<label class="ql-field"><span>CHỦ ĐỀ</span><input name="chu_de" maxlength="60" list="xh-topics"><datalist id="xh-topics">' +
          Object.keys(topics).map(function (t) { return '<option value="' + esc(t) + '">'; }).join("") + "</datalist></label>" : "") +
        '<p class="gv-err" role="alert" data-xh-err' + (msg ? "" : " hidden") + ">" + esc(msg || "") + "</p>" +
        '<button type="submit" class="btn btn-lime">LƯU LÊN WEB</button>' +
      "</form>" +
      '<details class="ql-group" open><summary class="ha-fold">ĐÃ ĐĂNG <span class="ql-count">' + list.length + "</span></summary>" +
        (list.length ? '<ul class="ql-list qa-list">' + list.map(function (o, i) {
          return '<li' + (hidden(o.hien) ? ' class="qa-off"' : "") + '><div class="ql-t"><b>' + (hidden(o.hien) ? "ĐANG ẨN · " : "") + esc(o.tieu_de || o.link) + "</b>" +
            '<span class="muted">' + esc((/video/i.test(o.loai) || /youtu/.test(o.link) ? "VIDEO" : "BÀI VIẾT") + (o.chu_de ? " · " + o.chu_de : "")) + "</span></div>" +
            '<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm ql-hide" data-xh-hide="' + i + '">' + (hidden(o.hien) ? "HIỆN LẠI" : "ẨN") + "</button>" +
            '<button type="button" class="btn btn-ghost btn-sm ql-del" data-xh-del="' + i + '">XÓA</button></div></li>';
        }).join("") + "</ul>" : '<p class="dd-empty" style="padding:0 16px">CHƯA CÓ MỤC NÀO</p>') + "</details>";
    var f = body.querySelector(".xh-form");
    f.onsubmit = function (e) { e.preventDefault(); save(f); };
    H.$all("[data-xh-hide]", body).forEach(function (b) { b.onclick = function () { toggle(list[+b.getAttribute("data-xh-hide")], b); }; });
    H.$all("[data-xh-del]", body).forEach(function (b) { b.onclick = function () { del(list[+b.getAttribute("data-xh-del")], b); }; });
  }
  function err(m) { var e = body.querySelector("[data-xh-err]"); e.textContent = m; e.hidden = !m; }
  function save(f) {
    var v = function (n) { var el = f.elements[n]; return el ? String(el.value || "").trim() : ""; };
    var link = v("link"), loai = v("loai"), title = v("tieu_de");
    if (!/^https?:\/\/\S+$/i.test(link)) return err("Cô dán đường link (bắt đầu bằng https://).");
    if (loai === "Video" && !H.youtubeId(link)) return err("Link này không phải video YouTube. Nếu là bài viết, cô chọn LOẠI: BÀI VIẾT.");
    if (!title) return err("Cô gõ TIÊU ĐỀ nhé.");
    var data = { ma_mon: "xu-huong", loai: loai, link: link, tieu_de: title, ghi_chu: v("ghi_chu"), hien: "Có" };
    if (v("chu_de")) data.chu_de = v("chu_de");
    var btn = f.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "ĐANG LƯU…";
    call("admsave", { tab: TAB, r: 0, data: data }).then(function () { H.toast("Đã đăng lên web"); load(); })
      .catch(function (e) { btn.disabled = false; btn.textContent = "LƯU LÊN WEB"; err("Chưa lưu được: " + ((e && e.message) || "lỗi mạng")); });
  }
  function toggle(o, b) {
    b.disabled = true; b.textContent = "ĐANG LƯU…";
    call("admsave", { tab: TAB, r: o._r.r, h: o._r.h, data: { hien: hidden(o.hien) ? "Có" : "Không" } }).then(load)
      .catch(function (e) { H.toast("Chưa lưu được: " + e.message, "err"); load(); });
  }
  function del(o, b) {
    if (!window.confirm("Xóa mục này?\n\n" + (o.tieu_de || o.link) + "\n\nMục vào THÙNG RÁC, cô khôi phục lại được.")) return;
    b.disabled = true; b.textContent = "ĐANG XÓA…";
    call("admdel", { tab: TAB, r: o._r.r, h: o._r.h }).then(function () { H.toast("Đã chuyển vào thùng rác"); load(); })
      .catch(function (e) { H.toast("Chưa xóa được: " + e.message, "err"); load(); });
  }

  function open() {
    if (!box) {
      box = document.createElement("div");
      box.className = "ga-addbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Thêm xu hướng");
      box.innerHTML = '<div class="card ga-addcard"><div class="ga-addtop"><b>THÊM XU HƯỚNG</b><button type="button" class="btn btn-lime ga-addok">OK</button></div><div class="ga-addbody"></div></div>';
      document.body.appendChild(box);
      body = box.querySelector(".ga-addbody");
      box.querySelector(".ga-addok").onclick = close;
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box.classList.contains("open") && !document.getElementById("ha-modal")) close(); });
    }
    box.classList.add("open"); document.body.style.overflow = "hidden";
    load();
  }
  function close() {
    box.classList.remove("open"); document.body.style.overflow = "";
    if (dirty) { if (window.HA_SHEET && window.HA_SHEET.clearCache) window.HA_SHEET.clearCache(); location.reload(); }
  }
  function addBtn(host) {
    if (!host || host.querySelector(".xh-add") || !gvCode() || !window.HA_SHEET || !window.HA_SHEET.gate) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-lime ga-add xh-add"; b.textContent = "＋ THÊM XU HƯỚNG"; b.onclick = open;
    host.classList.add("ga-head"); host.appendChild(b);
  }
  function mount() {
    addBtn(H.$("#trends .section-head"));
    if (H.$("#trend-grid")) addBtn(H.$(".page-hero .container"));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
