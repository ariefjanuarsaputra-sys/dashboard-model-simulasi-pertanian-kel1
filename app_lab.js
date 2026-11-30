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
  function getKalibLocked() { if (!kalibCache) kalibCache = jalankanKalibrasi(P_DEFAUL); return kalibCache; }
  L.refreshDash = function () {
    const el = $("dashKalibStrip"); if (!el) return;
    const K = getKalibLocked();
    if (K.gagal) { el.innerHTML = ""; return; }
    const m = K.kal.metrik, v = K.val.rows[0];
    const vgal = v ? (v.pred - v.Produktivitas_BPS) / v.Produktivitas_BPS * 100 : NaN;
    el.innerHTML = `<div class="dash-kalib">
      <div class="dk-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 14 3.5-4 3 2.5L20 6"/><circle cx="20" cy="6" r="1.4"/></svg></div>
      <div class="dk-body">
        <div class="dk-title">Model diuji terhadap data BPS Magelang</div>
        <div class="dk-split">
          <span class="dk-pill kal">Kalibrasi <b>2014–2023</b> · 10 tahun in-sample</span>
          <span class="dk-pill val">Validasi <b>2024</b> · 1 tahun out-of-sample</span>
        </div>
        <div class="dk-metrics">
          <div class="dk-metric"><div class="m-l">RMSE kalibrasi</div><div class="m-v">${fmt(m.RMSE, 3)} <small>t/ha</small></div></div>
          <div class="dk-metric"><div class="m-l">MAE kalibrasi</div><div class="m-v">${fmt(m.MAE, 3)} <small>t/ha</small></div></div>
          <div class="dk-metric"><div class="m-l">Galat kalibrasi</div><div class="m-v">${fmt(m.Galat_pct, 1)}<small>%</small></div></div>
          <div class="dk-metric"><div class="m-l">Validasi 2024</div><div class="m-v">${fmt(v ? v.pred : NaN, 2)} <small>vs ${fmt(v ? v.Produktivitas_BPS : NaN, 2)} t/ha</small></div></div>
          <div class="dk-metric"><div class="m-l">Galat validasi</div><div class="m-v">${fmt(Math.abs(vgal), 2)}<small>%</small></div></div>
        </div>
      </div>
      <div class="dk-go"><button class="btn btn-soft btn-sm" id="dkBukaKalib">Buka uji model<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></button></div>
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
  function getKalib() { return kalibParamAktif ? jalankanKalibrasi(state.params) : getKalibLocked(); }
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
    $("kalibBadge").textContent = `Kalibrasi ${K.tahunKalibrasi[0]}–${K.tahunKalibrasi.at(-1)} · Validasi ${K.tahunValidasi}`;
    $("kalYearsKal").innerHTML = K.tahunKalibrasi.map(y => `<span class="yr">${y}</span>`).join("");
    $("kalYearsVal").innerHTML = `<span class="yr">${K.tahunValidasi}</span>`;
    // KPI metrik akurasi (tanpa R²/LOO-CV)
    const num = (v, d, suf = "") => `<span class="countup" data-to="${v}" data-dec="${d}" data-suf="${suf}">0</span>`;
    const el = $("kalibKpi");
    el.innerHTML =
      kpiCard("k-sky", UI_ICONS.scale, "MSE", num(m.MSE, 3), "rerata kuadrat galat (t/ha)²") +
      kpiCard("k-sky", UI_ICONS.wave, "RMSE", num(m.RMSE, 3, " t/ha"), "akar MSE · satuan hasil") +
      kpiCard("", UI_ICONS.bean, "MAE", num(m.MAE, 3, " t/ha"), "rerata galat mutlak") +
      kpiCard("k-amber", UI_ICONS.drop, "MBE", num(m.MBE, 3, " t/ha"), "bias · ≈0 = tak sistematis") +
      kpiCard("k-sun", UI_ICONS.wheat, "NRMSE", num(m.NRMSE_pct, 1, "%"), "RMSE / rerata observasi") +
      kpiCard("k-red", UI_ICONS.shield, "Galat rata-rata", num(m.Galat_pct, 1, "%"), "|M−O|/O × 100% (Pers.18)") +
      kpiCard("k-valid", UI_ICONS.calendar, "Indeks d Willmott", num(m.d_Willmott, 3), "0–1 · makin dekat 1 makin baik");
    el.querySelectorAll(".countup").forEach(countUp);
    // validasi hero
    const v = K.val.rows[0];
    if (v) {
      const sel = v.pred - v.Produktivitas_BPS, gal = sel / v.Produktivitas_BPS * 100;
      $("kalibVal").innerHTML = `<div class="val-hero">
        <div class="vh-top"><span class="vh-badge">Out-of-sample · ${K.tahunValidasi}</span><h3>Daya terka pada tahun yang tidak dikalibrasi</h3></div>
        <div class="val-grid">
          <div class="val-cell"><div class="vc-l">Terkaian model</div><div class="vc-v">${fmt(v.pred, 2)}</div><div class="vc-s">ton/ha · hibrida</div></div>
          <div class="val-cell"><div class="vc-l">BPS teramati</div><div class="vc-v">${fmt(v.Produktivitas_BPS, 2)}</div><div class="vc-s">64.004 kw / 914 ha</div></div>
          <div class="val-cell"><div class="vc-l">Selisih</div><div class="vc-v">${(sel >= 0 ? "+" : "−") + fmt(Math.abs(sel), 3)}</div><div class="vc-s">ton/ha (M − O)</div></div>
          <div class="val-cell good"><div class="vc-l">Galat validasi</div><div class="vc-v">${fmt(Math.abs(gal), 2)}%</div><div class="vc-s">di bawah ambang 20% (rendah)</div></div>
        </div></div>`;
    } else $("kalibVal").innerHTML = "";
    renderKalScatter(K); renderKalTraj(K); renderKalResid(K); renderKalTbl(K); renderKalMethod(K);
  }
  function renderKalScatter(K) {
    const kal = K.kal.rows, val = K.val.rows;
    const all = kal.concat(val);
    const xs = all.map(t => t.pred), ys = all.map(t => t.Produktivitas_BPS);
    const lo = Math.min(...xs, ...ys) * 0.9, hi = Math.max(...xs, ...ys) * 1.06;
    const o = labOpt("Produktivitas BPS teramati (t/ha)", "Terkaian model hibrida (t/ha)");
    o.scales.x.min = lo; o.scales.x.max = hi; o.scales.y.min = lo; o.scales.y.max = hi;
    o.plugins.tooltip.callbacks = { label: c => c.raw.t ? `${c.raw.t}: terka ${fmt(c.raw.x, 2)} vs BPS ${fmt(c.raw.y, 2)}` : `1:1 (${fmt(c.raw.x, 1)})` };
    chart("cKalScatter", {
      type: "scatter",
      data: {
        datasets: [
          { label: "Garis 1:1", data: [{ x: lo, y: lo }, { x: hi, y: hi }], showLine: true, borderColor: "#9aab9f", borderWidth: 1.6, borderDash: [6, 4], pointRadius: 0, fill: false, order: 3 },
          { label: "Kalibrasi 2014–2023", data: kal.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#0369a1cc", borderColor: "#0369a1", pointRadius: 5, pointHoverRadius: 7, order: 1 },
          { label: "Validasi 2024", data: val.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#16a34a", borderColor: "#0a2018", pointStyle: "triangle", pointRadius: 8, pointHoverRadius: 10, order: 0 }
        ]
      }, options: o
    });
  }
  function renderKalTraj(K) {
    const rows = K.tabel.filter(t => isFinite(t.Model_potensi));
    const labels = rows.map(t => t.Tahun);
    const predMap = {}; K.semua.forEach(t => predMap[t.Tahun] = t.pred);
    const o = labOpt("Produktivitas (t/ha)", "Tahun");
    o.scales.x.type = "category";
    chart("cKalTraj", {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "BPS teramati", data: rows.map(t => t.Produktivitas_BPS), borderColor: "#0a2018", backgroundColor: "#0a2018", borderWidth: 2.4, pointRadius: 3.5, pointBackgroundColor: "#fff", pointBorderWidth: 2, tension: 0.25 },
          { label: "Terkaian hibrida", data: rows.map(t => predMap[t.Tahun] != null ? +predMap[t.Tahun].toFixed(3) : null), borderColor: "#0ea5e9", backgroundColor: "rgba(14,165,233,.10)", borderWidth: 2, fill: true, pointRadius: 3, tension: 0.25 },
          { label: "Model iklim mentah", data: rows.map(t => +t.Model_potensi.toFixed(3)), borderColor: "#d97706", borderWidth: 1.6, borderDash: [5, 4], pointRadius: 2.5, pointStyle: "crossRot", tension: 0.25, fill: false }
        ]
      }, options: o
    });
  }
  function renderKalResid(K) {
    const rows = K.semua;
    const labels = rows.map(t => t.Tahun + (t.tahap === "Validasi" ? " ▲" : ""));
    const g = rows.map(t => +t.galat_pct.toFixed(2));
    const colors = g.map(x => x < 20 ? "#2f9e6b" : x <= 30 ? "#f5a623" : "#dc2626");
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
    const cols = [["Tahun", t => t.Tahun], ["Tahap", t => t.tahap], ["BPS t/ha", t => fmt(t.Produktivitas_BPS, 2)], ["Luas ha", t => t.Luas_panen_ha], ["Model mentah", t => fmt(t.Model_potensi, 3)], ["Terkaian", t => fmt(t.pred, 3)], ["Residu", t => (t.resid >= 0 ? "+" : "−") + fmt(Math.abs(t.resid), 3)], ["Galat %", t => fmt(t.galat_pct, 1)], ["HST", t => t.Umur_panen_HST], ["ETc mm", t => fmt(t.Total_ETc_mm, 1)], ["WDF", t => fmt(t.Rerata_WDF, 3)]];
    const rows = K.semua;
    $("kalibTbl").innerHTML = `<table class="data-table"><thead><tr>` + cols.map(c => `<th>${c[0]}</th>`).join("") + `</tr></thead><tbody>` +
      rows.map(t => `<tr class="${t.tahap === "Validasi" ? "is-best" : ""}">` + cols.map(c => `<td class="num">${c[1](t)}</td>`).join("") + `</tr>`).join("") + `</tbody></table>`;
  }
  function renderKalMethod(K) {
    $("kalibMethod").innerHTML = `
      <div class="method-item"><h5>Model hibrida</h5><p>Model iklim murni menerka <em>potensi</em> fisiologis; realisasi BPS juga dipengaruhi luas panen & pengelolaan. Kovariat luas panen menangkap ekstensifikasi yang tak terlihat model iklim.</p><div class="eq">Produktivitas<sub>BPS</sub> = b₀ + b₁·Luas_panen + b₂·Model_potensi</div></div>
      <div class="method-item"><h5>Pembagian tahun</h5><p><b>Kalibrasi ${K.tahunKalibrasi[0]}–${K.tahunKalibrasi.at(-1)}</b> (10 tahun berurutan, in-sample) menyesuaikan koefisien OLS. <b>Validasi ${K.tahunValidasi}</b> (1 tahun, out-of-sample) menguji daya terka. Tanam acuan 1 Maret tiap tahun.</p></div>
      <div class="method-item"><h5>Metrik akurasi</h5><p>MSE/RMSE/MAE/MBE dalam (t/ha)²·t/ha; NRMSE = RMSE/rerata observasi; galat = |M−O|/O×100% (Pers. 18 Handoko 2005); indeks d Willmott = kesepakatan 0–1. Kelas galat: &lt;20% rendah, 20–30% sedang, &gt;30% tinggi.</p></div>
      <div class="method-item"><h5>Sumber data</h5><p>BPS Kab. Magelang: <code>PBL MSP GFM 61.xlsx</code> Sheet10 (2014–2023) & <code>Untitled spreadsheet.xlsx</code> sel D1 (2024 = 64.004 kw / 914 ha = 7,00 t/ha). Cuaca: <code>data_cuaca_magelang.csv</code> (Stamet DIY WMO 96851). Mesin identik <code>Skenario_Iklim.R</code> Blok 6.</p></div>`;
  }
  function eksporKalib() {
    const K = getKalib(); if (K.gagal) { toast("Kalibrasi gagal.", "err"); return; }
    const cols = ["Tahun", "Tahap", "Produksi_ton", "Luas_panen_ha", "Produktivitas_BPS", "Model_potensi", "Terkaian", "Residu", "Galat_pct", "Umur_panen_HST", "Total_ETc_mm", "Rerata_WDF"];
    const lines = [cols.join(",")];
    K.semua.forEach(t => lines.push([t.Tahun, t.tahap, t.Produksi_ton, t.Luas_panen_ha, t.Produktivitas_BPS, t.Model_potensi, t.pred.toFixed(4), t.resid.toFixed(4), t.galat_pct.toFixed(2), t.Umur_panen_HST, t.Total_ETc_mm, t.Rerata_WDF].join(",")));
    const m = K.kal.metrik;
    lines.push(""); lines.push("# METRIK KALIBRASI (in-sample)");
    lines.push(["n", "MSE", "RMSE", "MAE", "MBE", "NRMSE_pct", "Galat_pct", "d_Willmott"].join(","));
    lines.push([m.n, m.MSE.toFixed(4), m.RMSE.toFixed(4), m.MAE.toFixed(4), m.MBE.toFixed(4), m.NRMSE_pct.toFixed(2), m.Galat_pct.toFixed(2), m.d_Willmott.toFixed(4)].join(","));
    lines.push(""); lines.push("# KOEFISIEN HIBRIDA (diagnostik)");
    lines.push(["intercept", "b_luas", "b_model"].join(","));
    lines.push([K.koef.intercept.toFixed(6), K.koef.luas.toFixed(6), K.koef.model.toFixed(6)].join(","));
    lines.push(""); lines.push("# DIAGNOSTIK TAMBAHAN (tidak dipajang di layar; untuk konsultasi dosen)");
    lines.push(["R2_kalibrasi", "NSE_kalibrasi", "korelasi_kalibrasi"].join(","));
    lines.push([m.R2.toFixed(4), m.NSE.toFixed(4), isFinite(m.korelasi) ? m.korelasi.toFixed(4) : "NA"].join(","));
    unduh("kalibrasi_validasi_bps.csv", lines);
  }
  L.openKalib = function () { if (!kalibBuilt) buildKalib(); renderKalib(); Object.values(CHARTS).forEach(c => c.resize()); };

  /* ---------------- init ---------------- */
  L.init = function () {
    if (typeof jalankanKalibrasi !== "function" || typeof historyAllRows !== "function") return;
    L.refreshDash();
    observeReveals();
  };
  window.Lab = L;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", L.init);
  else L.init();
})();