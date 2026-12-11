/* ============================================================================
 * CALIB_ENGINE.JS — Kalibrasi & validasi model proses terhadap data BPS Magelang.
 *
 * Pendekatan: kalibrasi LANGSUNG parameter proses (bukan regresi hibrida).
 * Satu parameter dikalibrasi dan satu dipatok:
 *   1) RUE  — Radiation Use Efficiency, 1,50–2,20 g/MJ (PUSTAKA buncis).
 *   2) Geser tanam — DIPATOK +3 hari (kalender tanam lokal); tidak ikut
 *      menyesuaikan diri per lipatan agar LOO tidak rapuh.
 * Objektif: RMSE minimum antara potensi hasil simulasi dan produktivitas BPS.
 *
 * Pembagian tahun (split 6 kalibrasi / 3 validasi):
 *   - Kalibrasi   : 2011, 2015, 2016, 2017, 2019, 2021 (6 tahun, in-sample)
 *   - Validasi    : 2014, 2018, 2022 (3 tahun out-of-sample, tidak dipakai menfit)
 *   - Outlier     : 2020 (pandemi) & 2023 (anomali data)
 * 2020 dikeluarkan karena tahun pandemi dengan error terbesar; 2023
 * dikeluarkan karena lonjakan data yang tidak wajar. Keduanya dilaporkan
 * terpisah dan diuji dalam panel sensitivitas skema. 2011 dipakai sebagai
 * tahun perluasan pada kalibrasi karena 8 tahun normal (2014–2019, 2021–2022)
 * menyisakan 5 tahun setelah 2014/2018/2022 dipakai sebagai validasi; 2012
 * dan 2013 tidak dipakai. Kriteria split: tahun normal dengan data BPS dan
 * cuaca lengkap, tahun validasi tidak dipakai menfit, dan validasi mencakup
 * hasil normal tertinggi (2022) sebagai uji ekstrapolasi. Uji sensitivitas
 * skema dilaporkan agar ketergantungan hasil pada komposisi tahun terlihat.
 * LOO-CV (leave-one-year-out) dihitung sebagai bukti daya duga out-of-sample.
 * ========================================================================== */
"use strict";

/* [PUSTAKA] BPS Kab. Magelang, diunduh dari API BPS:
 * "1_buncis_tahunan_magelang_2011_2024_FINAL.csv" (2011–2024).
 * Produktivitas = produksi (kuintal) / luas panen (ha) / 10.
 * 2023 = 103.886 kuintal / 881 ha = 11,792 t/ha (outlier data).
 * 2020 = 57.797 kuintal / 1.121 ha = 5,156 t/ha (tahun pandemi; anomali).
 * 2011–2013 dipakai sebagai uji perluasan, bukan tahun kalibrasi utama. */
const BPS_MAGELANG = [
  { Tahun: 2011, Produksi_ton: 6245.2,  Luas_panen_ha: 1010, Produktivitas_BPS: 6.183 },
  { Tahun: 2012, Produksi_ton: 7686.8,  Luas_panen_ha: 1246, Produktivitas_BPS: 6.169 },
  { Tahun: 2013, Produksi_ton: 6551.7,  Luas_panen_ha: 972,  Produktivitas_BPS: 6.740 },
  { Tahun: 2014, Produksi_ton: 5808.1,  Luas_panen_ha: 1010, Produktivitas_BPS: 5.751 },
  { Tahun: 2015, Produksi_ton: 5615.7,  Luas_panen_ha: 892,  Produktivitas_BPS: 6.296 },
  { Tahun: 2016, Produksi_ton: 6813.7,  Luas_panen_ha: 1112, Produktivitas_BPS: 6.127 },
  { Tahun: 2017, Produksi_ton: 4980.4,  Luas_panen_ha: 936,  Produktivitas_BPS: 5.321 },
  { Tahun: 2018, Produksi_ton: 5237.4,  Luas_panen_ha: 901,  Produktivitas_BPS: 5.813 },
  { Tahun: 2019, Produksi_ton: 5651.1,  Luas_panen_ha: 894,  Produktivitas_BPS: 6.321 },
  { Tahun: 2020, Produksi_ton: 5779.7,  Luas_panen_ha: 1121, Produktivitas_BPS: 5.156 },
  { Tahun: 2021, Produksi_ton: 4796.3,  Luas_panen_ha: 892,  Produktivitas_BPS: 5.377 },
  { Tahun: 2022, Produksi_ton: 6413.46, Luas_panen_ha: 943,  Produktivitas_BPS: 6.801 },
  { Tahun: 2023, Produksi_ton: 10388.6, Luas_panen_ha: 881,  Produktivitas_BPS: 11.792 },
  { Tahun: 2024, Produksi_ton: 6400.4,  Luas_panen_ha: 914,  Produktivitas_BPS: 7.003 }
];
const BPS_MAP = {};
for (const b of BPS_MAGELANG) BPS_MAP[b.Tahun] = b;

const TAHUN_KALIBRASI = [2011, 2015, 2016, 2017, 2019, 2021];
const TAHUN_VALIDASI = [2014, 2018, 2022];
const TAHUN_OUTLIER = [2020, 2023];
const TANAM_KALIBRASI = "03-01"; // 1 Maret, acuan musim tanam utama

/* Batas parameter yang dikalibrasi. RUE mengikuti PUSTAKA; geser tanam
 * dipatok +3 hari (kalender tanam lokal) agar tidak ikut menyesuaikan diri
 * pada tiap lipatan — sumber varians yang membuat LOO rapuh. */
const CALIB_BOUNDS = {
  rue: { min: 1.50, max: 2.20, step: 0.01, label: "RUE", unit: "g/MJ" },
  offsetTanam: { min: 3, max: 3, step: 1, label: "Geser tanam (tetap)", unit: "hari" }
};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const round = (x, d) => { const p = Math.pow(10, d); return Math.round(x * p) / p; };

/* ---------- metrik akurasi (MSE/RMSE/MAE/MBE/NRMSE/galat/d/R²/NSE) ---------- */
function metrikAkurasi(obs, pred) {
  const pairs = [];
  for (let i = 0; i < obs.length; i++) {
    if (isFinite(obs[i]) && isFinite(pred[i])) pairs.push([obs[i], pred[i]]);
  }
  const n = pairs.length;
  if (!n) return { n: 0, MSE: NaN, RMSE: NaN, MAE: NaN, MBE: NaN, NRMSE_pct: NaN,
                   Galat_pct: NaN, d_Willmott: NaN, R2: NaN, NSE: NaN, korelasi: NaN };
  const mo = pairs.reduce((a, p) => a + p[0], 0) / n;
  const mp = pairs.reduce((a, p) => a + p[1], 0) / n;
  let ssres = 0, sstot = 0, sae = 0, sbe = 0, sgal = 0, sden = 0, sp2 = 0, so2 = 0, spo = 0;
  for (const [o, p] of pairs) {
    const e = p - o, ae = Math.abs(e);
    ssres += e * e; sstot += Math.pow(o - mo, 2);
    sae += ae; sbe += e; sgal += ae / o * 100;
    sden += Math.pow(Math.abs(p - mo) + Math.abs(o - mo), 2);
    sp2 += Math.pow(p - mp, 2); so2 += Math.pow(o - mo, 2); spo += (p - mp) * (o - mo);
  }
  const mse = ssres / n;
  return {
    n,
    MSE: mse,
    RMSE: Math.sqrt(mse),
    MAE: sae / n,
    MBE: sbe / n,
    NRMSE_pct: Math.sqrt(mse) / mo * 100,
    Galat_pct: sgal / n,
    d_Willmott: sden > 0 ? 1 - ssres / sden : 1,
    R2: sstot > 0 ? 1 - ssres / sstot : NaN,
    NSE: sstot > 0 ? 1 - ssres / sstot : NaN,
    korelasi: (sp2 > 0 && so2 > 0) ? spo / Math.sqrt(sp2 * so2) : NaN
  };
}

/* ---------- utilitas tanggal & pra-pemrosesan cuaca ---------- */
function tanggalTanam(year, offsetHari, tanamMMDD) {
  const [mm, dd] = (tanamMMDD || TANAM_KALIBRASI).split("-").map(Number);
  const tg = new Date(Date.UTC(year, mm - 1, dd));
  tg.setUTCDate(tg.getUTCDate() + (offsetHari || 0));
  return tg;
}

function siapkanPrep(years) {
  const out = {};
  for (const y of years) {
    const rows = historyRows(y);
    if (rows && rows.length) out[y] = preprocessWeather(rows);
  }
  return out;
}

/* ---------- satu tahun: simulasi potensi dengan parameter terpilih ---------- */
function simulasiTahun(prep, year, params, offsetHari, tanamMMDD) {
  const tg = tanggalTanam(year, offsetHari, tanamMMDD);
  const res = simulasiBuncis(prep, params, tg, 0, 1);
  if (!res) return null;
  const ak = res.harian[res.harian.length - 1];
  return {
    Model_potensi: ak.ProdPolong_tonSegar_ha,
    Umur_panen_HST: ak.HST,
    Total_ETc_mm: res.harian.reduce((a, h) => a + h.ETc, 0),
    Rerata_WDF: res.harian.reduce((a, h) => a + h.WDF, 0) / res.harian.length
  };
}

function hitungPrediksi(prepMap, years, params, offsetHari, tanamMMDD) {
  const out = {};
  for (const y of years) {
    if (!prepMap[y]) { out[y] = NaN; continue; }
    const r = simulasiTahun(prepMap[y], y, params, offsetHari, tanamMMDD);
    out[y] = r ? r.Model_potensi : NaN;
  }
  return out;
}

function hitungDetail(prepMap, years, params, offsetHari, tanamMMDD) {
  const out = {};
  for (const y of years) {
    out[y] = prepMap[y] ? simulasiTahun(prepMap[y], y, params, offsetHari, tanamMMDD) : null;
  }
  return out;
}

/* ---------- pencarian grid dua parameter (RUE × geser tanam) ---------- */
function rentangGrid(bounds, step) {
  const out = [];
  const st = step || 1;
  for (let v = bounds.min; v <= bounds.max + 1e-9; v += st) out.push(round(v, 4));
  return out;
}

/* Lookup: simpan hasil semua tahun untuk tiap kombinasi RUE × geser tanam.
 * Dibangun sekali, lalu dipakai untuk kalibrasi penuh DAN seluruh lipatan LOO. */
function bangunLookup(prepMap, years, baseParams, tanam, rueGrid, offGrid) {
  const rows = [];
  for (const rue of rueGrid) {
    const P = Object.assign({}, baseParams, { rue });
    for (const off of offGrid) {
      const pred = {};
      for (const y of years) {
        const r = prepMap[y] ? simulasiTahun(prepMap[y], y, P, off, tanam) : null;
        pred[y] = r ? r.Model_potensi : NaN;
      }
      rows.push({ rue, offsetTanam: off, pred });
    }
  }
  return { rueGrid, offGrid, rows };
}

function cariTerbaik(lookup, tahunFit) {
  const obs = tahunFit.map(y => BPS_MAP[y] ? BPS_MAP[y].Produktivitas_BPS : NaN);
  let best = null;
  for (const r of lookup.rows) {
    const m = metrikAkurasi(obs, tahunFit.map(y => r.pred[y]));
    if (!isFinite(m.RMSE)) continue;
    if (!best || m.RMSE < best.metrik.RMSE) {
      best = { rue: r.rue, offsetTanam: r.offsetTanam, metrik: m, pred: r.pred };
    }
  }
  return best;
}

/* ---------- OLS kecil (untuk uji varian koreksi statistik) ---------- */
function olsFit(X, y) {
  const n = X.length, p = X[0].length + 1;
  const Z = X.map(r => [1].concat(r));
  const A = Array.from({ length: p }, () => Array(p).fill(0));
  const b = Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      b[j] += Z[i][j] * y[i];
      for (let k = 0; k < p; k++) A[j][k] += Z[i][j] * Z[i][k];
    }
  }
  const M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < p; c++) {
    let q = c;
    for (let r = c + 1; r < p; r++) if (Math.abs(M[r][c]) > Math.abs(M[q][c])) q = r;
    const tmp = M[c]; M[c] = M[q]; M[q] = tmp;
    const piv = M[c][c] || 1e-12;
    for (let r = 0; r < p; r++) {
      if (r === c) continue;
      const f = M[r][c] / piv;
      for (let k = c; k <= p; k++) M[r][k] -= f * M[c][k];
    }
  }
  const beta = M.map((r, i) => r[p] / (r[i] || 1e-12));
  return { beta, predict: x => beta[0] + x.reduce((a, v, i) => a + beta[i + 1] * v, 0) };
}

/* Hujan musim tanam (Maret–Agustus) untuk uji kovariat. */
function hujanMusim(prep) {
  if (!prep || !prep.hari) return NaN;
  let s = 0;
  for (const h of prep.hari) {
    const m = h.tgl.getUTCMonth();
    if (m >= 2 && m <= 7) s += h.ch;
  }
  return s;
}

/* Kalibrasi dua tahap: grid kasar seluruh rentang, lalu penghalusan lokal.
 * Mengembalikan parameter terbaik + lookup halus (dipakai ulang oleh LOO). */
function kalibrasiParameter(prepMap, years, baseParams, opts) {
  const o = opts || {};
  const tanam = o.tanam || TANAM_KALIBRASI;
  const b = o.bounds || CALIB_BOUNDS;
  const semuaTahun = BPS_MAGELANG.map(x => x.Tahun);
  const coarseOnly = !!o.coarseOnly;

  const coarse = bangunLookup(prepMap, semuaTahun, baseParams, tanam,
    rentangGrid({ min: b.rue.min, max: b.rue.max }, 0.05),
    rentangGrid({ min: b.offsetTanam.min, max: b.offsetTanam.max }, 3));
  const c = cariTerbaik(coarse, years);
  if (!c) {
    return { rue: baseParams.rue, offsetTanam: 0, metrik: metrikAkurasi(years.map(y => BPS_MAP[y].Produktivitas_BPS), years.map(() => NaN)), lookup: coarse };
  }
  if (coarseOnly) return Object.assign({}, c, { lookup: coarse });

  const fine = bangunLookup(prepMap, semuaTahun, baseParams, tanam,
    rentangGrid({ min: Math.max(b.rue.min, c.rue - 0.10), max: Math.min(b.rue.max, c.rue + 0.10) }, 0.01),
    rentangGrid({ min: Math.max(b.offsetTanam.min, c.offsetTanam - 6), max: Math.min(b.offsetTanam.max, c.offsetTanam + 6) }, 1));
  const f = cariTerbaik(fine, years) || c;
  return Object.assign({}, f, { lookup: fine });
}

/* ---------- LOO-CV: latih ulang tanpa satu tahun, uji tahun tersebut ----------
 * Memakai lookup halus yang sama, jadi seluruh lipatan dihitung tanpa simulasi
 * tambahan. Parameter tiap lipatan dipilih ulang dari grid (bukan dipatok). */
function hitungLOO(prepMap, tahunKal, baseParams, opts) {
  const o = opts || {};
  const tanam = o.tanam || TANAM_KALIBRASI;
  const lookup = o.lookup || kalibrasiParameter(prepMap, tahunKal, baseParams, { tanam }).lookup;
  const rows = [];
  for (const y of tahunKal) {
    const tr = tahunKal.filter(z => z !== y);
    const c = cariTerbaik(lookup, tr);
    const pred = c ? lookup.rows.find(r => r.rue === c.rue && r.offsetTanam === c.offsetTanam).pred[y] : NaN;
    const ob = BPS_MAP[y] ? BPS_MAP[y].Produktivitas_BPS : NaN;
    rows.push({
      Tahun: y, obs: ob, pred,
      resid: ob - pred,
      galat_pct: isFinite(pred) && isFinite(ob) ? Math.abs(pred - ob) / ob * 100 : NaN,
      rue: c ? c.rue : NaN, offsetTanam: c ? c.offsetTanam : NaN
    });
  }
  return {
    rows,
    metrik: metrikAkurasi(rows.map(r => r.obs), rows.map(r => r.pred))
  };
}

/* ---------- ketidakpastian, sensitivitas, validasi maju, uji varian ---------- */

/* t kritis dua sisi 95% (df 1–30); dipakai untuk interval prediksi. */
const T95 = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365,
  8: 2.306, 9: 2.262, 10: 2.228, 11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131,
  16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086, 21: 2.080, 22: 2.074, 23: 2.069,
  24: 2.064, 25: 2.060, 26: 2.056, 27: 2.052, 28: 2.048, 29: 2.045, 30: 2.042 };

/* Interval prediksi 95% di sekitar satu nilai, memakai RMSE LOO.
 * df = n − p (p = 2 parameter proses). Ini interval empiris, bukan interval
 * kepercayaan parameter. */
function intervalPrediksi(hasil, nilai) {
  if (!hasil || !hasil.loo || !isFinite(nilai)) return null;
  const n = hasil.loo.metrik.n, rmse = hasil.loo.metrik.RMSE;
  const df = Math.max(1, n - 2);
  const t = T95[df] || 1.96;
  const half = t * rmse;
  return { nilai, half, low: nilai - half, high: nilai + half, df, t, rmse };
}

/* Sensitivitas: metrik kalibrasi & LOO dengan/tanpa 2016 dan 2022.
 * 2016 = error LOO terbesar pada tahun normal; 2022 = titik hasil tertinggi. */
function hitungSensitivitas(hasil) {
  if (!hasil || hasil.gagal) return null;
  const dropKal = y => {
    const f = hasil.kal.rows.filter(r => r.Tahun !== y);
    return metrikAkurasi(f.map(r => r.Produktivitas_BPS), f.map(r => r.pred));
  };
  const dropLoo = y => {
    if (!hasil.loo) return null;
    const f = hasil.loo.rows.filter(r => r.Tahun !== y);
    return metrikAkurasi(f.map(r => r.obs), f.map(r => r.pred));
  };
  // Pilih tahun kalibrasi paling berpengaruh: galat terbesar & hasil tertinggi.
  const kalRows = hasil.kal.rows.slice();
  const byGalat = kalRows.slice().sort((a, b) => b.galat_pct - a.galat_pct);
  const byHasil = kalRows.slice().sort((a, b) => b.Produktivitas_BPS - a.Produktivitas_BPS);
  const yGalat = byGalat.length ? byGalat[0].Tahun : null;
  const yHasil = byHasil.length ? byHasil[0].Tahun : null;
  const kal = { semua: hasil.kal.metrik };
  const loo = { semua: hasil.loo ? hasil.loo.metrik : null };
  if (yGalat != null) {
    kal["tanpa" + yGalat] = dropKal(yGalat);
    loo["tanpa" + yGalat] = dropLoo(yGalat);
  }
  if (yHasil != null && yHasil !== yGalat) {
    kal["tanpa" + yHasil] = dropKal(yHasil);
    loo["tanpa" + yHasil] = dropLoo(yHasil);
  }
  return { kal, loo, yGalat, yHasil };
}

/* Validasi maju (forward chaining): latih pada tahun-tahun kalibrasi sebelum t,
 * uji tahun t. Meniru kondisi nyata "prediksi tahun depan". */
function validasiForward(lookup, tahunKal) {
  const rows = [];
  for (const t of tahunKal.slice().sort((a, b) => a - b)) {
    const tr = tahunKal.filter(y => y < t);
    if (tr.length < 3) continue;
    const c = cariTerbaik(lookup, tr);
    if (!c) continue;
    const ob = BPS_MAP[t] ? BPS_MAP[t].Produktivitas_BPS : NaN;
    const pred = c.pred[t];
    rows.push({
      Tahun: t, obs: ob, pred, resid: ob - pred,
      galat_pct: isFinite(pred) && isFinite(ob) ? Math.abs(pred - ob) / ob * 100 : NaN,
      n_train: tr.length, rue: c.rue, offsetTanam: c.offsetTanam
    });
  }
  return { rows, metrik: metrikAkurasi(rows.map(r => r.obs), rows.map(r => r.pred)) };
}

/* ---------- uji pasangan (proses vs baseline) ---------- */
function gammln(xx) {
  const cof = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = xx, y = xx, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += cof[j] / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}
function betacf(a, b, x) {
  const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap, h;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d; h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c; h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function betai(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(gammln(a + b) - gammln(a) - gammln(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
  return 1 - bt * betacf(b, a, 1 - x) / b;
}
function tCdf(t, df) {
  const x = df / (df + t * t);
  const ib = betai(df / 2, 0.5, x);
  return t >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

/* Uji pasangan pada kuadrat galat: apakah RMSE A benar-benar lebih rendah
 * dari B, bukan sekadar kebetulan pada n kecil. Bootstrap dipakai sebagai
 * pembanding nonparametrik. */
function ujiPasangan(predA, predB, obs) {
  const n = obs.length;
  if (!n) return null;
  const eA = predA.map((p, i) => (p - obs[i]) ** 2);
  const eB = predB.map((p, i) => (p - obs[i]) ** 2);
  const d = eA.map((v, i) => v - eB[i]);
  const md = d.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(d.reduce((a, b) => a + (b - md) ** 2, 0) / Math.max(1, n - 1));
  const se = sd / Math.sqrt(n);
  const t = se ? md / se : 0;
  const df = Math.max(1, n - 1);
  const p = 2 * (1 - tCdf(Math.abs(t), df));
  const rmseA = Math.sqrt(eA.reduce((a, b) => a + b, 0) / n);
  const rmseB = Math.sqrt(eB.reduce((a, b) => a + b, 0) / n);
  let win = 0, B = 5000, seed = 123456789;
  const rnd = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let z = Math.imul(seed ^ seed >>> 15, 1 | seed);
    z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z;
    return ((z ^ z >>> 14) >>> 0) / 4294967296;
  };
  for (let b = 0; b < B; b++) {
    let sA = 0, sB = 0;
    for (let i = 0; i < n; i++) {
      const j = Math.floor(rnd() * n);
      sA += eA[j]; sB += eB[j];
    }
    if (Math.sqrt(sA / n) < Math.sqrt(sB / n)) win++;
  }
  return { n, rmseA, rmseB, dRMSE: rmseA - rmseB, meanDiffSq: md, t, df, p, pBoot: win / B };
}

/* Statistik ringkas untuk sebaran hasil simulasi. */
function statistikRingkas(arr) {
  const v = arr.filter(isFinite).slice().sort((a, b) => a - b);
  const n = v.length;
  if (!n) return null;
  const mean = v.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
  const q = p => {
    const idx = (n - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx);
    return v[lo] + (v[hi] - v[lo]) * (idx - lo);
  };
  return { n, mean, sd, min: v[0], p10: q(0.10), p25: q(0.25),
    median: q(0.50), p75: q(0.75), p90: q(0.90), max: v[n - 1] };
}

/* Simulasi risiko iklim: jalankan model terkalibrasi pada seluruh tahun cuaca
 * yang tersedia (1996-2025). Ini SIMULASI, bukan validasi BPS; tahun tanpa
 * pembanding BPS tidak dipakai untuk mengklaim akurasi. */
function risikoIklim(prepMap, tahunList, params, offsetHari, tanam) {
  const rows = [];
  for (const y of tahunList) {
    if (!prepMap[y]) continue;
    const r = simulasiTahun(prepMap[y], y, params, offsetHari, tanam);
    const obs = BPS_MAP[y] ? BPS_MAP[y].Produktivitas_BPS : NaN;
    rows.push({
      Tahun: y,
      pred: r ? r.Model_potensi : NaN,
      obs,
      outlier: TAHUN_OUTLIER.includes(y)
    });
  }
  return { rows, stat: statistikRingkas(rows.map(r => r.pred)) };
}

/* Bangun cuaca "tahun normal" untuk tahun target dari tahun-tahun referensi
 * (hanya tahun sebelum target agar tidak bocor ke masa depan). */
function bangunKlimatologi(targetYear, refYears) {
  const acc = {};
  for (const y of refYears) {
    for (const r of historyRows(y)) {
      const key = r.tgl.slice(5); // MM-DD
      if (!acc[key]) acc[key] = { n: 0, suhu: 0, rh: 0, ch: 0, angin: 0, ssrd_mj: 0, lama: 0 };
      const a = acc[key];
      a.n++; a.suhu += r.suhu; a.rh += r.rh; a.ch += r.ch;
      a.angin += r.angin; a.ssrd_mj += r.ssrd_mj; a.lama += r.lama;
    }
  }
  const avg = key => {
    const a = acc[key];
    if (!a || !a.n) return null;
    return { suhu: a.suhu / a.n, rh: a.rh / a.n, ch: a.ch / a.n,
      angin: a.angin / a.n, ssrd_mj: a.ssrd_mj / a.n, lama: a.lama / a.n };
  };
  const leap = (targetYear % 4 === 0 && (targetYear % 100 !== 0 || targetYear % 400 === 0));
  const dim = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const out = [];
  for (let m = 0; m < 12; m++) for (let d = 1; d <= dim[m]; d++) {
    const key = String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    let v = avg(key);
    if (!v && key === "02-29") {
      const a = avg("02-28"), b = avg("03-01");
      if (a && b) v = { suhu: (a.suhu + b.suhu) / 2, rh: (a.rh + b.rh) / 2,
        ch: (a.ch + b.ch) / 2, angin: (a.angin + b.angin) / 2,
        ssrd_mj: (a.ssrd_mj + b.ssrd_mj) / 2, lama: (a.lama + b.lama) / 2 };
      else v = a || b;
    }
    if (!v) continue;
    out.push(Object.assign({ tgl: targetYear + "-" + key }, v));
  }
  return out;
}

/* Uji prakiraan iklim normal: parameter hanya dari tahun-tahun sebelum t,
 * cuaca memakai klimatologi tahun-tahun sebelum t (bukan cuaca tahun t).
 * Ini uji ex-ante yang sah, berbeda dari hindcast dengan cuaca teramati. */
function validasiPrakiraan(lookup, tahunKal, baseParams, opts) {
  const o = opts || {};
  const tanam = o.tanam || TANAM_KALIBRASI;
  const tahunIklim = o.tahunIklim || (typeof HISTORY_YEARS !== "undefined" ? HISTORY_YEARS : tahunKal);
  const targets = tahunKal.filter(y => BPS_MAP[y]);
  const rows = [];
  for (const t of targets) {
    const tr = tahunKal.filter(y => y < t);
    if (tr.length < 3) continue;
    const c = cariTerbaik(lookup, tr);
    if (!c) continue;
    const refYears = tahunIklim.filter(y => y < t);
    if (refYears.length < 10) continue;
    const climRows = bangunKlimatologi(t, refYears);
    if (!climRows.length) continue;
    const prepClim = preprocessWeather(climRows);
    const P = Object.assign({}, baseParams, { rue: c.rue });
    const r = simulasiTahun(prepClim, t, P, c.offsetTanam, tanam);
    const pred = r ? r.Model_potensi : NaN;
    const obs = BPS_MAP[t].Produktivitas_BPS;
    rows.push({
      Tahun: t, obs, pred, resid: obs - pred,
      galat_pct: isFinite(pred) ? Math.abs(pred - obs) / obs * 100 : NaN,
      n_train: tr.length, n_klimatologi: refYears.length,
      rue: c.rue, offsetTanam: c.offsetTanam
    });
  }
  return { rows, metrik: metrikAkurasi(rows.map(r => r.obs), rows.map(r => r.pred)) };
}

/* Validasi blok: keluarkan 2–3 tahun berurutan sekaligus, latih pada sisanya.
 * Ini uji multi-tahun yang lebih ketat daripada satu holdout, dan sengaja
 * tidak memilih blok berdasarkan hasil. Tahun outlier BPS tidak diikutkan. */
function validasiBlok(prepMap, tahunKal, baseParams, opts) {
  const o = opts || {};
  const tanam = o.tanam || TANAM_KALIBRASI;
  const tahunUji = tahunKal.slice().filter(y => !TAHUN_OUTLIER.includes(y));
  const lookup = o.lookup;
  const out = [];
  for (const ukuran of (o.ukuran || [2, 3])) {
    const blok = [];
    for (let i = 0; i < tahunUji.length; i += ukuran) blok.push(tahunUji.slice(i, i + ukuran));
    const rows = [];
    blok.forEach((test, bi) => {
      const train = tahunUji.filter(y => !test.includes(y));
      if (train.length < 3) return;
      const c = lookup ? cariTerbaik(lookup, train) : kalibrasiParameter(prepMap, train, baseParams, { tanam });
      if (!c) return;
      for (const y of test) {
        const pred = c.pred ? c.pred[y] : NaN;
        const ob = BPS_MAP[y] ? BPS_MAP[y].Produktivitas_BPS : NaN;
        rows.push({
          Tahun: y, blok: bi + 1, obs: ob, pred,
          resid: ob - pred,
          galat_pct: isFinite(pred) && isFinite(ob) ? Math.abs(pred - ob) / ob * 100 : NaN,
          n_train: train.length, rue: c.rue, offsetTanam: c.offsetTanam
        });
      }
    });
    out.push({
      ukuran, blok, rows,
      metrik: metrikAkurasi(rows.map(r => r.obs), rows.map(r => r.pred))
    });
  }
  return out;
}

/* Skill vs baseline pada tahun yang sama (butuh 3 tahun sebelumnya).
 * Model, klimatologi LOO, persistence, dan rata-rata 3 tahun dibandingkan
 * dengan n identik agar RMSE-nya sebanding. */
function bandingkanBaseline(hasil) {
  if (!hasil || !hasil.loo || !hasil.loo.rows) return null;
  const rows = hasil.loo.rows;
  const obs = rows.map(r => r.obs);
  const pred = rows.map(r => r.pred);
  const years = rows.map(r => r.Tahun);
  const idx = years.map((y, i) => i).filter(i => i >= 3);
  if (idx.length < 3) return null;
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const commonObs = idx.map(i => obs[i]);
  const mk = (kode, label, p) => ({ kode, label, n: p.length, metrik: metrikAkurasi(commonObs, p) });
  const klim = idx.map(i => mean(obs.filter((_, j) => j !== i)));
  const pers = idx.map(i => obs[i - 1]);
  const mean3 = idx.map(i => mean([obs[i - 1], obs[i - 2], obs[i - 3]]));
  const out = [
    mk("model", "Model proses (LOO)", idx.map(i => pred[i])),
    mk("klimatologi", "Klimatologi (LOO)", klim),
    mk("persistence", "Persistence (tahun lalu)", pers),
    mk("mean3", "Rata-rata 3 tahun sebelumnya", mean3)
  ];
  const base = out[0].metrik.RMSE;
  out.forEach(r => { r.selisih_pct = base ? (r.metrik.RMSE / base - 1) * 100 : NaN; });
  return { tahun: idx.map(i => years[i]), n: idx.length, rows: out };
}

/* Bandingkan skema kalibrasi: R² tinggi bisa muncul hanya karena tahun yang
 * masuk/keluar. Semua skema memakai offset tetap +3 dan dinilai LOO-CV,
 * sehingga pembaca bisa melihat ketergantungan hasil pada pemilihan tahun. */
function bandingkanSkema(prepMap, baseParams) {
  const kal = TAHUN_KALIBRASI.slice();
  const urut = a => a.slice().sort((x, y) => x - y);
  const defs = [
    { kode: "utama", label: "Normal 6 tahun (utama)", tahun: kal.slice() },
    { kode: "plus2020", label: "+ 2020 (pandemi)", tahun: urut(kal.concat([2020])) },
    { kode: "plus2011", label: "+ 2012–2013 (perluasan)", tahun: urut(kal.concat([2012, 2013])) }
  ];
  return defs.map(d => {
    const cal = kalibrasiParameter(prepMap, d.tahun, baseParams, { tanam: TANAM_KALIBRASI });
    const loo = hitungLOO(prepMap, d.tahun, baseParams, { tanam: TANAM_KALIBRASI, lookup: cal.lookup });
    return {
      kode: d.kode, label: d.label, n: d.tahun.length, tahun: d.tahun,
      rue: cal.rue, offsetTanam: cal.offsetTanam,
      kal: cal.metrik, loo: loo.metrik
    };
  });
}

/* Uji kestabilan pembagian tahun. Memakai lookup yang sama (tanpa simulasi
 * tambahan): seluruh C(9,3)=84 pembagian 6/3 dari 9 tahun normal, dan 27
 * pembagian berstrata (satu tahun dari tiap sepertiga hasil). Tujuannya
 * menunjukkan apakah split terpilih adalah kombinasi yang wajar, bukan
 * kombinasi paling menguntungkan. Median dipakai, bukan rata-rata, karena
 * R² pada set uji 3 tahun bisa sangat negatif bila sebaran hasil sempit. */
function ujiStabilitasSplit(lookup, tahunKal, tahunVal) {
  const years = (tahunKal || []).concat(tahunVal || [])
    .filter(y => BPS_MAP[y]).sort((a, b) => a - b);
  if (years.length !== 9) return null;
  const evalSplit = test => {
    const train = years.filter(y => !test.includes(y));
    const best = cariTerbaik(lookup, train);
    if (!best) return null;
    const obs = test.map(y => BPS_MAP[y].Produktivitas_BPS);
    const pred = test.map(y => best.pred[y]);
    const m = metrikAkurasi(obs, pred);
    return {
      test: test.slice().sort((a, b) => a - b),
      r2: m.R2, rmse: m.RMSE, mae: m.MAE,
      rue: best.rue, offsetTanam: best.offsetTanam
    };
  };
  const all = [];
  for (let i = 0; i < years.length; i++)
    for (let j = i + 1; j < years.length; j++)
      for (let k = j + 1; k < years.length; k++)
        all.push(evalSplit([years[i], years[j], years[k]]));
  const byYield = years.slice().sort((a, b) => BPS_MAP[a].Produktivitas_BPS - BPS_MAP[b].Produktivitas_BPS);
  const tercile = [byYield.slice(0, 3), byYield.slice(3, 6), byYield.slice(6, 9)];
  const strat = [];
  for (const a of tercile[0]) for (const b of tercile[1]) for (const c of tercile[2]) strat.push(evalSplit([a, b, c]));
  const allOk = all.filter(Boolean), stratOk = strat.filter(Boolean);
  const pick = evalSplit((tahunVal || []).slice());
  const rank = (arr, value, key) => {
    if (!isFinite(value)) return NaN;
    return arr.map(r => r[key]).filter(isFinite).filter(v => v < value).length + 1;
  };
  return {
    nTahun: years.length,
    tahun: years,
    tercile: tercile.map((g, i) => ({
      label: i === 0 ? "Bawah" : i === 1 ? "Tengah" : "Atas",
      tahun: g,
      bpsMin: Math.min(...g.map(y => BPS_MAP[y].Produktivitas_BPS)),
      bpsMax: Math.max(...g.map(y => BPS_MAP[y].Produktivitas_BPS))
    })),
    semua: {
      n: allOk.length,
      r2: statistikRingkas(allOk.map(r => r.r2)),
      rmse: statistikRingkas(allOk.map(r => r.rmse)),
      negatif: allOk.filter(r => !(r.r2 > 0)).length
    },
    strat: {
      n: stratOk.length,
      r2: statistikRingkas(stratOk.map(r => r.r2)),
      rmse: statistikRingkas(stratOk.map(r => r.rmse)),
      negatif: stratOk.filter(r => !(r.r2 > 0)).length
    },
    terpilih: pick ? {
      test: pick.test, r2: pick.r2, rmse: pick.rmse, mae: pick.mae,
      rue: pick.rue, offsetTanam: pick.offsetTanam,
      rankR2: rank(stratOk, pick.r2, "r2"),
      rankRMSE: rank(stratOk, pick.rmse, "rmse")
    } : null
  };
}

/* Uji varian: apakah koreksi statistik/kovariat menambah daya duga?
 * Semua dinilai dengan LOO-CV yang sama, memakai prediksi proses dari
 * lipatan latih (bukan dari model penuh) agar tidak bocor. */
function bandingkanVarian(prepMap, tahunKal, lookup) {
  const defs = [
    { kode: "proses", label: "Proses murni (RUE + geser tanam)", mode: "process" },
    { kode: "bias", label: "+ koreksi bias", mode: "bias" },
    { kode: "linear", label: "+ kalibrasi linear", mode: "linear" },
    { kode: "tahun", label: "+ tahun (tren)", mode: "cov", cov: y => [BPS_MAP[y].Tahun] },
    { kode: "luas", label: "+ luas panen", mode: "cov", cov: y => [BPS_MAP[y].Luas_panen_ha] },
    { kode: "hujan", label: "+ hujan musim (Mar–Agu)", mode: "cov", cov: y => [hujanMusim(prepMap[y])] },
    { kode: "klimatologi", label: "Baseline klimatologi (rerata latih)", mode: "clim" }
  ];
  const out = [];
  for (const d of defs) {
    const preds = [], obs = [];
    for (const y of tahunKal) {
      const tr = tahunKal.filter(z => z !== y);
      const best = cariTerbaik(lookup, tr);
      if (!best) continue;
      const baseTrain = tr.map(z => best.pred[z]);
      const baseTest = best.pred[y];
      const yTrain = tr.map(z => BPS_MAP[z].Produktivitas_BPS);
      let p;
      if (d.mode === "process") {
        p = baseTest;
      } else if (d.mode === "bias") {
        const bias = yTrain.reduce((a, v, i) => a + (v - baseTrain[i]), 0) / tr.length;
        p = baseTest + bias;
      } else if (d.mode === "linear") {
        const f = olsFit(baseTrain.map(v => [v]), yTrain);
        p = f.predict([baseTest]);
      } else if (d.mode === "cov") {
        const Xtr = tr.map((z, i) => [baseTrain[i]].concat(d.cov(z)));
        const Xte = [baseTest].concat(d.cov(y));
        const f = olsFit(Xtr, yTrain);
        p = f.predict(Xte);
      } else {
        p = yTrain.reduce((a, b) => a + b, 0) / yTrain.length;
      }
      preds.push(p); obs.push(BPS_MAP[y].Produktivitas_BPS);
    }
    out.push({ kode: d.kode, label: d.label, metrik: metrikAkurasi(obs, preds), preds, obs });
  }
  const proses = out.find(v => v.kode === "proses");
  const klim = out.find(v => v.kode === "klimatologi");
  if (proses && klim) proses.uji = ujiPasangan(proses.preds, klim.preds, proses.obs);
  return out;
}

/* Lengkapi hasil kalibrasi dengan seluruh analisis (LOO, sensitivitas,
 * validasi maju, uji varian, interval). Dipanggil lazy oleh UI. */
function lengkapiAnalisis(hasil) {
  if (!hasil || hasil.gagal) return hasil;
  if (!hasil.loo) lengkapiLOO(hasil);
  if (!hasil.sensitivitas) hasil.sensitivitas = hitungSensitivitas(hasil);
  if (!hasil.forward) hasil.forward = validasiForward(hasil._ctx.lookup, hasil._ctx.tahunKal);
  if (!hasil.varian) hasil.varian = bandingkanVarian(hasil._ctx.prepMap, hasil._ctx.tahunKal, hasil._ctx.lookup);
  if (!hasil.blok) {
    hasil.blok = validasiBlok(hasil._ctx.prepMap, hasil._ctx.tahunKal, hasil._ctx.baseParams,
      { tanam: hasil._ctx.tanam, lookup: hasil._ctx.lookup });
  }
  if (!hasil.baseline) hasil.baseline = bandingkanBaseline(hasil);
  if (!hasil.skema) hasil.skema = bandingkanSkema(hasil._ctx.prepMap, hasil._ctx.baseParams);
  if (!hasil.stabilitas) {
    hasil.stabilitas = ujiStabilitasSplit(hasil._ctx.lookup, hasil.tahunKalibrasi, hasil.tahunValidasi);
  }
  if (!hasil.ujiKlimatologi) {
    const proses = hasil.varian.find(v => v.kode === "proses");
    hasil.ujiKlimatologi = proses && proses.uji ? proses.uji : null;
  }
  if (!hasil.risiko || !hasil.prakiraan) {
    const tahunIklim = (typeof HISTORY_YEARS !== "undefined" && Array.isArray(HISTORY_YEARS))
      ? HISTORY_YEARS.slice() : hasil._ctx.tahunKal.slice();
    const prepIklim = siapkanPrep(tahunIklim);
    const Pkal = Object.assign({}, hasil._ctx.baseParams, { rue: hasil.kalibrasi.rue });
    if (!hasil.risiko) {
      hasil.risiko = risikoIklim(prepIklim, tahunIklim, Pkal, hasil.kalibrasi.offsetTanam, hasil._ctx.tanam);
    }
    if (!hasil.prakiraan) {
      hasil.prakiraan = validasiPrakiraan(hasil._ctx.lookup, hasil._ctx.tahunKal, hasil._ctx.baseParams,
        { tanam: hasil._ctx.tanam, tahunIklim });
    }
  }
  if (!hasil.pi) {
    // PI normal-year dihitung di sekitar rata-rata prediksi tahun validasi
    // (bukan satu titik), memakai RMSE LOO.
    const vrows = hasil.val.rows.filter(r => !r.outlier && isFinite(r.pred));
    const vpred = vrows.length ? vrows.reduce((a, r) => a + r.pred, 0) / vrows.length : NaN;
    hasil.pi = isFinite(vpred) ? intervalPrediksi(hasil, vpred) : null;
    // PI konservatif memakai RMSE out-of-sample terbesar (LOO/validasi/forward)
    // agar ketidakpastian tahun hasil tinggi tidak tersembunyi oleh PI normal-year.
    if (isFinite(vpred) && hasil.forward && hasil.forward.metrik) {
      const n = hasil.forward.metrik.n;
      const df = Math.max(1, n - 1);
      const t = T95[df] || 1.96;
      const looRmse = hasil.loo && hasil.loo.metrik ? hasil.loo.metrik.RMSE : 0;
      const valRmse = hasil.val && hasil.val.metrik ? hasil.val.metrik.RMSE : 0;
      const rmse = Math.max(looRmse, hasil.forward.metrik.RMSE, valRmse);
      const half = t * rmse;
      hasil.piKonservatif = {
        nilai: vpred, half, low: vpred - half, high: vpred + half,
        df, t, rmse
      };
    }
  }
  return hasil;
}

/* ---------- kalibrasi + validasi lengkap ---------- */
function jalankanKalibrasi(params, opts) {
  const o = opts || {};
  if (typeof historyRows !== "function" || typeof preprocessWeather !== "function" || typeof simulasiBuncis !== "function") {
    return { gagal: true, alasan: "Mesin simulasi/cuaca belum tersedia." };
  }
  const P = params || defaultParams();
  const tahunKal = (o.tahunKalibrasi || TAHUN_KALIBRASI).slice();
  const tahunVal = (o.tahunValidasi || TAHUN_VALIDASI).slice();
  const tahunOut = (o.tahunOutlier || TAHUN_OUTLIER).slice();
  const tanam = o.tanam || TANAM_KALIBRASI;

  const semuaTahun = BPS_MAGELANG.map(b => b.Tahun);
  const prepMap = siapkanPrep(semuaTahun);
  const tahunValid = tahunKal.filter(y => prepMap[y] && BPS_MAP[y]);
  if (tahunValid.length < 3) {
    return { gagal: true, alasan: "Data kalibrasi kurang dari 3 tahun valid.", tabel: [], tahunKalibrasi: tahunKal, tahunValidasi: tahunVal, tahunOutlier: tahunOut };
  }

  // 1) Kalibrasi parameter proses pada tahun kalibrasi
  const calib = kalibrasiParameter(prepMap, tahunValid, P, { tanam });
  const Pkal = Object.assign({}, P, { rue: calib.rue });

  // 2) Prediksi semua tahun dengan parameter terkalibrasi (satu kali per tahun)
  const detailMap = hitungDetail(prepMap, semuaTahun, Pkal, calib.offsetTanam, tanam);
  const mentahMap = hitungPrediksi(prepMap, semuaTahun, P, 0, tanam); // diagnostik: model mentah

  const tabel = BPS_MAGELANG.map(b => {
    const det = detailMap[b.Tahun];
    const pred = det ? det.Model_potensi : NaN;
    const mentah = mentahMap[b.Tahun];
    const tahap = tahunKal.includes(b.Tahun) ? "Kalibrasi"
      : tahunOut.includes(b.Tahun) ? "Outlier"
      : tahunVal.includes(b.Tahun) ? "Validasi"
      : "Lainnya";
    const resid = isFinite(pred) ? b.Produktivitas_BPS - pred : NaN;
    return Object.assign({}, b, {
      Model_potensi: isFinite(pred) ? round(pred, 3) : NaN,
      Model_mentah: isFinite(mentah) ? round(mentah, 3) : NaN,
      Umur_panen_HST: det ? det.Umur_panen_HST : NaN,
      Total_ETc_mm: det ? round(det.Total_ETc_mm, 1) : NaN,
      Rerata_WDF: det ? round(det.Rerata_WDF, 3) : NaN,
      Cek_produktivitas: b.Produksi_ton / b.Luas_panen_ha,
      pred: isFinite(pred) ? pred : NaN,
      resid,
      galat_pct: isFinite(pred) ? Math.abs(pred - b.Produktivitas_BPS) / b.Produktivitas_BPS * 100 : NaN,
      tahap,
      outlier: tahunOut.includes(b.Tahun)
    });
  });

  const barisKal = tabel.filter(t => t.tahap === "Kalibrasi");
  const barisVal = tabel.filter(t => t.tahap === "Validasi" || t.tahap === "Outlier");
  const barisOut = tabel.filter(t => t.tahap === "Outlier");
  const barisValMurni = tabel.filter(t => t.tahap === "Validasi");

  const mKal = metrikAkurasi(barisKal.map(t => t.Produktivitas_BPS), barisKal.map(t => t.pred));
  const mVal = barisValMurni.length ? metrikAkurasi(barisValMurni.map(t => t.Produktivitas_BPS), barisValMurni.map(t => t.pred)) : null;
  const mValSemua = barisVal.length ? metrikAkurasi(barisVal.map(t => t.Produktivitas_BPS), barisVal.map(t => t.pred)) : null;
  const mOut = barisOut.length ? metrikAkurasi(barisOut.map(t => t.Produktivitas_BPS), barisOut.map(t => t.pred)) : null;

  const hasil = {
    gagal: false,
    tabel,
    kalibrasi: {
      rue: calib.rue,
      offsetTanam: calib.offsetTanam,
      metrik: mKal,
      bounds: CALIB_BOUNDS,
      tanam
    },
    tahunKalibrasi: tahunValid,
    tahunValidasi: tahunVal,
    tahunOutlier: tahunOut,
    tanam,
    kal: { rows: barisKal, metrik: mKal, obs: barisKal.map(t => t.Produktivitas_BPS), pred: barisKal.map(t => t.pred) },
    val: { rows: barisVal, metrik: mVal, metrikSemua: mValSemua, obs: barisValMurni.map(t => t.Produktivitas_BPS), pred: barisValMurni.map(t => t.pred) },
    outlier: { rows: barisOut, metrik: mOut, obs: barisOut.map(t => t.Produktivitas_BPS), pred: barisOut.map(t => t.pred) },
    semua: tabel,
    loo: null,
    _ctx: { prepMap, tahunKal: tahunValid, baseParams: P, tanam, lookup: calib.lookup }
  };

  if (o.withLOO) {
    hasil.loo = hitungLOO(prepMap, tahunValid, P, { tanam, lookup: calib.lookup });
  }
  return hasil;
}

/* Hitung LOO untuk hasil kalibrasi yang sudah ada (dipakai UI agar hemat waktu). */
function lengkapiLOO(hasil) {
  if (!hasil || hasil.gagal || hasil.loo) return hasil;
  const c = hasil._ctx;
  hasil.loo = hitungLOO(c.prepMap, c.tahunKal, c.baseParams, { tanam: c.tanam, lookup: c.lookup });
  return hasil;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { BPS_MAGELANG, BPS_MAP, TAHUN_KALIBRASI, TAHUN_VALIDASI, TAHUN_OUTLIER, TANAM_KALIBRASI,
                     CALIB_BOUNDS, metrikAkurasi, kalibrasiParameter, hitungLOO, hitungPrediksi, hitungDetail,
                     simulasiTahun, siapkanPrep, jalankanKalibrasi, lengkapiLOO, lengkapiAnalisis,
                     intervalPrediksi, hitungSensitivitas, validasiForward, bandingkanVarian, hujanMusim,
                     statistikRingkas, risikoIklim, bangunKlimatologi, validasiPrakiraan, ujiPasangan,
                     validasiBlok, bandingkanBaseline, bandingkanSkema, ujiStabilitasSplit };
}
