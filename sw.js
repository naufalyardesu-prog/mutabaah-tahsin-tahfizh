// Simpan seluruh aplikasi + mushaf di HP, jadi bisa dibuka dan dipakai mencatat tanpa internet.
// VERSI dan SEGEL diisi oleh tools/segel.mjs, jangan diubah manual.
const VERSI = 'setoran-v49';
const SEGEL = {
  'style.css': '6b401f179cc55991',
  'manifest.json': '4b0da3b9bc4ff85b',
  'js/absen.js': 'aa06af0e08e4ede4',
  'js/api.js': 'e56d9c1f76ac3048',
  'js/app.js': 'deeb486f028571d3',
  'js/form.js': '971d686e87546843',
  'js/grafik.js': 'e05fb5b39069e4c9',
  'js/kegiatan.js': '3c0903803c7766b9',
  'js/layar.js': 'e1cc15e39352253c',
  'js/mushaf.js': '07ac16d239254dd7',
  'js/pdf.js': 'd5d32080080406b5',
  'js/progres.js': 'b0ad1e51d7d02b03',
  'js/quran.js': '6b52f5d824a5165f',
  'js/rapi.js': '65c354ab1c5161c9',
  'js/store.js': '977a16622d39a811',
  'js/target.js': '73bb7053b46ca921',
  'js/tur.js': 'e4986f4cf0597e90',
  'js/util.js': '6ecf3b2dfa565887',
  'js/wa.js': '5fbf880fd3e75130',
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
