// Pembantu kecil: teks aman, tanggal WIB, ikon.
/** Naikkan tiap rilis, lalu jalankan `node tools/segel.mjs`. */
export const VERSI = 49;
export const $ = (s, el = document) => el.querySelector(s);
export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join(''));

// Tanggal selalu dihitung di zona WIB dan disimpan sebagai teks 'yyyy-mm-dd'.
const fWIB = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
export const hariIni = () => fWIB.format(new Date());
const utc = (t) => { const [y, m, d] = t.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const geser = (t, n) => new Date(utc(t) + n * 864e5).toISOString().slice(0, 10);
const seninKe = (t) => utc(t) / 864e5 + 3, sampaiHari = (n) => Math.floor(n / 7) * 5 + Math.min(5, n % 7 + 1);
export const akhirPekan = (t) => seninKe(t) % 7 > 4;
/* Hari sekolah = Senin–Jumat di luar libur yang diisi admin. Daftarnya dipasang store.js tiap berubah, jadi semua hitungan ikut sendiri. */
let ketLibur = new Map(), liburKerja = [];                                  // semua tanggal libur → keterangannya, dan yang jatuh di Senin–Jumat
export function pasangLibur(daftar) {
  ketLibur = new Map();
  (daftar || []).forEach((l) => { for (let t = l.mulai, n = 0; t <= l.selesai && n < 400; t = geser(t, 1), n++) if (!ketLibur.has(t)) ketLibur.set(t, l); });
  liburKerja = [...ketLibur.keys()].filter((t) => !akhirPekan(t));
}
export const liburPada = (t) => ketLibur.get(t) || null;
/** Libur yang kena rentang ini, yang paling awal dulu. */
export const liburAntara = (a, z) => [...new Set(ketLibur.values())].filter((l) => l.mulai <= z && l.selesai >= a).sort((x, y) => (x.mulai < y.mulai ? -1 : 1));
export const bukanSekolah = (t) => akhirPekan(t) || ketLibur.has(t);
/** Jumlah hari sekolah dari a sampai b, dua-duanya ikut dihitung. */
export const hariSekolah = (a, b) => (b < a ? 0 : sampaiHari(seninKe(b)) - sampaiHari(seninKe(a) - 1) - liburKerja.reduce((n, t) => n + (t >= a && t <= b), 0));
/** Rentang tanggal sependek mungkin: "15–28 Jan 2027", "28 Des 2026 – 8 Jan 2027". */
export const rentang = (a, z) => (a === z ? tgl(a, 'panjang') : a.slice(0, 7) === z.slice(0, 7) ? `${+a.slice(8)}–${tgl(z, 'sedang')}` : `${tgl(a, a.slice(0, 4) === z.slice(0, 4) ? 'pendek' : 'sedang')} – ${tgl(z, 'sedang')}`);
/** Buat judul: "Libur semester", "libur Idulfitri", "libur sekolah" di akhir pekan biasa, atau kosong di hari sekolah. */
export const namaLibur = (t) => { const l = liburPada(t); return l ? (/^libur/i.test(l.ket) ? l.ket : 'libur ' + l.ket) : akhirPekan(t) ? 'libur sekolah' : ''; };
export const selisih = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const GAYA = {
  pendek: { day: 'numeric', month: 'short' }, sedang: { day: 'numeric', month: 'short', year: 'numeric' },
  panjang: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, hari: { weekday: 'long', day: 'numeric', month: 'long' }, singkat: { weekday: 'short', day: 'numeric', month: 'short' }
};
export const tgl = (t, gaya = 'pendek') => { const n = t ? utc(t) : NaN; return Number.isNaN(n) ? '-' : new Intl.DateTimeFormat('id-ID', { ...GAYA[gaya], timeZone: 'UTC' }).format(n); };
export const lalu = (t) => { const n = selisih(t, hariIni()); return n <= 0 ? 'hari ini' : n === 1 ? 'kemarin' : n < 14 ? `${n} hari lalu` : tgl(t); };
export const angka = (n, d = 1) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: d }).format(n);
export const inisial = (n) => n.replace(/^(ustadzah|ustadz|ust)(\.\s*|\s+)/i, '').split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase();
export const nomorWA = (x) => { let n = String(x || '').replace(/\D/g, ''); if (n.startsWith('0')) n = '62' + n.slice(1); else if (n.startsWith('8')) n = '62' + n; return n; };

const P = {
  halaqoh: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.4-3.6 3-5.5 6.5-5.5s6.100 1.900 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .7 3.200 2.400 3.500 5.200"/>',
  ringkas: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>',
  data: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  laporan: '<path d="M20.500 11.500a8.300 8.300 0 0 1-12.200 7.300L3.500 20.500l1.700-4.600a8.300 8.300 0 1 1 15.300-4.400z"/>',
  akun: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.200 3.700-6.500 8-6.500s7.400 2.300 8 6.500"/>',
  tambah: '<path d="M12 5v14M5 12h14"/>', tutup: '<path d="M6 6l12 12M18 6L6 18"/>',
  kiri: '<path d="M15 5l-7 7 7 7"/>', kanan: '<path d="M9 5l7 7-7 7"/>',
  gembok: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2"/>', telepon: '<path d="M6.500 3.500h3l1.500 4.500-2 1.500a12 12 0 0 0 5.500 5.500l1.500-2 4.500 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>', kartu: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><circle cx="8.500" cy="11" r="2"/><path d="M5.500 16c.5-1.500 1.600-2.200 3-2.200s2.500.7 3 2.200M14.500 10h4M14.500 14h3"/>',
  mata: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', matatutup: '<path d="M4 4l16 16M9.500 5.900A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6.300 7.600A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9M10 10.200a2.800 2.800 0 0 0 3.900 3.900"/>',
  bawah: '<path d="M5 9l7 7 7-7"/>',
  buku: '<path d="M12 6.500C10 4.800 7 4.300 3 4.500v14c4-.2 7 .3 9 2 2-1.700 5-2.200 9-2v-14c-4-.2-7 .3-9 2zM12 6.500v14"/>',
  cek: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', ulang: '<path d="M4 12a8 8 0 1 1 2.500 5.800M4 19v-5h5"/>',
  ubah: '<path d="M4 20l1-4L16.500 4.500l3 3L8 19z"/>', hapus: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>',
  naik: '<path d="M4 16.500l5.500-5.500 4 4L20 8.500M14.500 8H20v5.500"/>', target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>',
  cari: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', luring: '<path d="M3 3l18 18M8 18h9M5.500 9.500A5 5 0 0 0 7 18M10 6.300A6 6 0 0 1 17.500 11c1.900.2 3.300 1.700 3.300 3.500 0 .8-.3 1.600-.8 2.200"/>',
  rumah: '<path d="M4 11l8-7 8 7v9h-5.500v-5.500h-5V20H4z"/>', riwayat: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  unduh: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', bagi: '<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.2 10.8l7-4M8.2 13.2l7 4"/>',
  kalender: '<rect x="4" y="5" width="16" height="15.5" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4M8.500 14h.01M12 14h.01M15.500 14h.01M8.500 17h.01M12 17h.01"/>',
  absen: '<rect x="4" y="5" width="16" height="15.5" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4M9.5 13.2l5 5M14.5 13.2l-5 5"/>', hadir: '<rect x="4" y="5" width="16" height="15.5" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4M8.8 15.5l2.4 2.3 4-4.3"/>',
  ujian: '<path d="M9 4.500H7a2.500 2.500 0 0 0-2.500 2.500v11A2.500 2.500 0 0 0 7 20.500h10a2.500 2.500 0 0 0 2.500-2.500V7A2.500 2.500 0 0 0 17 4.500h-2"/><rect x="9" y="3" width="6" height="3.500" rx="1.300"/><path d="M8.500 13.500l2.500 2.500 4.500-5"/>',
  kunci: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8.500-8.500M16 7l3 3"/>'
};
export const ikon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
/** Kolom isian dengan ikon di kiri. */
export const isian = (i, input) => `<div class="isian">${ikon(i)}${input}</div>`;
