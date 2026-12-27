// Peta mushaf Madinah (604 halaman) dan teks ayat. Ayat dinomori urut 1-6236.
export const Q = { surat: [], hal: [], juz: [], ayat: null, awal: [] };
let muat;
export async function muatMeta() {
  const m = await (await fetch('data/meta.json')).json();
  Object.assign(Q, m); let n = 1;
  Q.awal = Q.surat.map((s) => { const a = n; n += s[2]; return a; });
}
export function muatAyat() {
  if (Q.ayat) return Promise.resolve();
  muat = muat || fetch('data/ayat.json').then((r) => { if (!r.ok) throw 0; return r.json(); }).then((a) => { Q.ayat = a; }).catch((e) => { muat = null; throw e; });
  return muat;
}
const cari = (daftar, id) => { let a = 0, b = daftar.length - 1; while (a < b) { const t = (a + b + 1) >> 1; if (daftar[t] <= id) a = t; else b = t - 1; } return a; };
export const suratKe = (id) => cari(Q.awal, id);                       // indeks surat 0-113
export const ayatNo = (id) => id - Q.awal[suratKe(id)] + 1;
export const idAyat = (surat, no) => Q.awal[surat] + Math.min(Math.max(1, no), Q.surat[surat][2]) - 1;
export const halKe = (id) => cari(Q.hal, id) + 1;                      // halaman 1-604
export const juzKe = (id) => cari(Q.juz, id) + 1;
export const akhirHal = (h) => (h >= 604 ? 6236 : Q.hal[h] - 1);
export const akhirSurat = (s) => Q.awal[s] + Q.surat[s][2] - 1;
export const akhirJuz = (j) => (j >= 30 ? 6236 : Q.juz[j] - 1);
let bobot, bobotJuz, baris;
/** Tiap ayat berapa baris di mushaf Madinah. Judul surat dan basmalah tidak dihitung. */
export function barisAyat() {
  if (!baris) { baris = new Float64Array(6237); for (let h = 1; h <= 604; h++) { const a = Q.hal[h - 1], b = akhirHal(h); for (let i = a; i <= b; i++) baris[i] = Q.baris ? Q.baris[i - 1] / 100 : 15 / (b - a + 1); } }
  return baris;
}
/** Tiap ayat berapa bagian halaman, sesuai barisnya: ayat 3 baris di halaman berisi 15 baris berarti seperlima. [per ayat, jumlah per juz] */
export function beratAyat() {
  if (!bobot) {
    const br = barisAyat(); bobot = new Float64Array(6237); bobotJuz = new Float64Array(31);
    for (let h = 1; h <= 604; h++) { const a = Q.hal[h - 1], b = akhirHal(h); let n = 0; for (let i = a; i <= b; i++) n += br[i]; for (let i = a; i <= b; i++) bobot[i] = br[i] / n; }
    for (let i = 1; i <= 6236; i++) bobotJuz[juzKe(i)] += bobot[i];
  }
  return [bobot, bobotJuz];
}
export const teksAyat = (id) => `${Q.surat[suratKe(id)][0]} ${ayatNo(id)}`;
/** Urutan hafalan di kurikulum sekolah. */
export const KURIKULUM = [30, 29, 28, 27, 26, ...Array.from({ length: 25 }, (_, i) => i + 1)];
/* Urutan ayatnya ikut tabel target sekolah, per surat: An-Naba' sampai An-Nas, Al-Mulk sampai Al-Mursalat, dan seterusnya.
   Bedanya dengan batas juz cuma satu: Az-Zariyat 1–30 (juz 26) dihafal bareng juz 27, jadi suratnya tidak terbelah dua. */
const RUAS = [[77, 113], [66, 76], [57, 65], [50, 56], [45, 49], [0, 44]];
let urut, tempat;
const siapUrut = () => { if (urut) return; urut = new Int32Array(6236); tempat = new Int32Array(6237); let n = 0; RUAS.forEach(([a, z]) => { for (let i = Q.awal[a]; i <= akhirSurat(z); i++) { urut[n] = i; tempat[i] = n++; } }); };
/** Ayat ke-n dalam urutan hafalan (mulai 0), dan kebalikannya. */
export const ayatUrut = (n) => { siapUrut(); return urut[n]; };
export const urutan = (id) => { siapUrut(); return tempat[id]; };
/** Bagian ke berapa dalam urutan hafalan: 0 juz 30, 1 juz 29, sampai 5 juz 1–25. */
export const bagian = (id) => { const s = suratKe(id); return RUAS.findIndex(([a, z]) => s >= a && s <= z); };
/** Juz tempat ayat ini dihafal menurut sekolah, serta ayat pertama dan terakhirnya. Beda dari batas juz cuma di Az-Zariyat 1–30. */
export const juzHafal = (id) => { const i = bagian(id); return i < 5 ? KURIKULUM[i] : juzKe(id); };
export const awalHafal = (j) => (j > 25 ? Q.awal[RUAS[30 - j][0]] : Q.juz[j - 1]);
export const akhirHafal = (j) => (j > 25 ? akhirSurat(RUAS[30 - j][1]) : akhirJuz(j));
/** Potongan ayat berurutan dari a sampai b, urut dibacanya. b lebih kecil dari a berarti lewat batas juz menurut urutan sekolah:
    An-Naba' 1 sampai Al-Mumtahanah 13 = juz 30, juz 29, lalu awal juz 28. Urutannya memang salah: kosong. */
export function potongan(a, b) {
  if (!(a >= 1 && b >= 1 && a <= 6236 && b <= 6236)) return [];
  if (a <= b) return [[a, b]];
  const m = bagian(a), n = bagian(b);
  return n > m ? RUAS.slice(m, n + 1).map(([x, z], i, d) => [i ? Q.awal[x] : a, i === d.length - 1 ? b : akhirSurat(z)]) : [];
}
export const sahRentang = (a, b) => potongan(a, b).length > 0;
export const jumlahAyat = (a, b) => potongan(a, b).reduce((n, [x, z]) => n + z - x + 1, 0);
/** Baris dan halaman mushaf yang dibaca dari a sampai b. */
export const panjangRentang = (a, b) => { const br = barisAyat(), [bobot] = beratAyat(); let baris = 0, hal = 0; potongan(a, b).forEach(([x, z]) => { for (let i = x; i <= z; i++) { baris += br[i]; hal += bobot[i]; } }); return { baris, hal }; };
/** Ayat sesudahnya menurut urutan sekolah: habis An-Nas 6 lanjut Al-Mulk 1. Habis juz 25: 0. */
export const ayatLanjut = (id) => ayatUrut(urutan(id) + 1) || 0;
/** "Juz 30, 29, 28" kalau rentangnya lewat batas juz menurut urutan sekolah. Rentang biasa: kosong. */
export const teksLewat = (a, b) => {
  if (b >= a) return ''; const j = potongan(a, b).flatMap(([x, z]) => (juzHafal(x) > 25 ? [juzHafal(x)] : Array.from({ length: juzKe(z) }, (_, i) => i + 1)));
  return j.length > 6 ? `Juz ${j[0]} sampai ${j.at(-1)}` : `Juz ${j.join(', ')}`;
};
/** Surat dalam urutan hafalan, dikelompokkan: [judul, [nomor indeks surat]]. */
export const suratUrut = () => RUAS.map(([a, z], i) => [i < 5 ? `Juz ${KURIKULUM[i]}` : 'Juz 1–25', Array.from({ length: z - a + 1 }, (_, n) => a + n)]);
export const teksJuz = (d) => { const j = [...d].sort((a, b) => a - b), n = j.length; return `Juz ${n > 1 && j[n - 1] - j[0] === n - 1 ? `${j[0]}–${j[n - 1]}` : [...d].sort((a, b) => KURIKULUM.indexOf(a) - KURIKULUM.indexOf(b)).join(', ')}`; };
export function rentang(a, b) {
  const x = suratKe(a), y = suratKe(b), n = ayatNo(a), m = ayatNo(b);
  if (x === y) return n === 1 && m === Q.surat[x][2] ? `${Q.surat[x][0]} (lengkap)` : n === m ? `${Q.surat[x][0]} ${n}` : `${Q.surat[x][0]} ${n}–${m}`;
  return `${Q.surat[x][0]} ${n} – ${Q.surat[y][0]} ${m}`;
}
/** Nomor juz yang diuji. Server menyimpan ujian sebagai rentang ayat satu juz penuh, tanpa nomor juznya. */
export const juzUjian = (s) => { if (s.juz && s.juz.length) return s.juz; const j = juzKe(s.dari); return s.keg === 'Ujian' && s.materi === 'quran' && s.dari === Q.juz[j - 1] && s.sampai === akhirJuz(j) ? [j] : null; };
export const bacaan = (s) => (juzUjian(s) ? teksJuz(juzUjian(s)) : s.materi === 'iqro' ? `Iqro' ${s.jilid} hal ${s.dari}${s.sampai > s.dari ? '–' + s.sampai : ''}` : rentang(s.dari, s.sampai));
/** Versi HTML: nama surat dan nomor ayatnya tidak terpotong di tengah baris. */
export const bacaanH = (s) => bacaan(s).split(' – ').map((t) => `<span class="nb">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' – ');
