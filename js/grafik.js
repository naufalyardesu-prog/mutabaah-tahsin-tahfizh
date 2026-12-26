// Grafik SVG kecil tanpa pustaka. Tiap grafik punya keterangan saat disentuh dan tabel angkanya.
import { esc, tgl, angka, hariIni, geser, selisih, bukanSekolah } from './util.js';
import { mestinyaPada } from './target.js';

const simpan = new Map(); let nomor = 0;
const pengamat = new ResizeObserver((d) => d.forEach((e) => gambarSatu(e.target)));
const pasang = (jenis, data, label) => { const id = 'g' + ++nomor; simpan.set(id, { jenis, data }); return `<div class="grafik" data-g="${id}" style="min-height:${jenis === 'garis' ? 190 : 130}px" role="img" aria-label="${esc(label)}"></div>`; };
export function gambarGrafik(akar) { pengamat.disconnect(); const ada = new Set(); akar.querySelectorAll('[data-g]').forEach((el) => { ada.add(el.dataset.g); pengamat.observe(el); }); simpan.forEach((_, k) => { if (!ada.has(k)) simpan.delete(k); }); }
function gambarSatu(el) { const g = simpan.get(el.dataset.g); if (!g || el.clientWidth < 40 || el.dataset.w === String(el.clientWidth)) return; el.dataset.w = el.clientWidth; ({ garis, batang })[g.jenis](el, g.data); }
const langkah = (m) => { const k = 10 ** Math.floor(Math.log10(m / 3 || 1)); return [1, 2, 5, 10].map((x) => x * k).find((x) => m / x <= 4) || 1; };
const tabel = (kepala, baris) => `<details class="tabel"><summary>Lihat angkanya</summary><div class="gulir"><table><thead><tr>${kepala.map((k) => `<th>${k}</th>`).join('')}</tr></thead><tbody>${baris.map((b) => `<tr>${b.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

/** Ziyadah kumulatif. Ada target: sepanjang masa target plus garis target. Tanpa target: 90 hari terakhir. */
export function grafikHafalan(p) {
  const t = p.target, kini = hariIni(), a = t ? t.mulai : geser(kini, -90), z = t ? t.selesai : kini;
  const akhir = kini < z ? kini : z, awal = t ? t.awal : 0, tambah = t ? t.tambah : p.tambah, titik = [{ tgl: a, n: awal }]; let n = awal;
  Object.keys(tambah).sort().forEach((k) => { if (k < a || k > akhir) return; n += tambah[k]; if (k === a) titik[0].n = n; else titik.push({ tgl: k, n }); });
  if (titik.at(-1).tgl < akhir) titik.push({ tgl: akhir, n });
  if (akhir < a) return '<p class="kosong">Masa target belum mulai.</p>';
  const d = { titik, a, z, target: t ? t.hal : 0, t };
  return pasang('garis', d, `${t && t.sampai ? 'Hafalan' : 'Ziyadah'} ${angka(n)} halaman${t ? ` dari target ${angka(t.hal)}` : ' dalam 90 hari'}`)
    + tabel(['Tanggal', 'Total (hal)'].concat(t ? ['Target (hal)'] : []), titik.slice().reverse().map((x) => [tgl(x.tgl, 'sedang'), angka(x.n)].concat(t ? [angka(mestinyaPada(t, x.tgl))] : [])));
}
function garis(el, { titik, a, z, target, t }) {
  const W = el.clientWidth, H = 190, L = 30, R = 14, T = 20, B = 24, lama = selisih(a, z) || 1;
  const puncak = Math.max(target, titik.at(-1).n, 1), st = langkah(puncak), maks = Math.ceil(puncak / st) * st;
  const x = (d) => L + selisih(a, d) / lama * (W - L - R), y = (v) => H - B - v / maks * (H - B - T);
  const kisi = []; for (let v = 0; v <= maks + 1e-9; v += st) kisi.push(v);
  // Hafalan bertambah hanya di hari setoran, jadi garisnya berundak.
  const jalur = titik.map((p, i) => (i ? `H${x(p.tgl).toFixed(1)}V${y(p.n).toFixed(1)}` : `M${x(p.tgl).toFixed(1)} ${y(p.n).toFixed(1)}`)).join('');
  // Garis target datar di hari libur: titiknya cukup di tiap pergantian hari sekolah dan libur.
  let acuan = '', tadi = null; if (t) for (let i = 0; i <= lama; i++) { const h = geser(a, i), libur = bukanSekolah(h); if (i && i < lama && libur === tadi && libur === bukanSekolah(geser(h, 1))) continue; tadi = libur; acuan += `${acuan ? 'L' : 'M'}${x(h).toFixed(1)} ${y(mestinyaPada(t, h)).toFixed(1)}`; }
  const u = titik.at(-1), kiriU = x(u.tgl) > W - 90;
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${kisi.map((v) => `<line class="kisi" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="sumbu" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${angka(v)}</text>`).join('')}
    <text class="sumbu" x="${L}" y="${H - 6}">${tgl(a)}</text><text class="sumbu" x="${W - R}" y="${H - 6}" text-anchor="end">${tgl(z)}</text>
    ${target ? `<path class="acuan" d="${acuan}"/><text class="label" x="${W - R}" y="${y(target) - 7}" text-anchor="end">Target ${angka(target)}</text>` : ''}
    <path class="luas" d="${jalur}V${y(0)}H${x(a)}Z"/><path class="data" d="${jalur}"/>
    <circle class="ujung" cx="${x(u.tgl)}" cy="${y(u.n)}" r="5"/><text class="label tebal" x="${x(u.tgl) + (kiriU ? -9 : 9)}" y="${y(u.n) + (kiriU ? -9 : 4)}" text-anchor="${kiriU ? 'end' : 'start'}">${angka(u.n)} hal</text>
    <line class="jarum" y1="${T}" y2="${H - B}" hidden/></svg><div class="tip" hidden></div>`;
  const jarum = el.querySelector('.jarum'), tip = el.querySelector('.tip');
  const gerak = (e) => {
    const px = Math.min(W - R, Math.max(L, e.clientX - el.getBoundingClientRect().left)), d = geser(a, Math.round((px - L) / (W - L - R) * lama));
    const kena = titik.filter((p) => p.tgl <= d).at(-1) || titik[0], depan = d > u.tgl;
    jarum.removeAttribute('hidden'); jarum.setAttribute('x1', px); jarum.setAttribute('x2', px); tip.hidden = false;
    tip.innerHTML = `<b>${tgl(d, 'sedang')}</b>${depan ? '' : `<span>Hafalan ${angka(kena.n)} hal</span>`}${target ? `<span>Target ${angka(mestinyaPada(t, d))} hal</span>` : ''}`;
    tip.style.left = Math.min(W - tip.offsetWidth - 4, Math.max(4, px - tip.offsetWidth / 2)) + 'px';
  };
  el.onpointermove = el.onpointerdown = gerak; el.onpointerleave = () => { jarum.setAttribute('hidden', ''); tip.hidden = true; };
}

export function grafikPekan(d) {
  const nama = (w, i) => (i === 7 ? '7 hari ini' : tgl(w.a));
  return pasang('batang', d, `Jumlah setoran 8 pekan terakhir, pekan ini ${d[7].n}`) + tabel(['Pekan', 'Setoran'], d.map((w, i) => [`${tgl(w.a)} – ${tgl(w.b)}${i === 7 ? ' (terakhir)' : ''}`, w.n]).reverse());
}
function batang(el, d) {
  const W = el.clientWidth, H = 130, T = 20, B = 24, maks = Math.max(...d.map((x) => x.n), 1), slot = W / d.length, w = Math.min(24, slot - 8), y = (v) => H - B - v / maks * (H - B - T);
  const puncak = d.findIndex((x) => x.n === maks);
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><line class="kisi" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>${d.map((x, i) => {
    const cx = slot * (i + .5), h = H - B - y(x.n), r = Math.min(4, h);
    return `<g data-i="${i}"><rect class="sentuh" x="${slot * i}" y="0" width="${slot}" height="${H}"/>${x.n ? `<path class="batang${i === 7 ? ' kini' : ''}" d="M${cx - w / 2} ${H - B}V${y(x.n) + r}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${H - B}Z"/>` : ''}${(i === 7 || i === puncak) ? `<text class="label tebal" x="${cx}" y="${y(x.n) - 6}" text-anchor="middle">${x.n}</text>` : ''}</g>`;
  }).join('')}<text class="sumbu" x="2" y="${H - 6}">${tgl(d[0].a)}</text><text class="sumbu" x="${W - 2}" y="${H - 6}" text-anchor="end">Pekan ini</text></svg><div class="tip" hidden></div>`;
  const tip = el.querySelector('.tip');
  el.onpointermove = el.onpointerdown = (e) => { const g = e.target.closest('[data-i]'); if (!g) return; const i = +g.dataset.i, x = d[i]; tip.hidden = false; tip.innerHTML = `<b>${tgl(x.a)} – ${tgl(x.b)}</b><span>${x.n} setoran</span>`; tip.style.left = Math.min(W - tip.offsetWidth - 4, Math.max(4, slot * (i + .5) - tip.offsetWidth / 2)) + 'px'; };
  el.onpointerleave = () => { tip.hidden = true; };
}
