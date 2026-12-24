# Keep Web Awake

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia)

---

## English

A browser extension (Manifest V3) to help prevent *sleep*, screen timeout, or idle *disconnects* on Google Colab, Kaggle, and other web applications.

### Features

- **Global mode** — Enable or pause the extension across all tabs at once.
- **Per-site control** — Choose specific origins (defaults: `colab.research.google.com`, `www.kaggle.com`, `kaggle.com`), manage the saved sites list, or enable for all `http`/`https` sites.
- **Flexible interval** — Set the activity interval between `5`–`600` seconds (default `25` seconds) with quick presets for `15`, `25`, and `60` seconds.
- **Screen Wake Lock API** — Prevents the screen from turning off while the tab is visible (`visible`), if supported by the browser.
- **User activity simulation** — Dispatches lightweight synthetic events (`pointerover`, `pointermove`, `mouseover`, `mousemove`, `wheel`, `keydown`/`keyup` on `Shift`, `focus`, and custom event `keep-web-awake:activity`).
- **Background sync** — Uses `alarms` every 1 minute to send ticks (`KWA_TICK`) to open tabs.
- **Activity test** — Button to manually trigger one activity cycle (`KWA_TEST`) on the active tab.
- **Auto-save** — All changes are saved immediately to `storage.local`.

### File Structure

```text
keep-web-awake/
├── manifest.json          # Manifest V3 for Chromium-based browsers (Chrome, Edge, Brave)
├── manifest.firefox.json  # Manifest V3 for Firefox (gecko min v121.0)
├── background.js          # Service worker / background script (default settings & alarm tick)
├── content.js             # Content script (Wake Lock & event simulation)
├── popup.html             # Extension popup UI
└── popup.js               # Popup control logic & settings storage
```

### Installation

#### Chrome / Edge / Brave (Chromium)

1. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the `keep-web-awake` folder.

#### Firefox (minimum v121.0)

Firefox uses a different background script configuration and `browser_specific_settings`.

1. Replace `manifest.json` with the contents of `manifest.firefox.json` (back up the original `manifest.json` first, or copy to a separate folder for the Firefox build).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...**.
4. Select the `manifest.json` file from that folder.

### Usage

1. Click the **Keep Web Awake** icon in the browser toolbar.
2. Make sure **Global mode** (`Mode global`) is enabled.
3. Check **Enable on this site** (`Aktif di situs ini`) on the tab you want to keep awake, or enable **All http and https sites** (`Semua situs http dan https`).
4. Adjust **Interval**, **Use Wake Lock** (`Gunakan Wake Lock`), and **Mouse & keyboard activity simulation** (`Simulasi aktivitas mouse dan keyboard`) as needed.
5. Use the **Test activity** (`Tes aktivitas`) button to verify the extension is running on the active tab.

#### Note for iframes

By default the content script only runs in the top frame (`"all_frames": false` and the `window !== window.top` check in `content.js`). If the target web app is inside an `iframe`:

1. Change `"all_frames"` to `true` in the manifest you are using.
2. Remove or comment out the line `if (window !== window.top) return;` in `content.js`.

### Permissions Used

| Permission | Purpose |
| --- | --- |
| `storage` | Stores settings and the active sites list locally. |
| `alarms` | Runs periodic background ticks (minimum 1 minute on Chrome). |
| `tabs` | Reads the active tab's origin in the popup and sends `KWA_TICK` / `KWA_TEST` messages to tabs. |
| `http://*/*`, `https://*/*` | Injects `content.js` so the extension can work on websites chosen by the user. |

### Limitations

- **Server-side timeouts** (such as session duration limits or runtime quotas on Google Colab/Kaggle) cannot always be prevented.
- **Internal browser pages** such as `chrome://`, `edge://`, or `about:` are not supported.
- **Wake Lock** is only requested while the tab is active/visible (`document.visibilityState === "visible"`).

---

## Bahasa Indonesia

Ekstensi browser (Manifest V3) untuk membantu mencegah *sleep*, layar mati, atau *disconnect* akibat tidak ada aktivitas pada Google Colab, Kaggle, dan aplikasi web lain.

### Fitur

- **Mode global** — Aktifkan atau jeda ekstensi di semua tab sekaligus.
- **Kontrol per situs** — Pilih origin tertentu (default: `colab.research.google.com`, `www.kaggle.com`, `kaggle.com`), kelola daftar situs tersimpan, atau aktifkan untuk semua situs `http`/`https`.
- **Interval fleksibel** — Atur interval aktivitas antara `5`–`600` detik (default `25` detik) dengan preset cepat `15`, `25`, dan `60` detik.
- **Screen Wake Lock API** — Mencegah layar mati selama tab dalam keadaan terlihat (`visible`), jika didukung oleh browser.
- **Simulasi aktivitas pengguna** — Mengirim event sintetis ringan (`pointerover`, `pointermove`, `mouseover`, `mousemove`, `wheel`, `keydown`/`keyup` tombol `Shift`, `focus`, dan custom event `keep-web-awake:activity`).
- **Sinkronisasi background** — Menggunakan `alarms` per 1 menit untuk mengirim tick (`KWA_TICK`) ke tab yang terbuka.
- **Tes aktivitas** — Tombol untuk memicu satu siklus aktivitas secara manual (`KWA_TEST`) pada tab aktif.
- **Simpan otomatis** — Semua perubahan langsung disimpan ke `storage.local`.

### Struktur Berkas

```text
keep-web-awake/
├── manifest.json          # Manifest V3 untuk browser berbasis Chromium (Chrome, Edge, Brave)
├── manifest.firefox.json  # Manifest V3 untuk Firefox (gecko min v121.0)
├── background.js          # Service worker / background script (default settings & alarm tick)
├── content.js             # Content script (Wake Lock & simulasi event)
├── popup.html             # Antarmuka popup ekstensi
└── popup.js               # Logika kontrol popup & penyimpanan pengaturan
```

### Instalasi

#### Chrome / Edge / Brave (Chromium)

1. Buka halaman ekstensi browser:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
2. Aktifkan **Developer mode** (Mode pengembang).
3. Klik **Load unpacked** (Muat yang belum dikemas).
4. Pilih folder `keep-web-awake`.

#### Firefox (minimal v121.0)

Firefox menggunakan konfigurasi background script dan `browser_specific_settings` yang berbeda.

1. Ganti `manifest.json` dengan isi `manifest.firefox.json` (sebaiknya cadangkan `manifest.json` asli terlebih dahulu, atau salin ke folder terpisah untuk build Firefox).
2. Buka `about:debugging#/runtime/this-firefox`.
3. Klik **Load Temporary Add-on...**.
4. Pilih file `manifest.json` dari folder tersebut.

### Cara Menggunakan

1. Klik ikon **Keep Web Awake** di toolbar browser.
2. Pastikan **Mode global** aktif.
3. Centang **Aktif di situs ini** pada tab yang ingin dijaga tetap aktif, atau aktifkan **Semua situs http dan https**.
4. Sesuaikan **Interval**, **Gunakan Wake Lock**, dan **Simulasi aktivitas mouse dan keyboard** sesuai kebutuhan.
5. Gunakan tombol **Tes aktivitas** untuk memastikan ekstensi berjalan pada tab aktif.

#### Catatan untuk iframe

Secara default content script hanya berjalan di frame utama (`"all_frames": false` dan pengecekan `window !== window.top` di `content.js`). Jika aplikasi web target berada di dalam `iframe`:

1. Ubah `"all_frames"` menjadi `true` di manifest yang digunakan.
2. Hapus atau beri komentar pada baris `if (window !== window.top) return;` di `content.js`.

### Izin yang Digunakan

| Izin | Kegunaan |
| --- | --- |
| `storage` | Menyimpan pengaturan dan daftar situs aktif secara lokal. |
| `alarms` | Menjalankan tick periodik di background (minimal 1 menit pada Chrome). |
| `tabs` | Membaca origin tab aktif di popup dan mengirim pesan `KWA_TICK` / `KWA_TEST` ke tab. |
| `http://*/*`, `https://*/*` | Menyuntikkan `content.js` agar ekstensi bisa bekerja pada situs web yang dipilih pengguna. |

### Keterbatasan

- **Timeout sisi server** (misalnya batas durasi sesi atau kuota runtime di Google Colab/Kaggle) tidak selalu bisa dicegah.
- **Halaman internal browser** seperti `chrome://`, `edge://`, atau `about:` tidak didukung.
- **Wake Lock** hanya diminta saat tab aktif/terlihat (`document.visibilityState === "visible"`).
