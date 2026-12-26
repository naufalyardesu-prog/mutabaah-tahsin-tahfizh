// Hitung tiap ayat berapa baris di mushaf Madinah, dari tata letak di data/mushaf.json, lalu simpan ke data/meta.json.
// Isinya seperseratus baris (85 = 0,85 baris). Jumlah tiap halaman pas dengan banyaknya baris ayat di halaman itu, judul surat dan basmalah tidak ikut.
// Jalankan ulang cuma kalau data/mushaf.json berubah:  node tools/hitung-baris.mjs
import fs from 'fs';
const dir = new URL('..', import.meta.url).pathname, meta = JSON.parse(fs.readFileSync(dir + 'data/meta.json', 'utf8')), tata = JSON.parse(fs.readFileSync(dir + 'data/mushaf.json', 'utf8')), baris = Array(6236).fill(0);
for (let h = 0; h < 604; h++) {
  const akhir = h < 603 ? meta.hal[h + 1] - 1 : 6236, isi = new Map(); let id = meta.hal[h], n = 0;
  tata[h][1].split('\n').forEach((b) => {
    if (b === 'B' || /^S\d+$/.test(b)) return; n++;
    const ruas = b.split('|').map((x) => [...x.replace(/ /g, '')].length), jumlah = ruas.reduce((a, x) => a + x, 0);
    ruas.forEach((x, k) => { if (k) id++; if (x) isi.set(id, (isi.get(id) || 0) + x / jumlah * 100); });
  });
  if (Math.max(...isi.keys()) !== akhir) throw new Error(`halaman ${h + 1} tidak pas`);
  const d = [...isi].map(([i, v]) => [i, Math.floor(v), v % 1]); let sisa = n * 100 - d.reduce((a, x) => a + x[1], 0);      // pembulatannya dibagi supaya jumlahnya tetap pas
  d.sort((a, b) => b[2] - a[2]).forEach((x) => { baris[x[0] - 1] = x[1] + (sisa-- > 0 ? 1 : 0); });
}
meta.baris = baris; fs.writeFileSync(dir + 'data/meta.json', JSON.stringify(meta));
console.log('baris', baris.reduce((a, x) => a + x, 0) / 100, 'paling kecil', Math.min(...baris) / 100, 'ukuran', fs.statSync(dir + 'data/meta.json').size);
