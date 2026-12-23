// Semua layar selain form setoran.
import { VERSI, esc, ikon, isian, tgl, lalu, angka, inisial, hariIni, geser, selisih } from './util.js';
import { S, setoranSantri, santriId, santriAktif, namaMusyrif } from './store.js';
import { progres, urutBaru, aspek, pekanan, ASPEK } from './progres.js';
import { bacaan, bacaanH } from './quran.js';
import { grafikHafalan, grafikPekan } from './grafik.js';
import { KEG, PERIODE, dalamPeriode, linkWA } from './wa.js';
import { DEMO, simulasi } from './api.js';

export const U = { cari: '', data: 'santri', periode: '7', guru: '', anak: '', banyak: 10, terkirim: {}, mode: 'auto', pwa: null, pdf: { v: '30', guru: '' } };   // keadaan tampilan
const pengurus = () => S.saya.peran === 'admin' || S.saya.peran === 'musyrif';
const jam = (ms) => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(ms);

export const NAV = {
  musyrif: [['halaqoh', 'halaqoh', 'Halaqoh'], ['laporan', 'laporan', 'Laporan WA'], ['akun', 'akun', 'Akun']],
  admin: [['ringkasan', 'ringkas', 'Ringkasan'], ['data', 'data', 'Data'], ['laporan', 'laporan', 'Laporan WA'], ['akun', 'akun', 'Akun']],
  ortu: [['progres', 'rumah', 'Progres'], ['riwayat', 'riwayat', 'Riwayat'], ['akun', 'akun', 'Akun']],
  santri: [['progres', 'rumah', 'Progres'], ['riwayat', 'riwayat', 'Riwayat'], ['akun', 'akun', 'Akun']]
};
export const statusSinkron = () => {
  const n = S.antre.size, g = [...S.antre.values()].filter((x) => x.gagal).length;
  if (g) return ['galat', `${g} setoran ditolak server, cek di Akun`];
  if (n) return ['tunggu', S.sibuk ? `Mengirim ${n} setoran…` : `${n} setoran aman di HP, dikirim begitu online`];
  if (S.luring) return ['tunggu', `Offline. Data terakhir ${S.terakhir ? 'jam ' + jam(S.terakhir) : 'belum ada'}`];
  if (S.galat) return ['galat', S.galat];
  return null;
};
const avatar = (s) => `<span class="ava ${s.jk === 'P' ? 'p' : ''}" aria-hidden="true">${esc(inisial(s.nama.replace(/^Contoh /, '')))}</span>`;
const lencana = (h) => `<span class="len ${h === 'Lanjut' ? 'baik' : 'ulang'}">${ikon(h === 'Lanjut' ? 'cek' : 'ulang')}${h}</span>`;
const terakhir = (id) => setoranSantri(id).slice().sort(urutBaru)[0];

/* ---------- masuk ---------- */
export const layarMasuk = () => `<div class="masuk"><div class="sampul"><img class="foto" src="img/mushaf.webp" alt="Mushaf terbuka di atas karpet hijau, halaman Surat Al-Qadr dan Al-Bayyinah"></div>
  <div class="lembar-masuk"><header><img class="logo" src="icons/icon-192.png" alt="Logo ${esc(S.sekolah)}"><h1>Mutabaah</h1><p>Tahsin Tahfizh</p></header>
  <form data-f="masuk">${S.habis ? '<p class="info">Sesi habis atau PIN diganti. Masuk lagi ya, setoran yang belum terkirim masih aman di HP ini.</p>' : ''}
    <label for="masuk-id" class="sr">NIS atau kode musyrif</label>${isian('akun', `<input id="masuk-id" name="id" autocapitalize="characters" autocomplete="username" required maxlength="30" placeholder="NIS atau kode musyrif" value="${S.habis && S.saya ? esc(S.saya.id) : ''}">`)}
    <label for="masuk-pin" class="sr">PIN</label>${isian('gembok', `<input id="masuk-pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" required maxlength="12" placeholder="PIN"><button type="button" data-a="intip" aria-label="Lihat PIN">${ikon('matatutup')}</button>`)}
    <p class="salah" role="alert" hidden></p><button class="utama">Masuk</button>
    <p class="kecil tengah">Ortu dan santri pakai NIS yang sama, PIN-nya beda. Lupa PIN? Hubungi admin sekolah.<br>${esc(S.sekolah)}</p></form>
  ${DEMO ? `<section class="kartu demo"><h2>Mode demo: masuk sebagai</h2><p class="kecil">Semua nama dan data di sini rekaan.</p><div class="dua">${[['M01', '222222', 'Musyrif'], ['A01', '111111', 'Admin'], ['1001', '555555', 'Orang tua'], ['1001', '444444', 'Santri']].map(([i, p, t]) => `<button type="button" class="kedua" data-a="demo-masuk" data-i1="${i}" data-p="${p}">${t}</button>`).join('')}</div></section>` : ''}</div></div>`;

/* ---------- musyrif: halaqoh ---------- */
export function layarHalaqoh() {
  const d = santriAktif(), kini = hariIni(), sudah = d.filter((s) => setoranSantri(s.id).some((x) => x.tgl === kini)), belum = d.filter((s) => !sudah.includes(s));
  belum.sort((a, b) => { const x = terakhir(a.id), y = terakhir(b.id); return (x ? x.tgl : '') < (y ? y.tgl : '') ? -1 : 1; });
  return `<header class="kepala"><p>${tgl(kini, 'hari')}</p><h1>${d.length ? (belum.length ? `${sudah.length} dari ${d.length} santri sudah setor` : 'Semua santri sudah setor') : 'Halaqoh masih kosong'}</h1>
    <div class="kubah" aria-hidden="true">${d.map((s) => `<i class="${sudah.includes(s) ? 'isi' : ''}"></i>`).join('')}</div></header>
  <main>${!d.length ? `<p class="kosong">${S.terakhir ? 'Admin belum menaruh santri di halaqoh ini.' : 'Memuat data…'}</p>` : ''}
    ${belum.length ? `<h2 class="judul">Belum setor hari ini</h2><div class="daftar">${belum.map((s) => barisSantri(s, true)).join('')}</div>` : ''}
    ${sudah.length ? `<h2 class="judul">Sudah setor</h2><div class="daftar">${sudah.map((s) => barisSantri(s, true)).join('')}</div>` : ''}</main>`;
}
function barisSantri(s, tombol) {
  const x = terakhir(s.id);
  return `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${x ? `${bacaanH(x)} · ${x.hasil === 'Ulangi' ? 'ulangi · ' : ''}<span class="nb">${lalu(x.tgl)}</span>` : `Kelas ${esc(s.kelas || '-')} · belum ada setoran`}</small></span></a>${tombol ? `<a class="tambah" href="#setor-${esc(s.id)}" aria-label="Catat setoran ${esc(s.nama)}">${ikon('tambah')}</a>` : ''}</div>`;
}

/* ---------- admin: ringkasan ---------- */
const tombolPDF = `<button class="utama" data-a="pdf">${ikon('unduh')}Unduh laporan PDF</button>`;
export function layarRingkasan() {
  const d = santriAktif(), kini = hariIni(), pekan = geser(kini, -6), info = d.map((s) => { const x = terakhir(s.id), p = progres(s, setoranSantri(s.id)); return { s, x, p, diam: x ? selisih(x.tgl, kini) : 999 }; });
  const hariIniN = info.filter((i) => i.x && i.x.tgl === kini).length, baru = info.reduce((a, i) => a + i.p.antara(pekan, kini), 0), setorPekan = d.reduce((a, s) => a + setoranSantri(s.id).filter((x) => x.tgl >= pekan && x.tgl <= kini).length, 0);
  const perlu = info.filter((i) => i.diam >= 7 || (i.p.target && i.p.target.status === 'kurang' && i.p.target.beda < -2)).sort((a, b) => b.diam - a.diam);
  const guru = S.musyrif.filter((m) => d.some((s) => s.musyrif === m.id)), tanpa = d.filter((s) => !guru.some((m) => m.id === s.musyrif)).length;
  return `<header class="kepala"><p>${tgl(kini, 'hari')}</p><h1>${d.length ? `${hariIniN} dari ${d.length} santri setor hari ini` : 'Belum ada santri'}</h1><div class="angka3"><div><b>${setorPekan}</b><span>setoran 7 hari</span></div><div><b>${angka(baru)}</b><span>hal baru 7 hari</span></div><div><b>${perlu.length}</b><span>perlu perhatian</span></div></div></header>
  <main class="lebar">${!d.length ? '<p class="kosong">Mulai dari menu Data: tambah musyrif, lalu santri.</p>' : tombolPDF}
  ${guru.length ? `<section class="kartu"><h2>Santri yang setor dalam 7 hari</h2>${guru.map((m) => { const g = info.filter((i) => i.s.musyrif === m.id), n = g.filter((i) => i.diam < 7).length; return `<div class="ukur"><div><b>${esc(m.nama)}</b><span>${n} dari ${g.length}</span></div><div class="rel"><i style="width:${n / g.length * 100}%"></i></div></div>`; }).join('')}${tanpa ? `<p class="info">${tanpa} santri belum punya musyrif.</p>` : ''}</section>` : ''}
  <section><h2 class="judul">Perlu perhatian</h2>${perlu.length ? `<div class="daftar">${perlu.map(({ s, x, p, diam }) => `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${[diam >= 7 ? (x ? `Tidak setor ${diam} hari` : 'Belum pernah setor') : '', p.target && p.target.status === 'kurang' ? `tertinggal ${angka(-p.target.beda)} hal dari target` : ''].filter(Boolean).join(' · ')}</small></span>${ikon('kanan')}</a></div>`).join('')}</div>` : '<p class="kosong">Semua santri setor dalam 7 hari terakhir dan sesuai target.</p>'}</section></main>`;
}

/* ---------- progres satu santri (dipakai semua peran) ---------- */
function isiProgres(s) {
  const d = setoranSantri(s.id), p = progres(s, d), t = p.target, as = aspek(d), x = terakhir(s.id), lemah = as.filter((a) => a.n > 2).sort((a, b) => a.rata - b.rata)[0], tahsin = s.halaqoh === 'Tahsin' && p.hal === 0;
  const status = t && { tercapai: ['baik', 'Target tercapai'], sesuai: ['baik', 'Sesuai target'], kurang: ['ulang', `Tertinggal ${angka(-t.beda)} halaman`] }[t.status];
  return `${x ? `<section class="kartu akhir"><h2>Setoran terakhir, ${lalu(x.tgl)}</h2><p class="besar">${bacaanH(x)}</p><div class="nilai-ringkas">${ASPEK.map((a, i) => (x.nilai[i] ? `<span class="n${x.nilai[i]}"><b>${x.nilai[i]}</b>${a}</span>` : '')).join('')}</div>${lencana(x.hasil)}${x.catatan ? `<blockquote>${esc(x.catatan)}<cite>${esc(x.namaMusyrif)}</cite></blockquote>` : ''}</section>` : '<p class="kosong kartu">Belum ada setoran yang dicatat.</p>'}
  ${tahsin ? '' : `<section class="kartu"><div class="sebaris"><h2>${t ? 'Target hafalan' : 'Hafalan baru, 90 hari terakhir'}</h2>${status ? `<span class="len ${status[0]}">${ikon(status[0] === 'baik' ? 'cek' : 'target')}${status[1]}</span>` : ''}</div>
    ${t ? `<p class="kecil">${angka(t.dapat)} dari ${t.hal} halaman, sampai ${tgl(t.selesai, 'sedang')}.${t.status !== 'tercapai' && t.sisaHari ? ` Butuh sekitar ${angka(t.perPekan)} halaman per pekan.` : ''}</p>` : ''}${grafikHafalan(p)}</section>
  <section class="kartu"><h2>Peta 30 juz</h2><div class="peta">${p.juz.map((j) => { const f = j.ada / j.dari; return `<button type="button" data-a="juz" data-v="Juz ${j.no}: ${angka(j.ada)} dari ${angka(j.dari)} halaman" class="${f > .995 ? 'penuh' : f > 0 ? 'ada' : ''}" style="--f:${(f * 100).toFixed(0)}%" aria-label="Juz ${j.no}, ${angka(j.ada)} dari ${angka(j.dari)} halaman"><span>${j.no}</span></button>`; }).join('')}</div><p class="kecil" id="ket-juz" aria-live="polite">Ketuk satu juz buat lihat jumlah halamannya.</p></section>`}
  <section class="kartu"><h2>Setoran per pekan</h2>${grafikPekan(pekanan(d))}</section>
  ${as.some((a) => a.n) ? `<section class="kartu"><h2>Rata-rata nilai 30 hari</h2>${as.map((a) => `<div class="ukur"><div><b>${a.nama}</b><span>${a.huruf}</span></div><div class="rel"><i style="width:${a.rata / 4 * 100}%"></i></div></div>`).join('')}${lemah && lemah.rata < 3.5 ? `<p class="info">Paling perlu dilatih: ${lemah.nama.toLowerCase()}.</p>` : ''}</section>` : ''}`;
}
const kepalaSantri = (s, atas) => { const p = progres(s, setoranSantri(s.id)), x = terakhir(s.id); return `${atas}<h1>${p.hal > 0 ? `${angka(p.jumlahJuz)} juz <small>${angka(p.hal)} halaman hafalan</small>` : x ? `${bacaanH(x)}<small>bacaan terakhir</small>` : 'Belum mulai'}</h1>`; };
export function riwayat(id, semua, ubah) {
  const d = setoranSantri(id).slice().sort(urutBaru), t = semua ? d : d.slice(0, U.banyak);
  if (!d.length) return '<p class="kosong">Belum ada setoran.</p>';
  return `<div class="daftar">${t.map((x) => `<${ubah ? `button type="button" data-a="lihat" data-v="${esc(x.id)}"` : 'div'} class="setoran"><span class="tgl"><b>${tgl(x.tgl).split(' ')[0]}</b>${tgl(x.tgl).split(' ')[1]}</span><span><b>${bacaanH(x)}</b><small>${KEG[x.keg]} · ${x.nilai.map((n) => n || '-').join(' ')}${x.gagal ? ' · ditolak server' : x.antre ? ' · belum terkirim' : ''}</small>${x.catatan ? `<small class="cat">${esc(x.catatan)}</small>` : ''}</span>${lencana(x.hasil)}</${ubah ? 'button' : 'div'}>`).join('')}</div>${t.length < d.length ? `<button class="kedua penuh" data-a="lebih">Tampilkan ${Math.min(20, d.length - t.length)} lagi</button>` : ''}`;
}
export function layarDetail(id) {
  const s = santriId(id); if (!s) return `<header class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><h1>Santri</h1></header><main><p class="kosong">Santri tidak ditemukan di akun ini.</p></main>`;
  return `<header class="kepala">${`<div class="atas"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><div><b>${esc(s.nama)}</b><p>Kelas ${esc(s.kelas || '-')} · ${s.halaqoh} · ${esc(namaMusyrif(s.musyrif))}</p></div></div>`}${kepalaSantri(s, '')}
    <div class="tombol3"><a href="#setor-${esc(id)}">${ikon('tambah')}Setoran</a><button data-a="wa" data-v="${esc(id)}">${ikon('laporan')}Laporan WA</button><button data-a="target" data-v="${esc(id)}">${ikon('target')}Target</button></div></header>
  <main class="lebar">${isiProgres(s)}<section class="riwayat"><h2 class="judul">Riwayat</h2>${riwayat(id, false, true)}</section></main>`;
}
const anak = () => santriId(U.anak) || santriId(S.saya.id) || S.santri[0];
const pilihAnak = () => (S.santri.length > 1 ? `<div class="cip terang">${S.santri.map((s) => `<button data-a="anak" data-v="${esc(s.id)}" aria-pressed="${s === anak()}">${esc(s.nama)}</button>`).join('')}</div>` : '');
export function layarProgres() {
  const s = anak(); if (!s) return `<header class="kepala"><h1>${esc(S.saya.nama)}</h1></header><main><p class="kosong">Memuat data…</p></main>`;
  return `<header class="kepala">${pilihAnak()}<p>${S.saya.peran === 'santri' ? `Assalamu'alaikum, ${esc(s.nama)}` : `Ananda ${esc(s.nama)}`} · Kelas ${esc(s.kelas || '-')}</p>${kepalaSantri(s, '')}</header><main class="lebar">${isiProgres(s)}</main>`;
}
export function layarRiwayat() { const s = anak(); return `<header class="kepala">${pilihAnak()}<p>${s ? esc(s.nama) : ''}</p><h1>${s ? setoranSantri(s.id).length : 0} setoran tercatat</h1></header><main>${s ? riwayat(s.id, false, false) : ''}</main>`; }

/* ---------- laporan WA ---------- */
export const kunciKirim = (id) => `${id}|${U.periode}|${hariIni()}`;
export function layarLaporan() {
  const semua = santriAktif().filter((s) => !U.guru || s.musyrif === U.guru).map((s) => ({ s, n: dalamPeriode(s.id, U.periode).length })), d = semua.filter((x) => x.n), nol = semua.filter((x) => !x.n), kirim = d.filter((x) => U.terkirim[kunciKirim(x.s.id)]).length;
  return `<header class="kepala"><p>Laporan ke orang tua</p><h1>${d.length ? (kirim === d.length ? 'Semua laporan sudah dibuka' : `${d.length - kirim} laporan siap dikirim`) : 'Belum ada yang bisa dilaporkan'}</h1></header>
  <main><div class="seg">${PERIODE.map(([v, t]) => `<button data-a="periode" data-v="${v}" aria-pressed="${U.periode === v}">${t}</button>`).join('')}</div>
  ${S.saya.peran === 'admin' ? `<select data-i="guru" aria-label="Saring musyrif"><option value="">Semua musyrif</option>${S.musyrif.map((m) => `<option value="${esc(m.id)}" ${U.guru === m.id ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select>${tombolPDF.replace('utama', 'kedua penuh')}` : ''}
  ${d.length ? `<div class="daftar">${d.map(({ s, n }) => { const k = U.terkirim[kunciKirim(s.id)]; return `<div class="baris"><button data-a="wa" data-v="${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${n} setoran${!s.wa && !DEMO ? ' · nomor WA ortu belum ada' : ''}</small></span>${k ? `<em class="len baik">${ikon('cek')}Dibuka ${jam(k)}</em>` : '<em class="kirim">Kirim</em>'}</button></div>`; }).join('')}</div>` : '<p class="kosong">Belum ada setoran di periode ini.</p>'}
  ${nol.length ? `<p class="kecil tengah">${nol.length} santri belum setor di periode ini: ${nol.map((x) => esc(x.s.nama)).join(', ')}.</p>` : ''}</main>`;
}

/* ---------- admin: data santri & musyrif ---------- */
export function layarData() {
  const q = U.cari.trim().toLowerCase(), cocok = (x) => !q || [x.nama, x.id, x.kelas].join(' ').toLowerCase().includes(q), sk = U.data === 'santri';
  const d = (sk ? S.santri : S.musyrif).filter(cocok).sort((a, b) => (b.aktif === true) - (a.aktif === true) || a.nama.localeCompare(b.nama));
  return `<header class="kepala"><p>Data</p><h1>${santriAktif().length} santri, ${S.musyrif.filter((m) => m.aktif).length} pengurus</h1></header><main>
  <div class="seg">${[['santri', 'Santri'], ['musyrif', 'Musyrif & admin']].map(([v, t]) => `<button data-a="tab-data" data-v="${v}" aria-pressed="${U.data === v}">${t}</button>`).join('')}</div>
  ${sk ? `<a class="utama" href="#santri-baru">${ikon('tambah')}Tambah santri</a><button class="kedua penuh" data-a="buat-pin">${ikon('kunci')}Buat PIN yang belum ada</button>` : `<form data-f="musyrif" data-baru="1" class="kartu tambah-cepat"><label for="g-nama">Tambah musyrif</label><div class="isian">${ikon('akun')}<input id="g-nama" name="nama" required maxlength="100" autocomplete="off" placeholder="Nama, misalnya Ustadz Fulan"></div><div class="satu-baris"><div class="isian">${ikon('telepon')}<input id="g-wa" name="wa" inputmode="tel" maxlength="20" placeholder="Nomor WA, 08…" aria-label="Nomor WA"></div><button class="utama">Tambah</button></div><p class="salah" role="alert" hidden></p><p class="kecil">Kode dan PIN-nya dibuat otomatis.</p></form>`}
  ${sk || S.musyrif.length > 8 ? `<div class="cari">${ikon('cari')}<input id="cari" data-i="cari" type="search" placeholder="Cari nama, ${sk ? 'NIS, atau kelas' : 'atau kode'}" aria-label="Cari" value="${esc(U.cari)}"></div>` : ''}
  <div class="daftar" id="hasil-cari">${d.map((x) => `<div class="baris ${x.aktif ? '' : 'redup'}"><a href="#${sk ? 'santri' : 'musyrif'}-${esc(x.id)}">${avatar({ jk: 'L', ...x })}<span><b>${esc(x.nama)}</b><small>${sk ? `${esc(x.id)} · ${esc(x.kelas || '-')} · ${x.halaqoh} · ${esc(namaMusyrif(x.musyrif))}` : `${esc(x.id)} · ${x.peran === 'admin' ? 'Admin' : `${S.santri.filter((s) => s.aktif && s.musyrif === x.id).length} santri`}`}${x.aktif ? '' : ' · nonaktif'}</small></span>${ikon('kanan')}</a>${!sk && x.aktif && (x.wa || DEMO) ? `<a class="chat" target="_blank" rel="noopener" href="${esc(linkWA(x.wa, `Assalamu'alaikum ${x.nama}`))}" aria-label="Chat WA ${esc(x.nama)}">${ikon('laporan')}</a>` : ''}</div>`).join('') || '<p class="kosong">Tidak ketemu.</p>'}</div></main>`;
}
const pilihan = (isi, kini) => isi.map(([v, t]) => `<option value="${esc(v)}" ${v === kini ? 'selected' : ''}>${esc(t)}</option>`).join('');
export const gridJuz = (ada) => `<fieldset class="juz-awal"><legend>Juz yang sudah hafal sebelum pakai aplikasi ini</legend>${Array.from({ length: 30 }, (_, i) => 30 - i).map((j) => `<label><input type="checkbox" name="juz" value="${j}" ${ada.includes(j) ? 'checked' : ''}><span>${j}</span></label>`).join('')}</fieldset>`;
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
  ${pengurus() ? `<section class="kartu"><h2>Kiriman ke server</h2><p>${q.length ? `${q.length} setoran belum terkirim. Datanya aman di HP ini.` : `Semua setoran sudah masuk server.${S.terakhir ? ` Dicek jam ${jam(S.terakhir)}.` : ''}`}</p>${q.filter((x) => x.gagal).map((x) => `<div class="setoran"><span><b>${esc((santriId(x.santri) || {}).nama || x.namaSantri || x.santri)}</b><small>${bacaanH(x)} · ${tgl(x.tgl)}</small><small class="salah">${esc(x.gagal)}</small></span><button class="kedua" data-a="buang-antre" data-v="${esc(x.id)}">Buang</button></div>`).join('')}<button class="kedua penuh" data-a="sinkron" ${S.sibuk ? 'disabled' : ''}>${ikon('ulang')}${S.sibuk ? 'Menyinkronkan…' : 'Sinkronkan sekarang'}</button></section>` : ''}
  ${DEMO ? `<section class="kartu demo"><h2>Coba mode offline</h2><label class="saklar"><input type="checkbox" data-i="luring" ${simulasi.luring ? 'checked' : ''}><span>Pura-pura internet mati</span></label><p class="kecil">Nyalain, catat setoran, lalu matiin lagi. Setorannya terkirim sendiri.</p></section>` : ''}
  <section class="kartu"><h2>Tampilan</h2><div class="seg">${[['auto', 'Ikut HP'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, t]) => `<button data-a="mode" data-v="${v}" aria-pressed="${U.mode === v}">${t}</button>`).join('')}</div>${U.pwa ? `<button class="kedua penuh" data-a="pasang">Pasang di layar utama</button>` : ''}</section>
  <button class="kedua penuh bahaya" data-a="keluar">Keluar</button><p class="kecil tengah">Teks Al-Qur'an: The Noble Qur'an Encyclopedia lewat quran-json (CC BY-SA 4.0). Pembagian halaman: quran-meta (MIT).</p><p class="kecil tengah">Versi ${VERSI}</p></main>`;
}
