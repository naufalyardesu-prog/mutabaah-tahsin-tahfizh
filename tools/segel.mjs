// Isi versi dan sidik jari file ke sw.js. Jalankan sebelum tiap rilis: node tools/segel.mjs
import { readFileSync as baca, writeFileSync as tulis, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const akar = new URL('..', import.meta.url), f = (u) => new URL(u, akar);
const versi = baca(f('js/util.js'), 'utf8').match(/export const VERSI = (\d+)/)[1];
const js = readdirSync(f('js')).filter((x) => x.endsWith('.js') && x !== 'demo-backend.js').sort().map((x) => 'js/' + x);
const semua = ['style.css', 'manifest.json', ...js, 'data/meta.json', ...['poppins-400', 'poppins-500', 'poppins-600', 'poppins-700', 'amiri-quran'].map((x) => `fonts/${x}.woff2`), 'icons/bisa-logo.webp', 'img/mushaf.webp'];
const segel = semua.map((u) => `  '${u}': '${createHash('sha256').update(baca(f(u))).digest('hex').slice(0, 16)}'`).join(',\n');
tulis(f('sw.js'), baca(f('sw.js'), 'utf8').replace(/const VERSI = '[^']*';/, `const VERSI = 'setoran-v${versi}';`).replace(/const SEGEL = \{[\s\S]*?\};/, `const SEGEL = {\n${segel}\n};`));
// Skrip kecil yang ditulis langsung di index.html cuma boleh jalan kalau sidik jarinya disebut di vercel.json (Content-Security-Policy)
const skrip = [...baca(f('index.html'), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
tulis(f('vercel.json'), baca(f('vercel.json'), 'utf8').replace(/script-src 'self'[^;]*;/, `script-src 'self' ${skrip};`));
console.log('sw.js: versi', versi, '-', semua.length, 'file');
