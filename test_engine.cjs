// Verifikasi numerik pelari proyeksi monsunal (M0-M4) + kontrol kekekalan massa
const fs = require("fs");
const E = require("./sim_engine.js");

const raw = fs.readFileSync("./weather_data.js", "utf8");
let arrStr = raw.slice(raw.indexOf("WEATHER_DATA") + 12).trim();
arrStr = arrStr.slice(arrStr.indexOf("["), arrStr.lastIndexOf("]") + 1)
  .replace(/,\s*\]/g, "]");       // buang trailing comma
const rows = JSON.parse(arrStr)
  .map(r => ({ tgl: r[0], suhu: r[1], rh: r[2], ch: r[3], angin: r[4], ssrd_mj: r[5], lama: r[6] }));

const prep = E.preprocessWeather(rows);
const params = E.defaultParams();
const tgl = new Date(Date.UTC(2024, 2, 1));
const { hasil, ringkas } = E.jalankanProyeksi(prep, params, tgl);

// [Umur_Panen, Anthesis, Total_CH, Total_ETc, Total_ETa, WDF, LAI_maks, Hari_Panas, BK, Segar, dPct]
const REF = {
  M0: [53, 22, 636.1, 169.5, 157.8, 0.881, 2.271, 14, 0.787, 7.87, 0],
  M1: [51, 21, 608.0, 164.8, 152.5, 0.872, 2.141, 22, 0.752, 7.52, -4.5],
  M2: [50, 21, 595.3, 160.3, 147.4, 0.867, 2.254, 24, 0.730, 7.30, -7.2],
  M3: [49, 20, 581.4, 154.7, 141.1, 0.862, 2.312, 23, 0.793, 7.93, 0.7],
  M4: [46, 19, 547.5, 145.9, 132.3, 0.851, 2.212, 21, 0.651, 6.51, -17.3]
};
const TOL = [0, 0, 0.051, 0.051, 0.051, 0.0011, 0.0011, 0, 0.0011, 0.011, 0.15];

let ok = true;
for (const rk of ringkas) {
  if (rk.gagal) { console.log(rk.Kode, "GAGAL:", rk.alasan); ok = false; continue; }
  const got = [rk.Umur_Panen_HST, rk.Anthesis_HST, rk.Total_CH_mm, rk.Total_ETc_mm, rk.Total_ETa_mm,
               rk.Rerata_WDF, rk.LAI_maks, rk.Hari_Panas, rk.ProdPolong_tonBK_ha, rk.ProdPolong_tonSegar_ha, rk.Perubahan_Hasil_pct];
  const ref = REF[rk.Kode];
  const match = got.every((v, i) => Math.abs(v - ref[i]) <= TOL[i]);
  if (!match) ok = false;
  console.log(rk.Kode, match ? "OK " : "BEDA", "got:", got.join(" "), "| ref:", ref.join(" "));
}

console.log("---- kontrol konservasi massa ----");
for (const rk of ringkas) {
  if (rk.gagal) continue;
  const bersih = rk.maksResiduAir < 1e-9 && rk.maksResiduBiomassa < 1e-9;
  if (!bersih) ok = false;
  console.log(rk.Kode, bersih ? "OK " : "CEK", "residuAir", rk.maksResiduAir.toExponential(2), "residuBio", rk.maksResiduBiomassa.toExponential(2));
}

console.log("---- kontrol lapis opt & pelari ----");
const neutral = E.simulasiBuncis(prep, params, tgl, 0, 1, { dTmax: 0, dTmin: 0, djf: 1, jja: 1, co2: 402, heatStress: false });
const plain = E.simulasiBuncis(prep, params, tgl, 0, 1);
const ident = neutral.harian.at(-1).ProdPolong_tonBK_ha === plain.harian.at(-1).ProdPolong_tonBK_ha;
if (!ident) ok = false;
console.log("opt-netral == tanpa opt:", ident ? "OK" : "BEDA");
for (const [i, m] of E.MONSOON.entries()) {
  const manual = E.simulasiBuncis(prep, params, tgl, 0, 1, { dTmax: m.dTmax, dTmin: m.dTmin, djf: m.djf, jja: m.jja, co2: m.co2, heatStress: true });
  const sama = manual && hasil[i] && manual.harian.at(-1).ProdPolong_tonBK_ha === hasil[i].harian.at(-1).ProdPolong_tonBK_ha;
  if (!sama) ok = false;
  console.log(m.kode, "pelari == simulasi manual:", sama ? "OK" : "BEDA");
}
process.exit(ok ? 0 : 1);