// Simpan seluruh aplikasi + mushaf di HP, jadi bisa dibuka dan dipakai mencatat tanpa internet.
// VERSI dan SEGEL diisi oleh tools/segel.mjs, jangan diubah manual.
const VERSI = 'setoran-v32';
const SEGEL = {
  'style.css': '4a347fd89256b28e',
  'manifest.json': '4b0da3b9bc4ff85b',
  'js/absen.js': '3afc67861cdcf59c',
  'js/api.js': 'e56d9c1f76ac3048',
  'js/app.js': '47be7e0e5bf9aff1',
  'js/form.js': '3f431e855e129a75',
  'js/grafik.js': 'ec95f9101827ed6a',
  'js/layar.js': 'a71d0a3a3e079820',
  'js/mushaf.js': '05cfd2c75a2d43ac',
  'js/pdf.js': 'fbfcb4ace942588c',
  'js/progres.js': '96610853fe562110',
  'js/quran.js': 'adfa230634d51de5',
  'js/rapi.js': '5903b3955daa251e',
  'js/store.js': 'bac18c86fd9488da',
  'js/target.js': 'ed940cd91d2526ff',
  'js/tur.js': '2b22f5b9f48951e8',
  'js/util.js': '6b58a8adcb78bf38',
  'js/wa.js': '24d3213253268265',
  'data/meta.json': '4fc44d4f74cbd556',
  'fonts/poppins-400.woff2': '7d93459d86585bfc',
  'fonts/poppins-500.woff2': 'cd36de204aca2d5f',
  'fonts/poppins-600.woff2': 'f4e80d9dfd374d02',
  'fonts/poppins-700.woff2': '9338e65fc077355c',
  'fonts/amiri-quran.woff2': '35f4f02bbde81b20',
  'icons/bisa-logo.webp': '71420ee61e376bff',
  'img/mushaf.webp': 'd25364b1a267111b'
};
const BESAR = ['data/mushaf.json', 'fonts/qcf-bsml.woff2', 'data/ayat.json'];
const MUSHAF = 'mushaf-1';                                                  // huruf tiap halaman mushaf, tidak dihapus waktu ganti versi
/** Ambil file dan cocokkan sidik jarinya. Kalau server masih mengirim file versi lama, pemasangan batal dan dicoba lagi nanti. */
async function ambil(c, u) {
  const r = await fetch(new Request(u, { cache: 'reload' })); if (!r.ok) throw new Error(u);
  if (SEGEL[u]) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer())); if ([...d.subarray(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('') !== SEGEL[u]) throw new Error('Versi campur: ' + u); }
  await c.put(u, r);
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(VERSI);
  try { await Promise.all(['./', 'config.js', ...Object.keys(SEGEL)].map((u) => ambil(c, u))); } catch (x) { await caches.delete(VERSI); throw x; }
  await Promise.all(BESAR.map((u) => ambil(c, u).catch(() => {}))); await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSI && k !== MUSHAF) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;           // panggilan ke Google tidak pernah disimpan
  const halaman = r.mode === 'navigate', kunci = halaman ? './' : r;
  if (halaman || u.pathname.endsWith('/config.js')) {                       // coba internet dulu, 3 detik, lalu pakai simpanan
    e.respondWith((async () => {
      const c = await caches.open(VERSI);
      try { const h = new AbortController(), t = setTimeout(() => h.abort(), 3000), x = await fetch(r.url, { signal: h.signal, cache: 'no-cache' }); clearTimeout(t); if (x.ok) { c.put(kunci, x.clone()); return x; } throw 0; }
      catch (_) { return (await c.match(kunci)) || Response.error(); }
    })()); return;
  }
  const lemari = /\/mushaf\/p\d+\.woff2$/.test(u.pathname) ? MUSHAF : VERSI;
  e.respondWith((async () => { const c = await caches.open(lemari), ada = await c.match(r); if (ada) return ada; const x = await fetch(r); if (x.ok) c.put(r, x.clone()); return x; })());
});
