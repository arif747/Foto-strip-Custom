# Custom Foto Strip

Aplikasi desain dan cetak foto strip untuk Windows yang berjalan offline — tersedia dalam versi **Installer (.EXE NSIS)**, **Portabel Standalone (.EXE)**, serta **Web / PWA**.

## Fitur Utama

- Unggah 3 foto sekaligus atau satu per satu (mendukung seret & lepas, tukar posisi, zoom, geser, rotasi, dan filter warna).
- 8 tema warna bawaan (Cinema Love, Fire, Floral, Pink Love, Elegant Gold, Pastel, Ocean Blue, Black Elegant), pola bingkai samping, serta **Custom Gambar Tema** (Penuh, Samping, Tengah, mode Penuhi/Pola/Pas, dan transparansi).
- Ornamen bawaan & stiker bebas (emoji atau gambar PNG/JPG sendiri) yang dapat digeser, diubah ukuran, diputar, diatur transparansi, dan disusun layer-nya.
- Ekspor gambar **PNG 300 DPI** satuan maupun lembar cetak massal **4R / A4** lengkap dengan garis bantu potong.
- Cetak langsung ukuran strip asli (`23 × 53 mm`, `38 × 100 mm`, `50 × 150 mm`, atau ukuran kustom mm).
- Penyimpanan proyek lokal + ekspor/impor file proyek `.json`.
- Pintasan keyboard Windows: `Ctrl+S`, `Ctrl+P`, `Ctrl+Z`, `Ctrl+Y`, tombol panah & `Delete` untuk stiker.

## Build Windows EXE (Cloud — GitHub Actions)

Repositori ini dilengkapi workflow **Windows EXE Packaging Engine — Cloud Build Edition (BY: Arif_Raider)**.

1. Push proyek ini ke repositori GitHub.
2. Buka tab **Actions** → pilih **Windows EXE Packaging Engine — Cloud Build Edition**.
3. Klik **Run workflow** dan pilih opsi Installer / Portabel yang diinginkan.
4. Setelah selesai (status hijau), unduh artifact **`WINDOWS-EXE-PACKAGE`** pada halaman run workflow.

### Isi Artifact `WINDOWS-EXE-PACKAGE`

```text
DOWNLOAD/
├── 01_APLIKASI_INSTALLER/
│   ├── Custom-Foto-Strip-Setup-1.0.0.exe
│   └── README_INSTALLER.txt
├── 02_PAKET_PROYEK.zip
├── 03_APLIKASI_PORTABEL/
│   ├── Custom-Foto-Strip-1.0.0-Portable.exe
│   ├── Custom-Foto-Strip-Portable-Standalone.zip
│   ├── STATUS_PORTABILITAS.txt
│   └── PANDUAN_PORTABEL.txt
├── 04_PAKET_SUMBER.zip
└── SHA256_CHECKSUMS_ALL.txt
```
