// Ringkasan laporan jadi file PDF, khusus admin. Dibuat di HP sendiri, jadi data santri tidak dikirim ke layanan lain.
import { S, santriAktif, setoranSantri, namaMusyrif } from './store.js';
import { progres, urutBaru } from './progres.js';
import { isiTarget, statusTarget, tabelSekolah, NAMA_KELAS, banyak as seberapa, cocokKelas, teksKelas } from './target.js';
import { bacaan, teksAyat, ayatUrut, rentang as rentangAyat } from './quran.js';
import { hariIni, geser, hariSekolah, liburAntara, tgl, angka, rentang } from './util.js';
import { absenBerlaku, kehadiran, labelAbsen } from './absen.js';
import { BADAL, diuji, labelHasil, lewatExtra, namaPenguji } from './kegiatan.js';

export const RENTANG = [['7', '7 hari'], ['30', '30 hari'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['pilih', 'Pilih tanggal']];
export function rentangTgl(v) {
  const kini = hariIni(), awal = kini.slice(0, 8) + '01', akhirLalu = geser(awal, -1);
  return { 7: [geser(kini, -6), kini], 30: [geser(kini, -29), kini], bulan: [awal, kini], lalu: [akhirLalu.slice(0, 8) + '01', akhirLalu] }[v] || [awal, kini];
}

const diam = (r, z) => hariSekolah(geser(r.akhir.tgl, 1), z);                // hari sekolah tanpa setoran sampai akhir periode
/** Semua angka laporan, dihitung sampai tanggal akhir periode. */
export function dataLaporan({ a, z, guru, kelas: pilih = '' }) {
  const baris = santriAktif().filter((s) => (!guru || s.musyrif === guru) && cocokKelas(s, pilih)).map((s) => {
    const sampai = setoranSantri(s.id).filter((x) => x.tgl <= z), d = sampai.filter((x) => x.tgl >= a), p = progres(s, sampai, z);
    return { s, k: kehadiran(s.id, a, z), sebab: absenBerlaku(s.id, a, z).sort(urutBaru)[0], n: d.length, lanjut: d.filter((x) => x.hasil === 'Lanjut').length, baru: p.antara(a, z), p, target: p.targets.filter((t) => t.status !== 'nanti'), akhir: sampai.sort(urutBaru)[0] };
  });
  const jumlah = (r) => ({ santri: r.length, setor: r.filter((x) => x.n).length, setoran: r.reduce((t, x) => t + x.n, 0), lanjut: r.reduce((t, x) => t + x.lanjut, 0), baru: r.reduce((t, x) => t + x.baru, 0), k: Object.fromEntries(['setor', 'tanpa', 'Sakit', 'Izin', 'Alpha', 'Lainnya', 'hadir', 'tercatat'].map((v) => [v, r.reduce((t, x) => t + x.k[v], 0)])) });
  const nama = new Map(); baris.forEach((r) => { const g = namaMusyrif(r.s.musyrif), k = g === '-' ? '' : r.s.musyrif; if (!nama.has(k)) nama.set(k, { nama: k ? g : 'Belum ada musyrif', kosong: !k, baris: [] }); nama.get(k).baris.push(r); });
  const grup = [...nama.values()].sort((x, y) => x.kosong - y.kosong || x.nama.localeCompare(y.nama));
  grup.forEach((g) => { g.baris.sort((x, y) => String(x.s.kelas).localeCompare(String(y.s.kelas), 'id', { numeric: true }) || x.s.nama.localeCompare(y.s.nama)); Object.assign(g, jumlah(g.baris)); });
  const perKelas = new Map(), sekolah = (r) => r.target.find((x) => x.jenis === 'sekolah');
  baris.forEach((r) => { const t = sekolah(r); if (!t) return; if (!perKelas.has(t.n)) perKelas.set(t.n, { t, belum: 0, lebih: 0, sesuai: 0, kurang: 0, hutang: 0 }); perKelas.get(t.n)[t.status]++; });
  const kurang = (v) => baris.filter((r) => { const t = sekolah(r); return t && t.status === v && (v === 'hutang' || t.kurangnya > 2); }).map((r) => ({ s: r.s, t: sekolah(r) })).sort((x, y) => y.t.kurangnya - x.t.kurangnya);
  return { a, z, guru, diKelas: pilih ? teksKelas(pilih, santriAktif()) : '', grup, kelas: [...perKelas.values()].sort((x, y) => x.t.n - y.t.n), libur: liburAntara(a, z), total: jumlah(baris), belum: baris.filter((r) => !r.n),
    alpha: baris.filter((r) => r.k.Alpha > 1).sort((x, y) => y.k.Alpha - x.k.Alpha), diam: baris.filter((r) => r.n && diam(r, z) >= 5).sort((x, y) => (x.akhir.tgl < y.akhir.tgl ? -1 : 1)), hutang: kurang('hutang'), kurang: kurang('kurang'), lanjut: baris.map((r) => ({ s: r.s, t: sekolah(r) })).filter(({ t }) => t && (t.geser || t.status === 'lebih')).map(({ s, t }) => ({ s, x: t })).sort((x, y) => String(x.s.kelas).localeCompare(String(y.s.kelas), 'id', { numeric: true }) || x.s.nama.localeCompare(y.s.nama)), khusus: baris.filter((r) => r.target.some((x) => x.perluKhusus)) };
}

/* ---------- alat gambar, dimuat waktu pertama dipakai ---------- */
let alat;
export function siapkanPDF() {
  const b64 = async (u) => { const r = await fetch(u); if (!r.ok) throw 0; const b = new Uint8Array(await r.arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); };
  // Logo ditempel di alas putih dulu, sudut transparannya kalau tidak jadi garis hitam di PDF.
  const gambarLogo = () => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 384; x.fillStyle = '#fff'; x.fillRect(0, 0, 384, 384); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 384, 384); ok(c.toDataURL('image/jpeg', .93)); }; i.onerror = no; i.src = 'icons/bisa-512.png'; });
  const skrip = () => (window.jspdf ? Promise.resolve() : new Promise((ok, no) => { const el = document.createElement('script'); el.src = 'vendor/jspdf.umd.min.js'; el.onload = ok; el.onerror = () => { el.remove(); no(); }; document.head.append(el); }));
  return (alat = alat || Promise.all([b64('fonts/poppins-400.ttf'), b64('fonts/poppins-600.ttf'), gambarLogo(), skrip()])
    .then(([biasa, tebal, logo]) => ({ biasa, tebal, logo })).catch(() => { alat = null; throw Object.assign(new Error('Pembuat PDF belum tersimpan di HP ini. Nyalakan internet sebentar, lalu coba lagi.'), { kode: 'OFFLINE' }); }));
}
/** Huruf di luar isi font diganti yang mirip supaya tidak jadi kotak. */
const aman = (t) => String(t ?? '').normalize('NFC').replace(/[^\x20-\x7e\xa0-\xffŒœ–—‘’“”•…]/g, (c) => (/[ʼʿʾʻ`´]/.test(c) ? "'" : c.normalize('NFD').replace(/[^\x20-\x7e]/g, '')));

const namaS = (s) => (aman(s.nama).trim() ? s.nama : 'NIS ' + s.id);                  // nama yang seluruhnya huruf Arab belum ada di font ini

const W = 210, H = 297, M = 14, L = W - 2 * M, BAWAH = H - 20;
const C = { kepala: '#0049b2', tinta: '#0d2240', tinta2: '#50627d', garis: '#dfe8f5', isi: '#e9f1fc', data: '#1b74e4', rel: '#d2e3fb', baik: '#0049b0', ulang: '#8f4300', hijau: '#16874f', hijauTeks: '#0a6338' };
const hal = (n) => angka(n), persen = (r) => (r.setoran ? Math.round(r.lanjut / r.setoran * 100) + '%' : '–');

export async function buatPDF(opsi) {
  const { biasa, tebal, logo } = await siapkanPDF(), D = dataLaporan(opsi), doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.addFileToVFS('p4.ttf', biasa); doc.addFont('p4.ttf', 'Poppins', 'normal'); doc.addFileToVFS('p6.ttf', tebal); doc.addFont('p6.ttf', 'Poppins', 'bold');
  const judul = 'Laporan Mutabaah Alquran'; doc.setProperties({ title: `${judul} ${aman(S.sekolah)}, ${rentang(D.a, D.z)}`, author: aman(S.sekolah) }); doc.setLanguage('id');
  let y = 0;
  const tulis = (t, x, yy, { u = 9, b = false, w = C.tinta, r = 'left', maks = 0 } = {}) => {
    doc.setFont('Poppins', b ? 'bold' : 'normal'); doc.setFontSize(u); doc.setTextColor(w); let s = aman(t);
    if (maks && doc.getTextWidth(s) > maks) { while (s && doc.getTextWidth(s + '…') > maks) s = s.slice(0, -1); s = s.trimEnd() + '…'; }
    doc.text(s, x, yy, { align: r });
  };
  /** Nama tidak pernah dipotong: yang kepanjangan turun ke baris berikutnya, dan tinggi barisnya ikut bertambah. */
  const pecah = (t, maks, u = 9, b = false) => { doc.setFont('Poppins', b ? 'bold' : 'normal'); doc.setFontSize(u); return doc.splitTextToSize(aman(t), maks); };
  const susun = (d, x, yy, jarak, o) => d.forEach((t, i) => tulis(t, x, yy + i * jarak, o));
  const kotak = (x, yy, w, h, warna, r = 0) => { doc.setFillColor(warna); if (r) doc.roundedRect(x, yy, w, h, r, r, 'F'); else doc.rect(x, yy, w, h, 'F'); };
  const garis = (yy) => { doc.setDrawColor(C.garis); doc.setLineWidth(.25); doc.line(M, yy, W - M, yy); };
  const muat = (t) => { if (y + t <= BAWAH) return false; doc.addPage(); y = M + 2; return true; };
  const bab = (t, sisa = 24) => { muat(sisa); tulis(t, M, y + 5, { u: 12, b: true }); y += 9; };

  /* kepala: pita biru dengan garis ombak seperti di aplikasi */
  kotak(0, 0, W, 44, C.kepala); doc.setFillColor('#ffffff');
  const k = W / 390, o = 11 / 64; doc.lines([[46 * k, 20 * o, 112 * k, 24 * o, 186 * k, 2 * o], [76 * k, -23 * o, 136 * k, -38 * o, 204 * k, -42 * o], [0, 64 * o], [-W, 0]], 0, 33 + 42 * o, [1, 1], 'F', true);
  kotak(M, 9, 19, 19, '#ffffff', 5); doc.addImage(logo, 'JPEG', M + 1.5, 10.5, 16, 16);
  tulis(judul, M + 24, 16, { u: 17, b: true, w: '#ffffff' }); tulis(S.sekolah, M + 24, 22, { u: 10, w: '#ffffff' });
  tulis(`${rentang(D.a, D.z)}, ${D.diKelas ? D.diKelas + ', ' : ''}${D.guru ? 'halaqoh ' + namaMusyrif(D.guru) : 'semua musyrif'}`, M + 24, 27.5, { u: 10, w: '#ffffff', maks: L - 24 });
  y = 50;

  /* angka utama */
  const T = D.total, lebar = (L - 9) / 4;
  [[`${T.setor} dari ${T.santri}`, 'santri setor'], [angka(T.setoran), 'setoran'], [hal(T.baru), 'halaman ziyadah'], [persen(T), 'setoran hasilnya Lanjut']].forEach(([n, t], i) => { const x = M + i * (lebar + 3); kotak(x, y, lebar, 19, C.isi, 3); tulis(n, x + 4, y + 9, { u: 15, b: true }); tulis(t, x + 4, y + 14.5, { u: 8, w: C.tinta2, maks: lebar - 6 }); });
  y += 26;

  /* libur di periode ini, supaya hari yang kosong tidak disangka lupa */
  if (D.libur.length) {
    doc.setFont('Poppins', 'normal'); doc.setFontSize(9); const teks = doc.splitTextToSize(aman(`Libur di periode ini: ${D.libur.map((l) => `${l.ket} (${rentang(l.mulai, l.selesai)})`).join(', ')}.`), L);
    teks.forEach((b) => { muat(5); tulis(b, M, y, { w: C.tinta2 }); y += 4.8; }); y += 3;
  }

  /* kehadiran: satu batang bertumpuk */
  if (T.k.tercatat) {
    const J = [['Setor', T.k.setor, '#0f5fd0'], ['Hadir, tidak setor', T.k.tanpa, '#74aef4'], ['Izin', T.k.Izin, '#0a8585'], ['Sakit', T.k.Sakit, '#d99a00'], ['Alpha', T.k.Alpha, '#c8322b'], ['Lainnya', T.k.Lainnya, '#8a95a6']].filter((x) => x[1]);
    bab('Kehadiran'); tulis(`Hadir ${angka(T.k.hadir)} dari ${angka(T.k.tercatat)} catatan harian santri (${Math.round(T.k.hadir / T.k.tercatat * 100)}%).`, M, y + 1, { u: 9, w: C.tinta2 }); y += 4;
    let x = M; const ruang = L - .7 * (J.length - 1); J.forEach(([, n, w]) => { const p = ruang * n / T.k.tercatat; kotak(x, y, p, 3.6, w); x += p + .7; }); y += 8.5;
    x = M; J.forEach(([t, n, w]) => { kotak(x, y - 2.5, 3, 3, w, .8); const s = `${t} ${angka(n)}`; tulis(s, x + 4.5, y, { u: 8.5 }); x += 4.5 + doc.getTextWidth(aman(s)) + 6; }); y += 9;
  }

  /* rekap per musyrif */
  if (!D.guru && D.grup.length) {
    bab('Per musyrif'); const kol = [M, M + 60, M + 124, M + 144, M + 162, M + 179];
    const kepala = () => { kotak(M, y, L, 7, C.isi, 1.5); [['Musyrif', kol[0] + 3, 'left'], ['Santri yang setor', kol[1], 'left'], ['Setoran', kol[2], 'right'], ['Hal baru', kol[3], 'right'], ['Lanjut', kol[4], 'right'], ['Hadir', kol[5], 'right']].forEach(([t, x, r]) => tulis(t, x, y + 4.7, { u: 8, b: true, w: C.tinta2, r })); y += 7; };
    kepala();
    D.grup.forEach((g, i) => {
      const nama = pecah(g.nama, 54, 9, true), tinggi = 9 + 4 * (nama.length - 1); if (muat(tinggi)) kepala(); else if (i) garis(y);
      susun(nama, kol[0] + 3, y + 5.7, 4, { b: true }); kotak(kol[1], y + 3.6, 30, 2.2, C.rel, 1.1); if (g.setor) kotak(kol[1], y + 3.6, Math.max(2.2, 30 * g.setor / g.santri), 2.2, C.data, 1.1);
      tulis(`${g.setor} dari ${g.santri}`, kol[1] + 33, y + 5.7); tulis(angka(g.setoran), kol[2], y + 5.7, { r: 'right' }); tulis(hal(g.baru), kol[3], y + 5.7, { r: 'right' }); tulis(persen(g), kol[4], y + 5.7, { r: 'right' }); tulis(g.k.tercatat ? Math.round(g.k.hadir / g.k.tercatat * 100) + '%' : '–', kol[5], y + 5.7, { r: 'right' }); y += tinggi;
    });
    y += 7;
  }

  /* target sekolah per kelas: berapa yang melebihi target, sesuai, tertinggal, dan masih punya sisa semester lalu */
  if (D.kelas.length) {
    const kol = [M + 3, M + 16, M + 114, M + 128, M + 148.5, M + 179], kosong = D.kelas.reduce((n, k) => n + k.belum, 0);
    const kepala = () => { kotak(M, y, L, 7, C.isi, 1.5); [['Kelas', kol[0], 'left'], ['Target semester', kol[1], 'left'], ['Melebihi', kol[2], 'right'], ['Sesuai', kol[3], 'right'], ['Tertinggal', kol[4], 'right'], ['Sisa semester lalu', kol[5], 'right']].forEach(([t, x, r]) => tulis(t, x, y + 4.7, { u: 8, b: true, w: C.tinta2, r })); y += 7; };
    bab('Target sekolah'); kepala();
    D.kelas.forEach((k, i) => {
      if (muat(11)) kepala(); else if (i) garis(y); const r = tabelSekolah()[k.t.n - 1];
      tulis(NAMA_KELAS[k.t.kelas], kol[0], y + 4.8, { b: true }); tulis(`Semester ${k.t.n}: ${r.hal ? `${teksAyat(ayatUrut(r.a))} – ${teksAyat(r.sampai)}` : "murojaah persiapan tasmi' 5 juz"}`, kol[1], y + 4.8, { maks: 82 }); tulis(`Paling lambat ${tgl(k.t.selesai, 'sedang')}`, kol[1], y + 8.7, { u: 7.5, w: C.tinta2 });
      ['lebih', 'sesuai', 'kurang', 'hutang'].forEach((v, n) => tulis(k[v], kol[2 + n], y + 4.8, { r: 'right', b: n !== 1 && k[v] > 0, w: n === 1 || !k[v] ? C.tinta : n ? C.ulang : C.hijauTeks })); y += 11;
    });
    if (kosong) { muat(6); tulis(`${kosong} santri belum diisi hafalan awalnya, jadi targetnya belum bisa dihitung.`, M, y + 3.5, { u: 8, w: C.tinta2 }); y += 5; }
    y += 7;
  }

  /* santri lanjutan: hafalannya sudah lewat target sekolah, jadi suratnya beda. Bar biru targetnya, disambung hijau kalau sudah lewat lagi */
  if (D.lanjut.length) {
    const kol = [M + 3, M + 50, M + 64, M + 118, M + 142, M + 179], kepala = () => { kotak(M, y, L, 7, C.isi, 1.5); [['Santri', kol[0], 'left'], ['Kelas', kol[1], 'left'], ['Target semester ini', kol[2], 'left'], ['Paling lambat', kol[3], 'left'], ['Hafalan', kol[4], 'left']].forEach(([t, x, r]) => tulis(t, x, y + 4.7, { u: 8, b: true, w: C.tinta2, r })); y += 7; };
    bab('Santri lanjutan', 30); tulis(`Hafalan ${D.lanjut.length} santri ini sudah lewat target sekolah. Jumlah halamannya tetap sama, surat dan ayatnya yang menyesuaikan.`, M, y + 1, { u: 8, w: C.tinta2 }); y += 4; kepala();
    D.lanjut.forEach(({ s, x }, i) => {
      const nama = pecah(namaS(s), 45, 9, true), kls = pecah(s.kelas || '–', 13), tinggi = 9 + 4 * (Math.max(nama.length, kls.length) - 1); if (muat(tinggi)) kepala(); else if (i) garis(y); const lebih = x.status === 'lebih', biru = lebih ? Math.max(3, 15 * x.hal / (x.hal + x.luar)) : 15 * Math.min(1, x.dapat / (x.hal || 1));
      susun(nama, kol[0], y + 5.7, 4, { b: true }); susun(kls, kol[1], y + 5.7, 4); tulis(x.hal ? rentangAyat(x.mula, x.sampai) : 'Selesai', kol[2], y + 5.7, { u: 8.5, maks: 52 }); tulis(tgl(x.selesai, 'sedang'), kol[3], y + 5.7, { u: 8.5 });
      kotak(kol[4], y + 3.6, 15, 2.2, lebih ? C.hijau : C.rel, 1.1); if (x.dapat >= .05) kotak(kol[4], y + 3.6, Math.max(2.2, biru), 2.2, C.data, 1.1); tulis(lebih ? `lewat ${hal(x.luar)} hal` : `${hal(Math.min(x.dapat, x.penuh))} / ${x.penuh} hal`, kol[5], y + 5.7, { u: 8.5, r: 'right', w: lebih ? C.hijauTeks : C.tinta }); y += tinggi;
    });
    y += 7;
  }

  /* perlu perhatian */
  const daftar = (t, isi) => {
    doc.setFont('Poppins', 'normal'); doc.setFontSize(9); const teks = doc.splitTextToSize(aman(isi.join(', ') + '.'), L);
    muat(16); tulis(t, M, y + 4, { b: true, w: C.ulang }); y += 9;
    teks.forEach((b) => { muat(5); tulis(b, M, y); y += 4.8; }); y += 3;
  };
  if (D.belum.length || D.alpha.length || D.diam.length || D.hutang.length || D.kurang.length || D.khusus.length) {
    bab('Perlu perhatian');
    if (D.belum.length) daftar(D.belum.length === T.santri ? `Belum ada santri yang setor di periode ini (${T.santri} santri)` : `Belum setor di periode ini (${D.belum.length} santri)`, D.belum.map((r) => { const k = [r.s.kelas, r.sebab ? labelAbsen(r.sebab).toLowerCase() : ''].filter(Boolean).join(', '); return `${namaS(r.s)}${k ? ` (${k})` : ''}`; }));
    if (D.alpha.length) daftar(`Alpha 2 hari atau lebih (${D.alpha.length} santri)`, D.alpha.map((r) => `${namaS(r.s)} (${r.k.Alpha} hari)`));
    if (D.diam.length) daftar(`Tidak setor 5 hari sekolah atau lebih sampai ${tgl(D.z)} (${D.diam.length} santri)`, D.diam.map((r) => `${namaS(r.s)} (${diam(r, D.z)} hari${r.sebab ? ', ' + labelAbsen(r.sebab).toLowerCase() : ''})`));
    if (D.hutang.length) daftar(`Masih punya sisa semester lalu (${D.hutang.length} santri)`, D.hutang.map((r) => `${namaS(r.s)} (${seberapa(r.t.kurangnya, r.t.kurangBaris)})`));
    if (D.kurang.length) daftar(`Tertinggal lebih dari 2 halaman dari target semester ini (${D.kurang.length} santri)`, D.kurang.map((r) => `${namaS(r.s)} (${seberapa(r.t.kurangnya, r.t.kurangBaris)})`));
    if (D.khusus.length) daftar(`Semua target sekolah sudah lewat, belum punya target khusus (${D.khusus.length} santri)`, D.khusus.map((r) => namaS(r.s)));
    y += 3;
  }

  /* rincian per santri */
  const X = { no: M + 7, nama: M + 10, kelas: M + 66, hadir: M + 90, S: M + 97, I: M + 103, A: M + 109, L: M + 115, n: M + 128.5, baru: M + 142, total: M + 155, target: W - M - 3 };
  const ABS = [['S', 'Sakit'], ['I', 'Izin'], ['A', 'Alpha'], ['L', 'Lainnya']];
  const kepalaS = () => { kotak(M, y, L, 7, C.isi, 1.5); [['No', X.no, 'right'], ['Santri', X.nama, 'left'], ['Kelas', X.kelas, 'left'], ['Hadir', X.hadir, 'right'], ...ABS.map(([t]) => [t, X[t], 'right']), ['Setoran', X.n, 'right'], ['Hal baru', X.baru, 'right'], ['Hafalan', X.total, 'right'], ['Target', X.target, 'right']].forEach(([t, x, r]) => tulis(t, x, y + 4.7, { u: 8, b: true, w: C.tinta2, r })); y += 7; };
  if (D.grup.length) { bab('Rincian santri', 60); tulis(`Hadir dan S (sakit), I (izin), A (alpha), L (lainnya) dalam hari. Hal baru: halaman ziyadah di periode ini.`, M, y + 1, { u: 8, w: C.tinta2 }); tulis(`Hafalan dan target dihitung sampai ${tgl(D.z, 'sedang')}. Sisa semester lalu: target semester sebelumnya yang belum selesai.`, M, y + 5, { u: 8, w: C.tinta2 }); y += 9; }
  D.grup.forEach((g) => {
    muat(14 + 11 * Math.min(3, g.baris.length)); const namaGrup = (l) => { tulis(g.nama + (l ? ' (sambungan)' : ''), M, y + 4.5, { u: 10, b: true, w: C.baik }); tulis(`${g.setor} dari ${g.santri} santri setor`, W - M, y + 4.5, { u: 8.5, w: C.tinta2, r: 'right' }); y += 7; kepalaS(); };
    namaGrup(false);
    g.baris.forEach((r, i) => {
      const [t, ...lain] = r.target, x = r.akhir, nama = pecah(namaS(r.s), 54, 9, true), kls = pecah(r.s.kelas || '–', 17);
      const akhir = pecah(x ? `Terakhir ${tgl(x.tgl)}: ${x.keg === 'Ujian' ? 'ujian ' : x.keg === BADAL ? "badal tasmi' " : lewatExtra(x.keg) ? "tasmi' " : ''}${diuji(x) ? `${bacaan(x).toLowerCase()}, ${labelHasil(x).toLowerCase()}, diuji ${namaPenguji(x)}` : bacaan(x) + (x.hasil === 'Ulangi' ? ', ulangi' : '')}` : 'Belum pernah setor', 96, 7.5);
      const turun = 3.9 * (Math.max(nama.length, kls.length) - 1), susul = turun + 3.4 * (akhir.length - 1), tinggi = 11 + susul + 3.8 * lain.length; if (muat(tinggi)) namaGrup(true); else if (i) garis(y);
      tulis(i + 1, X.no, y + 4.8, { u: 8.5, w: C.tinta2, r: 'right' }); susun(nama, X.nama, y + 4.8, 3.9, { b: true });
      susun(akhir, X.nama, y + 8.7 + turun, 3.4, { u: 7.5, w: C.tinta2 });
      susun(kls, X.kelas, y + 4.8, 3.9); tulis(r.k.hadir || '–', X.hadir, y + 4.8, { r: 'right' }); ABS.forEach(([t, v]) => tulis(r.k[v] || '–', X[t], y + 4.8, { r: 'right', b: t === 'A' && r.k[v] > 0, w: !r.k[v] ? C.tinta2 : t === 'A' ? C.ulang : C.tinta })); tulis(r.n, X.n, y + 4.8, { r: 'right', b: !r.n, w: r.n ? C.tinta : C.ulang }); tulis(r.baru >= .05 ? hal(r.baru) : '–', X.baru, y + 4.8, { r: 'right' });
      tulis(r.p.hal ? `${angka(r.p.jumlahJuz)} juz` : r.s.halaqoh === 'Tahsin' ? 'Tahsin' : '–', X.total, y + 4.8, { r: 'right' });
      if (t) { const [warna, , teks] = statusTarget(t); const penuh = t.jenis === 'sekolah' ? t.penuh : hal(t.hal); tulis(t.hal ? `${t.tercapai && t.jenis === 'sekolah' ? penuh : hal(t.dapat)} / ${penuh} hal` : t.murojaah ? 'Murojaah' : 'Selesai', X.target, y + 4.8, { r: 'right' }); tulis(teks, X.target, y + 8.7, { u: 7.5, b: true, w: warna === 'ulang' ? C.ulang : warna === 'biasa' ? C.tinta2 : warna === 'lanjut' ? C.hijauTeks : C.baik, r: 'right' }); } else tulis('–', X.target, y + 4.8, { r: 'right' });
      lain.forEach((o, n) => { const [warna, , teks] = statusTarget(o), yy = y + 12.5 + susul + 3.8 * n; tulis(o.jenis === 'khusus' ? `Target khusus: ${isiTarget(o)}, paling lambat ${tgl(o.selesai, 'sedang')}, baru ${hal(o.dapat)}` : 'Target sekolah', X.nama, yy, { u: 7.5, w: C.tinta2, maks: 125 }); tulis(teks, X.target, yy, { u: 7.5, b: true, w: warna === 'ulang' ? C.ulang : C.baik, r: 'right' }); });
      y += tinggi;
    });
    y += 6;
  });

  /* kaki tiap halaman */
  const jam = (ms) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(ms), banyak = doc.getNumberOfPages();
  for (let i = 1; i <= banyak; i++) { doc.setPage(i); garis(H - 15); tulis(`Dibuat ${jam(Date.now())} WIB${S.terakhir ? `, data per ${jam(S.terakhir)}` : ''}${S.antre.size ? ', termasuk setoran yang belum terkirim' : ''}. Khusus internal sekolah.`, M, H - 10, { u: 7.5, w: C.tinta2 }); tulis(`${i} dari ${banyak}`, W - M, H - 10, { u: 7.5, w: C.tinta2, r: 'right' }); }
  const ekor = [D.guru && namaMusyrif(D.guru), D.diKelas].filter(Boolean).map((t) => '_' + aman(t.charAt(0).toUpperCase() + t.slice(1)).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')).join('');
  return new File([doc.output('blob')], `Laporan-Mutabaah-Alquran_${D.a}_sd_${D.z}${ekor}.pdf`, { type: 'application/pdf' });
}
