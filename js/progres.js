// Hitung hafalan dari riwayat setoran. Yang dihitung: hafalan sebelum pakai aplikasi + Ziyadah yang hasilnya Lanjut.
import { Q, KURIKULUM, juzKe, akhirJuz, awalHafal, akhirHafal, beratAyat, barisAyat, ayatUrut, ayatLanjut, bagian, potongan, urutan } from './quran.js';
import { hariIni, geser } from './util.js';
import { S } from './store.js';
import { targetSantri, nomorHari, porsi, adaPorsi, posisiAwal } from './target.js';

const urutLama = (a, b) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : (a.ubah || 0) - (b.ubah || 0));
export const urutBaru = (a, b) => urutLama(b, a);

const ingat = new WeakMap();                                                // santri → hasil terakhirnya. Satu layar menanyakan santri yang sama berkali-kali, hitungannya cukup sekali
/** `kini`: hitung keadaan target per tanggal itu (laporan bulan lalu dihitung per akhir bulannya). */
export function progres(santri, daftar, kini = hariIni()) {
  const lama = ingat.get(santri); if (lama && lama.daftar === daftar && lama.versi === S.versi && lama.kini === kini) return lama.hasil;
  const hasil = hitung(santri, daftar, kini); ingat.set(santri, { daftar, versi: S.versi, kini, hasil }); return hasil;
}
function hitung(santri, daftar, kini) {
  const [bobot, bobotJuz] = beratAyat(), br = barisAyat(), hafal = new Int32Array(6237), juz = new Float64Array(31);   // hafal: 0 belum, 1 sudah sebelum pakai aplikasi, selain itu nomor hari waktu disetor
  let total = 0, target, akhir = null;
  const isi = (a, b, hari) => { let n = 0, baris = 0; for (const [x, z] of potongan(a, b)) for (let i = x; i <= z; i++) if (!hafal[i]) { hafal[i] = hari; n += bobot[i]; baris += br[i]; juz[juzKe(i)] += bobot[i]; } total += n; return [n, baris]; };
  santri.juzAwal.forEach((j) => { isi(Q.juz[j - 1], akhirJuz(j), 1); if (j === 27) isi(awalHafal(27), Q.juz[26], 1); });          // di sekolah ini juz 27 dihafal mulai Az-Zariyat 1
  if (santri.hafal.sampai) isi(ayatUrut(0), santri.hafal.sampai, 1);
  const awal = total, tambah = {}, tambahBaris = {}, ziyadah = daftar.filter((s) => s.keg === 'Ziyadah' && s.materi === 'quran' && s.hasil === 'Lanjut').sort(urutLama);   // tambah, tambahBaris: halaman dan baris baru per tanggal
  ziyadah.forEach((s) => { const [n, baris] = isi(s.dari, s.sampai, nomorHari(s.tgl)); if (!n) return; tambah[s.tgl] = (tambah[s.tgl] || 0) + n; tambahBaris[s.tgl] = (tambahBaris[s.tgl] || 0) + baris; if (!akhir || s.tgl > akhir.tgl || urutan(s.sampai) > urutan(akhir.sampai)) akhir = s; });
  if (hafal[8]) isi(1, 7, 1);                                                // sudah mulai Al-Baqarah, Al-Fatihah pasti hafal. Dianggap dari sebelumnya, supaya juz 1 bisa penuh tanpa dihitung ziyadah
  const antara = (a, b) => Object.keys(tambah).reduce((x, k) => x + (k >= a && k <= b ? tambah[k] : 0), 0);
  return { hafal, hal: total, awal, tambah, tambahBaris, ziyadah, antara, juz: KURIKULUM.map((no) => ({ no, ada: juz[no], dari: bobotJuz[no] })), jumlahJuz: juz.reduce((x, v, i) => x + (i ? v / bobotJuz[i] : 0), 0),
    /** Ayat terakhir yang dicapai: ujung ziyadah terakhir yang menambah hafalan. Belum ada ziyadah: ujung hafalan yang dibawa. Belum ada hafalan: 0. */
    capaian: akhir ? akhir.sampai : ujungAwal(santri),
    /** Tanggal setoran kelima: sejak kira-kira kapan anak ini rutin dicatat. Satu dua catatan yang disusulkan belum dihitung rutin. */
    rutin: daftar.length > 4 ? daftar.map((x) => x.tgl).sort()[4] : '',
    /** Semua target yang berlaku, yang utama di depan. Dihitung waktu diminta saja. */
    get targets() { return (target = target || targetSantri(santri, this, kini)); }, get target() { return this.targets[0] || null; } };
}

/** Ujung hafalan yang dibawa dari sebelum pakai aplikasi, dalam urutan sekolah. Yang dibawa di luar urutan itu, misalnya cuma juz 1: akhir juznya. */
function ujungAwal(s) { const p = posisiAwal(s); if (p > 0) return p; const j = KURIKULUM.filter((x) => s.juzAwal.includes(x)).at(-1); return j ? akhirHafal(j) : 0; }

/** Rentang yang disarankan untuk setoran berikutnya: lanjut dari ayat terakhir menurut urutan sekolah (habis juz 30 ke juz 29, bukan ke juz 1), atau ulangi rentang yang sama. */
export function saran(santri, daftar, keg, materi) {
  const akhir = daftar.filter((s) => s.keg === keg && s.materi === materi).sort(urutBaru)[0];
  if (materi === 'iqro') {
    if (!akhir) return { jilid: 1, dari: 1, sampai: 1, dariSetoran: null };
    if (akhir.hasil === 'Ulangi') return { jilid: akhir.jilid, dari: akhir.dari, sampai: akhir.sampai, dariSetoran: akhir };
    const habis = akhir.sampai >= 60, h = habis ? 1 : akhir.sampai + 1;     // 60 halaman batas paling jauh satu jilid di server
    return { jilid: habis ? Math.min(6, akhir.jilid + 1) : akhir.jilid, dari: h, sampai: h, dariSetoran: akhir };
  }
  if (akhir && akhir.hasil === 'Ulangi') return { dari: akhir.dari, sampai: akhir.sampai, dariSetoran: akhir };
  let dari = akhir ? ayatLanjut(akhir.sampai) : 0;
  const p = progres(santri, daftar), cari = (sudah) => { for (let k = 0; k < 6236; k++) { const i = ayatUrut(k); if (!!p.hafal[i] === sudah && (sudah || i > 7)) return i; } return 0; };   // ayat pertama yang sudah atau belum hafal dalam urutan sekolah. Al-Fatihah dilewati
  if (keg === 'Ziyadah') {
    const t = p.targets.find((x) => x.jenis === 'sekolah'), h = t && t.status === 'hutang' ? t.hutangPer : [];
    const pindah = dari && bagian(dari) !== bagian(akhir.sampai) && !(t && t.status === 'belum');                // juznya habis. Kalau hafalan awalnya belum diisi, yang bolong belum bisa dipercaya
    if (!dari || p.hafal[dari] || pindah || (dari < 8 && akhir.sampai > 7) || (h.length && urutan(dari) > urutan(h.at(-1).sampai))) dari = cari(false);   // mulai dari yang bolong paling awal menurut urutan sekolah
  } else if (keg === 'Murojaah' && dari && p.hafal[akhir.sampai] && !p.hafal[dari]) dari = cari(true);          // sudah sampai ujung hafalannya: muter lagi dari awal
  if (!dari) dari = Q.juz[29];
  return { dari, sampai: 0, dariSetoran: akhir || null };
}
/** Porsi setoran sehari dan mulai dari ayat mana. Yang masih tahsin, belum mulai tahfizh, atau tinggal murojaah: null. */
export function porsiKini(santri, daftar) {
  const d = progres(santri, daftar).targets; if (!adaPorsi(d)) return null;
  return { ...porsi(d), dari: saran(santri, daftar, 'Ziyadah', 'quran').dari };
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

