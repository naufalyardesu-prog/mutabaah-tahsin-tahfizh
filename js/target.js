// Target hafalan: per kelas (diisi admin, otomatis berlaku buat semua santrinya) dan khusus per anak (diisi musyrif atau admin).
// Isinya jumlah halaman, atau sampai surat dan ayat mana. Statusnya tidak pernah diketik, selalu dihitung di sini dari setoran.
import { S } from './store.js';
import { Q, KURIKULUM, juzKe, akhirJuz, beratAyat, teksAyat } from './quran.js';
import { hariIni, geser, selisih, hariSekolah, tgl, angka, rentang } from './util.js';

export const nomorHari = (t) => Date.UTC(+t.slice(0, 4), t.slice(5, 7) - 1, +t.slice(8, 10)) / 864e5;
const dariNomor = (n) => new Date(n * 864e5).toISOString().slice(0, 10);

/* ---------- kelas: "VII", "7", "7A", "Kelas VII B" ---------- */
const ROMAWI = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
const tanpaKata = (k) => String(k || '').trim().replace(/^kelas\s+/i, '');
function bacaKelas(k) {
  const t = tanpaKata(k).toUpperCase(), m = /^(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|\d{1,2})(?:$|[\s./_-]+(.*)$|([A-Z]?\d*)$)/.exec(t), rapat = (x) => String(x || '').replace(/[^A-Z0-9]/g, '');
  return m ? { n: +m[1] || ROMAWI[m[1]], sub: rapat(m[2] || m[3]), dasar: m[1] } : { n: 0, sub: rapat(t), dasar: tanpaKata(k) };
}
/** Target kelas VII berlaku buat VII, VII A, dan 7B. Target VII A cuma buat VII A. */
export const cocokKelas = (target, kelas) => { const a = bacaKelas(target), b = bacaKelas(kelas); return !!(b.n || b.sub) && a.n === b.n && (a.n && !a.sub ? true : a.sub === b.sub); };
/** Pilihan kelas di form, diambil dari kelas santri yang ada: [isi, tulisan]. */
export function pilihanKelas(santri) {
  const per = new Map();
  santri.forEach((s) => { const b = bacaKelas(s.kelas); if (!b.n && !b.sub) return; const id = b.n || b.sub; if (!per.has(id)) per.set(id, { n: b.n || 99, dasar: b.dasar, sub: new Map() }); if (b.n && b.sub) per.get(id).sub.set(b.sub, tanpaKata(s.kelas)); });
  return [...per.values()].sort((a, b) => a.n - b.n || a.dasar.localeCompare(b.dasar)).flatMap((g) => [[g.dasar, g.sub.size ? `Semua ${g.dasar}` : g.dasar], ...[...g.sub.values()].sort().map((k) => [k, k])]);
}

/* ---------- sampai surat dan ayat mana. Urutannya ikut kurikulum: juz sebelumnya penuh, lalu juz itu sampai ayatnya ---------- */
function tiapAyat(z, f) { const jz = juzKe(z); for (const j of KURIKULUM) { const b = j === jz ? z : akhirJuz(j); for (let i = Q.juz[j - 1]; i <= b; i++) f(i); if (j === jz) return; } }
export const halamanSampai = (z) => { const [bobot] = beratAyat(); let n = 0; tiapAyat(z, (i) => { n += bobot[i]; }); return n; };
const daftarJuz = (d) => 'juz ' + (d.length > 4 ? `26–30${d.length > 5 ? ` dan 1${d.length > 6 ? '–' + (d.length - 5) : ''}` : ''}` : d.length > 1 ? `${d.slice(0, -1).join(', ')} dan ${d.at(-1)}` : d[0]);
/** "juz 30 dan 29", atau "juz 30, lalu juz 29 sampai Al-Qalam 42". */
export function isiSampai(z) {
  const j = juzKe(z), i = KURIKULUM.indexOf(j), penuh = z === akhirJuz(j), d = KURIKULUM.slice(0, penuh ? i + 1 : i), sisa = `juz ${j} sampai ${teksAyat(z)}`;
  return penuh ? daftarJuz(d) : d.length ? `${daftarJuz(d)}, lalu ${sisa}` : sisa;
}
/** Target dalam halaman: kalau tercapai, kira-kira sampai ayat mana. Melanjutkan dari setoran terakhir sebelum targetnya mulai. */
function ujungHalaman(hal, mulai, d) {
  const [bobot] = beratAyat(), m = nomorHari(mulai), akhir = d.ziyadah.filter((x) => x.tgl < mulai).at(-1), ruas = KURIKULUM.map((j) => [Q.juz[j - 1], akhirJuz(j)]); let n = 0, ujung = 0;
  if (akhir) { const i = KURIKULUM.indexOf(juzKe(akhir.sampai)), [a, z] = ruas[i]; ruas.push(...ruas.splice(0, i)); ruas[0] = [akhir.sampai + 1, z]; ruas.push([a, akhir.sampai]); }
  for (const [a, z] of ruas) for (let i = a; i <= z; i++) { if (d.hafal[i] && d.hafal[i] < m) continue; ujung = i; n += bobot[i]; if (n >= hal - 1e-6) return ujung; }
  return ujung || 6236;
}

/* ---------- target yang berlaku ---------- */
const BASI = 45;                                                             // target yang sudah lewat lebih dari ini tidak ditampilkan lagi
const lama = (t) => selisih(t.mulai, t.selesai), panjangDulu = (a, b) => lama(b) - lama(a);
/** Target kelas di tanggal itu. Tidak ada yang berjalan: yang baru saja selesai, atau yang berikutnya. Target kelas paralel (VII A) mengalahkan target satu angkatan (VII). */
function targetKelas(s, kini) {
  const d = S.targetKelas.filter((t) => cocokKelas(t.kelas, s.kelas) && !(s.terdaftar && s.terdaftar > t.selesai));
  let p = d.filter((t) => t.mulai <= kini && t.selesai >= kini);
  if (!p.length) p = d.filter((t) => t.selesai < kini && selisih(t.selesai, kini) <= BASI).sort((a, b) => selisih(a.selesai, b.selesai) || panjangDulu(a, b)).slice(0, 1);
  if (!p.length) p = d.filter((t) => t.mulai > kini).sort((a, b) => selisih(b.mulai, a.mulai) || panjangDulu(a, b)).slice(0, 1);
  const paralel = p.filter((t) => bacaKelas(t.kelas).sub);
  return (paralel.length ? paralel : p).slice().sort(panjangDulu);
}
/** Masih belajar membaca dan belum punya hafalan: target hafalan kelas belum berlaku buat dia. */
export const belumHafalan = (s, d) => s.halaqoh === 'Tahsin' && !d.hal;
/** `d`: hasil progres(). Yang utama di depan: target kelas yang paling panjang masanya, lalu target khusus. */
export function targetSantri(s, d, kini = hariIni()) {
  const k = s.target, khusus = k && (k.hal || k.sampai) && !(k.selesai < kini && selisih(k.selesai, kini) > BASI) ? [{ ...k, jenis: 'khusus' }] : [];
  const kelas = belumHafalan(s, d) ? [] : targetKelas(s, kini).map((t) => ({ ...t, jenis: 'kelas' }));
  if (!kelas.length) khusus.forEach((t) => { t.sendiri = true; });              // tidak ada target kelas: tidak perlu disebut khusus
  return [...kelas, ...khusus].map((t) => nilai(t, s, d, kini));
}

/** Satu target kelas tertentu, walaupun masanya sudah lewat. Yang tidak kena: null. */
export const nilaiKelas = (t, s, d) => (!cocokKelas(t.kelas, s.kelas) || belumHafalan(s, d) || (s.terdaftar && s.terdaftar > t.selesai) ? null : nilai({ ...t, jenis: 'kelas' }, s, d, hariIni()));

/** Halaman yang mestinya sudah tercapai di akhir tanggal d. Target dibagi rata ke hari sekolah, jadi akhir pekan dan libur datar. */
export const mestinyaPada = (t, d) => t.awal + (t.hal - t.awal) * hariSekolah(t.mulai, d < t.selesai ? d : t.selesai) / (hariSekolah(t.mulai, t.selesai) || 1);
/**
 * Status satu target. Sampai surat: dihitung dari seluruh hafalan (28 dari 43 halaman). Jumlah halaman: cuma yang bertambah selama masanya.
 * status: lebih, sesuai, kurang, atau nanti (belum mulai).
 */
function nilai(t, s, d, kini) {
  const [bobot] = beratAyat(), mulai = t.jenis === 'kelas' && s.terdaftar > t.mulai ? s.terdaftar : t.mulai, m = nomorHari(mulai), tambah = {};   // santri pindahan dihitung sejak didaftarkan
  let awal = 0, hal = t.hal, dapat = 0, luar = 0, ujung = t.sampai;
  if (t.sampai) {
    const per = new Map(); hal = 0;
    tiapAyat(t.sampai, (i) => { const b = bobot[i], h = d.hafal[i]; hal += b; if (!h) return; dapat += b; if (h < m) awal += b; else per.set(h, (per.get(h) || 0) + b); });
    per.forEach((n, h) => { tambah[dariNomor(h)] = n; }); luar = d.hal - dapat;
  } else {
    Object.keys(d.tambah).forEach((k) => { if (k >= mulai && k <= t.selesai) { tambah[k] = d.tambah[k]; dapat += d.tambah[k]; } });
    ujung = ujungHalaman(hal, mulai, d);
  }
  const lewat = kini > t.selesai, nanti = kini < mulai, r = { ...t, mulaiAsli: t.mulai, mulai, awal, hal, dapat, luar, ujung, tambah, lewat, tol: Math.min(1, Math.max(.25, .15 * (hal - awal))) };
  r.mestinya = mestinyaPada(r, kini < hariIni() ? kini : geser(kini, -1));     // hari ini belum ditagih, setorannya bisa jadi belum masuk
  r.beda = dapat - r.mestinya; r.tercapai = dapat >= hal - .05; r.lebihnya = r.tercapai ? (t.sampai ? luar : dapat - hal) : 0;
  r.status = nanti ? 'nanti' : (lewat && !r.tercapai) || r.beda < -r.tol ? 'kurang' : r.beda > r.tol || r.lebihnya > r.tol ? 'lebih' : 'sesuai';
  r.kurangnya = r.status !== 'kurang' ? 0 : lewat ? hal - dapat : -r.beda;
  r.sisaHari = lewat ? 0 : hariSekolah(nanti ? mulai : kini, t.selesai); r.perPekan = r.sisaHari ? Math.max(0, hal - dapat) / r.sisaHari * 5 : 0;
  return r;
}

/* ---------- kalimat ---------- */
export const namaKelas = (k) => 'kelas ' + tanpaKata(k);
export const judulTarget = (t) => (t.jenis === 'kelas' ? `Target ${namaKelas(t.kelas)}` : t.sendiri ? 'Target hafalan' : 'Target khusus');
/** [warna, ikon, tulisan]. wali: dibaca orang tua, jadi kata "tertinggal" tidak dipakai. */
export function statusTarget(t, wali) {
  if (t.status === 'nanti') return ['biasa', 'kalender', `Mulai ${tgl(t.mulai)}`];
  if (t.status === 'kurang') return ['ulang', 'target', `${t.lewat ? 'Kurang' : wali ? 'Perlu kejar' : 'Tertinggal'} ${angka(t.kurangnya)} halaman`];
  return t.tercapai && t.lebihnya <= t.tol ? ['baik', 'cek', 'Target tercapai'] : t.status === 'lebih' ? ['baik', 'naik', 'Melebihi target'] : ['baik', 'cek', 'Sesuai target'];
}
/** Isi targetnya saja: "sampai Al-Mursalat 50 (43 halaman)" atau "20 halaman". */
export const isiTarget = (t) => (t.sampai ? `sampai ${teksAyat(t.sampai)} (${angka(halamanSampai(t.sampai))} halaman)` : `${angka(t.hal)} halaman`);
export function kalimatTarget(t, wali) {
  const kira = t.sampai ? '' : ` Kira-kira sampai ${teksAyat(t.ujung)}.`, sisa = t.hal - t.dapat, masa = t.status === 'nanti' ? rentang(t.mulai, t.selesai) : `paling lambat ${tgl(t.selesai, 'sedang')}`, ada = t.dapat >= .05, d = angka(t.dapat);
  const luar = t.sampai && !t.tercapai && t.luar >= 1 ? ` Di luar target ini sudah hafal ${angka(t.luar)} halaman.` : '';
  const lebih = t.tercapai && t.lebihnya > t.tol ? angka(t.lebihnya) : '';
  const lanjut = t.tercapai || t.status === 'nanti' ? (lebih && !wali ? ` Lebih ${lebih} halaman dari target.` : '') : t.lewat ? ` Masa targetnya sudah lewat, masih kurang ${angka(sisa)} halaman.` : t.status === 'lebih' ? ` ${wali ? 'Masyaallah, lebih' : 'Lebih'} cepat ${angka(t.beda)} halaman dari jadwal.`
    : t.sisaHari > 5 ? (wali ? ` Supaya tercapai, perlu tambah sekitar ${angka(t.perPekan)} halaman tiap pekan sekolah.` : ` Butuh sekitar ${angka(t.perPekan)} halaman per pekan sekolah, sisa ${t.sisaHari} hari sekolah.`) : t.sisaHari ? ` Kurang ${angka(sisa)} halaman lagi, sisa ${t.sisaHari} hari sekolah.` : '';
  if (!wali) return `${d} dari ${angka(t.hal)} halaman, ${masa}.${t.sampai ? ` Targetnya sampai ${teksAyat(t.sampai)}.` : kira}${lanjut}${luar}`;
  if (t.tercapai) return t.sampai ? `Alhamdulillah, ananda sudah hafal ${isiSampai(t.sampai)}, ${lebih ? `bahkan lebih ${lebih} halaman dari targetnya` : 'sesuai targetnya'}.` : `Alhamdulillah, ananda sudah menghafal ${d} halaman dari target ${angka(t.hal)} halaman.`;
  return `Targetnya ${isiTarget(t)}, ${masa}.${kira}${ada ? ` Ananda sudah ${t.sampai ? '' : 'dapat '}${d} halaman.` : ''}${lanjut}${luar}`;
}
