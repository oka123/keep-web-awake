(() => {
  if (window.__keepWebAwakeInjected) return;
  window.__keepWebAwakeInjected = true;

  const api =
    typeof globalThis.browser !== "undefined"
      ? globalThis.browser
      : globalThis.chrome;

  if (!api || !api.storage) return;

  // Secara default hanya berjalan di frame utama.
  // Jika aplikasi web Anda berada di dalam iframe dan ingin tetap aktif,
  // ubah "all_frames" di manifest.json menjadi true,
  // lalu hapus/komentari baris di bawah ini.
  if (window !== window.top) return;

  const DEFAULTS = {
    globalEnabled: true,
    allSites: false,
    intervalSeconds: 25,
    useWakeLock: true,
    simulateEvents: true,
    sites: {
      "https://colab.research.google.com": true,
      "https://www.kaggle.com": true,
      "https://kaggle.com": true,
    },
  };

  let state = { ...DEFAULTS };
  let timer = null;
  let wakeLock = null;
  let lastActivity = 0;
  const DEBUG = false;

  function debug(...args) {
    if (DEBUG) {
      console.log("[KeepWebAwake]", new Date().toLocaleTimeString(), ...args);
    }
  }

  function activeForSite() {
    if (!state.globalEnabled) return false;

    if (state.allSites) return true;

    return Boolean(state.sites && state.sites[location.origin]);
  }

  function getIntervalMs() {
    const seconds = Math.max(5, Number(state.intervalSeconds) || 25);
    return seconds * 1000;
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  async function requestWakeLock() {
    debug("requestWakeLock dipanggil", {
      useWakeLock: state.useWakeLock,
      visibilityState: document.visibilityState,
      supported: "wakeLock" in navigator,
    });
    if (!state.useWakeLock) return;
    if (!("wakeLock" in navigator)) return;
    if (document.visibilityState !== "visible") return;

    try {
      wakeLock = await navigator.wakeLock.request("screen");

      debug("Wake lock berhasil diminta.", wakeLock);

      wakeLock.addEventListener("release", () => {
        debug("Wake lock dilepas.");
        wakeLock = null;
      });
    } catch (error) {
      debug("Wake lock gagal diminta.", error);
      wakeLock = null;
    }
  }

  function releaseWakeLock() {
    if (wakeLock) {
      const sentinel = wakeLock;
      wakeLock = null;
      try {
        Promise.resolve(sentinel.release()).catch(() => {});
      } catch {
        // Abaikan jika sentinel sudah dilepas.
      }
    }
  }

  function simulateUserActivity() {
    debug("simulateUserActivity: mulai mengirim event sintetis.");
    try {
      const targets = [
        document,
        document.body || document.documentElement,
      ].filter(Boolean);

      const pointerOpts = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: 2,
        clientY: 2,
        button: 0,
        buttons: 0,
        isPrimary: true,
      };

      const mouseOpts = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: 2,
        clientY: 2,
        button: 0,
        buttons: 0,
      };

      const wheelOpts = {
        bubbles: true,
        cancelable: true,
        composed: true,
        deltaX: 0,
        deltaY: 0,
        deltaZ: 0,
      };

      for (const target of targets) {
        if (typeof PointerEvent === "function") {
          target.dispatchEvent(new PointerEvent("pointerover", pointerOpts));
          target.dispatchEvent(new PointerEvent("pointermove", pointerOpts));
        }

        target.dispatchEvent(new MouseEvent("mouseover", mouseOpts));
        target.dispatchEvent(new MouseEvent("mousemove", mouseOpts));
        target.dispatchEvent(new WheelEvent("wheel", wheelOpts));
      }

      // Event keyboard ringan.
      // Menggunakan tombol Shift agar relatif tidak mengetik teks.
      // Jika ini mengganggu aplikasi tertentu, bagian ini boleh dihapus.
      const keyTarget = document.body || document.documentElement;

      if (keyTarget) {
        const keyOpts = {
          bubbles: true,
          cancelable: true,
          composed: true,
          key: "Shift",
          code: "ShiftLeft",
          keyCode: 16,
          which: 16,
          shiftKey: false,
          ctrlKey: false,
          altKey: false,
          metaKey: false,
        };

        keyTarget.dispatchEvent(new KeyboardEvent("keydown", keyOpts));
        keyTarget.dispatchEvent(new KeyboardEvent("keyup", keyOpts));
      }

      window.dispatchEvent(new Event("focus"));

      document.dispatchEvent(
        new CustomEvent("keep-web-awake:activity", {
          detail: {
            ts: Date.now(),
          },
        }),
      );
      debug("simulateUserActivity: event selesai dikirim.");
    } catch {
      debug("simulateUserActivity: error saat mengirim event.");
    }
  }

  function doActivity(reason = "timer", force = false) {
    const active = activeForSite();

    debug("doActivity dipanggil", {
      reason,
      force,
      active,
      origin: location.origin,
      globalEnabled: state.globalEnabled,
      allSites: state.allSites,
      simulateEvents: state.simulateEvents,
      useWakeLock: state.useWakeLock,
      intervalSeconds: state.intervalSeconds,
    });

    if (!active) {
      debug("Situs ini tidak aktif, aktivitas dibatalkan.");
      return;
    }

    const now = Date.now();
    const intervalMs = getIntervalMs();

    if (!force && reason !== "init" && now - lastActivity < intervalMs) {
      return;
    }

    lastActivity = now;

    if (
      state.useWakeLock &&
      document.visibilityState === "visible" &&
      !wakeLock
    ) {
      requestWakeLock();
    }

    if (state.simulateEvents) {
      simulateUserActivity();
    }
  }

  function applyState() {
    stopTimer();
    releaseWakeLock();

    if (!activeForSite()) return;

    timer = setInterval(() => {
      doActivity("timer", false);
    }, getIntervalMs());

    doActivity("init", true);
  }

  async function loadState() {
    try {
      const stored = await api.storage.local.get(Object.keys(DEFAULTS));

      state = {
        ...DEFAULTS,
        ...stored,
      };

      if (!state.sites || typeof state.sites !== "object") {
        state.sites = { ...DEFAULTS.sites };
      }
    } catch {
      state = { ...DEFAULTS };
    }

    applyState();
  }

  document.addEventListener("visibilitychange", () => {
    if (!activeForSite()) return;

    if (document.visibilityState === "visible") {
      requestWakeLock();
      doActivity("visible", true);
    } else {
      releaseWakeLock();
    }
  });

  api.runtime.onMessage.addListener((message) => {
    debug("Pesan masuk:", message);

    if (message?.type === "KWA_TICK") {
      debug("KWA_TICK diterima, coba aktivitas background.");
      doActivity("background", false);
    }

    if (message?.type === "KWA_TEST") {
      debug("KWA_TEST diterima, paksa aktivitas manual.");
      doActivity("manual", true);
    }

    return false;
  });

  api.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    loadState();
  });

  loadState();
})();
