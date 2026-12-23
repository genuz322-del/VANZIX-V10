// ============================================================
// VANZIX V10 — WEB EDITION
// Liquid Glass Jelly | GitHub Pages Ready
// ============================================================

// State
const State = {
  autowalkStatus: "Idle",
  playback: false,
  playbackPaused: false,
  playbackProgress: 0,
  recording: false,
  recordingPaused: false,
  recordingTimer: 0,
  recordingData: [],
  flyEnabled: false,
  loopPlayback: false,
  mapProfile: null,
  mapConfigured: false,
  currentCheckpoint: null,
  currentRoute: null,
  routes: [],
  checkpoints: [],
  errors: [],
  currentTab: "home",
  uiUnlocked: true,
  deviceProfile: "Mobile",
  settings: {},
};

// Config defaults
const CONFIG = {
  aw: { adaptiveSpeed: true, antiFall: true, jumpAssist: true, landingAssist: true, autoToolEquip: true, recovery: true, baseSpeed: 16, maxSpeed: 32, stuckThreshold: 3 },
  pb: { cameraFollow: true, autoCamera: true, smoothMovement: true, rotationReplay: true, jumpReplay: true, speed: 1, loop: false },
  rec: { recordCamera: true, recordRotation: true, recordJump: true, recordMovement: true, sampleRate: 0.1 },
  settings: { transparency: 0.15, blur: 10, scale: 1, animations: true, reducedMotion: false },
};

// Load settings from localStorage
function loadSettings() {
  try {
    const saved = localStorage.getItem("vanzix_settings");
    if (saved) {
      const parsed = JSON.parse(saved);
      Object.assign(CONFIG, parsed.config || {});
      Object.assign(State, parsed.state || {});
      applySettings();
    }
  } catch (e) { console.error("Load settings failed", e); }
}

function saveSettings() {
  try {
    localStorage.setItem("vanzix_settings", JSON.stringify({ config: CONFIG, state: { deviceProfile: State.deviceProfile, settings: State.settings } }));
    showToast("Settings saved", "success");
  } catch (e) { console.error("Save settings failed", e); }
}

function applySettings() {
  document.documentElement.style.setProperty("--glass-transparency", CONFIG.settings.transparency || 0.15);
  document.documentElement.style.setProperty("--glass-blur", (CONFIG.settings.blur || 10) + "px");
  document.documentElement.style.setProperty("--ui-scale", CONFIG.settings.scale || 1);
  if (CONFIG.settings.animations === false) {
    document.body.classList.add("no-animations");
  }
}

// Toast notifications
function showToast(msg, kind = "info", duration = 2500) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast ${kind}`;
  const icon = { success: "✓", warning: "⚠", danger: "✕", info: "ℹ" }[kind] || "ℹ";
  toast.innerHTML = `<span>${icon}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = "toastOut 0.3s ease forwards";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Modal
let modalCallback = null;
function showModal(title, text, onConfirm) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalText").textContent = text;
  document.getElementById("modalOverlay").classList.remove("hidden");
  modalCallback = onConfirm;
}
document.getElementById("modalCancel").addEventListener("click", () => {
  document.getElementById("modalOverlay").classList.add("hidden");
  modalCallback = null;
});
document.getElementById("modalConfirm").addEventListener("click", () => {
  document.getElementById("modalOverlay").classList.add("hidden");
  if (modalCallback) modalCallback();
  modalCallback = null;
});

// Tab navigation
function switchTab(tabName) {
  State.currentTab = tabName;
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById("page-" + tabName).classList.add("active");
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  const activeTab = document.querySelector(`.tab[data-tab="${tabName}"]`);
  if (activeTab) activeTab.classList.add("active");
  // Move indicator
  const indicator = document.getElementById("tabIndicator");
  if (activeTab && indicator) {
    const rect = activeTab.getBoundingClientRect();
    const parentRect = activeTab.parentElement.getBoundingClientRect();
    indicator.style.width = rect.width + "px";
    indicator.style.left = (rect.left - parentRect.left) + "px";
  }
  // Scroll tab into view
  activeTab?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
}

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

// Title bar buttons
document.getElementById("minimizeBtn").addEventListener("click", () => {
  document.getElementById("app").classList.add("hidden");
  document.getElementById("miniToggle").classList.remove("hidden");
});
document.getElementById("closeBtn").addEventListener("click", () => {
  showModal("Close VANZIX?", "This will hide the interface. You can reopen via the mini toggle.", () => {
    document.getElementById("app").classList.add("hidden");
    document.getElementById("miniToggle").classList.remove("hidden");
  });
});
document.getElementById("miniToggle").addEventListener("click", () => {
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("miniToggle").classList.add("hidden");
});

// Toggle handling
document.querySelectorAll(".toggle").forEach(toggle => {
  const key = toggle.dataset.key;
  // Load saved state
  const saved = localStorage.getItem("toggle_" + key);
  if (saved === "true") toggle.classList.add("on");
  toggle.addEventListener("click", () => {
    toggle.classList.toggle("on");
    localStorage.setItem("toggle_" + key, toggle.classList.contains("on"));
    showToast(`${key} ${toggle.classList.contains("on") ? "enabled" : "disabled"}`, "info", 1500);
  });
});

// Slider handling
document.querySelectorAll(".slider").forEach(slider => {
  const key = slider.dataset.key;
  slider.addEventListener("input", () => {
    localStorage.setItem("slider_" + key, slider.value);
  });
  const saved = localStorage.getItem("slider_" + key);
  if (saved) slider.value = saved;
});

// Button actions
document.getElementById("btnStartAW")?.addEventListener("click", () => {
  State.autowalkStatus = "Walking";
  updateDashboard();
  showToast("AutoWalk started (web simulation)", "success");
});
document.getElementById("btnEStop")?.addEventListener("click", () => {
  State.autowalkStatus = "Idle";
  State.playback = false;
  State.recording = false;
  updateDashboard();
  showToast("Emergency stop activated", "danger");
});

// AutoWalk buttons
document.getElementById("aw-start")?.addEventListener("click", () => { State.autowalkStatus = "Walking"; updateDashboard(); showToast("AutoWalk started", "success"); });
document.getElementById("aw-pause")?.addEventListener("click", () => { State.autowalkStatus = "Paused"; updateDashboard(); showToast("AutoWalk paused", "warning"); });
document.getElementById("aw-stop")?.addEventListener("click", () => { State.autowalkStatus = "Idle"; updateDashboard(); showToast("AutoWalk stopped", "info"); });
document.getElementById("aw-setdest")?.addEventListener("click", () => { showToast("Destination set (web mode: manual config required in Roblox)", "info"); });
document.getElementById("aw-setsummit")?.addEventListener("click", () => { showToast("Summit position set (web mode)", "info"); });
document.getElementById("aw-register")?.addEventListener("click", () => {
  State.mapConfigured = true;
  State.mapProfile = { name: "Map_" + (Math.random()*1000|0), placeId: "web", configured: true };
  updateDashboard();
  showToast("Map profile registered (web mode)", "success");
});
document.getElementById("aw-compat")?.addEventListener("click", () => {
  showToast(State.mapConfigured ? "AutoWalk compatible" : "AutoWalk NOT compatible - configuration required", State.mapConfigured ? "success" : "warning");
});

// Playback buttons
document.getElementById("pb-play")?.addEventListener("click", () => { State.playback = true; State.playbackPaused = false; updateDashboard(); showToast("Playback started", "success"); });
document.getElementById("pb-pause")?.addEventListener("click", () => { State.playbackPaused = true; updateDashboard(); showToast("Playback paused", "warning"); });
document.getElementById("pb-resume")?.addEventListener("click", () => { State.playbackPaused = false; updateDashboard(); showToast("Playback resumed", "success"); });
document.getElementById("pb-stop")?.addEventListener("click", () => { State.playback = false; State.playbackPaused = false; State.playbackProgress = 0; updateDashboard(); showToast("Playback stopped", "info"); });

// Record buttons
let recInterval = null;
document.getElementById("rec-start")?.addEventListener("click", () => {
  State.recording = true; State.recordingPaused = false; State.recordingTimer = 0;
  if (recInterval) clearInterval(recInterval);
  recInterval = setInterval(() => {
    if (State.recording && !State.recordingPaused) {
      State.recordingTimer += 0.1;
      document.getElementById("rec-timer").textContent = formatTime(State.recordingTimer);
      document.getElementById("rec-wp").textContent = State.recordingData.length;
    }
  }, 100);
  updateDashboard();
  showToast("Recording started", "success");
});
document.getElementById("rec-pause")?.addEventListener("click", () => { State.recordingPaused = true; updateDashboard(); showToast("Recording paused", "warning"); });
document.getElementById("rec-resume")?.addEventListener("click", () => { State.recordingPaused = false; updateDashboard(); showToast("Recording resumed", "success"); });
document.getElementById("rec-stop")?.addEventListener("click", () => {
  State.recording = false; State.recordingPaused = false;
  if (recInterval) { clearInterval(recInterval); recInterval = null; }
  updateDashboard();
  showToast("Recording stopped", "info");
});
document.getElementById("rec-save")?.addEventListener("click", () => {
  if (State.recordingData.length === 0) { showToast("Nothing to save", "warning"); return; }
  const route = { name: "Route_" + Date.now(), waypoints: State.recordingData, duration: State.recordingTimer, created: Date.now() };
  State.routes.push(route);
  State.currentRoute = route;
  renderRouteList();
  updateDashboard();
  showToast("Route saved", "success");
});
document.getElementById("rec-undo")?.addEventListener("click", () => {
  if (State.recordingData.length > 0) {
    State.recordingData.pop();
    document.getElementById("rec-wp").textContent = State.recordingData.length;
    showToast("Last waypoint removed", "info");
  }
});

// Routes
function renderRouteList() {
  const container = document.getElementById("route-list");
  if (!container) return;
  const query = document.getElementById("route-search")?.value || "";
  const routes = query ? State.routes.filter(r => r.name.toLowerCase().includes(query.toLowerCase())) : State.routes;
  container.innerHTML = routes.length ? routes.map(r => `
    <div class="list-item">
      <span class="list-item-name">${r.name} (${r.waypoints.length} pts)</span>
      <div class="list-item-actions">
        <button class="list-item-btn" onclick="loadRoute('${r.name}')">Load</button>
        <button class="list-item-btn danger" onclick="deleteRoute('${r.name}')">X</button>
      </div>
    </div>
  `).join("") : '<div style="padding:12px;color:var(--text-secondary);font-size:12px;">No routes</div>';
}
window.loadRoute = (name) => {
  const r = State.routes.find(x => x.name === name);
  if (r) { State.currentRoute = r; updateDashboard(); showToast("Route loaded: " + name, "success"); }
};
window.deleteRoute = (name) => {
  State.routes = State.routes.filter(x => x.name !== name);
  renderRouteList();
  showToast("Route deleted", "info");
};
document.getElementById("route-search")?.addEventListener("input", renderRouteList);
document.getElementById("route-merge")?.addEventListener("click", () => {
  const merged = [];
  const seen = new Set();
  State.routes.forEach(r => {
    r.waypoints.forEach(wp => {
      const key = wp.t + "_" + JSON.stringify(wp.pos);
      if (!seen.has(key)) { seen.add(key); merged.push(wp); }
    });
  });
  if (merged.length) {
    const route = { name: "Merged_" + Date.now(), waypoints: merged, duration: merged[merged.length-1].t || 0, created: Date.now() };
    State.routes.push(route);
    renderRouteList();
    showToast("Routes merged", "success");
  }
});
document.getElementById("route-queue")?.addEventListener("click", () => showToast("Queue playback requires Roblox integration", "info"));
document.getElementById("route-loop")?.addEventListener("click", () => {
  State.loopPlayback = !State.loopPlayback;
  showToast("Loop: " + (State.loopPlayback ? "ON" : "OFF"), "info");
});
document.getElementById("route-export")?.addEventListener("click", () => {
  if (!State.currentRoute) { showToast("No route selected", "warning"); return; }
  const json = JSON.stringify(State.currentRoute);
  navigator.clipboard?.writeText(json).then(() => showToast("Route JSON copied to clipboard", "success"));
});

// Checkpoints
function renderCheckpointList() {
  const container = document.getElementById("cp-list");
  if (!container) return;
  container.innerHTML = State.checkpoints.length ? State.checkpoints.map(cp => `
    <div class="list-item">
      <span class="list-item-name">${cp.name}</span>
      <div class="list-item-actions">
        <button class="list-item-btn" onclick="goCheckpoint('${cp.id}')">Go</button>
        <button class="list-item-btn danger" onclick="deleteCheckpoint('${cp.id}')">X</button>
      </div>
    </div>
  `).join("") : '<div style="padding:12px;color:var(--text-secondary);font-size:12px;">No checkpoints</div>';
}
window.goCheckpoint = (id) => showToast("Teleport requires Roblox integration (web mode: position saved)", "info");
window.deleteCheckpoint = (id) => {
  State.checkpoints = State.checkpoints.filter(c => c.id !== id);
  renderCheckpointList();
  showToast("Checkpoint deleted", "info");
};
document.getElementById("cp-create")?.addEventListener("click", () => {
  const name = document.getElementById("cp-name").value || ("Checkpoint_" + (State.checkpoints.length + 1));
  State.checkpoints.push({ id: "cp_" + Date.now(), name, position: { x:0, y:0, z:0 }, created: Date.now() });
  State.currentCheckpoint = State.checkpoints[State.checkpoints.length - 1];
  document.getElementById("cp-name").value = "";
  renderCheckpointList();
  updateDashboard();
  showToast("Checkpoint created: " + name, "success");
});
document.getElementById("cp-reset")?.addEventListener("click", () => {
  showModal("Reset Checkpoints", "Delete all checkpoints?", () => {
    State.checkpoints = [];
    State.currentCheckpoint = null;
    renderCheckpointList();
    updateDashboard();
    showToast("Checkpoints reset", "info");
  });
});

// Mirror players
function renderPlayerList() {
  const container = document.getElementById("mirror-players");
  if (!container) return;
  // Web mode: simulated player list
  const players = ["Player1", "Player2", "Player3"];
  container.innerHTML = players.map(p => `
    <div class="list-item">
      <span class="list-item-name">${p}</span>
      <button class="list-item-btn" onclick="selectPlayer('${p}')">Select</button>
    </div>
  `).join("");
}
window.selectPlayer = (name) => showToast("Selected: " + name + " (web mode)", "info");
document.getElementById("mirror-refresh")?.addEventListener("click", () => { renderPlayerList(); showToast("Player list refreshed", "info"); });

// Device
document.querySelectorAll("[data-device]").forEach(btn => {
  btn.addEventListener("click", () => {
    State.deviceProfile = btn.dataset.device;
    document.getElementById("dev-profile").textContent = State.deviceProfile;
    showToast("Device profile: " + State.deviceProfile, "info");
  });
});
document.getElementById("dev-apply")?.addEventListener("click", () => showToast("Applied: " + State.deviceProfile, "success"));
document.getElementById("dev-retry")?.addEventListener("click", () => showToast("Retrying device detection", "info"));
document.getElementById("dev-restore")?.addEventListener("click", () => { State.deviceProfile = "Mobile"; document.getElementById("dev-profile").textContent = "Mobile"; showToast("Restored defaults", "info"); });
document.getElementById("dev-reset")?.addEventListener("click", () => showModal("Reset Settings", "Reset all settings to defaults?", () => { localStorage.clear(); showToast("Settings reset", "info"); }));

// Skybox
document.querySelectorAll("[data-sky]").forEach(btn => {
  btn.addEventListener("click", () => showToast("Skybox preset: " + btn.dataset.sky + " (requires Roblox Studio)", "info"));
});

// Character
document.getElementById("char-flip")?.addEventListener("click", () => showToast("Camera flipped (local)", "info"));
document.getElementById("char-hide")?.addEventListener("click", () => showToast("Nametags hidden (local)", "info"));
document.getElementById("char-apply")?.addEventListener("click", () => {
  const name = document.getElementById("char-name").value;
  showToast(name ? "Display name set locally: " + name : "Enter a name first", name ? "success" : "warning");
});
document.getElementById("char-reset")?.addEventListener("click", () => { document.getElementById("char-name").value = ""; showToast("Character settings reset", "info"); });

// Settings
document.getElementById("set-save")?.addEventListener("click", saveSettings);
document.getElementById("set-reset")?.addEventListener("click", () => showModal("Reset All Settings", "This will clear all saved data.", () => { localStorage.clear(); location.reload(); }));

// Settings sliders
document.querySelectorAll(".slider[data-key^='set-']").forEach(slider => {
  slider.addEventListener("change", () => {
    const key = slider.dataset.key.replace("set-", "");
    if (key === "transparency") document.documentElement.style.setProperty("--glass-transparency", slider.value);
    if (key === "blur") document.documentElement.style.setProperty("--glass-blur", slider.value + "px");
    if (key === "scale") document.documentElement.style.setProperty("--ui-scale", slider.value);
  });
});

// Dashboard update
function updateDashboard() {
  document.getElementById("stat-map").textContent = State.mapProfile ? State.mapProfile.name : "Unknown";
  document.getElementById("stat-placeid").textContent = "web";
  document.getElementById("stat-autowalk").textContent = State.autowalkStatus;
  document.getElementById("stat-nav").textContent = "Idle";
  document.getElementById("stat-dest").textContent = State.autowalkStatus === "Walking" ? "Set" : "None";
  document.getElementById("stat-cp").textContent = State.currentCheckpoint ? State.currentCheckpoint.name : "None";
  document.getElementById("stat-route").textContent = State.currentRoute ? State.currentRoute.name : "None";
  document.getElementById("stat-pb").textContent = State.playback ? (State.playbackPaused ? "Paused" : "Playing") : "Idle";
  document.getElementById("stat-rec").textContent = State.recording ? (State.recordingPaused ? "Paused" : "Recording") : "Idle";
  document.getElementById("stat-char").textContent = "Normal";
  document.getElementById("stat-err").textContent = State.errors.length;
  document.getElementById("aw-status").textContent = State.autowalkStatus;
  document.getElementById("pb-progress").textContent = Math.floor(State.playbackProgress) + "%";
}

// Format time
function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

// Background particles
function createParticles() {
  const container = document.getElementById("particles");
  if (!container) return;
  for (let i = 0; i < 20; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    p.style.left = Math.random() * 100 + "%";
    p.style.animationDuration = (8 + Math.random() * 12) + "s";
    p.style.animationDelay = Math.random() * 10 + "s";
    container.appendChild(p);
  }
}

// Init
function init() {
  loadSettings();
  createParticles();
  renderRouteList();
  renderCheckpointList();
  renderPlayerList();
  updateDashboard();
  // Loading screen
  setTimeout(() => {
    document.getElementById("loadingScreen").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
  }, 1800);
  // Tab indicator init
  setTimeout(() => switchTab("home"), 100);
  // Update loop
  setInterval(updateDashboard, 1000);
}

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  switch (e.key.toLowerCase()) {
    case "p": document.getElementById("pb-play")?.click(); break;
    case "x": document.getElementById("pb-stop")?.click(); document.getElementById("aw-stop")?.click(); break;
    case "r": document.getElementById("rec-start")?.click(); break;
    case "z": document.getElementById("rec-undo")?.click(); break;
    case "escape":
      document.getElementById("btnEStop")?.click();
      break;
  }
});

// Reduced motion
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.style.setProperty("--anim-enabled", "0");
}

document.addEventListener("DOMContentLoaded", init);
if (document.readyState !== "loading") init();
