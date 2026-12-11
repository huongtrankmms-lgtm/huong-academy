/* THƯ VIỆN ẢNH: dải ảnh nhỏ ở Trang chủ (#gallery) + trang thu-vien-anh/ (tất cả album).
   Dữ liệu: content/gallery.json. Album chưa có ảnh thì không hiện; không có ảnh nào thì cả khu ẩn.
   Bấm ảnh → xem to toàn màn hình, nút ‹ › hoặc vuốt để qua ảnh khác, phím ← → Esc, nút Back đóng ảnh. */
(function () {
  "use strict";
  // ảnh toàn cảnh (rất dài ngang hoặc dọc): khung không cắt mất hai đầu
  document.addEventListener("load", function (e) {
    var im = e.target;
    if (!im || im.tagName !== "IMG" || !im.closest || !im.closest(".ga-tile, .ga-cv")) return;
    var r = im.naturalWidth / (im.naturalHeight || 1);
    if (r > 2.1 || r < 0.5) im.classList.add("ga-fit");
  }, true);
  var H = window.HA, I = H.icons, esc = H.esc;
  var STRIP = 8; // số ảnh ở Trang chủ

  // ảnh cô tự thêm ở Góc giảng viên (Drive, qua Cổng nội dung). Cổng chậm/lỗi thì chỉ hiện ảnh có sẵn.
  function extra() {
    var S = window.HA_SHEET;
    if (!S || !S.gate) return Promise.resolve([]);
    return S.fetchGate("photos", "", 3, { timeout: 7000 }).then(function (d) { return (d && d.photos) || []; }).catch(function () { return []; });
  }
  function driveImg(id, w) { return "https://lh3.googleusercontent.com/d/" + encodeURIComponent(id) + "=w" + w; }
  function merge(d, ex) {
    var hide = {};
    ex.forEach(function (x) { if (/^assets\//.test(x.anh) && x.an) hide[x.anh] = 1; });
    var keep = function (p) { return p && !hide[p.src]; };
    (d.albums || []).forEach(function (a) {
      if (a.groups) a.groups.forEach(function (g) { g.photos = (g.photos || []).filter(keep); });
      else a.photos = (a.photos || []).filter(keep);
    });
    ex.forEach(function (x) {
      if (/^assets\//.test(x.anh) || x.an) return;
      var a = (d.albums || []).filter(function (y) { return y.id === x.khu; })[0];
      if (!a) return;
      if (!a.groups) { a.groups = a.photos && a.photos.length ? [{ title: a.short || a.title, photos: a.photos }] : []; a.photos = []; }
      var t = String(x.nhom || "").toUpperCase(), g = a.groups.filter(function (y) { return String(y.title).toUpperCase() === t; })[0];
      if (!g) { g = { title: t, photos: [] }; a.groups.push(g); }
      g.photos.push({ src: driveImg(x.anh, 1600), thumb: driveImg(x.anh, 560), caption: x.cap || "" });
    });
    return d;
  }
  function load() {
    var ex = extra();
    return fetch(H.resolve("content/gallery.json"), { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(r.status); return r.json();
    }).then(function (d) { return ex.then(function (e) { return merge(d, e); }); }).then(function (d) {
      // album có nhóm (groups): gộp ảnh các nhóm, mỗi ảnh nhớ tên nhóm; nhóm chưa có ảnh thì bỏ
      return (d && d.albums || []).map(function (a) {
        if (!a || !a.groups) return a;
        var gs = a.groups.filter(function (g) { return g && g.photos && g.photos.length; });
        var ps = [];
        gs.forEach(function (g) { g.photos.forEach(function (p) { ps.push({ src: p.src, thumb: p.thumb, caption: p.caption, group: g.title }); }); });
        return { id: a.id, title: a.title, note: a.note, kicker: a.kicker, short: a.short, always: a.always, cover: a.cover, groups: gs.length ? gs : null, photos: ps };
      }).filter(function (a) { return a && (a.always || a.photos && a.photos.length); }); // "always": hiện cả khi chưa có ảnh (vd. BAO BÌ)
    });
  }
  function thumbOf(p) { return p.thumb || String(p.src).replace(/\.(webp|jpe?g|png)$/i, "-t.$1"); }
  function tile(p, i) {
    return '<button class="ga-tile" type="button" data-i="' + i + '" aria-label="Xem ảnh lớn' + (p.caption ? ": " + esc(p.caption) : "") + '">' +
      '<img loading="lazy" decoding="async" src="' + esc(H.resolve(thumbOf(p))) + '" alt="' + esc(p.caption || "") + '"></button>';
  }

  /* ---- xem ảnh lớn ----
     Ghi theo nhóm (vd. "NHÀ IN SỐ 7 · 2025 · 3 / 5"); nút › đi tiếp sang nhóm sau nên xem liên tục được hết thư viện
     (không thêm nút mới, theo ý cô). ✕, Esc và nút Back của trình duyệt đều đóng ảnh lớn. */
  var box, list = [], cur = 0, tx = null, ALL = [], pushed = false;
  function build() {
    box = document.createElement("div");
    box.className = "ga-box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Xem ảnh");
    box.innerHTML = '<div class="ga-top"><span class="ga-count"></span><button class="icon-btn ga-x" type="button" aria-label="Đóng">' + I.close + "</button></div>" +
      '<button class="ga-nav ga-prev" type="button" aria-label="Ảnh trước">‹</button>' +
      '<figure class="ga-fig"><img alt=""><figcaption></figcaption></figure>' +
      '<button class="ga-nav ga-next" type="button" aria-label="Ảnh sau">›</button>';
    document.body.appendChild(box);
    box.querySelector(".ga-x").onclick = close;
    box.querySelector(".ga-prev").onclick = function () { show(cur - 1); };
    box.querySelector(".ga-next").onclick = function () { show(cur + 1); };
    box.addEventListener("click", function (e) { if (e.target === box || e.target.classList.contains("ga-fig")) close(); });
    box.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") show(cur - 1); else if (e.key === "ArrowRight") show(cur + 1);
    });
    // nút Back (trình duyệt / điện thoại) chỉ đóng ảnh lớn, không rời trang
    window.addEventListener("popstate", function () { if (pushed) { pushed = false; hide(); } });
  }
  function show(i) {
    if (i < 0 || i >= list.length) return;
    cur = i;
    var p = list[cur], img = box.querySelector(".ga-fig img");
    // ảnh mới tải xong mới hiện, để chú thích không nằm dưới ảnh cũ
    img.style.opacity = "0";
    img.onload = img.onerror = function () { img.style.opacity = "1"; };
    img.src = H.resolve(p.src); img.alt = p.caption || "";
    if (img.complete) img.style.opacity = "1";
    box.querySelector("figcaption").textContent = p.caption || "";
    var grp = list.filter(function (x) { return x.key === p.key; }), k = grp.indexOf(p);
    box.querySelector(".ga-count").textContent = (p.name || "") + " · " + (k + 1) + " / " + grp.length;
    var nx = list[cur + 1];
    box.querySelector(".ga-prev").hidden = cur === 0;
    box.querySelector(".ga-next").hidden = !nx;
    // tải trước ảnh kế tiếp cho mượt
    if (nx) { var n = new Image(); n.src = H.resolve(nx.src); }
  }
  function open(photos, i) {
    if (!box) build();
    var p = photos[i];
    list = ALL.length ? ALL : photos;
    var k = 0; list.forEach(function (x, n) { if (x.src === p.src) k = n; });
    show(k);
    box.classList.add("open"); document.body.style.overflow = "hidden";
    try { history.pushState({ ga: 1 }, ""); pushed = true; } catch (e) { pushed = false; }
    box.querySelector(".ga-x").focus();
  }
  function hide() { box.classList.remove("open"); document.body.style.overflow = ""; }
  function close() {
    if (!box.classList.contains("open")) return;
    hide();
    if (pushed) { pushed = false; history.back(); }
  }
  function bind(host, photos) {
    host.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) open(photos, +b.dataset.i); });
  }
  function flat(albums) {
    var out = [];
    albums.forEach(function (a) { a.photos.forEach(function (p) {
      out.push({ src: p.src, thumb: p.thumb, caption: p.caption, album: a.title + (p.group ? " · " + p.group : ""),
        key: a.id + "|" + (p.group || ""), name: p.group || a.title });
    }); });
    return out;
  }

  // Thẻ khu ảnh (cô chốt 11/12): THAM QUAN = 1 thẻ xanh; SẢN PHẨM SINH VIÊN = 1 thẻ neon chứa 2 thẻ con (BAO BÌ, POSM).
  // Màu phẳng, không pha trộn. Album cùng "kicker" SẢN PHẨM SINH VIÊN được gom vào thẻ neon.
  function cover(a) {
    var c = a.cover ? { src: a.cover } : a.photos[0]; // "cover" trong gallery.json = ảnh đại diện cô chọn
    return '<div class="ga-cv">' + (c ? '<img loading="lazy" src="' + esc(H.resolve(thumbOf(c))) + '" alt="">' : '<span class="ga-soon">SẮP CÓ ẢNH</span>') + "</div>";
  }
  function count(a) { return a.photos.length ? a.photos.length + " ẢNH" : "CHƯA CÓ ẢNH"; }
  function cards(albums, href) {
    var prod = albums.filter(function (a) { return /SẢN PHẨM/i.test(a.kicker || ""); });
    var other = albums.filter(function (a) { return prod.indexOf(a) < 0; });
    var html = other.map(function (a) {
      // khung xanh, ảnh nằm lọt bên trong như thẻ neon bên cạnh (cô yêu cầu 11/12)
      return '<a class="ga-big ga-blue" href="' + esc(href(a)) + '"><div class="ga-bd ga-bd-top"><h3>' + esc(a.short || a.title) + "</h3>" +
        '<span class="ga-m">' + count(a) + (a.groups && a.groups.length > 1 ? " · " + a.groups.length + " NHÓM" : "") + "</span></div>" +
        '<div class="ga-in">' + cover(a) + '<span class="ga-go">XEM ẢNH ' + I.arrow + "</span></div></a>";
    }).join("");
    if (prod.length) {
      var n = prod.reduce(function (t, a) { return t + a.photos.length; }, 0);
      html += '<div class="ga-big ga-neon"><div class="ga-bd ga-bd-top"><h3>' + esc(prod[0].kicker) + "</h3>" +
        '<span class="ga-m">' + n + " ẢNH</span></div>" +
        '<div class="ga-subs">' + prod.map(function (a, i) {
          return '<a class="ga-sub-card ga-t' + (i % 2) + '" href="' + esc(href(a)) + '">' + cover(a) +
            '<div class="ga-bd"><h3>' + esc(a.short || a.title) + '</h3><span class="ga-m">' + count(a) + "</span></div></a>";
        }).join("") + "</div></div>";
    }
    return html;
  }

  /* ---- nút ＋ THÊM ẢNH (góc phải, chỉ máy Giảng viên): mở ô thêm ảnh ngay tại chỗ (cô yêu cầu 11/12) ---- */
  function gvCode() {
    try { var g = localStorage.getItem("ha.gv") || ""; return g && !(window.HA_SHEET && window.HA_SHEET.asStudent()) ? g : ""; } catch (e) { return ""; }
  }
  var addBox, dirty = false;
  function addBtn(host) {
    if (!host || !gvCode() || !window.HA_QL_ANH || !window.HA_SHEET || !window.HA_SHEET.gate) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-lime ga-add"; b.textContent = "＋ THÊM ẢNH"; b.onclick = openAdd;
    host.classList.add("ga-head"); host.appendChild(b);
  }
  function openAdd() {
    if (!addBox) {
      addBox = document.createElement("div");
      addBox.className = "ga-addbox"; addBox.setAttribute("role", "dialog"); addBox.setAttribute("aria-modal", "true"); addBox.setAttribute("aria-label", "Thêm ảnh");
      addBox.innerHTML = '<div class="card ga-addcard"><div class="ga-addtop"><b>THÊM ẢNH</b><button type="button" class="btn btn-lime ga-addok">OK</button></div><div class="ga-addbody"></div></div>';
      document.body.appendChild(addBox);
      addBox.querySelector(".ga-addok").onclick = closeAdd;
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && addBox.classList.contains("open") && !(box && box.classList.contains("open"))) closeAdd(); });
    }
    addBox.classList.add("open"); document.body.style.overflow = "hidden";
    window.HA_QL_ANH.draw(addBox.querySelector(".ga-addbody"), function (op, body) {
      body = body || {}; body.op = op; body.gv = gvCode();
      return window.HA_SHEET.postGate(body, { timeout: 60000 }).then(function (d) { if (op !== "admrows") dirty = true; return d; }, function (e) {
        if (e && /^op\?$/.test(e.message)) e.notReady = true; throw e;
      });
    });
  }
  function closeAdd() {
    var busy = addBox.querySelector("[data-qa-save]:disabled");
    if (busy) { H.toast("Đang lưu ảnh lên web, cô chờ xong rồi bấm OK"); return; }
    addBox.classList.remove("open"); document.body.style.overflow = ""; if (dirty) location.reload(); }

  /* ---- Trang chủ: dải ảnh nhỏ ---- */
  var sec = H.$("#gallery");
  if (sec) {
    load().then(function (albums) {
      var all = flat(albums); ALL = all;
      if (!all.length) return;
      // 3 thẻ (THAM QUAN · BAO BÌ · POSM) giống thẻ môn, đứng yên, không trượt (cô yêu cầu 11/12)
      var row = H.$("#gallery-strip", sec);
      row.className = "ga-cards";
      row.innerHTML = cards(albums, function (a) { return H.url("thu-vien-anh/index.html") + "#ga-" + a.id; });
      H.$("#gallery-more", sec).innerHTML = '<a class="btn btn-lime" href="' + H.url("thu-vien-anh/index.html") + '">XEM THƯ VIỆN ẢNH (' + all.length + ")" + I.arrow + "</a>";
      sec.hidden = false;
      addBtn(H.$(".section-head", sec));
    }).catch(function () {});
  }

  /* ---- trang thu-vien-anh/ ---- */
  var page = H.$("#gallery-page");
  if (page) {
    H.showLoading(page, "Đang tải ảnh…");
    addBtn(H.$(".page-hero .container"));
    load().then(function (albums) {
      H.done(page); ALL = flat(albums);
      if (!ALL.length) { page.innerHTML = '<div class="state"><h3>CHƯA CÓ ẢNH</h3><p>Ảnh sẽ được cập nhật sau.</p></div>'; return; }
      // 3 thẻ đầu trang, giống 3 thẻ môn ở Trang chủ (mỗi thẻ một màu); bấm thẻ → xuống khu ảnh đó
      var chips = albums.length > 1 ? '<div class="ga-cards">' + cards(albums, function (a) { return "#ga-" + a.id; }) + "</div>" : "";
      page.innerHTML = chips + albums.map(function (a, n) {
        return '<section class="ga-album" id="ga-' + esc(a.id) + '"><button type="button" class="btn btn-lime ga-back" data-ga-back>← BACK</button><h2>' + esc(a.title) + (a.photos.length ? ' <span class="ga-n">' + a.photos.length + " ảnh</span>" : "") + "</h2>" +
          (a.note ? '<p class="ga-note">' + esc(a.note) + "</p>" : "") +
          (!a.photos.length ? '<p class="ga-empty">CHƯA CÓ ẢNH</p>' : a.groups ? a.groups.map(function (g) {
            var start = a.photos.indexOf(a.photos.filter(function (p) { return p.group === g.title; })[0]);
            return '<h3 class="ga-sub">' + esc(g.title) + ' <span class="ga-n">' + g.photos.length + " ảnh</span></h3>" +
              (g.note ? '<p class="ga-note">' + esc(g.note) + "</p>" : "") +
              '<div class="ga-grid" data-a="' + n + '">' + g.photos.map(function (p, i) { return tile(p, start + i); }).join("") + "</div>";
          }).join("") : '<div class="ga-grid" data-a="' + n + '">' + a.photos.map(tile).join("") + "</div>") + "</section>";
      }).join("");
      H.$all(".ga-grid", page).forEach(function (g) { bind(g, flat([albums[+g.dataset.a]])); });
      // Ảnh chỉ hiện khi bấm thẻ (cô yêu cầu 11/12): chưa chọn thì chỉ thấy các thẻ; nút Back quay về các thẻ
      function pick() {
        var id = decodeURIComponent(location.hash.slice(1)), on = null;
        H.$all(".ga-album", page).forEach(function (s) { s.hidden = s.id !== id; if (!s.hidden) on = s; });
        if (on) setTimeout(function () { on.scrollIntoView({ block: "start" }); }, 30);
      }
      // nút ← QUAY LẠI: về đúng chỗ vừa bấm thẻ (Trang chủ hoặc các thẻ của trang này); mở thẳng bằng link thì về các thẻ
      var moved = false;
      window.addEventListener("hashchange", function () { moved = true; });
      page.addEventListener("click", function (e) {
        if (!e.target.closest("[data-ga-back]")) return;
        var same = document.referrer.indexOf(location.origin) === 0;
        if ((moved || same) && history.length > 1) history.back();
        else { history.replaceState(null, "", location.pathname + location.search); pick(); window.scrollTo(0, 0); }
      });
      window.addEventListener("hashchange", pick);
      pick();
    }).catch(function () {
      H.showError(page, "Không tải được thư viện ảnh. Kiểm tra mạng rồi tải lại trang.");
    });
  }
})();
