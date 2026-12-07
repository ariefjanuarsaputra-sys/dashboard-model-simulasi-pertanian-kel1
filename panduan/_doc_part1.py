# -*- coding: utf-8 -*-
"""Isi dokumen bagian 1: sampul, pengantar, Bab 1-6."""
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from _doc_lib import (Book, D, G, G2, S, A, R, MUT, INK, BG_G, BG_S, BG_A,
                      BG_R, LINE, _pbdr, _shade, _set_style_font, HEAD_FONT, BODY_FONT)

FIG = "_fig"


def cover(b):
    doc = b.doc
    b.spacer(20)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(0)
    p.add_run().add_picture("logo_kelompok1.png", width=Cm(3.3))
    b.spacer(16)

    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(6)
    r = p.add_run("PROYEK PBL  \u00b7  PEMODELAN SISTEM PERTANIAN")
    r.bold = True; r.font.size = Pt(8); r.font.color.rgb = RGBColor.from_string(G)
    _pbdr(p, "bottom", G, 14, 10)

    b.spacer(14)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(2); p.paragraph_format.line_spacing = 1.0
    r = p.add_run("Model Simulasi\nBuncis Magelang")
    r.bold = True; r.font.size = Pt(33); r.font.color.rgb = RGBColor.from_string(D)
    r.font.name = HEAD_FONT
    r._element.rPr.rFonts.set(qn("w:hAnsi"), HEAD_FONT)

    b.spacer(10)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("Memahami proses pemodelan dan model yang sudah dibangun")
    r.font.size = Pt(13.5); r.font.color.rgb = RGBColor.from_string("334155")

    b.spacer(26)
    t = doc.add_table(rows=1, cols=1)
    t.autofit = False
    t.alignment = 1
    cell = t.cell(0, 0); cell.width = Cm(14.2)
    _shade(cell._tc.get_or_add_tcPr(), "F0F9F3")
    b._cell_borders(cell, G, 6)
    b._cell_margins(t, 160, 200, 160, 200)
    par = cell.paragraphs[0]; par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    par.paragraph_format.space_after = Pt(2)
    r = par.add_run("BAHAN BELAJAR UNTUK KUIS")
    r.bold = True; r.font.size = Pt(9); r.font.color.rgb = RGBColor.from_string(G2)
    par2 = cell.add_paragraph(); par2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    par2.paragraph_format.space_after = Pt(0)
    r = par2.add_run("Bahasa sehari-hari  \u00b7  dilengkapi angka, grafik, dan tanya-jawab")
    r.font.size = Pt(9.5); r.font.color.rgb = RGBColor.from_string("475569")

    b.spacer(60)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run("KASUS  ")
    r.bold = True; r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
    r = p.add_run("Buncis (Phaseolus vulgaris L.) di Kabupaten Magelang, Jawa Tengah")
    r.font.size = Pt(9.5); r.font.color.rgb = RGBColor.from_string("334155")

    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run("DATA  ")
    r.bold = True; r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
    r = p.add_run("Cuaca ERA5-Land 1996\u20132025  \u00b7  Produksi BPS 2011\u20132024")
    r.font.size = Pt(9.5); r.font.color.rgb = RGBColor.from_string("334155")

    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("BENTUK  ")
    r.bold = True; r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
    r = p.add_run("Website simulasi 9 tab + mesin hitung JavaScript")
    r.font.size = Pt(9.5); r.font.color.rgb = RGBColor.from_string("334155")

    b.spacer(46)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("Disusun jujur: kekuatan model ditunjukkan, kelemahannya tidak disembunyikan.")
    r.italic = True; r.font.size = Pt(8.5); r.font.color.rgb = RGBColor.from_string(MUT)


def howto(b):
    p = b.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.page_break_before = True
    r = p.add_run("Sebelum Mulai")
    r.bold = True; r.font.size = Pt(22); r.font.color.rgb = RGBColor.from_string(D)
    r.font.name = HEAD_FONT
    _pbdr(p, "bottom", G, 12, 8)

    b.lead("Buku ini bukan laporan teknis yang harus dibaca urut dari depan. "
           "Anggap saja seperti buku resep: kamu bisa langsung ke bagian yang paling "
           "dibutuhkan, lalu kembali ke konsep kalau ada istilah yang belum jelas.")

    b.h2("Tiga jalur membaca")
    b.table(
        ["Kalau kamu...", "Baca bagian", "Perkiraan waktu"],
        [["baru pertama kali melihat model ini", "Bab 1 \u2192 Bab 2 \u2192 Bab 4 \u2192 Bab 8\u20139", "35 menit"],
         ["sedang menyiapkan jawaban kuis", "Bab 5 \u2192 Bab 8\u20139 \u2192 Bab 11 (tanya-jawab)", "30 menit"],
         ["mau menjelaskan kodenya", "Bab 4 \u2192 Bab 7 \u2192 lampiran", "25 menit"],
         ["tinggal 10 menit sebelum kuis", "Peta Satu Halaman \u2192 Bab 11 \u2192 lampiran D", "10 menit"]],
        [5.6, 8.2, 2.8], aligns=["l", "l", "c"], size=9.2, first_bold=True)

    b.h2("Tanda di sepanjang buku")
    b.table(
        ["Tanda", "Artinya"],
        [["**INGAT**", "Konsep inti yang paling sering keluar di kuis."],
         ["**HATI-HATI**", "Batasan atau jebakan yang mudah salah dipahami."],
         ["**FAKTA**", "Angka hasil hitungan model yang bisa dikutip."],
         ["**CARA KERJA**", "Penjelasan bagian dalam kode, untuk yang mau teknis."]],
        [3.2, 13.4], size=9.2)

    b.callout("Janji buku ini",
              "Setiap angka di sini berasal dari model yang benar-benar dijalankan, bukan dari perkiraan. "
              "Kalau ada angka yang tidak bisa dipertanggungjawabkan, itu akan ditulis sebagai keterbatasan.",
              "info")

    b.spacer(4)
    b.p("Satu pesan sebelum masuk: **model yang baik bukan model yang selalu benar, "
        "tetapi model yang jujur tentang kapan ia benar dan kapan ia salah.** "
        "Sepanjang buku ini kita akan sering kembali ke prinsip itu.", size=10.8, color="334155")


def onepage(b):
    p = b.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.page_break_before = True
    r = p.add_run("Peta Satu Halaman")
    r.bold = True; r.font.size = Pt(22); r.font.color.rgb = RGBColor.from_string(D)
    r.font.name = HEAD_FONT
    _pbdr(p, "bottom", G, 12, 8)
    b.p("Kalau hanya ada waktu sepuluh menit, hafalkan halaman ini.", size=9.6, color=MUT)

    b.spacer(6)
    b.cards([
        ("1,52", "RUE terkalibrasi", "g/MJ \u2014 satu-satunya\nparameter yang ditala"),
        ("972", "Total thermal unit", "\u00b0C\u00b7hari untuk 5 fase\ndari tanam sampai panen"),
        ("0,247", "RMSE kalibrasi", "t/ha \u2014 rata-rata\nmeleset \u00bc ton"),
        ("0,680", "R\u00b2 LOO-CV", "daya duga out-of-sample\n8 tahun normal"),
        ("3,5%", "Galat rata-rata", "selisih model vs BPS\npada tahun normal"),
        ("17,8%", "Galat tahun 2024", "model meremehkan\npanen yang bagus"),
    ], cols=3)

    b.h2("Lima kalimat yang harus bisa diucapkan")
    b.nums([
        "**Model ini model proses, bukan regresi.** Ia menghitung pertumbuhan hari demi hari "
        "dari cuaca, air tanah, dan cahaya, lalu menghasilkan polong segar dalam ton per hektar.",
        "**Yang dikalibrasi hanya RUE**, yaitu efisiensi mengubah cahaya menjadi biomassa. "
        "Nilainya turun dari 1,80 menjadi **1,52 g/MJ**; parameter lain diambil dari pustaka.",
        "**Pada 8 tahun normal, model meleset rata-rata 0,25 t/ha (3,5%)** dengan R\u00b2 0,73. "
        "Saat diuji LOO \u2014 dilatih tanpa tahun yang diuji \u2014 R\u00b2 turun wajar ke 0,68.",
        "**Validasi 2024 meleset 17,8%** (prediksi 5,75 vs BPS 7,00 t/ha). Artinya model bagus "
        "untuk tahun biasa, tetapi belum menangkap tahun yang luar biasa baik.",
        "**Model ini bukan alat prakiraan setahun sebelumnya.** Tanpa cuaca tahun berjalan, "
        "galatnya melonjak ke 28%. Kegunaannya adalah menjelaskan dan membandingkan skenario.",
    ], size=10.2)

    b.callout("Kesimpulan satu paragraf",
              "Kami membangun model simulasi buncis yang transparan dan terkalibrasi pada data BPS Magelang. "
              "Model ini akurat untuk tahun normal (galat 3,5%), menjaga neraca air dan massa, serta mampu "
              "membandingkan skenario cuaca dan praktik tanam. Namun ia hanya belajar dari delapan tahun, "
              "belum memasukkan hama-penyakit, dan tidak bisa dipakai meramal panen setahun ke depan.",
              "ingat")


def bab1(b):
    b.h1(1, "Gambaran Besar")
    b.lead("Bayangkan punya laboratorium buncis di dalam laptop. Kita bisa mengubah tanggal tanam, "
           "menambah hujan, menaikkan suhu, atau mengganti cara bertani \u2014 lalu melihat hasilnya "
           "dalam hitungan detik, tanpa harus menunggu satu musim tanam.")

    b.h2("1.1  Apa yang sebenarnya kami bangun?")
    b.p("Kami membangun dua benda yang saling terhubung:")
    b.bullets([
        "**Website simulasi** berisi sembilan tab: dashboard, animasi pertumbuhan, sensitivitas per hari, "
        "lab skenario, kalibrasi, kelayakan tanam, penyelamatan panen, tabel ekspor, dan daftar rumus.",
        "**Mesin hitung** berisi lima berkas JavaScript yang menjalankan perhitungan fisika tanaman: "
        "`sim_engine.js`, `calib_engine.js`, `adapt_engine.js`, `app.js`, dan `app_lab.js`.",
    ])
    b.p("Intinya bukan animasi yang bagus, melainkan **rantai perhitungan yang bisa dipertanggungjawabkan**: "
        "dari data cuaca harian, menjadi air tanah, menjadi biomassa, menjadi polong segar, lalu dibandingkan "
        "dengan angka resmi BPS.")

    b.callout("Analogi yang bisa dipakai saat presentasi",
              "Model ini seperti **pembukuan warung**. Setiap hari dicatat: uang masuk (hujan, irigasi, cahaya), "
              "uang keluar (penguapan, respirasi), dan sisa saldo (air tanah, biomassa). Kalau pembukuan benar, "
              "saldo akhir tidak mungkin muncul dari udara. Di model kami, selisih pembukuan air dan biomassa "
              "hanya sekitar 10\u207b\u00b9\u2074 \u2014 praktis nol.", "fakta")

    b.h2("1.2  Tiga pertanyaan yang ingin dijawab")
    b.table(
        ["Pertanyaan", "Jawaban singkat", "Ada di tab"],
        [["Berapa hasil panen buncis pada cuaca tertentu?",
          "Simulasi harian menghasilkan ton/ha, lengkap dengan rentang ketidakpastian.",
          "Dashboard"],
         ["Kapan waktu tanam yang paling menguntungkan?",
          "Tanggal tanam diuji satu per satu; skor gabungan hasil dan risiko menentukan pilihan.",
          "Kelayakan Tanam"],
         ["Apa yang bisa menyelamatkan panen saat cuaca buruk?",
          "Empat tuas: mulsa, pupuk P, irigasi kritis, dan pengendalian hama hayati.",
          "Penyelamatan Panen"]],
        [6.4, 7.4, 3.0], size=9.2, first_bold=True)

    b.h2("1.3  Ruang lingkup: apa yang model ini bukan")
    b.p("Sama pentingnya dengan daftar kemampuan adalah daftar batas. Model ini **bukan**:")
    b.bullets([
        "**bukan prakiraan cuaca** \u2014 ia memakai cuaca yang sudah terjadi atau skenario yang kita tentukan;",
        "**bukan model hama dan penyakit** \u2014 serangan hama hanya masuk sebagai faktor pengali di modul adaptasi;",
        "**bukan model ekonomi pasar** \u2014 harga jual dan biaya produksi dianggap tetap;",
        "**bukan pengganti percobaan lapangan** \u2014 ia alat bantu berpikir, bukan bukti agronomis.",
    ], tight=True)

    b.h2("1.4  Siapa yang bisa memakainya?")
    b.table(
        ["Pengguna", "Yang bisa dilakukan", "Yang perlu diingat"],
        [["Petani / penyuluh", "Membandingkan tanggal tanam dan paket perawatan.",
          "Angka adalah potensi, bukan jaminan."],
         ["Mahasiswa", "Belajar rantai proses dari cuaca ke hasil.",
          "Perhatikan asumsi di setiap tahap."],
         ["Pengambil kebijakan", "Melihat arah risiko iklim dan kesenjangan hasil.",
          "Skala kabupaten, bukan petak sawah."]],
        [3.6, 7.2, 5.8], size=9.2, first_bold=True)


def bab2(b):
    b.h1(2, "Konsep Pemodelan, Tanpa Jargon")
    b.lead("Sebelum membedah modelnya, kita perlu sepakat dulu: apa itu model, dan kenapa ada banyak "
           "jenis model dengan kelebihan masing-masing?")

    b.h2("2.1  Model itu apa?")
    b.p("Model adalah **penyederhanaan yang sengaja dibuat**. Peta tidak berukuran sebesar kotanya, "
        "tetapi cukup untuk menunjukkan jalan. Model tanaman juga begitu: kita tidak meniru setiap daun, "
        "cukup meniru proses yang menentukan hasil.")
    b.p("Ada dua bagian yang selalu ada di model kami:")
    b.bullets([
        "**Resep** \u2014 aturan bagaimana tanaman tumbuh: butuh panas, air, dan cahaya; "
        "semakin banyak cahaya terserap, semakin banyak biomassa terbentuk.",
        "**Buku kas** \u2014 aturan keseimbangan: air yang masuk harus sama dengan air yang keluar "
        "atau tersimpan; biomassa baru harus berasal dari cahaya yang diserap.",
    ], tight=True)
    b.p("Kalau buku kasnya tidak seimbang, model akan menghasilkan panen dari keajaiban. Karena itu "
        "kami memeriksa **residu** \u2014 sisa selisih \u2014 di setiap langkah.")

    b.h2("2.2  Empat pendekatan yang biasa dipakai")
    b.table(
        ["Pendekatan", "Cara kerjanya", "Kelebihan", "Kelemahan", "Cocok untuk"],
        [["Regresi", "Mencari hubungan antar angka, misal hujan vs hasil.",
          "Cepat, mudah dijelaskan.", "Tidak paham proses; mudah salah kalau data berubah.",
          "Data banyak, pola stabil."],
         ["Machine learning", "Algoritma mencari pola sendiri dari data besar.",
          "Akurasi tinggi bila data melimpah.", "\u201cKotak hitam\u201d, rawan menghafal data.",
          "Prediksi jangka pendek."],
         ["Model proses", "Menghitung fisika tanaman hari demi hari.",
          "Transparan, bisa diuji per tahap, bisa ekstrapolasi.",
          "Butuh banyak parameter; bisa meleset bila proses terlewat.",
          "Skenario \u201cbagaimana jika\u201d."],
         ["Hibrida", "Model proses + koreksi statistik.",
          "Menggabungkan kelebihan keduanya.", "Lebih rumit; dua sumber galat.",
          "Operasional tingkat lanjut."]],
        [3.0, 4.2, 3.6, 3.6, 2.4], size=8.2)

    b.p("Model kami memilih **model proses murni**, lalu menambahkan uji statistik sebagai pembanding "
        "\u2014 bukan sebagai tambalan. Alasannya sederhana: pertanyaan kita bukan sekadar \u201cberapa hasilnya\u201d, "
        "tetapi **\u201cmengapa hasilnya berubah kalau tanggal tanam digeser?\u201d** Pertanyaan seperti itu hanya bisa "
        "dijawab kalau prosesnya dimodelkan.")

    b.h2("2.3  Delapan langkah proses pemodelan")
    b.figure(f"{FIG}/fig_langkah.png", "Delapan langkah yang kami tempuh, dari pertanyaan sampai komunikasi hasil.")
    b.table(
        ["Langkah", "Yang kami lakukan", "Bukti di proyek"],
        [["1. Rumuskan masalah", "Menerjemahkan kebutuhan menjadi besaran yang bisa dihitung: hasil (t/ha), "
          "tanggal tanam, dan risiko.", "Tiga pertanyaan di Bab 1."],
         ["2. Kumpulkan data", "Cuaca harian 30 tahun, produksi BPS 14 tahun, dan parameter dari jurnal.",
          "`weather_history.js`, tabel BPS."],
         ["3. Susun kerangka", "Menggambar kotak: cuaca \u2192 air \u2192 cahaya \u2192 biomassa \u2192 polong.",
          "Gambar 4.1."],
         ["4. Tulis persamaan", "Menulis ETo, thermal unit, neraca air, RUE, respirasi, dan partisi.",
          "`sim_engine.js`."],
         ["5. Implementasi", "Menerjemahkan persamaan menjadi kode dan antarmuka web.",
          "Lima berkas mesin + `index.html`."],
         ["6. Kalibrasi", "Mencari nilai RUE yang paling cocok dengan BPS, dalam rentang pustaka.",
          "Grid 1,50\u20132,20 g/MJ."],
         ["7. Validasi", "Menguji pada tahun yang tidak dipakai melatih, plus LOO dan baseline.",
          "Bab 5."],
         ["8. Komunikasi", "Menyajikan hasil beserta ketidakpastian dan batasnya.",
          "Sembilan tab + buku ini."]],
        [3.3, 8.7, 4.6], size=8.6, first_bold=True)

    b.h2("2.4  Bahasa statistik untuk orang biasa")
    b.p("Kuis sering menanyakan arti angka-angka ini. Hafalkan analoginya, bukan rumusnya.")
    b.table(
        ["Istilah", "Analogi sederhana", "Cara membaca"],
        [["RMSE", "Rata-rata jarak tebakan ke kenyataan (selalu positif).",
          "Makin kecil makin baik; satuannya sama dengan hasil (t/ha)."],
         ["MAE", "Rata-rata selisih tanpa memperhatikan arah.",
          "Mirip RMSE, tetapi tidak menghukum kesalahan besar."],
         ["MBE", "Bias: apakah model cenderung kelebihan atau kekurangan.",
          "Positif = model kemurahan; negatif = model pelit."],
         ["NRMSE", "RMSE dibagi rata-rata pengamatan, jadi persen.",
          "Bisa dibandingkan antar skala."],
         ["R\u00b2", "Berapa persen naik-turun hasil antar tahun yang berhasil dijelaskan.",
          "1 = sempurna; 0 = tidak lebih baik dari menebak rata-rata; negatif = lebih buruk."],
         ["d (Willmott)", "Kemiripan pola, bukan hanya selisih.",
          "Mendekati 1 = pola mengikuti kenyataan."],
         ["LOO", "\u201cUjian dengan soal yang belum pernah dilihat\u201d: satu tahun ditutup, sisanya jadi bahan belajar.",
          "Angka LOO adalah klaim daya duga yang jujur."],
         ["Interval prediksi", "Rentang wajar tempat nilai sebenarnya kemungkinan berada.",
          "Makin lebar, makin tidak pasti."]],
        [2.7, 7.2, 6.7], size=8.6, first_bold=True)

    b.callout("Jebakan paling umum",
              "R\u00b2 kalibrasi dan R\u00b2 LOO bukan angka yang sama. Yang pertama dihitung pada data yang "
              "dipakai melatih (in-sample), jadi selalu terlihat bagus. Yang kedua dihitung pada tahun yang "
              "ditutup (out-of-sample), jadi lebih rendah \u2014 dan lebih jujur. Saat ditanya \u201cakurasinya berapa?\u201d, "
              "sebutkan **RMSE 0,25 t/ha dan R\u00b2 LOO 0,68**, bukan R\u00b2 0,73.", "hati")

    b.h2("2.5  Kalibrasi dan validasi itu beda")
    b.p("**Kalibrasi** = menyesuaikan parameter agar model cocok dengan data. **Validasi** = menguji "
        "model pada data yang tidak ikut disesuaikan. Kalau keduanya dilakukan pada data yang sama, "
        "kita hanya mengukur kemampuan menghafal, bukan kemampuan memahami.")
    b.table(
        ["", "Kalibrasi", "Validasi"],
        [["Tahun yang dipakai", "2014\u20132019, 2021\u20132022 (8 tahun)", "2024 (1 tahun)"],
         ["Yang disesuaikan", "RUE", "Tidak ada \u2014 parameter dibekukan"],
         ["Tujuan", "Mencari nilai yang paling masuk akal", "Mengukur kejujuran di tahun baru"],
         ["Hasil", "RMSE 0,247 t/ha", "Galat 17,8%"]],
        [4.2, 6.4, 6.0], size=9.0, first_bold=True)

    b.p("Perhatikan bahwa hasil validasi **lebih buruk** daripada kalibrasi. Itu normal dan justru tanda "
        "proses yang sehat. Model yang hasil validasinya sama bagusnya dengan kalibrasi patut dicurigai "
        "bocor data.")


def bab3(b):
    b.h1(3, "Data: Bahan Bakar Model")
    b.lead("Tidak ada model tanpa data. Bagian ini menjelaskan data apa yang masuk, dari mana asalnya, "
           "dan mengapa pemilihan tahun bisa mengubah kesimpulan.")

    b.h2("3.1  Cuaca harian 30 tahun")
    b.p("Data cuaca berasal dari **ERA5-Land**, kumpulan data iklim reanalisis yang mencakup Kabupaten "
        "Magelang. Tersedia 30 tahun, dari 1996 sampai 2025, satu baris per hari. Setiap baris berisi enam "
        "besaran:")
    b.table(
        ["Besaran", "Satuan", "Dipakai untuk"],
        [["Suhu udara rata-rata", "\u00b0C", "Thermal unit, respirasi, ambang panas"],
         ["Kelembapan relatif", "%", "Perhitungan ETo (evapotranspirasi)"],
         ["Curah hujan", "mm/hari", "Neraca air dan limpasan"],
         ["Kecepatan angin", "m/s", "Perhitungan ETo"],
         ["Radiasi matahari", "MJ/m\u00b2/hari", "Fotosintesis (RUE) dan ETo"],
         ["Lama penyinaran", "jam", "Pemeriksaan kualitas data radiasi"]],
        [5.6, 3.4, 7.6], size=9.2, first_bold=True)
    b.p("Satu tahun berisi sekitar 365 baris \u00d7 6 kolom. Tiga puluh tahun berarti sekitar **11.000 baris** "
        "yang harus dibaca dan dirapikan sebelum dipakai. Berkas `weather_history.js` menyimpan data ini "
        "dalam bentuk padat agar website tetap ringan.")

    b.h2("3.2  Produksi BPS 2011\u20132024")
    b.p("Data resmi Badan Pusat Statistik memberi dua angka per tahun: produksi (ton) dan luas panen (ha). "
        "Keduanya dibagi untuk mendapatkan **produktivitas**:")
    b.code("produktivitas (t/ha) = produksi (ton) / luas panen (ha)\n\n"
           "contoh 2024: 6.400,4 ton / 914 ha = 7,003 t/ha")
    b.p("Angka inilah yang dianggap \u201ckenyataan\u201d saat menilai model. Perlu diingat, ini data **agregat "
        "kabupaten**, bukan hasil petak percobaan. Variasi antar tahun bisa berasal dari cuaca, tetapi bisa "
        "juga dari cara petani mencatat, perubahan luas panen, atau faktor pasar.")

    b.callout("Kenapa hanya 14 tahun?",
              "Data BPS yang tersedia dan konsisten untuk komoditas ini dimulai 2011. Empat belas tahun "
              "terdengar banyak, tetapi setelah dua tahun anomali dikeluarkan, yang tersisa hanya **8 tahun "
              "untuk melatih dan 1 tahun untuk menguji**. Inilah keterbatasan data terbesar dalam proyek ini.",
              "hati")

    b.h2("3.3  Parameter dari pustaka")
    b.p("Tidak semua angka boleh dikarang. Parameter yang punya dasar ilmiah diambil dari jurnal, "
        "seperti contoh berikut.")
    b.table(
        ["Parameter", "Nilai", "Sumber / alasan"],
        [["Suhu dasar (Tb)", "6,8 \u00b0C", "Ferreira et al. 1997 \u2014 batas bawah pertumbuhan buncis"],
         ["Koefisien kepunahan cahaya (k)", "0,63", "Manshuri et al. 2015 \u2014 kerapatan kanopi buncis"],
         ["Luas daun spesifik (SLA)", "250 cm\u00b2/g", "Rentang pustaka 200\u2013300"],
         ["Rentang RUE", "1,50\u20132,20 g/MJ", "Pustaka buncis; menjadi batas kalibrasi"],
         ["Koefisien tanaman (kc)", "0,50\u20131,05", "FAO-56 untuk Phaseolus vulgaris"],
         ["Kadar air polong segar", "90%", "Buncis segar; bobot kering hanya 10%"]],
        [6.6, 3.6, 6.4], size=9.0, first_bold=True)

    b.h2("3.4  Pembagian tahun: mengapa 2020 dan 2023 dikeluarkan?")
    b.p("Tidak semua tahun diperlakukan sama. Ada tiga peran:")
    b.figure(f"{FIG}/fig_timeline.png",
             "Peran setiap tahun. Hanya tahun normal yang dipakai melatih; 2024 dikunci untuk validasi.", 15.6)
    b.table(
        ["Peran", "Tahun", "Jumlah", "Alasan"],
        [["Kalibrasi", "2014\u20132019, 2021\u20132022", "8", "Tahun normal, tidak ada guncangan besar"],
         ["Validasi", "2024", "1", "Data terbaru, dikunci sejak awal"],
         ["Outlier", "2020, 2023", "2", "2020 pandemi; 2023 lonjakan data tidak wajar"],
         ["Konteks iklim", "1996\u20132013, 2025", "19", "Simulasi risiko, bukan klaim akurasi"]],
        [3.4, 5.2, 1.8, 6.2], size=9.0, aligns=["l", "l", "c", "l"], first_bold=True)

    b.p("Mengeluarkan data itu selalu berisiko terlihat seperti \u201ccari enak\u201d. Karena itu kami melakukan dua hal: "
        "(1) kedua tahun tetap **dilaporkan** dengan galatnya, dan (2) kami menguji ulang model dengan "
        "memasukkan tahun-tahun tersebut pada panel sensitivitas (Bab 5.9). Hasilnya justru menunjukkan "
        "betapa rapuhnya kesimpulan \u2014 dan itu kami tulis apa adanya.")


def bab4(b):
    b.h1(4, "Anatomi Model: Bedah Mesin")
    b.lead("Inilah jantung proyek. Kita akan mengikuti satu tahun tanam, hari demi hari, dari data cuaca "
           "sampai angka ton per hektar. Setiap tahap dijelaskan dengan tiga pertanyaan: apa, kenapa, dan "
           "contoh angkanya.")

    b.figure(f"{FIG}/fig_pipeline.png",
             "Alur mesin simulasi. Setiap kotak adalah fungsi yang bisa diperiksa terpisah di dalam kode.", 15.4)

    b.h2("4.1  Tahap 0 \u2014 Pra-pemrosesan cuaca")
    b.p("**Apa:** merapikan data mentah menjadi deret harian yang siap dipakai. **Kenapa:** satu baris "
        "yang salah tanggal bisa menggeser seluruh musim tanam.")
    b.bullets([
        "Satuan diseragamkan: suhu \u00b0C, hujan mm/hari, radiasi MJ/m\u00b2/hari.",
        "Baris dengan tanggal tidak valid atau nilai kosong dibuang.",
        "Tanggal tanam digeser **+3 hari** dari tanggal kalender, mengikuti kebiasaan tanam lokal.",
        "Data dipotong mulai tanggal tanam, bukan 1 Januari.",
    ], tight=True)
    b.p("Geseran +3 hari ini **dipatok**, tidak dikalibrasi ulang di setiap lipatan. Alasannya: kalau "
        "geseran ikut menyesuaikan diri, uji LOO menjadi rapuh dan hasilnya tidak bisa dipercaya.")

    b.h2("4.2  Tahap 1 \u2014 Fenologi: stopwatch panas")
    b.p("**Apa:** menentukan fase pertumbuhan berdasarkan akumulasi panas, bukan kalender. **Kenapa:** "
        "tanaman tidak tahu tanggal; ia tahu berapa banyak panas yang sudah diterima.")
    b.code("TU harian = maksimum(suhu harian \u2212 Tb, 0)\n"
           "TU kumulatif = jumlah TU harian sampai hari itu\n"
           "pindah fase ketika TU kumulatif melewati batas fase")
    b.p("Dengan Tb = 6,8 \u00b0C, hari bersuhu 24,5 \u00b0C menyumbang 17,7 \u00b0C\u00b7hari. Total kebutuhan "
        "sampai panen adalah **972 \u00b0C\u00b7hari**, terbagi dalam lima fase:")
    b.table(
        ["Fase", "Nama fase", "Kebutuhan TU", "Akhir kumulatif", "Perkiraan hari"],
        [["1", "Vegetatif awal", "76 \u00b0C\u00b7hari", "76", "\u00b14\u20135 hari"],
         ["2", "Vegetatif aktif", "306 \u00b0C\u00b7hari", "382", "\u00b117 hari"],
         ["3", "Pembungaan", "79 \u00b0C\u00b7hari", "461", "\u00b14\u20135 hari"],
         ["4", "Pengisian polong", "392 \u00b0C\u00b7hari", "853", "\u00b122 hari"],
         ["5", "Pemasakan / senesens", "119 \u00b0C\u00b7hari", "972", "\u00b17 hari"]],
        [1.4, 5.0, 3.8, 3.2, 3.2], size=9.0, aligns=["c", "l", "c", "c", "c"])
    b.p("Perhatikan: fase 4 paling lama dan paling menentukan hasil. Di situlah cekaman air dan panas "
        "paling merugikan. Karena itu modul penyelamatan memprioritaskan irigasi pada fase ini.")

    b.h2("4.3  Tahap 2 \u2014 Neraca air harian")
    b.p("**Apa:** menghitung berapa air yang tersedia untuk tanaman setiap hari. **Kenapa:** air adalah "
        "faktor pertama yang membatasi hasil di lahan tadah hujan.")
    b.p("Urutan perhitungannya konsisten setiap hari:")
    b.nums([
        "**ETo** \u2014 evapotranspirasi acuan dihitung dengan Penman-Monteith FAO-56 dari suhu, kelembapan, "
        "angin, dan radiasi.",
        "**Intersepsi** \u2014 sebagian hujan tertahan daun dan menguap; makin lebat kanopi, makin besar bagian "
        "yang tertahan.",
        "**Limpasan** \u2014 pada praktik konvensional, **35% hujan langsung menjadi limpasan** "
        "(`runoff_frac = 0,35`).",
        "**Infiltrasi** \u2014 sisanya masuk ke \u201cbak tanah\u201d sedalam 300 mm, dengan kapasitas lapang 0,38 dan "
        "titik layu 0,15 m\u00b3/m\u00b3.",
        "**Evaporasi tanah** \u2014 model dua tahap Ritchie: tahap 1 sebesar 12 mm setelah hujan, lalu melambat "
        "mengikuti akar waktu.",
        "**WDF** \u2014 *water deficit factor*, angka 0\u20131 yang menekan pertumbuhan bila air di bawah kebutuhan.",
    ])
    b.callout("Analogi bak air",
              "Bayangkan tanah sebagai bak 300 mm. Hujan mengisi, tanaman dan tanah menguap mengeluarkan. "
              "Selama isi bak di atas 38% kapasitas, tanaman santai. Begitu turun mendekati 15%, akar mulai "
              "kesulitan dan pertumbuhan melambat \u2014 itulah WDF.", "info")

    b.h2("4.4  Tahap 3 \u2014 Dari cahaya menjadi biomassa")
    b.p("**Apa:** mengubah radiasi matahari yang terserap menjadi bobot kering tanaman. **Kenapa:** "
        "hampir seluruh bahan kering berasal dari fotosintesis.")
    b.p("Tiga persamaan inti, disederhanakan:")
    b.code("1) cahaya terserap = 0,5 \u00d7 radiasi \u00d7 (1 \u2212 e^(\u2212k \u00d7 LAI))\n"
           "2) biomassa baru = RUE \u00d7 cahaya terserap \u00d7 WDF\n"
           "3) biomassa bersih = biomassa baru \u2212 respirasi pertumbuhan \u2212 respirasi pemeliharaan")
    b.p("Faktor 0,5 muncul karena hanya sekitar setengah radiasi matahari berada pada panjang gelombang "
        "yang bisa dipakai fotosintesis. Fungsi eksponensial berasal dari **hukum Beer**: kanopi yang lebih "
        "rapat menyerap lebih banyak cahaya, tetapi dengan tambahan yang makin kecil.")
    b.p("Setelah terbentuk, biomassa dibagi ke empat organ mengikuti matriks partisi lima fase:")
    b.table(
        ["Fase", "Daun", "Batang", "Akar", "Polong"],
        [["1. Vegetatif awal", "62%", "22%", "16%", "0%"],
         ["2. Vegetatif aktif", "62%", "27%", "11%", "0%"],
         ["3. Pembungaan", "50%", "32%", "10%", "8%"],
         ["4. Pengisian polong", "36%", "30%", "10%", "24%"],
         ["5. Pemasakan", "12%", "28%", "10%", "50%"]],
        [6.0, 2.6, 2.6, 2.6, 2.6], size=9.2, aligns=["l", "c", "c", "c", "c"], first_bold=True)
    b.p("Pada fase 5, daun mulai menua dan sebagian hasil fotosintesis dialihkan ke polong. Inilah yang "
        "membuat panen bisa terus bertambah meski kanopi sudah menua.")

    b.h2("4.5  Tahap 4 \u2014 Dari biomassa ke polong segar")
    b.p("Model menghitung **bobot kering polong**. Karena buncis dijual segar, bobot kering dikonversi "
        "dengan kadar air 90%:")
    b.code("polong segar = polong kering \u00d7 10")
    b.p("Contoh: 0,43 ton/ha polong kering menjadi **4,3 ton/ha polong segar**. Angka inilah yang "
        "dibandingkan dengan produktivitas BPS.")

    b.h2("4.6  Parameter yang menentukan")
    b.table(
        ["Parameter", "Nilai default", "Nilai setelah kalibrasi", "Peran"],
        [["RUE", "1,80 g/MJ", "**1,52 g/MJ**", "Efisiensi cahaya \u2192 biomassa"],
         ["Tb", "6,8 \u00b0C", "tetap", "Batas suhu untuk thermal unit"],
         ["k", "0,63", "tetap", "Kerapatan penyerapan cahaya kanopi"],
         ["SLA", "250 cm\u00b2/g", "tetap", "Luas daun per gram daun"],
         ["Zr", "300 mm", "tetap", "Kedalaman zona akar efektif"],
         ["Runoff", "0,35", "tetap", "Fraksi hujan menjadi limpasan"],
         ["KL / TLP", "0,38 / 0,15", "tetap", "Kapasitas lapang dan titik layu"],
         ["Kadar air polong", "90%", "tetap", "Konversi kering \u2192 segar"]],
        [3.8, 4.0, 4.4, 4.4], size=8.8, aligns=["l", "c", "c", "l"], first_bold=True)

    b.callout("Satu hari di dalam model (urutan sebenarnya)",
              "1) baca cuaca hari itu \u2192 2) tambahkan TU dan cek fase \u2192 3) hitung ETo \u2192 "
              "4) hitung intersepsi dan limpasan \u2192 5) perbarui isi air tanah \u2192 6) hitung WDF \u2192 "
              "7) hitung cahaya terserap \u2192 8) hitung biomassa baru, kurangi respirasi \u2192 "
              "9) bagi biomassa ke organ \u2192 10) perbarui LAI \u2192 11) catat hasil hari itu. "
              "Semua langkah ini diulang 40\u2013110 kali sampai tanaman matang.", "cara kerja")

    b.h2("4.7  Bukti neraca tidak bocor")
    b.p("Setiap hari, kode menghitung selisih antara air/biomassa yang seharusnya dan yang tercatat. "
        "Nilai mutlak terbesar disebut **residu**. Pada semua skenario yang kami uji, residu berada di "
        "kisaran 10\u207b\u00b9\u00b2 sampai 10\u207b\u00b9\u2074 \u2014 jauh di bawah ambang 10\u207b\u2076.")
    b.p("Artinya, model tidak pernah \u201cmengarang\u201d air atau biomassa. Kalau ada hasil panen, ia benar-benar "
        "berasal dari cahaya yang diserap dan air yang tersedia. Ini terdengar teknis, tetapi inilah bukti "
        "paling kuat bahwa model bukan sekadar pencocok angka.")


def bab5(b):
    b.h1(5, "Kalibrasi dan Validasi: Uji Kejujuran")
    b.lead("Bagian ini adalah yang paling sering ditanyakan di kuis. Kita akan melihat bagaimana model "
           "ditala, seberapa akurat ia, dan \u2014 yang lebih penting \u2014 di mana ia gagal.")

    b.h2("5.1  Mengapa hanya satu parameter yang dikalibrasi?")
    b.p("Model punya puluhan parameter. Kalau semuanya bebas disesuaikan, model bisa \u201cmenghafal\u201d delapan "
        "tahun data dan terlihat sempurna, tetapi gagal total di tahun baru. Praktik itu disebut overfitting.")
    b.p("Kami membatasi diri:")
    b.bullets([
        "**RUE dikalibrasi** karena ia parameter paling berpengaruh dan punya rentang pustaka yang jelas "
        "(1,50\u20132,20 g/MJ).",
        "**Geseran tanam dipatok +3 hari** mengikuti kalender lokal, tidak ikut mencari nilai terbaik.",
        "**Parameter lain dibekukan** pada nilai pustaka.",
    ], tight=True)
    b.p("Hasilnya adalah model yang mungkin tidak \u201cseakurat\u201d model banyak parameter, tetapi jauh lebih "
        "jujur saat diuji pada tahun yang belum pernah dilihat.")

    b.h2("5.2  Hasil kalibrasi")
    b.p("Pencarian dilakukan dua tahap: grid kasar 0,05 g/MJ di seluruh rentang, lalu penghalusan lokal. "
        "Nilai terbaik adalah **RUE = 1,52 g/MJ**, turun dari 1,80 g/MJ.")
    b.table(
        ["Tahun", "Status", "BPS (t/ha)", "Model (t/ha)", "Galat"],
        [["2011", "lain", "6,18", "6,31", "+2,1%"],
         ["2012", "lain", "6,17", "4,59", "\u221225,6%"],
         ["2013", "lain", "6,74", "6,07", "\u221210,0%"],
         ["2014", "kalibrasi", "5,75", "6,00", "+4,4%"],
         ["2015", "kalibrasi", "6,30", "6,66", "+5,8%"],
         ["2016", "kalibrasi", "6,13", "5,67", "\u22127,5%"],
         ["2017", "kalibrasi", "5,32", "5,28", "\u22120,8%"],
         ["2018", "kalibrasi", "5,81", "5,98", "+2,9%"],
         ["2019", "kalibrasi", "6,32", "6,20", "\u22122,0%"],
         ["2020", "outlier", "5,16", "6,43", "+24,6%"],
         ["2021", "kalibrasi", "5,38", "5,49", "+2,1%"],
         ["2022", "kalibrasi", "6,80", "6,65", "\u22122,2%"],
         ["2023", "outlier", "11,79", "4,88", "\u221258,6%"],
         ["2024", "validasi", "7,00", "5,75", "\u221217,8%"]],
        [2.0, 3.0, 3.4, 3.4, 3.6], size=8.4,
        aligns=["c", "l", "c", "c", "c"],
        cell_colors={(i, 1): ("E8F5EC" if r[1] == "kalibrasi" else
                              "E0F2FE" if r[1] == "validasi" else
                              "FEE2E2" if r[1] == "outlier" else "F1F5F9")
                     for i, r in enumerate([
                         ["2011", "lain", "", "", ""], ["2012", "lain", "", "", ""],
                         ["2013", "lain", "", "", ""], ["2014", "kalibrasi", "", "", ""],
                         ["2015", "kalibrasi", "", "", ""], ["2016", "kalibrasi", "", "", ""],
                         ["2017", "kalibrasi", "", "", ""], ["2018", "kalibrasi", "", "", ""],
                         ["2019", "kalibrasi", "", "", ""], ["2020", "outlier", "", "", ""],
                         ["2021", "kalibrasi", "", "", ""], ["2022", "kalibrasi", "", "", ""],
                         ["2023", "outlier", "", "", ""], ["2024", "validasi", "", "", ""]])},
        caption="Perbandingan hasil model dengan produktivitas BPS 2011\u20132024.")

    b.figure(f"{FIG}/fig_scatter.png",
             "Hasil model vs hasil BPS. Titik hijau adalah tahun kalibrasi, biru tahun validasi, "
             "silang merah dua tahun outlier.", 11.6)

    b.p("Delapan tahun kalibrasi berada dekat garis ideal. Dua tahun outlier jauh meleset ke arah yang "
        "berlawanan: 2020 model terlalu tinggi, 2023 model terlalu rendah. Pola ini menunjukkan bahwa "
        "faktor non-cuaca \u2014 pandemi dan anomali pencatatan \u2014 tidak tertangkap model.")

    b.h2("5.3  Angka ringkas dan cara membacanya")
    b.table(
        ["Metrik", "Kalibrasi (8 th)", "LOO-CV (8 th)", "Arti sederhana"],
        [["RMSE", "0,247 t/ha", "0,268 t/ha", "Rata-rata meleset seperempat ton"],
         ["MAE", "0,209 t/ha", "0,220 t/ha", "Selisih absolut rata-rata"],
         ["MBE", "+0,016 t/ha", "+0,005 t/ha", "Hampir tidak ada bias"],
         ["NRMSE", "4,14%", "4,48%", "Galat relatif terhadap rata-rata"],
         ["Galat rata-rata", "3,46%", "3,63%", "Selisih persen rata-rata"],
         ["d (Willmott)", "0,929", "0,918", "Pola mengikuti kenyataan"],
         ["R\u00b2", "0,727", "0,680", "68% variasi antar tahun terjelaskan"],
         ["Korelasi (r)", "0,864", "0,843", "Hubungan linear kuat"]],
        [3.4, 4.0, 4.0, 5.2], size=8.8, aligns=["l", "c", "c", "l"], first_bold=True)

    b.p("**Cara membacanya untuk orang awam:** kalau model bilang 6,0 t/ha, hasil sebenarnya biasanya "
        "berada sekitar 5,75\u20136,25 t/ha. Itu cukup baik untuk perencanaan, tetapi belum cukup untuk "
        "menentukan harga kontrak.")

    b.h2("5.4  LOO-CV: angka daya duga yang jujur")
    b.p("LOO (\u201cleave-one-out\u201d) bekerja seperti ini: satu tahun dikeluarkan, model dilatih pada tujuh tahun "
        "sisanya, lalu diuji pada tahun yang dikeluarkan. Prosedur diulang delapan kali.")
    b.table(
        ["Pengujian", "RMSE", "R\u00b2", "Kesimpulan"],
        [["In-sample (data latih)", "0,247", "0,727", "Terlihat paling bagus, tapi terlalu optimistis"],
         ["LOO-CV (data uji)", "0,268", "0,680", "Hanya sedikit lebih buruk \u2014 tidak overfit"],
         ["Kenaikan galat", "+8,3%", "\u22120,047", "Wajar untuk model proses sederhana"]],
        [6.4, 3.0, 3.0, 4.2], size=9.0, aligns=["l", "c", "c", "l"], first_bold=True)
    b.p("Kenaikan RMSE hanya 8% saat pindah dari data latih ke data uji. Inilah bukti utama bahwa model "
        "tidak menghafal. Bandingkan dengan model yang overfit: RMSE bisa melonjak dua sampai tiga kali.")

    b.h2("5.5  Validasi 2024: tahun yang tidak pernah dilihat model")
    b.p("Tahun 2024 dikunci sejak awal. Model memprediksi **5,75 t/ha**, kenyataan BPS **7,00 t/ha**. "
        "Galatnya **\u221217,8%**, arahnya model **meremehkan** panen.")
    b.p("Interval prediksi 95% untuk tahun itu adalah **5,10\u20136,41 t/ha**. Nilai 7,00 berada di luar "
        "interval. Artinya, ini bukan sekadar noise acak: ada sesuatu yang sistematis belum tertangkap.")
    b.p("Dugaan penyebab, yang harus disebut jujur saat kuis:")
    b.bullets([
        "**Tahun 2024 sangat baik** \u2014 hujan cukup, serangan hama rendah, dan panen melimpah.",
        "**Fraksi limpasan tetap 35%** terlalu besar pada tahun basah, sehingga air yang tersedia "
        "dalam model lebih sedikit daripada kenyataan.",
        "**Faktor non-cuaca** seperti pupuk, tenaga kerja, dan varietas unggul tidak dimodelkan.",
        "**Satu titik validasi** tidak cukup untuk menyimpulkan bias permanen.",
    ], tight=True)

    b.h2("5.6  Dua tahun outlier")
    b.table(
        ["Tahun", "BPS", "Model", "Galat", "Dugaan penyebab"],
        [["2020", "5,16", "6,43", "+24,6%", "Pandemi: input dan tenaga kerja terganggu, bukan cuaca"],
         ["2023", "11,79", "4,88", "\u221258,6%", "Lonjakan produksi tidak wajar; curiga data atau panen luar biasa"]],
        [1.8, 2.2, 2.2, 2.2, 8.2], size=8.8, aligns=["c", "c", "c", "c", "l"], first_bold=True)
    b.p("Pada kedua tahun ini, model proses murni tidak punya peluang. Ia tidak tahu ada pandemi, dan "
        "tidak tahu ada lonjakan data. Mengeluarkannya dari kalibrasi adalah keputusan yang wajar, "
        "**asalkan tetap dilaporkan** seperti sekarang.")

    b.h2("5.7  Empat uji kejujuran tambahan")
    b.p("Selain LOO dan validasi 2024, kami menjalankan empat pengujian lain. Hasilnya beragam \u2014 dan "
        "yang buruk tetap ditulis.")
    b.table(
        ["Uji", "Cara kerja", "Hasil", "Kesimpulan"],
        [["Validasi maju", "Latih tahun-tahun sebelum t, uji tahun t.", "RMSE 0,530; galat 5,15% (n=6)",
          "Cukup baik, kecuali 2024"],
         ["Validasi blok", "Latih satu blok tahun, uji blok lain.", "RMSE 0,52\u20130,53; R\u00b2 0,06\u20130,10",
          "Level hasil tertebak, naik-turun antar tahun lemah"],
         ["Pembanding baseline", "Bandingkan dengan iklim rata-rata dan tahun sebelumnya.", "RMSE model 0,127 vs 0,649",
          "Lima kali lebih baik, tetapi n kecil"],
         ["Prakiraan ex-ante", "Tanpa cuaca tahun uji, pakai iklim normal.", "Galat 27,9%; R\u00b2 \u22126,01",
          "Bukan alat ramalan setahun sebelumnya"]],
        [3.4, 5.6, 4.4, 4.2], size=8.4, first_bold=True)

    b.callout("Cara menyebutkan hasil ini dengan benar",
              "Jangan bilang \u201cmodel ini akurat 95%\u201d. Bilang: **\u201cPada delapan tahun normal, model meleset "
              "rata-rata 0,25 t/ha atau 3,5%, dengan R\u00b2 LOO 0,68. Pada tahun 2024 yang luar biasa baik, "
              "model meremehkan 17,8%. Tanpa cuaca tahun berjalan, galatnya 28%.\u201d**", "ingat")

    b.h2("5.8  Ketidakpastian dan risiko 30 tahun")
    b.figure(f"{FIG}/fig_risiko.png",
             "Sebaran hasil simulasi pada 30 tahun cuaca historis. Ini simulasi risiko, bukan validasi BPS.", 15.2)
    b.p("Model dijalankan pada seluruh tahun cuaca 1996\u20132025. Hasilnya: rata-rata **5,92 t/ha**, simpangan "
        "baku 0,97, dengan rentang dari 2,86 sampai 7,29 t/ha.")
    b.table(
        ["Ukuran", "Nilai (t/ha)", "Artinya"],
        [["Rata-rata", "5,92", "Harapan hasil pada iklim 30 tahun"],
         ["p10", "4,56", "10% tahun terburuk berada di bawah ini"],
         ["Median", "6,11", "Nilai tengah"],
         ["p90", "6,94", "10% tahun terbaik berada di atas ini"],
         ["Minimum", "2,86", "Tahun paling buruk (kemungkinan besar kekeringan)"],
         ["Maksimum", "7,29", "Tahun paling mendukung"]],
        [4.0, 4.0, 8.6], size=9.0, aligns=["l", "c", "l"], first_bold=True)
    b.p("Angka p10 inilah yang berguna untuk perencanaan: **satu dari sepuluh tahun, hasil bisa turun di "
        "bawah 4,56 t/ha**. Petani yang hanya melihat rata-rata akan kecelekaan pada tahun buruk.")

    b.h2("5.9  Uji sensitivitas: kesimpulan bergantung pada tahun yang dipilih")
    b.figure(f"{FIG}/fig_skema.png",
             "R\u00b2 LOO-CV di bawah empat skema pemilihan tahun. Hanya dengan mengganti tahun, "
             "kesimpulan berubah drastis.", 15.8)
    b.p("Ini adalah temuan yang paling penting untuk kejujuran model:")
    b.bullets([
        "Delapan tahun normal: **R\u00b2 = 0,680** \u2014 terlihat baik.",
        "Tambahkan 2020: **R\u00b2 = 0,038** \u2014 hampir tidak lebih baik dari menebak rata-rata.",
        "Tambahkan 2024: **R\u00b2 = 0,130** \u2014 turun tajam.",
        "Tambahkan 2011\u20132013: **R\u00b2 = \u22120,505** \u2014 lebih buruk daripada menebak rata-rata.",
    ], tight=True)
    b.p("Kesimpulannya bukan \u201cmodel ini buruk\u201d, melainkan **\u201cklaim akurasi model ini hanya berlaku untuk "
        "tahun-tahun normal\u201d**. Di luar itu, ia belum teruji. Menyembunyikan fakta ini akan menjadi "
        "kesalahan ilmiah yang jauh lebih besar daripada memiliki model sederhana.")

    b.callout("Angka yang harus dihafal",
              "Kalibrasi: RMSE **0,247** t/ha \u00b7 galat **3,46%** \u00b7 R\u00b2 **0,727** \u00b7 d **0,929**. "
              "LOO: RMSE **0,268** \u00b7 R\u00b2 **0,680**. Validasi 2024: **\u221217,8%**. "
              "Ex-ante: **27,9%**. Risiko 30 tahun: rata-rata **5,92**, p10 **4,56**.", "fakta")


def bab6(b):
    b.h1(6, "Skenario dan Penyelamatan Panen")
    b.lead("Setelah model terkalibrasi, ia bisa dipakai untuk menjawab \u201cbagaimana jika\u201d. Ada dua jenis "
           "skenario: skenario iklim jangka panjang, dan skenario tindakan yang bisa dilakukan petani musim ini.")

    b.h2("6.1  Lima horizon iklim (M0\u2013M4)")
    b.p("Skenario iklim disusun dengan **change factor** musiman: suhu naik, hujan Desember\u2013Februari "
        "bertambah, hujan Juni\u2013Agustus berkurang, dan CO\u2082 meningkat. Hasil simulasi untuk tanam 1 Maret 2024:")
    b.figure(f"{FIG}/fig_monsun.png",
             "Hasil simulasi pada lima horizon iklim. Kenaikan CO\u2082 sempat menutupi dampak panas, "
             "tetapi pada M4 panas dan kekeringan mendominasi.", 15.2)
    b.table(
        ["Skenario", "Periode", "Kenaikan suhu", "CO\u2082", "Hasil (t/ha)"],
        [["M0-Base", "Historis", "0", "402 ppm", "7,87"],
         ["M1-Near", "2030-an", "+0,6 \u00b0C", "446 ppm", "7,52"],
         ["M2-Mid", "2050-an", "+1,0 \u00b0C", "502 ppm", "7,30"],
         ["M3-High", "2070-an", "+1,5 \u00b0C", "602 ppm", "7,93"],
         ["M4-Extr", "2080-an", "+3,1 \u00b0C", "702 ppm", "6,51"]],
        [3.2, 3.2, 4.0, 3.4, 2.8], size=9.0,
        aligns=["l", "c", "c", "c", "c"], first_bold=True)

    b.p("Perhatikan pola yang **tidak monoton**: M3 lebih tinggi daripada M2. Ini bukan kesalahan. "
        "Kenaikan CO\u2082 menaikkan efisiensi fotosintesis dan menutupi sebagian tekanan panas. Baru pada M4, "
        "panas dan kekeringan melampaui manfaat CO\u2082, sehingga hasil turun tajam.")

    b.h2("6.2  CO\u2082 dan suhu: dua kekuatan yang berlawanan")
    b.p("Uji faktorial 4 \u00d7 4 (CO\u2082 402\u2013702 ppm \u00d7 kenaikan suhu 0\u20133 \u00b0C) menghasilkan 16 sel. "
        "Pada kombinasi CO\u2082 702 ppm dan +3 \u00b0C, tanaman matang lebih cepat (46 hari) dengan hasil "
        "**7,67 t/ha**. Artinya, tanaman \u201cterburu-buru\u201d menyelesaikan siklus karena panas, dan hasilnya "
        "lebih rendah daripada baseline 7,87 t/ha meski CO\u2082 tinggi.")

    b.h2("6.3  Tanggal tanam dan air")
    b.p("Sembilan kombinasi tanggal tanam (\u221215, 0, +15 hari) dan protokol air (tadah hujan, irigasi "
        "defisit, irigasi penuh) diuji. Hasil terbaik ada pada **tanggal standar dengan irigasi penuh: 9,02 t/ha**.")
    b.table(
        ["Tanggal tanam", "Tadah hujan", "Irigasi defisit (120 mm)", "Irigasi penuh (300 mm)"],
        [["15 hari lebih awal", "7,34", "8,96", "8,70"],
         ["Standar", "7,93", "8,97", "**9,02**"],
         ["15 hari lebih lambat", "6,29", "6,81", "6,83"]],
        [4.4, 4.0, 4.6, 4.6], size=9.2, aligns=["l", "c", "c", "c"], first_bold=True)
    b.p("Menunda tanam 15 hari menurunkan hasil sekitar **1,6\u20132,2 t/ha**, lebih besar daripada manfaat "
        "irigasi. Urutan prioritasnya jelas: **jangan terlambat tanam dulu**, baru pikirkan irigasi.")

    b.h2("6.4  Empat tuas penyelamatan panen")
    b.p("Modul adaptasi (`adapt_engine.js`) memodelkan empat tindakan yang realistis dilakukan petani:")
    b.table(
        ["Tuas", "Mekanisme di model", "Efek utama"],
        [["**Mulsa jerami + guludan kontur**", "Limpasan 0,350 \u2192 0,126; evaporasi tahap 1 "
          "12 \u2192 7,5 mm; suhu mikro \u22120,4 \u00b0C; pencucian P 0,195 \u2192 0,015.",
          "Air lebih tersimpan, pupuk tidak hanyut"],
         ["**Pupuk P tepat dosis & waktu**", "Dosis 97,9 kg/ha, diberikan saat TU = 76 \u00b0C\u00b7hari "
          "(\u00b16 HST), bukan kaku 21 HST.", "Akar terbentuk saat dibutuhkan"],
         ["**Irigasi tetes fase kritis**", "6,5 mm/hari hanya pada pembungaan dan pengisian polong.",
          "Menghindari keguguran bunga"],
         ["**PHT hayati**", "Menekan tekanan hama sebagai faktor pengali pertumbuhan.",
          "Kehilangan hasil berkurang"]],
        [4.8, 8.2, 3.6], size=8.4)

    b.h2("6.5  Contoh nyata: 2024, tanam 4 Maret")
    b.p("Kita bandingkan praktik konvensional (mulsa bekas, P 58 kg/ha kaku 21 HST, tanpa irigasi, "
        "tanpa PHT) dengan paket lengkap.")
    b.figure(f"{FIG}/fig_rescue.png",
             "Hasil panen dan kontribusi tiap tuas pada simulasi 2024. Irigasi tidak menambah hasil "
             "karena hujan sudah mencukupi.", 16.0)
    b.table(
        ["Indikator", "Konvensional", "Paket lengkap", "Perubahan"],
        [["Hasil polong segar", "7,45 t/ha", "**12,63 t/ha**", "+69%"],
         ["Pendapatan bersih (782 m\u00b2)", "Rp1.887.832", "**Rp3.696.577**", "+Rp1,81 juta"],
         ["Risiko di bawah ambang", "4,8%", "0%", "Lebih aman"],
         ["Skenario buruk (p5)", "Rp1.000.017", "Rp2.760.824", "+Rp1,76 juta"],
         ["Produksi tingkat kabupaten", "6.813 ton", "11.544 ton", "+69%"]],
        [6.2, 3.8, 3.8, 2.8], size=8.8, aligns=["l", "c", "c", "c"], first_bold=True)
    b.p("Angka ekonomi memakai luas 782 m\u00b2 (0,0782 ha), harga Rp5.000/kg, dan struktur biaya dari "
        "pustaka. Risiko dihitung dengan **Monte Carlo 500 undian**, memvariasikan hasil (\u00b118%) dan harga "
        "(\u00b112%).")

    b.h2("6.6  Mengapa pupuk P bisa \u201ckebablasan\u201d?")
    b.p("Ini pertanyaan bagus yang sering muncul karena hasilnya terlihat aneh:")
    b.table(
        ["Perlakuan", "Hasil (t/ha)", "P aktif (kg/ha)", "Penjelasan"],
        [["Konvensional", "7,45", "76,7", "Sebagian P tercuci limpasan"],
         ["P saja", "16,26", "104,6", "P cukup, limpasan tetap tinggi"],
         ["Mulsa + P", "12,25", "141,7", "Mulsa menahan P, tetapi dosis jadi berlebih"],
         ["Paket lengkap", "12,63", "141,7", "Sama, ditambah PHT"]],
        [4.4, 3.6, 4.0, 4.6], size=8.8, aligns=["l", "c", "c", "l"], first_bold=True)
    b.p("Hubungan dosis P dan hasil berbentuk **kurva kuadratik** dengan titik optimum 97,9 kg/ha. "
        "Ketika mulsa mengurangi pencucian, P yang tersedia melonjak ke 141,7 kg/ha \u2014 di atas optimum. "
        "Kelebihan pupuk tidak menambah hasil, bahkan sedikit menekan.")
    b.callout("Pelajaran agronomis",
              "Mulsa dan pupuk tidak bisa dinilai terpisah. Mulsa mengubah nasib pupuk. Karena itu "
              "paket lengkap tidak sama dengan \u201cjumlahkan saja efek masing-masing tuas\u201d \u2014 ada interaksi.",
              "ingat")

    b.h2("6.7  Dua mesin, dua angka yang tidak boleh dibandingkan")
    b.p("Ada satu detail arsitektur yang wajib diketahui sebelum mengutip angka:")
    b.table(
        ["", "Mesin utama (`sim_engine.js`)", "Mesin adaptasi (`adapt_engine.js`)"],
        [["RUE", "1,52 g/MJ (terkalibrasi)", "1,85 g/MJ (pustaka)"],
         ["Suhu dasar", "6,8 \u00b0C", "10,0 \u00b0C"],
         ["KL / TLP", "0,38 / 0,15", "0,34 / 0,14"],
         ["Dipakai untuk", "Dashboard, kalibrasi, skenario iklim", "Penyelamatan panen, ekonomi"]],
        [3.2, 6.6, 6.6], size=9.0, first_bold=True)
    b.callout("Jangan campur angkanya",
              "Hasil 7,45 t/ha dari mesin adaptasi **tidak boleh** dibandingkan langsung dengan prediksi "
              "5,75 t/ha dari mesin utama untuk tahun yang sama. Keduanya memakai parameter berbeda. "
              "Yang boleh dibandingkan adalah **selisih di dalam satu mesin** \u2014 misalnya konvensional vs "
              "paket lengkap. Menyatukan kedua mesin adalah rekomendasi perbaikan nomor satu kami.", "bahaya")
