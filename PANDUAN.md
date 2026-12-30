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
4. Buka santrinya, **Tampilkan PIN**, lalu **Kirim WA** ke ortu. Yang masuk ke aplikasi cuma orang tuanya, pakai NIS anaknya. Santri yang mau lihat bisa lewat HP orang tuanya.
5. Menu **Data → Target → Isi sekarang**: isi tiap santri sudah hafal sampai mana. Target sekolahnya sudah terpasang.
6. Menu **Data → Libur**: catat libur sekolah, dan cek **Tanggal mulai dipakai** di bagian bawahnya.

Buat laporan ke koordinator atau yayasan: di **Ringkasan**, pencet **PDF** di kanan atas, pilih periode, musyrif, dan kelasnya. PDF-nya berisi nama santri, jadi jangan disebar ke luar sekolah.

Santrinya banyak? Tempel langsung ke tab **Santri** di Sheet, lalu di aplikasi buka **Data → Santri → Buat PIN yang belum ada**. Aturan mengisinya:

| Kolom | Isi |
|---|---|
| NIS | Angka atau huruf tanpa spasi. Jangan diganti setelah ada setoran, nanti riwayatnya terputus |
| KODE_MUSYRIF | Kodenya, misalnya `M01`, bukan namanya |
| PIN_SANTRI | Tidak dipakai lagi, karena akun santri sudah digabung ke akun orang tua. Biarkan apa adanya |
| WA_ORTU | Satu nomor saja, misalnya `081234567890`. Saudara kandung pakai nomor yang sama, nanti ortu melihat semuanya |
| HAFAL_SAMPAI | Hafalan sebelum pakai aplikasi, dalam urutan sekolah: `At-Tariq 17`, atau `Belum ada` |
| JUZ_AWAL | Juz lain yang sudah hafal di luar urutan itu, dipisah koma, misalnya `1,2`. Boleh kosong |
| KELAS | Tulis seragam, misalnya `VII` atau `7A`. Dari sini santri ikut target sekolahnya |
| TARGET_HAL, TARGET_SAMPAI | Target khusus anak itu, isi salah satu: jumlah halaman (`20`), atau sampai mana (`Al-Mulk 30`, `Juz 29`). Boleh kosong |
| TARGET_MULAI, TARGET_SELESAI | Tanggal seperti `2027-01-31`. `31/1/2027` juga terbaca |
| TERDAFTAR | Boleh kosong. Terisi sendiri untuk santri yang ditambah lewat aplikasi, dan hari sebelum tanggal ini tidak dihitung belum diisi |

Ada isian yang salah bentuk? Aplikasi melewatinya dan menulis daftarnya di **Ringkasan** admin, di kartu "isian di Sheet perlu dibetulkan".

## Demo pengguna baru

Tiap habis login, aplikasi bertanya apakah sudah pernah memakainya. Yang belum dipandu langsung di layar aplikasinya: tombolnya disorot satu per satu sesuai perannya, pakai santri contoh. Selama demo tidak ada yang masuk Sheet. Muncul lagi hanya setelah keluar akun lalu login lagi. Bisa diulang di menu **Akun → Lihat demo lagi**.

## Input harian

Pencet **+** di sebelah nama santri, lalu pilih:

- **Tidak hadir**: Alpha, Izin, Sakit, Lainnya. Masuk ke tab **Absen**.
- **Hadir, tidak setor**: Persiapan ziyadah, Ujian kenaikan juz atau tasmi' juz'i, Belum hafal, Waktu tidak cukup, Musyrif berhalangan, Lainnya. Masuk ke tab **Absen**. Dua yang pertama tertulis sebagai ALASAN `Persiapan` dan `Ujian`. Waktu tidak cukup dan Musyrif berhalangan tertulis sebagai ALASAN `Lainnya`, dengan alasannya di kolom CATATAN.
- **Musyrif berhalangan** cukup diisi di satu santri. Habis itu ada tombol **Catat juga buat … santri lain**, yang mengisi semua santri di halaqoh itu yang belum diinput di tanggal yang sama. Kalau keliru, langsung pencet **Batalkan**.
- **Setoran**: Ziyadah, Murojaah, Tahsin, Ujian kenaikan juz. Masuk ke tab **Setoran**, dan hari itu otomatis dihitung hadir. Ujian kenaikan juz tertulis sebagai KEGIATAN `Ujian`, dari ayat pertama sampai terakhir juz itu. Lulus tertulis `Lanjut`, belum lulus tertulis `Ulangi`.
- **Satu setoran boleh lewat batas juz.** Urutannya ikut hafalan sekolah: juz 30, 29, 28, 27, 26, lalu 1 sampai 25. Jadi An-Naba' 1 sampai Al-Mumtahanah 13 berarti juz 30, juz 29, dan awal juz 28. Di menu **Isi manual** surat juga diurutkan begitu, dan panjang bacaannya langsung kelihatan sebelum dipakai. Yang urut mushaf, misalnya Al-Mulk 1 sampai An-Nas 6, tetap bisa.

Satu santri punya satu catatan absen per hari. Diisi dua kali, yang terakhir yang berlaku.

## Extra input

Menu di bawah layar buat **Tasmi' 1, 3, atau 5 juz** dan **Badal tasmi' juz'i**. Di sini musyrif bisa menguji santri dari halaqoh mana saja, karena pengujinya diacak.

1. Cari nama santrinya, pencet **Uji**, lalu pilih jenis ujiannya.
2. Pilih juznya, isi nilainya, lalu pencet **Lulus** atau **Belum lulus**.
3. Nama pengujinya terisi sendiri dari akun yang dipakai. Admin memilih sendiri siapa yang menguji.

- Tulisan **Diuji oleh …** muncul di akun musyrif santrinya, orang tua, admin, laporan WA, dan PDF. Hari itu santrinya otomatis dihitung hadir.
- Tab **Hasil ujian** berisi ujian yang sudah dicatat. Musyrif melihat yang diuji olehnya dan yang diikuti santrinya, admin melihat semuanya.
- Hasilnya cuma bisa diubah atau dihapus oleh pengujinya dan admin.
- Badal tasmi' juz'i bisa 1 sampai 5 juz sekaligus.
- Santri dari halaqoh lain cuma bisa diuji. Riwayat, nomor WA, dan targetnya tetap tidak terlihat.
- Di Sheet, nama penguji masuk ke kolom **KODE_PENGUJI** dan **DIUJI_OLEH** di ujung kanan tab **Setoran**. Kolomnya dibuat sendiri oleh aplikasi.

## Pantauan harian

Ada di halaman pertama: menu **Halaqoh** buat musyrif, menu **Ringkasan** buat admin. Isinya berapa santri yang sudah diinput, setor, hadir tapi tidak setor, dan tidak hadir, lalu daftar santrinya. Selama halamannya dibuka, datanya diperbarui sendiri tiap 1 menit.

Admin bisa memfilter per musyrif lewat deretan nama di atas. Kalau musyrifnya lebih dari 8, deretannya otomatis jadi satu tombol **Semua musyrif**: pencet, lalu cari atau pilih namanya.

**Filter kelas** ada di sebelah kolom cari, dan bisa dipakai bareng filter musyrif. Angka, daftar santri, dan target ikut kelas yang dipilih. Muncul kalau kelas santrinya lebih dari satu, dan ada juga di **Data → Santri**, **Laporan**, dan pop up PDF. `VII`, `vii`, dan `7` dianggap kelas yang sama. Kalau ada `7A` dan `7B`, pilihannya: semua kelas VII, atau salah satunya.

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

Tabel target sekolah sudah terpasang: 5 juz dalam 5 semester, semester 6 murojaah persiapan tasmi'. Tiap santri otomatis ikut sesuai kelas dan tanggalnya, tidak perlu diisi satu per satu. Naik kelas tinggal ganti kelas santrinya, sisa targetnya ikut pindah sendiri.

| Semester | Kelas | Bulan | Target |
|---|---|---|---|
| 1 | VII | November–Desember | An-Naba' 1 – Al-Ghasyiyah 26 |
| 2 | VII | Januari–Mei | Al-Fajr 1 – An-Nas 6 |
| 3 | VIII | Juli–Desember | Al-Mulk 1 – Al-Mumtahanah 13 |
| 4 | VIII | Januari–Mei | As-Saff 1 – Ar-Rahman 78, Az-Zariyat 1–30 ikut di sini |
| 5 | IX | Juli–Desember | Al-Waqi'ah 1 – Qaf 45 |
| 6 | IX | Januari–Mei | Murojaah 5 juz |

Admin bisa mengubahnya di **Data → Target**: pencet barisnya, ganti ayat atau bulannya.

**Isi hafalan awal dulu.** Aplikasi baru dipakai di tengah jalan, jadi harus dikasih tahu tiap anak sudah hafal sampai mana sebelum setorannya dicatat di sini. Buka **Data → Target → Isi sekarang**. Ada tombol buat mengisi semua anak sekelas sekaligus, lalu tinggal ubah yang belum sampai situ. Yang belum diisi tidak dihitung statusnya, dan orang tuanya tidak melihat tulisan kurang.

**Jumlah halamannya sama buat semua anak.** Di awal semester, anak yang hafalannya sudah lewat target sekolah tetap dapat jumlah halaman yang sama dengan teman sekelasnya. Yang beda cuma surat dan ayatnya: mulai dari ayat sesudah hafalan terakhirnya, ikut urutan juz 30, 29, 28, 27, 26, lalu Al-Baqarah 1 dan seterusnya. Contohnya kelas VII semester 2, jatahnya 12 halaman:

| Hafalannya sampai | Jatah semester 2 |
|---|---|
| Al-Ghasyiyah 26, pas target | Al-Fajr 1 – An-Nas 6 |
| Al-Hadid 29 | Al-Ahqaf 1 – Al-Fath 25 |
| Qaf 45 | Al-Baqarah 1–88 |

Anak seperti ini diberi label hijau **Lanjutan** di sebelah namanya. Porsi sehari, batas waktu, dan statusnya sama seperti yang lain.

Statusnya dihitung sendiri dari setoran:

- **Melebihi target** (hijau): jatah semester ini sudah selesai dan hafalannya terus bertambah.
- **Target tercapai** (biru): jatah semester ini pas selesai, belum ada tambahan.
- **Sesuai target:** selisihnya dengan jadwal paling jauh 1 halaman. Jadwalnya dibagi rata ke hari sekolah, Senin–Jumat di luar libur.
- **Tertinggal:** kurang dari jadwal semester ini.
- **Sisa semester lalu:** jatah semester sebelumnya belum selesai. Harus diselesaikan, dan ayat awal setoran berikutnya otomatis diarahkan ke situ.

Di akun orang tua, "sisa semester lalu" dan "tertinggal" ditulis "perlu kejar".

**Patokannya kelas santri yang sebenarnya.** Sejauh apa pun hafalannya, kelas dan semesternya tidak ikut maju:

- Di halaman santri ada satu bar tiap semester, cuma dua semester di kelasnya. Semester yang belum mulai sudah ditulis jatahnya, misalnya **0 dari 12 halaman**, dengan tanggal mulainya di bawah bar.
- Bar biru: jatah semester itu. Kuning: sisa semester lalu.
- Selesai duluan? Terus menambah saja. Barnya nyambung hijau, sebanyak halaman yang lewat.
- Masuk semester berikutnya, semua anak mulai lagi dari 0 dengan jatah penuh, dihitung dari hafalan terakhirnya. Yang belum selesai dibawa jadi sisa semester lalu.
- Santri baru yang masuk di tengah semester dicocokkan ke tabel sekolah dulu. Jatah sendirinya mulai semester berikutnya.
- Semester 6 semuanya murojaah.
- Al-Fatihah tidak ikut dihitung sebagai jatah, dan dianggap sudah hafal begitu setoran Al-Baqarah mulai.

**Grafik di kartu target** menunjukkan perjalanan satu semester: ujung kiri tanggal mulainya, ujung kanan batas akhirnya. Garis putus-putus jadwalnya, garis tebal hafalannya. Kuning berarti masih ada sisa semester lalu, hijau berarti sudah lewat target.

**Peta 30 juz** juga dua warna. Biru: hafalan sampai target semester ini. Hijau: tambahan yang sudah lewat target. Satu juz bisa dua warna.

Di bawah petanya ada **Capaian terakhir**: juz, surat, dan ayat terakhir yang dicapai. Yang dipakai ujung ziyadah terakhirnya. Kalau belum pernah ziyadah di aplikasi, yang dipakai ujung hafalan yang dibawa dari awal. Juznya ikut batas juz di mushaf, sama seperti petanya.

**Porsi sehari** normalnya 5–10 baris mushaf Madinah. Yang tertinggal atau masih punya sisa semester lalu, termasuk di target khususnya, ditambah 5 baris jadi 10–15 baris, sampai kekejar. Angkanya bisa diganti di **Data → Target**.

**Target khusus** buat anak yang perlu target tambahan di luar target sekolahnya. Diisi musyrif atau admin dari halaman santrinya, tombol **Target**: sampai surat dan ayat mana, atau berapa halaman, dan kapan selesainya. Yang dihitung halaman yang bertambah sejak targetnya mulai.

Santri halaqoh Tahsin yang belum punya hafalan tidak dihitung.

Kalau mau mengisi langsung di Sheet: tab **Target** isinya tabel di atas, kolom SAMPAI ditulis seperti `An-Nas 6` atau `Murojaah`. Hafalan awal di tab **Santri**, kolom HAFAL_SAMPAI, ditulis seperti `At-Tariq 17` atau `Belum ada`. Juz di luar urutan itu ditulis di JUZ_AWAL. Porsi ada di tab **Pengaturan**.

## Libur sekolah

Sabtu–Minggu otomatis libur. Libur lain dicatat admin di **Data → Libur**: tulis libur apa, tanggal mulai, dan tanggal selesai. Semua akun langsung menyesuaikan: target dan grafik tidak bertambah di hari itu, angka merah tidak menghitungnya, dan nama liburnya muncul di aplikasi, laporan WA, dan PDF. Kalau di hari libur ada yang setor, tetap bisa diinput.

Libur juga bisa ditempel langsung ke tab **Libur** di Sheet: isi MULAI, SELESAI, dan KETERANGAN, kolom ID dikosongkan. Libur yang ditempel cuma bisa diubah di Sheet.

## Yang wajib diingat

- **Jangan bagikan Sheet-nya sembarangan.** Isinya PIN dan nomor WA orang tua. Cukup admin yang punya akses.
- **Nomor WA ortu yang sama dianggap satu keluarga.** Akun ortunya bisa melihat semua anak dengan nomor itu. Jangan pakai nomor titipan, misalnya nomor musyrif atau sekolah, buat beberapa santri. Kalau ada tiga santri atau lebih yang nomornya sama, Ringkasan admin mengingatkan.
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
| Tombol Simpan abu-abu, tidak bisa dipencet | Belum ada isian yang berubah. Begitu ada yang diubah, tombolnya jadi biru. Kalau isinya dikembalikan ke semula, abu-abu lagi |
| "Jangan tutup aplikasi dulu" | Memori HP penuh atau browsernya mode privat, jadi datanya belum tersimpan di HP. Tunggu sampai terkirim |
| "Kode server perlu diganti" | Code.gs di Apps Script masih versi lama. Ikuti langkah "Kode server berubah" di atas |
| Santri tidak muncul di halaqoh | KODE_MUSYRIF kosong atau salah tulis. Cek Ringkasan admin |
| "Server belum disiapkan" | Fungsi `setup` belum dijalankan |
| "Sesi habis" | PIN baru diganti, akun dinonaktifkan, atau sudah 60 hari |
| "Terlalu banyak salah PIN" | 5 kali salah, tunggu 10 menit. Salah 30 kali dalam 6 jam, tunggunya jadi 6 jam. Lupa PIN? Admin pencet **Ganti PIN** di halaman santri atau musyrifnya, dan PIN barunya langsung bisa dipakai |
| Setoran "ditolak server" | Biasanya santrinya sudah pindah halaqoh. Cek di menu Akun |
