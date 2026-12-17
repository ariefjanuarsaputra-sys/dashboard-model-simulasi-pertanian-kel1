/* ============================================================================
 * OTAK ASISTEN TANYA MODEL BUNCIS MAGELANG
 * ----------------------------------------------------------------------------
 * Tiga lapis jawaban:
 *   1. Basis pengetahuan (tanya-kb.js) — pencocokan kata kunci + sinonim.
 *   2. What-if terhitung — menjalankan sim_engine.js live di browser untuk
 *      tuas: suhu, CO2, tanggal tanam, dan irigasi.
 *   3. Fallback jujur — tidak mengarang; menyarankan topik terdekat.
 *
 * Tanpa jaringan / API. UMD: browser -> window.TanyaBrain, Node -> module.exports.
 * ========================================================================== */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root, require("./sim_engine.js"));
  } else {
    root.TanyaBrain = factory(root, root);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, api) {
  "use strict";

  var KB = root.TANYA_KB || (typeof require === "function" ? require("./tanya-kb.js") : null);
  if (!KB) throw new Error("TanyaBrain: tanya-kb.js belum dimuat.");

  var AMBANG = 2.0;           // skor minimum satu kata kunci spesifik (2.0) / dua kata (3.1)
  var T0 = Date.UTC(2024, 2, 1); // tanggal tanam default: 1 Maret 2024
  var CO2_DASAR = 402;
  var HST_DASAR = null;

  /* ======================================================================
   * [1] NORMALISASI & PENCARIAN BASIS PENGETAHUAN
   * ==================================================================== */
  var SUB = "₀₁₂₃₄₅₆₇₈₉";

  function gantiSubskrip(c) { return String(SUB.indexOf(c)); }

  function normal(teks) {
    var s = String(teks == null ? "" : teks).toLowerCase();
    s = s.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, gantiSubskrip);
    s = s.replace(/²/g, "2").replace(/³/g, "3");
    s = s.replace(/\bco\s*2\b/g, "co2")
         .replace(/\bfao\s*[- ]?\s*56\b/g, "fao56")
         .replace(/\br\s*2\b/g, "r2")
         .replace(/\bp\s*2\s*o\s*5\b/g, "p2o5");
    return s.replace(/[^a-z0-9]+/g, " ").trim();
  }

  function tokenCocok(qt, kt) {
    if (qt === kt) return true;
    if (kt.length >= 5 && (qt.indexOf(kt) === 0 || qt.slice(-kt.length) === kt)) return true;
    if (qt === kt + "nya" || qt === "di" + kt) return true;
    return false;
  }

  function cocokFrasa(qt, kt) {
    if (!kt.length || kt.length > qt.length) return false;
    for (var i = 0; i + kt.length <= qt.length; i++) {
      var ok = true;
      for (var j = 0; j < kt.length; j++) {
        if (!tokenCocok(qt[i + j], kt[j])) { ok = false; break; }
      }
      if (ok) return true;
    }
    return false;
  }

  var _idx = null;
  function indeks() {
    if (_idx) return _idx;
    _idx = KB.entri.map(function (e) {
      var kunci = e.kunci.map(function (k) {
        return normal(k).split(" ").filter(Boolean);
      }).filter(function (a) { return a.length > 0; });
      return { e: e, kunci: kunci };
    });
    return _idx;
  }

  function cariKB(teks) {
    var qt = normal(teks).split(" ").filter(Boolean);
    var kandidat = [];
    if (qt.length) {
      indeks().forEach(function (item) {
        var skor = 0, cocok = 0;
        for (var i = 0; i < item.kunci.length; i++) {
          var kt = item.kunci[i];
          if (cocokFrasa(qt, kt)) {
            skor += (2 + 1.1 * (kt.length - 1)) * (item.e.bobot || 1);
            cocok++;
          }
        }
        if (skor > 0) kandidat.push({ entri: item.e, skor: skor, cocok: cocok });
      });
      kandidat.sort(function (a, b) {
        if (b.skor !== a.skor) return b.skor - a.skor;
        if (b.cocok !== a.cocok) return b.cocok - a.cocok;
        return 0;
      });
    }
    var top = kandidat[0] || null;
    // entri smalltalk (bobot 0.6) cukup dengan skor >= 1.0; entri biasa >= AMBANG
    var terpakai = null;
    if (top) {
      if (top.entri.bobot) { if (top.skor >= 1.0) terpakai = top; }
      else if (top.skor >= AMBANG) terpakai = top;
    }
    return {
      entri: terpakai ? terpakai.entri : null,
      skor: terpakai ? terpakai.skor : 0,
      kandidat: kandidat
    };
  }

  function jawabKB(entri) {
    return {
      jenis: "kb",
      id: entri.id,
      judul: entri.judul,
      topik: entri.topik,
      jawab: entri.jawab,
      tab: entri.tab || null,
      konteks: !!entri.konteks
    };
  }

  function jawabEntri(id) {
    for (var i = 0; i < KB.entri.length; i++) {
      if (KB.entri[i].id === id) return jawabKB(KB.entri[i]);
    }
    return null;
  }

  /* ======================================================================
   * [2] PENGURAI WHAT-IF
   * ==================================================================== */
  var BULAN = {
    januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5,
    juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11
  };
  var ANGKA_KATA = {
    satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7,
    delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11
  };

  function rapikanWhatIf(teks) {
    var s = String(teks == null ? "" : teks).toLowerCase();
    s = s.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, gantiSubskrip);
    s = s.replace(/²/g, "2").replace(/³/g, "3");
    s = s.replace(/[\u2013\u2014\u2212]/g, "-");
    s = s.replace(/\bco\s*2\b/g, "co2").replace(/\bp\s*2\s*o\s*5\b/g, "p2o5");
    return s.replace(/\s+/g, " ").trim();
  }

  function adalahHipotetis(teks) {
    var q = rapikanWhatIf(teks);
    return /\b(kalau|kalo|klo|jika|bila|seandainya|andaikan|andaikata|misal|misalnya|what if|seumpama|gimana kalau|bagaimana kalau|bagaimana jika|gimana jika)\b/.test(q);
  }

  function cariSuhu(q) {
    var val = null, idx = -1;

    // (a) angka + satuan derajat / °C
    var m = q.match(/([+-]?\d+(?:[.,]\d+)?)\s*(?:°\s*c?|derajat(?:\s*(?:celsius|celcius|suhu))?)/);
    if (m) {
      val = parseFloat(m[1].replace(",", "."));
      idx = m.index;
    }
    // (b) angka kata + derajat
    if (val === null) {
      var mw = q.match(/\b(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas)\s*(?:derajat|°)/);
      if (mw) { val = ANGKA_KATA[mw[1]]; idx = mw.index; }
    }
    // (c) "suhu +2" / "suhu -2"
    if (val === null) {
      var m2b = q.match(/\b(?:suhu|temperatur)\b[^.]{0,12}?([+-]\s*\d+(?:[.,]\d+)?)/);
      if (m2b) { val = parseFloat(m2b[1].replace(/\s+/g, "").replace(",", ".")); idx = m2b.index; }
    }
    // (d) "suhu naik 2" / "temperatur turun 1,5"
    if (val === null) {
      var m2 = q.match(/\b(?:suhu|temperatur|pemanasan|panas)\b[^.]{0,30}?\b(naik|turun|bertambah|berkurang|meningkat|menurun|lebih panas|lebih dingin|plus|tambah|kurang)\b[^.]{0,20}?\b(\d+(?:[.,]\d+)?)\b/);
      if (m2) {
        val = parseFloat(m2[2].replace(",", "."));
        idx = m2.index;
        if (/turun|berkurang|menurun|lebih dingin|kurang/.test(m2[1])) val = -Math.abs(val);
      }
    }
    if (val === null || !isFinite(val) || val === 0) return null;

    // arah negatif dari konteks (mis. "suhu turun 2 derajat", "minus 2 derajat")
    var ctx = q.slice(Math.max(0, idx - 25), Math.min(q.length, idx + 35));
    if (val > 0 && /\b(turun|berkurang|menurun|lebih dingin|minus|dikurangi|kurang)\b/.test(ctx) &&
        !/\b(naik|tambah|lebih panas|meningkat|plus)\b/.test(ctx)) {
      val = -val;
    }
    if (Math.abs(val) > 8) {
      return { nilai: 0, catatan: "Anomali suhu di luar rentang what-if (−8 sampai +8 °C) tidak dihitung. Sebutkan perubahan relatif, misalnya 'suhu naik 2 °C'." };
    }
    return { nilai: val, idx: idx };
  }

  function cariCO2(q) {
    // delta: "co2 naik 100 ppm"
    var md = q.match(/\b(?:co2|karbon dioksida|karbondioksida)\b[^.]{0,25}?\b(naik|turun|bertambah|berkurang|meningkat|menurun|plus|tambah|kurang)\b[^.]{0,15}?(\d{2,4})\b/);
    if (md) {
      var n = parseInt(md[2], 10);
      var neg = /turun|berkurang|menurun|kurang/.test(md[1]);
      return { nilai: CO2_DASAR + (neg ? -n : n) };
    }
    // absolut: "co2 600", "co2 sebesar 600 ppm"
    var ma = q.match(/\b(?:co2|karbon dioksida|karbondioksida)\b[^.]{0,20}?(\d{3,4})\b/);
    if (ma) return { nilai: parseInt(ma[1], 10) };
    // "600 ppm"
    var mp = q.match(/\b(\d{3,4})\s*ppm\b/);
    if (mp) return { nilai: parseInt(mp[1], 10) };
    return null;
  }

  function cariGeser(q) {
    var adatanam = /\b(tanam|menanam|ditanam|penanaman|tanggal tanam|tgl tanam|waktu tanam|hari tanam)\b/.test(q);

    // (a) tanggal absolut: "tanam 1 april", "tanam awal mei"
    if (adatanam) {
      var nama = null;
      for (var b in BULAN) { if (BULAN.hasOwnProperty(b) && new RegExp("\\b" + b + "\\b").test(q)) { nama = b; break; } }
      if (nama) {
        var mBulan = BULAN[nama];
        var mTgl = q.match(new RegExp("\\b(\\d{1,2})\\s+" + nama + "\\b"));
        var tgl = mTgl ? parseInt(mTgl[1], 10) : 15;
        if (!mTgl) {
          if (/\bawal\b/.test(q)) tgl = 5;
          else if (/\b(akhir|ujung)\b/.test(q)) tgl = 25;
        }
        if (tgl < 1 || tgl > 31) tgl = 15;
        var off = Math.round((Date.UTC(2024, mBulan, tgl) - T0) / 86400000);
        return { nilai: off };
      }
    }

    // (b) relatif mundur: "tanam mundur 15 hari", "tanam 2 minggu lebih lambat"
    var mMundur = q.match(/\b(mundur|diundur|mengundurkan|lebih lambat|terlambat|telat)\b[^.]{0,20}?(\d+(?:[.,]\d+)?)\s*(hari|minggu|pekan|bulan)\b/);
    if (mMundur) return { nilai: +hitungHari(parseFloat(mMundur[2].replace(",", ".")), mMundur[3]) };
    if (adatanam) {
      var mMundur2 = q.match(/\b(mundur|diundur|mengundurkan|lebih lambat|terlambat|telat)\b/);
      if (mMundur2) return { nilai: 15 };
    }

    // (c) relatif maju: "tanam maju 15 hari", "lebih awal 1 minggu"
    var mMaju = q.match(/\b(maju|dimajukan|memajukan|lebih awal|dipercepat|lebih cepat)\b[^.]{0,20}?(\d+(?:[.,]\d+)?)\s*(hari|minggu|pekan|bulan)\b/);
    if (mMaju) return { nilai: -hitungHari(parseFloat(mMaju[2].replace(",", ".")), mMaju[3]) };
    if (adatanam) {
      var mMaju2 = q.match(/\b(maju|dimajukan|lebih awal|dipercepat)\b/);
      if (mMaju2) return { nilai: -15 };
    }
    return null;
  }

  function hitungHari(n, unit) {
    if (unit === "minggu" || unit === "pekan") return Math.round(n * 7);
    if (unit === "bulan") return Math.round(n * 30);
    return Math.round(n);
  }

  function cariIrigasi(q) {
    if (!/\b(irigasi|diirigasi|mengairi|pengairan|penyiraman|disiram|siram|air tambahan|tetes)\b/.test(q)) return null;
    if (/\b(tanpa irigasi|tidak irigasi|gak irigasi|nggak irigasi|tanpa disiram|tanpa penyiraman|tadah hujan)\b/.test(q)) return null;
    var kritis = /\b(fase kritis|kritis|berbunga|fase bunga|saat bunga|awal bunga|puncak berbunga)\b/.test(q);
    return { nilai: kritis ? "B" : "A" };
  }

  function deteksiWhatIf(teks) {
    var raw = rapikanWhatIf(teks);
    if (!raw) return null;
    var q = " " + raw + " ";
    var w = { suhu: 0, co2: null, geser: 0, irigasi: null, catatan: [] };
    var kena = false, adaCatatan = false;

    var s = cariSuhu(q);
    if (s) {
      if (s.nilai) { w.suhu = s.nilai; kena = true; }
      if (s.catatan) { w.catatan.push(s.catatan); adaCatatan = true; }
    }
    var c = cariCO2(q);
    if (c) {
      if (c.nilai >= 280 && c.nilai <= 1200) {
        if (c.nilai !== CO2_DASAR) { w.co2 = c.nilai; kena = true; }
      } else {
        w.catatan.push("CO2 " + c.nilai + " ppm di luar rentang what-if 280–1200 ppm, jadi diabaikan.");
        adaCatatan = true;
      }
    }
    var g = cariGeser(q);
    if (g) { w.geser = g.nilai; kena = true; }
    var ir = cariIrigasi(q);
    if (ir) { w.irigasi = ir.nilai; kena = true; }

    if (!kena) return adaCatatan ? { kosong: true, catatan: w.catatan } : null;
    return w;
  }

  /* ======================================================================
   * [3] MESIN WHAT-IF (memanggil sim_engine.js)
   * ==================================================================== */
  var _mesin = null, _base = null;

  function ambilDataCuaca() {
    if (root && root.WEATHER_DATA) return root.WEATHER_DATA;
    try { if (typeof WEATHER_DATA !== "undefined") return WEATHER_DATA; } catch (e) { }
    return null;
  }

  function ambilEngine() {
    if (api && typeof api.preprocessWeather === "function" && typeof api.simulasiBuncis === "function" && typeof api.defaultParams === "function") return api;
    if (root && typeof root.preprocessWeather === "function" && typeof root.simulasiBuncis === "function" && typeof root.defaultParams === "function") {
      return { preprocessWeather: root.preprocessWeather, defaultParams: root.defaultParams, simulasiBuncis: root.simulasiBuncis };
    }
    try {
      if (typeof preprocessWeather === "function" && typeof simulasiBuncis === "function" && typeof defaultParams === "function") {
        return { preprocessWeather: preprocessWeather, defaultParams: defaultParams, simulasiBuncis: simulasiBuncis };
      }
    } catch (e) { }
    return null;
  }

  function mesin() {
    if (_mesin) return _mesin;
    var W = ambilDataCuaca();
    var E = ambilEngine();
    if (!W || !E) return null;
    var rows = W.map(function (r) {
      return { tgl: r[0], suhu: r[1], rh: r[2], ch: r[3], angin: r[4], ssrd_mj: r[5], lama: r[6] };
    });
    _mesin = { E: E, prep: E.preprocessWeather(rows), P: E.defaultParams() };
    return _mesin;
  }

  function jalankan(conf) {
    var m = mesin();
    if (!m) return null;
    var tg = new Date(T0 + (conf.geser || 0) * 86400000);
    var opt = {
      dTmax: conf.suhu || 0, dTmin: conf.suhu || 0,
      djf: 1, jja: 1,
      co2: conf.co2 == null ? CO2_DASAR : conf.co2,
      heatStress: true
    };
    if (conf.irigasi) opt.irigasi = conf.irigasi;
    var res = m.E.simulasiBuncis(m.prep, m.P, tg, 0, 1, opt);
    if (!res) return null;
    return ringkasHasil(res);
  }

  function ringkasHasil(res) {
    var h = res.harian, ak = h[h.length - 1];
    var sum = function (k) { var s = 0; for (var i = 0; i < h.length; i++) s += (h[i][k] || 0); return s; };
    var lai = 0;
    for (var i = 0; i < h.length; i++) if (h[i].LAI > lai) lai = h[i].LAI;
    return {
      hasil: ak.ProdPolong_tonSegar_ha,
      umur: ak.HST,
      lai: lai,
      wdf: sum("WDF") / h.length,
      irigasi: sum("Irigasi_mm"),
      panas: sum("CekamanPanas"),
      hari: h.length
    };
  }

  function baseline() {
    if (_base !== null) return _base;
    _base = jalankan({ suhu: 0, co2: null, geser: 0, irigasi: null });
    return _base;
  }

  function hitungWhatIf(w) {
    if (!mesin()) return { error: "mesin" };
    var base = baseline();
    if (!base) return { error: "mesin" };
    if (w.geser < 0) return { error: "awal", baseline: base, konfigurasi: w };
    var cur = jalankan(w);
    if (!cur) return { error: "gagal", baseline: base, konfigurasi: w };
    return {
      konfigurasi: w,
      baseline: base,
      hasil: cur,
      deltaPct: (cur.hasil / base.hasil - 1) * 100
    };
  }

  function fmt(x, d) {
    return Number(x).toFixed(d == null ? 2 : d).replace(".", ",");
  }

  function daftarTuas(w) {
    var arr = [];
    if (w.suhu) arr.push("suhu " + (w.suhu > 0 ? "+" : "−") + fmt(Math.abs(w.suhu), 1) + " °C");
    if (w.co2 != null) arr.push("CO₂ " + w.co2 + " ppm");
    if (w.geser) arr.push("tanam " + (w.geser > 0 ? "mundur " : "maju ") + Math.abs(w.geser) + " hari");
    if (w.irigasi === "A") arr.push("irigasi terjadwal SI-A (40 mm tiap 8 hari sejak 30 HST)");
    if (w.irigasi === "B") arr.push("irigasi fase kritis SI-B (100 mm × 3 sejak awal berbunga)");
    return arr;
  }

  function jawabWhatIf(w, kb) {
    var data = hitungWhatIf(w);
    if (!data || data.error === "mesin") return null;

    if (data.error === "awal") {
      return {
        jenis: "whatif",
        judul: "What-if: " + daftarTuas(w).join(" · "),
        jawab: "Tanam lebih awal dari **1 Maret 2024** belum bisa dihitung: data cuaca bawaan (`weather_data.js`) dimulai 1 Maret 2024, jadi hari-hari sebelum tanggal itu tidak tersedia.\n\nSebagai pembanding, kondisi baseline (tanam 1 Maret 2024) menghasilkan **7,87 t/ha** pada 53 HST.",
        tab: { href: "index.html#dashboard", label: "Buka Dashboard" },
        konteks: false,
        data: { error: "awal", baseline: data.baseline }
      };
    }
    if (data.error === "gagal") {
      return {
        jenis: "whatif",
        judul: "What-if: " + daftarTuas(w).join(" · "),
        jawab: "Skenario ini **tidak mencapai kemasakan** (972 °C·hari) dalam rentang data cuaca yang tersedia (1 Maret–15 Juni 2024), jadi hasilnya tidak bisa dihitung.\n\nCoba tanggal tanam yang lebih awal atau anomali yang lebih kecil.",
        tab: null,
        konteks: false,
        data: { error: "gagal", baseline: data.baseline }
      };
    }

    var cur = data.hasil, base = data.baseline, d = data.deltaPct;
    var tuas = daftarTuas(w);
    var t = [];
    t.push("**What-if** dihitung langsung oleh mesin simulasi (cuaca 2024, tanam 1 Maret 2024, parameter default, cekaman panas aktif).");
    t.push("");
    t.push("Skenario: " + tuas.join(" · "));
    t.push("");
    var head = "Hasil: **" + fmt(cur.hasil, 2) + " t/ha**";
    if (Math.abs(d) > 0.05) head += " (" + (d > 0 ? "+" : "−") + fmt(Math.abs(d), 1) + "% dari baseline " + fmt(base.hasil, 2) + " t/ha)";
    else head += " (sama dengan baseline " + fmt(base.hasil, 2) + " t/ha)";
    t.push(head + ".");
    t.push("");
    t.push("- Umur panen: **" + cur.umur + " HST** (baseline " + base.umur + " HST)");
    t.push("- WDF rerata: **" + fmt(cur.wdf, 3) + "** (baseline " + fmt(base.wdf, 3) + ")");
    t.push("- LAI maksimum: **" + fmt(cur.lai, 2) + "** (baseline " + fmt(base.lai, 2) + ")");
    t.push("- Hari cekaman panas: **" + cur.panas + "** (baseline " + base.panas + ")");
    if (cur.irigasi > 0) t.push("- Total irigasi: **" + cur.irigasi + " mm** (baseline 0 mm)");
    t.push("");
    var asumsi = "Asumsi: semua tuas lain sama dengan baseline (CO₂ 402 ppm, tanpa irigasi, tanpa anomali suhu, tanam 1 Maret 2024).";
    if (w.co2 != null) asumsi += " Efek CO₂ dihitung linear: RUE +0,075%/ppm dan Kc −0,030%/ppm.";
    if (w.irigasi === "A") asumsi += " SI-A = 40 mm tiap 8 hari sejak 30 HST (total 120 mm).";
    if (w.irigasi === "B") asumsi += " SI-B = 100 mm × 3 sejak awal berbunga (total 300 mm).";
    asumsi += " Ini simulasi skenario relatif, bukan prediksi lapangan.";
    t.push(asumsi);
    if (w.catatan && w.catatan.length) { t.push(""); t.push(w.catatan.join(" ")); }

    return {
      jenis: "whatif",
      judul: "What-if: " + tuas.join(" · "),
      jawab: t.join("\n"),
      tab: { href: "index.html#dashboard", label: "Buka Dashboard" },
      konteks: true,
      data: { konfigurasi: w, hasil: cur, baseline: base, deltaPct: d }
    };
  }

  /* ======================================================================
   * [4] FALLBACK & ORKESTRASI JAWABAN
   * ==================================================================== */
  function jawabFallback(teks, kb) {
    var dekat = (kb && kb.kandidat ? kb.kandidat : []).slice(0, 3).map(function (k) {
      return { id: k.entri.id, chip: k.entri.chip || k.entri.judul, judul: k.entri.judul };
    });
    var j = "Maaf, pertanyaan itu belum ada di basis pengetahuan saya, dan saya tidak akan mengarang jawabannya.\n\nSaya bisa membantu untuk topik **model & hasil simulasi**: skenario M0–M4, cara kerja model, data, kalibrasi, adaptasi, dan kelayakan tanam — serta what-if suhu, CO₂, tanggal tanam, dan irigasi.";
    if (dekat.length) j += "\n\nYang paling dekat dengan pertanyaan Anda:";
    else j += "\n\nCoba mulai dari pertanyaan populer di bawah ini.";
    return { jenis: "fallback", judul: "Belum ada di basis pengetahuan", jawab: j, dekat: dekat, pertanyaan: teks };
  }

  function jawab(pertanyaan) {
    var teks = String(pertanyaan == null ? "" : pertanyaan).trim();
    if (!teks) return { jenis: "kosong" };

    var kb = cariKB(teks);
    var w = deteksiWhatIf(teks);
    var hip = adalahHipotetis(teks);
    var digit = /\d/.test(teks);
    var definisi = /\b(apa itu|apa yang dimaksud|maksudnya|definisi|pengertian|jelaskan|ceritakan|cara kerja|bagaimana cara)\b/.test(normal(teks));

    var pakaiWhatIf = false;
    if (w && !w.kosong) {
      if (hip || digit) pakaiWhatIf = true;
      else if (!kb.entri) pakaiWhatIf = true;
    }
    if (kb.entri && definisi && !digit) pakaiWhatIf = false;

    if (pakaiWhatIf) {
      var r = jawabWhatIf(w, kb.entri);
      if (r) return r;
    }
    if (w && w.kosong && !kb.entri) {
      return {
        jenis: "whatif-gagal",
        judul: "What-if tidak tersedia",
        jawab: (w.catatan && w.catatan.length ? w.catatan.join(" ") : "Nilai what-if di luar rentang yang didukung.") + "\n\nCoba sebutkan perubahan relatif, misalnya 'suhu naik 2 °C', 'CO₂ 600 ppm', 'tanam mundur 15 hari', atau 'pakai irigasi'."
      };
    }
    if (kb.entri) return jawabKB(kb.entri);
    if (w && !w.kosong) {
      var r2 = jawabWhatIf(w, null);
      if (r2) return r2;
    }
    return jawabFallback(teks, kb);
  }

  /* ======================================================================
   * [5] RENDER MARKUP MINI -> HTML AMAN
   * ==================================================================== */
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function inline(s) {
    return esc(s)
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  }
  function renderMarkup(teks) {
    var blok = String(teks == null ? "" : teks).split(/\n{2,}/);
    var out = [];
    blok.forEach(function (b) {
      var baris = b.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
      if (!baris.length) return;
      var semuaButir = baris.every(function (x) { return x.indexOf("- ") === 0; });
      if (semuaButir) {
        var li = baris.map(function (x) { return "<li>" + inline(x.slice(2)) + "</li>"; }).join("");
        out.push("<ul>" + li + "</ul>");
      } else {
        out.push("<p>" + inline(baris.join(" ")) + "</p>");
      }
    });
    return out.join("");
  }

  /* ======================================================================
   * [6] EKSPOR API
   * ==================================================================== */
  return {
    jawab: jawab,
    jawabEntri: jawabEntri,
    cariKB: cariKB,
    deteksiWhatIf: deteksiWhatIf,
    hitungWhatIf: hitungWhatIf,
    adalahHipotetis: adalahHipotetis,
    daftarTuas: daftarTuas,
    renderMarkup: renderMarkup,
    normal: normal,
    topik: KB.topik,
    entri: KB.entri,
    populer: KB.populer,
    acuan: KB.acuan
  };
});
