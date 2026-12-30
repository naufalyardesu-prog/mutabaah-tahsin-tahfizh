// Kehadiran: satu catatan per santri per hari. Hari yang ada setorannya otomatis dihitung hadir, walaupun ada catatan lain di hari itu.
import { S, absenSantri, setoranSantri } from './store.js';
import { hariIni, geser, bukanSekolah } from './util.js';

export const ABSEN = {
  'Tidak hadir': [['Alpha', 'Alpha', 'tanpa kabar'], ['Izin', 'Izin', ''], ['Sakit', 'Sakit', ''], ['Lainnya', 'Lainnya', 'tulis alasannya']],
  'Hadir tidak setor': [['Persiapan', 'Persiapan ziyadah', 'hafalan baru'], ['Ujian', 'Ujian kenaikan juz', "atau tasmi' juz'i"], ['Belum siap', 'Belum hafal', 'atau belum siap'], ['Waktu tidak cukup', 'Waktu tidak cukup', ''], ['Musyrif berhalangan', 'Musyrif berhalangan', ''], ['Lainnya', 'Lainnya', 'tulis alasannya']]
};
/** Dua alasan ini tidak dikenal kode server, jadi masuk Sheet sebagai Lainnya dengan catatan yang sama persis. Isinya: tulisan pendek buat label. */
export const HALANGAN = 'Musyrif berhalangan';
export const TITIPAN = { 'Waktu tidak cukup': 'Waktu kurang', [HALANGAN]: 'Tanpa musyrif' };
export const pilihanAbsen = (x) => (x.hadir !== 'Tidak hadir' && x.alasan === 'Lainnya' && TITIPAN[x.catatan] ? x.catatan : x.alasan);
export const idAbsen = (nis, tgl) => `absen-${nis}-${tgl.replace(/-/g, '')}`;
/** Di Sheet alasannya ditulis pendek: Persiapan, Ujian, Belum siap. Di layar dan laporan ditulis lengkap. */
const LENGKAP = { Persiapan: 'Persiapan ziyadah', Ujian: "Ujian kenaikan juz atau tasmi' juz'i", 'Belum siap': 'Belum hafal / belum siap' };
export const labelAbsen = (x) => (x.alasan === 'Lainnya' ? x.catatan : LENGKAP[x.alasan] || x.alasan);
/** Kalimat lengkap: "Tidak hadir (Sakit)", "Hadir, tidak setor (Persiapan ziyadah)". */
export const teksAbsen = (x) => `${x.hadir === 'Tidak hadir' ? 'Tidak hadir' : 'Hadir, tidak setor'} (${labelAbsen(x)}${x.catatan && x.alasan !== 'Lainnya' ? ': ' + x.catatan : ''})`;
export const absenPada = (nis, tgl) => absenSantri(nis).find((x) => x.tgl === tgl);
/** Catatan absen yang berlaku, yaitu di hari yang tidak ada setorannya. */
export function absenBerlaku(nis, a = '', z = '9') {
  const setor = new Set(setoranSantri(nis).map((x) => x.tgl));
  return absenSantri(nis).filter((x) => x.tgl >= a && x.tgl <= z && !setor.has(x.tgl));
}
let ingat = {};
/**
 * Hari sekolah yang belum ada catatannya sama sekali, sejak tanggal mulai dihitung (atau sejak santrinya terdaftar).
 * Pengurus: hari ini ikut dihitung. Ortu: sampai kemarin, karena halaqoh hari ini bisa jadi belum mulai.
 */
export function tanggalKosong(s) {
  const kini = hariIni(), peran = S.saya && S.saya.peran; if (!S.hitung) return [];
  if (ingat.v !== S.versi || ingat.kini !== kini || ingat.peran !== peran) ingat = { v: S.versi, kini, peran, per: new Map() };
  if (!ingat.per.has(s.id)) {
    const isi = new Set([...setoranSantri(s.id), ...absenSantri(s.id)].map((x) => x.tgl)), z = peran === 'ortu' ? geser(kini, -1) : kini, d = [];
    for (let t = s.terdaftar > S.hitung ? s.terdaftar : S.hitung; t <= z; t = geser(t, 1)) if (!bukanSekolah(t) && !isi.has(t)) d.push(t);
    ingat.per.set(s.id, d);
  }
  return ingat.per.get(s.id);
}
/** Tanggal yang masih ada santri belum diisi, terbaru dulu: [tanggal, jumlah santri]. */
export function tanggalBolong(santri) {
  const per = new Map(); santri.forEach((s) => tanggalKosong(s).forEach((t) => per.set(t, (per.get(t) || 0) + 1)));
  return [...per].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}
export function kehadiran(nis, a, z) {
  const k = { setor: new Set(setoranSantri(nis).filter((x) => x.tgl >= a && x.tgl <= z).map((x) => x.tgl)).size, tanpa: 0, Alpha: 0, Izin: 0, Sakit: 0, Lainnya: 0 };
  absenBerlaku(nis, a, z).forEach((x) => { if (x.hadir === 'Tidak hadir') k[x.alasan]++; else k.tanpa++; });
  k.hadir = k.setor + k.tanpa; k.absen = k.Alpha + k.Izin + k.Sakit + k.Lainnya; k.tercatat = k.hadir + k.absen;
  return k;
}
/** Ringkas jadi teks, yang nol tidak ditulis: "hadir 4 hari (1 tidak setor), sakit 1 hari". */
export const teksHadir = (k) => [k.hadir ? `hadir ${k.hadir} hari${k.tanpa ? ` (${k.tanpa} hari tidak setor)` : ''}` : '', ...[['Sakit', 'sakit'], ['Izin', 'izin'], ['Alpha', 'alpha'], ['Lainnya', 'tidak hadir karena hal lain']].map(([v, t]) => (k[v] ? `${t} ${k[v]} hari` : ''))].filter(Boolean).join(', ');
