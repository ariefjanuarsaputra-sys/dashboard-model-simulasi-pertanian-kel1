/* ============================================================================
 * APP_LAB.JS — Laboratorium skenario (monsunal / faktorial / manajemen G×E×M)
 * dan permukaan Kalibrasi & Validasi (metrik akurasi vs BPS Magelang).
 * Memakai mesin sim_engine.js + calib_engine.js; angka kalibrasi terkunci ke
 * parameter Magelang (P_DEFAUL) agar identik dengan Blok 6 Skenario_Iklim.R.
 * ========================================================================== */
"use strict";
(function () {
  const L = {};
  const fmt = (x, d = 2) => (isFinite(x) ? x.toFixed(d) : "–");
  const pct = (x, d = 1) => (isFinite(x) ? (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(d) + "%" : "–");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------------- keadaan lab ---------------- */
  const LAB_DEFAUL = { monsun: "M0", dTmax: 0, dTmin: 0, djf: 1, jja: 1, co2: 402, co2Gain: 1, musim: "MH", geser: 0, air: "RF", heatStress: true, tahun: 2024 };
  const lab = Object.assign({}, LAB_DEFAUL);
  let labPrep = null, labCache = null, kalibCache = null, kalibParamAktif = false, labBuilt = false, kalibBuilt = false;
  const airJenis = () => (PROTOKOL_AIR.find(p => p.kode === lab.air) || {}).jenis || null;
  const climOpt = () => ({ dTmax: lab.dTmax, dTmin: lab.dTmin, djf: lab.djf, jja: lab.jja, co2: lab.co2, co2Gain: lab.co2Gain, heatStress: lab.heatStress, irigasi: airJenis() });
  function getLabPrep() { if (!labPrep) labPrep = preprocessWeather(historyAllRows()); return labPrep; }
  function labTgl() {
    const base = lab.musim === "DJF" ? Date.UTC(lab.tahun, 10, 15) : Date.UTC(lab.tahun, 2, 1);
    return new Date(base + lab.geser * 86400000);
  }
  const paramsLab = () => state.params;

  /* ---------------- warna heatmap (hasil rendah→hangat, tinggi→hijau) ---------------- */
  const HEAT_STOPS = [[185, 28, 28], [220, 38, 38], [245, 158, 11], [197, 245, 214], [47, 158, 107], [23, 98, 74]];
  function heatColor(t) {
    t = Math.min(1, Math.max(0, t));
    const x = t * (HEAT_STOPS.length - 1), i = Math.min(HEAT_STOPS.length - 2, Math.floor(x)), f = x - i;
    const a = HEAT_STOPS[i], b = HEAT_STOPS[i + 1];
    return [0, 1, 2].map(k => Math.round(a[k] + (b[k] - a[k]) * f));
  }
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const lum = c => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

  /* ==========================================================================
   * DASHBOARD STRIP — basis kalibrasi & validasi
   * ========================================================================== */
  function getKalibLocked() { if (!kalibCache) kalibCache = jalankanKalibrasi(P_DEFAUL, { withLOO: true }); return kalibCache; }
  L.refreshDash = function () {
    const el = $("dashKalibStrip"); if (!el) return;
    const K = getKalibLocked();
    if (K.gagal) { el.innerHTML = ""; return; }
    const m = K.kal.metrik, v = K.val.rows.find(r => !r.outlier);
    const ml = K.loo ? K.loo.metrik : null;
    const fwd = K.forward && K.forward.metrik;
    const vgal = v ? (v.pred - v.Produktivitas_BPS) / v.Produktivitas_BPS * 100 : NaN;
    el.innerHTML = `<div class="dash-plain">
      <div class="dp-main">
        <div class="dp-eyebrow">Seberapa akurat model ini?</div>
        <div class="dp-title">Akurat untuk membandingkan musim, belum untuk menebak panen tahun depan.</div>
        <div class="dp-sub">Diuji pada 8 tahun normal dan tahun hasil tinggi 2024 memakai data BPS Magelang.</div>
        <div class="dp-metrics">
          <div class="dp-metric"><span class="l">RMSE</span><span class="v">${fmt(m.RMSE, 2)} <small>t/ha</small></span><span class="h">rata-rata meleset ±${fmt(m.RMSE, 2)} t/ha</span></div>
          <div class="dp-metric"><span class="l">R² uji silang</span><span class="v">${ml ? fmt(ml.R2, 2) : "–"}</span><span class="h">menjelaskan ±${ml ? fmt(ml.R2 * 100, 0) : "–"}% variasi antar-tahun</span></div>
          <div class="dp-metric"><span class="l">Galat 2024</span><span class="v">${fmt(Math.abs(vgal), 1)}<small>%</small></span><span class="h">tahun hasil tinggi masih di bawah dugaan</span></div>
          <div class="dp-metric"><span class="l">Indeks d</span><span class="v">${fmt(m.d_Willmott, 2)}</span><span class="h">0–1, makin dekat 1 makin cocok</span></div>
        </div>
        <div class="dp-foot">
          <span class="dp-status mid">Baik untuk skenario · bukan ramalan</span>
          <span style="font-size:9.5px;color:#83978c;font-weight:600">2020 &amp; 2023 outlier · R² 2024 dibaca dari uji multi-tahun${fwd && isFinite(fwd.R2) ? ` (forward ${fmt(fwd.R2, 2)})` : ""}</span>
        </div>
      </div>
      <div class="dp-go"><button class="btn btn-soft btn-sm" id="dkBukaKalib">Lihat uji model<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></button></div>
    </div>`;
    const b = $("dkBukaKalib"); if (b) b.onclick = () => { const t = document.querySelector('.tabbtn[data-tab="tabKalib"]'); if (t) t.click(); };
    // sinkronkan tab yang sedang terbuka bila parameter berubah
    if (!$("tabLab").classList.contains("hidden") && labBuilt) renderLab();
    if (!$("tabKalib").classList.contains("hidden") && kalibBuilt) renderKalib();
  };

  /* ==========================================================================
   * LAB SKENARIO
   * ========================================================================== */
  const CTL = [
    { k: "dTmax", label: "Δ Tmax", type: "range", min: 0, max: 4, step: 0.01, unit: "°C", hint: "Kenaikan suhu maksimum harian" },
    { k: "dTmin", label: "Δ Tmin", type: "range", min: 0, max: 4, step: 0.01, unit: "°C", hint: "Tmin naik lebih cepat (asimetri diurnal)" },
    { k: "djf", label: "Hujan DJF", type: "range", min: 0.7, max: 1.4, step: 0.01, unit: "×", hint: "Nov–Feb: musim tanam basah", pct: true },
    { k: "jja", label: "Hujan JJA", type: "range", min: 0.5, max: 1.3, step: 0.01, unit: "×", hint: "Mei–Agu: musim tanam kering", pct: true },
    { k: "co2", label: "CO₂", type: "range", min: 380, max: 900, step: 1, unit: "ppm", hint: "Memacu fotosintesis, menurunkan transpirasi" },
    { k: "co2Gain", label: "Efektivitas CO₂", type: "range", min: 0, max: 1.5, step: 0.05, unit: "×", hint: "0 = tanpa pupuk CO₂; 1 = respons penuh" },
    { k: "musim", label: "Musim tanam", type: "select", opts: [["MH", "MH · 1 Maret"], ["DJF", "DJF · 15 November"]], hint: "Jendela tanam monsunal" },
    { k: "geser", label: "Geser tanam", type: "stepper", min: -30, max: 30, step: 5, unit: "hari", hint: "SSD−15 / SSD / SSD+15" },
    { k: "air", label: "Protokol air", type: "select", opts: PROTOKOL_AIR.map(p => [p.kode, p.kode + " · " + p.nama]), hint: "Tadah hujan / irigasi suplementer" },
    { k: "tahun", label: "Tahun cuaca", type: "select", opts: HISTORY_YEARS.filter(y => y >= 2014 && y <= 2025).map(y => [String(y), String(y)]), hint: "Tahun baseline historis" },
    { k: "heatStress", label: "Cekaman panas", type: "switch", hint: "Pangkas polong bila Tmax > 30 °C saat bunga–polong" }
  ];

  function buildLab() {
    // chips monsunal
    $("labMonsun").innerHTML = MONSOON.map(m => `<button class="mons-card${m.kode === lab.monsun ? " on" : ""}" data-m="${m.kode}" style="--mc:${monsColor(m.kode)}">
      <div class="mons-kode">${m.kode}</div><div class="mons-nama">${m.nama.split("-")[1] || m.nama}</div>
      <div class="mons-per">${m.periode}</div><div class="mons-jalur">${m.jalur}</div>
      <div class="mons-delta">+${m.dTmax.toFixed(2)}/+${m.dTmin.toFixed(2)} °C · ${Math.round(m.co2)} ppm</div>
    </button>`).join("");
    $("labMonsun").querySelectorAll(".mons-card").forEach(b => b.onclick = () => {
      const m = MONSOON.find(x => x.kode === b.dataset.m); if (!m) return;
      Object.assign(lab, { monsun: m.kode, dTmax: m.dTmax, dTmin: m.dTmin, djf: m.djf, jja: m.jja, co2: m.co2 });
      syncLabInputs(); markMonsun(); scheduleLab();
    });
    // grid kendali
    $("labGrid").innerHTML = CTL.map(c => {
      let inner = "";
      if (c.type === "range") inner = `<input type="range" id="lc_${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${lab[c.k]}">`;
      else if (c.type === "select") inner = `<select id="lc_${c.k}">${c.opts.map(o => `<option value="${o[0]}"${String(lab[c.k]) === o[0] ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select>`;
      else if (c.type === "stepper") inner = `<div class="lab-stepper"><button type="button" data-step="-1" aria-label="kurangi">−</button><span class="step-val" id="lc_${c.k}_v">${lab[c.k] > 0 ? "+" : ""}${lab[c.k]}</span><button type="button" data-step="1" aria-label="tambah">+</button></div>`;
      else if (c.type === "switch") inner = `<div class="lab-switch"><span>${lab[c.k] ? "Aktif" : "Nonaktif"}</span><label class="sw"><input type="checkbox" id="lc_${c.k}"${lab[c.k] ? " checked" : ""}><i></i></label></div>`;
      const valBadge = (c.type === "range" || c.type === "stepper") ? `<span class="lab-ctl-val" id="lc_${c.k}_val"></span>` : "";
      return `<div class="lab-ctl${c.k === "co2" || c.k === "heatStress" ? " wide" : ""}">
        <div class="lab-ctl-head"><span class="lab-ctl-label">${c.label}</span>${valBadge}</div>
        ${inner}<div class="lab-ctl-hint">${c.hint}</div></div>`;
    }).join("");
    // binding
    CTL.forEach(c => {
      const el = $("lc_" + c.k); if (!el) return;
      if (c.type === "range") el.oninput = () => { lab[c.k] = parseFloat(el.value); if (["dTmax", "dTmin", "djf", "jja", "co2"].includes(c.k)) { lab.monsun = "Kustom"; markMonsun(); } updateCtlVal(c); scheduleLab(); };
      else if (c.type === "select") el.onchange = () => { lab[c.k] = c.k === "tahun" ? parseInt(el.value) : el.value; updateCtlVal(c); scheduleLab(); };
      else if (c.type === "switch") el.onchange = () => { lab[c.k] = el.checked; el.closest(".lab-switch").querySelector("span").textContent = el.checked ? "Aktif" : "Nonaktif"; scheduleLab(); };
      else if (c.type === "stepper") {
        el.parentElement.querySelectorAll("button").forEach(btn => btn.onclick = () => {
          lab[c.k] = Math.min(c.max, Math.max(c.min, lab[c.k] + (+btn.dataset.step) * c.step));
          $("lc_" + c.k + "_v").textContent = (lab[c.k] > 0 ? "+" : "") + lab[c.k]; updateCtlVal(c); scheduleLab();
        });
      }
      updateCtlVal(c);
    });
    $("labReset").onclick = () => { Object.assign(lab, LAB_DEFAUL); syncLabInputs(); markMonsun(); scheduleLab(); toast("Lab dikembalikan ke M0 historis"); };
    $("labAcak").onclick = () => {
      const rnd = (a, b, s) => Math.round((a + Math.random() * (b - a)) / s) * s;
      Object.assign(lab, { monsun: "Kustom", dTmax: rnd(0, 3.4, 0.01), dTmin: rnd(0, 3.8, 0.01), djf: rnd(0.85, 1.3, 0.01), jja: rnd(0.6, 1.1, 0.01), co2: rnd(402, 850, 1), co2Gain: rnd(0.5, 1.3, 0.05), geser: rnd(-15, 15, 5), air: PROTOKOL_AIR[Math.floor(Math.random() * 3)].kode, musim: Math.random() < 0.3 ? "DJF" : "MH" });
      syncLabInputs(); markMonsun(); scheduleLab(); toast("Skenario acak dimuat");
    };
    $("labEkspor").onclick = eksporLab;
    labBuilt = true;
  }
  function monsColor(k) { return { M0: "#2f9e6b", M1: "#0ea5e9", M2: "#f5a623", M3: "#d97706", M4: "#dc2626" }[k] || "#5d7268"; }
  function markMonsun() { $("labMonsun").querySelectorAll(".mons-card").forEach(b => b.classList.toggle("on", b.dataset.m === lab.monsun)); }
  function updateCtlVal(c) {
    const el = $("lc_" + c.k + "_val"); if (!el) return;
    let v = lab[c.k], txt;
    if (c.k === "dTmax" || c.k === "dTmin") txt = "+" + fmt(v, 2) + " °C";
    else if (c.pct) txt = pct((v - 1) * 100, 0);
    else if (c.k === "co2") txt = Math.round(v) + " ppm";
    else if (c.k === "co2Gain") txt = fmt(v, 2) + "×";
    else if (c.k === "geser") txt = (v > 0 ? "+" : "") + v + " hari";
    else txt = fmt(v, 2) + (c.unit || "");
    el.textContent = txt;
    el.className = "lab-ctl-val" + ((c.k === "dTmax" || c.k === "dTmin") ? " pos" : (c.pct ? (v >= 1 ? " neg" : " pos") : ""));
  }
  function syncLabInputs() {
    CTL.forEach(c => {
      const el = $("lc_" + c.k); if (!el) return;
      if (c.type === "range") el.value = lab[c.k];
      else if (c.type === "select") el.value = String(lab[c.k]);
      else if (c.type === "switch") { el.checked = lab[c.k]; const sp = el.closest(".lab-switch").querySelector("span"); if (sp) sp.textContent = lab[c.k] ? "Aktif" : "Nonaktif"; }
      else if (c.type === "stepper") $("lc_" + c.k + "_v").textContent = (lab[c.k] > 0 ? "+" : "") + lab[c.k];
      updateCtlVal(c);
    });
  }
  let labDeb = 0;
  function scheduleLab() { clearTimeout(labDeb); labDeb = setTimeout(renderLab, 70); }

  function renderLab() {
    if (!labBuilt) return;
    const params = paramsLab(), prep = getLabPrep(), tg = labTgl();
    const extra = { heatStress: lab.heatStress, co2Gain: lab.co2Gain, irigasi: airJenis() };
    const mons = jalankanMonsun(prep, params, tg, extra);
    const grid = jalankanFaktorial(prep, params, tg, extra);
    const clim = climOpt();
    const man = jalankanManajemen(prep, params, tg, clim);
    const activeRes = simulasiBuncis(prep, params, tg, 0, 1, clim);
    const activeResp = activeRes ? ringkasanRespons(activeRes) : null;
    labCache = { mons, grid, man, activeRes, activeResp, baseRes: mons[0].res, tg, clim };
    renderLabBadge(); renderLabKpi(); renderLabMons(); renderLabDaily(); renderLabHeat(); renderLabMan();
  }
  function renderLabBadge() {
    const m = MONSOON.find(x => x.kode === lab.monsun);
    const nm = lab.monsun === "Kustom" ? "Kustom" : (m ? m.kode + " · " + (m.nama.split("-")[1] || m.nama) : lab.monsun);
    $("labBadge").textContent = nm + " · " + (lab.musim === "DJF" ? "DJF" : "MH") + " " + lab.tahun + " · " + lab.air;
  }
  function renderLabKpi() {
    const r = labCache.activeResp, el = $("labKpi");
    if (!r) { el.innerHTML = `<div class="col-span-full text-red-700 p-4 bg-red-50 rounded-xl border border-red-200">Skenario aktif belum matang (ΣTU 972 °C·hari) dalam rentang cuaca. Coba tahun/musim lain atau kurangi geser tanam.</div>`; return; }
    const num = (v, d, suf = "") => `<span class="countup" data-to="${v}" data-dec="${d}" data-suf="${suf}">0</span>`;
    const okMass = r.maksResiduAir < WARN && r.maksResiduBiomassa < WARN;
    el.innerHTML =
      kpiCard("k-sky", UI_ICONS.calendar, "Hari ke antesis", num(r.Anthesis_HST || 0, 0, " HST"), "awal Fase-3 (bunga)") +
      kpiCard("", UI_ICONS.clock, "Masak fisiologis", num(r.Matang_HST, 0, " HST"), "ΣTU = 972 °C·hari") +
      kpiCard("k-amber", UI_ICONS.bean, "Bobot polong", num(r.Polong_g_m2, 1, " g/m²"), "bobot kering saat matang") +
      kpiCard("k-sun", UI_ICONS.wheat, "Biomassa atas tanah", num(r.Biomassa_Atas_g_m2, 1, " g/m²"), "daun + batang + polong") +
      kpiCard("k-valid", UI_ICONS.wave, "LAI maksimum", num(r.LAI_maks, 2), "puncak indeks luas daun") +
      kpiCard("k-red", UI_ICONS.scale, "Hasil polong segar", num(r.Hasil_Segar_ton_ha, 2, " t/ha"), `WDF ${fmt(r.Rerata_WDF, 3)} · ${okMass ? "massa ✓" : "massa ✗"} · panas ${r.Hari_Panas} hr`);
    el.querySelectorAll(".countup").forEach(countUp);
  }
  const labAnim = { duration: 260, easing: "easeOutQuart" };
  function labOpt(yl, xl, extra) {
    const o = OPT(yl, xl); o.animation = labAnim;
    if (extra) Object.assign(o, extra);
    return o;
  }
  function renderLabMons() {
    const mons = labCache.mons;
    const labels = mons.map(x => x.m.kode);
    const yields = mons.map(x => x.resp ? +x.resp.Hasil_Segar_ton_ha.toFixed(2) : null);
    const umur = mons.map(x => x.resp ? x.resp.Matang_HST : null);
    const colors = mons.map(x => monsColor(x.m.kode));
    const o = labOpt("Hasil polong segar (ton/ha)", "Horizon proyeksi");
    o.scales.y1 = { position: "right", title: { display: true, text: "Umur panen (HST)", font: { size: 9.5, weight: "600" }, color: "#8da196" }, grid: { drawOnChartArea: false }, border: { display: false }, ticks: { color: "#8da196", font: { size: 9.5 } }, suggestedMin: 40, suggestedMax: 60 };
    o.plugins.legend.display = true;
    chart("cLabMons", {
      data: {
        labels,
        datasets: [
          { type: "bar", label: "Hasil segar (t/ha)", data: yields, backgroundColor: colors.map(c => c + "cc"), borderColor: colors, borderWidth: 1.5, borderRadius: 7, yAxisID: "y", order: 2, barPercentage: 0.62 },
          { type: "line", label: "Umur panen (HST)", data: umur, borderColor: "#0a2018", backgroundColor: "#0a2018", borderWidth: 2, pointRadius: 3.5, pointBackgroundColor: "#fff", pointBorderWidth: 2, tension: 0.3, yAxisID: "y1", order: 1 }
        ]
      }, options: o
    });
  }
  function renderLabDaily() {
    const a = labCache.activeRes, b = labCache.baseRes;
    if (!a || !b) { chart("cLabDaily", { type: "line", data: { datasets: [] }, options: labOpt("", "") }); return; }
    const H = a.harian.map(x => x.HST);
    const o = labOpt("LAI (m²/m²)", "Hari Setelah Tanam (HST)");
    o.scales.y1 = { position: "right", min: 0, max: 1, title: { display: true, text: "WDF (cekaman air)", font: { size: 9.5, weight: "600" }, color: "#8da196" }, grid: { drawOnChartArea: false }, border: { display: false }, ticks: { color: "#8da196", font: { size: 9.5 } } };
    chart("cLabDaily", {
      type: "line",
      data: {
        labels: H,
        datasets: [
          { label: "LAI aktif", data: a.harian.map(x => +x.LAI.toFixed(3)), borderColor: "#2f9e6b", backgroundColor: "rgba(47,158,107,.10)", borderWidth: 2.4, fill: true, pointRadius: 0, tension: 0.3, yAxisID: "y" },
          { label: "LAI baseline M0", data: b.harian.map(x => +x.LAI.toFixed(3)), borderColor: "#9aab9f", borderWidth: 1.6, borderDash: [5, 4], fill: false, pointRadius: 0, tension: 0.3, yAxisID: "y" },
          { label: "WDF aktif", data: a.harian.map(x => +x.WDF.toFixed(3)), borderColor: "#0ea5e9", borderWidth: 1.8, fill: false, pointRadius: 0, tension: 0.3, yAxisID: "y1" }
        ]
      }, options: o
    });
  }
  function renderLabHeat() {
    const grid = labCache.grid;
    const vals = grid.filter(g => g.resp).map(g => g.resp.Hasil_Segar_ton_ha);
    const mn = Math.min(...vals), mx = Math.max(...vals);
    const base = grid.find(g => g.co2 === 402 && g.T === 0);
    const baseV = base && base.resp ? base.resp.Hasil_Segar_ton_ha : mn;
    const cell = (co2, T) => grid.find(g => g.co2 === co2 && g.T === T);
    let html = `<div class="heat-corner">CO₂ →<br>T ↓</div>`;
    CO2_LEVELS.forEach(c => html += `<div class="heat-colh">${c} ppm</div>`);
    T_LEVELS.forEach(T => {
      html += `<div class="heat-rowh">+${T} °C</div>`;
      CO2_LEVELS.forEach(co2 => {
        const g = cell(co2, T);
        if (!g || !g.resp) { html += `<div class="heat-cell" style="background:#eef2ef;color:#9aab9f"><span class="hv">–</span><span class="hd">gagal</span></div>`; return; }
        const v = g.resp.Hasil_Segar_ton_ha, t = mx > mn ? (v - mn) / (mx - mn) : 0.5;
        const c = heatColor(t), dark = lum(c) < 0.55;
        const fg = dark ? "#fff" : "#0a2018";
        const d = (v / baseV - 1) * 100;
        const on = (Math.abs(lab.co2 - co2) < 1 && Math.abs((lab.dTmax + lab.dTmin) / 2 - T) < 0.06);
        html += `<div class="heat-cell${on ? " on" : ""}" data-co2="${co2}" data-t="${T}" style="background:${rgb(c)};color:${fg}" title="CO₂ ${co2} ppm · +${T} °C → ${fmt(v, 2)} t/ha (${pct(d)} vs baseline)">
          ${T > 2 ? `<span class="hx">⚠</span>` : ""}<span class="hv">${fmt(v, 2)}</span><span class="hd">${pct(d, 0)}</span></div>`;
      });
    });
    const el = $("labHeat"); el.innerHTML = html;
    el.querySelectorAll(".heat-cell[data-co2]").forEach(c => c.onclick = () => {
      lab.co2 = +c.dataset.co2; lab.dTmax = +c.dataset.t; lab.dTmin = +c.dataset.t; lab.monsun = "Kustom";
      syncLabInputs(); markMonsun(); scheduleLab();
      toast(`Sel CO₂ ${c.dataset.co2} ppm · +${c.dataset.t} °C dimuat`);
    });
    $("labHeatLegend").innerHTML = `<span class="lo">${fmt(mn, 2)} t/ha</span><span class="bar"></span><span class="hi">${fmt(mx, 2)} t/ha</span><span style="margin-left:auto">⚠ = di atas titik jenuh +2 °C</span>`;
  }
  function renderLabMan() {
    const man = labCache.man;
    const ref = man.find(x => x.tanam.off === 0 && x.air.kode === "RF");
    const refV = ref && ref.resp ? ref.resp.Hasil_Segar_ton_ha : null;
    const ok = man.filter(x => x.resp);
    const best = ok.length ? ok.reduce((a, b) => (b.resp.Hasil_Segar_ton_ha > a.resp.Hasil_Segar_ton_ha ? b : a)) : null;
    let html = `<table class="data-table"><thead><tr><th>Tanggal tanam</th>` +
      PROTOKOL_AIR.map(p => `<th>${p.kode} · ${p.nama}</th>`).join("") + `</tr></thead><tbody>`;
    TANAM_OFFSET.forEach(t => {
      html += `<tr><td style="font-weight:700;color:#2c4438">${t.kode}<span style="display:block;font-size:8.5px;color:#93a79b;font-weight:600">${t.nama}</span></td>`;
      PROTOKOL_AIR.forEach(w => {
        const x = man.find(m => m.tanam.kode === t.kode && m.air.kode === w.kode);
        if (!x || !x.resp) { html += `<td style="color:#c0392b">gagal</td>`; return; }
        const v = x.resp.Hasil_Segar_ton_ha, d = refV ? (v / refV - 1) * 100 : 0;
        const isBest = best && x === best;
        const col = d >= 0 ? "#1d6b50" : "#b45309";
        html += `<td class="${isBest ? "is-best" : ""}"><b class="num" style="font-size:12px;color:#14332a">${fmt(v, 2)}</b> <span class="num" style="font-size:9.5px;font-weight:700;color:${col}">${pct(d, 1)}</span>${isBest ? `<span style="display:block;font-size:8px;font-weight:800;color:#1d6b50;letter-spacing:.06em">TERBAIK</span>` : ""}<span style="display:block;font-size:8.5px;color:#93a79b">irig ${x.resp.Total_Irigasi_mm} mm · WDF ${fmt(x.resp.Rerata_WDF, 2)}</span></td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table>`;
    $("labTblMan").innerHTML = html;
    const late = man.find(x => x.tanam.off === 15 && x.air.kode === "RF");
    const early = man.find(x => x.tanam.off === -15 && x.air.kode !== "RF");
    let note = `Acuan = <b>SSD tadah hujan</b>${refV ? ` (${fmt(refV, 2)} t/ha)` : ""}. `;
    if (late && late.resp && refV) note += `Tanam terlambat tanpa irigasi (SSD+15 RF) turun <b>${pct((late.resp.Hasil_Segar_ton_ha / refV - 1) * 100, 1)}</b> — jendela kering JJA memangkas pengisian polong. `;
    if (early && early.resp && refV) note += `Tanam lebih awal + irigasi (SSD−15 ${early.air.kode}) naik <b>${pct((early.resp.Hasil_Segar_ton_ha / refV - 1) * 100, 1)}</b>. `;
    note += `Protokol SI-A: 40 mm tiap 8 hari sejak 30 HST; SI-B: 100 mm × 3 sejak awal bunga.`;
    $("labManNote").innerHTML = note;
  }
  function eksporLab() {
    if (!labCache) { toast("Lab belum dihitung.", "err"); return; }
    const lines = [];
    lines.push("# LAPIS MONSUNAL M0-M4");
    lines.push(["Kode", "Horizon", " Jalur", "dTmax", "dTmin", "CO2_ppm", "DJF", "JJA", "Antesis_HST", "Matang_HST", "Polong_g_m2", "Biomassa_atas_g_m2", "LAI_maks", "Hasil_Segar_ton_ha", "Hasil_BK_ton_ha", "Total_ETc_mm", "Total_Irigasi_mm", "Hari_Panas", "Rerata_WDF"].join(","));
    labCache.mons.forEach(x => { if (!x.resp) return; const r = x.resp; lines.push([x.m.kode, x.m.periode, x.m.jalur, x.m.dTmax, x.m.dTmin, x.m.co2, x.m.djf, x.m.jja, r.Anthesis_HST, r.Matang_HST, r.Polong_g_m2.toFixed(2), r.Biomassa_Atas_g_m2.toFixed(2), r.LAI_maks.toFixed(3), r.Hasil_Segar_ton_ha.toFixed(3), r.Hasil_BK_ton_ha.toFixed(3), r.Total_ETc_mm.toFixed(1), r.Total_Irigasi_mm, r.Hari_Panas, r.Rerata_WDF.toFixed(3)].join(",")); });
    lines.push(""); lines.push("# FAKTORIAL CO2 x SUHU (16 sel)");
    lines.push(["CO2_ppm", "dT_C", "Matang_HST", "LAI_maks", "Hasil_Segar_ton_ha", "Hasil_BK_ton_ha", "Rerata_WDF"].join(","));
    labCache.grid.forEach(g => { if (!g.resp) return; lines.push([g.co2, g.T, g.resp.Matang_HST, g.resp.LAI_maks.toFixed(3), g.resp.Hasil_Segar_ton_ha.toFixed(3), g.resp.Hasil_BK_ton_ha.toFixed(3), g.resp.Rerata_WDF.toFixed(3)].join(",")); });
    lines.push(""); lines.push("# MANAJEMEN G x E x M (9 kombinasi)");
    lines.push(["Tanggal", "Offset_hari", "Air", "Irigasi_mm", "Matang_HST", "Hasil_Segar_ton_ha", "Rerata_WDF"].join(","));
    labCache.man.forEach(x => { if (!x.resp) return; lines.push([x.tanam.kode, x.tanam.off, x.air.kode, x.resp.Total_Irigasi_mm, x.resp.Matang_HST, x.resp.Hasil_Segar_ton_ha.toFixed(3), x.resp.Rerata_WDF.toFixed(3)].join(",")); });
    unduh("lab_skenario_iklim.csv", lines);
  }
  L.openLab = function () { if (!labBuilt) buildLab(); renderLab(); Object.values(CHARTS).forEach(c => c.resize()); };

  /* ==========================================================================
   * KALIBRASI & VALIDASI
   * ========================================================================== */
  function getKalib() {
    const K = kalibParamAktif ? jalankanKalibrasi(state.params) : getKalibLocked();
    if (K && !K.gagal) lengkapiAnalisis(K);
    return K;
  }
  function buildKalib() {
    $("kalibParamAktif").onchange = e => { kalibParamAktif = e.target.checked; renderKalib(); toast(kalibParamAktif ? "Kalibrasi memakai parameter panel aktif" : "Kalibrasi kembali ke parameter Magelang terkunci"); };
    $("kalibHitung").onclick = () => { if (!kalibParamAktif) kalibCache = null; renderKalib(); toast("Kalibrasi & validasi dihitung ulang"); };
    $("kalibEkspor").onclick = eksporKalib;
    kalibBuilt = true;
  }
  function renderKalib() {
    if (!kalibBuilt) return;
    const K = getKalib();
    if (K.gagal) { $("kalibKpi").innerHTML = `<div class="col-span-full text-red-700 p-4 bg-red-50 rounded-xl border border-red-200">${esc(K.alasan)}</div>`; return; }
    const m = K.kal.metrik;
    const ml = K.loo ? K.loo.metrik : null;
    const v = K.val.rows.find(r => !r.outlier) || K.val.rows[0];
    const outs = K.outlier.rows;
    $("kalibBadge").textContent = `${K.tahunKalibrasi.length} tahun normal · LOO ${K.loo ? K.loo.metrik.n : K.tahunKalibrasi.length} th · uji ${K.tahunValidasi.join(", ")}`;
    $("kalYearsKal").innerHTML = K.tahunKalibrasi.map(y => `<span class="yr">${y}</span>`).join("");
    $("kalYearsVal").innerHTML = K.tahunValidasi.map(y => `<span class="yr">${y}</span>`).join("") +
      K.tahunOutlier.map(y => `<span class="yr yr-out">${y}*</span>`).join("");
    // KPI metrik akurasi kalibrasi (R² & NSE ikut ditampilkan)
    const num = (v, d, suf = "") => `<span class="countup" data-to="${v}" data-dec="${d}" data-suf="${suf}">0</span>`;
    const el = $("kalibKpi");
    el.innerHTML =
      kpiCard("k-sky", UI_ICONS.scale, "RMSE", num(m.RMSE, 3, " t/ha"), "rata-rata meleset · makin kecil makin baik") +
      kpiCard("k-valid", UI_ICONS.wave, "R² LOO", ml ? num(ml.R2, 3) : "–", "daya duga jujur pada tahun baru") +
      kpiCard("", UI_ICONS.bean, "MAE", num(m.MAE, 3, " t/ha"), "rata-rata selisih, tanpa arah") +
      kpiCard("k-amber", UI_ICONS.drop, "MBE", num(m.MBE, 3, " t/ha"), "bias · positif = cenderung terlalu tinggi") +
      kpiCard("k-sun", UI_ICONS.wheat, "NRMSE", num(m.NRMSE_pct, 1, "%"), "galat relatif terhadap hasil rata-rata") +
      kpiCard("k-red", UI_ICONS.shield, "Galat rata-rata", num(m.Galat_pct, 1, "%"), "rata-rata persentase meleset") +
      kpiCard("k-valid", UI_ICONS.calendar, "Indeks d Willmott", num(m.d_Willmott, 3), "0–1 · makin dekat 1 makin cocok") +
      kpiCard("k-sky", UI_ICONS.wave, "R² in-sample", num(m.R2, 3), "kecocokan di data latih · bukan daya duga") +
      kpiCard("", UI_ICONS.clock, "NSE in-sample", num(m.NSE, 3), ">0 = lebih baik dari tebak rata-rata") +
      kpiCard("k-sky", UI_ICONS.scale, "MSE", num(m.MSE, 3), "rata-rata galat kuadrat (t/ha)²");
    el.querySelectorAll(".countup").forEach(countUp);

    // validasi hero (2024) + catatan outlier 2020 & 2023
    let html = "", htmlVal = "", htmlLoo = "";
    if (v) {
      const gal = (v.pred - v.Produktivitas_BPS) / v.Produktivitas_BPS * 100;
      const fwd = K.forward && K.forward.metrik;
      htmlVal += `<div class="val-hero">
        <div class="vh-top"><span class="vh-badge">Uji tambahan · ${K.tahunValidasi.join(", ")} (n = ${K.tahunValidasi.length}) · hindcast</span><h3>Tahun hasil tinggi ${K.tahunValidasi.join(", ")} diuji di luar kalibrasi</h3></div>
        <div class="val-grid">
          <div class="val-cell"><div class="vc-l">Terkaian model</div><div class="vc-v">${fmt(v.pred, 2)}</div><div class="vc-s">ton/ha · proses terkalibrasi</div></div>
          <div class="val-cell"><div class="vc-l">BPS teramati</div><div class="vc-v">${fmt(v.Produktivitas_BPS, 2)}</div><div class="vc-s">64.004 kuintal / 914 ha</div></div>
          <div class="val-cell good"><div class="vc-l">Galat validasi</div><div class="vc-v">${fmt(Math.abs(gal), 2)}%</div><div class="vc-s">${Math.abs(gal) < 20 ? "di bawah ambang 20% (rendah)" : "di atas ambang 20%"}</div></div>
          <div class="val-cell"><div class="vc-l">R² forward (${fwd ? fwd.n : 6} th)</div><div class="vc-v">${fwd && isFinite(fwd.R2) ? fmt(fwd.R2, 3) : "–"}</div><div class="vc-s">skema multi-tahun yang mencakup 2024</div></div>
        </div>
        ${K.pi ? `<div class="val-note" style="background:rgba(14,165,233,.16);border-color:rgba(125,211,252,.35);color:#e0f2fe"><b>Interval prediksi 95% tahun normal:</b> ${fmt(K.pi.low, 2)}–${fmt(K.pi.high, 2)} t/ha (±${fmt(K.pi.half, 2)}). BPS 2024 (7,00) <b>di atas</b> batas ini — model yang belajar dari tahun normal meremehkan tahun hasil tinggi sebesar ${fmt(Math.abs(gal), 1)}%.</div>` : ""}
        ${K.piKonservatif ? `<div class="val-note" style="background:rgba(245,166,35,.16);border-color:rgba(245,166,35,.45);color:#ffe9b8"><b>Interval konservatif:</b> ${fmt(K.piKonservatif.low, 2)}–${fmt(K.piKonservatif.high, 2)} t/ha (±${fmt(K.piKonservatif.half, 2)}), memakai RMSE forward agar tahun hasil tinggi tercakup. BPS 2024 <b>masih di dalam</b> interval ini.</div>` : ""}
        <div class="val-note" style="background:rgba(14,165,233,.16);border-color:rgba(125,211,252,.35);color:#e0f2fe"><b>Hindcast, bukan ramalan:</b> cuaca ${K.tahunValidasi.join(", ")} sudah teramati. Yang diuji out-of-sample adalah parameter, bukan cuaca.</div>
        <div class="val-note" style="background:rgba(245,166,35,.16);border-color:rgba(245,166,35,.45);color:#ffe9b8"><b>R² 2024</b> dibaca dari uji multi-tahun: <b>LOO ${ml ? ml.n : "8"} th (R² ${ml ? fmt(ml.R2, 3) : "–"})</b> dan <b>forward ${fwd ? fwd.n : "6"} th (R² ${fwd && isFinite(fwd.R2) ? fmt(fwd.R2, 3) : "–"})</b>. Satu titik tidak cukup untuk menghitung R².</div>
        ${outs.length ? `<div class="val-note"><b>Outlier ${outs.map(o => o.Tahun).join(" &amp; ")}</b> tidak dipakai menfit: 2020 = tahun pandemi (${fmt(outs.find(o => o.Tahun === 2020)?.Produktivitas_BPS, 2)} t/ha); 2023 = lonjakan data tidak wajar (${fmt(outs.find(o => o.Tahun === 2023)?.Produktivitas_BPS, 2)} t/ha). Keduanya dilaporkan terpisah.</div>` : ""}
      </div>`;
    }

    // validasi silang LOO-CV
    if (ml) {
      htmlLoo += `<div class="val-hero">
        <div class="vh-top"><span class="vh-badge">Validasi utama · LOO-CV · n = ${ml.n}</span><h3>Model tetap stabil saat satu tahun dikeluarkan</h3></div>
        <div class="val-grid">
          <div class="val-cell"><div class="vc-l">RMSE LOO</div><div class="vc-v">${fmt(ml.RMSE, 3)}</div><div class="vc-s">ton/ha · out-of-sample</div></div>
          <div class="val-cell"><div class="vc-l">MAE LOO</div><div class="vc-v">${fmt(ml.MAE, 3)}</div><div class="vc-s">ton/ha</div></div>
          <div class="val-cell"><div class="vc-l">d Willmott LOO</div><div class="vc-v">${fmt(ml.d_Willmott, 3)}</div><div class="vc-s">0–1 · makin dekat 1 makin baik</div></div>
          <div class="val-cell"><div class="vc-l">R² LOO</div><div class="vc-v">${fmt(ml.R2, 3)}</div><div class="vc-s">0–1 · makin dekat 1 makin baik</div></div>
        </div>
        <div class="val-note" style="background:rgba(14,165,233,.16);border-color:rgba(125,211,252,.35);color:#e0f2fe">RUE dipilih ulang tiap lipatan; tahun uji tidak pernah ikut menfit. Ini estimasi daya duga yang lebih jujur daripada satu tahun validasi.</div>
      </div>`;
    }
    html = htmlLoo + htmlVal;
    $("kalibVal").innerHTML = html;
    renderKalScatter(K); renderKalTraj(K); renderKalResid(K); renderKalTbl(K); renderKalMethod(K); renderKalAnalisis(K);
    renderKalValidasiMulti(K); renderKalRisiko(K); renderKalPrakiraan(K);
  }
  function renderKalScatter(K) {
    const kal = K.kal.rows;
    const val = K.val.rows.filter(t => !t.outlier);
    const out = K.outlier.rows;
    const all = kal.concat(val, out);
    const xs = all.map(t => t.pred), ys = all.map(t => t.Produktivitas_BPS);
    const lo = Math.min(...xs, ...ys) * 0.9, hi = Math.max(...xs, ...ys) * 1.06;
    const o = labOpt("Produktivitas BPS teramati (t/ha)", "Hasil tersimulasi terkalibrasi (t/ha)");
    o.scales.x.min = lo; o.scales.x.max = hi; o.scales.y.min = lo; o.scales.y.max = hi;
    o.plugins.tooltip.callbacks = { label: c => c.raw.t ? `${c.raw.t}: terka ${fmt(c.raw.x, 2)} vs BPS ${fmt(c.raw.y, 2)}` : `1:1 (${fmt(c.raw.x, 1)})` };
    chart("cKalScatter", {
      type: "scatter",
      data: {
        datasets: [
          { label: "Garis 1:1", data: [{ x: lo, y: lo }, { x: hi, y: hi }], showLine: true, borderColor: "#9aab9f", borderWidth: 1.6, borderDash: [6, 4], pointRadius: 0, fill: false, order: 3 },
          { label: `Kalibrasi ${K.tahunKalibrasi[0]}–${K.tahunKalibrasi.at(-1)}`, data: kal.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#0369a1cc", borderColor: "#0369a1", pointRadius: 5, pointHoverRadius: 7, order: 1 },
          { label: `Validasi ${K.tahunValidasi.join(", ")}`, data: val.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#16a34a", borderColor: "#0a2018", pointStyle: "triangle", pointRadius: 8, pointHoverRadius: 10, order: 0 },
          { label: `Outlier ${K.tahunOutlier.join(", ")}`, data: out.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#dc2626", borderColor: "#7f1d1d", pointStyle: "crossRot", pointRadius: 8, pointHoverRadius: 10, order: 0 }
        ]
      }, options: o
    });
  }
  function renderKalTraj(K) {
    const rows = K.tabel.filter(t => isFinite(t.Model_potensi));
    const labels = rows.map(t => t.Tahun);
    const o = labOpt("Produktivitas (t/ha)", "Tahun");
    o.scales.x.type = "category";
    chart("cKalTraj", {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "BPS teramati", data: rows.map(t => t.Produktivitas_BPS), borderColor: "#0a2018", backgroundColor: "#0a2018", borderWidth: 2.4, pointRadius: 3.5, pointBackgroundColor: "#fff", pointBorderWidth: 2, tension: 0.25 },
          { label: "Model terkalibrasi (hasil tersimulasi)", data: rows.map(t => isFinite(t.Model_potensi) ? +t.Model_potensi.toFixed(3) : null), borderColor: "#0ea5e9", backgroundColor: "rgba(14,165,233,.10)", borderWidth: 2, fill: true, pointRadius: 3, tension: 0.25 },
          { label: "Model mentah (default)", data: rows.map(t => isFinite(t.Model_mentah) ? +t.Model_mentah.toFixed(3) : null), borderColor: "#d97706", borderWidth: 1.6, borderDash: [5, 4], pointRadius: 2.5, pointStyle: "crossRot", tension: 0.25, fill: false }
        ]
      }, options: o
    });
  }
  function renderKalResid(K) {
    const rows = K.semua;
    const labels = rows.map(t => t.Tahun + (t.tahap === "Validasi" ? " ▲" : t.tahap === "Outlier" ? " *" : ""));
    const g = rows.map(t => +t.galat_pct.toFixed(2));
    const colors = rows.map(t => t.outlier ? "#991b1b" : t.galat_pct < 20 ? "#2f9e6b" : t.galat_pct <= 30 ? "#f5a623" : "#dc2626");
    const o = labOpt("Galat mutlak |M−O|/O (%)", "Tahun");
    o.plugins.legend.display = false;
    o.scales.y.suggestedMax = 45;
    chart("cKalResid", {
      type: "bar",
      data: { labels, datasets: [{ label: "Galat (%)", data: g, backgroundColor: colors.map(c => c + "cc"), borderColor: colors, borderWidth: 1.5, borderRadius: 6, barPercentage: 0.66 }] },
      options: o
    });
  }
  function renderKalTbl(K) {
    const cols = [["Tahun", t => t.Tahun], ["Tahap", t => t.tahap], ["BPS t/ha", t => fmt(t.Produktivitas_BPS, 2)], ["Luas ha", t => t.Luas_panen_ha], ["Model mentah", t => fmt(t.Model_mentah, 3)], ["Model terkalibrasi", t => fmt(t.Model_potensi, 3)], ["Residu", t => (t.resid >= 0 ? "+" : "−") + fmt(Math.abs(t.resid), 3)], ["Galat %", t => fmt(t.galat_pct, 1)], ["Gap P−A %", t => t.outlier ? "–" : fmt((t.pred - t.Produktivitas_BPS) / t.pred * 100, 1)], ["HST", t => t.Umur_panen_HST], ["ETc mm", t => fmt(t.Total_ETc_mm, 1)], ["WDF", t => fmt(t.Rerata_WDF, 3)]];
    const rows = K.semua;
    $("kalibTbl").innerHTML = `<table class="data-table"><thead><tr>` + cols.map(c => `<th>${c[0]}</th>`).join("") + `</tr></thead><tbody>` +
      rows.map(t => `<tr class="${t.outlier ? "is-outlier" : t.tahap === "Validasi" ? "is-best" : ""}">` + cols.map(c => `<td class="num">${c[1](t)}</td>`).join("") + `</tr>`).join("") + `</tbody></table>`;
  }
  function renderKalMethod(K) {
    const c = K.kalibrasi;
    const ml = K.loo ? K.loo.metrik : null;
    $("kalibMethod").innerHTML = `
      <div class="method-item"><h5>Kalibrasi langsung parameter proses</h5><p>Model proses dijalankan ulang untuk setiap nilai <b>RUE</b> (1,50–2,20 g/MJ) dengan <b>geser tanam dipatok +3 hari</b> (kalender tanam lokal). Nilai RUE yang meminimalkan RMSE terhadap produktivitas BPS dipilih. Geser tanam tidak ikut menyesuaikan diri per lipatan agar tidak menambah varians yang membuat LOO rapuh. Tidak ada regresi hibrida atau kovariat luas panen, sehingga model tetap menjelaskan <em>hasil tersimulasi</em> secara fisiologis.</p><div class="eq">P<sub>i</sub> = f(RUE, cuaca<sub>i</sub>) &nbsp;·&nbsp; minimumkan RMSE = √(Σ(P<sub>i</sub>−O<sub>i</sub>)²/n)</div></div>
      <div class="method-item"><h5>Parameter terpilih</h5><p><b>RUE = ${fmt(c.rue, 2)} g/MJ</b> · <b>geser tanam = ${c.offsetTanam >= 0 ? "+" : ""}${c.offsetTanam} hari</b> tetap dari 1 Maret. RUE berada di rentang pustaka buncis (1,5–2,2 g/MJ); hanya satu parameter bebas yang dikalibrasi pada data.</p></div>
      <div class="method-item"><h5>Pembagian tahun</h5><p><b>Kalibrasi: ${K.tahunKalibrasi.length} tahun normal</b> (${K.tahunKalibrasi.join(", ")}) menyesuaikan RUE. <b>Validasi utama: LOO ${K.loo ? K.loo.metrik.n : K.tahunKalibrasi.length} tahun</b> dan <b>forward chaining 6 tahun</b> (mencakup 2024) menguji daya duga parameter out-of-sample; <b>2024</b> juga diuji sebagai tahun hasil tinggi dengan cuaca teramati. <b>${K.tahunOutlier.join(", ")}</b> dikeluarkan dari kalibrasi: 2020 tahun pandemi dan 2023 anomali data (11,79 t/ha). Data 2011–2013 tersedia dan diuji sebagai perluasan, tetapi tidak dipakai menfit karena menurunkan daya duga LOO (lihat panel sensitivitas skema).</p></div>
      <div class="method-item"><h5>Metrik akurasi</h5><p>MSE/RMSE/MAE/MBE dalam (t/ha)²·t/ha; NRMSE = RMSE/rerata observasi; galat = |M−O|/O×100% (Pers. 18 Handoko 2005); indeks d Willmott = kesepakatan 0–1; R² &amp; NSE = 1 − SS<sub>res</sub>/SS<sub>tot</sub>. LOO-CV melatih ulang model tanpa satu tahun dan menguji tahun tersebut. Kelas galat: &lt;20% rendah, 20–30% sedang, &gt;30% tinggi.</p></div>
      <div class="method-item"><h5>Cara membaca R²</h5><p>R² = 1 − SS<sub>res</sub>/SS<sub>tot</sub>. Nilai 0 berarti model sama baiknya dengan selalu menebak rata-rata — bukan “persentase benar”. R²/NSE/korelasi hanya terdefinisi jika n ≥ 2 dan ada variasi observasi. R² 2024 tunggal (n = 1) karena itu tidak dihitung dari satu titik; daya duga R² dilaporkan lewat <b>LOO ${ml ? ml.n : 8} tahun (R² ${ml ? fmt(ml.R2, 3) : "–"})</b> dan <b>forward ${K.forward ? K.forward.metrik.n : 6} tahun yang mencakup 2024 (R² ${K.forward && isFinite(K.forward.metrik.R2) ? fmt(K.forward.metrik.R2, 3) : "–"})</b>. R² in-sample ${fmt(K.kal.metrik.R2, 3)} wajar untuk model proses 8 tahun; angka daya duga yang jujur adalah <b>R² LOO ${ml ? fmt(ml.R2, 3) : "–"}</b>. R² ini rapuh: menambah 2020, 2024, atau 2011–2013 menurunkannya tajam (lihat panel sensitivitas skema). Uji varian tidak dipakai memilih model — lihat catatan di panel analisis.</p></div>
      <div class="method-item"><h5>Batas model (jujur)</h5><p>Kalibrasi hanya <b>8 tahun normal</b>; validasi 2024 memakai cuaca teramati (<b>hindcast</b>), bukan prakiraan. Interval prediksi 95% tahun normal <b>±${fmt(K.pi ? K.pi.half : NaN, 2)} t/ha</b>, konservatif <b>±${fmt(K.piKonservatif ? K.piKonservatif.half : NaN, 2)} t/ha</b> — cukup lebar. Model kuat untuk level hasil, tetapi R² LOO ${fmt(K.loo.metrik.R2, 3)} menunjukkan variasi antar-tahun belum sepenuhnya terprediksi. Validasi multi-tahun (LOO 8, forward 6, blocked CV 2-3 tahun) juga dilaporkan; R² bisa negatif pada blok kecil, sedangkan R² 2024 tunggal tidak terdefinisi sehingga R² daya duga diambil dari LOO 8 tahun dan forward 6 tahun. Uji prakiraan iklim normal (tanpa cuaca tahun uji) memberi RMSE <b>${fmt(K.prakiraan && K.prakiraan.metrik ? K.prakiraan.metrik.RMSE : NaN, 3)} t/ha</b>, jadi model ini <b>bukan alat ramalan ex-ante</b>. Outlier 2020 &amp; 2023 dilaporkan terpisah; 2024 hasil tinggi berada di luar PI tahun normal.</p></div>
      <div class="method-item"><h5>Sumber data</h5><p>BPS Kab. Magelang via API BPS: <code>1_buncis_tahunan_magelang_2011_2024_FINAL.csv</code> (produksi &amp; luas panen 2011–2024); produktivitas = produksi (kuintal) / luas panen (ha) / 10. Cuaca: <b>ERA5-Land Kabupaten Magelang</b> (<code>weather_history.js</code>, 1996–2025); koordinat acuan geometri surya: Stamet DIY WMO 96851. Mesin simulasi: <code>sim_engine.js</code> (port <code>Skenario_Iklim.R</code>).</p></div>`;
  }
  function renderKalAnalisis(K) {
    const el = $("kalibAnalisis"); if (!el) return;
    const s = K.sensitivitas, f = K.forward, vars = K.varian, pi = K.pi;
    if (!s || !f || !vars) { el.innerHTML = ""; return; }
    const proses = vars.find(v => v.kode === "proses");
    const baseR = proses ? proses.metrik.RMSE : NaN;
    const rows = vars.map(v => {
      let status = "Lebih buruk";
      if (v.kode === "proses") status = "Model dipakai";
      else if (v.kode === "klimatologi") status = "Baseline";
      else if (v.kode === "hujan" && v.metrik.RMSE < baseR - 0.005) status = "Lebih baik · tidak diadopsi";
      else if (v.metrik.RMSE < baseR - 0.005) status = "Lebih baik";
      else if (v.metrik.RMSE <= baseR + 0.01) status = "Setara";
      const cls = v.kode === "proses" ? "is-best" : "";
      return `<tr class="${cls}"><td>${esc(v.label)}</td><td class="num">${fmt(v.metrik.RMSE, 3)}</td><td class="num">${fmt(v.metrik.R2, 3)}</td><td class="num">${fmt(v.metrik.d_Willmott, 3)}</td><td>${status}</td></tr>`;
    }).join("");
    const skema = K.skema || [];
    const skemaRows = skema.map(x => `<tr class="${x.kode === "utama" ? "is-best" : ""}"><td>${esc(x.label)}</td><td class="num">${x.n}</td><td class="num">${fmt(x.loo.RMSE, 3)}</td><td class="num">${isFinite(x.loo.R2) ? fmt(x.loo.R2, 3) : "NA"}</td></tr>`).join("");
    const hujanV = vars.find(v => v.kode === "hujan");
    el.innerHTML = `
      <div class="ana-grid">
        <div class="method-item ana-card">
          <span class="ana-tag">Ketidakpastian</span>
          <h4>Interval prediksi 95%</h4>
          <div class="ana-big">±${pi ? fmt(pi.half, 2) : "–"} <small>t/ha</small></div>
          <div class="ana-sub">tahun normal: ${pi ? `${fmt(pi.low, 2)}–${fmt(pi.high, 2)} t/ha` : "belum tersedia"}</div>
          <p>${pi ? `Dari RMSE LOO ${fmt(pi.rmse, 3)} dengan t = ${pi.t} (df = ${pi.df}). BPS 2024 (7,00) <b>di luar</b> interval ini.` : ""}${K.piKonservatif ? ` Interval konservatif memakai RMSE forward ${fmt(K.piKonservatif.rmse, 3)}: ±${fmt(K.piKonservatif.half, 2)} → ${fmt(K.piKonservatif.low, 2)}–${fmt(K.piKonservatif.high, 2)} t/ha, mencakup 2024.` : ""}</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Sensitivitas</span>
          <h4>Tanpa satu tahun</h4>
          <div class="ana-rows">
            <div class="ana-row"><span>LOO semua (n = ${s.loo.semua.n})</span><b>R² ${fmt(s.loo.semua.R2, 3)}</b></div>
            <div class="ana-row"><span>Tanpa 2016</span><b>R² ${fmt(s.loo.tanpa2016.R2, 3)}</b></div>
            <div class="ana-row"><span>Tanpa 2022</span><b>R² ${fmt(s.loo.tanpa2022.R2, 3)}</b></div>
          </div>
          <p>2016 = galat LOO terbesar pada tahun normal; 2022 = titik hasil tertinggi. Mengeluarkan 2016 menaikkan R² ke ${fmt(s.loo.tanpa2016.R2, 3)}; mengeluarkan 2022 menurunkannya ke ${fmt(s.loo.tanpa2022.R2, 3)} karena sinyal variasi hasil tahun tinggi hilang.</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Validasi maju</span>
          <h4>Parameter out-of-sample</h4>
          <div class="ana-big">${fmt(f.metrik.RMSE, 3)} <small>t/ha RMSE</small></div>
          <div class="ana-sub">n = ${f.metrik.n} · ${f.rows.map(r => r.Tahun).join(", ")}</div>
          <p>Latih hanya pada tahun sebelum t, uji tahun t — tetapi cuaca tahun t masih teramati. Jadi ini uji parameter, <b>bukan prakiraan ex-ante</b>. R² ${fmt(f.metrik.R2, 3)} · d ${fmt(f.metrik.d_Willmott, 3)} · galat ${fmt(f.metrik.Galat_pct, 1)}%. Uji tanpa cuaca tahun t ada di panel “Uji prakiraan iklim normal”.</p>
        </div>
      </div>
      <div class="ana-cmp">
        <div class="ana-cmp-head">Sensitivitas skema: R² bergantung tahun yang masuk <span>semua dinilai LOO-CV</span></div>
        <table class="data-table compact">
          <thead><tr><th>Skema</th><th class="num">n</th><th class="num">RMSE</th><th class="num">R² LOO</th></tr></thead>
          <tbody>${skemaRows}</tbody>
        </table>
      </div>
      <div class="ana-note">
        <b>Baca apa adanya:</b> R² LOO turun dari ${fmt(skema.find(x => x.kode === "utama")?.loo.R2, 3)} (8 tahun normal) menjadi ${fmt(skema.find(x => x.kode === "plus2020")?.loo.R2, 3)} saat 2020 dimasukkan, ${fmt(skema.find(x => x.kode === "plus2024")?.loo.R2, 3)} saat 2024 ikut dikalibrasi, dan ${fmt(skema.find(x => x.kode === "plus2011")?.loo.R2, 3)} saat 2011–2013 ditambahkan. Angka tinggi pada skema utama karena itu <b>bergantung pada pemilihan tahun normal</b>; ini dilaporkan agar tidak terbaca sebagai klaim berlebihan.
      </div>
      <div class="ana-cmp">
        <div class="ana-cmp-head">Uji varian: apakah kovariat menambah daya duga? <span>semua dinilai LOO-CV</span></div>
        <table class="data-table compact">
          <thead><tr><th>Varian</th><th class="num">RMSE</th><th class="num">R²</th><th class="num">d</th><th>Status</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="ana-note">
        <b>Kesimpulan uji:</b> RMSE model proses <b>lebih rendah</b> daripada baseline klimatologi (${fmt(proses ? proses.metrik.RMSE : NaN, 3)} vs ${fmt((vars.find(v => v.kode === "klimatologi") || { metrik: {} }).metrik.RMSE, 3)}), tetapi dengan n = 8 perbedaan ini <b>belum signifikan</b>${K.ujiKlimatologi ? ` (uji pasangan t = ${fmt(K.ujiKlimatologi.t, 2)}; p ≈ ${fmt(K.ujiKlimatologi.p, 2)}; bootstrap ${fmt(K.ujiKlimatologi.pBoot * 100, 0)}%)` : ""}. Koreksi bias, tren tahun, dan luas panen tidak memperbaiki LOO. Varian <b>proses + hujan musim</b> justru memberi LOO R² ${fmt(hujanV ? hujanV.metrik.R2 : NaN, 3)} (RMSE ${fmt(hujanV ? hujanV.metrik.RMSE : NaN, 3)}), lebih tinggi dari proses murni; namun varian ini menambah parameter pada n = 8 dan tidak memperbaiki galat 2024 (18,5%), sehingga <b>tidak diadopsi</b>. Model proses murni tetap dipakai karena lebih sederhana dan dapat ditafsirkan. R² LOO ${fmt(K.loo.metrik.R2, 3)} adalah ukuran daya duga yang jujur; jangan diganti dengan R² in-sample ${fmt(K.kal.metrik.R2, 3)}.
      </div>`;
  }

  function renderKalValidasiMulti(K) {
    const el = $("kalibValidasiMulti"); if (!el) return;
    const schemes = [];
    if (K.loo) schemes.push({ label: "LOO-CV", ket: "8 lipatan · 1 tahun keluar", m: K.loo.metrik, utama: true });
    if (K.forward) schemes.push({ label: "Forward chaining", ket: "latih sebelum t · 6 tahun uji", m: K.forward.metrik });
    (K.blok || []).forEach(b => schemes.push({
      label: `Blocked CV ${b.ukuran} tahun`,
      ket: `${b.blok.length} blok · ${b.rows.length} tahun uji`,
      m: b.metrik
    }));
    const rows = schemes.map(s => `<tr class="${s.utama ? "is-best" : ""}">
      <td><b>${esc(s.label)}</b><span style="display:block;font-size:8.5px;color:#93a79b;font-weight:600">${esc(s.ket)}</span></td>
      <td class="num">${s.m.n}</td>
      <td class="num">${fmt(s.m.RMSE, 3)}</td>
      <td class="num">${fmt(s.m.MAE, 3)}</td>
      <td class="num">${fmt(s.m.MBE, 3)}</td>
      <td class="num">${fmt(s.m.NRMSE_pct, 1)}%</td>
      <td class="num">${isFinite(s.m.R2) ? fmt(s.m.R2, 3) : "NA"}</td>
      <td class="num">${fmt(s.m.d_Willmott, 3)}</td>
    </tr>`).join("");
    const base = K.baseline;
    const baseRows = base ? base.rows.map(r => `<tr class="${r.kode === "model" ? "is-best" : ""}">
      <td>${esc(r.label)}</td>
      <td class="num">${r.metrik.n}</td>
      <td class="num">${fmt(r.metrik.RMSE, 3)}</td>
      <td class="num">${fmt(r.metrik.R2, 3)}</td>
      <td class="num">${r.kode === "model" ? "—" : `+${fmt(r.selisih_pct, 1)}%`}</td>
    </tr>`).join("") : "";
    el.innerHTML = `
      <div class="ana-cmp">
        <div class="ana-cmp-head">Validasi multi-tahun <span>semua out-of-sample</span></div>
        <table class="data-table compact">
          <thead><tr><th>Skema</th><th class="num">n</th><th class="num">RMSE</th><th class="num">MAE</th><th class="num">MBE</th><th class="num">NRMSE</th><th class="num">R²</th><th class="num">d</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="ana-note">
        <b>LOO tetap validasi utama.</b> Forward chaining menguji parameter pada tahun berikutnya, tetapi cuaca tahun uji masih teramati. Blocked CV mengeluarkan 2–3 tahun berurutan sekaligus dan melatih ulang parameter pada sisanya; R² bisa negatif karena variasi observasi dalam blok kecil dan tiap blok punya parameter sendiri. Semua skema dilaporkan — tidak ada yang dipilih karena R²-nya paling tinggi.
      </div>
      ${base ? `<div class="ana-cmp" style="margin-top:16px">
        <div class="ana-cmp-head">Skill vs baseline <span>tahun sama: ${base.tahun[0]}–${base.tahun.at(-1)} · n=${base.n}</span></div>
        <table class="data-table compact">
          <thead><tr><th>Pembanding</th><th class="num">n</th><th class="num">RMSE</th><th class="num">R²</th><th class="num">RMSE vs model</th></tr></thead>
          <tbody>${baseRows}</tbody>
        </table>
      </div>
      <div class="ana-note">
        Baseline dihitung pada tahun yang sama (${base.tahun.join(", ")}) agar RMSE sebanding; rata-rata 3 tahun membutuhkan tiga tahun sebelumnya. Angka positif di kolom terakhir berarti RMSE baseline <b>lebih tinggi (lebih buruk)</b> daripada model. Ini bukti skill yang jujur: model mengalahkan klimatologi, persistence, dan rata-rata 3 tahun, meskipun R² antar-tahun tetap terbatas.
      </div>` : ""}`;
  }
  function renderKalRisiko(K) {
    const el = $("kalibRisiko"); if (!el) return;
    const R = K.risiko;
    if (!R || !R.rows || !R.rows.length) { el.innerHTML = `<p class="ana-sub">Simulasi 30 tahun belum tersedia (butuh weather_history.js 1996–2025).</p>`; return; }
    const st = R.stat, rows = R.rows;
    if (!st) { el.innerHTML = `<p class="ana-sub">Statistik risiko tidak tersedia.</p>`; return; }
    const labels = rows.map(r => r.Tahun);
    const sim = rows.map(r => isFinite(r.pred) ? +r.pred.toFixed(3) : null);
    const obs = rows.map(r => isFinite(r.obs) && !r.outlier ? +r.obs.toFixed(2) : null);
    const outObs = rows.map(r => r.outlier && isFinite(r.obs) ? +r.obs.toFixed(2) : null);
    el.innerHTML = `
      <div class="ana-grid">
        <div class="method-item ana-card">
          <span class="ana-tag">Level</span>
          <h4>Median simulasi 30 tahun</h4>
          <div class="ana-big">${fmt(st.median, 2)} <small>t/ha</small></div>
          <div class="ana-sub">rerata ${fmt(st.mean, 2)} · simpangan baku ${fmt(st.sd, 2)}</div>
          <p>Nilai tengah hasil tersimulasi pada cuaca 1996–2025. Ini <b>level yang wajar</b>, bukan batas atas fisiologis.</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Rentang wajar</span>
          <h4>P10 – P90</h4>
          <div class="ana-big">${fmt(st.p10, 2)}–${fmt(st.p90, 2)} <small>t/ha</small></div>
          <div class="ana-sub">80% tahun simulasi berada di rentang ini</div>
          <p>Rentang ini muncul dari variasi cuaca antar-tahun, bukan dari ketidakpastian parameter.</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Ekstrem</span>
          <h4>Minimum – maksimum</h4>
          <div class="ana-big">${fmt(st.min, 2)}–${fmt(st.max, 2)} <small>t/ha</small></div>
          <div class="ana-sub">n = ${st.n} tahun simulasi</div>
          <p>Tahun terendah dan tertinggi dalam 30 tahun cuaca. Berguna untuk skenario risiko, bukan untuk klaim akurasi.</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Pembanding</span>
          <h4>Rerata BPS 8 tahun normal</h4>
          <div class="ana-big">5,98 <small>t/ha</small></div>
          <div class="ana-sub">median simulasi ${fmt(st.median, 2)} t/ha</div>
          <p>Median simulasi dekat dengan level BPS normal. Selisih level kecil; yang sulit adalah variasi antar-tahun.</p>
        </div>
      </div>
      <div class="chart-box tall" style="margin-top:16px"><canvas id="cKalRisiko"></canvas></div>
      <div class="ana-note">
        <b>Simulasi, bukan validasi BPS.</b> Model terkalibrasi (RUE ${fmt(K.kalibrasi.rue, 2)} g/MJ; geser tanam ${K.kalibrasi.offsetTanam >= 0 ? "+" : ""}${K.kalibrasi.offsetTanam} hari) dijalankan pada cuaca ERA5-Land 1996–2025. Hanya 2011–2024 yang punya pembanding BPS; tahun lain dipakai untuk konteks iklim. BPS 2020 (5,16) dan 2023 (11,79 t/ha) ditandai ✕ karena merupakan outlier yang tidak dipakai menfit parameter.
      </div>`;
    const o = labOpt("Hasil tersimulasi (t/ha)", "Tahun cuaca");
    o.scales.x.type = "category";
    o.scales.x.ticks = { autoSkip: true, maxTicksLimit: 15, color: "#8da196", font: { size: 9.5 } };
    o.plugins.legend.display = true;
    chart("cKalRisiko", {
      type: "bar",
      data: {
        labels,
        datasets: [
          { type: "bar", label: "Simulasi terkalibrasi", data: sim, backgroundColor: "rgba(14,165,233,.55)", borderColor: "#0284c7", borderWidth: 1, borderRadius: 4, barPercentage: 0.74, order: 3 },
          { type: "line", label: "BPS teramati", data: obs, borderColor: "#0a2018", backgroundColor: "#0a2018", borderWidth: 2.2, pointRadius: 3, pointBackgroundColor: "#fff", pointBorderWidth: 1.8, tension: 0.2, spanGaps: true, order: 1 },
          { type: "line", label: "Outlier BPS 2020 & 2023", data: outObs, showLine: false, pointStyle: "crossRot", pointRadius: 8, pointHoverRadius: 10, borderColor: "#dc2626", backgroundColor: "#dc2626", order: 0 },
          { type: "line", label: "Median simulasi", data: labels.map(() => +st.median.toFixed(3)), borderColor: "#d97706", borderWidth: 1.6, borderDash: [6, 4], pointRadius: 0, fill: false, order: 2 }
        ]
      }, options: o
    });
  }
  function renderKalPrakiraan(K) {
    const el = $("kalibPrakiraan"); if (!el) return;
    const F = K.prakiraan;
    if (!F || !F.rows || !F.rows.length) { el.innerHTML = `<p class="ana-sub">Uji prakiraan belum tersedia.</p>`; return; }
    const m = F.metrik;
    el.innerHTML = `
      <div class="ana-grid">
        <div class="method-item ana-card">
          <span class="ana-tag">Galat level</span>
          <h4>RMSE prakiraan</h4>
          <div class="ana-big">${fmt(m.RMSE, 3)} <small>t/ha</small></div>
          <div class="ana-sub">MAE ${fmt(m.MAE, 3)} · n = ${m.n}</div>
          <p>Parameter hanya dari tahun sebelum <i>t</i>; cuaca memakai klimatologi tahun sebelum <i>t</i>. Tidak ada informasi cuaca tahun uji.</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Arah bias</span>
          <h4>MBE</h4>
          <div class="ana-big">${m.MBE >= 0 ? "+" : "−"}${fmt(Math.abs(m.MBE), 3)} <small>t/ha</small></div>
          <div class="ana-sub">galat rata-rata ${fmt(m.Galat_pct, 1)}%</div>
          <p>Positif berarti prakiraan iklim normal <b>cenderung terlalu tinggi</b>, terutama pada tahun-tahun hasil rendah (2017, 2018, 2021).</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Daya duga</span>
          <h4>R² prakiraan</h4>
          <div class="ana-big">${fmt(m.R2, 2)}</div>
          <div class="ana-sub">d Willmott ${fmt(m.d_Willmott, 3)}</div>
          <p>R² negatif berarti lebih buruk daripada selalu menebak rata-rata. Ini bukti jujur bahwa model <b>bukan peramal ex-ante</b>.</p>
        </div>
        <div class="method-item ana-card">
          <span class="ana-tag">Pembanding</span>
          <h4>Hindcast vs prakiraan</h4>
          <div class="ana-big">${fmt(K.loo.metrik.RMSE, 3)} → ${fmt(m.RMSE, 3)} <small>t/ha</small></div>
          <div class="ana-sub">RMSE LOO (cuaca teramati) → prakiraan (klimatologi)</div>
          <p>Selisih ini menunjukkan nilai informasi cuaca tahun berjalan. Tanpa cuaca aktual, galat membesar sekitar ${fmt(m.RMSE / K.loo.metrik.RMSE, 1)}×.</p>
        </div>
      </div>
      <div class="ana-cmp" style="margin-top:16px">
        <div class="ana-cmp-head">Rincian per tahun uji <span>parameter &amp; iklim hanya dari masa lalu</span></div>
        <table class="data-table compact">
          <thead><tr><th>Tahun</th><th class="num">BPS t/ha</th><th class="num">Prakiraan t/ha</th><th class="num">Galat %</th><th class="num">n latih</th><th class="num">n tahun iklim</th></tr></thead>
          <tbody>${F.rows.map(r => `<tr><td>${r.Tahun}</td><td class="num">${fmt(r.obs, 2)}</td><td class="num">${fmt(r.pred, 2)}</td><td class="num">${fmt(r.galat_pct, 1)}</td><td class="num">${r.n_train}</td><td class="num">${r.n_klimatologi}</td></tr>`).join("")}</tbody>
        </table>
      </div>
      <div class="ana-note">
        <b>Kesimpulan:</b> dengan cuaca tahun berjalan (hindcast) RMSE ${fmt(K.loo.metrik.RMSE, 3)} t/ha; tanpa cuaca tahun berjalan (klimatologi) RMSE naik ke ${fmt(m.RMSE, 3)} t/ha dan R² menjadi ${fmt(m.R2, 2)}. Jadi model ini <b>layak untuk analisis skenario dan level hasil</b>, tetapi <b>tidak layak diklaim sebagai ramalan produktivitas tahun depan</b>. Gunakan panel ini sebagai batas kejujuran, bukan sebagai bukti akurasi.
      </div>`;
  }

  function eksporKalib() {
    const K = getKalib(); if (K.gagal) { toast("Kalibrasi gagal.", "err"); return; }
    const nf = (x, d = 4) => isFinite(x) ? x.toFixed(d) : "NA";
    const mRow = m => m ? [m.n, nf(m.MSE), nf(m.RMSE), nf(m.MAE), nf(m.MBE), nf(m.NRMSE_pct, 2), nf(m.Galat_pct, 2), nf(m.d_Willmott), nf(m.R2), nf(m.NSE), nf(m.korelasi)].join(",") : "NA";
    const mHead = ["n", "MSE", "RMSE", "MAE", "MBE", "NRMSE_pct", "Galat_pct", "d_Willmott", "R2", "NSE", "korelasi"].join(",");
    const cols = ["Tahun", "Tahap", "Produksi_ton", "Luas_panen_ha", "Produktivitas_BPS", "Model_mentah", "Model_terkalibrasi", "Residu", "Galat_pct", "Gap_P_minus_A_pct", "Umur_panen_HST", "Total_ETc_mm", "Rerata_WDF"];
    const lines = [cols.join(",")];
    K.semua.forEach(t => lines.push([t.Tahun, t.tahap, t.Produksi_ton, t.Luas_panen_ha, t.Produktivitas_BPS, nf(t.Model_mentah, 3), nf(t.Model_potensi, 3), nf(t.resid), nf(t.galat_pct, 2), t.outlier ? "NA" : nf((t.pred - t.Produktivitas_BPS) / t.pred * 100, 2), nf(t.Umur_panen_HST, 0), nf(t.Total_ETc_mm, 1), nf(t.Rerata_WDF, 3)].join(",")));

    lines.push(""); lines.push("# PARAMETER PROSES TERKALIBRASI");
    lines.push(["RUE_g_per_MJ", "geser_tanam_hari", "tanam_acuan", "tahun_kalibrasi", "tahun_validasi", "tahun_outlier"].join(","));
    lines.push([nf(K.kalibrasi.rue, 2), K.kalibrasi.offsetTanam, K.tanam, K.tahunKalibrasi.join("|"), K.tahunValidasi.join("|"), K.tahunOutlier.join("|")].join(","));

    lines.push(""); lines.push("# METRIK KALIBRASI (in-sample)");
    lines.push(mHead); lines.push(mRow(K.kal.metrik));
    lines.push(""); lines.push("# METRIK VALIDASI (PARAMETER OUT-OF-SAMPLE; CUACA TERAMATI / HINDCAST)");
    lines.push(mHead); lines.push(mRow(K.val.metrik));
    lines.push(""); lines.push("# METRIK OUTLIER (dilaporkan terpisah, tidak dipakai menfit)");
    lines.push(mHead); lines.push(mRow(K.outlier.metrik));
    if (K.loo) {
      lines.push(""); lines.push("# METRIK LOO-CV (out-of-sample, n lipatan = tahun kalibrasi)");
      lines.push(mHead); lines.push(mRow(K.loo.metrik));
      lines.push(""); lines.push("# LOO-CV PER TAHUN");
      lines.push(["Tahun", "Obs", "Pred", "Residu", "Galat_pct", "RUE_lipatan", "geser_tanam_lipatan"].join(","));
      K.loo.rows.forEach(r => lines.push([r.Tahun, nf(r.obs, 2), nf(r.pred), nf(r.resid), nf(r.galat_pct, 2), nf(r.rue, 2), r.offsetTanam].join(",")));
    }
    if (K.pi) {
      lines.push(""); lines.push("# INTERVAL PREDIKSI 95% (validasi 2024)");
      lines.push(["nilai", "setengah_lebar", "batas_bawah", "batas_atas", "df", "t", "RMSE_LOO"].join(","));
      lines.push([nf(K.pi.nilai), nf(K.pi.half), nf(K.pi.low), nf(K.pi.high), K.pi.df, K.pi.t, nf(K.pi.rmse)].join(","));
    }
    if (K.piKonservatif) {
      lines.push(""); lines.push("# INTERVAL PREDIKSI KONSERVATIF 95% (memakai RMSE forward chaining)");
      lines.push(["nilai", "setengah_lebar", "batas_bawah", "batas_atas", "df", "t", "RMSE_forward"].join(","));
      lines.push([nf(K.piKonservatif.nilai), nf(K.piKonservatif.half), nf(K.piKonservatif.low), nf(K.piKonservatif.high), K.piKonservatif.df, K.piKonservatif.t, nf(K.piKonservatif.rmse)].join(","));
    }
    if (K.sensitivitas) {
      lines.push(""); lines.push("# SENSITIVITAS (LOO)");
      lines.push(["Skenario", "n", "RMSE", "R2", "d_Willmott"].join(","));
      [["semua", "Semua"], ["tanpa2016", "Tanpa 2016"], ["tanpa2022", "Tanpa 2022"]].forEach(([k, label]) => {
        const m = K.sensitivitas.loo[k];
        if (m) lines.push([label, m.n, nf(m.RMSE), nf(m.R2), nf(m.d_Willmott)].join(","));
      });
    }
    if (K.skema) {
      lines.push(""); lines.push("# SENSITIVITAS SKEMA KALIBRASI (LOO)");
      lines.push(["Skema", "n", "RMSE", "R2", "d_Willmott", "RUE", "geser_tanam"].join(","));
      K.skema.forEach(s => lines.push([s.label, s.n, nf(s.loo.RMSE), nf(s.loo.R2), nf(s.loo.d_Willmott), nf(s.rue, 2), s.offsetTanam].join(",")));
    }
    if (K.forward) {
      lines.push(""); lines.push("# VALIDASI MAJU (FORWARD CHAINING; PARAMETER OUT-OF-SAMPLE, CUACA TAHUN UJI TERAMATI)");
      lines.push(["Tahun", "Obs", "Pred", "Residu", "Galat_pct", "n_train", "RUE", "geser_tanam"].join(","));
      K.forward.rows.forEach(r => lines.push([r.Tahun, nf(r.obs, 2), nf(r.pred), nf(r.resid), nf(r.galat_pct, 2), r.n_train, nf(r.rue, 2), r.offsetTanam].join(",")));
      lines.push(["Forward_ringkas", K.forward.metrik.n, nf(K.forward.metrik.RMSE), nf(K.forward.metrik.R2), nf(K.forward.metrik.d_Willmott)].join(","));
    }
    if (K.blok) {
      K.blok.forEach(b => {
        lines.push(""); lines.push(`# VALIDASI BLOK ${b.ukuran} TAHUN (OUT-OF-SAMPLE, BLOK DIKELUARKAN SEKALIGUS)`);
        lines.push(mHead); lines.push(mRow(b.metrik));
        lines.push(["Tahun", "Blok", "Obs", "Pred", "Residu", "Galat_pct", "n_train", "RUE", "geser_tanam"].join(","));
        b.rows.forEach(r => lines.push([r.Tahun, r.blok, nf(r.obs, 2), nf(r.pred, 3), nf(r.resid, 3), nf(r.galat_pct, 2), r.n_train, nf(r.rue, 2), r.offsetTanam].join(",")));
      });
    }
    if (K.baseline) {
      lines.push(""); lines.push(`# SKILL VS BASELINE (n=${K.baseline.n}, ${K.baseline.tahun[0]}-${K.baseline.tahun.at(-1)})`);
      lines.push(["Pembanding", "n", "RMSE", "MAE", "MBE", "NRMSE_pct", "R2", "d_Willmott", "selisih_RMSE_vs_model_pct"].join(","));
      K.baseline.rows.forEach(r => lines.push([r.label, r.metrik.n, nf(r.metrik.RMSE), nf(r.metrik.MAE), nf(r.metrik.MBE), nf(r.metrik.NRMSE_pct, 2), nf(r.metrik.R2), nf(r.metrik.d_Willmott), nf(r.selisih_pct, 2)].join(",")));
    }
    if (K.varian) {
      lines.push(""); lines.push("# UJI VARIAN (LOO-CV)");
      lines.push(["Varian", "RMSE", "R2", "d_Willmott"].join(","));
      K.varian.forEach(v => lines.push([v.label, nf(v.metrik.RMSE), nf(v.metrik.R2), nf(v.metrik.d_Willmott)].join(",")));
    }
    if (K.ujiKlimatologi) {
      const u = K.ujiKlimatologi;
      lines.push(""); lines.push("# UJI PASANGAN: PROSES vs BASELINE KLIMATOLOGI (LOO)");
      lines.push(["n", "RMSE_proses", "RMSE_klimatologi", "selisih_RMSE", "selisih_kuadrat_rata2", "t", "df", "p_dua_sisi", "p_bootstrap"].join(","));
      lines.push([u.n, nf(u.rmseA), nf(u.rmseB), nf(u.dRMSE), nf(u.meanDiffSq), nf(u.t, 3), u.df, nf(u.p, 3), nf(u.pBoot, 3)].join(","));
    }
    if (K.risiko) {
      lines.push(""); lines.push("# RISIKO IKLIM 30 TAHUN (SIMULASI, BUKAN VALIDASI BPS)");
      lines.push(["Tahun", "Simulasi_ton_ha", "BPS_obs_ton_ha", "Outlier_BPS"].join(","));
      K.risiko.rows.forEach(r => lines.push([r.Tahun, nf(r.pred, 3), nf(r.obs, 2), r.outlier ? "YA" : "TIDAK"].join(",")));
      if (K.risiko.stat) {
        const s = K.risiko.stat;
        lines.push(""); lines.push("# STATISTIK RISIKO IKLIM");
        lines.push(["n", "mean", "sd", "min", "p10", "median", "p90", "max"].join(","));
        lines.push([s.n, nf(s.mean), nf(s.sd), nf(s.min), nf(s.p10), nf(s.median), nf(s.p90), nf(s.max)].join(","));
      }
    }
    if (K.prakiraan) {
      lines.push(""); lines.push("# UJI PRAKIRAAN IKLIM NORMAL (EX-ANTE, TANPA CUACA TAHUN UJI)");
      lines.push(mHead); lines.push(mRow(K.prakiraan.metrik));
      lines.push(["Tahun", "BPS_obs", "Prakiraan", "Residu", "Galat_pct", "n_train", "n_tahun_iklim", "RUE", "geser_tanam"].join(","));
      K.prakiraan.rows.forEach(r => lines.push([r.Tahun, nf(r.obs, 2), nf(r.pred, 3), nf(r.resid, 3), nf(r.galat_pct, 2), r.n_train, r.n_klimatologi, nf(r.rue, 2), r.offsetTanam].join(",")));
    }
    unduh("kalibrasi_validasi_bps.csv", lines);
  }
  L.openKalib = function () { if (!kalibBuilt) buildKalib(); renderKalib(); Object.values(CHARTS).forEach(c => c.resize()); };

  /* ---------------- init ---------------- */
  L.init = function () {
    if (typeof jalankanKalibrasi !== "function" || typeof historyAllRows !== "function") return;
    L.refreshDash();
    observeReveals();
    // grafik di dalam panel lipat perlu di-resize saat panel dibuka
    document.querySelectorAll("details.tech-details").forEach(d => {
      d.addEventListener("toggle", () => {
        if (!d.open) return;
        requestAnimationFrame(() => Object.values(CHARTS).forEach(c => { try { c.resize(); } catch (_) { } }));
      });
    });
  };
  window.Lab = L;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", L.init);
  else L.init();
})();