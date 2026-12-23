// Layar simak: mushaf di atas, penilaian di bawah. Santri baca, musyrif ketuk ayat terakhir, kasih nilai, pencet Lanjut atau Ulangi. Selesai.
import { $, esc, ikon, uid, hariIni, tgl, lalu, geser } from './util.js';
import { S, kv, santriId, setoranSantri, catat, satuSetoran } from './store.js';
import { Q, muatAyat, suratKe, ayatNo, idAyat, halKe, juzKe, akhirHal, akhirSurat, rentang, bacaanH } from './quran.js';
import { saran, ASPEK } from './progres.js';
import { KEG } from './wa.js';

export let F = null;                                                       // setoran yang lagi diisi
const T = { hal: 1, panel: false, awal: false, catatan: false };             // keadaan layar: halaman mushaf, panel nilai kebuka, lagi ganti ayat awal, kolom catatan kebuka
const CEPAT = ['Mad kurang panjang', 'Ghunnah kurang jelas', 'Makhraj perlu dilatih', 'Perlu murojaah dulu', 'Alhamdulillah lancar'];
const HURUF = ['A', 'B', 'C', 'D'];
const BISA_IQRO = ['Tahsin', 'Ujian'];
const kunciDraf = () => 'draf:' + S.saya.id;
const simpanDraf = () => { if (F && !F.edit) kv.set(kunciDraf(), F).catch(() => {}); };
export const hapusDraf = () => { F = null; kv.del(kunciDraf()).catch(() => {}); };

export async function bukaForm(nis, idEdit) {
  Object.assign(T, { awal: false, catatan: false });
  if (idEdit) {
    if (!(F && F.id === idEdit)) { const x = satuSetoran(idEdit); F = x ? { ...x, nilai: [...x.nilai], edit: true, asal: null } : null; }
    T.panel = true;
  } else if (!(F && !F.edit && F.santri === nis)) {
    const d = await kv.get(kunciDraf()).catch(() => null), s = santriId(nis);
    if (d && d.santri === nis && d.kapan > Date.now() - 6 * 36e5) { F = d; T.panel = d.nilai.some(Boolean); }
    else if (!s) F = null;
    else {
      const tahsin = s.halaqoh === 'Tahsin', akhir = setoranSantri(nis).filter((x) => x.keg !== 'Murojaah').sort((a, b) => (a.tgl < b.tgl ? 1 : -1))[0];
      F = { id: uid(), kapan: Date.now(), santri: nis, musyrif: S.saya.peran === 'musyrif' ? S.saya.id : (s.musyrif || S.saya.id), tgl: hariIni(), keg: tahsin ? 'Tahsin' : 'Ziyadah', materi: tahsin && (!akhir || akhir.materi === 'iqro') ? 'iqro' : 'quran', nilai: ['', '', '', '', ''], hasil: '', catatan: '' };
      isiSaran(); T.panel = false;
    }
  }
  if (F && F.materi === 'quran') T.hal = halKe(F.dari);
}
function isiSaran() {
  const s = santriId(F.santri), r = saran(s, setoranSantri(F.santri).filter((x) => x.id !== F.id), F.keg, F.materi);
  Object.assign(F, { dari: r.dari, sampai: r.sampai, jilid: r.jilid || 1, asal: r.dariSetoran });
  if (F.materi === 'quran') T.hal = halKe(F.dari);
}

/* ---------- kerangka layar ---------- */
export function layarForm() {
  if (!F) return `<div class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><h1>Setoran</h1></div><main><p class="kosong">Data tidak ditemukan.</p></main>`;
  const s = santriId(F.santri) || { nama: F.santri }, q = F.materi === 'quran';
  return `<div class="simak"><header><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button>${q ? `<button class="lompat" data-a="m-lompat"><b>${esc(s.nama)}</b><small id="m-sub"></small></button><button class="bulat" data-a="m-ukuran" aria-label="Ubah ukuran tulisan">A±</button>` : `<div class="lompat"><b>${esc(s.nama)}</b><small>${F.edit ? 'Ubah setoran' : 'Setoran baru'}</small></div><span class="bulat kosongan"></span>`}</header>
    <div class="simak-bar"><div class="cip" role="group" aria-label="Kegiatan">${Object.keys(KEG).map((k) => `<button type="button" data-a="f-keg" data-v="${esc(k)}" aria-pressed="${F.keg === k}">${KEG[k]}</button>`).join('')}</div>${BISA_IQRO.includes(F.keg) ? `<div class="seg">${[['iqro', "Iqro'"], ['quran', "Al-Qur'an"]].map(([v, t]) => `<button type="button" data-a="f-materi" data-v="${v}" aria-pressed="${F.materi === v}">${t}</button>`).join('')}</div>` : ''}</div>
    ${q ? '<div class="lembar" id="m-isi" lang="ar" dir="rtl"></div>' : '<div class="iqro" id="f-iqro"></div>'}
    <section class="panel" id="panel" aria-label="Penilaian"></section></div>`;
}
/** Dipanggil setelah layarForm masuk ke halaman. */
export function siapkanForm() { if (!F) return; if (F.materi === 'quran') gambarLembar(); else gambarIqro(); gambarPanel(); }

/* ---------- panel bawah ---------- */
const ringkasAkhir = () => { const x = F.asal; return x ? `<p class="lalu"><b>${x.hasil === 'Ulangi' ? 'Diulang' : 'Terakhir'} ${lalu(x.tgl)}:</b> ${bacaanH(x)} <span>${x.nilai.map((n) => n || '-').join(' ')}</span>${x.catatan ? `<br>${esc(x.catatan)}` : ''}</p>` : ''; };
const panah = (v) => `<button type="button" class="bulat" data-a="m-hal" data-v="${v}" aria-label="Halaman ${v > 0 ? 'berikutnya' : 'sebelumnya'}">${ikon(v > 0 ? 'kiri' : 'kanan')}</button>`;
export function gambarPanel() {
  const el = $('#panel'); if (!el) return;
  const y = el.scrollTop, q = F.materi === 'quran', buka = !q || (T.panel && F.sampai);
  el.classList.toggle('buka', !!buka);
  el.innerHTML = buka ? panelNilai(q) : panelBaca();
  el.scrollTop = y;
}
function panelBaca() {
  const ada = !!F.sampai;
  return `${T.awal ? '' : ringkasAkhir()}
    <div class="m-nav">${panah(1)}<button type="button" class="${ada && !T.awal ? 'judul-baca' : 'judul-baca polos'}" data-a="f-manual"><b>${T.awal ? 'Ketuk ayat awalnya' : ada ? esc(rentang(F.dari, F.sampai)) : `Mulai ${esc(rentang(F.dari, F.dari))}`}</b><small>${T.awal ? 'di mushaf' : ada ? 'Bisa langsung dinilai, atau ketuk ayat lain' : 'Ketuk ayat terakhir yang dibaca santri'}</small></button>${panah(-1)}</div>
    ${ada && !T.awal ? '<button type="button" class="utama" data-a="f-panel" data-v="1">Kasih nilai</button>' : ''}
    <div class="cip kecil-cip">${T.awal ? '<button type="button" data-a="f-awal">Batal ganti</button>' : `${ada ? '' : '<button type="button" data-a="m-cepat" data-v="hal">Akhir halaman</button><button type="button" data-a="m-cepat" data-v="surat">Akhir surat</button>'}<button type="button" data-a="f-awal">Ganti awal</button>`}</div>`;
}
function panelNilai(q) {
  const rata = F.nilai.every((n) => n && n === F.nilai[0]) ? F.nilai[0] : '';
  const sel = (nama, k, kini) => `<div class="aspek ${k === 'x' ? 'semua' : ''}"><span>${nama}</span><div role="group" aria-label="${nama}">${HURUF.map((n) => `<button type="button" class="n${n}" data-a="f-nilai" data-k="${k}" data-v="${n}" aria-pressed="${kini === n}" aria-label="${nama} ${n}">${n}</button>`).join('')}</div></div>`;
  return `${q ? `<div class="baris-judul"><button type="button" class="judul-baca" data-a="f-manual"><b>${esc(rentang(F.dari, F.sampai))}</b><small>${F.sampai - F.dari + 1} ayat, ketuk ayat lain buat geser</small></button><button type="button" class="bulat" data-a="f-panel" data-v="" aria-label="Kecilkan penilaian, lihat mushaf">${ikon('bawah')}</button></div>` : ''}
    <div class="kisi-nilai">${sel('Semua aspek', 'x', rata)}${ASPEK.map((a, i) => sel(a, i, F.nilai[i])).join('')}</div>
    <div class="cip kecil-cip"><button type="button" data-a="f-buka-catatan" aria-pressed="${!!(T.catatan || F.catatan)}">${F.catatan ? 'Catatan' : '+ Catatan'}</button><button type="button" data-a="f-tanggal">${F.tgl === hariIni() ? 'Hari ini' : tgl(F.tgl, 'sedang')}</button></div>
    ${T.catatan || F.catatan ? `<div class="catatan"><textarea id="f-catatan" data-i="f-catatan" maxlength="500" rows="2" aria-label="Catatan untuk santri dan orang tua" placeholder="Dibaca santri dan orang tua">${esc(F.catatan)}</textarea><div class="cip kecil-cip geser">${CEPAT.map((c) => `<button type="button" data-a="f-cepat" data-v="${esc(c)}">${c}</button>`).join('')}</div></div>` : ''}
    <div class="hasil">${[['Lanjut', 'cek', 'Simpan, maju'], ['Ulangi', 'ulang', 'Simpan, setor lagi']].map(([v, i, k]) => `<button type="button" class="h${v} ${F.nilai[0] ? '' : 'belum'}" data-a="f-simpan" data-v="${v}">${ikon(i)}<span><b>${v}</b><small>${k}</small></span></button>`).join('')}</div>`;
}

/* ---------- Iqro' ---------- */
function gambarIqro() {
  const el = $('#f-iqro'); if (!el) return;
  el.innerHTML = `<p class="iqro-besar">Iqro' ${F.jilid}, halaman ${F.dari}${F.sampai > F.dari ? '–' + F.sampai : ''}</p>
    <div class="seg" role="group" aria-label="Jilid">${[1, 2, 3, 4, 5, 6].map((j) => `<button type="button" data-a="f-jilid" data-v="${j}" aria-pressed="${+F.jilid === j}" aria-label="Jilid ${j}">${j}</button>`).join('')}</div>
    <div class="dua">${[['dari', 'Dari halaman'], ['sampai', 'Sampai halaman']].map(([k, t]) => `<div><label for="f-${k}">${t}</label><div class="langkah"><button type="button" data-a="f-hal" data-k="${k}" data-v="-1" aria-label="${t} dikurangi">−</button><input id="f-${k}" data-i="f-iqro" data-k="${k}" type="number" inputmode="numeric" min="1" max="60" value="${F[k] || 1}"><button type="button" data-a="f-hal" data-k="${k}" data-v="1" aria-label="${t} ditambah">+</button></div></div>`).join('')}</div>${ringkasAkhir()}`;
}
const setHalIqro = (k, n) => { F[k] = Math.min(60, Math.max(1, Math.round(n) || 1)); if (F.sampai < F.dari) { if (k === 'dari') F.sampai = F.dari; else F.dari = F.sampai; } simpanDraf(); gambarIqro(); };

/* ---------- mushaf ---------- */
let ukuran = 1; kv.get('ukuran').then((x) => { if (x) ukuran = x; }).catch(() => {});
const ARAB = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
async function gambarLembar(keAtas) {
  const el = $('#m-isi'); if (!el || !F) return;
  const a = Q.hal[T.hal - 1], b = akhirHal(T.hal);
  $('#m-sub').textContent = `${Q.surat[suratKe(a)][0]} · hal ${T.hal} · juz ${juzKe(a)} ▾`;
  if (!Q.ayat) {
    el.innerHTML = '<p class="kosong" dir="ltr">Memuat mushaf…</p>';
    try { await muatAyat(); } catch (e) { if ($('#m-isi')) $('#m-isi').innerHTML = '<p class="kosong" dir="ltr">Mushaf belum tersimpan di HP ini. Sambungkan internet sekali, atau ketuk nama surat di bawah buat isi manual.</p>'; return; }
    if (!$('#m-isi')) return; return gambarLembar(keAtas);
  }
  let h = '', buka = false;
  for (let i = a; i <= b; i++) {
    const s = suratKe(i), n = ayatNo(i);
    if (n === 1) { if (buka) h += '</p>'; h += `<div class="surat">سُورَةُ ${esc(Q.surat[s][1])}</div>${s !== 0 && s !== 8 ? `<div class="basmalah">${esc(Q.ayat[0])}</div>` : ''}`; buka = false; }
    if (!buka) { h += '<p>'; buka = true; }
    h += `<span class="ayat" role="button" tabindex="0" data-a="m-ayat" data-v="${i}" aria-label="${esc(Q.surat[s][0])} ayat ${n}">${esc(Q.ayat[i - 1])} <i>${ARAB(n)}</i> </span>`;
  }
  el.innerHTML = h + '</p>'; el.style.setProperty('--uk', ukuran); el.scrollTop = 0; tandai();
  if (!keAtas) kelihatan(F.sampai && T.panel ? F.sampai : F.dari);
}
function tandai() { document.querySelectorAll('.ayat').forEach((x) => { const i = +x.dataset.v; x.classList.toggle('kena', F.sampai ? i >= F.dari && i <= F.sampai : i === F.dari); x.classList.toggle('ujungnya', i === F.dari || i === F.sampai); }); }
/** Geser lembar secukupnya supaya ayat ini kelihatan. */
function kelihatan(id) {
  const el = $('#m-isi'), a = el && el.querySelector(`.ayat[data-v="${id}"] i`); if (!a) return;
  const r = a.getBoundingClientRect(), w = el.getBoundingClientRect();
  if (r.top < w.top + 40 || r.bottom > w.bottom - 20) el.scrollTop += r.top - w.top - w.height * 0.45;
}
export const pindahHal = (h) => { T.hal = Math.min(604, Math.max(1, h)); gambarLembar(true); };
export const bisaUsap = () => F && F.materi === 'quran';
function pilihAkhir(id) { const baru = !F.sampai; F.sampai = id; if (baru) T.panel = true; }

/* ---------- aksi ---------- */
export const aksiForm = {
  'f-keg'(d, gambar) { if (F.keg === d.v) return; const lama = F.materi; F.keg = d.v; if (!BISA_IQRO.includes(d.v)) F.materi = 'quran'; if (!F.edit || lama !== F.materi) isiSaran(); simpanDraf(); gambar(); },
  'f-materi'(d, gambar) { if (F.materi === d.v) return; F.materi = d.v; isiSaran(); T.panel = false; simpanDraf(); gambar(); },
  'f-jilid'(d) { F.jilid = +d.v; simpanDraf(); gambarIqro(); },
  'f-hal'(d) { setHalIqro(d.k, (F[d.k] || 1) + +d.v); },
  'f-nilai'(d) {
    if (d.k === 'x') F.nilai = F.nilai.every((n) => n === d.v) ? ['', '', '', '', ''] : Array(5).fill(d.v);
    else F.nilai[d.k] = F.nilai[d.k] === d.v ? '' : d.v;
    simpanDraf(); gambarPanel();
  },
  'f-panel'(d) { T.panel = !!d.v; T.awal = false; gambarPanel(); kelihatan(F.sampai); },
  'f-awal'() { T.awal = !T.awal; gambarPanel(); },
  'f-buka-catatan'() { if (F.catatan) { $('#f-catatan').focus(); return; } T.catatan = !T.catatan; gambarPanel(); if (T.catatan) $('#f-catatan').focus(); },
  'f-cepat'(d) { const t = $('#f-catatan'); F.catatan = ((F.catatan.trim() ? F.catatan.trim().replace(/[.,;]?$/, '. ') : '') + d.v).slice(0, 500); t.value = F.catatan; simpanDraf(); },
  'm-ayat'(d) {
    const i = +d.v;
    if (T.awal || i < F.dari) { F.dari = i; T.awal = false; if (F.sampai && F.sampai < i) { F.sampai = 0; T.panel = false; } } else pilihAkhir(i);
    simpanDraf(); tandai(); gambarPanel(); kelihatan(i);
  },
  'm-hal'(d) { pindahHal(T.hal + +d.v); },
  'm-cepat'(d) { pilihAkhir(d.v === 'hal' ? akhirHal(Math.max(T.hal, halKe(F.dari))) : akhirSurat(suratKe(F.dari))); simpanDraf(); T.hal = halKe(F.sampai); gambarPanel(); gambarLembar(); },
  'm-ukuran'() { ukuran = ukuran >= 1.45 ? 0.85 : +(ukuran + 0.2).toFixed(2); kv.set('ukuran', ukuran).catch(() => {}); $('#m-isi').style.setProperty('--uk', ukuran); }
};
export const isianForm = {
  'f-catatan'(el) { F.catatan = el.value; simpanDraf(); },
  'f-iqro'(el, e) { if (e.type === 'change') setHalIqro(el.dataset.k, +el.value); },
  'f-surat'(el) { const i = $(`#x-${el.dataset.k}-a`); i.max = Q.surat[+el.value][2]; i.value = el.dataset.k === 'dari' ? 1 : i.max; }
};

/* ---------- isi dialog ---------- */
export function manualIsi() {
  const baris = (k, t, id) => `<div class="manual"><label for="x-${k}-s">${t}</label><select id="x-${k}-s" name="${k}S" data-i="f-surat" data-k="${k}">${Q.surat.map((x, i) => `<option value="${i}" ${i === suratKe(id) ? 'selected' : ''}>${i + 1}. ${esc(x[0])}</option>`).join('')}</select><input id="x-${k}-a" name="${k}A" type="number" inputmode="numeric" min="1" max="${Q.surat[suratKe(id)][2]}" required value="${k === 'sampai' && !F.sampai ? '' : ayatNo(id)}" placeholder="Ayat" aria-label="${t}, nomor ayat"></div>`;
  return `<h2>Atur bacaan</h2><form data-f="bacaan">${baris('dari', 'Dari', F.dari)}${baris('sampai', 'Sampai', F.sampai || F.dari)}<p class="salah" role="alert" hidden></p><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Pakai</button></div></form>`;
}
/** Pakai isian manual. Mengembalikan pesan kalau urutannya salah. */
export function pakaiManual(d) {
  const a = idAyat(+d.dariS, +d.dariA), b = idAyat(+d.sampaiS, +d.sampaiA);
  if (b < a) return 'Ayat akhir ada sebelum ayat awal.';
  F.dari = a; F.sampai = b; T.panel = true; T.awal = false; T.hal = halKe(b); simpanDraf(); gambarPanel(); gambarLembar(); return '';
}
export const tanggalIsi = () => `<h2>Tanggal setoran</h2><form data-f="tanggal"><label for="x-tgl">Kapan santri setor?</label><input type="date" id="x-tgl" name="tgl" required value="${F.tgl}" max="${hariIni()}" min="${geser(hariIni(), -365)}"><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Pakai</button></div></form>`;
export function pakaiTanggal(t) { F.tgl = t > hariIni() ? hariIni() : t; simpanDraf(); gambarPanel(); }
export function lompatIsi() {
  return `<h2>Lompat ke</h2><label for="l-surat">Surat</label><select id="l-surat" data-i="l-surat"><option value="">Pilih surat</option>${Q.surat.map((x, i) => `<option value="${i}">${i + 1}. ${esc(x[0])}</option>`).join('')}</select><div class="dua"><div><label for="l-juz">Juz</label><select id="l-juz" data-i="l-juz"><option value="">Pilih juz</option>${Q.juz.map((_, i) => `<option value="${i}">Juz ${i + 1}</option>`).join('')}</select></div><div><label for="l-hal">Halaman</label><input id="l-hal" data-i="l-hal" type="number" inputmode="numeric" min="1" max="604" value="${T.hal}"></div></div><button class="kedua" data-a="tutup-dialog">Tutup</button>`;
}
export const halamanKini = () => T.hal;

/** Simpan ke HP dulu. Mengembalikan data yang disimpan, atau teks alasan kalau belum lengkap. */
export async function simpanForm(hasil) {
  if (!F.nilai[0]) return F.nilai.some(Boolean) ? 'Nilai kelancaran belum diisi.' : 'Kasih nilai dulu ya.';
  if (F.materi === 'quran' && (!F.sampai || F.sampai < F.dari)) return 'Ketuk ayat terakhirnya dulu.';
  const { edit, asal, kapan, antre, gagal, rev, ...x } = F;
  x.hasil = hasil; if (x.materi === 'quran') delete x.jilid;
  await catat(x); hapusDraf(); return { ...x, edit };
}
