// Semua layar selain form setoran.
import { VERSI, esc, ikon, isian, tgl, lalu, angka, inisial, hariIni, geser, selisih, hariSekolah, akhirPekan, bukanSekolah, liburPada, namaLibur, rentang } from './util.js';
import { S, tertahan, setoranSantri, semuaSetoran, santriId, santriUji, santriAktif, namaMusyrif, senomor } from './store.js';
import { progres, saran, porsiKini, urutBaru, aspek, pekanan, ASPEK } from './progres.js';
import { Q, KURIKULUM, barisAyat, bacaanH, juzKe, suratKe, ayatNo, akhirHafal, ayatUrut, urutan, suratUrut, teksAyat, teksJuz, rentang as rentangAyat } from './quran.js';
import { judulTarget, statusTarget, kalimatTarget, ujungTarget, halamanSampai, targetSantri, tabelSekolah, semesterKe, masaSemester, tingkat, NAMA_KELAS, pilihanKelas, cocokKelas, teksKelas, rinciSekolah, ketSelesai, porsi, aturPorsi, rataBaris, perluUjian, banyak, totalHal, posisiAwal, juzLain, awalKosong, belumHafalan } from './target.js';
import { ABSEN, TITIPAN, pilihanAbsen, labelAbsen, teksAbsen, absenPada, absenBerlaku, kehadiran, tanggalKosong, tanggalBolong } from './absen.js';
import { bisaSimpan } from './mushaf.js';
import { grafikHafalan, grafikPekan } from './grafik.js';
import { PERIODE, dalamPeriode, absenPeriode, nomorSah } from './wa.js';
import { KEG, PILIH_UJI, diuji, labelHasil, namaPenguji, lewatExtra } from './kegiatan.js';
import { pilihanKeg, opsiSurat as opsiSuratNomor } from './form.js';
import { DEMO, simulasi } from './api.js';

export const U = { cari: '', data: 'santri', periode: '7', guru: '', anak: '', banyak: 10, terkirim: {}, mode: 'auto', pwa: null, pdf: { v: '30', guru: '', kelas: '' }, input: null, mushaf: null, tgl: '', halaqoh: '', kelas: '', kelasL: '', kelasD: '', cariP: '', perlu: false, penuh: '', extra: 'pilih', cariE: '', kelasE: '' };   // keadaan tampilan
const pengurus = () => S.saya.peran === 'admin' || S.saya.peran === 'musyrif';
const jam = (ms) => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(ms);

export const NAV = {
  musyrif: [['halaqoh', 'halaqoh', 'Halaqoh'], ['extra', 'ujian', 'Extra input'], ['laporan', 'laporan', 'Laporan'], ['akun', 'akun', 'Akun']],
  admin: [['ringkasan', 'ringkas', 'Ringkasan'], ['data', 'data', 'Data'], ['extra', 'ujian', 'Extra input'], ['laporan', 'laporan', 'Laporan'], ['akun', 'akun', 'Akun']],
  ortu: [['progres', 'rumah', 'Progres'], ['riwayat', 'riwayat', 'Riwayat'], ['akun', 'akun', 'Akun']]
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
/** Berapa hari sekolah tanpa setoran. Yang belum pernah setor dihitung sejak aplikasinya dipakai, jadi di hari pertama tidak semua santri langsung ditegur. */
const lamaDiam = (x, s) => { const mulai = x ? geser(x.tgl, 1) : s.terdaftar > S.hitung ? s.terdaftar : S.hitung; return mulai ? hariSekolah(mulai, hariIni()) : 999; };
const lenAbsen = (x) => `<span class="len ${x.hadir === 'Tidak hadir' ? 'ulang' : 'biasa'}">${ikon(x.hadir === 'Tidak hadir' ? 'absen' : 'hadir')}${TITIPAN[pilihanAbsen(x)] || esc(x.alasan)}</span>`;
const terakhir = (id) => setoranSantri(id).slice().sort(urutBaru)[0];
/** Keterangan penguji, cuma buat ujian. */
const oleh = (x) => (diuji(x) ? `<p class="kecil">Diuji oleh ${esc(namaPenguji(x))}</p>` : '');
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
    <p class="kecil tengah">Orang tua masuk pakai NIS anaknya. <span class="nb">Lupa PIN?</span> Hubungi admin sekolah.</p></form>
  ${DEMO ? `<section class="kartu demo"><h2>Mode demo: masuk sebagai</h2><p class="kecil">Semua nama dan data di sini rekaan.</p><div class="dua">${[['M01', '222222', 'Musyrif'], ['A01', '111111', 'Admin'], ['1001', '555555', 'Orang tua']].map(([i, p, t]) => `<button type="button" class="kedua" data-a="demo-masuk" data-i1="${i}" data-p="${p}">${t}</button>`).join('')}</div></section>` : ''}</div></div>`;

/* ---------- pop up Input data ---------- */
const LIPAT = [['Tidak hadir', 'absen', 'Alpha, izin, sakit'], ['Hadir tidak setor', 'hadir', 'Persiapan ziyadah, ujian, belum hafal, dan lainnya'], ['Setoran', 'buku', 'Ziyadah, murojaah, tahsin, ujian kenaikan juz']];
export function isiInput() {
  const { id, tgl: t, buka, lain } = U.input, s = santriId(id), n = setoranSantri(id).filter((x) => x.tgl === t).length, ada = absenPada(id, t), kini = hariIni(), kosong = tanggalKosong(s).slice().reverse(), lama = kosong.some((x) => x !== t);
  const opsi = (h) => `<div class="opsi">${ABSEN[h].map(([v, j, k]) => `<button type="button" data-a="absen" data-h="${h}" data-v="${v}" aria-pressed="${!!ada && !n && ada.hadir === h && pilihanAbsen(ada) === v}"><b>${j}</b>${k ? `<small>${k}</small>` : ''}</button>`).join('')}</div>${lain === h ? `<form data-f="absen" data-h="${h}"><label for="i-lain">Alasannya</label><input id="i-lain" name="catatan" required maxlength="200" autocomplete="off" placeholder="${h === 'Tidak hadir' ? 'Misalnya acara keluarga' : 'Misalnya suara habis'}" value="${esc(ada && ada.hadir === h && pilihanAbsen(ada) === 'Lainnya' ? ada.catatan : '')}"><button class="utama">Simpan</button></form>` : ''}`;
  const po = porsiKini(s, setoranSantri(id));
  return `<h2>Input data ${esc(s.nama)}</h2>${po ? `<p class="kecil porsi">Porsi sehari <b class="${po.telat ? 'telat' : ''}">${po.teks}</b>, mulai dari <span class="nb">${esc(teksAyat(po.dari))}</span>.</p>` : ''}<div class="tgl-input"><label for="i-tgl">${t === kini ? 'Hari ini' : 'Tanggal'}${namaLibur(t) ? ', ' + esc(namaLibur(t)) : ''}</label><input id="i-tgl" type="date" data-i="input-tgl" value="${t}" max="${kini}" min="${geser(kini, -365)}"></div>
    ${lama ? `<div class="kosong-tgl"><p class="kecil"><b>${kosong.length} tanggal belum diisi.</b> Pencet buat mengisi.</p><div class="cip geser panjang">${kosong.map((x) => `<button type="button" data-a="input-hari" data-v="${x}" aria-pressed="${x === t}">${x === kini ? 'Hari ini' : tgl(x, 'singkat')}</button>`).join('')}</div></div>` : ''}
    ${n ? `<p class="info">Sudah setor ${n}x di tanggal ini, jadi otomatis tercatat hadir.</p>` : ada ? `<div class="info sebaris"><span>Tercatat: <b>${esc(teksAbsen(ada))}</b></span><button type="button" class="taut" data-a="hapus-absen" data-v="${esc(ada.id)}">Hapus</button></div>` : ''}
    ${LIPAT.map(([h, i, k], j) => `<section class="lipat ${buka === h ? 'buka' : ''}"><button type="button" data-a="lipat" data-v="${h}" aria-expanded="${buka === h}" aria-controls="lipat-${j}" ${n && j < 2 ? 'disabled' : ''}>${ikon(i)}<span><b>${h === 'Hadir tidak setor' ? 'Hadir, tidak setor' : h}</b><small>${k}</small></span>${ikon('bawah')}</button><div class="lipat-isi" id="lipat-${j}" ${buka === h ? '' : 'inert'}><div>${h === 'Setoran' ? pilihanKeg('input-keg') : opsi(h)}</div></div></section>`).join('')}
    <button class="kedua" data-a="tutup-dialog">Tutup</button>`;
}

const infoServer = () => (S.server && S.server < 9 ? `<section class="kartu demo"><h2>Kode server perlu diganti</h2><p class="kecil">${S.server < 4 ? 'Libur sekolah, angka tanggal yang belum diisi, hafalan awal, dan tabel target' : S.server < 6 ? 'Isi hafalan awal, ubah tabel target, dan atur porsi sehari' : S.server < 7 ? 'Setoran lewat batas juz yang dicatat satu baris, bukan per juz,' : S.server < 8 ? 'PIN yang baru diganti langsung bisa dipakai walau akunnya terkunci, dan penjagaan tebakan PIN yang lebih ketat,' : 'Menguji santri halaqoh lain lewat Extra input, dan nama pengujinya,'} baru jalan setelah kode Apps Script diganti ke versi 9.${S.server < 3 ? ' Absen dan tasmi\' per juz juga baru masuk Sheet setelah itu, sementara datanya aman di HP yang menginput.' : ' Yang lain tetap jalan seperti biasa.'}</p></section>` : '');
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
const TAG = ' <em class="tag-lanjut">Lanjutan</em>';
/** Label hijau: hafalannya sudah lewat target sekolah, entah dari sebelum semester ini atau baru saja lewat. */
const tagLanjut = (s) => (progres(s, setoranSantri(s.id)).targets.some((t) => t.jenis === 'sekolah' && (t.geser || t.status === 'lebih')) ? TAG : '');
const persen = (n) => `${(Math.min(1, Math.max(0, n || 0)) * 100).toFixed(1)}%`;
/** Bar satu semester, biru. Kuning: sisa semester lalu. Hafalannya sudah lewat target semester itu: disambung hijau, sebanding jumlah halamannya. */
const barTarget = (b) => (!b ? '' : b.luar ? `<dd class="rel sambung" aria-hidden="true"><i style="flex:${b.hal.toFixed(1)}"></i><i class="hijau" style="flex:${b.luar.toFixed(2)}"></i></dd>`
  : `<dd class="rel ${b.warna || ''}" aria-hidden="true"><i style="width:${persen(b.isi)}"></i></dd>`);
/** Nama surat yang pakai tanda hubung tidak boleh patah di tengah baris. */
const utuh = (t) => esc(t).replace(/[A-Z][a-z]*-[A-Z](?:[a-z]|&#39;)*(?: \d+(?:–\d+)?)?/g, (m) => `<span class="nb">${m}</span>`);
/** Surat dan ayatnya: nomor ayatnya selalu nempel sama nama suratnya. */
const ruas = (t) => utuh(t).replace(/ (?=\d)/g, '&nbsp;');
const barisRinci = (d) => `<dl class="rinci">${d.map(([a, b, c, bar, kelas, surat, geser]) => `<div${kelas ? ` class="${kelas}"` : ''}><dt>${esc(a)}${kelas === 'kini' ? '<span class="sr">, sekarang</span>' : ''}${geser ? TAG : ''}</dt><dd>${esc(b)}</dd>${surat ? `<dd class="ruas">${ruas(surat)}</dd>` : ''}${barTarget(bar)}${bar && bar.ket ? `<dd class="kecil lewat">${esc(bar.ket)}</dd>` : c ? `<dd class="kecil">${utuh(c)}</dd>` : ''}</div>`).join('')}</dl>`;
const kalimatSelesai = (t, wali) => { const k = ketSelesai(t, wali); return k ? `<p class="kecil">${esc(k)}</p>` : ''; };
const kepalaKhusus = (t, h) => `<div class="sebaris"><${h}>${esc(judulTarget(t))}</${h}><p class="ruas">${ruas(ujungTarget(t))}</p>${chipTarget(t)}</div>`;
/** Target khusus dengan barnya, atau grafiknya kalau ada. */
function blokKhusus(t, h, grafik = '') {
  return `${kepalaKhusus(t, h)}<p class="kecil">${esc(kalimatTarget(t, S.saya.peran === 'ortu'))}</p>${grafik || `<div class="rel" role="img" aria-label="${angka(t.dapat)} dari ${angka(t.hal)} halaman, seharusnya sudah ${angka(t.mestinya)}"><i style="width:${persen(t.hal ? t.dapat / t.hal : 1)}"></i></div>`}`;
}
/** Target sekolah: semesternya, sisa semester lalu, porsi sehari, dan grafiknya. Target khusus di bawahnya, atau jadi yang utama kalau target sekolahnya sudah lewat semua. */
function kartuTarget(p, s, d) {
  const wali = S.saya.peran === 'ortu', t = p.targets.find((x) => x.jenis === 'sekolah'), k = p.targets.find((x) => x.jenis === 'khusus'), ada = Object.keys(p.tambah).some((x) => x >= geser(hariIni(), -90)), kosong = ada ? '<p class="kecil">Ziyadah 90 hari terakhir:</p>' + grafikHafalan({ ...p, target: null }) : '';
  if (!t) return `<section class="kartu ${k ? 'target' : ''}">${k ? blokKhusus(k, 'h2', k.hal < .05 ? kosong : grafikHafalan({ ...p, target: k })) : `<h2>Ziyadah, 90 hari terakhir</h2>${grafikHafalan({ ...p, target: null })}`}</section>`;
  const juz = perluUjian(p, d).find((j) => !wali || !p.juz[KURIKULUM.indexOf(j) + 1].ada), lanjut = KURIKULUM[KURIKULUM.indexOf(juz) + 1], telanjur = juz && p.juz[KURIKULUM.indexOf(lanjut)].ada > 0, ukur = !t.lewat && !t.murojaah && !t.tamat && !['belum', 'nanti'].includes(t.status) && !(t.tercapai && !Object.keys(t.tambah).length);   // sudah selesai sebelum aplikasinya dipakai: grafiknya cuma garis datar
  return `<section class="kartu target"><div class="sebaris"><h2>${esc(judulTarget(t))}</h2>${chipTarget(t)}</div>${kalimatSelesai(t, wali)}${barisRinci(rinciSekolah(t, { wali, berikut: saran(s, d, 'Ziyadah', 'quran').dari, rata: rataBaris(s, p), semua: p.targets, layar: true }))}
    ${t.status === 'belum' && pengurus() && S.server >= 6 ? `<button class="utama" data-a="hafalan" data-v="${esc(s.id)}">Isi hafalan awal</button>` : ''}
    ${juz ? `<div class="info sebaris"><span>${wali ? `Alhamdulillah, juz ${juz} sudah selesai dihafal. Berikutnya ujian kenaikan juz, baru lanjut ke juz ${lanjut}.` : telanjur ? `Juz ${juz} sudah selesai, tapi ujian kenaikan juznya belum tercatat.` : `Juz ${juz} sudah selesai. Ujian kenaikan juz dulu, baru lanjut ke juz ${lanjut}.`}</span>${pengurus() ? `<button type="button" class="taut" data-a="input-ujian" data-v="${esc(s.id)}">Input ujian</button>` : ''}</div>` : ''}
    ${t.perluKhusus ? (pengurus() ? `<button class="utama" data-a="target" data-v="${esc(s.id)}">${ikon('target')}Buat target khusus</button>` : '<p class="info">Target berikutnya dibuat khusus buat ananda. Ditunggu ya, Ayah/Bunda.</p>') : ''}
    ${ukur ? grafikHafalan({ ...p, target: t }) : k && t.tamat ? '' : kosong}${k ? `<div class="lain">${blokKhusus(k, 'h3', t.tamat && k.hal >= .05 ? grafikHafalan({ ...p, target: k }) : '')}</div>` : ''}</section>`;
}
/** Peta juz, terisi dari bawah. Biru: sampai target semester ini. Hijau: tambahan yang sudah lewat target, dan baru ada kalau target semester ininya selesai. Di bawahnya capaian terakhir, juznya ikut mushaf seperti petanya. */
function petaJuz(p) {
  const t = p.targets.find((x) => x.jenis === 'sekolah'), luar = (t && t.luarJuz) || {}, ada = Object.values(luar).some((x) => x > .05);
  const isi = (j) => {
    const f = j.ada / j.dari, h = luar[j.no] > .05 ? Math.min(luar[j.no], j.ada) : 0, semua = h > j.ada - .05, ket = `${angka(j.ada)} dari ${angka(j.dari)} halaman${h ? `, ${semua ? '' : `${angka(h)} halaman `}sudah lewat target` : ''}`;
    return `<button type="button" data-a="juz" data-v="Juz ${j.no}: ${ket}" class="${f > .995 ? 'penuh' : f > 0 ? 'ada' : ''}${!h ? '' : semua ? ' hijau' : ' campur'}" style="--f:${(f * 100).toFixed(0)}%${h ? `;--b:${((j.ada - h) / j.dari * 100).toFixed(0)}%` : ''}" aria-label="Juz ${j.no}, ${ket}"><span>${j.no}</span></button>`;
  };
  return `<section class="kartu"><h2>Peta 30 juz</h2><div class="peta">${p.juz.map(isi).join('')}</div>${ada ? '<div class="kunci-warna"><span><i style="background:var(--data)"></i>Sampai target semester ini</span><span><i style="background:var(--hijau)"></i>Lewat target</span></div>' : ''}<p class="kecil" id="ket-juz" aria-live="polite">Ketuk satu juz buat lihat jumlah halamannya.</p>${p.capaian ? `<div class="capaian"><h3>Capaian terakhir</h3><dl>${[['Juz', juzKe(p.capaian)], ['Surat', Q.surat[suratKe(p.capaian)][0]], ['Ayat', ayatNo(p.capaian)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>` : ''}</section>`;
}
function isiProgres(s) {
  const d = setoranSantri(s.id), p = progres(s, d), as = aspek(d), x = terakhir(s.id), lemah = as.filter((a) => a.n > 2).sort((a, b) => a.rata - b.rata)[0], tahsin = s.halaqoh === 'Tahsin' && p.hal === 0 && !p.targets.length;
  return `${x ? `<section class="kartu akhir"><h2>${diuji(x) ? KEG[x.keg] : 'Setoran terakhir'}, ${lalu(x.tgl)}</h2><p class="besar">${bacaanH(x)}</p>${oleh(x)}<div class="nilai-ringkas">${ASPEK.map((a, i) => (x.nilai[i] ? `<span class="n${x.nilai[i]}"><b>${x.nilai[i]}</b>${a}</span>` : '')).join('')}</div>${lencana(x)}${x.catatan ? `<blockquote>${esc(x.catatan)}<cite>${esc(namaPenguji(x) || x.namaMusyrif)}</cite></blockquote>` : ''}</section>` : `<p class="kosong kartu">${untukWali('Belum ada setoran. Nanti catatan ananda muncul di sini.', 'Belum ada setoran yang dicatat.')}</p>`}
  ${tahsin ? '' : `${kartuTarget(p, s, d)}
  ${petaJuz(p)}`}
  ${kartuHadir(s.id)}
  <section class="kartu"><h2>Setoran per pekan</h2>${grafikPekan(pekanan(d))}</section>
  ${as.some((a) => a.n) ? `<section class="kartu"><h2>Rata-rata nilai 30 hari</h2>${as.map((a) => `<div class="ukur"><div><b>${a.nama}</b><span>${a.huruf}</span></div><div class="rel"><i style="width:${a.rata / 4 * 100}%"></i></div></div>`).join('')}${lemah && lemah.rata < 3.5 ? `<p class="info">${untukWali(`Yang masih perlu dilatih: ${lemah.nama.toLowerCase()}. Dibantu murojaah di rumah ya, Ayah/Bunda.`, `Paling perlu dilatih: ${lemah.nama.toLowerCase()}.`)}</p>` : ''}</section>` : ''}`;
}
const kepalaSantri = (s, atas) => { const p = progres(s, setoranSantri(s.id)), x = terakhir(s.id); return `${atas}<h1>${p.hal > 0 ? `${angka(p.jumlahJuz)} juz <small>${angka(p.hal)} halaman hafalan</small>` : x ? `${bacaanH(x)}<small>bacaan terakhir</small>` : 'Belum mulai'}</h1>`; };
export function riwayat(id, semua, ubah) {
  const d = [...setoranSantri(id), ...absenBerlaku(id)].sort(urutBaru), t = semua ? d : d.slice(0, U.banyak), tahan = (x) => (x.gagal ? ' · ditolak server' : x.antre ? ' · belum terkirim' : '');
  if (!d.length) return `<p class="kosong">${untukWali('Belum ada catatan. Nanti setoran ananda muncul di sini.', 'Belum ada catatan.')}</p>`;
  const isi = (x) => (x.hadir ? `<span><b>${x.hadir === 'Tidak hadir' ? 'Tidak hadir' : 'Hadir, tidak setor'}</b><small>${esc(labelAbsen(x))}${tahan(x)}</small>${x.catatan && x.alasan !== 'Lainnya' ? `<small class="cat">${esc(x.catatan)}</small>` : ''}</span>${lenAbsen(x)}`
    : `<span><b>${bacaanH(x)}</b><small>${KEG[x.keg]} · ${x.nilai.map((n) => n || '-').join(' ')}${tahan(x)}</small>${diuji(x) ? `<small>Diuji oleh ${esc(namaPenguji(x))}</small>` : ''}${x.catatan ? `<small class="cat">${esc(x.catatan)}</small>` : ''}</span>${lencana(x)}`);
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
  const s = anak(); if (!s) return belumMuat() || `<header class="kepala"><h1>${esc(S.saya.nama)}</h1></header><main><p class="kosong">Data ananda belum ketemu. Coba hubungi admin sekolah ya.</p></main>`;
  return `<header class="kepala">${salam()}${pilihAnak()}<p>Ananda ${esc(s.nama)}, <span class="nb">kelas ${esc(s.kelas || '-')}</span></p>${kepalaSantri(s, '')}</header><main class="lebar">${kartuLibur(hariIni())}${isiProgres(s)}</main>`;
}
export function layarRiwayat() { const s = anak(); if (!s) return layarProgres(); const n = setoranSantri(s.id).length; return `<header class="kepala">${pilihAnak()}<p>${esc(s.nama)}</p><h1>${n ? `Sudah ${n} setoran` : 'Belum ada setoran'}</h1></header><main>${kartuKosong(s)}${riwayat(s.id, false, false)}</main>`; }

/** Pengaman terakhir kalau satu layar gagal digambar: jangan sampai kosong. */
export const layarGagal = () => '<header class="kepala"><p>Mutabaah Alquran</p><h1>Halaman ini gagal dibuka</h1></header><main><p class="kosong">Datanya tetap aman. Coba buka ulang, atau pindah ke menu lain dulu.</p><button class="utama" data-a="muat-ulang">Buka ulang aplikasi</button></main>';

/* ---------- laporan WA ---------- */
export const kunciKirim = (id) => `${id}|${U.periode}|${hariIni()}`;
export function layarLaporan() {
  if (!S.terakhir) return belumMuat();
  if (U.kelasL && !adaSantriDi(U.guru, U.kelasL)) U.kelasL = '';
  const semua = santriAktif().filter((s) => (!U.guru || s.musyrif === U.guru) && cocokKelas(s, U.kelasL)).map((s) => ({ s, n: dalamPeriode(s.id, U.periode).length, a: absenPeriode(s.id, U.periode).length })), d = semua.filter((x) => x.n || x.a), nol = semua.filter((x) => !x.n && !x.a), kirim = d.filter((x) => U.terkirim[kunciKirim(x.s.id)]).length;
  return `<header class="kepala"><p>Laporan ke orang tua</p><h1>${d.length ? (kirim === d.length ? 'Semua laporan sudah dibuka' : `${d.length - kirim} laporan siap dikirim`) : 'Belum ada yang bisa dilaporkan'}</h1></header>
  <main><div class="seg">${PERIODE.map(([v, t]) => `<button data-a="periode" data-v="${v}" aria-pressed="${U.periode === v}">${t}</button>`).join('')}</div>
  <div class="dua-saring">${S.saya.peran === 'admin' ? `<select data-i="guru" aria-label="Saring musyrif"><option value="">Semua musyrif</option>${urutGuru(S.musyrif).map((m) => `<option value="${esc(m.id)}" ${U.guru === m.id ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select>` : ''}${saringKelas('kelas-lap', U.kelasL, santriAktif())}</div>${S.saya.peran === 'admin' ? `<button class="kedua penuh" data-a="pdf">${ikon('unduh')}Unduh laporan PDF</button>` : ''}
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
/** Lebih dari segini, nama musyrif tidak dideretkan lagi, tapi dipilih dari daftar yang bisa dicari. */
const RAPAT = 8;
/** Musyrif yang banyak diurutkan menurut nama, tanpa sebutan Ust., Ustadz, atau Ustadzah. Yang sedikit tetap urutan di Sheet. */
export const urutGuru = (d) => { const n = (m) => m.nama.replace(/^ust\w*\.?\s+/i, ''); return d.length > RAPAT ? [...d].sort((a, b) => n(a).localeCompare(n(b), 'id')) : d; };
/** Semua pilihan halaqoh. '-' buat santri yang belum punya musyrif. */
const pilihanHalaqoh = () => { const guru = guruAktif(); return [...urutGuru(guru).map((m) => [m.id, m.nama]), ...(guru.length && santriAktif().some((s) => !guru.some((m) => m.id === s.musyrif)) ? [['-', 'Belum ada musyrif']] : [])]; };
const cocokGuru = (v) => { const ada = v === '-' && new Set(guruAktif().map((m) => m.id)); return (s) => !v || (ada ? !ada.has(s.musyrif) : s.musyrif === v); };
/** Saringan musyrif dan kelas dipakai bareng. Gabungan yang kosong tidak pernah ditampilkan: yang terakhir dipilih yang dipakai, satunya balik ke Semua. */
export const adaSantriDi = (guru, kelas) => { const g = cocokGuru(guru); return santriAktif().some((s) => g(s) && cocokKelas(s, kelas)); };
/** Dropdown kelas, cuma muncul kalau kelasnya lebih dari satu. */
export const saringKelas = (i, v, santri) => { const d = pilihanKelas(santri); return d.length > 1 ? `<select class="kls" data-i="${i}" aria-label="Saring kelas">${pilihan([['', 'Semua kelas'], ...d], v)}</select>` : ''; };
const dataPantau = (t, pilih = U.halaqoh) => {
  const g = cocokGuru(pilih);
  return santriAktif().filter((s) => g(s) && cocokKelas(s, U.kelas)).map((s) => { const x = setoranSantri(s.id).filter((y) => y.tgl === t).sort(urutBaru), a = absenPada(s.id, t); return { s, x, a, j: x.length ? 'setor' : !a ? 'belum' : a.hadir === 'Tidak hadir' ? 'absen' : 'tanpa' }; });
};
/** Mundur atau maju satu hari, akhir pekan dan libur yang tidak ada catatannya dilewati. */
export function geserPantau(n) {
  const kini = hariIni(), ada = new Set(santriAktif().flatMap((s) => [...setoranSantri(s.id), ...absenBerlaku(s.id)]).map((x) => x.tgl)); let t = hariPantau(), i = 0;
  do { t = geser(t, n); i++; } while (i < 90 && t < kini && bukanSekolah(t) && !ada.has(t));
  U.tgl = t < kini ? t : '';
}
const cincin = (t, n, N, w = '') => `<div class="cincin" role="img" aria-label="${t} ${n} dari ${N} santri"${w ? ` style="--w:${w}"` : ''}><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26"/>${n ? `<circle class="isi" cx="30" cy="30" r="26" pathLength="100" stroke-dasharray="${(n / N * 100).toFixed(1)} 100"/>` : ''}</svg><div><span>${t}</span><b>${n}<small>/${N}</small></b></div></div>`;
const namaHalaqoh = (s) => esc(namaMusyrif(s.musyrif) === '-' ? 'Belum ada musyrif' : namaMusyrif(s.musyrif));
/** Porsi yang lagi ditambah karena telat atau masih punya sisa semester lalu ditulis di sebelah namanya, supaya musyrif langsung tahu waktu menyimak. */
const porsiTelat = (s) => { const p = porsi(progres(s, setoranSantri(s.id)).targets); return p.telat ? ` <em class="telat nb">${p.teks}</em>` : ''; };
/** Setoran terakhir dalam satu baris, dipakai buat santri yang belum diinput. */
const barisTerakhir = (s) => { const x = terakhir(s.id); return x ? `${x.keg === 'Ujian' ? 'Ujian ' : lewatExtra(x.keg) ? "Tasmi' " : ''}${bacaanH(x)} · ${x.hasil === 'Ulangi' ? (diuji(x) ? 'belum lulus · ' : 'ulangi · ') : ''}<span class="nb">${lalu(x.tgl)}</span>` : `Kelas ${esc(s.kelas || '-')} · belum ada setoran`; };
/** Admin: per halaqoh, sudah berapa yang diinput. Yang belum punya musyrif ikut ditulis supaya kelihatan. Kalau halaqohnya banyak, cuma lima yang paling tertinggal. */
function kartuPerHalaqoh(semua, t) {
  const guru = guruAktif(), pekan = geser(hariIni(), -6), ada = (o) => guru.some((m) => m.id === o.s.musyrif), lepas = semua.filter((o) => !ada(o)); if (lepas.length && !guru.length) return `<p class="info">${lepas.length} santri belum punya musyrif. Atur di menu Data.</p>`;
  const beres = (k) => k.filter((o) => o.j !== 'belum').length, d = [...guru.map((m) => [m.id, m.nama, semua.filter((o) => o.s.musyrif === m.id)]), ['-', 'Belum ada musyrif', lepas]].filter(([, , k]) => k.length); if (U.halaqoh || d.length < 2) return '';
  const rapat = d.length > RAPAT;
  const libur = bukanSekolah(t), kurang = !rapat ? d : libur ? d.filter(([, , k]) => beres(k)).sort((a, b) => beres(b[2]) - beres(a[2])) : d.filter(([, , k]) => beres(k) < k.length).sort((a, b) => beres(a[2]) / a[2].length - beres(b[2]) / b[2].length || b[2].length - a[2].length);
  const baris = ([id, nama, k]) => { const b = beres(k), n = k.filter((o) => { const x = terakhir(o.s.id); return x && x.tgl >= pekan; }).length; return `<button class="ukur" data-a="halaqoh" data-v="${esc(id)}"><div><b>${esc(nama)}</b><span>${b} dari ${k.length}</span></div><div class="rel"><i style="width:${b / k.length * 100}%"></i></div>${t === hariIni() ? `<small>${n} santri setor dalam 7 hari terakhir</small>` : ''}</button>`; };
  return `<section class="kartu per-halaqoh"><h2>Sudah diinput per halaqoh</h2>${rapat ? `<p class="kecil">${libur ? (kurang.length ? `Hari libur, tapi ${kurang.length} halaqoh tetap ada catatannya.` : 'Hari libur, jadi tidak ada yang wajib diinput.') : kurang.length ? `${d.length - kurang.length} dari ${d.length} halaqoh sudah lengkap.${kurang.length > 5 ? ' Ini yang paling banyak belum diinput.' : ''}` : `Semua ${d.length} halaqoh sudah lengkap.`}</p>` : ''}${(rapat ? kurang.slice(0, 5) : kurang).map(baris).join('')}${rapat ? `<button class="kedua" data-a="pilih-halaqoh">Lihat semua ${d.length} halaqoh</button>` : ''}</section>`;
}
/** Santri dikelompokkan menurut target utamanya: [status, tulisan pendek, judul daftar, warna]. lebih: target semester ini selesai dan sudah nambah lagi. hutang: masih ada sisa target semester lalu. belum: hafalan awalnya belum diisi. */
export const STATUS = [['lebih', 'Melebihi', 'Melebihi target', 'k7'], ['sesuai', 'Sesuai', 'Sesuai target', 'k2'], ['kurang', 'Tertinggal', 'Tertinggal', 'k4'], ['hutang', 'Sisa semester lalu', 'Sisa semester lalu', 'k5']];
export function kelompokTarget(santri) {
  const k = { lebih: [], sesuai: [], kurang: [], hutang: [], belum: [], tahsin: [], lain: [] };
  santri.forEach((s) => { const p = progres(s, setoranSantri(s.id)), t = p.targets[0]; (k[t ? t.status : belumHafalan(s, p) ? 'tahsin' : 'lain'] || k.lain).push({ s, t }); });
  [k.hutang, k.kurang].forEach((x) => x.sort((a, b) => b.t.kurangnya - a.t.kurangnya)); k.n = STATUS.reduce((n, [v]) => n + k[v].length, 0); return k;
}
const batangTarget = (k) => `<div class="tumpuk" aria-hidden="true">${STATUS.filter(([v]) => k[v].length).map(([v, , , c]) => `<i class="${c}" style="flex:${k[v].length}"></i>`).join('')}</div><div class="kunci-warna">${STATUS.map(([v, t, , c]) => `<span><i class="${c}"></i>${t} <b>${k[v].length}</b></span>`).join('')}</div>`;
const isiAwal = (n) => `<div class="info sebaris"><span><b>${n} santri</b> belum diisi hafalan awalnya, jadi targetnya belum kebaca.</span><a class="taut" href="#hafalan">Isi</a></div>`;
function kartuStatus(santri, awal = true) {
  const k = kelompokTarget(santri), b = awal && S.server >= 6 ? k.belum.length : 0; if (!k.n && !b) return '';
  return `<section class="kartu"><div class="sebaris"><h2>Target hafalan</h2>${k.n ? '<button class="taut" data-a="status-target">Lihat santrinya</button>' : ''}</div>${k.n ? batangTarget(k) : ''}${b ? isiAwal(b) : ''}</section>`;
}
const ketStatus = (t) => {
  const maju = (x) => (x.jenis === 'sekolah' ? `${angka(Math.min(x.dapat, x.penuh - .1))} dari ${x.penuh} halaman` : `${angka(x.dapat)} dari ${angka(x.hal)} halaman`);
  if (t.status === 'hutang') return `Kurang ${banyak(t.hutang, t.hutangBaris)} · porsi ${porsi([t]).teks}`;
  const khusus = t.jenis === 'khusus' && !t.sendiri ? 'Target khusus: ' : '';
  if (t.status === 'kurang') return `${khusus}${maju(t)}, ${t.lewat ? 'kurang' : 'tertinggal'} ${banyak(t.kurangnya, t.kurangBaris).replace(' halaman', '')}`;
  if (t.jenis === 'sekolah' && t.tamat && t.murojaah) return "Murojaah persiapan tasmi' 5 juz";
  if (t.jenis === 'sekolah' && t.status === 'lebih') return `Sudah lewat ${banyak(t.luar, t.luarBaris)} dari target`;
  if (t.jenis === 'sekolah' && t.tercapai) return t.tamat ? `Semua target sekolah sudah selesai${t.perluKhusus ? ', belum ada target khusus' : ''}` : 'Target semester ini sudah selesai';
  return `${khusus}${maju(t)}${t.tercapai ? ', sudah tercapai' : t.beda > t.tol ? `, lebih cepat ${angka(t.beda)}` : ''}${t.geser ? `, ${ruas(rentangAyat(t.mula, t.sampai))}` : ''}`;
};
/** Isi pop up: siapa yang masih punya sisa semester lalu, tertinggal, sesuai, dan melebihi target. */
export function daftarStatus(k) {
  return STATUS.slice().reverse().map(([v, , judul]) => (k[v].length ? `<h3 class="judul">${judul} <span>${k[v].length}</span></h3>${v === 'hutang' ? '<p class="kecil">Target semester lalu belum selesai.</p>' : v === 'lebih' ? '<p class="kecil">Target semester ini sudah selesai dan hafalannya terus bertambah.</p>' : ''}<div class="daftar">${k[v].map(({ s, t }) => `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${ketStatus(t)}</small></span>${ikon('kanan')}</a></div>`).join('')}</div>` : '')).join('')
    + (k.belum.length ? `<p class="kecil">${k.belum.length} santri belum diisi hafalan awalnya, jadi belum dihitung.</p>` : '') + (k.tahsin.length ? `<p class="kecil">${k.tahsin.length} santri masih tahsin, target hafalannya belum dihitung.</p>` : '');
}
/** Admin: santri yang lama tidak setor, tertinggal, masih punya sisa semester lalu, atau perlu dibuatkan target khusus. Tiga teratas dulu. */
function kartuPerlu(santri) {
  const kini = hariIni(), info = santri.map((s) => { const x = terakhir(s.id), d = progres(s, setoranSantri(s.id)).targets, t = d.filter((y) => y.kurangnya > 2); return { s, x, t, khusus: d.some((y) => y.perluKhusus), diam: lamaDiam(x, s), berat: Math.max(0, ...t.map((y) => y.kurangnya)) }; });
  const lama = (i) => (i.diam >= 5 ? i.diam : 0), perlu = info.filter((i) => i.diam >= 5 || i.t.length || i.khusus).sort((a, b) => lama(b) - lama(a) || b.berat - a.berat), tampil = U.perlu ? perlu : perlu.slice(0, 3);
  const sebab = (id) => { const a = absenBerlaku(id, geser(kini, -6)).sort((x, y) => (x.tgl < y.tgl ? 1 : -1))[0]; const p = a && pilihanAbsen(a); return a ? `, terakhir ${esc(p === 'Lainnya' ? a.catatan : (a.alasan === 'Lainnya' ? p : labelAbsen(a)).toLowerCase())}` : ''; };
  const target = (y) => `${y.status === 'hutang' ? 'sisa semester lalu' : y.lewat ? 'kurang' : 'tertinggal'} ${banyak(y.kurangnya, y.kurangBaris)}${y.jenis === 'khusus' && !y.sendiri ? ' dari target khusus' : ''}`, besar = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  return `<section class="perlu"><h2 class="judul">Perlu perhatian <span>${perlu.length}</span></h2>${perlu.length ? `<div class="daftar">${tampil.map(({ s, x, t, khusus, diam }) => `<div class="baris"><a href="#detail-${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${besar([diam >= 5 ? (x ? `tidak setor ${diam} hari sekolah` : 'belum pernah setor') + sebab(s.id) : '', ...t.map(target), khusus ? 'semua target sekolah selesai, perlu target khusus' : ''].filter(Boolean).join(' · '))}</small></span>${ikon('kanan')}</a></div>`).join('')}</div>${perlu.length > tampil.length ? `<button class="kedua penuh" data-a="perlu">Tampilkan ${perlu.length - tampil.length} lagi</button>` : ''}` : '<p class="kosong">Semua santri rutin setor dan sesuai target.</p>'}</section>`;
}
/** Semua yang ada di bawah pilihan tanggal dan kolom cari. Dipisah supaya bisa diganti di tempat waktu data baru masuk atau santri dicari. */
export function isiPantau() {
  const kini = hariIni(), t = hariPantau(), q = U.cariP.trim().toLowerCase(), libur = bukanSekolah(t), semua = dataPantau(t), N = semua.length, n = (j) => semua.filter((o) => o.j === j).length, santri = semua.map((o) => o.s);
  const d = semua.filter(({ s }) => !q || [s.nama, s.id, s.kelas].join(' ').toLowerCase().includes(q));
  const lamaDulu = (k) => { const x = new Map(k.map((o) => [o, (terakhir(o.s.id) || {}).tgl || ''])); return k.sort((a, b) => (x.get(a) < x.get(b) ? -1 : +(x.get(a) > x.get(b)))); };   // yang paling lama tidak setor di atas
  const isi = ({ s, x, a }) => (x.length ? x.map((z) => `${KEG[z.keg]}${diuji(z) ? `, ${bacaanH(z).replace('Juz', 'juz')}` : ` ${bacaanH(z)}`}, nilai ${z.nilai[0]}, ${labelHasil(z).toLowerCase()}${z.penguji && z.penguji !== s.musyrif ? `, diuji ${esc(namaPenguji(z))}` : ''}`).join('<br>') : a ? esc(labelAbsen(a) + (a.catatan && a.alasan !== 'Lainnya' ? ': ' + a.catatan : '')) : barisTerakhir(s));
  const daftar = `<div>${KELOMPOK.map(([j, judul]) => { const k = d.filter((o) => o.j === j); if (j === 'belum') lamaDulu(k); const tampil = !q && k.length > 30 && U.penuh !== j ? k.slice(0, 20) : k; return k.length ? `<section><h2 class="judul">${j === 'belum' && libur ? 'Belum ada catatan' : judul} <span>${k.length}</span></h2><div class="daftar">${tampil.map((o) => `<div class="baris"><a href="#detail-${esc(o.s.id)}">${avatar(o.s)}<span><b>${esc(o.s.nama)}${j === 'belum' ? porsiTelat(o.s) : ''}${tagLanjut(o.s)}</b><small>${kelola() && !U.halaqoh ? namaHalaqoh(o.s) + '<br>' : ''}${isi(o)}</small></span></a>${tombolTambah(o.s, t)}</div>`).join('')}</div>${tampil.length < k.length ? `<button class="kedua penuh" data-a="penuh" data-v="${j}">Tampilkan ${k.length - tampil.length} santri lagi</button>` : ''}</section>` : ''; }).join('') || (q ? tidakKetemu() : '<p class="kosong">Belum ada santri di halaqoh ini.</p>')}${q || kelola() || t !== kini ? '' : kartuStatus(santri)}</div>`;
  if (q) return daftar;
  const kosong = tanggalBolong(santri), bolongLama = kosong.length && (t !== kini || kosong.some(([x]) => x !== kini));   // kalau cuma hari ini yang belum lengkap, daftarnya sudah kelihatan di bawah
  return `<div>${kelola() ? infoServer() + kartuSalah() : ''}${kartuLibur(t)}${N ? `<div class="cincin4">${cincin('Sudah diinput', N - n('belum'), N)}${cincin('Setor', n('setor'), N)}${cincin('Hadir, tidak setor', n('tanpa'), N, '#74aef4')}${cincin('Tidak hadir', n('absen'), N, '#d9820a')}</div>` : ''}
  ${bolongLama ? `<section class="belum-lengkap"><h2>${kosong.length} tanggal <br>belum lengkap</h2><div class="cip geser panjang">${kosong.slice(0, 40).map(([x, k]) => `<button data-a="pantau-hari" data-v="${x}" aria-pressed="${x === t}">${x === kini ? 'Hari ini' : tgl(x, 'singkat')}<i class="bolong">${k}</i><span class="sr"> santri belum diinput</span></button>`).join('')}</div></section>` : ''}
  ${kelola() ? kartuPerHalaqoh(semua, t) + (t === kini ? kartuStatus(santri) + kartuPerlu(santri) : '') : ''}</div>${daftar}`;
}
/** Yang dicari tidak ada di saringan ini, padahal bisa jadi ada di kelas atau halaqoh lain. */
function tidakKetemu() {
  const di = [U.kelas === '-' ? 'santri tanpa kelas' : U.kelas ? teksKelas(U.kelas, santriAktif()) : '', U.halaqoh ? 'halaqoh ini' : ''].filter(Boolean).join(' ');
  return `<p class="kosong">Tidak ketemu${di ? ` di ${esc(di)}` : ''}.</p>${di ? '<button class="kedua penuh" data-a="semua-santri">Cari di semua santri</button>' : ''}`;
}
/** Kolom cari dan saringan kelas, sebaris. Yang santrinya sedikit dan kelasnya cuma satu tidak perlu dua-duanya. */
const barisCari = () => {
  const kelas = saringKelas('kelas-pantau', U.kelas, santriAktif()), cari = `<div class="cari">${ikon('cari')}<input id="cari" data-i="cari-pantau" type="search" placeholder="${kelas ? 'Cari santri' : 'Cari nama santri'}" aria-label="Cari santri" value="${esc(U.cariP)}"></div>`;
  return kelas ? `<div class="cari-kelas">${cari}${kelas}</div>` : santriAktif().length > (kelola() ? 8 : 15) ? cari : '';
};
/** Pengganti deretan nama kalau musyrifnya banyak: satu tombol yang membuka daftar. */
const tombolHalaqoh = (d) => { const x = d.find(([v]) => v === U.halaqoh); return `<div class="pilih-guru halaqoh"><button data-a="pilih-halaqoh" aria-haspopup="dialog">${ikon('halaqoh')}<span>${x ? esc(x[1]) : 'Semua musyrif'}</span>${ikon('bawah')}</button>${x ? `<button class="lepas" data-a="halaqoh" data-v="" aria-label="Tampilkan semua musyrif">${ikon('tambah')}</button>` : ''}</div>`; };
/** Isi pop up: semua musyrif, bisa dicari, plus sudah berapa santrinya yang diinput di tanggal yang lagi dibuka. */
export function isiPilihHalaqoh() {
  const t = hariPantau(), libur = bukanSekolah(t), d = dataPantau(t, ''), guru = new Set(guruAktif().map((m) => m.id)), baris = (id, nama, k) => { const n = k.filter((o) => o.j !== 'belum').length, ket = !k.length ? `Tidak ada santri ${esc(teksKelas(U.kelas, santriAktif()))}` : libur ? `${k.length} santri${n ? `, ${n} diinput` : ''}` : n < k.length ? `${n} dari ${k.length} santri sudah diinput` : `${k.length} santri, semua sudah diinput`; return `<div class="baris" data-cari="${esc(nama.toLowerCase())}"><button data-a="halaqoh" data-v="${esc(id)}" aria-pressed="${U.halaqoh === id}">${id === '' ? `<span class="ava" aria-hidden="true">${ikon('halaqoh')}</span>` : avatar({ nama: id === '-' ? '?' : nama })}<span><b>${esc(nama)}</b><small class="${n < k.length || !n ? '' : 'beres'}">${ket}</small></span>${U.halaqoh === id ? ikon('cek') : ''}</button></div>`; };
  return `<h2>Pilih musyrif</h2><div class="cari tetap">${ikon('cari')}<input data-i="cari-guru" type="search" placeholder="Cari nama musyrif" aria-label="Cari musyrif" autocomplete="off"></div><div class="daftar pilih-daftar">${baris('', 'Semua musyrif', d)}${pilihanHalaqoh().map(([id, nama]) => baris(id, nama, d.filter((o) => (id === '-' ? !guru.has(o.s.musyrif) : o.s.musyrif === id)))).join('')}</div><p class="kosong" id="guru-kosong" hidden>Tidak ketemu.</p>`;
}
export function layarUtama() {
  if (!S.terakhir) return belumMuat();
  const kini = hariIni(), t = hariPantau(), guru = guruAktif(), libur = bukanSekolah(t), tanpa = kelola() && santriAktif().some((s) => !guru.some((m) => m.id === s.musyrif)), pilih = kelola() ? pilihanHalaqoh() : [];
  if (!santriAktif().length) return `<header class="kepala">${salam()}<h1>${kelola() ? 'Belum ada santri' : 'Halaqoh masih kosong'}</h1></header><main>${kelola() ? infoServer() + kartuSalah() : ''}<p class="kosong">${kelola() ? 'Mulai dari menu Data: tambah musyrif, lalu santri.' : 'Admin belum menaruh santri di halaqoh ini.'}</p></main>`;
  if (U.halaqoh && !(U.halaqoh === '-' ? tanpa : guru.some((m) => m.id === U.halaqoh))) U.halaqoh = '';
  if (U.kelas && !adaSantriDi(U.halaqoh, U.kelas)) U.kelas = '';
  const d = dataPantau(t), N = d.length, beres = d.filter((o) => o.j !== 'belum').length, pekan = geser(kini, -6), hariKini = t === kini, tambah = (a, z) => d.reduce((n, { s }) => n + progres(s, setoranSantri(s.id)).antara(a, z), 0);
  const setorPekan = kelola() && hariKini ? d.reduce((n, { s }) => n + setoranSantri(s.id).filter((x) => x.tgl >= pekan && x.tgl <= kini).length, 0) : 0, hal = tambah(setorPekan ? pekan : t, t);
  const kecil = setorPekan ? `7 hari: ${setorPekan} setoran, ${angka(hal)} hal baru` : hal >= 0.05 ? `Ziyadah ${angka(hal)} halaman` : '', rapat = pilih.length > RAPAT, cari = barisCari();
  const judul = libur ? (beres ? `${beres} santri diinput${hariKini ? ' hari ini' : ''}` : hariKini ? 'Hari ini libur' : 'Tidak ada catatan') : beres === N ? `Semua santri${U.kelas ? ' ' + esc(teksKelas(U.kelas, santriAktif())) : ''} sudah diinput` : `${beres} dari ${N} santri sudah diinput`;
  return `<header class="kepala">${salam()}<h1>${judul}${kecil ? `<small>${kecil}</small>` : ''}<small class="segar ${S.luring || S.galat ? 'mati' : ''}"><i></i>${S.luring ? 'Offline, data' : 'Diperbarui'} jam ${jam(S.terakhir)}</small></h1>${kelola() ? `<button class="pil" data-a="pdf" aria-label="Unduh laporan PDF">${ikon('unduh')}PDF</button>` : ''}</header>
  <main${kelola() ? ' class="lebar"' : ''}>${rapat ? `<div class="saring${cari.startsWith('<div class="cari-kelas') ? ' berkelas' : ''}">` : ''}<div class="pilih-tgl"><button data-a="pantau-geser" data-v="-1" aria-label="Hari sebelumnya">${ikon('kiri')}</button><label>${ikon('kalender')}<span>${hariKini ? 'Hari ini · ' : ''}${tgl(t, t.slice(0, 4) === kini.slice(0, 4) ? 'singkat' : 'sedang')}</span><input type="date" data-i="pantau-tgl" value="${t}" max="${kini}" aria-label="Pilih tanggal"></label><button data-a="pantau-geser" data-v="1" aria-label="Hari berikutnya" ${hariKini ? 'disabled' : ''}>${ikon('kanan')}</button></div>
  ${rapat ? tombolHalaqoh(pilih) + cari + '</div>' : ''}<div class="bukan-kini" ${hariKini ? 'hidden' : ''}><span>Ini data <b>${judulHari(t)}</b></span><button data-a="pantau-hari" data-v="${kini}">Ke hari ini</button></div>
  ${pilih.length > 1 && !rapat ? `<div class="cip geser halaqoh" role="group" aria-label="Halaqoh">${[['', 'Semua'], ...pilih].map(([v, x]) => `<button data-a="halaqoh" data-v="${esc(v)}" aria-pressed="${U.halaqoh === v}">${esc(x)}</button>`).join('')}</div>` : ''}
  ${rapat ? '' : cari}
  <div id="isi-pantau">${isiPantau()}</div></main>`;
}

/* ---------- Extra input: ujian tasmi' juz'i dan badal. Pengujinya diacak, jadi semua santri bisa dipilih ---------- */
const cariUji = (...isi) => { const q = U.cariE.trim().toLowerCase(); return !q || isi.join(' ').toLowerCase().includes(q); };
const kelasGuru = (s) => `Kelas ${esc(s.kelas || '-')} · ${namaHalaqoh(s)}`;
const adaLain = () => [...santriAktif(), ...S.lain];
/** Semua hasil ujian yang boleh dilihat akun ini: yang dia uji sendiri, dan ujian santrinya oleh penguji lain. */
const hasilUji = () => semuaSetoran().filter(diuji).sort(urutBaru);
/** Baris daftarnya dipisah, supaya kolom cari tidak ikut digambar ulang waktu diketik. */
export function isiExtra() {
  const nama = (x) => santriUji(x.santri) || { nama: x.namaSantri || x.santri, kelas: '' }, kosong = (t) => `<p class="kosong">${t}</p>`, lagi = (n) => (n > 0 ? `<button class="kedua penuh" data-a="lebih">Tampilkan ${Math.min(20, n)} lagi</button>` : '');
  if (U.extra === 'hasil') {
    const d = hasilUji().filter((x) => cariUji(nama(x).nama, namaPenguji(x)) && cocokKelas(nama(x), U.kelasE)), t = d.slice(0, U.banyak);
    return d.length ? `<div class="daftar">${t.map((x) => `<button type="button" class="setoran" data-a="lihat" data-v="${esc(x.id)}"><span class="tgl"><b>${tgl(x.tgl).split(' ')[0]}</b>${tgl(x.tgl).split(' ')[1]}</span><span><b>${esc(nama(x).nama)}</b><small>${bacaanH(x)} · ${KEG[x.keg]}${x.gagal ? ' · ditolak server' : x.antre ? ' · belum terkirim' : ''}</small><small>Diuji oleh ${esc(namaPenguji(x))}</small></span>${lencana(x)}</button>`).join('')}</div>${lagi(d.length - t.length)}` : kosong(hasilUji().length ? 'Tidak ketemu.' : 'Belum ada hasil ujian.');
  }
  const d = adaLain().filter((s) => cariUji(s.nama, s.id, s.kelas, namaMusyrif(s.musyrif)) && cocokKelas(s, U.kelasE)).sort((a, b) => a.nama.localeCompare(b.nama, 'id')), t = d.slice(0, 20 + U.banyak);
  return d.length ? `<div class="daftar">${t.map((s) => `<div class="baris"><button data-a="uji" data-v="${esc(s.id)}">${avatar(s)}<span><b>${esc(s.nama)}</b><small>${kelasGuru(s)}</small></span><em class="kirim">Uji</em></button></div>`).join('')}</div>${lagi(d.length - t.length)}` : kosong(adaLain().length ? 'Tidak ketemu.' : 'Belum ada santri.');
}
export function layarExtra() {
  if (!S.terakhir) return belumMuat();
  const semua = adaLain(); if (U.kelasE && !semua.some((s) => cocokKelas(s, U.kelasE))) U.kelasE = '';
  const kini = hariIni(), n = new Set(hasilUji().filter((x) => x.tgl === kini && lewatExtra(x.keg) && (kelola() || !x.penguji || x.penguji === S.saya.id)).map((x) => x.santri)).size, kelas = saringKelas('kelas-extra', U.kelasE, semua);
  const cari = `<div class="cari">${ikon('cari')}<input id="cari" data-i="cari-extra" type="search" placeholder="Cari santri" aria-label="Cari santri" value="${esc(U.cariE)}"></div>`;
  return `<header class="kepala"><p>Extra input, tasmi' juz'i dan badal</p><h1>${n ? `${n} santri diuji hari ini` : 'Uji santri semua halaqoh'}</h1></header><main>
  ${S.server < 9 ? (kelola() ? infoServer() : '<p class="info">Santri dari halaqoh lain muncul di sini setelah admin mengganti kode server.</p>') : ''}<div class="seg">${[['pilih', 'Pilih santri'], ['hasil', 'Hasil ujian']].map(([v, t]) => `<button data-a="tab-extra" data-v="${v}" aria-pressed="${U.extra === v}">${t}</button>`).join('')}</div>
  ${kelas ? `<div class="cari-kelas">${cari}${kelas}</div>` : cari}<div id="hasil-extra">${isiExtra()}</div></main>`;
}
/** Pop up setelah santrinya dipilih: mau diuji apa. */
export function isiUji(id) {
  const s = santriUji(id), x = setoranSantri(id).filter((y) => lewatExtra(y.keg)).sort(urutBaru)[0];
  return `<h2>Uji ${esc(s.nama)}</h2><p class="kecil porsi">${kelasGuru(s)}</p>${x ? `<p class="info">Terakhir ${lalu(x.tgl)}: ${bacaanH(x)}, ${labelHasil(x).toLowerCase()}, diuji ${esc(namaPenguji(x))}.</p>` : ''}${pilihanKeg('uji-keg', '', PILIH_UJI)}<button class="kedua" data-a="tutup-dialog">Tutup</button>`;
}
/** Admin: siapa yang menguji. Namanya sendiri di atas, sisanya urut nama. */
export function isiPenguji(kini, tanya = '') {
  const guru = S.musyrif.filter((m) => m.aktif || m.id === kini).sort((a, b) => (b.id === S.saya.id) - (a.id === S.saya.id) || a.nama.localeCompare(b.nama, 'id'));
  return `<h2>Diuji oleh</h2>${tanya ? `<p class="info">${tanya}</p>` : ''}${guru.length > RAPAT ? `<div class="cari tetap">${ikon('cari')}<input data-i="cari-guru" type="search" placeholder="Cari nama musyrif" aria-label="Cari musyrif" autocomplete="off"></div>` : ''}<div class="daftar pilih-daftar">${guru.map((m) => `<div class="baris" data-cari="${esc(m.nama.toLowerCase())}"><button data-a="pilih-penguji" data-v="${esc(m.id)}" aria-pressed="${m.id === kini}">${avatar({ nama: m.nama })}<span><b>${esc(m.nama)}</b><small>${m.id === S.saya.id ? 'Akun ini' : m.peran === 'admin' ? 'Admin' : `${S.santri.filter((s) => s.aktif && s.musyrif === m.id).length} santri`}</small></span>${m.id === kini ? ikon('cek') : ''}</button></div>`).join('')}</div><p class="kosong" id="guru-kosong" hidden>Tidak ketemu.</p><button class="kedua penuh" data-a="tutup-dialog">Batal</button>`;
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

/* ---------- isian target khusus anak ---------- */
const akhirBulan = (t) => geser(geser(t.slice(0, 8) + '28', 4).slice(0, 8) + '01', -1);
/** Pilihan cepat masa target. Tanggalnya tetap bisa diubah. Dihitung sejak hari ini, bukan dari awal bulan yang sudah lewat. */
export function masaTarget() {
  const k = hariIni(), y = +k.slice(0, 4), ganjil = +k.slice(5, 7) > 6, senin = geser(k, -((new Date(k).getUTCDay() + 6) % 7)), bln = k.slice(0, 8) + '01', depan = geser(akhirBulan(k), 1);
  const s1 = (t) => [`${t}-07-01`, `${t}-12-31`], s2 = (t) => [`${t}-01-01`, `${t}-06-30`];
  const d = { 'Semester ini': ganjil ? s1(y) : s2(y), 'Semester depan': ganjil ? s2(y + 1) : s1(y), 'Bulan ini': [bln, akhirBulan(k)], 'Bulan depan': [depan, akhirBulan(depan)], 'Pekan ini': [senin, geser(senin, 4)], 'Pekan depan': [geser(senin, 7), geser(senin, 11)] };
  Object.values(d).forEach((m) => { if (m[0] < k) m[0] = k < m[1] ? k : m[1]; });
  return d;
}
/** Masa yang disarankan: yang sedang jalan, kecuali sisanya tinggal sedikit. */
const saranMasa = (a, b, sisa) => { const m = masaTarget(); return selisih(hariIni(), m[a][1]) >= sisa ? m[a] : m[b]; };
const pilihMasa = (t) => { const m = masaTarget(); return `<div class="cip kecil-cip geser">${Object.keys(m).map((x) => `<button type="button" data-a="t-masa" data-v="${x}" aria-pressed="${m[x][0] === t.mulai && m[x][1] === t.selesai}">${x}</button>`).join('')}</div>`; };
function isianTarget(t, p) {
  const surat = S.server >= 5 && !t.hal, i = t.sampai ? suratKe(t.sampai) : -1;
  return `<input type="hidden" name="cara" value="${surat ? 'surat' : 'hal'}" data-lama="${surat ? 'surat' : 'hal'}">${S.server >= 5 ? `<div class="seg" role="group" aria-label="Cara mengisi target"><button type="button" data-a="t-cara" data-v="surat" aria-pressed="${surat}">Sampai surat</button><button type="button" data-a="t-cara" data-v="hal" aria-pressed="${!surat}">Jumlah halaman</button></div>` : ''}
    <div class="cara" data-cara="surat" ${surat ? '' : 'hidden'}><div class="cip kecil-cip geser panjang">${KURIKULUM.map((j) => `<button type="button" data-a="t-juz" data-v="${j}" aria-pressed="${t.sampai === akhirHafal(j)}">Juz ${j}</button>`).join('')}</div><div class="manual"><label for="${p}-s">Sampai surat dan ayat</label><select id="${p}-s" name="surat" data-i="t-surat"><option value="">Pilih surat</option>${opsiSuratNomor(i)}</select><input name="ayat" type="number" inputmode="numeric" min="1" value="${t.sampai ? ayatNo(t.sampai) : ''}" placeholder="Ayat" aria-label="Sampai ayat" data-i="t-isi"></div></div>
    <div class="cara" data-cara="hal" ${surat ? 'hidden' : ''}><label for="${p}-h">Berapa halaman</label><input id="${p}-h" name="hal" inputmode="decimal" autocomplete="off" maxlength="5" value="${t.hal ? angka(t.hal) : ''}" placeholder="Misalnya 20, kira-kira 1 juz" data-i="t-isi"></div>
    <div class="cara"><b class="nama-isian">Masa target</b>${pilihMasa(t)}</div><div class="dua"><div><label for="${p}-a">Mulai</label><input id="${p}-a" name="mulai" type="date" value="${t.mulai || ''}" data-i="t-isi"></div><div><label for="${p}-z">Selesai</label><input id="${p}-z" name="selesai" type="date" value="${t.selesai || ''}" data-i="t-isi"></div></div>`;
}
/** Kalimat di bawah isian, langsung menghitung apa yang barusan diisi buat santri ini. */
export function kenaTarget(t, s) {
  if (!t.hal && !t.sampai) return 'Kosongkan kalau tidak perlu target khusus.';
  const sah = t.mulai && t.selesai && t.selesai >= t.mulai, hari = sah ? hariSekolah(t.mulai, t.selesai) : 0, kini = hariIni();
  const x = targetSantri({ ...s, kelas: '', target: { hal: 0, sampai: 0, ...t, ...(sah ? {} : { mulai: kini, selesai: kini }) } }, progres(s, setoranSantri(s.id))).at(-1), perlu = Math.max(0, x.hal);
  const isi = t.sampai ? (perlu < .05 ? `Sampai ${teksAyat(t.sampai)} semuanya sudah hafal.` : `${s.nama} perlu tambah ${angka(perlu)} halaman sampai ${teksAyat(t.sampai)}.`) : `Tambah ${angka(t.hal)} halaman, kira-kira sampai ${teksAyat(x.ujung)}.`;
  return `${isi}${sah ? ` Ada ${hari} hari sekolah${perlu >= .05 && hari >= 5 ? `, jadi sekitar ${angka(perlu / hari * 5)} halaman per pekan` : ''}.` : t.mulai && t.selesai ? ' Tanggal selesai tidak boleh sebelum tanggal mulai.' : ''}`;
}
/** Target khusus satu anak, dibuka dari halaman santri. Tambahan di luar target sekolahnya. */
export function formTargetSantri(s) {
  const ada = s.target.hal || s.target.sampai, [mulai, selesai] = saranMasa('Bulan ini', 'Bulan depan', 7), t = ada ? s.target : { mulai, selesai }, u = progres(s, setoranSantri(s.id)).targets.find((x) => x.jenis === 'sekolah');
  return `<h2>Target khusus ${esc(s.nama)}</h2><p class="kecil">${u ? (u.tamat && !u.murojaah ? 'Semua target sekolahnya sudah lewat. Tentukan target berikutnya di sini.' : 'Target sekolahnya sudah otomatis. Isi ini kalau anaknya perlu target tambahan yang beda.') : 'Cuma berlaku buat anak ini.'}</p><form data-f="target"><input type="hidden" name="id" value="${esc(s.id)}">
    ${isianTarget(t, 't')}<p class="kecil kena" aria-live="polite">${esc(kenaTarget(t, s))}</p>${S.server >= 6 ? '' : `<details class="lipat-juz"><summary><span>Juz yang sudah hafal dari awal: <b>${s.juzAwal.length ? teksJuz(s.juzAwal).replace('Juz ', '') : 'belum ada'}</b></span></summary>${gridJuz(s.juzAwal)}</details>`}<p class="salah" role="alert" hidden></p><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Simpan</button></div></form>${ada ? `<button class="kedua penuh bahaya" data-a="hapus-target" data-v="${esc(s.id)}">${ikon('hapus')}Hapus target khusus</button>` : ''}${S.server >= 6 ? `<p class="kecil tengah">Hafalan awal: ${esc(teksAwal(s))}. <button type="button" class="taut" data-a="hafalan" data-v="${esc(s.id)}">Ubah</button></p>` : ''}`;
}

/* ---------- hafalan sebelum pakai aplikasi ---------- */
const teksAwal = (s) => { const z = posisiAwal(s), l = juzLain(s), lain = l.length ? teksJuz(l).toLowerCase() : ''; return z > 0 ? `sampai ${teksAyat(z)}${lain ? `, tambah ${lain}` : ''}` : lain || (z ? 'belum diisi' : 'belum ada'); };
let opsi = '';
/** Pilihan surat dalam urutan hafalan sekolah. nilai: nomor surat 1–114. */
const opsiSurat = (nilai) => { opsi = opsi || suratUrut().map(([j, d]) => `<optgroup label="${j}">${d.map((i) => `<option value="${i + 1}">${esc(Q.surat[i][0])}</option>`).join('')}</optgroup>`).join(''); return nilai > 0 ? opsi.replace(`value="${nilai}"`, `value="${nilai}" selected`) : opsi; };
/** Surat dan ayat terakhir. depan: pilihan sebelum daftar surat, [isi, tulisan]. z: nomor ayat, 0 atau -1 berarti pilihan di depan. */
const isianSurat = (p, label, depan, z) => { const i = z > 0 ? suratKe(z) + 1 : 0; return `<div class="manual surat"><label for="${p}-s">${label}</label><select id="${p}-s" name="hs" data-i="h-surat">${depan.map(([v, t]) => `<option value="${v}" ${!i && +v === z ? 'selected' : ''}>${t}</option>`).join('')}${opsiSurat(i)}</select><input name="ha" type="number" inputmode="numeric" ${i ? `value="${ayatNo(z)}"` : 'hidden'} aria-label="${label}, nomor ayat" data-i="h-ayat"></div>`; };
const AWAL = [['-1', 'Belum diisi'], ['0', 'Belum ada hafalan']];
/** Satu santri di isian hafalan awal. data-lama: isi sebelum diubah, supaya yang dikirim cuma yang berubah. */
const barisAwal = (s) => { const z = posisiAwal(s); return `<div class="awal" data-id="${esc(s.id)}" data-lama="${z}">${isianSurat('h' + s.id, esc(s.nama), AWAL, z)}</div>`; };
export const formHafalan = (s) => `<h2>Hafalan awal ${esc(s.nama)}</h2><p class="kecil">Sudah hafal sampai mana sebelum setorannya dicatat di aplikasi ini? Urutannya mulai An-Naba', ikut tabel target sekolah.</p><form data-f="hafalan">${barisAwal(s).replace(`>${esc(s.nama)}</label>`, '>Hafal sampai</label>')}<p class="salah" role="alert" hidden></p><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Simpan</button></div></form>`;
/** Semester terakhir yang mestinya sudah tuntas buat kelas ini. Sepekan-dua pekan terakhir semester sudah dianggap tuntas. */
function tuntasTerakhir(k, kini = hariIni()) { let n = semesterKe(String(k), kini); if (!n) return null; const z = masaSemester(n, kini)[1]; if (kini <= z && hariSekolah(kini, z) > 10) n--; const T = tabelSekolah(); while (n > 0 && !T[n - 1].hal) n--; return n > 0 ? T[n - 1] : null; }
/** Satu halaman buat semua santri: yang belum diisi di atas, dikelompokkan per kelas. */
export function layarHafalan() {
  const urut = (a, b) => tingkat(a.kelas) - tingkat(b.kelas) || a.kelas.localeCompare(b.kelas, 'id', { numeric: true }) || a.nama.localeCompare(b.nama), santri = santriAktif().filter((s) => !belumHafalan(s, progres(s, setoranSantri(s.id)))).sort(urut);
  const kosong = santri.filter((s) => awalKosong(s)), sudah = santri.filter((s) => !awalKosong(s)), kelas = [...new Set(kosong.map((s) => tingkat(s.kelas)))];
  const grup = (k) => { const d = kosong.filter((s) => tingkat(s.kelas) === k), r = tuntasTerakhir(k); return `<section class="kartu"><h2 class="judul-kelas">${NAMA_KELAS[k] ? `Kelas ${NAMA_KELAS[k]}` : 'Kelas lainnya'} <span>${d.length} santri</span></h2>${r && d.length > 1 ? `<button type="button" class="kedua penuh" data-a="h-tuntas" data-v="${r.sampai}">Isi semua: tuntas semester ${r.n}</button><p class="kecil">Semester ${r.n} targetnya sampai ${esc(teksAyat(r.sampai))}. Setelah itu tinggal ubah yang belum sampai situ.</p>` : ''}${d.map(barisAwal).join('')}</section>`; };
  return `<header class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><div><h1>Hafalan awal</h1><p>${kosong.length ? `${kosong.length} santri belum diisi` : 'Semua santri sudah diisi'}</p></div></header><main class="form">${S.server < 6 ? infoServer() || '<p class="kosong">Admin perlu mengganti kode server dulu.</p>' : `<p class="info">Tiap santri sudah hafal sampai mana <b>sebelum setorannya dicatat di aplikasi ini</b>? Dari sini kelihatan siapa yang masih punya sisa semester lalu.</p>
    ${santri.length ? `<form data-f="hafalan">${kelas.map(grup).join('')}${sudah.length ? `<details class="kartu sudah" ${kosong.length ? '' : 'open'}><summary>Sudah diisi, ${sudah.length} santri</summary>${sudah.map(barisAwal).join('')}</details>` : ''}<p class="salah" role="alert" hidden></p><div class="simpan"><button class="utama">Simpan</button></div></form>` : '<p class="kosong">Belum ada santri tahfizh.</p>'}`}</main>`;
}

/* ---------- admin: tabel target sekolah dan porsi sehari ---------- */
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
/** Tanggal patokan buat semester n: yang lagi jalan atau yang berikutnya. */
const patokan = (n) => { const k = hariIni(), y = +k.slice(0, 4), lewat = +k.slice(5, 7) > 6; return n % 2 ? `${y}-07-01` : `${lewat ? y + 1 : y}-01-01`; };
/** Apa artinya isian ini, langsung dihitung. Salah isi: tulisannya di `galat`. */
export function kenaTabel({ n, sampai, dari, ke }) {
  const T = tabelSekolah(), dulu = T.slice(0, n - 1).reverse().find((x) => x.sampai), nanti = T.slice(n).find((x) => x.sampai); if (dari > ke) return { galat: 'Bulan selesai tidak boleh sebelum bulan mulai.' };
  if (!sampai) return { teks: 'Semester ini tidak ada hafalan baru, cuma murojaah.' };
  if (dulu && urutan(sampai) <= urutan(dulu.sampai)) return { galat: `Harus lewat dari ${teksAyat(dulu.sampai)}, target semester ${dulu.n}.` };
  if (nanti && urutan(sampai) >= urutan(nanti.sampai)) return { galat: `Harus sebelum ${teksAyat(nanti.sampai)}, target semester ${nanti.n}.` };
  const mulai = dulu ? urutan(dulu.sampai) + 1 : 0, y = patokan(n).slice(0, 4), a = `${y}-${String(dari).padStart(2, '0')}-01`, z = akhirBulan(`${y}-${String(ke).padStart(2, '0')}-01`), hari = hariSekolah(a, z); let baris = 0;
  for (let k = mulai; k <= urutan(sampai); k++) baris += barisAyat()[ayatUrut(k)];
  return { teks: `Mulai ${teksAyat(ayatUrut(mulai))}, ${totalHal(halamanSampai(sampai) - (dulu ? halamanSampai(dulu.sampai) : 0))} halaman atau ${angka(baris, 0)} baris. Ada ${hari} hari sekolah, jadi paling sedikit ${angka(baris / (hari || 1))} baris sehari.` };
}
export function formTabel(n) {
  const r = tabelSekolah()[n - 1], awal = n % 2 ? 7 : 1, bulan = (nama, label, kini) => `<div><label for="tb-${nama}">${label}</label><select id="tb-${nama}" name="${nama}" data-i="h-ayat">${[0, 1, 2, 3, 4, 5].map((i) => `<option value="${awal + i}" ${awal + i === kini ? 'selected' : ''}>${BULAN[awal + i - 1]}</option>`).join('')}</select></div>`;
  return `<h2>Target kelas ${NAMA_KELAS[r.kelas]}, semester ${n}</h2><form data-f="tabel" data-n="${n}">${isianSurat('tb', 'Hafal sampai', [['0', 'Murojaah saja']], r.sampai)}<div class="dua">${bulan('dari', 'Mulai awal', r.dari)}${bulan('ke', 'Selesai akhir', r.ke)}</div><p class="kecil kena" aria-live="polite">${esc(kenaTabel(r).teks || '')}</p><p class="salah" role="alert" hidden></p><div class="dua"><button type="button" class="kedua" data-a="tutup-dialog">Batal</button><button class="utama">Simpan</button></div></form>`;
}
function layarTarget() {
  const kini = hariIni(), santri = santriAktif(), ubah = S.server >= 6, k = kelompokTarget(santri), p = aturPorsi(), tanpa = santri.filter((s) => !NAMA_KELAS[tingkat(s.kelas)]);
  const baris = (r) => {
    const [a, z] = masaSemester(r.n, kini), jalan = (r.n % 2 > 0) === +kini.slice(5, 7) > 6 && a <= kini && z >= kini;
    const isi = `<span class="tgl"><b>${r.n}</b>sem</span><span><b>${r.hal ? `<span class="nb">${esc(teksAyat(ayatUrut(r.a)))}</span> – <span class="nb">${esc(teksAyat(r.sampai))}</span>` : "Murojaah persiapan tasmi' 5 juz"}</b><small>${r.dari === r.ke ? BULAN[r.dari - 1] : `${BULAN[r.dari - 1]}–${BULAN[r.ke - 1]}`}${r.hal ? `, ${totalHal(r.hal)} halaman` : ''}</small></span>${jalan ? '<span class="len baik">Sekarang</span>' : ''}`;
    return ubah ? `<button type="button" class="setoran" data-a="tabel" data-v="${r.n}">${isi}${jalan ? '' : ikon('ubah')}</button>` : `<div class="setoran">${isi}</div>`;
  };
  const khusus = santri.map((s) => ({ s, d: progres(s, setoranSantri(s.id)).targets })), punya = khusus.filter((x) => x.d.some((t) => t.jenis === 'khusus')), perlu = khusus.filter((x) => x.d.some((t) => t.perluKhusus)), cip = (d) => `<div class="cip kecil-cip">${d.slice(0, 30).map((x) => `<a href="#detail-${esc(x.s.id)}">${esc(x.s.nama)}</a>`).join('')}${d.length > 30 ? `<span>${d.length - 30} lagi</span>` : ''}</div>`;
  return `${infoServer()}${ubah && k.belum.length ? `<section class="kartu demo"><h2>${k.belum.length} santri belum diisi hafalan awalnya</h2><p class="kecil">Status targetnya baru bisa dihitung kalau aplikasinya tahu tiap anak sudah hafal sampai mana.</p><a class="utama" href="#hafalan">Isi sekarang</a></section>` : ''}${kartuStatus(santri, false)}
  ${tanpa.length ? `<p class="info">${tanpa.length} santri belum diisi kelasnya, jadi belum kena target sekolah: ${tanpa.slice(0, 10).map((s) => esc(s.nama)).join(', ')}${tanpa.length > 10 ? ', dan lainnya' : ''}.</p>` : ''}
  ${[7, 8, 9].map((x) => `<section class="tabel-kelas"><h2 class="judul">Kelas ${NAMA_KELAS[x]} <span>${santri.filter((s) => tingkat(s.kelas) === x).length} santri</span></h2><div class="daftar">${tabelSekolah().filter((r) => r.kelas === x).map(baris).join('')}</div></section>`).join('')}
  <p class="info">Anak yang hafalannya sudah lewat target tetap dapat jumlah halaman yang sama tiap semester, mulai dari ayat sesudah hafalan terakhirnya. Di sebelah namanya ada label${TAG}</p>
  <section class="kartu"><h2>Porsi setoran sehari</h2><p class="kecil">Yang tepat waktu ${p.min}–${p.maks} baris. Yang telat atau masih punya sisa semester lalu ditambah ${p.tambah}, jadi ${p.min + p.tambah}–${p.maks + p.tambah} baris sampai kekejar.</p>${ubah ? `<form data-f="porsi"><div class="tiga">${[['min', 'Paling sedikit', 1], ['maks', 'Paling banyak', 1], ['tambah', 'Tambahan', 0]].map(([v, l, b]) => `<div><label for="po-${v}">${l}</label><input id="po-${v}" name="${v}" type="number" inputmode="numeric" min="${b}" max="60" required value="${p[v]}"></div>`).join('')}</div><p class="salah" role="alert" hidden></p><button class="utama">Simpan</button></form>` : ''}</section>
  <section class="kartu"><h2>Target khusus</h2><p class="kecil">Dibuat per anak dari halaman santrinya, buat yang perlu target tambahan di luar target sekolah.</p>${perlu.length ? `<p class="kecil"><b>Perlu dibuatkan:</b></p>${cip(perlu)}` : ''}${punya.length ? `<p class="kecil"><b>Sudah punya:</b></p>${cip(punya)}` : ''}</section>
  ${ubah && !k.belum.length ? '<a class="kedua penuh" href="#hafalan">Lihat atau ubah hafalan awal</a>' : ''}`;
}

/* ---------- admin: data santri, musyrif, target, dan libur ---------- */
export function layarData() {
  if (!S.terakhir) return belumMuat();
  const tab = `<div class="seg">${[['santri', 'Santri'], ['musyrif', 'Musyrif'], ['target', 'Target'], ['libur', 'Libur']].map(([v, t]) => `<button data-a="tab-data" data-v="${v}" aria-pressed="${U.data === v}">${t}</button>`).join('')}</div>`;
  if (U.data === 'target') { const k = kelompokTarget(santriAktif()); return `<header class="kepala"><p>Target hafalan sekolah</p><h1>${k.hutang.length ? `${k.hutang.length} santri masih punya sisa semester lalu` : k.kurang.length ? `${k.kurang.length} santri tertinggal` : k.n && !k.belum.length ? 'Semua sesuai target' : '5 juz dalam 6 semester'}</h1></header><main>${tab}${layarTarget()}</main>`; }
  if (U.data === 'libur') { const kini = hariIni(), l = S.libur.filter((x) => x.selesai >= kini).sort((a, b) => (a.mulai < b.mulai ? -1 : 1))[0]; return `<header class="kepala"><p>Libur selain Sabtu–Minggu</p><h1>${l ? `${esc(l.ket)} ${l.mulai <= kini ? 'sampai' : 'mulai'} ${tgl(l.mulai <= kini ? l.selesai : l.mulai)}` : 'Belum ada libur berikutnya'}</h1></header><main>${tab}${isiLibur()}</main>`; }
  const q = U.cari.trim().toLowerCase(), cocok = (x) => !q || [x.nama, x.id, x.kelas].join(' ').toLowerCase().includes(q), sk = U.data === 'santri'; if (U.kelasD && !S.santri.some((s) => cocokKelas(s, U.kelasD))) U.kelasD = '';
  const kelas = sk ? saringKelas('kelas-data', U.kelasD, S.santri) : '', diKelas = kelas && U.kelasD ? teksKelas(U.kelasD, S.santri) : '';
  const d = (sk ? S.santri : S.musyrif).filter((x) => cocok(x) && (!diKelas || cocokKelas(x, U.kelasD))).sort((a, b) => (b.aktif === true) - (a.aktif === true) || a.nama.localeCompare(b.nama));
  return `<header class="kepala"><p>Data</p><h1>${diKelas ? `${santriAktif().filter((s) => cocokKelas(s, U.kelasD)).length} santri ${esc(diKelas)}` : `${santriAktif().length} santri, ${S.musyrif.filter((m) => m.aktif).length} pengurus`}</h1></header><main>
  ${tab}
  ${sk ? `<a class="utama" href="#santri-baru">${ikon('tambah')}Tambah santri</a><button class="kedua penuh" data-a="buat-pin">${ikon('kunci')}Buat PIN yang belum ada</button>` : `<form data-f="musyrif" data-baru="1" class="kartu tambah-cepat"><label for="g-nama">Tambah musyrif</label><div class="isian">${ikon('akun')}<input id="g-nama" name="nama" required maxlength="100" autocomplete="off" placeholder="Nama, misalnya Ustadz Fulan"></div><div class="satu-baris"><div class="isian">${ikon('telepon')}<input id="g-wa" name="wa" inputmode="tel" maxlength="20" placeholder="Nomor WA, 08…" aria-label="Nomor WA"></div><button class="utama">Tambah</button></div><p class="salah" role="alert" hidden></p><p class="kecil">Kode dan PIN-nya dibuat otomatis.</p></form>`}
  ${kelas ? '<div class="cari-kelas">' : ''}${sk || S.musyrif.length > 8 ? `<div class="cari">${ikon('cari')}<input id="cari" data-i="cari" type="search" placeholder="${kelas ? 'Cari santri' : `Cari nama, ${sk ? 'NIS, atau kelas' : 'atau kode'}`}" aria-label="Cari nama, ${sk ? 'NIS, atau kelas' : 'atau kode'}" value="${esc(U.cari)}"></div>` : ''}${kelas ? kelas + '</div>' : ''}
  <div class="daftar" id="hasil-cari">${d.map((x) => `<div class="baris ${x.aktif ? '' : 'redup'}"><a href="#${sk ? 'santri' : 'musyrif'}-${esc(x.id)}">${avatar({ jk: 'L', ...x })}<span><b>${esc(x.nama)}${sk && x.aktif ? tagLanjut(x) : ''}</b><small>${sk ? `${esc(x.id)} · ${esc(x.kelas || '-')} · ${x.halaqoh} · ${esc(namaMusyrif(x.musyrif))}` : `${esc(x.id)} · ${x.peran === 'admin' ? 'Admin' : `${S.santri.filter((s) => s.aktif && s.musyrif === x.id).length} santri`}`}${x.aktif ? '' : ' · nonaktif'}</small></span>${ikon('kanan')}</a>${!sk && x.aktif && x.peran !== 'admin' ? `<button class="chat" data-a="wa-guru" data-v="${esc(x.id)}" aria-label="Kirim rekap halaqoh ke ${esc(x.nama)}">${ikon('laporan')}</button>` : ''}</div>`).join('') || `<p class="kosong">Tidak ketemu${diKelas ? ` di ${esc(U.kelasD === '-' ? 'santri tanpa kelas' : diKelas)}` : ''}.</p>`}</div></main>`;
}
const pilihan = (isi, kini) => isi.map(([v, t]) => `<option value="${esc(v)}" ${v === kini ? 'selected' : ''}>${esc(t)}</option>`).join('');
export const gridJuz = (ada) => `<fieldset class="juz-awal"><legend>Juz yang sudah hafal sebelum pakai aplikasi ini</legend>${KURIKULUM.map((j) => `<label><input type="checkbox" name="juz" value="${j}" ${ada.includes(j) ? 'checked' : ''}><span>${j}</span></label>`).join('')}</fieldset>`;
/** Di halaman data santri: target sekolahnya otomatis ikut kelas, target khususnya bisa diatur. */
function kartuTargetSantri(s) {
  const d = progres(s, setoranSantri(s.id)).targets, khusus = d.some((t) => t.jenis === 'khusus'), isi = (t) => (t.jenis === 'khusus' ? `${kepalaKhusus(t, 'h3')}<p class="kecil">${esc(kalimatTarget(t))}</p>` : `<div class="sebaris"><h3>${esc(judulTarget(t))}</h3>${chipTarget(t)}</div>${kalimatSelesai(t)}${barisRinci(rinciSekolah(t, { semua: d, layar: true }))}`);
  return `<section class="kartu target"><h2>Target hafalan</h2>${d.map((t) => `<div class="lain">${isi(t)}</div>`).join('') || `<p class="kecil">${s.halaqoh === 'Tahsin' ? 'Masih tahsin, jadi target hafalannya belum dihitung.' : 'Isi dulu kelasnya VII, VIII, atau IX, supaya otomatis ikut target sekolah.'}</p>`}<button class="kedua penuh" data-a="target" data-v="${esc(s.id)}">${ikon('target')}${khusus ? 'Ubah target khusus' : 'Tambah target khusus'}</button></section>`;
}
/** Peringatan di bawah kolom nomor WA kalau nomornya juga dipakai santri lain. */
export const teksSenomor = (wa, id) => { const d = senomor(wa, id); return d.length ? `Nomor ini juga dipakai ${esc(d.slice(0, 3).map((x) => x.nama + (x.kelas ? ` (${x.kelas})` : '')).join(', '))}${d.length > 3 ? ` dan ${d.length - 3} lagi` : ''}, jadi akun ortunya bisa melihat semuanya. Cocok buat kakak-adik.` : ''; };
export function layarFormSantri(id) {
  const baru = id === 'baru', s = baru ? { nama: '', kelas: '', jk: 'L', halaqoh: 'Tahfizh', musyrif: '', wa: '', juzAwal: [], hafal: { sampai: 0, ada: false }, aktif: true } : santriId(id);
  if (!s) return layarDetail(id);
  return `<header class="kepala mini"><button class="bulat" data-a="mundur" aria-label="Kembali">${ikon('kiri')}</button><div><h1>${baru ? 'Santri baru' : esc(s.nama)}</h1><p>${baru ? 'PIN dibuat otomatis' : 'NIS ' + esc(s.id)}</p></div></header><main class="form"><form data-f="santri" data-baru="${baru ? 1 : ''}" class="kartu">
    ${baru ? `<label for="s-id">NIS</label>${isian('kartu', '<input id="s-id" name="id" required maxlength="30" autocomplete="off" inputmode="numeric">')}` : `<input type="hidden" name="id" value="${esc(s.id)}">`}
    <label for="s-nama">Nama lengkap</label><div class="isian">${ikon('akun')}<input id="s-nama" name="nama" required maxlength="100" autocomplete="off" value="${esc(s.nama)}"></div>
    <div class="dua"><div><label for="s-kelas">Kelas</label><input id="s-kelas" name="kelas" maxlength="10" placeholder="7A" value="${esc(s.kelas)}"></div><div><label for="s-jk">Kelompok</label><select id="s-jk" name="jk">${pilihan([['L', 'Ikhwan'], ['P', 'Akhwat']], s.jk)}</select></div></div>
    <div class="dua"><div><label for="s-hal">Halaqoh</label><select id="s-hal" name="halaqoh">${pilihan([['Tahfizh', 'Tahfizh'], ['Tahsin', 'Tahsin']], s.halaqoh)}</select></div><div><label for="s-guru">Musyrif</label><select id="s-guru" name="musyrif">${pilihan([['', 'Belum ada']].concat(urutGuru(S.musyrif.filter((m) => m.aktif || m.id === s.musyrif)).map((m) => [m.id, m.nama])), s.musyrif)}</select></div></div>
    <label for="s-wa">Nomor WA orang tua</label><div class="isian">${ikon('telepon')}<input id="s-wa" name="wa" inputmode="tel" maxlength="20" placeholder="08…" data-i="wa-ortu" value="${esc(s.wa || '')}"></div><p class="kecil" id="senomor" aria-live="polite" ${teksSenomor(s.wa, s.id) ? '' : 'hidden'}>${teksSenomor(s.wa, s.id)}</p>
    ${S.server >= 6 ? `${isianSurat('s-awal', 'Sebelum pakai aplikasi, hafal sampai', AWAL, posisiAwal(s))}<details class="lipat-juz"><summary><span>Juz lain di luar urutan: <b>${juzLain(s).length ? teksJuz(juzLain(s)).replace('Juz ', '') : 'tidak ada'}</b></span></summary>${gridJuz(juzLain(s))}</details>` : gridJuz(s.juzAwal)}${baru ? '' : `<label class="saklar"><input type="checkbox" name="aktif" ${s.aktif ? 'checked' : ''}><span>Santri aktif</span></label>`}<p class="salah" role="alert" hidden></p><button class="utama">Simpan</button></form>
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
  const q = [...S.antre.values()], nama = { admin: 'Admin', musyrif: 'Musyrif', ortu: 'Orang tua' }[S.saya.peran];
  return `<header class="kepala"><p>${nama}</p><h1>${S.saya.peran === 'ortu' ? 'Ortu ' : ''}${esc(S.saya.nama)}</h1></header><main>
  ${pengurus() ? `<section class="kartu"><h2>Kiriman ke server</h2><p>${q.length ? `${q.length} data belum terkirim${q.some(tertahan) && S.server ? ', sebagian menunggu kode server diperbarui admin' : ''}. Datanya aman di HP ini.` : `Semua data sudah masuk server.${S.terakhir ? ` Dicek jam ${jam(S.terakhir)}.` : ''}`}</p>${q.filter((x) => x.gagal).map((x) => `<div class="setoran"><span><b>${esc((santriId(x.santri) || {}).nama || x.namaSantri || x.santri)}</b><small>${x.absen ? esc(teksAbsen(x)) : bacaanH(x)} · ${tgl(x.tgl)}</small><small class="salah">${esc(x.gagal)}</small></span><button class="kedua" data-a="buang-antre" data-v="${esc(x.id)}">Buang</button></div>`).join('')}<button class="kedua penuh" data-a="sinkron" ${S.sibuk ? 'disabled' : ''}>${ikon('ulang')}${S.sibuk ? 'Menyinkronkan…' : 'Sinkronkan sekarang'}</button></section>` : ''}
  ${DEMO ? `<section class="kartu demo"><h2>Coba mode offline</h2><label class="saklar"><input type="checkbox" data-i="luring" ${simulasi.luring ? 'checked' : ''}><span>Pura-pura internet mati</span></label><p class="kecil">Nyalain, catat setoran, lalu matiin lagi. Setorannya terkirim sendiri.</p></section>` : ''}
  ${pengurus() && !DEMO && bisaSimpan() ? `<section class="kartu" id="mushaf-hp"><h2>Mushaf buat offline</h2><p class="kecil" id="mushaf-isi">${U.mushaf || 'Mengecek…'}</p><div class="dua"><button class="kedua" data-a="simpan-mushaf" data-v="juz">Juz 26–30</button><button class="kedua" data-a="simpan-mushaf" data-v="semua">Semua, 48 MB</button></div></section>` : ''}
  <section class="kartu"><h2>Tampilan</h2><div class="seg">${[['auto', 'Ikut HP'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, t]) => `<button data-a="mode" data-v="${v}" aria-pressed="${U.mode === v}">${t}</button>`).join('')}</div>${U.pwa ? `<button class="kedua penuh" data-a="pasang">Pasang di layar utama</button>` : ''}</section>
  <button class="kedua penuh" data-a="ulang-demo">${ikon('buku')}Lihat demo lagi</button><button class="kedua penuh bahaya" data-a="keluar">Keluar</button><p class="kecil tengah">Huruf mushaf: King Fahd Glorious Qur'an Printing Complex, hak cipta milik mereka. Susunan baris: mushaf-layout. Teks cadangan: The Noble Qur'an Encyclopedia lewat quran-json (CC BY-SA 4.0). Pembagian juz: quran-meta (MIT).</p><p class="kecil tengah">Versi ${VERSI}</p></main>`;
}
