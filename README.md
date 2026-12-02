# CucianKu — versi demo (web statis)

Sistem pelacakan status pesanan untuk Laundry Hemat Pasti Pass.
Versi ini **tanpa server dan tanpa database**: semua data adalah data contoh,
dan pesanan baru disimpan di browser pengguna (localStorage).

## Isi folder

| Berkas | Isi |
| --- | --- |
| `index.html` | Halaman utama: cek status cucian dengan kode pesanan (tanpa login) |
| `petugas.html` | Login, daftar pesanan, pesanan baru, ubah status, kirim WA, ringkasan pemilik |
| `assets/css/style.css` | Gaya tampilan "label laundry" |
| `assets/js/data.js` | Data contoh, aturan harga dan status, penyimpanan di browser |
| `assets/js/pelanggan.js`, `assets/js/petugas.js` | Logika tiap halaman |

Akun contoh: `petugas / petugas` dan `pemilik / pemilik`. Contoh kode: `K7Q3-M9XA`.
Halaman petugas dibuka dari tautan "Masuk petugas / pemilik" di bawah halaman cek status, atau langsung `petugas.html`.
Tombol "Kembalikan data contoh" ada di layar masuk petugas.

Tampilan dirancang untuk ponsel. Di laptop, aplikasi tampil sebagai satu kolom selebar ponsel di tengah layar.

## Menjalankan di laptop

Klik dua kali `index.html`, atau buka folder ini dengan ekstensi Live Server di VS Code.

## Online gratis dengan GitHub Pages

1. Login ke GitHub, klik **New repository**, beri nama `cucianku`, pilih **Public**, lalu **Create repository**.
2. Di halaman repositori, klik **uploading an existing file**.
3. Seret **isi** folder ini (bukan foldernya) ke halaman: `index.html`, `petugas.html`, `README.md`, dan folder `assets`.
4. Klik **Commit changes**.
5. Buka **Settings → Pages**. Pada **Source** pilih **Deploy from a branch**, branch **main**, folder **/(root)**, lalu **Save**.
6. Tunggu 1–2 menit, muat ulang halaman Settings → Pages. Alamatnya muncul di atas, bentuknya `https://NAMA-AKUN.github.io/cucianku/`.

Untuk memperbarui: upload berkas yang berubah ke repositori yang sama; GitHub Pages memperbarui situs dalam beberapa menit.

## Batasan versi demo

- Login hanya simulasi di browser, bukan pengamanan sungguhan.
- Data tidak terbagi antar perangkat: pesanan yang dicatat di laptop tidak terlihat dari HP lain.
- Versi produksi akan memakai Laravel dan MySQL sesuai dokumen panduan.
