/* Data contoh untuk mode demo. Semua nama rekaan. Dijalankan lewat fungsi-fungsi asli di Code.gs. */
function isiDemo(api, GAS) {
  const hari = (n) => GAS.Utilities.formatDate(new Date(Date.now() + n * 864e5), 'Asia/Jakarta', 'yyyy-MM-dd');
  let b = 20261224; const acak = () => { b = (b * 1103515245 + 12345) & 0x7fffffff; return b / 0x7fffffff; }, pilih = (a) => a[Math.floor(acak() * a.length)];
  const pakai = (tab, kolom, kode, isi) => { const t = GAS.db.tab[tab].v, h = t[0]; t.forEach((r, i) => { if (i && String(r[h.indexOf(kolom)]) === kode) Object.keys(isi).forEach((k) => { r[h.indexOf(k)] = isi[k]; }); }); };
  pakai('Musyrif', 'KODE', 'A01', { NAMA: 'Ustadz Koordinator', PIN: '111111' });
  const A = api('login', 'A01', '111111').token;
  [['Ustadz Fulan', '222222'], ['Ustadzah Fulanah', '333333']].forEach((m, i) => { api('simpanMusyrif', A, { nama: m[0] }, true); pakai('Musyrif', 'KODE', 'M0' + (i + 1), { PIN: m[1] }); });
  const santri = [['1001', 'Contoh Ahmad', '7A', 'L', 'Tahfizh', 'M01', [30], 0.95, 24], ['1002', 'Contoh Bilal', '7A', 'L', 'Tahfizh', 'M01', [], 0.6, 20], ['1003', 'Contoh Hamzah', '8A', 'L', 'Tahfizh', 'M01', [29, 30], 0.9, 30],
    ['1004', 'Contoh Umar', '8B', 'L', 'Tahsin', 'M01', [], 0.8, 0], ['1005', 'Contoh Zaid', '9A', 'L', 'Tahfizh', 'M01', [28, 29, 30], 0.35, 24], ['1006', 'Contoh Salman', '7B', 'L', 'Tahsin', 'M01', [], 0.7, 0],
    ['2001', 'Contoh Aisyah', '7A', 'P', 'Tahfizh', 'M02', [30], 0.95, 24], ['2002', 'Contoh Hafshah', '8A', 'P', 'Tahfizh', 'M02', [30], 0.75, 20], ['2003', 'Contoh Maryam', '8B', 'P', 'Tahsin', 'M02', [], 0.85, 0], ['2004', 'Contoh Zainab', '9B', 'P', 'Tahfizh', 'M02', [29, 30], 0.8, 28]];
  const JUZ = { 28: 5105, 29: 5242, 27: 4706, 30: 5673 }, AKHIR = { 27: 5104, 28: 5241, 29: 5672, 30: 6236 }, kirim = [], absen = [];
  const ALASAN = [['Hadir tidak setor', 'Belum siap', ''], ['Tidak hadir', 'Sakit', ''], ['Hadir tidak setor', 'Persiapan', 'Lomba cerdas cermat'], ['Tidak hadir', 'Izin', ''], ['Hadir tidak setor', 'Ujian', ''], ['Hadir tidak setor', 'Belum siap', ''], ['Tidak hadir', 'Alpha', ''], ['Tidak hadir', 'Lainnya', 'Acara keluarga']];
  const pekanan = (d) => [0, 6].includes(new Date(hari(d) + 'T00:00:00Z').getUTCDay());
  const nilai = (mutu) => Array.from({ length: 5 }, (_, i) => { const x = acak() * (i === 4 ? 0.8 : 1); return x < mutu * 0.55 ? 'A' : x < mutu * 1.05 ? 'B' : x < 0.97 ? 'C' : 'D'; });
  const bagus = ['Alhamdulillah lancar, pertahankan', 'Bacaannya makin tenang', 'Ghunnah sudah lebih jelas'], perbaiki = ["Panjang mad thabi'i masih kurang", 'Makhraj ض perlu dilatih', 'Perlu murojaah sebelum lanjut'];
  santri.forEach((s, k) => {
    const [id, nama, kelas, jk, halaqoh, musyrif, juzAwal, rajin, hal] = s;
    api('simpanSantri', A, { id, nama, kelas, jk, halaqoh, musyrif, juzAwal, wa: '' }, true);
    pakai('Santri', 'NIS', id, { PIN_SANTRI: '444444', PIN_ORTU: '555555', TERDAFTAR: hari(-70) });
    let juz = juzAwal.length ? Math.min(...juzAwal) - 1 : 30, ayat = JUZ[juz], jilid = 3 + k % 3, lembar = 4;
    for (let d = -62; d <= 0; d++) {
      if (pekanan(d)) continue;
      if (acak() > rajin * 0.78 || (d === 0 && k % 2) || (id === '1005' && d > -11)) {
        const s = id === '1005' && d > -11 ? ALASAN[1] : pilih(ALASAN); if (d !== 0 || k === 1 || k === 3) absen.push({ id: 'absen-' + id + '-' + hari(d).replace(/-/g, ''), tgl: hari(d), santri: id, hadir: s[0], alasan: s[1], catatan: s[2] });
        continue;
      }
      const n = nilai(rajin), lanjut = n[0] < 'C' || acak() < 0.3, x = { id: 'demo-' + id + '-' + (d + 100), tgl: hari(d), santri: id, nilai: n, hasil: lanjut ? 'Lanjut' : 'Ulangi', catatan: acak() < 0.35 ? pilih(lanjut ? bagus : perbaiki) : '' };
      if (halaqoh === 'Tahsin') { Object.assign(x, { keg: 'Tahsin', materi: 'iqro', jilid, dari: lembar, sampai: lembar + 1 }); if (lanjut) { lembar += 2; if (lembar > 30) { lembar = 1; jilid = Math.min(6, jilid + 1); } } }
      else if (acak() < 0.3 && juzAwal.length) { const a = JUZ[30] + Math.floor(acak() * 400); Object.assign(x, { keg: 'Murojaah', materi: 'quran', dari: a, sampai: a + 20 }); }
      else { const pj = juz === 30 ? 14 : juz === 29 ? 9 : 6, z = Math.min(AKHIR[juz], ayat + pj - 1 + Math.floor(acak() * 5)); Object.assign(x, { keg: 'Ziyadah', materi: 'quran', dari: ayat, sampai: z }); if (lanjut) { ayat = z + 1; if (ayat > AKHIR[juz]) { juz--; ayat = JUZ[juz]; } } }
      kirim.push(x);
    }
  });
  kirim.push({ id: 'demo-tasmi-1003', tgl: hari(-9), santri: '1003', keg: "Tasmi' 1 juz", juz: [30], materi: 'quran', nilai: ['A', 'B', 'A', 'B', 'A'], hasil: 'Lanjut', catatan: '' });
  // Target kelas dalam surat/ayat, dan dua anak yang punya target khusus dalam halaman
  [['7', 5672], ['8', 5241], ['9', 5104]].forEach(([kelas, sampai]) => api('simpanTargetKelas', A, { id: 'demo-target-' + kelas, kelas, sampai, mulai: hari(-63), selesai: hari(56) }));
  api('simpanTarget', A, '1002', { hal: 3, mulai: hari(-14), selesai: hari(14) }); api('simpanTarget', A, '1005', { hal: 2, mulai: hari(-10), selesai: hari(18) });
  // Libur contoh, dan beberapa tanggal yang sengaja dikosongkan supaya angka merahnya kelihatan
  const kerja = []; for (let d = -1; kerja.length < 12; d--) if (!pekanan(d)) kerja.push(d);
  api('simpanHitung', A, hari(kerja[9])); api('simpanLibur', A, { id: 'demo-libur-lewat', mulai: hari(kerja[5]), selesai: hari(kerja[5]), ket: 'Tanggal merah' }); api('simpanLibur', A, { id: 'demo-libur-nanti', mulai: hari(20), selesai: hari(33), ket: 'Libur semester' });
  const lubang = new Set([['1002', 1], ['1002', 2], ['1004', 1], ['1006', 0], ['2002', 1], ['2003', 3]].map(([s, i]) => s + '|' + hari(kerja[i]))), bolong = (x) => !lubang.has(x.santri + '|' + x.tgl) && x.tgl !== hari(kerja[5]);
  [['simpanSetoran', kirim.filter(bolong)], ['simpanAbsen', absen.filter(bolong)]].forEach(([fn, d]) => { for (let i = 0; i < d.length; i += 50) api(fn, A, d.slice(i, i + 50)).hasil.forEach((h) => { if (!h.ok) throw new Error(h.id + ' ' + h.pesan); }); });
}
