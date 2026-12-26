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
js/target.js              target kelas dan target khusus: siapa yang kena, status, kalimatnya
js/absen.js               kehadiran dan tanggal yang belum diisi
js/wa.js, js/grafik.js    laporan WhatsApp, grafik
img/                      foto mushaf untuk halaman depan dan kepala layar
data/                     teks ayat dan peta 604 halaman
backend/Code.gs           server: login, hak akses, simpan
tools/                    tes backend dan pembuat mode demo
```

- Tes backend: `node tools/test-backend.mjs`
- Setelah mengubah `Code.gs`: `node tools/build-demo.mjs` supaya mode demo ikut baru.
- Coba di laptop: `python3 -m http.server 8000`, buka `http://localhost:8000`.

**Aturan hitungan hafalan:** juz awal + setoran Ziyadah yang hasilnya Lanjut. Ujian kenaikan juz tidak menambah hafalan. Ayat yang disetor dua kali dihitung sekali.

**Aturan target:** ada dua, target kelas (tab Target) dan target khusus anak (kolom TARGET_* di tab Santri). Isinya jumlah halaman atau ayat terakhir, dibagi rata ke hari sekolah, Senin–Jumat di luar tab Libur. Statusnya tidak disimpan, selalu dihitung di `js/target.js` dari selisih hafalan dengan jadwal. Batas wajarnya 15% dari target, paling banyak 1 halaman.

**Hari sekolah** dihitung di satu tempat, `js/util.js`. Libur dari server dipasang `js/store.js`, jadi target, grafik, angka merah, WA, dan PDF selalu sama.

**Sumber:** huruf dan ornamen mushaf (`mushaf/`, `fonts/qcf-bsml.woff2`) adalah font QCF milik King Fahd Glorious Qur'an Printing Complex, disalin apa adanya lewat [mushaf-layout](https://github.com/zonetecde/mushaf-layout), hak cipta tetap milik mereka. Susunan baris per halaman (`data/mushaf.json`) dari repo yang sama, dicek silang dengan [qpc-fonts](https://github.com/nuqayah/qpc-fonts). Tiga halaman di data sumbernya salah patah baris atau kurang penanda ayat (177, 254, 443) dan sudah dibetulkan sesuai cetakan. Teks cadangan Al-Qur'an dari The Noble Qur'an Encyclopedia lewat [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0), kode tanwin disesuaikan ke Unicode baku. Pembagian halaman dan juz dari [quran-meta](https://www.npmjs.com/package/quran-meta) (MIT). Font Amiri Quran dan Poppins (OFL). Laporan PDF dibuat di HP dengan [jsPDF](https://github.com/parallax/jsPDF) 4.2.1 (MIT). Foto sampul: suasananya dari foto referensi, isi dua halamannya diganti teks asli halaman 598 dan 599 dari data aplikasi.
