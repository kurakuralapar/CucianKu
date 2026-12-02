/* CucianKu — data bersama untuk semua halaman (versi demo tanpa server).
   Data disimpan di localStorage browser, jadi pesanan yang dicatat di halaman petugas
   langsung bisa dicek di halaman pelanggan pada browser yang sama. */
(function (global) {
  'use strict';

  var KUNCI = 'cucianku-demo-v1';

  var LAYANAN = {
    c:  { label: 'Cuci saja',     per: 8000 },
    k:  { label: 'Kering saja',   per: 20000 },
    ck: { label: 'Cuci + Kering', per: 28000 }
  };
  var ST = {
    diterima:    { label: 'Diterima',     cap: 'DITERIMA',           sub: 'Cucian sudah kami terima dan menunggu mesin.' },
    dicuci:      { label: 'Dicuci',       cap: 'SEDANG DICUCI',      sub: 'Cucian sedang berada di mesin cuci.' },
    dikeringkan: { label: 'Dikeringkan',  cap: 'SEDANG DIKERINGKAN', sub: 'Cucian sedang berada di mesin pengering.' },
    siap:        { label: 'Siap Diambil', cap: 'SIAP DIAMBIL',       sub: 'Silakan datang ke laundry untuk mengambil.' },
    diambil:     { label: 'Diambil',      cap: 'SUDAH DIAMBIL',      sub: 'Terima kasih sudah mencuci di sini.' }
  };
  var ST_KEYS = ['diterima', 'dicuci', 'dikeringkan', 'siap', 'diambil'];
  var ALFABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0, O, 1, I

  function seed() {
    function o(kode, nama, hp, lay, m, rw) {
      return {
        kode: kode, nama: nama, hp: hp, layanan: lay, mesin: m, total: m * LAYANAN[lay].per,
        status: rw[rw.length - 1][1], dibuat: rw[0][0],
        riwayat: rw.map(function (r) { return { t: r[0], s: r[1], u: 'petugas' }; })
      };
    }
    return [
      o('A4TR8WEN', 'Ayu', '085712349032', 'k', 1, [['12.47', 'diterima']]),
      o('K7Q3M9XA', 'Rani', '081234567890', 'ck', 2, [['12.40', 'diterima'], ['12.58', 'dicuci']]),
      o('LL5H2QPK', 'Bu Lilis', '082245673318', 'ck', 2, [['11.05', 'diterima'], ['11.10', 'dicuci'], ['12.20', 'dikeringkan']]),
      o('YG8N4VCS', 'Yoga', '087812340097', 'c', 3, [['10.50', 'diterima'], ['11.00', 'dicuci']]),
      o('F9DZ3MRT', 'Fajar', '081398762210', 'c', 1, [['09.30', 'diterima'], ['09.35', 'dicuci'], ['10.25', 'siap']]),
      o('DM6W7KHB', 'Dimas', '089612341185', 'ck', 1, [['08.15', 'diterima'], ['08.20', 'dicuci'], ['09.10', 'dikeringkan'], ['10.05', 'siap'], ['11.40', 'diambil']])
    ];
  }

  /* ---------- penyimpanan ---------- */
  var cache = null;
  function muat() {
    if (cache) return cache;
    try {
      var raw = global.localStorage.getItem(KUNCI);
      if (raw) { var d = JSON.parse(raw); if (Array.isArray(d)) { cache = d; return cache; } }
    } catch (e) { /* penyimpanan tidak tersedia: pakai data contoh di memori */ }
    cache = seed();
    return cache;
  }
  function simpan() {
    try { global.localStorage.setItem(KUNCI, JSON.stringify(cache)); } catch (e) { /* abaikan */ }
  }
  function reset() {
    cache = seed();
    simpan();
    return cache;
  }
  function segarkan() { cache = null; return muat(); }

  /* ---------- aturan bisnis ---------- */
  function cari(kode) {
    var list = muat();
    for (var i = 0; i < list.length; i++) if (list[i].kode === kode) return list[i];
    return null;
  }
  function urutan(o) {
    if (o.layanan === 'ck') return ST_KEYS.slice();
    var lewati = o.layanan === 'k' ? 'dicuci' : 'dikeringkan';
    return ST_KEYS.filter(function (k) { return k !== lewati; });
  }
  function berikut(o) {
    var u = urutan(o), i = u.indexOf(o.status);
    return i >= 0 && i < u.length - 1 ? u[i + 1] : null;
  }
  function jamStatus(o) {
    for (var i = o.riwayat.length - 1; i >= 0; i--) if (ST[o.riwayat[i].s]) return o.riwayat[i].t;
    return o.dibuat;
  }
  function buatKode() {
    var k;
    do {
      k = '';
      for (var i = 0; i < 8; i++) k += ALFABET.charAt(Math.floor(Math.random() * ALFABET.length));
    } while (cari(k));
    return k;
  }
  function tambah(data, user) {
    var t = jam();
    var o = {
      kode: buatKode(), nama: data.nama, hp: data.hp, layanan: data.layanan, mesin: data.mesin,
      total: data.mesin * LAYANAN[data.layanan].per, status: 'diterima', dibuat: t,
      riwayat: [{ t: t, s: 'diterima', u: user }]
    };
    muat().unshift(o);
    simpan();
    return o;
  }
  function maju(kode, user) {
    var o = cari(kode); if (!o) return null;
    var n = berikut(o); if (!n) return null;
    o.status = n;
    o.riwayat.push({ t: jam(), s: n, u: user });
    simpan();
    return n;
  }
  function catat(kode, keterangan, user) {
    var o = cari(kode); if (!o) return;
    o.riwayat.push({ t: jam(), s: keterangan, u: user });
    simpan();
  }

  /* ---------- format ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function jam() { var d = new Date(); return pad(d.getHours()) + '.' + pad(d.getMinutes()); }
  function angka(n) { return Math.round(n).toLocaleString('id-ID'); }
  function rp(n) { return 'Rp' + angka(n); }
  function fmtKode(k) { return k.slice(0, 4) + '-' + k.slice(4); }
  function normKode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function digit(s) { return String(s || '').replace(/\D/g, ''); }
  function fmtHp(h) { return h.slice(0, 4) + ' ' + h.slice(4, 8) + ' ' + h.slice(8); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tanggal() {
    try { return new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return ''; }
  }
  /* alamat halaman lacak untuk satu pesanan, mengikuti alamat tempat web ini di-hosting */
  function linkLacak(kode) { return new URL('./#' + kode, global.location.href).href; }

  global.CucianKu = {
    KUNCI: KUNCI, LAYANAN: LAYANAN, ST: ST, ST_KEYS: ST_KEYS,
    muat: muat, simpan: simpan, reset: reset, segarkan: segarkan,
    cari: cari, urutan: urutan, berikut: berikut, jamStatus: jamStatus, tambah: tambah, maju: maju, catat: catat,
    jam: jam, angka: angka, rp: rp, fmtKode: fmtKode, normKode: normKode, digit: digit, fmtHp: fmtHp,
    esc: esc, tanggal: tanggal, linkLacak: linkLacak
  };
})(window);
