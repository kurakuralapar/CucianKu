/* CucianKu — halaman pelanggan: cek status dengan kode pesanan (FR-04). */
(function () {
  'use strict';
  var C = window.CucianKu;
  var S = { q: '', hasil: undefined };

  var I = {
    warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>',
    wa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 20l1.3-5A8.5 8.5 0 1 1 21 11.5z"/></svg>',
    clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };

  function render() {
    var h = S.hasil, out = '';
    out += '<div class="head"><div><h1>Cek status cucian</h1><p>Masukkan kode pesanan dari nota. Tanpa login.</p></div><span class="req">FR-04</span></div>';
    out += '<form id="f-cek" class="panel" novalidate style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="field"><label for="c-kode">Kode pesanan</label>' +
      '<input class="input mono" id="c-kode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" value="' + C.esc(S.q) + '" style="font-size:24px;text-align:center;letter-spacing:.08em;height:58px">' +
      '<p class="example" id="contoh">Contoh kode: <b>K7Q3-M9XA</b></p></div>' +
      '<button class="btn big block" type="submit">Cek status</button></form>';

    if (h === null) {
      out += '<div class="alert" role="alert" id="cek-gagal">' + I.warn + '<span>Pesanan tidak ditemukan. Periksa lagi kode di nota Anda (8 huruf/angka).</span></div>';
    }
    var x = h ? C.cari(h) : null;
    if (x) {
      out += '<article class="tag" id="label" aria-label="Label cucian ' + C.fmtKode(x.kode) + '">' +
        '<div class="code"><small>KODE PESANAN</small><b>' + C.fmtKode(x.kode) + '</b></div>' +
        '<div style="text-align:center"><span class="stamp' + (x.status === 'diambil' ? ' done' : '') + '" id="cap-publik">' + C.ST[x.status].cap + '</span></div>' +
        '<p class="upd">Diperbarui petugas pukul <b class="mono" style="color:var(--ink)">' + C.jamStatus(x) + '</b><br>' + C.ST[x.status].sub + '</p>' +
        '<div class="perf" aria-hidden="true"></div>' +
        '<dl class="kv"><dt>Layanan</dt><dd>' + C.LAYANAN[x.layanan].label + '</dd>' +
        '<dt>Jumlah mesin</dt><dd class="mono">' + x.mesin + ' mesin</dd>' +
        '<dt>Total</dt><dd class="mono" style="font-size:20px">' + C.rp(x.total) + '</dd></dl>' +
        '</article>' +
        '<p class="note">Kami kirim pesan WhatsApp saat cucian siap diambil. Buka setiap hari 08.00–21.00.</p>' +
        '<button class="btn outline block" type="button" data-act="lain">Cek kode lain</button>';
    } else {
      out += '<div class="info">' + I.wa + '<span>Kami kirim pesan WhatsApp saat cucian siap diambil.</span></div>' +
        '<div class="info">' + I.clock + '<span>Buka setiap hari 08.00–21.00.</span></div>';
    }
    out += '<p class="staff-link"><a href="petugas.html">Masuk petugas / pemilik</a></p>' +
      '<p class="foot">Data contoh, bukan data mitra.</p>';
    document.getElementById('app').innerHTML = out;
  }

  function cek() {
    C.segarkan();
    var k = C.normKode(S.q);
    S.hasil = C.cari(k) ? k : null;
    if (S.hasil) S.q = C.fmtKode(k);
    render();
    var el = document.getElementById(S.hasil ? 'label' : 'cek-gagal');
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* tautan dari pesan WhatsApp: ./#KODEPESANAN */
  function dariTautan() {
    var k = C.normKode((location.hash || '').slice(1));
    if (k.length !== 8) return false;
    S.q = C.fmtKode(k);
    S.hasil = C.cari(k) ? k : null;
    return true;
  }

  document.addEventListener('submit', function (ev) { ev.preventDefault(); if (ev.target.id === 'f-cek') cek(); });
  document.addEventListener('input', function (ev) { if (ev.target.id === 'c-kode') S.q = ev.target.value; });
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act]');
    if (t && t.getAttribute('data-act') === 'lain') {
      S.q = ''; S.hasil = undefined;
      if (location.hash) history.replaceState(null, '', location.pathname);
      render();
      document.getElementById('scroll').scrollTop = 0;
      var i = document.getElementById('c-kode'); if (i) i.focus();
    }
  });
  window.addEventListener('hashchange', function () { C.segarkan(); if (dariTautan()) render(); });
  /* status berubah di tab petugas pada browser yang sama: perbarui kartu */
  window.addEventListener('storage', function (ev) {
    if (ev.key !== C.KUNCI) return;
    C.segarkan();
    if (S.hasil) render();
  });

  dariTautan();
  render();
})();
