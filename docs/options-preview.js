(() => {
  "use strict";

  const sim = window.WinPenguinsSim;
  const panel = document.getElementById("fluent-options-panel");
  if (!sim || !panel) return;

  let savedSnapshot = sim.getSettings();
  let selectedPenguinId = null;
  let toastTimer = null;
  let activePage = 0;

  const toastEl = document.getElementById("fo-toast");
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.textContent = "";
    }, 2400);
  }

  function updateSliderFill(slider) {
    if (!slider) return;
    const min = parseFloat(slider.min) || 0;
    const max = parseFloat(slider.max) || 100;
    const val = parseFloat(slider.value) || 0;
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    slider.style.setProperty("--pct", `${Math.max(0, Math.min(100, pct))}%`);
  }

  // ===========================
  // Sidebar Page Switching
  // ===========================
  const navBtns = panel.querySelectorAll("[data-fo-page]");
  const pageEls = panel.querySelectorAll("[data-fo-panel]");
  const contentScroll = document.getElementById("fo-content");

  function selectPage(idx) {
    activePage = idx;
    navBtns.forEach((btn) => {
      const match = Number(btn.getAttribute("data-fo-page")) === idx;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-selected", match ? "true" : "false");
    });
    pageEls.forEach((pg) => {
      pg.classList.toggle("is-active", Number(pg.getAttribute("data-fo-panel")) === idx);
    });
    if (contentScroll) contentScroll.scrollTop = 0;
    if (idx === 1) renderRoster();
  }

  navBtns.forEach((btn) => {
    btn.addEventListener("click", () => selectPage(Number(btn.getAttribute("data-fo-page"))));
  });

  // ===========================
  // Controls References
  // ===========================
  const countSlider = document.getElementById("fo-count");
  const countVal = document.getElementById("fo-val-count");
  const speedSlider = document.getElementById("fo-speed");
  const speedVal = document.getElementById("fo-val-speed");
  const opacitySlider = document.getElementById("fo-opacity");
  const opacityVal = document.getElementById("fo-val-opacity");
  const santaSlider = document.getElementById("fo-santa");
  const santaVal = document.getElementById("fo-val-santa");
  const crewSlider = document.getElementById("fo-crew");
  const crewVal = document.getElementById("fo-val-crew");
  const crewChips = panel.querySelectorAll("[data-fo-crew]");

  const personalitiesToggle = document.getElementById("fo-personalities");
  const hoverNamesToggle = document.getElementById("fo-hover-names");
  const idlePausesToggle = document.getElementById("fo-idle-pauses");
  const interactiveMouseToggle = document.getElementById("fo-interactive-mouse");
  const avoidCursorToggle = document.getElementById("fo-avoid-cursor");
  const snowToggle = document.getElementById("fo-snow");
  const sceneryToggle = document.getElementById("fo-scenery");
  const danceToggle = document.getElementById("fo-dance");
  const soundsToggle = document.getElementById("fo-sounds");
  const scaleSelect = document.getElementById("fo-scale");
  const walkCardsToggle = document.getElementById("fo-walk-cards");
  const uiThemeSelect = document.getElementById("fo-ui-theme");
  const skyThemeSelect = document.getElementById("fo-sky-theme");
  const themeStyleSelect = document.getElementById("fo-theme-style");
  const previewCaption = document.getElementById("fo-preview-caption");
  const pausedToggle = document.getElementById("fo-paused");

  // Roster references
  const rosterSummary = document.getElementById("fo-roster-summary");
  const rosterList = document.getElementById("fo-roster-list");
  const rosterNameInput = document.getElementById("fo-roster-name");
  const rosterSaveBtn = document.getElementById("fo-roster-save");
  const rosterResetBtn = document.getElementById("fo-roster-reset");
  const rosterRoleSelect = document.getElementById("fo-roster-role");
  const rosterTempSelect = document.getElementById("fo-roster-temp");
  const rosterRandomizeBtn = document.getElementById("fo-roster-randomize");
  const rosterRefreshBtn = document.getElementById("fo-roster-refresh");

  function syncUiFromSim() {
    const s = sim.getSettings();

    if (countSlider) {
      countSlider.value = String(s.penguinCount);
      updateSliderFill(countSlider);
    }
    if (countVal) countVal.textContent = String(s.penguinCount);

    if (speedSlider) {
      speedSlider.value = s.speedScale.toFixed(1);
      updateSliderFill(speedSlider);
    }
    if (speedVal) speedVal.textContent = `${s.speedScale.toFixed(1)}x`;

    if (opacitySlider) {
      opacitySlider.value = String(s.opacity);
      updateSliderFill(opacitySlider);
    }
    if (opacityVal) opacityVal.textContent = `${s.opacity}%`;

    if (santaSlider) {
      santaSlider.value = String(s.santaPercent);
      updateSliderFill(santaSlider);
    }
    if (santaVal) santaVal.textContent = `${s.santaPercent}%`;

    if (crewSlider) {
      crewSlider.value = String(s.crewPercent);
      updateSliderFill(crewSlider);
    }
    if (crewVal) crewVal.textContent = `${s.crewPercent}%`;

    crewChips.forEach((chip) => {
      const role = chip.getAttribute("data-fo-crew");
      const checked = Boolean(role && s.enabledCrew[role]);
      chip.classList.toggle("is-checked", checked);
      chip.setAttribute("aria-pressed", checked ? "true" : "false");
    });

    if (personalitiesToggle) personalitiesToggle.checked = s.enablePersonalities;
    if (hoverNamesToggle) hoverNamesToggle.checked = s.showHoverNames;
    if (idlePausesToggle) idlePausesToggle.checked = s.enableIdlePauses;
    if (interactiveMouseToggle) interactiveMouseToggle.checked = s.interactiveMouse;
    if (avoidCursorToggle) avoidCursorToggle.checked = s.avoidCursor;
    if (snowToggle) snowToggle.checked = s.enableSnow;
    if (sceneryToggle) sceneryToggle.checked = s.enableScenery;
    if (danceToggle) danceToggle.checked = s.danceToMusic;
    if (soundsToggle) soundsToggle.checked = s.actionSounds;
    if (scaleSelect) scaleSelect.value = String(s.spriteScale);
    if (walkCardsToggle) walkCardsToggle.checked = s.walkOnCards;
    if (skyThemeSelect && s.skyTheme) skyThemeSelect.value = s.skyTheme;
    if (themeStyleSelect) themeStyleSelect.value = s.themeStyle;
    if (previewCaption) previewCaption.textContent = s.themeStyle;
    if (pausedToggle) pausedToggle.checked = s.paused;

    if (activePage === 1) {
      renderRoster();
    }
  }

  // ===========================
  // Mood Presets
  // ===========================
  const PRESETS = {
    chill: {
      label: "Chill Study",
      patch: {
        penguinCount: 6,
        speedScale: 0.7,
        opacity: 85,
        santaPercent: 0,
        crewPercent: 35,
        enableSnow: false,
        danceToMusic: false,
        walkOnCards: true
      }
    },
    winter: {
      label: "Winter Wonderland",
      patch: {
        penguinCount: 18,
        speedScale: 1.0,
        opacity: 100,
        santaPercent: 45,
        crewPercent: 45,
        enableSnow: true,
        enableScenery: true,
        danceToMusic: false,
        walkOnCards: true
      }
    },
    party: {
      label: "Party Mode",
      patch: {
        penguinCount: 24,
        speedScale: 1.4,
        opacity: 100,
        santaPercent: 10,
        crewPercent: 85,
        enabledCrew: { Baby: true, King: true, Chef: true, DJ: true, Sleepy: false },
        danceToMusic: true,
        walkOnCards: true
      }
    },
    minimal: {
      label: "Minimal Taskbar",
      patch: {
        penguinCount: 4,
        speedScale: 0.8,
        opacity: 90,
        santaPercent: 0,
        crewPercent: 25,
        enableSnow: false,
        danceToMusic: false,
        walkOnCards: false
      }
    }
  };

  panel.querySelectorAll("[data-fo-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-fo-preset");
      const preset = key ? PRESETS[key] : null;
      if (!preset) return;
      sim.applySettings(preset.patch, { rebalanceRoles: true });
      showToast(`Applied ${preset.label} preset`);
    });
  });

  // ===========================
  // Sliders, Chips & Toggles
  // ===========================
  if (countSlider) {
    countSlider.addEventListener("input", () => {
      const v = Number(countSlider.value);
      updateSliderFill(countSlider);
      if (countVal) countVal.textContent = String(v);
      sim.applySettings({ penguinCount: v });
    });
  }

  if (speedSlider) {
    speedSlider.addEventListener("input", () => {
      const v = parseFloat(speedSlider.value);
      updateSliderFill(speedSlider);
      if (speedVal) speedVal.textContent = `${v.toFixed(1)}x`;
      sim.applySettings({ speedScale: v });
    });
  }

  if (opacitySlider) {
    opacitySlider.addEventListener("input", () => {
      const v = Number(opacitySlider.value);
      updateSliderFill(opacitySlider);
      if (opacityVal) opacityVal.textContent = `${v}%`;
      sim.applySettings({ opacity: v });
    });
  }

  if (santaSlider) {
    santaSlider.addEventListener("input", () => {
      const v = Number(santaSlider.value);
      updateSliderFill(santaSlider);
      if (santaVal) santaVal.textContent = `${v}%`;
      sim.applySettings({ santaPercent: v }, { rebalanceRoles: true });
    });
  }

  if (crewSlider) {
    crewSlider.addEventListener("input", () => {
      const v = Number(crewSlider.value);
      updateSliderFill(crewSlider);
      if (crewVal) crewVal.textContent = `${v}%`;
      sim.applySettings({ crewPercent: v }, { rebalanceRoles: true });
    });
  }

  crewChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const role = chip.getAttribute("data-fo-crew");
      if (!role) return;
      const current = sim.getSettings().enabledCrew;
      sim.applySettings({ enabledCrew: { [role]: !current[role] } }, { rebalanceRoles: true });
    });
  });

  if (personalitiesToggle) {
    personalitiesToggle.addEventListener("change", () => sim.applySettings({ enablePersonalities: personalitiesToggle.checked }));
  }
  if (hoverNamesToggle) {
    hoverNamesToggle.addEventListener("change", () => sim.applySettings({ showHoverNames: hoverNamesToggle.checked }));
  }
  if (idlePausesToggle) {
    idlePausesToggle.addEventListener("change", () => sim.applySettings({ enableIdlePauses: idlePausesToggle.checked }));
  }
  if (interactiveMouseToggle) {
    interactiveMouseToggle.addEventListener("change", () => sim.applySettings({ interactiveMouse: interactiveMouseToggle.checked }));
  }
  if (avoidCursorToggle) {
    avoidCursorToggle.addEventListener("change", () => sim.applySettings({ avoidCursor: avoidCursorToggle.checked }));
  }
  if (snowToggle) {
    snowToggle.addEventListener("change", () => sim.applySettings({ enableSnow: snowToggle.checked }));
  }
  if (sceneryToggle) {
    sceneryToggle.addEventListener("change", () => sim.applySettings({ enableScenery: sceneryToggle.checked }));
  }
  if (danceToggle) {
    danceToggle.addEventListener("change", () => {
      sim.applySettings({ danceToMusic: danceToggle.checked });
      if (danceToggle.checked) showToast("Groove mode ON — watch the penguins bounce!");
    });
  }
  if (soundsToggle) {
    soundsToggle.addEventListener("change", () => sim.applySettings({ actionSounds: soundsToggle.checked }));
  }
  if (scaleSelect) {
    scaleSelect.addEventListener("change", () => sim.applySettings({ spriteScale: parseFloat(scaleSelect.value) || 1.0 }));
  }
  if (walkCardsToggle) {
    walkCardsToggle.addEventListener("change", () => sim.applySettings({ walkOnCards: walkCardsToggle.checked }));
  }
  const UI_THEME_KEY = "winpenguins_site_ui_theme_v1";
  try {
    const savedUiTheme = window.localStorage.getItem(UI_THEME_KEY);
    if (savedUiTheme === "light") {
      panel.classList.add("is-light");
      if (uiThemeSelect) uiThemeSelect.value = "light";
    }
  } catch { /* ignore */ }

  if (uiThemeSelect) {
    uiThemeSelect.addEventListener("change", () => {
      const isLight = uiThemeSelect.value === "light";
      panel.classList.toggle("is-light", isLight);
      try {
        window.localStorage.setItem(UI_THEME_KEY, isLight ? "light" : "dark");
      } catch { /* ignore */ }
    });
  }
  if (skyThemeSelect) {
    skyThemeSelect.addEventListener("change", () => {
      sim.setSkyTheme(skyThemeSelect.value);
      showToast(`Switched sky to ${skyThemeSelect.options[skyThemeSelect.selectedIndex]?.text || skyThemeSelect.value}`);
    });
  }
  if (themeStyleSelect) {
    themeStyleSelect.addEventListener("change", () => {
      sim.applySettings({ themeStyle: themeStyleSelect.value });
      if (previewCaption) previewCaption.textContent = themeStyleSelect.value;
    });
  }
  if (pausedToggle) {
    pausedToggle.addEventListener("change", () => {
      sim.applySettings({ paused: pausedToggle.checked });
      showToast(pausedToggle.checked ? "Colony paused" : "Colony resumed");
    });
  }

  // ===========================
  // Quick Toybox
  // ===========================
  const toyFishBtn = document.getElementById("fo-toy-fish");
  const toyTrampBtn = document.getElementById("fo-toy-trampoline");
  const toyPortalsBtn = document.getElementById("fo-toy-portals");
  const toyClearBtn = document.getElementById("fo-toy-clear");
  const toyScatterBtn = document.getElementById("fo-toy-scatter");

  if (toyFishBtn) toyFishBtn.addEventListener("click", () => { sim.dropFish(); showToast("Dropped Fish Snack!"); });
  if (toyTrampBtn) toyTrampBtn.addEventListener("click", () => { sim.dropTrampoline(); showToast("Dropped Trampoline!"); });
  if (toyPortalsBtn) toyPortalsBtn.addEventListener("click", () => { sim.spawnPortals(); showToast("Opened Twin Portals!"); });
  if (toyClearBtn) toyClearBtn.addEventListener("click", () => { sim.clearToys(); showToast("Cleared toys"); });
  if (toyScatterBtn) toyScatterBtn.addEventListener("click", () => { sim.scatterAll(); showToast("Scattered colony!"); });

  // ===========================
  // Live Colony Roster
  // ===========================
  function moodDotColor(mood) {
    if (mood >= 32) return "#ff6296";
    if (mood >= 10) return "#48d994";
    if (mood > -15) return "#5ecaff";
    return "#ff635b";
  }

  function renderRoster() {
    if (!rosterList) return;
    const list = sim.getPenguins();

    if (rosterSummary) {
      rosterSummary.textContent = `Active Colony (${list.length} penguin${list.length === 1 ? "" : "s"} roaming live)`;
    }

    if (!list.some((p) => p.id === selectedPenguinId)) {
      selectedPenguinId = list.length > 0 ? list[0].id : null;
    }

    rosterList.innerHTML = "";
    list.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `fo-roster-item${p.id === selectedPenguinId ? " is-selected" : ""}`;
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", p.id === selectedPenguinId ? "true" : "false");

      const dot = document.createElement("span");
      dot.className = "fo-mood-dot";
      dot.style.backgroundColor = moodDotColor(p.mood);

      const nameSpan = document.createElement("span");
      nameSpan.className = "fo-roster-item__name";
      nameSpan.textContent = p.name;

      const detailSpan = document.createElement("span");
      detailSpan.className = "fo-roster-item__detail";
      const roleText = p.role === "Normal" ? "Classic" : p.role;
      detailSpan.textContent = `${roleText} · ${p.temperamentLabel}`;

      const moodSpan = document.createElement("span");
      moodSpan.className = "fo-roster-item__mood";
      moodSpan.textContent = p.moodLabel;

      btn.append(dot, nameSpan, detailSpan, moodSpan);
      btn.addEventListener("click", () => {
        selectedPenguinId = p.id;
        sim.focusPenguin(p.id);
        renderRoster();
      });
      rosterList.appendChild(btn);
    });

    const selected = list.find((p) => p.id === selectedPenguinId) || null;
    const enabled = Boolean(selected);
    [rosterNameInput, rosterSaveBtn, rosterResetBtn, rosterRoleSelect, rosterTempSelect, rosterRandomizeBtn].forEach((el) => {
      if (el) el.disabled = !enabled;
    });

    if (selected) {
      if (rosterNameInput && document.activeElement !== rosterNameInput) {
        rosterNameInput.value = selected.name;
      }
      if (rosterRoleSelect) rosterRoleSelect.value = selected.role;
      if (rosterTempSelect) rosterTempSelect.value = selected.temperament;
    }
  }

  function applyRename() {
    if (!selectedPenguinId || !rosterNameInput) return;
    sim.renamePenguin(selectedPenguinId, rosterNameInput.value);
    showToast("Updated penguin name live!");
  }

  if (rosterSaveBtn) rosterSaveBtn.addEventListener("click", applyRename);
  if (rosterNameInput) {
    rosterNameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyRename();
      }
    });
  }
  if (rosterResetBtn) {
    rosterResetBtn.addEventListener("click", () => {
      if (!selectedPenguinId) return;
      sim.renamePenguin(selectedPenguinId, "");
      if (rosterNameInput) rosterNameInput.blur();
      showToast("Reset to default character name");
    });
  }
  if (rosterRoleSelect) {
    rosterRoleSelect.addEventListener("change", () => {
      if (!selectedPenguinId) return;
      sim.setPenguinRole(selectedPenguinId, rosterRoleSelect.value);
      showToast(`Changed role to ${rosterRoleSelect.value}`);
    });
  }
  if (rosterTempSelect) {
    rosterTempSelect.addEventListener("change", () => {
      if (!selectedPenguinId) return;
      sim.setPenguinTemperament(selectedPenguinId, rosterTempSelect.value);
      showToast("Updated personality temperament");
    });
  }
  if (rosterRandomizeBtn) {
    rosterRandomizeBtn.addEventListener("click", () => {
      if (!selectedPenguinId) return;
      sim.randomizePenguin(selectedPenguinId);
      showToast("Randomized character!");
    });
  }
  if (rosterRefreshBtn) {
    rosterRefreshBtn.addEventListener("click", () => {
      renderRoster();
      showToast("Roster refreshed");
    });
  }

  // ===========================
  // Footer Actions (Reset / OK / Cancel / Apply)
  // ===========================
  const resetDefaultsBtn = document.getElementById("fo-reset-defaults");
  const okBtn = document.getElementById("fo-ok");
  const cancelBtn = document.getElementById("fo-cancel");
  const applyBtn = document.getElementById("fo-apply");

  if (resetDefaultsBtn) {
    resetDefaultsBtn.addEventListener("click", () => {
      sim.resetDefaults();
      if (uiThemeSelect) uiThemeSelect.value = "dark";
      panel.classList.remove("is-light");
      try { window.localStorage.removeItem(UI_THEME_KEY); } catch { /* ignore */ }
      showToast("Restored default settings");
    });
  }
  if (applyBtn) {
    applyBtn.addEventListener("click", () => {
      savedSnapshot = sim.getSettings();
      showToast("Saved settings live!");
    });
  }
  if (okBtn) {
    okBtn.addEventListener("click", () => {
      savedSnapshot = sim.getSettings();
      showToast("Applied & saved!");
    });
  }
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      sim.applySettings(savedSnapshot, { rebalanceRoles: true });
      showToast("Reverted to last saved settings");
    });
  }

  // ===========================
  // Animated Sprite Preview (Page 5: Themes & Hotkeys)
  // ===========================
  const previewCanvas = document.getElementById("fo-sprite-preview");
  const previewCtx = previewCanvas ? previewCanvas.getContext("2d") : null;
  let previewFrame = 0;
  let lastPreviewTs = performance.now();

  function tickThemePreview(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastPreviewTs) / 1000));
    lastPreviewTs = now;

    if (previewCtx && activePage === 5 && panel.classList.contains("is-visible")) {
      const sp = sim.getSprites();
      const walker = sp && sp.walker;
      if (walker && walker.img) {
        // Real delta-time pacing (~8.5 frames/sec, consistent from 60 Hz to 240 Hz!)
        previewFrame = (previewFrame + dt * 8.5 * sim.getSettings().speedScale) % walker.frames;
        const fi = Math.floor(previewFrame);
        previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        previewCtx.imageSmoothingEnabled = sim.getSettings().themeStyle !== "Classic";
        previewCtx.fillStyle = "rgba(0, 0, 0, 0.35)";
        previewCtx.beginPath();
        previewCtx.ellipse(42, 74, 18, 4, 0, 0, Math.PI * 2);
        previewCtx.fill();
        const drawW = 58;
        const drawH = Math.round(drawW * (walker.fh / walker.fw));
        previewCtx.drawImage(walker.img, fi * walker.fw, 1 * walker.fh, walker.fw, walker.fh, Math.round((84 - drawW) / 2), 76 - drawH, drawW, drawH);
      }
    }
    requestAnimationFrame(tickThemePreview);
  }

  // Keep version subtitle synced with nav pill if GitHub API updates it
  const navVersion = document.getElementById("nav-version-pill");
  const foVersionSub = document.getElementById("fo-version-sub");
  if (navVersion && foVersionSub && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      foVersionSub.textContent = `${navVersion.textContent} · Windows 11`;
    }).observe(navVersion, { childList: true, characterData: true, subtree: true });
  }

  sim.subscribe(syncUiFromSim);
  syncUiFromSim();
  requestAnimationFrame(tickThemePreview);
})();
