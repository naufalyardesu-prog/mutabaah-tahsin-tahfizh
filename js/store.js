// Data di HP: hasil sinkron terakhir + antrean setoran yang belum terkirim. Semua input ditulis ke HP dulu, baru ke server.
import { panggil, Galat } from './api.js';
import { rapiSantri, rapiLain, rapiSetoran, rapiAbsen, rapiLibur, rapiTabel, rapiPorsi, tglRapi } from './rapi.js';
import { BADAL } from './kegiatan.js';
import { pasangLibur, nomorWA } from './util.js';

/* ---------- simpanan di browser (IndexedDB, atau memori kalau diblokir) ---------- */
const mem = new Map(); let dbp;
const bukaDB = () => new Promise((ok) => {
  try {
    const r = indexedDB.open('setoran', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { r.result.onclose = () => { dbp = null; }; ok(r.result); }; r.onerror = r.onblocked = () => ok(null);
  } catch (e) { ok(null); }
});
async function buka() { const p = dbp = dbp || bukaDB(), db = await p; if (!db && dbp === p) dbp = null; return db; }   // gagal dibuka: dicoba lagi di pemakaian berikutnya
async function tx(mode, f, ulang = true) {
  const db = await buka(); if (!db) return undefined;
  try { return await new Promise((ok, no) => { const t = db.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); }
  catch (e) { if (!ulang) throw e; dbp = null; try { db.close(); } catch (x) { /* sudah tertutup */ } return tx(mode, f, false); }   // iPhone suka memutus koneksinya setelah aplikasi lama di latar belakang: buka lagi, ulangi sekali
}
export const kv = {
  async get(k) { return (await buka()) ? tx('readonly', (s) => s.get(k)) : mem.get(k); },
  async set(k, v) { mem.set(k, v); if (await buka()) await tx('readwrite', (s) => s.put(v, k)); else throw new Error('Penyimpanan HP tidak bisa dipakai'); },
  async del(k) { mem.delete(k); if (await buka()) await tx('readwrite', (s) => s.delete(k)); },
  /** Ganti (atau hapus, kalau v kosong) hanya kalau isinya masih versi `rev` itu. Dicek dan ditulis dalam satu transaksi. */
  async ubahJika(k, rev, v) {
    const m = mem.get(k); if (m && m.rev === rev) { if (v) mem.set(k, v); else mem.delete(k); }
    if (await buka()) await tx('readwrite', (s) => { const q = s.get(k); q.onsuccess = () => { if (!q.result || q.result.rev !== rev) return; if (v) s.put(v, k); else s.delete(k); }; });
  },
  async keys() { return (await buka()) ? tx('readonly', (s) => s.getAllKeys()) : [...mem.keys()]; }
};

/* ---------- keadaan aplikasi ---------- */
let daftarLibur = [];
export const S = { get libur() { return daftarLibur; }, set libur(d) { daftarLibur = d || []; pasangLibur(daftarLibur); }, tabel: null, porsi: null, hitung: '', token: '', saya: null, sekolah: 'SMPIT BISA Depok', url: '', santri: [], lain: [], musyrif: [], setoran: new Map(), absen: new Map(), antre: new Map(), server: 0, waktu: 0, terakhir: 0, sibuk: false, luring: false, galat: '', habis: false, latihan: false, versi: 0, rapuh: false, jamSalah: false, salah: [], rusak: {} };   // lain: santri halaqoh lain, cuma buat diuji lewat Extra input. rapuh: HP tidak bisa menyimpan, datanya cuma di memori. salah, rusak: isian Sheet yang tidak terbaca. hitung: tanggal mulai menghitung hari yang belum diisi. tabel, porsi: target sekolah yang diubah admin, kosong berarti pakai bawaannya
let kabari = () => {};
export const saatBerubah = (f) => { kabari = f; };
const berubah = () => { S.versi++; kabari(); };
const awalan = () => `q:${S.saya.id}:`;

const simpanSesi = () => kv.set('sesi', { libur: S.libur, tabel: S.tabel, porsi: S.porsi, hitung: S.hitung, salah: S.salah, rusak: S.rusak, token: S.token, saya: S.saya, sekolah: S.sekolah, url: S.url, santri: S.santri, lain: S.lain, musyrif: S.musyrif, server: S.server, waktu: S.waktu, terakhir: S.terakhir, setoran: [...S.setoran.values()], absen: [...S.absen.values()] }).then(() => { S.rapuh = false; }, () => { S.rapuh = true; });

/* ---------- demo: isi S diganti data contoh di memori. Yang asli ditaruh dulu, tidak ada yang ditulis ke HP atau dikirim ---------- */
let asli = null;
export function masukLatihan(d) {
  if (!asli) asli = { ...S };
  Object.assign(S, { libur: [], tabel: null, porsi: null, hitung: '', token: 'latihan', antre: new Map(), lain: [], server: 9, sibuk: false, luring: false, galat: '', habis: false, latihan: true, versi: S.versi + 1, rapuh: false, jamSalah: false, salah: [], rusak: {} }, d);
}
export function keluarLatihan() { if (!asli) return; Object.assign(S, asli, { sibuk: !!jalan, latihan: false, versi: S.versi + 1 }); asli = null; sinkron(); }

/** Akun santri sudah digabung ke akun orang tua. Server masih mengenali PIN santri yang lama, jadi menolaknya di sini. */
const ditutup = (u) => !!u && u.peran === 'santri';
export async function mulai() {
  const s = await kv.get('sesi').catch(() => null);
  if (!s || !s.token) return;
  if (ditutup(s.saya)) { await kv.del('sesi').catch(() => {}); return; }
  const peta = (d, rapi) => new Map((d || []).map(rapi).filter(Boolean).map((x) => [x.id, x]));
  Object.assign(S, s, { santri: (s.santri || []).map((x) => rapiSantri(x)), lain: s.lain || [], setoran: peta(s.setoran, rapiSetoran), absen: peta(s.absen, rapiAbsen) });
  await muatAntre();
}
async function muatAntre() {
  S.antre = new Map();
  for (const k of await kv.keys()) if (String(k).startsWith(awalan())) { const x = await kv.get(k); if (x) S.antre.set(x.id, x); }
}
export async function masuk(id, pin) {
  const r = await panggil('login', id, pin);
  if (ditutup(r.saya)) throw new Galat('PIN santri sudah tidak dipakai. Masuk pakai PIN orang tua ya, NIS-nya sama.', 'TUTUP');
  const sama = S.saya && S.saya.id === r.saya.id && S.saya.peran === r.saya.peran;
  if (!sama) Object.assign(S, { libur: [], tabel: null, porsi: null, hitung: '', santri: [], lain: [], musyrif: [], setoran: new Map(), absen: new Map(), waktu: 0, terakhir: 0, salah: [], rusak: {} });
  Object.assign(S, { token: r.token, saya: r.saya, habis: false, galat: '' });
  await muatAntre(); await simpanSesi(); await sinkron();
}
/** Antrean sengaja tidak dihapus: kembali muncul waktu akun yang sama masuk lagi. Isian setoran yang belum selesai ikut dihapus, karena HP-nya bisa dipakai orang lain. */
export async function keluar() {
  await kv.del('sesi'); if (S.saya) await kv.del('draf:' + S.saya.id).catch(() => {});
  Object.assign(S, { libur: [], tabel: null, porsi: null, hitung: '', token: '', saya: null, santri: [], lain: [], musyrif: [], setoran: new Map(), absen: new Map(), antre: new Map(), waktu: 0, terakhir: 0, habis: false, galat: '', salah: [], rusak: {} });
}

/* ---------- baca data ---------- */
let memo = { v: -1 };
function gabung() {
  if (memo.v === S.versi) return memo;
  const semua = new Map(S.setoran), absen = new Map(S.absen);
  S.antre.forEach((x) => { const m = x.absen ? absen : semua; if (x.hapus) m.delete(x.id); else m.set(x.id, { ...x, antre: true }); });
  const kelompok = (m) => { const per = new Map(); m.forEach((x) => { if (!per.has(x.santri)) per.set(x.santri, []); per.get(x.santri).push(x); }); return per; };
  return (memo = { v: S.versi, semua, absen, per: kelompok(semua), perAbsen: kelompok(absen) });
}
const TANPA = Object.freeze([]);                                            // daftar kosong yang sama terus, supaya hitungannya bisa diingat
export const setoranSantri = (id) => gabung().per.get(id) || TANPA;
export const satuSetoran = (id) => gabung().semua.get(id);
export const semuaSetoran = () => [...gabung().semua.values()];
export const absenSantri = (id) => gabung().perAbsen.get(id) || [];
export const satuAbsen = (id) => gabung().absen.get(id);
export const santriId = (id) => S.santri.find((s) => s.id === id);
/** Santri di akun ini, atau santri halaqoh lain yang cuma bisa diuji. */
export const santriUji = (id) => santriId(id) || S.lain.find((s) => s.id === id);
/** Hasil ujian cuma bisa diubah pengujinya atau admin. Dicek juga di server. */
export const bolehUbah = (x) => S.saya.peran === 'admin' || !x.penguji || x.penguji === S.saya.id;
export const santriAktif = () => S.santri.filter((s) => s.aktif);
/** Santri lain dengan nomor WA ortu yang sama. Akun ortunya bisa melihat semuanya, jadi cuma cocok buat kakak-adik. */
export const senomor = (wa, id) => { const n = nomorWA(wa); return n.length > 8 ? santriAktif().filter((s) => s.id !== id && nomorWA(s.wa) === n) : []; };
export const namaMusyrif = (id) => (S.musyrif.find((m) => m.id === id) || {}).nama || '-';

/* ---------- tulis setoran dan absen (absen: true) ---------- */
export async function catat(x) {
  const isi = { ...x, namaMusyrif: x.namaMusyrif || namaMusyrif(x.musyrif), namaSantri: (santriUji(x.santri) || x).nama || x.namaSantri, ubah: Date.now(), rev: Date.now() + Math.random() };
  delete isi.antre; delete isi.gagal;
  if (S.latihan) { const m = isi.absen ? S.absen : S.setoran; if (isi.hapus) m.delete(isi.id); else m.set(isi.id, isi); berubah(); return; }
  await kv.set(awalan() + isi.id, isi).then(() => { S.rapuh = false; }, () => { S.rapuh = true; });   // tersimpan di HP dulu. Kalau HP-nya menolak, tetap dikirim dari memori
  S.antre.set(isi.id, isi); berubah(); sinkron();
}
export async function buang(id) {
  const x = satuSetoran(id) || (satuAbsen(id) && { ...satuAbsen(id), absen: true }); if (!x) return;
  const q = S.antre.get(id); if (q && !(x.absen ? S.absen : S.setoran).has(id) && (q.gagal || tertahan(q))) {   // belum pernah sampai server: cukup dibuang dari HP
    await kv.del(awalan() + id); S.antre.delete(id); berubah(); return; }
  await catat({ ...x, hapus: true });
}
export async function cobaLagi() {
  for (const x of S.antre.values()) if (x.gagal) { delete x.gagal; await kv.set(awalan() + x.id, x).catch(() => {}); }
  return sinkron();
}

/* ---------- sinkron ---------- */
/** Absen dan tasmi' per juz butuh Code.gs versi 3, badal dan ujian oleh penguji lain versi 9. Selama server masih versi lama, datanya ditahan di HP, tidak dikirim lalu ditolak. */
export const tertahan = (x) => (S.server < 3 && !!(x.absen || x.juz)) || (S.server < 9 && (x.keg === BADAL || !!(x.penguji && x.penguji !== x.musyrif)));
const KOLOM = ['id', 'tgl', 'santri', 'hapus', 'catatan'], KOLOM_SETORAN = [...KOLOM, 'keg', 'materi', 'jilid', 'dari', 'sampai', 'juz', 'nilai', 'hasil', 'penguji'], KOLOM_ABSEN = [...KOLOM, 'hadir', 'alasan'];
let jalan = null, ulang = false;
export function sinkron() {
  if (!S.token || S.habis || S.latihan) return Promise.resolve();
  if (jalan) { ulang = true; return jalan; }
  jalan = (async () => {
    S.sibuk = true; kabari();
    const token = S.token;
    try {
      do { ulang = false; await kirim(token); if (S.token !== token) return; await tarik(token); if (bisaKirim().length) ulang = true; } while (ulang && S.token === token);
      S.luring = false; S.galat = '';
    } catch (e) {
      if (S.token !== token) return;
      if (e.kode === 'OFFLINE') S.luring = true;
      else if (e.kode === 'AUTH') S.habis = true;
      else S.galat = e.kode === 'SIBUK' || e.kode === 'SERVER' ? 'Server lagi sibuk, nanti dicoba lagi sendiri.' : e.kode ? e.message : 'Ada yang error waktu mengirim. Nanti dicoba lagi.';
      if (!e.kode) console.error(e);
    } finally { jalan = null; S.sibuk = false; if (S.token === token) berubah(); }
  })();
  return jalan;
}
const bisaKirim = () => [...S.antre.values()].filter((x) => !x.gagal && !tertahan(x));
async function kirim(token) {
  for (;;) {
    const semua = bisaKirim(), absen = !!(semua[0] && semua[0].absen), paket = semua.filter((x) => !!x.absen === absen).slice(0, 25);
    if (!paket.length) return;
    const bersih = paket.map((x) => Object.fromEntries((absen ? KOLOM_ABSEN : KOLOM_SETORAN).map((k) => [k, x[k]])));
    const r = await panggil(absen ? 'simpanAbsen' : 'simpanSetoran', token, bersih);
    if (S.token !== token) return;
    for (const h of r.hasil) {
      const kini = S.antre.get(h.id), tadi = paket.find((x) => x.id === h.id);
      if (!kini || !tadi || kini.rev !== tadi.rev) continue;            // sudah diubah lagi selagi dikirim: biarkan di antrean
      if (h.ok) {
        const { rev, ...x } = kini; x.ubah = h.ubah;
        const m = x.absen ? S.absen : S.setoran; if (x.hapus) m.delete(x.id); else m.set(x.id, x);
        await kv.ubahJika(awalan() + h.id, rev).catch(() => {}); if (S.antre.get(h.id) === kini) S.antre.delete(h.id);   // bisa jadi diubah lagi persis di sela ini
      } else { kini.gagal = h.pesan; await kv.ubahJika(awalan() + h.id, kini.rev, kini).catch(() => {}); }
    }
    berubah();
  }
}
async function tarik(token) {
  const r = await panggil('sync', token, S.waktu, S.santri.map((s) => s.id));
  if (S.token !== token) return;
  const salah = [], santri = r.santri.map((s) => rapiSantri(s, salah)), kode = new Set(r.musyrif.map((m) => m.id)), kembar = santri.filter((s, i) => santri.findIndex((x) => x.id === s.id) !== i);
  santri.forEach((s) => { if (s.musyrif && !kode.has(s.musyrif)) salah.push(`${s.nama}: KODE_MUSYRIF "${s.musyrif}" tidak ada di tab Musyrif`); }); kembar.forEach((s) => salah.push(`${s.nama}: NIS ${s.id} dipakai lebih dari satu santri`));
  if (r.saya.peran === 'admin') {                                          // tiga santri atau lebih senomor: hampir pasti nomor titipan, bukan kakak-adik
    const wa = new Map(); santri.forEach((s) => { const n = nomorWA(s.wa); if (s.aktif && n.length > 8) wa.set(n, [...(wa.get(n) || []), s.nama]); });
    wa.forEach((d) => { if (d.length > 2) salah.push(`${d.slice(0, 3).join(', ')}${d.length > 3 ? `, dan ${d.length - 3} lagi` : ''}: nomor WA ortunya sama, jadi ortunya bisa saling melihat. Kalau bukan kakak-adik, ganti nomornya`); });
  }
  const libur = (r.libur || []).map((l) => rapiLibur(l, salah)).filter(Boolean);                     // server sebelum versi 4 belum mengirim libur dan hitung, sebelum versi 6 belum mengirim tabel target dan porsi
  Object.assign(S, { libur, tabel: rapiTabel(r.tabel, salah), porsi: rapiPorsi(r.porsi, salah), hitung: tglRapi(r.hitung), saya: r.saya, sekolah: r.sekolah, url: r.url, santri, lain: (r.lain || []).map(rapiLain), musyrif: r.musyrif, server: r.versi || 1, waktu: r.waktu, terakhir: Date.now(), salah, jamSalah: Math.abs(Date.now() - 6e4 - r.waktu) > 18e5 });
  const boleh = new Set(r.santri.map((s) => s.id));
  [[S.setoran, r.setoran, rapiSetoran, 'Setoran'], [S.absen, r.absen || [], rapiAbsen, 'Absen']].forEach(([m, d, rapi, tab]) => {
    d.forEach((x) => { const y = x.hapus ? null : rapi(x); delete S.rusak[x.id]; if (y) m.set(x.id, y); else { m.delete(x.id); if (!x.hapus) S.rusak[x.id] = `Tab ${tab}, ${(santriId(x.santri) || {}).nama || x.santri}${x.tgl ? `, tanggal ${x.tgl}` : ''}: barisnya tidak terbaca`; } });
    m.forEach((x, id) => { if (!boleh.has(x.santri) && x.penguji !== r.saya.id) m.delete(id); });   // ujian yang diuji akun ini tetap disimpan walau santrinya di halaqoh lain
  });
  await simpanSesi();
}
/** Aksi pengurus yang butuh internet (kelola santri, musyrif, target, PIN). */
export async function aksi(fn, ...args) {
  if (S.latihan) throw Object.assign(new Error('Ini cuma contoh, jadi tidak disimpan.'), { kode: 'DEMO' });
  try { const r = await panggil(fn, S.token, ...args); await sinkron(); return r; }
  catch (e) { if (e.kode === 'AUTH') { S.habis = true; berubah(); } throw e; }
}

/**
 * Buat PIN untuk santri yang belum punya. PIN dibuat di server dan tidak ditampilkan di sini.
 * Server versi 1 belum punya fungsi sekali jalan, jadi santrinya dicek satu per satu.
 */
export async function buatPinKosong(lapor) {
  try { const r = await panggil('buatPin', S.token); await sinkron(); return r.dibuat; }
  catch (e) { if (e.kode !== 'FN') throw e; }
  const antre = santriAktif().map((s) => s.id), total = antre.length; let beres = 0, dibuat = 0;
  const kerja = async () => {
    while (antre.length) {
      const id = antre.shift(), p = await panggil('akses', S.token, 'santri', id);
      if (!p.pinOrtu) { await panggil('resetPin', S.token, 'santri', id); dibuat++; }
      lapor(++beres, total);
    }
  };
  await Promise.all([kerja(), kerja(), kerja()]);
  return dibuat;
}
