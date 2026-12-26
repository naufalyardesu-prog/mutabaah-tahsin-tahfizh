// Semua layar selain form setoran.
import { VERSI, esc, ikon, isian, tgl, lalu, angka, inisial, hariIni, geser, selisih, hariSekolah, akhirPekan, bukanSekolah, liburPada, namaLibur, rentang } from './util.js';
import { S, tertahan, setoranSantri, santriId, santriAktif, namaMusyrif } from './store.js';
import { progres, urutBaru, aspek, pekanan, ASPEK } from './progres.js';
import { Q, KURIKULUM, bacaanH, suratKe, ayatNo, akhirJuz, teksAyat, teksJuz } from './quran.js';
import { judulTarget, statusTarget, kalimatTarget, isiTarget, isiSampai, halamanSampai, pilihanKelas, cocokKelas, namaKelas, belumHafalan, nilaiKelas, targetSantri } from './target.js';
import { ABSEN, WAKTU, pilihanAbsen, labelAbsen, teksAbsen, absenPada, absenBerlaku, kehadiran, tanggalKosong, tanggalBolong } from './absen.js';
import { bisaSimpan } from './mushaf.js';
import { grafikHafalan, grafikPekan } from './grafik.js';
import { KEG, labelHasil, PERIODE, dalamPeriode, absenPeriode, nomorSah } from './wa.js';
import { pilihanKeg } from './form.js';
import { DEMO, simulasi } from './api.js';

export const U = { cari: '', data: 'santri', periode: '7', guru: '', anak: '', banyak: 10, terkirim: {}, mode: 'auto', pwa: null, pdf: { v: '30', guru: '' }, input: null, mushaf: null, tgl: '', halaqoh: '', cariP: '', perlu: false, kelas: '' };   // keadaan tampilan
const pengurus = () => S.saya.peran === 'admin' || S.saya.peran === 'musyrif';
const jam = (ms) => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(ms);

export const NAV = {
  musyrif: [['halaqoh', 'halaqoh', 'Halaqoh'], ['laporan', 'laporan', 'Laporan'], ['akun', 'akun', 'Akun']],
  admin: [['ringkasan', 'ringkas', 'Ringkasan'], ['data', 'data', 'Data'], ['laporan', 'laporan', 'Laporan'], ['akun', 'akun', 'Akun']],
  ortu: [['progres', 'rumah', 'Progres'], ['riwayat', 'riwayat', 'Riwayat'], ['akun', 'akun', 'Akun']],
  santri: [['progres', 'rumah', 'Progres'], ['riwayat', 'riwayat', 'Riwayat'], ['akun', 'akun', 'Akun']]
};
export const statusSinkron = () => {
  const q = [...S.antre.values()], g = q.filter((x) => x.gagal).length, tahan = S.server ? q.filter(tertahan).length : 0, n = q.length - tahan;
  if (S.jamSalah) return ['galat', 'Tanggal atau jam HP ini salah. Betulkan dulu ya.'];
  if (g) return ['galat', `${g} data ditolak server, cek di Akun`];
  if (n && S.rapuh && !S.sibuk) return ['galat', `${n} data belum terkirim. Jangan tutup aplikasi dulu.`];
  if (n) return ['tunggu', S.sibuk ? `Mengirim ${n} data…` : `${n} data aman di HP, dikirim begitu online`];
  if (S.luring) return ['tunggu', `Offline. Data terakhir ${S.terakhir ? 'jam ' + jam(S.terakhir) : 'belum ada'}`];
  if (S.galat) return ['tunggu', S.galat];
  if (tahan) return ['tunggu', `${tahan} data menunggu kode server diganti`];
  return null;
};
const avatar = (s) => `<span class="ava ${s.jk === 'P' ? 'p' : ''}" aria-hidden="true">${esc(inisial(s.nama.replace(/^Contoh /, '')))}</span>`;
/** Sambutan di halaman pertama tiap akun. Ortu disapa Ayah/Bunda, nama anaknya ada di baris bawahnya. */
const salam = () => { const n = S.saya.peran === 'ortu' ? 'Ayah/Bunda' : S.saya.nama; return `<p class="salam">Assalamu'alaikum${n ? `, <b>${esc(n)}</b>` : ''}</p>`; };
/** Kalimat buat wali santri dibuat lebih hangat. Peran lain tetap membaca versi ringkasnya. */
const untukWali = (hangat, ringkas) => (S.saya.peran === 'ortu' ? hangat : ringkas);
/** Data pertama belum berhasil diambil: jangan bilang kosong. */
const belumMuat = () => (S.terakhir ? '' : `<header class="kepala">${salam()}<h1>${S.luring || S.galat ? 'Datanya belum kebuka' : 'Mengambil data…'}</h1></header><main><p class="kosong">${S.luring ? 'Internetnya belum nyambung. Dicoba lagi sendiri begitu ada sinyal.' : S.galat ? 'Server lagi sibuk. Dicoba lagi sendiri sebentar lagi.' : 'Sebentar ya.'}</p></main>`);
const lencana = (x) => `<span class="len ${x.hasil === 'Lanjut' ? 'baik' : 'ulang'}">${ikon(x.hasil === 'Lanjut' ? 'cek' : 'ulang')}${labelHasil(x)}</span>`;
/** Hari sekolah sejak setoran terakhir, hari ini ikut dihitung. 5 berarti sepekan sekolah penuh tanpa setoran. */
const lamaDiam = (x) => (x ? hariSekolah(geser(x.tgl, 1), hariIni()) : 999);
const lenAbsen = (x) => `<span class="len ${x.hadir === 'Tidak hadir' ? 'ulang' : 'biasa'}">${ikon(x.hadir === 'Tidak hadir' ? 'absen' : 'hadir')}${pilihanAbsen(x) === WAKTU ? 'Waktu kurang' : esc(x.alasan)}</span>`;
const terakhir = (id) => setoranSantri(id).slice().sort(urutBaru)[0];
/* Angka merah seperti chat yang belum dibaca: berapa hari sekolah yang belum ada catatannya. */
const bolong = (n) => (n ? `<i class="bolong" aria-hidden="true">${n > 99 ? '99+' : n}</i>` : '');
/** Admin tidak diberi angka: dia memantau lewat daftar tanggal yang belum lengkap. */
const jumlahKosong = (s) => (S.saya.peran === 'admin' ? 0 : tanggalKosong(s).length);
const tombolTambah = (s, t = '') => { const n = jumlahKosong(s); return `<button class="tambah" data-a="input" data-v="${esc(s.id)}"${t ? ` data-t="${t}"` : ''} aria-label="Input data ${esc(s.nama)}${n ? `, ${n} tanggal belum diisi` : ''}">${ikon('tambah')}${bolong(n)}</button>`; };
/** Angka di menu bawah, yaitu berapa tanggal yang belum lengkap: musyrif di Halaqoh, ortu di Riwayat. */
export const angkaNav = (r) => { const n = r === { musyrif: 'halaqoh', ortu: 'riwayat' }[S.saya.peran] ? tanggalBolong(santriAktif()).length : 0; return n ? `${bolong(n)}<span class="sr">${n} ${untukWali('hari belum ada catatannya', 'tanggal belum diisi')}. </span>` : ''; };
const judulHari = (t) => tgl(t, 'hari') + (namaLibur(t) ? ', ' + esc(namaLibur(t)) : '');
/** Kartu kecil kalau tanggal itu masuk libur yang diisi admin. */
const kartuLibur = (t) => { const l = liburPada(t); return l ? `<p class="kartu libur">${ikon('kalender')}<span><b>${esc(l.ket)}</b>${rentang(l.mulai, l.selesai)}</span></p>` : ''; };

/* ---------- masuk ---------- */
export const layarMasuk = () => `<div class="masuk"><div class="sampul"><img class="foto" src="img/mushaf.webp" alt="Mushaf terbuka, halaman Surat Al-Qadr dan Al-Bayyinah"><i class="pita"></i></div>
  <div class="lembar-masuk"><header><img class="logo" src="icons/bisa-logo.webp" alt="Logo ${esc(S.sekolah)}"><h1>Mutabaah Alquran</h1><p>${esc(S.sekolah)}</p></header>
  <form data-f="masuk">${S.habis ? '<p class="info">Sesi habis atau PIN diganti. Masuk lagi ya, setoran yang belum terkirim masih aman di HP ini.</p>' : ''}
    <label for="masuk-id" class="sr">NIS atau kode musyrif</label>${isian('akun', `<input id="masuk-id" name="id" autocapitalize="characters" autocomplete="username" required maxlength="30" placeholder="NIS atau kode musyrif" value="${S.habis && S.saya ? esc(S.saya.id) : ''}">`)}
    <label for="masuk-pin" class="sr">PIN</label>${isian('gembok', `<input id="masuk-pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" required maxlength="12" placeholder="PIN"><button type="button" data-a="intip" aria-label="Lihat PIN">${ikon('matatutup')}</button>`)}
    <p class="salah" role="alert" hidden></p><button class="utama">Masuk</button>
    <p class="kecil tengah">Ortu dan santri pakai NIS yang sama, <span class="nb">PIN-nya</span> beda. Lupa PIN? Hubungi admin sekolah.</p></form>
  ${DEMO ? `<section class="kartu demo"><h2>Mode demo: masuk sebagai</h2><p class="kecil">Semua nama dan data di sini rekaan.</p><div class="dua">${[['M01', '222222', 'Musyrif'], ['A01', '111111', 'Admin'], ['1001', '555555', 'Orang tua'], ['1001', '444444', 'Santri']].map(([i, p, t]) => `<button type="button" class="kedua" data-a="demo-masuk" data-i1="${i}" data-p="${p}">${t}</button>`).join('')}</div></section>` : ''}</div></div>`;

/* ---------- pop up Input data ---------- */
const LIPAT = [['Tidak hadir', 'absen', 'Alpha, izin, sakit'], ['Hadir tidak setor', 'hadir', 'Persiapan, ujian, belum hafal, waktu tidak cukup'], ['Setoran', 'buku', "Ziyadah, murojaah, tahsin, ujian, tasmi'"]];
export function isiInput() {
  const { id, tgl: t, buka, lain } = U.input, s = santriId(id), n = setoranSantri(id).filter((x) => x.tgl === t).length, ada = absenPada(id, t), kini = hariIni(), kosong = tanggalKosong(s).slice().reverse(), lama = kosong.some((x) => x !== t);
  const opsi = (h) => `<div class="opsi">${ABSEN[h].map(([v, j, k]) => `<button type="button" data-a="absen" data-h="${h}" data-v="${v}" aria-pressed="${!!ada && !n && ada.hadir === h && pilihanAbsen(ada) === v}"><b>${j}</b>${k ? `<small>${k}</small>` : ''}</button>`).join('')}</div>${lain === h ? `<form data-f="absen" data-h="${h}"><label for="i-lain">Alasannya</label><input id="i-lain" name="catatan" required maxlength="200" autocomplete="off" placeholder="${h === 'Tidak hadir' ? 'Misalnya acara keluarga' : 'Misalnya suara habis'}" value="${esc(ada && ada.hadir === h && pilihanAbsen(ada) === 'Lainnya' ? ada.catatan : '')}"><button class="utama">Simpan</button></form>` : ''}`;
  return `<h2>Input data ${esc(s.nama)}</h2><div class="tgl-input"><label for="i-tgl">${t === kini ? 'Hari ini' : 'Tanggal'}${namaLibur(t) ? ', ' + esc(namaLibur(t)) : ''}</label><input id="i-tgl" type="date" data-i="input-tgl" value="${t}" max="${kini}" min="${geser(kini, -365)}"></div>
    ${lama ? `<div class="kosong-tgl"><p class="kecil"><b>${kosong.length} tanggal belum diisi.</b> Pencet buat mengisi.</p><div class="cip geser">${kosong.map((x) => `<button type="button" data-a="input-hari" data-v="${x}" aria-pressed="${x === t}">${x === kini ? 'Hari ini' : tgl(x, 'singkat')}</button>`).join('')}</div></div>` : ''}
    ${n ? `<p class="info">Sudah setor ${n}x di tanggal ini, jadi otomatis tercatat hadir.</p>` : ada ? `<div class="info sebaris"><span>Tercatat: <b>${esc(teksAbsen(ada))}</b></span><button type="button" class="taut" data-a="hapus-absen" data-v="${esc(ada.id)}">Hapus</button></div>` : ''}
    ${LIPAT.map(([h, i, k], j) => `<section class="lipat ${buka === h ? 'buka' : ''}"><button type="button" data-a="lipat" data-v="${h}" aria-expanded="${buka === h}" aria-controls="lipat-${j}" ${n && j < 2 ? 'disabled' : ''}>${ikon(i)}<span><b>${h === 'Hadir tidak setor' ? 'Hadir, tidak setor' : h}</b><small>${k}</small></span>${ikon('bawah')}</button><div class="lipat-isi" id="lipat-${j}" ${buka === h ? '' : 'inert'}><div>${h === 'Setoran' ? pilihanKeg('input-keg') : opsi(h)}</div></div></section>`).join('')}
    <button class="kedua" data-a="tutup-dialog">Tutup</button>`;
}

const infoServer = () => (S.server && S.server < 5 ? `<section class="kartu demo"><h2>Kode server perlu diganti</h2><p class="kecil">${S.server < 4 ? 'Target per kelas, libur sekolah, dan angka tanggal yang belum diisi' : 'Target per kelas'} baru jalan setelah kode Apps Script diganti ke versi 5.${S.server < 3 ? ' Absen dan tasmi\' per juz juga baru masuk Sheet setelah itu, sementara datanya aman di HP yang menginput.' : ' Yang lain tetap jalan seperti biasa.'}</p></section>` : '');
/** Isian di Sheet yang dilewati aplikasi karena salah bentuk, supaya admin tahu apa yang harus dibetulkan. */
function kartuSalah() {
  const d = [...S.salah, ...Object.values(S.rusak)]; if (!d.length) return '';
  return `<section class="kartu demo"><h2>${d.length} isian di Sheet perlu dibetulkan</h2><ul class="salah-daftar">${d.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${d.length > 8 ? `<p class="kecil">Dan ${d.length - 8} lagi.</p>` : ''}</section>`;
}
/* ---------- progres satu santri (dipakai semua peran) ---------- */
function kartuHadir(id) {
  const k = kehadiran(id, geser(hariIni(), -29), hariIni()); if (!k.tercatat) return '';
  const j = [['Setor', k.setor, 'k1'], ['Tidak setor', k.tanpa, 'k2'], ['Izin', k.Izin, 'k3'], ['Sakit', k.Sakit, 'k4'], ['Alpha', k.Alpha, 'k5'], ['Lainnya', k.Lainnya, 'k6']].filter((x) => x[1]);
  return `<section class="kartu"><h2>Kehadiran 30 hari terakhir</h2><p class="kecil">Hadir ${k.hadir} dari ${k.tercatat} hari yang dicatat.</p><div class="tumpuk" aria-hidden="true">${j.map(([, n, c]) => `<i class="${c}" style="flex:${n}"></i>`).join('')}</div><div class="kunci-warna">${j.map(([t, n, c]) => `<span><i class="${c}"></i>${t} <b>${n}</b></span>`).join('')}</div></section>`;
}
const chipTarget = (t) => { const [warna, i, teks] = statusTarget(t, S.saya.peran === 'ortu'); return `<span class="len ${warna}">${ikon(i)}${teks}</span>`; };
/** Target utama dengan grafiknya. Target lain (misalnya target khusus anak) di bawahnya dengan batang, garis tegaknya posisi seharusnya hari ini. */
function kartuTarget(p) {
  const d = p.targets, wali = S.saya.peran === 'ortu'; if (!d.length) return `<section class="kartu"><h2>Ziyadah, 90 hari terakhir</h2>${grafikHafalan(p)}</section>`;
  const kepala = (t, h) => `<div class="sebaris"><${h}>${esc(judulTarget(t))}</${h}>${chipTarget(t)}</div><p class="kecil">${kalimatTarget(t, wali)}</p>`, persen = (n, t) => Math.min(100, Math.max(0, n / t.hal * 100)).toFixed(1);
  return `<section class="kartu target">${kepala(d[0], 'h2')}${d[0].awal >= d[0].hal - .05 ? `<p class="kecil">Ziyadah 90 hari terakhir:</p>${grafikHafalan({ ...p, target: null })}` : grafikHafalan(p)}${d.slice(1).map((t) => `<div class="lain">${kepala(t, 'h3')}<div class="rel jalan" role="img" aria-label="${angka(t.dapat)} dari ${angka(t.hal)} halaman, seharusnya sudah ${angka(t.mestinya)}"><i style="width:${persen(t.dapat, t)}%"></i>${t.status === 'nanti' ? '' : `<u style="left:${persen(t.mestinya, t)}%"></u>`}</div></div>`).join('')}</section>`;
}
function isiProgres(s) {
  const d = setoranSantri(s.id), p = progres(s, d), as = aspek(d), x = terakhir(s.id), lemah = as.filter((a) => a.n > 2).sort((a, b) => a.rata - b.rata)[0], tahsin = s.halaqoh === 'Tahsin' && p.hal === 0 && !p.targets.length;
  return `${x ? `<section class="kartu akhir"><h2>${x.keg === 'Ujian' ? KEG.Ujian : 'Setoran terakhir'}, ${lalu(x.tgl)}</h2><p class="besar">${bacaanH(x)}</p><div class="nilai-ringkas">${ASPEK.map((a, i) => (x.nilai[i] ? `<span class="n${x.nilai[i]}"><b>${x.nilai[i]}</b>${a}</span>` : '')).join('')}</div>${lencana(x)}${x.catatan ? `<blockquote>${esc(x.catatan)}<cite>${esc(x.namaMusyrif)}</cite></blockquote>` : ''}</section>` : `<p class="kosong kartu">${untukWali('Belum ada setoran. Nanti catatan ananda muncul di sini.', 'Belum ada setoran yang dicatat.')}</p>`}
  ${tahsin ? '' : `${kartuTarget(p)}
  <section class="kartu"><h2>Peta 30 juz</h2><div class="peta">${p.juz.map((j) => { const f = j.ada / j.dari; return `<button type="button" data-a="juz" data-v="Juz ${j.no}: ${angka(j.ada)} dari ${angka(j.dari)} halaman" class="${f > .995 ? 'penuh' : f > 0 ? 'ada' : ''}" style="--f:${(f * 100).toFixed(0)}%" aria-label="Juz ${j.no}, ${angka(j.ada)} dari ${angka(j.dari)} halaman"><span>${j.no}</span></button>`; }).join('')}</div><p class="kecil" id="ket-juz" aria-live="polite">Ketuk satu juz buat lihat jumlah halamannya.</p></section>`}
  ${kartuHadir(s.id)}
  <section class="kartu"><h2>Setoran per pekan</h2>${grafikPekan(pekanan(d))}</section>
  ${as.some((a) => a.n) ? `<section class="kartu"><h2>Rata-rata nilai 30 hari</h2>${as.map((a) => `<div class="ukur"><div><b>${a.nama}</b><span>${a.huruf}</span></div><div class="rel"><i style="width:${a.rata / 4 * 100}%"></i></div></div>`).join('')}${lemah && lemah.rata < 3.5 ? `<p class="info">${untukWali(`Yang masih perlu dilatih: ${lemah.nama.toLowerCase()}. Dibantu murojaah di rumah ya, Ayah/Bunda.`, `Paling perlu dilatih: ${lemah.nama.toLowerCase()}.`)}</p>` : ''}</section>` : ''}`;
}
const kepalaSantri = (s, atas) => { const p = progres(s, setoranSantri(s.id)), x = terakhir(s.id); return `${atas}<h1>${p.hal > 0 ? `${angka(p.jumlahJuz)} juz <small>${angka(p.hal)} halaman hafalan</small>` : x ? `${bacaanH(x)}<small>bacaan terakhir</small>` : 'Belum mulai'}</h1>`; };
export function riwayat(id, semua, ubah) {
  const d = [...setoranSantri(id), ...absenBerlaku(id)].sort(urutBaru), t = semua ? d : d.slice(0, U.banyak), tahan = (x) => (x.gagal ? ' · ditolak server' : x.antre ? ' · belum terkirim' : '');
  if (!d.length) return `<p class="kosong">${untukWali('Belum ada catatan. Nanti setoran ananda muncul di sini.', 'Belum ada catatan.')}</p>`;
  const isi = (x) => (x.hadir ? `<span><b>${x.hadir === 'Tidak hadir' ? 'Tidak hadir' : 'Hadir, tidak setor'}</b><small>${esc(labelAbsen(x))}${tahan(x)}</small>${x.catatan && x.alasan !== 'Lainnya' ? `<small class="cat">${esc(x.catatan)}</small>` : ''}</span>${lenAbsen(x)}`
    : `<span><b>${bacaanH(x)}</b><small>${KEG[x.keg]} · ${x.nilai.map((n) => n || '-').join(' ')}${tahan(x)}</small>${x.catatan ? `<small class="cat">${esc(x.catatan)}</small>` : ''}</span>${lencana(x)}`);
  return `<div class="daftar">${t.map((x) => `<${ubah ? `button type="button" data-a="${x.hadir ? 'lihat-absen' : 'lihat'}" data-v="${esc(x.id)}"` : 'div'} class="setoran"><span class="tgl"><b>${tgl(x.tgl).split(' ')[0]}</b>${tgl(x.tgl).split(' ')[1]}</span>${isi(x)}</${ubah ? 'button' : 'div'}>`).join('')}</div>${t.length < d.length ? `<button class="kedua penuh" data-a="lebih">Tampilkan ${Math.min(20, d.length - t.length)} lagi</button>` : ''}`;
}
export function layarDetail(id) {
  const s = santriId(id); if (!s) return `<header class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><h1>Santri</h1></header><main><p class="kosong">Santri tidak ditemukan di akun ini.</p></main>`;
  return `<header class="kepala">${`<div class="atas"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><div><b>${esc(s.nama)}</b><p>Kelas ${esc(s.kelas || '-')} · ${s.halaqoh} · ${esc(namaMusyrif(s.musyrif))}</p></div></div>`}${kepalaSantri(s, '')}
    <div class="tombol3"><button data-a="input" data-v="${esc(id)}">${ikon('tambah')}Input data${bolong(jumlahKosong(s))}</button><button data-a="wa" data-v="${esc(id)}">${ikon('laporan')}Laporan WA</button><button data-a="target" data-v="${esc(id)}">${ikon('target')}Target</button></div></header>
  <main class="lebar">${isiProgres(s)}<section class="riwayat"><h2 class="judul">Riwayat</h2>${riwayat(id, false, true)}</section></main>`;
}
const anak = () => santriId(U.anak) || santriId(S.saya.id) || S.santri[0];
const pilihAnak = () => (S.santri.length > 1 ? `<div class="cip terang">${S.santri.map((s) => `<button data-a="anak" data-v="${esc(s.id)}" aria-pressed="${s === anak()}">${esc(s.nama)}${bolong(jumlahKosong(s))}</button>`).join('')}</div>` : '');
/** Ortu: tanggal yang belum diisi musyrif, sampai kemarin. */
const kartuKosong = (s) => { const d = S.saya.peran === 'ortu' ? tanggalKosong(s).slice().reverse() : []; return d.length ? `<section class="kartu"><h2>${d.length} hari belum ada catatannya</h2><div class="cip mati">${d.slice(0, 15).map((t) => `<span>${tgl(t, 'singkat')}</span>`).join('')}${d.length > 15 ? `<span>${d.length - 15} lagi</span>` : ''}</div><p class="kecil">Mohon ditunggu ya, Ayah/Bunda. Begitu musyrif mengisinya, catatan ananda muncul di sini dan angka merahnya hilang sendiri.</p></section>` : ''; };
export function layarProgres() {
  const s = anak(); if (!s) return belumMuat() || `<header class="kepala"><h1>${esc(S.saya.nama)}</h1></header><main><p class="kosong">${untukWali('Data ananda belum ketemu. Coba hubungi admin sekolah ya.', 'Data santri tidak ditemukan. Hubungi admin sekolah.')}</p></main>`;
  return `<header class="kepala">${salam()}${pilihAnak()}<p>${S.saya.peran === 'santri' ? '' : `Ananda ${esc(s.nama)} · `}Kelas ${esc(s.kelas || '-')}</p>${kepalaSantri(s, '')}</header><main class="lebar">${kartuLibur(hariIni())}${isiProgres(s)}</main>`;
}
export function layarRiwayat() { const s = anak(); if (!s) return layarProgres(); const n = setoranSantri(s.id).length; return `<header class="kepala">${pilihAnak()}<p>${esc(s.nama)}</p><h1>${n ? `Sudah ${n} setoran` : 'Belum ada setoran'}</h1></header><main>${kartuKosong(s)}${riwayat(s.id, false, false)}</main>`; }

/** Pengaman terakhir kalau satu layar gagal digambar: jangan sampai kosong. */
export const layarGagal = () => '<header class="kepala"><p>Mutabaah Alquran</p><h1>Halaman ini gagal dibuka</h1></header><main><p class="kosong">Datanya tetap aman. Coba buka ulang, atau pindah ke menu lain dulu.</p><button class="utama" data-a="muat-ulang">Buka ulang aplikasi</button></main>';

/* ---------- laporan WA ---------- */
export const kunciKirim = (id) => `${id}|${U.periode}|${hariIni()}`;
export function layarLaporan() {
  if (!S.terakhir) return belumMuat();
  const semua = santriAktif().filter((s) => !U.guru || s.musyrif === U.guru).map((s) => ({ s, n: dalamPeriode(s.id, U.periode).length, a: absenPeriode(s.id, U.periode).length })), d = semua.filter((x) => x.n || x.a), nol = semua.filter((x) => !x.n && !x.a), kirim = d.filter((x) => U.terkirim[kunciKirim(x.s.id)]).length;
  return `<header class="kepala"><p>Laporan ke orang tua</p><h1>${d.length ? (kirim === d.length ? 'Semua laporan sudah dibuka' : `${d.length - kirim} laporan siap dikirim`) : 'Belum ada yang bisa dilaporkan'}</h1></header>
  <main><div class="seg">${PERIODE.map(([v, t]) => `<button data-a="periode" data-v="${v}" aria-pressed="${U.periode === v}">${t}</button>`).join('')}</div>
  ${S.saya.peran === 'admin' ? `<select data-i="guru" aria-label="Saring musyrif"><option value="">Semua musyrif</option>${S.musyrif.map((m) => `<option value="${esc(m.id)}" ${U.guru === m.id ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select><button class="kedua penuh" data-a="pdf">${ikon('unduh')}Unduh laporan PDF</button>` : ''}
  ${d.length ? `<div class="daftar">${d.map(({ s, n, a }) => { const k = U.terkirim[kunciKirim(s.id)]; return `<div class="baris"><button data-a="wa" data-v="${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${[n ? `${n} setoran` : '', a ? `${a} catatan absen` : '', !nomorSah(s.wa) && !DEMO && !S.latihan ? 'nomor WA ortu belum ada' : ''].filter(Boolean).join(' · ')}</small></span>${k ? `<em class="len baik">${ikon('cek')}Dibuka ${jam(k)}</em>` : '<em class="kirim">Kirim</em>'}</button></div>`; }).join('')}</div>` : '<p class="kosong">Belum ada setoran atau absen di periode ini.</p>'}
  ${nol.length ? `<p class="kecil tengah">${nol.length} santri belum punya catatan di periode ini: ${nol.map((x) => esc(x.s.nama)).join(', ')}.</p>` : ''}</main>`;
}

/* ---------- halaman utama: Halaqoh buat musyrif, Ringkasan buat admin. Dibuka di hari ini, bisa mundur ke hari lain ---------- */
/** Santri yang lagi ditampilkan di halaman utama, ikut saringan halaqoh. */
export const santriPantau = () => dataPantau(hariPantau()).map((o) => o.s);
export const hariPantau = () => { const k = hariIni(); return U.tgl && U.tgl < k ? U.tgl : k; };
const KELOMPOK = [['belum', 'Belum diinput'], ['absen', 'Tidak hadir'], ['tanpa', 'Hadir, tidak setor'], ['setor', 'Sudah setor']];
const kelola = () => S.saya.peran === 'admin';
const guruAktif = () => (kelola() ? S.musyrif.filter((m) => santriAktif().some((s) => s.musyrif === m.id)) : []);
const dataPantau = (t) => {
  const guru = guruAktif(), ada = (s) => guru.some((m) => m.id === s.musyrif);
  return santriAktif().filter((s) => !U.halaqoh || !guru.length || (U.halaqoh === '-' ? !ada(s) : s.musyrif === U.halaqoh)).map((s) => { const x = setoranSantri(s.id).filter((y) => y.tgl === t).sort(urutBaru), a = absenPada(s.id, t); return { s, x, a, j: x.length ? 'setor' : !a ? 'belum' : a.hadir === 'Tidak hadir' ? 'absen' : 'tanpa' }; });
};
/** Mundur atau maju satu hari, akhir pekan dan libur yang tidak ada catatannya dilewati. */
export function geserPantau(n) {
  const kini = hariIni(), ada = new Set(santriAktif().flatMap((s) => [...setoranSantri(s.id), ...absenBerlaku(s.id)]).map((x) => x.tgl)); let t = hariPantau(), i = 0;
  do { t = geser(t, n); i++; } while (i < 90 && t < kini && bukanSekolah(t) && !ada.has(t));
  U.tgl = t < kini ? t : '';
}
const cincin = (t, n, N, w = '') => `<div class="cincin" role="img" aria-label="${t} ${n} dari ${N} santri"${w ? ` style="--w:${w}"` : ''}><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26"/>${n ? `<circle class="isi" cx="30" cy="30" r="26" pathLength="100" stroke-dasharray="${(n / N * 100).toFixed(1)} 100"/>` : ''}</svg><div><span>${t}</span><b>${n}<small>/${N}</small></b></div></div>`;
const namaHalaqoh = (s) => esc(namaMusyrif(s.musyrif) === '-' ? 'Belum ada musyrif' : namaMusyrif(s.musyrif));
/** Setoran terakhir dalam satu baris, dipakai buat santri yang belum diinput. */
const barisTerakhir = (s) => { const x = terakhir(s.id); return x ? `${x.keg === 'Ujian' ? 'Ujian ' : ''}${bacaanH(x)} · ${x.hasil === 'Ulangi' ? (x.keg === 'Ujian' ? 'belum lulus · ' : 'ulangi · ') : ''}<span class="nb">${lalu(x.tgl)}</span>` : `Kelas ${esc(s.kelas || '-')} · belum ada setoran`; };
/** Admin: per halaqoh, sudah berapa yang diinput. Yang belum punya musyrif ikut ditulis supaya kelihatan. */
function kartuPerHalaqoh(semua, t) {
  const guru = guruAktif(), pekan = geser(hariIni(), -6), ada = (o) => guru.some((m) => m.id === o.s.musyrif), lepas = semua.filter((o) => !ada(o)); if (U.halaqoh || guru.length + !!lepas.length < 2) return lepas.length && !guru.length ? `<p class="info">${lepas.length} santri belum punya musyrif. Atur di menu Data.</p>` : '';
  const baris = (id, nama, k) => { const b = k.filter((o) => o.j !== 'belum').length, n = k.filter((o) => { const x = terakhir(o.s.id); return x && x.tgl >= pekan; }).length; return `<button class="ukur" data-a="halaqoh" data-v="${esc(id)}"><div><b>${esc(nama)}</b><span>${b} dari ${k.length}</span></div><div class="rel"><i style="width:${b / k.length * 100}%"></i></div>${t === hariIni() ? `<small>${n} santri setor dalam 7 hari terakhir</small>` : ''}</button>`; };
  return `<section class="kartu per-halaqoh"><h2>Sudah diinput per halaqoh</h2>${guru.map((m) => baris(m.id, m.nama, semua.filter((o) => o.s.musyrif === m.id))).join('')}${lepas.length ? baris('-', 'Belum ada musyrif', lepas) : ''}</section>`;
}
/** Santri dikelompokkan menurut target utamanya. Yang belum punya target atau targetnya belum mulai tidak dihitung. */
export const STATUS = [['lebih', 'Melebihi', 'k1'], ['sesuai', 'Sesuai', 'k2'], ['kurang', 'Tertinggal', 'k4']];
export function kelompokTarget(santri, id = '') {
  const k = { lebih: [], sesuai: [], kurang: [] };
  const satu = id && S.targetKelas.find((x) => x.id === id), lewat = satu && satu.selesai < hariIni();     // yang sudah lewat: hasil akhirnya, walaupun kelasnya sudah punya target baru
  santri.forEach((s) => { const p = progres(s, setoranSantri(s.id)), t = lewat ? nilaiKelas(satu, s, p) : id ? p.targets.find((x) => x.id === id) : p.targets[0]; if (t && k[t.status]) k[t.status].push({ s, t }); });
  k.kurang.sort((a, b) => b.t.kurangnya - a.t.kurangnya); k.n = k.lebih.length + k.sesuai.length + k.kurang.length; return k;
}
const batangTarget = (k) => `<div class="tumpuk" aria-hidden="true">${STATUS.filter(([v]) => k[v].length).map(([v, , c]) => `<i class="${c}" style="flex:${k[v].length}"></i>`).join('')}</div><div class="kunci-warna">${STATUS.map(([v, t, c]) => `<span><i class="${c}"></i>${t} <b>${k[v].length}</b></span>`).join('')}</div>`;
function kartuStatus(santri) { const k = kelompokTarget(santri); return k.n ? `<section class="kartu"><div class="sebaris"><h2>Target hafalan</h2><button class="taut" data-a="status-target">Lihat santrinya</button></div>${batangTarget(k)}</section>` : ''; }
/** Isi pop up: siapa yang tertinggal, sesuai, dan melebihi target. */
export function daftarStatus(k) {
  return STATUS.slice().reverse().map(([v, judul]) => (k[v].length ? `<h3 class="judul">${v === 'kurang' ? judul : judul + ' target'} <span>${k[v].length}</span></h3><div class="daftar">${k[v].map(({ s, t }) => `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${angka(t.dapat)} dari ${angka(t.hal)} halaman${v === 'kurang' ? `, ${t.lewat ? 'kurang' : 'tertinggal'} ${angka(t.kurangnya)}` : v !== 'lebih' ? '' : !t.tercapai ? `, lebih cepat ${angka(t.beda)}` : t.lebihnya > t.tol ? `, lebih ${angka(t.lebihnya)}` : ', sudah tercapai'}</small></span>${ikon('kanan')}</a></div>`).join('')}</div>` : '')).join('');
}
/** Admin: santri yang lama tidak setor atau tertinggal target, tiga teratas dulu. */
function kartuPerlu(santri) {
  const kini = hariIni(), info = santri.map((s) => { const x = terakhir(s.id); return { s, x, t: progres(s, setoranSantri(s.id)).targets.filter((y) => y.kurangnya > 2), diam: lamaDiam(x) }; });
  const perlu = info.filter((i) => i.diam >= 5 || i.t.length).sort((a, b) => b.diam - a.diam), tampil = U.perlu ? perlu : perlu.slice(0, 3);
  const sebab = (id) => { const a = absenBerlaku(id, geser(kini, -6)).sort((x, y) => (x.tgl < y.tgl ? 1 : -1))[0]; return a ? `, terakhir ${esc(a.alasan === 'Lainnya' ? labelAbsen(a) : a.alasan.toLowerCase())}` : ''; };
  return `<section class="perlu"><h2 class="judul">Perlu perhatian <span>${perlu.length}</span></h2>${perlu.length ? `<div class="daftar">${tampil.map(({ s, x, t, diam }) => `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${[diam >= 5 ? (x ? `Tidak setor ${diam} hari sekolah` : 'Belum pernah setor') + sebab(s.id) : '', ...t.map((y) => `${y.lewat ? 'kurang' : 'tertinggal'} ${angka(y.kurangnya)} hal dari target${y.jenis === 'kelas' ? ' kelas' : y.sendiri ? '' : ' khusus'}`)].filter(Boolean).join(' · ')}</small></span>${ikon('kanan')}</a></div>`).join('')}</div>${perlu.length > tampil.length ? `<button class="kedua penuh" data-a="perlu">Tampilkan ${perlu.length - tampil.length} lagi</button>` : ''}` : '<p class="kosong">Semua santri rutin setor dan sesuai target.</p>'}</section>`;
}
/** Semua yang ada di bawah pilihan tanggal dan kolom cari. Dipisah supaya bisa diganti di tempat waktu data baru masuk atau santri dicari. */
export function isiPantau() {
  const kini = hariIni(), t = hariPantau(), q = U.cariP.trim().toLowerCase(), libur = bukanSekolah(t), semua = dataPantau(t), N = semua.length, n = (j) => semua.filter((o) => o.j === j).length, santri = semua.map((o) => o.s);
  const d = semua.filter(({ s }) => !q || [s.nama, s.id, s.kelas].join(' ').toLowerCase().includes(q));
  const lamaDulu = (k) => { const x = new Map(k.map((o) => [o, (terakhir(o.s.id) || {}).tgl || ''])); return k.sort((a, b) => (x.get(a) < x.get(b) ? -1 : +(x.get(a) > x.get(b)))); };   // yang paling lama tidak setor di atas
  const isi = ({ s, x, a }) => (x.length ? x.map((z) => `${KEG[z.keg]} ${bacaanH(z)}, nilai ${z.nilai[0]}, ${labelHasil(z).toLowerCase()}`).join('<br>') : a ? esc(labelAbsen(a) + (a.catatan && a.alasan !== 'Lainnya' ? ': ' + a.catatan : '')) : barisTerakhir(s));
  const daftar = `<div>${KELOMPOK.map(([j, judul]) => { const k = d.filter((o) => o.j === j); if (j === 'belum') lamaDulu(k); return k.length ? `<section><h2 class="judul">${j === 'belum' && libur ? 'Belum ada catatan' : judul} <span>${k.length}</span></h2><div class="daftar">${k.map((o) => `<div class="baris"><a href="#detail-${esc(o.s.id)}">${avatar(o.s)}<span><b>${esc(o.s.nama)}</b><small>${kelola() && !U.halaqoh ? namaHalaqoh(o.s) + '<br>' : ''}${isi(o)}</small></span></a>${tombolTambah(o.s, t)}</div>`).join('')}</div></section>` : ''; }).join('') || `<p class="kosong">${q ? 'Tidak ketemu.' : 'Belum ada santri di halaqoh ini.'}</p>`}${q || kelola() || t !== kini ? '' : kartuStatus(santri)}</div>`;
  if (q) return daftar;
  const kosong = tanggalBolong(santri), bolongLama = kosong.length && (t !== kini || kosong.some(([x]) => x !== kini));   // kalau cuma hari ini yang belum lengkap, daftarnya sudah kelihatan di bawah
  return `<div>${kelola() ? infoServer() + kartuSalah() : ''}${kartuLibur(t)}${N ? `<div class="cincin4">${cincin('Sudah diinput', N - n('belum'), N)}${cincin('Setor', n('setor'), N)}${cincin('Hadir, tidak setor', n('tanpa'), N, '#74aef4')}${cincin('Tidak hadir', n('absen'), N, '#d9820a')}</div>` : ''}
  ${bolongLama ? `<section class="belum-lengkap"><h2>${kosong.length} tanggal<br>belum lengkap</h2><div class="cip geser">${kosong.slice(0, 40).map(([x, k]) => `<button data-a="pantau-hari" data-v="${x}" aria-pressed="${x === t}">${x === kini ? 'Hari ini' : tgl(x, 'singkat')}<i class="bolong">${k}</i><span class="sr"> santri belum diinput</span></button>`).join('')}</div></section>` : ''}
  ${kelola() ? kartuPerHalaqoh(semua, t) + (t === kini ? kartuStatus(santri) + kartuPerlu(santri) : '') : ''}</div>${daftar}`;
}
export function layarUtama() {
  if (!S.terakhir) return belumMuat();
  const kini = hariIni(), t = hariPantau(), guru = guruAktif(), libur = bukanSekolah(t), tanpa = kelola() && santriAktif().some((s) => !guru.some((m) => m.id === s.musyrif));
  if (!santriAktif().length) return `<header class="kepala">${salam()}<h1>${kelola() ? 'Belum ada santri' : 'Halaqoh masih kosong'}</h1></header><main>${kelola() ? infoServer() + kartuSalah() : ''}<p class="kosong">${kelola() ? 'Mulai dari menu Data: tambah musyrif, lalu santri.' : 'Admin belum menaruh santri di halaqoh ini.'}</p></main>`;
  if (U.halaqoh && !(U.halaqoh === '-' ? tanpa : guru.some((m) => m.id === U.halaqoh))) U.halaqoh = '';
  const d = dataPantau(t), N = d.length, beres = d.filter((o) => o.j !== 'belum').length, pekan = geser(kini, -6), hariKini = t === kini, tambah = (a, z) => d.reduce((n, { s }) => n + progres(s, setoranSantri(s.id)).antara(a, z), 0);
  const setorPekan = kelola() && hariKini ? d.reduce((n, { s }) => n + setoranSantri(s.id).filter((x) => x.tgl >= pekan && x.tgl <= kini).length, 0) : 0, hal = tambah(setorPekan ? pekan : t, t);
  const kecil = setorPekan ? `7 hari: ${setorPekan} setoran, ${angka(hal)} hal baru` : hal >= 0.05 ? `Ziyadah ${angka(hal)} halaman` : '', pilih = [['', 'Semua'], ...guru.map((m) => [m.id, m.nama]), ...(tanpa && guru.length ? [['-', 'Belum ada musyrif']] : [])];
  const judul = libur ? (beres ? `${beres} santri diinput${hariKini ? ' hari ini' : ''}` : hariKini ? 'Hari ini libur' : 'Tidak ada catatan') : beres === N ? 'Semua santri sudah diinput' : `${beres} dari ${N} santri sudah diinput`;
  return `<header class="kepala">${salam()}<h1>${judul}${kecil ? `<small>${kecil}</small>` : ''}<small class="segar ${S.luring || S.galat ? 'mati' : ''}"><i></i>${S.luring ? 'Offline, data' : 'Diperbarui'} jam ${jam(S.terakhir)}</small></h1>${kelola() ? `<button class="pil" data-a="pdf" aria-label="Unduh laporan PDF">${ikon('unduh')}PDF</button>` : ''}</header>
  <main${kelola() ? ' class="lebar"' : ''}><div class="pilih-tgl"><button data-a="pantau-geser" data-v="-1" aria-label="Hari sebelumnya">${ikon('kiri')}</button><label>${ikon('kalender')}<span>${hariKini ? 'Hari ini · ' : ''}${tgl(t, t.slice(0, 4) === kini.slice(0, 4) ? 'singkat' : 'sedang')}</span><input type="date" data-i="pantau-tgl" value="${t}" max="${kini}" aria-label="Pilih tanggal"></label><button data-a="pantau-geser" data-v="1" aria-label="Hari berikutnya" ${hariKini ? 'disabled' : ''}>${ikon('kanan')}</button></div>
  <div class="bukan-kini" ${hariKini ? 'hidden' : ''}><span>Ini data <b>${judulHari(t)}</b></span><button data-a="pantau-hari" data-v="${kini}">Ke hari ini</button></div>
  ${pilih.length > 2 ? `<div class="cip geser halaqoh" role="group" aria-label="Halaqoh">${pilih.map(([v, x]) => `<button data-a="halaqoh" data-v="${esc(v)}" aria-pressed="${U.halaqoh === v}">${esc(x)}</button>`).join('')}</div>` : ''}
  ${santriAktif().length > (kelola() ? 8 : 15) ? `<div class="cari">${ikon('cari')}<input id="cari" data-i="cari-pantau" type="search" placeholder="Cari nama santri" aria-label="Cari santri" value="${esc(U.cariP)}"></div>` : ''}
  <div id="isi-pantau">${isiPantau()}</div></main>`;
}

/* ---------- admin: libur sekolah ---------- */
const CONTOH_LIBUR = ['Libur semester', 'Idulfitri', 'Tanggal merah', 'Ujian sekolah', 'Rihlah'];
/** Berapa hari Senin–Jumat yang jadi libur. */
export const hariKerja = (a, z) => { let n = 0; for (let t = a, i = 0; t <= z && i < 400; t = geser(t, 1), i++) if (!akhirPekan(t)) n++; return n; };
export function kenaLibur(a, z) {
  if (!a) return 'Sabtu–Minggu sudah otomatis libur, tidak perlu dicatat.';
  if (z && z < a) return 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
  const n = hariKerja(a, z || a), sehari = !z ? ' Lebih dari sehari? Isi tanggal selesainya.' : '';
  return (n ? `${n} hari sekolah jadi libur.` : 'Itu Sabtu–Minggu, sudah otomatis libur.') + sehari;
}
export const formLibur = (l, p) => `<form data-f="libur" data-id="${esc(l.id || '')}"><label for="${p}-ket">Libur apa?</label><input id="${p}-ket" name="ket" required maxlength="60" autocomplete="off" placeholder="Misalnya Libur semester" value="${esc(l.ket || '')}"><div class="cip kecil-cip geser">${CONTOH_LIBUR.map((x) => `<button type="button" data-a="isi-ket" data-v="${x}">${x}</button>`).join('')}</div>
  <div class="dua"><div><label for="${p}-a">Mulai</label><input id="${p}-a" name="mulai" type="date" required data-i="libur-tgl" value="${l.mulai || ''}"></div><div><label for="${p}-z">Selesai</label><input id="${p}-z" name="selesai" type="date" data-i="libur-tgl" value="${l.selesai || ''}"></div></div><p class="kecil kena">${kenaLibur(l.mulai, l.selesai)}</p><p class="salah" role="alert" hidden></p>${l.id ? `<div class="dua"><button type="button" class="kedua bahaya" data-a="hapus-libur" data-v="${esc(l.id)}">${ikon('hapus')}Hapus</button><button class="utama">Simpan</button></div>` : '<button class="utama">Simpan libur</button>'}</form>`;
function isiLibur() {
  if (S.server < 4) return infoServer();
  const kini = hariIni(), d = S.libur.slice().sort((a, b) => (a.selesai < kini) - (b.selesai < kini) || (a.selesai < kini ? (a.mulai < b.mulai ? 1 : -1) : a.mulai < b.mulai ? -1 : 1));
  const baris = (l) => { const lewat = l.selesai < kini, k = l.id ? 'button' : 'div'; return `<${k} class="setoran ${lewat ? 'redup' : ''}" ${l.id ? `type="button" data-a="libur" data-v="${esc(l.id)}"` : ''}><span class="tgl"><b>${tgl(l.mulai).split(' ')[0]}</b>${tgl(l.mulai).split(' ')[1]}</span><span><b>${esc(l.ket)}</b><small>${rentang(l.mulai, l.selesai)}<br>${hariKerja(l.mulai, l.selesai)} hari sekolah${l.id ? '' : ' · diisi di Sheet, ubahnya di sana'}</small></span>${lewat ? '' : `<span class="len ${l.mulai <= kini ? 'baik' : 'biasa'}">${l.mulai <= kini ? ikon('cek') + 'Berjalan' : 'Nanti'}</span>`}</${k}>`; };
  return `<section class="kartu"><h2>Tambah libur</h2>${formLibur({}, 'b')}</section>
  ${d.length ? `<div class="daftar">${d.map(baris).join('')}</div>` : '<p class="kosong">Belum ada libur yang dicatat.</p>'}
  <section class="kartu"><h2>Tanggal mulai dipakai</h2><p class="kecil">Angka merah cuma mengingatkan hari yang terlewat sejak tanggal ini. Sebelum itu aplikasinya belum dipakai, jadi diabaikan. Biasanya tidak perlu diubah.</p><form data-f="hitung"><div class="satu-baris"><input type="date" name="tgl" required value="${S.hitung}" aria-label="Tanggal mulai dipakai"><button class="utama">Simpan</button></div><p class="salah" role="alert" hidden></p></form></section>`;
}

/* ---------- isian target: dipakai target kelas (admin) dan target khusus anak ---------- */
const akhirBulan = (t) => geser(geser(t.slice(0, 8) + '28', 4).slice(0, 8) + '01', -1);
/** Pilihan cepat masa target. Tanggalnya tetap bisa diubah. Target khusus anak dihitung sejak hari ini, bukan dari awal bulan yang sudah lewat. */
export function masaTarget(anak = false) {
  const k = hariIni(), y = +k.slice(0, 4), ganjil = +k.slice(5, 7) > 6, senin = geser(k, -((new Date(k).getUTCDay() + 6) % 7)), bln = k.slice(0, 8) + '01', depan = geser(akhirBulan(k), 1);
  const s1 = (t) => [`${t}-07-01`, `${t}-12-31`], s2 = (t) => [`${t}-01-01`, `${t}-06-30`];
  const d = { 'Semester ini': ganjil ? s1(y) : s2(y), 'Semester depan': ganjil ? s2(y + 1) : s1(y), 'Bulan ini': [bln, akhirBulan(k)], 'Bulan depan': [depan, akhirBulan(depan)], 'Pekan ini': [senin, geser(senin, 4)], 'Pekan depan': [geser(senin, 7), geser(senin, 11)] };
  if (anak) Object.values(d).forEach((m) => { if (m[0] < k) m[0] = k < m[1] ? k : m[1]; });
  return d;
}
/** Masa yang disarankan: yang sedang jalan, kecuali sisanya tinggal sedikit. */
const saranMasa = (a, b, sisa, anak) => { const m = masaTarget(anak); return selisih(hariIni(), m[a][1]) >= sisa ? m[a] : m[b]; };
const pilihMasa = (d, t, anak) => { const m = masaTarget(anak); return `<div class="cip kecil-cip geser">${d.map((x) => `<button type="button" data-a="t-masa" data-v="${x}" aria-pressed="${m[x][0] === t.mulai && m[x][1] === t.selesai}">${x}</button>`).join('')}</div>`; };
export function isianTarget(t, p, masa) {
  const surat = S.server >= 5 && !t.hal, i = t.sampai ? suratKe(t.sampai) : -1;
  return `<input type="hidden" name="cara" value="${surat ? 'surat' : 'hal'}">${S.server >= 5 ? `<div class="seg" role="group" aria-label="Cara mengisi target"><button type="button" data-a="t-cara" data-v="surat" aria-pressed="${surat}">Sampai surat</button><button type="button" data-a="t-cara" data-v="hal" aria-pressed="${!surat}">Jumlah halaman</button></div>` : ''}
    <div class="cara" data-cara="surat" ${surat ? '' : 'hidden'}><div class="cip kecil-cip geser">${KURIKULUM.map((j) => `<button type="button" data-a="t-juz" data-v="${j}" aria-pressed="${t.sampai === akhirJuz(j)}">Juz ${j}</button>`).join('')}</div><div class="manual"><label for="${p}-s">Sampai surat dan ayat</label><select id="${p}-s" name="surat" data-i="t-surat"><option value="">Pilih surat</option>${Q.surat.map((x, n) => `<option value="${n}" ${n === i ? 'selected' : ''}>${n + 1}. ${esc(x[0])}</option>`).join('')}</select><input name="ayat" type="number" inputmode="numeric" min="1" value="${t.sampai ? ayatNo(t.sampai) : ''}" placeholder="Ayat" aria-label="Sampai ayat" data-i="t-isi"></div></div>
    <div class="cara" data-cara="hal" ${surat ? 'hidden' : ''}><label for="${p}-h">Berapa halaman</label><input id="${p}-h" name="hal" inputmode="decimal" autocomplete="off" maxlength="5" value="${t.hal ? angka(t.hal) : ''}" placeholder="Misalnya 20, kira-kira 1 juz" data-i="t-isi"></div>
    <div class="cara"><b class="nama-isian">Masa target</b>${pilihMasa(masa, t, p === 't')}</div><div class="dua"><div><label for="${p}-a">Mulai</label><input id="${p}-a" name="mulai" type="date" value="${t.mulai || ''}" data-i="t-isi"></div><div><label for="${p}-z">Selesai</label><input id="${p}-z" name="selesai" type="date" value="${t.selesai || ''}" data-i="t-isi"></div></div>`;
}
/** Kalimat di bawah isian, langsung menghitung apa yang barusan diisi. `s`: target khusus santri ini. */
export function kenaTarget(t, s) {
  if (!t.hal && !t.sampai) return s ? 'Kosongkan kalau tidak perlu target khusus.' : 'Isi salah satu saja: sampai surat mana, atau berapa halaman. Yang satunya dihitung otomatis.';
  const sah = t.mulai && t.selesai && t.selesai >= t.mulai, hari = sah ? hariSekolah(t.mulai, t.selesai) : 0, kini = hariIni();
  const x = s && targetSantri({ ...s, kelas: '', target: { hal: 0, sampai: 0, ...t, ...(sah ? {} : { mulai: kini, selesai: kini }) } }, progres(s, setoranSantri(s.id))).at(-1), perlu = x ? Math.max(0, x.hal - x.awal) : t.hal || 0;
  const isi = t.sampai ? `${angka(halamanSampai(t.sampai))} halaman: ${isiSampai(t.sampai)}.${x ? (perlu < .05 ? ' Semuanya sudah hafal.' : ` ${s.nama} perlu tambah ${angka(perlu)} halaman.`) : ''}` : x ? `Tambah ${angka(t.hal)} halaman, kira-kira sampai ${teksAyat(x.ujung)}.` : `Tiap santri menambah ${angka(t.hal)} halaman dari posisinya masing-masing.`;
  return `${isi}${sah ? ` Ada ${hari} hari sekolah${perlu >= .05 && hari >= 5 ? `, jadi sekitar ${angka(perlu / hari * 5)} halaman per pekan` : ''}.` : t.mulai && t.selesai ? ' Tanggal selesai tidak boleh sebelum tanggal mulai.' : ''}`;
}
export function formTargetKelas(t, p) {
  const kelas = pilihanKelas(santriAktif()), kini = t.kelas || U.kelas || (kelas[0] || [''])[0], d = t.kelas && !kelas.some(([v]) => v === t.kelas) ? [[t.kelas, t.kelas], ...kelas] : kelas;
  if (!d.length) return '<p class="kecil">Kelas santrinya belum diisi. Isi dulu di tab Santri, lalu targetnya bisa dibuat di sini.</p>';
  return `<form data-f="target-kelas" data-id="${esc(t.id || '')}"><div class="cara"><b class="nama-isian">Kelas</b><div class="cip" role="group" aria-label="Kelas">${d.map(([v, k]) => `<button type="button" data-a="t-kelas" data-v="${esc(v)}" aria-pressed="${v === kini}">${esc(k)}</button>`).join('')}</div></div><input type="hidden" name="kelas" value="${esc(kini)}">
    ${isianTarget(t, p, ['Semester ini', 'Semester depan', 'Bulan ini', 'Bulan depan'])}<p class="kecil kena" aria-live="polite">${kenaTarget(t)}</p><p class="salah" role="alert" hidden></p>${t.id ? `<div class="dua"><button type="button" class="kedua bahaya" data-a="hapus-target-kelas" data-v="${esc(t.id)}">${ikon('hapus')}Hapus</button><button class="utama">Simpan</button></div>` : '<button class="utama">Simpan target</button>'}</form>`;
}
/** Isian baru: masanya sudah terisi semester yang sedang jalan, atau semester depan kalau sisanya tinggal sebulan. */
export const targetBaru = () => { const [mulai, selesai] = saranMasa('Semester ini', 'Semester depan', 30); return { mulai, selesai }; };
/** Target khusus satu anak, dibuka dari halaman santri. Juz awalnya sekalian bisa dibetulkan di sini. */
export function formTargetSantri(s) {
  const ada = s.target.hal || s.target.sampai, [mulai, selesai] = saranMasa('Bulan ini', 'Bulan depan', 7, true), t = ada ? s.target : { mulai, selesai }, umum = progres(s, setoranSantri(s.id)).targets.find((x) => x.jenis === 'kelas');
  return `<h2>Target khusus ${esc(s.nama)}</h2><p class="kecil">${umum ? `${esc(judulTarget(umum))}: ${isiTarget(umum)}, ${rentang(umum.mulai, umum.selesai)}. Isi di bawah kalau anaknya perlu target tambahan yang beda.` : 'Cuma berlaku buat anak ini.'}</p><form data-f="target"><input type="hidden" name="id" value="${esc(s.id)}">
    ${isianTarget(t, 't', ['Pekan ini', 'Pekan depan', 'Bulan ini', 'Bulan depan', 'Semester ini', 'Semester depan'])}<p class="kecil kena" aria-live="polite">${esc(kenaTarget(t, s))}</p><details class="lipat-juz"><summary><span>Juz yang sudah hafal dari awal: <b>${s.juzAwal.length ? teksJuz(s.juzAwal).replace('Juz ', '') : 'belum ada'}</b></span></summary>${gridJuz(s.juzAwal)}</details><p class="salah" role="alert" hidden></p><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Simpan</button></div></form>${ada ? `<button class="kedua penuh bahaya" data-a="hapus-target" data-v="${esc(s.id)}">${ikon('hapus')}Hapus target khusus</button>` : ''}`;
}
function layarTarget() {
  if (S.server < 5) return infoServer();
  const kini = hariIni(), urut = (t) => (t.mulai <= kini && t.selesai >= kini ? 0 : t.mulai > kini ? 1 : 2), santri = santriAktif();
  const d = S.targetKelas.slice().sort((a, b) => urut(a) - urut(b) || (urut(a) === 2 ? (a.selesai < b.selesai ? 1 : -1) : a.mulai < b.mulai ? -1 : a.mulai > b.mulai ? 1 : 0) || a.kelas.localeCompare(b.kelas, 'id', { numeric: true }));
  const kartu = (t) => {
    const kena = santri.filter((s) => cocokKelas(t.kelas, s.kelas)), k = kelompokTarget(kena, t.id), u = urut(t), tahsin = kena.filter((s) => belumHafalan(s, progres(s, setoranSantri(s.id)))).length;
    return `<section class="kartu ${u === 2 ? 'redup' : ''}"><div class="sebaris"><h2>${esc(namaKelas(t.kelas).replace(/^k/, 'K'))}</h2><span class="len ${u ? 'biasa' : 'baik'}">${u ? (u === 1 ? 'Nanti' : 'Selesai') : ikon('cek') + 'Berjalan'}</span></div><p>${isiTarget(t).replace(/^s/, 'S')}</p><p class="kecil">${rentang(t.mulai, t.selesai)} · ${kena.length} santri${tahsin ? `, ${tahsin} masih tahsin jadi tidak dihitung` : ''}</p>${t.id && k.n ? batangTarget(k) : ''}<div class="dua">${t.id ? `${k.n ? `<button class="kedua" data-a="status-target" data-v="${esc(t.id)}">Lihat santri</button>` : ''}<button class="kedua" data-a="target-kelas" data-v="${esc(t.id)}">${ikon('ubah')}Ubah</button>` : '<p class="kecil">Diisi di Sheet, ubahnya di sana.</p>'}</div></section>`;
  };
  const kosong = d.some((t) => t.sampai && urut(t) < 2) ? santri.filter((s) => !s.juzAwal.length && s.halaqoh !== 'Tahsin' && !progres(s, setoranSantri(s.id)).juz[0].ada && d.some((t) => t.sampai && urut(t) < 2 && cocokKelas(t.kelas, s.kelas))) : [], tanpa = santri.filter((s) => !s.kelas.trim());
  return `${d.length ? `<button class="utama" data-a="target-kelas">${ikon('tambah')}Tambah target kelas</button>` : `<section class="kartu"><h2>Tambah target kelas</h2>${formTargetKelas(targetBaru(), 'k')}</section>`}
  ${kosong.length ? `<section class="kartu demo"><h2>${kosong.length} santri belum ada juz awalnya</h2><p class="kecil">Kalau sebenarnya sudah punya hafalan, centang dulu juznya. Kalau tidak, hafalannya dihitung dari nol dan terbaca tertinggal.</p><div class="cip kecil-cip">${kosong.slice(0, 30).map((s) => `<a href="#santri-${esc(s.id)}">${esc(s.nama)}</a>`).join('')}${kosong.length > 30 ? `<span>${kosong.length - 30} lagi</span>` : ''}</div></section>` : ''}
  ${tanpa.length ? `<p class="info">${tanpa.length} santri belum diisi kelasnya, jadi belum kena target kelas: ${tanpa.slice(0, 10).map((s) => esc(s.nama)).join(', ')}${tanpa.length > 10 ? ', dan lainnya' : ''}.</p>` : ''}
  ${d.length ? d.map(kartu).join('') : '<p class="kosong">Belum ada target kelas. Begitu diisi, semua santri di kelas itu langsung ikut.</p>'}`;
}

/* ---------- admin: data santri, musyrif, target, dan libur ---------- */
export function layarData() {
  if (!S.terakhir) return belumMuat();
  const tab = `<div class="seg">${[['santri', 'Santri'], ['musyrif', 'Musyrif'], ['target', 'Target'], ['libur', 'Libur']].map(([v, t]) => `<button data-a="tab-data" data-v="${v}" aria-pressed="${U.data === v}">${t}</button>`).join('')}</div>`;
  if (U.data === 'target') { const kini = hariIni(), n = new Set(S.targetKelas.filter((t) => t.selesai >= kini).map((t) => t.kelas)).size; return `<header class="kepala"><p>Target hafalan per kelas</p><h1>${n ? `${n} kelas sudah punya target` : 'Belum ada target kelas'}</h1></header><main>${tab}${layarTarget()}</main>`; }
  if (U.data === 'libur') { const kini = hariIni(), l = S.libur.filter((x) => x.selesai >= kini).sort((a, b) => (a.mulai < b.mulai ? -1 : 1))[0]; return `<header class="kepala"><p>Libur selain Sabtu–Minggu</p><h1>${l ? `${esc(l.ket)} ${l.mulai <= kini ? 'sampai' : 'mulai'} ${tgl(l.mulai <= kini ? l.selesai : l.mulai)}` : 'Belum ada libur berikutnya'}</h1></header><main>${tab}${isiLibur()}</main>`; }
  const q = U.cari.trim().toLowerCase(), cocok = (x) => !q || [x.nama, x.id, x.kelas].join(' ').toLowerCase().includes(q), sk = U.data === 'santri';
  const d = (sk ? S.santri : S.musyrif).filter(cocok).sort((a, b) => (b.aktif === true) - (a.aktif === true) || a.nama.localeCompare(b.nama));
  return `<header class="kepala"><p>Data</p><h1>${santriAktif().length} santri, ${S.musyrif.filter((m) => m.aktif).length} pengurus</h1></header><main>
  ${tab}
  ${sk ? `<a class="utama" href="#santri-baru">${ikon('tambah')}Tambah santri</a><button class="kedua penuh" data-a="buat-pin">${ikon('kunci')}Buat PIN yang belum ada</button>` : `<form data-f="musyrif" data-baru="1" class="kartu tambah-cepat"><label for="g-nama">Tambah musyrif</label><div class="isian">${ikon('akun')}<input id="g-nama" name="nama" required maxlength="100" autocomplete="off" placeholder="Nama, misalnya Ustadz Fulan"></div><div class="satu-baris"><div class="isian">${ikon('telepon')}<input id="g-wa" name="wa" inputmode="tel" maxlength="20" placeholder="Nomor WA, 08…" aria-label="Nomor WA"></div><button class="utama">Tambah</button></div><p class="salah" role="alert" hidden></p><p class="kecil">Kode dan PIN-nya dibuat otomatis.</p></form>`}
  ${sk || S.musyrif.length > 8 ? `<div class="cari">${ikon('cari')}<input id="cari" data-i="cari" type="search" placeholder="Cari nama, ${sk ? 'NIS, atau kelas' : 'atau kode'}" aria-label="Cari" value="${esc(U.cari)}"></div>` : ''}
  <div class="daftar" id="hasil-cari">${d.map((x) => `<div class="baris ${x.aktif ? '' : 'redup'}"><a href="#${sk ? 'santri' : 'musyrif'}-${esc(x.id)}">${avatar({ jk: 'L', ...x })}<span><b>${esc(x.nama)}</b><small>${sk ? `${esc(x.id)} · ${esc(x.kelas || '-')} · ${x.halaqoh} · ${esc(namaMusyrif(x.musyrif))}` : `${esc(x.id)} · ${x.peran === 'admin' ? 'Admin' : `${S.santri.filter((s) => s.aktif && s.musyrif === x.id).length} santri`}`}${x.aktif ? '' : ' · nonaktif'}</small></span>${ikon('kanan')}</a>${!sk && x.aktif && x.peran !== 'admin' ? `<button class="chat" data-a="wa-guru" data-v="${esc(x.id)}" aria-label="Kirim rekap halaqoh ke ${esc(x.nama)}">${ikon('laporan')}</button>` : ''}</div>`).join('') || '<p class="kosong">Tidak ketemu.</p>'}</div></main>`;
}
const pilihan = (isi, kini) => isi.map(([v, t]) => `<option value="${esc(v)}" ${v === kini ? 'selected' : ''}>${esc(t)}</option>`).join('');
export const gridJuz = (ada) => `<fieldset class="juz-awal"><legend>Juz yang sudah hafal sebelum pakai aplikasi ini</legend>${KURIKULUM.map((j) => `<label><input type="checkbox" name="juz" value="${j}" ${ada.includes(j) ? 'checked' : ''}><span>${j}</span></label>`).join('')}</fieldset>`;
/** Di halaman data santri: target kelasnya otomatis, target khususnya bisa diatur. */
function kartuTargetSantri(s) {
  const d = progres(s, setoranSantri(s.id)).targets, khusus = d.some((t) => t.jenis === 'khusus');
  return `<section class="kartu target"><h2>Target hafalan</h2>${d.map((t) => `<div class="lain"><div class="sebaris"><h3>${esc(judulTarget(t))}</h3>${chipTarget(t)}</div><p class="kecil">${kalimatTarget(t)}</p></div>`).join('') || `<p class="kecil">${s.kelas.trim() ? `${esc(namaKelas(s.kelas).replace(/^k/, 'K'))} belum punya target. Isi di Data, tab Target, nanti anaknya otomatis ikut.` : 'Isi dulu kelasnya, supaya otomatis ikut target kelas.'}</p>`}<button class="kedua penuh" data-a="target" data-v="${esc(s.id)}">${ikon('target')}${khusus ? 'Ubah target khusus' : 'Tambah target khusus'}</button></section>`;
}
export function layarFormSantri(id) {
  const baru = id === 'baru', s = baru ? { nama: '', kelas: '', jk: 'L', halaqoh: 'Tahfizh', musyrif: '', wa: '', juzAwal: [], aktif: true } : santriId(id);
  if (!s) return layarDetail(id);
  return `<header class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><div><h1>${baru ? 'Santri baru' : esc(s.nama)}</h1><p>${baru ? 'PIN dibuat otomatis' : 'NIS ' + esc(s.id)}</p></div></header><main class="form"><form data-f="santri" data-baru="${baru ? 1 : ''}" class="kartu">
    ${baru ? `<label for="s-id">NIS</label>${isian('kartu', '<input id="s-id" name="id" required maxlength="30" autocomplete="off" inputmode="numeric">')}` : `<input type="hidden" name="id" value="${esc(s.id)}">`}
    <label for="s-nama">Nama lengkap</label><div class="isian">${ikon('akun')}<input id="s-nama" name="nama" required maxlength="100" autocomplete="off" value="${esc(s.nama)}"></div>
    <div class="dua"><div><label for="s-kelas">Kelas</label><input id="s-kelas" name="kelas" maxlength="10" placeholder="7A" value="${esc(s.kelas)}"></div><div><label for="s-jk">Kelompok</label><select id="s-jk" name="jk">${pilihan([['L', 'Ikhwan'], ['P', 'Akhwat']], s.jk)}</select></div></div>
    <div class="dua"><div><label for="s-hal">Halaqoh</label><select id="s-hal" name="halaqoh">${pilihan([['Tahfizh', 'Tahfizh'], ['Tahsin', 'Tahsin']], s.halaqoh)}</select></div><div><label for="s-guru">Musyrif</label><select id="s-guru" name="musyrif">${pilihan([['', 'Belum ada']].concat(S.musyrif.filter((m) => m.aktif || m.id === s.musyrif).map((m) => [m.id, m.nama])), s.musyrif)}</select></div></div>
    <label for="s-wa">Nomor WA orang tua</label><div class="isian">${ikon('telepon')}<input id="s-wa" name="wa" inputmode="tel" maxlength="20" placeholder="08…" value="${esc(s.wa || '')}"></div>
    ${gridJuz(s.juzAwal)}${baru ? '' : `<label class="saklar"><input type="checkbox" name="aktif" ${s.aktif ? 'checked' : ''}><span>Santri aktif</span></label>`}<p class="salah" role="alert" hidden></p><button class="utama">Simpan</button></form>
    ${baru ? '' : `${kartuTargetSantri(s)}<section class="kartu" id="akses" data-jenis="santri" data-id="${esc(s.id)}"><h2>Akses masuk</h2><button class="kedua penuh" data-a="lihat-pin">${ikon('kunci')}Tampilkan PIN</button></section><a class="kedua penuh" href="#detail-${esc(s.id)}">Lihat progres santri</a>`}</main>`;
}
export function layarFormMusyrif(id) {
  const baru = id === 'baru', m = baru ? { nama: '', wa: '', peran: 'musyrif', aktif: true } : S.musyrif.find((x) => x.id === id);
  if (!m) return '<main><p class="kosong">Tidak ditemukan.</p></main>';
  return `<header class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><div><h1>${baru ? 'Musyrif baru' : esc(m.nama)}</h1><p>${baru ? 'Kode dan PIN dibuat otomatis' : 'Kode ' + esc(m.id)}</p></div></header><main class="form"><form data-f="musyrif" data-baru="${baru ? 1 : ''}" class="kartu"><input type="hidden" name="id" value="${esc(m.id || '')}">
    <label for="m-nama">Nama</label><div class="isian">${ikon('akun')}<input id="m-nama" name="nama" required maxlength="100" autocomplete="off" placeholder="Ustadz …" value="${esc(m.nama)}"></div><label for="m-wa">Nomor WA</label><div class="isian">${ikon('telepon')}<input id="m-wa" name="wa" inputmode="tel" maxlength="20" placeholder="08…" value="${esc(m.wa || '')}"></div>
    <label for="m-peran">Peran</label><select id="m-peran" name="peran">${pilihan([['musyrif', 'Musyrif, cuma lihat halaqohnya'], ['admin', 'Admin, lihat dan kelola semua']], m.peran)}</select>${baru ? '' : `<label class="saklar"><input type="checkbox" name="aktif" ${m.aktif ? 'checked' : ''}><span>Akun aktif</span></label>`}<p class="salah" role="alert" hidden></p><button class="utama">Simpan</button></form>
    ${baru ? '' : `<section class="kartu" id="akses" data-jenis="musyrif" data-id="${esc(m.id)}"><h2>Akses masuk</h2><button class="kedua penuh" data-a="lihat-pin">${ikon('kunci')}Tampilkan PIN</button></section>`}</main>`;
}

/* ---------- akun ---------- */
export function layarAkun() {
  const q = [...S.antre.values()], nama = { admin: 'Admin', musyrif: 'Musyrif', ortu: 'Orang tua', santri: 'Santri' }[S.saya.peran];
  return `<header class="kepala"><p>${nama}</p><h1>${S.saya.peran === 'ortu' ? 'Ortu ' : ''}${esc(S.saya.nama)}</h1></header><main>
  ${pengurus() ? `<section class="kartu"><h2>Kiriman ke server</h2><p>${q.length ? `${q.length} data belum terkirim${q.some(tertahan) && S.server ? ', sebagian menunggu kode server diperbarui admin' : ''}. Datanya aman di HP ini.` : `Semua data sudah masuk server.${S.terakhir ? ` Dicek jam ${jam(S.terakhir)}.` : ''}`}</p>${q.filter((x) => x.gagal).map((x) => `<div class="setoran"><span><b>${esc((santriId(x.santri) || {}).nama || x.namaSantri || x.santri)}</b><small>${x.absen ? esc(teksAbsen(x)) : bacaanH(x)} · ${tgl(x.tgl)}</small><small class="salah">${esc(x.gagal)}</small></span><button class="kedua" data-a="buang-antre" data-v="${esc(x.id)}">Buang</button></div>`).join('')}<button class="kedua penuh" data-a="sinkron" ${S.sibuk ? 'disabled' : ''}>${ikon('ulang')}${S.sibuk ? 'Menyinkronkan…' : 'Sinkronkan sekarang'}</button></section>` : ''}
  ${DEMO ? `<section class="kartu demo"><h2>Coba mode offline</h2><label class="saklar"><input type="checkbox" data-i="luring" ${simulasi.luring ? 'checked' : ''}><span>Pura-pura internet mati</span></label><p class="kecil">Nyalain, catat setoran, lalu matiin lagi. Setorannya terkirim sendiri.</p></section>` : ''}
  ${pengurus() && !DEMO && bisaSimpan() ? `<section class="kartu" id="mushaf-hp"><h2>Mushaf buat offline</h2><p class="kecil" id="mushaf-isi">${U.mushaf || 'Mengecek…'}</p><div class="dua"><button class="kedua" data-a="simpan-mushaf" data-v="juz">Juz 26–30</button><button class="kedua" data-a="simpan-mushaf" data-v="semua">Semua, 48 MB</button></div></section>` : ''}
  <section class="kartu"><h2>Tampilan</h2><div class="seg">${[['auto', 'Ikut HP'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, t]) => `<button data-a="mode" data-v="${v}" aria-pressed="${U.mode === v}">${t}</button>`).join('')}</div>${U.pwa ? `<button class="kedua penuh" data-a="pasang">Pasang di layar utama</button>` : ''}</section>
  <button class="kedua penuh" data-a="ulang-demo">${ikon('buku')}Lihat demo lagi</button><button class="kedua penuh bahaya" data-a="keluar">Keluar</button><p class="kecil tengah">Huruf mushaf: King Fahd Glorious Qur'an Printing Complex, hak cipta milik mereka. Susunan baris: mushaf-layout. Teks cadangan: The Noble Qur'an Encyclopedia lewat quran-json (CC BY-SA 4.0). Pembagian juz: quran-meta (MIT).</p><p class="kecil tengah">Versi ${VERSI}</p></main>`;
}
