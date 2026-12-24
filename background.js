const api =
  typeof globalThis.browser !== "undefined"
    ? globalThis.browser
    : globalThis.chrome;

const ALARM_NAME = "keep-web-awake-tick";

const DEFAULT_SITES = {
  "https://colab.research.google.com": true,
  "https://www.kaggle.com": true,
  "https://kaggle.com": true,
};

api.runtime.onInstalled.addListener(async () => {
  await ensureDefaults();
  await updateAlarm();
});

api.runtime.onStartup.addListener(async () => {
  await updateAlarm();
});

async function ensureDefaults() {
  const keys = [
    "globalEnabled",
    "allSites",
    "intervalSeconds",
    "useWakeLock",
    "simulateEvents",
    "sites",
  ];

  const current = await api.storage.local.get(keys);
  const patch = {};

  if (current.globalEnabled === undefined) {
    patch.globalEnabled = true;
  }

  if (current.allSites === undefined) {
    patch.allSites = false;
  }

  if (current.intervalSeconds === undefined) {
    patch.intervalSeconds = 25;
  }

  if (current.useWakeLock === undefined) {
    patch.useWakeLock = true;
  }

  if (current.simulateEvents === undefined) {
    patch.simulateEvents = true;
  }

  if (current.sites === undefined) {
    patch.sites = { ...DEFAULT_SITES };
  }

  if (Object.keys(patch).length > 0) {
    await api.storage.local.set(patch);
  }
}

async function updateAlarm() {
  const data = await api.storage.local.get("globalEnabled");

  // Jika belum pernah diset, anggap aktif.
  const enabled = data.globalEnabled !== false;

  const existing = await api.alarms.get(ALARM_NAME);

  if (enabled && !existing) {
    // Chrome biasanya membatasi alarm minimal sekitar 1 menit.
    await api.alarms.create(ALARM_NAME, {
      periodInMinutes: 1,
    });
  } else if (!enabled && existing) {
    await api.alarms.clear(ALARM_NAME);
  }
}

api.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;

  const data = await api.storage.local.get("globalEnabled");
  if (data.globalEnabled === false) return;

  let tabs = [];

  try {
    tabs = await api.tabs.query({});
  } catch {
    return;
  }

  for (const tab of tabs) {
    if (!tab || typeof tab.id !== "number") continue;

    try {
      await api.tabs.sendMessage(tab.id, {
        type: "KWA_TICK",
      });
    } catch {
      // Abaikan tab tanpa content script atau skema non-web (mis. chrome://).
    }
  }
});

api.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.globalEnabled) {
    updateAlarm();
  }
});
