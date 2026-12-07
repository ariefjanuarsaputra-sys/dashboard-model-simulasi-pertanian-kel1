# -*- coding: utf-8 -*-
"""Isi dokumen bagian 2: Bab 7-12 dan lampiran."""
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from _doc_lib import (D, G, G2, S, A, R, MUT, INK, BG_G)

FIG = "_fig"


def qa(b, n, q, a):
    p = b.doc.add_paragraph()
    p.paragraph_format.space_before = Pt(7)
    p.paragraph_format.space_after = Pt(1)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(f"{n}.  ")
    r.bold = True; r.font.size = Pt(10.2); r.font.color.rgb = RGBColor.from_string(G)
    r = p.add_run(q)
    r.bold = True; r.font.size = Pt(10.2); r.font.color.rgb = RGBColor.from_string(D)
    p2 = b.doc.add_paragraph()
    p2.paragraph_format.left_indent = Cm(0.62)
    p2.paragraph_format.space_after = Pt(2)
    p2.paragraph_format.line_spacing = 1.12
    r = p2.add_run("Jawab.  ")
    r.bold = True; r.font.size = Pt(9.4); r.font.color.rgb = RGBColor.from_string(G2)
    b._rich(p2, a, size=10.0, color="334155")


def bab7(b):
    b.h1(7, "Peta Kode: Di Mana Apa Berada")
    b.lead("Bagian ini untuk yang ingin menjelaskan kodenya, atau yang besok ditanya \u201cbagian mana yang "
           "melakukan kalibrasi?\u201d. Kita tidak perlu membaca semua baris; cukup tahu peta dan urutan membacanya.")

    b.h2("7.1  Struktur berkas")
    b.table(
        ["Berkas", "Baris", "Isi", "Dibaca kalau..."],
        [["`index.html`", "1.713", "Kerangka sembilan tab, CSS, urutan pemuatan script",
          "mau tahu tampilan dan urutan script"],
         ["`sim_engine.js`", "485", "Parameter, pra-pemrosesan, fenologi, neraca air, biomassa, hasil",
          "mau paham model fisikanya"],
         ["`calib_engine.js`", "776", "Data BPS, metrik, grid RUE, LOO, baseline, skema, risiko, ex-ante",
          "mau paham kalibrasi dan uji"],
         ["`adapt_engine.js`", "323", "Mulsa, P, irigasi, PHT, ekonomi, Monte Carlo",
          "mau paham penyelamatan panen"],
         ["`app.js`", "994", "State, dashboard, grafik, prakiraan tanam, penyambung tombol",
          "mau tahu bagaimana angka ditampilkan"],
         ["`app_lab.js`", "799", "Lab Skenario dan tab Kalibrasi",
          "mau mengubah tampilan analisis"],
         ["`growth.js`", "345", "Animasi pertumbuhan tanaman", "mau mengubah animasi"],
         ["`intro.js`", "307", "Animasi pembuka", "mau mengubah halaman depan"],
         ["`weather_history.js`", "61*", "Cuaca harian 30 tahun dalam bentuk padat", "mau menambah tahun data"],
         ["`weather_data.js`", "111", "Sampel cuaca 2024 selama 107 hari", "mau mencoba data lain"],
         ["`test_*.cjs`", "317", "Uji otomatis mesin dan kalibrasi", "mau memastikan tidak ada yang rusak"]],
        [4.2, 1.4, 7.4, 3.6], size=8.2, aligns=["l", "c", "l", "l"])
    b.p("*Berkas `weather_history.js` hanya 61 baris karena setiap tahun disimpan sebagai satu string panjang; "
        "ukurannya sekitar 436 KB.", size=8.6, color=MUT)

    b.figure(f"{FIG}/fig_peta.png",
             "Peta aliran data: dari berkas sumber, ke mesin, ke lapis analisis, lalu ke tampilan.", 16.0)

    b.h2("7.2  Fungsi yang paling sering ditanyakan")
    b.table(
        ["Fungsi", "Berkas", "Tugas"],
        [["`defaultParams()`", "sim_engine", "Mengembalikan seluruh parameter default"],
         ["`preprocessWeather(rows)`", "sim_engine", "Merapikan data cuaca (Tahap 0)"],
         ["`simulasiBuncis(...)`", "sim_engine", "Menjalankan satu musim tanam hari demi hari"],
         ["`jalankanKalibrasi(...)`", "calib_engine", "Mengatur seluruh proses kalibrasi dan LOO"],
         ["`kalibrasiParameter(...)`", "calib_engine", "Mencari RUE terbaik dengan grid dua tahap"],
         ["`hitungLOO(...)`", "calib_engine", "Delapan lipatan uji tahun-ditutup"],
         ["`metrikAkurasi(obs, pred)`", "calib_engine", "Menghitung RMSE, MAE, MBE, R\u00b2, d, dan lainnya"],
         ["`bandingkanSkema(...)`", "calib_engine", "Menguji empat pilihan tahun"],
         ["`risikoIklim(...)`", "calib_engine", "Simulasi 30 tahun cuaca"],
         ["`validasiPrakiraan(...)`", "calib_engine", "Uji ex-ante tanpa cuaca tahun berjalan"],
         ["`simulasiAdaptasi(...)`", "adapt_engine", "Menjalankan skenario penyelamatan"],
         ["`evaluasiAdaptasi(...)`", "adapt_engine", "Menghitung ekonomi dan risiko Monte Carlo"],
         ["`jalankanSemua()`", "app.js", "Menghitung ulang semua tab setelah input berubah"],
         ["`renderForecast()`", "app.js", "Membuat skor kelayakan tanggal tanam"],
         ["`buildKalib()` / `renderKalib()`", "app_lab.js", "Menyusun tab Kalibrasi & Validasi"]],
        [6.2, 3.2, 7.2], size=8.4, first_bold=True)

    b.h2("7.3  Urutan membaca kode dalam 15 menit")
    b.nums([
        "Buka `sim_engine.js`, baca `defaultParams()` \u2014 di situ semua angka penting berkumpul.",
        "Lompat ke `preprocessWeather()` \u2014 pahami bagaimana data cuaca dirapikan.",
        "Cari komentar `Tahap 1` \u2014 lihat bagaimana thermal unit dan fase dihitung.",
        "Cari komentar `Tahap 2` \u2014 ikuti neraca air: ETo, limpasan, isi tanah, WDF.",
        "Cari komentar `Tahap 3` \u2014 lihat RUE, respirasi, dan partisi.",
        "Buka `calib_engine.js`, baca komentar kepala berkas \u2014 di situ dijelaskan strategi kalibrasi.",
        "Baca `metrikAkurasi()` \u2014 semua angka statistik lahir di sini.",
        "Terakhir buka `index.html` bagian bawah \u2014 perhatikan urutan `<script>`.",
    ], size=10.0)

    b.h2("7.4  Sembilan tab dan pesan utamanya")
    b.table(
        ["Tab", "Isi", "Pesan yang ingin disampaikan"],
        [["Dashboard", "KPI hasil, grafik musiman, perbandingan BPS", "Ini hasil utama model"],
         ["Animasi Tanam", "Pertumbuhan dari benih sampai panen", "Prosesnya bisa dilihat, bukan kotak hitam"],
         ["Sensitivitas per HST", "Kurva respons harian", "Fase mana yang paling rentan"],
         ["Lab Skenario", "Ubah suhu, hujan, CO\u2082, tanggal tanam", "Model bisa dipakai bereksperimen"],
         ["Kalibrasi & Validasi", "Tabel, grafik, LOO, uji skema", "Model diuji, bukan diklaim"],
         ["Kelayakan Tanam", "Skor hari tanam", "Kapan sebaiknya menanam"],
         ["Penyelamatan Panen", "Empat tuas dan ekonominya", "Ada tindakan yang bisa dilakukan"],
         ["Tabel & Ekspor", "Unduh data harian dan ringkasan", "Hasil bisa diperiksa ulang"],
         ["Rumus & Asumsi", "Daftar persamaan dan sumber", "Semua bisa diaudit"]],
        [3.6, 6.4, 6.6], size=8.8, first_bold=True)

    b.h2("7.5  Dua bug nyata yang ditemukan saat pengujian")
    b.p("Bagian ini bagus untuk menunjukkan bahwa proses pemodelan juga mencakup **menguji perangkat lunak**, "
        "bukan hanya menyusun rumus. Dua bug berikut benar-benar terjadi dan sudah diperbaiki.")

    b.h3("Bug 1 \u2014 tab Penyelamatan Panen blank")
    b.p("Gejalanya: seluruh tab penyelamatan tidak menampilkan grafik maupun tabel. Penyebabnya bukan "
        "rumus, melainkan **benturan nama variabel global**:")
    b.code("calib_engine.js  \u2192  const clamp = ...\n"
           "adapt_engine.js  \u2192  function clamp(...) { ... }")
    b.p("Karena kedua berkas dimuat sebagai *classic script* di halaman yang sama, keduanya berbagi satu "
        "ruang nama global. Deklarasi ganda membuat `adapt_engine.js` gagal dimuat seluruhnya. Perbaikannya: "
        "mengganti nama fungsi di modul adaptasi menjadi `clampA`.")
    b.callout("Pelajaran",
              "Jika satu berkas gagal dimuat, **semua fungsi di dalamnya hilang**, bukan hanya satu. "
              "Gejala \u201cfitur X kosong\u201d bisa berasal dari kesalahan di tempat yang sama sekali berbeda.",
              "info")

    b.h3("Bug 2 \u2014 tab Kalibrasi error `ml is not defined`")
    b.p("Saat tab Kalibrasi dibuka, konsol menampilkan `ReferenceError: ml is not defined` dan sebagian "
        "panel tidak muncul. Penyebabnya: teks laporan memakai variabel `ml` yang belum dideklarasikan di "
        "fungsi tersebut. Perbaikannya satu baris:")
    b.code("const ml = K.loo ? K.loo.metrik : null;")
    b.p("Ditambah penjagaan agar teks tetap aman bila LOO tidak tersedia. Setelah perbaikan, penyisiran "
        "sembilan tab di browser headless menghasilkan **nol error**, dengan seluruh kanvas dan tabel terisi.")
    b.callout("Cara memeriksa sendiri",
              "Buka `index.html`, tekan F12, pilih tab Console, lalu klik kesembilan tab satu per satu. "
              "Jika tidak ada tulisan merah, tampilan berjalan bersih. Untuk uji otomatis, jalankan "
              "`node test_engine.cjs`, `node test_adapt.cjs`, dan `node test_calib.cjs`.", "cara kerja")


def bab8(b):
    b.h1(8, "Kelebihan Model")
    b.lead("Kelebihan di sini bukan pujian kosong. Setiap poin disertai bukti yang bisa ditunjukkan kalau "
           "ditantang di kuis.")

    b.h2("8.1  Sepuluh kelebihan utama")
    b.nums([
        "**Transparan dan bisa diaudit.** Setiap persamaan bisa dilacak ke kode, dan setiap parameter "
        "punya komentar sumber: pustaka, asumsi, atau hasil kalibrasi. Tidak ada \u201ckotak hitam\u201d.",
        "**Kalibrasi hemat, risiko overfit kecil.** Hanya satu parameter (RUE) yang ditala. Saat diuji LOO, "
        "RMSE hanya naik dari 0,247 ke 0,268 \u2014 kenaikan 8% yang wajar.",
        "**Neraca air dan massa terjaga.** Residu harian berada di kisaran 10\u207b\u00b9\u00b2\u201310\u207b\u00b9\u2074, "
        "jauh di bawah ambang. Model tidak bisa menghasilkan panen dari udara.",
        "**Akurasi baik pada tahun normal.** Galat rata-rata 3,5%, RMSE 0,247 t/ha, d Willmott 0,929. "
        "Untuk perencanaan musim, ini sudah memadai.",
        "**Mengalahkan baseline sederhana.** Pada lima tahun pembanding, RMSE model 0,127 versus "
        "klimatologi 0,649 \u2014 sekitar lima kali lebih baik.",
        "**Menjawab pertanyaan manajemen, bukan hanya prediksi.** Model bisa menjawab \u201capa yang terjadi "
        "kalau tanam 15 hari lebih lambat?\u201d atau \u201cberapa manfaat mulsa?\u201d",
        "**Membawa ketidakpastian sejak awal.** Ada interval prediksi 95%, simulasi risiko 30 tahun, "
        "dan Monte Carlo 500 undian untuk ekonomi. Ini jarang ada di proyek mahasiswa.",
        "**Bisa dipakai orang awam.** Sembilan tab dengan bahasa Indonesia, animasi pertumbuhan, dan "
        "penjelasan istilah. Penyuluh tidak perlu membaca kode.",
        "**Cepat.** Kalibrasi, LOO, dan seluruh analisis selesai sekitar **1 detik**; simulasi satu musim "
        "hanya hitungan milidetik.",
        "**Jujur soal batas.** Tahun outlier dilaporkan, uji ex-ante yang gagal tetap ditulis, dan "
        "sensitivitas skema menunjukkan kesimpulan bisa berubah. Kejujuran ini adalah nilai ilmiah "
        "yang paling kuat dari proyek ini.",
    ], size=10.1)

    b.table(
        ["Kelebihan", "Bukti angka"],
        [["Akurasi tahun normal", "RMSE 0,247 t/ha; galat 3,46%; d 0,929"],
         ["Tidak overfit", "RMSE LOO 0,268 (naik hanya 8%)"],
         ["Lebih baik dari baseline", "RMSE 0,127 vs klimatologi 0,649"],
         ["Konservasi massa", "Residu < 10\u207b\u00b9\u00b2"],
         ["Kecepatan", "\u00b11 detik untuk kalibrasi + LOO + analisis"]],
        [7.4, 9.2], size=8.8, first_bold=True, caption="Ringkasan kelebihan dan buktinya.")

    b.callout("Kalau diminta memilih satu kelebihan terbaik",
              "Jawab: **transparansi yang bisa diuji**. Model ini tidak hanya menghasilkan angka, tetapi "
              "menunjukkan asal setiap angka, dan berani memperlihatkan hasil uji yang kurang bagus. "
              "Itulah yang membedakannya dari sekadar pencocokan kurva.", "ingat")


def bab9(b):
    b.h1(9, "Kekurangan Model")
    b.lead("Bagian ini sama pentingnya dengan bagian kelebihan. Kuis yang baik biasanya justru menguji "
           "apakah kamu tahu di mana model ini rapuh.")

    b.h2("9.1  Sepuluh kekurangan dan dampaknya")
    b.nums([
        "**Data latih hanya delapan tahun.** Setelah outlier dikeluarkan, bahan belajar sangat sedikit. "
        "Dampak: R\u00b2 LOO bisa berubah dari 0,68 menjadi 0,04 hanya dengan menambah satu tahun. "
        "Perbaikan: tambah data BPS dan data petak percobaan.",
        "**Hanya satu parameter dikalibrasi.** Model tidak bisa menyesuaikan diri pada variasi antar tahun. "
        "Dampak: validasi blok hanya menghasilkan R\u00b2 0,06\u20130,10. Perbaikan: kalibrasi 2\u20133 parameter "
        "dengan data yang lebih kaya, tetap dengan pengujian ketat.",
        "**Validasi 2024 meleset 17,8%.** Prediksi 5,75 vs kenyataan 7,00 t/ha, di luar interval prediksi. "
        "Dampak: ada bias sistematis pada tahun yang sangat baik. Perbaikan: limpasan dinamis, bukan tetap 35%.",
        "**Bukan alat prakiraan setahun sebelumnya.** Tanpa cuaca tahun berjalan, galat melonjak ke 27,9% "
        "dan R\u00b2 menjadi \u22126,01. Dampak: tidak bisa dipakai untuk meramal panen sebelum musim. "
        "Perbaikan: gunakan sebagai model skenario, bukan peramal.",
        "**Hama dan penyakit tidak dimodelkan.** PHT hanya berupa faktor pengali. Dampak: kejadian 2020 "
        "dan 2023 tidak terjelaskan. Perbaikan: tambah submodel tekanan hama berbasis cuaca.",
        "**Parameter tanah dan limpasan kasar.** Limpasan tetap 35%, kedalaman akar tetap 300 mm, "
        "kemiringan lahan tidak dipakai. Dampak: tahun basah cenderung diremehkan. "
        "Perbaikan: limpasan sebagai fungsi kemiringan, tutupan, dan intensitas hujan.",
        "**Dua mesin tidak konsisten.** Mesin utama memakai RUE 1,52 dan Tb 6,8; mesin adaptasi memakai "
        "RUE 1,85 dan Tb 10,0. Dampak: angka absolut antar tab tidak boleh dibandingkan. "
        "Perbaikan: satukan parameter dalam satu berkas konfigurasi.",
        "**Skala data tidak cocok.** BPS adalah agregat kabupaten, sedangkan model bekerja per hektar "
        "ideal. Dampak: perbandingan mengandung asumsi bahwa seluruh lahan setara. "
        "Perbaikan: validasi dengan data plot atau kecamatan.",
        "**Ketidakpastian parameter lain diabaikan.** Selain RUE, semua parameter dianggap pasti. "
        "Dampak: interval prediksi terlalu sempit. Perbaikan: ensemble parameter (Monte Carlo parameter).",
        "**Utang teknis di antarmuka.** `index.html` lebih dari 1.700 baris, script berbagi ruang global, "
        "dan dua bug regresi sempat muncul. Dampak: perubahan kecil bisa merusak tab lain. "
        "Perbaikan: modularisasi (ES modules), build step, dan uji otomatis di browser.",
    ], size=10.0)

    b.table(
        ["Kekurangan", "Tingkat risiko", "Alasan"],
        [["Data latih sedikit", "**Tinggi**", "Mengguncang seluruh klaim akurasi"],
         ["Hama-penyakit tidak ada", "**Tinggi**", "Tahun anomali tidak bisa dijelaskan"],
         ["Dua mesin tidak konsisten", "Sedang", "Membingungkan pembaca, bukan merusak model"],
         ["Runoff dan tanah kasar", "Sedang", "Bias pada tahun ekstrem"],
         ["Utang teknis UI", "Rendah\u2013sedang", "Risiko regresi, bukan kesalahan ilmiah"]],
        [6.4, 3.4, 6.8], size=8.8, aligns=["l", "c", "l"], first_bold=True,
        caption="Peringkat kekurangan berdasarkan dampaknya terhadap kesimpulan.")

    b.h2("9.2  Jika ditanya \u201capa kelemahan terbesar?\u201d")
    b.p("Jawab dengan urutan ini:")
    b.nums([
        "**Generalisasi.** Model belajar dari delapan tahun normal. di luar itu, klaim akurasinya gugur.",
        "**Cakupan proses.** Hama, penyakit, dan faktor sosial-ekonomi tidak dimodelkan, padahal keduanya "
        "menentukan panen nyata.",
        "**Konsistensi internal.** Dua mesin dengan parameter berbeda membuat angka absolut tidak "
        "bisa dibandingkan antar tab.",
    ], size=10.0)
    b.callout("Jangan menjawab \u201cmodelnya kurang akurat\u201d",
              "Itu jawaban yang terlalu umum dan mudah dibantah. Lebih tepat: **\u201cakurasinya baik untuk tahun "
              "normal, tetapi belum teruji untuk tahun ekstrem dan tidak bisa dipakai meramal setahun "
              "sebelumnya.\u201d** Itu spesifik, didukung angka, dan menunjukkan pemahaman.", "hati")


def bab10(b):
    b.h1(10, "Rekomendasi Perbaikan")
    b.lead("Kritik tanpa jalan keluar hanya setengah pekerjaan. Berikut prioritas perbaikan yang kami "
           "susun berdasarkan rasio manfaat terhadap usaha.")

    b.table(
        ["Prioritas", "Perbaikan", "Manfaat", "Tingkat kesulitan"],
        [["**P0**", "Satukan parameter kedua mesin dalam satu berkas konfigurasi",
          "Menghilangkan kebingungan angka absolut", "Rendah"],
         ["**P0**", "Tambahkan data BPS 2025 sebagai validasi out-of-sample baru",
          "Menguji ulang klaim akurasi", "Rendah"],
         ["**P0**", "Tulis batas model langsung di antarmuka (bukan hanya di laporan)",
          "Mencegah salah tafsir pengguna", "Rendah"],
         ["**P1**", "Limpasan dinamis dari kemiringan, tutupan, dan intensitas hujan",
          "Mengurangi bias pada tahun basah", "Sedang"],
         ["**P1**", "Submodel hama-penyakit berbasis cuaca",
          "Menjelaskan tahun anomali", "Tinggi"],
         ["**P1**", "Ensemble parameter untuk interval yang lebih jujur",
          "Ketidakpastian tidak terlalu sempit", "Sedang"],
         ["**P2**", "Validasi dengan data plot/kecamatan, bukan agregat kabupaten",
          "Skala lebih sesuai", "Tinggi"],
         ["**P2**", "Modularisasi JavaScript dan uji browser otomatis",
          "Mengurangi risiko regresi", "Sedang"],
         ["**P2**", "Harga dan biaya dinamis dari data pasar",
          "Analisis ekonomi lebih realistis", "Sedang"]],
        [2.2, 7.6, 5.0, 1.8], size=8.4, aligns=["c", "l", "l", "c"])

    b.callout("Satu perbaikan yang paling berdampak",
              "Kalau hanya boleh memilih satu: **satukan kedua mesin**. Saat ini pembaca bisa melihat "
              "7,45 t/ha di satu tab dan 5,75 t/ha di tab lain untuk tahun yang sama, lalu menyimpulkan "
              "modelnya tidak konsisten. Padahal masalahnya ada di arsitektur, bukan di fisika. "
              "Satu konfigurasi bersama akan langsung menghilangkan kebingungan itu.", "info")


def bab11(b):
    b.h1(11, "Tanya-Jawab Kuis")
    b.lead("Tiga puluh enam pertanyaan yang paling mungkin muncul, disusun dari yang paling dasar. "
           "Jawaban sengaja singkat agar mudah diingat, tetapi tetap menyebut angka pendukung.")

    b.h2("A.  Konsep dasar")
    qa(b, 1, "Apa itu model simulasi?",
       "Penyederhanaan sistem nyata yang dihitung dengan aturan tertentu untuk melihat apa yang terjadi "
       "pada berbagai kondisi. Model kami meniru pertumbuhan buncis hari demi hari dari cuaca.")
    qa(b, 2, "Kenapa memakai model proses, bukan regresi atau machine learning?",
       "Karena pertanyaannya bukan hanya \u201cberapa hasilnya\u201d, tetapi \u201cmengapa berubah kalau tanggal tanam "
       "digeser\u201d. Model proses bisa menjawab sebab-akibat dan bisa diuji per tahap; regresi dan ML "
       "hanya mencocokkan pola.")
    qa(b, 3, "Apa beda kalibrasi dan validasi?",
       "Kalibrasi menyesuaikan parameter agar cocok dengan data latih. Validasi menguji pada data yang "
       "tidak dipakai menyesuaikan. Di proyek ini: kalibrasi 8 tahun (2014\u20132022), validasi 2024.")
    qa(b, 4, "Apa itu LOO-CV dan kenapa penting?",
       "Leave-one-out cross validation: satu tahun dikeluarkan, model dilatih pada tahun lain, lalu diuji "
       "pada tahun yang dikeluarkan. Diulang untuk semua tahun. Ini meniru ujian dengan soal baru, "
       "sehingga angka akurasinya lebih jujur.")
    qa(b, 5, "Mengapa hanya RUE yang dikalibrasi?",
       "Untuk menghindari overfitting. Kalau semua parameter bebas disesuaikan, model bisa menghafal "
       "delapan tahun data. RUE dipilih karena paling berpengaruh dan punya rentang pustaka yang jelas "
       "(1,50\u20132,20 g/MJ).")
    qa(b, 6, "Apa itu thermal unit?",
       "Akumulasi panas yang dibutuhkan tanaman untuk berpindah fase, dihitung dari suhu harian di atas "
       "suhu dasar. Rumusnya TU = maksimum(T \u2212 Tb, 0). Total kebutuhan buncis 972 \u00b0C\u00b7hari.")

    b.h2("B.  Model dan persamaan")
    qa(b, 7, "Sebutkan lima tahap mesin simulasi.",
       "Pra-pemrosesan cuaca; fenologi lima fase; neraca air harian; pertumbuhan biomassa; konversi "
       "ke polong segar.")
    qa(b, 8, "Kenapa ada lima fase, bukan tiga?",
       "Karena kebutuhan panas dan pola partisi berbeda: vegetatif awal, vegetatif aktif, pembungaan, "
       "pengisian polong, dan pemasakan. Fase pengisian polong paling menentukan hasil.")
    qa(b, 9, "Apa fungsi WDF?",
       "Water deficit factor, angka 0\u20131 yang menurunkan pertumbuhan ketika air tanah di bawah kebutuhan. "
       "WDF = 1 berarti air cukup; makin kecil, makin tertekan.")
    qa(b, 10, "Dari mana biomassa berasal?",
       "Dari cahaya matahari yang diserap kanopi. Radiasi dikali 0,5 (bagian photosynthetically active), "
       "dikali fraksi terserap menurut hukum Beer, lalu dikali RUE.")
    qa(b, 11, "Kenapa polong kering dikali 10?",
       "Karena buncis segar mengandung sekitar 90% air. Bobot kering 0,43 ton/ha setara 4,3 ton/ha "
       "polong segar.")
    qa(b, 12, "Apa itu respirasi pemeliharaan?",
       "Energi yang terus dipakai tanaman untuk bertahan hidup, bahkan tanpa tumbuh. Besarnya naik "
       "mengikuti suhu dengan faktor Q10 = 2 setiap kenaikan 10 \u00b0C.")
    qa(b, 13, "Bagaimana limpasan dihitung?",
       "Saat ini sebagai fraksi tetap 35% dari hujan. Ini sederhana dan menjadi salah satu kelemahan, "
       "karena tahun basah seharusnya punya limpasan yang berbeda.")

    b.h2("C.  Kalibrasi dan statistik")
    qa(b, 14, "Apa arti RMSE 0,247 t/ha?",
       "Rata-rata jarak antara prediksi dan kenyataan sekitar 0,25 ton per hektar. Kalau model bilang "
       "6,0 t/ha, kenyataan biasanya sekitar 5,75\u20136,25 t/ha.")
    qa(b, 15, "Apa arti R\u00b2 LOO 0,68?",
       "Sekitar 68% variasi hasil antar tahun berhasil dijelaskan model pada data yang tidak dipakai "
       "melatih. Sisanya dipengaruhi faktor lain, termasuk hama dan data.")
    qa(b, 16, "Kenapa R\u00b2 bisa negatif?",
       "Karena model bisa lebih buruk daripada sekadar menebak rata-rata. Pada uji ex-ante, R\u00b2 = \u22126,01: "
       "prakiraan tanpa cuaca tahun berjalan sangat jauh dari kenyataan.")
    qa(b, 17, "Kenapa R\u00b2 kalibrasi 0,727 tetapi LOO 0,680?",
       "Karena kalibrasi dihitung pada data yang dipakai melatih (in-sample). LOO dihitung pada tahun "
       "yang ditutup. Selisih kecil ini justru menunjukkan model tidak overfit.")
    qa(b, 18, "Apa arti MBE +0,016?",
       "Model hampir tidak punya bias. Positif berarti sedikit cenderung kelebihan, tetapi nilainya "
       "sangat kecil sehingga bisa diabaikan.")
    qa(b, 19, "Apa itu d Willmott?",
       "Ukuran kemiripan pola antara prediksi dan pengamatan, dari 0 sampai 1. Nilai 0,929 berarti pola "
       "model sangat mengikuti kenyataan.")
    qa(b, 20, "Kenapa validasi 2024 meleset 17,8%?",
       "Model memprediksi 5,75, kenyataan 7,00 t/ha. Tahun 2024 sangat baik, sementara limpasan tetap "
       "35% dan faktor non-cuaca tidak dimodelkan. Satu titik validasi belum cukup menyimpulkan bias permanen.")
    qa(b, 21, "Kenapa 2020 dan 2023 dikeluarkan? Apakah itu curang?",
       "Tidak, selama transparan. Keduanya tetap dilaporkan dengan galat 24,6% dan 58,6%, lalu diuji "
       "ulang dalam panel sensitivitas. 2020 adalah tahun pandemi; 2023 lonjakan data yang tidak wajar. "
       "Mengeluarkannya wajar, tetapi tetap menjadi keterbatasan.")
    qa(b, 22, "Apa itu interval prediksi 95%?",
       "Rentang tempat nilai sebenarnya kemungkinan berada. Untuk 2024: 5,10\u20136,41 t/ha, dihitung dari "
       "RMSE LOO dan distribusi t. Karena 7,00 di luar rentang, ada bias yang belum tertangkap.")
    qa(b, 23, "Kenapa uji prakiraan ex-ante gagal?",
       "Karena tanpa cuaca tahun berjalan, model hanya memakai iklim rata-rata. Variasi cuaca antar tahun "
       "justru sumber informasi utama. Galatnya 27,9%, jadi model ini bukan alat ramalan setahun sebelumnya.")

    b.h2("D.  Hasil dan interpretasi")
    qa(b, 24, "Berapa hasil rata-rata simulasi 30 tahun?",
       "5,92 t/ha, dengan simpangan baku 0,97, minimum 2,86, dan maksimum 7,29 t/ha. Ini simulasi risiko, "
       "bukan validasi BPS.")
    qa(b, 25, "Apa arti p10 = 4,56 t/ha?",
       "Pada 10% tahun terburuk, hasil turun di bawah 4,56 t/ha. Angka ini berguna untuk perencanaan "
       "karena melindungi dari kejutan tahun buruk.")
    qa(b, 26, "Kenapa M3 lebih tinggi daripada M2?",
       "Karena kenaikan CO\u2082 meningkatkan efisiensi fotosintesis dan masih menutupi tekanan panas. "
       "Baru pada M4 (+3,1 \u00b0C) tekanan panas dan kekeringan melampaui manfaat CO\u2082.")
    qa(b, 27, "Kenapa irigasi tidak menambah hasil pada 2024?",
       "Karena hujan 2024 sudah mencukupi. Model mencatat jumlah irigasi nol karena kebutuhan air "
       "terpenuhi; menambah air tidak menambah hasil.")
    qa(b, 28, "Kenapa \u201cP saja\u201d 16,26 t/ha, tetapi \u201cmulsa + P\u201d hanya 12,25 t/ha?",
       "Karena mulsa menahan pupuk sehingga P aktif melonjak ke 141,7 kg/ha, di atas optimum 97,9 kg/ha. "
       "Kurva respons P berbentuk kuadratik, jadi kelebihan pupuk menurunkan hasil.")
    qa(b, 29, "Berapa potensi paket lengkap dibanding konvensional?",
       "12,63 vs 7,45 t/ha (+69%), pendapatan bersih Rp3,70 juta vs Rp1,89 juta per 782 m\u00b2, dan risiko "
       "turun di bawah ambang dari 4,8% menjadi 0%.")
    qa(b, 30, "Bolehkah membandingkan 7,45 t/ha dengan 5,75 t/ha?",
       "Tidak. Keduanya berasal dari mesin berbeda dengan RUE dan Tb berbeda. Yang boleh dibandingkan "
       "adalah selisih di dalam satu mesin, misalnya konvensional vs paket lengkap.")

    b.h2("E.  Kode dan website")
    qa(b, 31, "Berkas mana yang harus dibaca pertama?",
       "`sim_engine.js`, khususnya `defaultParams()` dan komentar Tahap 0\u20134. Di situ seluruh logika inti "
       "berada. Setelah itu `calib_engine.js` untuk kalibrasi.")
    qa(b, 32, "Apa beda calib_engine dan adapt_engine?",
       "`calib_engine.js` menangani kalibrasi, validasi, LOO, baseline, dan risiko iklim. "
       "`adapt_engine.js` menangani skenario penyelamatan panen, ekonomi, dan Monte Carlo.")
    qa(b, 33, "Kenapa urutan script di index.html penting?",
       "Karena semua berkas dimuat sebagai classic script dan berbagi ruang global. Nama variabel yang "
       "sama bisa saling menimpa. Bug `clamp` membuat seluruh `adapt_engine.js` gagal dimuat.")
    qa(b, 34, "Apa bug kedua yang ditemukan?",
       "`ml is not defined` di `app_lab.js` saat tab Kalibrasi dibuka. Variabel `ml` belum dideklarasikan. "
       "Diperbaiki dengan `const ml = K.loo ? K.loo.metrik : null;`.")
    qa(b, 35, "Bagaimana membuktikan kode tidak \u201cmengarang\u201d massa?",
       "Setiap hari kode menghitung residu neraca air dan biomassa. Nilainya sekitar 10\u207b\u00b9\u00b2 sampai 10\u207b\u00b9\u2074, "
       "jauh di bawah ambang 10\u207b\u2076. Artinya tidak ada massa yang muncul atau hilang.")

    b.h2("F.  Batasan dan kritik")
    qa(b, 36, "Apa kelemahan terbesar model ini?",
       "Generalisasi. Model hanya belajar dari delapan tahun normal, tidak memodelkan hama-penyakit, dan "
       "tidak bisa dipakai meramal setahun sebelumnya. Akurasinya baik untuk tahun normal, tetapi belum "
       "teruji untuk tahun ekstrem.")
    qa(b, 37, "Kalau hanya satu perbaikan, apa yang dipilih?",
       "Menyatukan parameter kedua mesin. Saat ini angka absolut antar tab tidak bisa dibandingkan, dan "
       "itu membingungkan pembaca.")
    qa(b, 38, "Apakah model ini bisa dipakai di daerah lain?",
       "Belum tanpa kalibrasi ulang. Parameter tanah, pola hujan, dan kalender tanam berbeda. Yang bisa "
       "dipakai ulang adalah kerangka prosesnya, bukan nilai RUE dan geseran tanamnya.")
    qa(b, 39, "Apa pesan utama yang harus disampaikan?",
       "Model ini alat bantu berpikir yang transparan dan jujur, bukan peramal. Ia akurat pada tahun "
       "normal, berguna untuk membandingkan skenario, dan terbuka tentang batasnya.")


def bab12(b):
    b.h1(12, "Glosarium")
    b.lead("Istilah-istilah yang muncul di laporan, kode, dan kuis. Disusun alfabetis agar mudah dicari.")

    rows = [
        ["Baseline", "Pembanding sederhana (misalnya rata-rata historis) untuk menilai apakah model benar-benar berguna."],
        ["Change factor", "Metode menyusun skenario iklim dengan mengalikan/menambah faktor perubahan pada data historis."],
        ["d Willmott", "Ukuran kemiripan pola prediksi dan pengamatan; 1 = sempurna."],
        ["ETo", "Evapotranspirasi acuan, yaitu kebutuhan air tanaman standar; dihitung dengan FAO-56 Penman-Monteith."],
        ["Ex-ante", "Prakiraan tanpa mengetahui cuaca tahun yang diprediksi; kebalikan dari hindcast."],
        ["Hindcast", "Simulasi tahun tertentu dengan cuaca tahun itu yang sudah diketahui."],
        ["Intersepsi", "Hujan yang tertahan daun lalu menguap sebelum mencapai tanah."],
        ["Interval prediksi", "Rentang nilai tempat hasil sebenarnya kemungkinan berada."],
        ["Kalibrasi", "Menyesuaikan parameter model agar cocok dengan data pengamatan."],
        ["Kapasitas lapang (KL)", "Kadar air tanah setelah air gravitasi habis mengalir; pada model 0,38 m\u00b3/m\u00b3."],
        ["LAI", "Leaf Area Index, luas daun per luas lahan; menunjukkan kerapatan kanopi."],
        ["Limpasan (runoff)", "Bagian hujan yang mengalir di permukaan dan tidak masuk tanah."],
        ["LOO-CV", "Leave-one-out cross validation: uji dengan menutup satu tahun secara bergiliran."],
        ["MBE", "Mean Bias Error; menunjukkan kecenderungan model kelebihan atau kekurangan."],
        ["Monte Carlo", "Simulasi berulang dengan nilai acak dalam rentang wajar untuk melihat sebaran risiko."],
        ["Overfitting", "Model terlalu hafal data latih sehingga gagal pada data baru."],
        ["p10 / p90", "Persentil 10 dan 90 dari sebaran hasil; menggambarkan tahun buruk dan tahun baik."],
        ["Partisi", "Pembagian biomassa baru ke daun, batang, akar, dan polong."],
        ["PHT", "Pengendalian hama terpadu, mengutamakan cara hayati dan ambang ekonomi."],
        ["R\u00b2", "Koefisien determinasi; proporsi variasi yang dijelaskan model. Bisa negatif bila lebih buruk dari rata-rata."],
        ["Respirasi", "Pemakaian energi oleh tanaman; terdiri dari respirasi pertumbuhan dan pemeliharaan."],
        ["RMSE", "Root Mean Square Error; rata-rata jarak prediksi ke kenyataan, satuannya sama dengan data."],
        ["RUE", "Radiation Use Efficiency; efisiensi mengubah radiasi terserap menjadi biomassa (g/MJ)."],
        ["Senesens", "Penuaan tanaman, ditandai daun menguning dan hasil dialihkan ke polong."],
        ["SLA", "Specific Leaf Area; luas daun per gram bobot daun (cm\u00b2/g)."],
        ["Tb", "Suhu dasar, batas bawah suhu untuk pertumbuhan; di model utama 6,8 \u00b0C."],
        ["Thermal unit (TU)", "Akumulasi panas harian di atas Tb, satuan \u00b0C\u00b7hari."],
        ["Titik layu (TLP)", "Kadar air tanah saat tanaman tidak lagi mampu menyerap air; 0,15 m\u00b3/m\u00b3."],
        ["Validasi", "Menguji model pada data yang tidak dipakai saat kalibrasi."],
        ["WDF", "Water Deficit Factor; faktor 0\u20131 yang menekan pertumbuhan saat air kurang."],
    ]
    b.table(["Istilah", "Penjelasan sederhana"], rows, [4.2, 12.4], size=8.8, first_bold=True)


def lampiran(b):
    b.h1("A", "Tabel Lengkap & Checklist")
    b.p("Tabel berikut memuat seluruh tahun yang punya pembanding BPS, termasuk produksi dan luas panen "
        "asli. Kolom galat bertanda positif berarti model **kelebihan**, negatif berarti model **kekurangan**.")

    rows = [
        ["2011", "6.245,2", "1.010", "6,18", "6,31", "+2,1%", "lain"],
        ["2012", "7.686,8", "1.246", "6,17", "4,59", "\u221225,6%", "lain"],
        ["2013", "6.551,7", "972", "6,74", "6,07", "\u221210,0%", "lain"],
        ["2014", "5.808,1", "1.010", "5,75", "6,00", "+4,4%", "kalibrasi"],
        ["2015", "5.615,7", "892", "6,30", "6,66", "+5,8%", "kalibrasi"],
        ["2016", "6.813,7", "1.112", "6,13", "5,67", "\u22127,5%", "kalibrasi"],
        ["2017", "4.980,4", "936", "5,32", "5,28", "\u22120,8%", "kalibrasi"],
        ["2018", "5.237,4", "901", "5,81", "5,98", "+2,9%", "kalibrasi"],
        ["2019", "5.651,1", "894", "6,32", "6,20", "\u22122,0%", "kalibrasi"],
        ["2020", "5.779,7", "1.121", "5,16", "6,43", "+24,6%", "outlier"],
        ["2021", "4.796,3", "892", "5,38", "5,49", "+2,1%", "kalibrasi"],
        ["2022", "6.413,5", "943", "6,80", "6,65", "\u22122,2%", "kalibrasi"],
        ["2023", "10.388,6", "881", "11,79", "4,88", "\u221258,6%", "outlier"],
        ["2024", "6.400,4", "914", "7,00", "5,75", "\u221217,8%", "validasi"],
    ]
    b.table(
        ["Tahun", "Produksi (ton)", "Luas (ha)", "BPS (t/ha)", "Model (t/ha)", "Galat", "Status"],
        rows, [1.8, 3.2, 2.2, 2.8, 2.8, 2.6, 2.2], size=8.2,
        aligns=["c", "r", "r", "c", "c", "c", "l"],
        cell_colors={(i, 6): ("E8F5EC" if r[6] == "kalibrasi" else
                              "E0F2FE" if r[6] == "validasi" else
                              "FEE2E2" if r[6] == "outlier" else "F1F5F9")
                     for i, r in enumerate(rows)},
        caption="Data BPS dan hasil model untuk seluruh tahun pembanding.")

    b.h2("A.1  Rekapitulasi metrik semua pengujian")
    b.table(
        ["Pengujian", "n", "RMSE", "MAE", "MBE", "NRMSE", "Galat", "d", "R\u00b2"],
        [["Kalibrasi", "8", "0,247", "0,209", "+0,016", "4,14%", "3,46%", "0,929", "0,727"],
         ["LOO-CV", "8", "0,268", "0,220", "+0,005", "4,48%", "3,63%", "0,918", "0,680"],
         ["Validasi 2024", "1", "1,249", "1,249", "\u22121,249", "17,84%", "17,84%", "0,000", "n/a"],
         ["Validasi maju", "6", "0,530", "0,338", "\u22120,242", "8,68%", "5,15%", "0,789", "0,343"],
         ["Outlier 2020+2023", "2", "4,971", "4,093", "\u22122,822", "58,67%", "41,64%", "0,355", "\u22121,245"],
         ["Ex-ante", "6", "1,732", "1,616", "+1,616", "28,37%", "27,87%", "0,400", "\u22126,011"]],
        [4.0, 1.0, 1.8, 1.8, 1.8, 2.0, 1.8, 1.4, 1.8], size=8.0,
        aligns=["l", "c", "c", "c", "c", "c", "c", "c", "c"])

    b.h2("A.2  Parameter lengkap model utama")
    b.table(
        ["Parameter", "Nilai", "Satuan", "Sumber", "Dikalibrasi?"],
        [["Lat", "\u22127,731", "derajat", "Stamet DIY", "tidak"],
         ["Alt", "450", "mdpl", "Jurnal Untidar", "tidak"],
         ["Tb", "6,8", "\u00b0C", "Ferreira 1997", "tidak"],
         ["TU 5 fase", "76/306/79/392/119", "\u00b0C\u00b7hari", "Dapaah 1999; IPB 2024", "tidak"],
         ["RUE", "1,52 (awal 1,80)", "g/MJ", "Pustaka + kalibrasi", "**ya**"],
         ["k", "0,63", "\u2013", "Manshuri 2015", "tidak"],
         ["SLA", "250", "cm\u00b2/g", "Pustaka", "tidak"],
         ["kg (respirasi pertumbuhan)", "0,32", "\u2013", "Amthor 2000", "tidak"],
         ["km (pemeliharaan)", "0,031", "/hari", "Iesel & Seymour 2000", "tidak"],
         ["Zr", "300", "mm", "Asumsi", "tidak"],
         ["KL", "0,38", "m\u00b3/m\u00b3", "Latosol Magelang", "tidak"],
         ["TLP", "0,15", "m\u00b3/m\u00b3", "Latosol Magelang", "tidak"],
         ["Runoff", "0,35", "fraksi", "Asumsi praktik konvensional", "tidak"],
         ["U (Ritchie)", "12", "mm", "Pustaka", "tidak"],
         ["alpha (Ritchie)", "5,08", "mm/hari^0,5", "Pustaka", "tidak"],
         ["Kadar air polong", "90", "%", "Pustaka", "tidak"]],
        [4.4, 4.2, 2.6, 4.2, 1.8], size=7.8,
        aligns=["l", "c", "c", "l", "c"])

    b.h2("A.3  Angka wajib untuk kuis")
    b.table(
        ["Angka", "Arti"],
        [["**1,52 g/MJ**", "RUE hasil kalibrasi (dari 1,80)"],
         ["**972 \u00b0C\u00b7hari**", "Total thermal unit lima fase"],
         ["**8 + 1**", "Delapan tahun kalibrasi, satu tahun validasi"],
         ["**0,247 t/ha**", "RMSE kalibrasi"],
         ["**3,46%**", "Galat rata-rata kalibrasi"],
         ["**0,680**", "R\u00b2 LOO-CV"],
         ["**17,8%**", "Galat validasi 2024"],
         ["**27,9%**", "Galat prakiraan ex-ante"],
         ["**5,92 t/ha**", "Rata-rata simulasi risiko 30 tahun"],
         ["**4,56 t/ha**", "p10 risiko (tahun jelek)"],
         ["**12,63 vs 7,45**", "Paket lengkap vs konvensional (t/musim 2024)"],
         ["**10\u207b\u00b9\u00b2**", "Batas residu neraca (buktinya tidak mengarang massa)"]],
        [4.4, 12.2], size=9.0)

    b.h2("A.4  Checklist sepuluh menit sebelum kuis")
    b.p("\u2610  Bisa menjelaskan beda model proses, regresi, dan machine learning.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menyebut lima tahap mesin simulasi secara berurutan.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menjelaskan thermal unit dan angka 972 \u00b0C\u00b7hari.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menjelaskan mengapa hanya RUE yang dikalibrasi.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menyebut RMSE 0,247; galat 3,46%; R\u00b2 LOO 0,680.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menjelaskan arti LOO dan mengapa angkanya lebih rendah.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menjelaskan mengapa 2024 meleset 17,8%.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menjelaskan mengapa 2020 dan 2023 dikeluarkan \u2014 dan bahwa itu bukan curang.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menyebut kelemahan terbesar: generalisasi dan cakupan proses.", size=10.4, space_after=1.5)
    b.p("\u2610  Bisa menyebut satu perbaikan prioritas: menyatukan parameter kedua mesin.", size=10.4, space_after=1.5)

    b.spacer(6)
    p = b.doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    r = p.add_run("Penutup")
    r.bold = True; r.font.size = Pt(13); r.font.color.rgb = RGBColor.from_string(D)
    p = b.doc.add_paragraph()
    p.paragraph_format.line_spacing = 1.25
    p.paragraph_format.keep_together = True
    b._rich(p, "Model ini tidak sempurna, dan tidak perlu sempurna. Yang penting adalah kita tahu "
               "**di mana ia bisa dipercaya**: pada tahun normal, untuk membandingkan skenario, dan untuk "
               "menunjukkan bagaimana cuaca bekerja pada tanaman. Di luar itu, ia adalah peta yang berguna "
               "\u2014 bukan wilayah itu sendiri. Semoga buku ini membantu kamu menjawab kuis dengan tenang, "
               "dan menjelaskan model ini dengan jujur.", size=11.0, color="334155")
