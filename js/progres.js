// Hitung hafalan dari riwayat setoran. Yang dihitung: juz awal + Ziyadah yang hasilnya Lanjut.
import { Q, KURIKULUM, juzKe, akhirJuz, beratAyat } from './quran.js';
import { hariIni, geser } from './util.js';
import { targetSantri, nomorHari } from './target.js';

const urutLama = (a, b) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : (a.ubah || 0) - (b.ubah || 0));
export const urutBaru = (a, b) => urutLama(b, a);

/** `kini`: hitung keadaan target per tanggal itu (laporan bulan lalu dihitung per akhir bulannya). */
export function progres(santri, daftar, kini = hariIni()) {
  const [bobot, bobotJuz] = beratAyat(), hafal = new Int32Array(6237), juz = new Float64Array(31);   // hafal: 0 belum, 1 sudah sebelum pakai aplikasi, selain itu nomor hari waktu disetor
  let total = 0, target;
  const isi = (a, b, hari) => { let n = 0; for (let i = a; i <= b; i++) if (!hafal[i]) { hafal[i] = hari; n += bobot[i]; juz[juzKe(i)] += bobot[i]; } total += n; return n; };
  (santri.juzAwal || []).forEach((j) => isi(Q.juz[j - 1], akhirJuz(j), 1));
  const awal = total, tambah = {}, ziyadah = daftar.filter((s) => s.keg === 'Ziyadah' && s.materi === 'quran' && s.hasil === 'Lanjut').sort(urutLama);   // tambah: halaman baru per tanggal
  ziyadah.forEach((s) => { const n = isi(s.dari, s.sampai, nomorHari(s.tgl)); if (n) tambah[s.tgl] = (tambah[s.tgl] || 0) + n; });
  const antara = (a, b) => Object.keys(tambah).reduce((x, k) => x + (k >= a && k <= b ? tambah[k] : 0), 0);
  return { hafal, hal: total, awal, tambah, ziyadah, antara, juz: KURIKULUM.map((no) => ({ no, ada: juz[no], dari: bobotJuz[no] })), jumlahJuz: juz.reduce((x, v, i) => x + (i ? v / bobotJuz[i] : 0), 0),
    /** Semua target yang berlaku, yang utama di depan. Dihitung waktu diminta saja. */
    get targets() { return (target = target || targetSantri(santri, this, kini)); }, get target() { return this.targets[0] || null; } };
}

/** Rentang yang disarankan untuk setoran berikutnya: lanjut dari ayat terakhir, atau ulangi rentang yang sama. */
export function saran(santri, daftar, keg, materi) {
  const akhir = daftar.filter((s) => s.keg === keg && s.materi === materi).sort(urutBaru)[0];
  if (materi === 'iqro') {
    if (!akhir) return { jilid: 1, dari: 1, sampai: 1, dariSetoran: null };
    if (akhir.hasil === 'Ulangi') return { jilid: akhir.jilid, dari: akhir.dari, sampai: akhir.sampai, dariSetoran: akhir };
    const habis = akhir.sampai >= 60, h = habis ? 1 : akhir.sampai + 1;     // 60 halaman batas paling jauh satu jilid di server
    return { jilid: habis ? Math.min(6, akhir.jilid + 1) : akhir.jilid, dari: h, sampai: h, dariSetoran: akhir };
  }
  if (akhir && akhir.hasil === 'Ulangi') return { dari: akhir.dari, sampai: akhir.sampai, dariSetoran: akhir };
  let dari = akhir ? akhir.sampai + 1 : 0;
  if (keg === 'Ziyadah') {
    const { hafal } = progres(santri, daftar);
    if (!dari || dari > 6236 || hafal[dari]) {                           // juz ini habis: lanjut ke juz berikutnya di kurikulum yang belum selesai
      dari = 0;
      for (const j of KURIKULUM) { for (let i = Q.juz[j - 1]; i <= akhirJuz(j); i++) if (!hafal[i]) { dari = i; break; } if (dari) break; }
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

