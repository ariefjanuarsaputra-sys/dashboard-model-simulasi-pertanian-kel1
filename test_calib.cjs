// Verifikasi kalibrasi JS terhadap angka Blok 6 Skenario_Iklim.R + uji lapis skenario baru.
const E = require("./sim_engine.js");
const H = require("./weather_history.js");
global.historyRows = H.historyRows;
global.preprocessWeather = E.preprocessWeather;
global.simulasiBuncis = E.simulasiBuncis;
global.defaultParams = E.defaultParams;
const C = require("./calib_engine.js");

console.log("=== Tahun tersedia di weather_history ===", H.HISTORY_YEARS.join(", "));

const K = C.jalankanKalibrasi(E.defaultParams());
if (K.gagal) { console.log("GAGAL:", K.alasan); process.exit(1); }

console.log("\n=== Model potensi mentah per tahun (t/ha segar) ===");
for (const t of K.tabel) console.log(t.Tahun, "raw", t.Model_potensi.toFixed(3), "HST", t.Umur_panen_HST, "BPS", t.Produktivitas_BPS);

console.log("\n=== Koefisien hibrida (ref R: 15.523689 / -0.006904 / -0.282071) ===");
console.log("intercept", K.koef.intercept.toFixed(6), "luas", K.koef.luas.toFixed(6), "model", K.koef.model.toFixed(6));

console.log("\n=== Metrik KALIBRASI 2014-2023 (ref R: R2 0.145, RMSE 1.711, MAE 1.130, galat 15.6%) ===");
const m = K.kal.metrik;
console.log("n", m.n, "MSE", m.MSE.toFixed(4), "RMSE", m.RMSE.toFixed(4), "MAE", m.MAE.toFixed(4),
  "MBE", m.MBE.toFixed(4), "NRMSE%", m.NRMSE_pct.toFixed(2), "Galat%", m.Galat_pct.toFixed(2),
  "d", m.d_Willmott.toFixed(4), "| diag R2", m.R2.toFixed(4));

console.log("\n=== VALIDASI 2024 (ref R: pred 6.974 vs BPS 7.00, galat -0.38%) ===");
const v = K.val.rows[0];
console.log("pred", v.pred.toFixed(4), "obs", v.Produktivitas_BPS, "selisih", (v.pred - v.Produktivitas_BPS).toFixed(4),
  "galat%", ((v.pred - v.Produktivitas_BPS) / v.Produktivitas_BPS * 100).toFixed(3), "RMSE", K.val.metrik.RMSE.toFixed(4));

console.log("\n=== Per tahun kalibrasi: obs / pred / resid / galat% ===");
for (const t of K.kal.rows) console.log(t.Tahun, t.Produktivitas_BPS, t.pred.toFixed(3), t.resid.toFixed(3), t.galat_pct.toFixed(1) + "%");

// ---- uji lapis skenario baru: konservasi massa & arah respons ----
console.log("\n=== Lapis monsunal M0-M4 (2024, tanam 1 Maret) ===");
const prep24 = E.preprocessWeather(H.historyRows(2024));
const tg = new Date(Date.UTC(2024, 2, 1));
const mons = E.jalankanMonsun(prep24, E.defaultParams(), tg, { heatStress: true });
let okMass = true;
for (const x of mons) {
  if (!x.resp) { console.log(x.m.kode, "GAGAL matang"); okMass = false; continue; }
  const r = x.resp;
  if (r.maksResiduAir > 1e-9 || r.maksResiduBiomassa > 1e-9) okMass = false;
  console.log(x.m.kode, "hasil", r.Hasil_Segar_ton_ha.toFixed(2), "matang", r.Matang_HST, "LAI", r.LAI_maks.toFixed(2),
    "panas", r.Hari_Panas, "residAir", r.maksResiduAir.toExponential(1), "residBio", r.maksResiduBiomassa.toExponential(1));
}

console.log("\n=== Faktorial CO2 x T (16 sel) ===");
const grid = E.jalankanFaktorial(prep24, E.defaultParams(), tg, {});
for (const g of grid) {
  if (!g.resp) { console.log("CO2", g.co2, "T", g.T, "GAGAL"); okMass = false; continue; }
  if (g.resp.maksResiduAir > 1e-9 || g.resp.maksResiduBiomassa > 1e-9) okMass = false;
}
console.log("sel matang:", grid.filter(g => g.resp).length, "/ 16");
const corner = grid.find(g => g.co2 === 702 && g.T === 3);
console.log("CO2 702 / +3C hasil", corner.resp ? corner.resp.Hasil_Segar_ton_ha.toFixed(2) : "gagal", "matang", corner.resp ? corner.resp.Matang_HST : "-");

console.log("\n=== Manajemen G x E x M (3 tanggal x 3 air = 9) ===");
const clim = { dTmax: 1.39, dTmin: 1.60, djf: 1.20, jja: 0.75, co2: 602, heatStress: true };
const man = E.jalankanManajemen(prep24, E.defaultParams(), tg, clim);
for (const x of man) {
  if (!x.resp) { console.log(x.tanam.kode, x.air.kode, "GAGAL"); okMass = false; continue; }
  if (x.resp.maksResiduAir > 1e-9 || x.resp.maksResiduBiomassa > 1e-9) okMass = false;
  console.log(x.tanam.kode, x.air.kode, "hasil", x.resp.Hasil_Segar_ton_ha.toFixed(2), "irig", x.resp.Total_Irigasi_mm, "WDF", x.resp.Rerata_WDF.toFixed(3));
}

// ---- verifikasi default path tidak berubah oleh kehadiran opt kosong ----
const a = E.simulasiBuncis(prep24, E.defaultParams(), tg, 0, 1);
const b = E.simulasiBuncis(prep24, E.defaultParams(), tg, 0, 1, { dTmax: 0, dTmin: 0, djf: 1, jja: 1, co2: 402 });
const same = a.harian.at(-1).ProdPolong_tonSegar_ha === b.harian.at(-1).ProdPolong_tonSegar_ha;
console.log("\n=== opt netral == tanpa opt (identik)? ===", same, a.harian.at(-1).ProdPolong_tonSegar_ha, b.harian.at(-1).ProdPolong_tonSegar_ha);

const pass = okMass && same &&
  Math.abs(m.RMSE - 1.711) < 0.005 && Math.abs(m.MAE - 1.130) < 0.005 &&
  Math.abs(m.MSE - 2.928) < 0.01 && Math.abs(m.Galat_pct - 15.6) < 0.1 &&
  Math.abs(m.R2 - 0.145) < 0.005 && Math.abs(v.pred - 6.975) < 0.02 &&
  Math.abs(K.koef.intercept - 15.540) < 0.05;
console.log("\n==== " + (pass ? "SEMUA UJI LULUS" : "ADA UJI GAGAL") + " ====");
process.exit(pass ? 0 : 1);