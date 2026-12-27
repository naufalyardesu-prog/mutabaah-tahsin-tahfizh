# Mutabaah Alquran SMPIT BISA Depok

Aplikasi catatan setoran untuk musyrif, admin, orang tua, dan santri. PWA statis tanpa proses build, backend Google Apps Script + Google Sheets. Cara pasang ada di `PANDUAN.md`.

```
index.html, style.css     tampilan
config.js                 URL Apps Script (kosong = mode demo)
sw.js                     simpanan offline
js/app.js                 rute dan aksi tombol
js/layar.js, js/form.js   layar-layar, form setoran, pemilih ayat
js/store.js               data di HP, antrean offline, sinkron
js/rapi.js                merapikan isian Sheet yang diketik tangan, yang rusak dilewati
js/progres.js             hitungan hafalan, saran setoran berikutnya
js/target.js              tabel target sekolah, status, porsi sehari, target khusus, dan kalimatnya
js/absen.js               kehadiran dan tanggal yang belum diisi
js/wa.js, js/grafik.js    laporan WhatsApp, grafik
img/                      foto mushaf untuk halaman depan dan kepala layar
data/                     teks ayat dan peta 604 halaman
backend/Code.gs           server: login, hak akses, simpan
tools/                    tes backend, pembuat mode demo, penghitung baris mushaf
```

- Tes backend: `node tools/test-backend.mjs`
- Setelah mengubah `Code.gs`: `node tools/build-demo.mjs` supaya mode demo ikut baru.
- Sebelum rilis: naikkan `VERSI` di `js/util.js`, lalu `node tools/segel.mjs`. Skrip ini juga menulis sidik jari skrip kecil di `index.html` ke `Content-Security-Policy` di `vercel.json`. Kalau terlewat, skrip itu diblokir browser.
- Aplikasinya cuma boleh menghubungi alamatnya sendiri dan Google Apps Script (`connect-src` di `vercel.json`). Kalau servernya pindah ke alamat lain, tambahkan di situ.
- Coba di laptop: `python3 -m http.server 8000`, buka `http://localhost:8000`.

**Aturan hitungan hafalan:** hafalan awal (HAFAL_SAMPAI dan JUZ_AWAL) + setoran Ziyadah yang hasilnya Lanjut. Ujian kenaikan juz tidak menambah hafalan. Ayat yang disetor dua kali dihitung sekali.

**Halaman dan baris** dihitung dari tata letak mushaf Madinah. Tiap ayat punya jumlah baris di `data/meta.json`, dibuat `tools/hitung-baris.mjs` dari `data/mushaf.json`.

**Rentang ayat:** disimpan sebagai dua nomor ayat (1–6236). Kalau nomor akhirnya lebih kecil, rentangnya lewat batas juz menurut urutan sekolah (30, 29, 28, 27, 26, 1–25). Jangan dihitung dengan `sampai - dari`, pakai `potongan()` di `js/quran.js` atau `jumlahAyat_()` di `Code.gs`. Server sebelum versi 7 menolaknya, jadi aplikasi memecahnya satu baris per juz.

**Aturan target:** tabel target sekolah ada di tab Target, satu baris per semester. Isi bawaannya di `js/target.js` dan `backend/Code.gs`, dua-duanya harus sama. Semester santri dihitung dari kelas dan tanggal. Status "sisa semester lalu" (di kode namanya `hutang`) = masih ada bagian semester sebelumnya yang belum hafal. Urutan hafalannya per surat (`RUAS` di `js/quran.js`), jadi Az-Zariyat 1–30 dihafal bareng juz 27. Target khusus anak ada di kolom TARGET_* tab Santri. Status dan porsi tidak disimpan, selalu dihitung ulang.

**Hari sekolah** dihitung di satu tempat, `js/util.js`. Libur dari server dipasang `js/store.js`, jadi target, grafik, angka merah, WA, dan PDF selalu sama.

**Sumber:** huruf dan ornamen mushaf (`mushaf/`, `fonts/qcf-bsml.woff2`) adalah font QCF milik King Fahd Glorious Qur'an Printing Complex, disalin apa adanya lewat [mushaf-layout](https://github.com/zonetecde/mushaf-layout), hak cipta tetap milik mereka. Susunan baris per halaman (`data/mushaf.json`) dari repo yang sama, dicek silang dengan [qpc-fonts](https://github.com/nuqayah/qpc-fonts). Tiga halaman di data sumbernya salah patah baris atau kurang penanda ayat (177, 254, 443) dan sudah dibetulkan sesuai cetakan. Teks cadangan Al-Qur'an dari The Noble Qur'an Encyclopedia lewat [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0), kode tanwin disesuaikan ke Unicode baku. Pembagian halaman dan juz dari [quran-meta](https://www.npmjs.com/package/quran-meta) (MIT). Font Amiri Quran dan Poppins (OFL). Laporan PDF dibuat di HP dengan [jsPDF](https://github.com/parallax/jsPDF) 4.2.1 (MIT). Foto sampul: suasananya dari foto referensi, isi dua halamannya diganti teks asli halaman 598 dan 599 dari data aplikasi.
