// Target hafalan. Yang utama tabel target sekolah: otomatis ikut kelas dan semesternya. Sisanya dilanjutkan di semester berikutnya (di kode namanya hutang, di layar "sisa semester lalu"),
// yang sudah selesai langsung lanjut ke target semester berikutnya. Target khusus per anak buat yang semua target sekolahnya sudah lewat, atau yang perlu tambahan.
// Status, hutang, dan porsi sehari tidak pernah diketik, selalu dihitung di sini dari setoran.
import { S } from './store.js';
import { Q, KURIKULUM, beratAyat, barisAyat, ayatUrut, urutan, juzHafal, akhirHafal, akhirJuz, idAyat, teksAyat, juzUjian, juzKe, rentang as rentangAyat } from './quran.js';
import { hariIni, geser, selisih, hariSekolah, bukanSekolah, tgl, angka, rentang } from './util.js';

export const nomorHari = (t) => Date.UTC(+t.slice(0, 4), t.slice(5, 7) - 1, +t.slice(8, 10)) / 864e5;
const dariNomor = (n) => new Date(n * 864e5).toISOString().slice(0, 10), dua = (n) => String(n).padStart(2, '0');

/* ---------- kelas ---------- */
const ROMAWI = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
export const NAMA_KELAS = { 7: 'VII', 8: 'VIII', 9: 'IX' };
/** Penulisan yang beda tipis (VII, vii, 7, Kelas 7) dianggap kelas yang sama. Kelas paralel (7A, 7 B, VII-C) dibedakan: '7A', '7B', '7C'. */
export const kunciKelas = (k) => { const x = String(k || '').trim().replace(/^kelas\s+/i, '').toUpperCase(), t = tingkat(k); return t ? t + x.replace(/^(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|\d{1,2})(?=$|[\s./_-]|[A-Z]?\d*$)/, '').replace(/[^A-Z0-9]+/g, '') : x.replace(/[^A-Z0-9]+/g, ''); };
/** Isi saringan kelas: [nilai, tulisan]. '#7' = semua kelas VII, '7A' = satu kelas, '-' = kelasnya belum diisi. */
export function pilihanKelas(santri) {
  const per = new Map(), d = []; santri.forEach((s) => { const k = kunciKelas(s.kelas); if (k && !per.has(k)) per.set(k, { k, t: tingkat(s.kelas), nama: s.kelas.trim().replace(/^kelas\s+/i, '') }); });
  const urut = [...per.values()].sort((a, b) => (a.t || 99) - (b.t || 99) || a.k.localeCompare(b.k, 'id', { numeric: true }));
  urut.forEach((x, i) => { const polos = x.k === String(x.t), satu = urut.filter((y) => y.t === x.t).length === 1; if (x.t && (polos || !satu) && (!i || urut[i - 1].t !== x.t)) d.push([`#${x.t}`, `Kelas ${NAMA_KELAS[x.t] || x.t}`]); if (!polos) d.push([x.k, `Kelas ${x.nama}`]); });
  return d.length && santri.some((s) => !kunciKelas(s.kelas)) ? [...d, ['-', 'Tanpa kelas']] : d;
}
export const cocokKelas = (s, v) => !v || (v === '-' ? !kunciKelas(s.kelas) : v[0] === '#' ? tingkat(s.kelas) === +v.slice(1) : kunciKelas(s.kelas) === v);
/** 'kelas VII' atau 'tanpa kelas', buat ditulis di tengah kalimat. */
export const teksKelas = (v, santri) => { const x = pilihanKelas(santri).find(([k]) => k === v); return x ? x[1].charAt(0).toLowerCase() + x[1].slice(1) : ''; };
/** "VII", "7A", "Kelas VII B" jadi 7. Tidak terbaca: 0. */
export const tingkat = (k) => { const m = /^(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|\d{1,2})(?:$|[\s./_-]|[A-Z]?\d*$)/.exec(String(k || '').trim().replace(/^kelas\s+/i, '').toUpperCase()); return m ? +m[1] || ROMAWI[m[1]] : 0; };

/* ---------- tabel target sekolah: 5 juz dalam 5 semester, semester 6 murojaah ---------- */
/** Bawaannya dari tabel target tahfizh sekolah: [bulan mulai, bulan selesai, surat, ayat]. Admin bisa mengubahnya di Data, tab Target. */
const BAWAAN = [[11, 12, 88, 26], [1, 5, 114, 6], [7, 12, 60, 13], [1, 5, 55, 78], [7, 12, 50, 45], [1, 5, 0, 0]];
let ingat = {};
/** Semester 1 sampai 6. a sampai z: ruas urutan hafalan bagian semester itu. sampai 0: murojaah, tidak ada hafalan baru. */
export function tabelSekolah() {
  if (ingat.isi && ingat.dari === S.tabel) return ingat.isi;
  const [bobot] = beratAyat(), br = barisAyat(); let awal = 0;
  const isi = BAWAAN.map(([dari, ke, s, a], i) => {
    const r = { dari, ke, sampai: s ? idAyat(s - 1, a) : 0, ...(S.tabel && S.tabel[i]), n: i + 1, kelas: 7 + (i >> 1), a: awal, hal: 0, baris: 0 };
    r.z = r.sampai ? Math.max(awal, urutan(r.sampai) + 1) : awal; for (let k = r.a; k < r.z; k++) { r.hal += bobot[ayatUrut(k)]; r.baris += br[ayatUrut(k)]; }
    awal = r.z; return r;
  });
  ingat = { dari: S.tabel, isi }; return isi;
}
/** Kelas ini lagi di semester berapa, 1 sampai 6. Juli–Desember ganjil, Januari–Juni genap. Bukan kelas 7–9: 0. */
export const semesterKe = (kelas, t) => { const k = tingkat(kelas); return k > 6 && k < 10 ? (k - 7) * 2 + (+t.slice(5, 7) > 6 ? 1 : 2) : 0; };
/** Tanggal mulai dan selesai targetnya, di tahun yang sama dengan tanggal t. */
export const masaSemester = (n, t) => { const r = tabelSekolah()[n - 1], y = +t.slice(0, 4); return [`${y}-${dua(r.dari)}-01`, geser(`${r.ke > 11 ? y + 1 : y}-${dua(r.ke % 12 + 1)}-01`, -1)]; };

/* ---------- hafalan sebelum pakai aplikasi ---------- */
/** Sudah sampai mana dalam urutan sekolah: -1 belum diisi, 0 belum ada hafalan, selain itu nomor ayat terakhirnya. */
export function posisiAwal(s) {
  let p = s.hafal.sampai ? urutan(s.hafal.sampai) : -1;
  while (p < 6235) { const j = juzHafal(ayatUrut(p + 1)); if (!s.juzAwal.includes(j)) break; p = urutan(akhirHafal(j)); }
  return p >= 0 ? ayatUrut(p) : s.hafal.ada || s.juzAwal.length ? 0 : -1;
}
/** Juz yang sudah hafal di luar urutan itu, misalnya juz 1 dari sekolah lama. */
export const juzLain = (s) => { const z = posisiAwal(s), p = z > 0 ? urutan(z) : -1; return s.juzAwal.filter((j) => urutan(akhirHafal(j)) > p); };
/** Hafalan awalnya belum pernah diisi, jadi hutangnya belum bisa dihitung. Yang dari awal program sudah dicatat di aplikasi dianggap mulai dari nol. */
export function awalKosong(s, kini = hariIni()) {
  if (s.juzAwal.length || s.hafal.ada) return false;
  const masuk = +kini.slice(0, 4) - (+kini.slice(5, 7) > 6 ? 0 : 1) - (tingkat(s.kelas) - 7), pakai = s.terdaftar > S.hitung ? s.terdaftar : S.hitung;
  return !pakai || pakai > `${masuk}-${dua(tabelSekolah()[0].dari)}-01`;
}

/* ---------- sampai surat dan ayat mana, dalam urutan hafalan ---------- */
const tiapAyat = (z, f) => { for (let k = 0, n = urutan(z); k <= n; k++) f(ayatUrut(k)); };
export const halamanSampai = (z) => { const [bobot] = beratAyat(); let n = 0; tiapAyat(z, (i) => { n += bobot[i]; }); return n; };
const daftarJuz = (d) => 'juz ' + (d.length > 4 ? `26–30${d.length > 5 ? ` dan 1${d.length > 6 ? '–' + (d.length - 5) : ''}` : ''}` : d.length > 1 ? `${d.slice(0, -1).join(', ')} dan ${d.at(-1)}` : d[0]);
/** "juz 30 dan 29", atau "juz 30, lalu juz 29 sampai Al-Qalam 42". */
export function isiSampai(z) {
  const j = juzHafal(z), i = KURIKULUM.indexOf(j), penuh = z === akhirHafal(j), d = KURIKULUM.slice(0, penuh ? i + 1 : i), sisa = `juz ${j} sampai ${teksAyat(z)}`;
  return penuh ? daftarJuz(d) : d.length ? `${daftarJuz(d)}, lalu ${sisa}` : sisa;
}
/** Target dalam halaman: kalau tercapai, kira-kira sampai ayat mana. Melanjutkan dari setoran terakhir sebelum targetnya mulai. */
function ujungHalaman(hal, mulai, d) {
  const [bobot] = beratAyat(), m = nomorHari(mulai), akhir = d.ziyadah.filter((x) => x.tgl < mulai).at(-1), p = akhir ? urutan(akhir.sampai) + 1 : 0; let n = 0, ujung = 0;
  for (let k = 0; k < 6236; k++) { const i = ayatUrut((p + k) % 6236); if (d.hafal[i] && d.hafal[i] < m) continue; ujung = i; n += bobot[i]; if (n >= hal - 1e-6) return ujung; }
  return ujung || 6236;
}

/* ---------- target yang berlaku ---------- */
const BASI = 45, LUNAS = .1;                                                 // hari: target khusus yang sudah lewat selama ini tidak ditampilkan lagi. baris: sisa di bawah ini cuma pembulatan
/** Masih belajar membaca dan belum punya hafalan: target sekolahnya belum berlaku buat dia. */
export const belumHafalan = (s, d) => s.halaqoh === 'Tahsin' && !d.hal;
/** `d`: hasil progres(). Yang utama di depan: target sekolah, atau target khususnya kalau semua target sekolah sudah lewat. */
export function targetSantri(s, d, kini = hariIni()) {
  const k = s.target, ada = (k.hal || k.sampai) && !(k.selesai < kini && selisih(k.selesai, kini) > BASI), sekolah = belumHafalan(s, d) ? null : nilaiSekolah(s, d, kini);
  const khusus = ada ? nilaiKhusus({ ...k, jenis: 'khusus', sendiri: !sekolah }, d, kini) : null;
  const buntu = !khusus || khusus.lewat || khusus.tercapai;                   // tidak ada target khusus yang lagi jalan
  if (sekolah) {
    sekolah.lanjutan = sekolah.tercapai && !sekolah.hutangPer.length && (!sekolah.tamat || buntu) ? nilaiLanjutan(s, d, sekolah.n, kini) : null;   // yang semua targetnya sudah lewat boleh dibuatkan target khusus sendiri, itu yang dipakai
    sekolah.perluKhusus = sekolah.tamat && !sekolah.murojaah && !sekolah.lanjutan && buntu;
  }
  return (sekolah && sekolah.tamat ? [khusus, sekolah] : [sekolah, khusus]).filter(Boolean);
}

/** Target yang mestinya sudah tercapai di akhir tanggal d. Dibagi rata ke hari sekolah, jadi akhir pekan dan libur datar. */
export const mestinyaPada = (t, d) => t.hal * hariSekolah(t.mulai, d < t.selesai ? d : t.selesai) / (hariSekolah(t.mulai, t.selesai) || 1);
const batasLonggar = (n) => Math.min(1, Math.max(.25, .15 * n)), jumlah = (d, k) => d.reduce((a, x) => a + x[k], 0);

/**
 * Posisi satu santri di tabel target sekolah.
 * status: belum (hafalan awalnya belum diisi), hutang (target semester lalu belum selesai), kurang (tertinggal di semester ini), sesuai, lebih (sudah masuk target berikutnya), nanti (belum mulai).
 * awal dan tambah dipakai grafik: 0 berarti semua target semester lalu pas selesai, di bawah nol masih hutang.
 */
function nilaiSekolah(s, d, kini) {
  const n = semesterKe(s.kelas, kini); if (!n) return null;
  const T = tabelSekolah(), [mulai, selesai] = masaSemester(n, kini), m = nomorHari(mulai), [bobot] = beratAyat(), br = barisAyat(), tambah = {}, luar = []; let awal = 0, tuntas = 1;
  const isi = (h, b) => { if (h < m) awal += b; else { const t = dariNomor(h); tambah[t] = (tambah[t] || 0) + b; } };
  const per = T.map((x) => {
    const r = { n: x.n, kelas: x.kelas, hal: x.hal, baris: x.baris, ujung: x.sampai, mula: x.z > x.a ? ayatUrut(x.a) : 0, dapat: 0, sisaBaris: 0, dari: 0, sampai: 0 };
    for (let k = x.a; k < x.z; k++) {
      const i = ayatUrut(k), h = d.hafal[i];
      if (!h) { r.sisaBaris += br[i]; r.dari = r.dari || i; r.sampai = i; } else { r.dapat += bobot[i]; if (x.n > n) luar.push([h, bobot[i], juzKe(i), br[i]]); else { isi(h, bobot[i]); if (h > tuntas) tuntas = h; } }
    }
    r.selesai = r.sisaBaris < LUNAS; r.sisa = r.selesai ? 0 : r.hal - r.dapat; return r;
  });
  for (let k = T[5].z; k < 6236; k++) { const i = ayatUrut(k); if (d.hafal[i]) luar.push([d.hafal[i], bobot[i], juzKe(i), br[i]]); }
  const ini = per[n - 1], lunas = per.slice(0, n).every((x) => x.selesai), hutangPer = per.slice(0, n - 1).filter((x) => !x.selesai), hutang = jumlah(hutangPer, 'sisa'), hutangBaris = jumlah(hutangPer, 'sisaBaris');
  if (lunas) luar.forEach(([h, b]) => isi(Math.max(h, tuntas), b));               // hafalan di luar target semester ini baru dihitung setelah kewajibannya selesai
  awal -= jumlah(per.slice(0, n - 1), 'hal');
  const luarJuz = {}; if (lunas) luar.forEach(([, b, j]) => { luarJuz[j] = (luarJuz[j] || 0) + b; });   // buat peta juz: yang ini digambar hijau
  const lewat = kini > selesai, nanti = kini < mulai, r = {
    jenis: 'sekolah', luarJuz, n, kelas: T[n - 1].kelas, mulai, selesai, sampai: T[n - 1].sampai, hal: ini.hal, dapat: ini.dapat, per, hutang, hutangBaris, hutangPer, awal, tambah, lewat, luar: luar.reduce((a, x) => a + x[1], 0), luarBaris: luar.reduce((a, x) => a + x[3], 0),
    murojaah: !ini.hal, tamat: per.every((x) => x.selesai), tercapai: ini.selesai, tol: batasLonggar(ini.hal), sisaBaris: hutangBaris + (ini.selesai ? 0 : ini.sisaBaris)
  };
  r.mestinya = nanti || r.murojaah ? 0 : mestinyaPada(r, kini < hariIni() ? kini : geser(kini, -1));   // hari ini belum ditagih, setorannya bisa jadi belum masuk
  r.beda = r.dapat - r.mestinya;
  r.status = !lunas && awalKosong(s, kini) ? 'belum' : hutangPer.length ? 'hutang' : r.tercapai ? (r.luar > .03 && !r.murojaah ? 'lebih' : 'sesuai') : nanti ? 'nanti' : lewat || r.beda < -r.tol ? 'kurang' : 'sesuai';
  r.kurangnya = r.status === 'hutang' ? hutang : r.status !== 'kurang' ? 0 : lewat ? ini.sisa : -r.beda; r.kurangBaris = r.status === 'hutang' ? hutangBaris : r.hal ? r.kurangnya * ini.baris / r.hal : 0;
  r.sisaHari = lewat ? 0 : hariSekolah(nanti ? mulai : kini, selesai);
  return r;
}

/* ---------- target baru: target semester ininya sudah selesai ---------- */
const KECIL = 8;                                                             // halaman: sisa target yang lebih pendek dari ini digabung dengan target sesudahnya
const paruh = (t) => +t.slice(0, 4) * 2 + (+t.slice(5, 7) > 6 ? 1 : 0);
/** Mulai dan selesainya semester m, buat anak yang di tanggal `kini` ada di semester n. */
const masaNanti = (m, n, kini) => masaSemester(m, `${Math.floor((paruh(kini) + m - n) / 2)}-01-01`);
/**
 * Buat anak yang target sekolah semester ininya sudah selesai. Kelas dan semesternya tetap, yang menyesuaikan targetnya: diambil dari potongan kurikulum berikutnya, satu potong tiap semester. Habis 5 juz kurikulum, lanjut juz 1, 2, 3, satu juz tiap semester.
 * Target pertamanya jatuh di semester waktu mulai pakai aplikasi kalau porsi harian yang wajar masih cukup, kalau tidak di semester sesudahnya. Selesai satu, berikutnya jatuh di semester depannya lagi.
 * Yang dihitung cuma hafalan barunya, yang dibawa dari sebelum pakai aplikasi tidak ikut. Semester 5 sudah selesai: tinggal murojaah, jadi null.
 */
function nilaiLanjutan(s, d, n, kini) {
  const T = tabelSekolah(), [bobot] = beratAyat(), br = barisAyat(), H = d.hafal, p = aturPorsi(); if (!T[n - 1].hal) return null;
  const ukur = (x) => {                                                       // H = 1: dibawa dari sebelum aplikasi, tidak ikut dihitung
    const r = { hal: 0, baris: 0, dapat: 0, sisaBaris: 0, dari: 0, sampai: 0, akhir: 0 };
    x.ruas.forEach(([a, z]) => { for (let k = a; k < z; k++) { const i = ayatUrut(k), h = H[i]; if (h === 1) continue; if (h > r.akhir) r.akhir = h; r.hal += bobot[i]; r.baris += br[i]; r.dari = r.dari || i; r.sampai = i; if (h) r.dapat += bobot[i]; else r.sisaBaris += br[i]; } });
    return r;
  };
  const semua = T.filter((x) => x.hal).map((x) => ({ n: x.n, ruas: [[x.a, x.z]] }));
  for (let k = T[5].z, m = 7; k < 6236 && m < 20; m++) { const z = urutan(akhirHafal(juzHafal(ayatUrut(k)))) + 1; semua.push({ n: m, ruas: [[k, z]] }); k = z; }
  const target = semua.filter((x) => ukur(x).baris >= LUNAS); if (!target.length) return null;
  const pakai = s.terdaftar > S.hitung ? s.terdaftar : S.hitung, t0 = pakai && pakai < kini ? pakai : kini, semPada = (t) => Math.min(n, Math.max(1, n + paruh(t) - paruh(kini)));
  const slot = (m) => { while (m < 7 && !T[m - 1].hal) m++; return m; };     // semester murojaah dilewati
  const c0 = semPada(t0), [a0, z0] = masaNanti(c0, n, kini), hari = hariSekolah(t0 > a0 ? t0 : a0, z0), pertama = (x) => slot(hari && ukur(x).baris / hari < (p.min + p.maks) / 2 + .001 ? c0 : c0 + 1);
  let mulaiDi = pertama(target[0]);
  if (target[1] && target[0].n > c0 + 1 && ukur(target[0]).hal < KECIL) { const [x, y] = target; target.splice(0, 2, { n: x.n, ruas: [...x.ruas, ...y.ruas] }); mulaiDi = pertama(target[0]); }
  const semuanya = target.map((x) => ukur(x)), i = semuanya.findIndex((x) => x.sisaBaris >= LUNAS); if (i < 0) return null;
  const sejak = i ? dariNomor(Math.max(...semuanya.slice(0, i).map((x) => x.akhir))) : t0, sem = slot(Math.max(n, i ? semPada(sejak) + 1 : mulaiDi));
  if (sem > 6) return null;
  const tambah = {}, m0 = nomorHari(sejak); let awal = 0; target[i].ruas.forEach(([a, z]) => { for (let k = a; k < z; k++) { const j = ayatUrut(k), h = H[j]; if (h > 1 && h < m0) awal += bobot[j]; else if (h > 1) { const t = dariNomor(h); tambah[t] = (tambah[t] || 0) + bobot[j]; } } });
  const r = { jenis: 'lanjutan', ...semuanya[i], mulai: sejak, selesai: masaNanti(sem, n, kini)[1], awal, tambah };
  r.lewat = kini > r.selesai;
  r.mestinya = r.lewat ? r.hal : mestinyaPada(r, kini < hariIni() ? kini : geser(kini, -1)); r.sisaHari = r.lewat ? 0 : hariSekolah(kini, r.selesai);
  return r;
}

/** Status satu target khusus. Yang dihitung cuma halaman yang bertambah sejak targetnya mulai, baik yang diisi sampai surat mana maupun jumlah halaman. */
function nilaiKhusus(t, d, kini) {
  const [bobot] = beratAyat(), br = barisAyat(), m = nomorHari(t.mulai), tambah = {}; let awal = 0, hal = t.hal, dapat = 0, luar = 0, ujung = t.sampai, sisaBaris = 0;
  if (t.sampai) {
    const per = new Map(); hal = 0;
    tiapAyat(t.sampai, (i) => { const b = bobot[i], h = d.hafal[i]; hal += b; if (!h) { sisaBaris += br[i]; return; } dapat += b; if (h < m) awal += b; else per.set(h, (per.get(h) || 0) + b); });
    per.forEach((n, h) => { tambah[dariNomor(h)] = n; }); luar = d.hal - dapat; hal -= awal; dapat -= awal;
  } else {
    Object.keys(d.tambah).forEach((k) => { if (k >= t.mulai && k <= t.selesai) { tambah[k] = d.tambah[k]; dapat += d.tambah[k]; } });
    ujung = ujungHalaman(hal, t.mulai, d); sisaBaris = Math.max(0, hal - dapat) * 15;
  }
  const lewat = kini > t.selesai, nanti = kini < t.mulai, r = { ...t, awal: 0, hal, dapat, luar, ujung, tambah, lewat, sisaBaris, tol: batasLonggar(hal) };
  r.mestinya = mestinyaPada(r, kini < hariIni() ? kini : geser(kini, -1)); r.beda = dapat - r.mestinya; r.tercapai = dapat >= hal - .05; r.lebihnya = r.tercapai ? (t.sampai ? luar : dapat - hal) : 0;
  r.status = nanti ? 'nanti' : r.tercapai ? (r.lebihnya > r.tol ? 'lebih' : 'sesuai') : lewat || r.beda < -r.tol ? 'kurang' : 'sesuai';
  r.kurangnya = r.status !== 'kurang' ? 0 : lewat ? hal - dapat : -r.beda; r.kurangBaris = r.kurangnya * 15;
  r.sisaHari = lewat ? 0 : hariSekolah(nanti ? t.mulai : kini, t.selesai); r.perPekan = r.sisaHari ? Math.max(0, hal - dapat) / r.sisaHari * 5 : 0;
  return r;
}

/* ---------- porsi setoran sehari ---------- */
/** Bawaan dari sekolah: 5–10 baris, ditambah kalau telat supaya cepat terkejar. */
export const PORSI = { min: 5, maks: 10, tambah: 5 };
export const aturPorsi = () => S.porsi || PORSI;
/** Porsi satu anak: paling sedikit dan paling banyak berapa baris. `d`: semua targetnya. Satu saja tertinggal atau berhutang, porsinya ditambah sampai kekejar. */
export function porsi(d) {
  const p = aturPorsi(), telat = d.find((t) => t.status === 'hutang' || t.status === 'kurang') || null, tambah = telat ? p.tambah : 0, a = p.min + tambah, z = p.maks + tambah;
  return { a, z, telat, teks: a === z ? `${a} baris` : `${a}–${z} baris` };
}
/** Masih ada target yang harus ditambah hafalannya? Tidak, kalau belum mulai, tinggal murojaah, atau target khususnya sudah tercapai. */
export const adaPorsi = (d) => d.some((t) => t.status !== 'nanti' && !(t.murojaah && t.tamat) && !(t.jenis === 'khusus' && t.tercapai));
/** Tanggal hari sekolah ke-n sejak t, t sendiri ikut dihitung. */
export function hariKe(t, n) { for (let i = 0; i < 900; i++, t = geser(t, 1)) if (!bukanSekolah(t) && --n <= 0) return t; return ''; }
/** Rata-rata baris ziyadah tiap hari sekolah, 10 hari sekolah terakhir sejak aplikasinya dipakai. Belum sampai 3 hari: null. */
export function rataBaris(s, d) {
  const kini = hariIni(), sejak = s.terdaftar > S.hitung ? s.terdaftar : S.hitung || '', baris = d.tambahBaris; let n = 0, b = 0;
  for (let t = baris[kini] ? kini : geser(kini, -1), i = 0; i < 90 && n < 10 && t >= sejak; t = geser(t, -1), i++) if (baris[t] || !bukanSekolah(t)) { n++; b += baris[t] || 0; }
  return n < 3 ? null : { n, baris: b / n };
}
/** Juz yang hafalannya selesai di aplikasi tapi belum lulus ujian kenaikan juz. */
export function perluUjian(d, daftar) {
  const lulus = new Set(daftar.filter((x) => x.keg === 'Ujian' && x.hasil === 'Lanjut').flatMap((x) => juzUjian(x) || []));
  return d.juz.filter((j) => j.ada > j.dari - .01 && !lulus.has(j.no)).map((j) => j.no).filter((j) => { for (let i = Q.juz[j - 1]; i <= akhirJuz(j); i++) if (d.hafal[i] > 1) return true; return false; });
}

/* ---------- kalimat ---------- */
/** "3,5 halaman", atau "7 baris" kalau belum sampai sehalaman. */
export const banyak = (hal, baris) => (hal >= .95 ? `${angka(hal)} halaman` : `${Math.max(1, Math.ceil(baris - .05))} baris`);
/** Jumlah halaman satu semester ditulis bulat ke atas, sama seperti di tabel sekolah: 24,2 jadi 25. */
export const totalHal = (n) => Math.ceil(n - .05);
/** Patokannya kelas santri yang sebenarnya, sejauh apa pun hafalannya. panjang: dipakai di pesan WA. */
export const judulTarget = (t, panjang) => (t.jenis === 'sekolah' ? `${panjang ? 'Target kelas' : 'Kelas'} ${NAMA_KELAS[t.kelas]}, semester ${t.n}` : t.sendiri ? 'Target hafalan' : 'Target khusus');
/** [warna, ikon, tulisan]. wali: dibaca orang tua, jadi "sisa semester lalu" dan "tertinggal" ditulis lebih halus. Di layar tidak ada kata hutang. */
export function statusTarget(t, wali) {
  const h = banyak(t.kurangnya, t.kurangBaris);
  if (t.status === 'belum') return ['biasa', 'target', wali ? 'Sedang dilengkapi' : 'Hafalan awal belum diisi'];
  if (t.status === 'nanti') return ['biasa', 'kalender', `Mulai ${tgl(t.mulai)}`];
  if (t.status === 'hutang') return ['ulang', 'target', `${wali ? 'Perlu kejar' : 'Sisa semester lalu'} ${h}`];
  if (t.status === 'kurang') return ['ulang', 'target', `${t.lewat ? 'Kurang' : wali ? 'Perlu kejar' : 'Tertinggal'} ${h}`];
  if (t.jenis === 'sekolah' && t.status === 'lebih') return ['lanjut', 'naik', t.lanjutan ? 'Target lanjutan' : 'Semua target selesai'];   // hijau: ada hafalan yang sudah lewat target semester ini
  if (t.tamat) return t.murojaah ? ['baik', 'buku', 'Murojaah 5 juz'] : ['baik', 'cek', 'Semua target selesai'];
  return t.status === 'lebih' ? ['baik', 'naik', 'Melebihi target'] : ['baik', 'cek', t.tercapai ? 'Target tercapai' : 'Sesuai target'];
}
const kapital = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** Kalimat di bawah judul kalau target semester ininya sudah selesai. */
export function ketSelesai(t, wali) {
  if (!t.tercapai || t.murojaah || t.hutangPer.length) return '';
  const isi = `${t.tamat ? 'semua target sekolah' : 'target sekolah semester ini'} sudah selesai`, lanjut = t.status === 'lebih' && t.lanjutan;
  return wali ? `Masyaallah, ${isi}.${lanjut ? ' Sekarang ananda lanjut ke target baru.' : ''}` : `${kapital(isi)}${lanjut ? ', jadi lanjut ke target baru' : ''}.`;
}
/** Batas waktunya, posisi seharusnya kalau tertinggal, dan kira-kira kapan selesainya. a: porsi paling sedikit sehari. */
export function waktuLanjutan(x, { a = aturPorsi().min, wali = false, kini = hariIni() } = {}) {
  if (x.lewat) return `Batasnya ${tgl(x.selesai, 'sedang')} sudah lewat, sisanya dilanjutkan di semester berikutnya.`;
  const perlu = Math.ceil(x.sisaBaris / (x.sisaHari || 1) - .01);
  return `Paling lambat ${tgl(x.selesai, 'sedang')}. ${x.mestinya - x.dapat > batasLonggar(x.hal) ? `${wali ? 'Idealnya' : 'Harusnya'} sekarang sudah ${angka(x.mestinya)} halaman. ` : ''}${perlu > a ? `Supaya selesai tepat waktu, perlu sekitar ${perlu} baris sehari.` : `Kalau rutin ${a} baris sehari, selesai sekitar ${tgl(hariKe(kini, Math.ceil(x.sisaBaris / a - .01)), 'sedang')}.`}`;
}
/**
 * Rincian target sekolah: [judul, isi, keterangan, bar, kelas CSS, surat]. berikut: ayat awal setoran berikutnya. rata: hasil rataBaris().
 * layar: dipakai di aplikasi, jadi ada bar tiap semester. Yang tampil cuma dua semester di kelasnya, dan yang belum dijalani selalu kosong walau hafalannya sudah sampai situ. Tanpa itu cuma kalimatnya, buat pesan WA.
 * surat: nama surat dan ayatnya. Di layar dipisah supaya bisa ditulis sebesar judulnya, di pesan WA jadi awal keterangannya.
 * bar: { isi, warna, hal, luar, ket }. isi: 0–1. Tiga yang terakhir cuma ada kalau hafalannya sudah lewat target semester ini: halaman targetnya, halaman yang lewat (termasuk yang dibawa dari sebelum pakai aplikasi), dan kalimatnya.
 */
export function rinciSekolah(t, { wali = false, berikut = 0, rata = null, semua = [t], kini = hariIni(), layar = false } = {}) {
  const d = [], p = porsi(semua), { min, maks } = aturPorsi(), x = t.lanjutan, hijau = t.status === 'lebih';
  const tulis = (judul, isi, { surat = '', batas = '', ket = '', bar = null, kelas = '' } = {}) => {
    const awal = layar ? batas && kapital(batas) : `${surat}${surat && batas ? ', ' : ''}${batas}`;
    d.push([judul, isi, [awal && `${awal}.`, ket].filter(Boolean).join(' '), bar, kelas, layar ? surat : '']);
  };
  const sampai = t.sampai ? `Sampai ${teksAyat(t.sampai)}` : '', batas = `paling lambat ${tgl(t.selesai, 'sedang')}`, judul = layar ? `Semester ${t.n}` : 'Target semester ini', satunya = layar && t.status !== 'belum' && t.per.find((y) => y.kelas === t.kelas && y.n !== t.n);
  if (t.status === 'hutang') {
    const kelar = `Kalau rutin ${p.a} baris sehari, selesai sekitar ${tgl(hariKe(kini, Math.ceil(t.hutangBaris / p.a - .01)))}.`, h = t.hutangPer, nama = (y) => `Sisa semester ${y}`, bar = (y) => ({ isi: jumlah(y, 'dapat') / jumlah(y, 'hal'), warna: 'sisa' });
    if (h.length > 2) tulis(nama(`${h[0].n}–${h.at(-1).n}`), banyak(t.hutang, t.hutangBaris), { surat: `Mulai dari ${teksAyat(h[0].dari)}`, ket: kelar, bar: bar(h) });
    else h.forEach((y, i) => tulis(nama(y.n), banyak(y.sisa, y.sisaBaris), { surat: rentangAyat(y.dari, y.sampai), ket: i < h.length - 1 ? '' : kelar, bar: bar([y]) }));
  }
  if (satunya && satunya.n < t.n && satunya.selesai) tulis(`Semester ${satunya.n}`, 'Selesai', { bar: { isi: 1 } });
  if (t.tamat && !t.murojaah && !layar) tulis('Semua target sekolah', 'Selesai', { ket: wali ? 'Masyaallah.' : '' });
  else if (t.murojaah) tulis(`Semester ${t.n}`, 'Murojaah 5 juz', { ket: `Persiapan tasmi' akbar, 5 juz satu kali duduk.${t.tamat ? '' : ' Yang belum selesai dikejar dulu.'}`, kelas: 'kini' });
  else if (t.status === 'belum') tulis(judul, `${totalHal(t.hal)} halaman`, { surat: sampai, batas, kelas: 'kini' });
  else if (t.tercapai) tulis(judul, layar ? `${totalHal(t.hal)} dari ${totalHal(t.hal)} halaman` : 'Selesai', { surat: sampai, bar: { isi: 1, ...(hijau && { hal: t.hal, luar: t.luar, ket: `Sudah lewat ${banyak(t.luar, t.luarBaris)} dari target.` }) }, kelas: 'kini' });
  else if (t.status === 'nanti') tulis(layar ? judul : `Target semester ${t.n}`, `Mulai ${tgl(t.mulai)}`, { surat: sampai, batas: `${totalHal(t.hal)} halaman`, ket: t.n === 1 ? 'Sebelum itu fokus takhosus tahsin.' : '', bar: { isi: t.dapat / t.hal }, kelas: 'kini' });
  else {
    const ket = t.status === 'sesuai' ? (t.beda > t.tol ? `${wali ? 'Masyaallah, lebih' : 'Lebih'} cepat ${angka(t.beda)} halaman dari jadwal.` : '') : t.status !== 'kurang' ? '' : t.lewat ? `Sisanya dilanjutkan di ${t.n % 2 ? `semester ${t.n + 1}` : `kelas ${NAMA_KELAS[t.kelas + 1] || 'berikutnya'}`}.` : `${wali ? 'Idealnya' : 'Harusnya'} sekarang sudah ${angka(t.mestinya)} halaman.`;
    tulis(judul, `${angka(t.dapat)} dari ${totalHal(t.hal)} halaman`, { surat: sampai, batas, ket, bar: { isi: t.dapat / t.hal }, kelas: 'kini' });
  }
  if (t.status === 'belum') { tulis('Hafalan awal', wali ? 'Sedang dilengkapi' : 'Belum diisi', { ket: wali ? 'Hafalan ananda sebelum pakai aplikasi lagi dilengkapi sekolah. Nanti hitungannya muncul di sini.' : 'Isi dulu sudah hafal sampai mana, supaya statusnya kebaca.' }); return d; }
  if (x) tulis('Target baru', `${angka(x.dapat)} dari ${totalHal(x.hal)} halaman`, { surat: rentangAyat(x.dari, x.sampai), ket: waktuLanjutan(x, { a: p.a, wali, kini }), kelas: hijau ? 'baru hijau' : 'baru' });
  if (satunya && satunya.n > t.n) tulis(`Semester ${satunya.n}`, `Mulai ${tgl(masaNanti(satunya.n, t.n, kini)[0])}`, { ket: satunya.hal ? '' : "Murojaah 5 juz, persiapan tasmi' akbar.", bar: satunya.hal ? { isi: 0 } : null, kelas: 'nanti' });
  if (adaPorsi(semua)) tulis('Porsi sehari', p.teks, { surat: berikut ? `Mulai dari ${teksAyat(berikut)}` : '', ket: p.telat ? `${wali ? 'Biasanya' : 'Normalnya'} ${min === maks ? min : `${min}–${maks}`} baris, ditambah ${wali ? 'supaya cepat terkejar' : t.status === 'hutang' ? 'sampai sisanya selesai' : p.telat.jenis === 'khusus' ? 'sampai target khususnya kekejar' : 'sampai kekejar'}.` : '' });
  if (rata) tulis('Rata-rata setoran', `${angka(rata.baris)} baris sehari`, { ket: `${rata.n} hari sekolah terakhir.` });
  return d;
}
/** Isi target khusus saja: "20 halaman sampai Al-Mursalat 50" atau "20 halaman". */
export const isiTarget = (t) => `${angka(t.hal)} halaman${t.sampai ? ` sampai ${teksAyat(t.sampai)}` : ''}`;
/** Ujung target khusus, ditulis sebesar judulnya. Targetnya cuma jumlah halaman: perkiraannya. */
export const ujungTarget = (t) => `${t.sampai ? 'Sampai' : 'Kira-kira sampai'} ${teksAyat(t.sampai || t.ujung)}`;
/** Kalimat target khusus, di bawah ujungnya. */
export function kalimatTarget(t, wali) {
  const sisa = t.hal - t.dapat, masa = t.status === 'nanti' ? rentang(t.mulai, t.selesai) : `paling lambat ${tgl(t.selesai, 'sedang')}`, ada = t.dapat >= .05, d = angka(t.dapat);
  const lebih = t.tercapai && t.lebihnya > t.tol ? angka(t.lebihnya) : '';
  const lanjut = t.tercapai || t.status === 'nanti' ? (lebih && !wali ? ` Lebih ${lebih} halaman dari target.` : '') : t.lewat ? ` Masa targetnya sudah lewat, masih kurang ${angka(sisa)} halaman.` : t.beda > t.tol ? ` ${wali ? 'Masyaallah, lebih' : 'Lebih'} cepat ${angka(t.beda)} halaman dari jadwal.`
    : t.sisaHari > 5 ? (wali ? ` Supaya tercapai, perlu tambah sekitar ${angka(t.perPekan)} halaman tiap pekan sekolah.` : ` Butuh sekitar ${angka(t.perPekan)} halaman per pekan sekolah, sisa ${t.sisaHari} hari sekolah.`) : t.sisaHari ? ` Kurang ${angka(sisa)} halaman lagi, sisa ${t.sisaHari} hari sekolah.` : '';
  if (!wali) return `${d} dari ${angka(t.hal)} halaman, ${masa}.${lanjut}`;
  if (t.tercapai) return t.sampai ? `Alhamdulillah, ananda sudah hafal ${isiSampai(t.sampai)}, ${lebih ? `bahkan lebih ${lebih} halaman dari targetnya` : 'sesuai targetnya'}.` : `Alhamdulillah, ananda sudah menghafal ${d} halaman dari target ${angka(t.hal)} halaman.`;
  return `Targetnya ${angka(t.hal)} halaman, ${masa}.${ada ? ` Ananda sudah dapat ${d} halaman.` : ''}${lanjut}`;
}
