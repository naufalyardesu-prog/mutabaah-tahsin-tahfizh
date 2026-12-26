// Tes backend: menjalankan Code.gs asli di atas tiruan Google Sheet.  node tools/test-backend.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import crypto from 'crypto';
const dir = new URL('..', import.meta.url).pathname;
const ctx = vm.createContext({ console, TextEncoder, TextDecoder, crypto: globalThis.crypto, btoa, atob, Intl, Uint8Array });
vm.runInContext(fs.readFileSync(dir + 'tools/gas-shim.js', 'utf8'), ctx);
vm.runInContext('var GAS=buatGAS(); var {SpreadsheetApp,PropertiesService,CacheService,LockService,ContentService,Utilities}=GAS;', ctx);
vm.runInContext(fs.readFileSync(dir + 'backend/Code.gs', 'utf8'), ctx);
const api = (fn, ...args) => JSON.parse(vm.runInContext('doPost', ctx)({ postData: { contents: JSON.stringify({ fn, args }) } }).getContent());
const ok = (fn, ...a) => { const r = api(fn, ...a); assert(r.ok, fn + ': ' + r.pesan); return r; };
const gagal = (kode, fn, ...a) => { const r = api(fn, ...a); assert(!r.ok, fn + ' seharusnya ditolak'); assert.equal(r.kode, kode, r.pesan); return r; };
const db = vm.runInContext('GAS.db', ctx); let n = 0; const T = (nama, f) => { f(); n++; console.log('  ok  ' + nama); };
const hari = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(Date.now() + d * 864e5));
const S = o => ({ id: crypto.randomUUID(), tgl: hari(0), santri: '1001', keg: 'Ziyadah', materi: 'quran', dari: 5242, sampai: 5252, nilai: ['A', 'B', 'B', 'A', 'C'], hasil: 'Lanjut', catatan: '', ...o });

let A, M1, M2, O, X;
T('HMAC sama dengan implementasi standar', () => { const k = 'kunci', v = 'pesan'; const a = vm.runInContext('Utilities', ctx).computeHmacSha256Signature(v, k).map(x => x & 255); assert.deepEqual([...a], [...crypto.createHmac('sha256', k).update(v).digest()]); });
T('sebelum setup: ditolak rapi', () => gagal('SETUP', 'login', 'A01', '123456'));
T('cek /exec sebelum setup', () => assert.equal(JSON.parse(vm.runInContext('doGet()', ctx).getContent()).siap, false));
T('setup bikin 7 tab + admin, aman diulang', () => { vm.runInContext("GAS.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Sheet1')", ctx); vm.runInContext('setup();setup()', ctx); assert.deepEqual(Object.keys(db.tab).sort(), ['Absen', 'Libur', 'Musyrif', 'Pengaturan', 'Santri', 'Setoran', 'Target']); assert.equal(db.tab.Musyrif.v.length, 2); assert.deepEqual(db.tab.Pengaturan.v.slice(1).map((r) => r[0]), ['NAMA_SEKOLAH', 'URL_APLIKASI', 'HITUNG_MULAI']); assert.equal(db.tab.Pengaturan.v[3][1], hari(0)); });
T('tab Setoran cukup lebar buat 30 kolom, lembar kosong bawaan dibuang', () => { assert.equal(db.tab.Setoran.lebar, 30); assert(!db.tab.Sheet1); const g = JSON.parse(vm.runInContext('doGet()', ctx).getContent()); assert.equal(g.siap, true); assert.equal(g.versi, 5); });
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
  const b = [S({ tgl: hari(1) }), S({ tgl: '2026-02-31' }), S({ sampai: 5241 }), S({ sampai: 6237 }), S({ nilai: ['E'] }), S({ nilai: [] }), S({ hasil: '' }), S({ keg: 'X' }), S({ dari: 1.5 }), S({ id: 'x' }), S({ materi: 'iqro', jilid: 7, dari: 1, sampai: 2 }), S({ materi: 'iqro', jilid: 3, dari: 4, sampai: 6, keg: 'Tahsin', catatan: '=IMPORTXML("http://x")' })];
  const h = ok('simpanSetoran', M1, b).hasil; assert.deepEqual(h.map(x => x.ok), [...Array(11).fill(false), true]);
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
  const p = db.tab.Setoran.v[0].indexOf('JUZ'); db.tab.Setoran.v.forEach((r) => r.splice(p, 1)); db.tab.Setoran.lebar = 29; delete db.tab.Absen; db.props.SKEMA = '2'; const lama = JSON.stringify(db.tab.Setoran.v);
  ok('sync', A); assert.equal(db.tab.Setoran.v[0].at(-1), 'JUZ'); assert.equal(db.tab.Absen.v[0][7], 'KEHADIRAN'); db.tab.Setoran.v[0].pop(); assert.equal(JSON.stringify(db.tab.Setoran.v), lama); db.tab.Setoran.v[0].push('JUZ');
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
T('tanggal mulai dihitung bisa diganti admin, santri baru punya tanggal terdaftar', () => { ok('simpanHitung', A, hari(-5)); assert.equal(ok('sync', M1).hitung, hari(-5)); gagal('INPUT', 'simpanHitung', A, 'besok'); assert.equal(db.tab.Pengaturan.v.length, 4); ok('simpanSantri', A, { id: '1009', nama: 'Santri Pindahan', musyrif: 'M01' }, true); const s = ok('sync', M1).santri.find((x) => x.id === '1009'); assert.equal(s.terdaftar, hari(0)); ok('simpanSantri', A, { id: '1009', nama: 'Santri Pindahan', musyrif: 'M01', kelas: '7B' }); assert.equal(ok('sync', M1).santri.find((x) => x.id === '1009').terdaftar, hari(0)); });
T('Sheet versi 3 naik ke 4 sendiri: data lama utuh, baris Pengaturan yang sudah diisi tidak berubah', () => {
  const S0 = db.tab.Santri.v, p = S0[0].indexOf('TERDAFTAR'); S0.forEach((r) => { if (r.length > p) r.splice(p, 1); }); delete db.tab.Libur; db.tab.Pengaturan.v.splice(3, 1); db.tab.Pengaturan.v[1][1] = 'Sekolah Uji'; db.props.SKEMA = '3'; const lama = JSON.stringify([S0, db.tab.Setoran.v, db.tab.Absen.v, db.tab.Musyrif.v, db.tab.Pengaturan.v]);
  const r = ok('sync', A); assert.deepEqual(r.libur, []); assert.equal(r.hitung, hari(0)); assert.equal(r.sekolah, 'Sekolah Uji'); assert.equal(S0[0].at(-1), 'TERDAFTAR'); assert.deepEqual([...db.tab.Libur.v[0]], ['ID', 'MULAI', 'SELESAI', 'KETERANGAN']); assert.equal(db.tab.Pengaturan.v.length, 4);
  S0[0].pop(); const b = JSON.parse(JSON.stringify([S0, db.tab.Setoran.v, db.tab.Absen.v, db.tab.Musyrif.v, db.tab.Pengaturan.v.slice(0, 3)])); assert.deepEqual(b, JSON.parse(lama)); S0[0].push('TERDAFTAR'); ok('simpanLibur', A, LB()); assert.equal(ok('sync', M1).libur.length, 1); });
const TK = (o) => ({ id: crypto.randomUUID(), kelas: 'VII', mulai: hari(-10), selesai: hari(100), sampai: 5672, ...o });
T('target kelas: cuma admin yang mengisi, semua peran menerima, kirim ulang tidak dobel', () => {
  const t = TK(), h = TK({ kelas: 'VIII', sampai: 0, hal: 1.5 }); for (const x of [M1]) { gagal('AKSES', 'simpanTargetKelas', x, t); gagal('AKSES', 'hapusTargetKelas', x, t.id); }
  ok('simpanTargetKelas', A, t); ok('simpanTargetKelas', A, t); ok('simpanTargetKelas', A, h); assert.equal(db.tab.Target.v.length, 3); assert.deepEqual([...db.tab.Target.v[1]].slice(1), ['VII', t.mulai, t.selesai, '', 'Al-Mursalat 50']); assert.deepEqual([...db.tab.Target.v[2]].slice(1), ['VIII', h.mulai, h.selesai, '1.5', '']);
  const o = ok('login', '1001', ok('akses', A, 'santri', '1001').pinOrtu).token, x = ok('login', '1001', ok('akses', A, 'santri', '1001').pinSantri).token, harap = [{ id: t.id, kelas: 'VII', mulai: t.mulai, selesai: t.selesai, hal: 0, sampai: 5672, teks: 'Al-Mursalat 50' }, { id: h.id, kelas: 'VIII', mulai: h.mulai, selesai: h.selesai, hal: 1.5, sampai: 0, teks: '' }];
  for (const y of [A, M1, o, x]) assert.deepEqual(ok('sync', y).target, harap); for (const y of [o, x]) { gagal('AKSES', 'simpanTargetKelas', y, t); gagal('AKSES', 'simpanTarget', y, '1001', { hal: 5, mulai: hari(0), selesai: hari(9) }); }
  ok('simpanTargetKelas', A, { ...t, sampai: 0, hal: 20 }); assert.equal(db.tab.Target.v.length, 3); const r = ok('sync', M1).target[0]; assert.deepEqual([r.hal, r.sampai, r.teks], [20, 0, '']);          // ganti cara mengisi: yang lama kosong lagi
  ok('hapusTargetKelas', A, t.id); ok('hapusTargetKelas', A, t.id); ok('hapusTargetKelas', A, ''); assert.deepEqual(ok('sync', A).target, [harap[1]]); });
T('target kelas: isian ngaco ditolak, sehari boleh', () => {
  for (const b of [TK({ kelas: ' ' }), TK({ sampai: 0 }), TK({ sampai: 6237 }), TK({ sampai: 1.5 }), TK({ sampai: -3 }), TK({ sampai: 0, hal: 605 }), TK({ sampai: 0, hal: -1 }), TK({ sampai: 0, hal: 'x' }), TK({ mulai: '' }), TK({ selesai: '2027-02-30' }), TK({ mulai: hari(5), selesai: hari(4) }), TK({ selesai: hari(500) }), TK({ id: 'x' }), TK({ id: '../../etc/pas' }), null]) gagal('INPUT', 'simpanTargetKelas', A, b);
  const s = TK({ mulai: hari(3), selesai: hari(3), kelas: '=1+1' }); ok('simpanTargetKelas', A, s); assert.equal(ok('sync', A).target[1].kelas, '=1+1'); ok('hapusTargetKelas', A, s.id); });
T('target yang diketik langsung di Sheet kebaca: Juz 29, koma, huruf kecil', () => {
  db.tab.Target.v.push(['', 'VII', '1/1/2027', '30/6/2027', '', 'Juz 29'], ['', 'VII', '1/1/2027', '30/6/2027', '2,5', ''], ['', 'VII', '1/1/2027', '30/6/2027', '', 'al mulk 30'], ['', 'VII', '1/1/2027', '30/6/2027', '', 'Al-Mulk 31']); vm.runInContext('CACHE_TAB={}', ctx);
  assert.deepEqual(ok('sync', M1).target.slice(1).map((x) => [x.hal, x.sampai]), [[0, 5672], [2.5, 0], [0, 5271], [0, 0]]); db.tab.Target.v.splice(2, 4); vm.runInContext('CACHE_TAB={}', ctx); });
T('target khusus: bisa sampai surat/ayat, ganti cara, dan dihapus', () => {
  const lihat = () => { const t = ok('sync', M1).santri.find((x) => x.id === '1001').target; return [t.hal, t.sampai, t.teks, t.mulai, t.selesai]; };
  ok('simpanTarget', M1, '1001', { sampai: 5271, mulai: hari(0), selesai: hari(30) }); assert.deepEqual(lihat(), [0, 5271, 'Al-Mulk 30', hari(0), hari(30)]);
  ok('simpanTarget', M1, '1001', { hal: 2.5, mulai: hari(0), selesai: hari(6) }); assert.deepEqual(lihat(), [2.5, 0, '', hari(0), hari(6)]);
  gagal('INPUT', 'simpanTarget', M1, '1001', { sampai: 9999, mulai: hari(0), selesai: hari(6) }); assert.deepEqual(lihat(), [2.5, 0, '', hari(0), hari(6)]);
  ok('simpanTarget', M1, '1001', { hal: 0, juzAwal: [30] }); assert.deepEqual(lihat(), [0, 0, '', '', '']); assert.deepEqual(ok('sync', M1).santri.find((x) => x.id === '1001').juzAwal, [30]); });
T('Sheet versi 4 naik ke 5 sendiri: data lama utuh, target lama tetap kebaca', () => {
  ok('simpanTarget', M1, '1001', { hal: 20, mulai: hari(-3), selesai: hari(90) }); const S0 = db.tab.Santri.v, p = S0[0].indexOf('TARGET_SAMPAI'); S0.forEach((r) => { if (r.length > p) r.splice(p, 1); }); delete db.tab.Target; db.props.SKEMA = '4'; const foto = () => JSON.stringify([S0.map((r) => r.slice(0, 15)), db.tab.Setoran.v, db.tab.Absen.v, db.tab.Musyrif.v, db.tab.Pengaturan.v, db.tab.Libur.v]), lama = foto();
  const r = ok('sync', A); assert.deepEqual(r.target, []); assert.equal(r.santri.find((x) => x.id === '1001').target.hal, 20); assert.equal(S0[0].at(-1), 'TARGET_SAMPAI'); assert.deepEqual([...db.tab.Target.v[0]], ['ID', 'KELAS', 'MULAI', 'SELESAI', 'HALAMAN', 'SAMPAI']); assert.equal(foto(), lama); ok('simpanTargetKelas', A, TK()); assert.equal(ok('sync', M1).target.length, 1); });
T('5x salah PIN dikunci', () => { for (let i = 0; i < 5; i++) gagal('LOGIN', 'login', '1003', '000000'); gagal('KUNCI', 'login', '1003', ok('akses', A, 'santri', '1003').pinSantri); });
T('fungsi internal tidak bisa dipanggil dari luar', () => { gagal('FN', 'setup'); gagal('FN', 'rahasia_'); gagal('FN', 'constructor'); });
T('daftar santri tempel manual (NIS angka, tanpa PIN) tetap jalan', () => { const v = db.tab.Santri.v; v.push([99990000017, 'Tempel Manual', '7B', 'P', 'Tahsin', 'M01', 81234567890, '', '', '', '', '', '', '']); vm.runInContext('CACHE_TAB={};lengkapiPin()', ctx); assert(ok('sync', M1).santri.some(s => s.id === '99990000017')); ok('login', '99990000017', ok('akses', A, 'santri', '99990000017').pinOrtu); });
console.log(`\n${n} tes lolos`);
