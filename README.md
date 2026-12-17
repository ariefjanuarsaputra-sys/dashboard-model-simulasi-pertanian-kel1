# Model Simulasi Buncis Magelang

Repositori ini berisi dua bagian yang berdiri sendiri:

| Folder | Isi | Untuk siapa |
|---|---|---|
| [`model/`](model/) | Website simulasi pertumbuhan buncis, kalibrasi, dan skenario adaptasi | Pengguna, dosen, petani, penyuluh |
| [`panduan/`](panduan/) | Dokumen panduan Word/PDF beserta skrip pembuatnya | Pembaca panduan dan pengembang dokumen |

Semua aset yang dibutuhkan masing-masing bagian sudah berada di dalam foldernya. Tidak ada dependensi silang saat menjalankan website maupun saat membangun ulang dokumen.

---

## 1. Menjalankan website

### Cara cepat

Buka `model/index.html` langsung di browser.

### Cara yang disarankan (server lokal)

Beberapa browser membatasi fitur halaman saat dibuka lewat `file://`. Jalankan server statis dari dalam folder `model/`:

```powershell
cd model
py -m http.server 8000
```

Lalu buka <http://localhost:8000>.

> Website memuat Chart.js dan SheetJS dari CDN, serta forecast musiman dari Open-Meteo Seasonal Forecast API. Koneksi internet diperlukan untuk fitur-fitur tersebut. Data cuaca historis 1996–2025 sudah tersimpan lokal di `weather_history.js`.

### Tanya Model (asisten offline)

Halaman terpisah `model/tanya.html` menyediakan asisten tanya-jawab tentang model dan hasil simulasi untuk dosen atau pengunjung. Halaman ini juga ditautkan dari topbar dan footer dashboard.

- **Murni statis** — tanpa CDN, tanpa API key, tanpa internet; seluruh berkas ada di `model/` (`tanya.html`, `tanya.css`, `tanya.js`, `tanya-kb.js`, `tanya-brain.js`).
- **Bukan LLM generatif** — jawaban berasal dari basis pengetahuan lokal (70 entri, 9 topik) ditambah perhitungan langsung oleh `sim_engine.js` untuk pertanyaan what-if: suhu, CO₂, tanggal tanam, dan irigasi.
- **Sumber forecast dijelaskan jujur** — forecast musiman dari Open-Meteo Seasonal Forecast API (`seasonal-api.open-meteo.com`, model ECMWF SEAS5 ensemble mean, 215 hari ≈ 7 bulan, belum dikoreksi bias). Panel cuaca menampilkan 7 hari pertama; seluruh 215 hari forecast dipakai untuk proyeksi panen (972 °C·hari) tanpa klimatologi lanjutan. Data historis, kalibrasi, validasi, dan risiko 1996–2025 tetap ERA5-Land, bukan forecast.
- **Jujur saat tidak tahu** — pertanyaan di luar cakupan tidak dikarang; bot menyarankan topik terdekat atau pertanyaan populer dan mencatat pertanyaan fallback ke `localStorage` (`buncis_tanya_log`, maksimum 100).
- **Angka** — hasil live dashboard (M0 7,87 · M1 7,52 · M2 7,30 · M3 7,93 · M4 6,51 t/ha) dan angka laporan terkalibrasi dijelaskan sebagai dua basis yang berbeda.

Buka <http://localhost:8000/tanya.html> setelah server lokal berjalan, atau buka `model/tanya.html` langsung.

---

## 2. Publikasi ke GitHub Pages

Repositori ini sudah menyertakan `index.html` di akar yang mengalihkan pengunjung ke `model/index.html`. Dengan begitu, GitHub Pages cukup diarahkan ke akar repositori.

1. Buka **Settings → Pages** di repositori GitHub.
2. Pada **Build and deployment**, pilih **Deploy from a branch**.
3. Pilih branch **main** dan folder **/ (root)**, lalu **Save**.
4. Tunggu beberapa menit. Situs tersedia di `https://<username>.github.io/<nama-repo>/`.

Jika ingin menyajikan isi `model/` langsung tanpa pengalihan, gunakan **GitHub Actions** dengan workflow Pages yang mengunggah folder `model/`. Cara branch biasa hanya menyediakan pilihan `/` atau `/docs`, bukan `/model`.

---

## 3. Membangun ulang panduan Word/PDF

Dokumen jadi tersedia di:

- `panduan/Panduan_Model_Simulasi_Buncis.docx`
- `panduan/Panduan_Model_Simulasi_Buncis.pdf`

Untuk membangun ulang dari sumber:

```powershell
cd panduan

# 1. Buat ulang gambar dari _analisis.json dan _harian.json
py _doc_figs.py

# 2. Susun dokumen Word
py _doc_main.py

# 3. Perbarui field/TOC, simpan, dan ekspor PDF (butuh Microsoft Word)
powershell -NoProfile -ExecutionPolicy Bypass -File _doc_finalize.ps1
```

Kebutuhan perangkat lunak:

- Python 3 dengan paket `python-docx`, `matplotlib`, dan `numpy`
- Microsoft Word (untuk langkah `_doc_finalize.ps1` dan ekspor PDF)
- PowerShell di Windows

Semua perintah di atas harus dijalankan **dari dalam folder `panduan/`**, karena skrip memakai path relatif.

Hasil build terakhir: **36 halaman, 9.386 kata**.

---

## 4. Menjalankan uji model

Uji regresi berada di `model/` dan dijalankan dengan Node.js:

```powershell
cd model
node test_engine.cjs
node test_adapt.cjs
node test_calib.cjs
node test_tanya.cjs
```

Semua uji harus berakhir dengan status lulus sebelum perubahan model diunggah.

---

## 5. Ringkasan isi website

- **Dashboard** — parameter tanaman, tanah, dan cuaca; hasil simulasi harian.
- **Kalibrasi & validasi** — pembandingan dengan data BPS: 6 tahun kalibrasi, 3 tahun validasi berstrata (satu dari tiap sepertiga hasil), 2 outlier; uji kestabilan 27 split berstrata / 84 semua split, LOO sebagai uji batas.
- **Lab Skenario** — mulsa, fosfor, irigasi, PHT, analisis ekonomi, dan Monte Carlo.
- **Animasi pertumbuhan** — visualisasi fase tanaman dari hari ke hari.
- **Prakiraan tanam** — forecast musiman SEAS5 (215 hari) Open-Meteo: skor kelayakan 7 hari pertama, proyeksi panen seluruh horizon forecast, dan CSV 215 hari.
- **Tanya Model** — asisten offline tanya-jawab tentang model, skenario, data, kalibrasi, adaptasi, dan what-if terhitung; terpisah dari simulator dan tanpa internet.
- **Tema & bahasa** — mode terang/gelap serta antarmuka Indonesia/Inggris.

Data historis dan prakiraan bersifat pendukung keputusan, bukan jaminan hasil panen. Selalu padukan dengan pengamatan lapangan dan rekomendasi penyuluh setempat.
