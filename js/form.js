// Layar simak: mushaf di atas, penilaian di bawah. Ketuk satu ayat, jadikan ayat awal atau akhir, kasih nilai, pencet Lanjut atau Ulangi. Selesai.
import { $, esc, ikon, uid, hariIni, tgl, lalu, geser, angka } from './util.js';
import { S, kv, santriId, santriUji, setoranSantri, catat, buang, satuSetoran, bolehUbah, namaMusyrif } from './store.js';
import { Q, KURIKULUM, teksJuz, juzUjian, suratKe, ayatNo, idAyat, halKe, juzKe, akhirHal, akhirSurat, akhirJuz, rentang, bacaanH, barisAyat, ayatUrut, urutan, suratUrut, potongan, sahRentang, bagian, jumlahAyat, panjangRentang, teksLewat } from './quran.js';
import { progres, saran, porsiKini, urutBaru, ASPEK } from './progres.js';
import { BADAL, KEG, PILIH_KEG, PILIH_UJI, batasJuz, teksBatas, lewatExtra, diuji, labelHasil } from './kegiatan.js';
import { pasangMushaf } from './mushaf.js';

export let F = null;                                                       // setoran yang lagi diisi
const T = { hal: 1, panel: false, catatan: false, pilih: 0, buka: 0, awal: '', penguji: '' };       // keadaan layar: halaman mushaf, panel nilai kebuka, kolom catatan kebuka, ayat yang lagi diketuk, serta isi dan penguji sebelum diubah
let M = null;                                                              // mushaf yang lagi tampil
const CEPAT = ['Mad kurang panjang', 'Ghunnah kurang jelas', 'Makhraj perlu dilatih', 'Perlu murojaah dulu', 'Alhamdulillah lancar'];
const HURUF = ['A', 'B', 'C', 'D'];
const BISA_IQRO = ['Tahsin'];
const kunciDraf = () => 'draf:' + S.saya.id;
const simpanDraf = () => { if (F && !F.edit) kv.set(kunciDraf(), F).catch(() => {}); };
/** Semua yang bisa diganti di satu setoran, kecuali hasilnya. */
const isiF = () => JSON.stringify([F.tgl, F.keg, F.materi, F.dari, F.sampai, F.materi === 'iqro' ? F.jilid : 0, F.juz || 0, F.nilai, (F.catatan || '').trim(), pengujiF()]);
/** Siapa yang menguji. Musyrif selalu dirinya sendiri. Admin memilih, dan ujian kenaikan juz bawaannya musyrif santrinya. */
export const TANPA_PENGUJI = 'Pilih dulu siapa yang menguji.';
export const pengujiF = () => (!diuji(F) ? '' : F.penguji || (S.saya.peran !== 'admin' ? S.saya.id : F.keg === 'Ujian' ? F.musyrif : ''));
/** Mengubah setoran tapi belum ada yang diganti: hasil yang sama tidak bisa disimpan lagi. Yang tadinya ditolak server boleh dikirim ulang apa adanya. */
const tetap = (hasil) => !!F.edit && !F.gagal && hasil === F.hasil && isiF() === T.awal;
export const hapusDraf = () => { F = null; kv.del(kunciDraf()).catch(() => {}); };

/** keg: jenis setoran yang dipilih di Input data. Kosong = lanjutkan draf atau pakai bawaan. */
export async function bukaForm(nis, idEdit, keg, tglInput) {
  Object.assign(T, { catatan: false, pilih: 0 });
  if (idEdit) {
    if (!(F && F.id === idEdit)) { const x = satuSetoran(idEdit); F = x && bolehUbah(x) ? { ...x, nilai: [...x.nilai], edit: true, asal: null } : null; if (F && F.juz && !F.dari) Object.assign(F, { dari: Q.juz[F.juz[0] - 1], sampai: akhirJuz(F.juz[0]) }); if (F && F.keg === 'Ujian' && F.materi === 'quran' && !F.juz) F.juz = juzUjian(F) || [juzKe(F.dari)]; if (F) { T.awal = isiF(); T.penguji = pengujiF(); } }
    T.panel = true;
  } else if (!(F && !F.edit && F.santri === nis && (!keg || F.keg === keg))) {
    const d = await kv.get(kunciDraf()).catch(() => null), s = santriUji(nis), luar = !santriId(nis);
    if (d && d.santri === nis && d.kapan > Date.now() - 6 * 36e5 && (keg ? d.keg === keg : !luar || lewatExtra(d.keg))) { F = d; T.panel = d.nilai.some(Boolean); }
    else if (!s) F = null;
    else {
      if (luar && !lewatExtra(keg)) keg = PILIH_UJI[0];                     // santri halaqoh lain cuma bisa diuji
      const tahsin = keg ? keg === 'Tahsin' : s.halaqoh === 'Tahsin', akhir = setoranSantri(nis).filter((x) => x.keg === 'Tahsin').sort((a, b) => (a.tgl < b.tgl ? 1 : -1))[0];
      F = { id: uid(), kapan: Date.now(), santri: nis, musyrif: S.saya.peran === 'musyrif' && !lewatExtra(keg) ? S.saya.id : (s.musyrif || S.saya.id), tgl: tglInput || hariIni(), keg: keg || (tahsin ? 'Tahsin' : 'Ziyadah'), materi: tahsin && (akhir ? akhir.materi === 'iqro' : s.halaqoh === 'Tahsin') ? 'iqro' : 'quran', nilai: ['', '', '', '', ''], hasil: '', catatan: '' };
      isiSaran(); T.panel = false;
    }
  }
  if (F && !F.edit && tglInput) F.tgl = tglInput;
  if (F && F.materi === 'quran') T.hal = F.dari ? halKe(F.dari) : F.hal || 1;   // penandanya lagi dihapus: buka halaman terakhir yang dilihat
}
function isiSaran() {
  const s = santriId(F.santri), b = batasJuz(F.keg); delete F.juz;
  if (b) {                                                                 // tasmi' dan ujian: juz yang terakhir belum lulus, atau juz terakhir yang sudah selesai dihafal
    const penuh = s ? progres(s, setoranSantri(F.santri)).juz.filter((j) => j.ada / j.dari > .995).map((j) => j.no) : [];       // hafalan santri halaqoh lain tidak dikirim server, jadi juznya dipilih sendiri
    const sejenis = (x) => (F.keg === BADAL ? lewatExtra(x.keg) : x.keg === F.keg), lama = setoranSantri(F.santri).filter((x) => sejenis(x) && x.id !== F.id).sort(urutBaru); F.asal = lama[0] || null;
    const gagal = F.asal && F.asal.hasil === 'Ulangi' && juzUjian(F.asal), lulus = new Set(F.keg === 'Ujian' ? lama.filter((x) => x.hasil === 'Lanjut').flatMap((x) => juzUjian(x) || []) : []), calon = penuh.filter((j) => !lulus.has(j));
    pakaiJuz(gagal || (calon.length >= b[0] ? calon.slice(-b[0]) : [])); return;
  }
  const r = saran(s, setoranSantri(F.santri).filter((x) => x.id !== F.id), F.keg, F.materi);
  Object.assign(F, { dari: r.dari, sampai: r.sampai, jilid: r.jilid || 1, asal: r.dariSetoran });
  if (F.materi === 'quran') T.hal = halKe(F.dari);
}

/* ---------- kerangka layar ---------- */
export function layarForm() {
  if (!F) return `<div class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><h1>Setoran</h1></div><main><p class="kosong">Data tidak ditemukan.</p></main>`;
  const s = santriUji(F.santri) || { nama: F.namaSantri || F.santri }, q = F.materi === 'quran';
  return `<div class="simak${q ? '' : ' iq'}"><header><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><button class="lompat" data-a="f-keg-ganti"><b>${esc(s.nama)}</b><small>${KEG[F.keg]} ▾</small></button>${q ? `<button class="bulat" data-a="m-lompat" aria-label="Lompat ke surat, juz, atau halaman">${ikon('cari')}</button>` : '<span class="bulat kosongan"></span>'}</header>
    <div class="simak-bar">${BISA_IQRO.includes(F.keg) ? `<div class="seg">${[['iqro', "Iqro'"], ['quran', "Al-Qur'an"]].map(([v, t]) => `<button type="button" data-a="f-materi" data-v="${v}" aria-pressed="${F.materi === v}">${t}</button>`).join('')}</div>` : ''}${q ? '<p class="m-sub"><button type="button" class="bulat panah" data-a="m-hal" data-v="1" aria-label="Halaman berikutnya">' + ikon('kiri') + '</button><span id="m-sub"></span><button type="button" class="bulat panah" data-a="m-hal" data-v="-1" aria-label="Halaman sebelumnya">' + ikon('kanan') + '</button></p>' : ''}</div>
    ${q ? '<div class="lembar" id="m-isi"></div>' : '<div class="iqro" id="f-iqro"></div>'}
    <section class="panel" id="panel" aria-label="Penilaian"></section></div>`;
}
/** Dipanggil setelah layarForm masuk ke halaman. */
export function siapkanForm() { lepasMushaf(); if (!F) return; gambarPanel(); if (F.materi === 'quran') pasang(); else gambarIqro(); }
export function lepasMushaf() { if (M) M.lepas(); M = null; tutupPop(); }
/** Pilihan jenis setoran, dipakai di Input data dan waktu mengganti jenis di tengah jalan. */
export const pilihanKeg = (aksi, kini, daftar = PILIH_KEG) => `<div class="opsi">${daftar.map((k) => `<button type="button" data-a="${aksi}" data-v="${esc(k)}" aria-pressed="${k === kini}"><b>${KEG[k]}</b>${lewatExtra(k) ? `<small>${k === BADAL ? 'pengganti' : 'sekali duduk'}</small>` : ''}</button>`).join('')}</div>`;
export const gantiKegIsi = () => `<h2>${lewatExtra(F.keg) ? 'Jenis ujian' : 'Jenis setoran'}</h2>${pilihanKeg('f-keg', F.keg, lewatExtra(F.keg) ? PILIH_UJI : PILIH_KEG)}<button class="kedua" data-a="tutup-dialog">Batal</button>`;

/* ---------- panel bawah ---------- */
const ringkasAkhir = () => { const x = F.asal; return x ? `<p class="lalu"><b>${diuji(x) ? labelHasil(x) : x.hasil === 'Ulangi' ? 'Diulang' : 'Terakhir'} ${lalu(x.tgl)}:</b> ${bacaanH(x)} <span>${x.nilai.map((n) => n || '-').join(' ')}</span>${x.catatan ? `<br>${esc(x.catatan)}` : ''}</p>` : ''; };
export function gambarPanel() {
  const el = $('#panel'); if (!el) return;
  const y = el.scrollTop, q = F.materi === 'quran', buka = !q || (T.panel && lengkap());
  el.classList.toggle('buka', !!buka);
  el.innerHTML = buka ? panelNilai(q) : panelBaca();
  el.scrollTop = y;
}
/** Ayat terakhir kalau mulai dari `a` dan setor paling banyak n baris, menurut urutan sekolah. Paling sedikit satu ayat. */
const sampaiBaris = (a, n) => { const br = barisAyat(); let k = urutan(a), x = br[a]; while (k < 6235 && x + br[ayatUrut(k + 1)] <= n + .3) x += br[ayatUrut(++k)]; return ayatUrut(k); };
/** Porsi ziyadah hari ini dan kira-kira sampai ayat mana, supaya musyrif tahu cukup atau belum. */
function ringkasPorsi() {
  const s = santriId(F.santri), p = F.keg === 'Ziyadah' && !F.edit && F.dari && s && porsiKini(s, setoranSantri(F.santri)); if (!p) return '';
  const a = sampaiBaris(F.dari, p.a), z = sampaiBaris(F.dari, p.z), x = suratKe(a) === suratKe(z);
  return `<p class="lalu porsi"><b class="${p.telat ? 'telat' : ''}">Porsi ${p.teks}:</b> sampai ${a === z ? esc(rentang(z, z)) : x ? `${esc(rentang(a, a))}–${ayatNo(z)}` : `${esc(rentang(a, a))} atau ${esc(rentang(z, z))}`}</p>`;
}
/** "19 ayat, 7 baris", atau "40 ayat, 2,5 halaman" kalau sudah lebih dari dua halaman. Yang lewat batas juz disebut juznya: "Juz 30, 29, 28: 991 ayat, 52,5 halaman". */
const ketRentang = (a, z) => { const { baris, hal } = panjangRentang(a, z), l = teksLewat(a, z); return `${l ? `${l}: ` : ''}${angka(jumlahAyat(a, z))} ayat, ${baris > 30 ? `${angka(hal)} halaman` : `${Math.max(1, Math.round(baris))} baris`}`; };
const lengkap = () => { const b = batasJuz(F.keg), n = (F.juz || []).length; return b ? n >= b[0] && n <= b[1] : !!(F.dari && F.sampai); };
function panelBaca() {
  const b = batasJuz(F.keg), nilai = lengkap() ? '<button type="button" class="utama" data-a="f-panel" data-v="1">Kasih nilai</button>' : '';
  if (b) return `${ringkasAkhir()}<div class="slot tasmi"><button type="button" class="${lengkap() ? '' : 'belum'}" data-a="f-juz"><b>${lengkap() ? teksJuz(F.juz) : b[1] === 1 || F.keg === BADAL ? 'Pilih juz yang diuji' : `Pilih ${b[0]} juz yang diuji`}</b><span class="kecil">${KEG[F.keg]}${lewatExtra(F.keg) && F.keg !== BADAL ? ', sekali duduk' : ''}</span></button>${lengkap() ? '<button type="button" class="kedua" data-a="f-juz">Ganti juz</button>' : ''}</div>${nilai || '<button type="button" class="utama" data-a="f-juz">Pilih juz</button>'}`;
  const slot = (k, t, id, kosong) => `<button type="button" class="${k}${id ? '' : ' belum'}" data-a="m-ke" data-v="${id || ''}"><small>${t}</small><b>${id ? esc(rentang(id, id)) : kosong}</b></button>`;
  return `${ringkasAkhir()}${ringkasPorsi()}<div class="slot">${slot('a', 'Ayat awal', F.dari, 'Ketuk di mushaf')}${slot('z', 'Ayat akhir', F.sampai, F.dari ? 'Ketuk di mushaf' : 'Setelah ayat awal')}</div>${nilai || `<div class="cip kecil-cip">${F.dari ? '<button type="button" data-a="m-cepat" data-v="hal">Akhir halaman</button><button type="button" data-a="m-cepat" data-v="surat">Akhir surat</button>' : ''}${F.dari && F.keg === 'Murojaah' ? '<button type="button" data-a="m-cepat" data-v="juz">Akhir juz</button>' : ''}<button type="button" data-a="f-manual">Isi manual</button></div>`}`;
}
function panelNilai(q) {
  const rata = F.nilai.every((n) => n && n === F.nilai[0]) ? F.nilai[0] : '';
  const sel = (nama, k, kini) => `<div class="aspek ${k === 'x' ? 'semua' : ''}"><span>${nama}</span><div role="group" aria-label="${nama}">${HURUF.map((n) => `<button type="button" class="n${n}" data-a="f-nilai" data-k="${k}" data-v="${n}" aria-pressed="${kini === n}" aria-label="${nama} ${n}">${n}</button>`).join('')}</div></div>`;
  return `${q ? `<div class="baris-judul"><button type="button" class="judul-baca" data-a="${F.juz ? 'f-juz' : 'f-manual'}"><b>${esc(F.juz ? teksJuz(F.juz) : rentang(F.dari, F.sampai))}</b><small>${F.juz ? 'diuji' : ketRentang(F.dari, F.sampai)}, ketuk buat ganti</small></button><button type="button" class="bulat" data-a="f-panel" data-v="" aria-label="Kecilkan penilaian, lihat mushaf">${ikon('bawah')}</button></div>` : ''}
    <div class="kisi-nilai">${sel('Semua aspek', 'x', rata)}${ASPEK.map((a, i) => sel(a, i, F.nilai[i])).join('')}</div>
    <div class="cip kecil-cip"><button type="button" data-a="f-buka-catatan" aria-pressed="${!!(T.catatan || F.catatan)}">${F.catatan ? 'Catatan' : '+ Catatan'}</button><button type="button" data-a="f-tanggal">${F.tgl === hariIni() ? 'Hari ini' : tgl(F.tgl, 'sedang')}</button></div>
    ${T.catatan || F.catatan ? `<div class="catatan"><textarea id="f-catatan" data-i="f-catatan" maxlength="500" rows="2" aria-label="Catatan untuk orang tua" placeholder="Dibaca orang tua">${esc(F.catatan)}</textarea><div class="cip kecil-cip geser">${CEPAT.map((c) => `<button type="button" data-a="f-cepat" data-v="${esc(c)}">${c}</button>`).join('')}</div></div>` : ''}
    ${barisPenguji()}<div class="hasil">${tombolHasil()}</div>`;
}
/** Nama pengujinya ikut tersimpan dan dibaca orang tua. Admin memilih, karena yang mengetik belum tentu yang menguji. */
function barisPenguji() {
  if (!diuji(F)) return ''; const id = pengujiF(), nama = id === S.saya.id ? S.saya.nama : id && id === F.penguji && F.namaPenguji ? F.namaPenguji : id ? namaMusyrif(id) : '';
  return S.saya.peran === 'admin' ? `<button type="button" class="penguji${id ? '' : ' belum'}" data-a="f-penguji"><span>Diuji oleh</span><b>${id ? esc(nama) : 'Pilih penguji'}</b>${ikon('bawah')}</button>` : `<p class="penguji"><span>Diuji oleh</span><b>${esc(nama)}</b></p>`;
}
const tombolHasil = () => (F.keg === 'Ujian' ? [['Lanjut', 'cek', 'Simpan, naik juz', 'Lulus'], ['Ulangi', 'ulang', 'Simpan, ujian lagi', 'Belum lulus']] : diuji(F) ? [['Lanjut', 'cek', 'Simpan hasilnya', 'Lulus'], ['Ulangi', 'ulang', 'Simpan, diuji lagi', 'Belum lulus']] : [['Lanjut', 'cek', 'Simpan, maju'], ['Ulangi', 'ulang', 'Simpan, setor lagi']]).map(([v, i, k, t = v]) => `<button type="button" class="h${v} ${F.nilai[0] ? '' : 'belum'}" data-a="f-simpan" data-v="${v}" ${tetap(v) ? 'disabled' : ''}>${ikon(i)}<span><b>${t}</b><small>${tetap(v) ? 'Belum diubah' : k}</small></span></button>`).join('');
/** Mengetik catatan dan mengganti halaman Iqro' tidak menggambar ulang panelnya, jadi cuma dua tombol ini yang diperbarui. */
const segarkanHasil = () => { const el = $('#panel .hasil'); if (el && F.edit) el.innerHTML = tombolHasil(); };

/* ---------- Iqro' ---------- */
function gambarIqro() {
  const el = $('#f-iqro'); if (!el) return;
  el.innerHTML = `<p class="iqro-besar">Iqro' ${F.jilid}, halaman ${F.dari}${F.sampai > F.dari ? '–' + F.sampai : ''}</p>
    <div class="seg" role="group" aria-label="Jilid">${[1, 2, 3, 4, 5, 6].map((j) => `<button type="button" data-a="f-jilid" data-v="${j}" aria-pressed="${+F.jilid === j}" aria-label="Jilid ${j}">${j}</button>`).join('')}</div>
    <div class="dua">${[['dari', 'Dari halaman'], ['sampai', 'Sampai halaman']].map(([k, t]) => `<div><label for="f-${k}">${t}</label><div class="langkah"><button type="button" data-a="f-hal" data-k="${k}" data-v="-1" aria-label="${t} dikurangi">−</button><input id="f-${k}" data-i="f-iqro" data-k="${k}" type="number" inputmode="numeric" min="1" max="60" value="${F[k] || 1}"><button type="button" data-a="f-hal" data-k="${k}" data-v="1" aria-label="${t} ditambah">+</button></div></div>`).join('')}</div>${ringkasAkhir()}`; segarkanHasil();
}
const setHalIqro = (k, n) => { F[k] = Math.min(60, Math.max(1, Math.round(n) || 1)); if (F.sampai < F.dari) { if (k === 'dari') F.sampai = F.dari; else F.dari = F.sampai; } simpanDraf(); gambarIqro(); };

/* ---------- mushaf ---------- */
function pasang() {
  const el = $('#m-isi'); if (!el || !F) return;
  T.pilih = 0; const awal = Math.min(604, Math.max(1, T.hal)), tuju = F.sampai && T.panel ? F.sampai : F.dari;
  let pertama = !F.juz && !!tuju;
  M = pasangMushaf(el, awal, {
    hal(h) { T.hal = h; if (F && !F.dari) { F.hal = h; simpanDraf(); } const a = Q.hal[h - 1], x = $('#m-sub'); if (x) x.textContent = `${Q.surat[suratKe(a)][0]}, halaman ${h}, juz ${juzKe(a)}`; },
    gerak() { if (performance.now() - T.buka > 300) tutupPop(); },             // sisa gerakan layar sesaat setelah diketuk jangan menutup pop up
    tanda(s) { tandai(s); if (pertama && M && +s.dataset.h === halKe(tuju)) { pertama = false; M.kelihatan(tuju); } }
  });
}
/** Warnai ayat awal, akhir, dan yang di antaranya. */
function tandai(akar = $('#m-isi')) {
  if (!akar || !F) return; const bebas = !!batasJuz(F.keg), isi = bebas ? [] : potongan(F.dari, F.sampai);
  akar.querySelectorAll('.ay').forEach((x) => { const i = +x.dataset.v, c = x.classList; c.toggle('awal', !bebas && i === F.dari); c.toggle('akhir', !bebas && i === F.sampai); c.toggle('antara', i !== F.dari && i !== F.sampai && isi.some(([a, z]) => i >= a && i <= z)); c.toggle('pilih', i === T.pilih); });
}
/** Pop up kecil di dekat ayat yang diketuk. */
function bukaPop(id) {
  const el = $('#m-isi'), kena = [...el.querySelectorAll(`.ay[data-v="${id}"]`)]; if (!kena.length) return;
  T.pilih = id; T.buka = performance.now(); tandai(); const lama = $('.m-pop'); if (lama) lama.remove();
  const p = document.createElement('div'); p.className = 'm-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', rentang(id, id));
  p.innerHTML = `<b>${esc(rentang(id, id))}</b>${id === F.dari ? '' : `<button type="button" class="m-a" data-a="m-awal" data-v="${id}">Jadikan ayat awal</button>`}${id === F.sampai || !sahRentang(F.dari, id) ? '' : `<button type="button" class="m-z" data-a="m-akhir" data-v="${id}">Jadikan ayat akhir</button>`}`;
  if (id === F.dari && id === F.sampai) p.innerHTML += '<span class="tengah">Sudah jadi ayat awal dan akhir</span>';
  if (F.dari) p.innerHTML += '<button type="button" class="m-h" data-a="m-hapus">Hapus penanda</button>';
  el.append(p);
  const w = el.getBoundingClientRect(); if (p.offsetHeight > w.height - 8) { p.style.setProperty('--n', p.children.length - 1); p.classList.add('rapat'); }   // HP mendatar atau layarnya pendek: tombolnya berjejer ke samping
  const l = p.offsetWidth, kotak = kena.flatMap((x) => [...x.getClientRects()]).filter((r) => r.bottom > w.top && r.top < w.bottom), a = kotak[0] || kena[0].getBoundingClientRect(), z = kotak.at(-1) || a, t = p.offsetHeight;
  const atas = a.top - w.top - t - 10, bawah = z.bottom - w.top + 10, turun = atas < 4, r = turun ? z : a, tengah = r.left + r.width / 2 - w.left, x = Math.min(w.width - l - 8, Math.max(8, tengah - l / 2));
  p.classList.toggle('turun', turun); p.style.left = x + 'px'; p.style.top = Math.max(4, turun ? Math.min(bawah, w.height - t - 6) : atas) + 'px'; p.style.setProperty('--x', Math.min(l - 20, Math.max(20, tengah - x)));
}
export function tutupPop() { const p = $('#m-isi .m-pop'); if (p) p.remove(); if (T.pilih) { T.pilih = 0; tandai(); } }
export const pindahHal = (h) => { T.hal = Math.min(604, Math.max(1, h)); if (M) M.lompat(T.hal); };
export const halKini = () => T.hal;
/** Pasang atau kosongkan penanda ayat, dipakai demo. */
export function aturPenanda(a, z) { if (!F) return; Object.assign(F, { dari: a, sampai: z, hal: T.hal }); T.panel = false; simpanDraf(); tutupPop(); tandai(); gambarPanel(); }
export const geserHal = (n) => { if (M) M.lompat(M.hal + n, true); };
function pilihAkhir(id) { F.sampai = id; T.panel = true; }
/** Tasmi' dan ujian: simpan daftar juz dan buka mushaf di awal juz pertamanya. */
export function pakaiJuz(d) {
  F.juz = KURIKULUM.filter((j) => d.includes(j)); const j = F.juz[0] || 30; Object.assign(F, { dari: Q.juz[j - 1], sampai: akhirJuz(j) }); T.hal = halKe(F.dari);
}
/** Admin memilih siapa yang menguji. */
export function pilihPenguji(id) { if (!F) return; F.penguji = id; delete F.namaPenguji; simpanDraf(); gambarPanel(); }
export function juzDipilih(d) { pakaiJuz(d); simpanDraf(); gambarPanel(); if (M) M.lompat(T.hal); }
export function juzIsi() {
  const b = batasJuz(F.keg), s = santriId(F.santri), hafal = s ? progres(s, setoranSantri(F.santri)).juz.filter((j) => j.ada > 0).map((j) => j.no) : [];
  return `<h2>Pilih ${teksBatas(b)}</h2><form data-f="juz" data-min="${b[0]}" data-maks="${b[1]}"><fieldset class="juz-awal"><legend class="sr">Juz</legend>${KURIKULUM.map((j) => `<label class="${hafal.includes(j) ? 'hafal' : ''}"><input type="${b[1] === 1 ? 'radio' : 'checkbox'}" name="juz" value="${j}" ${F.juz && F.juz.includes(j) ? 'checked' : ''}><span>${j}</span></label>`).join('')}</fieldset>${hafal.length ? '<p class="kecil">Yang bertitik sudah ada hafalannya.</p>' : ''}<p class="salah" role="alert" hidden></p><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Pakai</button></div></form>`;
}

/* ---------- aksi ---------- */
export const aksiForm = {
  'f-keg'(d, gambar) { if (F.keg === d.v) return; const lama = F.materi; F.keg = d.v; const juz = !!F.juz; if (!BISA_IQRO.includes(d.v)) F.materi = 'quran'; T.panel = false; if (!F.edit || lama !== F.materi || juz || batasJuz(d.v)) isiSaran(); simpanDraf(); gambar(); },
  'f-materi'(d, gambar) { if (F.materi === d.v) return; F.materi = d.v; isiSaran(); T.panel = false; simpanDraf(); gambar(); },
  'f-jilid'(d) { F.jilid = +d.v; simpanDraf(); gambarIqro(); },
  'f-hal'(d) { setHalIqro(d.k, (F[d.k] || 1) + +d.v); },
  'f-nilai'(d) {
    if (d.k === 'x') F.nilai = F.nilai.every((n) => n === d.v) ? ['', '', '', '', ''] : Array(5).fill(d.v);
    else F.nilai[d.k] = F.nilai[d.k] === d.v ? '' : d.v;
    simpanDraf(); gambarPanel();
  },
  'f-panel'(d) { T.panel = !!d.v; tutupPop(); gambarPanel(); if (M && !F.juz) M.kelihatan(F.sampai); },
  'f-buka-catatan'() { const ke = () => { const x = $('#f-catatan'); x.focus(); x.parentElement.scrollIntoView({ block: 'nearest' }); }; if (F.catatan) { ke(); return; } T.catatan = !T.catatan; gambarPanel(); if (T.catatan) ke(); },
  'f-cepat'(d) { const t = $('#f-catatan'); F.catatan = ((F.catatan.trim() ? F.catatan.trim().replace(/[.,;]?$/, '. ') : '') + d.v).slice(0, 500); t.value = F.catatan; simpanDraf(); segarkanHasil(); },
  'm-ayat'(d) { const i = +d.v; if (batasJuz(F.keg)) return; if (T.pilih === i) tutupPop(); else bukaPop(i); },
  'm-awal'(d) {                                                             // ayat akhir yang lama dipakai terus kalau ayat awalnya cuma digeser di juz yang sama. Pindah juz berarti bacaan baru
    const pindah = F.dari && bagian(F.dari) !== bagian(+d.v); F.dari = +d.v; if (F.sampai && (pindah || !sahRentang(F.dari, F.sampai))) F.sampai = 0; if (!F.sampai) T.panel = false; simpanDraf(); tutupPop(); tandai(); gambarPanel(); },
  'm-hapus'() { Object.assign(F, { dari: 0, sampai: 0, hal: T.hal }); T.panel = false; simpanDraf(); tutupPop(); tandai(); gambarPanel(); },
  'm-akhir'(d) { pilihAkhir(+d.v); simpanDraf(); tutupPop(); tandai(); gambarPanel(); M.kelihatan(F.sampai); },
  'm-ke'(d) { if (d.v) M.kelihatan(+d.v); },
  'm-hal'(d) { geserHal(+d.v); },
  'm-cepat'(d) { const h = sahRentang(F.dari, akhirHal(T.hal)) ? T.hal : halKe(F.dari); pilihAkhir(d.v === 'hal' ? akhirHal(h) : d.v === 'juz' ? akhirJuz(juzKe(F.dari)) : akhirSurat(suratKe(F.dari))); simpanDraf(); tutupPop(); tandai(); gambarPanel(); M.kelihatan(F.sampai); }
};
export const isianForm = {
  'f-catatan'(el) { F.catatan = el.value; simpanDraf(); segarkanHasil(); },
  'f-iqro'(el, e) { if (e.type === 'change') setHalIqro(el.dataset.k, +el.value); },
  'f-surat'(el) { const i = $(`#x-${el.dataset.k}-a`); i.max = Q.surat[+el.value][2]; i.value = el.dataset.k === 'dari' ? 1 : i.max; ketManual(); },
  'f-ayat'() { ketManual(); }
};

/* ---------- isi dialog ---------- */
/** Pilihan surat urut hafalan sekolah: juz 30, 29, 28, 27, 26, lalu 1 sampai 25. */
export const opsiSurat = (pilih) => suratUrut().map(([j, d]) => `<optgroup label="${j}">${d.map((i) => `<option value="${i}" ${i === pilih ? 'selected' : ''}>${i + 1}. ${esc(Q.surat[i][0])}</option>`).join('')}</optgroup>`).join('');
/** Panjang bacaan yang lagi diisi, supaya salah pilih surat langsung kelihatan. */
function ketManual() { const f = $('#dialog form[data-f=bacaan]').elements, a = f.dariA.value && idAyat(+f.dariS.value, +f.dariA.value), b = f.sampaiA.value && idAyat(+f.sampaiS.value, +f.sampaiA.value); $('#x-ket').textContent = a && b && sahRentang(a, b) ? ketRentang(a, b) : ''; }
export function manualIsi() {
  const baris = (k, t, id) => `<div class="manual"><label for="x-${k}-s">${t}</label><select id="x-${k}-s" name="${k}S" data-i="f-surat" data-k="${k}">${opsiSurat(suratKe(id))}</select><input id="x-${k}-a" name="${k}A" data-i="f-ayat" type="number" inputmode="numeric" min="1" max="${Q.surat[suratKe(id)][2]}" required value="${k === 'sampai' && !F.sampai ? '' : ayatNo(id)}" placeholder="Ayat" aria-label="${t}, nomor ayat"></div>`;
  return `<h2>Atur bacaan</h2><form data-f="bacaan">${baris('dari', 'Dari', F.dari || Q.hal[T.hal - 1])}${baris('sampai', 'Sampai', F.sampai || F.dari || Q.hal[T.hal - 1])}<p class="kecil kena" id="x-ket" aria-live="polite">${F.dari && F.sampai ? ketRentang(F.dari, F.sampai) : ''}</p><p class="salah" role="alert" hidden></p><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Pakai</button></div></form>`;
}
/** Pakai isian manual. Mengembalikan pesan kalau urutannya salah. */
export function pakaiManual(d) {
  const a = idAyat(+d.dariS, +d.dariA), b = idAyat(+d.sampaiS, +d.sampaiA);
  if (!sahRentang(a, b)) return 'Ayat akhir ada sebelum ayat awal.';
  F.dari = a; F.sampai = b; T.panel = true; simpanDraf(); tandai(); gambarPanel(); M.kelihatan(b); return '';
}
export const tanggalIsi = () => `<h2>Tanggal setoran</h2><form data-f="tanggal"><label for="x-tgl">Kapan santri setor?</label><input type="date" id="x-tgl" name="tgl" required value="${F.tgl}" max="${hariIni()}" min="${geser(hariIni(), -365)}"><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Pakai</button></div></form>`;
export function pakaiTanggal(t) { F.tgl = t > hariIni() ? hariIni() : t; simpanDraf(); gambarPanel(); }
export function lompatIsi() {
  return `<h2>Lompat ke</h2><label for="l-surat">Surat</label><select id="l-surat" data-i="l-surat"><option value="">Pilih surat</option>${opsiSurat(-1)}</select><div class="dua"><div><label for="l-juz">Juz</label><select id="l-juz" data-i="l-juz"><option value="">Pilih juz</option>${KURIKULUM.map((j) => `<option value="${j - 1}">Juz ${j}</option>`).join('')}</select></div><div><label for="l-hal">Halaman</label><input id="l-hal" data-i="l-hal" type="number" inputmode="numeric" min="1" max="604" value="${T.hal}"></div></div><button class="kedua" data-a="tutup-dialog">Tutup</button>`;
}

/** Simpan ke HP dulu. Mengembalikan data yang disimpan, atau teks alasan kalau belum lengkap. */
export async function simpanForm(hasil) {
  if (!F.nilai[0]) return F.nilai.some(Boolean) ? 'Nilai kelancaran belum diisi.' : 'Kasih nilai dulu ya.';
  if (F.materi === 'quran' && !lengkap()) return F.juz ? 'Pilih juznya dulu.' : 'Tentukan ayat awal dan akhirnya dulu.';
  const { edit, asal, hal, kapan, antre, gagal, rev, ...x } = F, uji = pengujiF(); if (diuji(F) && !uji) return TANPA_PENGUJI;
  if (uji) Object.assign(x, { penguji: uji, namaPenguji: uji === S.saya.id ? S.saya.nama : uji === F.penguji && F.namaPenguji ? F.namaPenguji : namaMusyrif(uji) }); else { delete x.penguji; delete x.namaPenguji; }
  if (edit && T.penguji && uji && uji !== T.penguji) { await buang(x.id); x.id = uid(); }   // penguji diganti admin: catatan yang lama dihapus dan dibuat baru, supaya di HP penguji yang salah ikut hilang
  x.hasil = hasil; if (x.materi === 'quran') delete x.jilid;
  const bagi = x.materi === 'quran' && !x.juz && S.server < 7 ? potongan(x.dari, x.sampai) : [];   // server sebelum versi 7 menolak yang lewat batas juz: dicatat satu baris per juz
  if (bagi.length > 1) for (const [i, [dari, sampai]] of bagi.entries()) { await catat({ ...x, id: i ? uid() : x.id, dari, sampai }); await new Promise((r) => setTimeout(r, 2)); }   // jeda: urutan waktunya harus beda
  else await catat(x);
  hapusDraf(); return { ...x, edit, bagi: bagi.length };
}
