/* ============================================================================
 * growth.js — TIMELAPSE PERTUMBUHAN BUNCIS (data-driven dari hasil simulasi)
 * Canvas 2D satu loop rAF. Atas: cuaca & tajuk (hujan/panas mengikuti skenario
 * aktif). Bawah: penampang tanah — lapisan olah, ZONA PERAKARAN (Zr 30 cm),
 * garis KL & TLP, kelembapan (KAT), akar, dan perkolasi. Fase sinkron dgn model.
 * ========================================================================== */
"use strict";
(function () {
  const $ = id => document.getElementById(id);
  const T = s => (window.UI && typeof UI.tx === "function") ? UI.tx(s) : s;
  const cv = $("growthCanvas"), ctx = cv.getContext("2d");
  const KL = 0.38, TLP = 0.15, ZR_CM = 30, SOIL_CM = 60;
  const HST_PER_SEC = 0.55;
  const FASE_NAMA = ["Perkecambahan", "Vegetatif aktif", "Pembungaan", "Pengisian polong", "Pemasakan"];
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, groundY = 0, running = false;
  let rows = [], maxHst = 53, phaseStart = [1, 1, 1, 1, 1];
  let maxDaun = 1, maxBatang = 1, maxAkar = 1, maxPolong = 1;
  let hst = 1, playing = true, speed = 2, lastInt = -1;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function mix(c1, c2, k) {
    const p = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const a = p(c1), b = p(c2);
    return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(",")})`;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    groundY = Math.round(H * 0.5);
    cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function load() {
    let res = null;
    try { res = state.hasil[state.aktifIdx]; } catch (e) { }
    if (!res || !res.harian || !res.harian.length) { rows = []; return false; }
    rows = res.harian;
    maxHst = rows.length;
    maxDaun = Math.max(0.001, ...rows.map(r => r.Daun || 0));
    maxBatang = Math.max(0.001, ...rows.map(r => r.Batang || 0));
    maxAkar = Math.max(0.001, ...rows.map(r => r.Akar || 0));
    maxPolong = Math.max(0.001, ...rows.map(r => r.Polong || 0));
    phaseStart = [1, 1, 1, 1, 1];
    for (const r of rows) { const f = +r.Fase.slice(-1); if (f >= 1 && f <= 5 && phaseStart[f - 1] === 1) phaseStart[f - 1] = r.HST; }
    try { $("tumbuhSken").textContent = state.ringkas[state.aktifIdx].Skenario; } catch (e) { }
    buildControls();
    hst = 1; lastInt = -1;
    return true;
  }

  function buildControls() {
    $("gFase").innerHTML = FASE_NAMA.map((n, i) => {
      const a = phaseStart[i], b = i < 4 ? Math.max(a, phaseStart[i + 1] - 1) : maxHst;
      return `<button class="gfase" data-f="${i + 1}">${i + 1}. ${n} <span class="num">HST ${a}–${b}</span></button>`;
    }).join("");
    $("gFase").querySelectorAll(".gfase").forEach(b => b.onclick = () => seek(phaseStart[+b.dataset.f - 1]));
    $("gLegend").innerHTML = [
      ["#4A2E1E", "Lapisan olah tanah (0–20 cm)"],
      ["rgba(149,213,178,.30)", "Zona perakaran · Zr = 30 cm (konstan)"],
      ["#38BDF8", "Kapasitas lapang (KL = 0,38 m³/m³)"],
      ["#F87171", "Titik layu permanen (TLP = 0,15 m³/m³)"],
      ["#0EA5E9", "Hujan (curah harian CH)"],
      ["#F59E0B", "Panas / terik (suhu udara)"],
      ["#22C55E", "Perkolasi (air lolos ke lapisan bawah)"]
    ].map(([c, t]) => `<span class="lg"><i style="background:${c}"></i>${t}</span>`).join("");
    $("gScrub").max = maxHst;
    $("gScrub").value = 1;
  }

  function cur() {
    const i0 = clamp(Math.floor(hst) - 1, 0, rows.length - 1);
    const i1 = clamp(i0 + 1, 0, rows.length - 1);
    const k = clamp(hst - Math.floor(hst), 0, 1);
    const a = rows[i0], b = rows[i1];
    const L = key => lerp(a[key] || 0, b[key] || 0, k);
    return {
      suhu: L("Suhu"), ch: L("CH"), kat: L("KAT"), wdf: L("WDF"), lai: L("LAI"),
      daun: L("Daun"), batang: L("Batang"), akar: L("Akar"), polong: L("Polong"),
      fase: +rows[i1].Fase.slice(-1), tgl: rows[i1].Tanggal, hstInt: Math.round(hst)
    };
  }

  function seek(h) { hst = clamp(h, 1, maxHst); lastInt = -1; }

  function sky(c) {
    const heat = clamp((c.suhu - 21) / 9, 0, 1);
    const rain = clamp(c.ch / 12, 0, 1);
    const g = ctx.createLinearGradient(0, 0, 0, groundY);
    g.addColorStop(0, rain > .05 ? mix("#94A3B8", "#0EA5E9", 1 - rain) : mix("#7DD3FC", "#F59E0B", heat * .75));
    g.addColorStop(1, rain > .05 ? "#CBD5E1" : mix("#BAE6FD", "#FDE68A", heat * .8));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, groundY);
  }
  function sun(c, t) {
    const heat = clamp((c.suhu - 21) / 9, 0, 1);
    const rain = clamp(c.ch / 12, 0, 1);
    const sx = W * .8, sy = groundY * .3, r = 20 + heat * 9;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, H * .34);
    glow.addColorStop(0, `rgba(253,230,138,${Math.max(0, .85 - rain * .6)})`);
    glow.addColorStop(1, "rgba(245,158,11,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, groundY);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * .04);
    ctx.fillStyle = `rgba(253,230,138,${Math.max(0, .12 - rain * .07)})`;
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(H * .3, -10); ctx.lineTo(H * .3, 10); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = mix("#FDE68A", "#FDBA74", heat); ctx.beginPath(); ctx.arc(sx, sy, r + Math.sin(t * 1.3) * 2, 0, 7); ctx.fill();
  }
  function clouds(c, t) {
    const rain = clamp(c.ch / 12, 0, 1);
    const n = rain > .05 ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const cw = 90 + i * 40, x = ((i * .41 + t * .006) % 1.25) * (W + cw * 2) - cw;
      const y = groundY * (.12 + (i % 3) * .12);
      ctx.globalAlpha = .5 + .5 * rain;
      ctx.fillStyle = "#F8FAFC";
      ctx.beginPath();
      ctx.ellipse(x, y, cw * .5, 18, 0, 0, 7);
      ctx.ellipse(x - cw * .25, y + 5, cw * .3, 14, 0, 0, 7);
      ctx.ellipse(x + cw * .26, y + 4, cw * .32, 15, 0, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function shimmer(c, t) {
    ctx.globalAlpha = .14;
    ctx.strokeStyle = "#FDE68A"; ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const y = groundY - 6 - i * 7;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) {
        const yy = y + Math.sin(x * .03 + t * 2 + i) * 2.4;
        x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function rain(c) {
    const a = clamp(c.ch / 10, 0, 1);
    if (a <= 0.02) return;
    ctx.strokeStyle = `rgba(125,211,252,${.15 + .5 * a})`;
    ctx.lineWidth = 1.3;
    const n = Math.round(30 + 90 * a);
    for (let i = 0; i < n; i++) {
      const x = (i * 61) % W, y = ((i * 53 + lastInt * 7) % 100) * groundY / 100;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2.2, y + 11); ctx.stroke();
    }
  }
  function soil(c, t) {
    const y0 = groundY, pxCm = (H - y0) / SOIL_CM, topH = 20 * pxCm;
    let g = ctx.createLinearGradient(0, y0, 0, y0 + topH);
    g.addColorStop(0, "#5B3A29"); g.addColorStop(1, "#4A2E1E");
    ctx.fillStyle = g; ctx.fillRect(0, y0, W, topH);
    g = ctx.createLinearGradient(0, y0 + topH, 0, H);
    g.addColorStop(0, "#3E2A1A"); g.addColorStop(1, "#20130B");
    ctx.fillStyle = g; ctx.fillRect(0, y0 + topH, W, H - (y0 + topH));
    ctx.fillStyle = "rgba(240,229,213,.55)"; ctx.font = "10px 'Plus Jakarta Sans',sans-serif";
    ctx.fillText(T("lapisan olah tanah · 0–20 cm"), 12, y0 + 14);
    const zrH = ZR_CM * pxCm;
    ctx.fillStyle = "rgba(149,213,178,.13)"; ctx.fillRect(0, y0, W, zrH);
    ctx.strokeStyle = "rgba(149,213,178,.7)"; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.2;
    ctx.strokeRect(.5, y0 + .5, W - 1, zrH - 1);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(209,250,229,.92)";
    ctx.fillText(T("ZONA PERAKARAN · Zr = 30 cm (konstan)"), 12, y0 + zrH - 6);
    const wet = clamp(c.kat / KL, 0, 1);
    ctx.fillStyle = wet >= TLP / KL ? `rgba(56,189,248,${.08 + .26 * wet})` : `rgba(248,113,113,${.16 + .10 * (1 - wet / (TLP / KL))})`;
    ctx.fillRect(0, y0, W, zrH);
    if (c.ch > 4) {
      const a = clamp((c.ch - 4) / 16, 0, 1);
      ctx.strokeStyle = `rgba(34,197,94,${.3 + .5 * a})`; ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const x = W * (.3 + i * .15), yy = y0 + zrH + 8 + ((t * .6 + i) % 1) * 16;
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 9);
        ctx.moveTo(x - 3, yy + 6); ctx.lineTo(x, yy + 9); ctx.lineTo(x + 3, yy + 6); ctx.stroke();
      }
    }
  }
  function roots(c, t) {
    const y0 = groundY, pxCm = (H - y0) / SOIL_CM;
    const reach = clamp(c.akar / maxAkar, 0, 1);
    const maxDepth = ZR_CM * pxCm * reach;
    const x0 = W * .5;
    ctx.strokeStyle = "rgba(214,199,164,.75)"; ctx.lineWidth = 1.5;
    for (let r = 0; r < 6; r++) {
      const ang = (r - 2.5) * .28, len = maxDepth * (1 - Math.abs(ang) * .5);
      ctx.beginPath(); ctx.moveTo(x0, y0 + 2);
      ctx.quadraticCurveTo(x0 + ang * 40, y0 + len * .55, x0 + ang * 78 + Math.sin(t + r) * 2, y0 + len);
      ctx.stroke();
    }
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(214,199,164,.5)";
    for (let r = 0; r < 4; r++) {
      const ang = (r - 1.5) * .3;
      ctx.beginPath(); ctx.moveTo(x0 + ang * 30, y0 + maxDepth * .4);
      ctx.quadraticCurveTo(x0 + ang * 52, y0 + maxDepth * .7, x0 + ang * 66, y0 + maxDepth * .85);
      ctx.stroke();
    }
  }
  /* ---------- tanaman buncis (Phaseolus vulgaris) ----------
   * Sulur memanjat tiang bambu (lanjaran), daun trifoliat (3 helai) berselang-seling,
   * sepasang daun tunggal pertama, bunga kupu-kupu putih-kuning, dan polong panjang
   * menggantung yang menguning saat pemasakan. Ukuran mengikuti biomassa simulasi. */
  const TAU = Math.PI * 2;
  const NODES = [0.10, 0.19, 0.28, 0.37, 0.46, 0.55, 0.64, 0.72, 0.80, 0.87, 0.93];
  const FLOWER_NODES = [0.30, 0.38, 0.44, 0.50, 0.56, 0.62];
  const POD_NODES = [0.34, 0.43, 0.52, 0.62, 0.72, 0.82];
  const LEAF_PAL = [["#2A7C4E", "#44A567", "#7CCB94"], ["#2F8754", "#4DAD6E", "#8AD4A0"], ["#38975F", "#5EBD7F", "#A1E0B2"]];

  function leaflet(x, y, ang, len, wid, pal, sen) {
    const c1 = mix(pal[0], "#A8942F", sen * .55), c2 = mix(pal[1], "#C9B447", sen * .5), c3 = mix(pal[2], "#E2D174", sen * .45);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const grd = ctx.createLinearGradient(0, 0, len, 0);
    grd.addColorStop(0, c1); grd.addColorStop(.52, c2); grd.addColorStop(1, c3);
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * .16, -wid * .95, len * .58, -wid * 1.04, len, -wid * .05);
    ctx.bezierCurveTo(len * .68, wid * .9, len * .2, wid * .8, 0, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(11,31,23,.20)"; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * .16, -wid * .95, len * .58, -wid * 1.04, len, -wid * .05); ctx.stroke();
    // tulang daun utama & cabang
    ctx.strokeStyle = "rgba(230,250,236,.55)"; ctx.lineWidth = Math.max(.6, len * .026);
    ctx.beginPath(); ctx.moveTo(len * .05, 0); ctx.quadraticCurveTo(len * .5, -wid * .1, len * .94, -wid * .05); ctx.stroke();
    ctx.strokeStyle = "rgba(230,250,236,.26)"; ctx.lineWidth = Math.max(.5, len * .016);
    for (let k = 1; k <= 3; k++) {
      const vx = len * (.2 + k * .18);
      ctx.beginPath(); ctx.moveTo(vx, -wid * .06);
      ctx.quadraticCurveTo(vx + len * .07, -wid * .34, vx + len * .13, -wid * .66); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(vx, -wid * .04);
      ctx.quadraticCurveTo(vx + len * .08, wid * .26, vx + len * .15, wid * .56); ctx.stroke();
    }
    ctx.restore();
  }

  function flower(x, y, r, ang, alpha) {
    if (alpha <= .02) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(-r * .15, -r * .6, r * .05, 0, -r * .3, r * 1.4);
    g.addColorStop(0, "#FFFFFF"); g.addColorStop(.7, "#FFF7DB"); g.addColorStop(1, "#F1DDA6");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -r * .5, r * .66, r * .7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#FBE6A0";
    ctx.beginPath(); ctx.ellipse(-r * .5, r * .02, r * .42, r * .36, -.55, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * .5, r * .02, r * .42, r * .36, .55, 0, TAU); ctx.fill();
    ctx.fillStyle = "#F3C13C";
    ctx.beginPath(); ctx.ellipse(0, r * .22, r * .23, r * .35, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#3E8C58";
    ctx.beginPath(); ctx.ellipse(0, r * .56, r * .33, r * .22, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function pod(x, y, len, wid, ang, ripe) {
    const s = len / 48;   // skala panjang (px, sudah termasuk S)
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    // tangkai buah
    ctx.strokeStyle = "#3C8A57"; ctx.lineCap = "round"; ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 6 * s); ctx.stroke();
    ctx.translate(0, 6 * s);
    // kelopak (calyx) di pangkal polong
    ctx.fillStyle = "#3B8A55";
    ctx.beginPath(); ctx.moveTo(-wid * .46, 0);
    ctx.quadraticCurveTo(-wid * .5, 3.2 * s, 0, 4.6 * s);
    ctx.quadraticCurveTo(wid * .5, 3.2 * s, wid * .46, 0); ctx.closePath(); ctx.fill();
    const cEdge = mix("#2C7B4A", "#A1942C", ripe), cMid = mix("#74CB8A", "#E2C74B", ripe), cHi = mix("#CFF4CE", "#FAF0A2", ripe);
    const grd = ctx.createLinearGradient(-wid * .5, 0, wid * .5, 0);
    grd.addColorStop(0, cEdge); grd.addColorStop(.32, cMid); grd.addColorStop(.56, cHi); grd.addColorStop(.8, cMid); grd.addColorStop(1, cEdge);
    ctx.fillStyle = grd;
    const bend = len * .06;
    ctx.beginPath(); ctx.moveTo(-wid * .3, 0);
    ctx.bezierCurveTo(-wid * .98, len * .16, -wid * .64, len * .68, bend, len);
    ctx.bezierCurveTo(wid * .4 + bend, len * .68, wid * .84, len * .16, wid * .3, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(10,42,22,.38)"; ctx.lineWidth = .8; ctx.stroke();
    // biji di dalam polong (tonjolan halus)
    ctx.fillStyle = "rgba(10,52,26,.13)";
    for (let k = 1; k <= 4; k++) {
      const fy = len * (.1 + k * .17);
      ctx.beginPath(); ctx.ellipse(bend * (k / 5) - wid * .06, fy, wid * .3, Math.max(1, len * .038), 0, 0, TAU); ctx.fill();
    }
    // garis sorot & tepi
    ctx.strokeStyle = "rgba(255,255,255,.24)"; ctx.lineWidth = Math.max(.7, wid * .12); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-wid * .22, len * .09); ctx.quadraticCurveTo(-wid * .34, len * .42, -wid * .06, len * .82); ctx.stroke();
    ctx.restore();
  }

  function stake(S) {
    // tiang lanjaran bambu di belakang tanaman
    const bx = W * .5 + 13 * S, tx = W * .5 + 25 * S, topY = groundY - H * .42 - 15 * S;
    const grd = ctx.createLinearGradient(bx - 3 * S, 0, bx + 4 * S, 0);
    grd.addColorStop(0, "#6E5730"); grd.addColorStop(.42, "#CDB377"); grd.addColorStop(1, "#816738");
    ctx.strokeStyle = grd; ctx.lineCap = "round"; ctx.lineWidth = Math.max(2.6, 4.4 * S);
    ctx.beginPath(); ctx.moveTo(bx, groundY + 2); ctx.lineTo(tx, topY); ctx.stroke();
    // ruas bambu
    ctx.strokeStyle = "rgba(74,56,27,.6)"; ctx.lineWidth = Math.max(1, 1.3 * S);
    for (let i = 1; i <= 6; i++) {
      const f = i / 7.2, nx = lerp(bx, tx, f), ny = lerp(groundY + 2, topY, f);
      ctx.beginPath(); ctx.moveTo(nx - 2.4 * S, ny + 1.2 * S); ctx.lineTo(nx + 2.6 * S, ny - .8 * S); ctx.stroke();
    }
    // potongan miring pucuk bambu
    ctx.fillStyle = "#E0CA96";
    ctx.beginPath(); ctx.ellipse(tx + .6 * S, topY - .3 * S, 2.6 * S, 1.5 * S, -.5, 0, TAU); ctx.fill();
  }

  function plant(c, t) {
    const y0 = groundY, x = W * .5, S = H / 440;
    const grow = clamp(c.batang / maxBatang, 0, 1);
    const df = clamp(c.daun / maxDaun, 0, 1);
    const pf = clamp(c.polong / maxPolong, 0, 1);
    const HMAX = H * .42;
    const hgt = lerp(3 * S, HMAX, grow);

    // bayangan di pangkal tanaman
    ctx.fillStyle = "rgba(12,30,16,.22)";
    ctx.beginPath(); ctx.ellipse(x + 4 * S, y0 + 3 * S, 26 * S, 4.5 * S, 0, 0, TAU); ctx.fill();
    stake(S);

    if (hgt < 5) { // baru tanam: benih kidney di permukaan tanah
      ctx.save(); ctx.translate(x, y0 - 2 * S); ctx.rotate(-.35);
      ctx.fillStyle = "#C9A36C"; ctx.beginPath(); ctx.ellipse(0, 0, 6 * S, 4.2 * S, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#8A5A34"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1.5 * S, -1 * S); ctx.lineTo(2.5 * S, .8 * S); ctx.stroke();
      ctx.restore();
      return;
    }

    // titik batang pada fraksi ketinggian f (0..1): melilit tiang lanjaran
    const stakeX = f => lerp(x + 13 * S, x + 25 * S, f);
    const stemAt = f => {
      const ramp = Math.min(1, f * 5 + .12);
      return {
        x: lerp(x, stakeX(f) - 3 * S, Math.min(1, f * 3)) + Math.sin(f * 17.8 - .2) * 6.8 * S * ramp,
        y: y0 - f * HMAX
      };
    };

    const dur = Math.max(4, maxHst - phaseStart[4]);
    const ripe = c.fase >= 5 ? clamp((hst - phaseStart[4]) / dur, 0, 1) : 0;
    const sen = ripe * .65;
    const bloom = c.fase === 3 ? 1 : (c.fase === 4 ? clamp(1 - (hst - phaseStart[3]) / 7, 0, 1) * .7 : 0);
    const swayBase = t * 1.3;

    // kotiledon (daun lembaga) saat baru berkecambah, layu setelah vegetatif
    const cot = clamp(1 - (grow - .105) / .095, 0, 1);
    if (cot > .02) {
      const cy = y0 - Math.min(8 * S, hgt * .5), cs = 6.5 * S * (.55 + .45 * cot);
      for (const dir of [-1, 1]) {
        const cg = ctx.createLinearGradient(0, cy - cs, 0, cy + cs);
        cg.addColorStop(0, mix("#C2D69B", "#B3985F", 1 - cot)); cg.addColorStop(1, mix("#9BBE78", "#8D6F3F", 1 - cot));
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.ellipse(x + dir * 5 * S * cot, cy - 1.5 * S, cs * 1.15, cs * .7, dir * .55, 0, TAU); ctx.fill();
        ctx.strokeStyle = "rgba(40,60,30,.25)"; ctx.lineWidth = .7;
        ctx.beginPath(); ctx.moveTo(x, cy - 1.5 * S); ctx.lineTo(x + dir * 9 * S * cot, cy - 4 * S); ctx.stroke();
      }
    }

    // batang utama melilit tiang (≈2,8 putaran)
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const seg = 30;
    let prev = { x, y: y0 };
    for (let i = 1; i <= seg; i++) {
      const f = grow * i / seg, p = stemAt(f);
      ctx.strokeStyle = mix("#276B42", "#3E8F5B", f * .5);
      ctx.lineWidth = lerp(3.6, 1.3, f) * S;
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      prev = p;
    }
    prev = stemAt(0);
    ctx.strokeStyle = "rgba(190,240,200,.28)"; ctx.lineWidth = .8 * S;
    for (let i = 1; i <= seg; i++) {
      const f = grow * i / seg, p = stemAt(f);
      ctx.beginPath(); ctx.moveTo(prev.x - .8 * S, prev.y); ctx.lineTo(p.x - .8 * S, p.y); ctx.stroke();
      prev = p;
    }

    // daun: trifoliat berselang-seling; node pertama sepasang daun tunggal berhadapan
    function drawLeaf(i, f, side, sz) {
      const p = stemAt(f);
      const sw = Math.sin(swayBase + i * 1.05 + side) * .05;
      const baseAng = (side > 0 ? -0.62 : Math.PI + 0.62) + sw;
      const pet = (11 + 6 * sz) * S;
      const jx = p.x + Math.cos(baseAng) * pet, jy = p.y + Math.sin(baseAng) * pet;
      ctx.strokeStyle = "#3C8A57"; ctx.lineCap = "round"; ctx.lineWidth = Math.max(1, 1.5 * S * (.7 + .3 * sz));
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo((p.x + jx) / 2, (p.y + jy) / 2 + 2 * S, jx, jy); ctx.stroke();
      const len = 27 * S * sz, wid = len * .46;
      if (i === 0) {
        leaflet(jx, jy, baseAng, len * 1.05, wid, LEAF_PAL[1], sen);
      } else {
        leaflet(jx, jy, baseAng - .6, len * .86, wid * .9, LEAF_PAL[(i + 1) % 3], sen);
        leaflet(jx, jy, baseAng + .6, len * .86, wid * .9, LEAF_PAL[(i + 2) % 3], sen);
        leaflet(jx, jy, baseAng, len, wid, LEAF_PAL[i % 3], sen);
      }
    }
    NODES.forEach((f, i) => {
      if (grow <= f + .004) return;
      const born = clamp((grow - f) / .05, 0, 1);
      const sz = clamp((df - f * .28) * 2.4 + .10, .16, 1) * born;
      if (sz <= .05) return;
      if (i === 0) { drawLeaf(0, f, 1, sz); drawLeaf(0, f, -1, sz); }
      else drawLeaf(i, f, i % 2 ? 1 : -1, sz);
    });

    // bunga kupu-kupu (fase pembungaan, memudar saat polong terbentuk)
    if (bloom > .02) {
      FLOWER_NODES.forEach((f, k) => {
        if (grow <= f + .015) return;
        const p = stemAt(f), side = k % 2 ? 1 : -1;
        const out = side * (8 + 4 * Math.sin(k * 2)) * S, ax = p.x + out, ay = p.y - (11 + 3 * (k % 3)) * S;
        ctx.strokeStyle = "#3F8F5B"; ctx.lineWidth = Math.max(1, 1.2 * S); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + out * .5, p.y - 9 * S, ax, ay); ctx.stroke();
        const r = 6 * S, sw = Math.sin(swayBase * .8 + k) * .12;
        flower(ax, ay, r, side * .35 + sw, bloom);
        flower(ax - side * 5 * S, ay + 5 * S, r * .86, side * -.25 + sw, bloom);
        flower(ax + side * 2.5 * S, ay + 9 * S, r * .78, side * .5 + sw, bloom);
      });
    }

    // polong panjang menggantung (fase pengisian polong → pemasakan)
    if (c.fase >= 4) {
      POD_NODES.forEach((f, k) => {
        if (grow <= f + .02) return;
        const pg = clamp((pf - (.03 + k * .06)) / .56, 0, 1);
        if (pg <= .04) return;
        const p = stemAt(f), side = k % 2 ? 1 : -1;
        const varLen = .84 + .16 * ((k * 37) % 5) / 4;
        const len = (7 + 39 * pg) * S * varLen, wid = (2.4 + 3.4 * pg) * S;
        const ang = side * (.40 + .05 * (k % 3)) + Math.sin(swayBase * 1.2 + k * 1.4) * .05;
        pod(p.x + side * 7 * S, p.y - 2 * S, len, wid, ang, ripe);
      });
    }

    // pucuk muda di ujung sulur
    const tip = stemAt(grow), tsz = clamp(df * 1.4 + .25, .35, 1) * S, tsw = Math.sin(swayBase + 2.2) * .08;
    leaflet(tip.x, tip.y, -Math.PI / 2 - .55 + tsw, 13 * S * tsz, 5.8 * S * tsz, LEAF_PAL[1], sen * .6);
    leaflet(tip.x, tip.y, -Math.PI / 2 + .55 + tsw, 13 * S * tsz, 5.8 * S * tsz, LEAF_PAL[2], sen * .6);
    leaflet(tip.x, tip.y, -Math.PI / 2 + tsw, 11 * S * tsz, 5 * S * tsz, LEAF_PAL[0], sen * .6);
  }
  function gauge(c) {
    const y0 = groundY + 8, gy1 = H - 30, gx = Math.max(W - 84, 200), gw = 10;
    ctx.fillStyle = "rgba(11,31,23,.5)"; ctx.fillRect(gx - 2, y0 - 2, gw + 4, (gy1 - y0) + 4);
    ctx.fillStyle = "rgba(148,163,184,.45)"; ctx.fillRect(gx, y0, gw, gy1 - y0);
    const kCat = clamp(c.kat / KL, 0, 1), yKat = gy1 - kCat * (gy1 - y0);
    ctx.fillStyle = "#38BDF8"; ctx.fillRect(gx, yKat, gw, gy1 - yKat);
    const yTLP = gy1 - (TLP / KL) * (gy1 - y0);
    ctx.strokeStyle = "#F87171"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(gx - 6, yTLP); ctx.lineTo(gx + gw + 6, yTLP); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#7DD3FC"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(gx - 6, y0); ctx.lineTo(gx + gw + 6, y0); ctx.stroke();
    ctx.font = "bold 10px 'Plus Jakarta Sans',sans-serif";
    ctx.fillStyle = "#E2E8F0"; ctx.fillText("KL 0.38", gx + gw + 8, y0 + 4);
    ctx.fillStyle = "#FCA5A5"; ctx.fillText("TLP 0.15", gx + gw + 8, yTLP + 4);
    ctx.fillStyle = "#BAE6FD"; ctx.fillText("KAT " + c.kat.toFixed(2), gx + gw + 8, Math.min(yKat + 4, gy1 - 2));
  }
  function draw(c, t) {
    ctx.clearRect(0, 0, W, H);
    sky(c); sun(c, t); clouds(c, t);
    if (c.ch < .5 && c.suhu > 26) shimmer(c, t);
    soil(c, t); roots(c, t); plant(c, t); rain(c); gauge(c);
    ctx.strokeStyle = "rgba(11,31,23,.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(W, groundY); ctx.stroke();
  }
  function drawEmpty() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0B1F17"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#94A3B8"; ctx.font = "13px 'Plus Jakarta Sans',sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Belum ada hasil simulasi — jalankan simulasi dulu di panel kiri.", W / 2, H / 2);
    ctx.textAlign = "start";
  }
  function updateReadout(c) {
    if (c.hstInt === lastInt) return;
    lastInt = c.hstInt;
    $("gHst").textContent = `HST ${c.hstInt} / ${maxHst} · ${c.tgl}`;
    $("gBaca").innerHTML = [
      ["Suhu", c.suhu.toFixed(1) + " °C"],
      ["Curah hujan", c.ch.toFixed(1) + " mm"],
      ["KAT", c.kat.toFixed(2) + " m³/m³"],
      ["WDF", c.wdf.toFixed(2)],
      ["Fase", c.fase + " · " + FASE_NAMA[c.fase - 1]]
    ].map(([k, v]) => `<span class="gbaca">${k} <b>${v}</b></span>`).join("");
    $("gScrub").value = hst;
    $("gFase").querySelectorAll(".gfase").forEach(b => b.classList.toggle("aktif", +b.dataset.f === c.fase));
  }
  function frame(now) {
    if (!running) return;
    if (!last) last = now;
    const dt = Math.min(120, now - last); last = now;
    const vis = !$("tabTumbuh").classList.contains("hidden");
    if (vis && cv.clientWidth && cv.clientHeight) {
      if (cv.clientWidth !== W || cv.clientHeight !== H) resize();
      if (rows.length) {
        if (playing && !reduce) { hst += dt / 1000 * speed * HST_PER_SEC; if (hst > maxHst) hst = 1; }
        const c = cur();
        draw(c, now / 1000);
        updateReadout(c);
      } else drawEmpty();
    }
    raf = requestAnimationFrame(frame);
  }

  $("gPlay").onclick = () => { playing = !playing; $("gPlay").textContent = playing ? "⏸ Jeda" : "▶ Putar"; };
  $("gRestart").onclick = () => { seek(1); playing = true; $("gPlay").textContent = "⏸ Jeda"; };
  document.querySelectorAll(".gspd").forEach(b => b.onclick = () => {
    speed = +b.dataset.s;
    document.querySelectorAll(".gspd").forEach(x => x.classList.toggle("on", x === b));
  });
  $("gScrub").oninput = () => seek(+$("gScrub").value);

  if (reduce) playing = false;
  const ok = load();
  if (cv.clientWidth && cv.clientHeight) {
    resize();
    if (ok) { const c = cur(); draw(c, performance.now() / 1000); updateReadout(c); }
    else drawEmpty();
  }
  last = 0; running = true; raf = requestAnimationFrame(frame);

  window.Growth = {
    refresh() {
      if (load()) {
        if (cv.clientWidth && cv.clientHeight) { resize(); const c = cur(); draw(c, performance.now() / 1000); updateReadout(c); }
      }
    },
    play() { playing = true; $("gPlay").textContent = "⏸ Jeda"; },
    pause() { playing = false; $("gPlay").textContent = "▶ Putar"; }
  };
})();
