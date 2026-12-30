// Sapaan setelah login, lalu demo di dalam aplikasinya sendiri: tombol asli disorot satu per satu.
// Selama demo aplikasi memakai data contoh di memori (S.latihan). Data asli disimpan dulu dan dikembalikan waktu selesai.
import { $, esc, hariIni, geser, akhirPekan } from './util.js';
import { S, kv, masukLatihan, keluarLatihan } from './store.js';
import { U } from './layar.js';
import { Q } from './quran.js';
import { aturPenanda, halKini, pindahHal, hapusDraf } from './form.js';

/* ---------- data contoh ---------- */
const hariSekolahLalu = (n) => { const d = []; for (let t = geser(hariIni(), -1); d.length < n; t = geser(t, -1)) if (!akhirPekan(t)) d.unshift(t); return d; };
/** sudah: catatan hari ini yang dianggap sudah dibuat, dipakai waktu mulai dari tengah demo. */
function contoh(peran, nama, sudah = []) {
  const guru = peran === 'musyrif' ? 'latihan' : 'M01', namaGuru = peran === 'musyrif' ? nama : 'Ustadz Fulan', kini = hariIni(), hari = hariSekolahLalu(24), setoran = new Map(), absen = new Map();
  const s = (id, nm, kelas, halaqoh, juzAwal) => ({ id, nama: nm, kelas, jk: 'L', halaqoh, musyrif: guru, juzAwal, hafal: { sampai: 0, ada: true }, target: {}, aktif: true, wa: '' });
  const catatS = (id, tgl, keg, dari, sampai, nilai = 'ABABA', hasil = 'Lanjut', catatan = '') => { const k = `c${setoran.size}`; setoran.set(k, { id: k, tgl, santri: id, musyrif: guru, namaMusyrif: namaGuru, keg, materi: 'quran', dari, sampai, nilai: [...nilai], hasil, catatan, ubah: setoran.size }); };
  const catatA = (id, tgl, hadir, alasan, catatan = '') => { const k = `a${absen.size}`; absen.set(k, { id: `absen-${id}-${tgl.replace(/-/g, '')}`, tgl, santri: id, musyrif: guru, namaMusyrif: namaGuru, hadir, alasan, catatan, ubah: 0 }); };
  const jalan = (id, a, z, mutu) => { const d = hari.filter((_, i) => (i * 7 + +id) % 9), n = d.length, p = (z - a + 1) / n; d.forEach((t, i) => catatS(id, t, 'Ziyadah', Math.round(a + p * i), Math.round(a + p * (i + 1)) - 1, mutu[i % mutu.length], 'Lanjut', i === n - 1 ? 'Alhamdulillah lancar, pertahankan' : '')); hari.filter((t) => !d.includes(t)).forEach((t, i) => catatA(id, t, i % 2 ? 'Hadir tidak setor' : 'Tidak hadir', i % 2 ? 'Belum siap' : 'Izin')); };
  jalan('1001', Q.juz[29], 6221, ['ABABA', 'AAAAB', 'BABBA']); jalan('1003', 5242, 5440, ['BBABB', 'ABBAB']);
  hari.slice(0, 12).forEach((t, i) => catatS('1002', t, 'Ziyadah', 5673 + i * 9, 5681 + i * 9, 'BCBBC')); catatS('1002', hari[21], 'Ziyadah', 5781, 5790, 'BBCBB'); catatA('1002', hari[22], 'Tidak hadir', 'Sakit');
  catatS('1003', kini, 'Ziyadah', 5441, 5448); catatS('1004', hari[23], 'Murojaah', 5673, 5700); catatA('1004', kini, 'Hadir tidak setor', 'Persiapan');
  if (sudah.includes('sakit')) catatA('1002', kini, 'Tidak hadir', 'Sakit'); if (sudah.includes('setor')) catatS('1001', kini, 'Ziyadah', 6222, 6225, 'AAAAA');
  const semua = [s('1001', 'Contoh Ahmad', '7A', 'Tahfizh', []), s('1002', 'Contoh Bilal', '7A', 'Tahfizh', []), s('1003', 'Contoh Hamzah', '8A', 'Tahfizh', [30]), s('1004', 'Contoh Umar', '8A', 'Tahfizh', [30])];
  if (peran === 'ortu') absen.forEach((x, k) => { if (x.tgl === hari[19]) absen.delete(k); });   // satu tanggal kosong, supaya angka merahnya kelihatan
  const wali = peran === 'ortu', libur = [{ id: 'contoh', mulai: geser(kini, 20), selesai: geser(kini, 33), ket: 'Libur semester' }];
  return { hitung: hari[18], libur, saya: wali ? { peran, id: '1001', nama: 'Contoh Ahmad' } : { peran, id: 'latihan', nama }, santri: wali ? semua.slice(0, 1) : semua, lain: peran === 'musyrif' ? [['2001', 'Contoh Aisyah', '7A'], ['2002', 'Contoh Hafshah', '8A'], ['2003', 'Contoh Maryam', '8B']].map(([id, nm, kelas]) => ({ id, nama: nm, kelas, jk: 'P', musyrif: 'M02' })) : [], musyrif: [{ id: guru, nama: namaGuru, wa: '', peran: 'musyrif', aktif: true }, { id: 'M02', nama: 'Ustadzah Fulanah', wa: '', peran: 'musyrif', aktif: true }].concat(peran === 'admin' ? [{ id: 'latihan', nama, wa: '', peran: 'admin', aktif: true }] : []), setoran, absen, terakhir: Date.now() };
}

/* ---------- langkah: sel = yang disorot, tekan = harus dipencet sendiri, hanya = tombol yang benar di dalam sorotan, hindar = jangan ditutupi gelembung, titik = bisa dimulai dari sini, d = di dalam pop up ---------- */
const kartu = (isi) => () => { const x = $(isi, $('#layar')); return x && x.closest('.kartu, section'); };
const ayat = (id) => `.rak section[data-h="604"] .ay[data-v="${id}"]`;
const absenSakit = [
  { d: 1, opsional: 1, sel: '.kosong-tgl', t: 'Tanggal yang terlewat muncul di sini. Tinggal dipencet, lalu diisi seperti biasa.' },
  { d: 1, sel: '.lipat>button[data-v="Tidak hadir"]', t: 'Pilihannya selalu tiga. Bilal tidak masuk, jadi pencet <b>Tidak hadir</b>.', tekan: 1 },
  { d: 1, sel: '[data-a=absen][data-h="Tidak hadir"][data-v=Sakit]', t: 'Pencet <b>Sakit</b>. Langsung tersimpan, tidak perlu tombol lain.', tekan: 1 },
  { d: 1, sel: '#dialog [data-a=input]', t: 'Absennya sudah tercatat. Lanjut ke santri berikutnya.', tekan: 1 }
];
const setoranBaru = (di) => [
  { titik: 1, d: 1, di, sudah: ['sakit'], siap: () => { if (!($('#dialog').open && U.input && U.input.id === '1001')) alat.bukaInput('1001'); }, sel: '.lipat>button[data-v=Setoran]', t: 'Ahmad mau setor hafalan. Pencet <b>Setoran</b>. Hadirnya nanti tercatat sendiri.', tekan: 1 },
  { d: 1, sel: '[data-a=input-keg][data-v=Ziyadah]', t: 'Ada ziyadah (hafalan baru), murojaah, tahsin, dan ujian kenaikan juz. Pencet <b>Ziyadah</b>.', tekan: 1 },
  { titik: 1, di: 'setor-1001', sudah: ['sakit'], sel: '.lembar', t: 'Ini mushaf Madinah, isinya sama dengan cetakan. Coba geser ke samping buat pindah halaman, seperti buku.', lulus: () => $('.rak') && halKini() !== 604 },
  { siap: () => { aturPenanda(0, 0); pindahHal(604); }, sel: ayat(6222), t: 'Santri mulai membaca dari ayat ini. Ketuk ayatnya.', tekan: 1 },
  { sel: '.m-pop [data-a=m-awal]', balik: 1, hindar: '.m-pop', t: 'Pencet <b>Jadikan ayat awal</b>. Biasanya ayat awal sudah terisi dari setoran terakhir.', tekan: 1 },
  { sel: ayat(6225), t: 'Sekarang ketuk ayat terakhir yang dibaca. Boleh sampai juz lain, urutannya 30, 29, 28, 27, 26, lalu 1 dan seterusnya.', tekan: 1 },
  { sel: '.m-pop [data-a=m-akhir]', balik: 1, hindar: '.m-pop', t: 'Pencet <b>Jadikan ayat akhir</b>. Kalau salah pilih, tombol <b>Hapus penanda</b> ada di bawahnya.', tekan: 1 },
  { sel: '.kisi-nilai .semua', hanya: '[data-v=A]', hindar: '#panel', t: 'Kasih nilai. Di sini semua aspek sekaligus, di kotak lain satu per satu. Coba pencet <b>A</b>.', tekan: 1 },
  { sel: '.hasil', hanya: '[data-v=Lanjut]', t: '<b>Lanjut</b>: hafalan dihitung, berikutnya ayat baru. <b>Ulangi</b>: belum dihitung, disetor lagi. Pencet <b>Lanjut</b>.', tekan: 1 },
  { d: 1, sel: '#dialog [data-a=wa-satu]', t: 'Setorannya tersimpan. Kabari orang tuanya dari sini. Coba pencet.', tekan: 1 },
  { d: 1, sel: '#dialog a.wa', t: 'Pesannya sudah jadi. Tombol ini membuka WhatsApp, lalu tinggal ditekan kirim.' }
];
const halamanSantri = [
  { titik: 1, di: 'detail-1001', sudah: ['sakit', 'setor'], sel: '.tombol3', t: 'Ini halaman tiap santri: input data, kirim laporan, dan target khusus kalau anaknya perlu target sendiri.' },
  { sel: '.rinci>div', t: 'Bar biru: target sekolah, otomatis ikut kelas dan semester santrinya. Kuning: masih ada sisa semester lalu. Hijau: hafalannya sudah lewat target semester ini.' },
  { sel: '.rinci', t: 'Sisa semester lalu dan porsi sehari dihitung sendiri dari setoran. Normalnya 5–10 baris, yang telat ditambah sampai kekejar.' },
  { sel: kartu('.peta'), t: 'Juz yang berwarna sudah dihafal, urutannya ikut kurikulum mulai juz 30. Yang hijau sudah lewat target semester ini. Di bawahnya ada capaian terakhir: juz, surat, dan ayatnya.' },
  { sel: '.riwayat .setoran', t: 'Semua catatan ada di riwayat. Salah input? Pencet catatannya.', tekan: 1 },
  { d: 1, sel: () => { const x = $('#dialog [data-a=ubah]'); return x && x.parentElement; }, t: 'Di sini catatannya bisa diubah atau dihapus.' }
];
/** Garis kuning asli, dimunculkan dengan satu data contoh yang seolah belum terkirim. */
function contohLuring(on) { S.luring = on; S.antre = new Map(on ? [['x', { id: 'x', santri: '1001', tgl: hariIni(), keg: 'Murojaah', materi: 'quran', dari: 6222, sampai: 6225, nilai: ['A', 'A', 'A', 'A', 'A'], hasil: 'Lanjut', catatan: '', ubah: 0 }]] : []); S.versi++; alat.gambar(); }
/** Balik ke halaman utama buat menjelaskan ganti tanggal, lalu laporan dan akun. */
const penutup = (utama, nama) => [
  { sel: `#nav a[href="#${utama}"]`, t: `Sekarang balik ke menu <b>${nama}</b>.`, tekan: 1 },
  { titik: 1, di: utama, sudah: ['sakit', 'setor'], sel: '.pilih-tgl', t: 'Mau lihat hari lain? Pakai panahnya, atau pencet tanggalnya. Kalau aplikasinya lama ditinggal, tanggalnya balik sendiri ke hari ini.' },
  { opsional: 1, sel: '.belum-lengkap', t: 'Ada tanggal yang lupa diisi? Semuanya terkumpul di sini. Pencet tanggalnya, lalu isi santri yang terlewat.' },
  { sel: '#nav a[href="#extra"]', t: "Mau menguji tasmi' juz'i? Pencet menu <b>Extra input</b>.", tekan: 1 },
  { titik: 1, di: 'extra', sudah: ['sakit', 'setor'], sel: 'main .daftar .baris', t: "Semua santri ada di sini, dari halaqoh mana saja. Pencet namanya, lalu pilih tasmi' 1, 3, 5 juz, atau badal." },
  { sel: '[data-a=tab-extra][data-v=hasil]', t: 'Hasilnya terkumpul di sini, lengkap dengan siapa yang menguji.' },
  { sel: '#nav a[href="#laporan"]', t: 'Sekarang buka menu <b>Laporan</b>.', tekan: 1 },
  { titik: 1, di: 'laporan', sudah: ['sakit', 'setor'], sel: 'main .daftar .baris', t: 'Satu baris satu santri. Pencet <b>Kirim</b>, pesan rekapnya sudah jadi.' },
  { sel: '#nav a[href="#akun"]', t: 'Terakhir, buka menu <b>Akun</b>.', tekan: 1 },
  { titik: 1, di: 'akun', sudah: ['sakit', 'setor'], siap: () => contohLuring(true), sel: '#status', t: 'Tidak ada sinyal? Tetap input seperti biasa. Garis kuning ini artinya datanya aman di HP dan terkirim sendiri begitu online. Selama masih ada, jangan keluar akun dulu.' },
  { siap: () => contohLuring(false), opsional: 1, sel: '#mushaf-hp', t: 'Kalau sering tanpa internet, simpan mushafnya di HP dari sini.' },
  { sel: '[data-a=ulang-demo]', t: 'Lupa caranya? Demo ini bisa diulang kapan saja dari tombol ini.' }
];
const wali = [
  { titik: 1, di: 'progres', sel: '.kepala h1', t: 'Total hafalan ananda sampai hari ini.' },
  { sel: '.kartu.akhir', t: 'Setoran terakhir, nilai, dan catatan musyrif. A paling baik, D paling perlu dilatih. <b>Lanjut</b>: boleh tambah ayat baru. <b>Ulangi</b>: setor ulang dulu.' },
  { sel: '.rinci>div', t: 'Bar biru itu target sekolah semester ini. Kalau hafalannya sudah lewat target, lebihnya nyambung hijau di bar yang sama.' },
  { sel: '.rinci', t: 'Target semester ini dan porsi setoran sehari. Semuanya dihitung otomatis dari setoran.' },
  { sel: '.peta button', t: 'Juz yang berwarna sudah dihafal, yang hijau sudah lewat target semester ini. Capaian terakhirnya ada di bawah petanya. Coba pencet <b>juz 30</b>.', tekan: 1 },
  { sel: '#ket-juz', t: 'Jumlah halaman yang sudah dihafal muncul di sini.' },
  { sel: kartu('.tumpuk'), t: 'Kehadiran 30 hari terakhir: hadir, izin, sakit, atau alpha.' },
  { sel: '#nav a[href="#riwayat"]', t: 'Sekarang buka menu <b>Riwayat</b>.', tekan: 1 },
  { titik: 1, di: 'riwayat', sel: 'main .daftar .setoran', t: 'Semua setoran dan absen ada di sini, yang terbaru paling atas. Kalau ada yang keliru, kabari musyrif ya.' },
  { opsional: 1, sel: kartu('.cip.mati'), t: 'Angka merah di menu Riwayat artinya ada hari yang belum dicatat musyrif. Tanggalnya ada di sini, dan hilang sendiri kalau sudah diisi.' },
  { sel: '#nav a[href="#akun"]', t: 'Terakhir, buka menu <b>Akun</b>.', tekan: 1 },
  { titik: 1, di: 'akun', sel: '[data-a=ulang-demo]', t: 'Lupa caranya? Ulangi demonya dari sini. PIN-nya jangan dibagikan ke orang lain ya.' }
];
const LANGKAH = {
  musyrif: [
    { titik: 1, di: 'halaqoh', sel: '.cincin4', t: 'Ringkasan halaqoh hari ini: yang sudah diinput, setor, hadir tapi tidak setor, dan tidak hadir. Daftar santrinya di bawah.' },
    { sel: '.cari-kelas', t: 'Cari nama santri dari sini. Kalau santrinya dari beberapa kelas, bisa juga ditampilkan satu kelas saja.' },
    { sel: '.tambah[data-v="1002"]', t: 'Angka merah di tombol <b>+</b> artinya jumlah tanggal yang belum diisi, seperti chat WA yang belum dibaca. Kalau sudah diisi, angkanya hilang sendiri.' },
    { sel: '.tambah[data-v="1002"]', t: 'Hari ini Contoh Bilal sakit. Pencet <b>+</b> di sebelah namanya.', tekan: 1 },
    ...absenSakit, ...setoranBaru('halaqoh'), ...halamanSantri, ...penutup('halaqoh', 'Halaqoh')],
  admin: [
    { titik: 1, di: 'ringkasan', sel: '.cincin4', t: 'Kondisi hari ini: berapa santri yang sudah diinput, setor, hadir tapi tidak setor, dan tidak hadir. Daftar santrinya ada di bawah.' },
    { sel: '.cari-kelas', t: 'Cari nama santri dari sini, atau tampilkan satu kelas saja. Bisa dipakai bareng filter musyrif.' },
    { sel: '#layar [data-a=pdf]', t: 'Unduh rekapnya jadi PDF buat koordinator atau yayasan. Periode, musyrif, dan kelasnya bisa dipilih.' },
    { sel: '.perlu', t: 'Santri yang lama tidak setor atau tertinggal target muncul di sini.' },
    { sel: '#nav a[href="#data"]', t: 'Sekarang buka menu <b>Data</b>.', tekan: 1 },
    { titik: 1, di: 'data', siap: () => { if (U.data !== 'santri') alat.tab('santri'); }, sel: 'a[href="#santri-baru"]', t: 'Tambah santri di sini, lalu pilih musyrifnya.' },
    { sel: '[data-a=tab-data][data-v=musyrif]', t: 'Daftar musyrif ada di sebelahnya. Pencet di sini.', tekan: 1 },
    { sel: '.tambah-cepat', t: 'Cukup isi nama dan nomor WA. Kode dan PIN-nya dibuat otomatis, lalu bisa langsung dikirim.' },
    { sel: '#layar .chat', t: 'Tombol ini mengirim rekap halaqoh ke musyrifnya, termasuk tanggal yang belum diisi.' },
    { sel: '[data-a=tab-data][data-v=target]', t: 'Tabel target sekolah ada di sini. Pencet <b>Target</b>.', tekan: 1 },
    { sel: '.tabel-kelas', t: 'Tiap kelas punya dua semester, dan yang lagi jalan ditandai. Pencet barisnya kalau targetnya mau diubah. Santrinya otomatis ikut sesuai kelasnya.' },
    { sel: kartu('form[data-f=porsi]'), t: 'Porsi normalnya 5–10 baris sehari. Yang telat atau masih punya sisa semester lalu otomatis ditambah.' },
    { sel: '[data-a=tab-data][data-v=libur]', t: 'Sekolah libur selain Sabtu–Minggu? Pencet <b>Libur</b>.', tekan: 1 },
    { sel: kartu('form[data-f=libur]'), t: 'Tulis libur apa dan tanggalnya. Target, grafik, laporan, dan angka merah langsung menyesuaikan di semua akun.' },
    { titik: 1, di: 'santri-1001', sel: () => { const x = $('#s-wa'); return x && x.parentElement; }, t: 'Di data santri, isi nomor WA orang tua. Tanpa ini, laporan tidak langsung masuk ke chat-nya.' },
    { sel: '#akses', t: 'PIN buat orang tuanya ada di sini. Kirim satu per satu, jangan di grup.' },
    { titik: 1, di: 'detail-1002', sel: '.tombol3 [data-a=input]', t: 'Admin juga bisa input. Contoh Bilal hari ini sakit. Pencet <b>Input data</b>.', tekan: 1 },
    ...absenSakit, ...setoranBaru('detail-1002'), ...halamanSantri, ...penutup('ringkasan', 'Ringkasan')],
  ortu: wali
};

/* ---------- keadaan: i = -1 sapaan, 0.. langkah, sebanyak langkah = penutup. Disimpan supaya bisa dilanjutkan setelah dimuat ulang ---------- */
const macet = new Set();                                                   // langkah yang tombolnya tidak ketemu
let D = null, alat = {}, jalan = false, sejak = 0, kotak = null, gelembung = null, giliran = 0;
const simpan = () => kv.set('demo', D).catch(() => {});
export const pasangAlat = (a) => { alat = a; };
export const lagiDemo = () => !!D;
export const lagiSapa = () => !!D && D.i < 0;
export function mulaiDemo() { macet.clear(); D = { id: S.saya.id, peran: S.saya.peran, nama: S.saya.nama, i: -1 }; simpan(); }
export function batalDemo() { berhenti(); D = null; kv.del('demo').catch(() => {}); }
export async function lanjutkanDemo() { const d = await kv.get('demo').catch(() => null); if (!d || !S.saya || d.id !== S.saya.id) return; if (d.peran === S.saya.peran) D = d; else mulaiDemo(); }   // sisa demo versi lama: mulai lagi dari sapaan
const daftar = () => LANGKAH[D.peran], titikKe = (i) => { while (i > 0 && !daftar()[i].titik) i--; return i; };

export const layarSapa = () => `<div class="masuk sapa"><div class="sampul"><img class="foto" src="img/mushaf.webp" alt=""><i class="pita"></i></div><div class="lembar-masuk"><header><img class="logo siap" src="icons/bisa-logo.webp" alt=""><h1 tabindex="-1">Assalamu'alaikum</h1><p>${D.peran === 'ortu' ? 'Ayah/Bunda ' : ''}${esc(D.nama)}</p></header>
  <p class="tengah">Selamat datang di <b>Mutabaah Alquran ${esc(S.sekolah)}</b>. Sudah pernah memakai aplikasi ini sebelumnya?</p><div class="sapa-tombol"><button type="button" class="utama" data-a="tur" data-v="mulai">Belum, tunjukkan caranya</button><button type="button" class="kedua penuh" data-a="tur" data-v="sudah">Sudah pernah</button></div><p class="kecil tengah">Dipandu langsung di aplikasinya, pakai data contoh.</p></div></div>`;

/** Masuk ke aplikasi dengan data contoh, mulai dari bagian terdekat sebelum langkah i. */
export async function jalankanDemo(i = D.i) {
  D.i = i >= daftar().length ? i : titikKe(Math.max(0, i)); jalan = true;
  if (!$('#tur')) { document.body.insertAdjacentHTML('beforeend', '<div id="tur"><div class="sorot"></div><div class="gelembung" role="dialog" aria-live="polite" aria-label="Demo"></div></div>'); kotak = $('#tur .sorot'); gelembung = $('#tur .gelembung'); requestAnimationFrame(ikuti); }
  await mainkan(true);
}
async function mainkan(ulang) {
  const n = daftar().length, k = daftar()[D.i], ini = ++giliran; simpan(); gelembung.hidden = true; gelembung.dataset.siap = ''; kotak.classList.add('pindah'); sejak = performance.now();
  if (!k) { if (!S.latihan) masukLatihan(contoh(D.peran, D.nama, ['sakit', 'setor'])); if ($('#dialog').open) $('#dialog').close(); isiGelembung('<b>Alhamdulillah, siap dipakai</b>Yang tadi semuanya contoh, tidak ada yang tersimpan. Setelah ini datanya asli.', 'Saya mengerti, mulai', 'selesai', n, n); return; }
  if (k.titik && ulang) { if ($('#dialog').open) $('#dialog').close(); masukLatihan(contoh(D.peran, D.nama, k.sudah)); hapusDraf(); await alat.ke(k.di); }   // draf asli tidak tersentuh: kuncinya ikut akun, dan akunnya sekarang akun contoh
  else if (k.titik && decodeURIComponent(location.hash.slice(1)) !== k.di) await alat.ke(k.di);
  if (ini !== giliran || !jalan) return;
  if (!k.d && $('#dialog').open) $('#dialog').close();
  if (k.siap) k.siap(); if (k.opsional && !cari(k)) { maju(); return; }
  isiGelembung(k.t, k.tekan ? '' : 'Mengerti', 'maju', D.i, n);
}
function isiGelembung(t, tombol, v, i, n) {
  gelembung.innerHTML = `<div class="tur-garis"><span>${i < n ? `Demo, ${i + 1} dari ${n}` : 'Demo selesai'}</span><i aria-hidden="true"><i style="width:${Math.round((i + 1) / (n + 1) * 100)}%"></i></i></div><p>${t}</p><div class="tur-tombol"><button type="button" class="tur-balik" data-a="tur" data-v="mundur">Kembali</button>${tombol ? `<button type="button" class="utama" data-a="tur" data-v="${v}">${tombol}</button>` : '<span>Pencet yang disorot</span>'}</div>`;
  gelembung.dataset.siap = '1';
}
const maju = () => { D.i++; return mainkan(); };
const cari = (k) => { const x = typeof k.sel === 'function' ? k.sel() : document.querySelector(k.sel); return x && x.getClientRects().length ? x : null; };

/* ---------- sorotan mengikuti tombolnya tiap bingkai gambar, jadi tetap pas waktu digulir atau digambar ulang ---------- */
let gulir = 0;
function ikuti() {
  if (!jalan || !kotak) return; requestAnimationFrame(ikuti);
  const k = daftar()[D.i], w = innerWidth, h = innerHeight, g = gelembung, lama = performance.now() - sejak;
  if (!g.dataset.siap) return;
  if (!k) { kotak.style.cssText = `left:${w / 2}px;top:${h / 2}px;width:0;height:0`; g.hidden = false; g.className = 'gelembung tengah-layar'; g.style.cssText = ''; return; }
  const el = cari(k);
  if (!el) {
    if (k.balik && lama > 900) { D.i -= k.balik; mainkan(); return; }      // pop up-nya tertutup: ketuk ayatnya lagi
    if (lama < 7000 || !g.hidden) return;                                 // tunggu dulu, bisa jadi mushafnya masih dimuat
    if (!macet.has(D.i)) { macet.add(D.i); sejak = performance.now(); jalankanDemo(D.i); return; }   // ulangi bagian ini sekali
    isiGelembung('Bagian ini belum bisa dibuka, mungkin internetnya lagi putus. Lanjut ke bagian berikutnya dulu.', 'Lanjut', 'lewat', D.i, daftar().length); g.hidden = false; g.className = 'gelembung tengah-layar'; g.style.cssText = '';
    return;
  }
  if (k.lulus && k.lulus() && lama > 900) { maju(); return; }
  let r = el.getBoundingClientRect(); const atas = $('#status').hidden || k.sel === '#status' ? 0 : $('#status').offsetHeight, tetap = el.closest('.simak') || (el.closest('#nav') && getComputedStyle($('#nav')).position === 'fixed');
  if (k.sel === '#status' && gulir !== giliran) { gulir = giliran; scrollTo(0, 0); }
  if (!tetap && gulir !== giliran) { gulir = giliran; if (r.top < atas + 70 || r.bottom > h - 250) { el.scrollIntoView({ block: r.height > h * .5 ? 'start' : 'center', behavior: 'instant' }); if (r.height > h * .5) scrollBy(0, -atas - 16); r = el.getBoundingClientRect(); } }
  const p = k.sel === '.lembar' ? -4 : 6, x = Math.max(4, r.left - p), y = Math.max(atas + 2, r.top - p), x2 = Math.min(w - 4, r.right + p), y2 = Math.min(h - 4, r.bottom + p), sudut = Math.min(28, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12) + Math.max(0, p);
  kotak.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, x2 - x)}px;height:${Math.max(0, y2 - y)}px;border-radius:${sudut}px`;
  kotak.classList.toggle('denyut', !!k.tekan); if (lama > 320) kotak.classList.remove('pindah');
  g.hidden = false; g.classList.remove('tengah-layar'); const j = k.hindar && $(k.hindar), jr = j && j.getBoundingClientRect(), ya = jr ? Math.min(y, jr.top) : y, yz = jr ? Math.max(y2, jr.bottom) : y2, gt = g.offsetHeight, gw = g.offsetWidth, bawah = h - yz - 14, naik = ya - atas - 14;
  const di = bawah >= gt ? 'b' : naik >= gt ? 'a' : 'dalam', sisi = Math.max(12, parseFloat(getComputedStyle(kotak.parentElement).getPropertyValue('--sisi')) || 0), kn = w - gw - sisi, tb = h - gt - 12, ta = atas + 8;
  let gy = Math.min(tb, Math.max(ta, di === 'b' ? yz + 14 : di === 'a' ? ya - gt - 14 : h)), gx = Math.min(kn, Math.max(sisi, (x + x2) / 2 - gw / 2));
  if (di === 'dalam') {                                                   // atas dan bawahnya tidak muat, misalnya HP mendatar: cari tempat yang paling sedikit menutupi sorotan
    const kx = jr ? Math.min(x, jr.left) : x, kz = jr ? Math.max(x2, jr.right) : x2, tg = Math.min(tb, Math.max(ta, (ya + yz - gt) / 2));
    const tutup = ([a, b]) => Math.max(0, Math.min(a + gw, kz) - Math.max(a, kx)) * Math.max(0, Math.min(b + gt, yz) - Math.max(b, ya)), pilih = [[gx, gy], [kn, tg], [sisi, tg], [kn, tb], [kn, ta], [sisi, tb], [sisi, ta]], paling = Math.min(...pilih.map(tutup));
    [gx, gy] = pilih.find((q) => tutup(q) <= paling * 1.1 + 1);
  }
  g.style.cssText = `left:${gx}px;top:${gy}px;--p:${Math.min(gw - 26, Math.max(26, (x + x2) / 2 - gx))}px`; g.classList.toggle('di-bawah', di === 'b'); g.classList.toggle('di-atas', di === 'a');
}

/* ---------- selama demo cuma tombol yang disorot yang bisa dipencet ---------- */
function jaga(e) {
  if (!jalan || e.target.closest('#tur')) return;
  const k = daftar()[D.i], el = k && k.tekan && !gelembung.hidden && cari(k), kena = el && el.contains(e.target) && e.target.closest('button,a,.ay') && (!k.hanya || e.target.closest(k.hanya));
  if (kena) { if (e.type === 'click') { const ini = giliran; gelembung.dataset.siap = ''; setTimeout(() => { if (ini === giliran) maju(); }, 40); } return; }
  e.preventDefault(); e.stopPropagation(); if (e.type === 'click') { gulir = 0; gelembung.classList.remove('goyang'); void gelembung.offsetWidth; gelembung.classList.add('goyang'); }
}
['click', 'mousedown', 'submit'].forEach((t) => document.addEventListener(t, jaga, true));

function berhenti() { if (S.latihan) hapusDraf(); jalan = false; giliran++; const t = $('#tur'); if (t) t.remove(); kotak = gelembung = null; if ($('#dialog').open) $('#dialog').close(); keluarLatihan(); }
/** Tombol di sapaan dan gelembung. Mengembalikan true kalau demonya berakhir atau kembali ke sapaan. */
export async function aksiTur(v) {
  if (!D) return false;
  if (v === 'lewat') { const k = daftar(), di = k[titikKe(D.i)].di, i = k.findIndex((x, j) => j > D.i && x.titik && x.di !== di); await jalankanDemo(i < 0 ? k.length : i); return false; }
  if (v === 'maju') { await maju(); return false; }
  if (v === 'mundur') { const n = daftar().length, t = titikKe(Math.min(D.i, n - 1)), ke = D.i > t ? t : t - 1; if (ke < 0) { berhenti(); D.i = -1; simpan(); return true; } await jalankanDemo(ke); return false; }
  batalDemo(); return true;                                               // sudah, selesai
}
