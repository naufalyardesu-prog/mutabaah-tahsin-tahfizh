// Kehadiran: satu catatan per santri per hari. Hari yang ada setorannya otomatis dihitung hadir, walaupun ada catatan lain di hari itu.
import { absenSantri, setoranSantri } from './store.js';

export const ABSEN = {
  'Tidak hadir': [['Alpha', 'Alpha', 'tanpa kabar'], ['Izin', 'Izin', ''], ['Sakit', 'Sakit', ''], ['Lainnya', 'Lainnya', 'tulis alasannya']],
  'Hadir tidak setor': [['Persiapan', 'Persiapan', 'lomba dan lainnya'], ['Ujian', 'Ujian', 'sekolah atau persiapannya'], ['Belum siap', 'Belum hafal', 'atau belum siap'], ['Waktu tidak cukup', 'Waktu tidak cukup', ''], ['Lainnya', 'Lainnya', 'tulis alasannya']]
};
/** Kode server belum kenal alasan ini, jadi masuk Sheet sebagai Lainnya dengan catatan yang sama persis. */
export const WAKTU = 'Waktu tidak cukup';
export const pilihanAbsen = (x) => (x.alasan === 'Lainnya' && x.catatan === WAKTU ? WAKTU : x.alasan);
export const idAbsen = (nis, tgl) => `absen-${nis}-${tgl.replace(/-/g, '')}`;
export const labelAbsen = (x) => (x.alasan === 'Lainnya' ? x.catatan : x.alasan === 'Belum siap' ? 'Belum hafal / belum siap' : x.alasan);
/** Kalimat lengkap: "Tidak hadir (Sakit)", "Hadir, tidak setor (Persiapan: lomba)". */
export const teksAbsen = (x) => `${x.hadir === 'Tidak hadir' ? 'Tidak hadir' : 'Hadir, tidak setor'} (${labelAbsen(x)}${x.catatan && x.alasan !== 'Lainnya' ? ': ' + x.catatan : ''})`;
export const absenPada = (nis, tgl) => absenSantri(nis).find((x) => x.tgl === tgl);
/** Catatan absen yang berlaku, yaitu di hari yang tidak ada setorannya. */
export function absenBerlaku(nis, a = '', z = '9') {
  const setor = new Set(setoranSantri(nis).map((x) => x.tgl));
  return absenSantri(nis).filter((x) => x.tgl >= a && x.tgl <= z && !setor.has(x.tgl));
}
export function kehadiran(nis, a, z) {
  const k = { setor: new Set(setoranSantri(nis).filter((x) => x.tgl >= a && x.tgl <= z).map((x) => x.tgl)).size, tanpa: 0, Alpha: 0, Izin: 0, Sakit: 0, Lainnya: 0 };
  absenBerlaku(nis, a, z).forEach((x) => { if (x.hadir === 'Tidak hadir') k[x.alasan]++; else k.tanpa++; });
  k.hadir = k.setor + k.tanpa; k.absen = k.Alpha + k.Izin + k.Sakit + k.Lainnya; k.tercatat = k.hadir + k.absen;
  return k;
}
/** Ringkas jadi teks, yang nol tidak ditulis: "hadir 4 hari (1 tidak setor), sakit 1 hari". */
export const teksHadir = (k) => [k.hadir ? `hadir ${k.hadir} hari${k.tanpa ? ` (${k.tanpa} hari tidak setor)` : ''}` : '', ...[['Sakit', 'sakit'], ['Izin', 'izin'], ['Alpha', 'alpha'], ['Lainnya', 'tidak hadir karena hal lain']].map(([v, t]) => (k[v] ? `${t} ${k[v]} hari` : ''))].filter(Boolean).join(', ');
