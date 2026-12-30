// Jenis catatan. Setoran biasa dicatat musyrif halaqohnya lewat Input data. Tasmi' juz'i dan badalnya lewat menu Extra input: pengujinya diacak, jadi boleh dicatat musyrif mana pun buat santri mana pun.
export const BADAL = "Badal tasmi' juz'i";
export const PILIH_KEG = ['Ziyadah', 'Murojaah', 'Tahsin', 'Ujian'];
export const PILIH_UJI = ["Tasmi' 1 juz", "Tasmi' 3 juz", "Tasmi' 5 juz", BADAL];
export const KEG = { Ziyadah: 'Ziyadah', Murojaah: 'Murojaah', Tahsin: 'Tahsin', "Tasmi' 1 juz": "Tasmi' 1 juz", "Tasmi' 3 juz": "Tasmi' 3 juz", "Tasmi' 5 juz": "Tasmi' 5 juz", [BADAL]: BADAL, "Tasmi'": "Tasmi'", Ujian: 'Ujian kenaikan juz' };   // "Tasmi'" saja: catatan versi lama
/** Dicatat per juz, bukan per ayat: [paling sedikit, paling banyak] juz. Selain itu null. */
export const batasJuz = (keg) => { const n = +(/^Tasmi' (\d) juz$/.exec(keg) || [])[1]; return n ? [n, n] : keg === 'Ujian' ? [1, 1] : keg === BADAL ? [1, 5] : null; };
/** "1 juz", "3 juz", atau "1 sampai 5 juz". */
export const teksBatas = ([a, z]) => `${a === z ? a : `${a} sampai ${z}`} juz`;
export const lewatExtra = (keg) => PILIH_UJI.includes(keg);
/** Yang ada pengujinya: hasilnya lulus atau belum, dan nama pengujinya ikut ditulis. Di Sheet hasilnya tetap Lanjut atau Ulangi. */
export const diuji = (x) => x.keg === 'Ujian' || lewatExtra(x.keg);
export const labelHasil = (x) => (!diuji(x) ? x.hasil : x.hasil === 'Lanjut' ? 'Lulus' : 'Belum lulus');
/** Nama pengujinya. Catatan dari server sebelum versi 9 belum punya kolomnya: yang mencatat itulah yang menguji. */
export const namaPenguji = (x) => (diuji(x) ? x.namaPenguji || x.namaMusyrif || '' : '');
