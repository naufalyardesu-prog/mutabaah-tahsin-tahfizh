// Hitung hafalan dari riwayat setoran. Yang dihitung: juz awal + Ziyadah yang hasilnya Lanjut.
import { Q, halKe, juzKe, akhirHal, akhirJuz } from './quran.js';
import { hariIni, geser, selisih } from './util.js';

let bobot, bobotJuz;
function siapkan() {
  if (bobot) return;
  bobot = new Float64Array(6237); bobotJuz = new Float64Array(31);
  for (let h = 1; h <= 604; h++) { const a = Q.hal[h - 1], b = akhirHal(h); for (let i = a; i <= b; i++) bobot[i] = 1 / (b - a + 1); }
  for (let i = 1; i <= 6236; i++) bobotJuz[juzKe(i)] += bobot[i];
}
const urutLama = (a, b) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : (a.ubah || 0) - (b.ubah || 0));
export const urutBaru = (a, b) => urutLama(b, a);

/** `kini`: hitung keadaan target per tanggal itu (laporan bulan lalu dihitung per akhir bulannya). */
export function progres(santri, daftar, kini = hariIni()) {
  siapkan();
  const hafal = new Uint8Array(6237), juz = new Float64Array(31), t = santri.target || {};
  let total = 0;
  const isi = (a, b) => { let n = 0; for (let i = a; i <= b; i++) if (!hafal[i]) { hafal[i] = 1; n += bobot[i]; juz[juzKe(i)] += bobot[i]; } total += n; return n; };
  (santri.juzAwal || []).forEach((j) => isi(Q.juz[j - 1], akhirJuz(j)));
  const awal = total, tambah = {};                                      // halaman baru per tanggal
  daftar.filter((s) => s.keg === 'Ziyadah' && s.materi === 'quran' && s.hasil === 'Lanjut').sort(urutLama)
    .forEach((s) => { const n = isi(s.dari, s.sampai); if (n) tambah[s.tgl] = (tambah[s.tgl] || 0) + n; });
  const antara = (a, b) => Object.keys(tambah).reduce((x, k) => x + (k >= a && k <= b ? tambah[k] : 0), 0);
  let target = null;
  if (t.hal && t.mulai && t.selesai) {
    const dapat = antara(t.mulai, t.selesai);
    const lama = selisih(t.mulai, t.selesai) || 1, jalan = Math.min(lama, Math.max(0, selisih(t.mulai, kini)));
    const mestinya = t.hal * jalan / lama, beda = dapat - mestinya, sisaHari = Math.max(0, selisih(kini, t.selesai));
    target = { ...t, dapat, mestinya, beda, sisaHari, status: dapat >= t.hal - 1e-6 ? 'tercapai' : beda >= -0.5 ? 'sesuai' : 'kurang',
      perPekan: sisaHari ? Math.max(0, t.hal - dapat) / (sisaHari / 7) : 0 };
  }
  return { hafal, hal: total, awal, tambah, antara, target, juz: Array.from({ length: 30 }, (_, i) => ({ no: i + 1, ada: juz[i + 1], dari: bobotJuz[i + 1] })),
    jumlahJuz: juz.reduce((x, v, i) => x + (i ? v / bobotJuz[i] : 0), 0) };
}

/** Rentang yang disarankan untuk setoran berikutnya: lanjut dari ayat terakhir, atau ulangi rentang yang sama. */
export function saran(santri, daftar, keg, materi) {
  const akhir = daftar.filter((s) => s.keg === keg && s.materi === materi).sort(urutBaru)[0];
  if (materi === 'iqro') {
    if (!akhir) return { jilid: 1, dari: 1, sampai: 1, dariSetoran: null };
    if (akhir.hasil === 'Ulangi') return { jilid: akhir.jilid, dari: akhir.dari, sampai: akhir.sampai, dariSetoran: akhir };
    return { jilid: akhir.jilid, dari: akhir.sampai + 1, sampai: akhir.sampai + 1, dariSetoran: akhir };
  }
  if (akhir && akhir.hasil === 'Ulangi') return { dari: akhir.dari, sampai: akhir.sampai, dariSetoran: akhir };
  let dari = akhir ? akhir.sampai + 1 : 0;
  if (keg === 'Ziyadah') {
    const { hafal } = progres(santri, daftar);
    if (!dari || dari > 6236 || hafal[dari]) {                           // juz ini habis: mundur ke juz tertinggi yang belum selesai
      dari = 0;
      for (let j = 30; j >= 1 && !dari; j--) for (let i = Q.juz[j - 1]; i <= akhirJuz(j); i++) if (!hafal[i]) { dari = i; break; }
    }
  }
  if (!dari || dari > 6236) dari = akhir ? 1 : Q.juz[29];
  return { dari, sampai: 0, dariSetoran: akhir || null };
}

export const ASPEK = ['Kelancaran', 'Makhroj', 'Sifat huruf', 'Tajwid', 'Mad'];
const SKOR = { A: 4, B: 3, C: 2, D: 1 };
/** Rata-rata tiap aspek nilai dalam 30 hari terakhir. */
export function aspek(daftar) {
  const sejak = geser(hariIni(), -30), d = daftar.filter((s) => s.tgl >= sejak);
  return ASPEK.map((nama, i) => { const v = d.map((s) => SKOR[s.nilai[i]]).filter(Boolean); const r = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; return { nama, n: v.length, rata: r, huruf: r ? 'DCBA'[Math.round(r) - 1] : '-' }; });
}
/** Jumlah setoran 8 pekan terakhir; tiap pekan 7 hari, yang terakhir berakhir hari ini. */
export function pekanan(daftar) {
  const kini = hariIni();
  return Array.from({ length: 8 }, (_, i) => { const b = geser(kini, -7 * (7 - i)), a = geser(b, -6); return { a, b, n: daftar.filter((s) => s.tgl >= a && s.tgl <= b).length }; });
}
export const halTeks = (id) => halKe(id);
