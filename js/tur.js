// Sapaan setelah login dan demo singkat sesuai peran. Semua contohnya bohongan: tidak ada yang tersimpan atau terkirim.
import { $, esc, ikon } from './util.js';
import { S, kv } from './store.js';
import { cuplikan } from './mushaf.js';
import { KURIKULUM } from './quran.js';

const baris = (nama, ket, kanan) => `<div class="baris"><div class="tur-baris"><span class="ava" aria-hidden="true">${nama[7]}</span><span><b>${nama}</b><small>${ket}</small></span></div>${kanan}</div>`;
const tb = (v, isi, kelas = '', lain = '') => `<button type="button" class="${kelas}" data-a="tur" data-v="${v}" ${lain}>${isi}</button>`;
const beres = (t) => `<p class="tur-ok" role="status">${ikon('cek')}${t}</p>`;

/* c = keadaan latihan di langkah ini. c.ok = latihannya sudah berhasil, tombol Mengerti baru bisa dipencet. */
const L = {
  halaqoh: { j: 'Mulai dari daftar santri', t: 'Santri yang belum diinput hari ini selalu ada di atas. Pencet tombol <b>+</b> di sebelah namanya.', coba: 'Coba pencet + di sebelah Contoh Ahmad.',
    p: (c) => `<div class="daftar">${baris('Contoh Ahmad', 'Al-Mulk 1–11, kemarin', tb('plus', ikon('tambah'), `tambah ${c.ok ? '' : 'tunjuk'}`, 'aria-label="Input data Contoh Ahmad"'))}${baris('Contoh Bilal', 'An-Naba\' 1–16, kemarin', `<span class="tambah">${ikon('tambah')}</span>`)}</div>`, selesai: 'Betul. Di sini nanti muncul pilihan Input data.' },
  absen: { j: 'Pilih satu dari tiga', t: '<b>Tidak hadir</b>, <b>Hadir, tidak setor</b>, atau <b>Setoran</b>. Kalau santrinya setor, hadirnya tercatat sendiri.', coba: 'Contoh: Ahmad sakit. Pencet Tidak hadir, lalu Sakit.',
    p: (c) => [['Tidak hadir', 'absen', 'Alpha, izin, sakit', ['Alpha', 'Izin', 'Sakit', 'Lainnya']], ['Hadir, tidak setor', 'hadir', 'Persiapan, ujian, belum hafal', ['Persiapan', 'Ujian', 'Belum hafal', 'Lainnya']], ['Setoran', 'buku', "Hafalan baru, murojaah, tasmi'", ['Hafalan baru', 'Murojaah', 'Tahsin', "Tasmi'"]]]
      .map(([h, i, k, o], n) => `<section class="lipat ${c.buka === n ? 'buka' : ''}">${tb('lipat', `${ikon(i)}<span><b>${h}</b><small>${k}</small></span>${ikon('bawah')}`, !n && c.buka !== 0 && !c.ok ? 'tunjuk' : '', `data-n="${n}" aria-expanded="${c.buka === n}"`)}${c.buka === n ? `<div class="lipat-isi"><div><div class="opsi">${o.map((x) => tb('alasan', `<b>${x}</b>`, x === 'Sakit' && !c.ok ? 'tunjuk' : '', `data-n="${esc(x)}" aria-pressed="${c.pilih === x}"`)).join('')}</div></div></div>` : ''}</section>`).join(''), selesai: 'Ahmad tercatat sakit hari ini.' },
  ayat: { j: 'Tandai ayatnya di mushaf', t: 'Mushafnya digeser kanan kiri seperti buku. Ketuk satu ayat, lalu pilih <b>ayat awal</b> atau <b>ayat akhir</b>. Salah pilih? Pencet <b>Hapus penanda</b>.',
    coba: (c) => (c.a ? 'Sekarang ketuk ayat akhirnya, lalu Jadikan ayat akhir.' : 'Coba ketuk ayat pertamanya, lalu Jadikan ayat awal.'), p: () => '<div class="kertas" id="tur-mushaf" lang="ar" dir="rtl"></div><div id="tur-pop"></div>', selesai: 'Ayatnya sudah ditandai, tinggal dinilai.' },
  nilai: { j: 'Kasih nilai, lalu tentukan hasilnya', t: 'Kelancaran wajib diisi. <b>Lanjut</b>: hafalannya dihitung, berikutnya ayat baru. <b>Ulangi</b>: belum dihitung, disetor lagi.', coba: (c) => (c.n ? 'Bacaannya lancar. Pencet Lanjut.' : 'Coba pilih nilainya dulu, misalnya A.'),
    p: (c) => `<div class="kartu"><div class="aspek semua"><span>Semua aspek</span><div>${['A', 'B', 'C', 'D'].map((n) => tb('nilai', n, `n${n} ${n === 'A' && !c.n ? 'tunjuk' : ''}`, `data-n="${n}" aria-pressed="${c.n === n}"`)).join('')}</div></div><div class="hasil">${tb('hasil', `${ikon('cek')}<span><b>Lanjut</b><small>Simpan, maju</small></span>`, `hLanjut ${c.n ? (c.ok ? '' : 'tunjuk') : 'belum'}`, 'data-n="Lanjut"')}${tb('hasil', `${ikon('ulang')}<span><b>Ulangi</b><small>Simpan, setor lagi</small></span>`, `hUlangi ${c.n ? '' : 'belum'}`, 'data-n="Ulangi"')}</div></div>`, selesai: (c) => (c.h === 'Ulangi' ? 'Tercatat Ulangi. Hafalannya belum dihitung, besok disetor lagi.' : 'Tercatat Lanjut. Hafalannya langsung dihitung.') },
  progres: { j: 'Lihat perkembangan dan perbaiki catatan', t: 'Pencet nama santri buat lihat target, peta juz, kehadiran, dan riwayatnya. Salah input? Pencet catatannya di riwayat, lalu <b>Ubah</b> atau <b>Hapus</b>.', coba: 'Coba pencet catatan ini.',
    p: (c) => `<div class="daftar">${tb('riwayat', '<span class="tgl"><b>24</b>Des</span><span><b>Al-Ikhlas (lengkap)</b><small>Hafalan baru · A A A A A</small></span>' + `<span class="len baik">${ikon('cek')}Lanjut</span>`, `setoran ${c.ok ? '' : 'tunjuk'}`)}</div>${c.ok ? `<div class="dua"><span class="kedua">${ikon('ubah')}Ubah</span><span class="kedua bahaya">${ikon('hapus')}Hapus</span></div>` : ''}`, selesai: 'Di sini catatannya bisa diubah atau dihapus.' },
  wa: { j: 'Kirim laporan ke orang tua', t: 'Buka menu <b>Laporan WA</b>, pencet <b>Kirim</b> di sebelah nama santri. Pesannya sudah jadi, tinggal ditekan kirim di WhatsApp.',
    p: () => `<div class="surat-wa">Assalamu'alaikum Ayah/Bunda ananda *Contoh Ahmad*.\n\nSetoran Kamis, 24 Desember:\n*Hafalan baru*: Al-Ikhlas (lengkap)\nHasil: *Lanjut*</div><span class="utama">${ikon('laporan')}Buka di WhatsApp</span>` },
  luring: { j: 'Tidak ada sinyal? Tetap bisa', t: 'Input seperti biasa. Datanya aman di HP dan terkirim sendiri begitu online. Selama garis kuning ini masih muncul, jangan keluar akun dulu.',
    p: () => `<div class="tur-luring">2 data aman di HP, dikirim begitu online</div><div class="daftar">${baris('Contoh Ahmad', 'Al-Ikhlas (lengkap) · belum terkirim', `<span class="len baik">${ikon('cek')}Lanjut</span>`)}</div>` },
  ringkasan: { j: 'Ringkasan: kondisi hari ini', t: 'Siapa yang setor, tidak hadir, dan belum diinput. Di bawahnya ada daftar santri yang perlu perhatian, misalnya lama tidak setor atau tertinggal target.',
    p: () => `<div class="kartu"><h3>Absen hari ini</h3><div class="angka4">${[[15, 'Setor'], [4, 'Tidak setor'], [2, 'Tidak hadir'], [2, 'Belum diinput']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div><p class="kecil"><b>Tidak hadir:</b> Contoh Umar (sakit), Contoh Zaid (izin).</p></div>` },
  data: { j: 'Data: musyrif dan santri', t: 'Tambah musyrif dulu, lalu santri dan pilih musyrifnya. Isi nomor WA orang tua supaya laporan langsung masuk ke chat yang benar.',
    p: () => `<div class="kartu"><div class="tur-kolom"><span>Nama lengkap<b>Contoh Ahmad</b></span><span>Musyrif<b>Ustadz Fulan</b></span><span>Nomor WA orang tua<b>08…</b></span></div><p class="info">PIN dibuat otomatis. Bagikan ke orangnya langsung, jangan di grup.</p></div>` },
  laporan: { j: 'Laporan: WA dan PDF', t: '<b>Laporan WA</b> buat orang tua, satu pesan per santri dan sudah jadi. <b>Unduh laporan PDF</b> ada di Ringkasan, buat koordinator atau yayasan.',
    p: () => `<div class="daftar">${baris('Contoh Ahmad', '4 setoran, 1 catatan absen', '<em class="kirim">Kirim</em>')}</div><span class="utama">${ikon('unduh')}Unduh laporan PDF</span>` },
  anak: { j: (s) => (s ? 'Perkembangan hafalan di satu halaman' : 'Perkembangan ananda di satu halaman'), t: 'Setoran terakhir, nilai, dan catatan musyrif ada di paling atas. A paling baik, D paling perlu dilatih. <b>Lanjut</b> artinya boleh tambah ayat baru, <b>Ulangi</b> artinya setor ulang dulu.',
    p: () => `<div class="kartu akhir"><h3>Setoran terakhir, hari ini</h3><p class="besar">Al-Ikhlas (lengkap)</p><div class="nilai-ringkas"><span class="nA"><b>A</b>Kelancaran</span><span class="nB"><b>B</b>Tajwid</span></div><span class="len baik">${ikon('cek')}Lanjut</span><blockquote>Alhamdulillah lancar, pertahankan</blockquote></div>` },
  peta: { j: 'Target dan peta 30 juz', t: 'Juz yang terisi hijau sudah dihafal. Urutannya ikut kurikulum sekolah, mulai dari juz 30.', coba: 'Coba pencet juz 30.',
    p: (c) => `<div class="kartu"><div class="peta">${KURIKULUM.slice(0, 10).map((j, i) => tb('juz', `<span>${j}</span>`, `${i ? (i === 1 ? 'ada' : '') : 'penuh'} ${!i && !c.ok ? 'tunjuk' : ''}`, `data-n="${j}" style="--f:${[100, 45][i] || 0}%"`)).join('')}</div><p class="kecil">${c.juz || 'Pencet satu juz buat lihat jumlah halamannya.'}</p></div>`, selesai: 'Begitu cara lihat isi tiap juz.' },
  riwayat: { j: 'Kehadiran dan riwayat', t: 'Kelihatan berapa hari hadir, izin, sakit, atau alpha. Semua setoran yang lama ada di menu <b>Riwayat</b>.',
    p: () => `<div class="kartu"><h3>Kehadiran 30 hari terakhir</h3><div class="tumpuk" aria-hidden="true"><i class="k1" style="flex:17"></i><i class="k2" style="flex:2"></i><i class="k4" style="flex:1"></i></div><div class="kunci-warna"><span><i class="k1"></i>Setor <b>17</b></span><span><i class="k2"></i>Tidak setor <b>2</b></span><span><i class="k4"></i>Sakit <b>1</b></span></div></div>` },
  pin: { j: 'Simpan PIN baik-baik', t: (s) => (s ? 'PIN santri dan PIN orang tua beda. Jangan dibagikan ke teman. Di sini cuma bisa melihat, jadi kalau ada data yang keliru, bilang ke musyrif.' : 'PIN orang tua dan PIN santri beda. Di sini cuma bisa melihat, jadi kalau ada data yang keliru, hubungi musyrif. Kalau kakak dan adiknya terdaftar dengan nomor WA yang sama, namanya bisa dipilih di atas.'),
    p: (c, s) => `<div class="kartu">${s ? '' : '<div class="cip"><span class="tur-cip on">Contoh Ahmad</span><span class="tur-cip">Contoh Aisyah</span></div>'}<div class="pin"><span>PIN ${s ? 'santri' : 'orang tua'}<b>••••••</b></span>${ikon('gembok')}</div></div>` }
};
const URUT = { musyrif: ['halaqoh', 'absen', 'ayat', 'nilai', 'progres', 'wa', 'luring'], admin: ['ringkasan', 'data', 'absen', 'ayat', 'nilai', 'progres', 'laporan', 'luring'], ortu: ['anak', 'peta', 'riwayat', 'pin'], santri: ['anak', 'peta', 'riwayat', 'pin'] };

/* ---------- keadaan: i = -1 sapaan, 0.. langkah, sebanyak langkah = penutup. Disimpan supaya tidak hilang kalau halaman dimuat ulang ---------- */
let D = null, c = {};
const simpan = () => kv.set('demo', D).catch(() => {});
export const lagiDemo = () => !!D;
export function mulaiDemo(i = -1) { D = { id: S.saya.id, i }; c = {}; simpan(); }
export function batalDemo() { D = null; kv.del('demo').catch(() => {}); }
export async function lanjutkanDemo() { const d = await kv.get('demo').catch(() => null); if (d && S.saya && d.id === S.saya.id) { D = d; c = {}; } }

const teks = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
export function layarDemo() {
  const urut = URUT[S.saya.peran], n = urut.length, s = S.saya.peran === 'santri', nama = `${S.saya.peran === 'ortu' ? 'Ayah/Bunda ' : ''}${esc(S.saya.nama)}`;
  if (D.i < 0) return `<div class="masuk sapa"><div class="sampul"><img class="foto" src="img/mushaf.webp" alt=""></div><div class="lembar-masuk"><header><img class="logo" src="icons/icon-192.png" alt=""><h1 tabindex="-1">Assalamu'alaikum</h1><p>${nama}</p></header>
    <p class="tengah">Selamat datang di <b>Mutabaah Tahsin Tahfizh ${esc(S.sekolah)}</b>. Sudah pernah memakai aplikasi ini sebelumnya?</p><div class="sapa-tombol">${tb('mulai', 'Belum, tunjukkan caranya', 'utama')}${tb('sudah', 'Sudah pernah', 'kedua penuh')}</div><p class="kecil tengah">Demonya ${n} langkah singkat.</p></div></div>`;
  if (D.i >= n) return `<div class="tur"><header>${garis(n, n)}</header><div class="tur-isi tur-akhir"><div class="sukses">${ikon('cek')}</div><h1 tabindex="-1">Alhamdulillah, siap dipakai</h1><p>Kalau lupa caranya, demo ini bisa dibuka lagi kapan saja di menu <b>Akun</b>.</p></div><footer>${tb('mundur', ikon('kiri'), 'bulat', 'aria-label="Langkah sebelumnya"')}${tb('selesai', 'Saya mengerti, mulai', 'utama')}</footer></div>`;
  const k = L[urut[D.i]];
  return `<div class="tur"><header>${garis(D.i, n)}<p>Demo, langkah ${D.i + 1} dari ${n}</p></header><div class="tur-isi"><h1 tabindex="-1">${teks(k.j, s)}</h1><p>${teks(k.t, s)}</p><div id="tur-pesan">${pesanLatihan(k)}</div><div class="tur-peraga" id="tur-peraga">${k.p(c, s)}</div></div><footer>${tb('mundur', ikon('kiri'), 'bulat', 'aria-label="Langkah sebelumnya"')}${tb('maju', 'Mengerti', 'utama', k.coba && !c.ok ? 'disabled' : '')}</footer></div>`;
}
const garis = (i, n) => `<div class="tur-garis" aria-hidden="true">${Array.from({ length: n }, (_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>`;
const pesanLatihan = (k) => (!k.coba ? '' : c.ok ? beres(teks(k.selesai, c)) : `<p class="tur-coba" role="status">${ikon('ubah')}${c.salah || teks(k.coba, c)}</p>`);
const kini = () => URUT[S.saya.peran][D.i];
/** Dipanggil setelah layarnya masuk ke halaman. */
export function siapkanDemo() { if (D && D.i >= 0 && kini() === 'ayat') pasangAyat(); }

/** Gambar ulang contoh dan pesannya saja, layarnya tidak loncat ke atas. */
function segarkan() {
  const k = L[kini()]; if (kini() !== 'ayat') $('#tur-peraga').innerHTML = k.p(c, S.saya.peran === 'santri');
  $('#tur-pesan').innerHTML = pesanLatihan(k); const m = $('.tur footer .utama'); if (c.ok && m.disabled) { m.disabled = false; $('#tur-pesan').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}

/* ---------- latihan menandai ayat: Al-Ikhlas di halaman 604 ---------- */
async function pasangAyat() {
  const el = $('#tur-mushaf'); if (!el) return; const w = el.clientWidth - 24;
  el.style.setProperty('--k', w + 'px'); el.style.setProperty('--b', w * .112 + 'px'); await cuplikan(el, 604, 0, 4, 'data-a="tur" data-v="ayat"'); warnai();
}
function warnai() {
  document.querySelectorAll('#tur-mushaf .ay').forEach((x) => { const i = +x.dataset.n, k = x.classList; k.toggle('awal', i === c.a); k.toggle('akhir', i === c.z); k.toggle('antara', !!c.z && i > c.a && i < c.z); k.toggle('pilih', i === c.t); });
  const p = $('#tur-pop'); if (!p) return; const t = c.t;
  p.innerHTML = t ? `<div class="m-pop"><b>Al-Ikhlas ${t - 6221}</b>${t === c.a ? '' : tb('awal', 'Jadikan ayat awal', `m-a ${c.a ? '' : 'tunjuk'}`)}${c.a && t >= c.a && t !== c.z ? tb('akhir', 'Jadikan ayat akhir', 'm-z tunjuk') : ''}${c.a ? tb('hapus', 'Hapus penanda', 'm-h') : ''}</div>` : '';
  if (t) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* ---------- tombol di dalam demo ---------- */
/** Mengembalikan true kalau layarnya perlu digambar ulang penuh. */
export function aksiDemo(d) {
  if (!D) return false; const v = d.v, pindah = (i) => { D.i = i; c = {}; simpan(); return true; };
  if (v === 'mulai') return pindah(0); if (v === 'maju') return pindah(D.i + 1); if (v === 'mundur') return pindah(D.i - 1);
  if (v === 'sudah' || v === 'selesai') { batalDemo(); return true; }
  c.salah = '';
  if (v === 'plus' || v === 'riwayat') c.ok = true;
  if (v === 'lipat') c.buka = c.buka === +d.n ? -1 : +d.n;
  if (v === 'alasan') { c.pilih = d.n; if (d.n === 'Sakit') c.ok = true; else if (!c.ok) c.salah = `Itu ${esc(d.n)}. Buat contoh ini cari Tidak hadir, lalu Sakit.`; }
  if (v === 'nilai') c.n = d.n;
  if (v === 'hasil') { if (c.n) { c.h = d.n; c.ok = true; } else c.salah = 'Nilainya dulu, baru Lanjut atau Ulangi.'; }
  if (v === 'juz') { c.juz = `Juz ${d.n}: ${d.n === '30' ? '23 dari 23' : d.n === '29' ? '9 dari 20' : '0 dari 20'} halaman`; if (d.n === '30') c.ok = true; }
  if (v === 'ayat') c.t = c.t === +d.n ? 0 : +d.n;
  if (v === 'awal') { c.a = c.t; if (c.z < c.a) c.z = 0; c.t = 0; }
  if (v === 'akhir') { c.z = c.t; c.t = 0; c.ok = true; }
  if (v === 'hapus') { c.a = c.z = c.t = 0; }
  if (kini() === 'ayat') warnai(); segarkan(); return false;
}
