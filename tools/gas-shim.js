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
