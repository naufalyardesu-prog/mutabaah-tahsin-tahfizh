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
