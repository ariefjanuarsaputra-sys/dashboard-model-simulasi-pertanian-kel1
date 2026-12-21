/* ============================================================================
 * APP.JS — UI dashboard, 5 proyeksi monsunal, grafik, tabel/ekspor, modul Open-Meteo
 * Mesin hitung tetap di sim_engine.js (port presisi Skenario_Iklim.R).
 * ========================================================================== */
"use strict";
const P_DEFAUL = defaultParams();

/* ---------- parameter aktif: hasil kalibrasi BPS (RUE & geser tanam) ---------- */
const KALIB_AWAL = (() => {
  try {
    if (typeof jalankanKalibrasi !== "function") return null;
    const k = jalankanKalibrasi(P_DEFAUL);
    return (k && !k.gagal) ? k : null;
  } catch (e) {
    console.warn("Kalibrasi awal gagal dijalankan:", e);
    return null;
  }
})();
const GESER_TANAM = KALIB_AWAL ? (KALIB_AWAL.kalibrasi.offsetTanam | 0) : 0;
const TGL_AWAL = new Date(Date.UTC(2024, 2, 1) + GESER_TANAM * 86400000);
const P_KALIB = Object.assign(JSON.parse(JSON.stringify(P_DEFAUL)),
  KALIB_AWAL ? { rue: KALIB_AWAL.kalibrasi.rue } : {});

const state = {
  prep: null, params: JSON.parse(JSON.stringify(P_KALIB)),
  tglTanam: new Date(TGL_AWAL.getTime()),
  hasil: [], ringkas: [], aktifIdx: 0, uploadRows: null,
  fc: null, fcLoading: false,
  rescue: null, rescueHasil: null, kombList: null
};
const CHARTS = {};
const WARN = 1e-12;
const $ = id => document.getElementById(id);

/* ---------------- theme: icons + chart defaults ---------------- */
const UI_ICONS = {
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/><path d="M8 15h.01M12 15h.01M16 15h.01"/></svg>`,
  bean: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 4.5c2.8 2.2 3.6 6.1 1.4 9.2-2.6 3.7-8.2 5.8-12 3.6-2.4-1.4-2.9-4.4-1.3-6.9C7.9 6.7 13.6 3.1 17.5 4.5Z"/><path d="M8 17c1.8-2.7 4.5-5.2 7.5-6.8"/></svg>`,
  wheat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9"/><path d="M12 9c-2.6 0-4.5-1.9-4.5-4.5C10 4.5 12 6.4 12 9Zm0 0c2.6 0 4.5-1.9 4.5-4.5C14 4.5 12 6.4 12 9Z"/><path d="M12 14c-2.6 0-4.5-1.9-4.5-4.5C10 9.5 12 11.4 12 14Zm0 0c2.6 0 4.5-1.9 4.5-4.5C14 9.5 12 11.4 12 14Z"/></svg>`,
  drop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.5"/></svg>`,
  wave: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c2.5-4 5-4 7.5 0s5 4 7.5 0 4-3 5-2"/><path d="M2 17c2.5-4 5-4 7.5 0s5 4 7.5 0 4-3 5-2"/><path d="M2 7c2.5-4 5-4 7.5 0"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 7.9 7.5 9.5 4.3-1.6 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/></svg>`,
  wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 17.5v-11Z"/><path d="M4 8h16"/><path d="M15 13h3"/></svg>`,
  scale: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M5 8h14"/><path d="m8 8-3 5a3 3 0 0 0 6 0L8 8Zm8 0-3 5a3 3 0 0 0 6 0l-3-5Z"/><path d="M8 20h8"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`
};
if (window.Chart) {
  Chart.defaults.font.family = "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";
  Chart.defaults.font.size = 10.5;
  Chart.defaults.color = "#71867b";
  Chart.defaults.borderColor = "rgba(15,61,46,.07)";
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 7;
  Chart.defaults.plugins.legend.labels.boxHeight = 7;
  Chart.defaults.plugins.legend.labels.padding = 14;
  Chart.defaults.plugins.legend.labels.color = "#5d7268";
  Chart.defaults.plugins.tooltip.backgroundColor = "rgba(10,32,24,.94)";
  Chart.defaults.plugins.tooltip.titleColor = "#d8ffe9";
  Chart.defaults.plugins.tooltip.bodyColor = "#e8f7ef";
  Chart.defaults.plugins.tooltip.cornerRadius = 10;
  Chart.defaults.plugins.tooltip.padding = 11;
  Chart.defaults.plugins.tooltip.titleFont = { size: 11, weight: "700" };
  Chart.defaults.plugins.tooltip.bodyFont = { size: 10.5 };
  Chart.defaults.plugins.tooltip.displayColors = true;
  Chart.defaults.plugins.tooltip.boxPadding = 4;
}
function kpiCard(cls, icon, title, value, sub) {
  return `<div class="kpi ${cls}">
    <div class="kpi-head"><span class="kpi-ic">${icon || UI_ICONS.shield}</span><span class="kpi-label">${title}</span></div>
    <p class="kpi-value">${value}</p>
    <p class="kpi-sub">${sub}</p>
  </div>`;
}

/* ---------------- util & feedback ---------------- */
function toast(msg, type = "ok") {
  const el = document.createElement("div");
  el.className = "toast " + type; el.textContent = msg;
  $("toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 450); }, 3600);
}
function pesan(msg, err) {
  const el = $("statusPesan"); el.textContent = msg;
  el.style.color = err ? "#DC2626" : "#2D6A4F";
}
function countUp(el) {
  const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || "";
  const from = parseFloat(el.dataset.from || 0), t0 = performance.now(), dur = 750;
  function step(t) {
    const k = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
    el.textContent = (from + (to - from) * e).toFixed(dec) + suf;
    if (k < 1) requestAnimationFrame(step); else el.dataset.from = to;
  }
  requestAnimationFrame(step);
}
function rowsBuiltin() {
  return WEATHER_DATA.map(r => ({ tgl: r[0], suhu: r[1], rh: r[2], ch: r[3], angin: r[4], ssrd_mj: r[5], lama: r[6] }));
}
function currentRows() {
  return document.querySelector("input[name=src]:checked").value === "builtin" ? rowsBuiltin() : (state.uploadRows || []);
}

/* ---------------- form parameter ---------------- */
const PARAM_GROUPS = [
  { judul: "Lokasi & Waktu", isi: [["Lat", "Lintang (°)", -90, 90], ["Alt", "Elevasi (mdpl)", 0, 5000], ["tinggi_angin", "Tinggi angin (m)", 0.2, 25]] },
  { judul: "Fisiologi Tanaman", isi: [["k", "Koef. pemadaman", 0, 2], ["sla", "SLA (cm²/g)", 50, 500], ["rue", "RUE (g/MJ)", 0.5, 5], ["tb", "Suhu dasar (°C)", 0, 15], ["kg", "Kg growth", 0, 1], ["km.0", "Km daun (hari⁻¹)", 0, 0.2], ["km.1", "Km batang", 0, 0.2], ["km.2", "Km akar", 0, 0.2], ["km.3", "Km polong", 0, 0.2], ["t_ref_rm", "Suhu ref. respirasi (°C)", 10, 40], ["kadar_air_polong", "KA polong", 0.80, 0.97], ["target_bps_segar", "Acuan BPS (t/ha)", 0, 50]] },
  { judul: "Thermal Unit per Fase (°C·hari)", isi: [["tu.0", "TU-1", 10, 600], ["tu.1", "TU-2", 10, 900], ["tu.2", "TU-3", 10, 600], ["tu.3", "TU-4", 10, 900], ["tu.4", "TU-5", 10, 600]] },
  { judul: "Kondisi Awal 1 HST", isi: [["LAI_awal", "LAI awal", 0.01, 1], ["wbatang_awal", "Batang (g/m²)", 0, 50], ["wakar_awal", "Akar (g/m²)", 0, 50]] },
  { judul: "Tanah & Air", isi: [["KATawal", "KAT awal", 0, 0.6], ["TLP", "TLP", 0, 0.4], ["KL", "KL", 0.1, 0.6], ["Zr", "Zr (mm)", 100, 800], ["slope_deg", "Kemiringan (°)", 0, 60], ["runoff_frac", "Limpasan", 0, 1], ["coef_Ic", "Koef. intersepsi", 0, 3], ["Ic_maks", "Ic maks (mm)", 0, 5], ["U", "Ritchie U (mm)", 1, 30], ["alpha", "Ritchie α", 0.5, 15], ["reset_hujan", "Reset hujan (mm)", 0.5, 20]] },
  { judul: "Kc per Fase", isi: [["kc_fase.0", "Kc-1", 0.2, 1.3], ["kc_fase.1", "Kc-2", 0.2, 1.3], ["kc_fase.2", "Kc-3", 0.2, 1.3], ["kc_fase.3", "Kc-4", 0.2, 1.3], ["kc_fase.4", "Kc-5", 0.2, 1.3]] }
];
const getDeep = (o, p) => p.split(".").reduce((a, k) => a[k], o);
function setDeep(o, p, v) { const a = p.split("."); let t = o; for (let i = 0; i < a.length - 1; i++) t = t[a[i]]; t[a[a.length - 1]] = v; }
function buildParamForm() {
  const el = $("panelParam"); el.innerHTML = "";
  for (const g of PARAM_GROUPS) {
    const d = document.createElement("details"); d.className = "border rounded-lg bg-slate-50";
    if (g.judul === "Lokasi & Waktu") d.open = true;
    d.innerHTML = `<summary class="text-xs font-bold px-2 py-1.5">▸ ${g.judul}</summary><div class="p-2 grid grid-cols-2 gap-2"></div>`;
    const box = d.querySelector("div");
    for (const [path, label, mn, mx] of g.isi) {
      const id = "p_" + path.replace(/\./g, "_");
      box.insertAdjacentHTML("beforeend",
        `<div><label class="text-[10px] text-slate-500" for="${id}">${label}</label>
         <input id="${id}" data-path="${path}" type="number" step="any" min="${mn}" max="${mx}" value="${getDeep(state.params, path)}"
         class="pinput w-full border rounded px-1.5 py-1 text-xs num focus:ring-2 focus:ring-emerald-600 outline-none"></div>`);
    }
    el.appendChild(d);
  }
  const d = document.createElement("details"); d.className = "border rounded-lg bg-slate-50";
  d.innerHTML = `<summary class="text-xs font-bold px-2 py-1.5">▸ Partisi Biomassa (D/B/A/P)</summary><div class="p-2 grid grid-cols-4 gap-1"></div>`;
  const box = d.querySelector("div");
  state.params.partisi.forEach((row, f) => row.forEach((v, c) => box.insertAdjacentHTML("beforeend",
    `<input data-path="partisi.${f}.${c}" title="Fase ${f + 1} · ${["daun", "batang", "akar", "polong"][c]}" type="number" step="0.01" min="0" max="1" value="${v}" class="pinput border rounded px-1 py-0.5 w-full text-xs num">`)));
  el.appendChild(d);
  el.querySelectorAll(".pinput").forEach(inp => inp.addEventListener("change", () => setDeep(state.params, inp.dataset.path, parseFloat(inp.value))));
}

/* ---------------- eksekusi simulasi ---------------- */
function jalankanSemua(silent) {
  try { state.prep = preprocessWeather(currentRows()); }
  catch (e) { pesan("Data cuaca: " + e.message, true); toast(e.message, "err"); return; }
  state.tglTanam = new Date($("tglTanam").value + "T00:00:00Z");
  const { hasil, ringkas } = jalankanProyeksi(state.prep, state.params, state.tglTanam);
  state.hasil = hasil; state.ringkas = ringkas;
  const gagal = ringkas.filter(r => r.gagal);
  if (gagal.length === MONSOON.length) {
    pesan("Data tidak cukup sampai kemasakan (972 °C·hari).", true); toast("Semua skenario gagal: data cuaca kurang panjang.", "err");
    if (!$("tabRescue").classList.contains("hidden")) runRescue(); else state.rescueHasil = null;
    return;
  }
  if (!state.hasil[state.aktifIdx]) state.aktifIdx = ringkas.findIndex(r => !r.gagal);
  $("infoData").textContent = `${state.prep.hari.length} hari bersih · ${state.prep.ada_ssrd ? "radiasi ssrd_mj aktif" : "Angstrom dari lama penyinaran"}`;
  pesan(`Selesai · ${MONSOON.length - gagal.length}/${MONSOON.length} skenario proyeksi`);
  if (!silent) toast(`Simulasi selesai: ${MONSOON.length - gagal.length}/${MONSOON.length} skenario proyeksi · ${state.prep.hari.length} hari cuaca`);
  renderAll();
  if (!$("tabRescue").classList.contains("hidden")) runRescue(); else state.rescueHasil = null;
}
const aktif = () => state.hasil[state.aktifIdx];
const aktifRk = () => state.ringkas[state.aktifIdx];
const namaAktif = () => state.ringkas[state.aktifIdx]?.Skenario || "–";

function skenarioSingkat(s) {
  if (!s) return "–";
  return s.kode === "M0" ? "Historis" : s.periode;
}
const pctMusim = f => `${f >= 1 ? "+" : "−"}${Math.abs(Math.round((f - 1) * 100))}%`;
/* ---------------- grafik batang curah hujan (sidebar) ---------------- */
function mingguHujan(r) {
  const h = r && r.harian ? r.harian : [];
  const out = [];
  for (let i = 0; i < h.length; i += 7) {
    const seg = h.slice(i, i + 7), tgl = seg[0].Tanggal || "";
    out.push({
      label: tgl ? `${+tgl.slice(8, 10)}/${+tgl.slice(5, 7)}` : "H" + (i + 1),
      hst0: seg[0].HST, hst1: seg[seg.length - 1].HST,
      mm: seg.reduce((a, x) => a + (+x.CH || 0), 0)
    });
  }
  return out;
}
function renderRainMini() {
  const cv = $("rainMini"), card = $("rainMiniCard"), rk = aktifRk(), r = aktif();
  if (!cv || !card) return;
  if (!r || !rk || rk.gagal) { card.style.display = "none"; return; }
  card.style.display = "";
  const weeks = mingguHujan(r);
  const total = isFinite(rk.Total_CH_mm) ? rk.Total_CH_mm : weeks.reduce((a, w) => a + w.mm, 0);
  if ($("rainMiniTotal")) $("rainMiniTotal").textContent = total.toFixed(0) + " mm";
  cv.title = weeks.map(w => `HST ${w.hst0}–${w.hst1}: ${w.mm.toFixed(1)} mm`).join(" · ");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(120, cv.clientWidth || 230), h = 64;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const labelCol = dark ? "#8fb3a2" : "#82968a";
  const axisCol = dark ? "rgba(124,231,180,.18)" : "rgba(15,61,46,.14)";
  const padT = 5, padB = 13, padL = 2, padR = 2;
  const plotH = h - padT - padB, plotW = w - padL - padR;
  const max = Math.max(10, ...weeks.map(x => x.mm));
  const step = plotW / Math.max(1, weeks.length);
  const bw = Math.max(4, Math.min(18, step * .62));
  weeks.forEach((x, i) => {
    const bh = Math.max(x.mm > 0 ? 2 : 1, (x.mm / max) * plotH);
    const bx = padL + step * i + (step - bw) / 2, by = padT + plotH - bh;
    if (x.mm > 0) {
      const g = c.createLinearGradient(0, by, 0, padT + plotH);
      g.addColorStop(0, x.mm >= 20 ? "#0284C7" : "#38BDF8");
      g.addColorStop(1, x.mm >= 20 ? "#0EA5E9" : "#BAE6FD");
      c.fillStyle = g;
    } else c.fillStyle = dark ? "rgba(148,163,184,.32)" : "rgba(148,163,184,.4)";
    const rr = Math.min(3, bw / 2);
    c.beginPath();
    if (c.roundRect) c.roundRect(bx, by, bw, bh, [rr, rr, 0, 0]);
    else c.rect(bx, by, bw, bh);
    c.fill();
    c.fillStyle = labelCol;
    c.font = "600 7.5px 'Plus Jakarta Sans',sans-serif";
    c.textAlign = "center";
    c.fillText(x.label, bx + bw / 2, h - 3);
  });
  c.strokeStyle = axisCol; c.lineWidth = 1;
  c.beginPath(); c.moveTo(padL, padT + plotH + .5); c.lineTo(w - padR, padT + plotH + .5); c.stroke();
}
/* mini chart ikut berubah saat tema diganti atau ukuran jendela berubah */
new MutationObserver(() => renderRainMini()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
let rainMiniRaf = 0;
addEventListener("resize", () => {
  if (rainMiniRaf) cancelAnimationFrame(rainMiniRaf);
  rainMiniRaf = requestAnimationFrame(() => { rainMiniRaf = 0; renderRainMini(); });
});

function renderScenInfo() {
  const rk = aktifRk(), P = state.params;
  const el = $("scenInfo"), badge = $("scenBadge");
  const m = MONSOON[state.aktifIdx];
  const kode = m?.kode || "M0", label = m ? skenarioSingkat(m) : "Historis";
  const sub = m ? `${m.jalur}<br>ΔTmax +${m.dTmax.toFixed(2)} / ΔTmin +${m.dTmin.toFixed(2)} °C · DJF ${pctMusim(m.djf)} / JJA ${pctMusim(m.jja)} · CO2 ${Math.round(m.co2)} ppm` : "Skenario iklim saat ini";
  const tag = rk && !rk.gagal ? `${rk.ProdPolong_tonSegar_ha.toFixed(2)} t/ha` : "gagal";
  const hasil = rk;
  if (el) {
    el.innerHTML = `<span class="scen-dot"></span><div><b>${kode} · ${label}</b><small>${sub}</small></div><span class="tag">${tag}</span>`;
  }
  if (badge) badge.textContent = `${kode} · ${label}`;
  if ($("noteParamAktif")) {
    $("noteParamAktif").textContent = P && isFinite(P.rue)
      ? `Parameter aktif: RUE ${P.rue.toFixed(2)} g/MJ · geser tanam ${GESER_TANAM >= 0 ? "+" : "−"}${Math.abs(GESER_TANAM)} hari (hasil kalibrasi BPS)`
      : "";
  }
  if ($("heroSken")) $("heroSken").textContent = `${kode} · ${label}`;
  if (hasil && !hasil.gagal && P) {
    const total = (rk?.ProdPolong_tonSegar_ha ?? 0);
    const gap = (total / P.target_bps_segar - 1) * 100;
    const tgl = new Date(state.tglTanam.getTime() + hasil.Umur_Panen_HST * 86400000);
    if ($("heroPanen")) $("heroPanen").textContent = `${hasil.Umur_Panen_HST} HST`;
    if ($("heroHasil")) $("heroHasil").textContent = `${total.toFixed(2)} t/ha`;
    if ($("heroGap")) {
      $("heroGap").textContent = `${gap >= 0 ? "+" : ""}${gap.toFixed(1)}%`;
      $("heroGap").style.color = gap >= 0 ? "#b9f0d2" : "#ffb4a8";
    }
    if ($("heroMeter")) $("heroMeter").style.width = `${Math.max(6, Math.min(100, (total / (P.target_bps_segar * 1.5)) * 100)).toFixed(0)}%`;
    if ($("g1Judul")) $("g1Judul").textContent = `${kode} · ${label} · panen ${tgl.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
  }
  renderRainMini();
}

/* ---------------- KPI ---------------- */
function renderKPI() {
  const rk = aktifRk(), el = $("kpiCards");
  if (!rk || rk.gagal) { el.innerHTML = `<div class="col-span-full text-red-700 p-4 bg-red-50 rounded-xl border border-red-200">Skenario aktif gagal dijalankan.</div>`; return; }
  const P = state.params;
  const gap = (rk.ProdPolong_tonSegar_ha / P.target_bps_segar - 1) * 100;
  const okMass = rk.maksResiduAir < WARN && rk.maksResiduBiomassa < WARN;
  const num = (v, dec, suf = "") => `<span class="countup" data-to="${v}" data-dec="${dec}" data-suf="${suf}">0</span>`;
  el.innerHTML =
    kpiCard("", UI_ICONS.calendar, "Umur panen", num(rk.Umur_Panen_HST, 0, " HST"), "hari sampai siap panen") +
    kpiCard("k-red", UI_ICONS.bean, "Polong segar", num(rk.ProdPolong_tonSegar_ha, 2, " t/ha"), `selisih ${gap >= 0 ? "+" : ""}${gap.toFixed(1)}% vs BPS ${P.target_bps_segar.toFixed(2)} t/ha`) +
    kpiCard("k-amber", UI_ICONS.wheat, "Polong kering", num(rk.ProdPolong_tonBK_ha, 3, " t/ha"), `perubahan vs skenario historis: ${rk.Perubahan_Hasil_pct >= 0 ? "+" : ""}${rk.Perubahan_Hasil_pct}%`) +
    kpiCard("k-sky", UI_ICONS.drop, "Kebutuhan / pakai air", `${num(rk.Total_ETc_mm, 0)} / ${num(rk.Total_ETa_mm, 0)} mm`, "ETc vs ETa (mm)") +
    kpiCard("k-sky", UI_ICONS.wave, "Cekaman air (WDF)", num(rk.Rerata_WDF, 3), "1 = tanpa cekaman air") +
    kpiCard(okMass ? "k-valid" : "k-red", UI_ICONS.shield, "Neraca model", okMass ? `<span class="val-neutral">✓ SEIMBANG</span>` : `<span class="val-danger">✗ PERLU CEK</span>`, `selisih air & biomassa ${rk.maksResiduAir.toExponential(1)}`);
  el.querySelectorAll(".countup").forEach(countUp);
  renderScenInfo();
  if (window.Growth) Growth.refresh();
}

/* ---------------- grafik ---------------- */
function chart(id, cfg) { const prev = Chart.getChart(id); if (prev) prev.destroy(); if (CHARTS[id] && CHARTS[id] !== prev) { try { CHARTS[id].destroy(); } catch (e) {} } CHARTS[id] = new Chart($(id), cfg); }
const H = r => r.harian.map(x => x.HST), V = (r, k) => r.harian.map(x => x[k]);
const ANIM = { duration: 700, easing: "easeOutQuart" };
const OPT = (yl, xl = "Hari Setelah Tanam (HST)") => ({
  responsive: true, maintainAspectRatio: false, animation: ANIM,
  interaction: { mode: "index", intersect: false },
  plugins: {
    legend: { position: "bottom", labels: { boxWidth: 7, boxHeight: 7, usePointStyle: true, padding: 13, font: { size: 9.5 } } },
    tooltip: { backgroundColor: "rgba(10,32,24,.94)", titleFont: { size: 11, weight: "700" }, bodyFont: { size: 10.5 }, padding: 11, cornerRadius: 10, boxPadding: 4 }
  },
  scales: {
    x: { title: { display: true, text: xl, font: { size: 9.5, weight: "600" }, color: "#8da196" }, grid: { color: "rgba(15,61,46,.045)", drawTicks: false }, border: { display: false }, ticks: { color: "#8da196", font: { size: 9.5 }, maxTicksLimit: 12, padding: 6 } },
    y: { title: { display: true, text: yl, font: { size: 9.5, weight: "600" }, color: "#8da196" }, grid: { color: "rgba(15,61,46,.06)", drawTicks: false }, border: { display: false }, ticks: { color: "#8da196", font: { size: 9.5 }, padding: 6 } }
  }
});
function renderGrafik1() {
  const r = aktif(); if (!r) return;
  $("g1Judul").textContent = namaAktif();
  chart("c1a", { type: "line", data: { labels: H(r), datasets: ["Daun", "Batang", "Akar", "Polong"].map((k, i) => ({ label: k, data: V(r, k), borderColor: ["#2D6A4F", "#0369A1", "#D97706", "#DC2626"][i], backgroundColor: ["#2D6A4F", "#0369A1", "#D97706", "#DC2626"][i], pointRadius: 0, borderWidth: 2, tension: .25 })) }, options: OPT("g BK/m²") });
  chart("c1b", { type: "line", data: { labels: H(r), datasets: [{ label: "LAI", data: V(r, "LAI"), borderColor: "#2D6A4F", pointRadius: 0, borderWidth: 2, fill: true, backgroundColor: "rgba(64,145,108,.12)", tension: .25 }] }, options: OPT("m²/m²") });
  const P = state.params, o = OPT("m³/m³");
  o.scales.y.min = 0; o.scales.y.max = P.KL + 0.05;
  chart("c1c", { type: "line", data: { labels: H(r), datasets: [
    { label: "KAT", data: V(r, "KAT"), borderColor: "#0284C7", pointRadius: 0, borderWidth: 2, tension: .2 },
    { label: "KL", data: H(r).map(() => P.KL), borderColor: "#0369A1", borderDash: [6, 4], pointRadius: 0, borderWidth: 1.2 },
    { label: "TLP", data: H(r).map(() => P.TLP), borderColor: "#DC2626", borderDash: [6, 4], pointRadius: 0, borderWidth: 1.2 }] }, options: o });
  chart("c1d", { type: "line", data: { labels: H(r), datasets: [
    { label: "ETo", data: V(r, "ETo"), borderColor: "#64748B", pointRadius: 0, borderWidth: 1.5 },
    { label: "ETc", data: V(r, "ETc"), borderColor: "#D97706", pointRadius: 0, borderWidth: 2 },
    { label: "ETa", data: V(r, "ETa"), borderColor: "#0284C7", pointRadius: 0, borderWidth: 2, fill: true, backgroundColor: "rgba(2,132,199,.08)" }] }, options: OPT("mm/hari") });
  const ch = V(r, "CH"), rk = state.ringkas[state.aktifIdx];
  const totalCH = rk && isFinite(rk.Total_CH_mm) ? rk.Total_CH_mm : ch.reduce((a, v) => a + (+v || 0), 0);
  if ($("c1eInfo")) $("c1eInfo").textContent = `mm/hari · Σ ${totalCH.toFixed(0)} mm`;
  const ob = OPT("mm/hari");
  ob.scales.y.beginAtZero = true;
  chart("c1e", { type: "bar", data: { labels: H(r), datasets: [{
    label: "Curah hujan", data: ch,
    backgroundColor: ch.map(v => v >= 20 ? "#0369A1" : v >= 5 ? "#0EA5E9" : "#7DD3FC"),
    borderRadius: 3, borderSkipped: false, maxBarThickness: 16 }] }, options: ob });
}
function renderGrafik2() {
  const r = aktif(); if (!r) return;
  const o = OPT("Polong Segar (ton/ha)");
  o.scales.y1 = { position: "right", title: { display: true, text: "Polong Kering (ton BK/ha)", font: { size: 10 } }, grid: { drawOnChartArea: false } };
  chart("c2a", { type: "line", data: { labels: H(r), datasets: [
    { label: "Polong Segar (KA 90%)", data: V(r, "ProdPolong_tonSegar_ha"), borderColor: "#DC2626", pointRadius: 0, borderWidth: 2.5, yAxisID: "y", tension: .2 },
    { label: "Polong Kering", data: V(r, "ProdPolong_tonBK_ha"), borderColor: "#7F1D1D", borderDash: [5, 4], pointRadius: 0, borderWidth: 2, yAxisID: "y1", tension: .2 }] }, options: o });
  chart("c2b", { type: "line", data: { labels: H(r), datasets: [
    ["Polong", "ProdPolong_tonBK_ha", "#DC2626"], ["Daun", "ProdDaun_tonBK_ha", "#2D6A4F"], ["Batang", "ProdBatang_tonBK_ha", "#0369A1"],
    ["Akar", "ProdAkar_tonBK_ha", "#D97706"], ["Total Biomassa", "ProdTotal_tonBK_ha", "#111827"]].map(([l, k, c]) =>
    ({ label: l, data: V(r, k), borderColor: c, backgroundColor: c, pointRadius: 0, borderWidth: 2, tension: .2 })) }, options: OPT("ton BK/ha") });
}
function renderGrafik3() {
  const h = state.hasil; if (!h[0]) return;
  const warna = ["#2D6A4F", "#0284C7", "#D97706", "#DC2626", "#7E22CE"];
  const maxX = Math.max(...h.filter(Boolean).map(r => r.harian.at(-1).HST)) + 2;
  const mk = (key, yl) => ({
    type: "line",
    data: { datasets: h.map((r, i) => r && ({
      label: state.ringkas[i].Skenario + " (" + state.ringkas[i].Umur_Panen_HST + " HST)",
      data: r.harian.map(x => ({ x: x.HST, y: x[key] })),
      borderColor: warna[i], backgroundColor: warna[i], pointRadius: 0, borderWidth: i === 0 ? 3 : 2, tension: .2 })).filter(Boolean) },
    options: { ...OPT(yl), scales: { x: { type: "linear", min: 1, max: maxX, title: { display: true, text: "HST", font: { size: 10 } } }, y: { title: { display: true, text: yl, font: { size: 10 } } } } }
  });
  chart("c3a", mk("ProdPolong_tonSegar_ha", "Polong Segar (ton/ha)"));
  chart("c3b", mk("LAI", "LAI (m²/m²)"));
}
function renderGrafik4() {
  const rk = state.ringkas.filter(r => !r.gagal); if (!rk.length) return;
  const warna = ["#2D6A4F", "#0284C7", "#D97706", "#DC2626", "#7E22CE"];
  const labelPlugin = { id: "barLabels", afterDatasetsDraw(c) {
    const { ctx } = c; c.getDatasetMeta(0).data.forEach((bar, i) => {
      ctx.fillStyle = "#0F172A"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(rk[i].ProdPolong_tonSegar_ha.toFixed(2) + " t/ha", bar.x, bar.y - 22);
      ctx.fillStyle = rk[i].Perubahan_Hasil_pct >= 0 ? "#15803D" : "#B91C1C";
      ctx.fillText((rk[i].Perubahan_Hasil_pct >= 0 ? "+" : "") + rk[i].Perubahan_Hasil_pct + "%", bar.x, bar.y - 10);
    }); } };
  const o = OPT("ton/ha", "M0=Historis · M1=2030s · M2=2050s · M3=2070s · M4=2080s (SSP2-4.5 → SSP5-8.5)");
  o.scales.y.beginAtZero = true; o.scales.y.max = Math.max(...rk.map(r => r.ProdPolong_tonSegar_ha)) * 1.35;
  chart("c4", { type: "bar", data: { labels: rk.map(r => r.Kode), datasets: [
    { label: "Polong Segar (ton/ha)", data: rk.map(r => r.ProdPolong_tonSegar_ha), backgroundColor: rk.map((_, i) => warna[i % warna.length] + "E6"), borderRadius: 6, borderSkipped: false },
    { type: "line", label: "Acuan BPS 7,00 t/ha", data: rk.map(() => state.params.target_bps_segar), borderColor: "#94A3B8", borderDash: [8, 6], pointRadius: 0, borderWidth: 1.5 }] }, options: o, plugins: [labelPlugin] });
}

/* ---------------- tabel & ekspor ---------------- */
function renderTabel() {
  const cols = ["Kode", "Skenario", "Kelompok", "dTmax", "dTmin", "djf", "jja", "CO2_ppm", "Umur_Panen_HST", "Anthesis_HST", "LAI_maks", "Total_ETc_mm", "Total_ETa_mm", "Rerata_WDF", "Hari_Panas", "ProdPolong_tonBK_ha", "ProdPolong_tonSegar_ha", "Perubahan_Hasil_pct"];
  const rows = state.ringkas.filter(r => !r.gagal);
  $("tblRingkasan").innerHTML = "<table class='data-table'><thead><tr>" + cols.map(c => `<th>${c}</th>`).join("") + "</tr></thead><tbody>" +
    rows.map(r => `<tr class="${r.Kode === state.ringkas[state.aktifIdx]?.Kode ? "is-active font-semibold" : ""}">` + cols.map(c => `<td class='num'>${r[c]}</td>`).join("") + "</tr>").join("") + "</tbody></table>";
  const r = aktif();
  $("judulTabelHarian").textContent = namaAktif();
  if (!r) { $("tblHarian").innerHTML = ""; return; }
  const kc = Object.keys(r.harian[0]);
  $("tblHarian").innerHTML = "<table class='data-table compact'><thead><tr>" + kc.map(c => `<th>${c}</th>`).join("") + "</tr></thead><tbody>" +
    r.harian.map(row => "<tr>" + kc.map(c => `<td class='num'>${typeof row[c] === "number" ? +row[c].toPrecision(6) : row[c]}</td>`).join("") + "</tr>").join("") + "</tbody></table>";
}
function unduh(nama, isi) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isi.join("\n")], { type: "text/csv;charset=utf-8" }));
  a.download = nama; a.click(); URL.revokeObjectURL(a.href);
  toast("CSV diunduh: " + nama, "info");
}
function exportCSV(jenis) {
  if (jenis === "ringkasan") {
    const cols = ["Kode", "Kelompok", "Skenario", "Periode", "dTmax", "dTmin", "djf", "jja", "CO2_ppm", "Umur_Panen_HST", "Anthesis_HST", "LAI_maks", "Total_ETc_mm", "Total_ETa_mm", "Rerata_WDF", "Hari_Panas", "ProdPolong_tonBK_ha", "ProdPolong_tonSegar_ha", "Perubahan_Hasil_pct"];
    unduh("ringkasan_proyeksi_monsunal.csv", [cols.join(",")].concat(state.ringkas.filter(r => !r.gagal).map(r => cols.map(c => r[c]).join(","))));
  } else {
    const r = aktif(); if (!r) return;
    const kode = state.ringkas[state.aktifIdx].Kode;
    const cols = Object.keys(r.harian[0]);
    unduh(kode === "M0" ? "hasil_harian_baseline.csv" : `hasil_harian_${kode.toLowerCase()}.csv`,
      [cols.join(",")].concat(r.harian.map(row => cols.map(c => row[c]).join(","))));
  }
}

/* ---------------- dokumentasi parameter ---------------- */
const PARAM_DOC = [
  ["tgl_tanam", "2024-03-04", "—", "[ASUMSI][KALIBRASI]", "Acuan musim tanam utama (1 Maret) + geser tanam hasil kalibrasi +3 hari."],
  ["Lat / Lon", "-7.731 / 110.354", "°", "[PUSTAKA][KONVERSI]", "Stamet DIY WMO 96851; -773100 dinormalisasi; masuk rumus dalam radian."],
  ["Alt", "450", "mdpl", "[PUSTAKA]", "Jurnal Untidar (Kab. Magelang); koreksi tekanan P pada ETo."],
  ["slope_deg", "26", "derajat (°)", "[PUSTAKA]", "Jurnal Untidar: kemiringan lahan satuan DERAJAT (26° ≈ kelandaian 48,8%), bukan persen; konteks lahan saja."],
  ["tinggi_angin", "2", "m", "[ASUMSI]", "ERA5-Land 10 m dianggap setara 2 m (dampak ke ETo ≈ 0,3%)."],
  ["k", "0.63", "—", "[PUSTAKA]", "Manshuri et al. (2015) — pemadaman cahaya tajuk buncis."],
  ["sla", "250", "cm²/g", "[PUSTAKA]", "SLA buncis 250 cm²/g (rentang 200–300); luas daun per gram bobot kering."],
  ["rue", "1.52", "g/MJ", "[PUSTAKA][KALIBRASI]", "Efisiensi penggunaan radiasi buncis (rentang pustaka 1,5–2,2). Nilai 1,52 g/MJ dipilih dari kalibrasi 6 tahun BPS (RMSE minimum) dan dipakai untuk semua skenario."],
  ["tb", "6.8", "°C", "[PUSTAKA]", "Ferreira et al. (1997)."],
  ["tu1..tu5", "76/306/79/392/119", "°C·hari", "[PUSTAKA]", "Dapaah et al. (1999) & Skripsi IPB (2024) Tabel 2; Σ=972."],
  ["kg / km", "0.32 / 0.031", "fraksi / hari⁻¹", "[PUSTAKA]", "Respirasi pertumbuhan Amthor (2000); km pemeliharaan 0,031 (Iesel & Seymour 2000; Handoko 1994) pada suhu referensi 20°C — identik skripsi IPB 2024."],
  ["Kondisi awal", "0.15 / 6 / 3", "m²/m², g/m²", "[ASUMSI]", "Bibit berdaun 1 HST."],
  ["kadar_air_polong", "0.90", "fraksi", "[PUSTAKA]", "Kadar air polong buncis segar standar 90% (bobot kering 10%); segar = BK/(1−KA)."],
  ["target_bps_segar", "7.00", "ton/ha", "[PUSTAKA][KONVERSI]", "BPS Kab. Magelang 2024: 64.004 kw ÷ 914 ha."],
  ["KATawal / TLP / KL", "0.25 / 0.15 / 0.38", "m³/m³", "[PUSTAKA][KONVERSI]", "25% & 15% vol ÷100; KL: 242 mL/700 g × ρb 1.10."],
  ["Zr", "300", "mm", "[ASUMSI]", "Zona akar efektif KONSTAN 300 mm dari 1 HST sampai panen — tidak ada dinamika kedalaman akar per fase; kapasitas air KL×Zr & TLP×Zr ikut konstan."],
  ["runoff_frac", "0.35", "fraksi", "[ASUMSI]", "Fraksi limpasan TETAP 0,35 sepanjang musim (praktik petani konvensional); tidak diturunkan dari kemiringan. Varian mulsa jerami kontur (modul Penyelamatan Panen) menurunkannya ke 0,126."],
  ["coef_Ic / Ic_maks", "1.00 / 1.27", "mm", "[PUSTAKA]", "Zinke (1967) via Skripsi Pers. 8–9."],
  ["kc_fase", "0.50/0.80/1.05/1.05/0.90", "—", "[PUSTAKA][ASUMSI]", "FAO-56 (Allen et al. 1998) dipetakan 5 fase."],
  ["U / alpha / reset", "12.0 / 5.08 / 5.0", "mm, mm·hari⁻⁰·⁵", "[PUSTAKA][ASUMSI]", "Ritchie (1998) via Skripsi Pers. 12–13."],
  ["partisi", "matriks 5×4", "fraksi", "[ASUMSI]", "Alokasi asimilat per fase; tiap baris = 1."]
];
function renderDocParam() {
  $("tblParamDoc").innerHTML = "<table class='data-table compact'><thead><tr>" + ["Parameter", "Nilai Default", "Satuan", "Tag", "Sumber & Metode"].map(c => `<th>${c}</th>`).join("") + "</tr></thead><tbody>" +
    PARAM_DOC.map(r => `<tr><td class="num" style="color:#0f3d2e;font-weight:700">${r[0]}</td><td class='num'>${r[1]}</td><td>${r[2]}</td><td class='font-semibold' style='color:#2D6A4F'>${r[3]}</td><td style="white-space:normal;min-width:260px;line-height:1.5">${r[4]}</td></tr>`).join("") + "</tbody></table>";
}

/* ================= MODUL OPEN-METEO (SEASONAL FORECAST) ================= */
const OM_URL = "https://seasonal-api.open-meteo.com/v1/seasonal";
const OM_MODEL = "ecmwf_seas5_ensemble_mean";
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const DAILY_VARS = "temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean,windspeed_10m_max,shortwave_radiation_sum,sunshine_duration,et0_fao_evapotranspiration,weather_code";
const FC_HARI = 215;       // horizon Seasonal Forecast API ≈ 7 bulan
const FC_TAMPIL = 7;       // hari yang ditampilkan di kartu, grafik, dan skor mingguan
const FC_CACHE = "buncis_fc_seasonal";

function weatherIcon(code, size = 44) {
  // kode WMO -> ikon CSS beranimasi
  const rays = n => Array.from({ length: n }, (_, i) => `<i style="transform:rotate(${i * 360 / n}deg)"></i>`).join("");
  const drops = n => Array.from({ length: n }, (_, i) => `<span class="drop" style="left:${12 + i * 8}px;top:28px;animation-delay:${i * .25}s"></span>`).join("");
  let inner;
  if (code === 0 || code === 1) inner = `<div class="rays">${rays(8)}</div><div class="sun"></div>`;
  else if (code === 2 || code === 3) inner = `<div class="sun" style="inset:4px 14px 18px 4px;opacity:.85"></div><div class="cloud"></div>`;
  else if (code >= 45 && code <= 48) inner = `<div class="cloud"></div><div class="cloud" style="top:24px;left:10px;opacity:.6"></div>`;
  else if (code >= 95) inner = `<div class="cloud"></div><div class="bolt"></div>${drops(2)}`;
  else if (code >= 71 && code <= 77) inner = `<div class="cloud"></div><span class="drop" style="left:14px;top:28px;background:#BAE6FD;height:5px"></span><span class="drop" style="left:24px;top:30px;background:#BAE6FD;height:5px;animation-delay:.4s"></span>`;
  else inner = `<div class="cloud"></div>${drops(3)}`;
  return `<div class="wi" style="width:${size}px;height:${size}px">${inner}</div>`;
}
const WMO_LABEL = c => c === 0 ? "Cerah" : c === 1 ? "Cerah berawan" : c === 2 ? "Berawan" : c === 3 ? "Mendung" :
  c <= 48 ? "Kabut" : c <= 57 ? "Gerimis" : c <= 67 ? "Hujan" : c <= 77 ? "Salju" : c <= 82 ? "Hujan shower" : c <= 86 ? "Salju shower" : "Badai petir";

function skorHari(d) {
  const tm = (d.tmax + d.tmin) / 2;
  let sT = (tm >= 18 && tm <= 26) ? 100 : tm < 18 ? Math.max(0, 100 - (18 - tm) * 9) : Math.max(0, 100 - (tm - 26) * 11);
  if (d.tmax > 32) sT = Math.min(sT, 45);
  const sR = d.rain <= 5 ? 100 : d.rain <= 20 ? 100 - (d.rain - 5) * 1.2 : d.rain <= 40 ? 82 - (d.rain - 20) * 2.2 : Math.max(10, 38 - (d.rain - 40) * 1.2);
  const sH = (d.rh >= 60 && d.rh <= 85) ? 100 : Math.max(25, 100 - Math.abs(d.rh - 72) * 2.5);
  const sW = d.wind <= 20 ? 100 : Math.max(25, 100 - (d.wind - 20) * 2.2);   // angin Open-Meteo: km/jam
  return { skor: Math.round(.45 * sT + .25 * sR + .2 * sH + .1 * sW), tm, sT, sR, sH, sW };
}
function badgeSkor(s) {
  const [lab, col, bg] = s >= 80 ? ["Sangat Cocok", "#14532D", "#95D5B2"] : s >= 60 ? ["Cocok", "#1B4332", "#D8F3DC"] :
    s >= 40 ? ["Kurang Cocok", "#92400E", "#FEF3C7"] : ["Tidak Cocok", "#991B1B", "#FECACA"];
  return `<span class="badge" style="color:${col};background:${bg}">${lab}</span>`;
}
function simpanInput() {
  localStorage.setItem("buncis_inputs", JSON.stringify({
    luas: $("inpLuas").value, prod24: $("inpProd24").value,
    lat: $("inpLat").value, lon: $("inpLon").value, nama: state.fc?.loc?.nama || $("inpCari").value
  }));
}
function muatInput() {
  try {
    const s = JSON.parse(localStorage.getItem("buncis_inputs") || "null");
    if (s) { $("inpLuas").value = s.luas ?? 1; $("inpProd24").value = s.prod24 ?? 7; $("inpLat").value = s.lat ?? -7.731; $("inpLon").value = s.lon ?? 110.354; }
    const fc = JSON.parse(localStorage.getItem(FC_CACHE) || "null");
    if (fc && fc.sumber === "seasonal" && Array.isArray(fc.daily) && fc.daily.length >= 60) state.fc = fc;
    try { localStorage.removeItem("buncis_fc"); } catch (e) { /* cache 7 hari lama tidak dipakai lagi */ }
  } catch (e) { /* abaikan cache rusak */ }
}
async function fetchForecast() {
  if (state.fcLoading) return;
  state.fcLoading = true;
  const btn = $("btnFetch"); const asli = btn.innerHTML;
  btn.innerHTML = `<span class="spin"></span> Mengunduh…`; btn.disabled = true;
  $("fcStatus").textContent = "Menghubungi seasonal-api.open-meteo.com…";
  const lat = parseFloat($("inpLat").value), lon = parseFloat($("inpLon").value);
  if (state.fc && (Math.abs(state.fc.loc.lat - lat) > 1e-6 || Math.abs(state.fc.loc.lon - lon) > 1e-6))
    state.fc = { ...state.fc, loc: { nama: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon } };
  try {
    const u = `${OM_URL}?latitude=${lat}&longitude=${lon}&daily=${DAILY_VARS}&timezone=auto&forecast_days=${FC_HARI}&models=${OM_MODEL}`;
    const r = await fetch(u);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    if (j.error) throw new Error(j.reason || "API error");
    const d = j.daily;
    if (!d || !Array.isArray(d.time) || !d.time.length) throw new Error("data harian kosong");
    const daily = d.time.map((t, i) => ({
      date: t, tmax: d.temperature_2m_max?.[i] ?? 0, tmin: d.temperature_2m_min?.[i] ?? 0,
      rain: d.precipitation_sum?.[i] ?? 0, prob: null,
      rh: d.relative_humidity_2m_mean?.[i] ?? 70, wind: d.windspeed_10m_max?.[i] ?? 0,
      ssrd: d.shortwave_radiation_sum?.[i] ?? null, sun: d.sunshine_duration?.[i] ?? null,
      et0: d.et0_fao_evapotranspiration?.[i] ?? null, code: d.weather_code?.[i] ?? 2
    }));
    const d0 = daily[0];
    state.fc = {
      sumber: "seasonal", model: "ECMWF SEAS5 ensemble mean", horizonHari: daily.length,
      loc: { nama: state.fc?.loc?.nama || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon },
      fetchedAt: new Date().toISOString(),
      current: {
        temperature_2m: +((d0.tmax + d0.tmin) / 2).toFixed(1),
        relative_humidity_2m: d0.rh, wind_speed_10m: d0.wind,
        weather_code: d0.code, precipitation: d0.rain
      },
      daily
    };
    localStorage.setItem(FC_CACHE, JSON.stringify(state.fc));
    $("fcStatus").innerHTML = `✓ Diunduh ${new Date(state.fc.fetchedAt).toLocaleString("id-ID")} · zona waktu ${j.timezone} · sumber Open-Meteo Seasonal Forecast API (ECMWF SEAS5 ensemble mean, ${daily.length} hari ≈ 7 bulan).`;
    toast("Forecast musiman 7 bulan berhasil diunduh dari Open-Meteo", "info");
    renderForecast();
    if (state.rescue && state.rescue.sumber === "fc" && !$("tabRescue").classList.contains("hidden")) runRescue();
  } catch (e) {
    $("fcStatus").textContent = "✗ Gagal mengunduh (" + e.message + "). " + (state.fc ? "Menampilkan cache terakhir." : "Periksa koneksi internet, lalu coba lagi.");
    toast("Gagal unduh Open-Meteo: " + e.message, "err");
    if (state.fc) renderForecast();
  } finally { state.fcLoading = false; btn.innerHTML = asli; btn.disabled = false; }
}
async function cariLokasi() {
  const q = $("inpCari").value.trim(); if (!q) return;
  $("hasilCari").innerHTML = `<span class="text-[11px] text-slate-500"><span class="spin" style="border-color:#cbd5e1;border-top-color:#0369A1"></span> mencari…</span>`;
  try {
    const r = await fetch(`${GEO_URL}?name=${encodeURIComponent(q)}&count=6&language=id&format=json`);
    const j = await r.json();
    const res = j.results || [];
    if (!res.length) { $("hasilCari").innerHTML = `<span class="text-[11px] text-red-600">Tidak ditemukan.</span>`; return; }
    $("hasilCari").innerHTML = res.map((x, i) =>
      `<button data-i="${i}" class="geo chip text-[11px] px-2 py-1 rounded-lg bg-white">${x.name}${x.admin1 ? ", " + x.admin1 : ""} <span class="text-slate-400">(${x.latitude.toFixed(2)}, ${x.longitude.toFixed(2)})</span></button>`).join("");
    $("hasilCari").querySelectorAll(".geo").forEach(b => b.onclick = () => {
      const x = res[+b.dataset.i];
      $("inpLat").value = x.latitude; $("inpLon").value = x.longitude;
      state.fc = state.fc ? { ...state.fc, loc: { nama: x.name + (x.admin1 ? ", " + x.admin1 : ""), lat: x.latitude, lon: x.longitude } } : null;
      $("hasilCari").innerHTML = `<span class="text-[11px] font-semibold" style="color:#2D6A4F">✓ ${x.name}</span>`;
      simpanInput(); fetchForecast();
    });
  } catch (e) { $("hasilCari").innerHTML = `<span class="text-[11px] text-red-600">Geocoding gagal: ${e.message}</span>`; }
}
function rowsForecast(fc) {
  return fc.daily.map(d => ({
    tgl: d.date, suhu: (d.tmax + d.tmin) / 2, rh: d.rh, ch: d.rain, angin: d.wind,
    ssrd_mj: d.ssrd ?? undefined, lama: d.sun != null ? d.sun / 3600 : undefined
  }));
}
function renderForecast() {
  const fc = state.fc; if (!fc) return;
  $("fcWrap").classList.remove("hidden");
  $("fcLoc").textContent = `${fc.loc.nama} (${fc.loc.lat.toFixed(3)}, ${fc.loc.lon.toFixed(3)}) · forecast musiman ${fc.daily.length} hari`;
  // cuaca hari ini
  const c = fc.current || {};
  $("curIcon").outerHTML = weatherIcon(c.weather_code ?? 2, 52).replace('class="wi"', 'class="wi" id="curIcon"');
  $("curTeks").textContent = (c.temperature_2m ?? "–") + " °C";
  $("curDetail").textContent = `${WMO_LABEL(c.weather_code ?? 2)} · RH ${c.relative_humidity_2m ?? "–"}% · angin ${c.wind_speed_10m ?? "–"} km/j · rerata Tmax/Tmin hari ini`;
  // skor & verdict: 7 hari pertama dari forecast musiman
  const tampil = fc.daily.slice(0, FC_TAMPIL);
  const skor = tampil.map(skorHari);
  const totalRain = tampil.reduce((a, d) => a + d.rain, 0);
  let overall = Math.round(skor.reduce((a, s) => a + s.skor, 0) / skor.length);
  const notes = [];
  if (totalRain < 10) { overall -= 15; notes.push(`Hujan 7 hari hanya ${totalRain.toFixed(1)} mm (<10 mm) — defisit air awal pertumbuhan; pertimbangkan irigasi.`); }
  else if (totalRain > 150) { overall -= 20; notes.push(`Hujan 7 hari ${totalRain.toFixed(0)} mm (>150 mm) — risiko genangan & gugur bunga; tunda tanam atau perbaiki drainase.`); }
  else if (totalRain > 120) { overall -= 12; notes.push(`Hujan 7 hari ${totalRain.toFixed(0)} mm (>120 mm) — tanah jenuh air; wajib bedengan & drainase lancar sebelum tanam.`); }
  else if (totalRain > 60) { overall -= 5; notes.push(`Hujan 7 hari ${totalRain.toFixed(0)} mm (60–120 mm) — cukup basah; pastikan drainase bedengan agar perkecambahan tidak busuk.`); }
  else notes.push(`Total hujan 7 hari ${totalRain.toFixed(1)} mm — pasokan air awal musim memadai (kebutuhan ±20–40 mm/minggu).`);
  const panas = tampil.filter(d => d.tmax > 32).length;
  if (panas) notes.push(`${panas} hari bersuhu maks >32 °C — risiko gugur bunga & polong muda [ASUMSI ambang].`);
  const dingin = tampil.filter(d => (d.tmax + d.tmin) / 2 < 15).length;
  if (dingin) notes.push(`${dingin} hari bersuhu rerata <15 °C — pertumbuhan melambat (Tb = 6,8 °C).`);
  const rhAvg = tampil.reduce((a, d) => a + d.rh, 0) / tampil.length;
  notes.push(`RH rerata ${rhAvg.toFixed(0)}% (optimum buncis 60–85%); RH tinggi + hujan berturut-turut menaikkan risiko antraknosa.`);
  overall = Math.max(0, Math.min(100, overall));
  const [vl, vc] = overall >= 80 ? ["Sangat Cocok", "#2D6A4F"] : overall >= 60 ? ["Cocok", "#40916C"] : overall >= 40 ? ["Kurang Cocok", "#D97706"] : ["Tidak Cocok", "#DC2626"];
  $("verdict").textContent = vl; $("verdict").style.color = vc;
  const arc = $("gaugeArc");
  arc.style.stroke = vc; arc.style.strokeDashoffset = 314.16 * (1 - overall / 100);
  $("gaugeVal").textContent = overall;
  // jendela tanam terbaik (3 hari berturut pada 7 hari pertama)
  let best = 0, bi = 0;
  for (let i = 0; i + 2 < skor.length; i++) { const s = skor[i].skor + skor[i + 1].skor + skor[i + 2].skor; if (s > best) { best = s; bi = i; } }
  const fmt = d => new Date(d + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  $("windowSaran").textContent = `Jendela tanam terbaik (7 hari pertama): ${fmt(tampil[bi].date)} – ${fmt(tampil[bi + 2].date)} (skor ${Math.round(best / 3)}/100).`;
  $("fcNotes").innerHTML = notes.map(n => `<li>${n}</li>`).join("");
  // kartu harian (7 hari pertama)
  $("dayCards").innerHTML = tampil.map((d, i) => {
    const s = skor[i];
    const scoreClass = s.skor >= 80 ? "s-great" : s.skor >= 60 ? "s-good" : s.skor >= 40 ? "s-mid" : "s-low";
    return `<div class="daycard ${scoreClass}" style="animation-delay:${i * 70}ms">
      <p class="text-[10px] font-bold text-slate-500">${new Date(d.date + "T00:00:00").toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}</p>
      <div class="flex justify-center my-1">${weatherIcon(d.code, 40)}</div>
      <p class="text-[9.5px] text-slate-500">${WMO_LABEL(d.code)}</p>
      <p class="num font-extrabold text-sm mt-1"><span style="color:#DC2626">${d.tmax.toFixed(0)}°</span> <span style="color:#0369A1">${d.tmin.toFixed(0)}°</span></p>
      <p class="num text-[10px]" style="color:#0284C7">💧 ${d.rain.toFixed(1)} mm</p>
      <p class="text-[9px] text-slate-500 num">RH ${d.rh.toFixed(0)}% · ${d.wind.toFixed(0)} km/j</p>
      <div class="mt-1.5">${badgeSkor(s.skor)}</div>
      <p class="num text-[10.5px] font-bold mt-0.5" style="color:${vc}">${s.skor}/100</p>
    </div>`;
  }).join("");
  // grafik forecast (7 hari pertama)
  const o = OPT("Suhu (°C)", "Tanggal");
  o.scales.y1 = { position: "right", title: { display: true, text: "Curah hujan (mm)", font: { size: 10 } }, grid: { drawOnChartArea: false }, beginAtZero: true };
  chart("c5", { type: "bar", data: { labels: tampil.map(d => fmt(d.date)), datasets: [
    { type: "bar", label: "Curah hujan (mm)", data: tampil.map(d => d.rain), backgroundColor: "rgba(2,132,199,.45)", borderColor: "#0284C7", borderWidth: 1, borderRadius: 5, yAxisID: "y1" },
    { type: "line", label: "T maks (°C)", data: tampil.map(d => d.tmax), borderColor: "#DC2626", backgroundColor: "#DC2626", pointRadius: 3, borderWidth: 2, tension: .3, yAxisID: "y" },
    { type: "line", label: "T min (°C)", data: tampil.map(d => d.tmin), borderColor: "#0369A1", backgroundColor: "#0369A1", pointRadius: 3, borderWidth: 2, tension: .3, yAxisID: "y" },
    { type: "line", label: "T rerata (°C)", data: tampil.map(d => (d.tmax + d.tmin) / 2), borderColor: "#D97706", borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5, yAxisID: "y" }] }, options: o });
  // proyeksi model: seluruh horizon forecast musiman sampai matang
  const luas = Math.max(0.01, parseFloat($("inpLuas").value) || 1);
  const prod24 = Math.max(0.1, parseFloat($("inpProd24").value) || 7);
  let projHtml;
  try {
    const prep = preprocessWeather(rowsForecast(fc));
    const res = simulasiBuncis(prep, state.params, new Date(fc.daily[0].date + "T00:00:00Z"), 0, 1);
    if (!res) throw new Error("belum matang");
    const ak = res.harian.at(-1);
    const segar = ak.ProdPolong_tonSegar_ha;
    const est = segar * luas, base24 = prod24 * luas, delta = (segar / prod24 - 1) * 100;
    projHtml =
      kpiCard("", UI_ICONS.calendar, "Umur panen proyeksi", ak.HST + " HST", "tanam " + fmt(fc.daily[0].date)) +
      kpiCard("k-red", UI_ICONS.bean, "Polong segar proyeksi", segar.toFixed(2) + " t/ha", `model + forecast musiman SEAS5 (${fc.daily.length} hari)`) +
      kpiCard("k-amber", UI_ICONS.wheat, "Estimasi produksi Anda", est.toFixed(2) + " ton", `= ${segar.toFixed(2)} t/ha × ${luas} ha`) +
      kpiCard(delta >= 0 ? "k-valid" : "k-red", UI_ICONS.scale, "vs capaian 2024 Anda", (delta >= 0 ? "+" : "") + delta.toFixed(1) + "%", `2024: ${base24.toFixed(2)} ton (${prod24} t/ha × ${luas} ha)`);
  } catch (e) {
    projHtml = `<div class="col-span-full text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs">Proyeksi model tidak dapat dihitung (${e.message}). Skor kelayakan di atas tetap berlaku.</div>`;
  }
  $("projCards").innerHTML = projHtml;
  // tabel forecast: seluruh horizon forecast musiman
  const cols = ["Tanggal", "Cuaca", "Tmaks", "Tmin", "CH_mm", "Prob_%", "RH_%", "Angin_km/j", "SSRD_MJ", "ET0_mm", "Skor", "Kategori"];
  $("tblForecast").innerHTML = "<table class='data-table'><thead><tr>" + cols.map(c => `<th>${c}</th>`).join("") + "</tr></thead><tbody>" +
    fc.daily.map(d => {
      const s = skorHari(d);
      return `<tr><td class='num'>${d.date}</td><td>${WMO_LABEL(d.code)}</td><td class='num'>${d.tmax}</td><td class='num'>${d.tmin}</td><td class='num'>${d.rain}</td><td class='num'>–</td><td class='num'>${d.rh}</td><td class='num'>${d.wind}</td><td class='num'>${d.ssrd ?? "–"}</td><td class='num'>${d.et0 ?? "–"}</td><td class='num font-bold'>${s.skor}</td><td>${badgeSkor(s.skor)}</td></tr>`;
    }).join("") + "</tbody></table>";
}
function exportForecast() {
  const fc = state.fc; if (!fc) return;
  const cols = ["tanggal", "cuaca", "tmax_c", "tmin_c", "ch_mm", "prob_hujan_pct", "rh_pct", "angin_kmj", "ssrd_mj", "et0_mm", "skor", "kategori"];
  const rows = fc.daily.map((d) => { const s = skorHari(d); return [d.date, WMO_LABEL(d.code), d.tmax, d.tmin, d.rain, "", d.rh, d.wind, d.ssrd ?? "", d.et0 ?? "", s.skor, s.skor >= 80 ? "Sangat Cocok" : s.skor >= 60 ? "Cocok" : s.skor >= 40 ? "Kurang Cocok" : "Tidak Cocok"].join(","); });
  unduh(`forecast_musiman_${fc.daily.length}hari.csv`, [cols.join(",")].concat(rows));
}

/* ---------------- render gabungan & reveal ---------------- */
function renderAll() { renderKPI(); renderGrafik1(); renderGrafik2(); renderGrafik3(); renderGrafik4(); renderTabel(); renderScenInfo(); if (window.Growth) Growth.refresh(); if (window.Lab) Lab.refreshDash(); }
const io = ("IntersectionObserver" in window) ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }), { threshold: .08 }) : null;
function observeReveals() {
  document.querySelectorAll(".reveal:not(.on)").forEach(el => {
    if (el.dataset.rv) return;
    el.dataset.rv = "1";
    if (io) io.observe(el);
    // jaring pengaman: bila IO tidak fires (webview/headless), elemen dalam viewport tetap tampil
    setTimeout(() => { if (!el.classList.contains("on") && el.getBoundingClientRect().top < innerHeight * 1.05) el.classList.add("on"); }, 900);
  });
}

/* ---------------- binding UI ---------------- */
/* ---------------- modul penyelamatan panen (adapt_engine.js) ---------------- */
const RESCUE_DEFAUL = { dT: 2, fCH: 0.8, mulsa: false, dosis: 58, jadwal: "kaku_21hst", irig: false, pht: false, harga: 5000, sistem: "monokultur", sumber: "klim" };
try { state.rescue = Object.assign({}, RESCUE_DEFAUL, JSON.parse(localStorage.getItem("buncis_rescue") || "{}")); }
catch { state.rescue = Object.assign({}, RESCUE_DEFAUL); }
const TUAS_KONV = { mulsa: "bekas", dosisP: 58, jadwalP: "kaku_21hst", irigasi: false, pht: false };
const fmtRp = x => "Rp" + Math.round(x).toLocaleString("id-ID");
const fmtTgl = d => new Date(d + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const tuasRescue = () => { const r = state.rescue; return { mulsa: r.mulsa ? "jerami" : "bekas", dosisP: r.dosis, jadwalP: r.jadwal, irigasi: r.irig, pht: r.pht }; };
const simpanRescue = () => localStorage.setItem("buncis_rescue", JSON.stringify(state.rescue));

function syncRescueUI() {
  const r = state.rescue;
  $("rngRDT").value = r.dT; $("lblRDT").textContent = "+" + r.dT.toFixed(1);
  $("rngRFCH").value = r.fCH; $("lblRFCH").textContent = r.fCH.toFixed(2);
  $("rngDosis").value = r.dosis; $("lblDosis").textContent = r.dosis.toFixed(1);
  $("swMulsa").checked = r.mulsa; $("swIrig").checked = r.irig; $("swPHT").checked = r.pht;
  document.querySelectorAll("input[name=jadwalP]").forEach(rb => rb.checked = rb.value === r.jadwal);
  $("inpHarga").value = r.harga; $("selSistem").value = r.sistem;
  $("chipsIklim").querySelectorAll(".chip").forEach(b => b.classList.toggle("on", +b.dataset.dt === r.dT && +b.dataset.fch === r.fCH));
  $("chipsSumber").querySelectorAll(".chip").forEach(b => b.classList.toggle("on", b.dataset.sumber === r.sumber));
  $("resFcInfo").classList.toggle("hidden", r.sumber !== "fc");
  $("resSaranWrap").classList.toggle("hidden", !(r.sumber === "fc" && state.fc));
  $("cardMulsa").classList.toggle("on", r.mulsa);
  $("cardPupuk").classList.toggle("on", r.jadwal === "sinkron_TU76" || Math.abs(r.dosis - 97.9) < 0.05);
  $("cardAir").classList.toggle("on", r.irig || r.pht);
}

function rescuePrep() {
  if (state.rescue.sumber === "fc" && state.fc)
    return { prep: preprocessWeather(rowsForecast(state.fc)), tgl: new Date(state.fc.daily[0].date + "T00:00:00Z"), live: true };
  return { prep: state.prep, tgl: state.tglTanam, live: false };
}
function saranTuas(fc) {
  const tujuh = fc.daily.slice(0, FC_TAMPIL);
  const totalRain = tujuh.reduce((a, d) => a + d.rain, 0);
  const panas = tujuh.filter(d => d.tmax > 32).length;
  const rhAvg = tujuh.reduce((a, d) => a + d.rh, 0) / tujuh.length;
  const kering = totalRain < 20, basah = totalRain > 120;
  const s = { mulsa: kering || basah || panas > 0, dosis: 97.9, jadwal: "sinkron_TU76", irig: totalRain < 25, pht: panas > 0 || (rhAvg > 85 && totalRain > 60) };
  const alasan = [
    `Hujan 7 hari ${totalRain.toFixed(1)} mm → mulsa jerami ${s.mulsa ? (kering ? "ON (hemat air tanah)" : basah ? "ON (tekan limpasan & erosi)" : "ON") : "OFF (air memadai, mulsa bekas cukup)"}; irigasi kritis ${s.irig ? "ON (defisit air awal musim)" : "OFF (pasokan awal cukup)"}.`,
    `${panas} hari bersuhu maks >32 °C → ${panas ? "mulsa ON (suhu mikro −0,4 °C) + PHT hayati ON (tekanan panas)" : "tidak ada tekanan panas ekstrem"}.`,
    `RH rerata ${rhAvg.toFixed(0)}%${rhAvg > 85 && totalRain > 60 ? " + minggu basah → PHT hayati ON (tekanan OPT)" : " → tekanan penyakit wajar"}.`,
    `Pupuk P selalu sinkron jam biologis TU-76 dengan dosis optimum 97,9 kg/ha — musim bergeser, kalender tidak bisa dipegang.`
  ];
  return { s, alasan };
}
async function bukaRescue() {
  if (state.rescue.sumber === "fc" && !state.fc) {
    await fetchForecast();
    if (!state.fc) { state.rescue.sumber = "klim"; syncRescueUI(); simpanRescue(); toast("Forecast musiman tidak tersedia; kembali ke klimatologi 2024.", "err"); }
  }
  runRescue();
}
function runRescue() {
  if (!state.prep) return;
  const r = state.rescue;
  if (r.sumber === "fc" && !state.fc) {
    state.rescueHasil = null; state.kombList = null;
    $("rescueKPI").innerHTML = `<div class="col-span-full text-sky-800 p-4 bg-sky-50 rounded-xl border border-sky-200 text-xs font-semibold">Forecast musiman Open-Meteo belum tersedia. Klik "↻ Perbarui" atau kembali ke 📚 Klimatologi 2024.</div>`;
    $("rescueMeta").innerHTML = ""; $("tblEkon").innerHTML = ""; $("tblKomb").innerHTML = ""; $("ekonDaerah").textContent = "";
    return;
  }
  const { prep, tgl, live } = rescuePrep();
  const konv = simulasiAdaptasi(prep, tgl, r.dT, r.fCH, TUAS_KONV);
  const reko = simulasiAdaptasi(prep, tgl, r.dT, r.fCH, tuasRescue());
  if (!konv || !reko) {
    state.rescueHasil = null; state.kombList = null;
    $("rescueKPI").innerHTML = `<div class="col-span-full text-red-700 p-4 bg-red-50 rounded-xl border border-red-200 text-xs font-semibold">Data cuaca tidak cukup sampai kemasakan (972 °C·hari) untuk skenario iklim ini. Geser tanggal tanam atau pakai data yang lebih panjang.</div>`;
    $("rescueMeta").innerHTML = ""; $("tblEkon").innerHTML = ""; $("tblKomb").innerHTML = ""; $("ekonDaerah").textContent = "";
    return;
  }
  const luas = Math.max(0.01, parseFloat($("inpLuas").value) || 1);
  const ev = evaluasiAdaptasi(konv, reko, { harga: r.harga, luasHa: luas, sistem: r.sistem });
  state.rescueHasil = { konv, reko, ev, luas, live, tgl };
  renderRescue();
}

function renderRescue() {
  const { konv, reko, ev, luas, live, tgl } = state.rescueHasil, r = state.rescue, m = reko.meta;
  $("resLuas").textContent = luas;
  $("resFcInfo").classList.toggle("hidden", !live);
  $("resSaranWrap").classList.toggle("hidden", !(live && state.fc));
  if (live && state.fc) {
    $("resFcTeks").innerHTML = `Tanam = <b>${state.fc.daily[0].date}</b> (hari pertama forecast) · forecast musiman SEAS5 Open-Meteo ${state.fc.loc.nama} (${state.fc.daily.length} hari ≈ 7 bulan, seluruhnya forecast) · diunduh ${new Date(state.fc.fetchedAt).toLocaleString("id-ID")}. Tanggal tanam panel kiri tidak dipakai; anomali ΔT/CH berlaku di atas forecast.`;
    $("resSaran").innerHTML = saranTuas(state.fc).alasan.map(a => `<li>${a}</li>`).join("");
  }
  $("rescueMeta").innerHTML = [
    live ? `🛰 Forecast musiman live · tanam ${fmtTgl(tgl.toISOString().slice(0, 10))}` : `📚 Klimatologi 2024 · tanam ${fmtTgl(tgl.toISOString().slice(0, 10))}`,
    `🌱 Pupuk masuk: <b>${m.hstPupuk} HST</b> (TU ${m.tuPupuk.toFixed(0)} °C·hari)`,
    `⏱ Faktor sinkron: <b>${m.faktorSinkron.toFixed(3)}</b>`,
    `💧 Irigasi: <b>${m.nIrigasi}×</b> · ${m.totalIrigasi_mm.toFixed(1)} mm`,
    `🌊 Limpasan: ${ev.runoffK.toFixed(1)} → <b>${ev.runoffR.toFixed(1)} mm</b>`,
    `🧪 P tercuci: <b>${m.P_tercuci_kg.toFixed(1)} kg</b> · P akhir ${m.P_akhir_kg.toFixed(1)} kg/ha`
  ].map(t => `<span class="px-2 py-1 rounded-lg bg-white border border-slate-200">${t}</span>`).join("");

  const dY = (ev.yR / ev.yK - 1) * 100;
  const num = (v, dec, suf = "") => `<span class="countup" data-to="${v}" data-dec="${dec}" data-suf="${suf}">0</span>`;
  $("rescueKPI").innerHTML =
    kpiCard("k-red", UI_ICONS.bean, "Polong Segar", num(ev.yR, 2, " t/ha"), `konv ${ev.yK.toFixed(2)} t/ha · Δ ${dY >= 0 ? "+" : ""}${dY.toFixed(1)}%`) +
    kpiCard("k-amber", UI_ICONS.wheat, `Produksi ${luas} ha`, num(ev.kgR, 0, " kg"), `konv ${Math.round(ev.kgK).toLocaleString("id-ID")} kg`) +
    kpiCard("k-valid", UI_ICONS.wallet, "Bersih / Musim", num(ev.netR / 1e6, 2, " jt"), `konv ${fmtRp(ev.netK)} · biaya paket +${fmtRp(ev.biayaAdapt)}`) +
    kpiCard(ev.risikoR <= ev.risikoK ? "k-sky" : "k-red", UI_ICONS.shield, "Risiko Jatuh (MC)", num(ev.risikoR, 1, "%"), `konv ${ev.risikoK.toFixed(1)}% · ambang ${fmtRp(ev.ambang)}`) +
    kpiCard("k-sky", UI_ICONS.wave, "WDF Bunga–Polong", num(ev.wdfR, 3), `konv ${ev.wdfK.toFixed(3)} · 1 = tanpa cekaman`) +
    kpiCard("", UI_ICONS.calendar, "Umur Panen", num(ev.hstR, 0, " HST"), `konv ${ev.hstK} HST · tanam ${fmtTgl(tgl.toISOString().slice(0, 10))}`);
  $("rescueKPI").querySelectorAll(".countup").forEach(countUp);

  const nMax = Math.max(konv.harian.length, reko.harian.length);
  const labels = Array.from({ length: nMax }, (_, i) => i + 1);
  chart("c6a", {
    type: "line",
    data: { labels, datasets: [
      { label: "Konvensional", data: V(konv, "Polong_Segar_ton_ha"), borderColor: "#94A3B8", backgroundColor: "rgba(148,163,184,.15)", borderWidth: 2, pointRadius: 0, tension: .3, fill: true },
      { label: "Paket Anda", data: V(reko, "Polong_Segar_ton_ha"), borderColor: "#2D6A4F", backgroundColor: "rgba(45,106,79,.18)", borderWidth: 2.5, pointRadius: 0, tension: .3, fill: true }
    ] },
    options: OPT("Polong segar (ton/ha)")
  });
  const o6b = OPT("WDF (0–1)");
  o6b.scales.y1 = { position: "right", beginAtZero: true, title: { display: true, text: "Irigasi (mm)", font: { size: 10 } }, grid: { drawOnChartArea: false } };
  chart("c6b", {
    type: "bar",
    data: { labels, datasets: [
      { type: "bar", label: "Irigasi paket (mm)", data: V(reko, "Irigasi_mm"), backgroundColor: "rgba(56,189,248,.55)", yAxisID: "y1", barPercentage: 1, categoryPercentage: 1 },
      { type: "line", label: "WDF konv", data: V(konv, "WDF"), borderColor: "#94A3B8", borderWidth: 1.5, pointRadius: 0, tension: .3 },
      { type: "line", label: "WDF paket", data: V(reko, "WDF"), borderColor: "#2D6A4F", borderWidth: 2, pointRadius: 0, tension: .3 }
    ] },
    options: o6b
  });

  const baris = [
    ["Produksi polong segar (kg)", Math.round(ev.kgK).toLocaleString("id-ID"), Math.round(ev.kgR).toLocaleString("id-ID"), (ev.kgR - ev.kgK >= 0 ? "+" : "") + Math.round(ev.kgR - ev.kgK).toLocaleString("id-ID")],
    ["Pendapatan kotor", fmtRp(ev.kgK * r.harga), fmtRp(ev.kgR * r.harga), (ev.kgR >= ev.kgK ? "+" : "−") + fmtRp(Math.abs(ev.kgR - ev.kgK) * r.harga)],
    ["Biaya dasar (" + (r.sistem === "monokultur" ? "monokultur" : "tumpangsari") + ")", fmtRp(ev.biayaDasar), fmtRp(ev.biayaDasar), "—"],
    ["Biaya adaptasi (mulsa+P+irigasi)", "—", fmtRp(ev.biayaAdapt), "+" + fmtRp(ev.biayaAdapt)],
    ["<b>Pendapatan bersih</b>", "<b>" + fmtRp(ev.netK) + "</b>", `<b style="color:${ev.netR >= ev.netK ? "#2D6A4F" : "#DC2626"}">${fmtRp(ev.netR)}</b>`, `<b style="color:${ev.netR >= ev.netK ? "#2D6A4F" : "#DC2626"}">${(ev.netR >= ev.netK ? "+" : "−") + fmtRp(Math.abs(ev.netR - ev.netK))}</b>`],
    ["Risiko jatuh &lt; ambang (MC 500)", ev.risikoK.toFixed(1) + "%", ev.risikoR.toFixed(1) + "%", (ev.risikoR - ev.risikoK <= 0 ? "" : "+") + (ev.risikoR - ev.risikoK).toFixed(1) + " pp"],
    ["Skenario buruk (persentil-5)", fmtRp(ev.p5K), fmtRp(ev.p5R), (ev.p5R >= ev.p5K ? "+" : "−") + fmtRp(Math.abs(ev.p5R - ev.p5K))]
  ];
  $("tblEkon").innerHTML = `<table class="data-table"><thead><tr>
    <th>Metrik</th><th>Konvensional</th><th>Paket Anda</th><th>Selisih</th></tr></thead>
    <tbody>${baris.map(b => `<tr>${b.map((c, i) => `<td class="${i ? "num" : "font-semibold"}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  $("ekonDaerah").innerHTML = `🏙 <b>Skalasi Kabupaten Magelang (914 ha)</b>: konvensional ${ev.daerahK.toFixed(0)} ton vs paket Anda <b>${ev.daerahR.toFixed(0)} ton</b> — kuota BPS 6.400,4 ton ${ev.kuotaTercapai ? '<b style="color:#2D6A4F">✓ tercapai</b>' : '<b style="color:#B45309">belum tercapai</b>'}.`;

  state.kombList = hitungKombinasi();
  $("tblKomb").innerHTML = `<table class="data-table"><thead><tr>
    <th>#</th><th>Mulsa</th><th>Pupuk P</th><th>Irigasi</th><th>PHT</th>
    <th>Segar (t/ha)</th><th>Bersih (Rp)</th><th>Risiko</th><th>Δ vs konv</th><th></th></tr></thead>
    <tbody>${state.kombList.map((k, i) => `<tr class="${i === 0 ? "is-best" : ""}">
      <td class="num font-extrabold">${i + 1}</td>
      <td>${k.mulsa ? "🌾 jerami" : "bekas"}</td>
      <td class="num">${k.dosis.toFixed(1)} kg · ${k.jadwal === "sinkron_TU76" ? "sinkron TU" : "kaku 21"}</td>
      <td>${k.irig ? "✓" : "—"}</td><td>${k.pht ? "✓" : "—"}</td>
      <td class="num">${k.y.toFixed(2)}</td><td class="num">${fmtRp(k.net)}</td>
      <td class="num">${k.risiko.toFixed(1)}%</td>
      <td class="num" style="color:${k.dNet >= 0 ? "#2D6A4F" : "#DC2626"}">${(k.dNet >= 0 ? "+" : "−") + fmtRp(Math.abs(k.dNet))}</td>
      <td><button class="terapkan btn-mini" data-i="${i}">Terapkan</button></td></tr>`).join("")}</tbody></table>`;
  $("tblKomb").querySelectorAll(".terapkan").forEach(b => b.onclick = () => terapkanKomb(state.kombList[+b.dataset.i]));
}

function hitungKombinasi() {
  const { konv, ev, luas } = state.rescueHasil, r = state.rescue, out = [];
  const opsiP = [{ d: 58, j: "kaku_21hst" }, { d: 97.9, j: "sinkron_TU76" }];
  for (const mulsa of [false, true]) for (const p of opsiP) for (const irig of [false, true]) for (const pht of [false, true]) {
    const res = simulasiAdaptasi(state.prep, state.tglTanam, r.dT, r.fCH, { mulsa: mulsa ? "jerami" : "bekas", dosisP: p.d, jadwalP: p.j, irigasi: irig, pht });
    if (!res) continue;
    const e = evaluasiAdaptasi(konv, res, { harga: r.harga, luasHa: luas, sistem: r.sistem });
    out.push({ mulsa, dosis: p.d, jadwal: p.j, irig, pht, y: e.yR, net: e.netR, risiko: e.risikoR, dNet: e.netR - ev.netK });
  }
  out.sort((a, b) => b.net - a.net);
  return out;
}
function terapkanKomb(k) {
  Object.assign(state.rescue, { mulsa: k.mulsa, dosis: k.dosis, jadwal: k.jadwal, irig: k.irig, pht: k.pht });
  syncRescueUI(); simpanRescue(); runRescue();
  toast("Kombinasi peringkat diterapkan ke tuas perawatan");
}

function exportRescueHarian() {
  if (!state.rescueHasil) { toast("Modul penyelamatan belum punya hasil.", "err"); return; }
  const { konv, reko } = state.rescueHasil;
  const cols = Object.keys(konv.harian[0]);
  const lines = [["Paket", ...cols].join(",")];
  konv.harian.forEach(h => lines.push(["konvensional", ...cols.map(c => h[c])].join(",")));
  reko.harian.forEach(h => lines.push(["paket_anda", ...cols.map(c => h[c])].join(",")));
  unduh("harian_konv_vs_paket.csv", lines);
}
function exportRescueEkon() {
  if (!state.rescueHasil) { toast("Modul penyelamatan belum punya hasil.", "err"); return; }
  const { ev } = state.rescueHasil;
  const pairs = [["Polong_segar_ton_ha", "yK", "yR"], ["Produksi_kg", "kgK", "kgR"], ["Bersih_Rp", "netK", "netR"], ["Risiko_jatuh_pct", "risikoK", "risikoR"], ["p5_Rp", "p5K", "p5R"], ["Runoff_mm", "runoffK", "runoffR"], ["WDF_bunga_polong", "wdfK", "wdfR"], ["HST", "hstK", "hstR"], ["Daerah_ton", "daerahK", "daerahR"]];
  const lines = ["Metrik,Konvensional,Paket_Anda"].concat(pairs.map(([n, a, b]) => `${n},${ev[a]},${ev[b]}`));
  lines.push(`Biaya_dasar_Rp,${ev.biayaDasar},${ev.biayaDasar}`, `Biaya_adaptasi_Rp,0,${ev.biayaAdapt}`, `Ambang_jatuh_Rp,${ev.ambang},${ev.ambang}`);
  const src = state.rescueHasil.live ? "forecast_musiman_open_meteo" : "klimatologi_2024";
  const tglIso = state.rescueHasil.tgl.toISOString().slice(0, 10);
  lines.push(`Sumber_cuaca,${src},${src}`, `Tanggal_tanam,${tglIso},${tglIso}`);
  if (state.kombList) {
    lines.push("", "Peringkat,Mulsa,DosisP_kg,Jadwal,Irigasi,PHT,Segar_ton_ha,Bersih_Rp,Risiko_pct");
    state.kombList.forEach((k, i) => lines.push([i + 1, k.mulsa ? "jerami" : "bekas", k.dosis, k.jadwal, k.irig ? 1 : 0, k.pht ? 1 : 0, k.y.toFixed(3), Math.round(k.net), k.risiko.toFixed(1)].join(",")));
  }
  unduh("evaluasi_ekonomi.csv", lines);
}

function bindUI() {
  // chips skenario proyeksi monsunal
  $("chipsSken").innerHTML = MONSOON.map((s, i) => `<button class="chip scen ${i === 0 ? "on" : ""}" data-i="${i}" title="${s.nama} · ${s.jalur} · ΔTmax +${s.dTmax.toFixed(2)} / ΔTmin +${s.dTmin.toFixed(2)} °C · CO2 ${Math.round(s.co2)} ppm"><b>${s.kode}</b><span>${skenarioSingkat(s)}</span></button>`).join("") +
    `<button class="chip scen custom" id="chipKeLab" title="Buka Lab Skenario untuk kustom penuh"><b>⚙</b><span>Kustom lengkap · Lab Skenario</span></button>`;
  $("chipsSken").querySelectorAll(".chip").forEach(b => b.onclick = () => {
    if (b.id === "chipKeLab") { tutup(); const t = document.querySelector('.tabbtn[data-tab="tabLab"]'); if (t) t.click(); return; }
    state.aktifIdx = +b.dataset.i;
    $("chipsSken").querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b));
    renderKPI(); renderGrafik1(); renderGrafik2(); renderTabel();
    renderScenInfo();
  });
  renderScenInfo();
  $("btnRun").onclick = () => {
    const b = $("btnRun"), asli = b.innerHTML;
    b.innerHTML = `<span class="spin"></span> Menghitung ${MONSOON.length} proyeksi…`; b.disabled = true;
    setTimeout(() => { jalankanSemua(); b.innerHTML = asli; b.disabled = false; }, 220);
  };
  $("tglTanam").onchange = () => jalankanSemua();
  $("btnReset").onclick = () => {
    state.params = JSON.parse(JSON.stringify(P_KALIB));
    $("tglTanam").value = TGL_AWAL.toISOString().slice(0, 10);
    buildParamForm(); jalankanSemua();
    toast(KALIB_AWAL
      ? `Parameter dikembalikan ke hasil kalibrasi (RUE ${P_KALIB.rue.toFixed(2)} · tanam ${GESER_TANAM >= 0 ? "+" : "−"}${Math.abs(GESER_TANAM)} hari)`
      : "Parameter dikembalikan ke default pustaka");
  };
  document.querySelectorAll("input[name=src]").forEach(rb => rb.onchange = () => {
    $("fileCuaca").disabled = !(rb.value === "upload" && rb.checked);
    if (rb.value === "builtin") jalankanSemua();
  });
  $("fileCuaca").onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) {
      const fr = new FileReader();
      fr.onload = ev => {
        const wb = XLSX.read(ev.target.result, { type: "array", cellDates: true });
        state.uploadRows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
        toast(`XLSX terbaca: ${state.uploadRows.length} baris`, "info"); jalankanSemua();
      };
      fr.readAsArrayBuffer(f);
    } else {
      const rd = new FileReader();
      rd.onload = () => {
        const baris = rd.result.split(/\r?\n/).filter(l => l.trim());
        const sep = (baris[0].match(/;/g) || []).length > (baris[0].match(/,/g) || []).length ? ";" : ",";
        const head = baris[0].split(sep).map(s => s.trim().replace(/^"|"$/g, ""));
        state.uploadRows = baris.slice(1).map(l => { const v = l.split(sep); const o = {}; head.forEach((h, i) => o[h] = v[i]); return o; });
        toast(`CSV terbaca (${sep === ";" ? "titik koma" : "koma"}): ${state.uploadRows.length} baris`, "info"); jalankanSemua();
      };
      rd.readAsText(f);
    }
  };
  document.querySelectorAll(".ekspor").forEach(b => b.onclick = () => exportCSV(b.dataset.file));
  // sidebar drawer
  const tutup = () => { $("sidebar").classList.remove("open"); $("backdrop").classList.remove("on"); };
  $("btnSidebar").onclick = () => { $("sidebar").classList.toggle("open"); $("backdrop").classList.toggle("on", $("sidebar").classList.contains("open")); };
  $("btnSidebarClose").onclick = tutup;
  $("backdrop").onclick = tutup;
  // tabs
  document.querySelectorAll(".tabbtn").forEach(b => b.onclick = () => {
    document.querySelectorAll(".tabbtn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    if (matchMedia("(max-width:767px)").matches) b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    ["tabDash", "tabTumbuh", "tabSens", "tabLab", "tabKalib", "tabTanam", "tabRescue", "tabTabel", "tabRumus"].forEach(t => $(t).classList.add("hidden"));
    const sec = $(b.dataset.tab); sec.classList.remove("hidden"); sec.classList.remove("tab-anim");
    void sec.offsetWidth; sec.classList.add("tab-anim");
    observeReveals();
    if (b.dataset.tab === "tabTanam" && !state.fc && !state.fcLoading) fetchForecast();
    if (b.dataset.tab === "tabTanam" && state.fc) renderForecast();
    if (b.dataset.tab === "tabRescue") bukaRescue();
    if (b.dataset.tab === "tabTumbuh" && window.Growth) Growth.play();
    if (b.dataset.tab === "tabLab" && window.Lab) Lab.openLab();
    if (b.dataset.tab === "tabKalib" && window.Lab) Lab.openKalib();
    Object.values(CHARTS).forEach(c => c.resize());
  });
  // modul open-meteo
  $("btnFetch").onclick = fetchForecast;
  $("btnCari").onclick = cariLokasi;
  $("inpCari").onkeydown = e => { if (e.key === "Enter") cariLokasi(); };
  $("btnGeo").onclick = () => {
    if (!navigator.geolocation) { toast("Geolocation tidak tersedia di browser ini.", "err"); return; }
    navigator.geolocation.getCurrentPosition(p => {
      $("inpLat").value = p.coords.latitude.toFixed(3); $("inpLon").value = p.coords.longitude.toFixed(3);
      state.fc = state.fc ? { ...state.fc, loc: { nama: "Lokasi GPS saya", lat: p.coords.latitude, lon: p.coords.longitude } } : null;
      simpanInput(); fetchForecast();
    }, () => toast("Izin lokasi ditolak / tidak tersedia.", "err"));
  };
  ["inpLuas", "inpProd24", "inpLat", "inpLon"].forEach(id => $(id).addEventListener("input", () => { simpanInput(); if (state.fc) renderForecast(); if (state.rescueHasil) runRescue(); }));
  $("btnFcCsv").onclick = exportForecast;
  $("btnReplay").onclick = () => window.Intro.show();
  window.addEventListener("intro-entered", () => {
    document.querySelectorAll("#tabDash .reveal").forEach((el, i) => setTimeout(() => el.classList.add("on"), 150 + i * 160));
    observeReveals();
  });
  // modul penyelamatan panen
  syncRescueUI();
  $("chipsIklim").querySelectorAll(".chip").forEach(b => b.onclick = () => {
    state.rescue.dT = +b.dataset.dt; state.rescue.fCH = +b.dataset.fch;
    syncRescueUI(); simpanRescue(); runRescue();
  });
  let debR = 0;
  const geserRescue = () => { clearTimeout(debR); debR = setTimeout(() => { simpanRescue(); runRescue(); }, 120); };
  $("rngRDT").oninput = () => { state.rescue.dT = +$("rngRDT").value; syncRescueUI(); geserRescue(); };
  $("rngRFCH").oninput = () => { state.rescue.fCH = +$("rngRFCH").value; syncRescueUI(); geserRescue(); };
  $("rngDosis").oninput = () => { state.rescue.dosis = +$("rngDosis").value; syncRescueUI(); geserRescue(); };
  [["swMulsa", "mulsa"], ["swIrig", "irig"], ["swPHT", "pht"]].forEach(([id, key]) => $(id).onchange = () => {
    state.rescue[key] = $(id).checked; syncRescueUI(); simpanRescue(); runRescue();
  });
  document.querySelectorAll("input[name=jadwalP]").forEach(rb => rb.onchange = () => {
    if (!rb.checked) return;
    state.rescue.jadwal = rb.value; syncRescueUI(); simpanRescue(); runRescue();
  });
  $("inpHarga").oninput = () => { state.rescue.harga = Math.max(1000, +$("inpHarga").value || 5000); geserRescue(); };
  $("selSistem").onchange = () => { state.rescue.sistem = $("selSistem").value; simpanRescue(); runRescue(); };
  $("btnPraktik").onclick = () => {
    Object.assign(state.rescue, { mulsa: false, dosis: 58, jadwal: "kaku_21hst", irig: false, pht: false });
    syncRescueUI(); simpanRescue(); runRescue(); toast("Tuas kembali ke praktik petani saat ini");
  };
  $("btnPaket").onclick = () => {
    Object.assign(state.rescue, { mulsa: true, dosis: 97.9, jadwal: "sinkron_TU76", irig: true, pht: true });
    syncRescueUI(); simpanRescue(); runRescue(); toast("Paket penyuluh SLI: mulsa jerami + P sinkron TU + irigasi kritis + PHT");
  };
  $("btnResCsvHarian").onclick = exportRescueHarian;
  $("btnResCsvEkon").onclick = exportRescueEkon;
  $("chipsSumber").querySelectorAll(".chip").forEach(b => b.onclick = async () => {
    state.rescue.sumber = b.dataset.sumber; syncRescueUI(); simpanRescue();
    await bukaRescue();
  });
  $("btnResRefresh").onclick = async () => { await fetchForecast(); runRescue(); };
  $("btnSaran").onclick = () => {
    if (!state.fc) return;
    const { s } = saranTuas(state.fc);
    Object.assign(state.rescue, { mulsa: s.mulsa, dosis: s.dosis, jadwal: s.jadwal, irig: s.irig, pht: s.pht });
    syncRescueUI(); simpanRescue(); runRescue();
    toast("Saran otomatis dari cuaca minggu ini diterapkan ke tuas");
  };
}

/* ---------------- showcase: progres gulir, tur booth, sambutan, layar penuh ---------------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
const TOUR = [
  { tab: "tabDash", sel: "#kpiCards", judul: "Enam angka kunci panen", isi: "Umur panen, polong segar & kering, kebutuhan air, stres bunga (WDF), dan kekekalan massa. Semua angka dihitung ulang otomatis setiap skenario iklim berubah — coba perhatikan saat langkah berikutnya." },
  { tab: "tabDash", sel: "#chipsSken", judul: "Lima skenario proyeksi monsunal", isi: "M0–M4 mengikuti kerangka change-factor monsunal: ΔTmax/ΔTmin asimetris, anomali hujan DJF/JJA, dan CO2 per horizon (SSP2-4.5 → SSP5-8.5). Kami baru saja mengaktifkan M4 (2080s): lihat KPI dan grafik ikut berubah seketika. Untuk kustom penuh, buka ⚙ Lab Skenario.", aksi: () => document.querySelector('#chipsSken .chip[data-i="4"]').click() },
  { tab: "tabSens", sel: "#c3a", judul: "Sensitivitas per hari tumbuh", isi: "Kurva respons harian polong segar dan LAI kanopi untuk lima horizon proyeksi. Di sini terlihat fase mana yang paling rentan — pengisian polong paling sensitif terhadap panas, sementara CO2 tinggi menahan penurunan hasil di M3." },
  { tab: "tabTanam", sel: "#btnFetch", judul: "Kelayakan tanam live", isi: "Unduh forecast musiman 7 bulan (Open-Meteo Seasonal Forecast API, ECMWF SEAS5) untuk lokasi mana pun: 7 hari pertama diberi skor kelayakan tanam buncis, plus proyeksi panen dari luas lahan & produktivitas 2024 yang Anda isi — seluruhnya memakai data forecast, tanpa klimatologi lanjutan." },
  { tab: "tabRescue", sel: "#btnPaket", judul: "Penyelamatan panen", isi: "Bandingkan praktik petani vs paket penyuluh: mulsa jerami, pupuk P sinkron jam biologis (TU), irigasi hanya fase kritis berbunga, dan PHT. Kami baru menerapkan paket lengkap — lihat hasil dan risiko ekonominya melompat.", aksi: () => $("btnPaket").click() },
  { tab: "tabRescue", sel: "#tblKomb", judul: "Peringkat 16 kombinasi tuas", isi: "Semua kombinasi tuas dihitung dan diurutkan berdasarkan laba bersih. Klik Terapkan pada baris mana pun untuk memindahkan kombinasi itu ke tuas aktif — pengunjung bisa bereksperimen sendiri." },
  { tab: "tabTabel", sel: ".ekspor", judul: "Bawa pulang datanya", isi: "Seluruh hasil harian, ringkasan skenario, dan ekonomi penyelamatan bisa diekspor ke CSV. Silakan jelajahi sendiri — tombol ✨ Tur Booth selalu tersedia di atas bila ingin mengulang." },
  { tab: "tabTumbuh", sel: "#growthCanvas", judul: "Timelapse: benih → buncis", isi: "Saksikan pertumbuhan hari demi hari dari data simulasi: akar menyebar di zona perakaran 30 cm, batang & daun tumbuh, berbunga, polong mengisi, lalu matang. Lingkungan (hujan, panas) mengikuti skenario aktif. Tekan ⏸ lalu geser timeline untuk menjelajah sendiri.", aksi: () => window.Growth.play() },
];
let tourIdx = -1, tourBox = null, tourBusy = false;
function tourPos() {
  if (tourIdx < 0 || !tourBox) return;
  const r = tourBox.getBoundingClientRect(), s = $("tourSpot"), c = $("tourCard");
  s.style.left = (r.left - 6) + "px"; s.style.top = (r.top - 6) + "px";
  s.style.width = (r.width + 12) + "px"; s.style.height = (r.height + 12) + "px";
  const cw = c.offsetWidth || 360, ch = c.offsetHeight || 190, vw = innerWidth, vh = innerHeight;
  let left = r.right + 16;
  if (left + cw > vw - 12) left = r.left - cw - 16;
  if (left < 12) left = Math.min(Math.max(12, r.left), vw - cw - 12);
  let top = r.top;
  if (!(left + cw < r.left || left > r.right)) {
    top = r.bottom + 14;
    if (top + ch > vh - 12) top = r.top - ch - 14;
  }
  top = Math.min(Math.max(12, top), Math.max(12, vh - ch - 12));
  c.style.left = left + "px"; c.style.top = top + "px";
}
async function tourGo(i) {
  if (tourBusy) return; tourBusy = true;
  tourIdx = i; const st = TOUR[i];
  const el = document.querySelector(st.sel);
  const needSidebar = innerWidth < 1024 && !!el.closest("#sidebar");
  if (!needSidebar) { $("sidebar").classList.remove("open"); $("backdrop").classList.remove("on"); }
  document.querySelector(`.tabbtn[data-tab="${st.tab}"]`).click();
  await wait(520);
  if (needSidebar) { $("sidebar").classList.add("open"); $("backdrop").classList.add("on"); await wait(380); }
  if (st.aksi) { st.aksi(); await wait(700); }
  tourBox = el.closest(".panel") || el;
  tourBox.scrollIntoView({ block: "center", behavior: "smooth" });
  await wait(480);
  $("tourTitle").textContent = st.judul; $("tourBody").textContent = st.isi;
  $("tourDots").innerHTML = TOUR.map((_, j) => `<span class="${j === i ? "on" : ""}"></span>`).join("");
  $("btnTourPrev").disabled = i === 0;
  $("btnTourNext").textContent = i === TOUR.length - 1 ? "Selesai ✓" : "Lanjut →";
  $("tourSpot").hidden = false; $("tourCard").hidden = false;
  tourPos(); tourBusy = false;
}
function tourEnd() {
  tourIdx = -1; tourBox = null;
  $("tourSpot").hidden = true; $("tourCard").hidden = true;
  $("sidebar").classList.remove("open"); $("backdrop").classList.remove("on");
}
function bindShowcase() {
  const w = $("welcome");
  let sambut = true;
  try { sambut = !sessionStorage.getItem("buncis_welcome"); } catch (e) { }
  if (!sambut) w.remove();
  else {
    $("btnWelcomeClose").onclick = () => {
      try { sessionStorage.setItem("buncis_welcome", "1"); } catch (e) { }
      w.style.transition = "opacity .4s,transform .4s"; w.style.opacity = 0; w.style.transform = "translateY(-8px)";
      setTimeout(() => w.remove(), 420);
    };
    $("btnWelcomeTour").onclick = () => tourGo(0);
    $("btnWelcomeEkstrem").onclick = () => {
      document.querySelector('.tabbtn[data-tab="tabDash"]').click();
      document.querySelector('#chipsSken .chip[data-i="4"]').click();
      $("kpiCards").scrollIntoView({ behavior: "smooth", block: "center" });
      toast("Skenario M4 (2080s · SSP5-8.5) aktif — KPI & grafik berubah seketika");
    };
    $("btnWelcomeRescue").onclick = () => {
      document.querySelector('.tabbtn[data-tab="tabRescue"]').click();
      setTimeout(() => $("btnPaket").click(), 650);
    };
  }
  $("btnTour").onclick = () => tourGo(0);
  $("btnTourNext").onclick = () => tourIdx >= TOUR.length - 1 ? tourEnd() : tourGo(tourIdx + 1);
  $("btnTourPrev").onclick = () => { if (tourIdx > 0) tourGo(tourIdx - 1); };
  $("btnTourExit").onclick = tourEnd;
  $("btnFootReplay").onclick = () => window.Intro.show();
  $("btnFull").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) { toast("Layar penuh tidak tersedia di browser ini.", "err"); }
  };
  document.addEventListener("fullscreenchange", () => {
    const b = $("btnFull");
    if (b) b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg><span>${document.fullscreenElement ? "Normal" : "Layar Penuh"}</span>`;
  });
  $("btnTop").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const onScroll = () => {
    const h = document.documentElement, p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    $("scrollProg").style.width = (p * 100).toFixed(2) + "%";
    $("topbar").classList.toggle("scrolled", h.scrollTop > 8);
    $("btnTop").classList.toggle("show", h.scrollTop > 480);
    if (tourIdx >= 0) tourPos();
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { if (tourIdx >= 0) tourPos(); });
  document.addEventListener("keydown", e => {
    if (tourIdx < 0) return;
    if (e.key === "Escape") { tourEnd(); return; }
    if (["INPUT", "SELECT", "TEXTAREA"].includes((e.target.tagName || "").toUpperCase())) return;
    if (e.key === "ArrowRight") { e.preventDefault(); tourIdx >= TOUR.length - 1 ? tourEnd() : tourGo(tourIdx + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); if (tourIdx > 0) tourGo(tourIdx - 1); }
  });
  onScroll();
}

/* ---------------- init ---------------- */
muatInput();
if ($("tglTanam")) $("tglTanam").value = TGL_AWAL.toISOString().slice(0, 10);
buildParamForm();
renderDocParam();
bindUI();
bindShowcase();
jalankanSemua(true);
observeReveals();
const HASH_TABS = { "#dashboard": "tabDash", "#tumbuh": "tabTumbuh", "#sens": "tabSens", "#lab": "tabLab", "#kalib": "tabKalib", "#tanam": "tabTanam", "#rescue": "tabRescue", "#tabel": "tabTabel", "#rumus": "tabRumus" };
function bukaHash() {
  const t = HASH_TABS[location.hash];
  if (!t) return;
  const btn = document.querySelector(`.tabbtn[data-tab="${t}"]`);
  if (btn) btn.click();
}
if (location.hash && HASH_TABS[location.hash]) { window.Intro.hide(); bukaHash(); }
window.addEventListener("hashchange", bukaHash);
