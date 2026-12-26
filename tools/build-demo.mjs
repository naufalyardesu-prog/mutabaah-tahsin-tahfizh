// Bikin js/demo-backend.js dari Code.gs asli. Jalankan ulang tiap Code.gs berubah:  node tools/build-demo.mjs
import fs from 'fs';
const dir = new URL('..', import.meta.url).pathname, baca = (f) => fs.readFileSync(dir + f, 'utf8');
fs.writeFileSync(dir + 'js/demo-backend.js', `// DIBUAT OTOMATIS oleh tools/build-demo.mjs dari backend/Code.gs. Jangan diedit langsung.
// Hanya dimuat di mode demo (config.js kosong).
${baca('tools/gas-shim.js')}
${baca('tools/demo-data.js')}
// Perubahan selama mencoba demo disimpan di browser ini saja, dan diisi ulang tiap ganti hari.
const HARI_DEMO = new Date().toDateString() + '|3';
const lama = (() => { try { const x = JSON.parse(localStorage.getItem('setoran-demo')); return x && x.hari === HARI_DEMO ? x.db : null; } catch (e) { return null; } })();
const GAS = buatGAS(lama || { tab: {}, props: { RAHASIA: 'khusus-demo-bukan-rahasia' } });
const simpanDemo = () => { try { localStorage.setItem('setoran-demo', JSON.stringify({ hari: HARI_DEMO, db: GAS.db })); } catch (e) { /* penuh atau diblokir: tidak apa-apa */ } };
const { SpreadsheetApp, PropertiesService, CacheService, LockService, ContentService, Utilities } = GAS;
${baca('backend/Code.gs')}
export const jalankan = (isi) => { const r = doPost({ postData: { contents: isi } }).getContent(); if (siap && !/"fn":"(sync|login|akses)"/.test(isi)) simpanDemo(); return r; };
let siap = false;
if (!lama) { setup(); isiDemo((fn, ...args) => { const r = JSON.parse(jalankan(JSON.stringify({ fn, args }))); if (!r.ok) throw new Error(fn + ': ' + r.pesan); return r; }, GAS); simpanDemo(); }
siap = true;
`);
console.log('js/demo-backend.js', fs.statSync(dir + 'js/demo-backend.js').size);
