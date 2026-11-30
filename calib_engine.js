/* ============================================================================
 * CALIB_ENGINE.JS — Kalibrasi & validasi hibrida terhadap data BPS Magelang.
 * Port presisi Blok 6 Skenario_Iklim.R: model iklim mentah (sim_engine) dipakai
 * sebagai kovariat bersama luas panen BPS untuk menerka produktivitas teramati.
 *   Produktivitas_BPS ~ Luas_panen_ha + Model_potensi   (OLS 2 prediktor)
 * Kalibrasi 2014–2023 (10 tahun, in-sample) · Validasi 2024 (1 tahun, out-of-sample).
 * Hanya metrik akurasi (MSE/RMSE/MAE/MBE/NRMSE/galat/d) yang ditampilkan di web;
 * R² & LOO-CV dihitung untuk berkas diagnostik, tidak dipajang.
 * ========================================================================== */
"use strict";

/* [PUSTAKA] BPS Kab. Magelang. 2014–2023: "PBL MSP GFM 61.xlsx" Sheet10.
 * 2024: "Untitled spreadsheet.xlsx" sel D1 (64.004 kw / 914 ha = 7,00 t/ha). */
const BPS_MAGELANG = [
  { Tahun: 2014, Produksi_ton: 5808.1,  Luas_panen_ha: 1010, Produktivitas_BPS: 5.75 },
  { Tahun: 2015, Produksi_ton: 5615.7,  Luas_panen_ha: 892,  Produktivitas_BPS: 6.29 },
  { Tahun: 2016, Produksi_ton: 6813.7,  Luas_panen_ha: 1112, Produktivitas_BPS: 6.12 },
  { Tahun: 2017, Produksi_ton: 4980.4,  Luas_panen_ha: 936,  Produktivitas_BPS: 5.32 },
  { Tahun: 2018, Produksi_ton: 5237.4,  Luas_panen_ha: 901,  Produktivitas_BPS: 5.81 },
  { Tahun: 2019, Produksi_ton: 5651.1,  Luas_panen_ha: 894,  Produktivitas_BPS: 6.32 },
  { Tahun: 2020, Produksi_ton: 5795.5,  Luas_panen_ha: 1121, Produktivitas_BPS: 5.17 },
  { Tahun: 2021, Produksi_ton: 4796.3,  Luas_panen_ha: 892,  Produktivitas_BPS: 5.38 },
  { Tahun: 2022, Produksi_ton: 6413.5,  Luas_panen_ha: 881,  Produktivitas_BPS: 7.28 },
  { Tahun: 2023, Produksi_ton: 10388.6, Luas_panen_ha: 881,  Produktivitas_BPS: 11.79 },
  { Tahun: 2024, Produksi_ton: 6400.4,  Luas_panen_ha: 914,  Produktivitas_BPS: 7.00 }
];
const TAHUN_KALIBRASI = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023];
const TAHUN_VALIDASI = 2024;
const TANAM_KALIBRASI = "03-01"; // 1 Maret, acuan musim tanam utama

/* ---------- aljabar OLS 2 prediktor (normal equations 3×3, eliminasi Gauss) ---------- */
function solve3(A, b) {
  const M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c] || 1e-12;
    for (let r = 0; r < 3; r++) {
      if (r === c) continue;
      const f = M[r][c] / piv;
      for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k];
    }
  }
  return [M[0][3] / (M[0][0] || 1e-12), M[1][3] / (M[1][1] || 1e-12), M[2][3] / (M[2][2] || 1e-12)];
}
/* y ~ b0 + b1·x1 + b2·x2 ; rows = [{y,x1,x2}] */
function fitOLS2(rows) {
  let n = rows.length, s1 = 0, s2 = 0, s11 = 0, s22 = 0, s12 = 0, sy = 0, s1y = 0, s2y = 0;
  for (const r of rows) {
    s1 += r.x1; s2 += r.x2; s11 += r.x1 * r.x1; s22 += r.x2 * r.x2; s12 += r.x1 * r.x2;
    sy += r.y; s1y += r.x1 * r.y; s2y += r.x2 * r.y;
  }
  return solve3([[n, s1, s2], [s1, s11, s12], [s2, s12, s22]], [sy, s1y, s2y]);
}

/* ---------- metrik akurasi (setara metrik_fitung di R) ---------- */
function metrikAkurasi(obs, pred) {
  const n = obs.length;
  const mo = obs.reduce((a, b) => a + b, 0) / n;
  const mp = pred.reduce((a, b) => a + b, 0) / n;
  let ssres = 0, sstot = 0, sae = 0, sbe = 0, sgal = 0, sden = 0, sp2 = 0, so2 = 0, spo = 0;
  for (let i = 0; i < n; i++) {
    const e = pred[i] - obs[i], ae = Math.abs(e);
    ssres += e * e; sstot += Math.pow(obs[i] - mo, 2);
    sae += ae; sbe += e; sgal += ae / obs[i] * 100;
    sden += Math.pow(Math.abs(pred[i] - mo) + Math.abs(obs[i] - mo), 2);
    sp2 += Math.pow(pred[i] - mp, 2); so2 += Math.pow(obs[i] - mo, 2); spo += (pred[i] - mp) * (obs[i] - mo);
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
    // diagnostik (tidak dipajang di web):
    R2: sstot > 0 ? 1 - ssres / sstot : NaN,
    NSE: sstot > 0 ? 1 - ssres / sstot : NaN,
    korelasi: (sp2 > 0 && so2 > 0) ? spo / Math.sqrt(sp2 * so2) : NaN
  };
}

/* ---------- satu tahun: model iklim mentah pada 1 Maret ---------- */
function modelPotensiTahun(year, params, tanamMMDD) {
  if (typeof historyRows !== "function") return null;
  const rows = historyRows(year);
  if (!rows || !rows.length) return null;
  const prep = preprocessWeather(rows);
  const [mm, dd] = (tanamMMDD || TANAM_KALIBRASI).split("-").map(Number);
  const tg = new Date(Date.UTC(year, mm - 1, dd));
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

/* ---------- kalibrasi + validasi lengkap ---------- */
function jalankanKalibrasi(params, opts) {
  const o = opts || {};
  const tahunKal = o.tahunKalibrasi || TAHUN_KALIBRASI;
  const tahunVal = o.tahunValidasi != null ? o.tahunValidasi : TAHUN_VALIDASI;
  const tanam = o.tanam || TANAM_KALIBRASI;
  const P = params || defaultParams();

  const tabel = BPS_MAGELANG.map(b => {
    const mp = modelPotensiTahun(b.Tahun, P, tanam);
    return Object.assign({}, b, {
      Model_potensi: mp ? Math.round(mp.Model_potensi * 1000) / 1000 : NaN, // round(Potensi,3) seperti R
      Umur_panen_HST: mp ? mp.Umur_panen_HST : NaN,
      Total_ETc_mm: mp ? Math.round(mp.Total_ETc_mm * 10) / 10 : NaN,
      Rerata_WDF: mp ? Math.round(mp.Rerata_WDF * 1000) / 1000 : NaN,
      Cek_produktivitas: b.Produksi_ton / b.Luas_panen_ha
    });
  });

  const kal = tabel.filter(t => tahunKal.includes(t.Tahun) && isFinite(t.Model_potensi));
  const val = tabel.filter(t => t.Tahun === tahunVal && isFinite(t.Model_potensi));
  if (kal.length < 3) return { gagal: true, alasan: "Data kalibrasi kurang dari 3 tahun valid.", tabel };

  const ko = fitOLS2(kal.map(t => ({ y: t.Produktivitas_BPS, x1: t.Luas_panen_ha, x2: t.Model_potensi })));
  const pred = t => ko[0] + ko[1] * t.Luas_panen_ha + ko[2] * t.Model_potensi;

  const kalRows = kal.map(t => Object.assign({}, t, { pred: pred(t), resid: t.Produktivitas_BPS - pred(t), galat_pct: Math.abs(pred(t) - t.Produktivitas_BPS) / t.Produktivitas_BPS * 100, tahap: "Kalibrasi" }));
  const valRows = val.map(t => Object.assign({}, t, { pred: pred(t), resid: t.Produktivitas_BPS - pred(t), galat_pct: Math.abs(pred(t) - t.Produktivitas_BPS) / t.Produktivitas_BPS * 100, tahap: "Validasi" }));

  const mKal = metrikAkurasi(kalRows.map(t => t.Produktivitas_BPS), kalRows.map(t => t.pred));
  const mVal = valRows.length ? metrikAkurasi(valRows.map(t => t.Produktivitas_BPS), valRows.map(t => t.pred)) : null;

  return {
    gagal: false, tabel, koef: { intercept: ko[0], luas: ko[1], model: ko[2] },
    tahunKalibrasi: tahunKal, tahunValidasi: tahunVal, tanam,
    kal: { rows: kalRows, metrik: mKal, obs: kalRows.map(t => t.Produktivitas_BPS), pred: kalRows.map(t => t.pred) },
    val: { rows: valRows, metrik: mVal, obs: valRows.map(t => t.Produktivitas_BPS), pred: valRows.map(t => t.pred) },
    semua: kalRows.concat(valRows)
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { BPS_MAGELANG, TAHUN_KALIBRASI, TAHUN_VALIDASI, TANAM_KALIBRASI,
                     fitOLS2, metrikAkurasi, modelPotensiTahun, jalankanKalibrasi };
}