// Target hafalan. Tiap semester semua anak dapat jumlah halaman yang sama, dari tabel target sekolah. Yang hafalannya sudah lewat, surat dan ayatnya bergeser: mulai dari ayat sesudah hafalan terakhirnya.
// Yang belum selesai dilanjutkan di semester berikutnya (di kode namanya hutang, di layar "sisa semester lalu"). Yang selesai duluan boleh terus menambah, barnya hijau. Target khusus per anak buat yang perlu tambahan.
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
/** `d`: hasil progres(). Yang utama di depan: target sekolah, atau target khususnya kalau tidak ada lagi yang harus ditambah dari target sekolah. */
export function targetSantri(s, d, kini = hariIni()) {
  const k = s.target, ada = (k.hal || k.sampai) && !(k.selesai < kini && selisih(k.selesai, kini) > BASI), sekolah = belumHafalan(s, d) ? null : nilaiSekolah(s, d, kini);
  const khusus = ada ? nilaiKhusus({ ...k, jenis: 'khusus', sendiri: !sekolah }, d, kini) : null;
  const buntu = !khusus || khusus.lewat || khusus.tercapai;                   // tidak ada target khusus yang lagi jalan
  if (sekolah) sekolah.perluKhusus = sekolah.tamat && !sekolah.murojaah && buntu;   // 30 juz sudah hafal semua
  return (sekolah && sekolah.tamat ? [khusus, sekolah] : [sekolah, khusus]).filter(Boolean);
}

/** Target yang mestinya sudah tercapai di akhir tanggal d. Dibagi rata ke hari sekolah, jadi akhir pekan dan libur datar. */
export const mestinyaPada = (t, d) => t.hal * hariSekolah(t.mulai, d < t.selesai ? d : t.selesai) / (hariSekolah(t.mulai, t.selesai) || 1);
const batasLonggar = (n) => Math.min(1, Math.max(.25, .15 * n)), jumlah = (d, k) => d.reduce((a, x) => a + x[k], 0);

/* ---------- jatah tiap semester ---------- */
const paruh = (t) => +t.slice(0, 4) * 2 + (+t.slice(5, 7) > 6 ? 1 : 0);
/** Mulai dan selesainya semester m, buat anak yang di tanggal `kini` ada di semester n. */
const masaNanti = (m, n, kini) => masaSemester(m, `${Math.floor((paruh(kini) + m - n) / 2)}-01-01`);
/**
 * Semester pertama yang jatahnya dihitung dari posisi anaknya sendiri. Semester sebelum itu berjalan tanpa aplikasi, jadi hafalan yang dibawa dicocokkan ke tabel sekolah apa adanya.
 * Baru masuk di tengah semester, lewat dari seperempatnya: semester itu masih ikut tabel, jatah sendirinya mulai semester berikutnya.
 * Tanggal mulai dipakai bisa dimajukan admin belakangan. Yang sudah rutin dicatat sebelum tanggal itu tetap dihitung dari catatannya, supaya jatahnya tidak berubah di tengah jalan.
 */
function semesterAwal(s, d, n, kini) {
  const awal = s.terdaftar > S.hitung ? s.terdaftar : S.hitung, pakai = d.rutin && !(awal <= d.rutin && awal) ? d.rutin : awal; if (!pakai) return n;
  const m = n + paruh(pakai) - paruh(kini); if (m < 1 || m > 6) return Math.max(1, m);
  const [mulai, selesai] = masaNanti(m, n, kini); return hariSekolah(mulai, geser(pakai, -1)) * 4 > hariSekolah(mulai, selesai) ? m + 1 : m;
}
/**
 * Ayat-ayat jatah semester 1 sampai `batas`. Jumlah halamannya selalu dari tabel sekolah.
 * Semua jatah sebelumnya sudah selesai waktu semesternya mulai: diambil dari ayat pertama yang belum dihafal. Anak yang pas target dapatnya persis isi tabel, yang hafalannya sudah lewat jadi bergeser, dan semester-semester sesudahnya ikut bergeser.
 * Masih punya sisa: ikut tabel apa adanya. Al-Fatihah tidak ikut dihitung, jadi habis juz 26 langsung Al-Baqarah 1. Berhenti di ayat yang jumlahnya paling dekat.
 */
function jatah(d, n, kini, batas, m0) {
  const [bobot] = beratAyat(), punya = new Uint8Array(6237), semua = []; let bergeser = false;
  return tabelSekolah().slice(0, batas).map((x, i) => {
    const m = i + 1, mulai = m > n ? Infinity : nomorHari(masaNanti(m, n, kini)[0]), sudah = (v) => d.hafal[v] && d.hafal[v] < mulai, sendiri = m >= m0 && (bergeser || semua.every(sudah)), ayat = []; let hal = 0;
    if (x.hal) for (let k = sendiri ? 0 : x.a; k < (sendiri ? 6236 : x.z); k++) {
      const v = ayatUrut(k); if (sendiri) { if (punya[v] || v < 8 || sudah(v)) continue; if (ayat.length && Math.abs(hal + bobot[v] - x.hal) > Math.abs(hal - x.hal) - 1e-9) break; }
      ayat.push(v); hal += bobot[v]; punya[v] = 1;
    }
    if (ayat.length && (ayat[0] !== ayatUrut(x.a) || ayat.at(-1) !== x.sampai)) bergeser = true;
    semua.push(...ayat); return ayat;
  });
}

/**
 * Posisi satu santri di target sekolah.
 * status: belum (hafalan awalnya belum diisi), hutang (jatah semester lalu belum selesai), kurang (tertinggal di semester ini), sesuai, lebih (jatah semester ini selesai dan sudah nambah lagi), nanti (belum mulai).
 * awal dan tambah dipakai grafik: 0 berarti semua jatah semester lalu pas selesai, di bawah nol masih ada sisanya.
 * geser: hafalannya sudah lewat target sekolah waktu semesternya mulai, jadi surat dan ayatnya beda dari tabel. depan: jatah semester berikutnya di kelas yang sama.
 */
function nilaiSekolah(s, d, kini) {
  const n = semesterKe(s.kelas, kini); if (!n) return null;
  const T = tabelSekolah(), [mulai, selesai] = masaSemester(n, kini), m = nomorHari(mulai), [bobot] = beratAyat(), br = barisAyat(), m0 = semesterAwal(s, d, n, kini), sendiri = n >= m0, tambah = {}, luar = []; let awal = 0, tuntas = 1;
  const isi = (h, b) => { if (h < m) awal += b; else { const t = dariNomor(h); tambah[t] = (tambah[t] || 0) + b; } }, milik = new Uint8Array(6237);
  const semua = jatah(d, n, kini, n % 2 ? n + 1 : n, m0).map((ayat, i) => {
    const r = { n: i + 1, kelas: T[i].kelas, hal: 0, baris: 0, penuh: totalHal(T[i].hal), mula: ayat[0] || 0, ujung: ayat.at(-1) || 0, dapat: 0, sisaBaris: 0, dari: 0, sampai: 0 };
    ayat.forEach((v) => {
      const h = d.hafal[v]; r.hal += bobot[v]; r.baris += br[v]; if (i < n) milik[v] = 1;
      if (!h) { r.sisaBaris += br[v]; r.dari = r.dari || v; r.sampai = v; } else { r.dapat += bobot[v]; if (i < n) { isi(h, bobot[v]); if (h > tuntas) tuntas = h; } }
    });
    r.selesai = r.sisaBaris < LUNAS; r.sisa = r.selesai ? 0 : r.hal - r.dapat; r.geser = ayat.length > 0 && (r.mula !== ayatUrut(T[i].a) || r.ujung !== T[i].sampai); return r;
  });
  for (let v = 1; v < 6237; v++) { const h = d.hafal[v]; if (h && !milik[v] && !(sendiri && h < m)) luar.push([h, bobot[v], juzKe(v), br[v]]); }   // yang sudah dihafal sebelum semesternya mulai bukan tambahan semester ini
  const per = semua.slice(0, n), ini = per[n - 1], lunas = per.every((x) => x.selesai), hutangPer = per.slice(0, n - 1).filter((x) => !x.selesai), hutang = jumlah(hutangPer, 'sisa'), hutangBaris = jumlah(hutangPer, 'sisaBaris');
  if (lunas) luar.forEach(([h, b]) => isi(Math.max(h, tuntas), b));               // hafalan di luar jatah semester ini baru dihitung setelah kewajibannya selesai
  awal -= jumlah(per.slice(0, n - 1), 'hal');
  const luarJuz = {}; if (lunas) luar.forEach(([, b, j]) => { luarJuz[j] = (luarJuz[j] || 0) + b; });   // buat peta juz: yang ini digambar hijau
  const lewat = kini > selesai, nanti = kini < mulai, r = {
    jenis: 'sekolah', luarJuz, n, kelas: T[n - 1].kelas, mulai, selesai, mula: ini.mula, sampai: ini.ujung, hal: ini.hal, penuh: ini.penuh, dapat: ini.dapat, per, geser: ini.geser, depan: semua[n] || null, hutang, hutangBaris, hutangPer, awal, tambah, lewat, luar: luar.reduce((a, x) => a + x[1], 0), luarBaris: luar.reduce((a, x) => a + x[3], 0),
    murojaah: !T[n - 1].hal, tamat: !ini.hal && !hutangPer.length, tercapai: ini.selesai, tol: batasLonggar(ini.hal), sisaBaris: hutangBaris + (ini.selesai ? 0 : ini.sisaBaris)
  };
  r.mestinya = nanti || !r.hal ? 0 : mestinyaPada(r, kini < hariIni() ? kini : geser(kini, -1));   // hari ini belum ditagih, setorannya bisa jadi belum masuk
  r.beda = r.dapat - r.mestinya;
  r.status = !lunas && awalKosong(s, kini) ? 'belum' : hutangPer.length ? 'hutang' : r.tercapai ? (r.luar > .03 && !r.murojaah ? 'lebih' : 'sesuai') : nanti ? 'nanti' : lewat || r.beda < -r.tol ? 'kurang' : 'sesuai';
  r.kurangnya = r.status === 'hutang' ? hutang : r.status !== 'kurang' ? 0 : lewat ? ini.sisa : -r.beda; r.kurangBaris = r.status === 'hutang' ? hutangBaris : r.hal ? r.kurangnya * ini.baris / r.hal : 0;
  r.sisaHari = lewat ? 0 : hariSekolah(nanti ? mulai : kini, selesai);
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
  if (t.jenis === 'sekolah' && t.status === 'lebih') return ['lanjut', 'naik', 'Melebihi target'];   // hijau: jatah semester ini selesai dan sudah nambah lagi
  if (t.tamat) return t.murojaah ? ['baik', 'buku', 'Murojaah 5 juz'] : ['baik', 'cek', 'Semua target selesai'];
  return t.status === 'lebih' ? ['baik', 'naik', 'Melebihi target'] : ['baik', 'cek', t.tercapai ? 'Target tercapai' : 'Sesuai target'];
}
const kapital = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** Kalimat di bawah judul: kenapa suratnya beda dari teman-temannya, atau target semester ininya sudah selesai. */
export function ketSelesai(t, wali) {
  if (t.murojaah || t.hutangPer.length || t.status === 'belum') return '';
  const lebih = t.n === 1 ? 'sudah mulai lebih dulu' : 'sudah lewat target sekolah';
  if (!t.tercapai) return !t.geser ? '' : wali ? `Masyaallah, hafalan ananda ${lebih}. Jumlah halamannya sama dengan teman-temannya, surat dan ayatnya yang menyesuaikan.` : `Hafalannya ${lebih}. Jumlah halamannya tetap sama, surat dan ayatnya yang menyesuaikan.`;
  const isi = `${t.tamat ? 'semua target sekolah' : 'target sekolah semester ini'} sudah selesai`, tambah = t.status === 'lebih' ? ' Tambahan hafalannya tetap dicatat.' : '';
  return `${wali ? `Masyaallah, ${isi}` : kapital(isi)}.${tambah}`;
}
/**
 * Rincian target sekolah: [judul, isi, keterangan, bar, kelas CSS, surat]. berikut: ayat awal setoran berikutnya. rata: hasil rataBaris().
 * layar: dipakai di aplikasi, jadi ada bar tiap semester. Yang tampil cuma dua semester di kelasnya. Yang belum mulai ditulis sama bentuknya, misalnya 0 dari 12 halaman, dan tanggal mulainya di bawah bar. Tanpa itu cuma kalimatnya, buat pesan WA.
 * surat: nama surat dan ayatnya. Di layar dipisah supaya bisa ditulis sebesar judulnya, di pesan WA jadi awal keterangannya.
 * bar: { isi, warna, hal, luar, ket }. isi: 0–1. Tiga yang terakhir cuma ada kalau hafalannya sudah lewat target semester ini: halaman targetnya, halaman yang lewat, dan kalimatnya.
 * Isian ketujuh, geser: suratnya beda dari tabel sekolah, di layar diberi label hijau Lanjutan.
 */
export function rinciSekolah(t, { wali = false, berikut = 0, rata = null, semua = [t], kini = hariIni(), layar = false } = {}) {
  const d = [], p = porsi(semua), { min, maks } = aturPorsi(), hijau = t.status === 'lebih', penuh = t.penuh, lewat = `Sudah lewat ${banyak(t.luar, t.luarBaris)} dari target.`;
  const tulis = (judul, isi, { surat = '', batas = '', ket = '', bar = null, kelas = '', geser: tag = false } = {}) => {
    const awal = layar ? batas && kapital(batas) : `${surat}${surat && batas ? ', ' : ''}${batas}`;
    d.push([judul, isi, [awal && `${awal}.`, ket].filter(Boolean).join(' '), bar, kelas, layar ? surat : '', tag]);
  };
  const hitung = (x, selesai) => `${selesai ? x.penuh : angka(Math.min(x.dapat, x.penuh - .1))} dari ${x.penuh} halaman`;
  const sampai = !t.sampai ? '' : t.geser ? rentangAyat(t.mula, t.sampai) : `Sampai ${teksAyat(t.sampai)}`, batas = `paling lambat ${tgl(t.selesai, 'sedang')}`, judul = layar ? `Semester ${t.n}` : 'Target semester ini', dulu = layar && t.status !== 'belum' && !(t.n % 2) && t.per[t.n - 2], depan = layar && t.status !== 'belum' && t.depan;
  if (t.status === 'hutang') {
    const kelar = `Kalau rutin ${p.a} baris sehari, selesai sekitar ${tgl(hariKe(kini, Math.ceil(t.hutangBaris / p.a - .01)))}.`, h = t.hutangPer, nama = (y) => `Sisa semester ${y}`, bar = (y) => ({ isi: jumlah(y, 'dapat') / jumlah(y, 'hal'), warna: 'sisa' });
    if (h.length > 2) tulis(nama(`${h[0].n}–${h.at(-1).n}`), banyak(t.hutang, t.hutangBaris), { surat: `Mulai dari ${teksAyat(h[0].dari)}`, ket: kelar, bar: bar(h) });
    else h.forEach((y, i) => tulis(nama(y.n), banyak(y.sisa, y.sisaBaris), { surat: rentangAyat(y.dari, y.sampai), ket: i < h.length - 1 ? '' : kelar, bar: bar([y]) }));
  }
  if (dulu && dulu.selesai) tulis(`Semester ${dulu.n}`, 'Selesai', { bar: { isi: 1 } });
  if (t.tamat && !t.murojaah) tulis(layar ? judul : 'Semua target sekolah', 'Selesai', { ket: wali ? 'Masyaallah.' : '', bar: { isi: 1 }, kelas: 'kini' });
  else if (t.murojaah) tulis(`Semester ${t.n}`, 'Murojaah 5 juz', { ket: `Persiapan tasmi' akbar, 5 juz satu kali duduk.${t.tamat ? '' : ' Yang belum selesai dikejar dulu.'}`, kelas: 'kini' });
  else if (t.status === 'belum') tulis(judul, `${penuh} halaman`, { surat: `Sampai ${teksAyat(tabelSekolah()[t.n - 1].sampai)}`, batas, kelas: 'kini' });
  else if (t.tercapai) tulis(judul, layar ? `${penuh} dari ${penuh} halaman` : 'Selesai', { surat: sampai, geser: t.geser, ket: hijau && !layar ? lewat : '', bar: { isi: 1, ...(hijau && { hal: t.hal, luar: t.luar, ket: lewat }) }, kelas: 'kini' });
  else if (t.status === 'nanti') tulis(layar ? judul : `Target semester ${t.n}`, layar ? hitung(t, t.tercapai) : `Mulai ${tgl(t.mulai)}`, { surat: sampai, batas: layar ? `mulai ${tgl(t.mulai, 'sedang')}` : `${penuh} halaman`, ket: t.n === 1 ? 'Sebelum itu fokus takhosus tahsin.' : '', bar: { isi: t.dapat / t.hal }, kelas: 'kini', geser: t.geser });
  else {
    const ket = t.status === 'sesuai' ? (t.beda > t.tol ? `${wali ? 'Masyaallah, lebih' : 'Lebih'} cepat ${angka(t.beda)} halaman dari jadwal.` : '') : t.status !== 'kurang' ? '' : t.lewat ? `Sisanya dilanjutkan di ${t.n % 2 ? `semester ${t.n + 1}` : `kelas ${NAMA_KELAS[t.kelas + 1] || 'berikutnya'}`}.` : `${wali ? 'Idealnya' : 'Harusnya'} sekarang sudah ${angka(t.mestinya)} halaman.`;
    tulis(judul, hitung(t), { surat: sampai, batas, ket, bar: { isi: t.dapat / t.hal }, kelas: 'kini', geser: t.geser });
  }
  if (t.status === 'belum') { tulis('Hafalan awal', wali ? 'Sedang dilengkapi' : 'Belum diisi', { ket: wali ? 'Hafalan ananda sebelum pakai aplikasi lagi dilengkapi sekolah. Nanti hitungannya muncul di sini.' : 'Isi dulu sudah hafal sampai mana, supaya statusnya kebaca.' }); return d; }
  if (depan) {
    const m = masaNanti(depan.n, t.n, kini)[0];
    if (depan.hal) tulis(`Semester ${depan.n}`, hitung(depan, depan.selesai), { surat: rentangAyat(depan.mula, depan.ujung), batas: `mulai ${tgl(m, 'sedang')}`, bar: { isi: depan.dapat / depan.hal }, kelas: 'nanti', geser: depan.geser });
    else tulis(`Semester ${depan.n}`, `Mulai ${tgl(m)}`, { ket: tabelSekolah()[depan.n - 1].hal ? '' : "Murojaah 5 juz, persiapan tasmi' akbar.", kelas: 'nanti' });
  }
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
