const api =
  typeof globalThis.browser !== "undefined"
    ? globalThis.browser
    : globalThis.chrome;

const $ = (id) => document.getElementById(id);

const MIN_INTERVAL = 5;
const MAX_INTERVAL = 600;
const DEFAULT_INTERVAL = 25;

let currentOrigin = null;
let sitesState = {};
let statusTimer = null;
let intervalTimer = null;

async function getCurrentTab() {
  const [tab] = await api.tabs.query({
    active: true,
    currentWindow: true,
  });

  return tab;
}

function getOriginFromTab(tab) {
  if (!tab || !tab.url) return null;

  try {
    const url = new URL(tab.url);

    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.origin;
    }
  } catch {
    return null;
  }

  return null;
}

function clampInterval(raw) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return DEFAULT_INTERVAL;
  return Math.min(MAX_INTERVAL, Math.max(MIN_INTERVAL, Math.round(value)));
}

function formatTimeNow() {
  return new Date().toLocaleTimeString("id-ID", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function setStatus(text, tone = "info") {
  const statusEl = $("status");
  statusEl.textContent = text;
  statusEl.dataset.tone = tone;

  if (statusTimer) {
    clearTimeout(statusTimer);
    statusTimer = null;
  }

  if (text) {
    statusTimer = setTimeout(() => {
      statusEl.textContent = "";
      delete statusEl.dataset.tone;
      statusTimer = null;
    }, 3200);
  }
}

function setControlsDisabled(disabled) {
  const ids = [
    "globalEnabled",
    "allSites",
    "intervalSeconds",
    "useWakeLock",
    "simulateEvents",
  ];

  for (const id of ids) {
    $(id).disabled = disabled;
  }

  for (const btn of document.querySelectorAll(".preset-btn")) {
    btn.disabled = disabled;
  }

  $("currentSite").disabled = disabled || !currentOrigin;
  $("test").disabled = disabled || !currentOrigin;
}

function syncPresetButtons(value) {
  for (const btn of document.querySelectorAll(".preset-btn")) {
    const match = Number(btn.dataset.interval) === Number(value);
    btn.setAttribute("aria-pressed", String(match));
  }
}

function renderSavedSites(focusIndex = null) {
  const listEl = $("savedSitesList");
  const activeOrigins = Object.keys(sitesState)
    .filter((origin) => Boolean(sitesState[origin]))
    .sort();

  $("siteListSummary").textContent = `Situs tersimpan (${activeOrigins.length})`;
  listEl.innerHTML = "";

  if (activeOrigins.length === 0) {
    const empty = document.createElement("li");
    empty.className = "saved-empty";
    empty.textContent = "Belum ada situs yang diaktifkan.";
    listEl.appendChild(empty);
    if (focusIndex !== null) {
      $("siteListSummary").focus();
    }
    return;
  }

  for (const [index, origin] of activeOrigins.entries()) {
    const item = document.createElement("li");
    item.className = "saved-site-item";

    const label = document.createElement("span");
    label.className = "saved-site-origin";
    label.textContent = origin;
    label.title = origin;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-site";
    removeBtn.textContent = "×";
    removeBtn.setAttribute("aria-label", `Hapus ${origin} dari daftar aktif`);
    removeBtn.addEventListener("click", () => removeSite(origin, index));

    item.append(label, removeBtn);
    listEl.appendChild(item);
  }

  if (focusIndex !== null) {
    const buttons = listEl.querySelectorAll(".remove-site");
    const target = buttons[Math.min(focusIndex, buttons.length - 1)];
    if (target) target.focus();
  }
}

function updateUIState() {
  const globalOn = $("globalEnabled").checked;
  const allSites = $("allSites").checked;
  const siteOn = $("currentSite").checked;

  $("scopePanel").dataset.paused = String(!globalOn);
  $("settingsPanel").dataset.paused = String(!globalOn);
  $("globalHint").textContent = globalOn
    ? "Menjaga tab yang dipilih tetap aktif"
    : "Dijeda di semua tab";

  $("siteOverrideHint").hidden = !(allSites && currentOrigin);

  const tag = $("tabState");
  if (!currentOrigin) {
    tag.textContent = "Tidak didukung";
    tag.dataset.state = "paused";
  } else if (!globalOn) {
    tag.textContent = "Dijeda";
    tag.dataset.state = "paused";
  } else if (allSites || siteOn) {
    tag.textContent = "Aktif";
    tag.dataset.state = "active";
  } else {
    tag.textContent = "Nonaktif";
    tag.dataset.state = "paused";
  }

  syncPresetButtons($("intervalSeconds").value);
}

async function persistSettings(message = "Tersimpan.", focusIndex = null) {
  const intervalSeconds = clampInterval($("intervalSeconds").value);
  $("intervalSeconds").value = intervalSeconds;

  if (currentOrigin) {
    sitesState[currentOrigin] = $("currentSite").checked;
  }

  try {
    await api.storage.local.set({
      globalEnabled: $("globalEnabled").checked,
      allSites: $("allSites").checked,
      intervalSeconds,
      useWakeLock: $("useWakeLock").checked,
      simulateEvents: $("simulateEvents").checked,
      sites: { ...sitesState },
    });

    updateUIState();
    renderSavedSites(focusIndex);
    setStatus(message, "ok");
  } catch {
    setStatus("Gagal menyimpan perubahan.", "error");
  }
}

async function removeSite(origin, index = 0) {
  delete sitesState[origin];
  if (origin === currentOrigin) {
    $("currentSite").checked = false;
  }
  await persistSettings("Situs dihapus dari daftar aktif.", index);
}

async function load() {
  setControlsDisabled(true);

  try {
    const tab = await getCurrentTab();
    currentOrigin = getOriginFromTab(tab);

    const originText =
      currentOrigin || "Tab ini tidak didukung (misalnya chrome://)";
    $("origin").textContent = originText;
    $("origin").title = originText;

    const state = await api.storage.local.get([
      "globalEnabled",
      "allSites",
      "intervalSeconds",
      "useWakeLock",
      "simulateEvents",
      "sites",
    ]);

    sitesState =
      state.sites && typeof state.sites === "object" ? { ...state.sites } : {};

    $("globalEnabled").checked = state.globalEnabled !== false;
    $("allSites").checked = Boolean(state.allSites);
    $("intervalSeconds").value = clampInterval(
      state.intervalSeconds ?? DEFAULT_INTERVAL,
    );
    $("useWakeLock").checked = state.useWakeLock !== false;
    $("simulateEvents").checked = state.simulateEvents !== false;
    $("currentSite").checked = Boolean(
      currentOrigin && sitesState[currentOrigin],
    );

    setControlsDisabled(false);
    updateUIState();
    renderSavedSites();
  } catch {
    $("origin").textContent = "Gagal membaca data tab atau penyimpanan.";
    updateUIState();
    setStatus("Gagal memuat pengaturan. Buka ulang popup.", "error");
  }
}

async function testActivity() {
  const testBtn = $("test");
  testBtn.disabled = true;

  try {
    const tab = await getCurrentTab();

    if (!tab || typeof tab.id !== "number") {
      setStatus("Tab aktif tidak ditemukan.", "error");
      return;
    }

    if (!currentOrigin) {
      setStatus("Tab ini tidak didukung untuk simulasi.", "error");
      return;
    }

    await api.tabs.sendMessage(tab.id, { type: "KWA_TEST" });
    setStatus(`Aktivitas dikirim (${formatTimeNow()}).`, "ok");
  } catch {
    setStatus("Gagal mengirim tes. Muat ulang tab lalu coba lagi.", "error");
  } finally {
    testBtn.disabled = !currentOrigin;
  }
}

for (const id of [
  "globalEnabled",
  "currentSite",
  "allSites",
  "useWakeLock",
  "simulateEvents",
]) {
  $(id).addEventListener("change", () => {
    updateUIState();
    persistSettings();
  });
}

$("intervalSeconds").addEventListener("input", () => {
  const raw = $("intervalSeconds").value.trim();
  syncPresetButtons(raw);
  if (intervalTimer) clearTimeout(intervalTimer);

  // Jangan timpa input saat pengguna masih mengetik angka sementara (mis. kosong atau "1" menuju "120").
  const parsed = Number(raw);
  if (!raw || !Number.isFinite(parsed) || parsed < MIN_INTERVAL || parsed > MAX_INTERVAL) {
    return;
  }

  intervalTimer = setTimeout(() => {
    persistSettings();
  }, 350);
});

$("intervalSeconds").addEventListener("change", () => {
  if (intervalTimer) {
    clearTimeout(intervalTimer);
    intervalTimer = null;
  }
  persistSettings();
});

for (const btn of document.querySelectorAll(".preset-btn")) {
  btn.addEventListener("click", () => {
    $("intervalSeconds").value = btn.dataset.interval;
    if (intervalTimer) {
      clearTimeout(intervalTimer);
      intervalTimer = null;
    }
    persistSettings(`Interval diatur ke ${btn.dataset.interval} detik.`);
  });
}

$("test").addEventListener("click", testActivity);

load();
