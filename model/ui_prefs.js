/* ============================================================================
 * UI_PREFS.JS — tema terang/gelap + bahasa Indonesia/Inggris
 * Dimuat paling akhir agar semua modul simulasi sudah siap.
 * ========================================================================== */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LS_THEME = "buncis_theme";
  const LS_LANG = "buncis_lang";

  /* ==========================================================================
     1. TEMA
     ========================================================================== */
  const Theme = { current: "light" };

  function systemTheme() {
    try { return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; }
    catch (e) { return "light"; }
  }

  function storedTheme() {
    try {
      const t = localStorage.getItem(LS_THEME);
      if (t === "dark" || t === "light") return t;
    } catch (e) { }
    return systemTheme();
  }

  function applyTheme(mode, persist) {
    Theme.current = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", Theme.current);
    if (persist) {
      try { localStorage.setItem(LS_THEME, Theme.current); } catch (e) { }
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", Theme.current === "dark" ? "#06110c" : "#0f3d2e");

    const btn = $("#btnTheme");
    if (btn) {
      btn.setAttribute("aria-pressed", Theme.current === "dark" ? "true" : "false");
      const idTitle = Theme.current === "dark" ? "Aktifkan tema terang" : "Aktifkan tema gelap";
      btn.title = Lang === "en" ? tx(idTitle) : idTitle;
      btn.setAttribute("aria-label", btn.title);
    }
    themeCharts();
  }

  function chartColors() {
    if (Theme.current === "dark") {
      return {
        text: "#9ab6a8", grid: "rgba(124,231,180,.08)", border: "rgba(124,231,180,.08)",
        legend: "#9ab6a8", tooltipBg: "rgba(4,16,11,.96)", tooltipTitle: "#d8ffe9", tooltipBody: "#dcefe4"
      };
    }
    return {
      text: "#71867b", grid: "rgba(15,61,46,.06)", border: "rgba(15,61,46,.07)",
      legend: "#5d7268", tooltipBg: "rgba(10,32,24,.94)", tooltipTitle: "#d8ffe9", tooltipBody: "#e8f7ef"
    };
  }

  function setOrig(obj, key, darkVal, lightVal) {
    if (!obj) return;
    const storeKey = "__id_" + key;
    if (obj[storeKey] === undefined) obj[storeKey] = obj[key];
    obj[key] = Theme.current === "dark" ? darkVal : (obj[storeKey] === undefined ? lightVal : obj[storeKey]);
  }

  function styleChart(c) {
    if (!c || !c.options) return;
    const col = chartColors();
    c.options.color = col.text;
    const scales = c.options.scales || {};
    Object.keys(scales).forEach(k => {
      const sc = scales[k];
      if (!sc) return;
      if (sc.grid) setOrig(sc.grid, "color", col.grid, "rgba(15,61,46,.06)");
      if (sc.ticks) setOrig(sc.ticks, "color", col.text, "#8da196");
      if (sc.title) setOrig(sc.title, "color", col.text, "#8da196");
      if (sc.border && typeof sc.border === "object") setOrig(sc.border, "color", "rgba(124,231,180,.12)", "rgba(15,61,46,.08)");
    });
    const lg = c.options.plugins && c.options.plugins.legend;
    if (lg && lg.labels) setOrig(lg.labels, "color", col.legend, "#5d7268");
    const tt = c.options.plugins && c.options.plugins.tooltip;
    if (tt) {
      setOrig(tt, "backgroundColor", col.tooltipBg, "rgba(10,32,24,.94)");
      setOrig(tt, "titleColor", col.tooltipTitle, "#d8ffe9");
      setOrig(tt, "bodyColor", col.tooltipBody, "#e8f7ef");
    }
    try { c.update("none"); } catch (e) { }
  }

  function themeCharts() {
    if (!window.Chart) return;
    const col = chartColors();
    Chart.defaults.color = col.text;
    Chart.defaults.borderColor = col.border;
    if (Chart.defaults.plugins && Chart.defaults.plugins.legend && Chart.defaults.plugins.legend.labels) {
      Chart.defaults.plugins.legend.labels.color = col.legend;
    }
    if (typeof CHARTS !== "undefined" && CHARTS) {
      Object.values(CHARTS).forEach(styleChart);
    }
  }

  function initTheme() {
    const initial = document.documentElement.getAttribute("data-theme") || storedTheme();
    applyTheme(initial, false);
    const btn = $("#btnTheme");
    if (btn) btn.addEventListener("click", () => applyTheme(Theme.current === "dark" ? "light" : "dark", true));
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
        let saved = null;
        try { saved = localStorage.getItem(LS_THEME); } catch (err) { }
        if (!saved) applyTheme(e.matches ? "dark" : "light", false);
      });
    } catch (e) { }
  }

  /* ==========================================================================
     2. BAHASA
     ========================================================================== */
  const EN = {
    /* ---- intro ---- */
    "TU 0 / 972 °C·hari": "TU 0 / 972 °C·day",
    "PBL MSP 2026 · Model Simulasi Pertanian · Kab. Magelang": "PBL MSP 2026 · Agricultural Simulation Model · Magelang Regency",
    "Menanam Buncis di Bawah": "Growing Beans Under",
    "Langit yang Berubah": "a Changing Sky",
    "Satu benih, lima fase pertumbuhan, lima proyeksi iklim. Saksikan siklusnya, lalu kendalikan sendiri iklimnya.": "One seed, five growth phases, five climate projections. Watch the cycle unfold, then take control of the climate yourself.",
    "Σ 972 °C·hari": "Σ 972 °C·day",
    "5 fase fenologi": "5 phenological phases",
    "5 proyeksi monsunal": "5 monsoon projections",
    "Fase 1 · Perkecambahan": "Phase 1 · Germination",
    "Masuk ke Dashboard Simulasi →": "Enter the Simulation Dashboard →",
    "Animasi prosedural: benih → vegetatif → bunga → polong → panen · gerakkan kursor untuk paralaks": "Procedural animation: seed → vegetative → flower → pod → harvest · move the cursor for parallax",
    "lewati intro ›": "skip intro ›",

    /* ---- header & nav ---- */
    "Buncis": "Beans",
    "Simulator Iklim": "Climate Simulator",
    "Port presisi": "Precision port of",
    "· Magelang 450 mdpl · forecast Open-Meteo": "· Magelang 450 m asl · Open-Meteo forecast",
    "Showcase · PBL MSP 2026": "Showcase · PBL MSP 2026",
    "Tur Booth": "Booth Tour",
    "Layar Penuh": "Fullscreen",
    "Intro": "Intro",
    "Dashboard & Grafik": "Dashboard & Charts",
    "Animasi Tanam": "Planting Animation",
    "Sensitivitas per HST": "Sensitivity by DAP",
    "Lab Skenario": "Scenario Lab",
    "Kalibrasi & Validasi": "Calibration & Validation",
    "Kelayakan Tanam": "Planting Suitability",
    "Penyelamatan Panen": "Harvest Rescue",
    "Tabel & Ekspor": "Tables & Export",
    "Rumus & Asumsi": "Formulas & Assumptions",

    /* ---- sidebar ---- */
    "Panel Simulasi": "Simulation Panel",
    "Sumber Data Cuaca": "Weather Data Source",
    "Dataset bawaan atau unggahan Anda": "Built-in dataset or your own upload",
    "107 hari cuaca terkalibrasi": "107 days of calibrated weather",
    "Unggah data sendiri": "Upload your own data",
    "Pilih file cuaca": "Choose weather file",
    "Klik untuk menjelajah": "Click to browse",
    "Waktu & Skenario": "Time & Scenario",
    "Tentukan musim dan tekanan iklim": "Set the season and climate stress",
    "Tanggal tanam": "Planting date",
    "Skenario cepat": "Quick scenarios",
    "Jalankan Simulasi": "Run Simulation",
    "Parameter Model": "Model Parameters",
    "Kalibrasi lanjutan & validasi": "Advanced calibration & validation",
    "Reset ke kalibrasi Magelang": "Reset to Magelang calibration",
    "Kustom lengkap · Lab Skenario": "Full custom · Scenario Lab",

    /* ---- welcome ---- */
    "Selamat datang di booth kami": "Welcome to our booth",
    "Ubah iklimnya.": "Change the climate.",
    "Lihat panennya berubah.": "Watch the harvest respond.",
    "Simulator proses-based ini menghitung pertumbuhan buncis hari demi hari dari cuaca asli Magelang. Pilih skenario, geser parameter, lalu lihat panen dan kebutuhan air berubah secara langsung.": "This process-based simulator computes bean growth day by day from real Magelang weather. Pick a scenario, adjust parameters, and watch yield and water demand respond instantly.",
    "Ikuti Tur Booth": "Take the Booth Tour",
    "Skenario ekstrem 2080s": "2080s extreme scenario",
    "Ringkasan langsung": "Live summary",
    "M0 · Historis": "M0 · Historical",
    "Perkiraan panen": "Estimated harvest",
    "53 HST": "53 DAP",
    "Produktivitas": "Productivity",
    "Selisih vs rata-rata BPS 7 t/ha": "Gap vs BPS average of 7 t/ha",
    "Angka mengikuti skenario aktif dan akan berubah saat Anda bereksperimen.": "Values follow the active scenario and update as you experiment.",

    /* ---- dashboard ---- */
    "Ringkasan musim": "Season summary",
    "Kinerja skenario aktif": "Active scenario performance",
    "Dinamika harian": "Daily dynamics",
    "Empat organ, luas daun, neraca air, dan evapotranspirasi sepanjang musim.": "Four organs, leaf area, water balance, and evapotranspiration across the season.",
    "Biomassa 4 organ": "Biomass of 4 organs",
    "g BK/m²": "g DM/m²",
    "Indeks luas daun (LAI)": "Leaf area index (LAI)",
    "Kadar air tanah": "Soil water content",
    "m³/m³ · garis KL & TLP": "m³/m³ · FC & PWP lines",
    "Evapotranspirasi": "Evapotranspiration",
    "Curah hujan harian": "Daily rainfall",
    "Curah hujan mingguan": "Weekly rainfall",
    "mm/hari": "mm/day",
    "Produktivitas kumulatif": "Cumulative productivity",
    "Lintasan panen polong segar, polong kering, dan biomassa total per HST.": "Fresh pod, dry pod, and total biomass trajectories by DAP.",
    "Polong segar vs polong kering": "Fresh vs dry pods",
    "Lintasan biomassa tiap organ & total": "Biomass trajectory by organ & total",

    /* ---- growth ---- */
    "Timelapse benih → buncis": "Timelapse: seed → bean",
    "Lingkungan hujan, panas, dan kelembapan tanah mengikuti skenario aktif serta tanggal tanam.": "Rain, heat, and soil moisture follow the active scenario and planting date.",
    "Jeda": "Pause",
    "Ulang": "Restart",
    "HST 1": "DAP 1",

    /* ---- sensitivity ---- */
    "Respons harian per horizon proyeksi": "Daily response by projection horizon",
    "Kurva respons harian produksi polong segar dan LAI kanopi terhadap lima horizon change-factor monsunal (M0–M4).": "Daily response curves of fresh pod production and canopy LAI across five monsoon change-factor horizons (M0–M4).",
    "5 skenario monsunal": "5 monsoon scenarios",
    "Lintasan polong segar": "Fresh pod trajectory",
    "Lintasan LAI kanopi": "Canopy LAI trajectory",
    "Perbandingan akhir 5 proyeksi": "Final comparison of 5 projections",
    "Produksi polong segar tiap horizon proyeksi; garis putus-putus adalah acuan BPS 7,00 ton/ha.": "Fresh pod production at each projection horizon; the dashed line is the BPS reference of 7.00 t/ha.",

    /* ---- lab ---- */
    "Proyeksi iklim · G × E × M": "Climate projection · G × E × M",
    "Laboratorium skenario": "Scenario laboratory",
    "M0 · Base": "M0 · Baseline",
    "Panel kendali skenario": "Scenario control panel",
    "Geser iklim, musim tanam, dan air — angka serta grafik langsung ikut berubah.": "Adjust climate, growing season, and water — numbers and charts update instantly.",
    "Reset": "Reset",
    "Acak": "Randomize",
    "Ekspor CSV": "Export CSV",
    "Tangga proyeksi monsunal": "Monsoon projection ladder",
    "Lima horizon M0–M4: suhu naik asimetris, hujan berubah, CO₂ meningkat.": "Five M0–M4 horizons: asymmetric warming, shifting rainfall, rising CO₂.",
    "Hasil & umur panen per horizon": "Yield & harvest age by horizon",
    "Skenario aktif vs baseline M0": "Active scenario vs M0 baseline",
    "Faktorial CO₂ × suhu (16 sel)": "CO₂ × temperature factorial (16 cells)",
    "Hasil polong (ton/ha) pada tiap kombinasi CO₂ dan suhu. Klik sel untuk memuatnya.": "Pod yield (t/ha) for each CO₂ and temperature combination. Click a cell to load it.",
    "klik sel → muat": "click a cell → load",
    "Manajemen G × E × M": "G × E × M management",
    "Tiga tanggal tanam × tiga protokol air. Hijau = sel terbaik.": "Three planting dates × three water protocols. Green = best cell.",
    "% vs acuan": "% vs reference",

    /* ---- calibration ---- */
    "Uji model · data BPS Magelang": "Model test · BPS Magelang data",
    "Kalibrasi & validasi": "Calibration & validation",
    "6 tahun kalibrasi · 3 tahun validasi": "6 calibration years · 3 validation years",
    "Kalibrasi · 6 tahun": "Calibration · 6 years",
    "Model belajar dari 6 tahun kalibrasi": "The model learns from 6 calibration years",
    "Model mencocokkan satu parameter (RUE) dengan hasil BPS 2011, 2015, 2016, 2017, 2019, dan 2021. Tujuannya menekan RMSE, bukan mengejar R². Tahun 2020 (pandemi) dan 2023 (anomali data) dipisah karena tidak mewakili musim normal.": "The model fits a single parameter (RUE) to BPS yields for 2011, 2015, 2016, 2017, 2019, and 2021. The goal is to minimise RMSE, not to chase R². 2020 (pandemic) and 2023 (data anomaly) are set aside because they do not represent normal seasons.",
    "Validasi · 3 tahun out-of-sample": "Validation · 3 out-of-sample years",
    "Diuji pada tahun yang belum dilihat model": "Tested on years the model has never seen",
    "Model diuji pada 2014, 2018, dan 2022 — tahun yang tidak dipakai menyesuaikan RUE. Cuaca tahun uji sudah teramati, jadi ini": "The model is tested on 2014, 2018, and 2022 — years not used to fit RUE. Test-year weather is already observed, so this is a",
    "parameter, bukan ramalan.": "parameter, not a forecast.",
    "Akurasi kalibrasi": "Calibration accuracy",
    "Makin kecil RMSE, MAE, dan galat, makin dekat model ke data BPS. Nilai d dan R² mendekati 1 berarti cocok.": "Smaller RMSE, MAE, and error mean the model is closer to BPS data. Values of d and R² near 1 indicate a good fit.",
    "pakai parameter panel": "use panel parameters",
    "Hitung ulang": "Recalculate",
    "Terkaian vs teramati": "Predicted vs observed",
    "Titik di garis 1:1 berarti terkaan sempurna dibanding produktivitas BPS.": "Points on the 1:1 line mean a perfect guess against BPS productivity.",
    "kalibrasi ● · validasi ▲ · outlier ✕": "calibration ● · validation ▲ · outliers ✕",
    "Galat per tahun": "Error by year",
    "Hijau < 20% (rendah), kuning 20–30% (sedang), merah > 30% (tinggi).": "Green < 20% (low), yellow 20–30% (moderate), red > 30% (high).",
    "Tabel data per tahun": "Data table by year",
    "BPS · simulasi · residu · galat": "BPS · simulation · residual · error",
    "Angka mentah kalibrasi & validasi": "Raw calibration & validation numbers",
    "Baris validasi ditandai hijau; outlier 2020 & 2023 ditandai merah.": "Validation rows are highlighted green; 2020 & 2023 outliers red.",
    "sumber: BPS Kab. Magelang": "source: BPS Magelang Regency",
    "Metode & sumber data": "Methods & data sources",
    "untuk yang ingin menelusuri": "for those who want to dig deeper",
    "Bagaimana angkanya diperoleh": "How the numbers were obtained",
    "Parameter, pembagian tahun, dan sumber data.": "Parameters, year split, and data sources.",

    /* ---- planting suitability ---- */
    "Kelayakan tanam live": "Live planting suitability",
    "Unduh forecast musiman 7 bulan (Open-Meteo Seasonal Forecast API, ECMWF SEAS5) untuk lokasi mana pun, lalu lihat skor tanam 7 hari pertama dan proyeksi panen.": "Download a 7-month seasonal forecast (Open-Meteo Seasonal Forecast API, ECMWF SEAS5) for any location, then see the first-7-day planting score and harvest projection.",
    "Open-Meteo · tanpa API key": "Open-Meteo · no API key",
    "Lokasi lahan buncis Anda": "Your bean field location",
    "Cari": "Search",
    "Lintang": "Latitude",
    "Bujur": "Longitude",
    "Luas lahan (ha)": "Field area (ha)",
    "Produktivitas 2024 (t/ha)": "2024 productivity (t/ha)",
    "Unduh Forecast": "Download Forecast",
    "Sumber: Open-Meteo Seasonal Forecast API (seasonal-api.open-meteo.com) · ECMWF SEAS5 ensemble mean · tanpa API key · data diunduh langsung ke browser Anda.": "Source: Open-Meteo Seasonal Forecast API (seasonal-api.open-meteo.com) · ECMWF SEAS5 ensemble mean · no API key · data is downloaded directly to your browser.",
    "Cuaca hari ini": "Today's weather",
    "SKOR /100": "SCORE /100",
    "Kelayakan tanam minggu ini": "Planting suitability this week",
    "Catatan agronomis": "Agronomic notes",
    "Prakiraan 7 hari": "7-day forecast",
    "Proyeksi panen bila tanam hari ini": "Harvest projection if planted today",
    "Seluruhnya forecast musiman SEAS5 (215 hari ≈ 7 bulan) — tanpa klimatologi lanjutan": "Entirely SEAS5 seasonal forecast (215 days ≈ 7 months) — no climatology continuation",
    "ASUMSI": "ASSUMPTION",
    "Estimasi produksi = hasil polong segar model (ton/ha) × luas lahan Anda. Pembanding: produktivitas Anda tahun 2024 × luas yang sama. Proyeksi menjalankan model atas seluruh data forecast musiman Open-Meteo (ECMWF SEAS5 ensemble mean, 215 hari ≈ 7 bulan) sampai tanaman matang (972 °C·hari) — tanpa data klimatologi lanjutan. Forecast musiman belum dikoreksi bias [ASUMSI].": "Estimated production = model fresh pod yield (t/ha) × your field area. Benchmark: your 2024 productivity × the same area. The projection runs the model on the entire Open-Meteo seasonal forecast (ECMWF SEAS5 ensemble mean, 215 days ≈ 7 months) until maturity (972 °C·day) — no climatology continuation. The seasonal forecast is not bias-corrected [ASSUMPTION].",
    "Menampilkan 7 hari pertama dari forecast musiman 7 bulan (215 hari) Open-Meteo. Seluruh 215 hari forecast dipakai untuk proyeksi panen dan tersedia di tabel & CSV di bawah.": "Showing the first 7 days of the 7-month seasonal forecast (215 days) from Open-Meteo. All 215 forecast days are used for the harvest projection and are available in the table & CSV below.",
    "Tabel forecast & skor harian": "Forecast & daily score table",
    "Forecast musiman harian 215 hari (≈ 7 bulan) — skor kelayakan tiap hari.": "Daily 215-day seasonal forecast (≈ 7 months) — suitability score for each day.",
    "Ringkasan 5 proyeksi monsunal": "Summary of 5 monsoon projections",
    "Bandingkan hasil, kebutuhan air, cekaman panas, dan perubahan produksi antar horizon proyeksi.": "Compare yield, water demand, heat stress, and production change across projection horizons.",
    "Hasil harian": "Daily results",

    /* ---- rescue ---- */
    "Modul adaptasi": "Adaptation module",
    "Mode penyelamatan panen": "Harvest rescue mode",
    "Bandingkan": "Compare",
    "praktik petani saat ini": "current farmer practice",
    "dengan": "with",
    "paket adaptasi pilihan Anda": "your chosen adaptation package",
    ": mulsa jerami, pupuk P mengikuti umur tanaman, dan irigasi di fase kritis berbunga.": ": straw mulch, P fertiliser timed to plant age, and irrigation at the critical flowering stage.",
    "Praktik petani": "Farmer practice",
    "Paket penyuluh SLI": "SLI extension package",
    "Skenario iklim musim ini": "This season's climate scenario",
    "📚 Klimatologi 2024": "📚 2024 climatology",
    "🛰 Forecast musiman live": "🛰 Live seasonal forecast",
    "↻ Perbarui": "↻ Refresh",
    "Normal": "Normal",
    "Kemarau +3 °C · −40%": "Drought +3 °C · −40%",
    "Anomali suhu": "Temperature anomaly",
    "Faktor curah hujan": "Rainfall factor",
    "Jejak keputusan paket Anda": "Your package decision trail",
    "✨ Saran otomatis dari cuaca minggu ini": "✨ Automatic advice from this week's weather",
    "Terapkan saran": "Apply advice",
    "Baseline konvensional: mulsa bekas 1,5 th + P 58 kg kaku 21 HST + tanpa irigasi/PHT": "Conventional baseline: 1.5-year-old mulch + fixed 58 kg P at 21 DAP + no irrigation/IPM",
    ". Semua angka dihitung ulang seketika.": ". All numbers recalculate instantly.",
    "Tiga tuas perawatan": "Three management levers",
    "Nyalakan tuas dan bandingkan hasilnya secara langsung dengan praktik konvensional.": "Turn the levers on and compare results directly with conventional practice.",
    "Mulsa jerami + guludan kontur": "Straw mulch + contour ridges",
    "Limpasan 35% →": "Runoff 35% →",
    ", evaporasi tanah lebih lambat (U 12 → 7,5 mm), suhu mikro −0,4 °C, P tercuci 19,5% → 1,5%": ", slower soil evaporation (U 12 → 7.5 mm), microclimate −0.4 °C, P leaching 19.5% → 1.5%",
    "Pupuk P tepat jam biologis": "P fertiliser at the right biological time",
    "Dosis P₂O₅:": "P₂O₅ dose:",
    "Kaku 21 HST": "Fixed 21 DAP",
    "kalender petani": "farmer calendar",
    "Kaku 14 HST": "Fixed 14 DAP",
    "kalender": "calendar",
    "Sinkron jam biologis": "Biological-time sync",
    "TU = 76 °C·hari": "TU = 76 °C·day",
    "Optimum kuadratik": "Quadratic optimum",
    "97,9 kg/ha": "97.9 kg/ha",
    ". Jadwal sinkron menunggu tanaman masuk fase 2 — bukan tanggal kalender yang kaku saat musim bergeser.": ". The synchronised schedule waits until the plant enters phase 2 — not a rigid calendar date when the season shifts.",
    "Irigasi kritis berbunga": "Critical flowering irrigation",
    "Tetes": "Drip",
    "6,5 mm/hari": "6.5 mm/day",
    "hanya fase 3–4 (bunga–polong) saat air tanah < 45% tersedia": "only in phases 3–4 (flower–pod) when soil water is < 45% available",
    ". Hemat air, tepat sasaran.": ". Water-saving and targeted.",
    "PHT hayati": "Biological IPM",
    "bonus": "bonus",
    "Pengendalian hama terpadu menekan tekanan OPT saat panas & hujan ekstrem": "Integrated pest management reduces pest pressure under heat & extreme rain",
    "Akumulasi polong segar": "Cumulative fresh pods",
    "ton/ha · konvensional vs paket Anda": "t/ha · conventional vs your package",
    "WDF harian & irigasi presisi": "Daily WDF & precision irrigation",
    "garis = WDF · batang = mm": "line = WDF · bars = mm",
    "Ekonomi usahatani": "Farm economics",
    "Pendapatan bersih, risiko, dan proyeksi skala kabupaten.": "Net income, risk, and district-scale projection.",
    "Harga Rp/kg": "Price Rp/kg",
    "Sistem": "System",
    "Monokultur": "Monoculture",
    "Tumpangsari": "Intercropping",
    "Luas": "Area",
    "Biaya & ambang jatuh diskalakan dari usaha tani contoh 782 m²": "Costs & failure threshold are scaled from a 782 m² sample farm",
    ". Risiko = peluang pendapatan bersih < ambang dari 500 simulasi Monte Carlo (galat hasil ±18% konv / ±12% paket; seed 450)": ". Risk = probability that net income < threshold from 500 Monte Carlo runs (yield error ±18% conv / ±12% package; seed 450)",
    "Peringkat kombinasi perawatan": "Management combination ranking",
    "16 kombinasi tuas diurutkan dari pendapatan bersih pada iklim aktif.": "16 lever combinations ranked by net income under the active climate.",
    "Klik": "Click",
    "Terapkan": "Apply",
    "untuk memindahkan kombinasi ke tuas di atas.": "to load the combination into the levers above.",

    /* ---- formula tab ---- */
    "Daftar parameter & rujukan": "Parameter list & references",
    "transparansi model": "model transparency",
    "Setiap nilai default diberi tag sumber: pustaka, konversi, kalibrasi, atau asumsi.": "Each default value is tagged by source: literature, conversion, calibration, or assumption.",
    "Algoritma & rumus inti": "Core algorithms & formulas",
    "Urutan tahap mengikuti mesin simulasi.": "Stage order follows the simulation engine.",
    "Modul kelayakan tanam": "Planting suitability module",
    "forecast · skor harian": "forecast · daily score",
    "Forecast musiman Open-Meteo, skor harian, dan aturan saran otomatis.": "Open-Meteo seasonal forecast, daily score, and automatic advice rules.",
    "Penegasan asumsi model": "Model assumption notes",
    "baca sebelum menafsirkan": "read before interpreting",
    "Batasan yang perlu dibaca sebelum menafsirkan hasil simulasi.": "Limitations to read before interpreting simulation results.",
    "Modul penyelamatan panen": "Harvest rescue module",
    "tuas · ekonomi · Monte Carlo": "levers · economics · Monte Carlo",
    "Tuas adaptasi, ekonomi, dan simulasi risiko Monte Carlo.": "Adaptation levers, economics, and Monte Carlo risk simulation.",
    "adaptasi": "adaptation",

    /* ---- footer & tour ---- */
    "Buncis & Langit yang Berubah": "Beans & the Changing Sky",
    "PBL MSP 2026 · Kelompok 1 · Paralel 1 MSP · Model Simulasi Pertanian · Kabupaten Magelang.": "PBL MSP 2026 · Group 1 · MSP Parallel 1 · Agricultural Simulation Model · Magelang Regency.",
    "Simulator proses-based + modul penyelamatan panen interaktif, siap dicoba langsung di booth.": "A process-based simulator plus an interactive harvest-rescue module, ready to try at the booth.",
    "Sumber & verifikasi": "Sources & verification",
    "Paritas numerik mesin utama terhadap R terverifikasi (residu ~10⁻¹⁴).": "Numerical parity of the main engine against R is verified (residual ~10⁻¹⁴).",
    "Pintasan booth": "Booth shortcuts",
    "langkah tur ·": "tour step ·",
    "keluar tur · tab atas untuk berpindah modul ·": "exit tour · top tabs switch modules ·",
    "▶ putar ulang intro": "▶ replay intro",
    "Keluar ✕": "Exit ✕",
    "← Kembali": "← Back",
    "Lanjut →": "Next →",

    /* ---- dynamic labels ---- */
    "Umur panen": "Harvest age",
    "Polong segar": "Fresh pods",
    "Polong kering": "Dry pods",
    "Kebutuhan / pakai air": "Water need / use",
    "Cekaman air (WDF)": "Water stress (WDF)",
    "Neraca model": "Model balance",
    "hari sampai siap panen": "days until harvest-ready",
    "1 = tanpa cekaman air": "1 = no water stress",
    "✓ SEIMBANG": "✓ BALANCED",
    "✗ PERLU CEK": "✗ CHECK NEEDED",
    "Skenario aktif gagal dijalankan.": "The active scenario failed to run.",
    "✓ tercapai": "✓ achieved",
    "belum tercapai": "not yet achieved",
    "Historis": "Historical",
    "Historis 1984-2014": "Historical 1984-2014",
    "Historis 1984–2014": "Historical 1984–2014",
    "Selesai": "Done",
    "Konvensional": "Conventional",
    "Paket Anda": "Your package",
    "Metrik": "Metric",
    "Selisih": "Difference",
    "Mulsa": "Mulch",
    "Pupuk P": "P fertiliser",
    "Irigasi": "Irrigation",
    "Segar (t/ha)": "Fresh (t/ha)",
    "Bersih (Rp)": "Net (Rp)",
    "Risiko": "Risk",
    "Δ vs konv": "Δ vs conv",
    "Bersih / Musim": "Net / Season",
    "Risiko Jatuh (MC)": "Failure risk (MC)",
    "WDF Bunga–Polong": "WDF flower–pod",
    "Polong Segar": "Fresh pods",
    "Umur Panen": "Harvest age",
    "Produksi": "Production",
    "Cerah": "Clear",
    "Cerah berawan": "Partly cloudy",
    "Berawan": "Cloudy",
    "Mendung": "Overcast",
    "Kabut": "Fog",
    "Gerimis": "Drizzle",
    "Hujan": "Rain",
    "Salju": "Snow",
    "Hujan shower": "Rain showers",
    "Salju shower": "Snow showers",
    "Badai petir": "Thunderstorm",
    "Sangat Cocok": "Highly suitable",
    "Cocok": "Suitable",
    "Kurang Cocok": "Less suitable",
    "Tidak Cocok": "Not suitable",
    "Kustom lengkap": "Full custom",
    "Ganti tema terang/gelap": "Toggle light/dark theme",
    "Aktifkan tema terang": "Switch to light theme",
    "Aktifkan tema gelap": "Switch to dark theme",
    "Tur pemandu untuk pengunjung booth": "Guided tour for booth visitors",

    /* ---- chart labels ---- */
    "Daun": "Leaf",
    "Batang": "Stem",
    "Akar": "Root",
    "Polong": "Pod",
    "Total Biomassa": "Total biomass",
    "Polong Segar (KA 90%)": "Fresh pods (90% WC)",
    "Polong Kering": "Dry pods",
    "Acuan BPS 7,00 t/ha": "BPS reference 7.00 t/ha",
    "Irigasi paket (mm)": "Package irrigation (mm)",
    "WDF konv": "WDF conventional",
    "WDF paket": "WDF package",
    "Hari Setelah Tanam (HST)": "Days After Planting (DAP)",
    "Polong Segar (ton/ha)": "Fresh pods (t/ha)",
    "Polong Kering (ton BK/ha)": "Dry pods (t DM/ha)",
    "ton BK/ha": "t DM/ha",
    "Irigasi (mm)": "Irrigation (mm)",
    "Hasil polong segar (ton/ha)": "Fresh pod yield (t/ha)",
    "Horizon proyeksi": "Projection horizon",
    "Umur panen (HST)": "Harvest age (DAP)",
    "Hasil segar (t/ha)": "Fresh yield (t/ha)",
    "LAI (m²/m²)": "LAI (m²/m²)",
    "WDF (cekaman air)": "WDF (water stress)",
    "LAI aktif": "Active LAI",
    "LAI baseline M0": "M0 baseline LAI",
    "WDF aktif": "Active WDF",
    "Produktivitas BPS teramati (t/ha)": "Observed BPS productivity (t/ha)",
    "Hasil tersimulasi terkalibrasi (t/ha)": "Calibrated simulated yield (t/ha)",
    "Garis 1:1": "1:1 line",
    "Produktivitas (t/ha)": "Productivity (t/ha)",
    "BPS teramati": "Observed BPS",
    "Model terkalibrasi (hasil tersimulasi)": "Calibrated model (simulated yield)",
    "Model mentah (default)": "Raw model (default)",
    "Galat mutlak |M-O|/O (%)": "Absolute error |M−O|/O (%)",
    "Galat (%)": "Error (%)",
    "Hasil tersimulasi (t/ha)": "Simulated yield (t/ha)",
    "Tahun cuaca": "Weather year",
    "Simulasi terkalibrasi": "Calibrated simulation",
    "Outlier BPS 2020 & 2023": "BPS outliers 2020 & 2023",
    "Median simulasi": "Simulation median",
    "Suhu (°C)": "Temperature (°C)",
    "Tanggal": "Date",
    "Curah hujan (mm)": "Rainfall (mm)",
    "T maks (°C)": "T max (°C)",
    "T min (°C)": "T min (°C)",
    "T rerata (°C)": "T mean (°C)",
    "Hasil segar": "Fresh yield",

    /* ---- growth timelapse ---- */
    "Perkecambahan": "Germination",
    "Vegetatif aktif": "Active vegetative",
    "Pembungaan": "Flowering",
    "Pengisian polong": "Pod filling",
    "Pemasakan": "Maturation",
    "Suhu": "Temperature",
    "Curah hujan": "Rainfall",
    "Fase": "Phase",
    "Lapisan olah tanah (0–20 cm)": "Topsoil (0–20 cm)",
    "Zona perakaran · Zr = 30 cm (konstan)": "Root zone · Zr = 30 cm (constant)",
    "lapisan olah tanah · 0–20 cm": "topsoil · 0–20 cm",
    "ZONA PERAKARAN · Zr = 30 cm (konstan)": "ROOT ZONE · Zr = 30 cm (constant)",
    "⏸ Jeda": "⏸ Pause",
    "▶ Putar": "▶ Play",
    "Kapasitas lapang (KL = 0,38 m³/m³)": "Field capacity (FC = 0.38 m³/m³)",
    "Titik layu permanen (TLP = 0,15 m³/m³)": "Permanent wilting point (PWP = 0.15 m³/m³)",
    "Hujan (curah harian CH)": "Rain (daily rainfall CH)",
    "Panas / terik (suhu udara)": "Heat / bright sun (air temperature)",
    "Perkolasi (air lolos ke lapisan bawah)": "Percolation (water to lower layer)",
    "Belum ada hasil simulasi — jalankan simulasi dulu di panel kiri.": "No simulation results yet — run a simulation from the left panel first.",

    /* ---- lab controls ---- */
    "Kenaikan suhu maksimum harian": "Increase in daily maximum temperature",
    "Tmin naik lebih cepat (asimetri diurnal)": "Tmin rises faster (diurnal asymmetry)",
    "Hujan DJF": "DJF rainfall",
    "Hujan JJA": "JJA rainfall",
    "Nov–Feb: musim tanam basah": "Nov–Feb: wet growing season",
    "Mei–Agu: musim tanam kering": "May–Aug: dry growing season",
    "Memacu fotosintesis, menurunkan transpirasi": "Boosts photosynthesis, lowers transpiration",
    "Efektivitas CO₂": "CO₂ effectiveness",
    "0 = tanpa pupuk CO₂; 1 = respons penuh": "0 = no CO₂ fertilisation; 1 = full response",
    "Musim tanam": "Growing season",
    "MH · 1 Maret": "MH · 1 March",
    "DJF · 15 November": "DJF · 15 November",
    "Jendela tanam monsunal": "Monsoon planting window",
    "Geser tanam": "Planting shift",
    "SSD−15 / SSD / SSD+15": "SSD−15 / SSD / SSD+15",
    "Protokol air": "Water protocol",
    "Tadah hujan": "Rainfed",
    "Irigasi terjadwal": "Scheduled irrigation",
    "Irigasi fase kritis": "Critical-phase irrigation",
    "Tadah hujan / irigasi suplementer": "Rainfed / supplemental irrigation",
    "Tahun baseline historis": "Historical baseline year",
    "Cekaman panas": "Heat stress",
    "Pangkas polong bila Tmax > 30 °C saat bunga–polong": "Reduce pods when Tmax > 30 °C during flower–pod",
    "Aktif": "On",
    "Nonaktif": "Off",
    "kurangi": "decrease",
    "tambah": "increase",
    "Kustom": "Custom",

    /* ---- lab KPI & tables ---- */
    "Hari ke antesis": "Days to anthesis",
    "awal Fase-3 (bunga)": "start of Phase 3 (flowering)",
    "Masak fisiologis": "Physiological maturity",
    "ΣTU = 972 °C·hari": "ΣTU = 972 °C·day",
    "Bobot polong": "Pod weight",
    "bobot kering saat matang": "dry weight at maturity",
    "Biomassa atas tanah": "Above-ground biomass",
    "daun + batang + polong": "leaf + stem + pod",
    "LAI maksimum": "Maximum LAI",
    "puncak indeks luas daun": "peak leaf area index",
    "Hasil polong segar": "Fresh pod yield",
    "gagal": "failed",
    "TERBAIK": "BEST",

    /* ---- calibration KPI ---- */
    "rata-rata meleset · makin kecil makin baik": "average miss · smaller is better",
    "R² kalibrasi": "Calibration R²",
    "kecocokan pada data kalibrasi": "fit on the calibration years",
    "rata-rata selisih, tanpa arah": "mean difference, directionless",
    "bias · positif = cenderung terlalu tinggi": "bias · positive = tends to overestimate",
    "galat relatif terhadap hasil rata-rata": "relative error against mean yield",
    "MAPE": "MAPE",
    "rata-rata persentase meleset": "mean percentage miss",
    "Indeks d Willmott": "Willmott's d index",
    "0–1 · makin dekat 1 makin cocok": "0–1 · closer to 1 is better",
    "NSE": "NSE",
    ">0 = lebih baik dari tebak rata-rata": ">0 = better than guessing the mean",
    "rata-rata galat kuadrat (t/ha)²": "mean squared error (t/ha)²",

    /* ---- validation & analysis ---- */
    "Terkaian model": "Model estimate",
    "ton/ha · proses terkalibrasi": "t/ha · calibrated process",
    "ton/ha · parameter dari kalibrasi": "t/ha · parameters from calibration",
    "64.004 kuintal / 914 ha": "64,004 quintals / 914 ha",
    "Galat validasi": "Validation error",
    "Galat rata-rata": "Mean error",
    "RMSE validasi": "Validation RMSE",
    "MAE validasi": "Validation MAE",
    "R² validasi": "Validation R²",
    "Diuji pada tahun yang tidak dipakai menfit": "Tested on years not used for fitting",
    "di bawah ambang 20% (rendah)": "below the 20% threshold (low)",
    "di atas ambang 20%": "above the 20% threshold",
    "Interval prediksi 95% tahun normal": "95% prediction interval for normal years",
    "Interval konservatif": "Conservative interval",
    "Hindcast, bukan ramalan": "Hindcast, not a forecast",
    "Validasi multi-tahun": "Multi-year validation",
    "semua out-of-sample": "all out-of-sample",
    "Skill vs baseline": "Skill vs baseline",
    "RMSE vs model": "RMSE vs model",
    "Pembanding": "Benchmark",
    "Baseline": "Baseline",
    "Skema": "Scheme",
    "Varian": "Variant",
    "Status": "Status",
    "Tahun": "Year",
    "Galat %": "Error %",
    "Error %": "Error %",
    "Prakiraan t/ha": "Forecast t/ha",
    "n latih": "n train",
    "n tahun iklim": "n climate years",
    "Galat level": "Level error",
    "RMSE prakiraan": "Forecast RMSE",
    "Arah bias": "Bias direction",
    "Daya duga": "Predictive power",
    "R² prakiraan": "Forecast R²",
    "Hindcast vs prakiraan": "Hindcast vs forecast",
    "Rincian per tahun uji": "Details by test year",
    "parameter & iklim hanya dari masa lalu": "parameters & climate from the past only",
    "Ketidakpastian": "Uncertainty",
    "Interval prediksi 95%": "95% prediction interval",
    "belum tersedia": "not yet available",
    "Sensitivitas": "Sensitivity",
    "Tanpa satu tahun": "Without one year",
    "Validasi maju": "Forward validation",
    "Parameter out-of-sample": "Out-of-sample parameters",
    "Level": "Level",
    "Rentang wajar": "Plausible range",
    "Median simulasi 30 tahun": "30-year simulation median",
    "Minimum – maksimum": "Minimum – maximum",
    "Simulasi 30 tahun belum tersedia (butuh weather_history.js 1996–2025).": "30-year simulation not yet available (requires weather_history.js 1996–2025).",
    "Statistik risiko tidak tersedia.": "Risk statistics are not available.",
    "Uji prakiraan belum tersedia.": "Forecast test not yet available.",
    "Model dipakai": "Model used",
    "Lebih buruk": "Worse",
    "Lebih baik · tidak diadopsi": "Better · not adopted",
    "Lebih baik": "Better",
    "Setara": "Equivalent",
    "Baca apa adanya": "Read it as it is",
    "Kesimpulan uji": "Test conclusion",
    "Kesimpulan": "Conclusion",
    "Simulasi, bukan validasi BPS": "Simulation, not BPS validation",
    "80% tahun simulasi berada di rentang ini": "80% of simulated years fall in this range",

    /* ---- rescue meta & table ---- */
    "🌱 Pupuk masuk:": "🌱 Fertiliser applied:",
    "⏱ Faktor sinkron:": "⏱ Sync factor:",
    "💧 Irigasi:": "💧 Irrigation:",
    "🌊 Limpasan:": "🌊 Runoff:",
    "🧪 P tercuci:": "🧪 P leached:",
    "Produksi polong segar (kg)": "Fresh pod production (kg)",
    "Pendapatan kotor": "Gross revenue",
    "Biaya dasar": "Base cost",
    "Biaya adaptasi (mulsa+P+irigasi)": "Adaptation cost (mulch+P+irrigation)",
    "Pendapatan bersih": "Net revenue",
    "Risiko jatuh < ambang (MC 500)": "Failure risk < threshold (MC 500)",
    "Skenario buruk (persentil-5)": "Bad scenario (5th percentile)",
    "jerami": "straw",
    "bekas": "used",
    "sinkron TU": "TU-synced",
    "kaku 21": "fixed 21",
    "monokultur": "monoculture",
    "tumpangsari": "intercropping",

    /* ---- forecast & table headers ---- */
    "Umur panen proyeksi": "Projected harvest age",
    "Polong segar proyeksi": "Projected fresh pods",
    "model + forecast musiman SEAS5": "model + SEAS5 seasonal forecast",
    "Estimasi produksi Anda": "Your estimated production",
    "vs capaian 2024 Anda": "vs your 2024 result",
    "Cuaca": "Weather",
    "Tmaks": "Tmax",
    "Tmin": "Tmin",
    "CH_mm": "Rain_mm",
    "Prob_%": "Prob_%",
    "RH_%": "RH_%",
    "Angin_km/j": "Wind_km/h",
    "SSRD_MJ": "SSRD_MJ",
    "ET0_mm": "ET0_mm",
    "Skor": "Score",
    "Kategori": "Category",
    "Tidak ditemukan.": "Not found.",
    "mencari…": "searching…",

    /* ---- toasts & status ---- */
    "Mengunduh…": "Downloading…",
    "Lab dikembalikan ke M0 historis": "Lab reset to historical M0",
    "Skenario acak dimuat": "Random scenario loaded",
    "Kombinasi peringkat diterapkan ke tuas perawatan": "Ranked combination applied to the management levers",
    "Tuas kembali ke praktik petani saat ini": "Levers reset to current farmer practice",
    "Paket penyuluh SLI: mulsa jerami + P sinkron TU + irigasi kritis + PHT": "SLI extension package: straw mulch + TU-synced P + critical irrigation + IPM",
    "Parameter dikembalikan ke kalibrasi Magelang": "Parameters reset to the Magelang calibration",
    "Kalibrasi memakai parameter panel aktif": "Calibration now uses the active panel parameters",
    "Kalibrasi kembali ke parameter Magelang terkunci": "Calibration back to the locked Magelang parameters",
    "Kalibrasi & validasi dihitung ulang": "Calibration & validation recalculated",
    "Forecast musiman 7 bulan berhasil diunduh dari Open-Meteo": "7-month seasonal forecast downloaded from Open-Meteo",
    "Forecast musiman tidak tersedia; kembali ke klimatologi 2024.": "Seasonal forecast unavailable; back to 2024 climatology.",
    "Modul penyelamatan belum punya hasil.": "The rescue module has no results yet.",
    "Geolocation tidak tersedia di browser ini.": "Geolocation is not available in this browser.",
    "Izin lokasi ditolak / tidak tersedia.": "Location permission denied / unavailable.",
    "Skenario M4 (2080s · SSP5-8.5) aktif — KPI & grafik berubah seketika": "M4 scenario (2080s · SSP5-8.5) active — KPIs & charts update instantly",

    /* ---- dashboard calibration strip ---- */
    "Seberapa akurat model ini?": "How accurate is this model?",
    "Akurat untuk membandingkan musim, belum untuk menebak panen tahun depan.": "Accurate for comparing seasons, not yet for guessing next season's harvest.",
    "0–1, makin dekat 1 makin cocok": "0–1, closer to 1 is better",
    "Baik untuk skenario · bukan ramalan": "Good for scenarios · not a forecast",
    "2020 & 2023 outlier": "2020 & 2023 outliers",
    "Lihat uji model": "View model tests",
    "Median simulasi dekat dengan level BPS tahun kalibrasi. Selisih level kecil; yang sulit adalah variasi antar-tahun.": "The simulation median is close to the BPS level of the calibration years. The level difference is small; the hard part is inter-year variation.",

    /* ---- sidebar & validation leftovers ---- */
    "Lokasi & Waktu": "Location & Time",
    "Lintang (°)": "Latitude (°)",
    "Elevasi (mdpl)": "Elevation (m asl)",

    /* ---- sidebar parameter groups & labels ---- */
    "Tinggi angin (m)": "Wind height (m)",
    "Fisiologi Tanaman": "Plant physiology",
    "Suhu dasar (°C)": "Base temperature (°C)",
    "Km daun (hari⁻¹)": "Km leaf (day⁻¹)",
    "Km batang": "Km stem",
    "Km akar": "Km root",
    "Km polong": "Km pod",
    "Suhu ref. respirasi (°C)": "Respiration ref. temp. (°C)",
    "KA polong": "Pod moisture",
    "Kondisi Awal 1 HST": "Initial conditions 1 DAP",
    "LAI awal": "Initial LAI",
    "Batang (g/m²)": "Stem (g/m²)",
    "Akar (g/m²)": "Root (g/m²)",
    "Tanah & Air": "Soil & Water",
    "KAT awal": "Initial soil water",
    "Reset hujan (mm)": "Rain reset (mm)",
    "Thermal Unit per Fase (°C·hari)": "Thermal Unit per Phase (°C·day)",
    "Kc per Fase": "Kc per Phase",
    "▸ Lokasi & Waktu": "▸ Location & Time",
    "▸ Fisiologi Tanaman": "▸ Plant physiology",
    "▸ Thermal Unit per Fase (°C·hari)": "▸ Thermal Unit per Phase (°C·day)",
    "▸ Kondisi Awal 1 HST": "▸ Initial conditions 1 DAP",
    "▸ Tanah & Air": "▸ Soil & Water",
    "▸ Kc per Fase": "▸ Kc per Phase",

    /* ---- lab management table & notes ---- */
    "⚠ = di atas titik jenuh +2 °C": "⚠ = above saturation point +2 °C",
    "SSD tadah hujan": "SSD rainfed",
    "15 hari lebih awal": "15 days earlier",
    "Tanggal tanam standar": "Standard planting date",
    "15 hari lebih lambat": "15 days later",
    "Acuan =": "Reference =",
    "Tanam terlambat tanpa irigasi (SSD+15 RF) turun": "Late planting without irrigation (SSD+15 RF) drops",
    "— jendela kering JJA memangkas pengisian polong.": "— the dry JJA window cuts pod filling.",
    "Tanam lebih awal + irigasi (SSD−15 SI-A) naik": "Earlier planting + irrigation (SSD−15 SI-A) rises",
    "Protokol SI-A: 40 mm tiap 8 hari sejak 30 HST; SI-B: 100 mm × 3 sejak awal bunga.": "Protocol SI-A: 40 mm every 8 days from 30 DAP; SI-B: 100 mm × 3 from flowering.",

    /* ---- calibration table & leftovers ---- */
    "Model mentah": "Raw model",
    "Model terkalibrasi": "Calibrated model",
    "Kalibrasi": "Calibration",
    "Outlier": "Outlier",
    "Validasi": "Validation",
    "Tahap": "Stage",
    "Residu": "Residual",
    "Luas ha": "Area ha",
    "BPS t/ha": "BPS t/ha",
    "ETc mm": "ETc mm",
    "Skenario": "Scenario",
    "Biaya dasar (monokultur)": "Base cost (monoculture)",
    "Parameter": "Parameter",
    "Nilai Default": "Default value",
    "Sumber & Metode": "Source & method",
    "Outlier 2020 & 2023": "Outliers 2020 & 2023",
    "0–1 · makin dekat 1 makin baik": "0–1 · closer to 1 is better",
    "Interval prediksi 95% tahun normal:": "95% prediction interval for normal years:",
    "Galat mutlak |M−O|/O (%)": "Absolute error |M−O|/O (%)",
    "Polong segar (ton/ha)": "Fresh pods (t/ha)",

    /* ---- calibration method & analysis headings ---- */
    "Kalibrasi langsung parameter proses": "Direct calibration of process parameters",
    "Parameter terpilih": "Selected parameters",
    "Pembagian tahun": "Year split",
    "Metrik akurasi": "Accuracy metrics",
    "Cara membaca R²": "How to read R²",
    "Batas model (jujur)": "Model limits (honest)",
    "Sumber data": "Data source",
    "Sensitivitas skema: R² bergantung tahun yang masuk": "Scheme sensitivity: R² depends on which years enter",
    "Uji varian: apakah kovariat menambah daya duga?": "Variant test: do covariates add predictive power?",
    "Kesimpulan uji:": "Test conclusion:",
    "Normal 6 tahun (utama)": "6 normal years (primary)",
    "+ 2020 (pandemi)": "+ 2020 (pandemic)",
    "+ 2012–2013 (perluasan)": "+ 2012–2013 (expansion)",
    "Proses murni (RUE + geser tanam)": "Pure process (RUE + planting shift)",
    "+ koreksi bias": "+ bias correction",
    "+ kalibrasi linear": "+ linear calibration",
    "+ tahun (tren)": "+ year (trend)",
    "+ luas panen": "+ harvested area",
    "+ hujan musim (Mar–Agu)": "+ seasonal rainfall (Mar–Aug)",
    "Baseline klimatologi (rerata latih)": "Climatology baseline (training mean)",
    "Persistence (tahun lalu)": "Persistence (previous year)",
    "Rata-rata 3 tahun sebelumnya": "3-year previous average",

    /* ---- year split & methodological justification ---- */
    "Pembagian tahun & alasan": "Year split & reasons",
    "Mengapa tahun tidak berurutan": "Why the years are not consecutive",
    "Uji sensitivitas pemilihan tahun": "Year-selection sensitivity test",
    "Referensi": "References",
    "Alasan": "Reason",
    "Tidak dipakai": "Not used",
    "Tahun dipilih berdasarkan kelengkapan data dan status normal/anomali, bukan urutan kalender. Tabel ini juga menampilkan tahun yang tidak dipakai agar split dapat diperiksa ulang.": "Years are chosen based on data completeness and normal/anomaly status, not calendar order. The table also lists unused years so the split can be re-checked.",
    "Literatur tidak mewajibkan tahun kalibrasi dan validasi berurutan. Yang disyaratkan adalah independensi (tahun validasi tidak dipakai menfit) dan representatif (mewakili kondisi yang diuji).": "The literature does not require calibration and validation years to be consecutive. What is required is independence (validation years are never used for fitting) and representativeness (covering the conditions being tested).",
    "Klemeš (1986) mengembangkan split-sample test dan differential split-sample test (DSST): periode kalibrasi dan validasi justru dipilih dari kondisi yang kontras. Gaborit et al. (2015) memakai lima tahun kering-dingin yang tidak berurutan (non-continuous) untuk kalibrasi, lalu menguji pada tahun basah-panas yang berbeda. Shen et al. (2022) menunjukkan tidak ada aturan baku urutan split; skema dipilih menurut ketersediaan dan panjang data.": "Klemeš (1986) developed the split-sample test and the differential split-sample test (DSST): calibration and validation periods are deliberately chosen from contrasting conditions. Gaborit et al. (2015) used five non-continuous dry and cold years for calibration, then tested on different warm and humid years. Shen et al. (2022) show there is no fixed rule for split order; schemes are chosen according to data availability and record length.",
    "Pada model ini urutan tahun bukan kriteria. Kriteria yang dipakai: data BPS dan cuaca lengkap, bukan tahun pandemi/anomali, dan tidak ada tahun validasi yang masuk kalibrasi.": "In this model, year order is not a criterion. The criteria are: complete BPS and weather data, not a pandemic/anomaly year, and no validation year used in calibration.",
    "Pemilihan tahun tidak disembunyikan. Ketiga skema diuji dengan LOO-CV; R² LOO berubah bila komposisi tahun diubah, sehingga hasil dibaca sebagai bergantung pada tahun yang masuk, bukan angka tunggal.": "Year selection is not hidden. All three schemes are tested with LOO-CV; the LOO R² changes when the year composition changes, so results are read as dependent on the years included, not as a single number.",
    "Skema utama dipakai karena kriteria data; angka skema lain dilaporkan agar pembaca dapat menilai sendiri.": "The primary scheme is used on data criteria; the other schemes are reported so readers can judge for themselves.",
    "Tahun perluasan: 8 tahun normal menyisakan 5 setelah 3 dipakai validasi.": "Expansion year: 8 normal years leave 5 after 3 are used for validation.",
    "Bukan bagian split kalibrasi/validasi.": "Not part of the calibration/validation split.",
    "Tidak dipakai menfit; mewakili hasil rendah.": "Not used for fitting; represents low yields.",
    "Tahun normal; data BPS dan cuaca lengkap.": "Normal year; complete BPS and weather data.",
    "Tidak dipakai menfit; mewakili hasil menengah.": "Not used for fitting; represents mid-range yields.",
    "Tahun pandemi; error terbesar, dilaporkan terpisah.": "Pandemic year; largest error, reported separately.",
    "Tidak dipakai menfit; hasil normal tertinggi, uji ekstrapolasi.": "Not used for fitting; highest normal yield, upward extrapolation test.",
    "Lonjakan data tidak wajar; dilaporkan terpisah.": "Implausible data spike; reported separately.",
    "Di luar uji; dipakai simulator utama.": "Outside the test; used by the main simulator.",

    /* ---- stratified split & stability ---- */
    "Pembagian berstrata: sepertiga hasil": "Stratified split: yield terciles",
    "Kestabilan pembagian tahun": "Stability of the year split",
    "Uji sensitivitas tahun ekstrem": "Extreme-year sensitivity test",
    "Sepertiga hasil": "Yield tercile",
    "Pembagian": "Split",
    "Bawah": "Low",
    "Tengah": "Middle",
    "Atas": "High",
    "bawah": "low",
    "tengah": "middle",
    "atas": "high",
    "R² < 0": "R² < 0",
    "Model ini dijalankan per tahun dan": "This model runs year by year and",
    "tidak membawa state tahun sebelumnya": "carries no state from the previous year",
    "(tidak ada carry-over), sehingga tahun tidak perlu berurutan. Tiga tahun validasi juga disebar (2014, 2018, 2022), bukan tiga tahun terakhir, agar tidak menumpuk pada satu rezim iklim atau tren jangka panjang.": "(no carry-over), so the years need not be consecutive. The three validation years are also spread (2014, 2018, 2022), not the last three, so they do not pile up in one climate regime or long-term trend.",
    "Split yang dipakai": "The split used is",
    "bukan acak sekali": "not a single random draw",
    ". Sembilan tahun normal diurutkan menurut produktivitas BPS, dibagi menjadi tiga sepertiga, lalu": ". The nine normal years are sorted by BPS yield, divided into three terciles, then",
    "satu tahun validasi diambil dari tiap sepertiga": "one validation year is taken from each tercile",
    "dan dua sisanya masuk kalibrasi. Dengan begitu hasil rendah, menengah, dan tinggi terwakili di kedua sisi, bukan tiga tahun terakhir yang bisa terpisah oleh tren iklim.": "and the other two enter calibration. Low, middle, and high yields are thus represented on both sides, rather than the last three years being separated by a climate trend.",
    "Prinsipnya sejalan dengan": "The principle follows",
    ": sebaran data dibuat merata antara kalibrasi dan validasi, bukan diacak sekali lalu kebetulan dapat tahun bagus. Karena jumlah tahun sedikit, seluruh kemungkinan split diperiksa, bukan hanya satu kombinasi.": ": the data distribution is spread evenly between calibration and validation, instead of one random draw happening to get good years. Because the record is short, every possible split is examined, not just one combination.",
    "Setiap sepertiga menyumbang tepat satu tahun validasi:": "Each tercile contributes exactly one validation year:",
    "Untuk menguji apakah R² validasi hanya kebetulan satu kombinasi, semua pembagian 6/3 dihitung ulang:": "To test whether the validation R² is just a lucky single combination, all 6/3 splits are recomputed:",
    "27 split berstrata": "27 stratified splits",
    "(satu tahun dari tiap sepertiga) dan": "(one year from each tercile) and",
    "84 semua split": "84 all splits",
    "dari sembilan tahun normal. RUE difit ulang pada tiap split, lalu diuji pada tiga tahun sisanya. Karena jumlah tahun sedikit, cara ini menggantikan repeated k-fold: tidak ada undian, seluruh kombinasi diperiksa, lalu median dilaporkan.": "from the nine normal years. RUE is refitted for each split, then tested on the remaining three years. Because the record is short, this replaces repeated k-fold: there is no random draw, every combination is examined, and the median is reported.",
    "R² pada set uji tiga tahun sangat sensitif: satu tahun ekstrem bisa menurunkannya drastis, sehingga": "R² on a three-year test set is very sensitive: one extreme year can pull it down sharply, so",
    "dipakai, bukan rata-rata. Split yang dipakai memperoleh R²": "is used, not the mean. The split used obtains R²",
    ", berada di peringkat": ", ranking",
    "pada R² dan": "on R² and",
    "bukan kombinasi paling menguntungkan": "not the most favourable combination",
    ", jadi 0,835 tidak berasal dari cherry-picking.": ", so 0.835 does not come from cherry-picking.",
    "R² LOO 0,483 sejalan dengan median 27 split berstrata (0.502), bukan angka yang terpisah dari distribusi. Keduanya menunjuk ke kisaran yang sama: model berguna, tetapi tidak tepat untuk setiap tahun.": "The LOO R² of 0.483 is in line with the median of the 27 stratified splits (0.502), not a number separate from the distribution. Both point to the same range: the model is useful, but not accurate for every year.",
    "R² validasi 0,835 adalah": "The validation R² of 0.835 is",
    "metrik performa utama": "the main performance metric",
    "pada tahun yang tidak dipakai menfit. R² LOO 0,483 dilaporkan sebagai": "on years not used for fitting. The LOO R² of 0.483 is reported as a",
    "uji batas": "limit test",
    ", bukan pengganti: LOO memaksa model menebak setiap tahun sendirian, termasuk tahun yang karakternya tidak ada di data latih.": ", not a replacement: LOO forces the model to predict each year on its own, including years whose character is absent from the training data.",
    "Menambahkan tahun ekstrem ke kalibrasi menurunkan R² LOO:": "Adding extreme years to calibration lowers the LOO R²:",
    "+2020 (pandemi) → −0,374": "+2020 (pandemic) → −0.374",
    "+2012–2013 (perluasan) → −1,257": "+2012–2013 (expansion) → −1.257",
    ". 2020 dan 2023 tidak masuk LOO utama; pengaruhnya ditunjukkan lewat baris skema ini. Inilah batas model yang dilaporkan apa adanya, bukan disembunyikan.": ". 2020 and 2023 are not in the main LOO; their effect is shown through these scheme rows. This is the model limit reported as it is, not hidden.",
    "R² LOO tidak dapat dibandingkan langsung dengan R² validasi 3 tahun: keduanya memakai jumlah dan komposisi tahun uji berbeda. Karena itu laporan memakai dua fungsi:": "The LOO R² cannot be compared directly with the 3-year validation R²: they use different numbers and compositions of test years. The report therefore uses two functions:",
    "0,835 untuk performa kondisi normal": "0.835 for performance under normal conditions",
    "0,483 untuk sensitivitas dan batas model": "0.483 for sensitivity and model limits",
    "Split berstrata:": "Stratified split:",
    "satu tahun validasi dari tiap sepertiga hasil (rendah, menengah, tinggi), bukan tiga tahun terakhir.": "one validation year from each yield tercile (low, middle, high), not the last three years.",
    "Uji batas:": "Limit test:"
  };

  /* Aturan untuk string dinamis (angka ikut berubah). */
  const RULES = [
    [/^(\d+(?:[.,]\d+)?) HST$/, "$1 DAP"],
    [/^HST (\d+)$/, "DAP $1"],
    [/^HST (\d+)–(\d+)$/, "DAP $1–$2"],
    [/^HST (\d+) \/ (\d+) · (.+)$/, "DAP $1 / $2 · $3"],
    [/^Fase (\d+) · Perkecambahan$/, "Phase $1 · Germination"],
    [/^Fase (\d+) · Vegetatif aktif$/, "Phase $1 · Active vegetative"],
    [/^Fase (\d+) · Pembungaan$/, "Phase $1 · Flowering"],
    [/^Fase (\d+) · Pengisian polong$/, "Phase $1 · Pod filling"],
    [/^Fase (\d+) · Pemasakan$/, "Phase $1 · Maturation"],
    [/^(\d+) · Perkecambahan$/, "$1 · Germination"],
    [/^(\d+) · Vegetatif aktif$/, "$1 · Active vegetative"],
    [/^(\d+) · Pembungaan$/, "$1 · Flowering"],
    [/^(\d+) · Pengisian polong$/, "$1 · Pod filling"],
    [/^(\d+) · Pemasakan$/, "$1 · Maturation"],
    [/^(\d+)\. Perkecambahan$/, "$1. Germination"],
    [/^(\d+)\. Vegetatif aktif$/, "$1. Active vegetative"],
    [/^(\d+)\. Pembungaan$/, "$1. Flowering"],
    [/^(\d+)\. Pengisian polong$/, "$1. Pod filling"],
    [/^(\d+)\. Pemasakan$/, "$1. Maturation"],
    [/^([+-]?\d+) hari$/, "$1 days"],
    [/^([+-]?\d+) HST · tanam (.+)$/, "$1 DAP · planted $2"],
    [/^tanam (.+)$/, "planted $1"],
    [/^potensi (.+) vs rata-rata BPS (.+) t\/ha$/, "potential $1 vs BPS average $2 t/ha"],
    [/^perubahan vs skenario historis: (.+)$/, "change vs historical scenario: $1"],
    [/^selisih air & biomassa (.+)$/, "water & biomass residual $1"],
    [/^Produksi ([\d.,]+) ha$/, "Production $1 ha"],
    [/^konv ([\d.,]+) t\/ha · Δ (.+)$/, "conv $1 t/ha · Δ $2"],
    [/^konv ([\d.,]+) kg$/, "conv $1 kg"],
    [/^konv ([\d.,]+)% · ambang (.+)$/, "conv $1% · threshold $2"],
    [/^konv ([\d.,]+) · 1 = tanpa cekaman$/, "conv $1 · 1 = no stress"],
    [/^konv ([\d.,]+) HST · tanam (.+)$/, "conv $1 DAP · planted $2"],
    [/^konv (.+) · biaya paket \+(.+)$/, "conv $1 · package cost +$2"],
    [/^(.+) vs rata-rata BPS (.+) t\/ha$/, "$1 vs BPS average $2 t/ha"],
    [/^WDF ([\d.,]+) · massa (✓|✗) · panas (\d+) hr$/, "WDF $1 · mass $2 · heat $3 d"],
    [/^Tanpa (\d{4})$/, "Without $1"],
    [/^tahun normal: (.+)$/, "normal years: $1"],
    [/^rerata (.+) · simpangan baku (.+)$/, "mean $1 · standard deviation $2"],
    [/^n = (\d+) tahun simulasi$/, "n = $1 simulated years"],
    [/^median simulasi (.+)$/, "simulation median $1"],
    [/^galat rata-rata (.+)$/, "mean error $1"],
    [/^MAE (.+) · n = (\d+)$/, "MAE $1 · n = $2"],
    [/^d Willmott (.+)$/, "Willmott d $1"],
    [/^tahun sama: (.+) · n=(\d+)$/, "same years: $1 · n=$2"],
    [/^Menghitung (\d+) proyeksi…$/, "Computing $1 projections…"],
    [/^Sel CO₂ (.+) dimuat$/, "CO₂ cell $1 loaded"],
    [/^XLSX terbaca: (\d+) baris$/, "XLSX read: $1 rows"],
    [/^CSV terbaca \((.+)\): (\d+) baris$/, "CSV read ($1): $2 rows"],
    [/^2024: (.+) ton \((.+)\)$/, "2024: $1 t ($2)"],
    [/^rata-rata meleset ±(.+)$/, "average miss ±$1"],
    [/^menjelaskan ±(.+)% variasi antar-tahun$/, "explains ±$1% of inter-year variation"],
    [/^RF · Tadah hujan$/, "RF · Rainfed"],
    [/^SI-A · Irigasi terjadwal$/, "SI-A · Scheduled irrigation"],
    [/^SI-B · Irigasi fase kritis$/, "SI-B · Critical-phase irrigation"],
    [/^(M\d) · Historis · panen (.+)$/, "$1 · Historical · harvest $2"],
    [/^(M\d) · (\d{4}s) · panen (.+)$/, "$1 · $2 · harvest $3"],
    [/^(\d+) hari bersih · radiasi ssrd_mj aktif$/, "$1 clean days · ssrd_mj radiation active"],
    [/^(\d+) hari bersih · Angstrom diturunkan$/, "$1 clean days · Angstrom derived"],
    [/^🌊 Limpasan: (.+)$/, "🌊 Runoff: $1"],
    [/^· P akhir (.+)$/, "· final P $1"],
    [/^📚 Klimatologi 2024 · tanam (.+)$/, "📚 2024 climatology · planted $1"],
    [/^🛰 Forecast musiman live · tanam (.+)$/, "🛰 Live seasonal forecast · planted $1"],
    [/^model \+ forecast musiman SEAS5 \((\d+) hari\)$/, "model + SEAS5 seasonal forecast ($1 days)"],
    [/^(\d+) tahun kalibrasi · (\d+) tahun validasi$/, "$1 calibration years · $2 validation years"],
    [/^Validasi · (.+) \(n = (\d+)\)$/, "Validation · $1 (n = $2)"],
    [/^Kalibrasi \((\d+) th\)$/, "Calibration ($1 yr)"],
    [/^Validasi (\d{4}(?:, \d{4})*)$/, "Validation $1"],
    [/^Outlier (\d{4}, \d{4})$/, "Outliers $1"],
    [/^daya duga pada (\d+) tahun uji$/, "predictive power on $1 test years"],
    [/^RUE hanya difit pada tahun kalibrasi; (.+) tidak pernah dipakai menyesuaikan parameter\. Cuaca tahun uji sudah teramati, jadi ini$/, "RUE is fitted only on the calibration years; $1 were never used to tune the parameters. Test-year weather is already observed, so this is a"],
    [/^tidak dipakai menfit: (\d{4}) = tahun pandemi \((.+) t\/ha\); (\d{4}) = lonjakan data tidak wajar \((.+) t\/ha\)\. Keduanya dilaporkan terpisah\.$/, "not used for fitting: $1 = pandemic year ($2 t/ha); $3 = implausible data spike ($4 t/ha). Both are reported separately."],
    [/^Kalibrasi (\d+) tahun · validasi (\d+) tahun memakai data BPS Magelang\.$/, "Calibration $1 years · validation $2 years using BPS Magelang data."],
    [/^(M\d) · Historis (\d{4}–\d{4})$/, "$1 · Historical $2"],
    [/^Selesai · (\d+)\/(\d+) skenario proyeksi$/, "Done · $1/$2 projection scenarios"],
    [/^\(([\d.,]+) t\/ha\)\. Tanam terlambat tanpa irigasi \(SSD\+15 RF\) turun$/, "($1 t/ha). Late planting without irrigation (SSD+15 RF) drops"],
    [/^— jendela kering JJA memangkas pengisian polong\. Tanam lebih awal \+ irigasi \(SSD−15 SI-A\) naik$/, "— the dry JJA window cuts pod filling. Earlier planting + irrigation (SSD−15 SI-A) rises"],
    [/^\. Protokol SI-A: 40 mm tiap 8 hari sejak 30 HST; SI-B: 100 mm × 3 sejak awal bunga\.$/, ". Protocol SI-A: 40 mm every 8 days from 30 DAP; SI-B: 100 mm × 3 from flowering."],
    [/^Split dipakai \((.+)\)$/, "Split used ($1)"],
    [/^(\d+) split berstrata · median$/, "$1 stratified splits · median"],
    [/^(\d+) semua split · median$/, "$1 all splits · median"],
    [/^pada RMSE\. Artinya (\d+) dari (\d+) split berstrata lain justru memberi R² lebih tinggi — split ini$/, "on RMSE. This means $1 of the $2 other stratified splits actually give a higher R² — this split is"],
    [/^R² LOO ([\d.,−-]+) dilaporkan terpisah; R² validasi tetap metrik utama\.$/, "the LOO R² of $1 is reported separately; the validation R² remains the main metric."],
    [/^R² LOO ([\d.,−-]+) sejalan dengan median (\d+) split berstrata \(([\d.,−-]+)\), bukan angka yang terpisah dari distribusi\. Keduanya menunjuk ke kisaran yang sama: model berguna, tetapi tidak tepat untuk setiap tahun\.$/, "The LOO R² of $1 is in line with the median of the $2 stratified splits ($3), not a number separate from the distribution. Both point to the same range: the model is useful, but not accurate for every year."],
    [/^, jadi ([\d.,−-]+) tidak berasal dari cherry-picking\.$/, ", so $1 does not come from cherry-picking."],
    [/^R² validasi ([\d.,−-]+) adalah$/, "The validation R² of $1 is"],
    [/^pada tahun yang tidak dipakai menfit\. R² LOO ([\d.,−-]+) dilaporkan sebagai$/, "on years not used for fitting. The LOO R² of $1 is reported as a"],
    [/^([\d.,−-]+) untuk performa kondisi normal$/, "$1 for performance under normal conditions"],
    [/^([\d.,−-]+) untuk sensitivitas dan batas model$/, "$1 for sensitivity and model limits"],
    [/^✓ Diunduh (.+) · zona waktu (.+) · sumber Open-Meteo Seasonal Forecast API \(ECMWF SEAS5 ensemble mean, (\d+) hari ≈ 7 bulan\)\.$/, "✓ Downloaded $1 · time zone $2 · source Open-Meteo Seasonal Forecast API (ECMWF SEAS5 ensemble mean, $3 days ≈ 7 months)."],
    [/^✗ Gagal mengunduh \((.+)\)\. Menampilkan cache terakhir\.$/, "✗ Download failed ($1). Showing last cached data."],
    [/^✗ Gagal mengunduh \((.+)\)\. Periksa koneksi internet, lalu coba lagi\.$/, "✗ Download failed ($1). Check your internet connection and try again."],
    [/^Menghubungi seasonal-api\.open-meteo\.com…$/, "Contacting seasonal-api.open-meteo.com…"],
    [/^Gagal unduh Open-Meteo: (.+)$/, "Open-Meteo download failed: $1"],
    [/^(.+) \((-?[\d.]+), (-?[\d.]+)\) · forecast musiman (\d+) hari$/, "$1 ($2, $3) · $4-day seasonal forecast"],
    [/^Jendela tanam terbaik \(7 hari pertama\): (.+) – (.+) \(skor (\d+)\/100\)\.$/, "Best planting window (first 7 days): $1 – $2 (score $3/100)."],
    [/^(.+) · RH (.+)% · angin (.+) km\/j · rerata Tmax\/Tmin hari ini$/, "$1 · RH $2% · wind $3 km/h · today's mean Tmax/Tmin"]
  ];

  const originals = new Map();
  const attrOriginals = new Map();
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"]);
  let Lang = "id";

  function clean(s) {
    return String(s).replace(/\s+/g, " ").trim();
  }

  function tx(s) {
    if (typeof s !== "string" || !s.trim()) return s;
    const core = clean(s);
    if (Object.prototype.hasOwnProperty.call(EN, core)) return EN[core];
    for (let i = 0; i < RULES.length; i++) {
      const r = RULES[i];
      if (r[0].test(core)) return core.replace(r[0], r[1]);
    }
    return core
      .replace(/°C·hari/g, "°C·day")
      .replace(/mm\/hari/g, "mm/day")
      .replace(/\bHST\b/g, "DAP");
  }

  function translateTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    const parent = node.parentElement;
    if (!parent || SKIP.has(parent.tagName)) return;
    let raw;
    if (originals.has(node)) raw = originals.get(node);
    else { raw = node.nodeValue; if (!raw || !raw.trim()) return; originals.set(node, raw); }
    const core = clean(raw);
    if (!core) return;
    let en = tx(core);
    if (en === core) return;
    const lead = (raw.match(/^\s*/) || [""])[0];
    const trail = (raw.match(/\s*$/) || [""])[0];
    node.nodeValue = lead + en + trail;
  }

  function translateAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    ["title", "aria-label", "placeholder", "alt"].forEach(attr => {
      if (!el.hasAttribute(attr)) return;
      let store = attrOriginals.get(el);
      if (!store) { store = {}; attrOriginals.set(el, store); }
      if (!(attr in store)) store[attr] = el.getAttribute(attr);
      const id = store[attr];
      if (id == null) return;
      const en = tx(id);
      if (en !== id) el.setAttribute(attr, Lang === "en" ? en : id);
    });
  }

  function translateTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateTextNode(root); return; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    let n = root;
    while (n) {
      if (n.nodeType === 3) translateTextNode(n);
      else {
        translateAttrs(n);
        if (n !== root && SKIP.has(n.tagName)) {
          // lewati isi script/style
        }
      }
      n = walker.nextNode();
    }
  }

  function restoreID() {
    originals.forEach((v, node) => {
      try { node.nodeValue = v; } catch (e) { }
    });
    attrOriginals.forEach((store, el) => {
      Object.keys(store).forEach(attr => {
        try { el.setAttribute(attr, store[attr]); } catch (e) { }
      });
    });
  }

  const TITLE_ID = "Buncis & Langit yang Berubah — Model Simulasi + Kelayakan Tanam Open-Meteo";
  const TITLE_EN = "Beans & the Changing Sky — Simulation Model + Open-Meteo Planting Suitability";
  const DESC_ID = "Simulator pertumbuhan buncis berbasis cuaca Magelang: 5 skenario proyeksi monsunal M0–M4, lab skenario G×E×M, kalibrasi & validasi BPS, forecast musiman Open-Meteo, dan modul penyelamatan panen interaktif.";
  const DESC_EN = "Weather-driven bean growth simulator for Magelang: 5 monsoon projection scenarios M0–M4, G×E×M scenario lab, BPS calibration & validation, Open-Meteo seasonal forecast, and an interactive harvest-rescue module.";

  function translateCharts() {
    if (typeof CHARTS === "undefined" || !CHARTS) return;
    Object.values(CHARTS).forEach(c => {
      if (!c) return;
      (c.data && c.data.datasets || []).forEach(ds => {
        if (!ds || typeof ds.label !== "string") return;
        if (ds.__idLabel === undefined) ds.__idLabel = ds.label;
        ds.label = Lang === "en" ? tx(ds.__idLabel) : ds.__idLabel;
      });
      const scales = c.options && c.options.scales || {};
      Object.keys(scales).forEach(k => {
        const t = scales[k] && scales[k].title;
        if (t && typeof t.text === "string" && t.text) {
          if (t.__idText === undefined) t.__idText = t.text;
          t.text = Lang === "en" ? tx(t.__idText) : t.__idText;
        }
      });
      if (c.options && c.options.plugins && c.options.plugins.title && typeof c.options.plugins.title.text === "string") {
        const pt = c.options.plugins.title;
        if (pt.__idText === undefined) pt.__idText = pt.text;
        pt.text = Lang === "en" ? tx(pt.__idText) : pt.__idText;
      }
      styleChart(c);
    });
  }

  function applyLang(next, persist) {
    Lang = next === "en" ? "en" : "id";
    document.documentElement.setAttribute("lang", Lang);
    if (persist) {
      try { localStorage.setItem(LS_LANG, Lang); } catch (e) { }
    }
    $$("#langToggle button").forEach(b => {
      const on = b.dataset.lang === Lang;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (Lang === "en") {
      translateTree(document.body);
      document.title = TITLE_EN;
      const md = document.querySelector('meta[name="description"]');
      if (md) md.setAttribute("content", DESC_EN);
    } else {
      restoreID();
      document.title = TITLE_ID;
      const md = document.querySelector('meta[name="description"]');
      if (md) md.setAttribute("content", DESC_ID);
    }
    const btn = $("#btnTheme");
    if (btn) {
      const idTitle = Theme.current === "dark" ? "Aktifkan tema terang" : "Aktifkan tema gelap";
      btn.title = Lang === "en" ? tx(idTitle) : idTitle;
      btn.setAttribute("aria-label", btn.title);
    }
    const tourBtn = $("#btnTour");
    if (tourBtn) {
      const tourTitle = "Tur pemandu untuk pengunjung booth";
      tourBtn.title = Lang === "en" ? tx(tourTitle) : tourTitle;
    }
    translateCharts();
  }

  function initLang() {
    let initial = "id";
    try {
      const s = localStorage.getItem(LS_LANG);
      if (s === "en" || s === "id") initial = s;
      else if (document.documentElement.getAttribute("lang") === "en") initial = "en";
    } catch (e) { }
    Lang = "en";
    applyLang(initial, false);
    $$("#langToggle button").forEach(b => {
      b.addEventListener("click", () => {
        if (b.dataset.lang === Lang) return;
        applyLang(b.dataset.lang, true);
      });
    });
    const mo = new MutationObserver(muts => {
      if (Lang !== "en") return;
      muts.forEach(m => {
        if (m.type !== "childList") return;
        m.addedNodes.forEach(n => {
          if (n.nodeType === 1 || n.nodeType === 3) translateTree(n);
        });
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  /* ==========================================================================
     3. HOOK GRAFIK — agar grafik baru langsung ikut tema & bahasa
     ========================================================================== */
  function prepareChartConfig(cfg) {
    if (!cfg) return;
    (cfg.data && cfg.data.datasets || []).forEach(ds => {
      if (ds && typeof ds.label === "string") {
        if (ds.__idLabel === undefined) ds.__idLabel = ds.label;
        ds.label = Lang === "en" ? tx(ds.__idLabel) : ds.__idLabel;
      }
    });
    const scales = cfg.options && cfg.options.scales || {};
    Object.keys(scales).forEach(k => {
      const sc = scales[k];
      if (sc && sc.title && typeof sc.title.text === "string") {
        if (sc.title.__idText === undefined) sc.title.__idText = sc.title.text;
        sc.title.text = Lang === "en" ? tx(sc.title.__idText) : sc.title.__idText;
      }
    });
    if (cfg.options && cfg.options.plugins && cfg.options.plugins.title && typeof cfg.options.plugins.title.text === "string") {
      const pt = cfg.options.plugins.title;
      if (pt.__idText === undefined) pt.__idText = pt.text;
      pt.text = Lang === "en" ? tx(pt.__idText) : pt.__idText;
    }
  }

  function hookCharts() {
    if (typeof chart !== "function") return;
    const orig = chart;
    // eslint-disable-next-line no-global-assign
    chart = function (id, cfg) {
      prepareChartConfig(cfg);
      const c = orig(id, cfg);
      if (c) styleChart(c);
      return c;
    };
  }

  /* ==========================================================================
     4. INIT
     ========================================================================== */
  initTheme();
  hookCharts();
  initLang();
  themeCharts();
  translateCharts();
  setTimeout(() => { themeCharts(); translateCharts(); }, 400);

  window.UI = { applyTheme, applyLang, tx, refreshCharts: () => { themeCharts(); translateCharts(); } };
})();
