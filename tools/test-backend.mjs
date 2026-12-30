// Tes backend: menjalankan Code.gs asli di atas tiruan Google Sheet.  node tools/test-backend.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import crypto from 'crypto';
const dir = new URL('..', import.meta.url).pathname;
const ctx = vm.createContext({ console, TextEncoder, TextDecoder, crypto: globalThis.crypto, btoa, atob, Intl, Uint8Array });
vm.runInContext(fs.readFileSync(dir + 'tools/gas-shim.js', 'utf8'), ctx);
vm.runInContext('var GAS=buatGAS(); var {SpreadsheetApp,PropertiesService,CacheService,LockService,ContentService,Utilities}=GAS;', ctx);
vm.runInContext(fs.readFileSync(dir + 'backend/Code.gs', 'utf8'), ctx);
const segar = () => vm.runInContext('SS_ = null; PROP_ = null; CACHE_TAB = {};', ctx);        // tiap panggilan di Google mulai dari nol, yang tersisa cuma isi cache
const skema = (v) => { db.props.SKEMA = v; segar(); vm.runInContext('CacheService.getScriptCache().remove("prop")', ctx); };
const api = (fn, ...args) => (segar(), JSON.parse(vm.runInContext('doPost', ctx)({ postData: { contents: JSON.stringify({ fn, args }) } }).getContent()));
const ok = (fn, ...a) => { const r = api(fn, ...a); assert(r.ok, fn + ': ' + r.pesan); return r; };
const gagal = (kode, fn, ...a) => { const r = api(fn, ...a); assert(!r.ok, fn + ' seharusnya ditolak'); assert.equal(r.kode, kode, r.pesan); return r; };
const db = vm.runInContext('GAS.db', ctx); let n = 0; const T = (nama, f) => { f(); n++; console.log('  ok  ' + nama); };
const hari = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(Date.now() + d * 864e5));
const S = o => ({ id: crypto.randomUUID(), tgl: hari(0), santri: '1001', keg: 'Ziyadah', materi: 'quran', dari: 5242, sampai: 5252, nilai: ['A', 'B', 'B', 'A', 'C'], hasil: 'Lanjut', catatan: '', ...o });

let A, M1, M2, O, X;
T('HMAC sama dengan implementasi standar', () => { const k = 'kunci', v = 'pesan'; const a = vm.runInContext('Utilities', ctx).computeHmacSha256Signature(v, k).map(x => x & 255); assert.deepEqual([...a], [...crypto.createHmac('sha256', k).update(v).digest()]); });
T('sebelum setup: ditolak rapi', () => gagal('SETUP', 'login', 'A01', '123456'));
T('cek /exec sebelum setup', () => assert.equal(JSON.parse(vm.runInContext('doGet()', ctx).getContent()).siap, false));
T('setup bikin 7 tab + admin, aman diulang', () => { vm.runInContext("GAS.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Sheet1')", ctx); vm.runInContext('setup();setup()', ctx); assert.deepEqual(Object.keys(db.tab).sort(), ['Absen', 'Libur', 'Musyrif', 'Pengaturan', 'Santri', 'Setoran', 'Target']); assert.equal(db.tab.Musyrif.v.length, 2); assert.deepEqual(db.tab.Pengaturan.v.slice(1).map((r) => r[0]), ['NAMA_SEKOLAH', 'URL_APLIKASI', 'HITUNG_MULAI', 'PORSI_MIN', 'PORSI_MAKS', 'PORSI_TAMBAHAN']); assert.equal(db.tab.Pengaturan.v[3][1], hari(0)); });
T('tab Setoran cukup lebar buat 32 kolom, lembar kosong bawaan dibuang', () => { assert.equal(db.tab.Setoran.lebar, 32); assert(!db.tab.Sheet1); const g = JSON.parse(vm.runInContext('doGet()', ctx).getContent()); assert.equal(g.siap, true); assert.equal(g.versi, 9); });
T('jumlah ayat total 6236', () => assert.equal(vm.runInContext('SURAT.length+":"+SURAT.reduce((a,s)=>a+s[1],0)', ctx), '114:6236'));
T('admin login', () => { A = ok('login', 'a01', db.tab.Musyrif.v[1][4]).token; });
T('tambah musyrif & santri', () => {
  assert.equal(ok('simpanMusyrif', A, { nama: 'Ustadz Satu', wa: '0812-3456-7890' }, true).id, 'M01'); assert.equal(ok('simpanMusyrif', A, { nama: 'Ustadz Dua' }, true).id, 'M02');
  ok('simpanSantri', A, { id: '1001', nama: 'Santri Satu', kelas: '7A', musyrif: 'M01', wa: '081200000001', juzAwal: [30] }, true);
  ok('simpanSantri', A, { id: '1002', nama: 'Santri Adik', kelas: '7A', musyrif: 'M02', wa: '+62 812-0000-0001' }, true);
  ok('simpanSantri', A, { id: '1003', nama: 'Santri Tiga', kelas: '8A', musyrif: 'M02' }, true);
  gagal('INPUT', 'simpanSantri', A, { id: '1001', nama: 'Kembar' }, true); gagal('INPUT', 'simpanSantri', A, { id: 'M01', nama: 'Bentrok' }, true); });
T('login musyrif, ortu, santri dari form yang sama', () => {
  M1 = ok('login', 'm01', ok('akses', A, 'musyrif', 'M01').pin).token; M2 = ok('login', 'M02', ok('akses', A, 'musyrif', 'M02').pin).token;
  const p = ok('akses', A, 'santri', '1001'); assert.notEqual(p.pinSantri, p.pinOrtu);
  const o = ok('login', '1001', p.pinOrtu); assert.equal(o.saya.peran, 'ortu'); O = o.token; const x = ok('login', '1001', p.pinSantri); assert.equal(x.saya.peran, 'santri'); X = x.token; });
T('hak akses data: musyrif cuma halaqohnya, ortu + adik, santri diri sendiri', () => {
  const ids = t => ok('sync', t).santri.map(s => s.id).join(); assert.equal(ids(A), '1001,1002,1003'); assert.equal(ids(M1), '1001'); assert.equal(ids(M2), '1002,1003'); assert.equal(ids(O), '1001,1002'); assert.equal(ids(X), '1001'); });
T('nomor WA & PIN tidak bocor ke santri/ortu', () => { for (const t of [O, X]) { const j = JSON.stringify(ok('sync', t)); assert(!/6281|PIN|"wa"/i.test(j)); } assert(!/PIN/i.test(JSON.stringify(ok('sync', M1)))); });
T('fungsi admin ditolak buat peran lain', () => { for (const t of [M1, O, X]) { gagal('AKSES', 'akses', t, 'santri', '1001'); gagal('AKSES', 'simpanSantri', t, { id: '1001', nama: 'x' }); gagal('AKSES', 'simpanMusyrif', t, { nama: 'x' }, true); gagal('AKSES', 'resetPin', t, 'santri', '1001'); } for (const t of [O, X]) { gagal('AKSES', 'simpanSetoran', t, [S()]); gagal('AKSES', 'simpanTarget', t, '1001', {}); } });
let s1 = S();
T('simpan setoran, kirim ulang TIDAK dobel', () => { ok('simpanSetoran', M1, [s1]); ok('simpanSetoran', M1, [s1]); ok('simpanSetoran', M1, [s1, s1]); assert.equal(db.tab.Setoran.v.length, 2); const r = ok('sync', X).setoran; assert.equal(r.length, 1); assert.equal(r[0].dari, 5242); assert.deepEqual(r[0].nilai, ['A', 'B', 'B', 'A', 'C']); });
T('ID kembar di satu kiriman baru tetap 1 baris', () => { const z = S({ santri: '1003' }); ok('simpanSetoran', M2, [z, { ...z, catatan: 'versi akhir' }]); const r = ok('sync', M2).setoran.filter(x => x.id === z.id); assert.equal(r.length, 1); assert.equal(r[0].catatan, 'versi akhir'); ok('simpanSetoran', M2, [{ id: z.id, hapus: true }]); });
T('kolom Sheet kebaca manusia', () => { const v = db.tab.Setoran.v, o = Object.fromEntries(v[0].map((h, i) => [h, v[1][i]])); assert.equal(o.SURAT_DARI + ' ' + o.AYAT_DARI + '-' + o.AYAT_SAMPAI, 'Al-Mulk 1-11'); assert.equal(o.NAMA_MUSYRIF, 'Ustadz Satu'); assert.equal(o.TANGGAL, hari(0)); });
T('musyrif lain tidak bisa simpan/ubah/hapus', () => { assert.equal(ok('simpanSetoran', M2, [S()]).hasil[0].ok, false); assert.equal(ok('simpanSetoran', M2, [{ ...s1, hasil: 'Ulangi' }]).hasil[0].ok, false); assert.equal(ok('simpanSetoran', M2, [{ id: s1.id, hapus: true }]).hasil[0].ok, false); });
T('ganti santri lewat edit ID lama tidak tembus', () => { ok('simpanSetoran', M1, [{ ...s1, santri: '1003', catatan: 'edit' }]); assert.equal(ok('sync', A).setoran.find(r => r.id === s1.id).santri, '1001'); });
T('input ngaco ditolak, yang benar tetap masuk', () => {
  const b = [S({ tgl: hari(1) }), S({ tgl: '2026-02-31' }), S({ dari: 5252, sampai: 5242 }), S({ dari: 6237, sampai: 5 }), S({ sampai: 0 }), S({ materi: 'iqro', jilid: 3, dari: 6, sampai: 4, keg: 'Tahsin' }), S({ sampai: 6237 }), S({ nilai: ['E'] }), S({ nilai: [] }), S({ hasil: '' }), S({ keg: 'X' }), S({ dari: 1.5 }), S({ id: 'x' }), S({ materi: 'iqro', jilid: 7, dari: 1, sampai: 2 }), S({ materi: 'iqro', jilid: 3, dari: 4, sampai: 6, keg: 'Tahsin', catatan: '=IMPORTXML("http://x")' })];
  const h = ok('simpanSetoran', M1, b).hasil; assert.deepEqual(h.map(x => x.ok), [...Array(14).fill(false), true]);
  const r = ok('sync', M1).setoran.find(x => x.materi === 'iqro'); assert.equal(r.catatan, '=IMPORTXML("http://x")'); assert.equal([r.jilid, r.dari, r.sampai].join(), '3,4,6'); });
T('sync cuma kirim yang berubah + santri baru dikirim penuh', () => { const a = ok('sync', M1); assert.equal(ok('sync', M1, Date.now() + 5e3, ['1001']).setoran.length, 0); assert.equal(ok('sync', M1, Date.now() + 5e3, []).setoran.length, a.setoran.length); });
T('hapus kebawa di sync berikutnya', () => { const t = Date.now() - 1; ok('simpanSetoran', M1, [{ id: s1.id, hapus: true }]); assert.equal(ok('sync', M1, t, ['1001']).setoran.find(r => r.id === s1.id).hapus, true); assert(!ok('sync', M1).setoran.some(r => r.id === s1.id)); });
const AB = (o, nis = '1001', d = 0) => ({ id: `absen-${nis}-${hari(d).replace(/-/g, '')}`, tgl: hari(d), santri: nis, hadir: 'Tidak hadir', alasan: 'Sakit', catatan: '', ...o });
T('absen: satu baris per santri per hari, input kedua memperbarui', () => {
  assert(ok('simpanAbsen', M1, [AB()]).hasil[0].ok); assert(ok('simpanAbsen', A, [AB({ hadir: 'Hadir tidak setor', alasan: 'Persiapan', catatan: 'lomba' })]).hasil[0].ok); assert.equal(db.tab.Absen.v.length, 2);
  const r = ok('sync', X).absen; assert.equal(r.length, 1); assert.equal([r[0].hadir, r[0].alasan, r[0].catatan].join(), 'Hadir tidak setor,Persiapan,lomba'); assert.equal(ok('sync', M2).absen.length, 0); });
T('absen: yang ngaco ditolak', () => {
  const b = [AB({ alasan: 'Bolos' }), AB({ hadir: 'constructor' }), AB({ alasan: 'Lainnya' }), AB({}, '1001', 1), { ...AB({}, '1001', -1), id: 'absen-1001-20200101' }, AB({}, '1003', -1), AB({ alasan: 'Ujian' })];
  assert.deepEqual(ok('simpanAbsen', M1, b).hasil.map((x) => x.ok), Array(7).fill(false)); for (const t of [O, X]) gagal('AKSES', 'simpanAbsen', t, [AB()]); });
T('absen: hapus kebawa sync, bisa dicatat lagi di hari yang sama', () => { const t = Date.now() - 1; ok('simpanAbsen', M1, [{ id: AB().id, hapus: true }]); assert.equal(ok('sync', M1, t, ['1001']).absen[0].hapus, true); assert.equal(ok('sync', M1).absen.length, 0); ok('simpanAbsen', M1, [AB({ alasan: 'Izin' })]); assert.equal(ok('sync', M1).absen[0].alasan, 'Izin'); assert.equal(db.tab.Absen.v.length, 2); });
T("tasmi': jumlah juz dicek, juz lompat tetap bisa", () => {
  const Y = (keg, juz) => S({ keg, juz, dari: 0, sampai: 0 }), h = ok('simpanSetoran', M1, [Y("Tasmi' 1 juz", [30]), Y("Tasmi' 3 juz", [30, 29, 28]), Y("Tasmi' 3 juz", [26, 1, 2]), Y("Tasmi' 3 juz", [30, 29]), Y("Tasmi' 5 juz", []), Y("Tasmi' 2 juz", [1, 2])]).hasil; assert.deepEqual(h.map((x) => x.ok), [true, true, true, false, false, false]);
  const r = ok('sync', M1).setoran.filter((x) => x.juz); assert.deepEqual(r.map((x) => x.juz.join()).sort(), ['1,2,26', '28,29,30', '30']); const t = r.find((x) => x.juz.length === 3 && x.juz[0] === 28); assert.equal([t.dari, t.sampai].join(), '5105,6236'); assert.equal(r.find((x) => x.juz[0] === 1).dari, 0); });
T('Sheet versi lama menyesuaikan sendiri, data tidak berubah', () => {
  const p = db.tab.Setoran.v[0].indexOf('JUZ'); db.tab.Setoran.v.forEach((r) => r.splice(p, 3)); db.tab.Setoran.lebar = 29; delete db.tab.Absen; skema('2'); const lama = JSON.stringify(db.tab.Setoran.v);
  ok('sync', A); assert.deepEqual(db.tab.Setoran.v[0].slice(p), ['JUZ', 'KODE_PENGUJI', 'DIUJI_OLEH']); assert.equal(db.tab.Absen.v[0][7], 'KEHADIRAN'); const tambahan = db.tab.Setoran.v[0].splice(p, 3); assert.equal(JSON.stringify(db.tab.Setoran.v), lama); db.tab.Setoran.v[0].push(...tambahan);
  ok('simpanSetoran', M1, [S({ keg: "Tasmi' 1 juz", juz: [29] })]); assert(ok('sync', M1).setoran.some((x) => x.juz && x.juz[0] === 29)); ok('simpanAbsen', M1, [AB()]); assert.equal(ok('sync', M1).absen.length, 1); });
T('target: tersimpan & divalidasi', () => { ok('simpanTarget', M1, '1001', { hal: 20, mulai: hari(-30), selesai: hari(90), juzAwal: [30, 29, 29, 40] }); const s = ok('sync', X).santri[0]; assert.equal(s.target.hal, 20); assert.deepEqual(s.juzAwal, [29, 30]); gagal('INPUT', 'simpanTarget', M1, '1001', { hal: 20, mulai: hari(5), selesai: hari(1) }); gagal('AKSES', 'simpanTarget', M1, '1003', { hal: 1 }); });
T('reset PIN & nonaktif langsung ngeluarin sesi lama', () => { ok('resetPin', A, 'santri', '1001'); gagal('AUTH', 'sync', X); gagal('AUTH', 'sync', O); ok('simpanMusyrif', A, { id: 'M02', nama: 'Ustadz Dua', aktif: false }); gagal('AUTH', 'sync', M2); });
T('token palsu ditolak', () => { gagal('AUTH', 'sync', 'abc'); gagal('AUTH', 'sync', A.slice(0, -2) + 'zz'); const [p, g] = M1.split('.'); const q = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, 'base64url')), p: 'admin', i: 'A01' })).toString('base64url'); gagal('AUTH', 'sync', q + '.' + g); });
T('admin tidak bisa ngunci diri sendiri', () => gagal('INPUT', 'simpanMusyrif', A, { id: 'A01', nama: 'Admin', peran: 'musyrif' }));
T('buatPin: cuma isi yang kosong, cuma admin', () => { db.tab.Santri.v.push(['7001', 'Tanpa Pin', '7A', 'L', '', '', '', '', '', '', '', '', '', '']); const p = ok('akses', A, 'santri', '1003'); gagal('AKSES', 'buatPin', M1); assert.equal(ok('buatPin', A).dibuat, 1); assert.deepEqual(ok('akses', A, 'santri', '1003'), p); const q = ok('akses', A, 'santri', '7001'); assert(/^\d{6}$/.test(q.pinOrtu) && q.pinOrtu !== q.pinSantri); assert.equal(ok('buatPin', A).dibuat, 0); });
const LB = (o) => ({ id: crypto.randomUUID(), mulai: hari(2), selesai: hari(9), ket: 'Libur semester', ...o });
T('libur: cuma admin yang mengisi, semua peran menerima', () => {
  const l = LB(); for (const t of [M1]) { gagal('AKSES', 'simpanLibur', t, l); gagal('AKSES', 'hapusLibur', t, l.id); gagal('AKSES', 'simpanHitung', t, hari(0)); }
  ok('simpanLibur', A, l); ok('simpanLibur', A, l); assert.equal(db.tab.Libur.v.length, 2);                      // kirim ulang tidak dobel
  const o = ok('login', '1001', ok('akses', A, 'santri', '1001').pinOrtu).token, x = ok('login', '1001', ok('akses', A, 'santri', '1001').pinSantri).token;
  for (const t of [A, M1, o, x]) assert.deepEqual(ok('sync', t).libur, [{ id: l.id, mulai: l.mulai, selesai: l.selesai, ket: l.ket }]);
  for (const t of [o, x]) gagal('AKSES', 'simpanLibur', t, l);
  ok('simpanLibur', A, { ...l, ket: 'Libur panjang', selesai: hari(12) }); assert.equal(ok('sync', M1).libur[0].ket + ok('sync', M1).libur[0].selesai, 'Libur panjang' + hari(12)); assert.equal(db.tab.Libur.v.length, 2); });
T('libur: sehari, isian ngaco ditolak, hapus membuang barisnya saja', () => {
  const s = LB({ selesai: '', ket: '=HYPERLINK("x")' }); ok('simpanLibur', A, s); assert.deepEqual(ok('sync', A).libur[1], { id: s.id, mulai: hari(2), selesai: hari(2), ket: '=HYPERLINK("x")' });
  for (const b of [LB({ ket: ' ' }), LB({ mulai: '' }), LB({ mulai: '2027-02-30' }), LB({ mulai: hari(9), selesai: hari(2) }), LB({ selesai: hari(300) }), LB({ id: 'x' }), LB({ id: 'a b c d e f g' }), null]) gagal('INPUT', 'simpanLibur', A, b);
  const lain = ok('sync', A).libur[0]; ok('hapusLibur', A, s.id); ok('hapusLibur', A, s.id); ok('hapusLibur', A, ''); assert.deepEqual(ok('sync', A).libur, [lain]); assert.equal(db.tab.Libur.v.length, 2); });
T('libur yang diketik langsung di Sheet ikut terkirim, tanpa ID', () => { db.tab.Libur.v.push(['', '5/1/2027', '', 'Isra Miraj']); vm.runInContext('CACHE_TAB={}', ctx); assert.deepEqual(ok('sync', A).libur[1], { id: '', mulai: '5/1/2027', selesai: '5/1/2027', ket: 'Isra Miraj' }); ok('hapusLibur', A, ''); assert.equal(ok('sync', A).libur.length, 2); });
T('tanggal mulai dihitung bisa diganti admin, santri baru punya tanggal terdaftar', () => { ok('simpanHitung', A, hari(-5)); assert.equal(ok('sync', M1).hitung, hari(-5)); gagal('INPUT', 'simpanHitung', A, 'besok'); assert.equal(db.tab.Pengaturan.v.length, 7); ok('simpanSantri', A, { id: '1009', nama: 'Santri Pindahan', musyrif: 'M01' }, true); const s = ok('sync', M1).santri.find((x) => x.id === '1009'); assert.equal(s.terdaftar, hari(0)); ok('simpanSantri', A, { id: '1009', nama: 'Santri Pindahan', musyrif: 'M01', kelas: '7B' }); assert.equal(ok('sync', M1).santri.find((x) => x.id === '1009').terdaftar, hari(0)); });
T('Sheet versi 3 naik ke 4 sendiri: data lama utuh, baris Pengaturan yang sudah diisi tidak berubah', () => {
  const S0 = db.tab.Santri.v, p = S0[0].indexOf('TERDAFTAR'); S0.forEach((r) => { if (r.length > p) r.splice(p, 1); }); delete db.tab.Libur; db.tab.Pengaturan.v.splice(3, 4); db.tab.Pengaturan.v[1][1] = 'Sekolah Uji'; skema('3'); const lama = JSON.stringify([S0, db.tab.Setoran.v, db.tab.Absen.v, db.tab.Musyrif.v, db.tab.Pengaturan.v]);
  const r = ok('sync', A); assert.deepEqual(r.libur, []); assert.equal(r.hitung, hari(0)); assert.equal(r.sekolah, 'Sekolah Uji'); assert.equal(S0[0].at(-1), 'TERDAFTAR'); assert.deepEqual([...db.tab.Libur.v[0]], ['ID', 'MULAI', 'SELESAI', 'KETERANGAN']); assert.equal(db.tab.Pengaturan.v.length, 7);
  S0[0].pop(); const b = JSON.parse(JSON.stringify([S0, db.tab.Setoran.v, db.tab.Absen.v, db.tab.Musyrif.v, db.tab.Pengaturan.v.slice(0, 3)])); assert.deepEqual(b, JSON.parse(lama)); S0[0].push('TERDAFTAR'); ok('simpanLibur', A, LB()); assert.equal(ok('sync', M1).libur.length, 1); });
const BAWAAN = [['1', 'VII', 'November', 'Desember', 'Al-Ghasyiyah 26'], ['2', 'VII', 'Januari', 'Mei', 'An-Nas 6'], ['3', 'VIII', 'Juli', 'Desember', 'Al-Mumtahanah 13'], ['4', 'VIII', 'Januari', 'Mei', 'Ar-Rahman 78'], ['5', 'IX', 'Juli', 'Desember', 'Qaf 45'], ['6', 'IX', 'Januari', 'Mei', 'Murojaah']], SAMPAI = [5993, 6236, 5163, 4979, 4675, 0];
const masuk = (nis) => ['pinOrtu', 'pinSantri'].map((k) => ok('login', nis, ok('akses', A, 'santri', nis)[k]).token);
T('tabel target sekolah terisi sendiri dan dikirim ke semua peran', () => {
  assert.deepEqual(db.tab.Target.v.map((r) => [...r]), [['SEMESTER', 'KELAS', 'MULAI', 'SELESAI', 'SAMPAI'], ...BAWAAN]);
  for (const y of [A, M1, ...masuk('1001')]) { const r = ok('sync', y); assert.deepEqual(r.tabel, BAWAAN.map((b, i) => ({ n: i + 1, dari: b[2], ke: b[3], sampai: SAMPAI[i], teks: b[4] }))); assert.deepEqual(r.porsi, { min: 5, maks: 10, tambah: 5 }); } });
T('tabel target: cuma admin yang mengubah, barisnya tidak dobel', () => {
  const x = { n: 3, sampai: 5241, dari: 8, ke: 12 }; for (const y of [M1, ...masuk('1001')]) gagal('AKSES', 'simpanTabel', y, x);
  ok('simpanTabel', A, x); ok('simpanTabel', A, x); assert.equal(db.tab.Target.v.length, 7); assert.deepEqual([...db.tab.Target.v[3]], ['3', 'VIII', 'Agustus', 'Desember', 'At-Tahrim 12']); assert.equal(ok('sync', M1).tabel[2].sampai, 5241);
  ok('simpanTabel', A, { n: 3, sampai: 0, dari: 7, ke: 7 }); assert.deepEqual([...db.tab.Target.v[3]].slice(2), ['Juli', 'Juli', 'Murojaah']); ok('simpanTabel', A, { n: 3, sampai: 5163, dari: 7, ke: 12 }); assert.deepEqual([...db.tab.Target.v[3]], BAWAAN[2]);
  for (const b of [{ ...x, n: 0 }, { ...x, n: 7 }, { ...x, n: 1.5 }, { ...x, n: 'x' }, { ...x, dari: 6 }, { ...x, dari: 12, ke: 7 }, { ...x, ke: 13 }, { ...x, n: 2 }, { ...x, sampai: 6237 }, { ...x, sampai: 1.5 }, { ...x, sampai: -3 }, { n: 3 }, null]) gagal('INPUT', 'simpanTabel', A, b); assert.deepEqual(db.tab.Target.v.slice(1).map((r) => [...r]), BAWAAN); });
T('baris tabel yang terhapus di Sheet bisa diisi lagi dari aplikasi', () => { db.tab.Target.v.splice(2, 1); vm.runInContext('CACHE_TAB={}', ctx); assert.equal(ok('sync', A).tabel.length, 5); ok('simpanTabel', A, { n: 2, sampai: 6236, dari: 1, ke: 5 }); const r = ok('sync', A).tabel; assert.equal(r.length, 6); assert.deepEqual(r.find((x) => x.n === 2), { n: 2, dari: 'Januari', ke: 'Mei', sampai: 6236, teks: 'An-Nas 6' }); });
T('tabel yang diketik langsung di Sheet kebaca walaupun ejaannya beda', () => {
  const k = db.tab.Target.v.find((r) => r[0] === '1'), lama = k[4], baca = (s) => { k[4] = s; vm.runInContext('CACHE_TAB={}', ctx); return ok('sync', M1).tabel.find((x) => x.n === 1).sampai; };
  for (const [s, n] of [['Al-Ghosyiyah 26', 5993], ['al gasyiyah 26', 5993], ['Al-Ghosyiah 26', 5993], ['An-Naas 6', 6236], ['As-Shaff 14', 5177], ['Juz 30', 6236], ['juz 26', 4675], ['Juz 27', 5104], ['Al-Ghasyiyah 27', 0], ['ngawur 3', 0], ['Al-Insyirah 8', 6098], ['Adz-Dzariyat 30', 4705]]) assert.equal(baca(s), n, s); assert.equal(baca(lama), 5993); });
T('porsi sehari: cuma admin, angka ngaco ditolak', () => {
  for (const y of [M1, ...masuk('1001')]) gagal('AKSES', 'simpanPorsi', y, { min: 5, maks: 10, tambah: 5 }); ok('simpanPorsi', A, { min: 3, maks: 7, tambah: 0 }); assert.deepEqual(ok('sync', M1).porsi, { min: 3, maks: 7, tambah: 0 }); assert.equal(db.tab.Pengaturan.v.length, 7);
  for (const b of [{ min: 0, maks: 7, tambah: 0 }, { min: 8, maks: 7, tambah: 0 }, { min: 3, maks: 61, tambah: 0 }, { min: 3, maks: 7, tambah: -1 }, { min: 3.5, maks: 7, tambah: 0 }, { min: 'x', maks: 7, tambah: 0 }, {}, null]) gagal('INPUT', 'simpanPorsi', A, b); assert.deepEqual(ok('sync', A).porsi, { min: 3, maks: 7, tambah: 0 }); ok('simpanPorsi', A, { min: 5, maks: 10, tambah: 5 }); });
const hafal = (y, id) => { const s = ok('sync', y).santri.find((x) => x.id === id); return [s.hafal.sampai, s.hafal.teks, s.juzAwal.join()]; };
T('hafalan awal: banyak santri sekali kirim, kolom lain tidak tersentuh', () => {
  const foto = () => JSON.stringify(db.tab.Santri.v.map((r) => r.filter((_, i) => !['JUZ_AWAL', 'HAFAL_SAMPAI'].includes(db.tab.Santri.v[0][i])))), lama = foto();
  assert.equal(ok('simpanHafalan', A, [{ id: '1001', sampai: 5948, juzAwal: [] }, { id: '1003', sampai: 0 }, { id: '1009', sampai: 5672, juzAwal: [1, 2] }]).jumlah, 3); assert.deepEqual(hafal(A, '1001'), [5948, 'At-Tariq 17', '']); assert.deepEqual(hafal(A, '1003').slice(0, 2), [0, 'Belum ada']); assert.deepEqual(hafal(A, '1009'), [5672, 'Al-Mursalat 50', '1,2']); assert.equal(foto(), lama);
  ok('simpanHafalan', A, [{ id: '1001', sampai: -1, juzAwal: [30] }]); assert.deepEqual(hafal(M1, '1001'), [0, '', '30']); ok('simpanHafalan', M1, [{ id: '1001', sampai: 5761 }]); assert.deepEqual(hafal(M1, '1001'), [5761, 'Abasa 3', '30']); });   // Sheet membuang tanda petik di depan 'Abasa, tetap kebaca
T('hafalan awal: musyrif cuma santrinya, satu yang salah membatalkan semuanya', () => {
  const lama = JSON.stringify(db.tab.Santri.v); for (const y of masuk('1001')) gagal('AKSES', 'simpanHafalan', y, [{ id: '1001', sampai: 0 }]); gagal('AKSES', 'simpanHafalan', M1, [{ id: '1001', sampai: 0 }, { id: '1003', sampai: 0 }]); gagal('AKSES', 'simpanHafalan', A, [{ id: '404', sampai: 0 }]); gagal('AKSES', 'simpanHafalan', A, [null]);
  for (const b of [{ sampai: 6237 }, { sampai: -2 }, { sampai: 1.5 }, { sampai: 'x' }, { sampai: '' }, { sampai: null }, {}]) gagal('INPUT', 'simpanHafalan', A, [{ id: '1003', sampai: 0 }, { id: '1001', ...b }]); gagal('INPUT', 'simpanHafalan', A, []); gagal('INPUT', 'simpanHafalan', A, 'x'); gagal('INPUT', 'simpanHafalan', A, Array(101).fill({ id: '1001', sampai: 0 })); assert.equal(JSON.stringify(db.tab.Santri.v), lama); });
T('data santri: hafalan awal ikut disimpan, aplikasi versi lama tidak menghapusnya', () => {
  const s = { id: '1009', nama: 'Santri Pindahan', musyrif: 'M01', kelas: 'VII' }; ok('simpanSantri', A, { ...s, juzAwal: [1], hafal: 5993 }); assert.deepEqual(hafal(A, '1009'), [5993, 'Al-Ghasyiyah 26', '1']); ok('simpanSantri', A, { ...s, juzAwal: [1] }); assert.deepEqual(hafal(A, '1009'), [5993, 'Al-Ghasyiyah 26', '1']);
  gagal('INPUT', 'simpanSantri', A, { ...s, hafal: 9999 }); ok('simpanSantri', A, { ...s, juzAwal: [], hafal: 0 }); assert.deepEqual(hafal(A, '1009'), [0, 'Belum ada', '']); });
T('target khusus: bisa sampai surat/ayat, ganti cara, dan dihapus', () => {
  const lihat = () => { const t = ok('sync', M1).santri.find((x) => x.id === '1001').target; return [t.hal, t.sampai, t.teks, t.mulai, t.selesai]; };
  ok('simpanTarget', M1, '1001', { sampai: 5271, mulai: hari(0), selesai: hari(30) }); assert.deepEqual(lihat(), [0, 5271, 'Al-Mulk 30', hari(0), hari(30)]);
  ok('simpanTarget', M1, '1001', { hal: 2.5, mulai: hari(0), selesai: hari(6) }); assert.deepEqual(lihat(), [2.5, 0, '', hari(0), hari(6)]);
  gagal('INPUT', 'simpanTarget', M1, '1001', { sampai: 9999, mulai: hari(0), selesai: hari(6) }); assert.deepEqual(lihat(), [2.5, 0, '', hari(0), hari(6)]);
  ok('simpanTarget', M1, '1001', { hal: 0, juzAwal: [30] }); assert.deepEqual(lihat(), [0, 0, '', '', '']); assert.deepEqual(ok('sync', M1).santri.find((x) => x.id === '1001').juzAwal, [30]); });
T('Sheet versi 4 langsung ke 6: data lama utuh, tabel target terisi', () => {
  ok('simpanTarget', M1, '1001', { hal: 20, mulai: hari(-3), selesai: hari(90) }); const S0 = db.tab.Santri.v, p = S0[0].indexOf('TARGET_SAMPAI'); S0.forEach((r) => { if (r.length > p) r.splice(p, 2); }); delete db.tab.Target; db.tab.Pengaturan.v.splice(4, 3); skema('4');
  const foto = () => JSON.stringify([S0.map((r) => r.slice(0, 15)), db.tab.Setoran.v, db.tab.Absen.v, db.tab.Musyrif.v, db.tab.Pengaturan.v.slice(0, 4), db.tab.Libur.v]), lama = foto(), r = ok('sync', A);
  assert.equal(foto(), lama); assert.equal(r.santri.find((x) => x.id === '1001').target.hal, 20); assert.deepEqual([...S0[0]].slice(-2), ['TARGET_SAMPAI', 'HAFAL_SAMPAI']); assert.deepEqual(db.tab.Target.v.slice(1).map((x) => [...x]), BAWAAN); assert.deepEqual(r.porsi, { min: 5, maks: 10, tambah: 5 }); });
T('Sheet versi 5 ke 6: target kelas yang lama dibiarkan, tabel target ditambah di bawahnya', () => {
  const S0 = db.tab.Santri.v, p = S0[0].indexOf('HAFAL_SAMPAI'); S0.forEach((r) => { if (r.length > p) r.splice(p, 1); }); db.tab.Target = { v: [['ID', 'KELAS', 'MULAI', 'SELESAI', 'HALAMAN', 'SAMPAI'], ['abcdefgh', 'VII', '2027-01-01', '2027-06-30', '', 'An-Nas 6']], f: {}, maks: 1000 }; skema('5');
  const r = ok('sync', A); assert.deepEqual([...db.tab.Target.v[0]], ['ID', 'KELAS', 'MULAI', 'SELESAI', 'HALAMAN', 'SAMPAI', 'SEMESTER']); assert.equal(db.tab.Target.v.length, 8); assert.deepEqual([...db.tab.Target.v[1]], ['abcdefgh', 'VII', '2027-01-01', '2027-06-30', '', 'An-Nas 6']); assert.deepEqual(r.tabel.map((x) => [x.n, x.sampai]), SAMPAI.map((x, i) => [i + 1, x])); assert.equal(S0[0].at(-1), 'HAFAL_SAMPAI');
  ok('simpanTabel', A, { n: 1, sampai: 5993, dari: 10, ke: 12 }); assert.equal(ok('sync', M1).tabel[0].dari, 'Oktober'); assert.equal(db.tab.Target.v.length, 8); vm.runInContext('setup()', ctx); assert.equal(db.tab.Target.v.length, 8); });
T('5x salah PIN dikunci', () => { for (let i = 0; i < 5; i++) gagal('LOGIN', 'login', '1003', '000000'); gagal('KUNCI', 'login', '1003', ok('akses', A, 'santri', '1003').pinSantri); });
T('PIN diganti admin: langsung bisa masuk, walau akunnya lagi terkunci', () => { const p = ok('resetPin', A, 'santri', '1003'); ok('login', '1003', p.pinOrtu); ok('simpanMusyrif', A, { id: 'M02', nama: 'Ustadz Dua' }); for (let i = 0; i < 5; i++) gagal('LOGIN', 'login', 'm02', '1'); gagal('KUNCI', 'login', 'M02', '1'); ok('login', 'M02', ok('resetPin', A, 'musyrif', 'M02').pin); });
T('dua tebakan yang jalannya barengan dihitung dua-duanya', () => {
  vm.runInContext("var asliJatah = ambilJatah_, dalam = 0; ambilJatah_ = function (id) { if (!dalam) { dalam = 1; try { login('1002', '2'); } catch (e) {} } return asliJatah(id); };", ctx);   // tebakan kedua menyelip di tengah tebakan pertama
  gagal('LOGIN', 'login', '1002', '1'); assert.equal(vm.runInContext("ambilJatah_ = asliJatah; CacheService.getScriptCache().get('gagal_1002')", ctx), '2'); });
T('salah 30 kali dalam 6 jam dikunci, walau diselingi PIN yang benar', () => {
  const p = ok('resetPin', A, 'santri', '1003').pinSantri; let salah = 0; while (salah < 30) { for (let i = 0; i < 4 && salah < 30; i++, salah++) gagal('LOGIN', 'login', '1003', '000000'); if (salah < 30) ok('login', '1003', p); }
  assert(/6 jam/.test(gagal('KUNCI', 'login', '1003', p).pesan)); ok('login', '1003', ok('resetPin', A, 'santri', '1003').pinSantri); });
T('ribuan login dengan kode asal tidak memenuhi cache, dan hitungan akun asli tetap ada', () => {
  vm.runInContext("var kunciCache = {}, asliCache = CacheService.getScriptCache; CacheService.getScriptCache = function () { var c = asliCache(); return { get: c.get, remove: c.remove, removeAll: c.removeAll, put: function (k, v, d) { kunciCache[k] = 1; c.put(k, v, d); } }; };", ctx);
  gagal('LOGIN', 'login', '1002', '9'); for (let i = 0; i < 3000; i++) { const r = api('login', 'ASAL' + i, '123456'); assert(!r.ok && (r.kode === 'LOGIN' || r.kode === 'KUNCI')); }
  const n = Object.keys(vm.runInContext('kunciCache', ctx)).length; assert(n <= 210, 'kunci cache: ' + n); vm.runInContext('CacheService.getScriptCache = asliCache', ctx); for (let i = 0; i < 2; i++) gagal('LOGIN', 'login', '1002', '9'); gagal('KUNCI', 'login', '1002', '9'); ok('resetPin', A, 'santri', '1002'); });
T('masuk benar berkali-kali tidak pernah terkunci', () => { const p = ok('akses', A, 'santri', '1003').pinOrtu; for (let i = 0; i < 60; i++) ok('login', '1003', p); });
T('Script Properties paling banyak dibaca sekali tiap panggilan, seringnya dari cache', () => {
  vm.runInContext("var asliProp = PropertiesService.getScriptProperties, nProp = 0; PropertiesService.getScriptProperties = function () { var p = asliProp(); return { getProperty: function (k) { nProp++; return p.getProperty(k); }, getProperties: function () { nProp++; return p.getProperties(); }, setProperty: p.setProperty }; };", ctx);
  const kali = (f) => { vm.runInContext('nProp = 0', ctx); f(); return vm.runInContext('nProp', ctx); }; assert.equal(kali(() => ok('sync', A)), 0); vm.runInContext('CacheService.getScriptCache().remove("prop")', ctx); assert.equal(kali(() => ok('sync', A)), 1); assert.equal(kali(() => gagal('AUTH', 'sync', 'asal.asal')), 0); vm.runInContext('PropertiesService.getScriptProperties = asliProp', ctx); });
T('NIS bertuliskan kunci bawaan JavaScript ditolak, tidak ada baris sampah', () => { for (const k of ['constructor', '__proto__', 'toString']) { const n = db.tab.Setoran.v.length; assert.equal(ok('simpanSetoran', M1, [S({ santri: k })]).hasil[0].ok, false); assert.equal(db.tab.Setoran.v.length, n); gagal('AKSES', 'simpanHafalan', M1, [{ id: k, sampai: 0 }]); } });
T('ortu dan santri cuma dapat nama musyrifnya sendiri', () => { const p = ok('akses', A, 'santri', '1009'); for (const x of [p.pinOrtu, p.pinSantri]) assert.deepEqual(ok('sync', ok('login', '1009', x).token).musyrif.map((m) => m.id), ['M01']); assert(ok('sync', M1).musyrif.length > 1); });
T('simpan santri tanpa mengirim hafalan dan juz: yang baru diisi musyrif tidak ketimpa', () => { ok('simpanHafalan', M1, [{ id: '1009', sampai: 6236, juzAwal: [5] }]); ok('simpanSantri', A, { id: '1009', nama: 'Santri Pindahan', kelas: '8A', musyrif: 'M01', wa: '' }); const s = ok('sync', A).santri.find((x) => x.id === '1009'); assert.equal(s.hafal.sampai, 6236); assert.deepEqual(s.juzAwal, [5]); assert.equal(s.kelas, '8A'); });
T('fungsi internal tidak bisa dipanggil dari luar', () => { gagal('FN', 'setup'); gagal('FN', 'rahasia_'); gagal('FN', 'constructor'); });
T('daftar santri tempel manual (NIS angka, tanpa PIN) tetap jalan', () => { const v = db.tab.Santri.v; v.push([99990000017, 'Tempel Manual', '7B', 'P', 'Tahsin', 'M01', 81234567890, '', '', '', '', '', '', '']); vm.runInContext('CACHE_TAB={};lengkapiPin()', ctx); assert(ok('sync', M1).santri.some(s => s.id === '99990000017')); ok('login', '99990000017', ok('akses', A, 'santri', '99990000017').pinOrtu); });
T('setoran lewat batas juz ikut urutan sekolah: 30, 29, 28, 27, 26, 1, 2, dst', () => {
  const x = S({ dari: 5673, sampai: 5163, keg: 'Murojaah' }); assert.equal(ok('simpanSetoran', M1, [x]).hasil[0].ok, true);
  const v = db.tab.Setoran.v, o = Object.fromEntries(v[0].map((h, i) => [h, v.at(-1)[i]])); assert.equal([o.SURAT_DARI, o.AYAT_DARI, o.SURAT_SAMPAI, o.AYAT_SAMPAI, o.JUMLAH_AYAT, o.NO_AYAT_DARI, o.NO_AYAT_SAMPAI].join('|'), "An-Naba'|1|Al-Mumtahanah|13|1054|5673|5163");
  const y = ok('sync', M1).setoran.find((r) => r.id === x.id); assert.equal(y.dari + '-' + y.sampai, '5673-5163'); ok('simpanSetoran', M1, [{ ...x, hapus: true }]);
  // semua pasangan acak dicocokkan dengan urutan yang disusun ulang dari jumlah ayat tiap surat
  const n = vm.runInContext('SURAT.map(function (s) { return s[1]; })', ctx), awal = []; n.reduce((a, b, i) => (awal[i] = a, a + b), 1);
  const urut = [[78, 114], [67, 77], [58, 66], [51, 57], [46, 50], [1, 45]].flatMap(([a, z]) => Array.from({ length: awal[z - 1] + n[z - 1] - awal[a - 1] }, (_, i) => awal[a - 1] + i)), di = new Map(urut.map((i, k) => [i, k])); assert.equal(urut.length, 6236);
  const h = vm.runInContext('jumlahAyat_', ctx), r = () => 1 + Math.floor(Math.random() * 6236), blok = (i) => [5673, 5242, 5105, 4676, 4511, 1].findIndex((m) => i >= m);
  for (let k = 0; k < 20000; k++) { const a = r(), b = k % 3 ? r() : Math.max(1, Math.min(6236, a + Math.floor(Math.random() * 60) - 30)), mau = a <= b ? b - a + 1 : blok(a) === blok(b) ? 0 : di.get(b) - di.get(a) + 1; assert.equal(h(a, b), mau, a + ' ' + b); }
});
/* ---------- Extra input: musyrif menguji santri halaqoh mana pun ---------- */
const baris = (id) => { const v = db.tab.Setoran.v, r = v.find((x) => x[0] === id); return r && Object.fromEntries(v[0].map((h, i) => [h, r[i]])); };
const U = (keg, juz, o) => S({ keg, juz, dari: 0, sampai: 0, ...o }), BADAL = "Badal tasmi' juz'i", ps = (t, ...d) => ok('simpanSetoran', t, d).hasil, boleh = (t, ...d) => ps(t, ...d).every((h) => h.ok);
M1 = ok('login', 'M01', ok('akses', A, 'musyrif', 'M01').pin).token; M2 = ok('login', 'M02', ok('resetPin', A, 'musyrif', 'M02').pin).token;
const anak2 = () => ok('sync', M2).santri.map((s) => s.id)[0];
T('extra input: musyrif menguji santri halaqoh lain, pengujinya tercatat', () => {
  const nis = anak2(), x = U("Tasmi' 1 juz", [30], { santri: nis, penguji: 'M02' }); assert(boleh(M1, x));
  const r = baris(x.id); assert.equal([r.NIS, r.KODE_MUSYRIF, r.NAMA_MUSYRIF, r.KODE_PENGUJI, r.DIUJI_OLEH].join(), `${nis},M02,Ustadz Dua,M01,Ustadz Satu`);   // penguji dari HP musyrif diabaikan: selalu dirinya sendiri
  for (const [k, j] of [["Tasmi' 3 juz", [30, 29, 28]], ["Tasmi' 5 juz", [30, 29, 28, 27, 26]], [BADAL, [30]], [BADAL, [1, 2, 26, 27, 28]], ['Ujian', undefined]]) { const y = U(k, j, { santri: nis, ...(k === 'Ujian' ? { dari: 5673, sampai: 6236 } : {}) }); assert(boleh(M1, y), k); assert.equal(baris(y.id).DIUJI_OLEH, 'Ustadz Satu'); }
  for (const j of [[], [1, 2, 3, 4, 5, 6], undefined]) assert.equal(ps(M1, U(BADAL, j, { santri: nis }))[0].ok, false); });
T('extra input: selain ujian tetap ditolak buat halaqoh lain', () => {
  const nis = anak2(); for (const keg of ['Ziyadah', 'Murojaah', 'Tahsin', "Tasmi'", 'constructor']) assert.equal(ps(M1, S({ santri: nis, keg }))[0].ok, false, keg); assert.equal(ok('simpanAbsen', M1, [AB({}, nis, -1)]).hasil[0].ok, false); gagal('AKSES', 'simpanTarget', M1, nis, { hal: 0 }); gagal('AKSES', 'simpanHafalan', M1, [{ id: nis, sampai: 0 }]);
  for (const t of masuk('1001')) gagal('AKSES', 'simpanSetoran', t, [U("Tasmi' 1 juz", [30], { santri: nis })]); });
T('extra input: setoran biasa halaqoh lain tidak bisa ditimpa atau dihapus lewat jalur ujian', () => {
  const nis = anak2(), z = S({ santri: nis }); assert(boleh(M2, z)); const lama = JSON.stringify(baris(z.id));
  assert.equal(ps(M1, U("Tasmi' 1 juz", [30], { id: z.id, santri: nis }))[0].ok, false); assert.equal(ps(M1, { id: z.id, hapus: true })[0].ok, false); assert.equal(ps(M1, { id: z.id, santri: nis, keg: "Tasmi' 1 juz", hapus: true })[0].ok, false); assert.equal(JSON.stringify(baris(z.id)), lama); });
T('hasil ujian cuma bisa diubah dan dihapus pengujinya atau admin', () => {
  const nis = anak2(), x = U("Tasmi' 1 juz", [29], { santri: nis }); assert(boleh(M1, x)); const lama = JSON.stringify(baris(x.id));
  assert.match(ps(M2, { ...x, hasil: 'Ulangi' })[0].pesan, /pengujinya atau admin/); assert.equal(ps(M2, { id: x.id, hapus: true })[0].ok, false); assert.equal(JSON.stringify(baris(x.id)), lama);
  assert(boleh(M1, { ...x, hasil: 'Ulangi' })); assert.equal(baris(x.id).HASIL, 'Ulangi'); assert.equal(ps(M1, { ...x, keg: 'Ziyadah', dari: 5673, sampai: 5680 })[0].ok, false);   // tidak bisa diubah jadi ziyadah
  assert(boleh(A, { ...x, penguji: 'M02', catatan: 'dari admin' })); const r = baris(x.id); assert.equal([r.KODE_PENGUJI, r.DIUJI_OLEH, r.CATATAN].join(), 'M01,Ustadz Satu,dari admin');
  assert(boleh(A, { id: x.id, hapus: true })); assert.equal(baris(x.id).STATUS, 'dihapus'); });
T('admin memilih pengujinya, aplikasi versi lama tetap jalan', () => {
  const nis = anak2(), a = U("Tasmi' 1 juz", [30], { santri: nis, penguji: 'M01' }), b = U("Tasmi' 1 juz", [30], { santri: nis }), c = U("Tasmi' 1 juz", [30], { santri: nis, penguji: 'X99' }), d = U("Tasmi' 1 juz", [30], { santri: nis, penguji: 'A01' });
  assert.deepEqual(ps(A, a, b, c, d).map((h) => h.ok), [true, true, false, true]); assert.deepEqual([a, b, d].map((x) => baris(x.id).KODE_PENGUJI), ['M01', 'M02', 'A01']); assert.equal(baris(b.id).KODE_MUSYRIF, 'M02'); });
T('sync musyrif: daftar santri lain cuma nama, kelas, dan musyrifnya. Setorannya cuma yang dia uji', () => {
  const nis = anak2(), r = ok('sync', M1), sendiri = new Set(r.santri.map((s) => s.id)); assert(r.lain.length && r.lain.every((s) => !sendiri.has(s.id) && Object.keys(s).sort().join() === 'id,jk,kelas,musyrif,nama')); assert(!/62812|PIN|hafal"|target"/.test(JSON.stringify(r.lain)));
  const luar = r.setoran.filter((x) => !sendiri.has(x.santri)); assert(luar.length && luar.every((x) => x.penguji === 'M01' && x.namaPenguji === 'Ustadz Satu' && x.namaSantri)); assert(r.absen.every((x) => sendiri.has(x.santri)));
  for (const t of [A, ...masuk('1001')]) assert.equal(ok('sync', t).lain.length, 0); });
T('musyrif santrinya dan orang tuanya langsung melihat siapa pengujinya', () => {
  const nis = anak2(), x = U("Tasmi' 3 juz", [30, 29, 28], { santri: nis }), t0 = Date.now() - 1; assert(boleh(M1, x)); for (const t of [M2, masuk(nis)[0]]) { const r = ok('sync', t, t0, [nis]).setoran.find((y) => y.id === x.id); assert.equal([r.namaPenguji, r.namaMusyrif, r.keg].join(), "Ustadz Satu,Ustadz Dua,Tasmi' 3 juz"); }
  ps(M1, { id: x.id, hapus: true }); for (const t of [M1, M2]) assert.equal(ok('sync', t, t0, [nis]).setoran.find((y) => y.id === x.id).hapus, true); assert(!ok('sync', M1).setoran.some((y) => y.id === x.id)); });
T('ujian santri sendiri: pengujinya dirinya, ganti jenis ikut menyesuaikan', () => {
  const x = S(); assert(boleh(M1, x)); assert.equal(baris(x.id).KODE_PENGUJI, ''); assert(boleh(M1, { ...x, keg: 'Ujian', dari: 5673, sampai: 6236 })); assert.equal(baris(x.id).DIUJI_OLEH, 'Ustadz Satu'); assert(boleh(M1, x)); assert.equal(baris(x.id).KODE_PENGUJI + baris(x.id).DIUJI_OLEH, ''); assert(boleh(M1, { id: x.id, hapus: true })); });
T('santri nonaktif tidak bisa diuji, santri yang pindah halaqoh tetap terkirim ke pengujinya', () => {
  const s = ok('sync', A).santri.find((y) => y.musyrif === 'M02'), kirim = (o) => ok('simpanSantri', A, { id: s.id, nama: s.nama, kelas: s.kelas, jk: s.jk, halaqoh: s.halaqoh, musyrif: s.musyrif, wa: s.wa, ...o });
  kirim({ aktif: false }); assert.equal(ps(M1, U("Tasmi' 1 juz", [30], { santri: s.id }))[0].ok, false); assert(!ok('sync', M1).lain.some((y) => y.id === s.id)); kirim({});
  const x = U("Tasmi' 1 juz", [28], { santri: s.id }); assert(boleh(M1, x)); kirim({ musyrif: 'M01' }); assert(ok('sync', M1).santri.some((y) => y.id === s.id)); kirim({}); assert(ok('sync', M1).setoran.some((y) => y.id === x.id)); assert(ok('sync', M1).lain.some((y) => y.id === s.id)); });
T('Sheet versi 8 ke 9: dua kolom ditambah, data lama utuh', () => {
  const v = db.tab.Setoran.v, p = v[0].indexOf('KODE_PENGUJI'); v.forEach((r) => r.splice(p, 2)); db.tab.Setoran.lebar = 30; skema('8'); const lama = JSON.stringify(v); assert(ok('sync', M1).ok);
  const w = db.tab.Setoran.v; assert.deepEqual(w[0].slice(-2), ['KODE_PENGUJI', 'DIUJI_OLEH']); assert.equal(JSON.stringify(w.map((r) => r.slice(0, p))), lama); const x = U("Tasmi' 1 juz", [30], { santri: anak2() }); assert(boleh(M1, x)); assert.equal(baris(x.id).DIUJI_OLEH, 'Ustadz Satu'); });
console.log(`\n${n} tes lolos`);
