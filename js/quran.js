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
let bobot, bobotJuz;
/** Tiap ayat berapa bagian halaman: halaman berisi 8 ayat, masing-masing seperdelapan. [per ayat, jumlah per juz] */
export function beratAyat() {
  if (!bobot) {
    bobot = new Float64Array(6237); bobotJuz = new Float64Array(31);
    for (let h = 1; h <= 604; h++) { const a = Q.hal[h - 1], b = akhirHal(h); for (let i = a; i <= b; i++) bobot[i] = 1 / (b - a + 1); }
    for (let i = 1; i <= 6236; i++) bobotJuz[juzKe(i)] += bobot[i];
  }
  return [bobot, bobotJuz];
}
export const teksAyat = (id) => `${Q.surat[suratKe(id)][0]} ${ayatNo(id)}`;
/** Urutan hafalan di kurikulum sekolah. */
export const KURIKULUM = [30, 29, 28, 27, 26, ...Array.from({ length: 25 }, (_, i) => i + 1)];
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
