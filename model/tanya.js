/* ============================================================================
 * TANYA MODEL — pengendali antarmuka halaman tanya.html
 * ----------------------------------------------------------------------------
 * Tugas:
 *   - merender sidebar topik + chip pertanyaan populer dari TanyaBrain;
 *   - mengirim pertanyaan (form / Enter / chip) dan menampilkan jawaban
 *     (judul, markup aman, kotak konteks angka, tautan tab simulator);
 *   - fallback jujur: chip topik terdekat atau pertanyaan populer + log lokal;
 *   - tombol percakapan baru & tema terang/gelap (buncis_theme).
 *
 * Tanpa jaringan, tanpa pustaka eksternal.
 * ========================================================================== */
(function () {
  "use strict";

  var JEDA_MENGETIK = 220;       // ms jeda indikator mengetik sebelum jawaban
  var KUNCI_LOG = "buncis_tanya_log";
  var MAKS_LOG = 100;
  var KUNCI_TEMA = "buncis_theme";

  var B = window.TanyaBrain || null;

  var pesan, form, inp, topikNav, btnReset, btnTema;
  var welcomeAwal = null;        // klon welcome (sudah berisi chip populer) untuk reset
  var generasi = 0;              // dinaikkan saat reset agar jawaban tertunda dibatalkan
  var timerAktif = [];

  /* ---------------- utilitas DOM ---------------- */
  function $(id) { return document.getElementById(id); }

  function el(tag, kelas, teks) {
    var n = document.createElement(tag);
    if (kelas) n.className = kelas;
    if (teks != null) n.textContent = teks;
    return n;
  }

  function fokusInput() {
    if (!inp) return;
    try { inp.focus({ preventScroll: true }); } catch (e) { try { inp.focus(); } catch (e2) { } }
  }

  function gulirBawah() {
    if (!pesan) return;
    var lakukan = function () { pesan.scrollTop = pesan.scrollHeight; };
    if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(lakukan);
    else lakukan();
  }

  function lepasTimer(t) {
    var i = timerAktif.indexOf(t);
    if (i >= 0) timerAktif.splice(i, 1);
  }

  function naikKeButton(target) {
    var n = target;
    while (n && n !== document) {
      if (n.nodeType === 1 && n.tagName === "BUTTON") return n;
      n = n.parentNode;
    }
    return null;
  }

  /* ---------------- localStorage aman ---------------- */
  function bacaLog() {
    try {
      var mentah = window.localStorage.getItem(KUNCI_LOG);
      if (!mentah) return [];
      var arr = JSON.parse(mentah);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function catatLog(pertanyaan, dekat) {
    try {
      var arr = bacaLog();
      arr.push({
        q: String(pertanyaan),
        waktu: new Date().toISOString(),
        dekat: (dekat || []).map(function (d) { return d.id; })
      });
      if (arr.length > MAKS_LOG) arr = arr.slice(arr.length - MAKS_LOG);
      window.localStorage.setItem(KUNCI_LOG, JSON.stringify(arr));
    } catch (e) { /* localStorage bisa diblokir (mode privat / file://) */ }
  }

  /* ---------------- gelembung pesan ---------------- */
  function buatPesanUser(teks) {
    var row = el("div", "msg user");
    var body = el("div", "body");
    var bubble = el("div", "bubble", teks);
    body.appendChild(bubble);
    row.appendChild(body);
    return row;
  }

  function kerangkaBot() {
    var row = el("div", "msg bot");
    var avatar = el("span", "avatar");
    avatar.setAttribute("aria-hidden", "true");
    avatar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c4 2 6 5 6 9a6 6 0 0 1-12 0c0-4 2-7 6-9Z"/><path d="M12 21V9"/><path d="M12 13c-2 0-3.5-1.5-4-3.5"/></svg>';
    var body = el("div", "body");
    var bubble = el("div", "bubble");
    body.appendChild(bubble);
    row.appendChild(avatar);
    row.appendChild(body);
    return { row: row, body: body, bubble: bubble };
  }

  function buatIndikatorMengetik() {
    var k = kerangkaBot();
    k.row.className = "msg bot typing";
    k.row.setAttribute("aria-label", "Menyusun jawaban");
    var dots = el("span", "dots");
    dots.setAttribute("role", "status");
    dots.setAttribute("aria-label", "Menyusun jawaban");
    dots.appendChild(el("i"));
    dots.appendChild(el("i"));
    dots.appendChild(el("i"));
    k.bubble.appendChild(dots);
    return k.row;
  }

  function buatChip(teks, atribut, nilai) {
    var b = el("button", "t-chip", teks);
    b.type = "button";
    b.setAttribute(atribut, nilai);
    if (atribut === "data-entri") b.setAttribute("data-chip", teks);
    return b;
  }

  function buatGrupChip(daftar, atribut) {
    var wrap = el("div", "t-chips");
    daftar.forEach(function (item) {
      if (item == null) return;
      if (atribut === "data-entri") {
        wrap.appendChild(buatChip(item.chip || item.judul, "data-entri", item.id));
      } else {
        wrap.appendChild(buatChip(String(item), atribut, String(item)));
      }
    });
    return wrap;
  }

  /* ---------------- render jawaban ---------------- */
  function tampilkanJawaban(r) {
    var k = kerangkaBot();
    var bubble = k.bubble;

    if (r.judul) bubble.appendChild(el("div", "judul", r.judul));

    if (r.jawab) {
      var isi = el("div", "jawab");
      try {
        isi.innerHTML = B.renderMarkup(r.jawab);
      } catch (e) {
        isi.textContent = r.jawab;
      }
      bubble.appendChild(isi);
    }

    // Kotak konteks angka live vs laporan
    if (r.konteks && B.acuan && B.acuan.konteks) {
      var ctx = el("div", "t-ctx");
      ctx.appendChild(el("b", null, "Konteks angka"));
      ctx.appendChild(document.createTextNode(B.acuan.konteks));
      bubble.appendChild(ctx);
    }

    // Tautan ke tab simulator terkait
    if (r.tab && r.tab.href && r.tab.label) {
      var a = el("a", "t-tablink", r.tab.label + " →");
      a.href = r.tab.href;
      bubble.appendChild(a);
    }

    // Fallback: chip topik terdekat atau pertanyaan populer
    if (r.jenis === "fallback") {
      var related = el("div", "t-related");
      var dekat = r.dekat || [];
      if (dekat.length) {
        related.appendChild(el("p", "t-label", "Mungkin yang Anda maksud"));
        related.appendChild(buatGrupChip(dekat, "data-entri"));
      } else {
        related.appendChild(el("p", "t-label", "Coba pertanyaan populer"));
        related.appendChild(buatGrupChip(B.populer || [], "data-tanya"));
      }
      related.appendChild(el("p", "t-meta-kecil", "Belum ada di basis pengetahuan · tidak ada angka yang dikarang"));
      bubble.appendChild(related);
    }

    // whatif-gagal / jawaban tanpa tab / fallback tanpa tab: cukup bubble
    return k.row;
  }

  function tampilkanKesalahan(judul, pesanGalat) {
    var k = kerangkaBot();
    k.bubble.appendChild(el("div", "judul", judul || "Maaf, terjadi kendala"));
    var isi = el("div", "jawab");
    isi.appendChild(el("p", null, pesanGalat || "Jawaban tidak dapat ditampilkan."));
    k.bubble.appendChild(isi);
    pesan.appendChild(k.row);
    gulirBawah();
  }

  /* ---------------- alur tanya-jawab ---------------- */
  function siapkanPesanBaru() {
    var w = $("welcome");
    if (w && w.parentNode) w.parentNode.removeChild(w);
  }

  function ajukan(teksTampil, ambilJawaban, opsi) {
    opsi = opsi || {};
    var tampil = String(teksTampil == null ? "" : teksTampil).trim();
    if (!tampil || !B) return;

    siapkanPesanBaru();
    pesan.appendChild(buatPesanUser(tampil));
    if (opsi.dariInput && inp) {
      inp.value = "";
      aturTinggiTextarea();
    }

    var gen = generasi;
    var indikator = buatIndikatorMengetik();
    pesan.appendChild(indikator);
    gulirBawah();
    if (!opsi.tanpaFokus) fokusInput();

    var timer = window.setTimeout(function () {
      lepasTimer(timer);
      if (gen !== generasi) return;
      if (indikator.parentNode) indikator.parentNode.removeChild(indikator);

      var r = null;
      try {
        r = ambilJawaban();
      } catch (err) {
        if (window.console && console.error) console.error("TanyaBrain error:", err);
        tampilkanKesalahan("Gagal menghitung jawaban", "Mesin atau basis pengetahuan mengalami kendala di browser ini. Coba muat ulang halaman.");
        if (!opsi.tanpaFokus) fokusInput();
        return;
      }

      if (!r || r.jenis === "kosong") {
        tampilkanKesalahan("Pertanyaan kosong", "Tulis pertanyaan tentang model buncis terlebih dahulu.");
      } else {
        if (r.jenis === "fallback") catatLog(tampil, r.dekat);
        pesan.appendChild(tampilkanJawaban(r));
        gulirBawah();
      }
      if (!opsi.tanpaFokus) fokusInput();
    }, JEDA_MENGETIK);
    timerAktif.push(timer);
  }

  function kirimDariInput() {
    if (!inp) return;
    var teks = inp.value.trim();
    if (!teks) return;
    ajukan(teks, function () { return B.jawab(teks); }, { dariInput: true });
  }

  /* ---------------- topik & populer ---------------- */
  function tandaiTopikAktif(id) {
    if (!topikNav) return;
    var tombol = topikNav.querySelectorAll(".t-topik-btn");
    for (var i = 0; i < tombol.length; i++) {
      var aktif = tombol[i].getAttribute("data-topik") === id;
      tombol[i].classList.toggle("on", aktif);
      tombol[i].setAttribute("aria-pressed", aktif ? "true" : "false");
    }
  }

  function renderTopikNav() {
    if (!topikNav) return;
    topikNav.innerHTML = "";
    var daftar = B.topik || [];
    var semuaEntri = B.entri || [];
    daftar.forEach(function (t) {
      var b = el("button", "t-topik-btn");
      b.type = "button";
      b.setAttribute("data-topik", t.id);
      b.setAttribute("aria-pressed", "false");
      b.title = t.desc || t.label;
      b.appendChild(el("span", "dot"));
      b.appendChild(el("span", null, t.label));
      if (semuaEntri.length) {
        var jml = 0;
        for (var i = 0; i < semuaEntri.length; i++) if (semuaEntri[i].topik === t.id) jml++;
        b.appendChild(el("span", "cnt", String(jml)));
      }
      topikNav.appendChild(b);
    });
  }

  function renderPopuler() {
    var wadah = $("chipPopuler");
    if (!wadah) return;
    wadah.innerHTML = "";
    (B.populer || []).forEach(function (q) {
      wadah.appendChild(buatChip(q, "data-tanya", q));
    });
  }

  function bukaTopik(id) {
    if (!B) return;
    var t = null;
    var daftar = B.topik || [];
    for (var i = 0; i < daftar.length; i++) if (daftar[i].id === id) { t = daftar[i]; break; }
    if (!t) return;

    tandaiTopikAktif(id);
    siapkanPesanBaru();

    var k = kerangkaBot();
    k.bubble.appendChild(el("div", "judul", t.label));
    if (t.desc) k.bubble.appendChild(el("p", "t-menu-desc", t.desc));
    var contoh = t.contoh || [];
    if (contoh.length) {
      var related = el("div", "t-related");
      related.appendChild(el("p", "t-label", "Contoh pertanyaan"));
      related.appendChild(buatGrupChip(contoh, "data-tanya"));
      k.bubble.appendChild(related);
    }
    pesan.appendChild(k.row);
    gulirBawah();
    fokusInput();
  }

  /* ---------------- reset & tema ---------------- */
  function resetPercakapan() {
    generasi++;
    timerAktif.forEach(function (t) { window.clearTimeout(t); });
    timerAktif = [];
    if (!pesan) return;
    while (pesan.firstChild) pesan.removeChild(pesan.firstChild);
    if (welcomeAwal) pesan.appendChild(welcomeAwal.cloneNode(true));
    tandaiTopikAktif(null);
    if (inp) { inp.value = ""; aturTinggiTextarea(); }
    gulirBawah();
    fokusInput();
  }

  function perbaruiTombolTema() {
    if (!btnTema) return;
    var gelap = document.documentElement.getAttribute("data-theme") === "dark";
    btnTema.title = gelap ? "Ganti ke tema terang" : "Ganti ke tema gelap";
    btnTema.setAttribute("aria-label", gelap ? "Ganti ke tema terang" : "Ganti ke tema gelap");
    btnTema.setAttribute("aria-pressed", gelap ? "true" : "false");
  }

  function gantiTema() {
    var gelap = document.documentElement.getAttribute("data-theme") === "dark";
    var baru = gelap ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", baru);
    try { window.localStorage.setItem(KUNCI_TEMA, baru); } catch (e) { }
    perbaruiTombolTema();
  }

  /* ---------------- textarea ---------------- */
  function aturTinggiTextarea() {
    if (!inp) return;
    inp.style.height = "auto";
    var h = inp.scrollHeight || 24;
    if (h > 120) h = 120;
    inp.style.height = h + "px";
  }

  /* ---------------- event ---------------- */
  function ikatEvent() {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      kirimDariInput();
    });

    inp.addEventListener("input", aturTinggiTextarea);
    inp.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && !ev.shiftKey) {
        if (ev.isComposing || ev.keyCode === 229) return;
        ev.preventDefault();
        kirimDariInput();
      }
    });

    pesan.addEventListener("click", function (ev) {
      var tombol = naikKeButton(ev.target);
      if (!tombol || !pesan.contains(tombol)) return;
      var idEntri = tombol.getAttribute("data-entri");
      var pertanyaan = tombol.getAttribute("data-tanya");
      if (idEntri) {
        var label = tombol.getAttribute("data-chip") || tombol.textContent || "";
        (function (id, teks) {
          ajukan(teks, function () {
            return B.jawabEntri(id) || B.jawab(teks);
          });
        })(idEntri, label);
      } else if (pertanyaan) {
        (function (q) {
          ajukan(q, function () { return B.jawab(q); });
        })(pertanyaan);
      }
    });

    topikNav.addEventListener("click", function (ev) {
      var tombol = naikKeButton(ev.target);
      if (!tombol || !topikNav.contains(tombol)) return;
      var id = tombol.getAttribute("data-topik");
      if (id) bukaTopik(id);
    });

    btnReset.addEventListener("click", resetPercakapan);
    btnTema.addEventListener("click", gantiTema);
  }

  /* ---------------- inisialisasi ---------------- */
  function init() {
    pesan = $("pesan");
    form = $("formTanya");
    inp = $("inp");
    topikNav = $("topikNav");
    btnReset = $("btnReset");
    btnTema = $("btnTema");

    if (!pesan || !form || !inp || !topikNav || !btnReset || !btnTema) return;

    // Pesan galat kritis bila basis pengetahuan/otak gagal dimuat
    if (!B || typeof B.jawab !== "function" || typeof B.renderMarkup !== "function") {
      if (window.console && console.error) console.error("TanyaBrain belum dimuat.");
      tampilkanKesalahan("Asisten gagal dimuat", "Berkas tanya-kb.js / tanya-brain.js belum termuat. Pastikan halaman dibuka dari folder model/ dan muat ulang.");
      return;
    }

    renderTopikNav();
    renderPopuler();

    // Simpan klon welcome setelah chip populer terisi (untuk tombol percakapan baru)
    var w = $("welcome");
    if (w) welcomeAwal = w.cloneNode(true);

    ikatEvent();
    aturTinggiTextarea();
    perbaruiTombolTema();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
