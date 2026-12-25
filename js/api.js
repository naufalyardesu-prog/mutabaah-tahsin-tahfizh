// Panggilan ke server. config.js kosong = mode demo (Code.gs dijalankan di browser dengan data contoh).
export const API = (typeof window.SETORAN_API === 'string' && /^https:\/\/script\.google\.com\//.test(window.SETORAN_API)) ? window.SETORAN_API : '';
export const DEMO = !API;
export const simulasi = { luring: false };
export class Galat extends Error { constructor(pesan, kode) { super(pesan); this.kode = kode; } }
const LURING = () => new Galat('Lagi offline. Coba lagi kalau internet sudah nyambung.', 'OFFLINE');

let demo;
async function panggilDemo(fn, args) {
  await new Promise((r) => setTimeout(r, 260));
  if (simulasi.luring) throw LURING();
  demo = demo || import('./demo-backend.js');
  return JSON.parse((await demo).jalankan(JSON.stringify({ fn, args })));
}
async function panggilServer(fn, args) {
  if (navigator.onLine === false) throw LURING();
  const henti = new AbortController(), jam = setTimeout(() => henti.abort(), 30000);
  let teks;
  try { teks = await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }), signal: henti.signal })).text(); }   // batas waktunya sampai jawabannya selesai diunduh
  catch (e) { throw LURING(); } finally { clearTimeout(jam); }
  try { return JSON.parse(teks); } catch (e) { throw new Galat('Server lagi sibuk. Coba lagi sebentar.', 'SIBUK'); }   // Google membalas halaman web, bukan data
}
export async function panggil(fn, ...args) {
  const j = await (DEMO ? panggilDemo(fn, args) : panggilServer(fn, args));
  if (!j.ok) throw new Galat(j.pesan || 'Ada yang salah.', j.kode || 'SERVER');
  return j;
}
