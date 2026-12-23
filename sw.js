// Simpan seluruh aplikasi + mushaf di HP, jadi bisa dibuka dan dipakai mencatat tanpa internet.
// Naikkan angka VERSI tiap ada perubahan file.
const VERSI = 'setoran-v10';
const INTI = ['./', 'style.css', 'config.js', 'manifest.json', 'js/app.js', 'js/api.js', 'js/form.js', 'js/grafik.js', 'js/layar.js', 'js/pdf.js', 'js/progres.js', 'js/quran.js', 'js/store.js', 'js/util.js', 'js/wa.js',
  'data/meta.json', 'fonts/poppins-400.woff2', 'fonts/poppins-500.woff2', 'fonts/poppins-600.woff2', 'fonts/poppins-700.woff2', 'fonts/amiri-quran.woff2', 'icons/icon-192.png', 'img/mushaf.webp'];
const BESAR = ['data/ayat.json'];
self.addEventListener('install', (e) => e.waitUntil((async () => { const c = await caches.open(VERSI); await c.addAll(INTI.map((u) => new Request(u, { cache: 'reload' }))); await Promise.all(BESAR.map((u) => c.add(u).catch(() => {}))); await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSI) await caches.delete(k); await self.clients.claim(); })()));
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
  e.respondWith((async () => { const c = await caches.open(VERSI), ada = await c.match(r); if (ada) return ada; const x = await fetch(r); if (x.ok) c.put(r, x.clone()); return x; })());
});
