# Keep Web Awake

Ekstensi browser (Manifest V3) untuk membantu mencegah *sleep*, layar mati, atau *disconnect* akibat tidak ada aktivitas pada Google Colab, Kaggle, dan aplikasi web lain.

## Fitur

- **Mode global** — Aktifkan atau jeda ekstensi di semua tab sekaligus.
- **Kontrol per situs** — Pilih origin tertentu (default: `colab.research.google.com`, `www.kaggle.com`, `kaggle.com`), kelola daftar situs tersimpan, atau aktifkan untuk semua situs `http`/`https`.
- **Interval fleksibel** — Atur interval aktivitas antara `5`–`600` detik (default `25` detik) dengan preset cepat `15`, `25`, dan `60` detik.
- **Screen Wake Lock API** — Mencegah layar mati selama tab dalam keadaan terlihat (`visible`), jika didukung oleh browser.
- **Simulasi aktivitas pengguna** — Mengirim event sintetis ringan (`pointerover`, `pointermove`, `mouseover`, `mousemove`, `wheel`, `keydown`/`keyup` tombol `Shift`, `focus`, dan custom event `keep-web-awake:activity`).
- **Sinkronisasi background** — Menggunakan `alarms` per 1 menit untuk mengirim tick (`KWA_TICK`) ke tab yang terbuka.
- **Tes aktivitas** — Tombol untuk memicu satu siklus aktivitas secara manual (`KWA_TEST`) pada tab aktif.
- **Simpan otomatis** — Semua perubahan langsung disimpan ke `storage.local`.

## Struktur Berkas

```text
keep-web-awake/
├── manifest.json          # Manifest V3 untuk browser berbasis Chromium (Chrome, Edge, Brave)
├── manifest.firefox.json  # Manifest V3 untuk Firefox (gecko min v121.0)
├── background.js          # Service worker / background script (default settings & alarm tick)
├── content.js             # Content script (Wake Lock & simulasi event)
├── popup.html             # Antarmuka popup ekstensi
└── popup.js               # Logika kontrol popup & penyimpanan pengaturan
```

## Instalasi

### Chrome / Edge / Brave (Chromium)

1. Buka halaman ekstensi browser:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
2. Aktifkan **Developer mode** (Mode pengembang).
3. Klik **Load unpacked** (Muat yang belum dikemas).
4. Pilih folder `keep-web-awake`.

### Firefox (minimal v121.0)

Firefox menggunakan konfigurasi background script dan `browser_specific_settings` yang berbeda.

1. Ganti `manifest.json` dengan isi `manifest.firefox.json` (sebaiknya cadangkan `manifest.json` asli terlebih dahulu, atau salin ke folder terpisah untuk build Firefox).
2. Buka `about:debugging#/runtime/this-firefox`.
3. Klik **Load Temporary Add-on...**.
4. Pilih file `manifest.json` dari folder tersebut.

## Cara Menggunakan

1. Klik ikon **Keep Web Awake** di toolbar browser.
2. Pastikan **Mode global** aktif.
3. Centang **Aktif di situs ini** pada tab yang ingin dijaga tetap aktif, atau aktifkan **Semua situs http dan https**.
4. Sesuaikan **Interval**, **Gunakan Wake Lock**, dan **Simulasi aktivitas mouse dan keyboard** sesuai kebutuhan.
5. Gunakan tombol **Tes aktivitas** untuk memastikan ekstensi berjalan pada tab aktif.

### Catatan untuk iframe

Secara default content script hanya berjalan di frame utama (`"all_frames": false` dan pengecekan `window !== window.top` di `content.js`). Jika aplikasi web target berada di dalam `iframe`:

1. Ubah `"all_frames"` menjadi `true` di manifest yang digunakan.
2. Hapus atau beri komentar pada baris `if (window !== window.top) return;` di `content.js`.

## Izin yang Digunakan

| Izin | Kegunaan |
| --- | --- |
| `storage` | Menyimpan pengaturan dan daftar situs aktif secara lokal. |
| `alarms` | Menjalankan tick periodik di background (minimal 1 menit pada Chrome). |
| `tabs` | Membaca origin tab aktif di popup dan mengirim pesan `KWA_TICK` / `KWA_TEST` ke tab. |
| `http://*/*`, `https://*/*` | Menyuntikkan `content.js` agar ekstensi bisa bekerja pada situs web yang dipilih pengguna. |

## Keterbatasan

- **Timeout sisi server** (misalnya batas durasi sesi atau kuota runtime di Google Colab/Kaggle) tidak selalu bisa dicegah.
- **Halaman internal browser** seperti `chrome://`, `edge://`, atau `about:` tidak didukung.
- **Wake Lock** hanya diminta saat tab aktif/terlihat (`document.visibilityState === "visible"`).
