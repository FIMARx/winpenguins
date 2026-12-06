(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IS_INITIAL_MOBILE = window.innerWidth <= 768;
  const MAX_PENGUINS = 32;
  const INITIAL_PENGUINS = REDUCED_MOTION ? 5 : (IS_INITIAL_MOBILE ? 5 : 11);

  const NAMES = [
    "Mochi", "Pebble", "Kipper", "Bloop", "Pippin", "Waffles", "Nori", "Miso",
    "Sprout", "Biscuit", "Tux", "Fjord", "Nimbus", "Yuzu", "Lumi", "Sora",
    "Tofu", "Clover", "Pickles", "Otis", "Barnaby", "Puddles", "Juniper", "Ziggy",
    "Mallow", "Cinder", "Chilly", "Bramble", "Fig", "Marshmallow", "Panko", "Cricket"
  ];

  const TEMPERAMENTS = {
    Cuddly: {
      label: "Cuddly",
      blurb: "Loves gentle cursor pets, leans into clicks with floating hearts, and hops right onto a still cursor."
    },
    Grumpy: {
      label: "Grumpy",
      blurb: "Hates being touched or grabbed — flashes Angry, squirms free if held too long, and stomps away huffily (unless bribed with a Fish Snack)."
    },
    Shy: {
      label: "Shy",
      blurb: "Startles with ! when your pointer moves too fast, but slowly warms up with sparkles and hearts to calm petting."
    },
    ThrillSeeker: {
      label: "Thrill-Seeker",
      blurb: "Cheers with golden sparkles when flung across the screen and loves parachuting off tall window ledges."
    },
    Chill: {
      label: "Chill",
      blurb: "Waddles at an easy pace, takes cozy Zzz naps on your titlebars, and stays completely unbothered when picked up."
    },
    Curious: {
      label: "Curious",
      blurb: "Walks over to inspect a calm nearby cursor, looks up with a ?, and then strolls along naturally."
    },
    Dramatic: {
      label: "Dramatic",
      blurb: "Big celebratory hops, theatrical tumble spins when tossed, and over-the-top reactions to every click."
    },
    Mischievous: {
      label: "Mischievous",
      blurb: "Playful wiggles when grabbed, cheeky hops past other walkers, and always first in line for dropped Fish Snacks."
    }
  };

  const TEMP_KEYS = Object.keys(TEMPERAMENTS);
  const ROLES = ["Normal", "Normal", "Normal", "Santa", "King", "Chef", "DJ", "Baby", "Sleepy"];

  // ===========================
  // Sprite Loader
  // ===========================
  const SPRITE_META = {
    walker: { src: "./assets/sprites/walker.png", frames: 8, dirs: 2 },
    climber: { src: "./assets/sprites/climber.png", frames: 8, dirs: 2 },
    faller: { src: "./assets/sprites/faller.png", frames: 8, dirs: 1 },
    floater: { src: "./assets/sprites/floater.png", frames: 8, dirs: 1 },
    tumbler: { src: "./assets/sprites/tumbler.png", frames: 8, dirs: 1 },
    santaWalker: { src: "./assets/sprites/santa-walker.png", frames: 8, dirs: 2 },
    santaClimber: { src: "./assets/sprites/santa-climber.png", frames: 8, dirs: 2 }
  };

  const sprites = {};
  let spritesReady = false;

  function loadAllSprites() {
    const entries = Object.entries(SPRITE_META);
    let loaded = 0;
    return new Promise((resolve) => {
      entries.forEach(([key, meta]) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          sprites[key] = { img, frames: meta.frames, dirs: meta.dirs, fw: 64, fh: 64 };
          loaded++;
          if (loaded === entries.length) {
            spritesReady = true;
            resolve();
          }
        };
        img.onerror = () => {
          loaded++;
          if (loaded === entries.length) {
            resolve();
          }
        };
        img.src = meta.src;
      });
    });
  }

  // ===========================
  // Canvases & Viewport Sizing
  // ===========================
  const snowCanvas = document.getElementById("snow-canvas");
  const sceneryCanvas = document.getElementById("scenery-canvas");
  const colonyCanvas = document.getElementById("colony-canvas");
  if (!snowCanvas || !colonyCanvas) return;

  const snowCtx = snowCanvas.getContext("2d");
  const sceneryCtx = sceneryCanvas ? sceneryCanvas.getContext("2d") : null;
  const ctx = colonyCanvas.getContext("2d");

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let isCompactViewport = viewW <= 768;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let sceneryDirty = true;
  let lastSceneryDrawMs = 0;
  let surfacesDirty = true;
  let lastSurfaceScanMs = 0;

  function resizeCanvases() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    isCompactViewport = viewW <= 768;
    const rawDpr = window.devicePixelRatio || 1;
    const bgDpr = isCompactViewport ? 1 : Math.min(rawDpr, 1.5);
    const colDpr = isCompactViewport ? Math.min(rawDpr, 1.25) : Math.min(rawDpr, 2);
    dpr = colDpr;

    [
      [snowCanvas, snowCtx, bgDpr],
      [sceneryCanvas, sceneryCtx, bgDpr],
      [colonyCanvas, ctx, colDpr]
    ].forEach(([c, g, scale]) => {
      if (!c || !g) return;
      c.width = Math.round(viewW * scale);
      c.height = Math.round(viewH * scale);
      c.style.width = `${viewW}px`;
      c.style.height = `${viewH}px`;
      g.setTransform(scale, 0, 0, scale, 0, 0);
    });

    sceneryDirty = true;
    surfacesDirty = true;
  }

  resizeCanvases();
  window.addEventListener("resize", resizeCanvases, { passive: true });
  window.addEventListener("scroll", () => { surfacesDirty = true; }, { passive: true });

  // ===========================
  // Snow Engine
  // ===========================
  let snowEnabled = true;
  const flakes = [];
  const FLAKE_COUNT = REDUCED_MOTION ? 28 : (IS_INITIAL_MOBILE ? 30 : 90);

  function createFlake(randomY) {
    const depth = 0.35 + Math.random() * 0.95;
    return {
      x: Math.random() * viewW,
      y: randomY ? Math.random() * viewH : -10 - Math.random() * 40,
      r: 1.1 + depth * 2.1,
      vy: (18 + depth * 36) * (REDUCED_MOTION ? 0.45 : 1),
      vx: -6 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      freq: 0.6 + Math.random() * 1.1,
      alpha: 0.25 + depth * 0.55
    };
  }

  for (let i = 0; i < FLAKE_COUNT; i++) {
    flakes.push(createFlake(true));
  }

  // ===========================
  // DOM Surface Tracking
  // ===========================
  const surfaceElements = Array.from(document.querySelectorAll("[data-penguin-surface='true']"));
  let cachedSurfaces = [];

  function refreshSurfaces(force = false) {
    if (!force && (!surfacesDirty || (simSettings && !simSettings.walkOnCards))) {
      return;
    }
    const now = performance.now();
    if (!force && now - lastSurfaceScanMs < 110) {
      return;
    }
    lastSurfaceScanMs = now;
    surfacesDirty = false;

    const list = [];
    for (let i = 0; i < surfaceElements.length; i++) {
      const el = surfaceElements[i];
      const rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.bottom < 0 || rect.top > viewH - 50) continue;
      list.push({
        id: i,
        left: rect.left + 12,
        right: rect.right - 12,
        top: rect.top,
        bottom: rect.bottom,
        rawLeft: rect.left,
        rawRight: rect.right
      });
    }
    cachedSurfaces = list;
  }

  function getFloorY() {
    return viewH - 13;
  }

  // ===========================
  // Live Simulation Settings
  // ===========================
  const DEFAULT_SETTINGS = {
    penguinCount: INITIAL_PENGUINS,
    speedScale: 1.0,
    opacity: 100,
    santaPercent: 20,
    crewPercent: 45,
    enabledCrew: { Baby: true, King: true, Chef: true, DJ: true, Sleepy: true },
    enablePersonalities: true,
    showHoverNames: true,
    enableIdlePauses: true,
    interactiveMouse: true,
    avoidCursor: false,
    enableSnow: true,
    enableScenery: true,
    danceToMusic: false,
    actionSounds: false,
    spriteScale: 1.0,
    walkOnCards: !IS_INITIAL_MOBILE,
    themeStyle: "SmoothHD",
    paused: false
  };

  function cloneSettings(src) {
    return { ...src, enabledCrew: { ...src.enabledCrew } };
  }

  let simSettings = cloneSettings(DEFAULT_SETTINGS);
  const listeners = new Set();

  function notifyChange() {
    listeners.forEach((fn) => {
      try { fn(); } catch { /* ignore */ }
    });
  }

  let audioCtx = null;
  function playChirp(freq = 640, endFreq = 920, dur = 0.085) {
    if (!simSettings.actionSounds) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      const now = audioCtx.currentTime;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {
      // Audio blocked or unsupported
    }
  }

  // ===========================
  // Colony Simulation
  // ===========================
  let nextNameIndex = 0;
  const penguins = [];
  const fishes = [];
  const trampolines = [];
  const particles = [];

  function pickRoleFromSettings() {
    if (Math.random() * 100 < simSettings.santaPercent) {
      return "Santa";
    }
    const activeCrew = Object.entries(simSettings.enabledCrew)
      .filter(([, enabled]) => enabled)
      .map(([role]) => role);
    if (activeCrew.length > 0 && Math.random() * 100 < simSettings.crewPercent) {
      return activeCrew[Math.floor(Math.random() * activeCrew.length)];
    }
    return "Normal";
  }

  function computePenguinSize(role) {
    const roleScale = role === "Baby" ? 0.78 : 1.0;
    return Math.round(46 * roleScale * simSettings.spriteScale);
  }

  function describeMood(mood) {
    if (mood >= 32) return "Adoring";
    if (mood >= 10) return "Happy";
    if (mood > -15) return "Content";
    return "Grumpy";
  }

  function rebalanceColonyRoles() {
    const enabledSet = new Set(
      Object.entries(simSettings.enabledCrew)
        .filter(([, on]) => on)
        .map(([role]) => role)
    );
    const activeCrewList = Array.from(enabledSet);
    const total = penguins.length;
    if (total === 0) return;

    const targetSanta = Math.round((simSettings.santaPercent / 100) * total);
    const nonSanta = total - targetSanta;
    const targetCrew = activeCrewList.length > 0 ? Math.round((simSettings.crewPercent / 100) * nonSanta) : 0;

    for (let i = 0; i < total; i++) {
      const p = penguins[i];
      if (p.rolePinned) {
        p.size = computePenguinSize(p.role);
        continue;
      }
      if (i < targetSanta) {
        p.role = "Santa";
      } else if (i < targetSanta + targetCrew && activeCrewList.length > 0) {
        p.role = activeCrewList[(i - targetSanta) % activeCrewList.length];
      } else {
        p.role = "Normal";
      }
      p.scale = p.role === "Baby" ? 0.78 : 1.0;
      p.size = computePenguinSize(p.role);
    }
  }

  function syncPenguinCount(targetCount) {
    const clamped = Math.max(1, Math.min(MAX_PENGUINS, Math.round(targetCount)));
    simSettings.penguinCount = clamped;
    while (penguins.length < clamped) {
      const p = createPenguin({
        x: 70 + Math.random() * Math.max(100, viewW - 140),
        y: 64 + Math.random() * 40,
        initialState: "floater"
      });
      penguins.push(p);
    }
    while (penguins.length > clamped) {
      const removed = penguins.pop();
      if (removed === pointer.draggedPenguin) pointer.draggedPenguin = null;
      if (removed === pointer.hoveredPenguin) pointer.hoveredPenguin = null;
    }
    updateCounter();
    notifyChange();
  }

  const pointer = {
    x: -999,
    y: -999,
    vx: 0,
    vy: 0,
    lastX: -999,
    lastY: -999,
    active: false,
    down: false,
    downX: 0,
    downY: 0,
    draggedPenguin: null,
    hoveredPenguin: null,
    petAccum: 0
  };

  function pickUniqueName() {
    const used = new Set(penguins.map((p) => p.name));
    for (let i = 0; i < NAMES.length; i++) {
      const candidate = NAMES[(nextNameIndex + i) % NAMES.length];
      if (!used.has(candidate)) {
        nextNameIndex = (nextNameIndex + i + 1) % NAMES.length;
        return candidate;
      }
    }
    nextNameIndex++;
    return `Pingu #${nextNameIndex}`;
  }

  function createPenguin(opts = {}) {
    const temperament = opts.temperament && TEMPERAMENTS[opts.temperament]
      ? opts.temperament
      : TEMP_KEYS[Math.floor(Math.random() * TEMP_KEYS.length)];
    const role = opts.role || pickRoleFromSettings();
    const scale = role === "Baby" ? 0.78 : 1.0;
    const size = computePenguinSize(role);
    const x = typeof opts.x === "number" ? opts.x : 40 + Math.random() * Math.max(100, viewW - 80);
    const y = typeof opts.y === "number" ? opts.y : -size - Math.random() * 140;

    const speedBase = role === "Baby" ? 56 : (temperament === "Chill" ? 36 : 48);
    const defaultName = pickUniqueName();

    return {
      id: Math.random().toString(36).slice(2),
      name: defaultName,
      defaultName,
      hasCustomName: false,
      rolePinned: false,
      temperament,
      role,
      scale,
      size,
      x,
      y,
      vx: (Math.random() < 0.5 ? -1 : 1) * (speedBase + Math.random() * 16),
      vy: 42 + Math.random() * 24,
      dir: Math.random() < 0.5 ? 0 : 1, // 0 = left, 1 = right
      state: opts.initialState || "floater", // floater | faller | walker | climber | nap | grabbed | thrown
      surfaceId: null,
      climbWallSide: 0, // 0 = left edge of card (penguin climbs right-facing), 1 = right edge (left-facing)
      frame: Math.random() * 8,
      stateTimer: 0,
      pauseTimer: 0,
      holdTime: 0,
      mood: temperament === "Grumpy" ? -12 : (temperament === "Cuddly" ? 28 : 14),
      emote: opts.initialEmote || null, // heart | angry | curious | sparkle | zzz | exclaim | note
      emoteTimer: opts.initialEmote ? 1.8 : 0,
      hoverAlpha: opts.highlightName ? 1 : 0,
      highlightTimer: opts.highlightName ? 3.2 : 0,
      hopOffset: 0,
      hopVy: 0,
      petCooldown: 0,
      dancePhase: Math.random() * Math.PI * 2,
      baseSpeed: speedBase + Math.random() * 14
    };
  }

  function showEmote(p, kind, duration = 1.6) {
    p.emote = kind;
    p.emoteTimer = duration;
  }

  function spawnSparkles(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 28 + Math.random() * 54;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        color,
        r: 1.8 + Math.random() * 2
      });
    }
  }

  function updateCounter() {
    const el = document.getElementById("colony-counter");
    if (el) {
      el.textContent = `${penguins.length} roaming`;
    }
  }

  function spawnInitialColony() {
    refreshSurfaces(true);
    const previewSurface = simSettings.walkOnCards
      ? (cachedSurfaces.find((s) => s.top > 120 && s.top < viewH - 120) || null)
      : null;
    const guaranteedRoles = ["Chef", "King", "DJ", "Sleepy", "Santa", "Baby"];
    for (let i = 0; i < INITIAL_PENGUINS; i++) {
      let x = 60 + ((viewW - 120) * ((i + 0.5) / INITIAL_PENGUINS)) + (-20 + Math.random() * 40);
      let y = -30 - Math.random() * 200;
      let initialState = "floater";
      let surfaceId = null;

      if (previewSurface && i < 2) {
        const frac = i === 0 ? 0.28 : 0.72;
        x = previewSurface.left + (previewSurface.right - previewSurface.left) * frac;
        y = previewSurface.top;
        initialState = "walker";
        surfaceId = previewSurface.id;
      } else if (i < Math.ceil(INITIAL_PENGUINS * 0.68)) {
        y = getFloorY();
        initialState = "walker";
        surfaceId = -1;
      }

      const p = createPenguin({
        x: Math.max(40, Math.min(viewW - 40, x)),
        y,
        role: i < guaranteedRoles.length ? guaranteedRoles[i] : undefined,
        initialState
      });
      if (initialState === "walker") {
        p.vy = 0;
        p.surfaceId = surfaceId;
      }
      penguins.push(p);
    }
    updateCounter();
  }

  function dropFish(x, y) {
    if (fishes.length >= 6) fishes.shift();
    fishes.push({
      x: typeof x === "number" ? x : 100 + Math.random() * Math.max(120, viewW - 200),
      y: typeof y === "number" ? y : Math.max(85, viewH * 0.24),
      vy: 0,
      landed: false,
      surfaceId: null,
      bobPhase: Math.random() * Math.PI * 2,
      life: 18
    });
    playChirp(520, 740, 0.07);
  }

  function dropTrampoline(x, y) {
    if (trampolines.length >= 3) trampolines.shift();
    trampolines.push({
      x: typeof x === "number" ? x : 160 + Math.random() * Math.max(120, viewW - 320),
      y: typeof y === "number" ? y : Math.max(120, viewH * 0.45),
      vy: 0,
      landed: false,
      surfaceId: null,
      compress: 0,
      life: 32
    });
    playChirp(320, 580, 0.09);
  }

  function clearToys() {
    fishes.length = 0;
    trampolines.length = 0;
  }

  function scatterAll() {
    for (let i = 0; i < penguins.length; i++) {
      const p = penguins[i];
      p.state = "thrown";
      p.surfaceId = null;
      p.vx = (-260 + Math.random() * 520);
      p.vy = -260 - Math.random() * 200;
      p.stateTimer = 0;
      if (simSettings.enablePersonalities && p.temperament === "ThrillSeeker") {
        showEmote(p, "sparkle", 1.7);
      }
    }
    playChirp(420, 880, 0.11);
  }

  function stepTrampolines(dt) {
    const floorY = getFloorY();
    for (let i = trampolines.length - 1; i >= 0; i--) {
      const t = trampolines[i];
      t.life -= dt;
      if (t.compress > 0) t.compress = Math.max(0, t.compress - dt * 5.5);
      if (t.life <= 0) {
        trampolines.splice(i, 1);
        continue;
      }

      if (t.landed) {
        if (t.surfaceId === -1) {
          t.y = floorY;
        } else {
          const surf = findSurfaceById(t.surfaceId);
          if (simSettings.walkOnCards && surf && t.x >= surf.left + 20 && t.x <= surf.right - 20) {
            t.y = surf.top;
          } else {
            t.landed = false;
            t.surfaceId = null;
          }
        }
        continue;
      }

      const prevY = t.y;
      t.vy = Math.min(540, t.vy + 760 * dt);
      t.y += t.vy * dt;

      let hit = false;
      if (simSettings.walkOnCards) {
        for (let s = 0; s < cachedSurfaces.length; s++) {
          const surf = cachedSurfaces[s];
          if (t.x >= surf.left + 24 && t.x <= surf.right - 24 && prevY <= surf.top + 8 && t.y >= surf.top) {
            t.y = surf.top;
            t.vy = 0;
            t.landed = true;
            t.surfaceId = surf.id;
            hit = true;
            break;
          }
        }
      }
      if (!hit && t.y >= floorY) {
        t.y = floorY;
        t.vy = 0;
        t.landed = true;
        t.surfaceId = -1;
      }
    }
  }

  function summonTemperamentPenguin(tempKey, anchorEl) {
    let x = viewW * 0.5 + (-140 + Math.random() * 280);
    let y = 72;
    if (anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      x = Math.max(60, Math.min(viewW - 60, rect.left + rect.width * (0.25 + Math.random() * 0.5)));
      y = Math.max(48, rect.top - 74);
    }
    if (penguins.length >= MAX_PENGUINS) {
      penguins.shift();
    }
    const p = createPenguin({
      temperament: tempKey,
      x,
      y,
      initialState: "floater",
      initialEmote: tempKey === "Grumpy" ? "angry" : (tempKey === "Cuddly" ? "heart" : "sparkle"),
      highlightName: true
    });
    penguins.push(p);
    simSettings.penguinCount = penguins.length;
    updateCounter();
    notifyChange();
  }

  // ===========================
  // Physics & AI Step
  // ===========================
  function findSurfaceById(id) {
    for (let i = 0; i < cachedSurfaces.length; i++) {
      if (cachedSurfaces[i].id === id) return cachedSurfaces[i];
    }
    return null;
  }

  function stepFishes(dt) {
    const floorY = getFloorY();
    for (let i = fishes.length - 1; i >= 0; i--) {
      const f = fishes[i];
      f.life -= dt;
      f.bobPhase += dt * 4.5;
      if (f.life <= 0) {
        fishes.splice(i, 1);
        continue;
      }

      if (f.landed) {
        if (f.surfaceId === -1) {
          f.y = floorY;
        } else {
          const surf = findSurfaceById(f.surfaceId);
          if (surf && f.x >= surf.left && f.x <= surf.right) {
            f.y = surf.top;
          } else {
            f.landed = false;
            f.surfaceId = null;
          }
        }
        continue;
      }

      const prevY = f.y;
      f.vy = Math.min(540, f.vy + 760 * dt);
      f.y += f.vy * dt;

      // Check card top landings
      let hit = false;
      for (let s = 0; s < cachedSurfaces.length; s++) {
        const surf = cachedSurfaces[s];
        if (f.x >= surf.left && f.x <= surf.right && prevY <= surf.top + 6 && f.y >= surf.top) {
          f.y = surf.top;
          f.vy = 0;
          f.landed = true;
          f.surfaceId = surf.id;
          hit = true;
          break;
        }
      }

      if (!hit && f.y >= floorY) {
        f.y = floorY;
        f.vy = 0;
        f.landed = true;
        f.surfaceId = -1;
      }
    }
  }

  function stepPenguins(dt) {
    const floorY = getFloorY();

    for (let i = 0; i < penguins.length; i++) {
      const p = penguins[i];
      p.stateTimer += dt;
      if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
      if (p.petCooldown > 0) p.petCooldown = Math.max(0, p.petCooldown - dt);
      if (p.highlightTimer > 0) p.highlightTimer = Math.max(0, p.highlightTimer - dt);

      // Smooth hop spring
      if (p.hopOffset < 0 || p.hopVy !== 0) {
        p.hopVy += 680 * dt;
        p.hopOffset += p.hopVy * dt;
        if (p.hopOffset >= 0) {
          p.hopOffset = 0;
          p.hopVy = 0;
        }
      }

      // Hover nameplate fade
      const wantsLabel = simSettings.showHoverNames &&
        (pointer.hoveredPenguin === p || pointer.draggedPenguin === p || p.highlightTimer > 0);
      const targetAlpha = wantsLabel ? 1 : 0;
      p.hoverAlpha += (targetAlpha - p.hoverAlpha) * Math.min(1, dt * 10);

      // Gentle mood drift back to baseline
      const restMood = p.temperament === "Grumpy" ? -8 : (p.temperament === "Cuddly" ? 24 : 12);
      p.mood += (restMood - p.mood) * dt * 0.05;

      // Dance to Music rhythmic hop & floating note emotes
      if (simSettings.danceToMusic && (p.state === "walker" || p.state === "nap")) {
        p.dancePhase += dt * (p.role === "DJ" ? 11.5 : 8.5);
        if (p.state === "nap") p.state = "walker";
        if (p.hopOffset === 0 && Math.sin(p.dancePhase) > 0.92) {
          p.hopVy = p.role === "DJ" ? -165 : -125;
          if (p.emoteTimer <= 0 && Math.random() < 0.35) {
            showEmote(p, "note", 1.35);
          }
        }
      }

      // Grabbed state
      if (p.state === "grabbed") {
        p.holdTime += dt;
        p.frame = (p.frame + dt * 16) % 8;
        const squirm = p.temperament === "Grumpy"
          ? Math.sin(p.holdTime * 34) * 5.5
          : (p.temperament === "Mischievous" ? Math.sin(p.holdTime * 22) * 2.5 : 0);
        p.x = pointer.x + squirm;
        p.y = pointer.y + p.size * 0.35;

        if (p.temperament === "Grumpy" && p.holdTime > 2.1) {
          pointer.draggedPenguin = null;
          p.state = "thrown";
          p.vx = (Math.random() < 0.5 ? -1 : 1) * 240;
          p.vy = -210;
          p.mood = Math.max(-45, p.mood - 18);
          showEmote(p, "angry", 2.0);
        }
        continue;
      }

      // Falling / Floating / Thrown states
      if (p.state === "floater" || p.state === "faller" || p.state === "thrown") {
        const prevY = p.y;
        if (p.state === "floater") {
          p.vy = 56;
          p.x += Math.sin(p.stateTimer * 2.4 + i) * 26 * dt;
          p.y += p.vy * dt;
          p.frame = (p.frame + dt * 12) % 8;
        } else if (p.state === "faller") {
          p.vy = Math.min(340, p.vy + 460 * dt);
          p.y += p.vy * dt;
          p.frame = (p.frame + dt * 12) % 8;
          if (p.vy > 210 && p.stateTimer > 0.65) {
            p.state = "floater";
          }
        } else {
          // thrown
          p.vy = Math.min(520, p.vy + 720 * dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.frame = (p.frame + dt * 18) % 8;
          if (p.x < 22) { p.x = 22; p.vx = Math.abs(p.vx) * 0.6; }
          if (p.x > viewW - 22) { p.x = viewW - 22; p.vx = -Math.abs(p.vx) * 0.6; }
          if (p.vy > 290) {
            p.state = "floater";
          }
        }

        // Land on card surface (skip if walkOnCards is off)
        let landed = false;
        if (p.vy >= 0 && simSettings.walkOnCards) {
          for (let s = 0; s < cachedSurfaces.length; s++) {
            const surf = cachedSurfaces[s];
            if (p.x >= surf.left && p.x <= surf.right && prevY <= surf.top + 8 && p.y >= surf.top) {
              p.y = surf.top;
              p.vy = 0;
              p.surfaceId = surf.id;
              p.state = "walker";
              p.stateTimer = 0;
              p.dir = p.vx >= 0 ? 1 : 0;
              p.vx = (p.dir === 1 ? 1 : -1) * p.baseSpeed;
              landed = true;
              if (simSettings.enablePersonalities && p.temperament === "Dramatic") {
                p.hopVy = -140;
                showEmote(p, "sparkle", 1.2);
              }
              break;
            }
          }
        }

        if (!landed && p.y >= floorY) {
          p.y = floorY;
          p.vy = 0;
          p.surfaceId = -1;
          p.state = "walker";
          p.stateTimer = 0;
          p.dir = p.vx >= 0 ? 1 : 0;
          p.vx = (p.dir === 1 ? 1 : -1) * p.baseSpeed;
        }
        continue;
      }

      // Climber state (climbing side of a card up onto its top edge)
      if (p.state === "climber") {
        const surf = findSurfaceById(p.surfaceId);
        if (!surf) {
          p.state = "floater";
          p.surfaceId = null;
          continue;
        }
        p.frame = (p.frame + dt * 11) % 8;
        p.y -= 44 * dt;
        p.x = p.climbWallSide === 0 ? surf.rawLeft - p.size * 0.25 : surf.rawRight + p.size * 0.25;
        if (p.y <= surf.top) {
          p.y = surf.top;
          p.x = p.climbWallSide === 0 ? surf.left + 12 : surf.right - 12;
          p.dir = p.climbWallSide === 0 ? 1 : 0;
          p.vx = (p.dir === 1 ? 1 : -1) * p.baseSpeed;
          p.state = "walker";
          p.stateTimer = 0;
        }
        continue;
      }

      // Nap / Rest state
      if (p.state === "nap") {
        p.pauseTimer -= dt;
        // Keep anchored to surface
        if (p.surfaceId === -1) {
          p.y = floorY;
        } else {
          const surf = findSurfaceById(p.surfaceId);
          if (surf) p.y = surf.top;
          else { p.state = "floater"; p.surfaceId = null; continue; }
        }
        if (p.emoteTimer <= 0 && (p.role === "Sleepy" || p.temperament === "Chill")) {
          showEmote(p, "zzz", 1.8);
        }
        if (p.pauseTimer <= 0) {
          p.state = "walker";
          p.stateTimer = 0;
        }
        continue;
      }

      // Walker state
      let minX = 24;
      let maxX = viewW - 24;
      if (p.surfaceId === -1) {
        p.y = floorY;
      } else {
        const surf = simSettings.walkOnCards ? findSurfaceById(p.surfaceId) : null;
        if (!surf) {
          p.state = "floater";
          p.surfaceId = null;
          continue;
        }
        p.y = surf.top;
        minX = surf.left;
        maxX = surf.right;
      }

      // Trampoline bounce check!
      let bounced = false;
      for (let tIdx = 0; tIdx < trampolines.length; tIdx++) {
        const tr = trampolines[tIdx];
        if (!tr.landed) continue;
        if (Math.abs(tr.y - p.y) <= 18 && Math.abs(tr.x - p.x) < 28) {
          tr.compress = 1;
          p.state = "thrown";
          p.surfaceId = null;
          p.vy = -420 - Math.random() * 110;
          p.vx = (p.dir === 1 ? 1 : -1) * (110 + Math.random() * 90);
          p.mood = Math.min(50, p.mood + 14);
          showEmote(p, "sparkle", 1.6);
          spawnSparkles(tr.x, tr.y - 10, "#4ce8a2", 6);
          playChirp(260, 720, 0.12);
          bounced = true;
          break;
        }
      }
      if (bounced) continue;

      // Fish snack seeking (same vertical band!)
      let targetFish = null;
      let bestFishDist = 420;
      for (let fIdx = 0; fIdx < fishes.length; fIdx++) {
        const f = fishes[fIdx];
        if (!f.landed) continue;
        if (Math.abs(f.y - p.y) > 26) continue;
        const d = Math.abs(f.x - p.x);
        if (d < bestFishDist) {
          bestFishDist = d;
          targetFish = f;
        }
      }

      let moveSpeed = p.baseSpeed * simSettings.speedScale * (simSettings.danceToMusic && p.role === "DJ" ? 1.25 : 1.0);
      if (targetFish) {
        p.dir = targetFish.x >= p.x ? 1 : 0;
        moveSpeed *= 1.65;
        if (bestFishDist < 20) {
          const idx = fishes.indexOf(targetFish);
          if (idx >= 0) fishes.splice(idx, 1);
          p.mood = Math.min(50, p.mood + 26);
          p.hopVy = -180;
          showEmote(p, "heart", 2.0);
          spawnSparkles(p.x, p.y - p.size * 0.6, "#ffbc52", 8);
          playChirp(580, 960, 0.08);
        }
      } else if (pointer.active && pointer.draggedPenguin === null) {
        const dx = pointer.x - p.x;
        const dy = pointer.y - (p.y - p.size * 0.45);
        const dist = Math.hypot(dx, dy);
        const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);

        // Global Avoid Cursor mode (King ignores avoidance, just like in the app!)
        if (simSettings.avoidCursor && p.role !== "King" && dist < 110) {
          p.dir = dx >= 0 ? 0 : 1;
          moveSpeed *= 1.85;
          if (p.emoteTimer <= 0 && dist < 72) {
            showEmote(p, "exclaim", 0.9);
          }
        } else if (simSettings.enablePersonalities) {
          // Shy startles from fast cursor
          if (p.temperament === "Shy" && dist < 85 && pointerSpeed > 420 && p.petCooldown <= 0) {
            p.dir = dx >= 0 ? 0 : 1;
            moveSpeed *= 1.9;
            p.petCooldown = 1.4;
            showEmote(p, "exclaim", 1.1);
          } else if (p.temperament === "Curious" && dist > 38 && dist < 155 && Math.abs(dy) < 55 && pointerSpeed < 120) {
            p.dir = dx >= 0 ? 1 : 0;
            if (p.emoteTimer <= 0 && Math.random() < 0.03) {
              showEmote(p, "curious", 1.3);
            }
          }
        }
      }

      p.vx = (p.dir === 1 ? 1 : -1) * moveSpeed;
      p.x += p.vx * dt;
      p.frame = (p.frame + dt * (8.5 * (moveSpeed / 48))) % 8;

      // Occasional climb onto a nearby visible card from the floor
      if (simSettings.walkOnCards && p.surfaceId === -1 && p.stateTimer > 4.5 && !targetFish && Math.random() < 0.004) {
        for (let s = 0; s < cachedSurfaces.length; s++) {
          const surf = cachedSurfaces[s];
          if (surf.bottom > floorY - 170 && surf.top > 90) {
            if (Math.abs(p.x - surf.rawLeft) < 22 && p.dir === 1) {
              p.state = "climber";
              p.surfaceId = surf.id;
              p.climbWallSide = 0;
              p.dir = 1;
              p.stateTimer = 0;
              break;
            }
            if (Math.abs(p.x - surf.rawRight) < 22 && p.dir === 0) {
              p.state = "climber";
              p.surfaceId = surf.id;
              p.climbWallSide = 1;
              p.dir = 0;
              p.stateTimer = 0;
              break;
            }
          }
        }
      }

      // Edge behavior
      if (p.x <= minX) {
        if (p.surfaceId !== -1 && Math.random() < 0.28) {
          p.surfaceId = null;
          p.state = "floater";
          p.x = minX - 10;
          p.stateTimer = 0;
        } else {
          p.x = minX;
          p.dir = 1;
        }
      } else if (p.x >= maxX) {
        if (p.surfaceId !== -1 && Math.random() < 0.28) {
          p.surfaceId = null;
          p.state = "floater";
          p.x = maxX + 10;
          p.stateTimer = 0;
        } else {
          p.x = maxX;
          p.dir = 0;
        }
      }

      // Occasional cozy pause / nap
      const napChance = (p.role === "Sleepy" || p.temperament === "Chill") ? 0.0028 : 0.001;
      if (simSettings.enableIdlePauses && !simSettings.danceToMusic && !targetFish && p.stateTimer > 5 && Math.random() < napChance) {
        p.state = "nap";
        p.pauseTimer = 2.4 + Math.random() * 2.8;
        p.frame = 0;
        if (p.role === "Sleepy" || p.temperament === "Chill") {
          showEmote(p, "zzz", 2.0);
        }
      }
    }
  }

  function stepParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += 120 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  // ===========================
  // Rendering
  // ===========================
  function renderSnow(dt, nowSec) {
    snowCtx.clearRect(0, 0, viewW, viewH);
    if (!snowEnabled) return;

    const breeze = pointer.active ? Math.max(-22, Math.min(22, pointer.vx * 0.04)) : 0;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(nowSec * f.freq + f.phase) * 14 + breeze) * dt;

      if (f.y > viewH + 8) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (f.x < -12) f.x = viewW + 10;
      if (f.x > viewW + 12) f.x = -10;

      if (isCompactViewport) {
        const s = Math.max(1.5, Math.min(3.2, f.r * 1.15));
        snowCtx.fillStyle = `rgba(232, 245, 255, ${f.alpha.toFixed(2)})`;
        snowCtx.fillRect(f.x - s * 0.5, f.y - s * 0.5, s, s);
      } else {
        snowCtx.beginPath();
        snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        snowCtx.fillStyle = `rgba(232, 245, 255, ${f.alpha.toFixed(2)})`;
        snowCtx.fill();
      }
    }
  }

  // ===========================
  // Winter Ground Scenery (Trees, Igloo, Lanterns, Snowman & Snow Banks)
  // ===========================
  function drawPineTree(g, x, baseY, height, width, lightPhase, withLights) {
    g.save();
    // Wooden trunk tucked into the snow
    const trunkW = Math.max(3, width * 0.14);
    const trunkH = Math.max(6, height * 0.14);
    g.fillStyle = "#2b2024";
    g.fillRect(x - trunkW / 2, baseY - trunkH + 2, trunkW, trunkH);

    // 4 layered evergreen tiers with crisp scalloped snow caps
    const tiers = height >= 60 ? 4 : 3;
    const canopyBase = baseY - trunkH * 0.65;
    const canopyH = height - trunkH * 0.55;

    for (let t = 0; t < tiers; t++) {
      const frac = t / tiers;
      const tierBottom = canopyBase - canopyH * (frac * 0.72);
      const tierTop = canopyBase - canopyH * Math.min(1, frac * 0.72 + 0.44);
      const halfW = (width * 0.5) * (1 - frac * 0.62);

      // Deep Nordic spruce bough
      g.fillStyle = t % 2 === 0 ? "#132f45" : "#183b54";
      g.beginPath();
      g.moveTo(x, tierTop);
      g.lineTo(x + halfW, tierBottom);
      g.quadraticCurveTo(x, tierBottom + 3, x - halfW, tierBottom);
      g.closePath();
      g.fill();

      // Subtle moonlit edge highlight on left bough
      g.fillStyle = "rgba(116, 188, 232, 0.12)";
      g.beginPath();
      g.moveTo(x, tierTop);
      g.lineTo(x - halfW * 0.25, tierBottom);
      g.lineTo(x - halfW, tierBottom);
      g.closePath();
      g.fill();

      // Snow blanket resting on upper half of the tier
      const snowY = tierTop + (tierBottom - tierTop) * 0.54;
      const snowHalfW = halfW * 0.56;
      g.fillStyle = "rgba(222, 240, 255, 0.86)";
      g.beginPath();
      g.moveTo(x, tierTop);
      g.lineTo(x + snowHalfW, snowY);
      g.quadraticCurveTo(x + snowHalfW * 0.45, snowY + 3.5, x, snowY + 1);
      g.quadraticCurveTo(x - snowHalfW * 0.45, snowY + 3.5, x - snowHalfW, snowY);
      g.closePath();
      g.fill();

      // Warm twinkling fairy lights on feature trees
      if (withLights && t < tiers - 1) {
        const bulbs = 3;
        for (let b = 0; b < bulbs; b++) {
          const bf = (b + 0.5) / bulbs;
          const bx = x - halfW * 0.62 + halfW * 1.24 * bf;
          const by = tierBottom - 3 - Math.sin(bf * Math.PI) * 3;
          const twinkle = 0.55 + 0.45 * Math.sin(lightPhase * 2.4 + t * 2.1 + b * 1.7);
          const color = (t + b) % 2 === 0 ? `rgba(255, 206, 108, ${twinkle.toFixed(2)})` : `rgba(126, 224, 255, ${twinkle.toFixed(2)})`;
          g.fillStyle = color;
          g.beginPath();
          g.arc(bx, by, 1.7, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    g.restore();
  }

  function drawIgloo(g, x, baseY, scale, nowSec) {
    g.save();
    const r = 27 * scale;
    const pulse = 0.88 + 0.12 * Math.sin(nowSec * 1.9);

    // Warm golden doorway spill onto snow
    const glow = g.createRadialGradient(x + r * 0.25, baseY - 4 * scale, 2, x + r * 0.25, baseY - 2 * scale, 34 * scale);
    glow.addColorStop(0, `rgba(255, 188, 92, ${(0.34 * pulse).toFixed(2)})`);
    glow.addColorStop(1, "rgba(255, 188, 92, 0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(x + r * 0.25, baseY - 2 * scale, 34 * scale, 0, Math.PI * 2);
    g.fill();

    // Main icy dome
    const domeGrad = g.createLinearGradient(x - r, baseY - r, x + r, baseY);
    domeGrad.addColorStop(0, "#d8eeff");
    domeGrad.addColorStop(0.55, "#a9cbe8");
    domeGrad.addColorStop(1, "#7298bd");
    g.fillStyle = domeGrad;
    g.beginPath();
    g.arc(x, baseY, r, Math.PI, 0, false);
    g.closePath();
    g.fill();

    // Subtle ice block seam arcs
    g.strokeStyle = "rgba(42, 74, 112, 0.28)";
    g.lineWidth = 1;
    for (let row = 1; row <= 2; row++) {
      const ry = baseY - r * (row * 0.34);
      const halfSpan = Math.sqrt(Math.max(0, r * r - (baseY - ry) * (baseY - ry)));
      g.beginPath();
      g.moveTo(x - halfSpan, ry);
      g.lineTo(x + halfSpan, ry);
      g.stroke();
    }

    // Entrance tunnel + warm glowing doorway
    const doorX = x + r * 0.36;
    const doorR = 10.5 * scale;
    g.fillStyle = "#bfdcf5";
    g.beginPath();
    g.arc(doorX, baseY, doorR + 3 * scale, Math.PI, 0, false);
    g.closePath();
    g.fill();

    const innerGrad = g.createRadialGradient(doorX, baseY - 4 * scale, 1, doorX, baseY - 2 * scale, doorR);
    innerGrad.addColorStop(0, `rgba(255, 224, 146, ${(0.95 * pulse).toFixed(2)})`);
    innerGrad.addColorStop(0.65, `rgba(244, 152, 62, ${(0.88 * pulse).toFixed(2)})`);
    innerGrad.addColorStop(1, "rgba(110, 56, 26, 0.92)");
    g.fillStyle = innerGrad;
    g.beginPath();
    g.arc(doorX, baseY, doorR * 0.86, Math.PI, 0, false);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawLantern(g, x, baseY, height, nowSec) {
    g.save();
    const lampY = baseY - height;
    const pulse = 0.9 + 0.1 * Math.sin(nowSec * 2.5 + x * 0.02);

    // Warm golden halo
    const halo = g.createRadialGradient(x, lampY, 2, x, lampY, 46);
    halo.addColorStop(0, `rgba(255, 214, 126, ${(0.46 * pulse).toFixed(2)})`);
    halo.addColorStop(0.45, `rgba(255, 182, 86, ${(0.16 * pulse).toFixed(2)})`);
    halo.addColorStop(1, "rgba(255, 182, 86, 0)");
    g.fillStyle = halo;
    g.beginPath();
    g.arc(x, lampY, 46, 0, Math.PI * 2);
    g.fill();

    // Slender wrought-iron post
    g.fillStyle = "#1c283d";
    g.fillRect(x - 1.5, lampY + 4, 3, height - 4);
    g.fillRect(x - 4.5, baseY - 4, 9, 4);

    // Lantern housing + glowing pane
    g.fillStyle = "#ffdb8a";
    g.beginPath();
    g.roundRect(x - 4, lampY - 4, 8, 9, 2);
    g.fill();

    // Lantern dark roof + tiny snow cap
    g.fillStyle = "#1c283d";
    g.beginPath();
    g.moveTo(x - 7, lampY - 3);
    g.lineTo(x, lampY - 9);
    g.lineTo(x + 7, lampY - 3);
    g.closePath();
    g.fill();

    g.fillStyle = "#e6f4ff";
    g.beginPath();
    g.moveTo(x - 5.5, lampY - 4.5);
    g.lineTo(x, lampY - 9.5);
    g.lineTo(x + 5.5, lampY - 4.5);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawSnowman(g, x, baseY, scale) {
    g.save();
    const s = scale;
    // Bottom, middle, head snowballs
    g.fillStyle = "#d9ecfc";
    g.beginPath();
    g.arc(x, baseY - 8 * s, 10 * s, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#e7f4ff";
    g.beginPath();
    g.arc(x, baseY - 21 * s, 7.5 * s, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#f2f9ff";
    g.beginPath();
    g.arc(x, baseY - 31 * s, 5.5 * s, 0, Math.PI * 2);
    g.fill();

    // Cozy red scarf
    g.fillStyle = "#e84b5c";
    g.fillRect(x - 5.5 * s, baseY - 26.5 * s, 11 * s, 2.8 * s);
    g.fillRect(x + 2.5 * s, baseY - 25 * s, 2.5 * s, 6.5 * s);

    // Tiny black top hat
    g.fillStyle = "#182131";
    g.fillRect(x - 6.5 * s, baseY - 36.5 * s, 13 * s, 2 * s);
    g.fillRect(x - 4.2 * s, baseY - 43 * s, 8.4 * s, 6.8 * s);
    g.fillStyle = "#e84b5c";
    g.fillRect(x - 4.2 * s, baseY - 38 * s, 8.4 * s, 1.4 * s);

    // Eyes, buttons & carrot nose
    g.fillStyle = "#131b2b";
    g.beginPath();
    g.arc(x - 2 * s, baseY - 32 * s, 1 * s, 0, Math.PI * 2);
    g.arc(x + 2 * s, baseY - 32 * s, 1 * s, 0, Math.PI * 2);
    g.arc(x, baseY - 20.5 * s, 1.1 * s, 0, Math.PI * 2);
    g.arc(x, baseY - 16.5 * s, 1.1 * s, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#ff8b2b";
    g.beginPath();
    g.moveTo(x, baseY - 30.2 * s);
    g.lineTo(x + 5.5 * s, baseY - 29.4 * s);
    g.lineTo(x, baseY - 28.4 * s);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawIceCrystals(g, x, baseY, scale) {
    g.save();
    const shards = [
      { dx: -7, h: 15, w: 5, c: "rgba(116, 206, 255, 0.45)" },
      { dx: 0, h: 22, w: 6.5, c: "rgba(164, 228, 255, 0.56)" },
      { dx: 7, h: 13, w: 4.5, c: "rgba(96, 186, 245, 0.42)" }
    ];
    for (let i = 0; i < shards.length; i++) {
      const sh = shards[i];
      const sx = x + sh.dx * scale;
      const shH = sh.h * scale;
      const shW = sh.w * scale;
      g.fillStyle = sh.c;
      g.beginPath();
      g.moveTo(sx, baseY - shH);
      g.lineTo(sx + shW, baseY - shH * 0.3);
      g.lineTo(sx + shW * 0.65, baseY);
      g.lineTo(sx - shW * 0.65, baseY);
      g.lineTo(sx - shW, baseY - shH * 0.35);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  function drawSnowRock(g, x, baseY, rx, ry) {
    g.save();
    g.fillStyle = "#253957";
    g.beginPath();
    g.ellipse(x, baseY - ry * 0.35, rx, ry, 0, Math.PI, 0, false);
    g.closePath();
    g.fill();

    g.fillStyle = "rgba(222, 240, 255, 0.85)";
    g.beginPath();
    g.ellipse(x - rx * 0.08, baseY - ry * 0.65, rx * 0.72, ry * 0.45, -0.08, Math.PI, 0, false);
    g.closePath();
    g.fill();
    g.restore();
  }

  function renderScenery(nowSec) {
    if (!sceneryCtx) return;
    const g = sceneryCtx;
    g.clearRect(0, 0, viewW, viewH);
    if (!simSettings.enableScenery) return;

    const floorY = getFloorY();
    const wideDesktop = viewW >= 1180;
    const mediumScreen = viewW >= 780;

    // 1. Soft distant snow dunes along the bottom edge
    g.fillStyle = "rgba(20, 36, 62, 0.72)";
    g.beginPath();
    g.moveTo(0, viewH);
    g.lineTo(0, floorY - 12);
    g.bezierCurveTo(viewW * 0.16, floorY - 30, viewW * 0.34, floorY - 4, viewW * 0.52, floorY - 14);
    g.bezierCurveTo(viewW * 0.72, floorY - 24, viewW * 0.86, floorY - 32, viewW, floorY - 14);
    g.lineTo(viewW, viewH);
    g.closePath();
    g.fill();

    // 2. Decorative Arctic village props — taller features frame the left & right edges,
    //    subtle low saplings & rocks dot the center so page content stays 100% readable!
    if (wideDesktop) {
      // Left margin grove: pines + cozy glowing igloo + lantern
      drawPineTree(g, 38, floorY + 2, 92, 46, nowSec, true);
      drawPineTree(g, 76, floorY + 2, 66, 34, nowSec + 1, false);
      drawIgloo(g, 134, floorY + 1, 0.95, nowSec);
      drawLantern(g, 184, floorY + 1, 60, nowSec);
      drawSnowRock(g, 14, floorY + 2, 16, 10);

      // Right margin grove (positioned cleanly around the floating playground dock)
      drawPineTree(g, viewW - 36, floorY + 2, 96, 48, nowSec + 2, true);
      drawPineTree(g, viewW - 76, floorY + 2, 64, 34, nowSec + 3, false);
      drawSnowman(g, viewW - 118, floorY + 2, 0.92);
      drawIceCrystals(g, viewW - 154, floorY + 2, 0.95);
    } else if (mediumScreen) {
      drawPineTree(g, 32, floorY + 2, 66, 34, nowSec, true);
      drawIgloo(g, 82, floorY + 1, 0.75, nowSec);
      drawPineTree(g, viewW - 34, floorY + 2, 68, 34, nowSec + 1, true);
      drawSnowman(g, viewW - 78, floorY + 2, 0.75);
    } else {
      // Compact mobile winter framing
      drawPineTree(g, 24, floorY + 2, 46, 24, nowSec, false);
      drawPineTree(g, viewW - 24, floorY + 2, 48, 25, nowSec + 1, false);
    }

    // Subtle low ground details across the walking path (short saplings, frosted rocks & crystals)
    if (viewW >= 620) {
      drawSnowRock(g, viewW * 0.27, floorY + 2, 13, 8);
      drawPineTree(g, viewW * 0.30, floorY + 2, 34, 19, nowSec + 0.5, false);
      drawIceCrystals(g, viewW * 0.50, floorY + 2, 0.72);
      drawPineTree(g, viewW * 0.67, floorY + 2, 32, 18, nowSec + 1.5, false);
      drawSnowRock(g, viewW * 0.70, floorY + 2, 11, 7);
    }

    // 3. Sculpted frosted snow ground shelf where penguins stroll
    const snowGrad = g.createLinearGradient(0, floorY - 5, 0, viewH);
    snowGrad.addColorStop(0, "rgba(228, 244, 255, 0.88)");
    snowGrad.addColorStop(0.35, "rgba(186, 218, 246, 0.78)");
    snowGrad.addColorStop(1, "rgba(128, 168, 214, 0.72)");

    g.fillStyle = snowGrad;
    g.beginPath();
    g.moveTo(0, viewH);
    g.lineTo(0, floorY - 1);
    g.bezierCurveTo(viewW * 0.2, floorY - 5, viewW * 0.35, floorY + 2, viewW * 0.5, floorY - 2);
    g.bezierCurveTo(viewW * 0.68, floorY - 5, viewW * 0.85, floorY + 2, viewW, floorY - 2);
    g.lineTo(viewW, viewH);
    g.closePath();
    g.fill();

    // Crisp moonlit frost rim across the snow surface
    g.strokeStyle = "rgba(245, 252, 255, 0.65)";
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(0, floorY - 1);
    g.bezierCurveTo(viewW * 0.2, floorY - 5, viewW * 0.35, floorY + 2, viewW * 0.5, floorY - 2);
    g.bezierCurveTo(viewW * 0.68, floorY - 5, viewW * 0.85, floorY + 2, viewW, floorY - 2);
    g.stroke();
  }

  function drawAccessory(p, drawX, drawY, size) {
    const hideHat = p.state === "floater";
    const dirSign = p.dir === 1 ? 1 : -1;
    // In walker.png, the black head dome sits slightly back from the protruding orange beak
    const headX = drawX + size * 0.5 - (hideHat ? 0 : dirSign * size * 0.055);
    const crownY = drawY + size * 0.145;

    ctx.save();
    if (p.role === "King" && !hideHat) {
      // Snug proportional golden crown with 3 points & ruby centerpiece (matching DCompOverlayWindow.cs)
      const hw = size * 0.135;
      const bandTop = crownY - size * 0.032;
      const bandBottom = crownY + size * 0.038;
      const tipSide = crownY - size * 0.095;
      const tipMid = crownY - size * 0.125;

      const goldGrad = ctx.createLinearGradient(headX - hw, tipMid, headX + hw, bandBottom);
      goldGrad.addColorStop(0, "#ffe47a");
      goldGrad.addColorStop(0.55, "#f7c234");
      goldGrad.addColorStop(1, "#d99816");
      ctx.fillStyle = goldGrad;
      ctx.strokeStyle = "rgba(122, 74, 6, 0.72)";
      ctx.lineWidth = 0.85;
      ctx.lineJoin = "round";

      ctx.beginPath();
      ctx.moveTo(headX - hw, bandBottom);
      ctx.lineTo(headX - hw * 1.05, tipSide);
      ctx.lineTo(headX - hw * 0.42, bandTop);
      ctx.lineTo(headX, tipMid);
      ctx.lineTo(headX + hw * 0.42, bandTop);
      ctx.lineTo(headX + hw * 1.05, tipSide);
      ctx.lineTo(headX + hw, bandBottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crimson ruby centerpiece gem
      ctx.fillStyle = "#f53858";
      ctx.beginPath();
      ctx.arc(headX, bandBottom - size * 0.032, Math.max(1.4, size * 0.034), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.role === "Chef" && !hideHat) {
      // Fluffy, snug chef toque sitting cleanly above eyes & beak (no harsh dark outline box)
      const bandW = size * 0.24;
      const bandH = size * 0.075;
      const bandY = crownY - size * 0.032;

      // Soft white cloud puffs behind/above the headband
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(headX - size * 0.085, bandY - size * 0.025, size * 0.074, 0, Math.PI * 2);
      ctx.arc(headX + size * 0.085, bandY - size * 0.025, size * 0.074, 0, Math.PI * 2);
      ctx.arc(headX, bandY - size * 0.062, size * 0.09, 0, Math.PI * 2);
      ctx.fill();

      // Clean pearl-gray chef headband
      ctx.fillStyle = "#d9e4f2";
      ctx.beginPath();
      ctx.roundRect(headX - bandW / 2, bandY, bandW, bandH, 1.8);
      ctx.fill();

      // Delicate bottom seam
      ctx.fillStyle = "rgba(128, 152, 182, 0.55)";
      ctx.fillRect(headX - bandW / 2 + 1, bandY + bandH - 1.2, bandW - 2, 1.1);
    } else if (p.role === "DJ") {
      // Sleek sunglasses over the eye + snug skull-hugging cyan headset & single side earcup (behind eye!)
      const eyeX = headX + (hideHat ? 0 : dirSign * size * 0.095);
      const eyeY = drawY + size * 0.215;
      const shadesW = size * 0.185;
      const shadesH = size * 0.072;

      ctx.fillStyle = "rgba(12, 18, 30, 0.95)";
      ctx.beginPath();
      ctx.roundRect(eyeX - shadesW / 2, eyeY - shadesH / 2, shadesW, shadesH, 2);
      ctx.fill();

      // Subtle cyan lens highlight
      ctx.fillStyle = "rgba(92, 224, 255, 0.52)";
      ctx.fillRect(eyeX - shadesW * 0.34, eyeY - shadesH * 0.25, shadesW * 0.26, 1.2);

      if (!hideHat) {
        const earX = headX - dirSign * size * 0.055;
        const earY = drawY + size * 0.235;

        // Snug headband hugging the top of the black skull
        ctx.strokeStyle = "#2edbff";
        ctx.lineWidth = 2.0;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(earX, earY - size * 0.04);
        ctx.quadraticCurveTo(headX - dirSign * size * 0.02, crownY - size * 0.045, headX + dirSign * size * 0.065, crownY + size * 0.01);
        ctx.stroke();

        // Side earcup positioned cleanly on the side of the head (never over the beak!)
        ctx.fillStyle = "#16263d";
        ctx.beginPath();
        ctx.ellipse(earX, earY, size * 0.072, size * 0.088, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#2edbff";
        ctx.beginPath();
        ctx.ellipse(earX, earY, size * 0.056, size * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ff46a6";
        ctx.beginPath();
        ctx.ellipse(earX, earY, size * 0.029, size * 0.038, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.role === "Sleepy" && !hideHat) {
      // Full, plump cozy nightcap with fluffy white cuff, curved drooping cone & pom-pom
      const frontX = headX + dirSign * size * 0.135;
      const backX = headX - dirSign * size * 0.135;
      const brimY = crownY + size * 0.032;
      const capTipX = headX - dirSign * size * 0.22;
      const capTipY = crownY - size * 0.02;

      // Plump nightcap body (two non-intersecting smooth curves!)
      const capGrad = ctx.createLinearGradient(headX, crownY - size * 0.16, capTipX, brimY);
      capGrad.addColorStop(0, "#6e8cff");
      capGrad.addColorStop(1, "#3f57c8");
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.moveTo(frontX, brimY);
      ctx.quadraticCurveTo(headX + dirSign * size * 0.04, crownY - size * 0.17, headX - dirSign * size * 0.06, crownY - size * 0.155);
      ctx.quadraticCurveTo(headX - dirSign * size * 0.18, crownY - size * 0.135, capTipX, capTipY);
      ctx.quadraticCurveTo(headX - dirSign * size * 0.14, crownY - size * 0.055, backX, brimY);
      ctx.closePath();
      ctx.fill();

      // Soft white fuzzy nightcap cuff sitting cleanly on the skull
      ctx.fillStyle = "#eef4ff";
      ctx.beginPath();
      ctx.roundRect(headX - size * 0.145, brimY - size * 0.045, size * 0.29, size * 0.068, 3);
      ctx.fill();

      // Fluffy cream pom-pom attached snugly at the drooping tip
      ctx.fillStyle = "#fff6e5";
      ctx.beginPath();
      ctx.arc(capTipX, capTipY + size * 0.01, Math.max(2.6, size * 0.062), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.role === "Baby") {
      // Cozy coral/cyan neck scarf with trailing tail behind neck
      const neckY = drawY + size * 0.455;
      ctx.fillStyle = "#48dce8";
      ctx.beginPath();
      ctx.roundRect(headX - size * 0.145, neckY, size * 0.29, size * 0.078, 2);
      ctx.fill();

      ctx.strokeStyle = "#48dce8";
      ctx.lineWidth = Math.max(1.8, size * 0.065);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(headX - dirSign * size * 0.12, neckY + size * 0.04);
      ctx.lineTo(headX - dirSign * size * 0.21, neckY + size * 0.145);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEmote(p, cx, topY) {
    if (!p.emote || p.emoteTimer <= 0) return;
    const alpha = Math.min(1, p.emoteTimer * 1.8);
    const lift = (1.6 - Math.min(1.6, p.emoteTimer)) * 8;
    const y = topY - 10 - lift;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (p.emote === "heart") {
      ctx.fillStyle = "#ff6192";
      ctx.font = "700 15px 'Segoe UI', sans-serif";
      ctx.fillText("♥", cx, y);
    } else if (p.emote === "angry") {
      ctx.strokeStyle = "#ff5d55";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 5, y - 4); ctx.lineTo(cx - 1, y); ctx.lineTo(cx - 5, y + 4);
      ctx.moveTo(cx + 5, y - 4); ctx.lineTo(cx + 1, y); ctx.lineTo(cx + 5, y + 4);
      ctx.stroke();
    } else if (p.emote === "sparkle") {
      ctx.fillStyle = "#ffd866";
      ctx.font = "700 15px 'Segoe UI', sans-serif";
      ctx.fillText("✦", cx, y);
    } else if (p.emote === "curious") {
      ctx.fillStyle = "#76d6ff";
      ctx.font = "800 14px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("?", cx, y);
    } else if (p.emote === "exclaim") {
      ctx.fillStyle = "#ffbe4d";
      ctx.font = "800 14px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("!", cx, y);
    } else if (p.emote === "zzz") {
      ctx.fillStyle = "#a8c7ff";
      ctx.font = "700 11px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("zZz", cx + 6, y);
    } else if (p.emote === "note") {
      ctx.fillStyle = "#5eead4";
      ctx.font = "700 15px 'Segoe UI', sans-serif";
      ctx.fillText("♪", cx, y);
    }
    ctx.restore();
  }

  function drawNameplate(p, cx, topY) {
    if (p.hoverAlpha <= 0.03) return;
    const tempLabel = TEMPERAMENTS[p.temperament]?.label || p.temperament;
    const text = `${p.name} · ${tempLabel}`;

    ctx.save();
    ctx.globalAlpha = p.hoverAlpha;
    ctx.font = "600 11.5px 'Plus Jakarta Sans', 'Segoe UI', sans-serif";
    const textW = ctx.measureText(text).width;
    const padX = 9;
    const dotSpace = 11;
    const pillW = textW + padX * 2 + dotSpace;
    const pillH = 23;
    const px = Math.max(8, Math.min(viewW - pillW - 8, cx - pillW / 2));
    const py = Math.max(68, topY - 30);

    // Frosted pill background
    ctx.fillStyle = "rgba(10, 17, 32, 0.9)";
    ctx.strokeStyle = "rgba(176, 218, 255, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    // Live mood dot
    const moodColor = p.mood >= 32
      ? "#ff6296"
      : (p.mood >= 10 ? "#48d994" : (p.mood > -15 ? "#5ecaff" : "#ff635b"));
    ctx.fillStyle = moodColor;
    ctx.beginPath();
    ctx.arc(px + padX + 3, py + pillH / 2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = "#eef6ff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, px + padX + dotSpace, py + pillH / 2 + 0.5);
    ctx.restore();
  }

  function drawFish(f) {
    const y = f.y - 8 + (f.landed ? Math.sin(f.bobPhase) * 1.4 : 0);
    ctx.save();
    ctx.translate(f.x, y);
    // Tail
    ctx.fillStyle = "#ff852b";
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-18, -5);
    ctx.lineTo(-18, 5);
    ctx.closePath();
    ctx.fill();
    // Body
    ctx.fillStyle = "#ff9f38";
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Belly highlight
    ctx.fillStyle = "#ffd38a";
    ctx.beginPath();
    ctx.ellipse(1, 2.2, 7.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    ctx.fillStyle = "#0e1526";
    ctx.beginPath();
    ctx.arc(6.5, -1.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTrampoline(t) {
    const dip = t.compress * 4;
    const y = t.y;
    ctx.save();
    // Legs
    ctx.strokeStyle = "#2b425c";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(t.x - 19, y - 10);
    ctx.lineTo(t.x - 22, y + 1);
    ctx.moveTo(t.x + 19, y - 10);
    ctx.lineTo(t.x + 22, y + 1);
    ctx.stroke();

    // Springy green pad
    ctx.fillStyle = "#3ad69c";
    ctx.strokeStyle = "#16684b";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(t.x - 24, y - 11);
    ctx.quadraticCurveTo(t.x, y - 11 + dip * 1.4, t.x + 24, y - 11);
    ctx.lineTo(t.x + 22, y - 5);
    ctx.quadraticCurveTo(t.x, y - 5 + dip, t.x - 22, y - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top sheen
    ctx.strokeStyle = "rgba(218, 255, 240, 0.72)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(t.x - 18, y - 9.5);
    ctx.quadraticCurveTo(t.x, y - 9.5 + dip, t.x + 18, y - 9.5);
    ctx.stroke();
    ctx.restore();
  }

  function renderColony() {
    ctx.clearRect(0, 0, viewW, viewH);

    // Draw trampolines & fishes
    for (let i = 0; i < trampolines.length; i++) {
      drawTrampoline(trampolines[i]);
    }
    for (let i = 0; i < fishes.length; i++) {
      drawFish(fishes[i]);
    }

    // Draw penguins
    if (spritesReady) {
      const spriteAlpha = Math.max(0.2, Math.min(1, simSettings.opacity / 100));
      ctx.imageSmoothingEnabled = simSettings.themeStyle !== "Classic";
      for (let i = 0; i < penguins.length; i++) {
        const p = penguins[i];
        let sheetKey = "walker";
        if (p.state === "floater") sheetKey = "floater";
        else if (p.state === "faller") sheetKey = "faller";
        else if (p.state === "thrown" || p.state === "grabbed") sheetKey = "tumbler";
        else if (p.state === "climber") sheetKey = p.role === "Santa" ? "santaClimber" : "climber";
        else sheetKey = p.role === "Santa" ? "santaWalker" : "walker";

        const sheet = sprites[sheetKey] || sprites.walker;
        if (!sheet) continue;

        const frameIdx = Math.floor(p.frame) % sheet.frames;
        const dirRow = sheet.dirs > 1 ? (p.dir === 1 ? 1 : 0) : 0;
        const size = p.size;
        const drawX = Math.round(p.x - size * 0.5);
        const drawY = Math.round(p.y - size + p.hopOffset + 3);

        ctx.save();
        ctx.globalAlpha = spriteAlpha;

        // Ground contact shadow when standing
        if (p.state === "walker" || p.state === "nap") {
          ctx.fillStyle = "rgba(3, 8, 20, 0.36)";
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 1, size * 0.28, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.drawImage(
          sheet.img,
          frameIdx * sheet.fw,
          dirRow * sheet.fh,
          sheet.fw,
          sheet.fh,
          drawX,
          drawY,
          size,
          size
        );

        if (p.state === "walker" || p.state === "nap" || p.state === "floater") {
          drawAccessory(p, drawX, drawY, size);
        }
        ctx.restore();

        drawEmote(p, p.x, drawY);
        drawNameplate(p, p.x, drawY);
      }
      ctx.imageSmoothingEnabled = true;
    }

    // Draw sparkle particles
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ===========================
  // Smart Click-Through Pointer Interaction
  // ===========================
  function isInteractiveTarget(target) {
    if (!target || typeof target.closest !== "function") return false;
    return Boolean(target.closest("a, button, input, textarea, select, label, summary, [role='button'], [role='tab'], .fluent-options"));
  }

  function hitTestPenguin(x, y) {
    for (let i = penguins.length - 1; i >= 0; i--) {
      const p = penguins[i];
      const cx = p.x;
      const cy = p.y - p.size * 0.45 + p.hopOffset;
      const r = p.size * 0.55;
      if (Math.hypot(x - cx, y - cy) <= r) {
        return p;
      }
    }
    return null;
  }

  window.addEventListener("pointermove", (e) => {
    const nx = e.clientX;
    const ny = e.clientY;
    if (pointer.active) {
      pointer.vx = (nx - pointer.lastX) * 60;
      pointer.vy = (ny - pointer.lastY) * 60;
    }
    pointer.lastX = nx;
    pointer.lastY = ny;
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;

    if (pointer.draggedPenguin) {
      document.body.style.cursor = "grabbing";
      return;
    }

    const overUi = isInteractiveTarget(e.target);
    const hit = (!simSettings.interactiveMouse || overUi) ? null : hitTestPenguin(nx, ny);
    pointer.hoveredPenguin = hit;

    if (hit) {
      document.body.style.cursor = "grab";
      const speed = Math.hypot(pointer.vx, pointer.vy);
      // Gentle cursor petting when moving softly across a penguin
      if (simSettings.enablePersonalities && speed > 25 && speed < 520 && hit.petCooldown <= 0) {
        pointer.petAccum += speed * 0.016;
        if (pointer.petAccum > 28) {
          pointer.petAccum = 0;
          hit.petCooldown = 1.6;
          if (hit.temperament === "Grumpy") {
            hit.mood = Math.max(-45, hit.mood - 12);
            hit.dir = nx >= hit.x ? 0 : 1;
            hit.hopVy = -110;
            showEmote(hit, "angry", 1.7);
            playChirp(260, 190, 0.09);
          } else {
            hit.mood = Math.min(50, hit.mood + 12);
            hit.hopVy = -95;
            showEmote(hit, hit.temperament === "Cuddly" ? "heart" : "sparkle", 1.6);
            spawnSparkles(hit.x, hit.y - hit.size * 0.65, hit.temperament === "Cuddly" ? "#ff689b" : "#ffd866", 5);
            playChirp(620, 920, 0.075);
          }
        }
      }
    } else {
      pointer.petAccum = 0;
      if (document.body.style.cursor === "grab" || document.body.style.cursor === "grabbing") {
        document.body.style.cursor = "";
      }
    }
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    if (!simSettings.interactiveMouse || e.button !== 0 || isInteractiveTarget(e.target)) return;
    const hit = hitTestPenguin(e.clientX, e.clientY);
    if (!hit) return;

    // On touch screens, give tapped penguins an instant playful hop without blocking vertical page scrolling!
    if (e.pointerType === "touch") {
      hit.hopVy = -165;
      hit.highlightTimer = 2.6;
      if (simSettings.enablePersonalities && hit.temperament === "Grumpy") {
        hit.mood = Math.max(-45, hit.mood - 8);
        showEmote(hit, "angry", 1.5);
        playChirp(250, 180, 0.09);
      } else {
        hit.mood = Math.min(50, hit.mood + 10);
        showEmote(hit, hit.temperament === "Cuddly" ? "heart" : "sparkle", 1.5);
        spawnSparkles(hit.x, hit.y - hit.size * 0.6, "#74d3ff", 5);
        playChirp(580, 880, 0.08);
      }
      return;
    }

    pointer.down = true;
    pointer.downX = e.clientX;
    pointer.downY = e.clientY;
    pointer.draggedPenguin = hit;
    hit.state = "grabbed";
    hit.surfaceId = null;
    hit.holdTime = 0;
    document.body.style.cursor = "grabbing";
    if (hit.temperament === "Grumpy") {
      showEmote(hit, "angry", 1.5);
    }
    e.preventDefault();
  });

  window.addEventListener("pointerup", (e) => {
    const p = pointer.draggedPenguin;
    pointer.down = false;
    pointer.draggedPenguin = null;
    document.body.style.cursor = "";
    if (!p) return;

    const dragDist = Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY);
    if (dragDist < 10) {
      // Treat as a cheerful click!
      p.state = "faller";
      p.vy = -170;
      p.vx = (p.dir === 1 ? 1 : -1) * p.baseSpeed;
      if (simSettings.enablePersonalities && p.temperament === "Grumpy") {
        p.mood = Math.max(-45, p.mood - 8);
        showEmote(p, "angry", 1.5);
        playChirp(250, 180, 0.09);
      } else {
        p.mood = Math.min(50, p.mood + 10);
        showEmote(p, p.temperament === "Cuddly" ? "heart" : "sparkle", 1.5);
        spawnSparkles(p.x, p.y - p.size * 0.6, "#74d3ff", 5);
        playChirp(580, 880, 0.08);
      }
    } else {
      // Throw with pointer velocity
      p.state = "thrown";
      p.vx = Math.max(-520, Math.min(520, pointer.vx * 0.55));
      p.vy = Math.max(-520, Math.min(180, pointer.vy * 0.55 - 80));
      const speed = Math.hypot(p.vx, p.vy);
      if (p.temperament === "ThrillSeeker" && speed > 220) {
        p.mood = Math.min(50, p.mood + 16);
        showEmote(p, "sparkle", 1.9);
        spawnSparkles(p.x, p.y - p.size * 0.5, "#ffd866", 7);
      } else if (p.temperament === "Grumpy") {
        p.mood = Math.max(-45, p.mood - 15);
        showEmote(p, "angry", 1.9);
      }
    }
  });

  window.addEventListener("pointerleave", () => {
    pointer.active = false;
    pointer.hoveredPenguin = null;
  });

  // ===========================
  // Main Loop
  // ===========================
  let lastTs = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (!document.hidden) {
      const nowSec = now / 1000;
      refreshSurfaces(false);

      // Mobile draws static scenery once per resize/toggle; desktop twinkles gently at ~8 FPS
      if (sceneryDirty || (!isCompactViewport && !simSettings.paused && now - lastSceneryDrawMs >= 125)) {
        renderScenery(nowSec);
        sceneryDirty = false;
        lastSceneryDrawMs = now;
      }

      if (!simSettings.paused) {
        renderSnow(dt, nowSec);
        stepFishes(dt);
        stepTrampolines(dt);
        stepPenguins(dt);
        stepParticles(dt);
        renderColony();
      }
    }

    requestAnimationFrame(tick);
  }

  // ===========================
  // Page Controls & Live Release Metadata
  // ===========================
  function wireUiControls() {
    // "Read the Story" button
    const readStoryBtn = document.getElementById("read-story-btn");
    const storySection = document.getElementById("story");
    if (readStoryBtn && storySection) {
      readStoryBtn.addEventListener("click", () => {
        storySection.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "start" });
        const firstChapter = storySection.querySelector(".story-card");
        if (firstChapter) {
          firstChapter.classList.add("is-highlighted");
          window.setTimeout(() => firstChapter.classList.remove("is-highlighted"), 2000);
        }
      });
    }

    // SmartScreen info shortcut
    const smartScreenBtn = document.getElementById("smartscreen-info-btn");
    const smartScreenDetails = document.getElementById("smartscreen-details");
    if (smartScreenBtn && smartScreenDetails) {
      smartScreenBtn.addEventListener("click", () => {
        smartScreenDetails.open = true;
        smartScreenDetails.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "center" });
      });
    }

    // Showcase preview tabs (Desktop Overlay screenshot vs Live Interactive Fluent Options UI)
    const tabBtns = document.querySelectorAll(".win-tab");
    const desktopImg = document.getElementById("showcase-img-desktop");
    const optionsPanel = document.getElementById("fluent-options-panel");
    const showcaseBody = document.querySelector(".showcase-window__body");
    const showcaseFooter = document.getElementById("showcase-footer-hint");
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-preview");
        const isOptions = mode === "options";
        tabBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        if (desktopImg) desktopImg.classList.toggle("is-visible", !isOptions);
        if (optionsPanel) optionsPanel.classList.toggle("is-visible", isOptions);
        if (showcaseBody) showcaseBody.classList.toggle("is-options-mode", isOptions);
        if (showcaseFooter) {
          showcaseFooter.textContent = isOptions
            ? "Live Interactive Demo — tweak any slider, preset, or Colony Roster entry to control the penguins roaming this page!"
            : "Look up — penguins on this page land right on this window bar. Try petting, clicking, or dragging one!";
        }
        if (isOptions) notifyChange();
      });
    });

    // Interactive Temperament chips
    const blurbEl = document.getElementById("temperament-blurb");
    const tempChips = document.querySelectorAll(".temp-chip");
    tempChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const key = chip.getAttribute("data-temp");
        const meta = key ? TEMPERAMENTS[key] : null;
        if (!meta) return;

        tempChips.forEach((c) => c.classList.toggle("is-selected", c === chip));
        if (blurbEl) {
          blurbEl.innerHTML = `<strong>${meta.label}</strong> — ${meta.blurb}`;
        }
        summonTemperamentPenguin(key, chip.closest(".glass-card"));
      });
    });

    // Playground Dock controls
    const dropFishBtn = document.getElementById("btn-drop-fish");
    if (dropFishBtn) {
      dropFishBtn.addEventListener("click", () => {
        dropFish(140 + Math.random() * Math.max(120, viewW - 280), Math.max(90, viewH * 0.25));
      });
    }

    const addPenguinBtn = document.getElementById("btn-add-penguin");
    if (addPenguinBtn) {
      addPenguinBtn.addEventListener("click", () => {
        if (penguins.length >= MAX_PENGUINS) {
          penguins.shift();
        }
        const p = createPenguin({
          x: 80 + Math.random() * Math.max(100, viewW - 160),
          y: 66,
          initialState: "floater",
          highlightName: true
        });
        penguins.push(p);
        simSettings.penguinCount = penguins.length;
        updateCounter();
        notifyChange();
      });
    }

    const toggleSnowBtn = document.getElementById("btn-toggle-snow");
    const snowLabel = document.getElementById("snow-btn-label");
    function syncDockSnowButton() {
      if (!toggleSnowBtn) return;
      toggleSnowBtn.classList.toggle("is-active", snowEnabled);
      toggleSnowBtn.setAttribute("aria-pressed", snowEnabled ? "true" : "false");
      if (snowLabel) {
        snowLabel.textContent = snowEnabled ? "Snow" : "Snow Off";
      }
    }
    if (toggleSnowBtn) {
      toggleSnowBtn.addEventListener("click", () => {
        applySettings({ enableSnow: !simSettings.enableSnow });
      });
    }
    listeners.add(syncDockSnowButton);
  }

  function applySettings(patch, opts = {}) {
    if (!patch) return;
    const prev = cloneSettings(simSettings);
    if (patch.enabledCrew) {
      simSettings.enabledCrew = { ...simSettings.enabledCrew, ...patch.enabledCrew };
    }
    Object.keys(patch).forEach((k) => {
      if (k !== "enabledCrew" && k in simSettings) {
        simSettings[k] = patch[k];
      }
    });

    snowEnabled = Boolean(simSettings.enableSnow);
    if (!snowEnabled) {
      snowCtx.clearRect(0, 0, viewW, viewH);
    }

    if (simSettings.penguinCount !== penguins.length) {
      syncPenguinCount(simSettings.penguinCount);
    }

    const rolesChanged =
      prev.santaPercent !== simSettings.santaPercent ||
      prev.crewPercent !== simSettings.crewPercent ||
      JSON.stringify(prev.enabledCrew) !== JSON.stringify(simSettings.enabledCrew);

    if (rolesChanged || opts.rebalanceRoles) {
      rebalanceColonyRoles();
    }

    if (prev.spriteScale !== simSettings.spriteScale) {
      for (let i = 0; i < penguins.length; i++) {
        penguins[i].size = computePenguinSize(penguins[i].role);
      }
    }

    if (prev.enableScenery !== simSettings.enableScenery) {
      sceneryDirty = true;
    }

    if (prev.walkOnCards !== simSettings.walkOnCards) {
      surfacesDirty = true;
    }

    if (!simSettings.walkOnCards) {
      for (let i = 0; i < penguins.length; i++) {
        if (penguins[i].surfaceId !== -1 && penguins[i].surfaceId !== null) {
          penguins[i].surfaceId = null;
          penguins[i].state = "floater";
        }
      }
    }

    notifyChange();
  }

  // Expose live simulation bridge for the interactive Fluent Options UI
  window.WinPenguinsSim = {
    MAX_PENGUINS,
    TEMPERAMENTS,
    getDefaults: () => cloneSettings(DEFAULT_SETTINGS),
    getSettings: () => cloneSettings(simSettings),
    applySettings,
    resetDefaults: () => {
      for (let i = 0; i < penguins.length; i++) penguins[i].rolePinned = false;
      applySettings(cloneSettings(DEFAULT_SETTINGS), { rebalanceRoles: true });
    },
    dropFish: () => dropFish(),
    dropTrampoline: () => dropTrampoline(),
    clearToys,
    scatterAll,
    getSprites: () => sprites,
    getPenguins: () =>
      penguins.map((p) => ({
        id: p.id,
        name: p.name,
        defaultName: p.defaultName,
        hasCustomName: p.hasCustomName,
        role: p.role,
        temperament: p.temperament,
        temperamentLabel: TEMPERAMENTS[p.temperament]?.label || p.temperament,
        mood: p.mood,
        moodLabel: describeMood(p.mood)
      })),
    focusPenguin: (id) => {
      const p = penguins.find((x) => x.id === id);
      if (!p) return;
      p.highlightTimer = 3.2;
      p.hopVy = -110;
      showEmote(p, p.temperament === "Grumpy" ? "angry" : "sparkle", 1.3);
    },
    renamePenguin: (id, rawName) => {
      const p = penguins.find((x) => x.id === id);
      if (!p) return;
      const clean = String(rawName || "").replace(/\s+/g, " ").trim().slice(0, 28);
      if (!clean) {
        p.name = p.defaultName;
        p.hasCustomName = false;
      } else {
        p.name = clean;
        p.hasCustomName = clean !== p.defaultName;
      }
      p.highlightTimer = 3.4;
      showEmote(p, "sparkle", 1.4);
      notifyChange();
    },
    setPenguinRole: (id, role) => {
      const p = penguins.find((x) => x.id === id);
      if (!p) return;
      p.role = role;
      p.rolePinned = true;
      p.scale = role === "Baby" ? 0.78 : 1.0;
      p.size = computePenguinSize(role);
      p.highlightTimer = 2.6;
      p.hopVy = -110;
      showEmote(p, "sparkle", 1.3);
      notifyChange();
    },
    setPenguinTemperament: (id, temperament) => {
      const p = penguins.find((x) => x.id === id);
      if (!p || !TEMPERAMENTS[temperament]) return;
      p.temperament = temperament;
      p.mood = temperament === "Grumpy" ? -16 : (temperament === "Cuddly" ? 30 : 14);
      p.highlightTimer = 2.8;
      showEmote(p, temperament === "Grumpy" ? "angry" : (temperament === "Cuddly" ? "heart" : "sparkle"), 1.5);
      notifyChange();
    },
    randomizePenguin: (id) => {
      const p = penguins.find((x) => x.id === id);
      if (!p) return;
      const newTemp = TEMP_KEYS[Math.floor(Math.random() * TEMP_KEYS.length)];
      const newRole = ROLES[Math.floor(Math.random() * ROLES.length)];
      p.temperament = newTemp;
      p.role = newRole;
      p.rolePinned = true;
      p.scale = newRole === "Baby" ? 0.78 : 1.0;
      p.size = computePenguinSize(newRole);
      p.mood = newTemp === "Grumpy" ? -14 : (newTemp === "Cuddly" ? 28 : 14);
      p.highlightTimer = 2.8;
      p.hopVy = -130;
      showEmote(p, "sparkle", 1.5);
      notifyChange();
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  // Optional non-blocking GitHub Release version sync (falls back cleanly to v2.3.0)
  function syncLatestReleaseTag() {
    if (window.location.protocol === "file:") return;
    fetch("https://api.github.com/repos/FIMARx/winpenguins/releases/latest", {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data.tag_name !== "string") return;
        const tag = data.tag_name.trim();
        if (!/^v\d+\.\d+\.\d+/.test(tag)) return;

        const navPill = document.getElementById("nav-version-pill");
        const heroMeta = document.getElementById("hero-download-meta");
        const footerMeta = document.getElementById("footer-download-meta");
        if (navPill) navPill.textContent = tag;
        if (heroMeta) heroMeta.textContent = `${tag} · Standalone win-x64 .exe`;
        if (footerMeta) footerMeta.textContent = `${tag} · Windows 10 & 11 (x64)`;
      })
      .catch(() => {
        // Offline or rate-limited — static fallback stays intact.
      });
  }

  wireUiControls();
  syncLatestReleaseTag();
  loadAllSprites().then(() => {
    spawnInitialColony();
    requestAnimationFrame(tick);
  });
})();
