/* CucianKu — halaman petugas & pemilik (versi demo tanpa server).
   Login hanya simulasi di browser; pada versi produksi login dicek di server (Laravel). */
(function () {
  'use strict';
  var C = window.CucianKu;
  var LAYANAN = C.LAYANAN, ST = C.ST, ST_KEYS = C.ST_KEYS;
  var MAKS_MESIN = 12;
  var KUNCI_SESI = 'cucianku-demo-sesi';
  var AKUN = {
    petugas: { pass: 'petugas', peran: 'petugas', nama: 'Petugas' },
    pemilik: { pass: 'pemilik', peran: 'pemilik', nama: 'Pemilik' }
  };

  function kosongForm() { return { hp: '', nama: '', layanan: 'ck', mesin: 1 }; }
  var S = { user: null, screen: 'login', sel: null, lastKode: null, after: null, loginErr: '', loginUser: '', q: '', form: kosongForm(), fErr: {} };

  /* sesi login bertahan saat halaman dimuat ulang (selama tab masih terbuka) */
  function simpanSesi() {
    try {
      if (S.user) sessionStorage.setItem(KUNCI_SESI, JSON.stringify({ user: S.user, screen: S.screen, sel: S.sel }));
      else sessionStorage.removeItem(KUNCI_SESI);
    } catch (e) { /* abaikan */ }
  }
  function muatSesi() {
    try {
      var s = JSON.parse(sessionStorage.getItem(KUNCI_SESI) || 'null');
      if (s && s.user && AKUN[s.user.u]) { S.user = s.user; S.screen = s.screen || 'daftar'; S.sel = s.sel || null; }
      if (S.screen === 'sukses') S.screen = 'daftar';
    } catch (e) { /* abaikan */ }
  }

  function orders() { return C.muat(); }
  function msn(n) { return n + ' mesin'; }
  function waLink(o) {
    var teks = 'Halo ' + o.nama + ', cucian Anda di Laundry Hemat Pasti Pass sudah SIAP DIAMBIL.\n' +
      'Kode pesanan: ' + C.fmtKode(o.kode) + '\nTotal: ' + C.rp(o.total) + '\n' +
      'Cek status: ' + C.linkLacak(o.kode) + '\nBuka setiap hari 08.00–21.00. Terima kasih.';
    return 'https://wa.me/62' + o.hp.slice(1) + '?text=' + encodeURIComponent(teks);
  }
  var toastT;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 2600);
  }

  var I = {
    list: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    arrow: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    wa: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 20l1.3-5A8.5 8.5 0 1 1 21 11.5z"/></svg>',
    ext: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    check: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>'
  };

  /* ===== hak akses ===== */
  var TERLINDUNG = { daftar: 'petugas', baru: 'petugas', sukses: 'petugas', detail: 'petugas', ringkasan: 'pemilik' };
  function boleh(s) {
    var p = TERLINDUNG[s];
    if (!p) return true;
    if (!S.user) return false;
    return p === 'petugas' || S.user.peran === 'pemilik';
  }
  function go(s) {
    if (TERLINDUNG[s] && !S.user) { S.after = s; S.screen = 'login'; render(); toast('Masuk dulu untuk membuka halaman ini.'); return; }
    if (!boleh(s)) { toast('Ringkasan hanya untuk pemilik.'); s = 'daftar'; }
    S.screen = s; render();
    document.getElementById('scroll').scrollTop = 0; window.scrollTo(0, 0);
  }

  function head(j, sub, req) { return '<div class="head"><div><h1>' + j + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><span class="req">' + req + '</span></div>'; }
  function chip(s) { return '<span class="chip st-' + s + '">' + ST[s].label + '</span>'; }
  var FOOT = '<p class="foot">Data contoh, bukan data mitra.</p>';

  /* ===== layar ===== */
  function scrLogin() {
    return head('Masuk', 'Untuk petugas dan pemilik Laundry Hemat Pasti Pass.', 'FR-01 · NFR-02') +
      '<form class="panel" id="f-login" novalidate style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="field"><label for="l-user">Nama pengguna</label><input class="input" id="l-user" name="user" autocomplete="username" autocapitalize="none" value="' + C.esc(S.loginUser) + '"></div>' +
        '<div class="field"><label for="l-pass">Kata sandi</label><input class="input" id="l-pass" name="pass" type="password" autocomplete="current-password"></div>' +
        (S.loginErr ? '<div class="alert" role="alert">' + I.warn + '<span>' + S.loginErr + '</span></div>' : '') +
        '<button class="btn big block" type="submit">Masuk</button>' +
      '</form>' +
      '<div class="panel" style="background:var(--paper);border-style:dashed"><div class="lbl">Akun contoh</div><p class="hint mono" style="margin-top:4px;color:var(--ink)">petugas / petugas<br>pemilik / pemilik</p></div>' +
      '<p class="hint">Pelanggan tidak perlu masuk. Status cucian dicek di <a href="./">halaman cek status</a> dengan kode pesanan.</p>' +
      '<button class="btn ghost small" type="button" data-act="reset" id="reset" style="align-self:center">' + (S.resetSiap ? 'Tekan sekali lagi untuk menghapus pesanan baru' : 'Kembalikan data contoh') + '</button>' + FOOT;
  }

  function scrDaftar() {
    var list = orders();
    var siap = list.filter(function (o) { return o.status === 'siap'; }).length;
    var aktif = list.filter(function (o) { return o.status !== 'diambil'; }).length;
    return head('Pesanan hari ini', C.tanggal(), 'FR-01 · FR-03') +
      '<div class="strip"><span><b>' + list.length + '</b> pesanan</span><span>·</span><span><b>' + aktif + '</b> belum diambil</span><span>·</span><span><b>' + siap + '</b> siap diambil</span></div>' +
      '<button class="btn big block" type="button" data-go="baru">' + I.plus + ' Pesanan baru</button>' +
      '<div><label class="sr" for="q">Cari pesanan</label><input class="input" id="q" type="search" placeholder="Cari kode, nama, atau nomor HP" value="' + C.esc(S.q) + '" autocomplete="off"></div>' +
      '<div class="list" id="list">' + daftarHtml() + '</div>' + FOOT;
  }
  function daftarHtml() {
    var list = orders();
    var q = S.q.trim().toLowerCase(), qk = C.normKode(q), qd = C.digit(q);
    var rows = list.filter(function (o) {
      return !q || o.nama.toLowerCase().indexOf(q) > -1 || (qk.length > 1 && o.kode.indexOf(qk) > -1) || (qd.length > 2 && o.hp.indexOf(qd) > -1);
    });
    if (!rows.length) return list.length
      ? '<div class="empty"><b style="color:var(--ink)">Tidak ada pesanan yang cocok dengan “' + C.esc(S.q) + '”.</b><span>Coba kode, nama, atau sebagian nomor HP.</span><button class="btn outline small" type="button" data-act="clearq">Hapus pencarian</button></div>'
      : '<div class="empty"><b style="color:var(--ink)">Belum ada pesanan hari ini.</b></div>';
    return rows.map(function (o) {
      return '<button class="row' + (o.status === 'siap' ? ' siap' : '') + '" type="button" data-open="' + o.kode + '">' +
        '<span class="k">' + C.fmtKode(o.kode) + '</span><span style="justify-self:end">' + chip(o.status) + '</span>' +
        '<span class="n">' + C.esc(o.nama) + '</span><span class="p">' + C.rp(o.total) + '</span>' +
        '<span class="m">' + LAYANAN[o.layanan].label + ' · <span class="mono">' + msn(o.mesin) + '</span> · masuk ' + o.dibuat + '</span></button>';
    }).join('');
  }

  function scrBaru() {
    var f = S.form, e = S.fErr;
    function bad(k) { return e[k] ? ' aria-invalid="true" aria-describedby="e-' + k + '"' : ''; }
    function msg(k) { return e[k] ? '<span class="err" id="e-' + k + '">' + e[k] + '</span>' : ''; }
    return head('Pesanan baru', 'Harga dihitung otomatis dari layanan dan jumlah mesin.', 'FR-02') +
      '<form id="f-baru" novalidate style="display:flex;flex-direction:column;gap:16px">' +
        '<div class="field"><label for="b-hp">Nomor WhatsApp</label><input class="input mono" id="b-hp" type="tel" inputmode="numeric" autocomplete="off" placeholder="08xx xxxx xxxx" value="' + C.esc(f.hp) + '"' + bad('hp') + '>' + msg('hp') + '</div>' +
        '<div class="field"><label for="b-nama">Nama pelanggan</label><input class="input" id="b-nama" type="text" autocomplete="off" placeholder="mis. Bu Lilis" value="' + C.esc(f.nama) + '"' + bad('nama') + '>' + msg('nama') + '</div>' +
        '<div class="field"><span class="lbl" id="lbl-lay">Layanan</span><div class="seg" role="group" aria-labelledby="lbl-lay">' +
          '<button type="button" data-lay="c" aria-pressed="' + (f.layanan === 'c') + '"><b>Cuci saja</b><span>8.000 / mesin</span></button>' +
          '<button type="button" data-lay="k" aria-pressed="' + (f.layanan === 'k') + '"><b>Kering saja</b><span>20.000 / mesin</span></button>' +
          '<button type="button" data-lay="ck" aria-pressed="' + (f.layanan === 'ck') + '"><b>Cuci + Kering</b><span>28.000 / mesin</span></button></div></div>' +
        '<div class="field"><span class="lbl" id="lbl-mesin">Jumlah mesin</span><div class="qty" role="group" aria-labelledby="lbl-mesin">' +
          '<button type="button" data-mesin="-1" aria-label="Kurangi satu mesin"' + (f.mesin <= 1 ? ' disabled' : '') + '>−</button>' +
          '<output id="b-mesin" aria-live="polite"><b>' + f.mesin + '</b><span>mesin</span></output>' +
          '<button type="button" data-mesin="1" aria-label="Tambah satu mesin"' + (f.mesin >= MAKS_MESIN ? ' disabled' : '') + '>+</button></div>' +
          '<span class="hint">Satu mesin muat sekitar 8 kg cucian.</span></div>' +
        '<div class="nota" id="nota" aria-live="polite">' + notaHtml() + '</div>' +
        '<button class="btn big block" type="submit">Simpan pesanan</button>' +
      '</form>';
  }
  function notaHtml() {
    var f = S.form, L = LAYANAN[f.layanan], m = f.mesin;
    return '<div class="t">RINCIAN HARGA</div>' +
      '<div class="ln"><span>' + L.label + '</span><span>' + m + ' × ' + C.angka(L.per) + '</span></div>' +
      '<div class="sub">' + msn(m) + ' × ' + C.rp(L.per) + ' per mesin</div>' +
      '<div class="tot"><span>TOTAL</span><b>' + C.rp(m * L.per) + '</b></div>';
  }

  function scrSukses() {
    var o = C.cari(S.lastKode); if (!o) return scrDaftar();
    return head('Pesanan tersimpan', 'Tulis kode ini di nota dan label cucian.', 'FR-02') +
      '<div class="panel" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="display:flex;gap:12px;align-items:center"><span class="okmark">' + I.check + '</span><div><b style="font-size:17px">' + C.esc(o.nama) + '</b><div class="hint">' + LAYANAN[o.layanan].label + ' · <span class="mono">' + msn(o.mesin) + '</span> · masuk ' + o.dibuat + '</div></div></div>' +
        '<div><div class="hint" style="text-align:center;font-weight:700;letter-spacing:.12em">KODE PESANAN</div><div class="codebig" id="kode-baru">' + C.fmtKode(o.kode) + '</div></div>' +
        '<div class="nota"><div class="ln" style="margin-top:0"><span>' + LAYANAN[o.layanan].label + '</span><span>' + o.mesin + ' × ' + C.angka(LAYANAN[o.layanan].per) + '</span></div><div class="tot"><span>TOTAL</span><b>' + C.rp(o.total) + '</b></div></div>' +
      '</div>' +
      '<div class="actions">' +
        '<button class="btn big block" type="button" data-open="' + o.kode + '">Buka detail pesanan ' + I.arrow + '</button>' +
        '<a class="btn outline block" href="' + C.linkLacak(o.kode) + '" target="_blank" rel="noopener">' + I.ext + ' Lihat di halaman pelanggan</a>' +
        '<button class="btn ghost block" type="button" data-act="lagi">Catat pesanan baru lagi</button>' +
      '</div>';
  }

  function scrDetail() {
    var o = C.cari(S.sel); if (!o) return scrDaftar();
    var n = C.berikut(o), aksi = '';
    if (o.status === 'siap') {
      aksi += '<a class="btn big block yellow" id="wa-link" href="' + waLink(o) + '" target="_blank" rel="noopener" data-wa="' + o.kode + '">' + I.wa + ' Kirim WA siap diambil</a>' +
        '<p class="note">Membuka WhatsApp ke <span class="mono">+62 ' + C.fmtHp(o.hp).slice(1) + '</span> berisi kode, total, dan tautan cek status. Petugas tinggal menekan Kirim.</p>';
    }
    if (n) aksi += '<button class="btn big block' + (o.status === 'siap' ? ' outline' : '') + '" type="button" data-maju="' + o.kode + '">Ubah ke: ' + ST[n].label + ' ' + I.arrow + '</button>';
    else aksi += '<div class="panel" style="text-align:center;background:var(--muted);border-color:var(--line)"><b>Selesai.</b> Cucian sudah diambil pukul ' + C.jamStatus(o) + '.</div>';
    return '<div><button class="btn ghost small" type="button" data-go="daftar" style="padding-left:0">' + I.back + ' Daftar pesanan</button></div>' +
      head('<span class="mono" style="letter-spacing:.04em">' + C.fmtKode(o.kode) + '</span>', C.esc(o.nama) + ' · <span class="mono">' + C.fmtHp(o.hp) + '</span>', 'FR-03 · FR-05') +
      '<div style="padding:4px 0"><span class="stamp' + (o.status === 'diambil' ? ' done' : '') + '" id="cap">' + ST[o.status].cap + '</span></div>' +
      '<div class="actions">' + aksi + '</div>' +
      '<div class="panel"><dl class="kv">' +
        '<dt>Layanan</dt><dd>' + LAYANAN[o.layanan].label + '</dd>' +
        '<dt>Jumlah mesin</dt><dd class="mono">' + msn(o.mesin) + '</dd>' +
        '<dt>Total</dt><dd class="mono" style="font-size:18px">' + C.rp(o.total) + '</dd>' +
        '<dt>Urutan</dt><dd style="font-size:14px">' + C.urutan(o).map(function (k) { return ST[k].label; }).join(' → ') + '</dd>' +
      '</dl></div>' +
      '<a class="btn outline block" href="' + C.linkLacak(o.kode) + '" target="_blank" rel="noopener">' + I.ext + ' Lihat di halaman pelanggan</a>' +
      '<div class="panel"><div class="lbl" style="margin-bottom:8px">Riwayat</div><ol class="hist">' +
        o.riwayat.slice().reverse().map(function (r) { return '<li><span class="t">' + r.t + '</span><span><b>' + (ST[r.s] ? ST[r.s].label : C.esc(r.s)) + '</b> · oleh ' + C.esc(r.u) + '</span></li>'; }).join('') +
      '</ol></div>';
  }

  function scrRingkasan() {
    var list = orders();
    var omzet = list.reduce(function (a, o) { return a + o.total; }, 0);
    var hit = {}; ST_KEYS.forEach(function (k) { hit[k] = 0; }); list.forEach(function (o) { hit[o.status]++; });
    return head('Ringkasan hari ini', C.tanggal(), 'FR-06') +
      '<div class="omzet"><small>OMZET HARI INI</small><b id="omzet">' + C.rp(omzet) + '</b><span>dari <span class="mono">' + list.length + '</span> nota yang dicatat hari ini</span></div>' +
      '<div><h2 style="font-size:16px;margin-bottom:8px">Jumlah pesanan per status</h2><div class="counts">' +
        ST_KEYS.map(function (k) { return '<div>' + chip(k) + '<b id="n-' + k + '">' + hit[k] + '</b></div>'; }).join('') + '</div></div>' +
      '<div><h2 style="font-size:16px;margin-bottom:8px">Pesanan hari ini</h2><div class="sumlist">' +
        list.map(function (o) {
          return '<button type="button" data-open="' + o.kode + '"><span class="k">' + C.fmtKode(o.kode) + ' · <span style="font-family:var(--font);font-weight:600">' + C.esc(o.nama) + '</span></span><span class="p">' + C.rp(o.total) + '</span>' +
            '<span class="hint">' + LAYANAN[o.layanan].label + ' · ' + msn(o.mesin) + ' · ' + o.dibuat + '</span><span style="justify-self:end">' + chip(o.status) + '</span></button>';
        }).join('') +
        '<div class="tot"><span>Total omzet</span><span>' + C.rp(omzet) + '</span></div></div>' +
      '<p class="hint" style="margin-top:8px">Omzet = jumlah total harga semua nota yang dicatat hari ini.</p></div>' + FOOT;
  }

  /* ===== render ===== */
  var SCR = { login: scrLogin, daftar: scrDaftar, baru: scrBaru, sukses: scrSukses, detail: scrDetail, ringkasan: scrRingkasan };
  function render() {
    var masuk = !!S.user && !!TERLINDUNG[S.screen];
    document.getElementById('top').innerHTML = '<span class="logo">Cucian<span class="ku">Ku</span></span>' +
      (masuk ? '<span style="display:flex;align-items:center;gap:8px"><span class="who">Masuk sebagai<br><b>' + S.user.nama + '</b></span><button class="btn outline small" type="button" data-act="logout">Keluar</button></span>'
             : '<span class="who">Petugas &amp;<br><b>Pemilik</b></span>');
    document.getElementById('app').innerHTML = SCR[S.screen]();
    var tabs = document.getElementById('tabs');
    tabs.hidden = !masuk;
    document.body.classList.toggle('has-tabs', masuk);
    if (masuk) {
      var item = [['daftar', 'Pesanan', I.list], ['baru', 'Baru', I.plus]];
      if (S.user.peran === 'pemilik') item.unshift(['ringkasan', 'Ringkasan', I.chart]);
      var aktif = S.screen === 'sukses' ? 'baru' : (S.screen === 'detail' ? 'daftar' : S.screen);
      tabs.innerHTML = item.map(function (it) {
        return '<button type="button" data-go="' + it[0] + '"' + (aktif === it[0] ? ' aria-current="page"' : '') + '>' + it[2] + it[1] + '</button>';
      }).join('');
    }
    simpanSesi();
  }

  /* ===== aksi ===== */
  function login(u, p) {
    u = String(u || '').trim().toLowerCase(); S.loginUser = u;
    var a = AKUN[u];
    if (!u || !p) { S.loginErr = 'Isi nama pengguna dan kata sandi.'; render(); return; }
    if (!a || a.pass !== p) { S.loginErr = 'Nama pengguna atau kata sandi salah. Coba akun contoh di bawah.'; render(); return; }
    S.user = { nama: a.nama, peran: a.peran, u: u }; S.loginErr = '';
    var t = S.after && boleh(S.after) ? S.after : (a.peran === 'pemilik' ? 'ringkasan' : 'daftar');
    S.after = null; go(t); toast('Berhasil masuk sebagai ' + a.nama + '.');
  }
  function simpanBaru() {
    var f = S.form, e = {}, hp = C.digit(f.hp);
    if (!/^08\d{8,11}$/.test(hp)) e.hp = 'Nomor HP harus diawali 08 dan berisi 10–13 angka.';
    if (!f.nama.trim()) e.nama = 'Nama pelanggan wajib diisi.';
    S.fErr = e;
    if (Object.keys(e).length) { render(); var x = document.querySelector('[aria-invalid="true"]'); if (x) x.focus(); return; }
    var o = C.tambah({ nama: f.nama.trim(), hp: hp, layanan: f.layanan, mesin: f.mesin }, S.user.u);
    S.lastKode = o.kode; S.sel = o.kode; S.form = kosongForm(); S.fErr = {};
    go('sukses');
  }
  function maju(k) {
    var n = C.maju(k, S.user ? S.user.u : 'petugas');
    if (!n) return;
    render(); toast('Status diubah ke ' + ST[n].label + ' pukul ' + C.jam() + '.');
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-go],[data-act],[data-open],[data-lay],[data-maju],[data-mesin],[data-wa]');
    if (!t) return;
    if (t.hasAttribute('data-wa')) {
      C.catat(t.getAttribute('data-wa'), 'Tautan WA siap diambil dibuka', S.user ? S.user.u : 'petugas');
      setTimeout(render, 50);
      return; // tautan wa.me tetap terbuka di tab baru
    }
    if (t.hasAttribute('data-go')) { go(t.getAttribute('data-go')); return; }
    if (t.hasAttribute('data-open')) { S.sel = t.getAttribute('data-open'); go('detail'); return; }
    if (t.hasAttribute('data-maju')) { maju(t.getAttribute('data-maju')); return; }
    if (t.hasAttribute('data-mesin')) {
      S.form.mesin = Math.min(MAKS_MESIN, Math.max(1, S.form.mesin + parseInt(t.getAttribute('data-mesin'), 10)));
      document.getElementById('b-mesin').innerHTML = '<b>' + S.form.mesin + '</b><span>mesin</span>';
      document.querySelector('[data-mesin="-1"]').disabled = S.form.mesin <= 1;
      document.querySelector('[data-mesin="1"]').disabled = S.form.mesin >= MAKS_MESIN;
      document.getElementById('nota').innerHTML = notaHtml();
      return;
    }
    if (t.hasAttribute('data-lay')) {
      S.form.layanan = t.getAttribute('data-lay');
      document.querySelectorAll('[data-lay]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lay') === S.form.layanan)); });
      document.getElementById('nota').innerHTML = notaHtml();
      return;
    }
    var a = t.getAttribute('data-act');
    if (a === 'logout') { S.user = null; S.after = null; S.loginUser = ''; go('login'); toast('Anda sudah keluar.'); }
    else if (a === 'lagi') { S.form = kosongForm(); S.fErr = {}; go('baru'); }
    else if (a === 'clearq') { S.q = ''; render(); }
    else if (a === 'reset') {
      clearTimeout(S.resetT);
      if (!S.resetSiap) {
        S.resetSiap = true; render();
        S.resetT = setTimeout(function () { S.resetSiap = false; if (S.screen === 'login') render(); }, 4000);
        return;
      }
      S.resetSiap = false; C.reset(); render(); toast('Data contoh sudah dikembalikan.');
    }
  });
  document.addEventListener('input', function (ev) {
    var id = ev.target.id;
    if (id === 'q') { S.q = ev.target.value; document.getElementById('list').innerHTML = daftarHtml(); return; }
    var key = { 'b-hp': 'hp', 'b-nama': 'nama' }[id];
    if (!key) return;
    S.form[key] = ev.target.value;
    if (S.fErr[key]) {
      S.fErr[key] = ''; ev.target.removeAttribute('aria-invalid');
      var m = document.getElementById('e-' + key); if (m) m.remove();
    }
  });
  document.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = ev.target;
    if (f.id === 'f-login') login(f.elements.user.value, f.elements.pass.value);
    else if (f.id === 'f-baru') simpanBaru();
  });
  /* data berubah di tab lain (mis. data contoh dikembalikan): muat ulang daftar */
  window.addEventListener('storage', function (ev) {
    if (ev.key !== C.KUNCI) return;
    C.segarkan();
    if (S.screen !== 'baru' && S.screen !== 'login') render();
  });

  muatSesi();
  if (!boleh(S.screen)) S.screen = 'login';
  render();
})();
