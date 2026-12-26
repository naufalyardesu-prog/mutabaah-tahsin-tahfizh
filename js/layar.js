// Semua layar selain form setoran.
import { VERSI, esc, ikon, isian, tgl, lalu, angka, inisial, hariIni, geser, hariSekolah, akhirPekan, bukanSekolah, liburPada, namaLibur, rentang } from './util.js';
import { S, tertahan, setoranSantri, santriId, santriAktif, namaMusyrif } from './store.js';
import { progres, urutBaru, aspek, pekanan, ASPEK } from './progres.js';
import { KURIKULUM, bacaanH } from './quran.js';
import { ABSEN, WAKTU, pilihanAbsen, labelAbsen, teksAbsen, absenPada, absenBerlaku, kehadiran, tanggalKosong, tanggalBolong } from './absen.js';
import { bisaSimpan } from './mushaf.js';
import { grafikHafalan, grafikPekan } from './grafik.js';
import { KEG, labelHasil, PERIODE, dalamPeriode, absenPeriode, nomorSah } from './wa.js';
import { pilihanKeg } from './form.js';
import { DEMO, simulasi } from './api.js';

export const U = { cari: '', data: 'santri', periode: '7', guru: '', anak: '', banyak: 10, terkirim: {}, mode: 'auto', pwa: null, pdf: { v: '30', guru: '' }, input: null, mushaf: null, tgl: '', halaqoh: '', cariP: '' };   // keadaan tampilan
const pengurus = () => S.saya.peran === 'admin' || S.saya.peran === 'musyrif';
const jam = (ms) => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(ms);

export const NAV = {
  musyrif: [['halaqoh', 'halaqoh', 'Halaqoh'], ['pantau', 'kalender', 'Pantauan'], ['laporan', 'laporan', 'Laporan'], ['akun', 'akun', 'Akun']],
  admin: [['ringkasan', 'ringkas', 'Ringkasan'], ['pantau', 'kalender', 'Pantauan'], ['data', 'data', 'Data'], ['laporan', 'laporan', 'Laporan'], ['akun', 'akun', 'Akun']],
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
/** Data pertama belum berhasil diambil: jangan bilang kosong. */
const belumMuat = () => (S.terakhir ? '' : `<header class="kepala"><p>${tgl(hariIni(), 'hari')}</p><h1>${S.luring || S.galat ? 'Datanya belum kebuka' : 'Mengambil data…'}</h1></header><main><p class="kosong">${S.luring ? 'Internetnya belum nyambung. Dicoba lagi sendiri begitu ada sinyal.' : S.galat ? 'Server lagi sibuk. Dicoba lagi sendiri sebentar lagi.' : 'Sebentar ya.'}</p></main>`);
const lencana = (x) => `<span class="len ${x.hasil === 'Lanjut' ? 'baik' : 'ulang'}">${ikon(x.hasil === 'Lanjut' ? 'cek' : 'ulang')}${labelHasil(x)}</span>`;
/** Hari sekolah sejak setoran terakhir, hari ini ikut dihitung. 5 berarti sepekan sekolah penuh tanpa setoran. */
const lamaDiam = (x) => (x ? hariSekolah(geser(x.tgl, 1), hariIni()) : 999);
const lenAbsen = (x) => `<span class="len ${x.hadir === 'Tidak hadir' ? 'ulang' : 'biasa'}">${ikon(x.hadir === 'Tidak hadir' ? 'absen' : 'hadir')}${pilihanAbsen(x) === WAKTU ? 'Waktu kurang' : esc(x.alasan)}</span>`;
const terakhir = (id) => setoranSantri(id).slice().sort(urutBaru)[0];
/* Angka merah seperti chat yang belum dibaca: berapa hari sekolah yang belum ada catatannya. */
const bolong = (n) => (n ? `<i class="bolong" aria-hidden="true">${n > 99 ? '99+' : n}</i>` : '');
/** Admin tidak diberi angka: dia memantau lewat daftar tanggal di Pantauan. */
const jumlahKosong = (s) => (S.saya.peran === 'admin' ? 0 : tanggalKosong(s).length);
const tombolTambah = (s, t = '') => { const n = jumlahKosong(s); return `<button class="tambah" data-a="input" data-v="${esc(s.id)}"${t ? ` data-t="${t}"` : ''} aria-label="Input data ${esc(s.nama)}${n ? `, ${n} tanggal belum diisi` : ''}">${ikon('tambah')}${bolong(n)}</button>`; };
/** Angka di menu bawah, yaitu berapa tanggal yang belum lengkap: musyrif di Pantauan, ortu di Riwayat. */
export const angkaNav = (r) => { const n = r === { musyrif: 'pantau', ortu: 'riwayat' }[S.saya.peran] ? tanggalBolong(santriAktif()).length : 0; return n ? `${bolong(n)}<span class="sr">${n} tanggal belum diisi. </span>` : ''; };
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

/* ---------- musyrif: halaqoh ---------- */
export function layarHalaqoh() {
  if (!S.terakhir) return belumMuat();
  const d = santriAktif(), kini = hariIni(), sudah = d.filter((s) => setoranSantri(s.id).some((x) => x.tgl === kini)), absen = d.filter((s) => !sudah.includes(s) && absenPada(s.id, kini)), belum = d.filter((s) => !sudah.includes(s) && !absen.includes(s)), beres = d.length - belum.length;
  belum.sort((a, b) => { const x = terakhir(a.id), y = terakhir(b.id); return (x ? x.tgl : '') < (y ? y.tgl : '') ? -1 : 1; });
  const libur = bukanSekolah(kini);
  return `<header class="kepala"><p>${beres ? judulHari(kini) : tgl(kini, 'hari')}</p><h1>${d.length ? (libur ? (beres ? `${beres} santri diinput hari ini` : 'Hari ini libur') : belum.length ? `${beres} dari ${d.length} santri sudah diinput` : 'Semua santri sudah diinput') : 'Halaqoh masih kosong'}</h1>
    <div class="kubah" aria-hidden="true">${d.map((s) => `<i class="${sudah.includes(s) ? 'isi' : absen.includes(s) ? 'lain' : ''}"></i>`).join('')}</div></header>
  <main>${kartuLibur(kini)}${!d.length ? '<p class="kosong">Admin belum menaruh santri di halaqoh ini.</p>' : ''}
    ${belum.length ? `<h2 class="judul">${libur ? 'Santri' : 'Belum diinput hari ini'}</h2><div class="daftar">${belum.map((s) => barisSantri(s)).join('')}</div>` : ''}
    ${absen.length ? `<h2 class="judul">Tidak setor</h2><div class="daftar">${absen.map((s) => barisSantri(s, absenPada(s.id, kini))).join('')}</div>` : ''}
    ${sudah.length ? `<h2 class="judul">Sudah setor</h2><div class="daftar">${sudah.map((s) => barisSantri(s)).join('')}</div>` : ''}</main>`;
}
function barisSantri(s, absen) {
  const x = terakhir(s.id);
  return `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${absen ? esc(teksAbsen(absen)) : x ? `${x.keg === 'Ujian' ? 'Ujian ' : ''}${bacaanH(x)} · ${x.hasil === 'Ulangi' ? (x.keg === 'Ujian' ? 'belum lulus · ' : 'ulangi · ') : ''}<span class="nb">${lalu(x.tgl)}</span>` : `Kelas ${esc(s.kelas || '-')} · belum ada setoran`}</small></span></a>${tombolTambah(s)}</div>`;
}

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

/* ---------- admin: ringkasan ---------- */
const tombolPDF = `<button class="utama" data-a="pdf">${ikon('unduh')}Unduh laporan PDF</button>`;
const absenSebab = (id) => absenBerlaku(id, geser(hariIni(), -6)).sort((a, b) => (a.tgl < b.tgl ? 1 : -1))[0];
/** Absen hari ini: jumlah tiap kelompok dan nama yang tidak hadir atau tidak setor. */
function kartuAbsen(d) {
  const kini = hariIni(), k = { setor: [], tanpa: [], absen: [], belum: [] };
  d.forEach((s) => { const a = absenPada(s.id, kini); if (setoranSantri(s.id).some((x) => x.tgl === kini)) k.setor.push(s); else if (a) k[a.hadir === 'Tidak hadir' ? 'absen' : 'tanpa'].push([s, a]); else k.belum.push(s); });
  const nama = (t, x) => (x.length ? `<p class="kecil"><b>${t}:</b> ${x.map(([s, a]) => `${esc(s.nama)} (${esc(labelAbsen(a).toLowerCase())})`).join(', ')}.</p>` : '');
  if (bukanSekolah(kini) && k.belum.length === d.length) return `<section class="kartu"><h2>Hari ini libur</h2><p class="kecil">Belum ada yang diinput, dan memang tidak wajib. ${liburPada(kini) ? '' : 'Sabtu–Minggu otomatis libur.'}</p><a class="kedua penuh" href="#pantau">${ikon('kalender')}Lihat hari lain</a></section>`;
  return `<section class="kartu"><h2>Absen hari ini${namaLibur(kini) ? ', ' + esc(namaLibur(kini)) : ''}</h2><div class="angka4">${[['Setor', k.setor], ['Tidak setor', k.tanpa], ['Tidak hadir', k.absen], ['Belum diinput', k.belum]].map(([t, x]) => `<div><b>${x.length}</b><span>${t}</span></div>`).join('')}</div>${nama('Tidak hadir', k.absen)}${nama('Hadir, tidak setor', k.tanpa)}<a class="kedua penuh" href="#pantau">${ikon('kalender')}Lihat per santri</a></section>`;
}
const infoServer = () => (S.server && S.server < 4 ? `<section class="kartu demo"><h2>Kode server perlu diganti</h2><p class="kecil">Libur sekolah dan angka tanggal yang belum diisi baru jalan setelah kode Apps Script diganti ke versi 4.${S.server < 3 ? ' Absen dan tasmi\' per juz juga baru masuk Sheet setelah itu, sementara datanya aman di HP yang menginput.' : ' Yang lain tetap jalan seperti biasa.'}</p></section>` : '');
/** Isian di Sheet yang dilewati aplikasi karena salah bentuk, supaya admin tahu apa yang harus dibetulkan. */
function kartuSalah() {
  const d = [...S.salah, ...Object.values(S.rusak)]; if (!d.length) return '';
  return `<section class="kartu demo"><h2>${d.length} isian di Sheet perlu dibetulkan</h2><ul class="salah-daftar">${d.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${d.length > 8 ? `<p class="kecil">Dan ${d.length - 8} lagi.</p>` : ''}</section>`;
}
export function layarRingkasan() {
  if (!S.terakhir) return belumMuat();
  const d = santriAktif(), kini = hariIni(), pekan = geser(kini, -6), info = d.map((s) => { const x = terakhir(s.id), p = progres(s, setoranSantri(s.id)); return { s, x, p, diam: lamaDiam(x) }; });
  const hariIniN = info.filter((i) => i.x && i.x.tgl === kini).length, baru = info.reduce((a, i) => a + i.p.antara(pekan, kini), 0), setorPekan = d.reduce((a, s) => a + setoranSantri(s.id).filter((x) => x.tgl >= pekan && x.tgl <= kini).length, 0);
  const perlu = info.filter((i) => i.diam >= 5 || (i.p.target && i.p.target.status === 'kurang' && i.p.target.beda < -2)).sort((a, b) => b.diam - a.diam);
  const sebab = (id) => { const a = absenSebab(id); return a ? `, terakhir ${esc(a.alasan === 'Lainnya' ? labelAbsen(a) : a.alasan.toLowerCase())}` : ''; };
  const guru = S.musyrif.filter((m) => d.some((s) => s.musyrif === m.id)), tanpa = d.filter((s) => !guru.some((m) => m.id === s.musyrif)).length;
  return `<header class="kepala"><p>${hariIniN ? judulHari(kini) : tgl(kini, 'hari')}</p><h1>${d.length ? (hariIniN || !bukanSekolah(kini) ? `${hariIniN} dari ${d.length} santri setor hari ini` : 'Hari ini libur') : 'Belum ada santri'}</h1><div class="angka3"><div><b>${setorPekan}</b><span>setoran 7 hari</span></div><div><b>${angka(baru)}</b><span>hal baru 7 hari</span></div><div><b>${perlu.length}</b><span>perlu perhatian</span></div></div></header>
  <main class="lebar">${!d.length ? '<p class="kosong">Mulai dari menu Data: tambah musyrif, lalu santri.</p>' : infoServer() + kartuSalah() + kartuLibur(kini) + tombolPDF + kartuAbsen(d)}
  ${guru.length ? `<section class="kartu"><h2>Santri yang setor dalam 7 hari</h2>${guru.map((m) => { const g = info.filter((i) => i.s.musyrif === m.id), n = g.filter((i) => i.x && i.x.tgl >= pekan).length; return `<div class="ukur"><div><b>${esc(m.nama)}</b><span>${n} dari ${g.length}</span></div><div class="rel"><i style="width:${n / g.length * 100}%"></i></div></div>`; }).join('')}${tanpa ? `<p class="info">${tanpa} santri belum punya musyrif.</p>` : ''}</section>` : ''}
  <section><h2 class="judul">Perlu perhatian</h2>${perlu.length ? `<div class="daftar">${perlu.map(({ s, x, p, diam }) => `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${[diam >= 5 ? (x ? `Tidak setor ${diam} hari sekolah` : 'Belum pernah setor') + sebab(s.id) : '', p.target && p.target.status === 'kurang' ? `tertinggal ${angka(-p.target.beda)} hal dari target` : ''].filter(Boolean).join(' · ')}</small></span>${ikon('kanan')}</a></div>`).join('')}</div>` : '<p class="kosong">Semua santri rutin setor dan sesuai target.</p>'}</section></main>`;
}

/* ---------- progres satu santri (dipakai semua peran) ---------- */
function kartuHadir(id) {
  const k = kehadiran(id, geser(hariIni(), -29), hariIni()); if (!k.tercatat) return '';
  const j = [['Setor', k.setor, 'k1'], ['Tidak setor', k.tanpa, 'k2'], ['Izin', k.Izin, 'k3'], ['Sakit', k.Sakit, 'k4'], ['Alpha', k.Alpha, 'k5'], ['Lainnya', k.Lainnya, 'k6']].filter((x) => x[1]);
  return `<section class="kartu"><h2>Kehadiran 30 hari terakhir</h2><p class="kecil">Hadir ${k.hadir} dari ${k.tercatat} hari yang dicatat.</p><div class="tumpuk" aria-hidden="true">${j.map(([, n, c]) => `<i class="${c}" style="flex:${n}"></i>`).join('')}</div><div class="kunci-warna">${j.map(([t, n, c]) => `<span><i class="${c}"></i>${t} <b>${n}</b></span>`).join('')}</div></section>`;
}
function isiProgres(s) {
  const d = setoranSantri(s.id), p = progres(s, d), t = p.target, as = aspek(d), x = terakhir(s.id), lemah = as.filter((a) => a.n > 2).sort((a, b) => a.rata - b.rata)[0], tahsin = s.halaqoh === 'Tahsin' && p.hal === 0;
  const status = t && { tercapai: ['baik', 'Target tercapai'], sesuai: ['baik', 'Sesuai target'], kurang: ['ulang', `Tertinggal ${angka(-t.beda)} halaman`] }[t.status];
  return `${x ? `<section class="kartu akhir"><h2>${x.keg === 'Ujian' ? KEG.Ujian : 'Setoran terakhir'}, ${lalu(x.tgl)}</h2><p class="besar">${bacaanH(x)}</p><div class="nilai-ringkas">${ASPEK.map((a, i) => (x.nilai[i] ? `<span class="n${x.nilai[i]}"><b>${x.nilai[i]}</b>${a}</span>` : '')).join('')}</div>${lencana(x)}${x.catatan ? `<blockquote>${esc(x.catatan)}<cite>${esc(x.namaMusyrif)}</cite></blockquote>` : ''}</section>` : '<p class="kosong kartu">Belum ada setoran yang dicatat.</p>'}
  ${tahsin ? '' : `<section class="kartu"><div class="sebaris"><h2>${t ? 'Target hafalan' : 'Ziyadah, 90 hari terakhir'}</h2>${status ? `<span class="len ${status[0]}">${ikon(status[0] === 'baik' ? 'cek' : 'target')}${status[1]}</span>` : ''}</div>
    ${t ? `<p class="kecil">${angka(t.dapat)} dari ${t.hal} halaman, sampai ${tgl(t.selesai, 'sedang')}.${t.status !== 'tercapai' && t.sisaHari ? ` Butuh sekitar ${angka(t.perHari * 5)} halaman per pekan sekolah (Senin–Jumat), sisa ${t.sisaHari} hari sekolah.` : ''}</p>` : ''}${grafikHafalan(p)}</section>
  <section class="kartu"><h2>Peta 30 juz</h2><div class="peta">${p.juz.map((j) => { const f = j.ada / j.dari; return `<button type="button" data-a="juz" data-v="Juz ${j.no}: ${angka(j.ada)} dari ${angka(j.dari)} halaman" class="${f > .995 ? 'penuh' : f > 0 ? 'ada' : ''}" style="--f:${(f * 100).toFixed(0)}%" aria-label="Juz ${j.no}, ${angka(j.ada)} dari ${angka(j.dari)} halaman"><span>${j.no}</span></button>`; }).join('')}</div><p class="kecil" id="ket-juz" aria-live="polite">Ketuk satu juz buat lihat jumlah halamannya.</p></section>`}
  ${kartuHadir(s.id)}
  <section class="kartu"><h2>Setoran per pekan</h2>${grafikPekan(pekanan(d))}</section>
  ${as.some((a) => a.n) ? `<section class="kartu"><h2>Rata-rata nilai 30 hari</h2>${as.map((a) => `<div class="ukur"><div><b>${a.nama}</b><span>${a.huruf}</span></div><div class="rel"><i style="width:${a.rata / 4 * 100}%"></i></div></div>`).join('')}${lemah && lemah.rata < 3.5 ? `<p class="info">Paling perlu dilatih: ${lemah.nama.toLowerCase()}.</p>` : ''}</section>` : ''}`;
}
const kepalaSantri = (s, atas) => { const p = progres(s, setoranSantri(s.id)), x = terakhir(s.id); return `${atas}<h1>${p.hal > 0 ? `${angka(p.jumlahJuz)} juz <small>${angka(p.hal)} halaman hafalan</small>` : x ? `${bacaanH(x)}<small>bacaan terakhir</small>` : 'Belum mulai'}</h1>`; };
export function riwayat(id, semua, ubah) {
  const d = [...setoranSantri(id), ...absenBerlaku(id)].sort(urutBaru), t = semua ? d : d.slice(0, U.banyak), tahan = (x) => (x.gagal ? ' · ditolak server' : x.antre ? ' · belum terkirim' : '');
  if (!d.length) return '<p class="kosong">Belum ada catatan.</p>';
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
const kartuKosong = (s) => { const d = S.saya.peran === 'ortu' ? tanggalKosong(s).slice().reverse() : []; return d.length ? `<section class="kartu"><h2>${d.length} tanggal belum diisi musyrif</h2><div class="cip mati">${d.slice(0, 15).map((t) => `<span>${tgl(t, 'singkat')}</span>`).join('')}${d.length > 15 ? `<span>${d.length - 15} lagi</span>` : ''}</div><p class="kecil">Hari sekolah yang belum ada catatannya. Begitu musyrif mengisi, angkanya berkurang sendiri.</p></section>` : ''; };
export function layarProgres() {
  const s = anak(); if (!s) return belumMuat() || `<header class="kepala"><h1>${esc(S.saya.nama)}</h1></header><main><p class="kosong">Data santri tidak ditemukan. Hubungi admin sekolah.</p></main>`;
  return `<header class="kepala">${pilihAnak()}<p>${S.saya.peran === 'santri' ? `Assalamu'alaikum, ${esc(s.nama)}` : `Ananda ${esc(s.nama)}`} · Kelas ${esc(s.kelas || '-')}</p>${kepalaSantri(s, '')}</header><main class="lebar">${kartuLibur(hariIni())}${isiProgres(s)}</main>`;
}
export function layarRiwayat() { const s = anak(); if (!s) return layarProgres(); return `<header class="kepala">${pilihAnak()}<p>${s ? esc(s.nama) : ''}</p><h1>${s ? setoranSantri(s.id).length : 0} setoran tercatat</h1></header><main>${s ? kartuKosong(s) + riwayat(s.id, false, false) : ''}</main>`; }

/** Pengaman terakhir kalau satu layar gagal digambar: jangan sampai kosong. */
export const layarGagal = () => '<header class="kepala"><p>Mutabaah Alquran</p><h1>Halaman ini gagal dibuka</h1></header><main><p class="kosong">Datanya tetap aman. Coba buka ulang, atau pindah ke menu lain dulu.</p><button class="utama" data-a="muat-ulang">Buka ulang aplikasi</button></main>';

/* ---------- laporan WA ---------- */
export const kunciKirim = (id) => `${id}|${U.periode}|${hariIni()}`;
export function layarLaporan() {
  if (!S.terakhir) return belumMuat();
  const semua = santriAktif().filter((s) => !U.guru || s.musyrif === U.guru).map((s) => ({ s, n: dalamPeriode(s.id, U.periode).length, a: absenPeriode(s.id, U.periode).length })), d = semua.filter((x) => x.n || x.a), nol = semua.filter((x) => !x.n && !x.a), kirim = d.filter((x) => U.terkirim[kunciKirim(x.s.id)]).length;
  return `<header class="kepala"><p>Laporan ke orang tua</p><h1>${d.length ? (kirim === d.length ? 'Semua laporan sudah dibuka' : `${d.length - kirim} laporan siap dikirim`) : 'Belum ada yang bisa dilaporkan'}</h1></header>
  <main><div class="seg">${PERIODE.map(([v, t]) => `<button data-a="periode" data-v="${v}" aria-pressed="${U.periode === v}">${t}</button>`).join('')}</div>
  ${S.saya.peran === 'admin' ? `<select data-i="guru" aria-label="Saring musyrif"><option value="">Semua musyrif</option>${S.musyrif.map((m) => `<option value="${esc(m.id)}" ${U.guru === m.id ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select>${tombolPDF.replace('utama', 'kedua penuh')}` : ''}
  ${d.length ? `<div class="daftar">${d.map(({ s, n, a }) => { const k = U.terkirim[kunciKirim(s.id)]; return `<div class="baris"><button data-a="wa" data-v="${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${[n ? `${n} setoran` : '', a ? `${a} catatan absen` : '', !nomorSah(s.wa) && !DEMO && !S.latihan ? 'nomor WA ortu belum ada' : ''].filter(Boolean).join(' · ')}</small></span>${k ? `<em class="len baik">${ikon('cek')}Dibuka ${jam(k)}</em>` : '<em class="kirim">Kirim</em>'}</button></div>`; }).join('')}</div>` : '<p class="kosong">Belum ada setoran atau absen di periode ini.</p>'}
  ${nol.length ? `<p class="kecil tengah">${nol.length} santri belum punya catatan di periode ini: ${nol.map((x) => esc(x.s.nama)).join(', ')}.</p>` : ''}</main>`;
}

/* ---------- pantauan harian: admin semua halaqoh, musyrif halaqohnya sendiri ---------- */
export const hariPantau = () => { const k = hariIni(); return U.tgl && U.tgl < k ? U.tgl : k; };
const KELOMPOK = [['belum', 'Belum diinput'], ['absen', 'Tidak hadir'], ['tanpa', 'Hadir, tidak setor'], ['setor', 'Sudah setor']];
const guruAktif = () => (S.saya.peran === 'admin' ? S.musyrif.filter((m) => santriAktif().some((s) => s.musyrif === m.id)) : []);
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
const cincin = (t, n, N, w = '') => `<div class="cincin"${w ? ` style="--w:${w}"` : ''}><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25"/>${n ? `<circle class="isi" cx="30" cy="30" r="25" pathLength="100" stroke-dasharray="${(n / N * 100).toFixed(1)} 100"/>` : ''}</svg><div><span>${t}</span><b>${n}<small>/${N}</small></b></div></div>`;
const namaHalaqoh = (s) => esc(namaMusyrif(s.musyrif) === '-' ? 'Belum ada musyrif' : namaMusyrif(s.musyrif));
/** Semua yang ada di bawah kolom cari. Dipisah supaya bisa diganti di tempat waktu data baru masuk atau santri dicari. */
export function isiPantau() {
  const t = hariPantau(), q = U.cariP.trim().toLowerCase(), libur = bukanSekolah(t), semua = dataPantau(t), N = semua.length, n = (j) => semua.filter((o) => o.j === j).length, guru = guruAktif();
  const d = semua.filter(({ s }) => !q || [s.nama, s.id, s.kelas].join(' ').toLowerCase().includes(q)), pakaiGuru = S.saya.peran === 'admin' && !U.halaqoh;
  const isi = ({ s, x, a }) => { const y = terakhir(s.id); return x.length ? x.map((z) => `${KEG[z.keg]} ${bacaanH(z)}, nilai ${z.nilai[0]}, ${labelHasil(z).toLowerCase()}`).join('<br>') : a ? esc(labelAbsen(a) + (a.catatan && a.alasan !== 'Lainnya' ? ': ' + a.catatan : '')) : y ? `Terakhir setor ${bacaanH(y)}, <span class="nb">${lalu(y.tgl)}</span>` : 'Belum pernah setor'; };
  const daftar = KELOMPOK.map(([j, judul]) => { const k = d.filter((o) => o.j === j); return k.length ? `<section><h2 class="judul">${j === 'belum' && libur ? 'Tidak ada catatan' : judul} <span>${k.length}</span></h2><div class="daftar">${k.map((o) => `<div class="baris"><a href="#detail-${esc(o.s.id)}">${avatar(o.s)}<span><b>${esc(o.s.nama)}</b><small>${pakaiGuru ? namaHalaqoh(o.s) + '<br>' : ''}${isi(o)}</small></span></a>${tombolTambah(o.s, t)}</div>`).join('')}</div></section>` : ''; }).join('') || `<p class="kosong">${q ? 'Tidak ketemu.' : 'Belum ada santri di halaqoh ini.'}</p>`;
  if (q) return daftar;
  const per = !U.halaqoh && guru.length > 1 && !(libur && n('belum') === N) ? guru.map((m) => { const k = semua.filter((o) => o.s.musyrif === m.id), b = k.filter((o) => o.j !== 'belum').length; return `<button class="ukur" data-a="halaqoh" data-v="${esc(m.id)}"><div><b>${esc(m.nama)}</b><span>${b} dari ${k.length}</span></div><div class="rel"><i style="width:${b / k.length * 100}%"></i></div></button>`; }).join('') : '';
  const kosong = tanggalBolong(semua.map((o) => o.s));
  return `${kartuLibur(t)}${N ? `<div class="cincin4">${cincin('Sudah diinput', N - n('belum'), N)}${cincin('Setor', n('setor'), N)}${cincin('Hadir, tidak setor', n('tanpa'), N, '#74aef4')}${cincin('Tidak hadir', n('absen'), N, '#d9820a')}</div>` : ''}
  ${kosong.length ? `<section class="kartu belum-lengkap"><h2>${kosong.length} tanggal belum lengkap</h2><p class="kecil">Angkanya jumlah santri yang belum diinput di tanggal itu.</p><div class="cip geser">${kosong.slice(0, 40).map(([x, k]) => `<button data-a="pantau-hari" data-v="${x}" aria-pressed="${x === t}">${x === hariIni() ? 'Hari ini' : tgl(x, 'singkat')}<i class="bolong">${k}</i></button>`).join('')}</div></section>` : ''}
  ${per ? `<section class="kartu per-halaqoh"><h2>Sudah diinput per halaqoh</h2>${per}</section>` : ''}${daftar}`;
}
export function layarPantau() {
  if (!S.terakhir) return belumMuat();
  const kini = hariIni(), t = hariPantau(), guru = guruAktif(), libur = bukanSekolah(t), tanpa = S.saya.peran === 'admin' && santriAktif().some((s) => !guru.some((m) => m.id === s.musyrif));
  if (U.halaqoh && !(U.halaqoh === '-' ? tanpa : guru.some((m) => m.id === U.halaqoh))) U.halaqoh = '';
  const d = dataPantau(t), N = d.length, beres = d.filter((o) => o.j !== 'belum').length, hal = d.reduce((a, { s, x }) => a + (x.length ? progres(s, setoranSantri(s.id)).tambah[t] || 0 : 0), 0);
  const pilih = [['', 'Semua'], ...guru.map((m) => [m.id, m.nama]), ...(tanpa && guru.length ? [['-', 'Belum ada musyrif']] : [])];
  return `<header class="kepala"><p>${judulHari(t)}</p><h1>${!N ? 'Belum ada santri' : libur && !beres ? 'Tidak ada catatan' : beres === N ? 'Semua santri sudah diinput' : `${beres} dari ${N} santri ${libur ? 'diinput' : 'sudah diinput'}`}${hal >= 0.05 ? `<small>Ziyadah ${angka(hal)} halaman</small>` : ''}</h1></header>
  <main><div class="pilih-tgl"><button data-a="pantau-geser" data-v="-1" aria-label="Hari sebelumnya">${ikon('kiri')}</button><label>${ikon('kalender')}<span>${t === kini ? 'Hari ini · ' : ''}${tgl(t, t.slice(0, 4) === kini.slice(0, 4) ? 'singkat' : 'sedang')}</span><input type="date" data-i="pantau-tgl" value="${t}" max="${kini}" aria-label="Pilih tanggal"></label><button data-a="pantau-geser" data-v="1" aria-label="Hari berikutnya" ${t === kini ? 'disabled' : ''}>${ikon('kanan')}</button></div>
  ${pilih.length > 2 ? `<div class="cip geser halaqoh" role="group" aria-label="Halaqoh">${pilih.map(([v, x]) => `<button data-a="halaqoh" data-v="${esc(v)}" aria-pressed="${U.halaqoh === v}">${esc(x)}</button>`).join('')}</div>` : ''}
  ${santriAktif().length > 8 ? `<div class="cari">${ikon('cari')}<input id="cari" data-i="cari-pantau" type="search" placeholder="Cari nama santri" aria-label="Cari santri" value="${esc(U.cariP)}"></div>` : ''}
  <p class="segar ${S.luring || S.galat ? 'mati' : ''}"><i></i>${S.luring ? 'Offline, data' : 'Diperbarui'} jam ${jam(S.terakhir)}${S.luring ? '' : ', otomatis tiap 1 menit'}</p>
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
  <section class="kartu"><h2>Angka tanggal yang belum diisi</h2><p class="kecil">Angka merah di tombol + menghitung hari sekolah yang belum ada catatannya, mulai tanggal ini. Santri baru dihitung sejak didaftarkan.</p><form data-f="hitung"><div class="satu-baris"><input type="date" name="tgl" required value="${S.hitung}" aria-label="Mulai dihitung"><button class="utama">Simpan</button></div><p class="salah" role="alert" hidden></p></form></section>`;
}

/* ---------- admin: data santri, musyrif, dan libur ---------- */
export function layarData() {
  if (!S.terakhir) return belumMuat();
  const tab = `<div class="seg">${[['santri', 'Santri'], ['musyrif', 'Musyrif'], ['libur', 'Libur']].map(([v, t]) => `<button data-a="tab-data" data-v="${v}" aria-pressed="${U.data === v}">${t}</button>`).join('')}</div>`;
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
    ${baru ? '' : `<section class="kartu" id="akses" data-jenis="santri" data-id="${esc(s.id)}"><h2>Akses masuk</h2><button class="kedua penuh" data-a="lihat-pin">${ikon('kunci')}Tampilkan PIN</button></section><a class="kedua penuh" href="#detail-${esc(s.id)}">Lihat progres santri</a>`}</main>`;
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
