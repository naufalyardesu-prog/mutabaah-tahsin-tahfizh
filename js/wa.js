// Susun laporan untuk orang tua. Aplikasi membuka WhatsApp dengan pesan terisi; musyrif yang menekan Kirim.
import { S, setoranSantri, namaMusyrif } from './store.js';
import { progres, saran, urutBaru, ASPEK } from './progres.js';
import { judulTarget, statusTarget, rinciSekolah } from './target.js';
import { bacaan, teksAyat } from './quran.js';
import { tgl, angka, hariIni, geser, nomorWA, bukanSekolah, namaLibur, liburAntara, rentang } from './util.js';
import { absenBerlaku, kehadiran, teksAbsen, teksHadir, labelAbsen, tanggalBolong } from './absen.js';
import { DEMO } from './api.js';

export const PILIH_KEG = ['Ziyadah', 'Murojaah', 'Tahsin', 'Ujian', "Tasmi' 1 juz", "Tasmi' 3 juz", "Tasmi' 5 juz"];
export const KEG = { Ziyadah: 'Ziyadah', Murojaah: 'Murojaah', Tahsin: 'Tahsin', "Tasmi' 1 juz": "Tasmi' 1 juz", "Tasmi' 3 juz": "Tasmi' 3 juz", "Tasmi' 5 juz": "Tasmi' 5 juz", "Tasmi'": "Tasmi'", Ujian: 'Ujian kenaikan juz' };   // "Tasmi'" saja: catatan versi lama
/** Di Sheet hasilnya selalu Lanjut atau Ulangi. Khusus ujian ditampilkan sebagai lulus atau belum. */
export const labelHasil = (x) => (x.keg !== 'Ujian' ? x.hasil : x.hasil === 'Lanjut' ? 'Lulus' : 'Belum lulus');
const nilaiTeks = (n) => ASPEK.map((a, i) => (n[i] ? `${a} ${n[i]}` : '')).filter(Boolean).join(', ');
const pengirim = (s) => (S.saya.peran === 'musyrif' || namaMusyrif(s.musyrif) === '-' ? S.saya.nama : namaMusyrif(s.musyrif));
const penutup = (s) => `\n\nMohon dibantu murojaah di rumah ya, Ayah/Bunda. Jazakumullahu khairan.\n\n${pengirim(s)}\n${S.sekolah}`;
const totalTeks = (p) => `${angka(p.jumlahJuz)} juz (${angka(p.hal)} halaman)`;

export function pesanSetoran(s, x) {
  const p = progres(s, setoranSantri(s.id));
  return `Assalamu'alaikum Ayah/Bunda ananda *${s.nama}*.\n\nSetoran ${tgl(x.tgl, 'hari')}:\n*${KEG[x.keg]}*: ${bacaan(x)}\nNilai: ${nilaiTeks(x.nilai)}\nHasil: *${x.keg === 'Ujian' ? (x.hasil === 'Lanjut' ? 'Lulus' : 'Belum lulus, diuji lagi nanti') : x.hasil === 'Lanjut' ? 'Lanjut' : 'Diulang di pertemuan berikutnya'}*`
    + (x.catatan ? `\nCatatan: ${x.catatan}` : '') + (p.hal > 0 ? `\n\nTotal hafalan: ${totalTeks(p)}` : '') + penutup(s);
}
export function pesanAbsen(s, x) {
  const hadir = x.hadir !== 'Tidak hadir';
  return `Assalamu'alaikum Ayah/Bunda ananda *${s.nama}*.\n\n${tgl(x.tgl, 'hari')}, ananda tercatat:\n*${hadir ? 'Hadir, tidak setor' : 'Tidak hadir'}: ${labelAbsen(x)}*${x.catatan && x.alasan !== 'Lainnya' ? `\nCatatan: ${x.catatan}` : ''}${x.alasan === 'Alpha' ? '\n\nKalau ada kabar dari rumah, mohon balas pesan ini ya.' : ''}\n\nJazakumullahu khairan.\n\n${pengirim(s)}\n${S.sekolah}`;
}
/** Target buat orang tua: kata-katanya sama dengan yang tampil di aplikasinya. */
function pesanTarget(s, t, semua) {
  if (t.jenis === 'khusus') return `\n\n*${judulTarget(t)}*: ${angka(t.dapat)} dari ${angka(t.hal)} halaman${t.sampai ? `, sampai ${teksAyat(t.sampai)}` : ''}, paling lambat ${tgl(t.selesai, 'sedang')} (${statusTarget(t, true)[2].toLowerCase()})`;
  const d = rinciSekolah(t, { wali: true, berikut: saran(s, setoranSantri(s.id), 'Ziyadah', 'quran').dari, semua }).filter(([a]) => a !== 'Hafalan awal');
  return `\n\n*${judulTarget(t, true)}*\n${d.map(([a, b, c]) => `• ${a}: ${b.charAt(0).toLowerCase() + b.slice(1)}${c ? `. ${c}` : ''}`).join('\n')}`;
}
export const PERIODE = [['1', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari']];
export function dalamPeriode(id, hari) { const a = geser(hariIni(), 1 - Number(hari)); return setoranSantri(id).filter((x) => x.tgl >= a && x.tgl <= hariIni()).sort(urutBaru); }
export const absenPeriode = (id, hari) => absenBerlaku(id, geser(hariIni(), 1 - Number(hari)), hariIni()).sort(urutBaru);
export function pesanRekap(s, hari) {
  const d = dalamPeriode(s.id, hari), p = progres(s, setoranSantri(s.id)), a = geser(hariIni(), 1 - Number(hari));
  const ab = absenPeriode(s.id, hari), k = kehadiran(s.id, a, hariIni());
  if (hari === '1' && d.length === 1) return pesanSetoran(s, d[0]);
  if (hari === '1' && !d.length && ab.length) return pesanAbsen(s, ab[0]);
  const kapan = hari === '1' ? tgl(hariIni(), 'hari') : `${tgl(a)} – ${tgl(hariIni(), 'sedang')}`;
  const semua = [...d, ...ab].sort(urutBaru), tampil = semua.slice(0, 12).reverse().map((x) => `• ${tgl(x.tgl)}: ${x.hadir ? teksAbsen(x) : `${KEG[x.keg]}, ${bacaan(x)} (${labelHasil(x)}${x.nilai[0] ? ', kelancaran ' + x.nilai[0] : ''})`}`).join('\n');
  const baru = p.antara(a, hariIni()), catatan = d.find((x) => x.catatan), libur = hari === '1' ? [] : liburAntara(a, hariIni());
  return `Assalamu'alaikum Ayah/Bunda ananda *${s.nama}*.\n\nRekap tahsin-tahfizh ${kapan}:\nJumlah setoran: *${d.length}*${k.tercatat && hari !== '1' ? `\nKehadiran: ${teksHadir(k)}` : ''}${libur.length ? `\nLibur: ${libur.map((l) => `${l.ket} (${rentang(l.mulai, l.selesai)})`).join(', ')}` : ''}`
    + (baru >= 0.05 ? `\nZiyadah: *${angka(baru)} halaman*` : '') + (tampil ? `\n\n${tampil}` : '') + (semua.length > 12 ? `\n(dan ${semua.length - 12} catatan sebelumnya)` : '')
    + (catatan ? `\n\nCatatan terakhir: ${catatan.catatan}` : '') + (p.hal > 0 ? `\n\nTotal hafalan: ${totalTeks(p)}` : '')
    + p.targets.filter((t) => t.status !== 'nanti').map((t) => pesanTarget(s, t, p.targets)).join('') + penutup(s);
}
export const pesanAkses = (s, jenis, pin) => `Assalamu'alaikum ${jenis === 'ortu' ? `Ayah/Bunda ananda *${s.nama}*` : `*${s.nama}*`}.\n\nIni akses ${jenis === 'ortu' ? 'orang tua ' : ''}untuk melihat perkembangan tahsin-tahfizh:\n${S.url ? 'Link: ' + S.url + '\n' : ''}NIS: *${s.id}*\nPIN: *${pin}*\n\nPIN ini rahasia, mohon tidak dibagikan.\n${S.sekolah}`;
export const pesanAksesGuru = (m, pin) => `Assalamu'alaikum ${m.nama}.\n\nIni akses untuk mencatat setoran tahsin-tahfizh:\n${S.url ? 'Link: ' + S.url + '\n' : ''}Kode: *${m.id}*\nPIN: *${pin}*\n\nPIN ini rahasia, mohon tidak dibagikan.\n${S.sekolah}`;
/** Pesan ke musyrif: siapa yang sudah dan belum diinput hari ini di halaqohnya, dan tanggal lama yang masih bolong. */
export function pesanHalaqoh(m, santri) {
  const kini = hariIni(), d = santri.map((s) => ({ s, n: setoranSantri(s.id).filter((x) => x.tgl === kini).length, a: absenBerlaku(s.id, kini, kini)[0] })), daftar = (t, x) => (x.length ? `\n\n*${t} (${x.length})*\n${x.join('\n')}` : '');
  const libur = bukanSekolah(kini), lama = tanggalBolong(santri).filter(([t]) => t < kini), belum = d.filter((x) => !x.n && !x.a), sepi = libur && belum.length === d.length;
  return `Assalamu'alaikum ${m.nama}.\n\nRekap halaqoh ${tgl(kini, 'hari')}${libur ? ` (${namaLibur(kini)})` : ''}, ${d.length} santri:`
    + (!d.length ? '\nBelum ada santri di halaqoh ini.' : sepi ? '\nHari ini libur, belum ada yang diinput.' : daftar('Sudah setor', d.filter((x) => x.n).map((x) => `• ${x.s.nama}`)) + daftar('Tidak setor', d.filter((x) => !x.n && x.a).map((x) => `• ${x.s.nama}: ${teksAbsen(x.a)}`)) + (libur ? '' : daftar('Belum diinput', belum.map((x) => `• ${x.s.nama}`))))
    + daftar('Tanggal yang belum lengkap', lama.slice(0, 15).map(([t, n]) => `• ${tgl(t, 'hari')}: ${n === d.length ? 'semua' : n} santri belum diinput`)) + (lama.length > 15 ? `\n(dan ${lama.length - 15} tanggal sebelumnya)` : '') + (lama.length ? '\n\nMohon dilengkapi lewat menu Halaqoh ya.' : '') + `\n\nJazakumullahu khairan.\n\n${S.saya.nama}\n${S.sekolah}`;
}
export const nomorSah = (x) => { const n = nomorWA(x); return n.length >= 10 && n.length <= 15 ? n : ''; };
/**
 * Link WhatsApp resmi. Tanpa nomor yang benar, WhatsApp yang minta pilih kontaknya. Mode demo tidak pernah mengarah ke nomor mana pun.
 * Semua tanda baca ikut dikodekan supaya pesannya utuh di tengah jalan.
 */
export const linkWA = (nomor, teks) => `https://wa.me/${DEMO ? '' : nomorSah(nomor)}?text=${encodeURIComponent(teks).replace(/['()*!]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())}`;
