// Mushaf Madinah 604 halaman, digeser seperti buku. Huruf tiap halaman memakai font resmi King Fahd Complex untuk halaman itu,
// jadi pembagian baris, panjang huruf, dan tanda waqafnya sama dengan cetakan. Satu kata = satu karakter di font halamannya.
import { Q, suratKe, ayatNo, halKe, juzKe, akhirHal, muatAyat } from './quran.js';
import { esc } from './util.js';

const ARAB = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]), berkas = (h) => `mushaf/p${String(h).padStart(3, '0')}.woff2`;
const LEMARI = 'mushaf-1';                                                 // cache terpisah, tidak ikut terhapus waktu aplikasi ganti versi
/** Kode nama surat di font QCF_BSML, dari Al-Fatihah sampai An-Nas. */
const NAMA = Array.from({ length: 114 }, (_, i) => String.fromCharCode(i < 35 ? 0x5d + i : i < 47 ? 0xa1 + i - 35 : i < 56 ? 0xae + i - 47 : 0xb8 + i - 56));

let tata = null, muatTata = null; const huruf = new Map();
const siapTata = () => (muatTata = muatTata || fetch('data/mushaf.json').then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => { tata = d; }).catch((e) => { muatTata = null; throw e; }));
function siapHuruf(h) {
  if (!huruf.has(h)) {
    const f = new FontFace('hal' + h, `url(${berkas(h)}) format("woff2")`), p = f.load().then(() => { document.fonts.add(f); return f; });
    huruf.set(h, p); p.catch(() => huruf.delete(h));
  }
  return huruf.get(h);
}

function barisCetak(h, aksi = 'data-a="m-ayat" data-v') {
  let id = Q.hal[h - 1];
  return tata[h - 1][1].split('\n').map((b) => (b[0] === 'S' ? `<div class="mj"><i>\u00f2</i><bdo dir="ltr">${esc(NAMA[b.slice(1) - 1])}\\</bdo></div>` : b === 'B' ? '<div class="mb"><bdo dir="ltr">#"!</bdo></div>'
    : `<div class="ml">${b.split('|').map((s, k) => { if (k) id++; return s ? `<span class="ay" ${aksi}="${id}">${s}</span>` : ''; }).join('')}</div>`));
}
/** Beberapa baris mushaf buat contoh di demo. Kalau hurufnya gagal dimuat, teks ayat biasa yang dipakai. */
export async function cuplikan(el, h, a, z, aksi) {
  try { await Promise.all([siapTata(), siapHuruf(h)]); el.innerHTML = `<div class="mi" aria-hidden="true" style="--e:${tata[h - 1][0]};font-family:hal${h}">${barisCetak(h, aksi + ' data-n').slice(a, z).join('')}</div>`; }
  catch (e) { await muatAyat().catch(() => {}); const d = Q.hal[h - 1]; el.innerHTML = Q.ayat ? `<div class="mc">${[0, 1, 2, 3].map((i) => `<span class="ay" ${aksi} data-n="${d + i}">${esc(Q.ayat[d + i - 1])} ﴿${ARAB(i + 1)}﴾ </span>`).join('')}</div>` : '<p class="kosong" dir="ltr">Contoh mushaf belum bisa dimuat. Cek internet, lalu ulangi langkah ini.</p>'; }
}
/** Cadangan waktu offline dan huruf halaman ini belum tersimpan: teks ayatnya tetap bisa dibaca dan dipilih, tapi barisnya tidak sama dengan cetakan. */
function isiCadangan(h) {
  let o = ''; for (let i = Q.hal[h - 1]; i <= akhirHal(h); i++) { const s = suratKe(i), n = ayatNo(i); if (n === 1) o += `<b>سُورَةُ ${esc(Q.surat[s][1])}</b>${s && s !== 8 ? `<b>${esc(Q.ayat[0])}</b>` : ''}`; o += `<span class="ay" data-a="m-ayat" data-v="${i}">${esc(Q.ayat[i - 1])} ﴿${ARAB(n)}﴾ </span>`; }
  return `<p class="mc-info" dir="ltr">Huruf mushaf halaman ini belum tersimpan di HP. Barisnya bakal sama dengan cetakan begitu online.</p><div class="mc">${o}</div>`;
}

/** Pasang mushaf di elemen `el`. kabar.hal(h) tiap ganti halaman, kabar.gerak() waktu digeser, kabar.tanda(el) setelah satu halaman digambar. */
export function pasangMushaf(el, awal, kabar) {
  el.innerHTML = `<div class="rak">${Array.from({ length: 604 }, (_, i) => `<section data-h="${i + 1}"></section>`).join('')}</div>`;
  const rak = el.firstChild, hal = [...rak.children], isi = new Map(); let kini = awal, lebar = 0, tinggi = 0, mati = false, jam = 0;
  const posisi = () => Math.min(604, Math.max(1, Math.round(Math.abs(rak.scrollLeft) / (rak.clientWidth || 1)) + 1));
  const ke = (h, halus) => rak.scrollTo({ left: -(h - 1) * rak.clientWidth, behavior: halus && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' });
  async function gambar(h) {
    if (h < 1 || h > 604 || isi.get(h)) return; isi.set(h, 'tunggu');
    const s = hal[h - 1], a = Q.hal[h - 1]; if (!s.firstChild) s.innerHTML = '<p class="kosong">Memuat halaman…</p>';
    let cetak = true;
    try { await Promise.all([siapTata(), siapHuruf(h)]); } catch (e) { cetak = false; try { await muatAyat(); } catch (x) { isi.delete(h); if (!mati) s.innerHTML = '<p class="kosong">Mushaf belum tersimpan di HP ini. Sambungkan internet sekali, atau pilih ayatnya lewat Isi manual.</p>'; return; } }
    if (mati || Math.abs(h - kini) > 4) { isi.delete(h); return; }
    s.innerHTML = `<div class="kertas" lang="ar" dir="rtl"><header aria-hidden="true"><bdo dir="ltr">${esc(NAMA[suratKe(a)])}\\</bdo><span>الجزء ${ARAB(juzKe(a))}</span></header>${cetak ? `<div class="mi" aria-hidden="true" style="--e:${tata[h - 1][0]};font-family:hal${h}">${barisCetak(h).join('')}</div>` : isiCadangan(h)}<footer aria-hidden="true">${ARAB(h)}</footer></div>`;
    isi.set(h, cetak ? 'cetak' : 'cadangan'); kabar.tanda(s);
  }
  function sekitar() {
    [kini, kini + 1, kini - 1].forEach(gambar); [2, 3, -2].forEach((d) => { const h = kini + d; if (h > 0 && h < 605) siapHuruf(h).catch(() => {}); });
    isi.forEach((_, h) => { if (Math.abs(h - kini) > 4) { hal[h - 1].innerHTML = ''; isi.delete(h); } });
    huruf.forEach((p, h) => { if (Math.abs(h - kini) > 12) { huruf.delete(h); p.then((f) => document.fonts.delete(f)).catch(() => {}); } });
  }
  function ukur() {
    const w = rak.clientWidth, t = rak.clientHeight; if (!w) return; if (w !== lebar) tinggi = 0;
    if (w !== lebar || t > tinggi) {                                        // panel nilai kebuka tidak mengubah ukuran huruf
      tinggi = t; const k = Math.min(w - 34, 560); el.style.setProperty('--k', k + 'px'); el.style.setProperty('--b', Math.min(k * .116, Math.max(k * .1, (t - 66) / 15)).toFixed(2) + 'px');
    }
    if (w !== lebar) { lebar = w; ke(kini); }
  }
  const pengamat = new ResizeObserver(ukur); pengamat.observe(rak); ukur(); ke(kini); sekitar(); kabar.hal(kini);
  rak.addEventListener('scroll', () => {
    if (rak.clientWidth !== lebar) return; const h = posisi(); gambar(h); clearTimeout(jam);
    if (Math.abs(Math.abs(rak.scrollLeft) / lebar - (kini - 1)) > .02) kabar.gerak();
    jam = setTimeout(() => { if (mati) return; const x = posisi(); if (x !== kini) { kini = x; sekitar(); kabar.hal(kini); } }, 90);
  }, { passive: true });
  hal.forEach((s) => s.addEventListener('scroll', () => kabar.gerak(), { passive: true }));
  const online = () => { isi.forEach((v, h) => { if (v === 'cadangan') isi.delete(h); }); sekitar(); }; addEventListener('online', online);
  return {
    get hal() { return kini; }, lompat(h, halus) { h = Math.min(604, Math.max(1, h)); if (h === kini) return; if (halus && Math.abs(h - kini) === 1) { ke(h, true); return; } kini = h; sekitar(); ke(h); kabar.hal(h); },
    /** Geser secukupnya supaya ayat ini kelihatan. */
    kelihatan(id) { if (halKe(id) !== kini) this.lompat(halKe(id)); const s = hal[kini - 1], a = s.querySelector(`.ay[data-v="${id}"]`); if (!a) return; const r = a.getBoundingClientRect(), w = s.getBoundingClientRect(); if (r.top < w.top + 30 || r.bottom > w.bottom - 16) s.scrollTop += r.top - w.top - w.height * .4; },
    lepas() { mati = true; clearTimeout(jam); pengamat.disconnect(); removeEventListener('online', online); }
  };
}

/* ---------- simpan mushaf di HP buat dipakai offline ---------- */
export const bisaSimpan = () => 'caches' in window && isSecureContext;
export async function jumlahTersimpan() { try { return (await (await caches.open(LEMARI)).keys()).length; } catch (e) { return 0; } }
export const halamanJuz = (j) => { const a = halKe(Q.juz[j - 1]), z = j === 30 ? 604 : halKe(Q.juz[j] - 1); return Array.from({ length: z - a + 1 }, (_, i) => a + i); };
/** Unduh huruf halaman-halaman ini kalau belum ada. Mengembalikan jumlah yang gagal. */
export async function simpanHalaman(daftar, lapor = () => {}) {
  const c = await caches.open(LEMARI), antre = [...new Set(daftar)], total = antre.length; let beres = 0, gagal = 0;
  const kerja = async () => { while (antre.length) { const u = berkas(antre.shift()); try { if (!(await c.match(u))) { const r = await fetch(u); if (!r.ok) throw 0; await c.put(u, r); } } catch (e) { gagal++; if (gagal > 6) antre.length = 0; } lapor(++beres, total); } };
  await Promise.all(Array.from({ length: 5 }, kerja)); return gagal;
}
