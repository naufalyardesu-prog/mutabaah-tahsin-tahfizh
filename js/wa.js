// Susun laporan untuk orang tua. Aplikasi membuka WhatsApp dengan pesan terisi; musyrif yang menekan Kirim.
import { S, setoranSantri, namaMusyrif } from './store.js';
import { progres, urutBaru, ASPEK } from './progres.js';
import { bacaan } from './quran.js';
import { tgl, angka, hariIni, geser, nomorWA } from './util.js';
import { DEMO } from './api.js';

export const KEG = { Ziyadah: 'Hafalan baru', Murojaah: 'Murojaah', Tahsin: 'Tahsin', "Tasmi'": "Tasmi'", Ujian: 'Ujian' };
const nilaiTeks = (n) => ASPEK.map((a, i) => (n[i] ? `${a} ${n[i]}` : '')).filter(Boolean).join(', ');
const penutup = (s) => `\n\nMohon dibantu murojaah di rumah ya, Ayah/Bunda. Jazakumullahu khairan.\n\n${S.saya.peran === 'musyrif' ? S.saya.nama : namaMusyrif(s.musyrif) === '-' ? S.saya.nama : namaMusyrif(s.musyrif)}\n${S.sekolah}`;
const totalTeks = (p) => `${angka(p.jumlahJuz)} juz (${angka(p.hal)} halaman)`;

export function pesanSetoran(s, x) {
  const p = progres(s, setoranSantri(s.id));
  return `Assalamu'alaikum Ayah/Bunda ananda *${s.nama}*.\n\nSetoran ${tgl(x.tgl, 'hari')}:\n*${KEG[x.keg]}*: ${bacaan(x)}\nNilai: ${nilaiTeks(x.nilai)}\nHasil: *${x.hasil === 'Lanjut' ? 'Lanjut' : 'Diulang di pertemuan berikutnya'}*`
    + (x.catatan ? `\nCatatan: ${x.catatan}` : '') + (p.hal > 0 ? `\n\nTotal hafalan: ${totalTeks(p)}` : '') + penutup(s);
}
export const PERIODE = [['1', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari']];
export function dalamPeriode(id, hari) { const a = geser(hariIni(), 1 - Number(hari)); return setoranSantri(id).filter((x) => x.tgl >= a && x.tgl <= hariIni()).sort(urutBaru); }
export function pesanRekap(s, hari) {
  const d = dalamPeriode(s.id, hari), p = progres(s, setoranSantri(s.id)), a = geser(hariIni(), 1 - Number(hari)), t = p.target;
  if (hari === '1' && d.length === 1) return pesanSetoran(s, d[0]);
  const kapan = hari === '1' ? tgl(hariIni(), 'hari') : `${tgl(a)} – ${tgl(hariIni(), 'sedang')}`;
  const tampil = d.slice(0, 12).reverse().map((x) => `• ${tgl(x.tgl)}: ${KEG[x.keg]}, ${bacaan(x)} (${x.hasil}${x.nilai[0] ? ', kelancaran ' + x.nilai[0] : ''})`).join('\n');
  const baru = p.antara(a, hariIni()), catatan = d.find((x) => x.catatan);
  return `Assalamu'alaikum Ayah/Bunda ananda *${s.nama}*.\n\nRekap tahsin-tahfizh ${kapan}:\nJumlah setoran: *${d.length}*`
    + (baru >= 0.05 ? `\nHafalan baru: *${angka(baru)} halaman*` : '') + (tampil ? `\n\n${tampil}` : '') + (d.length > 12 ? `\n(dan ${d.length - 12} setoran sebelumnya)` : '')
    + (catatan ? `\n\nCatatan terakhir: ${catatan.catatan}` : '') + (p.hal > 0 ? `\n\nTotal hafalan: ${totalTeks(p)}` : '')
    + (t ? `\nTarget: ${angka(t.dapat)} dari ${t.hal} halaman sampai ${tgl(t.selesai, 'sedang')}` : '') + penutup(s);
}
export const pesanAkses = (s, jenis, pin) => `Assalamu'alaikum ${jenis === 'ortu' ? `Ayah/Bunda ananda *${s.nama}*` : `*${s.nama}*`}.\n\nIni akses ${jenis === 'ortu' ? 'orang tua ' : ''}untuk melihat perkembangan tahsin-tahfizh:\n${S.url ? 'Link: ' + S.url + '\n' : ''}NIS: *${s.id}*\nPIN: *${pin}*\n\nPIN ini rahasia, mohon tidak dibagikan.\n${S.sekolah}`;
export const pesanAksesGuru = (m, pin) => `Assalamu'alaikum ${m.nama}.\n\nIni akses untuk mencatat setoran tahsin-tahfizh:\n${S.url ? 'Link: ' + S.url + '\n' : ''}Kode: *${m.id}*\nPIN: *${pin}*\n\nPIN ini rahasia, mohon tidak dibagikan.\n${S.sekolah}`;
/** Mode demo tidak pernah mengarah ke nomor mana pun, WhatsApp akan minta pilih kontak. */
export const linkWA = (nomor, teks) => `https://wa.me/${DEMO ? '' : nomorWA(nomor)}?text=${encodeURIComponent(teks)}`;
