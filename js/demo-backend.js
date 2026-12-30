// DIBUAT OTOMATIS oleh tools/build-demo.mjs dari backend/Code.gs. Jangan diedit langsung.
// Hanya dimuat di mode demo (config.js kosong).
/* Tiruan kecil layanan Google Apps Script. Dipakai mode demo dan tes otomatis,
   supaya Code.gs yang ASLI yang dijalankan, bukan salinan logika. Tidak dipakai saat aplikasi sudah tersambung ke Google. */
function buatGAS(simpanan) {
  const db = simpanan || { tab: {}, props: {} };
  const cache = {};
  function koersi(v, f) {
    if (typeof v !== 'string') return v;
    if (v.charAt(0) === "'") return v.slice(1);
    if (/^[=+]/.test(v)) return '#ERROR!';
    if (f === '@') return v;
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(v + 'T00:00:00+07:00');
    return v;
  }
  function Sheet(nama) {
    const t = db.tab[nama] = db.tab[nama] || { v: [], f: {}, maks: 1000 };
    t.lebar = t.lebar || Math.max(26, ...t.v.map((r) => (r || []).length));
    const s = {
      getName: () => nama,
      getLastRow: () => { for (let i = t.v.length; i > 0; i--) if ((t.v[i - 1] || []).some(x => x !== '' && x != null)) return i; return 0; },
      getLastColumn: () => t.v.reduce((m, r) => Math.max(m, (r || []).length), 0),
      getMaxRows: () => t.maks, getMaxColumns: () => t.lebar,
      insertColumnsAfter: (_, n) => { t.lebar += n; },
      insertRowsAfter: (_, n) => { t.maks += n; },
      deleteRow(r) { if (r < 1 || r > t.maks) throw new Error('Baris tidak ada: ' + r); t.v.splice(r - 1, 1); t.maks--; },
      setFrozenRows: () => s,
      getRange(r, c, nr = 1, nc = 1) {
        if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > t.maks || c + nc - 1 > t.lebar) throw new Error('Rentang di luar batas: ' + [nama, r, c, nr, nc]);
        const g = {
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const x = (t.v[r - 1 + i] || [])[c - 1 + j]; return x == null ? '' : x; })),
          setValues(a) {
            if (a.length !== nr || a.some(b => b.length !== nc)) throw new Error('Ukuran data tidak sama dengan rentang');
            a.forEach((b, i) => { const k = t.v[r - 1 + i] = t.v[r - 1 + i] || []; b.forEach((x, j) => { while (k.length < c - 1 + j) k.push(''); k[c - 1 + j] = koersi(x, t.f[c + j]); }); });
            return g;
          },
          setNumberFormat(f) { for (let j = 0; j < nc; j++) t.f[c + j] = f; return g; },
          setFontWeight: () => g, setBackground: () => g, setFontColor: () => g
        };
        return g;
      }
    };
    return s;
  }
  const ss = { getId: () => 'demo', getSheetByName: n => db.tab[n] ? Sheet(n) : null, insertSheet: n => Sheet(n), getSheets: () => Object.keys(db.tab).map(Sheet), deleteSheet: s => { delete db.tab[s.getName()]; } };
  const enc = s => new TextEncoder().encode(s), bertanda = a => Array.from(a, x => x > 127 ? x - 256 : x);
  const b64 = a => { let s = ''; a.forEach(x => { s += String.fromCharCode(x & 255); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_'); };
  return {
    db,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, flush() {}, getUi: () => ({ createMenu: () => { const m = { addItem: () => m, addToUi() {} }; return m; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => db.props[k] || null, getProperties: () => ({ ...db.props }), setProperty: (k, v) => { db.props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] && cache[k][1] > Date.now() ? cache[k][0] : null, put: (k, v, d) => { cache[k] = [v, Date.now() + d * 1000]; }, remove: k => { delete cache[k]; }, removeAll: d => { d.forEach(k => { delete cache[k]; }); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => { const o = { teks: t, setMimeType: () => o, getContent: () => t }; return o; } },
    Utilities: {
      getUuid: () => { const a = crypto.getRandomValues(new Uint8Array(16)), h = Array.from(a, x => x.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); },
      base64EncodeWebSafe: x => b64(typeof x === 'string' ? Array.from(enc(x)) : x),
      base64DecodeWebSafe: s => Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
      newBlob: a => ({ getDataAsString: () => new TextDecoder().decode(new Uint8Array(a.map(x => x & 255))) }),
      computeHmacSha256Signature: (v, k) => bertanda(hmac(enc(k), enc(v))),
      formatDate: (d, tz, f) => {
        const p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).forEach(x => { p[x.type] = x.value; });
        return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second);
      }
    }
  };
  function sha256(b) {
    const K = sha256.K || (sha256.K = (() => { const k = []; let n = 2; while (k.length < 64) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) k.push((Math.pow(n, 1 / 3) % 1 * 4294967296) | 0); n++; } return k; })());
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], l = b.length, m = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    m.set(b); m[l] = 128; new DataView(m.buffer).setUint32(m.length - 4, l * 8);
    const w = new Int32Array(64), r = (x, n) => (x >>> n) | (x << (32 - n)), dv = new DataView(m.buffer);
    for (let o = 0; o < m.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4);
      for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0; }
      let [a, c, d, e, f, g, h, j] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (j + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
        j = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
      }
      [a, c, d, e, f, g, h, j].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
    }
    const out = new Uint8Array(32), od = new DataView(out.buffer); H.forEach((x, i) => od.setInt32(i * 4, x)); return out;
  }
  function hmac(k, v) {
    if (k.length > 64) k = sha256(k);
    const a = new Uint8Array(64 + v.length), b = new Uint8Array(96);
    for (let i = 0; i < 64; i++) { a[i] = (k[i] || 0) ^ 54; b[i] = (k[i] || 0) ^ 92; }
    a.set(v, 64); b.set(sha256(a), 64); return sha256(b);
  }
}

/* Data contoh untuk mode demo. Semua nama rekaan. Dijalankan lewat fungsi-fungsi asli di Code.gs. */
function isiDemo(api, GAS) {
  const hari = (n) => GAS.Utilities.formatDate(new Date(Date.now() + n * 864e5), 'Asia/Jakarta', 'yyyy-MM-dd');
  let b = 20261224; const acak = () => { b = (b * 1103515245 + 12345) & 0x7fffffff; return b / 0x7fffffff; }, pilih = (a) => a[Math.floor(acak() * a.length)];
  const pakai = (tab, kolom, kode, isi) => { const t = GAS.db.tab[tab].v, h = t[0]; t.forEach((r, i) => { if (i && String(r[h.indexOf(kolom)]) === kode) Object.keys(isi).forEach((k) => { r[h.indexOf(k)] = isi[k]; }); }); };
  pakai('Musyrif', 'KODE', 'A01', { NAMA: 'Ustadz Koordinator', PIN: '111111' });
  const A = api('login', 'A01', '111111').token;
  [['Ustadz Fulan', '222222'], ['Ustadzah Fulanah', '333333']].forEach((m, i) => { api('simpanMusyrif', A, { nama: m[0] }, true); pakai('Musyrif', 'KODE', 'M0' + (i + 1), { PIN: m[1] }); });
  const santri = [['1001', 'Contoh Ahmad', '7A', 'L', 'Tahfizh', 'M01', 'sesuai', 0.95], ['1002', 'Contoh Bilal', '7A', 'L', 'Tahfizh', 'M01', 'hutang', 0.6], ['1003', 'Contoh Hamzah', '8A', 'L', 'Tahfizh', 'M01', 'lanjut', 0.9],
    ['1004', 'Contoh Umar', '8B', 'L', 'Tahsin', 'M01', '', 0.8], ['1005', 'Contoh Zaid', '9A', 'L', 'Tahfizh', 'M01', 'hutang', 0.35], ['1006', 'Contoh Salman', '7B', 'L', 'Tahsin', 'M01', '', 0.7],
    ['2001', 'Contoh Aisyah', '7A', 'P', 'Tahfizh', 'M02', 'lebih', 0.95], ['2002', 'Contoh Hafshah', '8A', 'P', 'Tahfizh', 'M02', 'kurang', 0.75], ['2003', 'Contoh Maryam', '8B', 'P', 'Tahsin', 'M02', '', 0.85], ['2004', 'Contoh Zainab', '9B', 'P', 'Tahfizh', 'M02', 'tamat', 0.8]];
  const kirim = [], absen = [];
  // Hafalan contoh dibuat relatif ke tabel target sekolah di tanggal sekarang, jadi kapan pun demonya dibuka statusnya beragam.
  const mula = []; SURAT.reduce((a, s) => { mula.push(a); return a + s[1]; }, 1);
  const urut = []; [[77, 113], [66, 76], [57, 65], [50, 56], [45, 49], [0, 44]].forEach(([a, z]) => { for (let i = mula[a]; i < mula[z] + SURAT[z][1]; i++) urut.push(i); });
  const ke = (s, n) => urut.indexOf(mula[s - 1] + n - 1) + 1, UJUNG = [0, ke(88, 26), ke(114, 6), ke(60, 13), ke(55, 78), ke(50, 45), ke(50, 45)], HAL = [0, 11, 12, 30, 25, 26, 0], bulan = +hari(0).slice(5, 7), ganjil = bulan > 6;
  /** [hari pertama setorannya, hafalan waktu itu, hafalan sekarang]. Semesternya belum lama mulai: setorannya dari awal semester, supaya jatah satu semesternya kelihatan utuh. */
  const jalan = (kelas, mau) => {
    const n = (kelas - 7) * 2 + (ganjil ? 1 : 2), y = hari(0).slice(0, 4), a = Date.parse(y + (n === 1 ? '-11-01' : ganjil ? '-07-01' : '-01-01')), z = Date.parse(y + (ganjil ? '-12-31' : '-05-31')), kini = Date.parse(hari(0));
    const bagian = (t) => Math.min(1, Math.max(0, (t - a) / (z - a))), lama = Math.round((kini - a) / 864e5), dari = lama > 0 && bagian(kini - 62 * 864e5) < 0.3 ? -lama : -62, f0 = bagian(kini + dari * 864e5), f = bagian(kini), [p, q] = [UJUNG[n - 1], UJUNG[n]], di = (x) => p + x * (q - p);
    const cepat = mau === 'lebih' && f > 0.25, [awal, akhir] = { sesuai: [di(f0), di(f) + 5], lebih: cepat ? [di(f0), q + 45] : [q + 30, q + 40 + f * HAL[n] * 20], lanjut: [q + 30, q + 38 + (f - f0) * HAL[n] * 20], kurang: [di(f0 * 0.7), Math.max(p + 8, di(f * 0.7) - 40)], hutang: n > 1 ? [p - 150, p - 60] : [0, di(f) - 90], tamat: [UJUNG[5] - 90, UJUNG[5]] }[mau];
    return [dari, Math.max(0, Math.round(awal)), Math.max(60, Math.round(akhir))];
  };
  const ALASAN = [['Hadir tidak setor', 'Belum siap', ''], ['Tidak hadir', 'Sakit', ''], ['Hadir tidak setor', 'Persiapan', ''], ['Tidak hadir', 'Izin', ''], ['Hadir tidak setor', 'Ujian', ''], ['Hadir tidak setor', 'Belum siap', ''], ['Tidak hadir', 'Alpha', ''], ['Tidak hadir', 'Lainnya', 'Acara keluarga']];
  // Beberapa tanggal sengaja dikosongkan supaya angka merahnya kelihatan. Yang ke-6 tanggal merah
  const kerja = [], lubang = new Set(['1002|1', '1002|2', '1004|1', '1006|0', '2002|1', '2003|3']), kosong = (id, d) => kerja.indexOf(d) === 5 || lubang.has(id + '|' + kerja.indexOf(d));
  const pekanan = (d) => [0, 6].includes(new Date(hari(d) + 'T00:00:00Z').getUTCDay());
  for (let d = -1; kerja.length < 12; d--) if (!pekanan(d)) kerja.push(d);
  const nilai = (mutu) => Array.from({ length: 5 }, (_, i) => { const x = acak() * (i === 4 ? 0.8 : 1); return x < mutu * 0.55 ? 'A' : x < mutu * 1.05 ? 'B' : x < 0.97 ? 'C' : 'D'; });
  const bagus = ['Alhamdulillah lancar, pertahankan', 'Bacaannya makin tenang', 'Ghunnah sudah lebih jelas'], perbaiki = ["Panjang mad thabi'i masih kurang", 'Makhraj ض perlu dilatih', 'Perlu murojaah sebelum lanjut'];
  santri.forEach((s, k) => {
    const [id, nama, kelas, jk, halaqoh, musyrif, mau, rajin] = s, maju = [], [dari, awal, akhir] = mau ? jalan(+kelas[0], mau) : [-62, 0, 0];
    api('simpanSantri', A, { id, nama, kelas, jk, halaqoh, musyrif, juzAwal: [], wa: '' }, true);
    pakai('Santri', 'NIS', id, { PIN_SANTRI: '444444', PIN_ORTU: '555555', TERDAFTAR: hari(-70) });
    let jilid = 3 + k % 3, lembar = 4;
    for (let d = dari; d <= 0; d++) {
      if (pekanan(d) || kosong(id, d)) continue;
      if (acak() > rajin * 0.78 || (d === 0 && k % 2) || (id === '1005' && d > -11)) {
        const s = id === '1005' && d > -11 ? ALASAN[1] : pilih(ALASAN); if (d !== 0 || k === 1 || k === 3) absen.push({ id: 'absen-' + id + '-' + hari(d).replace(/-/g, ''), tgl: hari(d), santri: id, hadir: s[0], alasan: s[1], catatan: s[2] });
        continue;
      }
      const n = nilai(rajin), lanjut = n[0] < 'C' || acak() < 0.3, x = { id: 'demo-' + id + '-' + (d + 100), tgl: hari(d), santri: id, nilai: n, hasil: lanjut ? 'Lanjut' : 'Ulangi', catatan: acak() < 0.35 ? pilih(lanjut ? bagus : perbaiki) : '' };
      if (halaqoh === 'Tahsin') { Object.assign(x, { keg: 'Tahsin', materi: 'iqro', jilid, dari: lembar, sampai: lembar + 1 }); if (lanjut) { lembar += 2; if (lembar > 30) { lembar = 1; jilid = Math.min(6, jilid + 1); } } }
      else if (acak() < 0.3 && mau !== 'hutang') { const a = 5673 + Math.floor(acak() * 180); Object.assign(x, { keg: 'Murojaah', materi: 'quran', dari: a, sampai: a + 20 }); }
      else { Object.assign(x, { keg: 'Ziyadah', materi: 'quran' }); maju.push([x, lanjut]); }
      kirim.push(x);
    }
    if (!mau) return;
    // Panjang tiap setoran disesuaikan supaya jalannya rata dari hafalan awal sampai posisi yang dimau
    const banyak = maju.filter((m) => m[1]).length || 1; let p = awal, kali = 0;
    api('simpanHafalan', A, [{ id, sampai: p ? urut[p - 1] : 0 }]);
    maju.forEach(([x, lanjut]) => { let q = Math.min(6235, Math.max(p, awal + Math.round((akhir - awal) * (kali + 1) / banyak) - 1)); while (urut[q] - urut[p] !== q - p) q--; Object.assign(x, { dari: urut[p], sampai: urut[q] }); if (lanjut) { p = q + 1; kali++; } });
  });
  // Ujian tasmi' juz'i: pengujinya musyrif halaqoh lain
  [['1003', "Tasmi' 1 juz", [30], 'M02', 7, 'ABABA', 'Lanjut', ''], ['2002', "Tasmi' 1 juz", [30], 'M01', 6, 'BBABB', 'Lanjut', 'Alhamdulillah lancar'], ['2004', "Tasmi' 3 juz", [30, 29, 28], 'M01', 4, 'BCBCB', 'Ulangi', 'Juz 28 masih banyak tersendat'], ['2004', "Badal tasmi' juz'i", [28], 'M01', 1, 'ABABB', 'Lanjut', '']]
    .forEach(([santri, keg, juz, penguji, d, n, hasil, catatan], i) => kirim.push({ id: 'demo-tasmi-' + i, tgl: hari(kerja[d]), santri, keg, juz, penguji, materi: 'quran', nilai: [...n], hasil, catatan }));
  // Dua anak punya target khusus: satu tambahan buat pekan-pekan ini, satu lagi karena semua target sekolahnya sudah lewat
  api('simpanTarget', A, '1002', { hal: 2, mulai: hari(-14), selesai: hari(14) }); api('simpanTarget', A, '2004', { sampai: 148, mulai: hari(-20), selesai: hari(70) });
  // Libur contoh
  api('simpanHitung', A, hari(kerja[9])); api('simpanLibur', A, { id: 'demo-libur-lewat', mulai: hari(kerja[5]), selesai: hari(kerja[5]), ket: 'Tanggal merah' }); api('simpanLibur', A, { id: 'demo-libur-nanti', mulai: hari(20), selesai: hari(33), ket: 'Libur semester' });
  [['simpanSetoran', kirim], ['simpanAbsen', absen]].forEach(([fn, d]) => { for (let i = 0; i < d.length; i += 50) api(fn, A, d.slice(i, i + 50)).hasil.forEach((h) => { if (!h.ok) throw new Error(h.id + ' ' + h.pesan); }); });
}

// Perubahan selama mencoba demo disimpan di browser ini saja, dan diisi ulang tiap ganti hari.
const HARI_DEMO = new Date().toDateString() + '|6';
const lama = (() => { try { const x = JSON.parse(localStorage.getItem('setoran-demo')); return x && x.hari === HARI_DEMO ? x.db : null; } catch (e) { return null; } })();
const GAS = buatGAS(lama || { tab: {}, props: { RAHASIA: 'khusus-demo-bukan-rahasia' } });
const simpanDemo = () => { try { localStorage.setItem('setoran-demo', JSON.stringify({ hari: HARI_DEMO, db: GAS.db })); } catch (e) { /* penuh atau diblokir: tidak apa-apa */ } };
const { SpreadsheetApp, PropertiesService, CacheService, LockService, ContentService, Utilities } = GAS;
/**
 * MUTABAAH TAHSIN TAHFIZH — SMPIT BISA DEPOK
 * Backend Google Apps Script. Data disimpan di Google Sheet tempat script ini ditempel.
 *
 * Cara pakai singkat (lengkapnya di PANDUAN.md):
 *   1. Tempel file ini di Ekstensi > Apps Script, simpan.
 *   2. Jalankan fungsi "setup" sekali. Kode + PIN admin pertama muncul di tab Musyrif.
 *   3. Deploy > Deployment baru > Aplikasi web (Jalankan sebagai: Saya, Akses: Siapa saja).
 *
 * Semua aturan hak akses dicek DI SINI, bukan di tampilan aplikasi:
 *   admin   : semua data
 *   musyrif : hanya santri halaqohnya. Khusus ujian (Extra input), boleh santri halaqoh mana pun
 *   ortu    : hanya anaknya (dan saudaranya yang nomor WA ortunya sama)
 *   santri  : hanya dirinya sendiri
 */

const VERSI = 9;                // naikkan tiap Code.gs berubah, kelihatan di alamat /exec
const TZ = 'Asia/Jakarta';
const TOKEN_HARI = 60;          // lama login bertahan
const MAKS_GAGAL = 5;           // salah PIN berturut-turut sebelum dikunci
const KUNCI_DETIK = 600;        // lama dikunci: 10 menit
const MAKS_ENAM_JAM = 30;       // salah PIN per akun dalam 6 jam, supaya tidak bisa ditebak terus-terusan tiap 10 menit

const HEAD = {
  Musyrif: ['KODE', 'NAMA', 'NO_WA', 'PERAN', 'PIN', 'AKTIF'],
  Santri: ['NIS', 'NAMA', 'KELAS', 'JK', 'HALAQOH', 'KODE_MUSYRIF', 'WA_ORTU', 'JUZ_AWAL',
    'TARGET_HAL', 'TARGET_MULAI', 'TARGET_SELESAI', 'PIN_SANTRI', 'PIN_ORTU', 'AKTIF', 'TERDAFTAR', 'TARGET_SAMPAI', 'HAFAL_SAMPAI'],
  Setoran: ['ID', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KELAS', 'KODE_MUSYRIF', 'NAMA_MUSYRIF', 'KEGIATAN', 'MATERI',
    'SURAT_DARI', 'AYAT_DARI', 'SURAT_SAMPAI', 'AYAT_SAMPAI', 'JUMLAH_AYAT', 'IQRO_JILID', 'IQRO_HAL_DARI', 'IQRO_HAL_SAMPAI',
    'KELANCARAN', 'MAKHROJ', 'SIFAT_HURUF', 'TAJWID', 'MAD', 'HASIL', 'CATATAN', 'STATUS', 'WAKTU_SIMPAN',
    'NO_AYAT_DARI', 'NO_AYAT_SAMPAI', 'DIUBAH_MS', 'JUZ', 'KODE_PENGUJI', 'DIUJI_OLEH'],
  Absen: ['ID', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KELAS', 'KODE_MUSYRIF', 'NAMA_MUSYRIF', 'KEHADIRAN', 'ALASAN', 'CATATAN',
    'STATUS', 'WAKTU_SIMPAN', 'DIUBAH_MS'],
  Libur: ['ID', 'MULAI', 'SELESAI', 'KETERANGAN'],
  Target: ['SEMESTER', 'KELAS', 'MULAI', 'SELESAI', 'SAMPAI'],
  Pengaturan: ['KUNCI', 'NILAI', 'KETERANGAN']
};
const PENGATURAN_AWAL = [
  ['NAMA_SEKOLAH', 'SMPIT BISA Depok', 'Muncul di aplikasi dan di laporan WA'],
  ['URL_APLIKASI', '', 'Link Vercel aplikasi, ikut dikirim waktu bagi-bagi PIN'],
  ['HITUNG_MULAI', '', 'Angka tanggal yang belum diisi dihitung mulai tanggal ini'],     // waktu dibuat, diisi tanggal hari itu
  ['PORSI_MIN', '5', 'Porsi setoran sehari, paling sedikit berapa baris'],
  ['PORSI_MAKS', '10', 'Porsi setoran sehari, paling banyak berapa baris'],
  ['PORSI_TAMBAHAN', '5', 'Tambahan baris sehari buat santri yang telat atau targetnya belum tercapai']
];
/* Tabel target tahfizh sekolah. Yang belum tercapai di satu semester dilanjutkan di semester berikutnya, dihitung aplikasi. */
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const TABEL_AWAL = [
  ['1', 'VII', 'November', 'Desember', 'Al-Ghasyiyah 26'],
  ['2', 'VII', 'Januari', 'Mei', 'An-Nas 6'],
  ['3', 'VIII', 'Juli', 'Desember', 'Al-Mumtahanah 13'],
  ['4', 'VIII', 'Januari', 'Mei', 'Ar-Rahman 78'],
  ['5', 'IX', 'Juli', 'Desember', 'Qaf 45'],
  ['6', 'IX', 'Januari', 'Mei', 'Murojaah']
];
/* Kegiatan yang ada pengujinya. Penguji tasmi' juz'i diacak, jadi musyrif boleh mencatatnya buat santri halaqoh mana pun. */
const BADAL = "Badal tasmi' juz'i";
const UJIAN = ["Tasmi' 1 juz", "Tasmi' 3 juz", "Tasmi' 5 juz", BADAL, 'Ujian'];
const KEGIATAN = ['Ziyadah', 'Murojaah', 'Tahsin', "Tasmi'"].concat(UJIAN);   // "Tasmi'" saja: catatan versi lama
const ABSEN = { 'Tidak hadir': ['Alpha', 'Izin', 'Sakit', 'Lainnya'], 'Hadir tidak setor': ['Persiapan', 'Ujian', 'Belum siap', 'Lainnya'] };
const NILAI = ['', 'A', 'B', 'C', 'D'];
const HASIL = ['Lanjut', 'Ulangi'];

const SURAT = ("Al-Fatihah:7|Al-Baqarah:286|Ali 'Imran:200|An-Nisa':176|Al-Ma'idah:120|Al-An'am:165|Al-A'raf:206|Al-Anfal:75|At-Taubah:129|Yunus:109|Hud:123|Yusuf:111|Ar-Ra'd:43|Ibrahim:52|Al-Hijr:99|An-Nahl:128|Al-Isra':111|Al-Kahf:110|Maryam:98|Taha:135|Al-Anbiya':112|Al-Hajj:78|Al-Mu'minun:118|An-Nur:64|Al-Furqan:77|Asy-Syu'ara':227|An-Naml:93|Al-Qasas:88|Al-'Ankabut:69|Ar-Rum:60|Luqman:34|As-Sajdah:30|Al-Ahzab:73|Saba':54|Fatir:45|Yasin:83|As-Saffat:182|Sad:88|Az-Zumar:75|Ghafir:85|Fussilat:54|Asy-Syura:53|Az-Zukhruf:89|Ad-Dukhan:59|Al-Jasiyah:37|Al-Ahqaf:35|Muhammad:38|Al-Fath:29|Al-Hujurat:18|Qaf:45|Az-Zariyat:60|At-Tur:49|An-Najm:62|Al-Qamar:55|Ar-Rahman:78|Al-Waqi'ah:96|Al-Hadid:29|Al-Mujadilah:22|Al-Hasyr:24|Al-Mumtahanah:13|As-Saff:14|Al-Jumu'ah:11|Al-Munafiqun:11|At-Tagabun:18|At-Talaq:12|At-Tahrim:12|Al-Mulk:30|Al-Qalam:52|Al-Haqqah:52|Al-Ma'arij:44|Nuh:28|Al-Jinn:28|Al-Muzzammil:20|Al-Muddassir:56|Al-Qiyamah:40|Al-Insan:31|Al-Mursalat:50|An-Naba':40|An-Nazi'at:46|'Abasa:42|At-Takwir:29|Al-Infitar:19|Al-Mutaffifin:36|Al-Insyiqaq:25|Al-Buruj:22|At-Tariq:17|Al-A'la:19|Al-Ghasyiyah:26|Al-Fajr:30|Al-Balad:20|Asy-Syams:15|Al-Lail:21|Adh-Dhuha:11|Al-Insyirah:8|At-Tin:8|Al-'Alaq:19|Al-Qadr:5|Al-Bayyinah:8|Az-Zalzalah:8|Al-'Adiyat:11|Al-Qari'ah:11|At-Takasur:8|Al-'Asr:3|Al-Humazah:9|Al-Fil:5|Quraisy:4|Al-Ma'un:7|Al-Kausar:3|Al-Kafirun:6|An-Nasr:3|Al-Lahab:5|Al-Ikhlas:4|Al-Falaq:5|An-Nas:6")
  .split('|').map(function (s) { const p = s.split(':'); return [p[0], Number(p[1])]; });
const JUZ = [1, 149, 260, 386, 517, 641, 751, 900, 1042, 1201, 1328, 1479, 1649, 1803, 2030, 2215, 2484, 2674, 2876, 3215, 3386, 3564, 3733, 4090, 4265, 4511, 4706, 5105, 5242, 5673];   // ayat pertama tiap juz, dihitung urut 1-6236

/* ===================== MENU & SETUP ===================== */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Setoran')
    .addItem('Siapkan / rapikan Sheet', 'setup')
    .addItem('Buat PIN yang masih kosong', 'lengkapiPin')
    .addToUi();
}

/** Aman dijalankan berkali-kali: tab dan data yang sudah ada tidak dihapus. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  aturProp_('SHEET_ID', ss.getId());
  if (!prop_('RAHASIA')) aturProp_('RAHASIA', Utilities.getUuid() + Utilities.getUuid());
  siapkanTab_(ss);
  // Format teks: NIS, PIN, dan nomor WA tidak berubah jadi angka, tanggal tidak berubah format.
  Object.keys(HEAD).forEach(function (nama) { const sh = ss.getSheetByName(nama); sh.getRange(1, 1, sh.getMaxRows(), sh.getLastColumn()).setNumberFormat('@'); });
  aturProp_('SKEMA', String(VERSI));
  ss.getSheets().forEach(function (sh) { if (/^(Sheet|Lembar)\s?1$/i.test(sh.getName()) && sh.getLastRow() === 0) ss.deleteSheet(sh); });   // lembar kosong bawaan
  siapkanAtur_(); siapkanTabel_();
  if (!baca_('Musyrif').some(function (m) { return m.PERAN === 'admin'; })) {
    tambah_('Musyrif', [{ KODE: 'A01', NAMA: 'Admin', NO_WA: '', PERAN: 'admin', PIN: pinBaru_(), AKTIF: 'YA' }]);
  }
  lengkapiPin();
}

/** Tambah tab dan kolom yang belum ada. Yang sudah ada tidak disentuh. */
function siapkanTab_(ss) {
  Object.keys(HEAD).forEach(function (nama) {
    const sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    const ada = sh.getLastRow() ? judul_(sh) : [], baru = HEAD[nama].filter(function (k) { return ada.indexOf(k) < 0; });
    if (!baru.length) return;
    const kurang = ada.length + baru.length - sh.getMaxColumns();      // lembar baru cuma punya 26 kolom
    if (kurang > 0) sh.insertColumnsAfter(sh.getMaxColumns(), kurang);
    sh.getRange(1, ada.length + 1, sh.getMaxRows(), baru.length).setNumberFormat('@');
    sh.getRange(1, ada.length + 1, 1, baru.length).setValues([baru]).setFontWeight('bold').setBackground('#0b5c36').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  });
}
/** Tambah baris Pengaturan yang belum ada. Nilai yang sudah diisi tidak disentuh. */
function siapkanAtur_() {
  const ada = peta_(); baca_('Pengaturan', true).forEach(function (r) { ada[r.KUNCI] = 1; });
  const baru = PENGATURAN_AWAL.filter(function (r) { return !ada[r[0]]; }).map(function (r) { return { KUNCI: r[0], NILAI: r[0] === 'HITUNG_MULAI' ? hariIni_() : r[1], KETERANGAN: r[2] }; });
  if (baru.length) tambah_('Pengaturan', baru);
}
/** Tab Target yang masih kosong langsung diisi tabel target sekolah. Yang sudah diubah admin tidak disentuh. */
function siapkanTabel_() {
  if (baca_('Target', true).some(function (r) { return r.SEMESTER; })) return;
  tambah_('Target', TABEL_AWAL.map(function (b) { return { SEMESTER: b[0], KELAS: b[1], MULAI: b[2], SELESAI: b[3], SAMPAI: b[4] }; }));
}
/** Setelah Code.gs diganti versi baru, Sheet menyesuaikan diri di panggilan pertama. Tidak perlu menjalankan setup lagi. */
function cekSkema_() {
  if (!prop_('RAHASIA') || prop_('SKEMA') === String(VERSI)) return;
  kunci_(function () { siapkanTab_(ss_()); siapkanAtur_(); siapkanTabel_(); aturProp_('SKEMA', String(VERSI)); });
}

/** Isi PIN yang kosong, misalnya setelah menempel daftar santri langsung ke Sheet. */
function lengkapiPin() {
  baca_('Musyrif', true).forEach(function (m) { if (m.KODE && !m.PIN) ubah_('Musyrif', m._baris, { PIN: pinBaru_() }); });
  baca_('Santri', true).forEach(function (s) {
    if (!s.NIS) return;
    const isi = {};
    if (!s.PIN_SANTRI) isi.PIN_SANTRI = pinBaru_();
    if (!s.PIN_ORTU || s.PIN_ORTU === s.PIN_SANTRI) isi.PIN_ORTU = pinBaru_();
    if (!s.AKTIF) isi.AKTIF = 'YA';
    if (Object.keys(isi).length) ubah_('Santri', s._baris, isi);
  });
}

/* ===================== PINTU MASUK API ===================== */

const API = { login: login, sync: sync, simpanSetoran: simpanSetoran, simpanAbsen: simpanAbsen, simpanTarget: simpanTarget,
  simpanSantri: simpanSantri, simpanMusyrif: simpanMusyrif, akses: akses, resetPin: resetPin, buatPin: buatPin,
  simpanLibur: simpanLibur, hapusLibur: hapusLibur, simpanHitung: simpanHitung,
  simpanTabel: simpanTabel, simpanPorsi: simpanPorsi, simpanHafalan: simpanHafalan };

/** Buka alamat /exec di browser buat cek: versi yang aktif dan apakah setup sudah dijalankan. */
function doGet() { return json_({ ok: true, app: 'mutabaah-tahsin-tahfizh', versi: VERSI, siap: !!prop_('RAHASIA'), waktu: stempel_() }); }

function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!Object.prototype.hasOwnProperty.call(API, req.fn)) throw galat_('Fungsi tidak dikenal.', 'FN');
    CACHE_TAB = {}; cekSkema_();
    out = API[req.fn].apply(null, Array.isArray(req.args) ? req.args.slice(0, 5) : []);
    out.ok = true;
  } catch (err) {
    out = { ok: false, kode: err.kode || 'SERVER', pesan: err.kode ? err.message : 'Server lagi bermasalah. Coba lagi sebentar.' };
    if (!err.kode) console.error(err && err.stack || err);
  }
  return json_(out);
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function galat_(pesan, kode) { const e = new Error(pesan); e.kode = kode || 'INPUT'; return e; }

/* ===================== LOGIN & TOKEN ===================== */

/** Satu form untuk semua peran. Peran ditentukan dari kode dan PIN yang cocok. */
function login(id, pin) {
  id = teks_(id, 30).toUpperCase(); pin = teks_(pin, 12);
  if (!id || !pin) throw galat_('Isi kode/NIS dan PIN dulu.');
  const m = baca_('Musyrif').filter(function (x) { return x.KODE.toUpperCase() === id && aktif_(x); })[0];
  const s = baca_('Santri').filter(function (x) { return x.NIS.toUpperCase() === id && aktif_(x); })[0], jatah = m || s ? id : laci_(id);
  ambilJatah_(jatah);
  let peran = '', cocok = '';
  if (m && m.PIN && m.PIN === pin) { peran = m.PERAN === 'admin' ? 'admin' : 'musyrif'; cocok = m.KODE; }
  else if (s && s.PIN_SANTRI && s.PIN_SANTRI === pin) { peran = 'santri'; cocok = s.NIS; }
  else if (s && s.PIN_ORTU && s.PIN_ORTU === pin) { peran = 'ortu'; cocok = s.NIS; }
  if (!peran) throw galat_('Kode/NIS atau PIN salah.', 'LOGIN');
  balikkanJatah_(jatah);
  const token = tandaTangan_({ i: cocok, p: peran, x: Date.now() + TOKEN_HARI * 864e5, v: sidik_(pin) });
  return { token: token, saya: publikSaya_(pengguna_(token)) };
}

/**
 * Jatah salah PIN. Dipotong duluan di dalam kunci, baru PIN-nya dicocokkan, jadi tebakan yang dikirim barengan tetap dihitung satu-satu.
 * Salah 5 kali berturut-turut: tunggu 10 menit. Salah 30 kali dalam 6 jam: tunggu 6 jam, atau minta admin ganti PIN-nya.
 */
function ambilJatah_(id) {
  const c = CacheService.getScriptCache(), a = 'gagal_' + id, b = 'gagal6_' + id;
  const pesan = jatah_(function () {
    const n = Number(c.get(a) || 0), m = Number(c.get(b) || 0);
    if (m >= MAKS_ENAM_JAM) return 'Terlalu banyak salah PIN. Minta admin ganti PIN-nya, atau coba lagi 6 jam lagi.';
    if (n >= MAKS_GAGAL) return 'Terlalu banyak salah PIN. Coba lagi 10 menit lagi.';
    c.put(a, String(n + 1), KUNCI_DETIK); c.put(b, String(m + 1), 21600);
    return '';
  });
  if (pesan) throw galat_(pesan, 'KUNCI');
}
/** PIN-nya benar: jatah yang tadi dipotong dikembalikan. Hitungan 6 jam tidak dikosongkan, karena satu NIS punya dua PIN. */
function balikkanJatah_(id) {
  const c = CacheService.getScriptCache();
  jatah_(function () { const m = Number(c.get('gagal6_' + id) || 0) - 1; if (m > 0) c.put('gagal6_' + id, String(m), 21600); else c.remove('gagal6_' + id); c.remove('gagal_' + id); });
}
/** Kode atau NIS yang tidak terdaftar berbagi 100 laci. Cache Google cuma muat 1.000 catatan: kalau tiap kode asal dicatat sendiri, hitungan akun yang asli bisa terdorong keluar. */
function laci_(id) { let n = 0; for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 100; return '?' + n; }
function jatah_(kerja) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw galat_('Server lagi ramai. Coba lagi sebentar.', 'SIBUK');
  try { return kerja(); } finally { lock.releaseLock(); }
}
/** PIN baru dari admin langsung bisa dipakai, walau akunnya lagi terkunci gara-gara salah PIN. */
function bukaKunciPin_(id) { id = String(id).toUpperCase(); CacheService.getScriptCache().removeAll(['gagal_' + id, 'gagal6_' + id]); }

function rahasia_() {
  const r = prop_('RAHASIA');
  if (!r) throw galat_('Server belum disiapkan. Jalankan fungsi setup dulu.', 'SETUP');
  return r;
}
function hmac_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, rahasia_())); }
function sidik_(pin) { return hmac_('pin:' + pin).slice(0, 12); }
function tandaTangan_(o) { const p = Utilities.base64EncodeWebSafe(JSON.stringify(o)); return p + '.' + hmac_(p); }

/** Cek token, lalu ambil data pengguna terbaru dari Sheet. Ganti PIN atau nonaktif = otomatis keluar. */
function pengguna_(token) {
  const habis = function () { return galat_('Sesi habis. Silakan masuk lagi.', 'AUTH'); };
  const b = (typeof token === 'string' ? token : '').split('.');
  if (b.length !== 2 || hmac_(b[0]) !== b[1]) throw habis();
  const t = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(b[0])).getDataAsString());
  if (!t.x || t.x < Date.now()) throw habis();
  if (t.p === 'admin' || t.p === 'musyrif') {
    const m = baca_('Musyrif').filter(function (x) { return x.KODE === t.i && aktif_(x); })[0];
    if (!m || sidik_(m.PIN) !== t.v) throw habis();
    return { peran: m.PERAN === 'admin' ? 'admin' : 'musyrif', id: m.KODE, nama: m.NAMA };
  }
  const s = baca_('Santri').filter(function (x) { return x.NIS === t.i && aktif_(x); })[0];
  if (!s || sidik_(t.p === 'ortu' ? s.PIN_ORTU : s.PIN_SANTRI) !== t.v) throw habis();
  return { peran: t.p, id: s.NIS, nama: s.NAMA, wa: nomor_(s.WA_ORTU) };
}
function publikSaya_(u) { return { peran: u.peran, id: u.id, nama: u.nama }; }

/** Santri yang boleh dilihat pengguna ini. Semua fungsi lain lewat sini. */
function santriBoleh_(u) {
  return baca_('Santri').filter(function (s) {
    if (!s.NIS) return false;
    if (u.peran === 'admin') return true;
    if (!aktif_(s)) return false;
    if (u.peran === 'musyrif') return s.KODE_MUSYRIF === u.id;
    if (u.peran === 'ortu') return s.NIS === u.id || (u.wa.length > 8 && nomor_(s.WA_ORTU) === u.wa);
    return s.NIS === u.id;
  });
}
/** Santri aktif di halaqoh lain, buat diuji lewat Extra input. */
function santriLain_(u) { return baca_('Santri').filter(function (s) { return s.NIS && aktif_(s) && s.KODE_MUSYRIF !== u.id; }); }
function wajib_(u, daftar) { if (daftar.indexOf(u.peran) < 0) throw galat_('Akun ini tidak punya akses ke fitur itu.', 'AKSES'); }

/* ===================== AMBIL DATA ===================== */

/**
 * Ambil data sesuai hak akses. Hanya setoran yang berubah sejak "sejak" yang dikirim,
 * kecuali untuk santri yang belum dikenal HP ini (dikirim lengkap).
 */
function sync(token, sejak, dikenal) {
  const u = pengguna_(token), pengurus = u.peran === 'admin' || u.peran === 'musyrif';
  const sekarang = Date.now();
  sejak = Number(sejak) || 0;
  const kenal = peta_(); (Array.isArray(dikenal) ? dikenal : []).forEach(function (x) { kenal[x] = 1; });
  const santri = santriBoleh_(u), lain = u.peran === 'musyrif' ? santriLain_(u) : [], boleh = peta_(), guru = peta_();
  santri.forEach(function (s) { boleh[s.NIS] = 1; guru[s.KODE_MUSYRIF] = 1; });
  const berubah = function (tab) {
    return baca_(tab).filter(function (r) {
      const baru = Number(r.DIUBAH_MS || 0) >= sejak;                      // santri halaqoh lain: cuma ujian yang dicatat pengguna ini
      return r.ID && (boleh[r.NIS] ? !kenal[r.NIS] || baru : lain.length && r.KODE_PENGUJI === u.id && baru) && !(r.STATUS === 'dihapus' && !sejak);
    });
  };
  const atur = peta_(); baca_('Pengaturan').forEach(function (r) { atur[r.KUNCI] = r.NILAI; });
  return {
    versi: VERSI,
    waktu: sekarang - 60000,          // mundur 1 menit biar simpanan yang barengan tidak kelewat
    saya: publikSaya_(u),
    sekolah: atur.NAMA_SEKOLAH || 'SMPIT BISA Depok',
    url: atur.URL_APLIKASI || '',
    hitung: atur.HITUNG_MULAI || '',
    libur: baca_('Libur').map(function (r) { return { id: r.ID, mulai: r.MULAI, selesai: r.SELESAI || r.MULAI, ket: r.KETERANGAN }; }),   // tanpa ID: diketik langsung di Sheet
    tabel: baca_('Target').filter(function (r) { return r.SEMESTER; }).map(function (r) { return { n: Number(r.SEMESTER), dari: r.MULAI, ke: r.SELESAI, sampai: nomorAyat_(r.SAMPAI), teks: r.SAMPAI }; }),
    porsi: { min: angka_(atur.PORSI_MIN), maks: angka_(atur.PORSI_MAKS), tambah: angka_(atur.PORSI_TAMBAHAN) },
    santri: santri.map(function (s) { return keluarSantri_(s, pengurus); }),
    lain: lain.map(function (s) { return { id: s.NIS, nama: s.NAMA, kelas: s.KELAS, jk: s.JK === 'P' ? 'P' : 'L', musyrif: s.KODE_MUSYRIF }; }),
    musyrif: baca_('Musyrif').filter(function (m) { return m.KODE && (u.peran === 'admin' || (aktif_(m) && (pengurus || guru[m.KODE]))); }).map(function (m) {   // ortu dan santri cuma dapat nama musyrifnya sendiri
      const o = { id: m.KODE, nama: m.NAMA };
      if (u.peran === 'admin') { o.wa = m.NO_WA; o.peran = m.PERAN === 'admin' ? 'admin' : 'musyrif'; o.aktif = aktif_(m); }
      return o;
    }),
    setoran: berubah('Setoran').map(keluarSetoran_),
    absen: berubah('Absen').map(keluarAbsen_)
  };
}

function keluarSantri_(s, pengurus) {
  const o = { id: s.NIS, nama: s.NAMA, kelas: s.KELAS, jk: s.JK === 'P' ? 'P' : 'L', halaqoh: s.HALAQOH || 'Tahfizh', musyrif: s.KODE_MUSYRIF,
    juzAwal: daftarJuz_(s.JUZ_AWAL), hafal: { sampai: nomorAyat_(s.HAFAL_SAMPAI), teks: s.HAFAL_SAMPAI }, target: { hal: angka_(s.TARGET_HAL), sampai: nomorAyat_(s.TARGET_SAMPAI), teks: s.TARGET_SAMPAI, mulai: s.TARGET_MULAI, selesai: s.TARGET_SELESAI },
    aktif: aktif_(s), terdaftar: s.TERDAFTAR };
  if (pengurus) o.wa = s.WA_ORTU;
  return o;
}
function keluarSetoran_(r) {
  const o = { id: r.ID, tgl: r.TANGGAL, santri: r.NIS, musyrif: r.KODE_MUSYRIF, namaMusyrif: r.NAMA_MUSYRIF, keg: r.KEGIATAN,
    materi: r.MATERI === "Iqro'" ? 'iqro' : 'quran', nilai: [r.KELANCARAN, r.MAKHROJ, r.SIFAT_HURUF, r.TAJWID, r.MAD],
    hasil: r.HASIL, catatan: r.CATATAN, ubah: Number(r.DIUBAH_MS) || 0 };
  if (o.materi === 'iqro') { o.jilid = Number(r.IQRO_JILID); o.dari = Number(r.IQRO_HAL_DARI); o.sampai = Number(r.IQRO_HAL_SAMPAI); }
  else { o.dari = Number(r.NO_AYAT_DARI); o.sampai = Number(r.NO_AYAT_SAMPAI); }
  if (r.JUZ) o.juz = daftarJuz_(r.JUZ);
  if (r.KODE_PENGUJI) { o.penguji = r.KODE_PENGUJI; o.namaPenguji = r.DIUJI_OLEH; o.namaSantri = r.NAMA_SANTRI; }
  if (r.STATUS === 'dihapus') o.hapus = true;
  return o;
}
function keluarAbsen_(r) {
  const o = { id: r.ID, tgl: r.TANGGAL, santri: r.NIS, musyrif: r.KODE_MUSYRIF, namaMusyrif: r.NAMA_MUSYRIF, hadir: r.KEHADIRAN, alasan: r.ALASAN, catatan: r.CATATAN, ubah: Number(r.DIUBAH_MS) || 0 };
  if (r.STATUS === 'dihapus') o.hapus = true;
  return o;
}

/* ===================== SIMPAN SETORAN & ABSEN ===================== */

function simpanSetoran(token, daftar) { return simpanBaris_(token, daftar, 'Setoran', susunSetoran_); }
/** Absen: satu catatan per santri per hari. ID-nya dari NIS + tanggal, jadi input kedua memperbarui yang pertama. */
function simpanAbsen(token, daftar) { return simpanBaris_(token, daftar, 'Absen', susunAbsen_); }

/**
 * Simpan banyak catatan sekaligus (termasuk antrean offline).
 * ID dibuat di HP, jadi kiriman yang terulang memperbarui baris yang sama, bukan bikin baris dobel.
 */
function simpanBaris_(token, daftar, tab, susun) {
  const u = pengguna_(token); wajib_(u, ['admin', 'musyrif']);
  if (!Array.isArray(daftar) || !daftar.length) throw galat_('Tidak ada data yang dikirim.');
  if (daftar.length > 50) throw galat_('Maksimal 50 data sekali kirim.');
  const boleh = peta_(); santriBoleh_(u).forEach(function (s) { boleh[s.NIS] = s; });
  const uji = peta_(); if (tab === 'Setoran' && u.peran === 'musyrif') santriLain_(u).forEach(function (s) { uji[s.NIS] = s; });
  const guru = peta_(); baca_('Musyrif').forEach(function (m) { guru[m.KODE] = m; });
  return kunci_(function () {
    const lama = peta_(); baca_(tab, true).forEach(function (r) { lama[r.ID] = r; });
    const baru = [], hasil = [];
    daftar.forEach(function (d) {
      const id = teks_(d && d.id, 60);
      try {
        if (!/^[A-Za-z0-9.-]{8,60}$/.test(id)) throw galat_('ID data tidak valid.');
        const ada = lama[id], nis = ada ? ada.NIS : teks_(d.santri, 30), ujian = tab === 'Setoran' && UJIAN.indexOf(d.keg) >= 0, penguji = (ada && ada.KODE_PENGUJI) || '';
        if (penguji && penguji !== u.id && u.peran !== 'admin') throw galat_('Hasil ujian ini cuma bisa diubah pengujinya atau admin.', 'AKSES');
        // Di luar halaqohnya, musyrif cuma boleh mencatat ujian, dan dari catatan yang sudah ada cuma ujian yang dia uji sendiri.
        const s = boleh[nis] || ((ujian || d.hapus) && (!ada || penguji) ? uji[nis] : null);
        if (!s) throw galat_(ujian && !ada ? 'Santri ini sudah tidak aktif.' : 'Santri ini bukan di halaqoh akun ini.', 'AKSES');
        const ms = Date.now();
        let isi;
        if (d.hapus) {
          if (!ada) { hasil.push({ id: id, ok: true, ubah: ms }); return; }
          isi = { STATUS: 'dihapus', DIUBAH_MS: ms, WAKTU_SIMPAN: stempel_() };
        } else {
          isi = susun(d, s.NIS, id);
          isi.STATUS = 'aktif'; isi.DIUBAH_MS = ms; isi.WAKTU_SIMPAN = stempel_();
          if (!ada) {
            // Admin menginput atas nama musyrif santri tersebut, musyrif atas namanya sendiri. Ujian: musyrifnya tetap musyrif santri itu, pengujinya di kolom sendiri.
            const kode = u.peran === 'musyrif' && !ujian ? u.id : (s.KODE_MUSYRIF || u.id);
            isi.ID = id; isi.NIS = s.NIS; isi.NAMA_SANTRI = s.NAMA; isi.KELAS = s.KELAS;
            isi.KODE_MUSYRIF = kode; isi.NAMA_MUSYRIF = guru[kode] ? guru[kode].NAMA : u.nama;
          }
          if (!ujian && tab === 'Setoran') { isi.KODE_PENGUJI = ''; isi.DIUJI_OLEH = ''; }
          if (ujian && !penguji) {                                          // sudah tercatat: tidak diganti. Musyrif selalu dirinya sendiri, admin boleh memilih
            const k = u.peran === 'musyrif' ? u.id : teks_(d.penguji, 30) || s.KODE_MUSYRIF || u.id;
            if (!guru[k]) throw galat_('Pengujinya tidak ada di tab Musyrif.');
            isi.KODE_PENGUJI = k; isi.DIUJI_OLEH = guru[k].NAMA;
          }
        }
        if (ada && ada._baris) ubah_(tab, ada._baris, isi);
        else if (ada) Object.keys(isi).forEach(function (k) { ada[k] = isi[k]; });   // ID kembar dalam satu kiriman
        else { baru.push(isi); lama[id] = isi; }
        hasil.push({ id: id, ok: true, ubah: ms });
      } catch (err) {
        if (!err.kode) throw err;
        hasil.push({ id: id, ok: false, pesan: err.message });
      }
    });
    if (baru.length) tambah_(tab, baru);
    return { hasil: hasil };
  });
}

function susunSetoran_(d) {
  const tgl = tanggal_(d.tgl);
  if (!tgl) throw galat_('Tanggal setoran tidak valid.');
  if (tgl > hariIni_()) throw galat_('Tanggal setoran tidak boleh di masa depan.');
  if (KEGIATAN.indexOf(d.keg) < 0) throw galat_('Jenis kegiatan tidak dikenal.');
  if (HASIL.indexOf(d.hasil) < 0) throw galat_('Hasil harus Lanjut atau Ulangi.');
  const n = Array.isArray(d.nilai) ? d.nilai : [];
  for (let i = 0; i < 5; i++) if (NILAI.indexOf(n[i] || '') < 0) throw galat_('Nilai harus A, B, C, atau D.');
  if (!n[0]) throw galat_('Nilai kelancaran wajib diisi.');
  const o = { TANGGAL: tgl, KEGIATAN: d.keg, KELANCARAN: n[0], MAKHROJ: n[1] || '', SIFAT_HURUF: n[2] || '', TAJWID: n[3] || '', MAD: n[4] || '',
    HASIL: d.hasil, CATATAN: teks_(d.catatan, 500), SURAT_DARI: '', AYAT_DARI: '', SURAT_SAMPAI: '', AYAT_SAMPAI: '', JUMLAH_AYAT: '',
    IQRO_JILID: '', IQRO_HAL_DARI: '', IQRO_HAL_SAMPAI: '', NO_AYAT_DARI: '', NO_AYAT_SAMPAI: '', JUZ: '' };
  let a = Number(d.dari), b = Number(d.sampai);
  const tasmi = /^Tasmi' (\d) juz$/.exec(d.keg), badal = d.keg === BADAL;
  if (tasmi || badal) {                                                 // tasmi' sekali duduk: yang dicatat nomor juznya
    const j = daftarJuz_(d.juz);
    if (badal ? j.length < 1 || j.length > 5 : j.length !== Number(tasmi[1])) throw galat_('Pilih ' + (badal ? '1 sampai 5' : tasmi[1]) + ' juz buat ' + d.keg + '.');
    o.MATERI = "Qur'an"; o.JUZ = j.join(', ');
    if (j[j.length - 1] - j[0] !== j.length - 1) return o;               // juznya tidak berurutan, misalnya 26, 1, 2
    a = JUZ[j[0] - 1]; b = j[j.length - 1] === 30 ? 6236 : JUZ[j[j.length - 1]] - 1;
  }
  const iqro = d.materi === 'iqro', ayat = iqro ? 0 : jumlahAyat_(a, b);
  if (Math.floor(a) !== a || Math.floor(b) !== b || a < 1 || b < 1 || (iqro ? b < a : !ayat)) throw galat_('Rentang bacaan belum benar.');
  if (iqro) {
    const j = Number(d.jilid);
    if ([1, 2, 3, 4, 5, 6].indexOf(j) < 0 || b > 60) throw galat_("Jilid atau halaman Iqro' belum benar.");
    o.MATERI = "Iqro'"; o.IQRO_JILID = j; o.IQRO_HAL_DARI = a; o.IQRO_HAL_SAMPAI = b;
  } else {
    const x = ayatKe_(a), y = ayatKe_(b);
    o.MATERI = "Qur'an"; o.SURAT_DARI = x[0]; o.AYAT_DARI = x[1]; o.SURAT_SAMPAI = y[0]; o.AYAT_SAMPAI = y[1];
    o.JUMLAH_AYAT = ayat; o.NO_AYAT_DARI = a; o.NO_AYAT_SAMPAI = b;
  }
  return o;
}
function susunAbsen_(d, nis, id) {
  const tgl = tanggal_(d.tgl), catatan = teks_(d.catatan, 200);
  if (!tgl) throw galat_('Tanggal absen tidak valid.');
  if (tgl > hariIni_()) throw galat_('Tanggal absen tidak boleh di masa depan.');
  if (id !== 'absen-' + nis + '-' + tgl.replace(/-/g, '')) throw galat_('ID absen tidak cocok.');
  if (!Object.prototype.hasOwnProperty.call(ABSEN, d.hadir) || ABSEN[d.hadir].indexOf(d.alasan) < 0) throw galat_('Pilihan absen tidak dikenal.');
  if (d.alasan === 'Lainnya' && !catatan) throw galat_('Tulis alasannya dulu.');
  return { TANGGAL: tgl, KEHADIRAN: d.hadir, ALASAN: d.alasan, CATATAN: catatan };
}
/** Urutan hafalan sekolah: juz 30, 29, 28, 27 (mulai Az-Zariyat 1), 26, lalu 1 sampai 25. [ayat pertama, ayat terakhir] tiap bagian. */
const URUTAN = [[5673, 6236], [5242, 5672], [5105, 5241], [4676, 5104], [4511, 4675], [1, 4510]];
/** Jumlah ayat dari a sampai b. b lebih kecil dari a berarti lewat batas juz menurut urutan sekolah: An-Naba' 1 sampai Al-Mumtahanah 13 = juz 30, 29, lalu awal juz 28. Rentangnya salah: 0. */
function jumlahAyat_(a, b) {
  if (!(a >= 1 && b >= 1 && a <= 6236 && b <= 6236)) return 0;
  if (a <= b) return b - a + 1;
  const di = function (n) { for (let i = 0; i < 6; i++) if (n >= URUTAN[i][0] && n <= URUTAN[i][1]) return i; }, x = di(a), y = di(b);
  if (y <= x) return 0;
  let n = URUTAN[x][1] - a + 1 + b - URUTAN[y][0] + 1;
  for (let i = x + 1; i < y; i++) n += URUTAN[i][1] - URUTAN[i][0] + 1;
  return n;
}
/** Nomor ayat urut mushaf (1-6236) jadi [nama surat, nomor ayat]. */
function ayatKe_(n) { for (let i = 0; i < 114; i++) { if (n <= SURAT[i][1]) return [SURAT[i][0], n]; n -= SURAT[i][1]; } return ['', '']; }
/** Kebalikannya: "Al-Mursalat 50" atau "Juz 29" (akhir juznya) jadi nomor ayat urut. Tidak terbaca: 0. */
function nomorAyat_(teks) {
  const t = String(teks || '').trim(), j = /^juz\s*(\d{1,2})$/i.exec(t), m = /^(.*?)[\s:]+(\d{1,3})$/.exec(t);
  if (j) return Number(j[1]) === 26 ? 4675 : Number(j[1]) >= 1 && Number(j[1]) <= 30 ? (Number(j[1]) === 30 ? 6236 : JUZ[Number(j[1])] - 1) : 0;   // juz 26 berhenti di Qaf 45: Az-Zariyat 1-30 dihafal bareng juz 27
  if (!m) return 0;
  const cari = ejaan_(m[1]), n = Number(m[2]);
  for (let i = 0, awal = 0; i < 114; awal += SURAT[i][1], i++) if (ejaan_(SURAT[i][0]) === cari) return n >= 1 && n <= SURAT[i][1] ? awal + n : 0;
  return 0;
}
/** Beda ejaan dianggap sama: Al-Ghosyiyah, Al-Gasyiyah, As-Shaff, An-Naas. */
function ejaan_(x) {
  let t = x.toLowerCase().replace(/[^a-z]/g, '');
  [['dz', 'z'], ['gh', 'g'], ['dh', 'd'], ['sh', 's'], ['th', 't'], ['kh', 'k'], ['ts', 's'], ['o', 'a'], ['ee', 'i']].forEach(function (g) { t = t.split(g[0]).join(g[1]); });
  return t.replace(/(.)\1+/g, '$1').split('iya').join('ia');
}

/* ===================== TARGET, SANTRI, MUSYRIF ===================== */

function simpanTarget(token, nis, t) {
  const u = pengguna_(token); wajib_(u, ['admin', 'musyrif']);
  return kunci_(function () {
    const s = santriBoleh_(u).filter(function (x) { return x.NIS === String(nis); })[0];
    if (!s) throw galat_('Santri ini bukan di halaqoh akun ini.', 'AKSES');
    ubah_('Santri', s._baris, kolomTarget_(t || {}));
    return {};
  });
}
function kolomTarget_(t) {
  const o = { TARGET_HAL: '', TARGET_SAMPAI: '', TARGET_MULAI: '', TARGET_SELESAI: '' };
  if (Number(t.hal) || t.sampai) { const i = isiTarget_(t); o.TARGET_HAL = i.HALAMAN; o.TARGET_SAMPAI = i.SAMPAI; o.TARGET_MULAI = i.MULAI; o.TARGET_SELESAI = i.SELESAI; }
  if (t.juzAwal) o.JUZ_AWAL = daftarJuz_(t.juzAwal).join(',');
  return o;
}
/** Target boleh diisi jumlah halaman, atau sampai surat dan ayat mana. Salah satu saja, yang lain dihitung aplikasi. */
function isiTarget_(t) {
  const sampai = Number(t.sampai) || 0, hal = Math.round((Number(t.hal) || 0) * 2) / 2, mulai = tanggal_(t.mulai), selesai = tanggal_(t.selesai);
  if (sampai ? sampai !== Math.floor(sampai) || sampai < 1 || sampai > 6236 : !(hal > 0 && hal <= 604)) throw galat_(sampai ? 'Surat dan ayat targetnya belum benar.' : 'Target halaman harus antara 0,5 dan 604.');
  if (!mulai || !selesai) throw galat_('Isi tanggal mulai dan selesai targetnya dulu.');
  if (selesai < mulai) throw galat_('Tanggal selesai target harus setelah tanggal mulai.');
  if (Date.parse(selesai) - Date.parse(mulai) > 400 * 864e5) throw galat_('Masa targetnya kepanjangan, maksimal setahun. Cek lagi tahunnya.');
  return { MULAI: mulai, SELESAI: selesai, HALAMAN: sampai ? '' : hal, SAMPAI: sampai ? ayatKe_(sampai).join(' ') : '' };
}
/** Satu baris tabel target sekolah: semester 1-6, dari bulan apa sampai bulan apa, dan sampai ayat mana. sampai 0: murojaah saja. */
function simpanTabel(token, d) {
  const u = pengguna_(token); wajib_(u, ['admin']); d = d || {};
  const n = Number(d.n), a = Number(d.dari), z = Number(d.ke), sampai = Number(d.sampai) || 0, awal = n % 2 ? 7 : 1, bulat = function (x) { return Math.floor(x) === x; };
  if (!(bulat(n) && n >= 1 && n <= 6)) throw galat_('Semesternya tidak dikenal.');
  if (!(bulat(a) && bulat(z) && a >= awal && z <= awal + 5 && a <= z)) throw galat_('Bulannya harus urut, antara ' + BULAN[awal - 1] + ' dan ' + BULAN[awal + 4] + '.');
  if (!bulat(sampai) || sampai < 0 || sampai > 6236) throw galat_('Surat dan ayat targetnya belum benar.');
  return kunci_(function () {
    const isi = { KELAS: ['VII', 'VIII', 'IX'][Math.floor((n - 1) / 2)], MULAI: BULAN[a - 1], SELESAI: BULAN[z - 1], SAMPAI: sampai ? ayatKe_(sampai).join(' ') : 'Murojaah' };
    const ada = baca_('Target').filter(function (r) { return Number(r.SEMESTER) === n; })[0];
    if (ada) ubah_('Target', ada._baris, isi); else { isi.SEMESTER = n; tambah_('Target', [isi]); }
    return {};
  });
}
/** Porsi setoran sehari dalam baris, dan tambahannya buat yang telat. */
function simpanPorsi(token, d) {
  const u = pengguna_(token); wajib_(u, ['admin']); d = d || {};
  const a = Number(d.min), z = Number(d.maks), t = Number(d.tambah), sah = function (x, b) { return Math.floor(x) === x && x >= b && x <= 60; };
  if (!sah(a, 1) || !sah(z, 1) || !sah(t, 0) || a > z) throw galat_('Porsinya diisi angka 1 sampai 60 baris, dan yang kiri tidak boleh lebih besar dari yang kanan.');
  return kunci_(function () { simpanAtur_('PORSI_MIN', a); simpanAtur_('PORSI_MAKS', z); simpanAtur_('PORSI_TAMBAHAN', t); return {}; });
}
/** Hafalan sebelum pakai aplikasi, boleh banyak santri sekaligus. sampai: nomor ayat terakhirnya dalam urutan sekolah, 0 belum ada hafalan, -1 belum diisi. */
function simpanHafalan(token, daftar) {
  const u = pengguna_(token); wajib_(u, ['admin', 'musyrif']);
  if (!Array.isArray(daftar) || !daftar.length) throw galat_('Tidak ada data yang dikirim.');
  if (daftar.length > 100) throw galat_('Maksimal 100 santri sekali kirim.');
  return kunci_(function () {
    const boleh = peta_(); santriBoleh_(u).forEach(function (s) { boleh[s.NIS] = s; });
    ubahBanyak_('Santri', daftar.map(function (d) {
      const s = boleh[teks_(d && d.id, 30)]; if (!s) throw galat_('Ada santri yang bukan di halaqoh akun ini.', 'AKSES');
      return [s._baris, kolomHafal_(d.sampai, d.juzAwal)];
    }));
    return { jumlah: daftar.length };
  });
}
function kolomHafal_(sampai, juz) {
  const n = Number(sampai), o = {};
  if (sampai === null || sampai === '' || Math.floor(n) !== n || n < -1 || n > 6236) throw galat_('Surat dan ayat hafalan awalnya belum benar.');
  o.HAFAL_SAMPAI = n < 0 ? '' : n ? ayatKe_(n).join(' ') : 'Belum ada';
  if (Array.isArray(juz)) o.JUZ_AWAL = daftarJuz_(juz).join(',');
  return o;
}

function simpanSantri(token, d, baru) {
  const u = pengguna_(token); wajib_(u, ['admin']); d = d || {};
  return kunci_(function () {
    const nis = teks_(d.id, 30).toUpperCase(), nama = teks_(d.nama, 100);
    if (!/^[A-Z0-9.-]{3,30}$/.test(nis)) throw galat_('NIS minimal 3 karakter, isinya angka atau huruf.');
    if (!nama) throw galat_('Nama santri wajib diisi.');
    const guru = teks_(d.musyrif, 30);
    if (guru && !baca_('Musyrif').some(function (m) { return m.KODE === guru; })) throw galat_('Musyrif tidak ditemukan.');
    const wa = nomor_(d.wa);
    if (d.wa && (wa.length < 10 || wa.length > 15)) throw galat_('Nomor WA orang tua belum benar.');
    const isi = { NAMA: nama, KELAS: teks_(d.kelas, 10), JK: d.jk === 'P' ? 'P' : 'L', HALAQOH: d.halaqoh === 'Tahsin' ? 'Tahsin' : 'Tahfizh',
      KODE_MUSYRIF: guru, WA_ORTU: wa, AKTIF: d.aktif === false ? 'TIDAK' : 'YA' };
    if (d.juzAwal !== undefined) isi.JUZ_AWAL = daftarJuz_(d.juzAwal).join(',');                                    // tidak dikirim: tidak diubah, jadi yang baru diisi musyrifnya tidak ketimpa
    if (d.hafal !== undefined) { const h = kolomHafal_(d.hafal); isi.HAFAL_SAMPAI = h.HAFAL_SAMPAI; }              // aplikasi versi lama belum mengirim ini
    const ada = baca_('Santri').filter(function (s) { return s.NIS.toUpperCase() === nis; })[0];
    if (baru && ada) throw galat_('NIS ' + nis + ' sudah dipakai ' + ada.NAMA + '.');
    if (!baru && !ada) throw galat_('Santri tidak ditemukan.');
    if (ada) ubah_('Santri', ada._baris, isi);
    else {
      if (baca_('Musyrif').some(function (m) { return m.KODE.toUpperCase() === nis; })) throw galat_('NIS ini sama dengan kode musyrif.');
      isi.NIS = nis; isi.TERDAFTAR = hariIni_(); isi.PIN_SANTRI = pinBaru_();
      do { isi.PIN_ORTU = pinBaru_(); } while (isi.PIN_ORTU === isi.PIN_SANTRI);
      tambah_('Santri', [isi]);
    }
    return { id: nis };
  });
}

function simpanMusyrif(token, d, baru) {
  const u = pengguna_(token); wajib_(u, ['admin']); d = d || {};
  return kunci_(function () {
    const nama = teks_(d.nama, 100), semua = baca_('Musyrif');
    if (!nama) throw galat_('Nama musyrif wajib diisi.');
    const wa = nomor_(d.wa);
    if (d.wa && (wa.length < 10 || wa.length > 15)) throw galat_('Nomor WA musyrif belum benar.');
    const isi = { NAMA: nama, NO_WA: wa, PERAN: d.peran === 'admin' ? 'admin' : 'musyrif', AKTIF: d.aktif === false ? 'TIDAK' : 'YA' };
    if (baru) {
      let n = 1, kode;
      const pakai = peta_(); semua.forEach(function (m) { pakai[m.KODE.toUpperCase()] = 1; });
      const awal = isi.PERAN === 'admin' ? 'A' : 'M';
      do { kode = awal + ('0' + n++).slice(-2); } while (pakai[kode]);
      isi.KODE = kode; isi.PIN = pinBaru_();
      tambah_('Musyrif', [isi]);
      return { id: kode };
    }
    const ada = semua.filter(function (m) { return m.KODE === String(d.id); })[0];
    if (!ada) throw galat_('Musyrif tidak ditemukan.');
    if (ada.KODE === u.id && (isi.AKTIF !== 'YA' || isi.PERAN !== 'admin')) throw galat_('Akun admin yang lagi dipakai tidak bisa dinonaktifkan atau diturunkan.');
    ubah_('Musyrif', ada._baris, isi);
    return { id: ada.KODE };
  });
}

/* ===================== LIBUR SEKOLAH ===================== */

/** Libur selain Sabtu-Minggu. ID dibuat di HP, jadi kiriman yang terulang tidak bikin baris dobel. */
function simpanLibur(token, d) {
  const u = pengguna_(token); wajib_(u, ['admin']); d = d || {};
  const id = teks_(d.id, 60), ket = teks_(d.ket, 60), mulai = tanggal_(d.mulai), selesai = tanggal_(d.selesai || d.mulai);
  if (!/^[A-Za-z0-9.-]{8,60}$/.test(id)) throw galat_('ID libur tidak valid.');
  if (!ket) throw galat_('Tulis dulu ini libur apa.');
  if (!mulai || !selesai) throw galat_('Isi tanggal liburnya dulu.');
  if (selesai < mulai) throw galat_('Tanggal selesai tidak boleh sebelum tanggal mulai.');
  if (Date.parse(selesai) - Date.parse(mulai) > 200 * 864e5) throw galat_('Liburnya kepanjangan, maksimal 200 hari. Cek lagi tahunnya.');
  return kunci_(function () {
    const isi = { MULAI: mulai, SELESAI: selesai, KETERANGAN: ket }, ada = baca_('Libur').filter(function (r) { return r.ID === id; })[0];
    if (ada) ubah_('Libur', ada._baris, isi); else { isi.ID = id; tambah_('Libur', [isi]); }
    return { id: id };
  });
}
function hapusLibur(token, id) {
  const u = pengguna_(token); wajib_(u, ['admin']); id = teks_(id, 60);
  return kunci_(function () {
    const ada = id && baca_('Libur').filter(function (r) { return r.ID === id; })[0];
    if (ada) { tab_('Libur').deleteRow(ada._baris); CACHE_TAB = {}; }           // sudah tidak ada: anggap beres
    return {};
  });
}
/** Sejak kapan hari sekolah yang kosong dihitung sebagai belum diisi. */
function simpanHitung(token, tgl) {
  const u = pengguna_(token); wajib_(u, ['admin']); const t = tanggal_(tgl);
  if (!t) throw galat_('Tanggalnya belum benar.');
  return kunci_(function () { simpanAtur_('HITUNG_MULAI', t); return {}; });
}
function simpanAtur_(kunci, nilai) {
  const r = baca_('Pengaturan').filter(function (x) { return x.KUNCI === kunci; })[0];
  if (r) ubah_('Pengaturan', r._baris, { NILAI: nilai }); else tambah_('Pengaturan', [{ KUNCI: kunci, NILAI: nilai, KETERANGAN: PENGATURAN_AWAL.filter(function (x) { return x[0] === kunci; })[0][2] }]);
}

/** Lihat PIN. Khusus admin, tidak pernah ikut disimpan offline di HP. */
function akses(token, jenis, id) {
  const u = pengguna_(token); wajib_(u, ['admin']);
  return akses_(jenis, id);
}

/** Buat PIN untuk semua akun yang belum punya. PIN yang sudah ada tidak berubah. */
function buatPin(token) {
  const u = pengguna_(token); wajib_(u, ['admin']);
  return kunci_(function () {
    const n = baca_('Santri').filter(function (s) { return s.NIS && (!s.PIN_SANTRI || !s.PIN_ORTU); }).length;
    lengkapiPin();
    return { dibuat: n };
  });
}

function resetPin(token, jenis, id) {
  const u = pengguna_(token); wajib_(u, ['admin']);
  return kunci_(function () {
    if (jenis === 'musyrif') {
      const m = baca_('Musyrif').filter(function (x) { return x.KODE === String(id); })[0];
      if (!m) throw galat_('Musyrif tidak ditemukan.');
      ubah_('Musyrif', m._baris, { PIN: pinBaru_() }); bukaKunciPin_(m.KODE);
    } else {
      const s = baca_('Santri').filter(function (x) { return x.NIS === String(id); })[0];
      if (!s) throw galat_('Santri tidak ditemukan.');
      const a = pinBaru_(); let b; do { b = pinBaru_(); } while (a === b);
      ubah_('Santri', s._baris, { PIN_SANTRI: a, PIN_ORTU: b }); bukaKunciPin_(s.NIS);
    }
    CACHE_TAB = {};
    return akses_(jenis, id);
  });
}
function akses_(jenis, id) {
  if (jenis === 'musyrif') {
    const m = baca_('Musyrif').filter(function (x) { return x.KODE === String(id); })[0];
    if (!m) throw galat_('Musyrif tidak ditemukan.');
    return { pin: m.PIN };
  }
  const s = baca_('Santri').filter(function (x) { return x.NIS === String(id); })[0];
  if (!s) throw galat_('Santri tidak ditemukan.');
  return { pinSantri: s.PIN_SANTRI, pinOrtu: s.PIN_ORTU };
}

/* ===================== BACA-TULIS SHEET ===================== */

let CACHE_TAB = {};
let SS_ = null;
let PROP_ = null;
/** Isi Script Properties, dititipkan di cache 6 jam. Google cuma memberi akun gmail jatah 50.000 baca sehari, dan kalau habis semua akun berhenti sampai besoknya. */
function prop_(k) {
  if (!PROP_) {
    const c = CacheService.getScriptCache(), t = c.get('prop');
    if (t) PROP_ = JSON.parse(t);
    else { PROP_ = PropertiesService.getScriptProperties().getProperties(); if (PROP_.RAHASIA) c.put('prop', JSON.stringify(PROP_), 21600); }
  }
  return PROP_[k] || '';
}
function aturProp_(k, v) { PropertiesService.getScriptProperties().setProperty(k, v); PROP_ = null; CacheService.getScriptCache().remove('prop'); }
function ss_() {
  if (SS_) return SS_;
  const id = prop_('SHEET_ID');
  SS_ = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  return SS_;
}
function tab_(nama) { const sh = ss_().getSheetByName(nama); if (!sh) throw galat_('Tab ' + nama + ' tidak ada. Jalankan setup dulu.', 'SETUP'); return sh; }

/** Baca satu tab jadi daftar objek. Kolom dicari dari judulnya, jadi urutan kolom boleh digeser. */
function baca_(nama, segar) {
  if (!segar && CACHE_TAB[nama]) return CACHE_TAB[nama];
  const sh = tab_(nama), n = sh.getLastRow(), w = sh.getLastColumn(), out = [];
  if (n > 1) {
    const v = sh.getRange(1, 1, n, w).getValues(), h = v[0].map(function (x) { return String(x).trim(); });
    for (let i = 1; i < n; i++) {
      const o = { _baris: i + 1 }; let isi = false;
      for (let j = 0; j < w; j++) { if (!h[j]) continue; o[h[j]] = sel_(v[i][j]); if (o[h[j]]) isi = true; }
      HEAD[nama].forEach(function (k) { if (o[k] === undefined) o[k] = ''; });
      if (isi) out.push(o);
    }
  }
  CACHE_TAB[nama] = out;
  return out;
}
function sel_(x) {
  if (x instanceof Date) return Utilities.formatDate(x, TZ, 'yyyy-MM-dd');
  if (x === true) return 'YA'; if (x === false) return 'TIDAK';
  return String(x === null || x === undefined ? '' : x).trim().replace(/^'(?=[=+\-@])/, '');
}
function judul_(sh) { return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); }); }
function tulis_(x) { const s = String(x === null || x === undefined ? '' : x); return /^[=+\-@]/.test(s) ? "'" + s : s; }   // cegah teks dibaca sebagai rumus

function tambah_(nama, daftar) {
  const sh = tab_(nama), h = judul_(sh), awal = sh.getLastRow() + 1;
  if (awal + daftar.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), daftar.length + 200);
  sh.getRange(awal, 1, daftar.length, h.length).setNumberFormat('@')
    .setValues(daftar.map(function (o) { return h.map(function (k) { return tulis_(o[k]); }); }));
  CACHE_TAB = {};
}
function ubah_(nama, baris, isi) {
  const sh = tab_(nama), h = judul_(sh), r = sh.getRange(baris, 1, 1, h.length), v = r.getValues()[0];
  r.setNumberFormat('@').setValues([h.map(function (k, i) { return tulis_(Object.prototype.hasOwnProperty.call(isi, k) ? isi[k] : sel_(v[i])); })]);
  CACHE_TAB = {};
}
/** Ubah kolom yang sama di banyak baris sekaligus, supaya 30 santri tidak jadi 30 kali bolak-balik ke Sheet. daftar: [[baris, isi], ...] */
function ubahBanyak_(nama, daftar) {
  const sh = tab_(nama), h = judul_(sh), kolom = {}, baris = daftar.map(function (x) { return x[0]; }), a = Math.min.apply(null, baris), n = Math.max.apply(null, baris) - a + 1;
  daftar.forEach(function (x) { Object.keys(x[1]).forEach(function (k) { kolom[k] = 1; }); });
  Object.keys(kolom).forEach(function (k) {
    const r = sh.getRange(a, h.indexOf(k) + 1, n, 1), v = r.getValues().map(function (x) { return [tulis_(sel_(x[0]))]; });
    daftar.forEach(function (x) { if (Object.prototype.hasOwnProperty.call(x[1], k)) v[x[0] - a][0] = tulis_(x[1][k]); });
    r.setNumberFormat('@').setValues(v);
  });
  CACHE_TAB = {};
}
function kunci_(kerja) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw galat_('Server lagi ramai. Coba lagi sebentar.', 'SIBUK');
  try { CACHE_TAB = {}; const r = kerja(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }
}

/* ===================== PEMBANTU KECIL ===================== */

/** Objek kosong tanpa kunci bawaan, jadi NIS atau ID bertuliskan "constructor" tidak dianggap ada. */
function peta_() { return Object.create(null); }
function aktif_(o) { return !/^(TIDAK|NO|FALSE|0)$/i.test(o.AKTIF || ''); }
function teks_(x, maks) { return String(x === null || x === undefined || typeof x === 'object' ? '' : x).replace(/[\u0000-\u0009\u000B-\u001F]/g, ' ').trim().slice(0, maks); }
function angka_(x) { return Number(String(x === null || x === undefined ? '' : x).replace(',', '.')) || 0; }      // di Sheet orang biasa menulis 1,5
function nomor_(x) { let n = String(x || '').replace(/\D/g, ''); if (n.indexOf('0') === 0) n = '62' + n.slice(1); else if (n.indexOf('8') === 0) n = '62' + n; return n; }
function pinBaru_() {
  // Ambil acak dari UUID (bukan Math.random) dan tidak pernah berawalan 0.
  const angka = parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16);
  return String(100000 + angka % 900000);
}
function hariIni_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function stempel_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function tanggal_(x) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(x || ''));
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && +m[1] > 2000 ? m[0] : '';
}
function daftarJuz_(x) {
  const pakai = {};
  return (Array.isArray(x) ? x : String(x || '').split(/[^0-9]+/)).map(Number)
    .filter(function (n) { if (!(n >= 1 && n <= 30) || pakai[n] || Math.floor(n) !== n) return false; pakai[n] = 1; return true; })
    .sort(function (a, b) { return a - b; });
}

export const jalankan = (isi) => { const r = doPost({ postData: { contents: isi } }).getContent(); if (siap && !/"fn":"(sync|login|akses)"/.test(isi)) simpanDemo(); return r; };
let siap = false;
if (!lama) { setup(); isiDemo((fn, ...args) => { const r = JSON.parse(jalankan(JSON.stringify({ fn, args }))); if (!r.ok) throw new Error(fn + ': ' + r.pesan); return r; }, GAS); simpanDemo(); }
siap = true;
