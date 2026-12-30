import { $, esc, ikon, hariIni, geser, tgl, uid, rentang, bukanSekolah } from './util.js';
import { S, kv, mulai, masuk, keluar, sinkron, saatBerubah, santriId, santriUji, santriAktif, setoranSantri, satuSetoran, satuAbsen, catat, buang, bolehUbah, cobaLagi, aksi, buatPinKosong } from './store.js';
import { DEMO, simulasi } from './api.js';
import { muatMeta, bacaan, halKe, KURIKULUM, Q, suratKe, ayatNo, idAyat, akhirHafal } from './quran.js';
import { juzLain, cocokKelas } from './target.js';
import { saran, ASPEK } from './progres.js';
import { idAbsen, absenPada, labelAbsen, teksAbsen, HALANGAN, TITIPAN } from './absen.js';
import { bisaSimpan, jumlahTersimpan, simpanHalaman, halamanJuz } from './mushaf.js';
import { gambarGrafik } from './grafik.js';
import { F, bukaForm, layarForm, siapkanForm, aksiForm, isianForm, simpanForm, manualIsi, pakaiManual, tanggalIsi, pakaiTanggal, lompatIsi, pindahHal, geserHal, lepasMushaf, tutupPop, gantiKegIsi, juzIsi, juzDipilih, pengujiF, pilihPenguji, TANPA_PENGUJI } from './form.js';
import { RENTANG, rentangTgl, dataLaporan, siapkanPDF, buatPDF } from './pdf.js';
import { mulaiDemo, batalDemo, lanjutkanDemo, lagiDemo, lagiSapa, layarSapa, jalankanDemo, aksiTur, pasangAlat } from './tur.js';
import * as L from './layar.js';
import { KEG, diuji, labelHasil, namaPenguji, lewatExtra } from './kegiatan.js';
import { pesanSetoran, pesanAbsen, pesanRekap, pesanHalaqoh, pesanAkses, pesanAksesGuru, linkWA, nomorSah } from './wa.js';
const { U, NAV } = L;

/* ---------- rute: #nama atau #nama-id ---------- */
const layar = $('#layar'), nav = $('#nav'), dlg = $('#dialog');
let animAwal = -1e4, animIsi = false;                                      // kapan animasi muncul dimulai
const animasi = (isi = false) => { animAwal = performance.now(); animIsi = isi; };
const pasangAnimasi = () => { const lewat = performance.now() - animAwal, on = lewat < 900; layar.classList.toggle('muncul', on); layar.classList.toggle('isi', on && animIsi); layar.style.setProperty('--lewat', Math.round(lewat) + 'ms'); };
let rute = '', dalam = (history.state && history.state.d) || 0;
const urai = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* alamatnya terpotong */ } const i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)]; };
const pergi = (h, ganti) => { if (ganti) { history.replaceState({ d: dalam }, '', '#' + h); pindah(); } else location.hash = h; };
const mundur = () => { if (dalam > 0) history.back(); else pergi(NAV[S.saya.peran][0][0], true); };
const boleh = { halaqoh: ['musyrif'], ringkasan: ['admin'], data: ['admin'], santri: ['admin'], musyrif: ['admin'], laporan: ['admin', 'musyrif'], extra: ['admin', 'musyrif'], detail: ['admin', 'musyrif'], hafalan: ['admin', 'musyrif'], setor: ['admin', 'musyrif'], ubah: ['admin', 'musyrif'], progres: ['ortu'], riwayat: ['ortu'], akun: ['admin', 'musyrif', 'ortu'] };
const LAYAR = {
  halaqoh: L.layarUtama, ringkasan: L.layarUtama, data: L.layarData, laporan: L.layarLaporan, extra: L.layarExtra, akun: L.layarAkun, progres: L.layarProgres, riwayat: L.layarRiwayat,
  detail: L.layarDetail, hafalan: L.layarHafalan, santri: L.layarFormSantri, musyrif: L.layarFormMusyrif, setor: layarForm, ubah: layarForm
};
const DIAM = ['setor', 'ubah', 'santri', 'musyrif', 'hafalan'];             // layar berisi isian: jangan digambar ulang saat sinkron

const diUtama = () => ['halaqoh', 'ringkasan'].includes(urai()[0]);             // halaman utama musyrif dan admin
let lagiMasuk = false;
function gambar() {
  if (lagiMasuk) return;                                                   // lagi login: layar berikutnya digambar setelah datanya siap
  lepasMushaf();
  if (!S.token || S.habis) { nav.hidden = true; if (!$('.masuk:not(.sapa)')) { layar.innerHTML = L.layarMasuk(); layar.className = ''; animasi(); pasangAnimasi(); rute = ''; scrollTo(0, 0); munculLogo(); } status(); return; }
  if (lagiSapa()) { gambarSapa(); return; }
  const [n, id] = urai(), y = scrollY;
  if (!LAYAR[n] || !boleh[n].includes(S.saya.peran)) return;                // rute belum siap (misalnya baru masuk), nanti digambar pindah()
  let isi; try { isi = LAYAR[n](id); } catch (e) { console.error(e); isi = L.layarGagal(); }
  jagaGeser(layar, () => { layar.innerHTML = isi; }); layar.className = 'l-' + n; aturSimpan(layar); pasangAnimasi();
  gambarNav(n);
  if (n === 'setor' || n === 'ubah') siapkanForm();
  if (n === 'akun') isiMushafHP();
  gambarGrafik(layar); status(); scrollTo(0, y);
}
/** Deretan pilihan yang bisa digeser (di laptop: digulir ke bawah) tetap di posisinya waktu isinya digambar ulang. Yang baru muncul langsung menampilkan pilihan yang aktif. */
function jagaGeser(akar, ganti) {
  const deret = () => [...akar.querySelectorAll('.geser')], kunci = (x) => x.parentElement.className + x.className, lama = new Map(deret().map((x) => [kunci(x), [x.scrollLeft, x.scrollTop]]));
  ganti();
  deret().forEach((x) => { const p = x.querySelector('[aria-pressed=true]'); [x.scrollLeft, x.scrollTop] = lama.get(kunci(x)) || (p ? [p.offsetLeft - x.offsetLeft - 24, p.offsetTop - x.offsetTop - 12] : [0, 0]); });
}
const gambarNav = (n) => {
  nav.hidden = DIAM.includes(n);
  nav.innerHTML = NAV[S.saya.peran].map(([r, i, t]) => `<a href="#${r}" ${r === n || (n === 'detail' && r === NAV[S.saya.peran][0][0]) ? 'aria-current="page"' : ''}>${ikon(i)}${L.angkaNav(r)}<span>${t}</span></a>`).join('');
};
/** Halaman utama: angka dan daftarnya diganti di tempat, jadi kolom cari dan pilihan tanggal yang lagi dibuka tidak tertutup. */
function segarkanPantau() {
  const t = document.createElement('div'); t.innerHTML = L.layarUtama();
  const bentuk = (x) => [...x.querySelectorAll('main>*')].map((e) => e.id || e.className).join(); if (bentuk(t) !== bentuk(layar)) { gambar(); return; }   // susunannya berubah, misalnya santrinya baru dipindah semua
  jagaGeser(layar, () => ['.kepala', '.pilih-tgl label span', '.pilih-tgl button:last-child', '.bukan-kini', '.halaqoh', '.kls', '#isi-pantau'].forEach((q) => { const a = $(q, layar), b = $(q, t); if (a && b && a !== document.activeElement) a.replaceWith(b); }));   // dropdown kelas yang lagi dibuka dibiarkan
  gambarNav(urai()[0]); status();
}
const keHariIni = () => Object.assign(U, { tgl: '', cariP: '', perlu: false, penuh: '' });
/** Logo fade in setelah gambarnya benar-benar siap, jadi tidak nongol tiba-tiba waktu internetnya lambat. */
function munculLogo() { const l = $('.logo', layar), siap = () => { l.getBoundingClientRect(); l.classList.add('siap'); }; l.decode().then(siap, siap); }
function gambarSapa() { if ($('.sapa')) return; if (dlg.open) dlg.close(); nav.hidden = true; layar.className = ''; layar.innerHTML = layarSapa(); animasi(); pasangAnimasi(); status(); scrollTo(0, 0); $('h1', layar).focus({ preventScroll: true }); }
async function pindah() {
  if (!S.token || S.habis) return gambar();
  const [n, id] = urai();
  if (!LAYAR[n] || !boleh[n].includes(S.saya.peran)) return pergi(NAV[S.saya.peran][0][0], true);
  if (n === 'setor') { const m = U.minta && U.minta.id === id ? U.minta : {}; U.minta = null; await bukaForm(id, '', m.keg, m.tgl); } if (n === 'ubah') await bukaForm('', id);
  if (dlg.open) dlg.close();
  const kini = location.hash; if (rute !== kini) { if (rute) U.banyak = 10; animasi(); }
  if ((diUtama() || n === 'extra') && Date.now() - S.terakhir > 15e3) setTimeout(sinkron, 0); if (!diUtama() && NAV[S.saya.peran].some(([r]) => r === n)) keHariIni();   // pindah ke menu lain: halaman utama balik ke hari ini. Dari halaman santri: tetap di tanggal tadi
  rute = kini; gambar(); scrollTo(0, 0); setTimeout(segarkan, 0);
}
addEventListener('hashchange', () => { if (!S.latihan) pindah(); });
addEventListener('popstate', (e) => {
  if (S.latihan) { history.pushState({ d: dalam }, '', rute); aksiDemo('mundur'); return; }   // tombol Kembali di HP = Kembali di demo
  dalam = (e.state && e.state.d) || 0;
});
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); maju(a.getAttribute('href').slice(1)); } });
function maju(h) { if ('#' + h === location.hash) return; if (S.latihan) { pergi(h, true); return; } dalam++; history.pushState({ d: dalam }, '', '#' + h); pindah(); }

/* ---------- status, pesan singkat, dialog ---------- */
function status() { const el = $('#status'), s = S.token && !S.habis && !lagiSapa() ? L.statusSinkron() : null; el.hidden = !s; if (s) { el.className = s[0]; el.textContent = s[1]; document.documentElement.style.setProperty('--status', el.offsetHeight + 'px'); } }   // tingginya bisa dua baris atau kena poni HP
let jamPesan; const pesan = (t) => { const el = $('#pesan'); el.textContent = t; el.classList.add('tampil'); clearTimeout(jamPesan); jamPesan = setTimeout(() => el.classList.remove('tampil'), 3200); };
const dialog = (h) => { const isi = () => { dlg.innerHTML = `<div tabindex="-1" autofocus>${h}</div>`; aturSimpan(dlg); if (!dlg.open) { if (S.latihan) dlg.show(); else dlg.showModal(); } }; if (!dlg.open) dlg.innerHTML = ''; jagaGeser(dlg, isi); };   // waktu demo tidak modal, supaya sorotannya bisa di atasnya
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
if (matchMedia('(pointer:fine)').matches) layar.addEventListener('click', (e) => { if (e.target.dataset.i === 'pantau-tgl') try { e.target.showPicker(); } catch (x) { /* browser lama: pakai papan ketik */ } });   // di laptop, pencet di mana saja membuka kalender
let jawab = null;
const tanya = (judul, isi, ya) => new Promise((ok) => { dialog(`<h2>${esc(judul)}</h2><p>${esc(isi)}</p><div class="dua"><button class="kedua" data-a="jawab" data-v="">Batal</button><button class="utama bahaya" data-a="jawab" data-v="1">${esc(ya)}</button></div>`); jawab = ok; });
dlg.addEventListener('close', () => { if (jawab && !dlg.open) { jawab(false); jawab = null; } });
/** Enter di kolom cari musyrif: tinggal satu nama berarti langsung dipilih, kalau tidak keyboardnya ditutup supaya daftarnya kelihatan. */
dlg.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.target.dataset.i !== 'cari-guru') return; e.preventDefault(); const ada = dlg.querySelectorAll('.pilih-daftar>.baris:not([hidden]) button'); if (ada.length === 1) ada[0].click(); else e.target.blur(); });

function dialogWA(s, teks, kunci, judul) {
  const sah = DEMO || S.latihan || nomorSah(s.wa), alamat = `${s.halaqoh ? 'santri' : 'musyrif'}-${s.id}`;
  dialog(`<h2>${esc(judul || `Laporan buat ortu ${s.nama}`)}</h2><pre class="surat-wa" tabindex="0">${esc(teks)}</pre><a class="utama wa" target="_blank" rel="noopener" href="${esc(linkWA(s.wa, teks))}" data-a="wa-buka" data-v="${esc(kunci || '')}">${ikon('laporan')}${sah ? 'Buka di WhatsApp' : 'Buka WhatsApp, pilih kontak'}</a>${sah ? '' : `<p class="info">Nomor WA-nya ${s.wa ? 'belum benar' : 'belum diisi'}, jadi kontaknya dipilih sendiri di WhatsApp.${S.saya.peran === 'admin' ? ` <a class="taut" href="#${esc(alamat)}">Isi nomornya</a>` : ' Kalau admin sudah mengisi, langsung masuk ke chat-nya.'}</p>`}<div class="dua"><button class="kedua" data-a="salin">Salin pesan</button><button class="kedua" data-a="tutup-dialog">Tutup</button></div>`);
}

/* ---------- Input data: absen atau setoran ---------- */
const adaSantri = (id) => santriId(id) || (dlg.close(), pesan('Santri ini sudah tidak ada di akun ini.'), null);   // baru saja dipindah atau dinonaktifkan admin
const bukaInput = (id, t, buka = '') => { if (!adaSantri(id)) return; U.input = { id, tgl: t || hariIni(), buka, lain: '' }; dialog(L.isiInput()); };
/** Santri lain di halaqoh yang sama yang belum diinput di tanggal itu. */
const belumDiisi = (s, t) => santriAktif().filter((y) => y.id !== s.id && y.musyrif === s.musyrif && !absenPada(y.id, t) && !setoranSantri(y.id).some((z) => z.tgl === t));
/** Musyrifnya yang tidak ada, jadi satu halaqoh kena semua: siapa lagi yang bisa dicatat sekalian. Yang waktu itu belum terdaftar tidak ikut. */
const sisaHalaqoh = (s, x) => (x.catatan === HALANGAN && x.hadir !== 'Tidak hadir' && s.musyrif && !bukanSekolah(x.tgl) ? belumDiisi(s, x.tgl).filter((y) => !(y.terdaftar > x.tgl)) : []);
/** Kalau halaman utama lagi disaring per kelas, lanjutnya juga di kelas itu saja. */
const berikutnya = (s, t) => belumDiisi(s, t).find((y) => !cocokKelas(s, U.kelas) || cocokKelas(y, U.kelas));
const tombolLanjut = (s, t) => { const y = berikutnya(s, t); return y ? `<button class="utama" data-a="input" data-v="${esc(y.id)}" data-t="${t}">Lanjut ke ${esc(y.nama)}${t === hariIni() ? '' : `, ${tgl(t)}`}</button>` : ''; };
async function simpanAbsen(hadir, alasan, catatan) {
  const { id, tgl: t } = U.input, s = adaSantri(id), lama = absenPada(id, t); if (!s) return;
  const x = { id: idAbsen(id, t), absen: true, tgl: t, santri: id, musyrif: S.saya.peran === 'musyrif' ? S.saya.id : (s.musyrif || S.saya.id), hadir, alasan, catatan: catatan ?? (lama && lama.hadir === hadir && lama.alasan === alasan ? lama.catatan : '') };
  await catat(x); selesaiAbsen(x);
}
function selesaiAbsen(x) {
  const s = santriId(x.santri), sisa = sisaHalaqoh(s, x).length;
  const lanjut = (sisa ? `<button class="utama" data-a="absen-semua" data-v="${esc(x.id)}">Catat juga buat ${sisa} santri lain</button><p class="kecil tengah">Semua yang belum diinput di halaqoh ini.</p>` : '') + tombolLanjut(s, x.tgl).replace('class="utama"', sisa ? 'class="kedua penuh"' : 'class="utama"');
  dialog(`<div class="sukses">${ikon('cek')}</div><h2>${esc(s.nama)}: ${esc(labelAbsen(x))}</h2><p>${x.hadir === 'Tidak hadir' ? 'Tidak hadir' : 'Hadir, tidak setor'}, ${tgl(x.tgl, 'hari')}.${x.catatan && x.alasan !== 'Lainnya' ? ` ${esc(x.catatan)}` : ''}</p>${lanjut}<button class="${lanjut ? 'kedua penuh' : 'utama'}" data-a="wa-absen" data-v="${esc(x.id)}">${ikon('laporan')}Kirim ke ortu</button><div class="dua">${x.alasan === 'Lainnya' ? `<button class="kedua" data-a="ubah-absen" data-v="${esc(x.id)}">Ubah</button>` : `<button class="kedua" data-a="catatan-absen" data-v="${esc(x.id)}">${x.catatan ? 'Ubah catatan' : 'Tambah catatan'}</button>`}<button class="kedua" data-a="tutup-dialog">Selesai</button></div>`);
}

/* ---------- Extra input ---------- */
let dariExtra = false;                                                     // formulir ujiannya dibuka dari halaman Extra input
/** Balik ke Extra input lewat riwayat browser, supaya tombol Kembali di HP tidak mampir di halaman yang sama sebanyak santri yang diuji. */
async function selesaiUji(x, ab) {
  const s = santriUji(x.santri); Object.assign(U, { extra: 'pilih', cariE: '' });
  if (dariExtra && dalam > 0) { const tiba = new Promise((ok) => { addEventListener('hashchange', () => setTimeout(ok, 0), { once: true }); }); history.back(); await tiba; } else pergi('extra', true); dariExtra = false;
  dialog(`<div class="sukses">${ikon('cek')}</div><h2>Ujian ${esc(s.nama)} tersimpan</h2><p>${KEG[x.keg]}, ${esc(bacaan(x)).toLowerCase()}, ${labelHasil(x).toLowerCase()}. Diuji oleh ${esc(namaPenguji(x))}.${ab ? ` Catatan "${esc(labelAbsen(ab))}" di hari itu dihapus karena santrinya sudah diuji.` : ''}</p><button class="utama" data-a="tutup-dialog">Uji santri lain</button>${santriId(s.id) ? `<button class="kedua penuh" data-a="wa-satu" data-v="${esc(x.id)}">${ikon('laporan')}Kirim ke ortu</button>` : '<p class="kecil tengah">Hasilnya masuk ke akun musyrif dan orang tuanya.</p>'}<button class="kedua penuh" data-a="ubah" data-v="${esc(x.id)}">Salah pencet, ubah</button>`);
}

/* ---------- mushaf di HP buat offline ---------- */
const tulisMushaf = (t) => { U.mushaf = t; const el = $('#mushaf-isi'); if (el) el.textContent = t; };
let lagiUnduh = false;
async function isiMushafHP() { if (lagiUnduh || !$('#mushaf-isi')) return; const n = await jumlahTersimpan(); if (!lagiUnduh) tulisMushaf(n >= 604 ? 'Semua 604 halaman sudah tersimpan di HP ini.' : `${n} dari 604 halaman tersimpan di HP ini. Halaman yang pernah dibuka tersimpan sendiri.`); }
/** Diam-diam simpan halaman hafalan tiap santri dan dua halaman sesudahnya, supaya besok tetap jalan tanpa sinyal. */
async function siapkanHalaman() {
  if (DEMO || S.latihan || !bisaSimpan() || !S.saya || S.saya.peran !== 'musyrif' || (navigator.connection && navigator.connection.saveData)) return;
  await simpanHalaman(santriAktif().flatMap((s) => { const h = halKe(saran(s, setoranSantri(s.id), 'Ziyadah', 'quran').dari); return [h, h + 1, h + 2].filter((x) => x < 605); }));
}

/* ---------- laporan PDF (admin) ---------- */
const bisaBagi = () => { try { return navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch (e) { return false; } };
const opsiPDF = () => { const [a, z] = U.pdf.v === 'pilih' ? [U.pdf.a, U.pdf.z] : rentangTgl(U.pdf.v); return { a, z, guru: U.pdf.guru, kelas: U.pdf.kelas }; };
const salahPDF = ({ a, z }) => (!a || !z ? 'Isi dulu tanggal mulai dan selesainya.' : a > z ? 'Tanggal mulai harus sebelum tanggal selesai.' : a > hariIni() ? 'Tanggal mulainya belum lewat.' : '');
function isiPDF() {                                                       // baris isi laporan, dihitung ulang tiap pilihan berubah
  const o = opsiPDF(), g = salahPDF(o), t = g ? null : dataLaporan(o).total, el = $('#pdf-isi');
  el.className = g ? 'salah' : 'info'; el.textContent = g || (t.santri ? `${rentang(o.a, o.z)}: ${t.setoran ? `${t.setoran} setoran dari ${t.setor} santri.` : 'belum ada setoran, jadi angkanya nol semua.'}` : 'Musyrif ini belum punya santri.');
  dlg.querySelectorAll('[data-a^=pdf-buat]').forEach((b) => { b.disabled = !!g || !t.santri; });
}
function dialogPDF() {
  const p = U.pdf, guru = L.urutGuru(S.musyrif.filter((m) => santriAktif().some((s) => s.musyrif === m.id)));
  dialog(`<h2>Laporan PDF</h2><div class="cip" role="group" aria-label="Periode">${RENTANG.map(([v, t]) => `<button data-a="pdf-rentang" data-v="${v}" aria-pressed="${p.v === v}">${t}</button>`).join('')}</div>
    ${p.v === 'pilih' ? `<div class="dua"><div><label for="pdf-a">Dari</label><input id="pdf-a" type="date" data-i="pdf-a" max="${hariIni()}" value="${p.a}"></div><div><label for="pdf-z">Sampai</label><input id="pdf-z" type="date" data-i="pdf-z" max="${hariIni()}" value="${p.z}"></div></div>` : ''}
    <div class="dua-saring">${guru.length > 1 ? `<select data-i="pdf-guru" aria-label="Musyrif"><option value="">Semua musyrif</option>${guru.map((m) => `<option value="${esc(m.id)}" ${p.guru === m.id ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select>` : ''}${L.saringKelas('pdf-kelas', p.kelas, santriAktif())}</div>
    <p id="pdf-isi" aria-live="polite"></p><button class="utama" data-a="pdf-buat" data-v="unduh">${ikon('unduh')}Unduh PDF</button>${bisaBagi() ? `<button class="kedua penuh" data-a="pdf-buat" data-v="bagi">${ikon('bagi')}Bagikan ke WA atau aplikasi lain</button>` : ''}<button class="kedua penuh" data-a="tutup-dialog">Tutup</button>`);
  isiPDF();
}

/* ---------- demo di dalam aplikasi ---------- */
pasangAlat({ ke: async (h) => { history.replaceState({ d: dalam }, '', '#' + h); await pindah(); }, bukaInput, tab: (v) => { U.data = v; gambar(); }, gambar });
const mulaiTur = async () => { hapusTampilan(); dalam++; history.pushState({ d: dalam }, '', location.hash); await jalankanDemo(); };
async function aksiDemo(v) {
  if (v === 'mulai') return mulaiTur();
  if (!(await aksiTur(v))) return;                                          // true = kembali ke sapaan atau demonya selesai
  hapusTampilan(); layar.innerHTML = ''; rute = ''; pergi(NAV[S.saya.peran][0][0], true); if (!lagiDemo()) siapkanHalaman().catch(() => {});
}

/* ---------- aksi tombol ---------- */
const A = {
  mundur, 'tutup-dialog': () => dlg.close(),
  tur(d) { return aksiDemo(d.v); }, async 'ulang-demo'() { mulaiDemo(); await mulaiTur(); },
  jawab(d) { const j = jawab; jawab = null; dlg.close(); if (j) j(!!d.v); },
  async 'demo-masuk'(d) { await cobaMasuk(d.i1, d.p); },
  intip() { const p = $('#masuk-pin'), b = p.nextElementSibling, buka = p.type === 'password'; p.type = buka ? 'text' : 'password'; b.innerHTML = ikon(buka ? 'mata' : 'matatutup'); b.setAttribute('aria-label', buka ? 'Sembunyikan PIN' : 'Lihat PIN'); },
  periode(d) { U.periode = d.v; animasi(true); gambar(); }, 'tab-data'(d) { U.data = d.v; U.cari = ''; animasi(true); gambar(); }, anak(d) { U.anak = d.v; animasi(); gambar(); }, lebih() { U.banyak += 20; gambar(); },
  juz(d) { $('#ket-juz').textContent = d.v; },
  mode(d) { U.mode = d.v; tema(); kv.set('mode', d.v).catch(() => {}); gambar(); }, 'muat-ulang'() { location.reload(); },
  async sinkron() { await cobaLagi(); pesan(S.luring ? 'Masih offline. Setoran tetap aman di HP.' : S.galat || 'Sudah sinkron.'); },
  async 'buang-antre'(d) { if (await tanya('Buang setoran ini?', 'Setoran ini belum masuk server dan akan hilang dari HP.', 'Buang')) { await buang(d.v); pesan('Setoran dibuang.'); } },
  async keluar() {
    if (S.antre.size && !(await tanya('Masih ada setoran belum terkirim', `${S.antre.size} setoran tetap disimpan di HP ini, dan baru dikirim kalau akun ini masuk lagi di sini.`, 'Tetap keluar'))) return;
    batalDemo(); await keluar(); hapusTampilan(); history.replaceState(null, '', location.pathname); dalam = 0; gambar();
  },
  async pasang() { const p = U.pwa; U.pwa = null; if (p) { p.prompt(); await p.userChoice.catch(() => {}); } gambar(); },
  wa(d) { const s = adaSantri(d.v), [n] = urai(); if (s) dialogWA(s, pesanRekap(s, n === 'laporan' ? U.periode : '7'), n === 'laporan' ? L.kunciKirim(s.id) : ''); },
  'wa-buka'(d) { if (d.v) { U.terkirim[d.v] = Date.now(); kv.set('terkirim', U.terkirim).catch(() => {}); } setTimeout(() => { dlg.close(); gambar(); }, 400); return 'biarkan'; },
  async salin() { try { await navigator.clipboard.writeText($('.surat-wa').textContent); pesan('Pesan disalin.'); } catch (e) { getSelection().selectAllChildren($('.surat-wa')); pesan('Teksnya sudah diblok, tinggal salin.'); } },
  lihat(d) {
    const x = satuSetoran(d.v); if (!x) return; const nama = urai()[0] === 'extra' ? (santriUji(x.santri) || {}).nama || x.namaSantri : '';
    dialog(`<h2>${nama ? `${esc(nama)}, ${esc(bacaan(x)).toLowerCase()}` : esc(bacaan(x))}</h2><p>${KEG[x.keg]}, ${tgl(x.tgl, 'panjang')}. ${diuji(x) ? `${labelHasil(x)}, diuji oleh ${esc(namaPenguji(x))}` : `Dicatat ${esc(x.namaMusyrif)}`}.</p><div class="nilai-ringkas">${ASPEK.map((a, i) => (x.nilai[i] ? `<span class="n${x.nilai[i]}"><b>${x.nilai[i]}</b>${a}</span>` : '')).join('')}</div>${x.catatan ? `<blockquote>${esc(x.catatan)}</blockquote>` : ''}${x.gagal ? `<p class="salah">${esc(x.gagal)}</p>` : ''}
      ${santriId(x.santri) ? `<button class="kedua penuh" data-a="wa-satu" data-v="${esc(x.id)}">${ikon('laporan')}Kirim ke ortu</button>` : ''}${bolehUbah(x) ? `<div class="dua"><button class="kedua" data-a="ubah" data-v="${esc(x.id)}">${ikon('ubah')}Ubah</button><button class="kedua bahaya" data-a="hapus" data-v="${esc(x.id)}">${ikon('hapus')}Hapus</button></div>` : '<p class="info">Hasil ini cuma bisa diubah pengujinya atau admin.</p><button class="kedua penuh" data-a="tutup-dialog">Tutup</button>'}`);
  },
  'tab-extra'(d) { Object.assign(U, { extra: d.v, cariE: '', banyak: 10 }); animasi(true); gambar(); },
  uji(d) { if (!santriUji(d.v)) { pesan('Santri ini sudah tidak ada.'); return; } U.uji = d.v; dialog(L.isiUji(d.v)); },
  'uji-keg'(d) { U.minta = { id: U.uji, keg: d.v, tgl: hariIni() }; dlg.close(); dariExtra = !S.latihan; maju('setor-' + U.uji); },
  'f-penguji'() { dialog(L.isiPenguji(pengujiF())); }, 'pilih-penguji'(d) { pilihPenguji(d.v); dlg.close(); },
  input(d) { bukaInput(d.v, d.t); }, 'input-hari'(d) { Object.assign(U.input, { tgl: d.v, lain: '' }); dialog(L.isiInput()); },
  'pantau-geser'(d) { L.geserPantau(+d.v); animasi(true); gambar(); }, 'pantau-hari'(d) { U.tgl = d.v; animasi(true); gambar(); }, halaqoh(d) { if (dlg.open) dlg.close(); U.halaqoh = d.v; if (!L.adaSantriDi(d.v, U.kelas)) U.kelas = ''; U.penuh = ''; animasi(true); gambar(); }, 'semua-santri'() { U.halaqoh = U.kelas = ''; gambar(); }, perlu() { U.perlu = true; gambar(); }, penuh(d) { U.penuh = d.v; gambar(); },
  'pilih-halaqoh'() { dialog(L.isiPilihHalaqoh()); if (matchMedia('(hover:hover) and (pointer:fine)').matches) $('[data-i=cari-guru]', dlg).focus(); },   // di HP tidak difokuskan, supaya keyboardnya tidak menutupi daftar
  'isi-ket'(d, el) { el.closest('form').elements.ket.value = d.v; },
  libur(d) { const l = S.libur.find((x) => x.id === d.v); if (l) dialog(`<h2>Ubah libur</h2>${L.formLibur(l, 'u')}<button class="kedua penuh" data-a="tutup-dialog">Tutup</button>`); },
  async 'hapus-libur'(d) { const l = S.libur.find((x) => x.id === d.v); if (l && await tanya(`Hapus ${l.ket}?`, 'Tanggalnya jadi hari sekolah lagi, dan yang belum ada catatannya ikut dihitung belum diisi.', 'Hapus')) { await aksi('hapusLibur', d.v); pesan('Libur dihapus.'); } },
  lipat(d) {
    const buka = U.input.buka === d.v ? '' : d.v; U.input.buka = buka;
    dlg.querySelectorAll('.lipat').forEach((x) => { const b = x.firstElementChild, on = b.dataset.v === buka; x.classList.toggle('buka', on); b.setAttribute('aria-expanded', on); x.lastElementChild.inert = !on; });
    if (buka) setTimeout(() => { const x = $('.lipat.buka', dlg); if (x) x.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 240);
  },
  async absen(d) { if (d.v === 'Lainnya') { U.input.lain = d.h; dialog(L.isiInput()); $('#i-lain').focus(); return; } if (TITIPAN[d.v]) await simpanAbsen(d.h, 'Lainnya', d.v); else await simpanAbsen(d.h, d.v); },
  async 'absen-semua'(d) {
    const x = satuAbsen(d.v), s = x && adaSantri(x.santri); if (!s) return;
    const baru = sisaHalaqoh(s, x).map((y) => ({ id: idAbsen(y.id, x.tgl), absen: true, tgl: x.tgl, santri: y.id, musyrif: x.musyrif, hadir: x.hadir, alasan: x.alasan, catatan: x.catatan }));
    for (const y of baru) await catat(y);
    dialog(`<div class="sukses">${ikon('cek')}</div><h2>${baru.length + 1} santri: ${esc(labelAbsen(x))}</h2><p>Hadir, tidak setor, ${tgl(x.tgl, 'hari')}.</p><button class="utama" data-a="tutup-dialog">Selesai</button>${baru.length ? `<button class="kedua penuh" data-a="batal-semua" data-v="${esc(baru.map((y) => y.id).join())}">Batalkan yang ${baru.length} tadi</button>` : ''}`);
  },
  async 'batal-semua'(d) { const id = d.v.split(',').filter((v) => satuAbsen(v)); for (const v of id) await buang(v); dlg.close(); pesan(`${id.length} catatan dibatalkan.`); },
  'input-keg'(d) { U.minta = { id: U.input.id, keg: d.v, tgl: U.input.tgl }; dlg.close(); maju('setor-' + U.input.id); },
  async 'hapus-absen'(d) { await buang(d.v); pesan('Catatan absen dihapus.'); if (d.tutup) dlg.close(); else dialog(L.isiInput()); },
  'ubah-absen'(d) { const x = satuAbsen(d.v); if (x) bukaInput(x.santri, x.tgl, x.hadir); },
  'catatan-absen'(d) { const x = satuAbsen(d.v); if (!x || !adaSantri(x.santri)) return; dialog(`<h2>${esc(labelAbsen(x))}, ${esc(santriId(x.santri).nama)}</h2><form data-f="catatan-absen"><input type="hidden" name="id" value="${esc(x.id)}"><label for="i-cat">Catatan</label><input id="i-cat" name="catatan" maxlength="200" autocomplete="off" placeholder="Dibaca orang tua" value="${esc(x.catatan || '')}"><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Simpan</button></div></form>`); $('#i-cat').focus(); },
  'lihat-absen'(d) {
    const x = satuAbsen(d.v); if (!x) return;
    dialog(`<h2>${esc(teksAbsen(x))}</h2><p>${tgl(x.tgl, 'panjang')}. Dicatat ${esc(x.namaMusyrif)}.</p>${x.gagal ? `<p class="salah">${esc(x.gagal)}</p>` : ''}<button class="kedua penuh" data-a="wa-absen" data-v="${esc(x.id)}">${ikon('laporan')}Kirim ke ortu</button><div class="dua"><button class="kedua" data-a="ubah-absen" data-v="${esc(x.id)}">${ikon('ubah')}Ubah</button><button class="kedua bahaya" data-a="hapus-absen" data-tutup="1" data-v="${esc(x.id)}">${ikon('hapus')}Hapus</button></div>`);
  },
  'wa-absen'(d) { const x = satuAbsen(d.v), s = x && adaSantri(x.santri); if (s) dialogWA(s, pesanAbsen(s, x)); },
  'wa-guru'(d) { const m = S.musyrif.find((x) => x.id === d.v); dialogWA(m, pesanHalaqoh(m, santriAktif().filter((s) => s.musyrif === m.id)), '', `Rekap halaqoh ${m.nama}`); },
  async 'simpan-mushaf'(d) {
    if (lagiUnduh) return; lagiUnduh = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    let gagal = 1; try { gagal = await simpanHalaman((d.v === 'semua' ? KURIKULUM : [30, 29, 28, 27, 26]).flatMap(halamanJuz), (a, b) => tulisMushaf(`Menyimpan ${a} dari ${b} halaman. Jangan tutup aplikasi dulu.`)); } catch (e) { console.error(e); } finally { lagiUnduh = false; }
    await isiMushafHP(); pesan(gagal ? 'Sebagian belum tersimpan. Cek internet, lalu coba lagi.' : 'Mushaf tersimpan di HP.');
  },
  'wa-satu'(d) { const x = satuSetoran(d.v), s = x && adaSantri(x.santri); if (s) dialogWA(s, pesanSetoran(s, x)); },
  ubah(d) { dlg.close(); maju('ubah-' + d.v); },
  async hapus(d) { const x = satuSetoran(d.v); dlg.close(); if (x && await tanya(diuji(x) ? 'Hapus hasil ujian ini?' : 'Hapus setoran ini?', `${bacaan(x)}, ${tgl(x.tgl, 'sedang')}. ${diuji(x) ? 'Di akun musyrif dan orang tuanya ikut terhapus.' : 'Hafalan yang dihitung dari setoran ini ikut berkurang.'}`, 'Hapus')) { await buang(d.v); pesan(diuji(x) ? 'Hasil ujian dihapus.' : 'Setoran dihapus.'); } },
  target(d) { const s = adaSantri(d.v); if (s) dialog(L.formTargetSantri(s)); },
  async 'hapus-target'(d) { const s = adaSantri(d.v); if (s && await tanya(`Hapus target khusus ${s.nama}?`, 'Setorannya tetap ada. Target sekolahnya tetap berlaku.', 'Hapus')) { await aksi('simpanTarget', d.v, { hal: 0 }); pesan('Target khusus dihapus.'); if (!adaIsian()) gambar(); } },
  'status-target'() { dialog(`<h2>Target hafalan</h2>${L.daftarStatus(L.kelompokTarget(urai()[0] === 'data' ? santriAktif() : L.santriPantau()))}<button class="kedua penuh" data-a="tutup-dialog">Tutup</button>`); },
  tabel(d) { dialog(L.formTabel(+d.v)); },
  hafalan(d) { const s = adaSantri(d.v); if (s) dialog(L.formHafalan(s)); },
  /** Semua santri di kelas ini yang masih kosong diisi tuntas sampai ayat itu. Yang sudah diisi atau diubah tidak disentuh. */
  'h-tuntas'(d, el) { el.closest('.kartu').querySelectorAll('.awal').forEach((x) => { const s = x.querySelector('select'), a = x.querySelector('input'); if (s.value !== '-1') return; s.value = suratKe(+d.v) + 1; a.hidden = false; a.value = ayatNo(+d.v); }); el.closest('form').dataset.isi = 1; pesan('Terisi. Ubah yang belum sampai situ, lalu simpan.'); },
  'input-ujian'(d) { if (!adaSantri(d.v)) return; U.minta = { id: d.v, keg: 'Ujian', tgl: hariIni() }; maju('setor-' + d.v); },
  't-cara'(d, el) { const f = el.closest('form'); f.elements.cara.value = d.v; f.querySelectorAll('[data-a=t-cara]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === d.v)); f.querySelectorAll('[data-cara]').forEach((x) => { x.hidden = x.dataset.cara !== d.v; }); hitungTarget(f); },
  't-juz'(d, el) { const f = el.closest('form'), z = akhirHafal(+d.v); f.elements.surat.value = suratKe(z); f.elements.ayat.value = ayatNo(z); hitungTarget(f); },
  't-masa'(d, el) { const f = el.closest('form'); [f.elements.mulai.value, f.elements.selesai.value] = L.masaTarget()[d.v]; hitungTarget(f); },
  pdf() {                                                                 // pilihannya ikut saringan di halaman yang lagi dibuka
    const lap = urai()[0] === 'laporan'; U.pdf.guru = lap ? U.guru : U.halaqoh; U.pdf.kelas = lap ? U.kelasL : U.kelas; if (lap && U.periode !== '1') U.pdf.v = U.periode;
    if (!santriAktif().some((s) => s.musyrif === U.pdf.guru)) U.pdf.guru = ''; if (!L.adaSantriDi(U.pdf.guru, U.pdf.kelas)) U.pdf.kelas = ''; siapkanPDF().catch(() => {}); dialogPDF(); },
  'pdf-rentang'(d) { if (d.v === 'pilih' && U.pdf.v !== 'pilih') [U.pdf.a, U.pdf.z] = rentangTgl(U.pdf.v); U.pdf.v = d.v; dialogPDF(); },
  async 'pdf-buat'(d) {
    const tb = [...dlg.querySelectorAll('[data-a=pdf-buat]')], el = $('#pdf-isi'), kata = (t, k) => { el.className = k; el.textContent = t; };
    tb.forEach((b) => { b.disabled = true; }); kata('Membuat PDF…', 'info');
    try {
      const f = await buatPDF(opsiPDF());
      if (d.v === 'bagi') { await navigator.share({ files: [f], title: 'Laporan Mutabaah Alquran' }); dlg.close(); return; }
      const url = URL.createObjectURL(f), a = document.createElement('a'); a.href = url; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 6e4);
      kata('PDF sudah diunduh. Kalau tidak langsung kebuka, cek folder Download.', 'info');
    } catch (e) {
      if (e.name === 'AbortError') isiPDF(); else if (e.name === 'NotAllowedError') kata('PDF-nya sudah siap. Pencet Bagikan sekali lagi.', 'info'); else { kata(e.kode ? e.message : 'PDF gagal dibuat. Coba lagi.', 'salah'); if (!e.kode) console.error(e); }
    } finally { tb.forEach((b) => { b.disabled = false; }); }
  },
  async 'buat-pin'() {
    dialog('<h2>Membuat PIN…</h2><p id="jalan-pin">Jangan tutup aplikasi dulu.</p>');
    const tutup = '<button class="utama" data-a="tutup-dialog">Oke</button>';
    try {
      const n = await buatPinKosong((a, b) => { const el = $('#jalan-pin'); if (el) el.textContent = `${a} dari ${b} santri. Jangan tutup aplikasi dulu.`; });
      dialog(`<div class="sukses">${ikon('cek')}</div><h2>${n ? `PIN ${n} santri sudah dibuat` : 'Semua santri sudah punya PIN'}</h2><p>PIN-nya buat orang tua. Lihat atau kirim lewat WA dari halaman santrinya.</p>${tutup}`);
    } catch (e) { dialog(`<h2>Belum selesai</h2><p class="salah">${esc(e.kode ? e.message : 'Ada yang error.')}</p><p>Yang sudah dibuat tetap aman. Pencet tombolnya lagi buat lanjut.</p>${tutup}`); if (!e.kode) console.error(e); }
  },
  async 'lihat-pin'() { const k = $('#akses'); await tampilPin(k, 'akses'); },
  async 'reset-pin'() { const k = $('#akses'); if (await tanya('Ganti PIN?', 'PIN lama langsung tidak berlaku, dan HP yang lagi masuk dengan akun ini harus masuk ulang.', 'Ganti PIN')) await tampilPin(k, 'resetPin'); },
  'wa-pin'(d) {
    if (d.v === 'guru') { const m = S.musyrif.find((x) => x.id === d.id); dialogWA(m, pesanAksesGuru(m, d.pin), '', `Akses buat ${m.nama}`); return; }
    const s = santriId($('#akses').dataset.id); dialogWA(s, pesanAkses(s, d.pin), '', `Akses buat ortu ${s.nama}`);
  },
  'm-lompat'() { tutupPop(); dialog(lompatIsi()); }, 'f-manual'() { tutupPop(); dialog(manualIsi()); }, 'f-keg-ganti'() { dialog(gantiKegIsi()); }, 'f-juz'() { dialog(juzIsi()); }, 'f-tanggal'() { dialog(tanggalIsi()); },
  async 'f-simpan'(d) {
    if (!F || !(santriUji(F.santri) || adaSantri(F.santri))) return;
    const x = await simpanForm(d.v); if (x === TANPA_PENGUJI) { dialog(L.isiPenguji('', `${x} Habis itu simpan lagi.`)); return; } if (typeof x === 'string') { pesan(x); return; }
    const ab = santriId(x.santri) && absenPada(x.santri, x.tgl); if (ab) await buang(ab.id);          // santrinya setor, jadi catatan absen hari itu tidak berlaku lagi
    const pecah = x.bagi > 1; if (x.edit) { pesan(pecah ? `Perubahan disimpan, ditulis per juz jadi ${x.bagi} baris.` : 'Perubahan disimpan.'); mundur(); return; }
    if (lewatExtra(x.keg)) { await selesaiUji(x, ab); return; }
    const s = santriId(x.santri), lanjut = tombolLanjut(s, x.tgl);
    pergi('detail-' + s.id, true);
    dialog(`<div class="sukses">${ikon('cek')}</div><h2>${x.keg === 'Ujian' ? 'Ujian' : 'Setoran'} ${esc(s.nama)} tersimpan</h2><p>${esc(bacaan(x))}, ${labelHasil(x).toLowerCase()}.${pecah ? ` Di riwayat ditulis per juz, jadi ${x.bagi} baris.` : ''}${ab ? ` Catatan "${esc(labelAbsen(ab))}" di hari itu dihapus karena santrinya setor.` : ''}</p>${lanjut}<button class="${lanjut ? 'kedua penuh' : 'utama'}" data-a="${pecah ? 'wa' : 'wa-satu'}" data-v="${esc(pecah ? s.id : x.id)}">${ikon('laporan')}Kirim ke ortu</button>${pecah ? '<button class="kedua" data-a="tutup-dialog">Selesai</button>' : `<div class="dua"><button class="kedua" data-a="ubah" data-v="${esc(x.id)}">Salah pencet, ubah</button><button class="kedua" data-a="tutup-dialog">Selesai</button></div>`}`);
  }
};
async function tampilPin(k, fn) {
  const { jenis, id } = k.dataset; k.innerHTML = '<h2>Akses masuk</h2><p class="kecil">Mengambil PIN…</p>';
  try {
    const r = await aksi(fn, jenis, id), brs = (t, p, v) => `<div class="pin"><span>${t}<b>${esc(p)}</b></span>${v ? `<button class="kedua" data-a="wa-pin" data-v="${v}" data-id="${esc(id)}" data-pin="${esc(p)}">Kirim WA</button>` : ''}</div>`;
    k.innerHTML = `<h2>Akses masuk</h2>${jenis === 'santri' ? brs('PIN orang tua', r.pinOrtu, 'ortu') : brs('PIN', r.pin, 'guru')}<button class="kedua penuh" data-a="reset-pin">Ganti PIN</button>`;
  } catch (e) { k.innerHTML = `<h2>Akses masuk</h2><p class="salah">${esc(e.message)}</p><button class="kedua penuh" data-a="lihat-pin">Coba lagi</button>`; }
}
const lagiJalan = new Set();                                               // tombol yang aksinya belum selesai: pencetan kedua diabaikan
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const n = el.dataset.a; if (aksiForm[n]) { aksiForm[n](el.dataset, gambar); if (n === 'f-keg') dlg.close(); return; }
  const kunci = `${n}|${el.dataset.v || ''}`; if (!A[n] || lagiJalan.has(kunci)) return;
  lagiJalan.add(kunci); const f = el.closest('form');
  try { await A[n](el.dataset, el); } catch (err) { pesan(err.kode ? err.message : 'Ada yang error. Coba lagi.'); if (!err.kode) console.error(err); } finally { lagiJalan.delete(kunci); if (f && f.isConnected) nyala(f); }
});
document.addEventListener('keydown', (e) => { if (!$('.rak') || dlg.open || e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowLeft') geserHal(1); if (e.key === 'ArrowRight') geserHal(-1); });

/* ---------- isian ---------- */
/** Isian target di form jadi { hal, sampai, mulai, selesai }. Salah isi: tulisannya di `galat`. */
function bacaTarget(f) {
  const e = f.elements, x = { hal: 0, sampai: 0, mulai: e.mulai.value, selesai: e.selesai.value };
  if (e.cara.value === 'surat') {
    if (e.surat.value === '') return e.ayat.value ? { ...x, galat: 'Pilih dulu suratnya.' } : x;
    const [nama, , maks] = Q.surat[+e.surat.value], n = +e.ayat.value; if (!Number.isInteger(n) || n < 1 || n > maks) return { ...x, galat: `${nama} punya ${maks} ayat. Isi ayatnya 1 sampai ${maks}.` };
    return { ...x, sampai: idAyat(+e.surat.value, n) };
  }
  const t = e.hal.value.trim(), n = Math.round(Number(t.replace(',', '.')) * 2) / 2; if (t && !(n >= .5 && n <= 604)) return { ...x, galat: 'Jumlah halamannya diisi angka, paling sedikit setengah halaman.' };
  return { ...x, hal: t ? n : 0 };
}
const santriForm = (f) => santriId(f.elements.id.value);
/** Isian surat dan ayat: -1 belum diisi, 0 pilihan "tidak ada", selain itu nomor ayat. Ayatnya di luar surat itu: null. */
function bacaSurat(akar) { const s = +akar.querySelector('[name=hs]').value, a = akar.querySelector('[name=ha]'), n = +a.value; return s < 1 ? s : Number.isInteger(n) && n >= 1 && n <= Q.surat[s - 1][2] ? idAyat(s - 1, n) : null; }
const salahAyat = (akar) => { const [nama, , n] = Q.surat[+akar.querySelector('[name=hs]').value - 1]; return `${nama} punya ${n} ayat. Isi ayatnya 1 sampai ${n}.`; };
const isiTabel = (f) => ({ n: +f.dataset.n, sampai: bacaSurat(f), dari: +f.elements.dari.value, ke: +f.elements.ke.value });
const hitungTabel = (f) => { f.dataset.isi = 1; f.querySelectorAll('.salah').forEach((x) => { x.hidden = true; }); if (f.dataset.f !== 'tabel') return; const x = isiTabel(f), k = x.sampai === null ? { galat: salahAyat(f) } : L.kenaTabel(x); $('.kena', f).textContent = k.galat || k.teks; };
/** Juz dan masa yang lagi terisi ikut menyala, dari mana pun diisinya. */
const tandaiTarget = (f, t) => {
  const m = L.masaTarget();
  f.querySelectorAll('[data-a=t-juz]').forEach((b) => b.setAttribute('aria-pressed', t.sampai === akhirHafal(+b.dataset.v))); f.querySelectorAll('[data-a=t-masa]').forEach((b) => b.setAttribute('aria-pressed', m[b.dataset.v].join() === [t.mulai, t.selesai].join()));
};
const hitungTarget = (f) => { f.dataset.isi = 1; const t = bacaTarget(f); tandaiTarget(f, t); $('.kena', f).textContent = t.galat || L.kenaTarget(t, santriForm(f)); f.querySelectorAll('.salah').forEach((x) => { x.hidden = true; }); };
/* Tombol Simpan baru menyala kalau ada isian yang beda dari yang tersimpan. Dikembalikan ke isi semula: mati lagi. */
const MENYIMPAN = ['santri', 'musyrif', 'libur', 'hitung', 'target', 'hafalan', 'tabel', 'porsi', 'absen', 'catatan-absen'];   // Masuk dan Pakai tidak menyimpan data, jadi selalu bisa dipencet
/** Isian ini beda dari waktu formnya digambar? Isian tersembunyi menitipkan isi awalnya di data-lama. */
const beda = (x) => {
  if (x.type === 'checkbox') return x.checked !== x.defaultChecked;
  if (x.type === 'hidden') return x.dataset.lama !== undefined && x.value !== x.dataset.lama;
  if (x.tagName === 'SELECT') { const o = x.options[x.selectedIndex]; return !!o && !o.defaultSelected && (x.selectedIndex > 0 || !!x.querySelector('[selected]')); }
  return x.defaultValue !== undefined && x.value.trim() !== x.defaultValue.trim();
};
/** Target khusus dibandingkan artinya: mengganti tanggal atau pindah cara mengisi saja belum jadi target. */
const bedaTarget = (f) => {
  const t = bacaTarget(f), s = santriForm(f)?.target || {}; if (t.galat || [...f.querySelectorAll('[name=juz]')].some(beda)) return true;
  if (!t.hal && !t.sampai) return !!(s.hal || s.sampai) && !beda(f.elements.cara);
  return ['hal', 'sampai', 'mulai', 'selesai'].some((k) => t[k] !== s[k]);
};
const nyala = (f) => { if (MENYIMPAN.includes(f.dataset.f) && !f.dataset.sibuk) f.querySelector('button.utama').disabled = !([...f.elements].some(beda) && (f.dataset.f !== 'target' || bedaTarget(f))); };
const aturSimpan = (akar) => akar.querySelectorAll('form[data-f]').forEach(nyala);
const kosongkan = (i) => { const el = $(`[data-i=${i}]`, dlg); if (el) el.value = ''; };
const I = {
  't-isi'(el) { hitungTarget(el.form); }, 't-surat'(el) { el.form.elements.ayat.value = el.value === '' ? '' : Q.surat[+el.value][2]; hitungTarget(el.form); },
  'h-surat'(el) { const a = el.parentElement.querySelector('[name=ha]'), n = +el.value; a.hidden = n < 1; a.value = n < 1 ? '' : Q.surat[n - 1][2]; hitungTabel(el.form); }, 'h-ayat'(el) { hitungTabel(el.form); },
  ...isianForm,
  'wa-ortu'(el) { const t = L.teksSenomor(el.value, el.form.elements.id.value), p = $('#senomor'); p.innerHTML = t; p.hidden = !t; },
  cari(el) { U.cari = el.value; const t = document.createElement('div'); t.innerHTML = L.layarData(); $('#hasil-cari').innerHTML = t.querySelector('#hasil-cari').innerHTML; },
  guru(el) { U.guru = el.value; if (!L.adaSantriDi(U.guru, U.kelasL)) U.kelasL = ''; gambar(); }, 'kelas-lap'(el) { U.kelasL = el.value; if (!L.adaSantriDi(U.guru, U.kelasL)) U.guru = ''; gambar(); }, 'kelas-data'(el) { U.kelasD = el.value; gambar(); },
  'kelas-pantau'(el) { U.kelas = el.value; if (!L.adaSantriDi(U.halaqoh, U.kelas)) U.halaqoh = ''; U.penuh = ''; animasi(true); pasangAnimasi(); segarkanPantau(); },
  'cari-extra'(el) { U.cariE = el.value; U.banyak = 10; $('#hasil-extra').innerHTML = L.isiExtra(); }, 'kelas-extra'(el) { U.kelasE = el.value; U.banyak = 10; gambar(); },
  'cari-pantau'(el) { U.cariP = el.value; segarkanPantau(); },
  'cari-guru'(el) { const q = el.value.trim().toLowerCase(); let n = 0; dlg.querySelectorAll('.pilih-daftar>.baris').forEach((b) => { const ada = b.dataset.cari.includes(q); b.hidden = !ada; n += ada; }); $('#guru-kosong').hidden = n > 0; },
  'pantau-tgl'(el, e) { if (e.type !== 'change') return; const k = hariIni(); if (!el.value) el.value = k; U.tgl = el.value < k ? el.value : ''; animasi(true); pasangAnimasi(); segarkanPantau(); },
  'libur-tgl'(el) { const f = el.closest('form').elements; f.selesai.min = f.mulai.value; $('.kena', el.closest('form')).textContent = L.kenaLibur(f.mulai.value, f.selesai.value); },
  'pdf-guru'(el) { U.pdf.guru = el.value; if (!L.adaSantriDi(U.pdf.guru, U.pdf.kelas)) { U.pdf.kelas = ''; kosongkan('pdf-kelas'); } isiPDF(); }, 'pdf-kelas'(el) { U.pdf.kelas = el.value; if (!L.adaSantriDi(U.pdf.guru, U.pdf.kelas)) { U.pdf.guru = ''; kosongkan('pdf-guru'); } isiPDF(); }, 'pdf-a'(el) { U.pdf.a = el.value; isiPDF(); }, 'pdf-z'(el) { U.pdf.z = el.value; isiPDF(); },
  'input-tgl'(el, e) { if (e.type !== 'change' || !el.value) return; U.input.tgl = el.value > hariIni() ? hariIni() : el.value; dialog(L.isiInput()); },
  luring(el) { simulasi.luring = el.checked; if (el.checked) { S.luring = true; status(); } else sinkron(); },
  'l-surat'(el) { if (el.value) { dlg.close(); pindahHal(halAwal(Q.awal[+el.value])); } }, 'l-juz'(el) { if (el.value) { dlg.close(); pindahHal(halAwal(Q.juz[+el.value])); } },
  'l-hal'(el, e) { if (e.type === 'change' && el.value) { dlg.close(); pindahHal(+el.value); } }
};
const halAwal = (id) => { let h = Q.hal.findIndex((x) => x > id); return h < 0 ? 604 : h; };
['input', 'change'].forEach((t) => document.addEventListener(t, (e) => { const f = e.target.dataset && I[e.target.dataset.i]; if (f && !(t === 'input' && e.target.tagName === 'SELECT') && !(t === 'change' && e.target.type === 'search')) f(e.target, e); if (e.target.form && e.target.form.isConnected) nyala(e.target.form); }));   // kolom cari cukup 'input': 'change' datang pas hasilnya dipencet, daftarnya ditukar, dan ketukannya hilang

async function cobaMasuk(id, pin) {
  const tb = $('.lembar-masuk .utama'), salah = $('.lembar-masuk .salah'); tb.disabled = true; tb.textContent = 'Sebentar…'; salah.hidden = true;
  const sambung = S.habis && S.saya && S.saya.id.toUpperCase() === id.toUpperCase();   // sesi habis lalu masuk lagi, bukan login baru
  lagiMasuk = true;
  try { await masuk(id, pin); lagiMasuk = false; if (!sambung) mulaiDemo(); hapusTampilan(); layar.innerHTML = ''; await pindah(); setTimeout(() => siapkanHalaman().catch(() => {}), 5000); }
  catch (e) { lagiMasuk = false; tb.disabled = false; tb.textContent = 'Masuk'; salah.textContent = e.kode ? e.message : 'Gagal masuk. Coba lagi.'; salah.hidden = false; $('#masuk-pin').focus({ preventScroll: true }); if (!e.kode) console.error(e); }
}
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), jenis = f.dataset.f, salah = f.querySelector('.salah[hidden], .salah'), tb = f.querySelector('button.utama');
  if (jenis === 'masuk') return cobaMasuk(d.id.trim(), d.pin.trim());
  if (jenis === 'bacaan') { const g = pakaiManual(d); if (g) { salah.hidden = false; salah.textContent = g; } else dlg.close(); return; }
  if (jenis === 'juz') { const j = [...f.querySelectorAll('[name=juz]:checked')].map((x) => +x.value), a = +f.dataset.min, z = +f.dataset.maks; if (j.length < a || j.length > z) { salah.hidden = false; salah.textContent = `Pilih ${a === z ? `pas ${a}` : `${a} sampai ${z}`} juz. Sekarang ${j.length ? j.length : 'belum ada'} yang dipilih.`; } else { juzDipilih(j); dlg.close(); } return; }
  if (jenis === 'absen') { await simpanAbsen(f.dataset.h, 'Lainnya', d.catatan.trim()); return; }
  if (jenis === 'catatan-absen') { const x = { ...satuAbsen(d.id), absen: true, catatan: d.catatan.trim() }; await catat(x); selesaiAbsen(x); return; }
  if (jenis === 'tanggal') { pakaiTanggal(d.tgl); dlg.close(); return; }
  const teks = tb.textContent; f.dataset.sibuk = 1; tb.disabled = true; tb.textContent = 'Menyimpan…';
  const juzAwal = [...f.querySelectorAll('[name=juz]:checked')].map((x) => +x.value), aktif = f.elements.aktif ? f.elements.aktif.checked : true;
  try {
    const gagal = (g) => { salah.textContent = g; salah.hidden = false; salah.scrollIntoView({ block: 'nearest' }); };
    if (jenis === 'target') {
      const t = bacaTarget(f), isi = t.hal || t.sampai, g = t.galat || (isi && (!t.mulai || !t.selesai) ? 'Isi tanggal mulai dan selesainya dulu.' : isi && t.selesai < t.mulai ? 'Tanggal selesai tidak boleh sebelum tanggal mulai.' : ''); if (g) return gagal(g);
      const lama = santriForm(f).target, ada = lama.hal || lama.sampai; await aksi('simpanTarget', d.id, f.querySelector('[name=juz]') ? { ...t, juzAwal } : t); dlg.close(); pesan(isi ? 'Target khusus disimpan.' : ada ? 'Target khusus dihapus.' : 'Tersimpan.'); if (!adaIsian()) gambar(); return;
    }
    if (jenis === 'tabel') { const x = isiTabel(f), g = x.sampai === null ? salahAyat(f) : L.kenaTabel(x).galat; if (g) return gagal(g); await aksi('simpanTabel', x); dlg.close(); pesan(`Target semester ${x.n} disimpan.`); gambar(); return; }
    if (jenis === 'porsi') { const x = { min: +d.min, maks: +d.maks, tambah: +d.tambah }; if (x.min > x.maks) return gagal('Yang paling sedikit tidak boleh lebih besar dari yang paling banyak.'); await aksi('simpanPorsi', x); pesan('Porsi disimpan.'); f.reset(); gambar(); return; }
    if (jenis === 'hafalan') {                                               // yang dikirim cuma yang berubah. Juz di luar urutan tetap, juz yang diwakili pilihan lamanya ikut diganti
      const baris = [...f.querySelectorAll('.awal')], keliru = baris.find((x) => bacaSurat(x) === null); if (keliru) { keliru.closest('details')?.setAttribute('open', ''); keliru.querySelector('[name=ha]').focus(); return gagal(salahAyat(keliru)); }
      const kirim = baris.filter((x) => bacaSurat(x) !== +x.dataset.lama && santriId(x.dataset.id)).map((x) => ({ id: x.dataset.id, sampai: bacaSurat(x), juzAwal: juzLain(santriId(x.dataset.id)) }));
      for (let i = 0; i < kirim.length; i += 50) await aksi('simpanHafalan', kirim.slice(i, i + 50));
      if (dlg.open) { dlg.close(); pesan('Hafalan awal disimpan.'); if (!adaIsian()) gambar(); } else { pesan(kirim.length ? `Hafalan awal ${kirim.length} santri disimpan.` : 'Tidak ada yang berubah.'); mundur(); }
      return;
    }
    if (jenis === 'libur') { f.dataset.id = f.dataset.id || uid(); await aksi('simpanLibur', { id: f.dataset.id, ket: d.ket, mulai: d.mulai, selesai: d.selesai || d.mulai }); if (dlg.open) dlg.close(); else { f.reset(); f.dataset.id = ''; } pesan('Libur disimpan.'); gambar(); return; }   // ID dipakai lagi kalau dikirim ulang, jadi tidak dobel
    if (jenis === 'hitung') { await aksi('simpanHitung', d.tgl); f.reset(); pesan('Tersimpan.'); gambar(); return; }
    const hafal = jenis === 'santri' && f.elements.hs ? bacaSurat(f) : undefined; if (hafal === null) return gagal(salahAyat(f));
    const hafalan = !!f.dataset.baru || S.server < 8 || ['hs', 'ha', 'juz'].some((n) => [...f.querySelectorAll(`[name=${n}]`)].some(beda)) ? { juzAwal, hafal } : {};   // tidak diubah: tidak dikirim, supaya yang baru saja diisi musyrifnya tidak ketimpa
    const r = jenis === 'santri' ? await aksi('simpanSantri', { ...d, ...hafalan, aktif }, !!f.dataset.baru) : await aksi('simpanMusyrif', { ...d, aktif }, !!f.dataset.baru);
    if (jenis === 'musyrif' && f.dataset.baru) {                             // langsung siap dibagikan, tidak perlu buka halaman lain
      const m = S.musyrif.find((x) => x.id === r.id), { pin } = await aksi('akses', 'musyrif', r.id); f.reset(); gambar();
      dialog(`<div class="sukses">${ikon('cek')}</div><h2>${esc(m.nama)} sudah bisa masuk</h2><div class="dua"><div class="pin"><span>Kode<b>${esc(m.id)}</b></span></div><div class="pin"><span>PIN<b>${esc(pin)}</b></span></div></div><button class="utama" data-a="wa-pin" data-v="guru" data-id="${esc(m.id)}" data-pin="${esc(pin)}">${ikon('laporan')}Kirim aksesnya lewat WA</button><button class="kedua penuh" data-a="tutup-dialog">Selesai</button>`);
      return;
    }
    pesan('Tersimpan.'); if (f.dataset.baru) pergi(`${jenis}-${r.id}`, true); else mundur();
  } catch (err) { if (salah) { salah.hidden = false; salah.textContent = err.kode ? err.message : 'Gagal menyimpan.'; } if (!err.kode) console.error(err); }
  finally { delete f.dataset.sibuk; tb.textContent = teks; nyala(f); }
});

/* ---------- mulai ---------- */
const malam = matchMedia('(prefers-color-scheme:dark)');
/** Ikut HP, Terang, atau Gelap. Disalin ke localStorage supaya index.html sudah tahu warnanya sebelum aplikasi selesai dimuat. */
const tema = () => {
  const el = document.documentElement; if (U.mode === 'auto') delete el.dataset.mode; else el.dataset.mode = U.mode;
  $('meta[name=theme-color]').content = (U.mode === 'auto' ? malam.matches : U.mode === 'dark') ? '#062a66' : '#0049b2';
  try { localStorage.setItem('mode', U.mode); } catch (e) { /* diblokir: cuma warna awalnya yang ikut HP */ }
};
malam.addEventListener?.('change', tema);
const hapusTampilan = () => Object.assign(U, { tgl: '', halaqoh: '', kelas: '', kelasL: '', kelasD: '', cariP: '', perlu: false, penuh: '', cari: '', data: 'santri', input: null, guru: '', anak: '', banyak: 10, extra: 'pilih', cariE: '', kelasE: '', periode: '7', pdf: { v: '30', guru: '', kelas: '' } });
const adaIsian = () => [...layar.querySelectorAll('form input:not([type=hidden])')].some((x) => x.value !== x.defaultValue || x === document.activeElement) || !!$('form[data-isi]', layar);   // data-isi: isian target yang dipilih lewat tombol
saatBerubah(() => { const [n] = urai(), fokus = document.activeElement, i = fokus && fokus.dataset ? fokus.dataset.i : ''; if (diUtama() && S.token && !S.habis && !lagiMasuk && ['cari-pantau', 'pantau-tgl', 'kelas-pantau'].includes(i)) { segarkanPantau(); return; } if (S.habis && DIAM.includes(n)) { pesan('Sesi habis. Isianmu tersimpan, masuk lagi ya.'); } if ((DIAM.includes(n) && !S.habis) || document.activeElement?.id === 'cari' || (S.token && !S.habis && adaIsian())) status(); else gambar(); });
addEventListener('resize', status); addEventListener('online', () => sinkron()); addEventListener('offline', () => { if (S.latihan) return; S.luring = true; status(); });
let ditinggal = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { ditinggal = Date.now(); return; }
  if (U.tgl && Date.now() - ditinggal > 5 * 6e4 && !dlg.open && !S.latihan) { keHariIni(); if (diUtama() && S.token && !S.habis) gambar(); }   // dibuka lagi setelah lama: jangan sampai input ke tanggal yang tadi dilihat
  sinkron();
});
setInterval(() => { if (!document.hidden && (S.antre.size || S.galat || S.luring || S.jamSalah || Date.now() - S.terakhir > 5 * 6e4)) sinkron(); }, 45000);
setInterval(() => { if (!document.hidden && !S.latihan && S.token && !S.habis && !S.luring && !S.galat && diUtama() && Date.now() - S.terakhir > 57e3) sinkron(); }, 4000);   // halaman utama yang lagi dibuka: data baru tiap 1 menit
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); U.pwa = e; if (urai()[0] === 'akun') gambar(); });

/* ---------- versi baru: muat ulang sendiri, asal tidak lagi mengisi sesuatu ---------- */
let adaBaru = false;
const lagiSibuk = () => lagiMasuk || lagiDemo() || DIAM.includes(urai()[0]) || dlg.open || adaIsian() || document.activeElement?.id === 'cari';
const segarkan = () => { if (adaBaru && !lagiSibuk()) { adaBaru = false; location.reload(); return true; } return false; };
function pasangPembaruan() {
  const sw = navigator.serviceWorker; let pernah = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (!pernah) { pernah = true; return; } adaBaru = true; segarkan(); });
  dlg.addEventListener('close', () => setTimeout(segarkan, 400));
  sw.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    let cek = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden || segarkan() || Date.now() - cek < 6e4) return; cek = Date.now(); r.update().catch(() => {}); });
  }).catch(() => {});
}

(async () => {
  try {
    const meta = muatMeta(), [, m, t] = await Promise.all([meta, kv.get('mode').catch(() => ''), kv.get('terkirim').catch(() => null), meta.then(mulai)]);   // setoran tersimpan diperiksa urutan ayatnya, jadi peta mushafnya harus ada dulu
    U.mode = m || 'auto'; tema(); const kini = hariIni(); U.terkirim = Object.fromEntries(Object.entries(t || {}).filter(([k]) => k.endsWith(kini)));
  } catch (e) { console.error(e); layar.innerHTML = '<main><p class="kosong">Aplikasi gagal dimuat. Cek internet, lalu buka ulang.</p></main>'; return; }
  if (S.token) await lanjutkanDemo();
  if (lagiDemo() && !lagiSapa()) await jalankanDemo(); else await pindah();
  sinkron(); setTimeout(() => siapkanHalaman().catch(() => {}), 6000);
  if (!DEMO && 'serviceWorker' in navigator) pasangPembaruan();
})();
