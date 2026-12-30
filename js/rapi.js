// Rapikan data dari Sheet sebelum dipakai. Admin boleh mengetik langsung di Sheet, jadi bentuknya bisa macam-macam:
// yang masih terbaca dibetulkan, yang tidak terbaca dilewati dan dilaporkan ke admin. Satu isian salah tidak boleh bikin layar kosong.
import { nomorWA } from './util.js';
import { sahRentang } from './quran.js';
import { KEG } from './kegiatan.js';

const BULAN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
/** 2027-1-5, 5/1/2027, 5-1-2027, atau 5 Januari 2027 jadi 2027-01-05. Tidak terbaca: ''. */
export function tglRapi(t) {
  const s = String(t ?? '').trim().toLowerCase(), a = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s), b = a ? null : /^(\d{1,2})[-/.\s]+(\d{1,2}|[a-z]{3,9})[-/.\s]+(\d{4})$/.exec(s);
  if (!a && !b) return '';
  const [y, bln, h] = a ? [+a[1], +a[2], +a[3]] : [+b[3], +b[2] || BULAN[b[2].slice(0, 3)] || 0, +b[1]], d = new Date(Date.UTC(y, bln - 1, h));
  return y > 2000 && y < 2100 && d.getUTCMonth() === bln - 1 && d.getUTCDate() === h ? d.toISOString().slice(0, 10) : '';
}
const cocok = (daftar, x) => daftar.find((v) => v.toLowerCase() === String(x ?? '').trim().toLowerCase());

/** Isi target: sampai ayat tertentu, atau jumlah halaman. Kosong atau tidak terbaca: null, alasannya ditulis ke `salah`. */
function isiTarget(t, siapa, [K_HAL, K_SAMPAI, K_MULAI, K_SELESAI], salah) {
  const sampai = +t.sampai || 0, hal = sampai ? 0 : Math.round((+t.hal || 0) * 10) / 10, mulai = tglRapi(t.mulai), selesai = tglRapi(t.selesai); if (!sampai && !hal && !t.teks) return null;
  const g = t.teks && !sampai ? `${K_SAMPAI} tidak terbaca, tulis seperti Al-Mulk 30 atau Juz 29` : sampai ? '' : hal < 0 || hal > 604 ? `${K_HAL} harus 1 sampai 604` : '';
  const masalah = g || (!mulai || !selesai ? 'tanggal target kosong atau tidak terbaca, tulis seperti 2027-01-31' : selesai < mulai ? `${K_SELESAI} harus setelah ${K_MULAI}` : '');
  if (masalah) { salah.push(`${siapa}: ${masalah}`); return null; }
  return { hal, sampai, mulai, selesai };
}
/** Tabel target sekolah, satu isi per semester. Baris yang tidak terbaca atau tidak ada: null, dan yang dipakai isi bawaannya. */
export function rapiTabel(daftar, salah = []) {
  const bulan = (x) => { const s = String(x ?? '').trim().toLowerCase(), n = +s || BULAN[s.slice(0, 3)] || 0; return n >= 1 && n <= 12 ? n : 0; };
  return [1, 2, 3, 4, 5, 6].map((n) => {
    const r = (daftar || []).find((x) => +x.n === n), awal = n % 2 ? 7 : 1; if (!r) return null;
    const dari = bulan(r.dari), ke = bulan(r.ke), teks = String(r.teks ?? '').trim(), siapa = `Tab Target, semester ${n}`;
    if (!(dari >= awal && ke <= awal + 5 && dari <= ke)) { salah.push(`${siapa}: MULAI dan SELESAI diisi nama bulan, antara ${awal === 7 ? 'Juli dan Desember' : 'Januari dan Juni'}`); return null; }
    if (!r.sampai && !/^muroja/i.test(teks)) { salah.push(`${siapa}: SAMPAI tidak terbaca, tulis seperti An-Nas 6 atau Murojaah`); return null; }
    return { dari, ke, sampai: r.sampai || 0 };
  });
}
/** Porsi setoran sehari dalam baris. Isian yang janggal diganti 5–10 baris, tambah 5 kalau telat. */
export function rapiPorsi(p, salah = []) {
  const { min = 0, maks = 0, tambah = 0 } = p || {}, bulat = (x) => Number.isInteger(x) && x <= 60; if (!p) return null;
  if (bulat(min) && bulat(maks) && bulat(tambah) && min >= 1 && maks >= min && tambah >= 0) return { min, maks, tambah };
  salah.push('Tab Pengaturan: PORSI_MIN, PORSI_MAKS, dan PORSI_TAMBAHAN harus angka baris, misalnya 5, 10, dan 5'); return null;
}
/** Hafalan sebelum pakai aplikasi. ada: kolomnya sudah diisi, termasuk "Belum ada". */
function hafalAwal(h, nama, salah) {
  const teks = String((h && h.teks) ?? '').trim(), sampai = +(h && h.sampai) || 0, nol = /^(belum|tidak|0|-)/i.test(teks);
  if (teks && !sampai && !nol) salah.push(`${nama}: HAFAL_SAMPAI tidak terbaca, tulis seperti Al-Ghasyiyah 26 atau Belum ada`);
  return { sampai, ada: !!(sampai || (teks && nol)) };
}

/** Mengembalikan santri yang sudah rapi. Isian yang salah ditulis ke `salah` sebagai kalimat pendek buat admin. */
export function rapiSantri(s, salah = []) {
  const nama = String(s.nama || '').trim() || `NIS ${s.id}`, target = isiTarget(s.target || {}, nama, ['TARGET_HAL', 'TARGET_SAMPAI', 'TARGET_MULAI', 'TARGET_SELESAI'], salah) || { hal: 0, sampai: 0, mulai: '', selesai: '' };
  if (!s.nama) salah.push(`${nama}: namanya kosong`);
  if (!/^[A-Za-z0-9.-]{1,40}$/.test(s.id)) salah.push(`${nama}: NIS cuma boleh angka, huruf, titik, dan strip`);
  if (s.wa) { const n = nomorWA(s.wa).length; if (n < 10 || n > 15) salah.push(`${nama}: nomor WA orang tua belum benar, isi satu nomor saja`); }
  return { ...s, nama, kelas: String(s.kelas || ''), halaqoh: /tahsin/i.test(s.halaqoh) ? 'Tahsin' : 'Tahfizh', juzAwal: s.juzAwal || [], hafal: s.hafal && 'ada' in s.hafal ? s.hafal : hafalAwal(s.hafal, nama, salah), target, terdaftar: tglRapi(s.terdaftar) };
}

/** Santri halaqoh lain, yang diketahui cuma nama, kelas, dan musyrifnya. */
export const rapiLain = (s) => ({ ...s, nama: String(s.nama || '').trim() || `NIS ${s.id}`, kelas: String(s.kelas || '') });

/** Libur boleh diketik langsung di Sheet. Selesai kosong berarti sehari. */
export function rapiLibur(l, salah = []) {
  const ket = String(l.ket || '').trim() || 'Libur', mulai = tglRapi(l.mulai), selesai = tglRapi(l.selesai || l.mulai);
  if (!mulai || !selesai) { salah.push(`Tab Libur, ${ket}: tanggalnya tidak terbaca, tulis seperti 2027-01-31`); return null; }
  if (selesai < mulai) { salah.push(`Tab Libur, ${ket}: SELESAI harus setelah MULAI`); return null; }
  return { id: String(l.id || ''), mulai, selesai, ket };
}

/** null: barisnya tidak bisa dibaca. */
export function rapiSetoran(x) {
  const tgl = tglRapi(x.tgl), keg = cocok(Object.keys(KEG), x.keg), hasil = cocok(['Lanjut', 'Ulangi'], x.hasil), bulat = Number.isInteger(x.dari) && Number.isInteger(x.sampai) && x.dari > 0;
  if (!tgl || !keg || !hasil || !(x.materi === 'iqro' ? bulat && x.sampai >= x.dari && x.jilid >= 1 && x.jilid <= 6 : (bulat && sahRentang(x.dari, x.sampai)) || (x.juz && x.juz.length))) return null;
  return { ...x, tgl, keg, hasil, nilai: [0, 1, 2, 3, 4].map((i) => cocok(['A', 'B', 'C', 'D'], (x.nilai || [])[i]) || '') };
}
const ALASAN = { 'Tidak hadir': ['Alpha', 'Izin', 'Sakit', 'Lainnya'], 'Hadir tidak setor': ['Persiapan', 'Ujian', 'Belum siap', 'Lainnya'] };
export function rapiAbsen(x) {
  const tgl = tglRapi(x.tgl), hadir = cocok(Object.keys(ALASAN), x.hadir); if (!tgl || !hadir) return null;
  const alasan = cocok(ALASAN[hadir], x.alasan), catatan = String(x.catatan || '').trim();
  return { ...x, tgl, hadir, alasan: alasan || 'Lainnya', catatan: alasan && alasan !== 'Lainnya' ? catatan : catatan || (alasan ? '' : String(x.alasan || '').trim()) || 'tanpa keterangan' };
}
