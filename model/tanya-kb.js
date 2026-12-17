/* ============================================================================
 * BASIS PENGETAHUAN ASISTEN TANYA MODEL BUNCIS MAGELANG
 * ----------------------------------------------------------------------------
 * Sumber (diverifikasi):
 * - model/sim_engine.js, model/test_calib.cjs, model/test_engine.cjs
 * - output `node test_calib.cjs` (RMSE, R2, LOO, PI95, risiko 30 tahun, dst.)
 * - teks tab "Rumus & Asumsi" dan "Kalibrasi & Validasi" di model/index.html
 * - angka live dashboard: weather_data.js + jalankanProyeksi (2024, 1 Mar)
 *   M0 7,87 · M1 7,52 · M2 7,30 · M3 7,93 · M4 6,51 t/ha
 *
 * Aturan penulisan jawaban (markup mini, dirender oleh tanya-brain.js):
 *   - paragraf dipisah baris kosong
 *   - baris diawali "- " menjadi butir daftar
 *   - **tebal** menjadi <b>tebal</b>
 *   - tidak ada HTML mentah di sini
 *
 * UMD: di browser menjadi window.TANYA_KB; di Node menjadi module.exports.
 * ========================================================================== */
(function (root, factory) {
  "use strict";
  var kb = factory();
  if (typeof module === "object" && module.exports) module.exports = kb;
  else root.TANYA_KB = kb;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* ---------------- topik untuk sidebar ---------------- */
  var topik = [
    { id: "mulai", label: "Mulai di sini", desc: "Kenali asisten ini dan cara bertanya.", contoh: [
      "Kamu siapa?",
      "Dari mana jawaban bot ini?",
      "Kalau pertanyaannya di luar model?"
    ]},
    { id: "skenario", label: "Skenario M0–M4", desc: "Lima proyeksi iklim monsunal dan hasilnya.", contoh: [
      "Apa itu M4?",
      "Kenapa M3 lebih tinggi dari M0?",
      "Bandingkan M0 dan M4",
      "Apa itu SSP dan RCP?"
    ]},
    { id: "model", label: "Cara kerja model", desc: "Fenologi, neraca air, biomassa, dan parameter.", contoh: [
      "Bagaimana cara kerja model?",
      "Apa itu Thermal Unit 972 °C·hari?",
      "Apa itu WDF?",
      "Model ini pakai machine learning?"
    ]},
    { id: "data", label: "Data & cuaca", desc: "Sumber data, periode, kualitas, dan forecast.", contoh: [
      "Data cuaca dari mana?",
      "Berapa hari data 2024?",
      "Bagaimana menangani data hilang?",
      "Apakah pakai Open-Meteo?"
    ]},
    { id: "hasil", label: "Hasil & angka", desc: "Angka dashboard live vs laporan.", contoh: [
      "Berapa hasil simulasi M0?",
      "Kenapa angka dashboard beda dengan laporan?",
      "Kenapa M4 paling rendah?",
      "Berapa produktivitas BPS Magelang 2024?"
    ]},
    { id: "kalibrasi", label: "Kalibrasi & validasi", desc: "Metrik, split tahun, LOO, dan batas akurasi.", contoh: [
      "Apa itu kalibrasi?",
      "Berapa RMSE dan R2 model?",
      "Apa itu LOO-CV?",
      "Kenapa R2 LOO lebih kecil?"
    ]},
    { id: "adaptasi", label: "Adaptasi & ekonomi", desc: "Mulsa, pupuk P, irigasi, PHT, ekonomi, risiko.", contoh: [
      "Apa saja tuas penyelamatan panen?",
      "Berapa dosis pupuk P optimum?",
      "Bagaimana Monte Carlo risiko?",
      "Apakah model memodelkan hama?"
    ]},
    { id: "tanam", label: "Kelayakan tanam", desc: "Skor harian/mingguan dan forecast Open-Meteo.", contoh: [
      "Bagaimana skor kelayakan tanam?",
      "Kapan mulsa disarankan menyala?",
      "Apakah forecast pakai prakiraan musiman?"
    ]},
    { id: "keterbatasan", label: "Keterbatasan & kelebihan", desc: "Asumsi, batas, kelebihan, dan pertanyaan kritis dosen.", contoh: [
      "Apa kelebihan model ini?",
      "Apa keterbatasan model?",
      "Bisa dipakai di daerah lain?",
      "Apakah hasilnya jaminan?",
      "Kenapa 2024 tidak dipakai kalibrasi?"
    ]}
  ];

  /* ---------------- chip pertanyaan populer ---------------- */
  var populer = [
    "Apa itu M4?",
    "Kenapa angka dashboard beda dengan laporan?",
    "Berapa RMSE dan R2 model?",
    "Kalau suhu naik 2 °C?",
    "Kalau CO2 600 ppm?",
    "Kalau tanam mundur 15 hari?",
    "Kalau pakai irigasi?",
    "Model ini pakai machine learning?",
    "Apa keterbatasan model?",
    "Apa itu WDF?"
  ];

  /* ---------------- entri basis pengetahuan ---------------- */
  var entri = [

    /* ======================= MULAI DI SINI ======================= */
    {
      id: "salam", topik: "mulai", bobot: 0.6,
      judul: "Sapaan",
      kunci: ["halo", "hai", "hi", "hallo", "selamat pagi", "selamat siang", "selamat sore", "selamat malam", "assalamualaikum", "permisi", "pagi", "tes", "test"],
      jawab: "Halo! Saya **Asisten Model Buncis Magelang** — teman tanya-jawab tentang model simulasi buncis di simulator ini.\n\nSaya bisa:\n- menjawab konsep model, skenario M0–M4, data, kalibrasi, dan keterbatasan dari basis pengetahuan;\n- menghitung **what-if** langsung dengan mesin simulasi: suhu, CO2, tanggal tanam, dan irigasi.\n\nCoba tanya, misalnya: 'Apa itu M4?', 'Kenapa hasil live beda dengan laporan?' atau 'Kalau suhu naik 2 °C?'"
    },
    {
      id: "tentang-bot", topik: "mulai",
      judul: "Tentang asisten ini",
      kunci: ["kamu siapa", "siapa kamu", "kamu bot", "bot apa", "kamu ai", "ini ai", "ini chatbot", "apa itu chatbot", "gimana cara pakai", "cara pakai", "cara bertanya", "bisa bantu apa", "bisa apa", "bisa jawab apa", "bantuan", "fitur bot", "kamu ngapain", "asisten ini", "bot ini apa", "kamu bisa apa"],
      jawab: "Aku **asisten offline** versi sederhana, bukan LLM generatif. Jawabanku berasal dari basis pengetahuan yang ditulis dari model dan laporan (termasuk angka hasil uji kalibrasi), ditambah perhitungan what-if oleh mesin simulasi (`sim_engine.js`) di browser ini.\n\nArtinya: aku tidak mengarang angka, tidak butuh internet, dan akan bilang 'belum tahu' kalau pertanyaan di luar cakupan. Pilih topik di samping atau klik contoh pertanyaan untuk mulai."
    },
    {
      id: "luar-cakupan", topik: "mulai",
      judul: "Batas cakupan",
      kunci: ["di luar model", "di luar cakupan", "di luar topik", "bukan tentang model", "pertanyaan umum", "pertanyaan di luar", "cakupan bot", "bisa jawab pertanyaan umum", "tidak bisa jawab", "gak bisa jawab", "salah topik", "di luar bahasan"],
      jawab: "Aku akan bilang terus terang kalau pertanyaan belum ada di basis pengetahuan. Aku tidak menjawab hal di luar cakupan model seperti harga pasar, cara budidaya praktis, pestisida spesifik, atau kebijakan — itu bukan isi model.\n\nYang masih bisa dibantu: pertanyaan **tentang model dan hasil simulasinya**, serta what-if untuk suhu, CO2, tanggal tanam, dan irigasi."
    },
    {
      id: "sumber-jawaban", topik: "mulai",
      judul: "Sumber jawaban bot",
      kunci: ["dari mana jawaban", "sumber jawaban", "jawaban dari mana", "kamu ngambil dari mana", "akurat gak bot", "bisa dipercaya bot", "halusinasi", "dikarang", "ngarang", "angka dari mana", "referensi bot", "bot ini dari mana", "bot ini akurat"],
      jawab: "Jawaban diambil dari **basis pengetahuan lokal** (disusun dari kode `sim_engine.js`, `test_calib.cjs`, dan dokumen model) dan dari **perhitungan langsung** oleh mesin simulasi untuk pertanyaan what-if. Tidak ada panggilan API atau internet.\n\nKarena berbasis aturan, jawaban konsisten untuk pertanyaan yang sama. Keterbatasannya: kalau pertanyaan di luar basis pengetahuan, bot memilih jujur untuk tidak menjawab daripada mengarang."
    },
    {
      id: "terima-kasih", topik: "mulai", bobot: 0.6,
      judul: "Terima kasih",
      kunci: ["terima kasih", "makasih", "thanks", "thank you", "oke", "ok", "sip", "mantap", "baik", "siap"],
      jawab: "Sama-sama! Kalau ada pertanyaan lain soal model buncis, silakan tanya lagi."
    },

    /* ======================= SKENARIO ======================= */
    {
      id: "m0", topik: "skenario", konteks: true, tab: { href: "index.html#dashboard", label: "Buka Dashboard" },
      judul: "M0 — Baseline historis",
      kunci: ["m0", "m0 base", "skenario m0", "hasil m0", "baseline", "skenario dasar", "kondisi baseline", "baseline historis", "iklim historis", "tanpa perubahan iklim", "skenario dasar m0"],
      jawab: "**M0-Base** adalah skenario dasar (baseline) untuk periode historis 1984–2014: tanpa perubahan suhu (ΔTmax 0, ΔTmin 0), curah hujan x1,00, dan CO2 402 ppm.\n\nHasil live dashboard (cuaca 2024, tanam 1 Maret, skrip panas aktif): **7,87 t/ha** segar, matang 53 HST, LAI maks 2,27, WDF rerata 0,881, 14 hari cekaman panas.\n\nCatatan: angka laporan (kalibrasi BPS) untuk basis yang sama adalah 5,68 t/ha — beda basis, lihat topik 'Hasil & angka'."
    },
    {
      id: "m1", topik: "skenario",
      judul: "M1 — Near (2030s)",
      kunci: ["m1", "m1 near", "skenario m1", "hasil m1", "2030s"],
      jawab: "**M1-Near** (2030s, SSP2-4.5 / RCP4.5): ΔTmax +0,53 °C, ΔTmin +0,70 °C, hujan DJF x1,10 dan JJA x0,90, CO2 446,5 ppm.\n\nHasil live dashboard: **7,52 t/ha** (−4,5% dari M0), matang 51 HST, LAI maks 2,14."
    },
    {
      id: "m2", topik: "skenario",
      judul: "M2 — Mid (2050s)",
      kunci: ["m2", "m2 mid", "skenario m2", "hasil m2", "2050s"],
      jawab: "**M2-Mid** (2050s, SSP2-4.5 / RCP4.5): ΔTmax +0,85 °C, ΔTmin +1,13 °C, hujan DJF x1,15 dan JJA x0,80, CO2 501,8 ppm.\n\nHasil live dashboard: **7,30 t/ha** (−7,2% dari M0), matang 50 HST, LAI maks 2,25."
    },
    {
      id: "m3", topik: "skenario",
      judul: "M3 — High (2070s)",
      kunci: ["m3", "m3 high", "skenario m3", "hasil m3", "2070s"],
      jawab: "**M3-High** (2070s, SSP2-4.5 / SSP5-8.5 dengan CO2 602 ppm): ΔTmax +1,39 °C, ΔTmin +1,60 °C, hujan DJF x1,20 dan JJA x0,75.\n\nHasil live dashboard: **7,93 t/ha** (+0,7% dari M0) — sedikit lebih tinggi daripada baseline karena efek CO2, meski umur lebih pendek (49 HST) dan 23 hari terkena cekaman panas."
    },
    {
      id: "m4", topik: "skenario",
      judul: "M4 — Extr (2080s)",
      kunci: ["m4", "m4 extr", "skenario m4", "hasil m4", "2080s"],
      jawab: "**M4-Extr** (2080s, SSP5-8.5 / RCP8.5): ΔTmax +2,87 °C, ΔTmin +3,39 °C, hujan DJF x1,20 dan JJA x0,70, CO2 702 ppm — skenario paling ekstrem.\n\nHasil live dashboard: **6,51 t/ha** (−17,3% dari M0), matang 46 HST, LAI maks 2,21, WDF rerata 0,851, 21 hari cekaman panas."
    },
    {
      id: "perbedaan-skenario", topik: "skenario", konteks: true, tab: { href: "index.html#dashboard", label: "Buka Dashboard" },
      judul: "Daftar skenario M0–M4",
      kunci: ["apa saja skenario", "daftar skenario", "skenario proyeksi", "lima skenario", "5 skenario", "m0 m4", "m0 dan m4", "m0 sampai m4", "m0 sampai m3", "bandingkan skenario", "bandingkan m0", "perbedaan skenario", "beda skenario", "semua skenario", "proyeksi iklim", "skenario iklim", "skenario monsunal", "skenario apa saja", "macam skenario"],
      jawab: "Model memakai **lima skenario Change Factor monsunal** (ΔTmax, ΔTmin, faktor hujan DJF/JJA, CO2):\n- **M0-Base** — historis 1984–2014 · 402 ppm → live 7,87 t/ha\n- **M1-Near** — 2030s SSP2-4.5 · 446,5 ppm → 7,52 t/ha\n- **M2-Mid** — 2050s SSP2-4.5 · 501,8 ppm → 7,30 t/ha\n- **M3-High** — 2070s SSP2-4.5/SSP5-8.5 · 602 ppm → 7,93 t/ha\n- **M4-Extr** — 2080s SSP5-8.5 · 702 ppm → 6,51 t/ha\n\nAngka live dashboard (cuaca 2024, tanam 1 Maret). Urutannya **tidak monoton**: CO2 menaikkan hasil, pemanasan menurunkannya."
    },
    {
      id: "kenapa-m3", topik: "skenario",
      judul: "Kenapa M3 lebih tinggi dari M0?",
      kunci: ["m3 lebih tinggi", "kenapa m3", "mengapa m3", "m3 naik", "m3 tertinggi", "kok m3", "m3 di atas m0", "m3 lebih besar", "m3 melebihi m0"],
      jawab: "Di M3 suhu naik (ΔTmax +1,39 · ΔTmin +1,60 °C) tetapi CO2 naik ke 602 ppm. Dalam model, CO2 menaikkan RUE (+0,075%/ppm) dan menurunkan Kc (−0,030%/ppm) sehingga efisiensi penggunaan air lebih tinggi; tanaman juga matang lebih cepat (49 HST vs 53 HST). Kombinasi ini membuat hasil M3 sedikit di atas M0: **7,93 vs 7,87 t/ha (+0,7%)**, meski 23 hari terkena cekaman panas (M0: 14 hari)."
    },
    {
      id: "kenapa-m4", topik: "skenario",
      judul: "Kenapa M4 paling rendah?",
      kunci: ["m4 lebih rendah", "kenapa m4", "mengapa m4", "m4 turun", "m4 terendah", "m4 paling rendah", "m4 rendah", "kok m4", "penyebab m4", "m4 menurun"],
      jawab: "Di M4 pemanasan paling kuat (ΔTmax +2,87 · ΔTmin +3,39 °C) dengan CO2 702 ppm dan hujan JJA x0,70. Suhu tinggi memicu **cekaman panas** (ambang kritis Tmax 30 °C, penalti Tmax >32 °C) dan menekan neraca air; tanaman matang lebih cepat (46 HST) dengan LAI maks lebih rendah (2,21). Hasil live: **6,51 t/ha (−17,3% dari M0)**, WDF rerata 0,851 vs 0,881."
    },
    {
      id: "ssp-rcp", topik: "skenario",
      judul: "Apa itu SSP dan RCP?",
      kunci: ["ssp", "rcp", "ssp2", "ssp5", "ssp2 4.5", "ssp5 8.5", "rcp4.5", "rcp8.5", "rcp 4.5", "rcp 8.5", "jalur emisi", "skenario emisi", "apa itu ssp", "apa itu rcp"],
      jawab: "SSP (Shared Socioeconomic Pathways) dan RCP (Representative Concentration Pathways) adalah jalur skenario emisi IPCC yang dipakai sebagai dasar tiap horizon:\n- **SSP2-4.5 / RCP4.5** — jalur menengah (M1, M2, dan M3)\n- **SSP5-8.5 / RCP8.5** — jalur emisi tinggi (M4; M3 juga mengacu ke sini)\n\nNilai ΔTmax, ΔTmin, faktor hujan, dan CO2 tiap skenario ditetapkan dari kerangka Change Factor musim tersebut."
    },
    {
      id: "horizon", topik: "skenario",
      judul: "Horizon waktu tiap skenario",
      kunci: ["2030s", "2050s", "2070s", "2080s", "horizon", "periode skenario", "tahun skenario", "proyeksi tahun berapa", "tahun berapa skenario", "kapan skenario"],
      jawab: "Setiap skenario mewakili horizon waktu:\n- M1-Near — 2030s\n- M2-Mid — 2050s\n- M3-High — 2070s\n- M4-Extr — 2080s\n- M0-Base — historis 1984–2014\n\nProyeksi dihitung dengan menggeser data cuaca 2024 memakai faktor perubahan tiap skenario."
    },

    /* ======================= CARA KERJA MODEL ======================= */
    {
      id: "apa-itu-model", topik: "model",
      judul: "Apa itu model simulasi buncis ini?",
      kunci: ["apa itu model", "model ini apa", "model simulasi buncis", "modelnya apa", "tentang apa", "jelaskan model", "model ini", "tujuan model", "fungsi model", "model ini untuk apa", "simulator ini", "aplikasi ini", "web ini", "website ini"],
      jawab: "Website ini adalah **model simulasi pertumbuhan buncis (Phaseolus vulgaris L.) berbasis cuaca** untuk Kabupaten Magelang, bersifat process-based dan deterministik.\n\nDari data cuaca harian (suhu, RH, hujan, angin, radiasi), model menghitung:\n- waktu antesis dan panen lewat akumulasi panas (972 °C·hari);\n- evapotranspirasi (FAO-56 Penman–Monteith) dan neraca air tanah;\n- biomassa panen lewat RUE dan faktor defisit air (WDF);\n- hasil polong segar dalam ton/ha.\n\nDipakai untuk proyeksi iklim M0–M4, uji kalibrasi terhadap data BPS, kelayakan tanam dari forecast Open-Meteo, dan simulasi adaptasi (mulsa, P, irigasi, PHT)."
    },
    {
      id: "tahapan-model", topik: "model", tab: { href: "index.html#rumus", label: "Lihat Rumus & Asumsi" },
      judul: "Bagaimana cara kerja model?",
      kunci: ["cara kerja model", "tahapan", "tahap model", "alur simulasi", "bagaimana model bekerja", "gimana model kerja", "langkah simulasi", "proses simulasi", "urutan simulasi", "alur model", "tahapan simulasi"],
      jawab: "Alur mesin simulasi (`sim_engine.js`) mengikuti lima tahap:\n- **Tahap 0 — pra-pemrosesan & perturbasi:** bersihkan data cuaca, lalu terapkan ΔT dan faktor hujan skenario.\n- **Tahap 1 — fenologi Thermal Unit:** jumlahkan TU harian sampai 972 °C·hari → hari panen.\n- **Tahap 2–3 — loop harian:** ETo FAO-56, intersepsi, limpasan, neraca air (WDF), biomassa (RUE), respirasi, partisi ke organ.\n- **Tahap 4 — ringkasan:** hasil polong, umur panen, LAI, total air, residu massa.\n\nSimulasi berhenti saat tanaman matang; jika data cuaca tidak cukup mencapai 972 °C·hari, skenario dinyatakan gagal."
    },
    {
      id: "fenologi", topik: "model",
      judul: "Lima fase pertumbuhan (fenologi)",
      kunci: ["fenologi", "fase pertumbuhan", "lima fase", "5 fase", "fase tanaman", "tahap pertumbuhan", "fase-fase", "fase 1", "fase 2", "fase 3", "fase 4", "fase 5", "fase berbunga", "fase vegetatif"],
      jawab: "Model membagi pertumbuhan buncis menjadi **5 fase** berdasarkan akumulasi Thermal Unit (°C·hari):\n- Fase 1 — perkecambahan: 76 °C·hari\n- Fase 2 — vegetatif: 306 °C·hari\n- Fase 3 — berbunga/antesis: 79 °C·hari\n- Fase 4 — pembentukan polong: 392 °C·hari\n- Fase 5 — pemasakan/senesens: 119 °C·hari\n\nTotal **972 °C·hari** dari tanam sampai panen. Pada kondisi live M0 tanaman matang 53 HST; di M4 46 HST karena suhu lebih tinggi."
    },
    {
      id: "tu-972", topik: "model",
      judul: "Thermal Unit dan 972 °C·hari",
      kunci: ["thermal unit", "derajat hari", "c hari", "972", "gdd", "degree day", "akumulasi panas", "satuan panas", "tu", "suhu basis", "tb 6,8", "base temperature", "satuan derajat hari"],
      jawab: "**Thermal Unit (TU)** dihitung harian sebagai max(T' − Tb, 0), dengan suhu basis Tb = **6,8 °C** (Ferreira et al. 1997).\n\nJumlah TU kumulatif dipakai untuk memicu perpindahan fase; tanaman dianggap matang saat ΣTU mencapai total **972 °C·hari** (76 + 306 + 79 + 392 + 119). Karena suhu lebih tinggi menambah TU harian, skenario yang lebih panas membuat tanaman matang lebih cepat (M0 53 HST → M4 46 HST)."
    },
    {
      id: "eto", topik: "model",
      judul: "ETo FAO-56 Penman–Monteith",
      kunci: ["eto", "evapotranspirasi", "penman", "monteith", "penman monteith", "fao 56", "fao56", "evaporasi acuan", "etc", "kc", "koefisien tanaman", "fao-56"],
      jawab: "**ETo** (evapotranspirasi acuan) dihitung harian dengan **FAO-56 Penman–Monteith** dari suhu, RH, angin, dan radiasi surya; radiasi memakai kolom `ssrd_mj` atau fallback rumus Ångström–Prescott (a = 0,25; b = 0,50).\n\nKebutuhan air tanaman adalah **ETc = Kc(fase) × ETo** dengan Kc per fase [0,50; 0,80; 1,05; 1,05; 0,90]. Pada skenario CO2, Kc diturunkan −0,030%/ppm karena stomata menutup (asumsi)."
    },
    {
      id: "neraca-air", topik: "model",
      judul: "Neraca air tanah dan WDF",
      kunci: ["neraca air", "kadar air tanah", "wdf", "water deficit", "defisit air", "simpanan air", "ka tanah", "air tanah", "kelembapan tanah", "ketersediaan air", "water deficit factor", "kadar air tersedia"],
      jawab: "**Neraca air tanah** memakai zona akar Zr = 300 mm, KAT awal 0,25, titik layu permanen (TLP) 0,15, dan kapasitas lapang (KL) 0,38 (fraksi volume). Air masuk = hujan setelah intersepsi & limpasan + irigasi; air keluar = evaporasi tanah (Ritchie) dan transpirasi.\n\nRingkasannya **WDF (Water Deficit Factor) = Ta / Tm** (aktual/teoretis), 0–1: makin kecil, makin tertekan. WDF ikut mengalikan biomassa. Rerata WDF live: M0 0,881 dan M4 0,851."
    },
    {
      id: "intersepsi", topik: "model",
      judul: "Intersepsi, limpasan, dan infiltrasi",
      kunci: ["intersepsi", "zinke", "limpasan", "runoff", "infiltrasi", "perkolasi", "air hujan", "hujan efektif"],
      jawab: "**Intersepsi kanopi** memakai pendekatan Zinke: min(Hujan, 1,0 × LAI) untuk LAI ≤ 3 dan maksimum 1,27 mm untuk LAI > 3. Sisa hujan efektif lalu dipotong **limpasan tetap 35%** (asumsi praktik konvensional), sisanya diinfiltrasi.\n\nAir di atas kapasitas lapang (KL × Zr) diperkolasi keluar. Modul adaptasi dapat menurunkan limpasan ke 12,6% bila mulsa jerami + guludan kontur aktif."
    },
    {
      id: "evaporasi", topik: "model",
      judul: "Evaporasi tanah Ritchie dua tahap",
      kunci: ["evaporasi tanah", "ritchie", "evaporasi", "penguapan", "dua tahap", "u 12", "alpha 5,08", "evaporasi ritchie"],
      jawab: "**Evaporasi tanah** dimodelkan dengan pendekatan dua tahap **Ritchie**:\n- Tahap 1 (setelah hujan/irigasi ≥ 5 mm): evaporasi = evaporasi maksimum, dengan U = 12 mm.\n- Tahap 2: evaporasi menurun sebanding akar waktu, α = 5,08 mm/hari^0,5.\n\nEvaporasi maksimum dikoreksi penutupan kanopi (exp(−k·LAI)), sehingga kanopi rapat mengurangi penguapan langsung dari tanah."
    },
    {
      id: "biomassa", topik: "model",
      judul: "Biomassa, RUE, dan LAI",
      kunci: ["biomassa", "rue", "radiasi", "fotosintesis", "pertumbuhan biomassa", "indeks luas daun", "daun", "qint", "sla", "panen biomassa", "intersepsi cahaya"],
      jawab: "**Biomassa** dihasilkan dari radiasi yang diintersepsi kanopi:\n- Qint = RS × (1 − e^(−k·LAI)), k = 0,63 (Manshuri et al. 2015).\n- Ba = RUE × Qint × WDF; RUE default 1,8 g/MJ (hasil kalibrasi 1,52 g/MJ).\n- LAI dari daun: LAI = (daun × SLA) / 10.000, SLA default 250 cm²/g.\n- Respirasi: pertumbuhan 0,32 × Ba dan pemeliharaan km·Q10·W.\n\nLalu biomassa dipartisi ke daun, batang, akar, dan polong pada tiap fase; LAI maksimum live M0 = 2,27."
    },
    {
      id: "respirasi", topik: "model",
      judul: "Respirasi dan Q10",
      kunci: ["respirasi", "q10", "pemeliharaan", "maintenance", "amthor", "respirasi gelap", "respirasi pertumbuhan"],
      jawab: "**Respirasi** terdiri dari dua bagian:\n- Respirasi pertumbuhan Rg = 0,32 × Ba (Amthor 2000).\n- Respirasi pemeliharaan Rm = km × 2^((T−20)/10) × W, dengan km = 0,031/hari pada 20 °C (Iesel & Seymour 2000; Handoko 1994).\n\nRespirasi dibatasi oleh stok karbohidrat yang tersedia, sehingga biomassa tidak pernah negatif."
    },
    {
      id: "partisi", topik: "model",
      judul: "Partisi asimilat ke organ",
      kunci: ["partisi", "distribusi asimilat", "alokasi", "pembagian biomassa", "polong", "akar", "batang", "senesens", "matriks partisi", "alokasi polong"],
      jawab: "**Partisi asimilat** memakai matriks 5 fase × 4 organ (daun, batang, akar, polong). Contoh: fase vegetatif sebagian besar ke daun dan batang; fase pengisian polong (fase 4–5) porsi polong naik, dan pada fase 5 (senesens) sekitar 50% alokasi masuk ke polong sementara daun berkurang.\n\nJumlah fraksi tiap baris selalu 1 (kekekalan massa). Polong kering lalu dikonversi ke polong segar."
    },
    {
      id: "konversi", topik: "model",
      judul: "Konversi berat kering ke polong segar",
      kunci: ["konversi", "berat segar", "bobot segar", "kadar air polong", "kadar air 90", "bk ke segar", "bahan kering", "berat kering", "ton segar", "ka polong"],
      jawab: "Konversi hasil mengikuti:\n- 1 g BK/m² = 0,01 ton BK/ha.\n- **Hasil segar = hasil BK ÷ (1 − kadar air polong)**, dengan kadar air polong 90% → faktor 10x.\n\nKadar air 90% adalah asumsi/konversi standar polong buncis segar, bukan hasil pengukuran harian; input dibatasi 80–97% agar konversi tetap fisis. Karena itu 1 t/ha BK setara 10 t/ha polong segar."
    },
    {
      id: "parameter", topik: "model", tab: { href: "index.html#rumus", label: "Lihat Rumus & Asumsi" },
      judul: "Daftar parameter dan nilai default",
      kunci: ["parameter", "daftar parameter", "nilai default", "tabel parameter", "konstanta", "apa saja parameternya", "default parameter", "nilai parameter", "input model", "parameter apa saja"],
      jawab: "Parameter utama model (default Magelang):\n- Lokasi: Lat −7,731° · Alt 450 mdpl\n- Tanaman: Tb 6,8 °C · RUE 1,8 g/MJ · SLA 250 cm²/g · Kc [0,50; 0,80; 1,05; 1,05; 0,90]\n- Air: KAT awal 0,25 · TLP 0,15 · KL 0,38 · Zr 300 mm · limpasan 35% · U 12 mm · α 5,08\n- Intersepsi: k 0,63 · coef_Ic 1,0 · Ic_maks 1,27\n- Respirasi: km 0,031 · Q10 dengan suhu acuan 20 °C · kg 0,32\n- Kadar air polong 90%\n\nDaftar lengkap beserta tag sumber (pustaka/asumsi/konversi) ada di tab **Rumus & Asumsi**."
    },
    {
      id: "kekekalan-massa", topik: "model",
      judul: "Kontrol kekekalan massa",
      kunci: ["kekekalan massa", "konservasi massa", "residu", "guard", "kontrol massa", "presisi numerik", "keseimbangan massa"],
      jawab: "Mesin menerapkan kontrol numerik:\n- Pada akhir simulasi, residu neraca air dan biomassa < 10⁻¹².\n- Fraksi partisi dipaksa [0,1] dan dinormalisasi per baris.\n- Stok organ ≥ 0, respirasi dibatasi stok, dan LAI punya lantai numerik 0,02.\n\nUji `test_calib.cjs` memverifikasi residu air ~10⁻¹⁴ dan biomassa ~10⁻¹⁴."
    },
    {
      id: "bukan-ml", topik: "model",
      judul: "Apakah pakai machine learning?",
      kunci: ["machine learning", "kecerdasan buatan", "neural", "regresi", "statistik", "model empiris", "proses based", "process based", "model deterministik", "pakai ai", "pakai ml", "pemodelan proses", "model proses", "machine", "deep learning"],
      jawab: "Model ini **bukan machine learning atau model regresi statistik**. Ia model proses (process-based) deterministik: persamaan biofisika dijalankan per hari, sedangkan kalibrasi hanya menyetel dua parameter proses — RUE 1,52 g/MJ dan geser tanam 3 hari — terhadap data BPS. Tidak ada training data besar atau jaringan saraf.\n\nKarena deterministik, input yang sama selalu memberi hasil yang sama."
    },
    {
      id: "lai", topik: "model",
      judul: "Apa itu LAI?",
      kunci: ["lai", "indeks luas daun", "leaf area index", "luas daun", "sla"],
      jawab: "**LAI (Leaf Area Index)** adalah luas daun per luas lahan (m²/m²). Pada model, daun dihitung dari LAI × 10.000 / SLA, dengan SLA 250 cm²/g; LAI menentukan intersepsi radiasi, intersepsi hujan, dan evaporasi tanah.\n\nNilai live LAI maksimum: M0 2,27 · M1 2,14 · M2 2,25 · M3 2,31 · M4 2,21. Pada fase senesens daun berkurang sehingga LAI turun menjelang panen."
    },
    {
      id: "cekaman-panas", topik: "model",
      judul: "Cekaman panas (heat stress)",
      kunci: ["cekaman panas", "heat stress", "heatstress", "hari panas", "ambang 30", "tmaks 30", "tmaks 32", "gugur bunga", "suhu kritis", "panas 32", "suhu tinggi", "stres panas"],
      jawab: "**Cekaman panas** aktif di lapis skenario (`heatStress`). Ambang kritis Tmax = 30 °C (T_CRIT_PANAS), dan saat Tmax > 32 °C diberi penalti hasil. Jumlah hari panas live: M0 14 · M1 22 · M2 24 · M3 23 · M4 21 hari.\n\nSelain itu suhu tinggi mempercepat akumulasi Thermal Unit sehingga umur panen lebih singkat (53 → 46 HST di M4)."
    },

    /* ======================= DATA & CUACA ======================= */
    {
      id: "sumber-cuaca", topik: "data",
      judul: "Sumber data cuaca",
      kunci: ["sumber cuaca", "data cuaca", "data iklim", "cuaca dari mana", "era5", "open meteo", "open-meteo", "bmkg", "stasiun", "stamet", "dataset", "data harian", "sumber data"],
      jawab: "Data cuaca harian dashboard & kalibrasi berasal dari **ERA5-Land (Open-Meteo)** untuk lokasi Magelang, dengan kolom: suhu, kelembapan relatif, curah hujan, kecepatan angin, radiasi `ssrd_mj`, dan lama penyinaran.\n- `weather_data.js` — dataset bawaan 1 Mar–15 Jun 2024 (107 hari).\n- `weather_history.js` — riwayat 1996–2025 untuk kalibrasi, validasi, dan risiko iklim.\n- Forecast musiman kelayakan tanam diambil live dari **Open-Meteo Seasonal Forecast API** (ECMWF SEAS5 ensemble mean, 215 hari ≈ 7 bulan, belum dikoreksi bias)."
    },
    {
      id: "weather-data-2024", topik: "data",
      judul: "Data cuaca 2024 bawaan",
      kunci: ["data 2024", "cuaca 2024", "1 maret", "15 juni", "107 hari", "periode simulasi", "rentang data", "data bawaan", "data default", "berapa hari", "data harian 2024"],
      jawab: "Dataset bawaan (`weather_data.js`) berisi **107 hari cuaca, 1 Maret–15 Juni 2024**, untuk titik Magelang (ERA5-Land).\n\nTanggal tanam default adalah **1 Maret 2024**. Dengan data itu, tanaman M0 matang pada 53 HST (23 April 2024). Karena data berhenti 15 Juni, beberapa what-if dengan tanam jauh lebih lambat bisa gagal matang — bot akan bilang terus terang."
    },
    {
      id: "kualitas-data", topik: "data",
      judul: "Penanganan data hilang",
      kunci: ["data hilang", "imputasi", "missing", "nan", "data kosong", "tidak lengkap", "kode 8888", "9999", "data rusak", "duplikat", "kualitas data", "data hilang"],
      jawab: "Pra-pemrosesan data:\n- Kode missing BMKG (`-`, `NA`, `8888`, `9999`) diubah menjadi NaN.\n- Tanggal diurutkan dan duplikat dihapus.\n- Imputasi (asumsi): kolom non-hujan → rata-rata kolom; curah hujan → 0 mm; hari tanpa data tetap ditandai.\n\nSemua aturan ini ada di Tahap 0 mesin simulasi (`preprocessWeather`)."
    },
    {
      id: "forecast", topik: "data", tab: { href: "index.html#tanam", label: "Buka Kelayakan Tanam" },
      judul: "Forecast musiman Open-Meteo (SEAS5, 7 bulan)",
      kunci: ["forecast", "prakiraan cuaca", "open meteo", "open-meteo", "prakiraan 7 hari", "cuaca hari ini", "prediksi cuaca", "ramalan cuaca", "prakiraan", "live forecast", "pakai open meteo", "prakiraan musiman", "forecast musiman", "seasonal forecast", "seasonal", "weather forecast api", "api forecast", "data cuaca seluruhnya", "seluruh data cuaca", "prakiraan musiman open meteo", "seasonal forecast api", "seasonal-api", "ecmwf", "seas5", "ecmwf seas5", "215 hari", "7 bulan", "forecast musiman open meteo", "model musiman", "ensemble mean"],
      jawab: "Tab **Kelayakan Tanam** sekarang memakai **Open-Meteo Seasonal Forecast API** (`seasonal-api.open-meteo.com/v1/seasonal`) — model **ECMWF SEAS5 ensemble mean** (resolusi 36 km, data 6-jam → harian). Aplikasi meminta `forecast_days=215` (≈ **7 bulan**); variabel harian: suhu Tmax/Tmin, hujan, RH, angin 10 m, radiasi gelombang pendek, sunshine duration, ET₀ FAO, kode cuaca. Probabilitas hujan tidak tersedia di API musiman.\n\n**Ya, forecast musiman sudah dipakai** — bukan Weather Forecast API 16 hari. Panel **Prakiraan 7 hari** hanya menampilkan **7 hari pertama** dari 215 hari itu (skor & verdict mingguan memakai 7 hari pertama); tabel dan CSV memuat seluruh 215 hari. Proyeksi panen (972 °C·hari) memakai seluruh 215 hari forecast tersebut sampai tanaman matang — **tanpa klimatologi ERA5-Land lanjutan**. Data kalibrasi, validasi, dan risiko 1996–2025 serta dashboard default tetap memakai ERA5-Land (`weather_history.js` / `weather_data.js`), bukan forecast.\n\nCatatan jujur: SEAS5 mentah **belum dikoreksi bias** dan merupakan forecast area 36 km — cocok untuk indikasi musiman, belum tentu tepat untuk cuaca harian lokal. Fitur forecast butuh internet; tanpa koneksi halaman memakai data bawaan. Hasilnya dukungan keputusan, bukan jaminan panen."
    },

    /* ======================= HASIL & ANGKA ======================= */
    {
      id: "hasil-default", topik: "hasil", konteks: true, tab: { href: "index.html#dashboard", label: "Buka Dashboard" },
      judul: "Berapa hasil simulasinya?",
      kunci: ["hasil simulasi", "berapa hasil", "berapa ton", "ton per hektar", "ton ha", "ton/ha", "hasil panen", "hasil polong", "yield", "output model", "produktivitas model", "hasil default", "berapa hasilnya", "hasil model", "berapa produktivitas model"],
      jawab: "Hasil simulasi live dashboard (cuaca 2024, tanam 1 Maret, parameter default, skrip panas aktif):\n- M0 — 7,87 t/ha · 53 HST\n- M1 — 7,52 t/ha · 51 HST\n- M2 — 7,30 t/ha · 50 HST\n- M3 — 7,93 t/ha · 49 HST\n- M4 — 6,51 t/ha · 46 HST\n\nSatuan ton/ha polong segar (kadar air 90%). Angka laporan/kalibrasi berbeda basis: M0 5,68 · M3 6,19 · M4 5,44 t/ha."
    },
    {
      id: "beda-live-laporan", topik: "hasil", konteks: true,
      judul: "Kenapa angka dashboard beda dengan laporan?",
      kunci: ["beda dengan laporan", "kenapa beda", "kok beda", "beda angka", "5,68", "5.68", "6,19", "6.19", "5,44", "5.44", "laporan", "dokumen", "di laporan", "angka laporan", "berbeda", "selisih angka", "live vs laporan", "angka dashboard beda", "tidak sama dengan laporan", "panduan beda", "beda dengan bps", "tidak sama dengan bps", "5,75", "5.75", "angka panduan"],
      jawab: "Ada dua basis angka yang sama-sama benar:\n- **Dashboard live (7,87 · 7,52 · 7,30 · 7,93 · 6,51 t/ha)** — menghitung ulang cuaca 2024 bawaan dengan parameter default (RUE 1,8 g/MJ, tanpa geser tanam) dan lima skenario M0–M4.\n- **Laporan/kalibrasi (M0 5,68 · M3 6,19 · M4 5,44 t/ha)** — memakai model terkalibrasi ke data BPS (RUE 1,52 g/MJ, geser tanam 3 hari) pada tahun-tahun pengujian; contohnya prediksi 2024 = 5,75 t/ha vs BPS 7,00 t/ha.\n\nJadi wajar kalau angkanya beda: yang satu simulasi parameter default atas cuaca 2024, yang lain model terkalibrasi atas data historis BPS."
    },
    {
      id: "tren-skenario", topik: "hasil", konteks: true, tab: { href: "index.html#dashboard", label: "Buka Dashboard" },
      judul: "Kenapa hasil antarskenario tidak monoton?",
      kunci: ["tren", "tidak monoton", "naik turun", "urutan hasil", "kenapa naik turun", "pola hasil", "kenapa m2 lebih rendah", "kenapa tidak makin turun", "pengaruh co2", "efek co2", "peran co2", "pengaruh karbon"],
      jawab: "Hasil antarskenario tidak monoton karena ada dua gaya berlawanan:\n- **Pemanasan** menurunkan hasil: umur lebih pendek, cekaman panas, defisit air (WDF turun).\n- **CO2 lebih tinggi** menaikkan RUE (+0,075%/ppm) dan efisiensi air (Kc −0,030%/ppm).\n\nDi M1–M2 pemanasan masih dominan (7,52 → 7,30 t/ha); di M3 efek CO2 sempat mengungguli pemanasan (7,93 t/ha); di M4 pemanasan ekstrem menang (6,51 t/ha). Semua angka live untuk cuaca 2024."
    },
    {
      id: "bps", topik: "hasil",
      judul: "Data BPS Magelang dan acuan 7,00 t/ha",
      kunci: ["bps", "produktivitas bps", "data bps", "6.400", "6400", "914 ha", "7,00", "7.00", "7 ton", "produktivitas magelang", "acuan bps", "produksi magelang", "target bps", "produktivitas bps magelang", "data produktivitas"],
      jawab: "Data BPS 2024 untuk Kabupaten Magelang: produksi **6.400,4 ton** dari **914 ha** → rata-rata **7,00 t/ha** (`target_bps_segar = 7,00`).\n\nData produktivitas BPS per tahun dipakai untuk kalibrasi dan validasi model: mis. 2011 6,18 · 2014 5,75 · 2022 6,80 · 2024 7,00 t/ha; tahun 2023 tercatat 11,79 t/ha dan ditandai outlier."
    },

    /* ======================= KALIBRASI & VALIDASI ======================= */
    {
      id: "kalibrasi-apa", topik: "kalibrasi", tab: { href: "index.html#kalib", label: "Buka Kalibrasi & Validasi" },
      judul: "Apa itu kalibrasi?",
      kunci: ["kalibrasi", "apa itu kalibrasi", "kalibrasi itu apa", "kenapa perlu kalibrasi", "mengapa dikalibrasi", "proses kalibrasi", "yang dikalibrasi", "kalibrasi model", "kalibrasi dan validasi", "kalibrasi validasi", "kenapa kalibrasi"],
      jawab: "**Kalibrasi** adalah menyetel parameter proses agar prediksi model cocok dengan data produktivitas BPS. Model hanya menyetel dua hal:\n- RUE → **1,52 g/MJ**\n- geser tanam (offset) → **3 hari**\n\nTahun kalibrasi: 2011, 2015, 2016, 2017, 2019, 2021 (n = 6). Tahun validasi: 2014, 2018, 2022 (n = 3). Tahun outlier: 2020 dan 2023 (tidak dipakai).\n\nTujuannya agar error model terhadap data lapangan sekecil mungkin tanpa menambah banyak parameter."
    },
    {
      id: "metrik-akurasi", topik: "kalibrasi", tab: { href: "index.html#kalib", label: "Buka Kalibrasi & Validasi" },
      judul: "RMSE, R², dan metrik akurasi",
      kunci: ["rmse", "mae", "r2", "r kuadrat", "koefisien determinasi", "nrmse", "metrik kalibrasi", "akurasi model", "galat", "nilai d", "willmott", "seberapa akurat", "tingkat akurasi", "error model", "metrik akurasi", "berapa rmse"],
      jawab: "Metrik utama (dari `test_calib.cjs`):\n- **Kalibrasi (n = 6):** RMSE 0,2555 t/ha · MAE 0,2061 · R² 0,633 · d Willmott 0,919 · galat 3,38% · NRMSE 4,30%\n- **Validasi out-of-sample (n = 3):** RMSE 0,1954 · MAE 0,1901 · R² 0,835 · d 0,940 · galat 3,16%\n- **LOO-CV (n = 6):** RMSE 0,3030 · MAE 0,2353 · R² 0,483 · d 0,892 · galat 3,86%\n\nSemua satuan t/ha. RMSE 0,25 t/ha berarti selisih khas prediksi sekitar 0,25 ton dari data BPS."
    },
    {
      id: "validasi", topik: "kalibrasi",
      judul: "Validasi out-of-sample (2014, 2018, 2022)",
      kunci: ["validasi", "tahun validasi", "metrik validasi", "hasil validasi", "out of sample", "2014 2018 2022", "validasi model", "uji validasi", "out-of-sample", "validasi out of sample"],
      jawab: "**Validasi out-of-sample** memakai 3 tahun yang tidak masuk kalibrasi: **2014, 2018, 2022** (dipilih berstrata, satu dari tiap sepertiga produktivitas). Hasilnya: RMSE 0,1954 t/ha · MAE 0,1901 · R² 0,835 · d 0,940 · galat 3,16% (n = 3).\n\nKarena hanya 3 titik, angka ini optimistis dan harus dibaca bersama LOO-CV (RMSE 0,3030 · R² 0,483)."
    },
    {
      id: "loo", topik: "kalibrasi",
      judul: "LOO-CV (leave-one-out)",
      kunci: ["loo", "leave one out", "leave-one-out", "loocv", "cross validation", "cross-validation", "validasi silang", "uji batas", "kenapa loo", "r2 loo", "rmse loo", "apa itu loo"],
      jawab: "**LOO-CV (leave-one-out)** menguji model dengan melatih ulang pada 5 tahun kalibrasi lalu menguji tahun yang ditinggalkan, untuk 6 tahun. Hasil: **RMSE 0,3030 t/ha · MAE 0,2353 · R² 0,483 · d 0,892 · galat 3,86%**.\n\nLOO lebih rendah dari validasi (R² 0,483 vs 0,835) karena cakupannya lebih luas dan lebih jujur sebagai uji batas. Dengan n kecil, satu tahun ekstrem sangat memengaruhi metrik."
    },
    {
      id: "kenapa-r2-loo", topik: "kalibrasi",
      judul: "Kenapa R² LOO lebih kecil dari R² validasi?",
      kunci: ["kenapa r2 loo", "r2 loo kecil", "r2 loo lebih kecil", "loo lebih jelek", "loo rendah", "kenapa loo lebih rendah", "r2 validasi lebih tinggi", "beda r2 loo dan validasi", "r2 loo", "r2 validasi"],
      jawab: "Karena **validasi hanya 3 tahun** yang dipilih berstrata (2014, 2018, 2022) dengan rentang sempit sehingga R² tampak tinggi (0,835). **LOO memakai 6 tahun kalibrasi** (2011, 2015, 2016, 2017, 2019, 2021) dan setiap tahun diuji dengan model yang tidak pernah melihat tahun itu — lebih banyak variasi dan lebih ketat, sehingga R² turun ke 0,483.\n\nKedua angka benar untuk tujuan berbeda: validasi menunjukkan kinerja pada tahun serupa, LOO menunjukkan batas bawah kejujuran model."
    },
    {
      id: "outlier", topik: "kalibrasi",
      judul: "Outlier 2020 dan 2023",
      kunci: ["outlier", "pencilan", "2020", "2023", "kenapa tidak dipakai", "tahun ekstrem", "anomali", "tidak masuk kalibrasi", "data aneh", "kenapa 2020", "kenapa 2023"],
      jawab: "Tahun **2020 dan 2023** ditandai sebagai outlier karena berada jauh dari pola: 2020 observasi 5,16 t/ha vs prediksi 6,43; 2023 observasi 11,79 t/ha vs prediksi 4,88 (galat 58,6%). Keduanya dikeluarkan dari kalibrasi dan validasi agar tidak menyeret parameter, tetapi tetap dilaporkan sebagai keterbatasan.\n\nModel dengan RMSE 0,26 t/ha memang belum mampu menjelaskan lonjakan tahun ekstrem seperti 2023."
    },
    {
      id: "split", topik: "kalibrasi",
      judul: "Pembagian tahun kalibrasi dan validasi",
      kunci: ["berstrata", "strata", "split", "pembagian tahun", "27 split", "84 split", "kenapa 2014 2018 2022", "cara memilih tahun", "uji kestabilan", "kombinasi split", "pembagian kalibrasi"],
      jawab: "Tahun validasi dipilih **berstrata**: tahun-tahun diurutkan dari produktivitas rendah ke tinggi lalu dibagi tiga sepertiga, dan satu tahun diambil dari tiap sepertiga → 2014, 2018, 2022. Ini mencegah validasi hanya memuat tahun mudah.\n\nUji kestabilan dilakukan dengan 27 split berstrata dan 84 semua split; LOO-CV dipakai sebagai uji batas."
    },
    {
      id: "interpretasi-rmse", topik: "kalibrasi",
      judul: "Apakah RMSE 0,26 t/ha sudah bagus?",
      kunci: ["rmse bagus", "bagus tidak", "apakah bagus", "interpretasi", "cukup baik", "akurasi bagus", "galat 3,38", "0,25 t/ha", "0,26 t/ha", "artinya", "rmse kecil", "arti rmse", "seberapa bagus"],
      jawab: "RMSE 0,26 t/ha dan galat rata-rata 3,38% berarti selisih khas prediksi terhadap data BPS sekitar 3–4% dari hasil. Untuk simulasi berbasis cuaca, itu **cukup baik**, tetapi tetap ada ketidakpastian.\n\nInterval prediksi 95% untuk rata-rata tahun validasi adalah 6,21 ± 0,84 t/ha (5,37–7,06). Jadi hasil simulasi sebaiknya dibaca sebagai rentang, bukan angka tunggal yang pasti."
    },
    {
      id: "pi-95", topik: "kalibrasi",
      judul: "Interval prediksi 95%",
      kunci: ["interval prediksi", "interval kepercayaan", "pi 95", "ketidakpastian", "selang", "batas atas bawah", "prediksi 95", "uncertainty", "6,21", "6.21", "selang kepercayaan", "interval 95"],
      jawab: "**Interval prediksi 95%** untuk rata-rata prediksi tahun validasi: **6,214 ± 0,841 t/ha → 5,37–7,06 t/ha**, dihitung dengan t = 2,776 (df = 4) dan RMSE_LOO = 0,3030.\n\nIni menunjukkan ketidakpastian dari RMSE out-of-sample; makin banyak tahun kalibrasi, intervalnya bisa makin sempit."
    },
    {
      id: "forward", topik: "kalibrasi",
      judul: "Validasi maju dan prakiraan ex-ante",
      kunci: ["validasi maju", "forward", "latih sebelum", "forecast maju", "ex ante", "ex-ante", "prakiraan ke depan", "uji maju", "prakiraan iklim normal", "tanpa cuaca tahun uji", "prakiraan ex ante"],
      jawab: "**Validasi maju** melatih model hanya dengan tahun-tahun sebelum tahun uji: 2017, 2019, 2021 dengan n latih 3–5. Hasilnya RMSE 0,1007 t/ha · MAE 0,0938 · R² 0,952 · d 0,986 — sangat baik, tetapi hanya 3 tahun dan tahun-tahun tersebut relatif dekat.\n\nSebaliknya **prakiraan iklim normal ex-ante** (tanpa cuaca tahun uji) jauh lebih buruk: RMSE 2,13 t/ha · galat 37,5%. Model cocok untuk skenario relatif, belum untuk prakiraan hasil absolut sebelum musim."
    },
    {
      id: "varian", topik: "kalibrasi",
      judul: "Uji varian dan pembanding baseline",
      kunci: ["uji varian", "model alternatif", "kovariat", "tambah variabel", "tahun sebagai variabel", "luas", "hujan musim", "klimatologi", "persistence", "baseline", "skill", "pembanding", "lebih baik dari", "uji varian model"],
      jawab: "Uji varian LOO-CV (RMSE t/ha): proses **0,303** · bias 0,308 · linear 0,321 · hujan 0,304 · luas 0,295 · tahun 0,387 · klimatologi 0,506 · persistence 0,920 · rata-rata 3 tahun 0,643.\n\nModel proses dipilih karena sederhana dan tidak overfit; variabel tahun justru memburuk, sedangkan luas hanya unggul marginal (0,295 vs 0,303). Dibanding baseline klimatologi, RMSE turun ~40%, tetapi uji pasangan p = 0,23 (n kecil) — perbaikannya belum signifikan secara statistik."
    },
    {
      id: "risiko-30", topik: "kalibrasi",
      judul: "Risiko iklim 30 tahun (1996–2025)",
      kunci: ["30 tahun", "1996", "2025", "risiko iklim", "rentang hasil", "distribusi hasil", "p10", "persentil", "median", "simulasi 30", "simulasi bukan validasi", "sebaran hasil", "p90"],
      jawab: "Simulasi 30 tahun (1996–2025) memberi gambaran sebaran hasil: rata-rata **5,92 t/ha**, simpangan baku 0,97, min 2,86, p10 4,56, median 6,11, p90 6,94, maks 7,29. Tahun 2020 dan 2023 tetap menjadi outlier.\n\nIni simulasi berbasis iklim, bukan validasi langsung terhadap BPS — gunanya melihat risiko tahun buruk."
    },
    {
      id: "geser-3-hari", topik: "kalibrasi",
      judul: "Kenapa ada geser tanam 3 hari?",
      kunci: ["geser 3 hari", "offset 3", "3 hari", "kenapa geser tanam", "kenapa digeser", "offset tanam", "selisih tanggal tanam", "geser tanam 3", "offset", "geser tanam"],
      jawab: "Kalibrasi menyetel **geser tanam (offset) 3 hari** bersama RUE 1,52 g/MJ. Artinya model paling cocok dengan data BPS bila tanggal tanam digeser 3 hari dari asumsi awal — kemungkinan karena data fenologi/laporan lapangan tidak mencatat tanggal tanam persis sama.\n\nNilai ini adalah hasil optimasi kalibrasi, bukan angka yang diketik manual."
    },
    {
      id: "kenapa-2024", topik: "kalibrasi",
      judul: "Kenapa 2024 tidak dipakai untuk kalibrasi?",
      kunci: ["kenapa 2024", "2024 tidak", "tahun 2024", "kenapa tidak pakai 2024", "data 2024 tidak", "2024 masuk", "2024 kalibrasi", "knapa 2024 tidak dipakai"],
      jawab: "Tahun **2024 tidak termasuk** daftar tahun kalibrasi (2011, 2015, 2016, 2017, 2019, 2021) maupun validasi (2014, 2018, 2022) pada mesin kalibrasi. Data 2024 (prediksi terkalibrasi 5,75 t/ha vs BPS 7,00 t/ha) dipakai sebagai pembanding, sedangkan cuaca 2024 menjadi dataset demo dashboard (`weather_data.js`).\n\nDengan memisahkan tahun demo dari tahun kalibrasi/validasi, klaim akurasi tidak tercampur dengan data yang dipakai menyetel model."
    },

    /* ======================= ADAPTASI & EKONOMI ======================= */
    {
      id: "penyelamatan", topik: "adaptasi", tab: { href: "index.html#rescue", label: "Buka Penyelamatan Panen" },
      judul: "Modul penyelamatan panen dan tiga tuas",
      kunci: ["penyelamatan panen", "paket adaptasi", "paket penyuluh", "tiga tuas", "tuas", "16 kombinasi", "kombinasi tuas", "modul adaptasi", "adaptasi", "paket penyelamat", "mode penyelamatan"],
      jawab: "Tab **Penyelamatan Panen** punya tiga tuas interaktif + bonus PHT:\n- Tuas 1 — Mulsa jerami + guludan kontur\n- Tuas 2 — Pupuk P tepat jam biologis (sinkron TU 76 °C·hari)\n- Tuas 3 — Irigasi kritis saat berbunga\n- Bonus — PHT hayati\n\nAda 16 kombinasi tuas yang diurutkan dari pendapatan bersih; baseline konvensional: mulsa bekas 1,5 th + P 58 kg kaku 21 HST + tanpa irigasi/PHT. Semua dihitung ulang seketika."
    },
    {
      id: "mulsa", topik: "adaptasi",
      judul: "Mulsa jerami + guludan kontur",
      kunci: ["mulsa", "jerami", "guludan", "kontur", "mulsa jerami", "pakai mulsa", "efek mulsa", "mulsa dan guludan"],
      jawab: "**Mulsa jerami + guludan kontur** (Susiawan et al. 2018; Utami 2001): limpasan 35% → 12,6%; evaporasi tanah U 12 → 7,5 mm; α 5,08 → 3,15; suhu mikro −0,40 °C; pencucian P 19,5% → 1,5%.\n\nEfeknya pada hasil dan ekonomi dihitung langsung di tab Penyelamatan Panen, termasuk penghematan air dan penurunan risiko."
    },
    {
      id: "pupuk-p", topik: "adaptasi",
      judul: "Pupuk P dan jadwal sinkron",
      kunci: ["pupuk p", "fosfor", "p2o5", "dosis p", "pupuk fosfat", "97,9", "dosis optimum", "sinkron", "jam biologis", "pupuk kandang", "dosis pupuk", "kebutuhan pupuk"],
      jawab: "Respons buncis terhadap **pupuk P** didekati kurva kuadratik y = −0,2749x² + 53,827x − 616,43 (Nuryani et al. 2019) dengan optimum **97,9 kg P2O5/ha**; dosis UI dibatasi 58–133 kg/ha.\n\nJadwal aplikasi: kaku 21 HST, kaku 14 HST, atau **sinkron TU 76 °C·hari** (awal fase 2) yang efisiensinya lebih tinggi karena mengikuti umur tanaman, bukan kalender. Ada juga pencucian P oleh runoff; mulsa menekannya."
    },
    {
      id: "irigasi-presisi", topik: "adaptasi",
      judul: "Irigasi presisi di modul adaptasi",
      kunci: ["irigasi presisi", "irigasi tetes", "tetes", "6,5 mm", "irigasi kritis", "irigasi berbunga", "irigasi hemat", "irigasi", "siram", "penyiraman", "pengairan"],
      jawab: "**Irigasi presisi** di modul adaptasi: tetes **6,5 mm/hari** hanya pada fase 3–4 (bunga–polong) saat simpanan air tanah < 45% air tersedia (TLP + 0,45·(KL−TLP)) · Zr (Servina 2019; FAO-56).\n\nBerbeda dengan protokol skenario **what-if** yang bisa dihitung bot: SI-A (40 mm tiap 8 hari sejak 30 HST, total 120 mm → 8,66 t/ha) dan SI-B (100 mm x 3 sejak awal bunga, total 300 mm → 8,50 t/ha)."
    },
    {
      id: "pht", topik: "adaptasi",
      judul: "PHT hayati dan hama",
      kunci: ["pht", "pengendalian hama", "hama", "penyakit", "opt", "hayati", "musuh alami", "penyemprotan", "insektisida", "hama dan penyakit", "serangga", "organisme pengganggu"],
      jawab: "**PHT hayati** (Pengendalian Hama Terpadu) di modul adaptasi menekan tekanan organisme pengganggu (OPT): penalti 0,015·(T−25) saat T > 25 °C ditambah 0,04 saat curah hujan > 25 mm, dengan faktor pengurang 0,20 (asumsi modul adaptasi).\n\nCatatan penting: model utama **tidak** menyimulasikan populasi hama/penyakit tertentu — PHT hanya tuas pengurang tekanan di modul adaptasi. Kalau ditanya siklus hama spesifik, itu di luar cakupan model."
    },
    {
      id: "ekonomi", topik: "adaptasi", tab: { href: "index.html#rescue", label: "Buka Penyelamatan Panen" },
      judul: "Analisis ekonomi usahatani",
      kunci: ["ekonomi", "biaya", "pendapatan", "harga jual", "harga default", "asumsi harga", "untung", "rugi", "profit", "analisis usaha", "ambang jatuh", "1.000.000", "tumpangsari", "monokultur", "net income", "1.026.741", "215.000", "analisis ekonomi", "biaya usahatani"],
      jawab: "Modul ekonomi memakai acuan usaha tani contoh 782 m² (Ali et al. 2025): biaya dasar **monokultur Rp1.026.741** dan **tumpangsari Rp1.148.810** per musim; paket adaptasi Rp215.000; ambang jatuh Rp1.000.000/musim; harga default **Rp5.000/kg**. Semua angka diskalakan ke luas lahan pengguna.\n\nDari situ dihitung pendapatan bersih, peluang jatuh di bawah ambang (Monte Carlo 500 undian), dan proyeksi skala kabupaten (914 ha vs kuota BPS 6.400,4 ton)."
    },
    {
      id: "monte-carlo", topik: "adaptasi",
      judul: "Monte Carlo risiko",
      kunci: ["monte carlo", "simulasi risiko", "peluang", "probabilitas", "p5", "persentil 5", "seed 450", "undian", "risiko", "peluang rugi", "peluang jatuh", "500 simulasi", "monte"],
      jawab: "**Monte Carlo risiko** menjalankan 500 undian galat acak (normal, seed 450, deterministik) dengan galat hasil ±18% untuk praktik konvensional dan ±12% untuk paket adaptasi (Keil et al. 2009; besaran galat = asumsi).\n\nYang dilaporkan: peluang pendapatan bersih jatuh di bawah ambang Rp1.000.000/musim, rata-rata pendapatan, dan persentil-5 (skenario buruk)."
    },

    /* ======================= KELAYAKAN TANAM ======================= */
    {
      id: "kelayakan-tanam", topik: "tanam", tab: { href: "index.html#tanam", label: "Buka Kelayakan Tanam" },
      judul: "Skor kelayakan tanam",
      kunci: ["kelayakan tanam", "skor kelayakan", "skor harian", "kapan tanam", "tanggal tanam", "waktu tanam", "sangat cocok", "kurang cocok", "tidak cocok", "skor mingguan", "rekomendasi tanam", "kapan mulai tanam", "skor tanam"],
      jawab: "Tab **Kelayakan Tanam** memberi skor harian (0–100): 0,45 suhu + 0,25 hujan + 0,20 RH + 0,10 angin.\n- Suhu optimum 18–26 °C; Tmax > 32 °C dibatasi 45 (risiko gugur bunga).\n- Hujan ideal ≤ 5 mm/hari; 5–20 sedang; > 40 mm berat.\n- RH optimum 60–85%; angin ideal ≤ 20 km/jam.\n\nSkor mingguan = rata-rata skor harian dikoreksi total hujan 7 hari (kurang dari 10 mm: −15; 60–120 mm: −5; lebih dari 120 mm: −12; lebih dari 150 mm: −20). Kategori: ≥ 80 Sangat Cocok · 60–79 Cocok · 40–59 Kurang Cocok · < 40 Tidak Cocok.\n\nSumber cuaca skor: **Open-Meteo Seasonal Forecast API** (ECMWF SEAS5 ensemble mean, 215 hari ≈ 7 bulan). Skor/verdict mingguan memakai 7 hari pertama (ditampilkan di kartu, grafik, dan tabel); tabel & CSV memuat seluruh 215 hari. Proyeksi panen memakai seluruh 215 hari forecast sampai matang — tanpa klimatologi lanjutan. Forecast musiman belum dikoreksi bias."
    },
    {
      id: "proyeksi-forecast", topik: "tanam", tab: { href: "index.html#tanam", label: "Buka Kelayakan Tanam" },
      judul: "Proyeksi panen bila tanam hari ini",
      kunci: ["proyeksi panen", "proyeksi bila tanam", "proyeksi tanam hari ini", "prediksi hasil hari ini", "proyeksi hari ini", "estimasi produksi", "prediksi panen", "proyeksi bila tanam hari ini"],
      jawab: "Panel **Proyeksi panen bila tanam hari ini** memakai **Open-Meteo Seasonal Forecast API** (ECMWF SEAS5 ensemble mean, 215 hari ≈ 7 bulan) — seluruhnya forecast, tanpa klimatologi lanjutan — lalu menjalankan model sampai matang (972 °C·hari). Estimasi produksi = hasil polong segar model (ton/ha) x luas lahan Anda, dibanding produktivitas Anda tahun 2024 x luas yang sama.\n\nCatatan: SEAS5 mentah belum dikoreksi bias dan beresolusi area 36 km; hasilnya dukungan keputusan, bukan jaminan — selalu padukan dengan pengamatan lapangan."
    },
    {
      id: "saran-otomatis", topik: "tanam", tab: { href: "index.html#rescue", label: "Buka Penyelamatan Panen" },
      judul: "Saran tuas otomatis",
      kunci: ["saran otomatis", "rekomendasi tuas", "saran tuas", "kapan mulsa on", "kapan irigasi on", "toggle otomatis", "saran paket", "saran adaptasi", "kapan mulsa disarankan", "mulsa disarankan", "kapan mulsa", "kapan irigasi disarankan", "irigasi disarankan", "kapan pht", "pht disarankan", "kapan pakai mulsa", "kapan pakai irigasi", "kapan pakai pht"],
      jawab: "Aturan saran otomatis modul penyelamatan panen (asumsi) dari statistik 7 hari pertama forecast musiman:\n- Mulsa jerami ON bila hujan 7 hari < 20 mm (kering), > 120 mm (erosi), atau ada Tmax > 32 °C.\n- Irigasi kritis ON bila hujan 7 hari < 25 mm.\n- PHT hayati ON bila ada Tmax > 32 °C atau RH rerata > 85% dengan hujan > 60 mm.\n- Pupuk P selalu disarankan sinkron TU-76 dengan dosis optimum 97,9 kg/ha."
    },
    {
      id: "tanam-lebih-awal", topik: "tanam",
      judul: "Menggeser tanggal tanam",
      kunci: ["tanam lebih awal", "tanam maju", "tanam lebih lambat", "tanam mundur", "pindah tanggal tanam", "tunda tanam", "majukan tanam", "mundurkan tanam", "geser tanggal tanam", "ubah tanggal tanam"],
      jawab: "Ada dua hal berbeda:\n- **Kalibrasi** menemukan geser tanam optimal **3 hari** untuk menyelaraskan model dengan data BPS.\n- **What-if tanggal tanam** bisa dihitung bot: mis. tanam mundur 15 hari → hasil turun (5,62 t/ha, WDF 0,747); mundur 7 hari → 8,40 t/ha; tanam lebih awal dari 1 Maret tidak bisa dihitung karena data cuaca bawaan mulai 1 Maret 2024.\n\nCoba tanyakan langsung, misalnya 'kalau tanam mundur 15 hari?' atau 'kalau tanam 1 April?'."
    },

    /* ======================= KETERBATASAN & VIVA ======================= */
    {
      id: "kelebihan-model", topik: "keterbatasan",
      judul: "Apa kelebihan model ini?",
      kunci: ["kelebihan model", "kelebihan", "keunggulan model", "keunggulan", "kekuatan model", "kekuatan", "apa kelebihannya", "apa keunggulannya", "kelebihan model ini", "keunggulan model ini", "kenapa model ini bagus", "mengapa model ini bagus", "model ini bagus", "kelebihan simulator", "kelebihan aplikasi", "nilai plus model", "plus model", "keunggulan simulator", "kenapa pilih model ini", "mengapa pakai model ini", "kelebihan pendekatan", "keunggulan pendekatan", "model ini lebih baik"],
      jawab: "Kelebihan utama model simulasi buncis ini:\n- **Berbasis proses & transparan**: bukan machine learning kotak hitam — pertumbuhan dihitung dari Thermal Unit 972 °C·hari, neraca air (FAO-56, WDF), RUE 1,52 g/MJ, partisi asimilat, dan cekaman panas. Setiap angkanya bisa ditelusuri dan diaudit.\n- **Teruji terhadap data BPS**: kalibrasi n=6 (RMSE 0,2555 t/ha; R² 0,633; galat 3,38%), validasi n=3 (RMSE 0,1954; R² 0,835; galat 3,16%), LOO-CV (RMSE 0,3030; R² 0,483; galat 3,86%), dan validasi maju (RMSE 0,1007; R² 0,952).\n- **Mengalahkan baseline**: di LOO, RMSE model proses 0,303 vs klimatologi 0,506, persistence 0,920, dan rata-rata 3 tahun 0,643. (Uji pasangan p=0,23 — belum signifikan statistik karena sampel kecil.)\n- **Responsif untuk eksplorasi skenario**: M0–M4, what-if suhu/CO₂/tanggal tanam/irigasi, 16 kombinasi tuas adaptasi, ekonomi, dan risiko Monte Carlo 500 undian.\n- **Ringan, deterministik, dan offline**: hasil konsisten (selisih numerik ~10⁻¹⁴), inti model tanpa API key maupun internet, serta memakai data 30 tahun (1996–2025).\n\nKelebihan ini tetap perlu dibaca bersama keterbatasan model (satu lokasi, sampel tahun kecil, hama belum dimodelkan). Hasilnya dukungan keputusan, bukan jaminan panen."
    },
    {
      id: "keterbatasan", topik: "keterbatasan",
      judul: "Apa keterbatasan model?",
      kunci: ["keterbatasan", "kelemahan", "kekurangan", "limitasi", "batasan model", "batasan", "kritik", "saran pengembangan", "apa kekurangannya", "kelebihan dan kekurangan", "risiko model", "keterbatasan model", "kelemahan model"],
      jawab: "Keterbatasan yang perlu diakui:\n- **Satu lokasi**: parameter terkalibrasi untuk Magelang (ERA5-Land, 450 mdpl); belum divalidasi multi-lokasi.\n- **Tahun kalibrasi sedikit**: 6 tahun; LOO R² hanya 0,48 sehingga ketidakpastian nyata.\n- **Zona akar konstan** 300 mm dan limpasan tetap 35% (asumsi), bukan dinamika akar/erosi.\n- **Hama & penyakit tidak dimodelkan** secara eksplisit (hanya tuas PHT di adaptasi).\n- **Kadar air polong 90% konstan** (asumsi konversi).\n- **Prakiraan absolut ex-ante lemah** (galat 37,5%); model lebih andal untuk perbandingan skenario relatif.\n- Hasil adalah dukungan keputusan, bukan jaminan panen."
    },
    {
      id: "hama-model", topik: "keterbatasan",
      judul: "Apakah model memodelkan hama dan penyakit?",
      kunci: ["apakah ada hama", "memodelkan hama", "tikus", "belalang", "ulat", "kutu", "virus", "jamur", "layu", "hama spesifik", "apakah model menghitung hama", "penyakit tanaman", "siklus hama", "apakah hama dimodelkan"],
      jawab: "Tidak. Model utama **tidak memodelkan hama atau penyakit secara eksplisit** — tidak ada populasi hama, siklus penyakit, atau kehilangan hasil akibat serangan. Satu-satunya kaitan adalah tuas **PHT hayati** di modul adaptasi yang menekan tekanan OPT secara agregat (asumsi).\n\nKalau dosen menanyakan ini, jawaban jujurnya: hama/penyakit berada di luar lingkup model dan menjadi salah satu keterbatasan."
    },
    {
      id: "lokasi-lain", topik: "keterbatasan",
      judul: "Bisa dipakai di daerah lain?",
      kunci: ["lokasi lain", "tempat lain", "daerah lain", "luar magelang", "generalisasi", "dipakai di daerah", "pindah lokasi", "skala nasional", "multi lokasi", "validasi multi lokasi", "model bisa dipakai di", "kabupaten lain", "kota lain", "daerah lain bisa"],
      jawab: "Parameter dan kalibrasi model dikhususkan untuk **Kabupaten Magelang** (Lat −7,731; Alt 450 mdpl; data ERA5-Land; kalibrasi ke BPS Magelang). Secara teknis model bisa dijalankan dengan data cuaca dan parameter lokasi lain, tetapi **belum ada validasi multi-lokasi**, sehingga hasilnya belum bisa diklaim berlaku umum untuk daerah lain.\n\nIni salah satu keterbatasan yang perlu disebut saat presentasi."
    },
    {
      id: "jaminan", topik: "keterbatasan",
      judul: "Apakah hasilnya jaminan?",
      kunci: ["pasti benar", "jaminan", "jaminan hasil", "bisa dijadikan patokan", "langsung dipakai petani", "dukungan keputusan", "bukan jaminan", "akurasi untuk petani", "apakah bisa dipercaya", "apakah hasilnya akurat", "rekomendasi ke petani", "bisa dipakai petani", "kepastian hasil"],
      jawab: "Hasil model adalah **dukungan keputusan, bukan jaminan hasil panen**. Ketidakpastiannya nyata: RMSE out-of-sample ~0,26–0,30 t/ha, interval prediksi 95% ±0,84 t/ha, dan tahun ekstrem seperti 2020/2023 belum tertangkap.\n\nKarena itu hasil simulasi selalu perlu dipadukan dengan pengamatan lapangan dan rekomendasi penyuluh setempat."
    }
  ];

  /* ---------------- angka acuan ---------------- */
  var acuan = {
    live: { M0: 7.87, M1: 7.52, M2: 7.30, M3: 7.93, M4: 6.51 },
    laporan: { M0: 5.68, M3: 6.19, M4: 5.44 },
    konteks: "Dashboard menghitung ulang cuaca 2024 bawaan dengan parameter default: M0 7,87 · M4 6,51 t/ha. Laporan memakai model terkalibrasi ke data BPS (RUE 1,52 g/MJ, geser tanam 3 hari): M0 5,68 · M3 6,19 · M4 5,44 t/ha. Keduanya benar untuk basis yang berbeda."
  };

  return { topik: topik, populer: populer, entri: entri, acuan: acuan };
});
