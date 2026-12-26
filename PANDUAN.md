# Panduan pasang Mutabaah Alquran

Butuh laptop, akun Google sekolah, dan akun Vercel. Kerjakan urut.

## 1. Siapkan Google Sheet

1. Buat Google Sheet baru, kasih nama **Mutabaah Alquran SMPIT BISA Depok**.
2. Buka **Ekstensi → Apps Script**. Hapus isi editornya, tempel seluruh isi `backend/Code.gs`, lalu simpan.
3. Di atas editor, pilih fungsi **setup**, klik **Jalankan**, lalu izinkan aksesnya.
4. Balik ke Sheet. Sekarang ada tab Musyrif, Santri, Setoran, Absen, Libur, Target, dan Pengaturan. Di tab **Musyrif** ada akun `A01`, catat PIN-nya.

## 2. Terbitkan backend

1. Di Apps Script: **Deploy → Deployment baru → Aplikasi web**.
2. Jalankan sebagai: **Saya**. Yang memiliki akses: **Siapa saja**. Klik **Deploy**.
3. Salin URL yang ujungnya `/exec`. Buka di browser, harus muncul `"siap":true`.
4. Buka `config.js`, tempel URL itu di antara tanda kutip. Mode demo otomatis mati.

"Siapa saja" di sini artinya alamatnya bisa dipanggil dari aplikasi. Datanya tetap dikunci pakai kode dan PIN.

## 3. Terbitkan aplikasi di Vercel

1. Upload folder ini ke repo GitHub baru. Pakai repo **public** kalau Vercel-nya paket gratis (Hobby) dan yang push bukan akun pemilik Vercel, karena paket itu menolak commit orang lain di repo private. Kode ini tidak berisi data santri.
2. Di Vercel: **Add New → Project**, pilih reponya. Framework: **Other**. Kolom build dikosongkan. Klik **Deploy**.
3. Salin link Vercel-nya ke tab **Pengaturan**, baris `URL_APLIKASI`.

## 4. Isi data

1. Buka link Vercel, masuk pakai `A01` dan PIN tadi.
2. Menu **Data → Musyrif**: tambah musyrif.
3. Menu **Data → Santri**: tambah santri, pilih musyrifnya, centang juz yang sudah hafal.
4. Buka santrinya, **Tampilkan PIN**, lalu **Kirim WA** ke ortu.
5. Menu **Data → Target**: isi target hafalan tiap kelas, sekali per semester.
6. Menu **Data → Libur**: catat libur sekolah, dan cek **Tanggal mulai dipakai** di bagian bawahnya.

Buat laporan ke koordinator atau yayasan: di **Ringkasan**, pencet **PDF** di kanan atas, pilih periode dan musyrifnya. PDF-nya berisi nama santri, jadi jangan disebar ke luar sekolah.

Santrinya banyak? Tempel langsung ke tab **Santri** di Sheet, lalu di aplikasi buka **Data → Santri → Buat PIN yang belum ada**. Aturan mengisinya:

| Kolom | Isi |
|---|---|
| NIS | Angka atau huruf tanpa spasi. Jangan diganti setelah ada setoran, nanti riwayatnya terputus |
| KODE_MUSYRIF | Kodenya, misalnya `M01`, bukan namanya |
| WA_ORTU | Satu nomor saja, misalnya `081234567890`. Saudara kandung pakai nomor yang sama, nanti ortu melihat semuanya |
| JUZ_AWAL | Nomor juz dipisah koma, misalnya `29,30` |
| KELAS | Tulis seragam, misalnya `VII` atau `7A`. Dari sini santri ikut target kelasnya |
| TARGET_HAL, TARGET_SAMPAI | Target khusus anak itu, isi salah satu: jumlah halaman (`20`), atau sampai mana (`Al-Mulk 30`, `Juz 29`). Boleh kosong |
| TARGET_MULAI, TARGET_SELESAI | Tanggal seperti `2027-01-31`. `31/1/2027` juga terbaca |
| TERDAFTAR | Boleh kosong. Terisi sendiri untuk santri yang ditambah lewat aplikasi, dan hari sebelum tanggal ini tidak dihitung belum diisi |

Ada isian yang salah bentuk? Aplikasi melewatinya dan menulis daftarnya di **Ringkasan** admin, di kartu "isian di Sheet perlu dibetulkan".

## Demo pengguna baru

Tiap habis login, aplikasi bertanya apakah sudah pernah memakainya. Yang belum dipandu langsung di layar aplikasinya: tombolnya disorot satu per satu sesuai perannya, pakai santri contoh. Selama demo tidak ada yang masuk Sheet. Muncul lagi hanya setelah keluar akun lalu login lagi. Bisa diulang di menu **Akun → Lihat demo lagi**.

## Input harian

Pencet **+** di sebelah nama santri, lalu pilih:

- **Tidak hadir**: Alpha, Izin, Sakit, Lainnya. Masuk ke tab **Absen**.
- **Hadir, tidak setor**: Persiapan, Ujian, Belum hafal, Waktu tidak cukup, Lainnya. Masuk ke tab **Absen**. Waktu tidak cukup tertulis sebagai ALASAN `Lainnya` dengan CATATAN `Waktu tidak cukup`.
- **Setoran**: Ziyadah, Murojaah, Tahsin, Ujian kenaikan juz, Tasmi' 1, 3, atau 5 juz. Masuk ke tab **Setoran**, dan hari itu otomatis dihitung hadir. Ujian kenaikan juz tertulis sebagai KEGIATAN `Ujian`, dari ayat pertama sampai terakhir juz itu. Lulus tertulis `Lanjut`, belum lulus tertulis `Ulangi`.

Satu santri punya satu catatan absen per hari. Diisi dua kali, yang terakhir yang berlaku.

## Pantauan harian

Ada di halaman pertama: menu **Halaqoh** buat musyrif, menu **Ringkasan** buat admin. Isinya berapa santri yang sudah diinput, setor, hadir tapi tidak setor, dan tidak hadir, lalu daftar santrinya. Selama halamannya dibuka, datanya diperbarui sendiri tiap 1 menit.

- **Lihat hari lain:** pakai panah, atau pencet tanggalnya. Garis kuning muncul supaya tidak salah input tanggal. Kalau aplikasinya ditinggal lebih dari 5 menit, tanggalnya balik sendiri ke hari ini.
- **Halaqoh:** admin bisa memilih halaqoh, yaitu kelompok santri per musyrif. Musyrif cuma melihat halaqohnya sendiri.
- **Admin** juga melihat santri yang perlu perhatian, dan tombol **PDF** di kanan atas.

## Angka merah

Artinya jumlah hari sekolah yang belum ada catatannya sama sekali, baik setoran maupun absen. Begitu diisi, angkanya hilang.

| Akun | Letaknya | Hari ini |
|---|---|---|
| Musyrif | Di tombol **+** tiap santri, dan di menu Halaqoh (jumlah tanggal yang belum lengkap) | Langsung dihitung |
| Orang tua | Di menu Riwayat, tanggalnya ditulis di dalamnya | Baru dihitung besoknya |

Admin tidak diberi angka merah, tapi daftar tanggal yang belum lengkap ada di Ringkasan. Hitungannya mulai dari `HITUNG_MULAI` di tab **Pengaturan**, yang bisa diganti di **Data → Libur**, kartu **Tanggal mulai dipakai**.

## Target hafalan

Targetnya diisi sendiri, statusnya dihitung aplikasi dari setoran yang masuk.

- **Target kelas:** diisi admin di **Data → Target**. Pilih kelasnya, masa targetnya, lalu isi salah satu: sampai surat dan ayat mana, atau berapa halaman. Semua santri di kelas itu otomatis ikut. Ganti semester? Tambah target baru, yang lama tidak perlu dihapus.
- **Target khusus:** buat anak yang perlu target sendiri, misalnya per pekan atau per bulan. Diisi musyrif atau admin dari halaman santrinya, tombol **Target**. Target kelasnya tetap jalan dan tetap kelihatan.

| Cara mengisi | Yang dihitung |
|---|---|
| Sampai surat | Seluruh hafalan sampai ayat itu, urut kurikulum: juz 30, 29, 28, 27, 26, lalu 1, 2, dan seterusnya. Juz awal ikut dihitung |
| Jumlah halaman | Ziyadah yang bertambah selama masa targetnya, dari posisi anaknya masing-masing |

Target dibagi rata ke hari sekolah, yaitu Senin–Jumat di luar libur, lalu dibandingkan dengan setorannya:

- **Melebihi target:** lebih cepat dari jadwal, atau sudah lewat targetnya.
- **Sesuai target:** selisihnya masih wajar, paling jauh 1 halaman. Target yang kecil batasnya lebih ketat, 15% dari targetnya.
- **Tertinggal:** kurang dari jadwal. Di akun orang tua tulisannya "Perlu kejar … halaman".

**Isi juz awal dulu** sebelum memakai target sampai surat. Kalau kosong, anak yang sebenarnya sudah hafal terbaca mulai dari nol. Namanya muncul di **Data → Target**.

Santri halaqoh Tahsin yang belum punya hafalan tidak dihitung. Target kelas juga bisa ditempel ke tab **Target** di Sheet: isi KELAS, MULAI, SELESAI, lalu HALAMAN atau SAMPAI (`Al-Mursalat 50` atau `Juz 29`), kolom ID dikosongkan.

## Libur sekolah

Sabtu–Minggu otomatis libur. Libur lain dicatat admin di **Data → Libur**: tulis libur apa, tanggal mulai, dan tanggal selesai. Semua akun langsung menyesuaikan: target dan grafik tidak bertambah di hari itu, angka merah tidak menghitungnya, dan nama liburnya muncul di aplikasi, laporan WA, dan PDF. Kalau di hari libur ada yang setor, tetap bisa diinput.

Libur juga bisa ditempel langsung ke tab **Libur** di Sheet: isi MULAI, SELESAI, dan KETERANGAN, kolom ID dikosongkan. Libur yang ditempel cuma bisa diubah di Sheet.

## Yang wajib diingat

- **Jangan bagikan Sheet-nya sembarangan.** Isinya PIN dan nomor WA orang tua. Cukup admin yang punya akses.
- **Code.gs diubah?** Deploy ulang lewat **Kelola deployment → Edit → Versi baru**. Jangan bikin deployment baru, nanti URL-nya ganti.
- **Kode server (Code.gs) berubah?** Buka Sheet, **Ekstensi → Apps Script**, ganti seluruh isinya dengan `backend/Code.gs` yang baru, simpan. Lalu **Deploy → Kelola deployment → ikon pensil → Versi: Versi baru → Deploy**. Jangan bikin deployment baru, nanti alamatnya beda. Tab dan kolom yang kurang ditambah sendiri di pemakaian pertama. Cek alamat `/exec`: angka `versi` harus ikut naik.
- **File tampilan diubah?** Naikkan `VERSI` di `js/util.js`, lalu jalankan `node tools/segel.mjs`. HP yang sudah pasang akan ganti versi sendiri. Versi yang lagi dipakai kelihatan di menu **Akun**, paling bawah.
- **Judul kolom di Sheet jangan diganti.** Urutannya boleh digeser.
- **Tab Setoran dan Absen jangan diedit atau dihapus langsung di Sheet.** Ubah dan hapus lewat aplikasi, supaya semua HP ikut berubah. Kalau telanjur, HP yang sudah pernah membukanya harus keluar akun lalu masuk lagi.
- **Tashih teks mushaf** oleh ustadz sebelum dipakai rutin.

## Kalau ada masalah

| Gejala | Penyebab |
|---|---|
| "Server lagi sibuk" | Google lagi penuh, dicoba lagi sendiri. Kalau terus-terusan: URL di `config.js` salah, atau akses deployment bukan "Siapa saja" |
| "Tanggal atau jam HP ini salah" | Nyalakan tanggal dan jam otomatis di pengaturan HP. Yang telanjur dicatat, betulkan tanggalnya di riwayat santri |
| "Jangan tutup aplikasi dulu" | Memori HP penuh atau browsernya mode privat, jadi datanya belum tersimpan di HP. Tunggu sampai terkirim |
| "Kode server perlu diganti" | Code.gs di Apps Script masih versi lama. Ikuti langkah "Kode server berubah" di atas |
| Santri tidak muncul di halaqoh | KODE_MUSYRIF kosong atau salah tulis. Cek Ringkasan admin |
| "Server belum disiapkan" | Fungsi `setup` belum dijalankan |
| "Sesi habis" | PIN baru diganti, akun dinonaktifkan, atau sudah 60 hari |
| "Terlalu banyak salah PIN" | 5 kali salah, tunggu 10 menit |
| Setoran "ditolak server" | Biasanya santrinya sudah pindah halaqoh. Cek di menu Akun |
