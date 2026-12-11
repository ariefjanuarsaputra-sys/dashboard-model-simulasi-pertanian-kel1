// Verifikasi kalibrasi parameter proses + validasi + LOO-CV, dan uji lapis skenario.
const E = require("./sim_engine.js");
const H = require("./weather_history.js");
global.historyRows = H.historyRows;
global.preprocessWeather = E.preprocessWeather;
global.simulasiBuncis = E.simulasiBuncis;
global.defaultParams = E.defaultParams;
global.HISTORY_YEARS = H.HISTORY_YEARS;
const C = require("./calib_engine.js");

console.log("=== Tahun tersedia di weather_history ===", H.HISTORY_YEARS.join(", "));

const t0 = Date.now();
const K = C.jalankanKalibrasi(E.defaultParams(), { withLOO: true });
C.lengkapiAnalisis(K);
console.log("waktu kalibrasi + LOO + analisis:", Date.now() - t0, "ms");
if (K.gagal) { console.log("GAGAL:", K.alasan); process.exit(1); }

console.log("\n=== Parameter proses terkalibrasi ===");
console.log("RUE", K.kalibrasi.rue, "g/MJ · geser tanam", K.kalibrasi.offsetTanam, "hari");
console.log("Kalibrasi:", K.tahunKalibrasi.join(", "), "| Validasi:", K.tahunValidasi.join(", "), "| Outlier:", K.tahunOutlier.join(", "));

console.log("\n=== Tabel model terkalibrasi vs BPS ===");
for (const t of K.tabel) {
  console.log(t.Tahun, t.tahap.padEnd(9), "obs", t.Produktivitas_BPS.toFixed(2),
    "pred", t.pred.toFixed(3), "resid", t.resid.toFixed(3),
    "galat", t.galat_pct.toFixed(1) + "%", "| mentah", t.Model_mentah);
}

const fmt = m => m ? [
  "n", m.n, "MSE", m.MSE.toFixed(4), "RMSE", m.RMSE.toFixed(4), "MAE", m.MAE.toFixed(4),
  "MBE", m.MBE.toFixed(4), "NRMSE%", m.NRMSE_pct.toFixed(2), "Galat%", m.Galat_pct.toFixed(2),
  "d", m.d_Willmott.toFixed(4), "R2", m.R2.toFixed(4), "NSE", m.NSE.toFixed(4),
  "corr", m.korelasi.toFixed(4)
].join(" ") : "-";

console.log("\n=== Metrik KALIBRASI (6 tahun) ===");
console.log(fmt(K.kal.metrik));
console.log("\n=== Metrik LOO-CV (out-of-sample) ===");
console.log(fmt(K.loo.metrik));
console.log("\n=== Validasi out-of-sample (2014, 2018, 2022) ===");
console.log(fmt(K.val.metrik));
console.log("\n=== Outlier 2020 & 2023 (tidak dipakai kalibrasi) ===");
for (const o of K.outlier.rows) {
  console.log(o.Tahun, "pred", o.pred.toFixed(4), "obs", o.Produktivitas_BPS, "galat%", ((o.pred - o.Produktivitas_BPS) / o.Produktivitas_BPS * 100).toFixed(3));
}
console.log(fmt(K.outlier.metrik));

// ---- analisis penguatan: interval, sensitivitas, validasi maju, uji varian ----
console.log("\n=== Interval prediksi 95% (rata-rata prediksi tahun validasi) ===");
console.log("nilai", K.pi.nilai.toFixed(3), "±", K.pi.half.toFixed(3),
  "→", K.pi.low.toFixed(3), "…", K.pi.high.toFixed(3), "| t", K.pi.t, "df", K.pi.df, "RMSE_LOO", K.pi.rmse.toFixed(4));

console.log("\n=== Sensitivitas (tanpa satu tahun) ===");
console.log("Kalibrasi semua :", fmt(K.sensitivitas.kal.semua));
console.log("LOO semua       :", fmt(K.sensitivitas.loo.semua));
const sYears = [...new Set([K.sensitivitas.yGalat, K.sensitivitas.yHasil])].filter(y => y != null);
for (const y of sYears) {
  console.log(`Kalibrasi -${y} :`, fmt(K.sensitivitas.kal["tanpa" + y]));
  console.log(`LOO -${y}       :`, fmt(K.sensitivitas.loo["tanpa" + y]));
}
console.log("tahun paling berpengaruh: galat", K.sensitivitas.yGalat, "· hasil", K.sensitivitas.yHasil);

console.log("\n=== Validasi maju (latih sebelum t, uji t) ===");
for (const r of K.forward.rows) {
  console.log(r.Tahun, "obs", r.obs.toFixed(2), "pred", r.pred.toFixed(3),
    "galat", r.galat_pct.toFixed(1) + "%", "| n_latih", r.n_train, "rue", r.rue, "geser", r.offsetTanam);
}
console.log("ringkas:", fmt(K.forward.metrik));

console.log("\n=== Uji varian (LOO-CV) ===");
for (const v of K.varian) console.log(v.kode.padEnd(12), fmt(v.metrik));

// ---- validasi multi-tahun: blocked CV & skill vs baseline ----
console.log("\n=== Validasi blok (multi-tahun, out-of-sample) ===");
for (const b of K.blok) {
  console.log(`Blok ${b.ukuran} tahun: n ${b.metrik.n} | RMSE ${b.metrik.RMSE.toFixed(3)} | MAE ${b.metrik.MAE.toFixed(3)} | MBE ${b.metrik.MBE.toFixed(3)} | NRMSE ${b.metrik.NRMSE_pct.toFixed(1)}% | R2 ${b.metrik.R2.toFixed(3)} | d ${b.metrik.d_Willmott.toFixed(3)}`);
  console.log("  blok:", JSON.stringify(b.blok));
}
console.log("\n=== Skill vs baseline (tahun sama, n=" + K.baseline.n + ") ===");
for (const r of K.baseline.rows) {
  console.log(r.kode.padEnd(12), `n ${r.metrik.n} | RMSE ${r.metrik.RMSE.toFixed(3)} | R2 ${r.metrik.R2.toFixed(3)} | selisih RMSE ${r.selisih_pct.toFixed(1)}%`);
}

// ---- P2: uji signifikansi, risiko iklim 30 tahun, prakiraan iklim normal ----
console.log("\n=== Uji pasangan proses vs klimatologi (LOO) ===");
console.log(K.ujiKlimatologi
  ? `n ${K.ujiKlimatologi.n} | RMSE proses ${K.ujiKlimatologi.rmseA.toFixed(4)} vs klimatologi ${K.ujiKlimatologi.rmseB.toFixed(4)} | t ${K.ujiKlimatologi.t.toFixed(3)} | p ${K.ujiKlimatologi.p.toFixed(3)} | p_boot ${K.ujiKlimatologi.pBoot.toFixed(3)}`
  : "TIDAK TERSEDIA");

console.log("\n=== Risiko iklim 30 tahun (simulasi, bukan validasi BPS) ===");
if (K.risiko) {
  const s = K.risiko.stat;
  console.log("tahun", K.risiko.rows[0].Tahun, "-", K.risiko.rows.at(-1).Tahun, "| n", s.n);
  console.log(`mean ${s.mean.toFixed(3)} sd ${s.sd.toFixed(3)} min ${s.min.toFixed(3)} p10 ${s.p10.toFixed(3)} median ${s.median.toFixed(3)} p90 ${s.p90.toFixed(3)} max ${s.max.toFixed(3)}`);
  console.log("outlier ditandai:", K.risiko.rows.filter(r => r.outlier).map(r => r.Tahun).join(", ") || "-");
} else console.log("TIDAK TERSEDIA");

console.log("\n=== Uji prakiraan iklim normal (ex-ante, tanpa cuaca tahun uji) ===");
if (K.prakiraan) {
  for (const r of K.prakiraan.rows) {
    console.log(r.Tahun, "obs", r.obs.toFixed(2), "prakiraan", r.pred.toFixed(2),
      "galat", r.galat_pct.toFixed(1) + "%", "| n_latih", r.n_train, "n_iklim", r.n_klimatologi);
  }
  console.log("ringkas:", fmt(K.prakiraan.metrik));
} else console.log("TIDAK TERSEDIA");

// ---- uji lapis skenario: konservasi massa & arah respons ----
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

const m = K.kal.metrik, ml = K.loo.metrik, mv = K.val.metrik;
const s = K.sensitivitas, f = K.forward, vars = K.varian, pi = K.pi;
const risk = K.risiko, pra = K.prakiraan, uji = K.ujiKlimatologi;
const blok = K.blok, base = K.baseline;
const vProses = vars.find(v => v.kode === "proses");
const vKlim = vars.find(v => v.kode === "klimatologi");
const hujanV = vars.find(v => v.kode === "hujan");
const luasV = vars.find(v => v.kode === "luas");
const pass = okMass && same &&
  // analisis penguatan tersedia dan konsisten
  !!s && !!f && !!vars && !!pi && !!vProses && !!vKlim &&
  f.rows.length === 3 &&
  Math.abs(pi.half - 0.841) < 0.01 && pi.df === 4 && pi.t === 2.776 &&
  Math.abs(pi.low - 5.373) < 0.01 && Math.abs(pi.high - 7.055) < 0.01 &&
  !!K.piKonservatif &&
  Math.abs(K.piKonservatif.half - 1.304) < 0.01 &&
  Math.abs(K.piKonservatif.low - 4.910) < 0.01 && Math.abs(K.piKonservatif.high - 7.518) < 0.01 &&
  s.yGalat === 2016 && s.yHasil === 2019 &&
  Math.abs(s.loo.tanpa2016.R2 - 0.751) < 0.01 &&
  Math.abs(s.loo.tanpa2019.R2 - 0.398) < 0.01 &&
  Math.abs(s.kal.tanpa2016.R2 - 0.825) < 0.01 &&
  Math.abs(s.kal.tanpa2019.R2 - 0.577) < 0.01 &&
  Math.abs(f.metrik.RMSE - 0.1007) < 0.01 &&
  Math.abs(f.metrik.R2 - 0.9518) < 0.01 &&
  Math.abs(vProses.metrik.RMSE - 0.3030) < 0.01 &&
  Math.abs(vKlim.metrik.RMSE - 0.5058) < 0.01 &&
  // sensitivitas skema: hasil bergantung tahun yang masuk
  Array.isArray(K.skema) && K.skema.length === 3 &&
  Math.abs(K.skema[0].loo.R2 - 0.4833) < 0.01 &&
  Math.abs(K.skema[1].loo.R2 - (-0.3740)) < 0.01 &&
  Math.abs(K.skema[2].loo.R2 - (-1.2567)) < 0.01 &&
  // kestabilan split: 27 berstrata + 84 semua, median, bukan cherry-picking
  !!K.stabilitas && K.stabilitas.nTahun === 9 &&
  K.stabilitas.tercile.map(g => g.label).join(",") === "Bawah,Tengah,Atas" &&
  K.stabilitas.tercile.map(g => g.tahun.join(",")).join("|") === "2017,2021,2014|2018,2016,2011|2015,2019,2022" &&
  Math.abs(K.stabilitas.tercile[0].bpsMin - 5.321) < 0.01 &&
  Math.abs(K.stabilitas.tercile[2].bpsMax - 6.801) < 0.01 &&
  K.stabilitas.semua.n === 84 && K.stabilitas.strat.n === 27 &&
  Math.abs(K.stabilitas.semua.r2.median - 0.4121) < 0.01 &&
  Math.abs(K.stabilitas.strat.r2.median - 0.5015) < 0.01 &&
  Math.abs(K.stabilitas.semua.rmse.median - 0.2364) < 0.01 &&
  Math.abs(K.stabilitas.strat.rmse.median - 0.2328) < 0.01 &&
  K.stabilitas.semua.negatif === 24 && K.stabilitas.strat.negatif === 4 &&
  K.stabilitas.terpilih.test.join(",") === "2014,2018,2022" &&
  Math.abs(K.stabilitas.terpilih.r2 - 0.8350) < 0.01 &&
  Math.abs(K.stabilitas.terpilih.rmse - 0.1954) < 0.01 &&
  K.stabilitas.terpilih.rankR2 === 19 && K.stabilitas.terpilih.rankRMSE === 12 &&
  // P2: panel 30 tahun, uji prakiraan iklim normal, uji signifikansi
  !!risk && !!pra && !!uji &&
  risk.rows.length === 30 && risk.rows[0].Tahun === 1996 && risk.rows.at(-1).Tahun === 2025 &&
  risk.rows.every(r => isFinite(r.pred)) &&
  risk.rows.filter(r => r.outlier).length === 2 &&
  risk.rows.filter(r => r.outlier).map(r => r.Tahun).join(",") === "2020,2023" &&
  Math.abs(risk.stat.median - 6.109) < 0.01 &&
  Math.abs(risk.stat.p10 - 4.563) < 0.01 &&
  Math.abs(risk.stat.p90 - 6.943) < 0.01 &&
  pra.rows.length === 3 && pra.rows.every(r => r.n_train >= 3 && r.n_klimatologi >= 10) &&
  Math.abs(pra.metrik.RMSE - 2.1250) < 0.01 &&
  Math.abs(pra.metrik.R2 - (-20.4548)) < 0.05 &&
  Math.abs(uji.p - 0.2302) < 0.01 &&
  Math.abs(uji.pBoot - 0.9274) < 0.02 &&
  Math.abs(uji.rmseA - 0.3030) < 0.01 && Math.abs(uji.rmseB - 0.5058) < 0.01 &&
  uji.p > 0.05 &&
  // validasi multi-tahun & skill vs baseline
  Array.isArray(blok) && blok.length === 2 &&
  blok[0].ukuran === 2 && blok[0].rows.length === 6 &&
  blok[1].ukuran === 3 && blok[1].rows.length === 6 &&
  Math.abs(blok[0].metrik.RMSE - 0.3506) < 0.01 &&
  Math.abs(blok[0].metrik.R2 - 0.3083) < 0.02 &&
  Math.abs(blok[1].metrik.RMSE - 0.2555) < 0.01 &&
  Math.abs(blok[1].metrik.R2 - 0.6327) < 0.02 &&
  !!base && base.n === 3 && base.rows.length === 4 &&
  Math.abs(base.rows[0].metrik.RMSE - 0.1007) < 0.01 &&
  Math.abs(base.rows[0].metrik.R2 - 0.9518) < 0.02 &&
  Math.abs(base.rows[1].metrik.RMSE - 0.6355) < 0.01 &&
  Math.abs(base.rows[2].metrik.RMSE - 0.9203) < 0.01 &&
  Math.abs(base.rows[3].metrik.RMSE - 0.6428) < 0.01 &&
  vProses.metrik.RMSE < vKlim.metrik.RMSE &&
  // kovariat tahun/luas tidak menang berarti (bukti overfit)
  vars.find(v => v.kode === "tahun").metrik.RMSE > vProses.metrik.RMSE &&
  luasV.metrik.RMSE > vProses.metrik.RMSE - 0.01 &&
  // hujan musim tidak memperbaiki LOO secara berarti
  Math.abs(hujanV.metrik.RMSE - vProses.metrik.RMSE) < 0.01 &&
  // kalibrasi & validasi dasar: 6 kalibrasi, 3 validasi, 2 outlier
  K.tahunKalibrasi.length === 6 &&
  !K.tahunKalibrasi.includes(2023) && !K.tahunKalibrasi.includes(2020) &&
  !K.tahunKalibrasi.includes(2024) &&
  K.tahunValidasi.length === 3 &&
  K.tahunValidasi.join(",") === "2014,2018,2022" &&
  K.tahunOutlier.length === 2 && K.tahunOutlier.includes(2020) && K.tahunOutlier.includes(2023) &&
  !("uji" in K) &&
  Math.abs(K.kalibrasi.rue - 1.52) < 0.02 &&
  K.kalibrasi.offsetTanam === 3 &&
  Math.abs(m.RMSE - 0.2555) < 0.01 &&
  Math.abs(m.MAE - 0.2061) < 0.01 &&
  Math.abs(m.MSE - 0.0653) < 0.01 &&
  Math.abs(m.Galat_pct - 3.38) < 0.1 &&
  Math.abs(m.d_Willmott - 0.9187) < 0.01 &&
  Math.abs(m.R2 - 0.6327) < 0.01 &&
  Math.abs(mv.RMSE - 0.1954) < 0.01 &&
  Math.abs(mv.MAE - 0.1901) < 0.01 &&
  Math.abs(mv.R2 - 0.8350) < 0.01 &&
  Math.abs(ml.RMSE - 0.3030) < 0.01 &&
  Math.abs(ml.d_Willmott - 0.8922) < 0.01 &&
  Math.abs(ml.R2 - 0.4833) < 0.01;
console.log("\n==== " + (pass ? "SEMUA UJI LULUS" : "ADA UJI GAGAL") + " ====");
process.exit(pass ? 0 : 1);
