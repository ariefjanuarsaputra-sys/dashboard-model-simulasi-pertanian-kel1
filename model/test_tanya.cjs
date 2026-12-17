// Uji asisten Tanya Model: basis pengetahuan, what-if (sim_engine live), fallback, markup.
// Jalankan dari folder model/:  node test_tanya.cjs
const fs = require("fs");
const vm = require("vm");
const path = require("path");

// Muat weather_data.js (tanpa module.exports) ke global agar otak what-if bisa menghitung.
const ctx = { console: console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "weather_data.js"), "utf8") + ";globalThis.__W = WEATHER_DATA;", ctx);
global.WEATHER_DATA = ctx.__W;

const KB = require("./tanya-kb.js");
const B = require("./tanya-brain.js");

let pass = 0, fail = 0;
function cek(nama, syarat, info) {
  if (syarat) { pass++; console.log("  PASS", nama); }
  else { fail++; console.log("  FAIL", nama, info === undefined ? "" : "-> " + info); }
}

console.log("=== 1. Integritas basis pengetahuan ===");
cek("KB punya >= 70 entri", KB.entri.length >= 70, KB.entri.length);
const idSet = new Set(KB.entri.map(e => e.id));
cek("id entri unik", idSet.size === KB.entri.length, KB.entri.length + " vs " + idSet.size);
const topikIds = new Set(KB.topik.map(t => t.id));
let topikSah = true, isiLengkap = true;
for (const e of KB.entri) {
  if (!topikIds.has(e.topik)) topikSah = false;
  if (!e.judul || !e.jawab || !Array.isArray(e.kunci) || !e.kunci.length) isiLengkap = false;
}
cek("semua entri punya topik valid", topikSah);
cek("semua entri punya judul, jawab, kunci", isiLengkap);
for (const t of KB.topik) {
  cek("topik " + t.id + " punya entri & contoh", t.contoh && t.contoh.length >= 2 && KB.entri.some(e => e.topik === t.id));
}

console.log("\n=== 2. Pertanyaan basic (basis pengetahuan) ===");
const kasusKB = [
  ["halo", "salam"],
  ["Kamu siapa?", "tentang-bot"],
  ["Dari mana jawaban bot ini?", "sumber-jawaban"],
  ["Kalau pertanyaannya di luar model?", "luar-cakupan"],
  ["Apa itu M0?", "m0"],
  ["Apa itu M4?", "m4"],
  ["Kenapa M4 paling rendah?", "kenapa-m4"],
  ["Kenapa M3 lebih tinggi dari M0?", "kenapa-m3"],
  ["Bandingkan M0 dan M4", "perbedaan-skenario"],
  ["Apa itu SSP dan RCP?", "ssp-rcp"],
  ["Bagaimana cara kerja model?", "tahapan-model"],
  ["Apa itu Thermal Unit 972 °C·hari?", "tu-972"],
  ["Apa itu WDF?", "neraca-air"],
  ["Model ini pakai machine learning?", "bukan-ml"],
  ["Data cuaca dari mana?", "sumber-cuaca"],
  ["Berapa hari data 2024?", "weather-data-2024"],
  ["Bagaimana menangani data hilang?", "kualitas-data"],
  ["Apakah pakai Open-Meteo?", "forecast"],
  ["Apakah forecast pakai prakiraan musiman?", "forecast"],
  ["Apakah data cuaca seluruhnya dari forecast?", "forecast"],
  ["Berapa hasil simulasi M0?", "hasil-default"],
  ["Kenapa angka dashboard beda dengan laporan?", "beda-live-laporan"],
  ["Kenapa 5,68 di laporan beda dengan 7,87?", "beda-live-laporan"],
  ["Berapa produktivitas BPS Magelang 2024?", "bps"],
  ["Apa itu kalibrasi?", "kalibrasi-apa"],
  ["Berapa RMSE dan R2 model?", "metrik-akurasi"],
  ["Apa itu LOO-CV?", "loo"],
  ["Kenapa R2 LOO lebih kecil?", "kenapa-r2-loo"],
  ["Outlier 2020 dan 2023 kenapa?", "outlier"],
  ["Berapa interval prediksi 95%?", "pi-95"],
  ["Apa saja tuas penyelamatan panen?", "penyelamatan"],
  ["Berapa dosis pupuk P optimum?", "pupuk-p"],
  ["Bagaimana Monte Carlo risiko?", "monte-carlo"],
  ["Apakah model memodelkan hama?", "hama-model"],
  ["Bagaimana skor kelayakan tanam?", "kelayakan-tanam"],
  ["Kapan mulsa disarankan menyala?", "saran-otomatis"],
  ["Apa kelebihan model ini?", "kelebihan-model"],
  ["Apa keunggulan model?", "kelebihan-model"],
  ["Kenapa model ini bagus?", "kelebihan-model"],
  ["Apa keterbatasan model?", "keterbatasan"],
  ["Apa kelebihan dan kekurangan model?", "keterbatasan"],
  ["Bisa dipakai di daerah lain?", "lokasi-lain"],
  ["Apakah hasilnya jaminan?", "jaminan"],
  ["Kenapa 2024 tidak dipakai kalibrasi?", "kenapa-2024"],
  ["halo, apa itu M4?", "m4"]
];
for (const [q, id] of kasusKB) {
  const r = B.jawab(q);
  cek('"' + q + '" -> ' + id, r.jenis === "kb" && r.id === id, r.jenis + " " + (r.id || r.judul || ""));
}

console.log("\n=== 2b. Isi jawaban forecast & kelebihan ===");
const rFc = B.jawab("Apakah forecast pakai prakiraan musiman?");
cek("jawaban forecast menyebut Seasonal Forecast API", rFc.jawab.indexOf("Seasonal Forecast API") >= 0);
cek("jawaban forecast menyebut model ECMWF SEAS5", rFc.jawab.indexOf("SEAS5") >= 0);
cek("jawaban forecast menyebut horizon 215 hari ≈ 7 bulan", rFc.jawab.indexOf("215") >= 0 && rFc.jawab.indexOf("7 bulan") >= 0);
cek("jawaban forecast menegaskan tanpa klimatologi ERA5-Land lanjutan", rFc.jawab.indexOf("tanpa klimatologi ERA5-Land") >= 0);
cek("jawaban forecast jujur soal belum dikoreksi bias", rFc.jawab.indexOf("belum dikoreksi bias") >= 0);
const rKb = B.jawab("Apa kelebihan model ini?");
cek("jawaban kelebihan menyebut berbasis proses", rKb.jawab.indexOf("Berbasis proses") >= 0);
cek("jawaban kelebihan menyebut kalibrasi & validasi BPS", rKb.jawab.indexOf("kalibrasi n=6") >= 0 && rKb.jawab.indexOf("validasi n=3") >= 0);
cek("jawaban kelebihan menyebut LOO vs baseline", rKb.jawab.indexOf("0,303") >= 0 && rKb.jawab.indexOf("klimatologi 0,506") >= 0);
cek("jawaban kelebihan jujur menyebut keterbatasan", rKb.jawab.indexOf("keterbatasan") >= 0);
cek("jawaban kelayakan tanam menyebut Seasonal Forecast API", B.jawab("Bagaimana skor kelayakan tanam?").jawab.indexOf("Seasonal Forecast API") >= 0);

console.log("\n=== 3. What-if terhitung (harus cocok dengan sim_engine live) ===");
function cekWhatIf(q, target, umur, extra) {
  const r = B.jawab(q);
  const d = r.data && r.data.hasil;
  cek('"' + q + '" jenis whatif', r.jenis === "whatif" && d, r.jenis + " " + (r.judul || ""));
  if (!d) return;
  cek('"' + q + '" hasil ~ ' + target.toFixed(2), Math.abs(d.hasil - target) < 0.02, d.hasil);
  if (umur != null) cek('"' + q + '" umur ' + umur + " HST", d.umur === umur, d.umur);
  if (extra) extra(r, d);
  cek('"' + q + '" jawab memuat angka', r.jawab.indexOf(target.toFixed(2).replace(".", ",") + " t/ha") >= 0);
  cek('"' + q + '" jawab memuat asumsi & konteks', r.jawab.indexOf("Asumsi:") >= 0 && r.konteks === true);
}
cekWhatIf("Kalau suhu naik 2 °C?", 5.20, 48);
cekWhatIf("Kalau CO2 600 ppm?", 10.09, 53);
cekWhatIf("Kalau CO2 600 ppm dan suhu naik 2 derajat?", 7.15, 48);
cekWhatIf("Kalau tanam mundur 15 hari?", 5.62, 53, (r, d) => {
  cek("WDF whatif tanam mundur ~0,747", Math.abs(d.wdf - 0.747) < 0.001, d.wdf);
});
cekWhatIf("Kalau pakai irigasi?", 8.66, 53, (r, d) => {
  cek("SI-A total irigasi 120 mm", d.irigasi === 120, d.irigasi);
  cek("jawab sebut SI-A", r.jawab.indexOf("SI-A") >= 0);
});
cekWhatIf("Kalau irigasi saat berbunga?", 8.50, 53, (r, d) => {
  cek("SI-B total irigasi 300 mm", d.irigasi === 300, d.irigasi);
});
cekWhatIf("Kalau tanam mundur 7 hari?", 8.40, 53);
cekWhatIf("Kalau suhu turun 1 derajat?", 8.84, 56);
cekWhatIf("Kalau CO2 naik 100 ppm?", 9.02, 53, (r, d) => {
  cek("delta CO2 100 -> 502 ppm", r.data.konfigurasi.co2 === 502, r.data.konfigurasi.co2);
});
cekWhatIf("kalau tanam 1 april?", 2.60, 53);

// kasus gagal yang harus dijawab jujur
const maju = B.jawab("Kalau tanam maju 15 hari?");
cek("tanam maju 15 hari -> whatif error awal", maju.jenis === "whatif" && maju.data && maju.data.error === "awal" && maju.jawab.indexOf("1 Maret 2024") >= 0, maju.jenis + " " + (maju.data && maju.data.error));
const juli = B.jawab("Kalau tanam 1 juli?");
cek("tanam 1 juli -> tidak matang (error gagal)", juli.jenis === "whatif" && juli.data && juli.data.error === "gagal" && juli.jawab.indexOf("tidak mencapai kemasakan") >= 0, juli.jenis + " " + (juli.data && juli.data.error));
const suhu30 = B.jawab("kalau suhu 30 derajat?");
cek("suhu absolut 30 derajat -> whatif-gagal jujur", suhu30.jenis === "whatif-gagal" && suhu30.jawab.indexOf("rentang what-if") >= 0, suhu30.jenis);
const co2Hi = B.jawab("kalau co2 2000 ppm?");
cek("CO2 2000 ppm -> whatif-gagal jujur", co2Hi.jenis === "whatif-gagal" && co2Hi.jawab.indexOf("280") >= 0, co2Hi.jenis);

console.log("\n=== 4. Fallback jujur (di luar cakupan) ===");
const kasusFallback = [
  "resep masak buncis",
  "berapa harga buncis di pasar?",
  "siapa presiden indonesia",
  "cara membuat pupuk kompos dari sekam",
  "jelaskan teori relativitas"
];
for (const q of kasusFallback) {
  const r = B.jawab(q);
  cek('"' + q + '" -> fallback', r.jenis === "fallback" && r.jawab.indexOf("tidak akan mengarang") >= 0, r.jenis + " " + (r.id || r.judul || ""));
}

console.log("\n=== 5. Semua chip contoh & populer bisa dijawab ===");
const semuaChip = [].concat(KB.populer || []);
for (const t of KB.topik) for (const c of (t.contoh || [])) semuaChip.push(c);
for (const q of semuaChip) {
  const r = B.jawab(q);
  cek('"' + q + '" tidak jatuh ke fallback', r.jenis !== "fallback" && r.jenis !== "kosong", r.jenis + " " + (r.id || r.judul || ""));
}

console.log("\n=== 6. Markup & utilitas ===");
const html = B.renderMarkup("**Tebal** dan `kode`\n\n- satu\n- dua\n\nParagraf <b>aman</b>");
cek("bold dirender", html.indexOf("<b>Tebal</b>") >= 0);
cek("code dirender", html.indexOf("<code>kode</code>") >= 0);
cek("daftar dirender", html.indexOf("<ul><li>satu</li><li>dua</li></ul>") >= 0);
cek("HTML mentah di-escape", html.indexOf("&lt;b&gt;aman&lt;/b&gt;") >= 0);
cek("normalisasi CO2 subscript", B.normal("Kalau CO₂ 600 ppm?") === "kalau co2 600 ppm");
const kosong = B.jawab("   ");
cek("pertanyaan kosong -> kosong", kosong.jenis === "kosong");

console.log("\n=== 7. Integrasi forecast musiman di dashboard ===");
const appSrc = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
const htmlSrc = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
cek("app.js memakai endpoint seasonal", appSrc.indexOf("seasonal-api.open-meteo.com/v1/seasonal") >= 0);
cek("app.js memakai model SEAS5 ensemble mean", appSrc.indexOf("ecmwf_seas5_ensemble_mean") >= 0);
cek("app.js tidak lagi memakai /v1/forecast", appSrc.indexOf("api.open-meteo.com/v1/forecast") < 0);
cek("app.js tidak lagi memakai rowsHybrid", appSrc.indexOf("rowsHybrid") < 0);
cek("app.js memakai cache buncis_fc_seasonal", appSrc.indexOf("buncis_fc_seasonal") >= 0);
cek("index.html menyebut SEAS5 & 215 hari", htmlSrc.indexOf("SEAS5") >= 0 && htmlSrc.indexOf("215 hari") >= 0);
cek("index.html tombol CSV 215 hari", htmlSrc.indexOf("forecast_musiman_215hari.csv") >= 0);
cek("index.html tidak lagi menyebut forecast_7hari.csv", htmlSrc.indexOf("forecast_7hari.csv") < 0);

console.log("\n==== " + (fail === 0 ? "SEMUA UJI LULUS (" + pass + " cek)" : "ADA UJI GAGAL: " + fail + " gagal, " + pass + " lulus") + " ====");
process.exit(fail === 0 ? 0 : 1);
