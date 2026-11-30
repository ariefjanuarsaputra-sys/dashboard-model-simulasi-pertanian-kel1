/* ============================================================================
 * MESIN SIMULASI BUNCIS (Phaseolus vulgaris L.) - Port presisi Skenario_Iklim.R
 * Struktur: [0] Konstanta & Parameter | [1] Pra-pemrosesan Cuaca (Tahap 0)
 * [2] Fenologi TU 5 Fase (Tahap 1) | [3] Loop Harian (Tahap 2-3)
 * [4] Ringkasan Skenario (Tahap 5)
 * ========================================================================== */
"use strict";

/* ---------- [0] PARAMETER TERKALIBRASI MAGELANG (Spesifikasi 3.1) ---------- */
function defaultParams() {
  return {
    Lat: -7.731,            // [PUSTAKA][KONVERSI] Stamet DIY WMO 96851, derajat desimal
    Alt: 450,               // [PUSTAKA] Jurnal Untidar, mdpl
    tinggi_angin: 2,        // [ASUMSI] anemometer standar FAO-56 (m)
    k: 0.63,                // [PUSTAKA] Manshuri et al. 2015
    sla: 250,               // [PUSTAKA] SLA buncis 250 cm2/g (rentang 200-300; kanopi lebih tipis saat vegetatif)
    rue: 1.8,               // [PUSTAKA] RUE buncis 1.5-2.2 g/MJ radiasi global (ditala ke potensi agro)
    tb: 6.8,                // [PUSTAKA] Ferreira et al. 1997
    tu: [76, 306, 79, 392, 119], // [PUSTAKA] Dapaah et al. 1999 + Skripsi IPB 2024
    kg: 0.32,               // [PUSTAKA] Amthor 2000; identik skripsi IPB 2024 (Handoko 1994)
    km: [0.031, 0.031, 0.031, 0.031], // [PUSTAKA] Iesel & Seymour 2000 (Handoko 1994): km pemeliharaan 0,031/hari @ 20 C
    t_ref_rm: 20,           // [PUSTAKA] suhu referensi respirasi pemeliharaan Q10 = 2^((T-20)/10) (Handoko 1994)
    LAI_awal: 0.15, wbatang_awal: 6.0, wakar_awal: 3.0, // [ASUMSI] kondisi 1 HST
    kadar_air_polong: 0.90, // [PUSTAKA] kadar air polong buncis segar 90% (bobot kering 10%)
    target_bps_segar: 7.00,  // [PUSTAKA][KONVERSI] BPS 64.004 kw / 914 ha
    partisi: [               // [ASUMSI] matriks 5x4 (daun,batang,akar,polong); fase 5 = senesens (daun dialihkan ke polong)
      [0.62, 0.22, 0.16, 0.00],
      [0.62, 0.27, 0.11, 0.00],
      [0.50, 0.32, 0.10, 0.08],
      [0.36, 0.30, 0.10, 0.24],
      [0.12, 0.28, 0.10, 0.50]
    ],
    KATawal: 0.25, TLP: 0.15, KL: 0.38, // [PUSTAKA][KONVERSI] fraksi volume
    Zr: 300,              // [ASUMSI] zona akar efektif KONSTAN 300 mm sepanjang simulasi (tanpa dinamika kedalaman akar per fase)
    slope_deg: 26,        // [PUSTAKA] kemiringan lahan dalam DERAJAT (26 deg ~ kelandaian 48,8%); konteks lahan, bukan pengali runoff
    runoff_frac: 0.35,    // [ASUMSI] fraksi limpasan TETAP 0.35 sepanjang musim (praktik konvensional); tidak diturunkan dari slope
    coef_Ic: 1.00,        // [PUSTAKA] Zinke 1967 (LAI<=3)
    Ic_maks: 1.27,        // [PUSTAKA] mm/hari (LAI>3)
    kc_fase: [0.50, 0.80, 1.05, 1.05, 0.90], // [PUSTAKA] FAO-56 5 fase
    U: 12.0,              // [PUSTAKA] Ritchie tahap-1 (mm)
    alpha: 5.08,          // [PUSTAKA] Ritchie tahap-2 (mm/hari^0.5)
    reset_hujan: 5.0      // [ASUMSI] mm infiltrasi reset Ritchie
  };
}

/* ---------- [0c] LAPIS SKENARIO PROYEKSI (kerangka Change Factor monsunal) ---------- */
/* [PUSTAKA] Matriks ΔTmax/ΔTmin, anomali hujan DJF/JJA, dan konsentrasi CO2 per horizon.
 * Downscaling memakai Change Factor musim (bukan Delta Method tunggal) karena sinyal
 * pemanasan di Magelang asimetris: Tmin naik lebih cepat daripada Tmax. */
const CO2_ACUAN = 402.0;   // ppm, baseline historis 1984-2014
const DTR_ASUMSI = 8.5;    // [ASUMSI] rentang suhu harian (Tmax-Tmin) dataran tinggi Magelang
const T_CRIT_PANAS = 30.0; // [PUSTAKA] ambang gugur bunga/polong buncis (°C, Tmax harian)

const MONSOON = [
  { kode: "M0", nama: "M0-Base", periode: "Historis 1984–2014", jalur: "Baseline",        dTmax: 0.00, dTmin: 0.00, djf: 1.00, jja: 1.00, co2: 402.0 },
  { kode: "M1", nama: "M1-Near", periode: "2030s",            jalur: "SSP2-4.5 / RCP4.5", dTmax: 0.53, dTmin: 0.70, djf: 1.10, jja: 0.90, co2: 446.5 },
  { kode: "M2", nama: "M2-Mid",  periode: "2050s",            jalur: "SSP2-4.5 / RCP4.5", dTmax: 0.85, dTmin: 1.13, djf: 1.15, jja: 0.80, co2: 501.8 },
  { kode: "M3", nama: "M3-High", periode: "2070s",            jalur: "SSP2-4.5 / RCP8.5", dTmax: 1.39, dTmin: 1.60, djf: 1.20, jja: 0.75, co2: 602.0 },
  { kode: "M4", nama: "M4-Extr", periode: "2080s",            jalur: "SSP5-8.5 / RCP8.5", dTmax: 2.87, dTmin: 3.39, djf: 1.20, jja: 0.70, co2: 702.0 }
];
const CO2_LEVELS = [402, 502, 602, 702];   // ppm, lapis faktorial
const T_LEVELS = [0, 1, 2, 3];             // °C, lapis faktorial (tipping point > +2 °C)
const TANAM_OFFSET = [
  { kode: "SSD−15", nama: "15 hari lebih awal", off: -15 },
  { kode: "SSD",    nama: "Tanggal tanam standar", off: 0 },
  { kode: "SSD+15", nama: "15 hari lebih lambat", off: 15 }
];
const PROTOKOL_AIR = [
  { kode: "RF",   nama: "Tadah hujan",            jenis: null, detail: "Tanpa irigasi tambahan" },
  { kode: "SI-A", nama: "Irigasi terjadwal",      jenis: "A",  detail: "40 mm tiap 8 hari sejak 30 HST sampai matang" },
  { kode: "SI-B", nama: "Irigasi fase kritis",    jenis: "B",  detail: "100 mm × 3, interval 10 hari sejak awal bunga" }
];
/* Bulan DJF (Nov–Feb) dan JJA (Mei–Agu); bulan transisi tidak diubah [ASUMSI]. */
function faktorMusim(bulan0, djf, jja) {
  if (bulan0 === 10 || bulan0 === 11 || bulan0 === 0 || bulan0 === 1) return djf;
  if (bulan0 >= 4 && bulan0 <= 7) return jja;
  return 1;
}
function normalisasiOpt(o) {
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const co2 = Math.min(1200, Math.max(280, num(o.co2, CO2_ACUAN)));
  const gain = Math.min(2, Math.max(0, num(o.co2Gain, 1)));
  const dC = (co2 - CO2_ACUAN) * gain;
  return {
    dTmax: num(o.dTmax, 0), dTmin: num(o.dTmin, 0),
    djf: Math.min(2, Math.max(0, num(o.djf, 1))), jja: Math.min(2, Math.max(0, num(o.jja, 1))),
    co2, co2Gain: gain,
    // [ASUMSI] respons C3 linear: RUE +0,075%/ppm, conductance stomata (Kc) -0,030%/ppm
    fRUE: Math.max(0.5, 1 + 0.00075 * dC),
    fKc: Math.max(0.70, 1 - 0.00030 * dC),
    irigasi: o.irigasi === "A" || o.irigasi === "B" ? o.irigasi : null,
    heatStress: !!o.heatStress,
    tCrit: num(o.tCrit, T_CRIT_PANAS),
    dtr: Math.max(2, num(o.dtr, DTR_ASUMSI))
  };
}

/* ---------- [0b] GUARD PARAMETER: batasi nilai agar biomassa/air tidak negatif ---------- */
function sanitizeParams(params) {
  const P = JSON.parse(JSON.stringify(params));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, isFinite(x) ? x : a));
  // matriks partisi: fraksi wajib [0,1] dan jumlah baris = 1 (kekekalan massa biomassa)
  P.partisi = (P.partisi || []).map((row, i) => {
    const r = (row || []).slice(0, 4).map(v => clamp(v, 0, 1));
    while (r.length < 4) r.push(0);
    const sum = r.reduce((a, b) => a + b, 0);
    return sum > 1e-9 ? r.map(v => v / sum) : defaultParams().partisi[i];
  });
  while (P.partisi.length < 5) P.partisi.push(defaultParams().partisi[P.partisi.length]);
  P.partisi = P.partisi.slice(0, 5);
  P.kadar_air_polong = clamp(P.kadar_air_polong, 0.80, 0.97); // batas fisik kadar air polong segar
  P.runoff_frac = clamp(P.runoff_frac, 0, 1);
  P.rue = Math.max(0, P.rue); P.sla = Math.max(1, P.sla);
  if (!Array.isArray(P.km)) P.km = [P.km, P.km, P.km, P.km];
  P.km = P.km.slice(0, 4).map(v => Math.max(0, isFinite(v) ? v : 0));
  while (P.km.length < 4) P.km.push(P.km[P.km.length - 1] || 0.025);
  P.t_ref_rm = isFinite(P.t_ref_rm) ? P.t_ref_rm : 25;
  P.Zr = Math.max(10, P.Zr); P.U = Math.max(0, P.U); P.alpha = Math.max(0, P.alpha);
  P.kc_fase = P.kc_fase.map(v => Math.max(0, v));
  P.tu = P.tu.map(v => Math.max(1, v));
  P.LAI_awal = Math.max(0.01, P.LAI_awal);
  P.KL = clamp(P.KL, 0.05, 0.6); P.TLP = clamp(P.TLP, 0.01, P.KL - 0.01);
  P.KATawal = clamp(P.KATawal, P.TLP, P.KL);
  return P;
}

/* ---------- [1] PRA-PEMROSESAN CUACA (Tahap 0, setara baca_data_cuaca) ---------- */
const MISSING_TOKENS = ["", "-", "NA", "NaN", "8888", "9999", "8888.0", "9999.0"];

function parseTanggal(v) {
  if (v instanceof Date && !isNaN(v)) return v;
  // Serial Excel (1900 date system, origin 1899-12-30)
  if (typeof v === "number" && isFinite(v) && v > 20000 && v < 60000) {
    return new Date(Date.UTC(1899, 11, 30) + v * 86400000);
  }
  const s = String(v == null ? "" : v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return null;
}

function toNum(v) {
  if (typeof v === "number") return isFinite(v) ? v : NaN;
  const s = String(v == null ? "" : v).trim();
  if (MISSING_TOKENS.includes(s)) return NaN;
  const n = parseFloat(s.replace(/,/g, "."));
  return isFinite(n) ? n : NaN;
}

function getCol(row, names) {
  for (const key of Object.keys(row)) {
    const k = key.toLowerCase().trim();
    if (names.includes(k)) return row[k];
  }
  return undefined;
}

/* rows: array of plain objects dengan header bebas -> array harian bersih siap simulasi */
function preprocessWeather(rows) {
  const parsed = [];
  for (const r of rows) {
    const tgl = parseTanggal(getCol(r, ["tgl", "tanggal", "date"]));
    if (!tgl || isNaN(tgl)) continue;
    parsed.push({
      tgl,
      suhu: toNum(getCol(r, ["suhu", "temp", "t"])),
      rh: toNum(getCol(r, ["rh", "kelembapan"])),
      ch: toNum(getCol(r, ["ch", "rain", "hujan"])),
      angin: toNum(getCol(r, ["angin", "wind", "ws"])),
      lama: toNum(getCol(r, ["lama", "sun", "ssd"])),
      ssrd_mj: toNum(getCol(r, ["ssrd_mj", "rs", "radiasi"]))
    });
    parsed[parsed.length - 1].punya_ssrd =
      getCol(r, ["ssrd_mj", "rs", "radiasi"]) !== undefined;
  }
  if (!parsed.length) throw new Error("Tidak ada baris bertanggal valid (kolom `tgl`).");
  parsed.sort((a, b) => a.tgl - b.tgl);
  const dedup = [];
  for (const p of parsed) {
    if (!dedup.length || p.tgl.getTime() !== dedup[dedup.length - 1].tgl.getTime()) dedup.push(p);
  }
  // [ASUMSI] Imputasi rerata kolom non-hujan, CH NA -> 0 mm, dengan jejak _diimputasi
  const varsImput = ["suhu", "rh", "angin", "lama", "ssrd_mj"];
  for (const nm of varsImput) {
    let sum = 0, cnt = 0;
    for (const p of dedup) if (isFinite(p[nm])) { sum += p[nm]; cnt++; }
    const mean = cnt ? sum / cnt : NaN;
    for (const p of dedup) {
      p[nm + "_diimputasi"] = !isFinite(p[nm]);
      if (!isFinite(p[nm])) p[nm] = isFinite(mean) ? mean : 0;
    }
  }
  let cntSSR = 0;
  for (const p of rows) if (getCol(p, ["ssrd_mj", "rs", "radiasi"]) !== undefined) { cntSSR = 1; break; }
  for (const p of dedup) {
    p.CH_diimputasi = !isFinite(p.ch);
    if (!isFinite(p.ch)) p.ch = 0;
  }
  return { hari: dedup, ada_ssrd: cntSSR === 1 };
}

/* ---------- [2]+[3] SIMULASI SATU SKENARIO (Tahap 1-3, setara simulasi_buncis) ---------- */
function dayOfYear(d) {
  return Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
}

function simulasiBuncis(prep, params, tglMulai, deltaT, faktorCH, opt) {
  const P = sanitizeParams(params);
  const O = opt ? normalisasiOpt(opt) : null;
  // Tahap 0.5: perturbasi skenario lalu potong dari tanggal tanam
  const src = prep.hari.filter(h => h.tgl.getTime() >= tglMulai.getTime())
    .map(h => {
      let dT = deltaT, f = faktorCH, tmax = null;
      if (O) {
        dT += (O.dTmax + O.dTmin) / 2;            // asimetri Tmax/Tmin masuk lewat rerata harian
        f *= faktorMusim(h.tgl.getUTCMonth(), O.djf, O.jja);
        tmax = h.suhu + O.dtr / 2 + dT + (O.dTmax - O.dTmin) / 2;
      }
      return Object.assign({}, h, { suhu: h.suhu + dT, ch: Math.max(0, h.ch * f), _tmax: tmax });
    });
  if (src.length < 2) return null;

  // Tahap 1: Fenologi Thermal Unit 5 Fase
  const totalTU = P.tu.reduce((a, b) => a + b, 0); // 972 C hari
  const batas = [0];
  for (const t of P.tu) batas.push(batas[batas.length - 1] + t); // [0,76,382,461,853,972]
  const tuHari = src.map(h => Math.max(h.suhu - P.tb, 0));
  const tuKumul = [0];
  for (let i = 1; i < src.length; i++) tuKumul.push(tuKumul[i - 1] + tuHari[i]);
  let idxMatang = -1;
  for (let i = 0; i < tuKumul.length; i++) if (tuKumul[i] >= totalTU) { idxMatang = i; break; }
  if (idxMatang < 0) return null; // belum matang dalam rentang data
  const data = src.slice(0, idxMatang + 1);
  const TUk = tuKumul.slice(0, idxMatang + 1);
  for (let i = 1; i < data.length; i++) {
    const diff = Math.round((data[i].tgl - data[i - 1].tgl) / 86400000);
    if (diff !== 1) return null; // ada tanggal hilang
  }
  const n = data.length;
  const faseIdx = TUk.map(x => { // 0-based fase 0..4, setara pmin(5, findInterval)
    let f = 0;
    while (f < 4 && x >= batas[f + 1]) f++;
    return f;
  });
  const bobotFase = P.tu.map(t => t / totalTU);
  const awalS = [0];
  for (const b of bobotFase) awalS.push(awalS[awalS.length - 1] + b);
  const s = new Array(n), ds = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const f = faseIdx[i];
    const prop = Math.min(1, Math.max(0, (TUk[i] - batas[f]) / P.tu[f]));
    s[i] = awalS[f] + bobotFase[f] * prop;
    if (i > 0) ds[i] = s[i] - s[i - 1];
  }
  if (n > 0) s[n - 1] = 1;
  for (let i = 1; i < n; i++) ds[i] = s[i] - s[i - 1];

  // Tahap 2: inisialisasi kondisi awal 1 HST
  const lai = new Array(n).fill(0), daun = new Array(n).fill(0),
        batang = new Array(n).fill(0), akar = new Array(n).fill(0),
        polong = new Array(n).fill(0), tot = new Array(n).fill(0);
  const Rs = new Array(n).fill(0), ETo = new Array(n).fill(0), kc = new Array(n).fill(0),
        etc = new Array(n).fill(0), em = new Array(n).fill(0), tm = new Array(n).fill(0),
        ea = new Array(n).fill(0), ta = new Array(n).fill(0),
        ic = new Array(n).fill(0), chEf = new Array(n).fill(0), ro = new Array(n).fill(0),
        infil = new Array(n).fill(0), pc = new Array(n).fill(0),
        S = new Array(n).fill(0), wdf = new Array(n).fill(0),
        Qint = new Array(n).fill(0), dW = new Array(n).fill(0), Ba = new Array(n).fill(0),
        Rg = new Array(n).fill(0), Rm = new Array(n).fill(0),
        residuAir = new Array(n).fill(0), residuBio = new Array(n).fill(0);
  lai[0] = P.LAI_awal;
  daun[0] = lai[0] * 10000 / P.sla;
  batang[0] = P.wbatang_awal; akar[0] = P.wakar_awal;
  tot[0] = daun[0] + batang[0] + akar[0];
  S[0] = P.KATawal * P.Zr;
  wdf[0] = Math.min(1, Math.max(0, (P.KATawal - P.TLP) / (P.KL - P.TLP)));
  let E1kumul = 0, hariTahap2 = 0;

  // Tahap 2b: jadwal irigasi suplementer & penanda cekaman panas (hanya bila lapis skenario aktif)
  const irig = new Array(n).fill(0), panas = new Array(n).fill(0);
  if (O && O.irigasi === "A") { for (let i = 29; i < n; i += 8) irig[i] = 40; }
  else if (O && O.irigasi === "B") {
    const iFl = faseIdx.findIndex(f => f >= 2);
    if (iFl >= 0) for (let k = 0; k < 3; k++) { const i = iFl + k * 10; if (i < n) irig[i] = 100; }
  }
  const fRUE = O ? O.fRUE : 1, fKc = O ? O.fKc : 1;

  // Tahap 3: loop harian i = 2..n
  const Sfc = P.KL * P.Zr, Swp = P.TLP * P.Zr;
  for (let i = 1; i < n; i++) {
    const T = data[i].suhu, RH = data[i].rh, CH = data[i].ch;
    const J = dayOfYear(data[i].tgl);
    // 3a. Radiasi & ETo Penman-Monteith FAO-56
    const dr = 1 + 0.033 * Math.cos(2 * Math.PI * J / 365);
    const decl = 0.409 * Math.sin(2 * Math.PI * J / 365 - 1.39);
    const phi = P.Lat * Math.PI / 180;
    const ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(decl))));
    const Ra = (24 * 60 / Math.PI) * 0.082 * dr *
      (ws * Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.sin(ws));
    const Nday = 24 / Math.PI * ws;
    if (prep.ada_ssrd && isFinite(data[i].ssrd_mj)) Rs[i] = data[i].ssrd_mj;
    else Rs[i] = (0.25 + 0.50 * Math.min(Nday, Math.max(0, data[i].lama)) / Nday) * Ra;
    const Rso = (0.75 + 2e-5 * P.Alt) * Ra;
    const es = 0.6108 * Math.exp(17.27 * T / (T + 237.3));
    const eakt = RH / 100 * es;
    const Delta = 4098 * es / Math.pow(T + 237.3, 2);
    const Pk = 101.3 * Math.pow((293 - 0.0065 * P.Alt) / 293, 5.26);
    const gamma = 0.000665 * Pk;
    const Rns = 0.77 * Rs[i];
    const Rnl = 4.903e-9 * Math.pow(T + 273.16, 4) * (0.34 - 0.14 * Math.sqrt(eakt)) *
      Math.max(0, 1.35 * Math.min(1, Rs[i] / Rso) - 0.35);
    const Rn = Rns - Rnl;
    const u2 = data[i].angin * 4.87 / Math.log(67.8 * P.tinggi_angin - 5.42);
    ETo[i] = Math.max(0, (0.408 * Delta * Rn + gamma * (900 / (T + 273)) * u2 * (es - eakt)) /
      (Delta + gamma * (1 + 0.34 * u2)));
    kc[i] = P.kc_fase[faseIdx[i]] * fKc;
    etc[i] = kc[i] * ETo[i];

    // 3b. Intersepsi, limpasan, infiltrasi (+ irigasi suplementer bila aktif)
    const lailama = lai[i - 1];
    ic[i] = Math.min(CH, lailama <= 3 ? P.coef_Ic * lailama : P.Ic_maks);
    chEf[i] = CH - ic[i];
    ro[i] = P.runoff_frac * chEf[i];
    infil[i] = chEf[i] - ro[i] + irig[i];

    // 3c. Neraca air tanah & Ritchie dua tahap
    const setelah = S[i - 1] + infil[i];
    pc[i] = Math.max(0, setelah - Sfc);
    const tersedia = setelah - pc[i];
    em[i] = etc[i] * Math.exp(-P.k * lailama);
    tm[i] = Math.max(0, etc[i] - em[i]);
    if (infil[i] >= P.reset_hujan) { E1kumul = 0; hariTahap2 = 0; }
    let EaPot;
    if (E1kumul < P.U) EaPot = em[i];
    else {
      hariTahap2++;
      EaPot = Math.min(em[i], P.alpha * (Math.sqrt(hariTahap2) - Math.sqrt(hariTahap2 - 1)));
    }
    const airAmbil = Math.max(0, tersedia - Swp);
    ea[i] = Math.min(EaPot, airAmbil);
    if (E1kumul < P.U) E1kumul += ea[i];
    const faktorAir = Math.min(1, Math.max(0, airAmbil / (Sfc - Swp)));
    ta[i] = Math.min(tm[i] * faktorAir, Math.max(0, airAmbil - ea[i]));
    wdf[i] = tm[i] > 1e-12 ? ta[i] / tm[i] : 1;
    S[i] = tersedia - ea[i] - ta[i];
    residuAir[i] = S[i] - (S[i - 1] + CH - ic[i] - ro[i] + irig[i] - pc[i] - ea[i] - ta[i]);

    // 3d. Biomassa, respirasi, partisi organ (CO2 memacu RUE; panas memangkas alokasi polong)
    Qint[i] = Rs[i] * (1 - Math.exp(-P.k * lailama));
    dW[i] = P.rue * fRUE * Qint[i];
    Ba[i] = dW[i] * wdf[i];
    Rg[i] = P.kg * Ba[i];
    const Bnet = Ba[i] - Rg[i];
    const Q10 = Math.pow(2, (T - P.t_ref_rm) / 10);
    const Wlama = [daun[i - 1], batang[i - 1], akar[i - 1], polong[i - 1]];
    const etaDasar = P.partisi[faseIdx[i]];
    // [ASUMSI] Cekaman panas: Tmax > ambang pada fase bunga-polong (3-4) memangkas alokasi
    // polong hingga 45%; fraksi yang hilang dialihkan ke batang agar kekekalan massa terjaga.
    let eta = etaDasar;
    if (O && O.heatStress && (faseIdx[i] === 2 || faseIdx[i] === 3) && data[i]._tmax != null && data[i]._tmax > O.tCrit) {
      const lebih = data[i]._tmax - O.tCrit;
      const potong = Math.min(0.45, 0.15 * lebih);
      const keBatang = etaDasar[3] * potong;
      eta = [etaDasar[0], etaDasar[1] + keBatang, etaDasar[2], etaDasar[3] - keBatang];
      panas[i] = 1;
    }
    const baru = [0, 0, 0, 0];
    let rmSum = 0;
    for (let o = 0; o < 4; o++) {
      const alokasi = Bnet * eta[o];
      const resp = Math.min(P.km[o] * Q10 * Wlama[o], Wlama[o] + alokasi);
      baru[o] = Math.max(0, Wlama[o] + alokasi - resp); // guard: stok organ tidak boleh negatif
      rmSum += resp;
    }
    daun[i] = baru[0]; batang[i] = baru[1]; akar[i] = baru[2]; polong[i] = baru[3];
    Rm[i] = rmSum;
    tot[i] = baru[0] + baru[1] + baru[2] + baru[3];
    lai[i] = Math.max(0.02, P.sla * daun[i] / 10000); // lantai LAI agar kanopi tidak nol numerik
    residuBio[i] = (tot[i] - tot[i - 1]) - (Bnet - rmSum);
  }

  const harian = [];
  for (let i = 0; i < n; i++) {
    const row = {
      Tanggal: data[i].tgl.toISOString().slice(0, 10), HST: i + 1,
      Fase: "Fase-" + (faseIdx[i] + 1), s: s[i], ds: ds[i],
      Suhu: data[i].suhu, RH: data[i].rh, CH: data[i].ch, Radiasi: Rs[i],
      ETo: ETo[i], ETc: etc[i], Em: em[i], Ea: ea[i], Tm: tm[i], Ta: ta[i], ETa: ea[i] + ta[i],
      Intersepsi: ic[i], CH_ef: chEf[i], Runoff: ro[i], Infiltrasi: infil[i],
      Perkolasi: pc[i], SimpananAir_mm: S[i], KAT: S[i] / P.Zr, WDF: wdf[i],
      Qint: Qint[i], Bp: dW[i], Ba: Ba[i], Rg: Rg[i], Rm: Rm[i],
      Daun: daun[i], Batang: batang[i], Akar: akar[i], Polong: polong[i],
      Total: tot[i], LAI: lai[i],
      ProdPolong_tonBK_ha: 0.01 * polong[i],
      ProdPolong_tonSegar_ha: (0.01 * polong[i]) / (1 - P.kadar_air_polong),
      ProdDaun_tonBK_ha: 0.01 * daun[i], ProdBatang_tonBK_ha: 0.01 * batang[i],
      ProdAkar_tonBK_ha: 0.01 * akar[i], ProdTotal_tonBK_ha: 0.01 * tot[i],
      ResiduAir_mm: residuAir[i], ResiduBiomassa_gm2: residuBio[i]
    };
    if (O) { row.Irigasi_mm = irig[i]; row.Tmax_C = data[i]._tmax; row.CekamanPanas = panas[i]; }
    harian.push(row);
  }
  return { harian };
}

/* ---------- [3b] RINGKASAN 6 VARIABEL RESPONS (kerangka G×E×M) ---------- */
function ringkasanRespons(res) {
  const h = res.harian, ak = h[h.length - 1];
  const fl = h.find(x => x.Fase === "Fase-3");
  const sum = k => h.reduce((a, x) => a + (x[k] || 0), 0);
  return {
    Anthesis_HST: fl ? fl.HST : null,          // hari ke antesis (awal Fase-3)
    Matang_HST: ak.HST,                         // hari ke masak fisiologis
    Polong_g_m2: ak.Polong,                     // bobot polong saat matang (g BK/m²)
    Biomassa_Atas_g_m2: ak.Daun + ak.Batang + ak.Polong, // biomassa atas tanah
    LAI_maks: h.reduce((m, x) => Math.max(m, x.LAI), 0),
    Hasil_Segar_ton_ha: ak.ProdPolong_tonSegar_ha,
    Hasil_BK_ton_ha: ak.ProdPolong_tonBK_ha,
    Total_ETc_mm: sum("ETc"), Total_ETa_mm: sum("ETa"),
    Total_Irigasi_mm: sum("Irigasi_mm"),
    Hari_Panas: sum("CekamanPanas"),
    Rerata_WDF: sum("WDF") / h.length,
    maksResiduAir: h.reduce((m, x) => Math.max(m, Math.abs(x.ResiduAir_mm)), 0),
    maksResiduBiomassa: h.reduce((m, x) => Math.max(m, Math.abs(x.ResiduBiomassa_gm2)), 0)
  };
}

/* ---------- [4] RINGKASAN (setara blok 4 Skenario_Iklim.R) ---------- */
function ringkasanSkenario(res, baseBK) {
  const ak = res.harian[res.harian.length - 1];
  const sum = key => res.harian.reduce((a, h) => a + h[key], 0);
  const mean = key => sum(key) / res.harian.length;
  const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100,
        r3 = x => Math.round(x * 1000) / 1000;
  return {
    Umur_Panen_HST: ak.HST,
    Total_CH_mm: r1(sum("CH")),
    Total_ETc_mm: r1(sum("ETc")),
    Total_ETa_mm: r1(sum("ETa")),
    Rerata_WDF: r3(mean("WDF")),
    ProdPolong_tonBK_ha: r3(ak.ProdPolong_tonBK_ha),
    ProdPolong_tonSegar_ha: r2(ak.ProdPolong_tonSegar_ha),
    Perubahan_Hasil_pct: r1((ak.ProdPolong_tonBK_ha / baseBK - 1) * 100),
    _BK_persis: ak.ProdPolong_tonBK_ha,
    maksResiduAir: Math.max(...res.harian.map(h => Math.abs(h.ResiduAir_mm))),
    maksResiduBiomassa: Math.max(...res.harian.map(h => Math.abs(h.ResiduBiomassa_gm2)))
  };
}

function jalankanProyeksi(prep, params, tglTanam) {
  const hasil = [], ringkas = [];
  let baseBK = null;
  for (const m of MONSOON) {
    const opt = { dTmax: m.dTmax, dTmin: m.dTmin, djf: m.djf, jja: m.jja, co2: m.co2, heatStress: true };
    const res = simulasiBuncis(prep, params, tglTanam, 0, 1, opt);
    if (!res) {
      ringkas.push({ Kode: m.kode, gagal: true, alasan: "Data cuaca tidak cukup sampai kemasakan (972 C hari)." });
      hasil.push(null);
      continue;
    }
    const ak = res.harian[res.harian.length - 1];
    if (m.kode === "M0") baseBK = ak.ProdPolong_tonBK_ha;
    const rk = Object.assign(ringkasanRespons(res), ringkasanSkenario(res, baseBK || ak.ProdPolong_tonBK_ha));
    rk.Kode = m.kode; rk.Kelompok = m.jalur; rk.Skenario = m.kode + " · " + m.periode;
    rk.Periode = m.periode; rk.dTmax = m.dTmax; rk.dTmin = m.dTmin; rk.djf = m.djf; rk.jja = m.jja; rk.CO2_ppm = m.co2;
    rk.LAI_maks = +rk.LAI_maks.toFixed(3); rk.Polong_g_m2 = +rk.Polong_g_m2.toFixed(1);
    rk.Biomassa_Atas_g_m2 = +rk.Biomassa_Atas_g_m2.toFixed(1); rk.Hari_Panas = Math.round(rk.Hari_Panas);
    hasil.push(res); ringkas.push(rk);
  }
  return { hasil, ringkas };
}

/* ---------- [5] PELARI LAPIS SKENARIO (monsunal / faktorial / manajemen) ---------- */
function jalankanMonsun(prep, params, tglTanam, extra) {
  return MONSOON.map(m => {
    const opt = Object.assign({}, extra, { dTmax: m.dTmax, dTmin: m.dTmin, djf: m.djf, jja: m.jja, co2: m.co2 });
    const res = simulasiBuncis(prep, params, tglTanam, 0, 1, opt);
    return { m, opt, res, resp: res ? ringkasanRespons(res) : null };
  });
}
function jalankanFaktorial(prep, params, tglTanam, extra) {
  const grid = [];
  for (const co2 of CO2_LEVELS) for (const T of T_LEVELS) {
    const opt = Object.assign({}, extra, { dTmax: T, dTmin: T, djf: 1, jja: 1, co2 });
    const res = simulasiBuncis(prep, params, tglTanam, 0, 1, opt);
    grid.push({ co2, T, opt, res, resp: res ? ringkasanRespons(res) : null });
  }
  return grid;
}
function jalankanManajemen(prep, params, tglTanam, climOpt) {
  const out = [];
  for (const t of TANAM_OFFSET) for (const w of PROTOKOL_AIR) {
    const tg = new Date(tglTanam.getTime() + t.off * 86400000);
    const opt = Object.assign({}, climOpt, { irigasi: w.jenis });
    const res = simulasiBuncis(prep, params, tg, 0, 1, opt);
    out.push({ tanam: t, air: w, tgl: tg, opt, res, resp: res ? ringkasanRespons(res) : null });
  }
  return out;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { defaultParams, sanitizeParams, preprocessWeather, simulasiBuncis,
                     ringkasanSkenario, jalankanProyeksi, MISSING_TOKENS,
                     CO2_ACUAN, DTR_ASUMSI, T_CRIT_PANAS, MONSOON, CO2_LEVELS, T_LEVELS,
                     TANAM_OFFSET, PROTOKOL_AIR, faktorMusim, normalisasiOpt, ringkasanRespons,
                     jalankanMonsun, jalankanFaktorial, jalankanManajemen };
}
