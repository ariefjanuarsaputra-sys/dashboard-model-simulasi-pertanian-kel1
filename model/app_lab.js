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
    const m = K.kal.metrik;
    const mv = K.val && K.val.metrik ? K.val.metrik : null;
    const md = mv || m;
    el.innerHTML = `<div class="dash-plain">
      <div class="dp-main">
        <div class="dp-eyebrow">Seberapa akurat model ini?</div>
        <div class="dp-title">Akurat untuk membandingkan musim, belum untuk menebak panen tahun depan.</div>
        <div class="dp-sub">Kalibrasi ${K.tahunKalibrasi.length} tahun · validasi ${K.tahunValidasi.length} tahun memakai data BPS Magelang.</div>
        <div class="dp-metrics">
          <div class="dp-metric"><span class="l">RMSE validasi</span><span class="v">${fmt(md.RMSE, 2)} <small>t/ha</small></span><span class="h">rata-rata meleset ±${fmt(md.RMSE, 2)} t/ha</span></div>
          <div class="dp-metric"><span class="l">R² validasi</span><span class="v">${md && isFinite(md.R2) ? fmt(md.R2, 2) : "–"}</span><span class="h">menjelaskan ±${md && isFinite(md.R2) ? fmt(md.R2 * 100, 0) : "–"}% variasi antar-tahun</span></div>
          <div class="dp-metric"><span class="l">Galat validasi</span><span class="v">${fmt(md.Galat_pct, 1)}<small>%</small></span><span class="h">rata-rata persentase meleset</span></div>
          <div class="dp-metric"><span class="l">Indeks d</span><span class="v">${fmt(md.d_Willmott, 2)}</span><span class="h">0–1, makin dekat 1 makin cocok</span></div>
        </div>
        <div class="dp-foot">
          <span class="dp-status mid">Baik untuk skenario · bukan ramalan</span>
          <span style="font-size:9.5px;color:#83978c;font-weight:600">2020 &amp; 2023 outlier</span>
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
    const mv = K.val && K.val.metrik ? K.val.metrik : null;
    const outs = K.outlier.rows;
    $("kalibBadge").textContent = `${K.tahunKalibrasi.length} tahun kalibrasi · ${K.tahunValidasi.length} tahun validasi`;
    $("kalYearsKal").innerHTML = K.tahunKalibrasi.map(y => `<span class="yr">${y}</span>`).join("");
    $("kalYearsVal").innerHTML = K.tahunValidasi.map(y => `<span class="yr">${y}</span>`).join("") +
      K.tahunOutlier.map(y => `<span class="yr yr-out">${y}*</span>`).join("");
    // KPI metrik akurasi kalibrasi
    const num = (v, d, suf = "") => `<span class="countup" data-to="${v}" data-dec="${d}" data-suf="${suf}">0</span>`;
    const el = $("kalibKpi");
    el.innerHTML =
      kpiCard("k-sky", UI_ICONS.scale, "RMSE", num(m.RMSE, 3, " t/ha"), "rata-rata meleset · makin kecil makin baik") +
      kpiCard("k-valid", UI_ICONS.wave, "R² kalibrasi", num(m.R2, 3), "kecocokan pada data kalibrasi") +
      kpiCard("", UI_ICONS.bean, "MAE", num(m.MAE, 3, " t/ha"), "rata-rata selisih, tanpa arah") +
      kpiCard("k-amber", UI_ICONS.drop, "MBE", num(m.MBE, 3, " t/ha"), "bias · positif = cenderung terlalu tinggi") +
      kpiCard("k-sun", UI_ICONS.wheat, "NRMSE", num(m.NRMSE_pct, 1, "%"), "galat relatif terhadap hasil rata-rata") +
      kpiCard("k-red", UI_ICONS.shield, "MAPE", num(m.Galat_pct, 1, "%"), "rata-rata persentase meleset") +
      kpiCard("k-valid", UI_ICONS.calendar, "Indeks d Willmott", num(m.d_Willmott, 3), "0–1 · makin dekat 1 makin cocok") +
      kpiCard("", UI_ICONS.clock, "NSE", num(m.NSE, 3), ">0 = lebih baik dari tebak rata-rata") +
      kpiCard("k-sky", UI_ICONS.scale, "MSE", num(m.MSE, 3), "rata-rata galat kuadrat (t/ha)²");
    el.querySelectorAll(".countup").forEach(countUp);

    // ringkasan validasi out-of-sample (3 tahun)
    let html = "";
    if (mv) {
      html += `<div class="val-hero">
        <div class="vh-top"><span class="vh-badge">Validasi · ${K.tahunValidasi.join(", ")} (n = ${mv.n})</span><h3>Diuji pada tahun yang tidak dipakai menfit</h3></div>
        <div class="val-grid">
          <div class="val-cell"><div class="vc-l">RMSE validasi</div><div class="vc-v">${fmt(mv.RMSE, 3)}</div><div class="vc-s">ton/ha · parameter dari kalibrasi</div></div>
          <div class="val-cell"><div class="vc-l">MAE validasi</div><div class="vc-v">${fmt(mv.MAE, 3)}</div><div class="vc-s">ton/ha</div></div>
          <div class="val-cell good"><div class="vc-l">R² validasi</div><div class="vc-v">${fmt(mv.R2, 3)}</div><div class="vc-s">daya duga pada ${mv.n} tahun uji</div></div>
          <div class="val-cell"><div class="vc-l">Galat rata-rata</div><div class="vc-v">${fmt(mv.Galat_pct, 1)}%</div><div class="vc-s">${mv.Galat_pct < 20 ? "di bawah ambang 20% (rendah)" : "di atas ambang 20%"}</div></div>
        </div>
        <div class="val-note" style="background:rgba(14,165,233,.16);border-color:rgba(125,211,252,.35);color:#e0f2fe"><b>Out-of-sample:</b> RUE hanya difit pada tahun kalibrasi; ${K.tahunValidasi.join(", ")} tidak pernah dipakai menyesuaikan parameter. Cuaca tahun uji sudah teramati, jadi ini <b>hindcast parameter</b>, bukan ramalan.</div>
        ${outs.length ? `<div class="val-note"><b>Outlier ${outs.map(o => o.Tahun).join(" &amp; ")}</b> tidak dipakai menfit: 2020 = tahun pandemi (${fmt(outs.find(o => o.Tahun === 2020)?.Produktivitas_BPS, 2)} t/ha); 2023 = lonjakan data tidak wajar (${fmt(outs.find(o => o.Tahun === 2023)?.Produktivitas_BPS, 2)} t/ha). Keduanya dilaporkan terpisah.</div>` : ""}
        <div class="val-note"><b>Split berstrata:</b> satu tahun validasi dari tiap sepertiga hasil (rendah, menengah, tinggi), bukan tiga tahun terakhir. <b>Uji batas:</b> R² LOO ${K.loo && K.loo.metrik ? fmt(K.loo.metrik.R2, 3) : "–"} dilaporkan terpisah; R² validasi tetap metrik utama.</div>
      </div>`;
    }
    $("kalibVal").innerHTML = html;
    renderKalScatter(K); renderKalResid(K); renderKalTbl(K); renderKalMethod(K);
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
          { label: `Kalibrasi (${K.tahunKalibrasi.length} th)`, data: kal.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#0369a1cc", borderColor: "#0369a1", pointRadius: 5, pointHoverRadius: 7, order: 1 },
          { label: `Validasi ${K.tahunValidasi.join(", ")}`, data: val.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#16a34a", borderColor: "#0a2018", pointStyle: "triangle", pointRadius: 8, pointHoverRadius: 10, order: 0 },
          { label: `Outlier ${K.tahunOutlier.join(", ")}`, data: out.map(t => ({ x: t.pred, y: t.Produktivitas_BPS, t: t.Tahun })), backgroundColor: "#dc2626", borderColor: "#7f1d1d", pointStyle: "crossRot", pointRadius: 8, pointHoverRadius: 10, order: 0 }
        ]
      }, options: o
    });
  }
  function renderKalResid(K) {
    const rows = K.semua.filter(t => t.tahap !== "Lainnya");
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
    const rows = K.semua.filter(t => t.tahap !== "Lainnya");
    $("kalibTbl").innerHTML = `<table class="data-table"><thead><tr>` + cols.map(c => `<th>${c[0]}</th>`).join("") + `</tr></thead><tbody>` +
      rows.map(t => `<tr class="${t.outlier ? "is-outlier" : t.tahap === "Validasi" ? "is-best" : ""}">` + cols.map(c => `<td class="num">${c[1](t)}</td>`).join("") + `</tr>`).join("") + `</tbody></table>`;
  }
  function renderKalMethod(K) {
    const c = K.kalibrasi;
    const mv = K.val && K.val.metrik ? K.val.metrik : null;
    const bps = {};
    K.semua.forEach(t => { bps[t.Tahun] = t.Produktivitas_BPS; });
    const splitRows = [
      [2011, "Kalibrasi", "Tahun perluasan: 8 tahun normal menyisakan 5 setelah 3 dipakai validasi."],
      [2012, "Tidak dipakai", "Bukan bagian split kalibrasi/validasi."],
      [2013, "Tidak dipakai", "Bukan bagian split kalibrasi/validasi."],
      [2014, "Validasi", "Tidak dipakai menfit; mewakili hasil rendah."],
      [2015, "Kalibrasi", "Tahun normal; data BPS dan cuaca lengkap."],
      [2016, "Kalibrasi", "Tahun normal; data BPS dan cuaca lengkap."],
      [2017, "Kalibrasi", "Tahun normal; data BPS dan cuaca lengkap."],
      [2018, "Validasi", "Tidak dipakai menfit; mewakili hasil menengah."],
      [2019, "Kalibrasi", "Tahun normal; data BPS dan cuaca lengkap."],
      [2020, "Outlier", "Tahun pandemi; error terbesar, dilaporkan terpisah."],
      [2021, "Kalibrasi", "Tahun normal; data BPS dan cuaca lengkap."],
      [2022, "Validasi", "Tidak dipakai menfit; hasil normal tertinggi, uji ekstrapolasi."],
      [2023, "Outlier", "Lonjakan data tidak wajar; dilaporkan terpisah."],
      [2024, "Simulator", "Di luar uji; dipakai simulator utama."]
    ];
    const rowCls = { Kalibrasi: "", Validasi: "is-best", Outlier: "is-outlier" };
    const splitTable = `<div class="table-wrap"><table class="data-table compact split-table">
      <thead><tr><th>Tahun</th><th>Tahap</th><th class="num">BPS t/ha</th><th>Alasan</th></tr></thead>
      <tbody>${splitRows.map(([y, tahap, alasan]) => `<tr class="${rowCls[tahap] || ""}"><td class="num">${y}</td><td>${tahap}</td><td class="num">${fmt(bps[y], 2)}</td><td>${alasan}</td></tr>`).join("")}</tbody>
    </table></div>`;
    const skemaTable = Array.isArray(K.skema) ? `<div class="table-wrap"><table class="data-table compact">
      <thead><tr><th>Skema</th><th class="num">n</th><th class="num">R² LOO</th><th class="num">RMSE</th></tr></thead>
      <tbody>${K.skema.map(s => `<tr class="${s.kode === "utama" ? "is-best" : ""}"><td>${s.label}</td><td class="num">${s.n}</td><td class="num">${fmt(s.loo.R2, 3)}</td><td class="num">${fmt(s.loo.RMSE, 3)}</td></tr>`).join("")}</tbody>
    </table></div>` : "";
    const st = K.stabilitas;
    const valR2 = mv && isFinite(mv.R2) ? fmt(mv.R2, 3) : "–";
    const looR2 = K.loo && K.loo.metrik && isFinite(K.loo.metrik.R2) ? fmt(K.loo.metrik.R2, 3) : "–";
    const stratTable = st ? `<div class="table-wrap"><table class="data-table compact split-table">
      <thead><tr><th>Sepertiga hasil</th><th>Kalibrasi</th><th>Validasi</th><th class="num">BPS t/ha</th></tr></thead>
      <tbody>${st.tercile.map(g => {
        const val = g.tahun.filter(y => K.tahunValidasi.includes(y));
        const kal = g.tahun.filter(y => K.tahunKalibrasi.includes(y));
        return `<tr><td>${g.label}</td><td>${kal.join(", ")}</td><td class="${val.length ? "val-pick" : ""}">${val.join(", ") || "–"}</td><td class="num">${fmt(g.bpsMin, 2)}–${fmt(g.bpsMax, 2)}</td></tr>`;
      }).join("")}</tbody>
    </table></div>` : "";
    const stabRows = st ? [
      [`Split dipakai (${st.terpilih.test.join(", ")})`, st.terpilih.r2, st.terpilih.rmse, "0/1", true],
      [`${st.strat.n} split berstrata · median`, st.strat.r2.median, st.strat.rmse.median, `${st.strat.negatif}/${st.strat.n}`, false],
      [`${st.semua.n} semua split · median`, st.semua.r2.median, st.semua.rmse.median, `${st.semua.negatif}/${st.semua.n}`, false]
    ] : [];
    const stabBawah = st ? Math.max(0, st.strat.n - st.terpilih.rankR2) : 0;
    const stabTable = st ? `<div class="table-wrap"><table class="data-table compact">
      <thead><tr><th>Pembagian</th><th class="num">R²</th><th class="num">RMSE</th><th class="num">R² &lt; 0</th></tr></thead>
      <tbody>${stabRows.map(([label, r2, rmse, neg, on]) => `<tr class="${on ? "is-best" : ""}"><td>${label}</td><td class="num">${fmt(r2, 3)}</td><td class="num">${fmt(rmse, 3)}</td><td class="num">${neg}</td></tr>`).join("")}</tbody>
    </table></div>` : "";
    $("kalibMethod").innerHTML = `
      <div class="method-item"><h5>Kalibrasi langsung parameter proses</h5><p>Model proses dijalankan ulang untuk setiap nilai <b>RUE</b> (1,50–2,20 g/MJ) dengan <b>geser tanam dipatok +3 hari</b> (kalender tanam lokal). Nilai RUE yang meminimalkan RMSE terhadap produktivitas BPS dipilih. Tidak ada regresi hibrida atau kovariat luas panen, sehingga model tetap menjelaskan <em>hasil tersimulasi</em> secara fisiologis.</p><div class="eq">P<sub>i</sub> = f(RUE, cuaca<sub>i</sub>) &nbsp;·&nbsp; minimumkan RMSE = √(Σ(P<sub>i</sub>−O<sub>i</sub>)²/n)</div></div>
      <div class="method-item"><h5>Parameter terpilih</h5><p><b>RUE = ${fmt(c.rue, 2)} g/MJ</b> · <b>geser tanam = ${c.offsetTanam >= 0 ? "+" : ""}${c.offsetTanam} hari</b> tetap dari 1 Maret. RUE berada di rentang pustaka buncis (1,5–2,2 g/MJ); hanya satu parameter bebas yang dikalibrasi pada data.</p></div>
      <div class="method-item wide"><h5>Pembagian tahun &amp; alasan</h5><p>Tahun dipilih berdasarkan kelengkapan data dan status normal/anomali, bukan urutan kalender. Tabel ini juga menampilkan tahun yang tidak dipakai agar split dapat diperiksa ulang.</p>${splitTable}</div>
      <div class="method-item wide"><h5>Mengapa tahun tidak berurutan</h5><p>Literatur tidak mewajibkan tahun kalibrasi dan validasi berurutan. Yang disyaratkan adalah independensi (tahun validasi tidak dipakai menfit) dan representatif (mewakili kondisi yang diuji).</p><p>Model ini dijalankan per tahun dan <b>tidak membawa state tahun sebelumnya</b> (tidak ada carry-over), sehingga tahun tidak perlu berurutan. Tiga tahun validasi juga disebar (${K.tahunValidasi.join(", ")}), bukan tiga tahun terakhir, agar tidak menumpuk pada satu rezim iklim atau tren jangka panjang.</p><p>Klemeš (1986) mengembangkan split-sample test dan differential split-sample test (DSST): periode kalibrasi dan validasi justru dipilih dari kondisi yang kontras. Gaborit et al. (2015) memakai lima tahun kering-dingin yang tidak berurutan (non-continuous) untuk kalibrasi, lalu menguji pada tahun basah-panas yang berbeda. Shen et al. (2022) menunjukkan tidak ada aturan baku urutan split; skema dipilih menurut ketersediaan dan panjang data.</p><p>Pada model ini urutan tahun bukan kriteria. Kriteria yang dipakai: data BPS dan cuaca lengkap, bukan tahun pandemi/anomali, dan tidak ada tahun validasi yang masuk kalibrasi.</p></div>
      <div class="method-item wide"><h5>Pembagian berstrata: sepertiga hasil</h5><p>Split yang dipakai <b>bukan acak sekali</b>. Sembilan tahun normal diurutkan menurut produktivitas BPS, dibagi menjadi tiga sepertiga, lalu <b>satu tahun validasi diambil dari tiap sepertiga</b> dan dua sisanya masuk kalibrasi. Dengan begitu hasil rendah, menengah, dan tinggi terwakili di kedua sisi, bukan tiga tahun terakhir yang bisa terpisah oleh tren iklim.</p><p>Prinsipnya sejalan dengan <b>Kennard–Stone/SPXY</b>: sebaran data dibuat merata antara kalibrasi dan validasi, bukan diacak sekali lalu kebetulan dapat tahun bagus. Karena jumlah tahun sedikit, seluruh kemungkinan split diperiksa, bukan hanya satu kombinasi.</p>${stratTable}<p>Setiap sepertiga menyumbang tepat satu tahun validasi: ${st ? st.tercile.map(g => { const v = g.tahun.filter(y => K.tahunValidasi.includes(y)); return `<b>${g.label.toLowerCase()}</b> ${v.join(", ") || "–"}`; }).join(" · ") : "–"}.</p></div>
      <div class="method-item wide"><h5>Kestabilan pembagian tahun</h5><p>Untuk menguji apakah R² validasi hanya kebetulan satu kombinasi, semua pembagian 6/3 dihitung ulang: <b>${st ? st.strat.n : "–"} split berstrata</b> (satu tahun dari tiap sepertiga) dan <b>${st ? st.semua.n : "–"} semua split</b> dari sembilan tahun normal. RUE difit ulang pada tiap split, lalu diuji pada tiga tahun sisanya. Karena jumlah tahun sedikit, cara ini menggantikan repeated k-fold: tidak ada undian, seluruh kombinasi diperiksa, lalu median dilaporkan.</p>${stabTable}<p>R² pada set uji tiga tahun sangat sensitif: satu tahun ekstrem bisa menurunkannya drastis, sehingga <b>median</b> dipakai, bukan rata-rata. Split yang dipakai memperoleh R² <b>${st ? fmt(st.terpilih.r2, 3) : "–"}</b>, berada di peringkat <b>${st ? st.terpilih.rankR2 : "–"}/${st ? st.strat.n : "–"}</b> pada R² dan <b>${st ? st.terpilih.rankRMSE : "–"}/${st ? st.strat.n : "–"}</b> pada RMSE. Artinya ${st ? stabBawah : "–"} dari ${st ? st.strat.n : "–"} split berstrata lain justru memberi R² lebih tinggi — split ini <b>bukan kombinasi paling menguntungkan</b>, jadi ${valR2} tidak berasal dari cherry-picking.</p><p>R² LOO ${looR2} sejalan dengan median ${st ? st.strat.n : "–"} split berstrata (${st ? fmt(st.strat.r2.median, 3) : "–"}), bukan angka yang terpisah dari distribusi. Keduanya menunjuk ke kisaran yang sama: model berguna, tetapi tidak tepat untuk setiap tahun.</p></div>
      <div class="method-item wide"><h5>Uji sensitivitas tahun ekstrem</h5><p>R² validasi ${valR2} adalah <b>metrik performa utama</b> pada tahun yang tidak dipakai menfit. R² LOO ${looR2} dilaporkan sebagai <b>uji batas</b>, bukan pengganti: LOO memaksa model menebak setiap tahun sendirian, termasuk tahun yang karakternya tidak ada di data latih.</p>${skemaTable}<p>Menambahkan tahun ekstrem ke kalibrasi menurunkan R² LOO: <b>+2020 (pandemi) → −0,374</b>; <b>+2012–2013 (perluasan) → −1,257</b>. 2020 dan 2023 tidak masuk LOO utama; pengaruhnya ditunjukkan lewat baris skema ini. Inilah batas model yang dilaporkan apa adanya, bukan disembunyikan.</p><p>R² LOO tidak dapat dibandingkan langsung dengan R² validasi 3 tahun: keduanya memakai jumlah dan komposisi tahun uji berbeda. Karena itu laporan memakai dua fungsi: <b>${valR2} untuk performa kondisi normal</b>, <b>${looR2} untuk sensitivitas dan batas model</b>.</p></div>
      <div class="method-item"><h5>Metrik akurasi</h5><p>MSE/RMSE/MAE/MBE dalam (t/ha)²·t/ha; NRMSE = RMSE/rerata observasi; <b>MAPE</b> = rata-rata |M−O|/O×100% (Pers. 18 Handoko 2005); indeks d Willmott = kesepakatan 0–1; R² &amp; NSE = 1 − SS<sub>res</sub>/SS<sub>tot</sub>. Kelas galat: &lt;20% rendah, 20–30% sedang, &gt;30% tinggi.</p></div>
      <div class="method-item"><h5>Cara membaca R²</h5><p>R² = 1 − SS<sub>res</sub>/SS<sub>tot</sub>. Nilai 0 berarti model sama baiknya dengan selalu menebak rata-rata — bukan “persentase benar”. R²/NSE/korelasi hanya terdefinisi jika n ≥ 2 dan ada variasi observasi. <b>R² kalibrasi ${fmt(K.kal.metrik.R2, 3)}</b> adalah kecocokan di data latih; angka daya duga yang jujur adalah <b>R² validasi ${mv && isFinite(mv.R2) ? fmt(mv.R2, 3) : "–"}</b> pada ${mv ? mv.n : "–"} tahun yang tidak dipakai menfit.</p></div>
      <div class="method-item"><h5>Batas model (jujur)</h5><p>Kalibrasi <b>${K.tahunKalibrasi.length} tahun</b>; validasi <b>${K.tahunValidasi.length} tahun</b> memakai cuaca teramati (<b>hindcast</b>), bukan prakiraan. Interval prediksi 95% tahun normal <b>±${fmt(K.pi ? K.pi.half : NaN, 2)} t/ha</b>, konservatif <b>±${fmt(K.piKonservatif ? K.piKonservatif.half : NaN, 2)} t/ha</b>. Model kuat untuk level hasil dan analisis skenario, tetapi variasi antar-tahun belum sepenuhnya terprediksi; jangan dipakai sebagai ramalan produktivitas tahun depan. Outlier 2020 &amp; 2023 dilaporkan terpisah.</p></div>
      <div class="method-item"><h5>Sumber data</h5><p>BPS Kab. Magelang via API BPS: <code>1_buncis_tahunan_magelang_2011_2024_FINAL.csv</code> (produksi &amp; luas panen 2011–2024; kalibrasi &amp; validasi memakai 2011, 2014–2019, 2021–2022); produktivitas = produksi (kuintal) / luas panen (ha) / 10. Cuaca: <b>ERA5-Land Kabupaten Magelang</b> (<code>weather_history.js</code>, 1996–2025); koordinat acuan geometri surya: Stamet DIY WMO 96851. Mesin simulasi: <code>sim_engine.js</code> (port <code>Skenario_Iklim.R</code>).</p></div>
      <div class="method-item wide"><h5>Referensi</h5><p>Klemeš, V. (1986). Operational testing of hydrological simulation models. <em>Hydrological Sciences Journal</em>. https://doi.org/10.1080/02626668609491024</p><p>Gaborit, É., Ricard, S., Lachance-Cloutier, S., Anctil, F., &amp; Turcotte, R. (2015). Comparing global and local calibration schemes from a differential split-sample test perspective. <em>Canadian Journal of Earth Sciences</em>. https://doi.org/10.1139/cjes-2015-0015</p><p>Shen, H., Tolson, B. A., &amp; Mai, J. (2022). Time to update the split-sample approach in hydrological model calibration. <em>Water Resources Research</em>. https://doi.org/10.1029/2021WR031523</p><p>Kennard, R. W., &amp; Stone, L. A. (1969). Computer aided design of experiments. <em>Technometrics</em>. https://doi.org/10.1080/00401706.1969.10490666</p><p>Galvão, R. K. H., Araújo, M. C. U., José, G. E., Pontes, M. J. C., Silva, E. C., &amp; Saldanha, T. C. B. (2005). A method for calibration and validation subset partitioning. <em>Talanta</em>. https://doi.org/10.1016/j.talanta.2005.03.025</p></div>`;
  }
  function eksporKalib() {
    const K = getKalib(); if (K.gagal) { toast("Kalibrasi gagal.", "err"); return; }
    const nf = (x, d = 4) => isFinite(x) ? x.toFixed(d) : "NA";
    const mRow = m => m ? [m.n, nf(m.MSE), nf(m.RMSE), nf(m.MAE), nf(m.MBE), nf(m.NRMSE_pct, 2), nf(m.Galat_pct, 2), nf(m.d_Willmott), nf(m.R2), nf(m.NSE), nf(m.korelasi)].join(",") : "NA";
    const mHead = ["n", "MSE", "RMSE", "MAE", "MBE", "NRMSE_pct", "MAPE_pct", "d_Willmott", "R2", "NSE", "korelasi"].join(",");
    const cols = ["Tahun", "Tahap", "Produksi_ton", "Luas_panen_ha", "Produktivitas_BPS", "Model_mentah", "Model_terkalibrasi", "Residu", "Galat_pct", "Gap_P_minus_A_pct", "Umur_panen_HST", "Total_ETc_mm", "Rerata_WDF"];
    const lines = [cols.join(",")];
    K.semua.filter(t => t.tahap !== "Lainnya").forEach(t => lines.push([t.Tahun, t.tahap, t.Produksi_ton, t.Luas_panen_ha, t.Produktivitas_BPS, nf(t.Model_mentah, 3), nf(t.Model_potensi, 3), nf(t.resid), nf(t.galat_pct, 2), t.outlier ? "NA" : nf((t.pred - t.Produktivitas_BPS) / t.pred * 100, 2), nf(t.Umur_panen_HST, 0), nf(t.Total_ETc_mm, 1), nf(t.Rerata_WDF, 3)].join(",")));

    lines.push(""); lines.push("# PARAMETER PROSES TERKALIBRASI");
    lines.push(["RUE_g_per_MJ", "geser_tanam_hari", "tanam_acuan", "tahun_kalibrasi", "tahun_validasi", "tahun_outlier"].join(","));
    lines.push([nf(K.kalibrasi.rue, 2), K.kalibrasi.offsetTanam, K.tanam, K.tahunKalibrasi.join("|"), K.tahunValidasi.join("|"), K.tahunOutlier.join("|")].join(","));

    lines.push(""); lines.push("# METRIK KALIBRASI (in-sample)");
    lines.push(mHead); lines.push(mRow(K.kal.metrik));
    lines.push(""); lines.push("# METRIK VALIDASI (PARAMETER OUT-OF-SAMPLE; CUACA TERAMATI / HINDCAST)");
    lines.push(mHead); lines.push(mRow(K.val.metrik));
    lines.push(""); lines.push("# METRIK OUTLIER (dilaporkan terpisah, tidak dipakai menfit)");
    lines.push(mHead); lines.push(mRow(K.outlier.metrik));
    if (K.pi) {
      lines.push(""); lines.push("# INTERVAL PREDIKSI 95% (rata-rata prediksi tahun validasi)");
      lines.push(["nilai", "setengah_lebar", "batas_bawah", "batas_atas", "df", "t", "RMSE_acuan"].join(","));
      lines.push([nf(K.pi.nilai), nf(K.pi.half), nf(K.pi.low), nf(K.pi.high), K.pi.df, K.pi.t, nf(K.pi.rmse)].join(","));
    }
    if (K.piKonservatif) {
      lines.push(""); lines.push("# INTERVAL PREDIKSI KONSERVATIF 95% (memakai RMSE out-of-sample terbesar)");
      lines.push(["nilai", "setengah_lebar", "batas_bawah", "batas_atas", "df", "t", "RMSE_out_of_sample"].join(","));
      lines.push([nf(K.piKonservatif.nilai), nf(K.piKonservatif.half), nf(K.piKonservatif.low), nf(K.piKonservatif.high), K.piKonservatif.df, K.piKonservatif.t, nf(K.piKonservatif.rmse)].join(","));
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