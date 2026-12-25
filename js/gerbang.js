// Gerbang: ikon aplikasi yang hidup di layar masuk. Gapura naik, mushaf terbuka, lambang sekolah muncul.
// Waktu tombol Masuk dipencet, halamannya membalik selama menunggu server, lalu gapuranya membuka ke dalam aplikasi.
import { $ } from './util.js';

const KOTAK = 'viewBox="60 60 904 790" aria-hidden="true"';
const GAPURA = 'M132 850V385C132 330 165 298 210 295C212 240 250 195 310 188C400 178 470 140 512 82C554 140 624 178 714 188C774 195 812 240 814 295C859 298 892 330 892 385V850Z';
const LAMBANG = 'M510.600 229C516 243 559 252 559.500 285C559.500 292 558.700 297 558 302H460C459 297 458.800 291 459 285C460 252 505 243 510.600 229ZM364.500 317H466V416H365C376 398 381 383 381 367C381 350 376 334 364.500 317ZM556 316H612A49.800 49.800 0 0 1 612 415.600H556ZM490.500 397V367A20.100 20.100 0 0 1 530.700 367V397ZM366 435.700H466V505L510.600 472L556 505V435.700H606A57 57 0 0 1 606 549.700H364C375 530 380 512 380 493C380 473 377 455 366 435.700Z';
const LEMBAR = 'M512 668C560 612 660 584 720 582C729 582 735 586 739 593L776 660C680 656 572 680 512 742Z', TEBAL = 'M512 668C560 612 660 584 720 582C729 582 735 586 739 593L786 676C791 686 786 691 776 692C670 696 576 722 512 770Z';
const KUBAH = 'M232 850V532H238C228 520 230 500 246 490C256 484 262 478 264 462C266 478 272 484 282 490C298 500 300 520 290 532H301V850ZM174 850V600H178C171 590 174 574 186 567C194 562 198 556 199 545C200 556 204 562 212 567C224 574 227 590 220 600H224V850Z';
const cermin = 'transform="matrix(-1 0 0 1 1024 0)"';

const isi = `<div class="g-langit"></div><div class="g-panggung">
  ${[1, 2, 3, 4].map((n) => `<svg class="g-gapura g-${n}" ${KOTAK}><path d="${GAPURA}"/></svg>`).join('')}
  <svg class="g-kubah" ${KOTAK}><path d="${KUBAH}"/><path d="${KUBAH}" ${cermin}/></svg><i class="g-sinar"></i>
  <svg class="g-rehal" ${KOTAK}><defs>
    <linearGradient id="g-a" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#0b49b4"/><stop offset="1" stop-color="#02266b"/></linearGradient><linearGradient id="g-b" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#5fb0fb"/><stop offset="1" stop-color="#0a5ad0"/></linearGradient></defs>
    ${['', cermin].map((c) => `<g ${c}><path fill="#0058cd" d="M242 822C244 806 268 794 372 763L468 784L262 836C248 839 241 832 242 822Z"/><path fill="#022b73" d="M242 822C241 833 249 839 262 836L540 766L590 784L272 850C254 853 243 842 242 822Z"/></g>`).join('')}
    <path fill="url(#g-a)" d="M243 618C235 618 229 622 224 629L168 704C160 716 166 728 180 732C300 764 400 770 486 806C502 812 522 812 538 806C624 770 724 764 844 732C858 728 864 716 856 704L800 629C795 622 789 618 781 618C660 626 560 650 512 708C464 650 364 626 243 618Z"/><path fill="url(#g-b)" d="M286 604C278 604 272 607 267 614L200 697C194 706 199 713 210 714C340 722 430 744 512 778C594 744 684 722 814 714C825 713 830 706 824 697L757 614C752 607 746 604 738 604C640 610 552 636 512 690C472 636 384 610 286 604Z"/></svg>
  <svg class="g-mushaf" ${KOTAK}><defs><linearGradient id="g-c" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#a9cdfa"/><stop offset=".5" stop-color="#e3effe"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="g-d" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#dbe9fd"/><stop offset=".35" stop-color="#fff"/></linearGradient></defs>
    ${['', cermin].map((c) => `<g ${c}><path fill="url(#g-c)" d="${TEBAL}"/><path fill="url(#g-d)" d="${LEMBAR}"/></g>`).join('')}</svg>
  ${[1, 2].map((n) => `<svg class="g-balik g-b${n}" ${KOTAK}><path fill="url(#g-d)" d="${LEMBAR}"/></svg>`).join('')}
  <svg class="g-lambang" ${KOTAK}><path d="${LAMBANG}"/></svg>
  ${[...'12345'].map((n) => `<i class="g-debu" style="--i:${n}"></i>`).join('')}</div><i class="g-cahaya"></i><p class="g-kata" role="status"></p>`;

const tenang = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const jeda = (ms) => new Promise((ok) => setTimeout(ok, ms));
let sibuk = false;
/** Lagi menunggu server atau gapuranya lagi membuka: layar di bawahnya jangan digambar ulang dulu. */
export const gerbangSibuk = () => sibuk;
export function pasangGerbang() { if ($('#gerbang')) return; const g = document.createElement('div'); g.id = 'gerbang'; g.className = 'gerbang'; g.innerHTML = isi; document.body.prepend(g); }
export function lepasGerbang() { const g = $('#gerbang'); if (g && !sibuk) g.remove(); }

/** Jalankan `kerja` (login) sambil halamannya membalik, lalu `gambar` layar berikutnya di balik gapura yang membuka. Kalau login gagal, form-nya kembali. */
export async function lewatGerbang(kerja, gambar) {
  pasangGerbang(); const g = $('#gerbang'), m = $('.masuk'), kata = $('.g-kata', g); sibuk = true;
  g.classList.add('tunggu'); if (m) { m.inert = true; m.classList.add('turun'); }
  const angkat = setTimeout(() => g.classList.add('depan'), 460), lama = setTimeout(() => { kata.textContent = 'Menyiapkan data…'; }, 1500), lamaSekali = setTimeout(() => { kata.textContent = 'Internetnya agak lambat, tunggu sebentar ya…'; }, 9000);
  const beres = () => [angkat, lama, lamaSekali].forEach(clearTimeout);
  try { await Promise.all([kerja(), jeda(tenang() ? 0 : 1250)]); }
  catch (e) { beres(); sibuk = false; kata.textContent = ''; g.classList.remove('tunggu', 'depan'); if (m) { m.inert = false; m.classList.remove('turun'); } throw e; }
  beres(); kata.textContent = ''; g.classList.add('depan');
  if (!tenang()) { g.classList.add('buka'); await jeda(820); }
  sibuk = false; g.id = 'gerbang-lama';                                     // id dilepas dulu, supaya tidak ikut dibuang waktu layar berikutnya digambar
  try { await gambar(); } finally { g.classList.add('pudar'); setTimeout(() => g.remove(), 520); }
}
