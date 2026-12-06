(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IS_INITIAL_MOBILE = window.innerWidth <= 768;
  const MAX_PENGUINS = 32;
  const INITIAL_PENGUINS = REDUCED_MOTION ? 5 : (IS_INITIAL_MOBILE ? 5 : 11);
  const DEFAULT_VERSION = "v2.3.1";
  const DEFAULT_SHA256 = "3160a051820c45f5467ed371d9a75deebfea619cceb0766b8aa7d8f42c10cc32";

  // Exact 100-character roster from WinPenguins PenguinCharacterCatalog
  const NAMES = [
    "Pingu", "Mochi", "Waddles", "Biscuit", "Noodle", "Captain Frost", "Pebbles", "Pip", "Chilly", "Dumpling",
    "Sprout", "Ziggy", "Snowball", "Barnaby", "Marshmallow", "Pickles", "Tux", "Waffle", "Flipper", "Olive",
    "Miso", "Nimbus", "Clover", "Yoshi", "Maple", "Gizmo", "Puffin", "Kiwi", "Comet", "Bruno",
    "Pepper", "Lumi", "Bramble", "Crumb", "Fizz", "Otto", "Echo", "Sundae", "Cosmo", "Suki",
    "Frosty", "Puddles", "Beans", "Luna", "Tofu", "Jasper", "Popcorn", "Flurry", "Fig", "Boomer",
    "Nori", "Cinder", "Snickers", "Pippin", "Blizzard", "Cocoa", "Rocco", "Sprinkles", "Tater", "Mitten",
    "Skittles", "Glacier", "Peanut", "Mango", "Koda", "Socks", "Twix", "Icicle", "Bongo", "Hazel",
    "Chips", "Yeti", "Berry", "Rolo", "Juno", "Pretzel", "Drift", "Sunny", "Boba", "Bandit",
    "Gnocchi", "Scout", "Sparky", "Chai", "Pogo", "Fudge", "Zephyr", "Nugget", "Dash", "Velvet",
    "Smudge", "Zigzag", "Crumpet", "Tinsel", "Munchkin", "Storm", "Pipsqueak", "Kipper", "Tundra", "Pluto"
  ];

  const QUIRKS = {
    Foodie: "Can smell a Fish Snack from across the screen and sprints for every treat.",
    Climber: "Loves scaling window edges to reach the highest titlebar on screen.",
    Slider: "Takes every excuse to zip swiftly along frosty window ledges.",
    Social: "Gravitates toward neighboring penguins to waddle in friendly groups.",
    Loner: "Prefers peaceful solo patrols along the quiet corners of your monitor.",
    Groovy: "First on the floor whenever music plays — always ready for a beat hop.",
    Acrobat: "Lives for trampoline launches and dramatic mid-air tumbling flips.",
    Napper: "Finds the coziest ledge and settles down for serene Zzz power naps.",
    Explorer: "Restlessly roams every monitor edge and dives headfirst into Twin Portals.",
    Daydreamer: "Pauses mid-stride to watch drifting snowflakes and glowing auroras."
  };
  const QUIRK_KEYS = Object.keys(QUIRKS);

  const SKY_THEMES = [
    { key: "night", label: "Polar Night", short: "Night", icon: "🌙" },
    { key: "dawn", label: "Arctic Dawn", short: "Dawn", icon: "🌅" },
    { key: "day", label: "Winter Day", short: "Day", icon: "☀️" }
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
    walker: { src: "./assets/sprites/walker.png", frames: 8, dirs: 2, fw: 64, fh: 76 },
    climber: { src: "./assets/sprites/climber.png", frames: 8, dirs: 2, fw: 64, fh: 64 },
    faller: { src: "./assets/sprites/faller.png", frames: 8, dirs: 1, fw: 64, fh: 64 },
    floater: { src: "./assets/sprites/floater.png", frames: 8, dirs: 1, fw: 64, fh: 64 },
    tumbler: { src: "./assets/sprites/tumbler.png", frames: 8, dirs: 1, fw: 64, fh: 64 },
    santaWalker: { src: "./assets/sprites/santa-walker.png", frames: 8, dirs: 2, fw: 64, fh: 76 },
    santaClimber: { src: "./assets/sprites/santa-climber.png", frames: 8, dirs: 2, fw: 64, fh: 64 },
    sleepyWalker: { src: "./assets/sprites/sleepy-walker.png", frames: 8, dirs: 2, fw: 64, fh: 76 },
    sleepyClimber: { src: "./assets/sprites/sleepy-climber.png", frames: 8, dirs: 2, fw: 64, fh: 64 },
    kingWalker: { src: "./assets/sprites/king-walker.png", frames: 8, dirs: 2, fw: 64, fh: 76 },
    chefWalker: { src: "./assets/sprites/chef-walker.png", frames: 8, dirs: 2, fw: 64, fh: 76 },
    djWalker: { src: "./assets/sprites/dj-walker.png", frames: 8, dirs: 2, fw: 64, fh: 76 },
    babyWalker: { src: "./assets/sprites/baby-walker.png", frames: 8, dirs: 2, fw: 64, fh: 76 }
  };

  const sprites = {};
  const classicSprites = {};
  let spritesReady = false;
  let classicSpritesReady = false;

  function getActiveSprites() {
    return (simSettings.themeStyle === "Classic" && classicSpritesReady) ? classicSprites : sprites;
  }

  function loadAllSprites() {
    const entries = Object.entries(SPRITE_META);
    let loadedHd = 0;
    let loadedClassic = 0;

    // Load authentic 32px Classic sprite sheets in parallel without delaying initial paint
    entries.forEach(([key, meta]) => {
      const cImg = new Image();
      cImg.decoding = "async";
      cImg.onload = () => {
        classicSprites[key] = {
          img: cImg,
          frames: meta.frames,
          dirs: meta.dirs,
          fw: Math.round(meta.fw / 2),
          fh: Math.round(meta.fh / 2)
        };
        loadedClassic++;
        if (loadedClassic === entries.length) {
          classicSpritesReady = true;
        }
      };
      cImg.onerror = () => {
        loadedClassic++;
      };
      cImg.src = meta.src.replace("/sprites/", "/sprites-classic/");
    });

    return new Promise((resolve) => {
      entries.forEach(([key, meta]) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          sprites[key] = { img, frames: meta.frames, dirs: meta.dirs, fw: meta.fw, fh: meta.fh };
          loadedHd++;
          if (loadedHd === entries.length) {
            spritesReady = true;
            resolve();
          }
        };
        img.onerror = () => {
          loadedHd++;
          if (loadedHd === entries.length) {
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
  let surfacesLayoutDirty = true;
  let lastSyncedScrollY = window.scrollY || 0;
  let topbarSafeY = isCompactViewport ? 62 : 74;

  function resizeCanvases() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    isCompactViewport = viewW <= 768;
    const topbarEl = document.querySelector(".topbar");
    topbarSafeY = topbarEl ? Math.ceil(topbarEl.getBoundingClientRect().height) + 10 : (isCompactViewport ? 62 : 74);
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
    surfacesLayoutDirty = true;
  }

  resizeCanvases();
  window.addEventListener("resize", resizeCanvases, { passive: true });
  window.addEventListener("load", () => { surfacesLayoutDirty = true; }, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { surfacesLayoutDirty = true; });
  }
  document.addEventListener("toggle", () => { surfacesLayoutDirty = true; }, true);
  const mainEl = document.querySelector("main");
  if (mainEl && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => { surfacesLayoutDirty = true; }).observe(mainEl);
  }

  // ===========================
  // Snow Engine (Multi-Depth Bokeh + Rotating 6-Point Crystalline Snowflakes)
  // ===========================
  let snowEnabled = true;
  const flakes = [];
  const FLAKE_COUNT = REDUCED_MOTION ? 32 : (IS_INITIAL_MOBILE ? 36 : 108);

  // Pre-render silky bokeh snowball & delicate 6-arm crystalline snowflake stamps once for zero-overhead 240Hz rendering
  function buildSnowSoftStamp() {
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 24;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(12, 12, 0.8, 12, 12, 11.5);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.38, "rgba(232, 246, 255, 0.88)");
    grad.addColorStop(0.74, "rgba(182, 224, 255, 0.30)");
    grad.addColorStop(1, "rgba(182, 224, 255, 0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(12, 12, 11.5, 0, Math.PI * 2);
    g.fill();
    return c;
  }

  function buildSnowCrystalStamp() {
    const c = document.createElement("canvas");
    c.width = 28;
    c.height = 28;
    const g = c.getContext("2d");
    g.translate(14, 14);
    // Soft crystalline bloom
    const glow = g.createRadialGradient(0, 0, 1, 0, 0, 13);
    glow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    glow.addColorStop(0.45, "rgba(202, 238, 255, 0.34)");
    glow.addColorStop(1, "rgba(202, 238, 255, 0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, 0, 13, 0, Math.PI * 2);
    g.fill();

    // Crisp 6-arm symmetrical ice dendrite
    g.strokeStyle = "rgba(246, 252, 255, 0.95)";
    g.lineWidth = 1.15;
    g.lineCap = "round";
    for (let arm = 0; arm < 6; arm++) {
      g.save();
      g.rotate((Math.PI / 3) * arm);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -10.5);
      // Inner chevron barbs
      g.moveTo(0, -5.2);
      g.lineTo(-2.6, -7.4);
      g.moveTo(0, -5.2);
      g.lineTo(2.6, -7.4);
      // Outer tiny barbs
      g.moveTo(0, -8.0);
      g.lineTo(-1.8, -9.6);
      g.moveTo(0, -8.0);
      g.lineTo(1.8, -9.6);
      g.stroke();
      g.restore();
    }
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(0, 0, 1.5, 0, Math.PI * 2);
    g.fill();
    return c;
  }

  const snowSoftStamp = buildSnowSoftStamp();
  const snowCrystalStamp = buildSnowCrystalStamp();

  function createFlake(randomY) {
    const roll = Math.random();
    let kind = "bokeh";
    let depth = 0.55;
    if (roll < 0.44) {
      kind = "dust";
      depth = 0.16 + Math.random() * 0.32;
    } else if (!IS_INITIAL_MOBILE && roll > 0.83) {
      kind = "crystal";
      depth = 0.78 + Math.random() * 0.30;
    } else {
      kind = "bokeh";
      depth = 0.44 + Math.random() * 0.42;
    }
    return {
      kind,
      depth,
      x: Math.random() * viewW,
      y: randomY ? Math.random() * viewH : -14 - Math.random() * 44,
      r: kind === "crystal"
        ? (5.2 + Math.random() * 4.4)
        : (kind === "bokeh" ? (2.4 + depth * 2.8) : (0.9 + depth * 1.4)),
      vy: (14 + depth * 36) * (REDUCED_MOTION ? 0.42 : 1),
      vx: -7 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      freq: 0.45 + Math.random() * 1.15,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.85),
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleFreq: 1.8 + Math.random() * 3.4,
      alpha: kind === "crystal"
        ? (0.52 + Math.random() * 0.34)
        : (kind === "bokeh" ? (0.32 + depth * 0.46) : (0.22 + depth * 0.38))
    };
  }

  for (let i = 0; i < FLAKE_COUNT; i++) {
    flakes.push(createFlake(true));
  }

  // ===========================
  // DOM Surface Tracking (Document-Space Cache + Zero-Lag Scroll Sync)
  // ===========================
  const surfaceElements = Array.from(document.querySelectorAll("[data-penguin-surface='true']"));
  let surfaceDocs = [];
  let cachedSurfaces = [];

  function measureSurfaceDocs() {
    const sy = window.scrollY || 0;
    const docs = [];
    for (let i = 0; i < surfaceElements.length; i++) {
      const el = surfaceElements[i];
      const rect = el.getBoundingClientRect();
      docs.push({
        id: i,
        docTop: rect.top + sy,
        docBottom: rect.bottom + sy,
        left: rect.left + 12,
        right: rect.right - 12,
        rawLeft: rect.left,
        rawRight: rect.right,
        width: rect.width,
        top: rect.top,
        bottom: rect.bottom,
        isShowcase: el.classList.contains("showcase-window")
      });
    }
    surfaceDocs = docs;
    surfacesLayoutDirty = false;
  }

  function syncAnchoredEntitiesToScroll(deltaScrollY, topSafe, bottomSafe, floorY) {
    if (typeof penguins === "undefined") return;
    for (let i = 0; i < penguins.length; i++) {
      const p = penguins[i];
      if (p.surfaceId === null || p.surfaceId === -1) continue;

      if (p.state === "walker" || p.state === "nap") {
        const surf = simSettings.walkOnCards ? findSurfaceById(p.surfaceId) : null;
        if (surf) {
          p.y = surf.top;
          p.x = Math.max(surf.left, Math.min(surf.right, p.x));
        } else {
          const rawDoc = surfaceDocs[p.surfaceId];
          const liveTop = rawDoc ? rawDoc.top : topSafe;
          if (liveTop > bottomSafe) {
            p.surfaceId = -1;
            p.y = floorY;
            p.state = "walker";
          } else {
            p.surfaceId = null;
            p.state = "floater";
            p.y = Math.max(topSafe + 4, Math.min(floorY - 24, liveTop));
            p.vy = 56;
            p.stateTimer = 0;
          }
        }
      } else if (p.state === "climber") {
        if (deltaScrollY !== 0) {
          p.y -= deltaScrollY;
        }
        const rawDoc = surfaceDocs[p.surfaceId];
        if (!simSettings.walkOnCards || !rawDoc || p.y < topSafe || p.y > floorY) {
          p.surfaceId = null;
          p.state = "floater";
          p.y = Math.max(topSafe + 4, Math.min(floorY - 24, p.y));
          p.vy = 56;
          p.stateTimer = 0;
        } else {
          p.x = p.climbWallSide === 0 ? rawDoc.rawLeft - p.size * 0.25 : rawDoc.rawRight + p.size * 0.25;
        }
      }
    }

    for (let i = 0; i < fishes.length; i++) {
      const f = fishes[i];
      if (!f.landed || f.surfaceId === null || f.surfaceId === -1) continue;
      const surf = simSettings.walkOnCards ? findSurfaceById(f.surfaceId) : null;
      if (surf && f.x >= surf.left && f.x <= surf.right) {
        f.y = surf.top;
      } else {
        f.landed = false;
        f.surfaceId = null;
      }
    }

    for (let i = 0; i < trampolines.length; i++) {
      const t = trampolines[i];
      if (!t.landed || t.surfaceId === null || t.surfaceId === -1) continue;
      const surf = simSettings.walkOnCards ? findSurfaceById(t.surfaceId) : null;
      if (surf && t.x >= surf.left + 20 && t.x <= surf.right - 20) {
        t.y = surf.top;
      } else {
        t.landed = false;
        t.surfaceId = null;
      }
    }

    if (portalPair) {
      [portalPair.a, portalPair.b].forEach((pt) => {
        if (pt.surfaceId === null || pt.surfaceId === -1) return;
        const surf = simSettings.walkOnCards ? findSurfaceById(pt.surfaceId) : null;
        if (surf && pt.x >= surf.left && pt.x <= surf.right) {
          pt.y = surf.top;
        } else {
          pt.surfaceId = -1;
          pt.y = floorY;
        }
      });
    }
  }

  function refreshSurfaces(forceLayout = false) {
    const didMeasure = forceLayout || surfacesLayoutDirty || surfaceDocs.length === 0;
    if (didMeasure) {
      measureSurfaceDocs();
    }
    const sy = window.scrollY || 0;
    const deltaScrollY = sy - lastSyncedScrollY;
    lastSyncedScrollY = sy;

    const floorY = getFloorY();
    const topSafe = topbarSafeY;
    const bottomSafe = floorY - 34;

    const list = [];
    for (let i = 0; i < surfaceDocs.length; i++) {
      const d = surfaceDocs[i];
      d.top = d.docTop - sy;
      d.bottom = d.docBottom - sy;
      if (d.width < 120) continue;
      if (d.top < topSafe || d.top > bottomSafe) continue;
      list.push(d);
    }
    cachedSurfaces = list;

    if (deltaScrollY !== 0 || didMeasure) {
      syncAnchoredEntitiesToScroll(deltaScrollY, topSafe, bottomSafe, floorY);
    }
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
    skyTheme: "night",
    paused: false
  };

  function cloneSettings(src) {
    return { ...src, enabledCrew: { ...src.enabledCrew } };
  }

  const PREFS_STORAGE_KEY = "winpenguins_site_prefs_v1";

  function loadSavedPrefs() {
    try {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      const out = {};
      if (parsed.skyTheme === "night" || parsed.skyTheme === "dawn" || parsed.skyTheme === "day") {
        out.skyTheme = parsed.skyTheme;
      }
      if (typeof parsed.enableSnow === "boolean") {
        out.enableSnow = parsed.enableSnow;
      }
      if (parsed.themeStyle === "SmoothHD" || parsed.themeStyle === "Classic") {
        out.themeStyle = parsed.themeStyle;
      }
      return out;
    } catch {
      return null;
    }
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({
        skyTheme: simSettings.skyTheme,
        enableSnow: simSettings.enableSnow,
        themeStyle: simSettings.themeStyle
      }));
    } catch {
      // Storage unavailable (private mode / quota)
    }
  }

  function clearSavedPrefs() {
    try {
      window.localStorage.removeItem(PREFS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  let simSettings = cloneSettings(DEFAULT_SETTINGS);
  const savedPrefs = loadSavedPrefs();
  if (savedPrefs) {
    Object.assign(simSettings, savedPrefs);
  }
  snowEnabled = Boolean(simSettings.enableSnow);
  document.documentElement.dataset.sky = simSettings.skyTheme;
  const listeners = new Set();
  let openContextMenuForPenguin = null;

  let simToastTimer = null;
  function showSimToast(message) {
    const toast = document.getElementById("sim-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (simToastTimer) window.clearTimeout(simToastTimer);
    simToastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 1700);
  }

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
  const royalRings = [];
  let portalPair = null;

  // Interactive secrets, ambient shooting stars & village prop states
  let partyMode = false;
  let lanternBoosted = false;
  let iglooPulse = 0;
  let snowmanBounce = 0;
  let campfireBoost = 0;
  let fishHoleRipple = 0;
  let sceneryHotspots = [];
  const shootingStars = [];
  const starEmbers = [];
  const starFlares = [];
  let nextShootingStarIn = 3.5 + Math.random() * 3.0;
  let skyWishToastShown = false;

  const METEOR_PALETTES = [
    { name: "ice",    core: "#ffffff", mid: "#9ce8ff", tail: "rgba(74, 174, 255, 0.9)",  glow: "rgba(128, 224, 255, 0.72)", spark: "#c8f2ff" },
    { name: "gold",   core: "#fffdf4", mid: "#ffd878", tail: "rgba(255, 162, 68, 0.9)",  glow: "rgba(255, 206, 112, 0.74)", spark: "#ffe7a3" },
    { name: "aurora", core: "#f4fffc", mid: "#78f7d2", tail: "rgba(44, 214, 184, 0.88)", glow: "rgba(96, 245, 206, 0.72)",  spark: "#b8ffea" },
    { name: "violet", core: "#fff7fd", mid: "#deb8ff", tail: "rgba(255, 132, 186, 0.88)", glow: "rgba(214, 164, 255, 0.72)", spark: "#f0d4ff" }
  ];

  function pickMeteorPalette(forceBolide = false) {
    const r = Math.random();
    if (partyMode) {
      if (r < 0.34) return METEOR_PALETTES[2]; // aurora
      if (r < 0.64) return METEOR_PALETTES[3]; // violet
      if (r < 0.84) return METEOR_PALETTES[1]; // gold
      return METEOR_PALETTES[0];               // ice
    }
    if (simSettings.skyTheme === "dawn") {
      if (r < 0.44) return METEOR_PALETTES[1]; // warm gold
      if (r < 0.76) return METEOR_PALETTES[3]; // twilight violet/rose
      return METEOR_PALETTES[0];
    }
    if (forceBolide && r < 0.52) return METEOR_PALETTES[1];
    if (r < 0.48) return METEOR_PALETTES[0]; // Arctic ice-blue
    if (r < 0.74) return METEOR_PALETTES[1]; // warm gold
    if (r < 0.90) return METEOR_PALETTES[2]; // aurora emerald
    return METEOR_PALETTES[3];               // faint rose-violet
  }

  function spawnStarEmber(x, y, vx, vy, color, size, life) {
    if (starEmbers.length >= 110) starEmbers.shift();
    starEmbers.push({
      x,
      y,
      vx,
      vy,
      color,
      size,
      life,
      maxLife: life,
      phase: Math.random() * Math.PI * 2,
      freq: 10 + Math.random() * 14
    });
  }

  function spawnShootingStar(force = false, opts = {}) {
    if (!force && (isCompactViewport || REDUCED_MOTION || simSettings.skyTheme === "day")) return;
    if (shootingStars.length >= 10) shootingStars.shift();
    const isBolide = typeof opts.bolide === "boolean" ? opts.bolide : (Math.random() < (partyMode ? 0.32 : 0.22));
    const fromLeft = typeof opts.fromLeft === "boolean" ? opts.fromLeft : (Math.random() < 0.74);
    const startX = typeof opts.x === "number"
      ? opts.x
      : (fromLeft ? viewW * (0.04 + Math.random() * 0.48) : viewW * (0.48 + Math.random() * 0.46));
    const startY = typeof opts.y === "number"
      ? opts.y
      : (24 + Math.random() * Math.max(90, viewH * 0.30));
    const speed = (isBolide ? 640 : 540) + Math.random() * 260;
    const baseAngle = typeof opts.angle === "number"
      ? opts.angle
      : (fromLeft ? (0.30 + Math.random() * 0.24) : (Math.PI - 0.30 - Math.random() * 0.24));
    const maxLife = (isBolide ? 1.05 : 0.80) + Math.random() * 0.45;
    const palette = opts.palette || pickMeteorPalette(isBolide);
    shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(baseAngle) * speed,
      vy: Math.sin(baseAngle) * speed,
      gravity: (isBolide ? 92 : 68) + Math.random() * 35,
      trailDuration: isBolide ? 0.50 : 0.38,
      trail: [{ x: startX, y: startY, age: 0 }],
      width: isBolide ? 3.5 : (2.1 + Math.random() * 0.7),
      life: maxLife,
      maxLife,
      bolide: isBolide,
      popped: false,
      emberAcc: 0,
      shimmerPhase: Math.random() * Math.PI * 2,
      palette
    });
  }

  function triggerStarShower() {
    if (simSettings.skyTheme === "day") {
      applySettings({ skyTheme: "night" });
    }
    // Choreographed Perseid-style radiant shower: harmonious parallel angles + 2 brilliant Arctic bolides
    const fromLeft = Math.random() < 0.75;
    const radiantAngle = fromLeft ? (0.36 + Math.random() * 0.14) : (Math.PI - 0.36 - Math.random() * 0.14);
    const count = 8;
    for (let i = 0; i < count; i++) {
      const isHero = (i === 2 || i === 6);
      const jitterAngle = radiantAngle + (Math.random() - 0.5) * 0.08;
      window.setTimeout(() => {
        spawnShootingStar(true, {
          fromLeft,
          angle: jitterAngle,
          bolide: isHero
        });
      }, i * 165 + Math.random() * 75);
    }
    playChirp(740, 1320, 0.14);
    showSimToast("🌠 Arctic Meteor Shower!");
  }

  function triggerNootNoot() {
    for (let i = 0; i < penguins.length; i++) {
      const p = penguins[i];
      if (p.state === "walker" || p.state === "nap") {
        p.state = "walker";
        p.hopVy = -205 - Math.random() * 55;
      }
      p.highlightTimer = 2.4;
      showEmote(p, i % 2 === 0 ? "note" : "heart", 2.0);
      spawnSparkles(p.x, p.y - p.size * 0.65, i % 2 === 0 ? "#ffd866" : "#5ecaff", 5);
    }
    playChirp(420, 690, 0.11);
    window.setTimeout(() => playChirp(460, 760, 0.13), 130);
    showSimToast("🎺 NOOT NOOT!!");
  }

  function togglePartyMode(forceOn) {
    const next = typeof forceOn === "boolean" ? forceOn : !partyMode;
    partyMode = next;
    if (partyMode) {
      document.documentElement.dataset.party = "true";
      applySettings({ danceToMusic: true, enableSnow: true });
      const celebrationRoles = ["DJ", "King", "Santa"];
      for (let i = 0; i < celebrationRoles.length; i++) {
        if (penguins.length < MAX_PENGUINS) {
          spawnNamedPenguin({
            role: celebrationRoles[i],
            temperament: "ThrillSeeker",
            x: viewW * (0.28 + i * 0.22),
            y: 66
          });
        }
      }
      for (let i = 0; i < 3; i++) {
        window.setTimeout(() => spawnShootingStar(true), i * 240);
      }
      playChirp(520, 1040, 0.14);
      showSimToast("🌌 Northern Lights Party Mode ON! (Press G to toggle)");
    } else {
      delete document.documentElement.dataset.party;
      applySettings({ danceToMusic: false });
      showSimToast("🌙 Northern Lights Party Mode OFF");
    }
    sceneryDirty = true;
  }

  // Desktop-only soft snow drift on top edge of the Live Preview showcase card
  const SNOW_CAP_BINS = 44;
  const snowCapHeights = new Float32Array(SNOW_CAP_BINS);
  for (let i = 0; i < SNOW_CAP_BINS; i++) {
    const edge = Math.min(i / 4, (SNOW_CAP_BINS - 1 - i) / 4, 1);
    snowCapHeights[i] = (!IS_INITIAL_MOBILE && !REDUCED_MOTION) ? (1.6 + Math.sin(i * 0.55) * 0.7) * edge : 0;
  }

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

  function computePenguinSize(role, isLegendary = false) {
    const roleScale = isLegendary ? 1.2 : (role === "Baby" ? 0.78 : 1.0);
    return Math.round(46 * roleScale * simSettings.spriteScale);
  }

  function findLegendaryKing() {
    return penguins.find((x) => x.isLegendary) || null;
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
        p.size = computePenguinSize(p.role, p.isLegendary);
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
      let removeIdx = penguins.length - 1;
      while (removeIdx > 0 && penguins[removeIdx].isLegendary) {
        removeIdx--;
      }
      const [removed] = penguins.splice(removeIdx, 1);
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
    const quirk = opts.quirk && QUIRKS[opts.quirk]
      ? opts.quirk
      : QUIRK_KEYS[Math.floor(Math.random() * QUIRK_KEYS.length)];
    const isLegendary = Boolean(opts.isLegendary);
    const role = isLegendary ? "King" : (opts.role || pickRoleFromSettings());
    const scale = isLegendary ? 1.2 : (role === "Baby" ? 0.78 : 1.0);
    const size = computePenguinSize(role, isLegendary);
    const x = typeof opts.x === "number" ? opts.x : 40 + Math.random() * Math.max(100, viewW - 80);
    const y = typeof opts.y === "number" ? opts.y : -size - Math.random() * 140;

    const speedBase = role === "Baby" ? 56 : (temperament === "Chill" ? 36 : 48);
    const defaultName = opts.name ? String(opts.name).slice(0, 28) : pickUniqueName();

    return {
      id: Math.random().toString(36).slice(2),
      name: defaultName,
      defaultName,
      hasCustomName: false,
      isLegendary,
      rolePinned: isLegendary || Boolean(opts.rolePinned),
      temperament,
      quirk,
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
      portalCooldown: 0,
      mood: isLegendary ? 46 : (temperament === "Grumpy" ? -12 : (temperament === "Cuddly" ? 28 : 14)),
      emote: opts.initialEmote || null, // heart | angry | curious | sparkle | zzz | exclaim | note
      emoteTimer: opts.initialEmote ? 1.8 : 0,
      hoverAlpha: opts.highlightName ? 1 : 0,
      highlightTimer: opts.highlightName ? (isLegendary ? 5.2 : 3.2) : 0,
      hopOffset: 0,
      hopVy: 0,
      petCooldown: 0,
      greetCooldown: 2 + Math.random() * 3,
      royalSaluteCooldown: 0,
      escortTimer: 0,
      chefFishTimer: 12 + Math.random() * 14,
      legendSparkAcc: 0,
      followTimer: 0,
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
      const n = penguins.length;
      el.innerHTML = `<span class="dock-counter__num">${n}</span><span class="dock-counter__sub">live</span>`;
      el.title = `${n} penguins roaming`;
      el.setAttribute("aria-label", `${n} penguins roaming`);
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

  function spawnPortals(anchorX, anchorY, anchorSurfaceId) {
    const floorY = getFloorY();
    const visibleSurf = simSettings.walkOnCards
      ? cachedSurfaces.find((s) => s.top > 110 && s.top < viewH - 130 && (s.right - s.left) > 220)
      : null;

    let ax, ay, aSurf;
    let bx, by, bSurf;

    if (typeof anchorX === "number" && typeof anchorY === "number") {
      ax = Math.max(54, Math.min(viewW - 54, anchorX));
      ay = anchorY;
      aSurf = typeof anchorSurfaceId === "number" ? anchorSurfaceId : -1;
      bx = ax < viewW * 0.5
        ? Math.max(54, Math.min(viewW - 54, viewW * 0.78))
        : Math.max(54, Math.min(viewW - 54, viewW * 0.22));
      by = floorY;
      bSurf = -1;
    } else if (visibleSurf) {
      ax = visibleSurf.left + (visibleSurf.right - visibleSurf.left) * 0.2;
      ay = visibleSurf.top;
      aSurf = visibleSurf.id;
      bx = Math.max(60, Math.min(viewW - 60, viewW * 0.76));
      by = floorY;
      bSurf = -1;
    } else {
      ax = Math.max(54, viewW * 0.22);
      ay = floorY;
      aSurf = -1;
      bx = Math.min(viewW - 54, viewW * 0.78);
      by = floorY;
      bSurf = -1;
    }

    portalPair = {
      a: { x: ax, y: ay, surfaceId: aSurf, color: "#38c0ff", glow: "rgba(56, 192, 255, 0.42)", phase: 0 },
      b: { x: bx, y: by, surfaceId: bSurf, color: "#ff8c3a", glow: "rgba(255, 140, 58, 0.42)", phase: Math.PI },
      life: 38
    };
    spawnSparkles(ax, ay - 26, "#38c0ff", 10);
    spawnSparkles(bx, by - 26, "#ff8c3a", 10);
    playChirp(420, 1080, 0.14);
  }

  function stepPortals(dt) {
    if (!portalPair) return;
    portalPair.life -= dt;
    if (portalPair.life <= 0) {
      portalPair = null;
      return;
    }
    const floorY = getFloorY();
    [portalPair.a, portalPair.b].forEach((pt) => {
      pt.phase += dt * 4.4;
      if (pt.surfaceId === -1) {
        pt.y = floorY;
        pt.x = Math.max(46, Math.min(viewW - 46, pt.x));
      } else {
        const surf = simSettings.walkOnCards ? findSurfaceById(pt.surfaceId) : null;
        if (surf && pt.x >= surf.left && pt.x <= surf.right) {
          pt.y = surf.top;
        } else {
          pt.surfaceId = -1;
          pt.y = floorY;
        }
      }
    });
  }

  function stepSnowCap(dt) {
    if (isCompactViewport || REDUCED_MOTION) return;
    const showcase = cachedSurfaces.find((s) => s.isShowcase);
    if (!snowEnabled || !simSettings.walkOnCards) {
      for (let i = 0; i < SNOW_CAP_BINS; i++) {
        if (snowCapHeights[i] > 0) snowCapHeights[i] = Math.max(0, snowCapHeights[i] - dt * 4.5);
      }
      return;
    }
    // Gently accumulate frost on random bins when snowing
    for (let k = 0; k < 2; k++) {
      const idx = 2 + Math.floor(Math.random() * (SNOW_CAP_BINS - 4));
      const edge = Math.min(idx / 4, (SNOW_CAP_BINS - 1 - idx) / 4, 1);
      const maxH = 6.2 * edge;
      snowCapHeights[idx] = Math.min(maxH, snowCapHeights[idx] + dt * 0.42);
    }
    // Subtle smoothing so drifts look organic
    for (let i = 1; i < SNOW_CAP_BINS - 1; i++) {
      snowCapHeights[i] = snowCapHeights[i] * 0.992 + (snowCapHeights[i - 1] + snowCapHeights[i + 1]) * 0.004;
    }
    // Footstep scatter wherever penguins stroll across the showcase titlebar
    if (showcase && showcase.right > showcase.left + 60) {
      const span = showcase.right - showcase.left;
      for (let pIdx = 0; pIdx < penguins.length; pIdx++) {
        const p = penguins[pIdx];
        if (p.state !== "walker" || p.surfaceId !== showcase.id) continue;
        const frac = (p.x - showcase.left) / span;
        const bin = Math.floor(frac * (SNOW_CAP_BINS - 1));
        if (bin >= 1 && bin < SNOW_CAP_BINS - 1 && snowCapHeights[bin] > 1.35) {
          snowCapHeights[bin] *= 0.45;
          snowCapHeights[bin - 1] *= 0.78;
          snowCapHeights[bin + 1] *= 0.78;
          if (particles.length < 70 && Math.random() < 0.55) {
            particles.push({
              x: p.x - (p.dir === 1 ? 8 : -8),
              y: showcase.top - 2,
              vx: (p.dir === 1 ? -1 : 1) * (16 + Math.random() * 26),
              vy: -28 - Math.random() * 26,
              life: 0.45 + Math.random() * 0.25,
              maxLife: 0.7,
              color: "rgba(232, 246, 255, 0.92)",
              r: 1.5 + Math.random() * 1.4
            });
          }
        }
      }
    }
  }

  function explodePenguin(id) {
    const idx = penguins.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const p = penguins[idx];
    const cx = p.x;
    const cy = p.y - p.size * 0.45;
    const palette = ["#5ecaff", "#ffab42", "#ff6296", "#48d994", "#ffffff", "#ffd866"];
    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.3;
      const spd = 65 + Math.random() * 155;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.1,
        color: palette[i % palette.length],
        r: 2.1 + Math.random() * 2.5
      });
    }
    if (pointer.draggedPenguin === p) pointer.draggedPenguin = null;
    if (pointer.hoveredPenguin === p) pointer.hoveredPenguin = null;
    penguins.splice(idx, 1);
    playChirp(220, 90, 0.14);
    updateCounter();
    notifyChange();

    // Gently parachute a replacement back into the colony after a beat
    window.setTimeout(() => {
      if (penguins.length < simSettings.penguinCount) {
        const fresh = createPenguin({
          x: 70 + Math.random() * Math.max(100, viewW - 140),
          y: 56,
          initialState: "floater",
          initialEmote: "sparkle",
          highlightName: true
        });
        penguins.push(fresh);
        updateCounter();
        notifyChange();
      }
    }, 1450);
  }

  function spawnNamedPenguin(opts = {}) {
    if (penguins.length >= MAX_PENGUINS) {
      const evictIdx = penguins.findIndex((x) => !x.isLegendary);
      if (evictIdx >= 0) penguins.splice(evictIdx, 1);
      else penguins.shift();
    }
    const p = createPenguin({
      name: opts.name,
      temperament: opts.temperament,
      quirk: opts.quirk,
      role: opts.role,
      isLegendary: Boolean(opts.isLegendary),
      rolePinned: Boolean(opts.role) || Boolean(opts.isLegendary),
      x: typeof opts.x === "number" ? opts.x : (viewW * 0.5 + (-150 + Math.random() * 300)),
      y: typeof opts.y === "number" ? opts.y : 68,
      initialState: "floater",
      initialEmote: opts.temperament === "Grumpy" ? "angry" : (opts.temperament === "Cuddly" ? "heart" : "sparkle"),
      highlightName: true
    });
    penguins.push(p);
    simSettings.penguinCount = penguins.length;
    spawnSparkles(p.x, p.y + 12, p.isLegendary ? "#ffd866" : "#5ecaff", p.isLegendary ? 18 : 8);
    playChirp(520, 880, 0.09);
    updateCounter();
    notifyChange();
    return p;
  }

  function playRoyalFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => playChirp(freq, freq * 1.03, idx === 3 ? 0.22 : 0.11), idx * 95);
    });
  }

  function spawnRoyalShockwave(cx, cy, big = true) {
    royalRings.push({
      x: cx,
      y: cy,
      r: 8,
      maxR: big ? 118 : 74,
      life: big ? 0.72 : 0.48,
      maxLife: big ? 0.72 : 0.48
    });
    if (big) {
      royalRings.push({
        x: cx,
        y: cy,
        r: 4,
        maxR: 72,
        life: 0.52,
        maxLife: 0.52
      });
    }
  }

  function summonLegendaryKing(anchorX, anchorY) {
    const tx = Math.max(76, Math.min(viewW - 76, typeof anchorX === "number" ? anchorX : viewW * 0.5));
    const ty = Math.max(topbarSafeY + 26, Math.min(viewH * 0.52, typeof anchorY === "number" ? anchorY : viewH * 0.3));
    const existing = findLegendaryKing();

    if (existing) {
      // Strictly only ONE Legendary King can exist on the site — call him to your side in golden light!
      spawnRoyalShockwave(existing.x, existing.y - existing.size * 0.45, false);
      spawnSparkles(existing.x, existing.y - existing.size * 0.45, "#ffd866", 14);

      existing.x = tx;
      existing.y = ty;
      existing.vx = (existing.dir === 1 ? 1 : -1) * 46;
      existing.vy = 24;
      existing.state = "floater";
      existing.surfaceId = null;
      existing.hopOffset = 0;
      existing.hopVy = 0;
      existing.mood = 50;
      existing.highlightTimer = 5.0;
      existing.hoverAlpha = 1;
      showEmote(existing, "sparkle", 2.4);

      spawnRoyalShockwave(tx, ty - 14, true);
      spawnSparkles(tx, ty - 14, "#ffe27a", 22);
      spawnSparkles(tx, ty - 14, "#ffffff", 10);
      playChirp(659.25, 1046.5, 0.16);
      showSimToast(`👑 Only one Legendary King may reign — called ${existing.name} to you!`);
      notifyChange();
      return existing;
    }

    const king = spawnNamedPenguin({
      name: "King Pingu",
      role: "King",
      isLegendary: true,
      temperament: "ThrillSeeker",
      quirk: "Explorer",
      x: tx,
      y: ty
    });
    king.mood = 50;
    king.highlightTimer = 5.5;
    king.hoverAlpha = 1;

    spawnRoyalShockwave(tx, ty - 14, true);
    spawnSparkles(tx, ty - 14, "#ffd45c", 28);
    spawnSparkles(tx, ty - 14, "#ffffff", 12);
    playRoyalFanfare();

    // Launch a golden saluting shooting star across the night/dawn sky!
    if (simSettings.skyTheme !== "day" && !REDUCED_MOTION) {
      spawnShootingStar(true, {
        bolide: true,
        palette: METEOR_PALETTES[1]
      });
    }

    // Nearby subjects pay royal tribute!
    for (let i = 0; i < penguins.length; i++) {
      const sub = penguins[i];
      if (sub === king) continue;
      if (sub.state === "walker" || sub.state === "nap") {
        sub.state = "walker";
        sub.dir = king.x >= sub.x ? 1 : 0;
        sub.hopVy = -130 - Math.random() * 40;
        showEmote(sub, i % 2 === 0 ? "sparkle" : "heart", 2.0);
      }
    }

    showSimToast("👑 All hail King Pingu — the One Legendary King!");
    notifyChange();
    return king;
  }

  function clearToys() {
    fishes.length = 0;
    trampolines.length = 0;
    portalPair = null;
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
    const legendKing = findLegendaryKing();

    for (let i = 0; i < penguins.length; i++) {
      const p = penguins[i];
      p.stateTimer += dt;
      if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
      if (p.petCooldown > 0) p.petCooldown = Math.max(0, p.petCooldown - dt);
      if (p.greetCooldown > 0) p.greetCooldown = Math.max(0, p.greetCooldown - dt);
      if (p.royalSaluteCooldown > 0) p.royalSaluteCooldown = Math.max(0, p.royalSaluteCooldown - dt);
      if (p.escortTimer > 0) p.escortTimer = Math.max(0, p.escortTimer - dt);
      if (p.followTimer > 0) p.followTimer = Math.max(0, p.followTimer - dt);
      if (p.highlightTimer > 0) p.highlightTimer = Math.max(0, p.highlightTimer - dt);
      if (p.portalCooldown > 0) p.portalCooldown = Math.max(0, p.portalCooldown - dt);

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
        const surf = simSettings.walkOnCards ? surfaceDocs[p.surfaceId] : null;
        if (!surf || surf.top < topbarSafeY || p.y < topbarSafeY || p.y > floorY) {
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
          const surf = simSettings.walkOnCards ? findSurfaceById(p.surfaceId) : null;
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

      // Twin Portal teleport check!
      if (portalPair && p.portalCooldown <= 0) {
        const portals = [
          [portalPair.a, portalPair.b],
          [portalPair.b, portalPair.a]
        ];
        let warped = false;
        for (let k = 0; k < 2; k++) {
          const src = portals[k][0];
          const dst = portals[k][1];
          if (Math.abs(p.x - src.x) < 20 && Math.abs(p.y - src.y) < 34) {
            spawnSparkles(src.x, src.y - 24, src.color, 9);
            p.x = Math.max(30, Math.min(viewW - 30, dst.x + (p.dir === 1 ? 22 : -22)));
            p.y = dst.y;
            p.surfaceId = dst.surfaceId;
            p.hopVy = -145;
            p.portalCooldown = 2.1;
            p.mood = Math.min(50, p.mood + 10);
            showEmote(p, "sparkle", 1.5);
            spawnSparkles(dst.x, dst.y - 24, dst.color, 11);
            playChirp(520, 1120, 0.11);
            warped = true;
            break;
          }
        }
        if (warped) continue;
      }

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
          } else if (p.temperament === "Cuddly" && dist > 26 && dist < 130 && Math.abs(dy) < 48 && pointerSpeed < 45) {
            // Cuddly penguins warmly trot toward a still cursor!
            p.dir = dx >= 0 ? 1 : 0;
            if (dist < 42 && p.hopOffset === 0 && p.petCooldown <= 0) {
              p.hopVy = -115;
              p.petCooldown = 2.6;
              showEmote(p, "heart", 1.5);
            }
          }
        }
      }

      // Royal Respect: every penguin bows, salutes with a golden crown, yields path & escorts the One Legendary King!
      if (!p.isLegendary && legendKing && !targetFish) {
        const kdx = legendKing.x - p.x;
        const absKdx = Math.abs(kdx);
        if (legendKing.state === "walker" && legendKing.surfaceId === p.surfaceId && absKdx < 130) {
          if (p.royalSaluteCooldown <= 0) {
            p.dir = kdx >= 0 ? 1 : 0;
            p.pauseTimer = 0.72 + Math.random() * 0.4;
            p.hopVy = -132;
            p.mood = Math.min(50, p.mood + 18); // Even Grumpy penguins soften in awe of the Legendary King
            p.royalSaluteCooldown = 8.5 + Math.random() * 5;
            p.escortTimer = 4.6;
            showEmote(p, "crown", 2.2);
            spawnSparkles(p.x, p.y - p.size * 0.68, "#ffd866", 4);
            continue;
          }
          // Yield royal right-of-way and march in a loyal escort procession behind King Pingu
          if (p.escortTimer > 0) {
            const walkingHeadOn = (p.dir === 1 && kdx > 0 && legendKing.dir === 0) ||
              (p.dir === 0 && kdx < 0 && legendKing.dir === 1);
            if (walkingHeadOn || absKdx < 68) {
              p.dir = legendKing.dir;
              moveSpeed = Math.min(moveSpeed, legendKing.baseSpeed * simSettings.speedScale * 0.94);
            }
          }
        } else if (
          legendKing.state === "floater" &&
          absKdx < 145 &&
          legendKing.y < p.y - 16 &&
          legendKing.y > p.y - 165 &&
          p.royalSaluteCooldown <= 0
        ) {
          // Subjects stop & look up in reverence as King Pingu descends from the sky
          p.dir = kdx >= 0 ? 1 : 0;
          p.pauseTimer = 0.6;
          p.hopVy = -115;
          p.royalSaluteCooldown = 6.5;
          showEmote(p, "crown", 2.0);
          spawnSparkles(p.x, p.y - p.size * 0.65, "#ffe082", 3);
          continue;
        }
      }

      // Chef occasionally drops a surprise free Fish Snack right onto the ledge!
      if (p.role === "Chef" && !targetFish) {
        p.chefFishTimer -= dt;
        if (p.chefFishTimer <= 0) {
          p.chefFishTimer = 18 + Math.random() * 14;
          if (fishes.length < 2) {
            const fx = Math.max(minX + 16, Math.min(maxX - 16, p.x + (p.dir === 1 ? 30 : -30)));
            dropFish(fx, Math.max(topbarSafeY + 12, p.y - 26));
            p.hopVy = -115;
            showEmote(p, "sparkle", 1.5);
          }
        }
      }

      p.vx = (p.dir === 1 ? 1 : -1) * moveSpeed;
      p.x += p.vx * dt;
      p.frame = (p.frame + dt * (8.5 * (moveSpeed / 48))) % 8;

      // Legendary King sheds gentle golden stardust sparkles while roaming & draws royal tribute
      if (p.isLegendary && !REDUCED_MOTION) {
        p.legendSparkAcc = (p.legendSparkAcc || 0) + dt * 7.5;
        while (p.legendSparkAcc >= 1) {
          p.legendSparkAcc -= 1;
          particles.push({
            x: p.x + (Math.random() - 0.5) * (p.size * 0.58),
            y: p.y - p.size * (0.18 + Math.random() * 0.72),
            vx: -p.vx * 0.14 + (Math.random() - 0.5) * 18,
            vy: -16 - Math.random() * 26,
            life: 0.55 + Math.random() * 0.45,
            maxLife: 1.0,
            color: Math.random() < 0.32 ? "#fffdf0" : "#ffd662",
            r: 1.3 + Math.random() * 1.6
          });
        }
      }

      // Living Penguin-to-Penguin social greetings & Baby Pingu flock-follow
      if (p.greetCooldown <= 0) {
        for (let j = i + 1; j < penguins.length; j++) {
          const q = penguins[j];
          if (q.state !== "walker" || q.surfaceId !== p.surfaceId || q.greetCooldown > 0) continue;
          const greetDist = (p.isLegendary || q.isLegendary) ? 62 : 20;
          if (Math.abs(q.x - p.x) < greetDist) {
            p.greetCooldown = 6 + Math.random() * 5;
            q.greetCooldown = 6 + Math.random() * 5;
            if (p.isLegendary || q.isLegendary) {
              const king = p.isLegendary ? p : q;
              const subject = p.isLegendary ? q : p;
              subject.dir = king.x >= subject.x ? 1 : 0;
              subject.hopVy = -135;
              showEmote(subject, Math.random() < 0.5 ? "heart" : "sparkle", 1.8);
              spawnSparkles(subject.x, subject.y - subject.size * 0.65, "#ffd866", 4);
            } else if (p.role === "Baby" && q.role !== "Baby") {
              p.dir = q.dir;
              p.followTimer = 3.2;
              p.hopVy = -95;
              showEmote(p, "heart", 1.3);
            } else if (q.role === "Baby" && p.role !== "Baby") {
              q.dir = p.dir;
              q.followTimer = 3.2;
              q.hopVy = -95;
              showEmote(q, "heart", 1.3);
            } else if (p.role === "King" || q.role === "King") {
              const subject = p.role === "King" ? q : p;
              subject.hopVy = -115;
              showEmote(subject, "sparkle", 1.5);
            } else if (p.temperament === "Grumpy" || q.temperament === "Grumpy") {
              const grump = p.temperament === "Grumpy" ? p : q;
              showEmote(grump, "angry", 1.4);
            } else if (Math.random() < 0.65) {
              p.hopVy = -85;
              q.hopVy = -85;
              showEmote(p, p.temperament === "Cuddly" ? "heart" : "sparkle", 1.3);
            }
            break;
          }
        }
      }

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
    if (iglooPulse > 0) {
      iglooPulse = Math.max(0, iglooPulse - dt * 1.4);
      sceneryDirty = true;
    }
    if (snowmanBounce > 0) {
      snowmanBounce = Math.max(0, snowmanBounce - dt * 3.2);
      sceneryDirty = true;
    }
    if (campfireBoost > 0) {
      campfireBoost = Math.max(0, campfireBoost - dt * 0.65);
      sceneryDirty = true;
    }
    if (fishHoleRipple > 0) {
      fishHoleRipple = Math.max(0, fishHoleRipple - dt * 1.1);
      sceneryDirty = true;
    }
    for (let i = royalRings.length - 1; i >= 0; i--) {
      royalRings[i].life -= dt;
      if (royalRings[i].life <= 0) {
        royalRings.splice(i, 1);
      }
    }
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

    // Occasional peaceful Arctic shooting stars on desktop Polar Night / Arctic Dawn
    if (!isCompactViewport && !REDUCED_MOTION && simSettings.skyTheme !== "day") {
      nextShootingStarIn -= dt;
      if (nextShootingStarIn <= 0) {
        const fromLeft = Math.random() < 0.74;
        const baseAngle = fromLeft ? (0.32 + Math.random() * 0.22) : (Math.PI - 0.32 - Math.random() * 0.22);
        spawnShootingStar(false, { fromLeft, angle: baseAngle });
        // Occasional harmonious twin meteor streaking shortly after
        if (Math.random() < (partyMode ? 0.38 : 0.20)) {
          window.setTimeout(() => {
            spawnShootingStar(false, {
              fromLeft,
              angle: baseAngle + (Math.random() - 0.5) * 0.06,
              bolide: false
            });
          }, 220 + Math.random() * 240);
        }
        nextShootingStarIn = partyMode ? (2.2 + Math.random() * 2.4) : (6.5 + Math.random() * 5.8);
      }
    }

    // Draw shooting stars, glowing stardust wake embers & bolide terminal flares with additive light
    if (shootingStars.length > 0 || starEmbers.length > 0 || starFlares.length > 0) {
      snowCtx.save();
      snowCtx.globalCompositeOperation = "lighter";

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.life -= dt;
        if (st.life <= 0) {
          shootingStars.splice(i, 1);
          continue;
        }

        // Curved atmospheric entry arc with frame-rate-independent time-based trail (identical on 60/120/240 Hz!)
        st.vy += st.gravity * dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        for (let k = 0; k < st.trail.length; k++) {
          st.trail[k].age += dt;
        }
        st.trail.push({ x: st.x, y: st.y, age: 0 });
        while (st.trail.length > 2 && st.trail[0].age > st.trailDuration) {
          st.trail.shift();
        }

        const progress = 1 - st.life / st.maxLife;
        // Smooth atmospheric ignition -> luminous mid-flight shimmer -> graceful burnout
        const ignite = Math.min(1, progress / 0.14);
        const fadeOut = progress > 0.58 ? Math.max(0, 1 - (progress - 0.58) / 0.42) : 1;
        const shimmer = 0.90 + 0.10 * Math.sin(nowSec * 30 + st.shimmerPhase);
        const alpha = ignite * ignite * fadeOut * shimmer;

        // Shed subtle twinkling stardust embers along the wake
        st.emberAcc += dt * (st.bolide ? 42 : 24) * Math.max(0.25, alpha);
        while (st.emberAcc >= 1) {
          st.emberAcc -= 1;
          const jitter = st.bolide ? 36 : 22;
          spawnStarEmber(
            st.x + (Math.random() - 0.5) * 3,
            st.y + (Math.random() - 0.5) * 3,
            st.vx * 0.10 + (Math.random() - 0.5) * jitter,
            st.vy * 0.10 + (Math.random() - 0.5) * jitter + 8,
            st.palette.spark,
            st.bolide ? (1.1 + Math.random() * 1.4) : (0.85 + Math.random() * 0.95),
            0.50 + Math.random() * 0.55
          );
        }

        // Rare Arctic bolide terminal airburst micro-flare near burnout
        if (st.bolide && !st.popped && progress >= 0.74) {
          st.popped = true;
          starFlares.push({
            x: st.x,
            y: st.y,
            r: 4,
            maxR: 28 + Math.random() * 12,
            life: 0.36,
            maxLife: 0.36,
            palette: st.palette
          });
          const burstCount = 8;
          for (let b = 0; b < burstCount; b++) {
            const ang = (Math.PI * 2 * b) / burstCount + Math.random() * 0.5;
            const bSpd = 28 + Math.random() * 60;
            spawnStarEmber(
              st.x,
              st.y,
              st.vx * 0.14 + Math.cos(ang) * bSpd,
              st.vy * 0.14 + Math.sin(ang) * bSpd,
              b % 2 === 0 ? "#ffffff" : st.palette.spark,
              1.3 + Math.random() * 1.4,
              0.55 + Math.random() * 0.45
            );
          }
        }

        const pts = st.trail;
        const n = pts.length;
        if (n >= 2 && alpha > 0.01) {
          snowCtx.lineCap = "round";
          snowCtx.lineJoin = "round";

          // Continuous silky gradient underlay along the whole curved arc (eliminates any segment stepping)
          const tailPt = pts[0];
          const headPt = pts[n - 1];
          const fullGrad = snowCtx.createLinearGradient(headPt.x, headPt.y, tailPt.x, tailPt.y);
          fullGrad.addColorStop(0, st.palette.mid);
          fullGrad.addColorStop(0.35, st.palette.tail);
          fullGrad.addColorStop(1, "rgba(128, 224, 255, 0)");

          snowCtx.globalAlpha = alpha * (st.bolide ? 0.36 : 0.28);
          snowCtx.strokeStyle = fullGrad;
          snowCtx.lineWidth = st.width * (st.bolide ? 3.2 : 2.5);
          snowCtx.beginPath();
          snowCtx.moveTo(pts[0].x, pts[0].y);
          for (let j = 1; j < n; j++) {
            snowCtx.lineTo(pts[j].x, pts[j].y);
          }
          snowCtx.stroke();

          // Pass 2: Tapered luminous colored plasma plume
          for (let j = 1; j < n; j++) {
            const t = Math.max(0, 1 - pts[j].age / st.trailDuration);
            const falloff = Math.pow(t, 1.35);
            const segAlpha = alpha * falloff * (st.bolide ? 0.72 : 0.62);
            if (segAlpha < 0.008) continue;
            snowCtx.globalAlpha = segAlpha;
            snowCtx.strokeStyle = st.palette.mid;
            snowCtx.lineWidth = Math.max(0.55, st.width * 1.6 * falloff);
            snowCtx.beginPath();
            snowCtx.moveTo(pts[j - 1].x, pts[j - 1].y);
            snowCtx.lineTo(pts[j].x, pts[j].y);
            snowCtx.stroke();
          }

          // Pass 3: White-hot incandescent core needle (front 70% of trail)
          const coreMaxAge = st.trailDuration * 0.72;
          for (let j = 1; j < n; j++) {
            if (pts[j].age > coreMaxAge) continue;
            const t = Math.max(0, 1 - pts[j].age / coreMaxAge);
            snowCtx.globalAlpha = alpha * Math.pow(t, 1.2) * 0.96;
            snowCtx.strokeStyle = st.palette.core;
            snowCtx.lineWidth = Math.max(0.5, st.width * 0.72 * t);
            snowCtx.beginPath();
            snowCtx.moveTo(pts[j - 1].x, pts[j - 1].y);
            snowCtx.lineTo(pts[j].x, pts[j].y);
            snowCtx.stroke();
          }

          // Pass 4: Radiant head halo + delicate 4-point diffraction starburst glint
          const headHaloR = (st.bolide ? 22 : 13) * (0.75 + 0.25 * shimmer);
          const halo = snowCtx.createRadialGradient(st.x, st.y, 0, st.x, st.y, headHaloR);
          halo.addColorStop(0, "rgba(255, 255, 255, 0.96)");
          halo.addColorStop(0.28, st.palette.glow);
          halo.addColorStop(1, "rgba(128, 224, 255, 0)");
          snowCtx.globalAlpha = alpha * 0.95;
          snowCtx.fillStyle = halo;
          snowCtx.beginPath();
          snowCtx.arc(st.x, st.y, headHaloR, 0, Math.PI * 2);
          snowCtx.fill();

          // Crisp 4-point starburst cross at meteor tip
          const spikeLen = (st.bolide ? 15 : 8.5) * (0.78 + 0.22 * Math.sin(nowSec * 22 + st.shimmerPhase));
          const spikeW = st.bolide ? 1.55 : 1.05;
          snowCtx.save();
          snowCtx.translate(st.x, st.y);
          snowCtx.rotate(Math.atan2(st.vy, st.vx) * 0.25 + 0.2);
          snowCtx.globalAlpha = alpha * (st.bolide ? 0.92 : 0.72);
          snowCtx.fillStyle = "#ffffff";
          for (let axis = 0; axis < 2; axis++) {
            snowCtx.beginPath();
            snowCtx.moveTo(-spikeLen, 0);
            snowCtx.quadraticCurveTo(0, -spikeW, spikeLen, 0);
            snowCtx.quadraticCurveTo(0, spikeW, -spikeLen, 0);
            snowCtx.fill();
            snowCtx.rotate(Math.PI * 0.5);
          }
          snowCtx.restore();
        }
      }

      // Update & draw twinkling stardust wake embers
      for (let i = starEmbers.length - 1; i >= 0; i--) {
        const em = starEmbers[i];
        em.life -= dt;
        if (em.life <= 0) {
          starEmbers.splice(i, 1);
          continue;
        }
        em.vx *= Math.pow(0.22, dt);
        em.vy = em.vy * Math.pow(0.25, dt) + 12 * dt;
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        const frac = em.life / em.maxLife;
        const twinkle = 0.55 + 0.45 * Math.sin(nowSec * em.freq + em.phase);
        const r = Math.max(0.45, em.size * (0.45 + 0.55 * frac));
        snowCtx.globalAlpha = Math.max(0, frac * twinkle * 0.85);
        snowCtx.fillStyle = em.color;
        snowCtx.beginPath();
        snowCtx.arc(em.x, em.y, r, 0, Math.PI * 2);
        snowCtx.fill();
      }

      // Update & draw bolide terminal airburst flares
      for (let i = starFlares.length - 1; i >= 0; i--) {
        const fl = starFlares[i];
        fl.life -= dt;
        if (fl.life <= 0) {
          starFlares.splice(i, 1);
          continue;
        }
        const t = 1 - fl.life / fl.maxLife;
        const curR = fl.r + (fl.maxR - fl.r) * (1 - (1 - t) * (1 - t));
        const flAlpha = (1 - t) * (1 - t);
        const fg = snowCtx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, curR);
        fg.addColorStop(0, "rgba(255, 255, 255, 0.9)");
        fg.addColorStop(0.35, fl.palette.glow);
        fg.addColorStop(1, "rgba(255, 255, 255, 0)");
        snowCtx.globalAlpha = flAlpha * 0.85;
        snowCtx.fillStyle = fg;
        snowCtx.beginPath();
        snowCtx.arc(fl.x, fl.y, curR, 0, Math.PI * 2);
        snowCtx.fill();
      }

      snowCtx.restore();
    }

    if (!snowEnabled) return;

    const sky = simSettings.skyTheme || "night";
    const gust = Math.sin(nowSec * 0.28) * 14 + Math.sin(nowSec * 0.74) * 6;
    const pointerBreeze = pointer.active ? Math.max(-28, Math.min(28, pointer.vx * 0.048)) : 0;
    const ptrSpeed = pointer.active ? Math.hypot(pointer.vx, pointer.vy) : 0;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const sway = Math.sin(nowSec * f.freq + f.phase) * (10 + f.depth * 14);
      let swirlX = 0;
      let swirlY = 0;

      // Subtle atmospheric cursor-wake swirl when sweeping the mouse through falling snow
      if (!isCompactViewport && pointer.active && ptrSpeed > 35) {
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > 4 && distSq < 12100) {
          const dist = Math.sqrt(distSq);
          const push = (1 - dist / 110) * Math.min(85, ptrSpeed * 0.14) * f.depth;
          swirlX = (dx / dist) * push + pointer.vx * 0.04 * (1 - dist / 110);
          swirlY = (dy / dist) * push * 0.45;
        }
      }

      f.y += (f.vy + swirlY) * dt;
      f.x += (f.vx + sway + gust * (0.45 + f.depth * 0.65) + pointerBreeze * f.depth + swirlX) * dt;
      f.rot += f.rotSpeed * dt;

      if (f.y > viewH + 14) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (f.x < -18) f.x = viewW + 14;
      if (f.x > viewW + 18) f.x = -14;

      const twinkle = 0.74 + 0.26 * Math.sin(nowSec * f.twinkleFreq + f.twinklePhase);
      const drawAlpha = Math.max(0.08, Math.min(0.96, f.alpha * twinkle));

      if (isCompactViewport) {
        const s = Math.max(1.6, Math.min(4.2, f.r * 1.1));
        snowCtx.globalAlpha = drawAlpha;
        snowCtx.drawImage(snowSoftStamp, f.x - s, f.y - s, s * 2, s * 2);
      } else if (f.kind === "crystal") {
        // Rotating 6-point crystalline hero snowflake catching moon/aurora light
        const d = f.r * 2.1;
        snowCtx.save();
        snowCtx.translate(f.x, f.y);
        snowCtx.rotate(f.rot);
        snowCtx.globalAlpha = drawAlpha;
        snowCtx.drawImage(snowCrystalStamp, -d * 0.5, -d * 0.5, d, d);
        snowCtx.restore();
      } else if (f.kind === "bokeh") {
        // Soft glowing depth-of-field bokeh snowball
        const d = f.r * 2.2;
        snowCtx.globalAlpha = drawAlpha;
        snowCtx.drawImage(snowSoftStamp, f.x - d * 0.5, f.y - d * 0.5, d, d);
      } else {
        // Far Arctic ice-dust mote with faint sky-tinted starlight sparkle
        snowCtx.globalAlpha = drawAlpha;
        snowCtx.fillStyle = partyMode
          ? (i % 3 === 0 ? "#b8fff0" : (i % 3 === 1 ? "#ffe9b8" : "#dceeff"))
          : (sky === "dawn" ? "#ffeef6" : "#d8eeff");
        snowCtx.beginPath();
        snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        snowCtx.fill();
      }
    }
    snowCtx.globalAlpha = 1;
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

      // Deep Nordic spruce bough (tinted softly by sky atmosphere)
      const sky = simSettings.skyTheme || "night";
      if (sky === "day") {
        g.fillStyle = t % 2 === 0 ? "#1b4a59" : "#225c6e";
      } else if (sky === "dawn") {
        g.fillStyle = t % 2 === 0 ? "#1f2e4c" : "#283a5c";
      } else {
        g.fillStyle = t % 2 === 0 ? "#132f45" : "#183b54";
      }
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
          const twinkle = 0.55 + 0.45 * Math.sin(lightPhase * (partyMode ? 7.5 : 2.4) + t * 2.1 + b * 1.7);
          const color = partyMode
            ? ((t + b) % 3 === 0 ? `rgba(76, 245, 198, ${twinkle.toFixed(2)})` : ((t + b) % 3 === 1 ? `rgba(255, 196, 92, ${twinkle.toFixed(2)})` : `rgba(196, 134, 255, ${twinkle.toFixed(2)})`))
            : ((t + b) % 2 === 0 ? `rgba(255, 206, 108, ${twinkle.toFixed(2)})` : `rgba(126, 224, 255, ${twinkle.toFixed(2)})`);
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
    const pulse = (0.88 + 0.12 * Math.sin(nowSec * 1.9)) + iglooPulse * 0.55;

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

    // Gentle curling frost chimney wisp rising from top of cozy igloo
    const wispPhase = nowSec * 1.4;
    for (let w = 0; w < 3; w++) {
      const t = ((wispPhase + w * 0.33) % 1);
      const wx = x - r * 0.14 + Math.sin(t * 4.5 + w) * 4 * scale;
      const wy = baseY - r - 2 * scale - t * 22 * scale;
      g.fillStyle = `rgba(220, 240, 255, ${((1 - t) * 0.28).toFixed(2)})`;
      g.beginPath();
      g.arc(wx, wy, (2.2 + t * 3.5) * scale, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawLantern(g, x, baseY, height, nowSec) {
    g.save();
    const lampY = baseY - height;
    const sky = simSettings.skyTheme || "night";
    const glowScale = (sky === "day" ? 0.18 : (sky === "dawn" ? 0.65 : 1.0)) * (lanternBoosted ? 1.55 : 1.0);
    const pulse = (0.9 + 0.1 * Math.sin(nowSec * 2.5 + x * 0.02)) * glowScale;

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
    const jiggle = snowmanBounce > 0 ? Math.sin(snowmanBounce * 24) * 3.5 * snowmanBounce : 0;
    g.translate(jiggle, 0);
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

    // Cute wooden twig arms
    g.strokeStyle = "#5c3b28";
    g.lineWidth = Math.max(1.2, 1.5 * s);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x - 6.5 * s, baseY - 21 * s);
    g.lineTo(x - 14.5 * s, baseY - 25.5 * s);
    g.moveTo(x - 11.5 * s, baseY - 23.8 * s);
    g.lineTo(x - 13 * s, baseY - 28 * s);
    g.moveTo(x + 6.5 * s, baseY - 21 * s);
    g.lineTo(x + 14.5 * s, baseY - 25.5 * s);
    g.moveTo(x + 11.5 * s, baseY - 23.8 * s);
    g.lineTo(x + 13 * s, baseY - 28 * s);
    g.stroke();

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

  function drawIceCrystals(g, x, baseY, scale, nowSec = 0) {
    g.save();
    // Soft pulsating crystalline Arctic glow halo
    const cPulse = 0.72 + 0.28 * Math.sin(nowSec * 2.2 + x * 0.03);
    const cGlow = g.createRadialGradient(x, baseY - 10 * scale, 1, x, baseY - 8 * scale, 26 * scale);
    cGlow.addColorStop(0, partyMode
      ? `rgba(110, 248, 212, ${(0.34 * cPulse).toFixed(2)})`
      : `rgba(112, 216, 255, ${(0.30 * cPulse).toFixed(2)})`);
    cGlow.addColorStop(1, "rgba(112, 216, 255, 0)");
    g.fillStyle = cGlow;
    g.beginPath();
    g.arc(x, baseY - 8 * scale, 26 * scale, 0, Math.PI * 2);
    g.fill();

    const shards = [
      { dx: -7, h: 15, w: 5, c: "rgba(116, 206, 255, 0.52)" },
      { dx: 0, h: 22, w: 6.5, c: "rgba(176, 234, 255, 0.68)" },
      { dx: 7, h: 13, w: 4.5, c: "rgba(96, 186, 245, 0.48)" }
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
      // Crisp specular ice ridge highlight
      g.strokeStyle = "rgba(235, 250, 255, 0.55)";
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(sx, baseY - shH);
      g.lineTo(sx - shW * 0.15, baseY - 2);
      g.stroke();
    }
    g.restore();
  }

  function drawSignpost(g, x, baseY) {
    g.save();
    // Timber post
    g.fillStyle = "#4b3528";
    g.fillRect(x - 2, baseY - 30, 4, 31);
    // Pointed directional wooden plaque ("POLE")
    g.fillStyle = "#6c4b36";
    g.beginPath();
    g.moveTo(x - 13, baseY - 26);
    g.lineTo(x + 11, baseY - 26);
    g.lineTo(x + 17, baseY - 21);
    g.lineTo(x + 11, baseY - 16);
    g.lineTo(x - 13, baseY - 16);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(24, 14, 8, 0.45)";
    g.lineWidth = 0.8;
    g.stroke();
    // Tiny painted frost notches on board
    g.fillStyle = "rgba(244, 240, 224, 0.72)";
    g.fillRect(x - 9, baseY - 22, 9, 1.4);
    g.fillRect(x - 9, baseY - 19.5, 6, 1.2);
    // Cozy curved snow cap resting on top edge
    g.fillStyle = "#e6f5ff";
    g.beginPath();
    g.moveTo(x - 13.5, baseY - 25.5);
    g.quadraticCurveTo(x, baseY - 29.5, x + 12.5, baseY - 25.5);
    g.lineTo(x + 11, baseY - 24);
    g.lineTo(x - 13, baseY - 24);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawCampfire(g, x, baseY, nowSec) {
    g.save();
    const boost = 1 + campfireBoost * 0.7;
    const flicker = (0.86 + 0.14 * Math.sin(nowSec * 11.5) + 0.08 * Math.sin(nowSec * 19.2)) * boost;

    // Warm golden campfire light pool onto the snow
    const halo = g.createRadialGradient(x, baseY - 6, 2, x, baseY - 4, 48 * Math.min(1.4, boost));
    halo.addColorStop(0, `rgba(255, 198, 92, ${(0.42 * Math.min(1.3, flicker)).toFixed(2)})`);
    halo.addColorStop(0.45, `rgba(255, 134, 48, ${(0.18 * Math.min(1.3, flicker)).toFixed(2)})`);
    halo.addColorStop(1, "rgba(255, 134, 48, 0)");
    g.fillStyle = halo;
    g.beginPath();
    g.arc(x, baseY - 4, 48 * Math.min(1.4, boost), 0, Math.PI * 2);
    g.fill();

    // Crossed firewood logs
    g.strokeStyle = "#4d2f1e";
    g.lineWidth = 3.2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x - 9, baseY - 1);
    g.lineTo(x + 9, baseY - 5);
    g.moveTo(x + 9, baseY - 1);
    g.lineTo(x - 9, baseY - 5);
    g.stroke();

    // Dancing outer orange flame
    const fH = (13 + Math.sin(nowSec * 14) * 2.2) * Math.min(1.35, boost);
    const sway = Math.sin(nowSec * 10.5) * 1.8;
    g.fillStyle = "rgba(255, 126, 38, 0.92)";
    g.beginPath();
    g.moveTo(x - 7, baseY - 3);
    g.quadraticCurveTo(x - 6, baseY - 3 - fH * 0.65, x + sway, baseY - 3 - fH);
    g.quadraticCurveTo(x + 6, baseY - 3 - fH * 0.65, x + 7, baseY - 3);
    g.closePath();
    g.fill();

    // Bright golden inner tongue
    g.fillStyle = "#ffe27a";
    g.beginPath();
    g.moveTo(x - 3.8, baseY - 3);
    g.quadraticCurveTo(x - 3, baseY - 3 - fH * 0.48, x + sway * 0.6, baseY - 3 - fH * 0.72);
    g.quadraticCurveTo(x + 3, baseY - 3 - fH * 0.48, x + 3.8, baseY - 3);
    g.closePath();
    g.fill();

    // Ring of little frosted river stones
    const stones = [-10, -5, 0, 5, 10];
    for (let s = 0; s < stones.length; s++) {
      g.fillStyle = s % 2 === 0 ? "#384c66" : "#4b617d";
      g.beginPath();
      g.ellipse(x + stones[s], baseY + 0.5, 3.3, 2.2, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Tiny rising ember sparks above the flame
    for (let e = 0; e < 3; e++) {
      const et = ((nowSec * 0.85 + e * 0.34) % 1);
      const ex = x + Math.sin(et * 6 + e * 2.2) * 5.5;
      const ey = baseY - 12 - et * 20;
      g.fillStyle = `rgba(255, 214, 118, ${((1 - et) * 0.85).toFixed(2)})`;
      g.beginPath();
      g.arc(ex, ey, 1.15, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawFrozenPondAndFishing(g, x, floorY, nowSec) {
    g.save();
    // Glossy translucent glacier ice pond embedded smoothly inside the snowbank
    const pondW = 76;
    const pondH = 8.5;
    const pondY = floorY + 5;
    const iceGrad = g.createLinearGradient(x - pondW, pondY - pondH, x + pondW, pondY + pondH);
    iceGrad.addColorStop(0, "rgba(126, 206, 248, 0.74)");
    iceGrad.addColorStop(0.5, "rgba(176, 234, 255, 0.82)");
    iceGrad.addColorStop(1, "rgba(92, 174, 228, 0.72)");
    g.fillStyle = iceGrad;
    g.beginPath();
    g.ellipse(x, pondY, pondW, pondH, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(235, 250, 255, 0.65)";
    g.lineWidth = 1;
    g.stroke();

    // Diagonal glass-ice specular gleam streaks
    g.strokeStyle = "rgba(255, 255, 255, 0.45)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x - 42, pondY + 3);
    g.lineTo(x - 28, pondY - 4);
    g.moveTo(x + 18, pondY + 4);
    g.lineTo(x + 34, pondY - 3);
    g.stroke();

    // Dark Arctic ice-fishing hole + interactive ripple ring
    const holeX = x + 6;
    const holeY = pondY - 0.5;
    g.fillStyle = "#0a223e";
    g.beginPath();
    g.ellipse(holeX, holeY, 11.5, 3.8, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(176, 232, 255, 0.6)";
    g.lineWidth = 1;
    g.stroke();

    if (fishHoleRipple > 0) {
      const rp = 1 - fishHoleRipple;
      g.strokeStyle = `rgba(186, 240, 255, ${(fishHoleRipple * 0.85).toFixed(2)})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(holeX, holeY, 11 + rp * 18, 3.5 + rp * 5, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // Little angled wooden fishing pole leaning from the snow rim + bobbing red/white float
    const poleBaseX = x - 22;
    const poleBaseY = floorY + 1;
    const poleTipX = holeX - 2;
    const poleTipY = floorY - 22 + Math.sin(nowSec * 2.4) * 1.1;
    g.strokeStyle = "#6c4830";
    g.lineWidth = 1.8;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(poleBaseX, poleBaseY);
    g.quadraticCurveTo(poleBaseX + 12, poleTipY - 2, poleTipX, poleTipY);
    g.stroke();

    // Fine fishing line down into the water hole
    g.strokeStyle = "rgba(218, 242, 255, 0.65)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(poleTipX, poleTipY);
    g.lineTo(holeX, holeY);
    g.stroke();

    // Tiny bobber floating in the hole
    const bobY = holeY + Math.sin(nowSec * 3.8) * 0.8;
    g.fillStyle = "#ff5a5f";
    g.beginPath();
    g.arc(holeX, bobY - 1, 2.2, Math.PI, 0, false);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(holeX, bobY - 1, 2.2, 0, Math.PI, false);
    g.fill();

    // Cute miniature wooden fish bucket beside the pole
    const bx = poleBaseX - 11;
    const by = floorY + 1;
    g.fillStyle = "#7c5338";
    g.beginPath();
    g.moveTo(bx - 5.5, by - 9);
    g.lineTo(bx + 5.5, by - 9);
    g.lineTo(bx + 4.3, by);
    g.lineTo(bx - 4.3, by);
    g.closePath();
    g.fill();
    // Little orange fish tail peeking out of the bucket!
    g.fillStyle = "#ff9d3b";
    g.beginPath();
    g.moveTo(bx + 1, by - 9);
    g.lineTo(bx + 5, by - 13);
    g.lineTo(bx - 1, by - 13.5);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawFairyFence(g, x1, x2, baseY, nowSec) {
    g.save();
    const posts = 3;
    const postH = 18;
    for (let p = 0; p < posts; p++) {
      const px = x1 + ((x2 - x1) * p) / (posts - 1);
      g.fillStyle = "#48352a";
      g.fillRect(px - 1.8, baseY - postH, 3.6, postH + 1);
      // Tiny snow cap atop each post
      g.fillStyle = "#e4f4ff";
      g.beginPath();
      g.arc(px, baseY - postH, 2.5, Math.PI, 0, false);
      g.fill();
    }
    // Delicate catenary string of twinkling warm fairy bulbs between posts
    g.strokeStyle = "rgba(32, 46, 68, 0.72)";
    g.lineWidth = 1;
    for (let s = 0; s < posts - 1; s++) {
      const ax = x1 + ((x2 - x1) * s) / (posts - 1);
      const bx = x1 + ((x2 - x1) * (s + 1)) / (posts - 1);
      const mx = (ax + bx) * 0.5;
      const topY = baseY - postH + 3;
      g.beginPath();
      g.moveTo(ax, topY);
      g.quadraticCurveTo(mx, topY + 7, bx, topY);
      g.stroke();
      for (let b = 1; b <= 4; b++) {
        const t = b / 5;
        const lx = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mx + t * t * bx;
        const ly = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * (topY + 7) + t * t * topY;
        const tw = 0.62 + 0.38 * Math.sin(nowSec * (partyMode ? 7.2 : 2.6) + s * 2.3 + b * 1.4);
        const col = partyMode
          ? (b % 3 === 0 ? `rgba(76, 245, 198, ${tw.toFixed(2)})` : (b % 3 === 1 ? `rgba(255, 206, 98, ${tw.toFixed(2)})` : `rgba(196, 134, 255, ${tw.toFixed(2)})`))
          : (b % 2 === 0 ? `rgba(255, 214, 118, ${tw.toFixed(2)})` : `rgba(148, 228, 255, ${tw.toFixed(2)})`);
        g.fillStyle = col;
        g.beginPath();
        g.arc(lx, ly + 1, 1.8, 0, Math.PI * 2);
        g.fill();
      }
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
    const sky = simSettings.skyTheme || "night";
    const spots = [];

    // 1. Soft distant snow dunes along the bottom edge
    g.fillStyle = sky === "day"
      ? "rgba(86, 134, 178, 0.56)"
      : (sky === "dawn" ? "rgba(62, 46, 86, 0.66)" : "rgba(20, 36, 62, 0.72)");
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
      spots.push({ kind: "pine", x: 38, y: floorY - 42, r: 30 });
      drawPineTree(g, 76, floorY + 2, 66, 34, nowSec + 1, false);
      drawIgloo(g, 134, floorY + 1, 0.95, nowSec);
      spots.push({ kind: "igloo", x: 134, y: floorY - 14, r: 30 });
      drawLantern(g, 184, floorY + 1, 60, nowSec);
      spots.push({ kind: "lantern", x: 184, y: floorY - 34, r: 24 });
      drawSnowRock(g, 14, floorY + 2, 16, 10);

      // Right margin grove (positioned cleanly around the floating playground dock)
      drawPineTree(g, viewW - 36, floorY + 2, 96, 48, nowSec + 2, true);
      spots.push({ kind: "pine", x: viewW - 36, y: floorY - 44, r: 30 });
      drawPineTree(g, viewW - 76, floorY + 2, 64, 34, nowSec + 3, false);
      drawSnowman(g, viewW - 118, floorY + 2, 0.92);
      spots.push({ kind: "snowman", x: viewW - 118, y: floorY - 22, r: 24 });
      drawIceCrystals(g, viewW - 156, floorY + 2, 0.95, nowSec);
      spots.push({ kind: "crystal", x: viewW - 156, y: floorY - 10, r: 18 });
      drawFairyFence(g, viewW - 266, viewW - 182, floorY + 1, nowSec);
    } else if (mediumScreen) {
      drawPineTree(g, 32, floorY + 2, 66, 34, nowSec, true);
      spots.push({ kind: "pine", x: 32, y: floorY - 30, r: 24 });
      drawIgloo(g, 82, floorY + 1, 0.75, nowSec);
      spots.push({ kind: "igloo", x: 82, y: floorY - 12, r: 25 });
      drawPineTree(g, viewW - 34, floorY + 2, 68, 34, nowSec + 1, true);
      spots.push({ kind: "pine", x: viewW - 34, y: floorY - 30, r: 24 });
      drawSnowman(g, viewW - 78, floorY + 2, 0.75);
      spots.push({ kind: "snowman", x: viewW - 78, y: floorY - 18, r: 22 });
    } else {
      // Compact mobile winter framing
      drawPineTree(g, 24, floorY + 2, 46, 24, nowSec, false);
      spots.push({ kind: "pine", x: 24, y: floorY - 22, r: 22 });
      drawPineTree(g, viewW - 24, floorY + 2, 48, 25, nowSec + 1, false);
      spots.push({ kind: "pine", x: viewW - 24, y: floorY - 22, r: 22 });
    }

    // Hand-crafted Arctic shoreline village details along the walking path (low-profile so cards stay 100% readable)
    if (viewW >= 720) {
      const signX = Math.max(226, viewW * 0.21);
      drawSignpost(g, signX, floorY + 1);
      drawSnowRock(g, viewW * 0.27, floorY + 2, 13, 8);
      drawPineTree(g, viewW * 0.295, floorY + 2, 34, 19, nowSec + 0.5, false);

      // Glowing Arctic ice crystals & warm cozy campfire near center
      drawIceCrystals(g, viewW * 0.495, floorY + 2, 0.85, nowSec + 1.2);
      spots.push({ kind: "crystal", x: viewW * 0.495, y: floorY - 10, r: 18 });

      const campX = viewW * 0.585;
      drawCampfire(g, campX, floorY + 1, nowSec);
      spots.push({ kind: "campfire", x: campX, y: floorY - 8, r: 24 });

      drawPineTree(g, viewW * 0.67, floorY + 2, 36, 20, nowSec + 1.5, true);
      drawSnowRock(g, viewW * 0.70, floorY + 2, 12, 7.5);
    }

    // 3. Sculpted multi-layer frosted snow ground shelf where penguins stroll
    const snowGrad = g.createLinearGradient(0, floorY - 5, 0, viewH);
    if (sky === "day") {
      snowGrad.addColorStop(0, "rgba(246, 252, 255, 0.97)");
      snowGrad.addColorStop(0.38, "rgba(212, 236, 252, 0.92)");
      snowGrad.addColorStop(1, "rgba(162, 202, 236, 0.88)");
    } else if (sky === "dawn") {
      snowGrad.addColorStop(0, "rgba(248, 238, 250, 0.92)");
      snowGrad.addColorStop(0.38, "rgba(204, 194, 232, 0.84)");
      snowGrad.addColorStop(1, "rgba(134, 134, 184, 0.78)");
    } else {
      snowGrad.addColorStop(0, "rgba(232, 246, 255, 0.92)");
      snowGrad.addColorStop(0.38, "rgba(182, 216, 246, 0.82)");
      snowGrad.addColorStop(1, "rgba(120, 162, 210, 0.76)");
    }

    g.fillStyle = snowGrad;
    g.beginPath();
    g.moveTo(0, viewH);
    g.lineTo(0, floorY - 1);
    g.bezierCurveTo(viewW * 0.18, floorY - 5.5, viewW * 0.34, floorY + 2, viewW * 0.5, floorY - 2);
    g.bezierCurveTo(viewW * 0.68, floorY - 5.5, viewW * 0.85, floorY + 2, viewW, floorY - 2);
    g.lineTo(viewW, viewH);
    g.closePath();
    g.fill();

    // Soft sculpted snowdrift shadow troughs across the foreground floor for rich depth
    g.fillStyle = sky === "day" ? "rgba(132, 178, 218, 0.24)" : "rgba(54, 92, 142, 0.22)";
    g.beginPath();
    g.moveTo(0, viewH);
    g.lineTo(0, floorY + 7);
    g.bezierCurveTo(viewW * 0.24, floorY + 2, viewW * 0.44, floorY + 11, viewW * 0.64, floorY + 4);
    g.bezierCurveTo(viewW * 0.80, floorY + 0, viewW * 0.92, floorY + 9, viewW, floorY + 5);
    g.lineTo(viewW, viewH);
    g.closePath();
    g.fill();

    // Embedded glossy Frozen Arctic Pond & clickable Ice-Fishing Hole right inside the snowbank!
    if (viewW >= 720) {
      const pondX = viewW * 0.39;
      drawFrozenPondAndFishing(g, pondX, floorY, nowSec);
      spots.push({ kind: "fishhole", x: pondX + 4, y: floorY - 4, r: 28 });
    }
    sceneryHotspots = spots;

    // Warm golden light pools reflected onto the snow under lanterns, igloo & campfire
    if (sky !== "day" && wideDesktop) {
      const warmPools = [
        { x: 134, r: 44, a: 0.20 },
        { x: 184, r: 48, a: lanternBoosted ? 0.34 : 0.22 },
        { x: viewW * 0.585, r: 50, a: 0.26 + campfireBoost * 0.14 }
      ];
      for (let wp = 0; wp < warmPools.length; wp++) {
        const pool = warmPools[wp];
        const pg = g.createRadialGradient(pool.x, floorY + 3, 2, pool.x, floorY + 3, pool.r);
        pg.addColorStop(0, `rgba(255, 198, 96, ${pool.a.toFixed(2)})`);
        pg.addColorStop(1, "rgba(255, 198, 96, 0)");
        g.fillStyle = pg;
        g.beginPath();
        g.ellipse(pool.x, floorY + 4, pool.r, 8.5, 0, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Dainty penguin footprints pressed softly along the snow walking trail
    if (viewW >= 540) {
      g.fillStyle = sky === "day" ? "rgba(116, 162, 206, 0.32)" : "rgba(74, 114, 164, 0.34)";
      const steps = Math.floor(viewW / 68);
      for (let st = 1; st < steps; st++) {
        const fx = st * 68 + ((st * 19) % 23) - 10;
        // Skip footprints inside the frozen pond patch
        if (viewW >= 720 && Math.abs(fx - viewW * 0.39) < 82) continue;
        const fy = floorY + 3.5 + (st % 2 === 0 ? -1.4 : 2.1);
        g.beginPath();
        g.ellipse(fx, fy, 3.1, 1.35, st % 2 === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.ellipse(fx + 5.5, fy + 1.1, 2.9, 1.3, st % 2 === 0 ? 0.15 : -0.15, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Crisp moonlit / aurora-tinted frost rim across the snow ridge
    const rimGrad = g.createLinearGradient(0, floorY, viewW, floorY);
    if (partyMode) {
      rimGrad.addColorStop(0, "rgba(134, 255, 224, 0.88)");
      rimGrad.addColorStop(0.5, "rgba(196, 232, 255, 0.92)");
      rimGrad.addColorStop(1, "rgba(222, 176, 255, 0.88)");
    } else if (sky === "dawn") {
      rimGrad.addColorStop(0, "rgba(255, 228, 232, 0.82)");
      rimGrad.addColorStop(0.5, "rgba(255, 244, 236, 0.88)");
      rimGrad.addColorStop(1, "rgba(232, 218, 255, 0.82)");
    } else {
      rimGrad.addColorStop(0, "rgba(226, 248, 255, 0.78)");
      rimGrad.addColorStop(0.5, "rgba(252, 255, 255, 0.92)");
      rimGrad.addColorStop(1, "rgba(202, 238, 255, 0.78)");
    }
    g.strokeStyle = rimGrad;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, floorY - 1);
    g.bezierCurveTo(viewW * 0.18, floorY - 5.5, viewW * 0.34, floorY + 2, viewW * 0.5, floorY - 2);
    g.bezierCurveTo(viewW * 0.68, floorY - 5.5, viewW * 0.85, floorY + 2, viewW, floorY - 2);
    g.stroke();

    // Twinkling microscopic diamond frost glints catching starlight on the snow surface!
    const glintCount = isCompactViewport ? 7 : 18;
    for (let gl = 0; gl < glintCount; gl++) {
      const gx = ((gl * 137.5) % Math.max(200, viewW - 40)) + 20;
      const gy = floorY + 1 + ((gl * 43) % 9);
      const pulse = Math.pow((Math.sin(nowSec * 2.4 + gl * 1.9) + 1) * 0.5, 3.2);
      if (pulse < 0.22) continue;
      const len = 2.4 + pulse * 3.2;
      g.fillStyle = `rgba(255, 255, 255, ${(pulse * 0.92).toFixed(2)})`;
      g.fillRect(gx - len * 0.5, gy - 0.45, len, 0.9);
      g.fillRect(gx - 0.45, gy - len * 0.5, 0.9, len);
    }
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
    } else if (p.emote === "crown") {
      // Gleaming miniature golden royal salute crown!
      ctx.shadowColor = "rgba(255, 206, 72, 0.78)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = "#ffd658";
      ctx.strokeStyle = "#9c630e";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx - 7.5, y + 4);
      ctx.lineTo(cx - 8.5, y - 3.5);
      ctx.lineTo(cx - 3.5, y + 0.2);
      ctx.lineTo(cx, y - 5.8);
      ctx.lineTo(cx + 3.5, y + 0.2);
      ctx.lineTo(cx + 8.5, y - 3.5);
      ctx.lineTo(cx + 7.5, y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tiny crimson jewel in crown center
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.arc(cx, y + 1.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawNameplate(p, cx, topY) {
    if (p.hoverAlpha <= 0.03) return;
    const isLeg = Boolean(p.isLegendary);
    const tempLabel = isLeg ? "Legendary" : (TEMPERAMENTS[p.temperament]?.label || p.temperament);
    const text = isLeg ? `👑 ${p.name} · ${tempLabel}` : `${p.name} · ${tempLabel}`;

    ctx.save();
    ctx.globalAlpha = p.hoverAlpha;
    ctx.font = isLeg
      ? "700 11.8px 'Plus Jakarta Sans', 'Segoe UI', sans-serif"
      : "600 11.5px 'Plus Jakarta Sans', 'Segoe UI', sans-serif";
    const textW = ctx.measureText(text).width;
    const padX = isLeg ? 11 : 9;
    const dotSpace = isLeg ? 0 : 11;
    const pillW = textW + padX * 2 + dotSpace;
    const pillH = isLeg ? 25 : 23;
    const px = Math.max(8, Math.min(viewW - pillW - 8, cx - pillW / 2));
    const py = Math.max(68, topY - (isLeg ? 34 : 30));

    // Frosted pill background (obsidian-gold mythic plaque for the One Legendary King)
    if (isLeg) {
      ctx.shadowColor = "rgba(255, 198, 72, 0.52)";
      ctx.shadowBlur = 14;
      const bgGrad = ctx.createLinearGradient(px, py, px + pillW, py + pillH);
      bgGrad.addColorStop(0, "rgba(38, 26, 12, 0.94)");
      bgGrad.addColorStop(1, "rgba(20, 15, 30, 0.94)");
      ctx.fillStyle = bgGrad;
      ctx.strokeStyle = "rgba(255, 214, 102, 0.82)";
      ctx.lineWidth = 1.4;
    } else {
      ctx.fillStyle = "rgba(10, 17, 32, 0.9)";
      ctx.strokeStyle = "rgba(176, 218, 255, 0.28)";
      ctx.lineWidth = 1;
    }
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (!isLeg) {
      // Live mood dot
      const moodColor = p.mood >= 32
        ? "#ff6296"
        : (p.mood >= 10 ? "#48d994" : (p.mood > -15 ? "#5ecaff" : "#ff635b"));
      ctx.fillStyle = moodColor;
      ctx.beginPath();
      ctx.arc(px + padX + 3, py + pillH / 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Label
    ctx.fillStyle = isLeg ? "#fff0be" : "#eef6ff";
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

  function drawPortals(nowSec) {
    if (!portalPair) return;
    const fade = portalPair.life < 2 ? Math.max(0, portalPair.life / 2) : 1;
    [portalPair.a, portalPair.b].forEach((pt) => {
      const cx = pt.x;
      const cy = pt.y - 26;
      const pulse = 1 + Math.sin(nowSec * 5 + pt.phase) * 0.06;
      ctx.save();
      ctx.globalAlpha = fade;

      // Ambient outer glow
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
      glow.addColorStop(0, pt.glow);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 26 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep dark vortex core
      ctx.fillStyle = "rgba(6, 12, 26, 0.72)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13 * pulse, 23 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shimmering inner swirl ring
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -(nowSec * 28 + pt.phase * 4);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 9.5 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Bright portal rim
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 14 * pulse, 24 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    });
  }

  function drawSnowCap() {
    if (isCompactViewport || REDUCED_MOTION || !simSettings.walkOnCards) return;

    // 1. Dynamic interactive snow cap on the Hero Live Preview window
    const showcase = cachedSurfaces.find((s) => s.isShowcase);
    if (showcase && showcase.top >= topbarSafeY && showcase.top <= viewH - 40) {
      let maxH = 0;
      for (let i = 0; i < SNOW_CAP_BINS; i++) {
        if (snowCapHeights[i] > maxH) maxH = snowCapHeights[i];
      }
      if (maxH >= 0.35) {
        const span = showcase.right - showcase.left;
        const step = span / (SNOW_CAP_BINS - 1);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(showcase.left, showcase.top + 1);
        for (let i = 0; i < SNOW_CAP_BINS; i++) {
          const px = showcase.left + i * step;
          const py = showcase.top - snowCapHeights[i];
          if (i === 0) {
            ctx.lineTo(px, py);
          } else {
            const prevX = showcase.left + (i - 1) * step;
            const prevY = showcase.top - snowCapHeights[i - 1];
            ctx.quadraticCurveTo(prevX, prevY, (prevX + px) * 0.5, (prevY + py) * 0.5);
          }
        }
        ctx.lineTo(showcase.right, showcase.top + 1);
        ctx.closePath();
        ctx.fillStyle = "rgba(232, 245, 255, 0.82)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Delicate sculpted Arctic frost-snow ledges & tiny crystal icicle glints on all walkable cards
    if (!snowEnabled) return;
    ctx.save();
    for (let s = 0; s < cachedSurfaces.length; s++) {
      const surf = cachedSurfaces[s];
      if (surf.isShowcase) continue;
      if (surf.top < topbarSafeY || surf.top > viewH - 36) continue;
      const span = surf.right - surf.left;
      if (span < 120) continue;

      const y = surf.top + 0.5;
      const seed = (surf.id + 1) * 1.37;

      // Soft undulating snow-frost pillows resting delicately along the walkable top edge
      const driftGrad = ctx.createLinearGradient(surf.left, y - 4, surf.left, y + 2);
      driftGrad.addColorStop(0, "rgba(244, 251, 255, 0.86)");
      driftGrad.addColorStop(1, "rgba(182, 222, 252, 0.34)");
      ctx.fillStyle = driftGrad;

      // Left corner snow pillow
      const lLen = Math.min(86, span * 0.20);
      ctx.beginPath();
      ctx.moveTo(surf.left + 2, y + 0.5);
      ctx.quadraticCurveTo(surf.left + lLen * 0.34, y - 4.4, surf.left + lLen * 0.72, y - 2.2);
      ctx.quadraticCurveTo(surf.left + lLen * 0.92, y - 0.6, surf.left + lLen, y + 0.5);
      ctx.closePath();
      ctx.fill();

      // Right corner snow pillow
      const rLen = Math.min(78, span * 0.18);
      ctx.beginPath();
      ctx.moveTo(surf.right - 2, y + 0.5);
      ctx.quadraticCurveTo(surf.right - rLen * 0.32, y - 4.0, surf.right - rLen * 0.7, y - 2.0);
      ctx.quadraticCurveTo(surf.right - rLen * 0.9, y - 0.5, surf.right - rLen, y + 0.5);
      ctx.closePath();
      ctx.fill();

      // Gentle mid-card snow crest accent (offset subtly per card so each block feels organic)
      const midFrac = 0.36 + ((surf.id * 0.17) % 0.28);
      const midX = surf.left + span * midFrac;
      const midW = Math.min(64, span * 0.14);
      ctx.beginPath();
      ctx.moveTo(midX - midW * 0.5, y + 0.5);
      ctx.quadraticCurveTo(midX - midW * 0.12, y - 3.2, midX + midW * 0.16, y - 2.4);
      ctx.quadraticCurveTo(midX + midW * 0.38, y - 1.2, midX + midW * 0.5, y + 0.5);
      ctx.closePath();
      ctx.fill();

      // Subtle translucent crystal icicle teardrops hanging near the outer corners
      const icicles = [
        { x: surf.left + 12, h: 6.5 + (seed % 2.4) },
        { x: surf.left + 21, h: 4.0 + ((seed * 2) % 1.8) },
        { x: surf.right - 14, h: 6.0 + ((seed * 3) % 2.2) },
        { x: surf.right - 23, h: 3.8 + ((seed * 4) % 1.6) }
      ];
      ctx.fillStyle = "rgba(188, 232, 255, 0.54)";
      for (let ic = 0; ic < icicles.length; ic++) {
        const it = icicles[ic];
        ctx.beginPath();
        ctx.moveTo(it.x - 1.7, y + 0.5);
        ctx.lineTo(it.x + 1.7, y + 0.5);
        ctx.lineTo(it.x, y + 0.5 + it.h);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  const ROLE_WALKER_SHEET = {
    Santa: "santaWalker",
    Sleepy: "sleepyWalker",
    King: "kingWalker",
    Chef: "chefWalker",
    DJ: "djWalker",
    Baby: "babyWalker"
  };

  function getSheetKeyForPenguin(p) {
    if (p.state === "floater") return "floater";
    if (p.state === "faller") return "faller";
    if (p.state === "thrown" || p.state === "grabbed") return "tumbler";
    if (p.state === "climber") {
      if (p.role === "Santa") return "santaClimber";
      if (p.role === "Sleepy") return "sleepyClimber";
      return "climber";
    }
    return ROLE_WALKER_SHEET[p.role] || "walker";
  }

  function renderColony(nowSec) {
    ctx.clearRect(0, 0, viewW, viewH);

    // Subtle snow accumulation along top of the Live Preview bar (desktop only)
    drawSnowCap();

    // Draw Twin Portals, trampolines & fishes
    drawPortals(nowSec);
    for (let i = 0; i < trampolines.length; i++) {
      drawTrampoline(trampolines[i]);
    }
    for (let i = 0; i < fishes.length; i++) {
      drawFish(fishes[i]);
    }

    // Draw penguins using active theme sprite set (SmoothHD EPX 2x vs authentic Classic 32px pixel art)
    if (spritesReady) {
      const spriteAlpha = Math.max(0.2, Math.min(1, simSettings.opacity / 100));
      const activeSet = getActiveSprites();
      const isClassic = simSettings.themeStyle === "Classic";
      ctx.imageSmoothingEnabled = !isClassic;
      if (!isClassic) ctx.imageSmoothingQuality = "high";
      for (let i = 0; i < penguins.length; i++) {
        const p = penguins[i];
        const sheetKey = getSheetKeyForPenguin(p);
        const sheet = activeSet[sheetKey] || activeSet.walker || sprites[sheetKey] || sprites.walker;
        if (!sheet) continue;

        const frameIdx = Math.floor(p.frame) % sheet.frames;
        const dirRow = sheet.dirs > 1 ? (p.dir === 1 ? 1 : 0) : 0;
        const drawW = p.size;
        const drawH = Math.round(p.size * (sheet.fh / sheet.fw));
        const drawX = Math.round(p.x - drawW * 0.5);
        const drawY = Math.round(p.y - drawH + p.hopOffset + 3);
        const topAnchorY = Math.round(p.y - p.size + p.hopOffset);

        ctx.save();
        ctx.globalAlpha = spriteAlpha;

        // Ground contact shadow (or shimmering royal golden seal for the One Legendary King)
        if (p.state === "walker" || p.state === "nap") {
          if (p.isLegendary) {
            const sealPulse = 0.88 + 0.12 * Math.sin(nowSec * 4.2);
            const sealGrad = ctx.createRadialGradient(p.x, p.y + 1, 2, p.x, p.y + 1, p.size * 0.56);
            sealGrad.addColorStop(0, "rgba(255, 224, 118, 0.55)");
            sealGrad.addColorStop(0.55, "rgba(255, 178, 52, 0.24)");
            sealGrad.addColorStop(1, "rgba(255, 178, 52, 0)");
            ctx.fillStyle = sealGrad;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 1, p.size * 0.56 * sealPulse, 6.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 224, 128, 0.55)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 1, p.size * 0.36 * sealPulse, 3.8, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = "rgba(3, 8, 20, 0.36)";
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 1, p.size * 0.28, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Legendary King radiant golden-solar aura, celestial sunbeams & back orbiting motes
        const centerX = drawX + drawW * 0.5;
        const centerY = drawY + drawH * 0.54;
        if (p.isLegendary) {
          const pulse = 0.90 + 0.10 * Math.sin(nowSec * 3.4);
          const auraR = p.size * 0.98 * pulse;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          // Radiant warm gold halo
          const auraGrad = ctx.createRadialGradient(centerX, centerY, p.size * 0.08, centerX, centerY, auraR);
          auraGrad.addColorStop(0, "rgba(255, 250, 212, 0.52)");
          auraGrad.addColorStop(0.38, "rgba(255, 204, 72, 0.34)");
          auraGrad.addColorStop(0.72, "rgba(255, 146, 38, 0.14)");
          auraGrad.addColorStop(1, "rgba(255, 146, 38, 0)");
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(centerX, centerY, auraR, 0, Math.PI * 2);
          ctx.fill();

          // 6 slowly rotating golden sunbeams behind the King
          ctx.translate(centerX, centerY - 2);
          ctx.rotate(nowSec * 0.42);
          for (let ray = 0; ray < 6; ray++) {
            ctx.rotate(Math.PI / 3);
            const rayLen = p.size * (0.78 + 0.12 * Math.sin(nowSec * 2.8 + ray));
            const rayGrad = ctx.createLinearGradient(0, 0, rayLen, 0);
            rayGrad.addColorStop(0, "rgba(255, 232, 136, 0.32)");
            rayGrad.addColorStop(1, "rgba(255, 200, 72, 0)");
            ctx.fillStyle = rayGrad;
            ctx.beginPath();
            ctx.moveTo(0, -1.6);
            ctx.lineTo(rayLen, -5.5);
            ctx.lineTo(rayLen, 5.5);
            ctx.lineTo(0, 1.6);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Back-half of 3D orbiting golden stardust motes
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let m = 0; m < 3; m++) {
            const ang = nowSec * 2.2 + (Math.PI * 2 * m) / 3;
            if (Math.sin(ang) >= 0) continue;
            const mx = centerX + Math.cos(ang) * (p.size * 0.56);
            const my = centerY + Math.sin(ang) * (p.size * 0.24) - 4;
            ctx.fillStyle = m === 0 ? "#fffbe0" : "#ffd664";
            ctx.beginPath();
            ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Warm golden inner rim glow on the King's sprite
          ctx.shadowColor = "rgba(255, 206, 78, 0.92)";
          ctx.shadowBlur = 16;
        }

        ctx.drawImage(
          sheet.img,
          frameIdx * sheet.fw,
          dirRow * sheet.fh,
          sheet.fw,
          sheet.fh,
          drawX,
          drawY,
          drawW,
          drawH
        );

        // Front-half orbiting motes + animated 4-point diamond crown glint
        if (p.isLegendary) {
          ctx.shadowBlur = 0;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          for (let m = 0; m < 3; m++) {
            const ang = nowSec * 2.2 + (Math.PI * 2 * m) / 3;
            if (Math.sin(ang) < 0) continue;
            const mx = centerX + Math.cos(ang) * (p.size * 0.56);
            const my = centerY + Math.sin(ang) * (p.size * 0.24) - 4;
            const moteGrad = ctx.createRadialGradient(mx, my, 0, mx, my, 7);
            moteGrad.addColorStop(0, "rgba(255, 253, 232, 0.96)");
            moteGrad.addColorStop(0.45, "rgba(255, 206, 82, 0.58)");
            moteGrad.addColorStop(1, "rgba(255, 206, 82, 0)");
            ctx.fillStyle = moteGrad;
            ctx.beginPath();
            ctx.arc(mx, my, 7, 0, Math.PI * 2);
            ctx.fill();
          }

          // Twinkling 4-point diamond shine directly off his golden crown
          const glintCycle = (Math.sin(nowSec * 4.4) + 1) * 0.5;
          const glintStrength = Math.pow(glintCycle, 2.2);
          if (glintStrength > 0.08) {
            const crownX = centerX + (p.dir === 1 ? 2 : -2);
            const crownY = drawY + drawH * 0.14;
            const sLen = 6 + 9 * glintStrength;
            ctx.translate(crownX, crownY);
            ctx.rotate(nowSec * 0.55);
            ctx.globalAlpha = spriteAlpha * (0.45 + 0.55 * glintStrength);
            ctx.fillStyle = "#fffef4";
            for (let axis = 0; axis < 2; axis++) {
              ctx.beginPath();
              ctx.moveTo(-sLen, 0);
              ctx.quadraticCurveTo(0, -1.6, sLen, 0);
              ctx.quadraticCurveTo(0, 1.6, -sLen, 0);
              ctx.fill();
              ctx.rotate(Math.PI * 0.5);
            }
          }
          ctx.restore();
        }
        ctx.restore();

        drawEmote(p, p.x, topAnchorY);
        drawNameplate(p, p.x, topAnchorY);
      }
      ctx.imageSmoothingEnabled = true;
    }

    // Draw expanding golden royal summon shockwave rings
    if (royalRings.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < royalRings.length; i++) {
        const rg = royalRings[i];
        const t = Math.max(0, Math.min(1, 1 - rg.life / rg.maxLife));
        const ease = 1 - Math.pow(1 - t, 3);
        const curR = rg.r + (rg.maxR - rg.r) * ease;
        const ringAlpha = (1 - t) * (1 - t);
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.strokeStyle = "#ffe082";
        ctx.lineWidth = Math.max(1, 3.8 * (1 - t));
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
        ctx.stroke();

        const glow = ctx.createRadialGradient(rg.x, rg.y, Math.max(1, curR - 14), rg.x, rg.y, curR + 10);
        glow.addColorStop(0, "rgba(255, 206, 78, 0)");
        glow.addColorStop(0.55, "rgba(255, 218, 108, 0.38)");
        glow.addColorStop(1, "rgba(255, 206, 78, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, curR + 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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
    return Boolean(target.closest(
      "a, button, input, textarea, select, label, summary, [role='button'], [role='tab'], .fluent-options, .penguin-ctx-menu, .wp-modal, .playground-dock"
    ));
  }

  const touchHold = {
    timer: null,
    penguin: null,
    startX: 0,
    startY: 0,
    fired: false
  };

  function cancelTouchHold() {
    if (touchHold.timer) {
      window.clearTimeout(touchHold.timer);
      touchHold.timer = null;
    }
    touchHold.penguin = null;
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

  let iglooSpawnIdx = 0;
  function hitTestSceneryProp(x, y) {
    if (!simSettings.enableScenery) return null;
    for (let i = 0; i < sceneryHotspots.length; i++) {
      const sp = sceneryHotspots[i];
      if (Math.hypot(x - sp.x, y - sp.y) <= sp.r) return sp;
    }
    return null;
  }

  function activateSceneryProp(prop) {
    const floorY = getFloorY();
    if (prop.kind === "igloo") {
      iglooPulse = 1.0;
      sceneryDirty = true;
      const cozyRoles = ["Sleepy", "Baby", "Santa"];
      const role = cozyRoles[iglooSpawnIdx++ % cozyRoles.length];
      if (penguins.length >= MAX_PENGUINS) {
        const evIdx = penguins.findIndex((x) => !x.isLegendary);
        if (evIdx >= 0) penguins.splice(evIdx, 1);
        else penguins.shift();
      }
      const p = createPenguin({
        role,
        rolePinned: true,
        temperament: role === "Sleepy" ? "Chill" : "Cuddly",
        x: prop.x + 14,
        y: floorY,
        initialState: "walker",
        initialEmote: "heart",
        highlightName: true
      });
      p.surfaceId = -1;
      p.dir = 1;
      p.hopVy = -140;
      penguins.push(p);
      simSettings.penguinCount = penguins.length;
      spawnSparkles(prop.x + 12, floorY - 12, "#ffcb6b", 10);
      playChirp(520, 880, 0.1);
      updateCounter();
      notifyChange();
      showSimToast(`🏠 ${p.name} waddled out of the cozy igloo!`);
    } else if (prop.kind === "snowman") {
      snowmanBounce = 1.0;
      sceneryDirty = true;
      spawnSparkles(prop.x, prop.y - 6, "#eef8ff", 14);
      spawnSparkles(prop.x, prop.y - 12, "#ff8b2b", 4);
      for (let i = 0; i < penguins.length; i++) {
        const p = penguins[i];
        if (p.surfaceId === -1 && Math.abs(p.x - prop.x) < 260) {
          p.dir = prop.x >= p.x ? 1 : 0;
          showEmote(p, "curious", 1.5);
        }
      }
      playChirp(660, 980, 0.08);
      showSimToast("⛄ Snowman snow puff!");
    } else if (prop.kind === "lantern") {
      lanternBoosted = !lanternBoosted;
      sceneryDirty = true;
      spawnSparkles(prop.x, prop.y - 18, "#ffd478", 10);
      playChirp(lanternBoosted ? 480 : 620, lanternBoosted ? 760 : 440, 0.09);
      showSimToast(lanternBoosted ? "🏮 Cozy lantern glow boosted!" : "🏮 Lantern returned to soft glow");
    } else if (prop.kind === "pine") {
      for (let k = 0; k < 12; k++) {
        particles.push({
          x: prop.x + (-18 + Math.random() * 36),
          y: prop.y + (-20 + Math.random() * 24),
          vx: -28 + Math.random() * 56,
          vy: -24 - Math.random() * 30,
          life: 0.75 + Math.random() * 0.45,
          maxLife: 1.2,
          color: "#e6f5ff",
          r: 1.6 + Math.random() * 1.6
        });
      }
      playChirp(740, 520, 0.08);
      showSimToast("🌲 Shook snow from the Nordic pine!");
    } else if (prop.kind === "crystal") {
      spawnSparkles(prop.x, prop.y - 8, "#8be2ff", 11);
      playChirp(880, 1420, 0.11);
      showSimToast("💎 Arctic ice crystal chime!");
    } else if (prop.kind === "fishhole") {
      fishHoleRipple = 1.0;
      sceneryDirty = true;
      spawnSparkles(prop.x, floorY - 4, "#9ce8ff", 12);
      dropFish(prop.x + (-18 + Math.random() * 36), Math.max(topbarSafeY + 20, floorY - 78));
      playChirp(520, 1020, 0.11);
      showSimToast("🎣 Reeled in a fresh Arctic Fish Snack!");
    } else if (prop.kind === "campfire") {
      campfireBoost = 1.0;
      sceneryDirty = true;
      spawnSparkles(prop.x, floorY - 12, "#ffaa3c", 14);
      spawnSparkles(prop.x, floorY - 16, "#ffe47a", 8);
      for (let i = 0; i < penguins.length; i++) {
        const p = penguins[i];
        if (p.surfaceId === -1 && Math.abs(p.x - prop.x) < 260) {
          p.mood = Math.min(50, p.mood + 14);
          p.hopVy = -105;
          showEmote(p, "heart", 1.8);
        }
      }
      playChirp(380, 620, 0.11);
      showSimToast("🔥 Stoked the Arctic campfire — cozy colony!");
    }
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

    if (touchHold.timer) {
      if (Math.hypot(nx - touchHold.startX, ny - touchHold.startY) > 10) {
        cancelTouchHold();
      }
    }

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
      const propHit = (!overUi && !isCompactViewport) ? hitTestSceneryProp(nx, ny) : null;
      if (propHit) {
        document.body.style.cursor = "pointer";
      } else if (
        document.body.style.cursor === "grab" ||
        document.body.style.cursor === "grabbing" ||
        document.body.style.cursor === "pointer"
      ) {
        document.body.style.cursor = "";
      }
    }
  }, { passive: true });

  // Double-click open night/dawn sky to launch a wish shooting star from that spot!
  window.addEventListener("dblclick", (e) => {
    if (REDUCED_MOTION || simSettings.skyTheme === "day" || isInteractiveTarget(e.target)) return;
    if (e.target && e.target.closest && e.target.closest("article, .glass-card, .story-card, .story-epigraph, .story-timeline, .download-banner, .showcase-window, .faq-item, .site-footer, p, h1, h2, h3, li, td, th, code, pre")) {
      return;
    }
    if (hitTestPenguin(e.clientX, e.clientY) || hitTestSceneryProp(e.clientX, e.clientY)) return;
    if (window.getSelection) {
      const sel = window.getSelection();
      if (sel) sel.removeAllRanges();
    }
    const fromLeft = e.clientX < viewW * 0.62;
    const angle = fromLeft ? (0.30 + Math.random() * 0.22) : (Math.PI - 0.30 - Math.random() * 0.22);
    spawnShootingStar(true, {
      x: e.clientX,
      y: e.clientY,
      fromLeft,
      angle,
      bolide: true
    });
    playChirp(820, 1420, 0.11);
    for (let i = 0; i < Math.min(3, penguins.length); i++) {
      showEmote(penguins[i], i === 0 ? "heart" : "sparkle", 1.5);
    }
    if (!skyWishToastShown) {
      skyWishToastShown = true;
      showSimToast("🌠 Make a wish! Double-click open sky anytime");
    }
  });

  window.addEventListener("pointerdown", (e) => {
    if (!simSettings.interactiveMouse || e.button !== 0 || isInteractiveTarget(e.target)) return;
    const hit = hitTestPenguin(e.clientX, e.clientY);
    if (!hit) {
      const prop = hitTestSceneryProp(e.clientX, e.clientY);
      if (prop) {
        activateSceneryProp(prop);
      }
      return;
    }

    // On touch screens, quick tap hops playfully (without blocking scroll) while a 450ms long-press opens the Fluent penguin menu!
    if (e.pointerType === "touch") {
      cancelTouchHold();
      touchHold.penguin = hit;
      touchHold.startX = e.clientX;
      touchHold.startY = e.clientY;
      touchHold.fired = false;
      touchHold.timer = window.setTimeout(() => {
        touchHold.timer = null;
        if (!touchHold.penguin) return;
        touchHold.fired = true;
        if (typeof navigator.vibrate === "function") {
          try { navigator.vibrate(18); } catch { /* ignore */ }
        }
        if (typeof openContextMenuForPenguin === "function") {
          openContextMenuForPenguin(touchHold.penguin, touchHold.startX, touchHold.startY);
        }
        touchHold.penguin = null;
      }, 450);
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
    if (e.pointerType === "touch") {
      const heldPenguin = touchHold.penguin;
      const didFireMenu = touchHold.fired;
      cancelTouchHold();
      if (heldPenguin && !didFireMenu && Math.hypot(e.clientX - touchHold.startX, e.clientY - touchHold.startY) <= 12) {
        heldPenguin.hopVy = -165;
        heldPenguin.highlightTimer = 2.6;
        if (simSettings.enablePersonalities && heldPenguin.temperament === "Grumpy") {
          heldPenguin.mood = Math.max(-45, heldPenguin.mood - 8);
          showEmote(heldPenguin, "angry", 1.5);
          playChirp(250, 180, 0.09);
        } else {
          heldPenguin.mood = Math.min(50, heldPenguin.mood + 10);
          showEmote(heldPenguin, heldPenguin.temperament === "Cuddly" ? "heart" : "sparkle", 1.5);
          spawnSparkles(heldPenguin.x, heldPenguin.y - heldPenguin.size * 0.6, "#74d3ff", 5);
          playChirp(580, 880, 0.08);
        }
      }
      return;
    }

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

  window.addEventListener("pointercancel", cancelTouchHold, { passive: true });

  window.addEventListener("pointerleave", () => {
    pointer.active = false;
    pointer.hoveredPenguin = null;
  });

  // Zero-lag synchronous repaint on scroll so card-anchored penguins & toys stay pixel-locked
  window.addEventListener("scroll", () => {
    refreshSurfaces(false);
    if (spritesReady && !document.hidden) {
      renderColony(performance.now() / 1000);
    }
  }, { passive: true });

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
        stepPortals(dt);
        stepSnowCap(dt);
        stepPenguins(dt);
        stepParticles(dt);
        renderColony(nowSec);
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
        surfacesLayoutDirty = true;
        if (showcaseFooter) {
          showcaseFooter.innerHTML = isOptions
            ? "Live Interactive Demo — tweak any slider, preset, or Colony Roster entry to control the penguins roaming this page!"
            : "Click inside the preview to drop a Fish Snack, or pet, drag, right-click (long-press on mobile) any penguin. Keys: <code>F</code> Fish · <code>T</code> Trampoline · <code>P</code> Portals · <code>S</code> Snow · <code>Space</code> Pause";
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

    // Playground Dock & Collapsible Mobile Toys Drawer
    const dockEl = document.getElementById("playground-dock");
    const mobileToggleBtn = document.getElementById("btn-mobile-toys-toggle");
    const railToggleBtn = document.getElementById("btn-rail-collapse");

    if (railToggleBtn && dockEl) {
      railToggleBtn.addEventListener("click", () => {
        const collapsed = dockEl.classList.toggle("is-collapsed");
        railToggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
        railToggleBtn.innerHTML = collapsed
          ? '<span aria-hidden="true">‹</span>'
          : '<span aria-hidden="true">›</span>';
      });
    }

    function closeMobileDock() {
      if (!dockEl || !mobileToggleBtn) return;
      dockEl.classList.remove("is-open");
      mobileToggleBtn.setAttribute("aria-expanded", "false");
    }

    if (mobileToggleBtn && dockEl) {
      mobileToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = !dockEl.classList.contains("is-open");
        dockEl.classList.toggle("is-open", open);
        mobileToggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.addEventListener("click", (e) => {
        if (dockEl.classList.contains("is-open") && !dockEl.contains(e.target)) {
          closeMobileDock();
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeMobileDock();
      });
    }

    const dropFishBtn = document.getElementById("btn-drop-fish");
    if (dropFishBtn) {
      dropFishBtn.addEventListener("click", () => {
        dropFish(100 + Math.random() * Math.max(120, viewW - 200), Math.max(90, viewH * 0.25));
        if (isCompactViewport) closeMobileDock();
      });
    }

    const dropTrampBtn = document.getElementById("btn-drop-trampoline");
    if (dropTrampBtn) {
      dropTrampBtn.addEventListener("click", () => {
        dropTrampoline(120 + Math.random() * Math.max(120, viewW - 240), Math.max(120, viewH * 0.42));
        if (isCompactViewport) closeMobileDock();
      });
    }

    const spawnPortalsBtn = document.getElementById("btn-spawn-portals");
    if (spawnPortalsBtn) {
      spawnPortalsBtn.addEventListener("click", () => {
        spawnPortals();
        if (isCompactViewport) closeMobileDock();
      });
    }

    const addPenguinBtn = document.getElementById("btn-add-penguin");
    if (addPenguinBtn) {
      addPenguinBtn.addEventListener("click", () => {
        if (penguins.length >= MAX_PENGUINS) {
          penguins.shift();
        }
        const p = createPenguin({
          x: 60 + Math.random() * Math.max(100, viewW - 120),
          y: 66,
          initialState: "floater",
          highlightName: true
        });
        penguins.push(p);
        simSettings.penguinCount = penguins.length;
        updateCounter();
        notifyChange();
        if (isCompactViewport) closeMobileDock();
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

    // Day / Dawn / Polar Night Sky Switchers (Topbar + Mobile Drawer)
    const skyBtns = document.querySelectorAll("[data-sky-cycle]");
    function syncSkyButtons() {
      const meta = SKY_THEMES.find((t) => t.key === simSettings.skyTheme) || SKY_THEMES[0];
      skyBtns.forEach((btn) => {
        const ico = btn.querySelector("[data-sky-icon]");
        const lbl = btn.querySelector("[data-sky-label]");
        if (ico) ico.textContent = meta.icon;
        if (lbl) lbl.textContent = meta.short;
        btn.title = `Sky: ${meta.label} (click to switch)`;
      });
    }
    skyBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        cycleSkyTheme();
      });
    });
    listeners.add(syncSkyButtons);
    syncSkyButtons();

    // Custom Themes Showcase live style toggle buttons + 3.5x magnified comparison loupes
    const themeSwitchBtns = document.querySelectorAll("[data-theme-switch]");
    function syncThemeSwitchButtons() {
      themeSwitchBtns.forEach((btn) => {
        const active = btn.getAttribute("data-theme-switch") === simSettings.themeStyle;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    themeSwitchBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const style = btn.getAttribute("data-theme-switch");
        if (style) {
          applySettings({ themeStyle: style });
          showSimToast(style === "Classic"
            ? "👾 Classic (32px Pixel Art) active across all penguins!"
            : "✨ SmoothHD (EPX 2×) active across all penguins!");
        }
      });
    });
    listeners.add(syncThemeSwitchButtons);
    syncThemeSwitchButtons();

    // Synchronized 3.5x magnified live SmoothHD vs Classic comparison canvases
    const cmpHdCanvas = document.getElementById("theme-cmp-hd");
    const cmpClassicCanvas = document.getElementById("theme-cmp-classic");
    const cmpRoleBtns = document.querySelectorAll("[data-cmp-sheet]");
    if (cmpHdCanvas && cmpClassicCanvas) {
      const hdCtx = cmpHdCanvas.getContext("2d");
      const clCtx = cmpClassicCanvas.getContext("2d");
      let cmpSheetKey = "kingWalker";
      let cmpVisible = true;
      let cmpFrame = 0;
      let cmpLast = performance.now();

      cmpRoleBtns.forEach((b) => {
        b.addEventListener("click", () => {
          const key = b.getAttribute("data-cmp-sheet");
          if (!key) return;
          cmpSheetKey = key;
          cmpRoleBtns.forEach((x) => x.classList.toggle("is-active", x === b));
        });
      });

      if (typeof IntersectionObserver !== "undefined") {
        const cmpCard = cmpHdCanvas.closest(".theme-compare") || cmpHdCanvas;
        new IntersectionObserver((entries) => {
          cmpVisible = entries.some((en) => en.isIntersecting);
        }, { threshold: 0.05 }).observe(cmpCard);
      }

      function drawLoupe(targetCtx, sheet, smooth, frameIdx) {
        if (!targetCtx || !sheet || !sheet.img) return;
        const cw = targetCtx.canvas.width;
        const ch = targetCtx.canvas.height;
        targetCtx.clearRect(0, 0, cw, ch);

        // Soft floor contact shadow
        targetCtx.fillStyle = "rgba(3, 8, 20, 0.42)";
        targetCtx.beginPath();
        targetCtx.ellipse(cw * 0.5, ch - 14, 34, 6.5, 0, 0, Math.PI * 2);
        targetCtx.fill();

        const drawW = 112;
        const drawH = Math.round(drawW * (sheet.fh / sheet.fw));
        const dx = Math.round((cw - drawW) * 0.5);
        const dy = Math.round(ch - 14 - drawH + 5);

        targetCtx.imageSmoothingEnabled = smooth;
        if (smooth) targetCtx.imageSmoothingQuality = "high";
        targetCtx.drawImage(
          sheet.img,
          (frameIdx % sheet.frames) * sheet.fw,
          (sheet.dirs > 1 ? 1 : 0) * sheet.fh,
          sheet.fw,
          sheet.fh,
          dx,
          dy,
          drawW,
          drawH
        );
      }

      function tickThemeLoupes(now) {
        const dt = Math.min(0.05, (now - cmpLast) / 1000);
        cmpLast = now;
        if (cmpVisible && spritesReady && !document.hidden) {
          cmpFrame = (cmpFrame + dt * (REDUCED_MOTION ? 2.4 : 6.4)) % 8;
          const fi = Math.floor(cmpFrame);
          const hdSheet = sprites[cmpSheetKey] || sprites.walker;
          const clSheet = (classicSpritesReady && classicSprites[cmpSheetKey]) || classicSprites.walker || hdSheet;
          drawLoupe(hdCtx, hdSheet, true, fi);
          drawLoupe(clCtx, clSheet, false, fi);
        }
        window.requestAnimationFrame(tickThemeLoupes);
      }
      window.requestAnimationFrame(tickThemeLoupes);
    }

    // One-click Copy buttons (SHA-256 hash, PowerShell verify command, WinGet)
    document.querySelectorAll("[data-copy-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-copy-target");
        const directText = btn.getAttribute("data-copy-text");
        const text = targetId
          ? (document.getElementById(targetId)?.textContent || "").trim()
          : (directText || "").trim();
        if (!text) return;

        const finishCopy = () => {
          const orig = btn.getAttribute("data-orig-label") || btn.textContent;
          btn.setAttribute("data-orig-label", orig);
          btn.textContent = "Copied!";
          btn.classList.add("is-copied");
          window.setTimeout(() => {
            btn.textContent = orig;
            btn.classList.remove("is-copied");
          }, 1800);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(finishCopy).catch(() => {
            fallbackCopyText(text);
            finishCopy();
          });
        } else {
          fallbackCopyText(text);
          finishCopy();
        }
      });
    });

    wireChangelogModal();
    wireCharacterGenerator();
    wireContextMenu();
    wireKeyboardShortcuts();
    wireDesktopDemoCanvas();
    wireStoryChronicle();
  }

  // ===========================
  // Nostalgic Story Chronicle Interactions (Timeline Jump, Mouse Glow, King Summon)
  // ===========================
  function wireStoryChronicle() {
    const cards = Array.from(document.querySelectorAll(".story-card"));
    const eraChips = Array.from(document.querySelectorAll("[data-story-jump]"));

    function setActiveEra(chapterId) {
      eraChips.forEach((chip) => {
        chip.classList.toggle("is-active", chip.getAttribute("data-story-jump") === chapterId);
      });
    }

    eraChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const id = chip.getAttribute("data-story-jump");
        const target = id ? document.getElementById(id) : null;
        if (!target) return;
        setActiveEra(id);
        target.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "center" });
        target.classList.add("is-highlighted");
        window.setTimeout(() => target.classList.remove("is-highlighted"), 2000);
      });
    });

    // Subtle desktop Fluent cursor spotlight across Story, Feature & Download cards
    if (!IS_INITIAL_MOBILE) {
      const glowCards = document.querySelectorAll(".story-card, .glass-card, .download-banner");
      glowCards.forEach((card) => {
        card.addEventListener("pointermove", (e) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${Math.round(e.clientX - rect.left)}px`);
          card.style.setProperty("--my", `${Math.round(e.clientY - rect.top)}px`);
        }, { passive: true });
      });
    }

    // Highlight active chapter in the 25-year timeline strip as user scrolls
    if (typeof IntersectionObserver !== "undefined" && cards.length > 0) {
      const obs = new IntersectionObserver((entries) => {
        let topVisible = null;
        entries.forEach((entry) => {
          if (entry.isIntersecting && (!topVisible || entry.intersectionRatio > topVisible.intersectionRatio)) {
            topVisible = entry;
          }
        });
        if (topVisible && topVisible.target.id) {
          setActiveEra(topVisible.target.id);
        }
      }, { rootMargin: "-25% 0px -45% 0px", threshold: [0.2, 0.55] });
      cards.forEach((c) => obs.observe(c));
    }

    // "Summon the Legendary King" unique sovereign tribute button (strictly 1 on the site!)
    const summonKingBtn = document.getElementById("btn-summon-king");
    if (summonKingBtn) {
      function syncLegendaryBtn() {
        const reigning = Boolean(findLegendaryKing());
        summonKingBtn.classList.toggle("is-reigning", reigning);
        summonKingBtn.innerHTML = reigning
          ? '<span aria-hidden="true">👑</span> Recall King Pingu &middot; Reigning'
          : '<span aria-hidden="true">👑</span> Summon the Legendary King';
      }
      summonKingBtn.addEventListener("click", () => {
        const epigraph = summonKingBtn.closest(".story-epigraph");
        const targetRect = epigraph ? epigraph.getBoundingClientRect() : summonKingBtn.getBoundingClientRect();
        summonLegendaryKing(
          targetRect.left + targetRect.width * 0.5,
          targetRect.top - 78
        );
        syncLegendaryBtn();
      });
      listeners.add(syncLegendaryBtn);
      syncLegendaryBtn();
    }
  }

  // ===========================
  // Desktop Keyboard Shortcuts, Konami Code, Secret Words & 5-Click Logo Parade
  // ===========================
  function wireKeyboardShortcuts() {
    const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
    let konamiIdx = 0;
    let typedBuffer = "";

    // Secret 5-click Penguin Parade on the topbar WinPenguins brand icon!
    const brandLink = document.getElementById("brand-home-link");
    if (brandLink) {
      let logoClicks = 0;
      let logoTimer = null;
      brandLink.addEventListener("click", () => {
        logoClicks++;
        if (logoTimer) window.clearTimeout(logoTimer);
        logoTimer = window.setTimeout(() => { logoClicks = 0; }, 2200);
        if (logoClicks >= 5) {
          logoClicks = 0;
          const paradeRoles = ["King", "Chef", "DJ", "Sleepy", "Santa"];
          paradeRoles.forEach((role, idx) => {
            window.setTimeout(() => {
              spawnNamedPenguin({
                role,
                x: Math.max(60, Math.min(viewW - 60, viewW * (0.18 + idx * 0.16))),
                y: 66
              });
            }, idx * 130);
          });
          showSimToast("🐧 Royal Penguin Parade!");
        }
      });
    }

    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const modal = document.getElementById("changelog-modal");
      if (modal && modal.classList.contains("is-open")) return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable)) {
        return;
      }

      const key = e.key.toLowerCase();

      // Konami code detector (↑↑↓↓←→←→BA)
      if (key === KONAMI[konamiIdx]) {
        konamiIdx++;
        if (konamiIdx === KONAMI.length) {
          konamiIdx = 0;
          togglePartyMode(true);
          return;
        }
      } else {
        konamiIdx = key === KONAMI[0] ? 1 : 0;
      }

      // Secret word detector ("noot", "krill", "aurora") — zero collisions with single-key hotkeys
      if (key.length === 1 && key >= "a" && key <= "z") {
        typedBuffer = (typedBuffer + key).slice(-10);
        if (typedBuffer.endsWith("noot")) {
          typedBuffer = "";
          triggerNootNoot();
          return;
        }
        if (typedBuffer.endsWith("krill")) {
          typedBuffer = "";
          for (let i = 0; i < 4; i++) {
            window.setTimeout(() => {
              dropFish(80 + Math.random() * Math.max(120, viewW - 160), Math.max(84, viewH * (0.2 + i * 0.08)));
            }, i * 110);
          }
          showSimToast("🐟 Fish Frenzy!");
          return;
        }
        if (typedBuffer.endsWith("aurora")) {
          typedBuffer = "";
          triggerStarShower();
          return;
        }
      }

      if (key === "f") {
        dropFish(100 + Math.random() * Math.max(120, viewW - 200), Math.max(90, viewH * 0.25));
        showSimToast("🐟 Dropped Fish Snack (F)");
      } else if (key === "t") {
        dropTrampoline(120 + Math.random() * Math.max(120, viewW - 240), Math.max(120, viewH * 0.42));
        showSimToast("🟢 Dropped Trampoline (T)");
      } else if (key === "p") {
        spawnPortals();
        showSimToast("🌀 Opened Twin Portals (P)");
      } else if (key === "s") {
        applySettings({ enableSnow: !simSettings.enableSnow });
        showSimToast(simSettings.enableSnow ? "❄️ Falling Snow ON (S)" : "❄️ Falling Snow OFF (S)");
      } else if (key === "g") {
        togglePartyMode();
      } else if (e.code === "Space" && tag !== "button" && tag !== "a" && tag !== "summary") {
        e.preventDefault();
        applySettings({ paused: !simSettings.paused });
        showSimToast(simSettings.paused ? "⏸ Colony Paused (Space)" : "▶ Colony Resumed (Space)");
      }
    });
  }

  // ===========================
  // Live Animated Windows 11 Desktop Overlay Preview Canvas
  // ===========================
  function wireDesktopDemoCanvas() {
    const canvas = document.getElementById("desktop-demo-canvas");
    const toggleBtn = document.getElementById("btn-demo-play");
    const optionsPanel = document.getElementById("fluent-options-panel");
    if (!canvas) return;

    const dCtx = canvas.getContext("2d");
    if (!dCtx) return;

    const W = 800;
    const H = 450;
    canvas.width = W;
    canvas.height = H;

    // Virtual Windows 11 surfaces inside the 800x450 preview
    const CODE_WIN = { x: 60, y: 86, w: 368, h: 256 };
    const LIGHT_WIN = { x: 484, y: 150, w: 266, h: 196 };
    const TASKBAR_Y = 418;
    const PORTAL_A = { x: 96, y: CODE_WIN.y, surf: "code", color: "#38c0ff" };
    const PORTAL_B = { x: 696, y: LIGHT_WIN.y, surf: "light", color: "#ff8c3a" };
    const TRAMP = { x: 608, y: LIGHT_WIN.y, compress: 0 };

    const demoFlakes = Array.from({ length: 34 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1 + Math.random() * 1.6,
      vy: 16 + Math.random() * 24,
      phase: Math.random() * Math.PI * 2
    }));

    const demoSparks = [];
    let demoFish = { x: 224, y: CODE_WIN.y, active: true, respawn: 0 };

    function demoSpark(x, y, color, n = 6) {
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const s = 22 + Math.random() * 38;
        demoSparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 16, life: 0.55, color });
      }
    }

    const actors = [
      { role: "King", name: "Mochi · Cuddly", moodColor: "#ff6296", surf: "code", x: 145, y: CODE_WIN.y, dir: 1, spd: 32, frame: 0, state: "walk", vy: 0, vx: 0, cd: 0, emote: "heart", emoteT: 2.2 },
      { role: "Chef", name: null, surf: "code", x: 268, y: CODE_WIN.y, dir: 0, spd: 35, frame: 2, state: "walk", vy: 0, vx: 0, cd: 0, emote: null, emoteT: 0 },
      { role: "DJ", name: null, surf: "code", x: 358, y: CODE_WIN.y, dir: 0, spd: 38, frame: 5, state: "walk", vy: 0, vx: 0, cd: 0, emote: "sparkle", emoteT: 1.5 },
      { role: "Baby", name: null, surf: "light", x: 526, y: LIGHT_WIN.y, dir: 1, spd: 40, frame: 1, state: "walk", vy: 0, vx: 0, cd: 0, emote: null, emoteT: 0 },
      { role: "Sleepy", name: "Kipper · Grumpy", moodColor: "#ff635b", surf: "light", x: 646, y: LIGHT_WIN.y, dir: 0, spd: 26, frame: 3, state: "walk", vy: 0, vx: 0, cd: 1.5, emote: "zzz", emoteT: 2.5 },
      { role: "Santa", name: null, surf: "taskbar", x: 120, y: TASKBAR_Y, dir: 1, spd: 34, frame: 4, state: "walk", vy: 0, vx: 0, cd: 0, emote: null, emoteT: 0 },
      { role: "DJ", name: null, surf: "taskbar", x: 340, y: TASKBAR_Y, dir: 0, spd: 36, frame: 0, state: "walk", vy: 0, vx: 0, cd: 0, emote: null, emoteT: 0 },
      { role: "King", name: null, surf: "taskbar", x: 560, y: TASKBAR_Y, dir: 1, spd: 30, frame: 6, state: "walk", vy: 0, vx: 0, cd: 0, emote: null, emoteT: 0 },
      { role: "Chef", name: null, surf: "taskbar", x: 684, y: TASKBAR_Y, dir: 0, spd: 32, frame: 2, state: "walk", vy: 0, vx: 0, cd: 0, emote: null, emoteT: 0 },
      { role: "Normal", name: null, surf: null, x: 545, y: 26, dir: 1, spd: 28, frame: 0, state: "float", vy: 34, vx: 0, cd: 0, emote: null, emoteT: 0 },
      { role: "Sleepy", name: null, surf: "climbCode", x: CODE_WIN.x + CODE_WIN.w + 8, y: CODE_WIN.y + 170, dir: 0, spd: 28, frame: 1, state: "climb", vy: 0, vx: 0, cd: 0, emote: null, emoteT: 0 }
    ];

    let userPaused = REDUCED_MOTION;
    let inView = true;

    function syncPlayState() {
      const running = !userPaused;
      canvas.classList.toggle("is-live", running);
      if (toggleBtn) {
        toggleBtn.textContent = running ? "⏸ Live" : "▶ Play Demo";
        toggleBtn.setAttribute("aria-pressed", running ? "true" : "false");
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        userPaused = !userPaused;
        syncPlayState();
      });
    }

    // Click inside the live Windows 11 desktop preview to drop a Fish Snack right there!
    canvas.addEventListener("click", (e) => {
      if (userPaused) return;
      const rect = canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * W;
      const ly = ((e.clientY - rect.top) / rect.height) * H;
      if (lx >= CODE_WIN.x + 14 && lx <= CODE_WIN.x + CODE_WIN.w - 14 && ly <= CODE_WIN.y + 110) {
        demoFish = { x: lx, y: CODE_WIN.y, active: true, respawn: 0 };
      } else if (lx >= LIGHT_WIN.x + 14 && lx <= LIGHT_WIN.x + LIGHT_WIN.w - 14 && ly <= LIGHT_WIN.y + 110) {
        demoFish = { x: lx, y: LIGHT_WIN.y, active: true, respawn: 0 };
      } else {
        demoFish = { x: Math.max(40, Math.min(W - 40, lx)), y: TASKBAR_Y, active: true, respawn: 0 };
      }
      demoSpark(demoFish.x, demoFish.y - 6, "#ffab42", 6);
      playChirp(540, 820, 0.06);
    });

    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver((entries) => {
        inView = Boolean(entries[0] && entries[0].isIntersecting);
      }, { rootMargin: "100px" }).observe(canvas);
    }

    syncPlayState();
    let lastDemoTs = performance.now();

    function stepDemo(dt, nowSec) {
      if (TRAMP.compress > 0) TRAMP.compress = Math.max(0, TRAMP.compress - dt * 5);
      if (!demoFish.active) {
        demoFish.respawn -= dt;
        if (demoFish.respawn <= 0) {
          demoFish = { x: 175 + Math.random() * 160, y: CODE_WIN.y, active: true, respawn: 0 };
        }
      }

      for (let i = 0; i < demoFlakes.length; i++) {
        const f = demoFlakes[i];
        f.y += f.vy * dt;
        f.x += Math.sin(nowSec * 1.1 + f.phase) * 9 * dt;
        if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
      }

      for (let i = demoSparks.length - 1; i >= 0; i--) {
        const sp = demoSparks[i];
        sp.life -= dt;
        if (sp.life <= 0) { demoSparks.splice(i, 1); continue; }
        sp.vy += 80 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
      }

      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.cd > 0) a.cd = Math.max(0, a.cd - dt);
        if (a.emoteT > 0) a.emoteT = Math.max(0, a.emoteT - dt);

        if (a.state === "float") {
          a.frame = (a.frame + dt * 11) % 8;
          a.y += a.vy * dt;
          a.x += Math.sin(nowSec * 2 + i) * 14 * dt;
          if (a.y >= LIGHT_WIN.y && a.x >= LIGHT_WIN.x + 18 && a.x <= LIGHT_WIN.x + LIGHT_WIN.w - 18 && a.y <= LIGHT_WIN.y + 18) {
            a.y = LIGHT_WIN.y;
            a.state = "walk";
            a.surf = "light";
          } else if (a.y >= TASKBAR_Y) {
            a.y = 14;
            a.x = 460 + Math.random() * 260;
          }
          continue;
        }

        if (a.state === "climb") {
          a.frame = (a.frame + dt * 9) % 8;
          a.y -= a.spd * dt;
          if (a.y <= CODE_WIN.y) {
            a.y = CODE_WIN.y + 215;
          }
          continue;
        }

        if (a.state === "bounce") {
          a.frame = (a.frame + dt * 15) % 8;
          a.vy += 380 * dt;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          if (a.vy > 0 && a.y >= LIGHT_WIN.y && a.x >= LIGHT_WIN.x + 14 && a.x <= LIGHT_WIN.x + LIGHT_WIN.w - 14) {
            a.y = LIGHT_WIN.y;
            a.state = "walk";
            a.surf = "light";
          } else if (a.y >= TASKBAR_Y) {
            a.y = TASKBAR_Y;
            a.state = "walk";
            a.surf = "taskbar";
          }
          continue;
        }

        // Walk state
        let minX = 32;
        let maxX = W - 32;
        let spd = a.spd;
        if (a.surf === "code") {
          minX = CODE_WIN.x + 16;
          maxX = CODE_WIN.x + CODE_WIN.w - 16;
          a.y = CODE_WIN.y;
        } else if (a.surf === "light") {
          minX = LIGHT_WIN.x + 16;
          maxX = LIGHT_WIN.x + LIGHT_WIN.w - 16;
          a.y = LIGHT_WIN.y;
        } else {
          a.y = TASKBAR_Y;
        }

        // Chase fish on same ledge
        if (demoFish.active && Math.abs(demoFish.y - a.y) < 10) {
          a.dir = demoFish.x >= a.x ? 1 : 0;
          spd *= 1.5;
          if (Math.abs(demoFish.x - a.x) < 14) {
            demoFish.active = false;
            demoFish.respawn = 4.5;
            a.emote = "heart";
            a.emoteT = 2.0;
            demoSpark(a.x, a.y - 22, "#ffab42", 8);
          }
        }

        a.x += (a.dir === 1 ? 1 : -1) * spd * dt;
        a.frame = (a.frame + dt * (8 * (spd / 32))) % 8;

        // Trampoline bounce on light window
        if (a.surf === "light" && Math.abs(a.x - TRAMP.x) < 18 && a.cd <= 0) {
          TRAMP.compress = 1;
          a.state = "bounce";
          a.vy = -210;
          a.vx = (a.dir === 1 ? 1 : -1) * 48;
          a.cd = 2.2;
          a.emote = "sparkle";
          a.emoteT = 1.6;
          demoSpark(TRAMP.x, TRAMP.y - 6, "#4ce8a2", 6);
          continue;
        }

        // Twin Portal warp between Code Window & Light Window
        if (a.cd <= 0) {
          if (a.surf === "code" && Math.abs(a.x - PORTAL_A.x) < 12) {
            demoSpark(PORTAL_A.x, PORTAL_A.y - 18, PORTAL_A.color, 7);
            a.surf = "light";
            a.x = PORTAL_B.x - 18;
            a.y = PORTAL_B.y;
            a.dir = 0;
            a.cd = 3.2;
            a.emote = "sparkle";
            a.emoteT = 1.6;
            demoSpark(PORTAL_B.x, PORTAL_B.y - 18, PORTAL_B.color, 7);
            continue;
          }
          if (a.surf === "light" && Math.abs(a.x - PORTAL_B.x) < 12) {
            demoSpark(PORTAL_B.x, PORTAL_B.y - 18, PORTAL_B.color, 7);
            a.surf = "code";
            a.x = PORTAL_A.x + 18;
            a.y = PORTAL_A.y;
            a.dir = 1;
            a.cd = 3.2;
            a.emote = "sparkle";
            a.emoteT = 1.6;
            demoSpark(PORTAL_A.x, PORTAL_A.y - 18, PORTAL_A.color, 7);
            continue;
          }
        }

        if (a.x <= minX) { a.x = minX; a.dir = 1; }
        if (a.x >= maxX) { a.x = maxX; a.dir = 0; }
      }
    }

    function drawDemo(nowSec) {
      // Wallpaper gradient
      const bg = dCtx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0b152a");
      bg.addColorStop(0.55, "#11203d");
      bg.addColorStop(1, "#0d1a33");
      dCtx.fillStyle = bg;
      dCtx.fillRect(0, 0, W, H);

      // Soft ambient glow
      const glow = dCtx.createRadialGradient(W * 0.28, H * 0.25, 10, W * 0.28, H * 0.25, 290);
      glow.addColorStop(0, "rgba(74, 178, 255, 0.14)");
      glow.addColorStop(1, "rgba(74, 178, 255, 0)");
      dCtx.fillStyle = glow;
      dCtx.fillRect(0, 0, W, H);

      // Snowflakes
      dCtx.fillStyle = "rgba(225, 242, 255, 0.62)";
      for (let i = 0; i < demoFlakes.length; i++) {
        const f = demoFlakes[i];
        dCtx.beginPath();
        dCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        dCtx.fill();
      }

      // Dark Windows 11 Code Window
      dCtx.fillStyle = "#191c22";
      dCtx.strokeStyle = "rgba(255,255,255,0.12)";
      dCtx.lineWidth = 1;
      dCtx.beginPath();
      dCtx.roundRect(CODE_WIN.x, CODE_WIN.y, CODE_WIN.w, CODE_WIN.h, 9);
      dCtx.fill();
      dCtx.stroke();

      // Subtle snow frost bar along code window top
      dCtx.fillStyle = "rgba(220, 238, 255, 0.48)";
      dCtx.fillRect(CODE_WIN.x + 12, CODE_WIN.y - 1.5, CODE_WIN.w - 24, 3);

      dCtx.fillStyle = "#e6eef8";
      dCtx.font = "600 11px 'Segoe UI', sans-serif";
      dCtx.fillText("WinPenguins v2.3.1 — Modern Windows 11", CODE_WIN.x + 14, CODE_WIN.y + 22);

      const codeBars = [
        [14, 42, 110, "#5ecaff"], [28, 60, 185, "#a78bfa"], [28, 78, 145, "#48d994"],
        [14, 102, 210, "#7c8fa8"], [28, 120, 100, "#5ecaff"], [28, 138, 165, "#a78bfa"],
        [14, 162, 135, "#48d994"], [28, 180, 115, "#7c8fa8"], [28, 198, 196, "#5ecaff"], [14, 222, 92, "#a78bfa"]
      ];
      for (let i = 0; i < codeBars.length; i++) {
        const [bx, by, bw, col] = codeBars[i];
        dCtx.fillStyle = col;
        dCtx.beginPath();
        dCtx.roundRect(CODE_WIN.x + bx, CODE_WIN.y + by, bw, 7, 3.5);
        dCtx.fill();
      }

      // Light Windows 11 Colony Roster Window
      dCtx.fillStyle = "#eef2f8";
      dCtx.strokeStyle = "rgba(255,255,255,0.45)";
      dCtx.beginPath();
      dCtx.roundRect(LIGHT_WIN.x, LIGHT_WIN.y, LIGHT_WIN.w, LIGHT_WIN.h, 9);
      dCtx.fill();
      dCtx.stroke();

      dCtx.fillStyle = "#182132";
      dCtx.font = "600 11px 'Segoe UI', sans-serif";
      dCtx.fillText("Colony Roster & Theme Studio", LIGHT_WIN.x + 14, LIGHT_WIN.y + 22);
      const lightBars = [[14, 40, 115, "#2b9ef2"], [14, 62, 150, "#9fb2c9"], [14, 84, 122, "#9fb2c9"], [14, 106, 178, "#9fb2c9"], [14, 128, 132, "#9fb2c9"], [14, 150, 162, "#9fb2c9"]];
      for (let i = 0; i < lightBars.length; i++) {
        const [bx, by, bw, col] = lightBars[i];
        dCtx.fillStyle = col;
        dCtx.beginPath();
        dCtx.roundRect(LIGHT_WIN.x + bx, LIGHT_WIN.y + by, bw, 7, 3.5);
        dCtx.fill();
      }

      // Windows 11 Taskbar
      dCtx.fillStyle = "rgba(18, 22, 30, 0.92)";
      dCtx.fillRect(0, TASKBAR_Y, W, H - TASKBAR_Y);
      dCtx.fillStyle = "rgba(255,255,255,0.1)";
      dCtx.fillRect(0, TASKBAR_Y, W, 1);
      const tbColors = ["#38c0ff", "#94a3b8", "#fbbf24", "#4f7cff", "#34d399"];
      for (let i = 0; i < tbColors.length; i++) {
        dCtx.fillStyle = tbColors[i];
        dCtx.beginPath();
        dCtx.roundRect(352 + i * 20, TASKBAR_Y + 9, 13, 13, 3);
        dCtx.fill();
      }

      // Twin Portals
      [PORTAL_A, PORTAL_B].forEach((pt, idx) => {
        const pulse = 1 + Math.sin(nowSec * 5 + idx * Math.PI) * 0.06;
        dCtx.save();
        dCtx.strokeStyle = pt.color;
        dCtx.lineWidth = 2.5;
        dCtx.fillStyle = "rgba(6, 12, 26, 0.72)";
        dCtx.beginPath();
        dCtx.ellipse(pt.x, pt.y - 18, 10 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
        dCtx.fill();
        dCtx.stroke();
        dCtx.restore();
      });

      // Green Trampoline
      const dip = TRAMP.compress * 3;
      dCtx.strokeStyle = "#314964";
      dCtx.lineWidth = 2;
      dCtx.beginPath();
      dCtx.moveTo(TRAMP.x - 14, TRAMP.y - 7); dCtx.lineTo(TRAMP.x - 16, TRAMP.y + 1);
      dCtx.moveTo(TRAMP.x + 14, TRAMP.y - 7); dCtx.lineTo(TRAMP.x + 16, TRAMP.y + 1);
      dCtx.stroke();
      dCtx.fillStyle = "#3ad69c";
      dCtx.beginPath();
      dCtx.roundRect(TRAMP.x - 18, TRAMP.y - 9 + dip, 36, 5, 2.5);
      dCtx.fill();

      // Fish Snack
      if (demoFish.active) {
        const fy = demoFish.y - 6 + Math.sin(nowSec * 4.5) * 1.2;
        dCtx.fillStyle = "#ff852b";
        dCtx.beginPath();
        dCtx.moveTo(demoFish.x - 9, fy);
        dCtx.lineTo(demoFish.x - 14, fy - 4);
        dCtx.lineTo(demoFish.x - 14, fy + 4);
        dCtx.closePath();
        dCtx.fill();
        dCtx.fillStyle = "#ff9f38";
        dCtx.beginPath();
        dCtx.ellipse(demoFish.x, fy, 9, 5, 0, 0, Math.PI * 2);
        dCtx.fill();
      }

      // Penguins
      const demoSprites = getActiveSprites();
      dCtx.imageSmoothingEnabled = simSettings.themeStyle !== "Classic";
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        let sk = ROLE_WALKER_SHEET[a.role] || "walker";
        if (a.state === "float") sk = "floater";
        else if (a.state === "climb") sk = a.role === "Sleepy" ? "sleepyClimber" : "climber";
        else if (a.state === "bounce") sk = "tumbler";
        const sheet = demoSprites[sk] || demoSprites.walker || sprites[sk] || sprites.walker;
        if (!sheet || !sheet.img) continue;

        const fi = Math.floor(a.frame) % sheet.frames;
        const row = sheet.dirs > 1 ? (a.dir === 1 ? 1 : 0) : 0;
        const sz = a.role === "Baby" ? 26 : 33;
        const dw = sz;
        const dh = Math.round(sz * (sheet.fh / sheet.fw));
        dCtx.drawImage(sheet.img, fi * sheet.fw, row * sheet.fh, sheet.fw, sheet.fh, Math.round(a.x - dw / 2), Math.round(a.y - dh + 2), dw, dh);

        // Hover nameplate pills for featured companions
        if (a.name) {
          dCtx.save();
          dCtx.font = "600 9.5px 'Plus Jakarta Sans', sans-serif";
          const tw = dCtx.measureText(a.name).width;
          const pw = tw + 20;
          const ph = 18;
          const px = Math.max(8, Math.min(W - pw - 8, a.x - pw / 2));
          const py = Math.max(8, a.y - dh - 20);
          dCtx.fillStyle = "rgba(10, 17, 32, 0.9)";
          dCtx.strokeStyle = "rgba(176, 218, 255, 0.28)";
          dCtx.lineWidth = 1;
          dCtx.beginPath();
          dCtx.roundRect(px, py, pw, ph, 999);
          dCtx.fill();
          dCtx.stroke();
          dCtx.fillStyle = a.moodColor || "#48d994";
          dCtx.beginPath();
          dCtx.arc(px + 9, py + ph / 2, 2.5, 0, Math.PI * 2);
          dCtx.fill();
          dCtx.fillStyle = "#eef6ff";
          dCtx.textBaseline = "middle";
          dCtx.fillText(a.name, px + 15, py + ph / 2 + 0.5);
          dCtx.restore();
        }

        // Tiny floating emote
        if (a.emote && a.emoteT > 0) {
          dCtx.save();
          dCtx.globalAlpha = Math.min(1, a.emoteT);
          dCtx.textAlign = "center";
          dCtx.font = "700 11px 'Segoe UI', sans-serif";
          dCtx.fillStyle = a.emote === "heart" ? "#ff6192" : (a.emote === "zzz" ? "#a8c7ff" : "#ffd866");
          dCtx.fillText(a.emote === "heart" ? "♥" : (a.emote === "zzz" ? "zZz" : "✦"), a.x, a.y - dh - 4);
          dCtx.restore();
        }
      }

      // Demo sparkles
      for (let i = 0; i < demoSparks.length; i++) {
        const sp = demoSparks[i];
        dCtx.save();
        dCtx.globalAlpha = Math.max(0, sp.life / 0.55);
        dCtx.fillStyle = sp.color;
        dCtx.beginPath();
        dCtx.arc(sp.x, sp.y, 1.8, 0, Math.PI * 2);
        dCtx.fill();
        dCtx.restore();
      }
    }

    function tickDemo(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastDemoTs) / 1000));
      lastDemoTs = now;
      const optionsOpen = optionsPanel && optionsPanel.classList.contains("is-visible");
      if (!document.hidden && inView && !userPaused && !optionsOpen && spritesReady) {
        const nowSec = now / 1000;
        stepDemo(dt, nowSec);
        drawDemo(nowSec);
      }
      requestAnimationFrame(tickDemo);
    }
    requestAnimationFrame(tickDemo);
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    } catch {
      // Clipboard blocked
    }
  }

  // ===========================
  // "What's New" Changelog Modal
  // ===========================
  function wireChangelogModal() {
    const modal = document.getElementById("changelog-modal");
    if (!modal) return;
    const triggers = document.querySelectorAll("[data-open-changelog]");
    const closeBtns = modal.querySelectorAll("[data-close-modal]");

    function openModal() {
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    function closeModal() {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    triggers.forEach((btn) => btn.addEventListener("click", openModal));
    closeBtns.forEach((btn) => btn.addEventListener("click", closeModal));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      }
    });
  }

  // ===========================
  // Interactive "Meet the Colony" Character Generator
  // ===========================
  function wireCharacterGenerator() {
    const canvas = document.getElementById("colony-gen-canvas");
    const slotEl = document.getElementById("gen-slot");
    const nameEl = document.getElementById("gen-name");
    const roleEl = document.getElementById("gen-role");
    const tempEl = document.getElementById("gen-temp");
    const quirkEl = document.getElementById("gen-quirk");
    const bioEl = document.getElementById("gen-bio");
    const rollBtn = document.getElementById("btn-gen-roll");
    const dropBtn = document.getElementById("btn-gen-drop");
    if (!canvas || !nameEl) return;

    const gCtx = canvas.getContext("2d");
    const GEN_ROLES = ["King", "Chef", "DJ", "Sleepy", "Santa", "Baby", "Normal"];
    const ROLE_LABELS = {
      Normal: "Classic",
      King: "King Penguin",
      Chef: "Chef Penguin",
      DJ: "Party DJ",
      Sleepy: "Sleepyhead",
      Santa: "Santa Penguin",
      Baby: "Baby Pingu"
    };

    let currentChar = null;
    let animFrame = 0;
    let lastTs = performance.now();

    function rollCharacter(slotOverride) {
      const slot = typeof slotOverride === "number"
        ? ((slotOverride % NAMES.length) + NAMES.length) % NAMES.length
        : Math.floor(Math.random() * NAMES.length);
      const tempIdx = slot % TEMP_KEYS.length;
      const quirkIdx = ((tempIdx * 3) + Math.floor(slot / 8)) % QUIRK_KEYS.length;
      const role = GEN_ROLES[Math.floor(Math.random() * GEN_ROLES.length)];
      const tempKey = TEMP_KEYS[tempIdx];
      const quirkKey = QUIRK_KEYS[quirkIdx];

      currentChar = {
        slot,
        name: NAMES[slot],
        role,
        temperament: tempKey,
        quirk: quirkKey
      };

      if (slotEl) slotEl.textContent = `#${String(slot + 1).padStart(3, "0")} / 100`;
      if (nameEl) nameEl.textContent = currentChar.name;
      if (roleEl) roleEl.textContent = ROLE_LABELS[role] || role;
      if (tempEl) tempEl.textContent = TEMPERAMENTS[tempKey].label;
      if (quirkEl) quirkEl.textContent = quirkKey;
      if (bioEl) {
        bioEl.textContent = `${TEMPERAMENTS[tempKey].blurb} ${QUIRKS[quirkKey]}`;
      }
    }

    if (rollBtn) {
      rollBtn.addEventListener("click", () => {
        rollCharacter();
        playChirp(480, 740, 0.06);
      });
    }

    if (dropBtn) {
      dropBtn.addEventListener("click", () => {
        if (!currentChar) rollCharacter();
        const rect = dropBtn.getBoundingClientRect();
        spawnNamedPenguin({
          name: currentChar.name,
          temperament: currentChar.temperament,
          quirk: currentChar.quirk,
          role: currentChar.role,
          x: Math.max(60, Math.min(viewW - 60, rect.left + rect.width * 0.5)),
          y: Math.max(58, Math.min(viewH * 0.35, rect.top - 90))
        });
        const orig = dropBtn.textContent;
        dropBtn.textContent = `Dropped ${currentChar.name}!`;
        window.setTimeout(() => {
          dropBtn.textContent = orig;
        }, 1500);
      });
    }

    // Export shareable collector's Adoption Card PNG (560x280)
    const saveCardBtn = document.getElementById("btn-gen-card");
    if (saveCardBtn) {
      saveCardBtn.addEventListener("click", () => {
        if (!currentChar) rollCharacter();
        const cardCanvas = document.createElement("canvas");
        cardCanvas.width = 560;
        cardCanvas.height = 280;
        const cg = cardCanvas.getContext("2d");
        if (!cg) return;

        // Arctic night gradient
        const bg = cg.createLinearGradient(0, 0, 560, 280);
        bg.addColorStop(0, "#091327");
        bg.addColorStop(0.55, "#112142");
        bg.addColorStop(1, "#18294c");
        cg.fillStyle = bg;
        cg.fillRect(0, 0, 560, 280);

        // Soft warm-gold & cyan corner glows
        const g1 = cg.createRadialGradient(95, 130, 8, 95, 130, 150);
        g1.addColorStop(0, "rgba(94, 202, 255, 0.25)");
        g1.addColorStop(1, "rgba(94, 202, 255, 0)");
        cg.fillStyle = g1;
        cg.fillRect(0, 0, 560, 280);

        const g2 = cg.createRadialGradient(470, 50, 6, 470, 50, 160);
        g2.addColorStop(0, "rgba(255, 184, 78, 0.18)");
        g2.addColorStop(1, "rgba(255, 184, 78, 0)");
        cg.fillStyle = g2;
        cg.fillRect(0, 0, 560, 280);

        // Luminous dual-tone border frame
        const borderGrad = cg.createLinearGradient(0, 0, 560, 280);
        borderGrad.addColorStop(0, "#ffbe58");
        borderGrad.addColorStop(0.5, "#5ecaff");
        borderGrad.addColorStop(1, "#48d994");
        cg.strokeStyle = borderGrad;
        cg.lineWidth = 3;
        cg.beginPath();
        cg.roundRect(8, 8, 544, 264, 18);
        cg.stroke();

        // Left penguin stage box
        cg.fillStyle = "rgba(7, 13, 27, 0.72)";
        cg.strokeStyle = "rgba(154, 214, 255, 0.3)";
        cg.lineWidth = 1.2;
        cg.beginPath();
        cg.roundRect(26, 30, 152, 220, 14);
        cg.fill();
        cg.stroke();

        // Snow ground inside stage box
        cg.fillStyle = "rgba(222, 242, 255, 0.85)";
        cg.beginPath();
        cg.ellipse(102, 226, 62, 16, 0, Math.PI, 0, false);
        cg.fill();

        // Slot pill
        const slotTxt = `#${String(currentChar.slot + 1).padStart(3, "0")} / 100`;
        cg.fillStyle = "#9ddcff";
        cg.font = "600 12px Consolas, monospace";
        cg.textAlign = "center";
        cg.fillText(slotTxt, 102, 54);

        // Crisp penguin sprite
        const sheetKey = ROLE_WALKER_SHEET[currentChar.role] || "walker";
        const cardSprites = getActiveSprites();
        const sheet = cardSprites[sheetKey] || cardSprites.walker || sprites[sheetKey] || sprites.walker;
        if (sheet && sheet.img) {
          cg.imageSmoothingEnabled = simSettings.themeStyle !== "Classic";
          const sc = currentChar.role === "Baby" ? 0.8 : 1.0;
          const dw = Math.round(92 * sc);
          const dh = Math.round(dw * (sheet.fh / sheet.fw));
          cg.drawImage(sheet.img, 2 * sheet.fw, 1 * sheet.fh, sheet.fw, sheet.fh, Math.round(102 - dw / 2), Math.round(218 - dh), dw, dh);
        }

        // Right column text
        cg.textAlign = "left";
        cg.fillStyle = "#ffc670";
        cg.font = "700 11px 'Segoe UI', sans-serif";
        cg.fillText("WINPENGUINS ADOPTION CERTIFICATE", 198, 52);

        cg.fillStyle = "#f4f9ff";
        cg.font = "800 32px 'Segoe UI', sans-serif";
        cg.fillText(currentChar.name, 198, 92);

        // Trait pills
        const pills = [
          { t: ROLE_LABELS[currentChar.role] || currentChar.role, bg: "rgba(255,171,66,0.22)", bd: "rgba(255,196,108,0.6)", fg: "#ffe2b3" },
          { t: TEMPERAMENTS[currentChar.temperament].label, bg: "rgba(94,202,255,0.22)", bd: "rgba(94,202,255,0.6)", fg: "#d8f3ff" },
          { t: currentChar.quirk, bg: "rgba(76,227,158,0.2)", bd: "rgba(76,227,158,0.55)", fg: "#c8fce3" }
        ];
        let px = 198;
        cg.font = "600 12px 'Segoe UI', sans-serif";
        pills.forEach((pl) => {
          const pw = Math.ceil(cg.measureText(pl.t).width) + 20;
          cg.fillStyle = pl.bg;
          cg.strokeStyle = pl.bd;
          cg.lineWidth = 1;
          cg.beginPath();
          cg.roundRect(px, 108, pw, 26, 999);
          cg.fill();
          cg.stroke();
          cg.fillStyle = pl.fg;
          cg.fillText(pl.t, px + 10, 125);
          px += pw + 8;
        });

        // Wrapped bio line (max 3 lines)
        cg.fillStyle = "#c0d3ec";
        cg.font = "400 13px 'Segoe UI', sans-serif";
        const words = `${TEMPERAMENTS[currentChar.temperament].blurb} ${QUIRKS[currentChar.quirk]}`.split(" ");
        let line = "";
        let ly = 162;
        let lineCount = 0;
        for (let i = 0; i < words.length; i++) {
          const test = line ? `${line} ${words[i]}` : words[i];
          if (cg.measureText(test).width > 332 && line) {
            cg.fillText(line, 198, ly);
            line = words[i];
            ly += 19;
            lineCount++;
            if (lineCount >= 3) break;
          } else {
            line = test;
          }
        }
        if (line && lineCount < 3) cg.fillText(line, 198, ly);

        // Footer stamp
        cg.fillStyle = "#88a4c7";
        cg.font = "600 11px Consolas, monospace";
        cg.fillText("fimarx.com/winpenguins  ·  WinPenguins v2.3.1", 198, 246);

        try {
          const dataUrl = cardCanvas.toDataURL("image/png");
          const link = document.createElement("a");
          const slug = currentChar.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "penguin";
          link.download = `winpenguin-${slug}.png`;
          link.href = dataUrl;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          const orig = saveCardBtn.textContent;
          saveCardBtn.textContent = "Saved PNG!";
          showSimToast(`📸 Saved ${currentChar.name}'s Adoption Card!`);
          window.setTimeout(() => { saveCardBtn.textContent = orig; }, 1800);
        } catch {
          showSimToast("Unable to export card in this browser");
        }
      });
    }

    rollCharacter(1); // Start with Mochi (#002 / 100)!

    let genVisible = true;
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver((entries) => {
        genVisible = Boolean(entries[0] && entries[0].isIntersecting);
      }, { rootMargin: "120px" }).observe(canvas);
    }

    function tickGenCanvas(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (!document.hidden && genVisible && gCtx && spritesReady && currentChar) {
        const sheetKey = ROLE_WALKER_SHEET[currentChar.role] || "walker";
        const genSprites = getActiveSprites();
        const sheet = genSprites[sheetKey] || genSprites.walker || sprites[sheetKey] || sprites.walker;
        if (sheet && sheet.img) {
          animFrame = (animFrame + dt * 8.2) % sheet.frames;
          const fi = Math.floor(animFrame);
          const cw = canvas.width;
          const ch = canvas.height;
          gCtx.clearRect(0, 0, cw, ch);
          gCtx.imageSmoothingEnabled = simSettings.themeStyle !== "Classic";

          // Snowy mound shadow
          gCtx.fillStyle = "rgba(0, 0, 0, 0.35)";
          gCtx.beginPath();
          gCtx.ellipse(cw * 0.5, ch - 14, currentChar.role === "Baby" ? 16 : 21, 4.5, 0, 0, Math.PI * 2);
          gCtx.fill();

          const scaleFactor = currentChar.role === "Baby" ? 0.78 : 1.0;
          const drawW = Math.round(66 * scaleFactor);
          const drawH = Math.round(drawW * (sheet.fh / sheet.fw));
          gCtx.drawImage(
            sheet.img,
            fi * sheet.fw,
            1 * sheet.fh,
            sheet.fw,
            sheet.fh,
            Math.round((cw - drawW) * 0.5),
            Math.round(ch - 12 - drawH),
            drawW,
            drawH
          );
        }
      }
      requestAnimationFrame(tickGenCanvas);
    }
    requestAnimationFrame(tickGenCanvas);
  }

  // ===========================
  // Right-Click Windows 11 Fluent Penguin Context Menu
  // ===========================
  function wireContextMenu() {
    const menu = document.getElementById("penguin-context-menu");
    if (!menu) return;

    const moodDotEl = document.getElementById("ctx-mood-dot");
    const headerTitleEl = document.getElementById("ctx-header-title");
    const headerSubEl = document.getElementById("ctx-header-sub");
    const renameRow = document.getElementById("ctx-rename-row");
    const renameInput = document.getElementById("ctx-rename-input");
    const renameSaveBtn = document.getElementById("ctx-rename-save");
    const rolesWrap = document.getElementById("ctx-roles-panel");
    const tempsWrap = document.getElementById("ctx-temps-panel");

    let targetPenguinId = null;

    function getTargetPenguin() {
      return penguins.find((x) => x.id === targetPenguinId) || null;
    }

    function closeMenu() {
      menu.classList.remove("is-open");
      menu.setAttribute("aria-hidden", "true");
      if (renameRow) renameRow.classList.remove("is-open");
      if (rolesWrap) rolesWrap.classList.remove("is-open");
      if (tempsWrap) tempsWrap.classList.remove("is-open");
      targetPenguinId = null;
    }

    function refreshMenuHeader(p) {
      if (!p) return;
      const tempLabel = TEMPERAMENTS[p.temperament]?.label || p.temperament;
      const roleLabel = p.role === "Normal" ? "Classic" : p.role;
      const moodLabel = describeMood(p.mood);
      if (moodDotEl) {
        moodDotEl.style.backgroundColor = p.mood >= 32
          ? "#ff6296"
          : (p.mood >= 10 ? "#48d994" : (p.mood > -15 ? "#5ecaff" : "#ff635b"));
      }
      if (headerTitleEl) headerTitleEl.textContent = `${p.name} · ${tempLabel}`;
      if (headerSubEl) headerSubEl.textContent = `${roleLabel} · ${p.quirk} · ${moodLabel}`;

      menu.querySelectorAll("[data-ctx-role]").forEach((btn) => {
        btn.classList.toggle("is-checked", btn.getAttribute("data-ctx-role") === p.role);
      });
      menu.querySelectorAll("[data-ctx-temp]").forEach((btn) => {
        btn.classList.toggle("is-checked", btn.getAttribute("data-ctx-temp") === p.temperament);
      });
    }

    function clampMenuPosition(preferredX, preferredY) {
      const rect = menu.getBoundingClientRect();
      const mw = rect.width || 262;
      const mh = rect.height || 310;
      const curLeft = typeof preferredX === "number" ? preferredX : (parseFloat(menu.style.left) || 10);
      const curTop = typeof preferredY === "number" ? preferredY : (parseFloat(menu.style.top) || 10);
      const left = Math.max(10, Math.min(viewW - mw - 10, curLeft));
      const top = Math.max(10, Math.min(viewH - mh - 10, curTop));
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    }

    function openMenuAt(p, clientX, clientY) {
      targetPenguinId = p.id;
      p.highlightTimer = 3.5;
      refreshMenuHeader(p);
      if (renameRow) renameRow.classList.remove("is-open");
      if (rolesWrap) rolesWrap.classList.remove("is-open");
      if (tempsWrap) tempsWrap.classList.remove("is-open");

      menu.classList.add("is-open");
      menu.setAttribute("aria-hidden", "false");
      clampMenuPosition(clientX + 4, clientY + 4);
    }

    openContextMenuForPenguin = openMenuAt;

    window.addEventListener("contextmenu", (e) => {
      if (!simSettings.interactiveMouse || isInteractiveTarget(e.target)) {
        closeMenu();
        return;
      }
      const hit = hitTestPenguin(e.clientX, e.clientY);
      if (!hit) {
        closeMenu();
        return;
      }
      e.preventDefault();
      openMenuAt(hit, e.clientX, e.clientY);
    });

    document.addEventListener("pointerdown", (e) => {
      if (menu.classList.contains("is-open") && !menu.contains(e.target)) {
        closeMenu();
      }
    });
    window.addEventListener("scroll", closeMenu, { passive: true });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        closeMenu();
      }
    });

    // Menu actions
    menu.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const p = getTargetPenguin();
      if (!p) {
        closeMenu();
        return;
      }

      const action = btn.getAttribute("data-ctx-action");
      const role = btn.getAttribute("data-ctx-role");
      const temp = btn.getAttribute("data-ctx-temp");

      if (action === "feed") {
        dropFish(p.x + (p.dir === 1 ? 36 : -36), Math.max(60, p.y - 70));
        closeMenu();
      } else if (action === "trampoline") {
        dropTrampoline(p.x, Math.max(60, p.y - 50));
        closeMenu();
      } else if (action === "portals") {
        spawnPortals(p.x + (p.dir === 1 ? 56 : -56), p.y, p.surfaceId ?? -1);
        closeMenu();
      } else if (action === "toggle-rename") {
        if (renameRow && renameInput) {
          const open = !renameRow.classList.contains("is-open");
          renameRow.classList.toggle("is-open", open);
          clampMenuPosition();
          if (open) {
            renameInput.value = p.name;
            renameInput.focus();
            renameInput.select();
          }
        }
      } else if (action === "toggle-roles") {
        if (rolesWrap) rolesWrap.classList.toggle("is-open");
        if (tempsWrap) tempsWrap.classList.remove("is-open");
        clampMenuPosition();
      } else if (action === "toggle-temps") {
        if (tempsWrap) tempsWrap.classList.toggle("is-open");
        if (rolesWrap) rolesWrap.classList.remove("is-open");
        clampMenuPosition();
      } else if (action === "randomize") {
        window.WinPenguinsSim.randomizePenguin(p.id);
        refreshMenuHeader(p);
        closeMenu();
      } else if (action === "explode") {
        explodePenguin(p.id);
        closeMenu();
      } else if (role) {
        window.WinPenguinsSim.setPenguinRole(p.id, role);
        closeMenu();
      } else if (temp) {
        window.WinPenguinsSim.setPenguinTemperament(p.id, temp);
        closeMenu();
      }
    });

    function commitInlineRename() {
      const p = getTargetPenguin();
      if (!p || !renameInput) return;
      window.WinPenguinsSim.renamePenguin(p.id, renameInput.value);
      closeMenu();
    }
    if (renameSaveBtn) renameSaveBtn.addEventListener("click", commitInlineRename);
    if (renameInput) {
      renameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitInlineRename();
        }
      });
    }
  }

  function setSkyTheme(themeKey) {
    const valid = SKY_THEMES.some((t) => t.key === themeKey);
    if (!valid) return;
    applySettings({ skyTheme: themeKey });
  }

  function cycleSkyTheme() {
    const idx = SKY_THEMES.findIndex((t) => t.key === simSettings.skyTheme);
    const next = SKY_THEMES[(idx + 1) % SKY_THEMES.length];
    applySettings({ skyTheme: next.key });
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

    if (prev.skyTheme !== simSettings.skyTheme) {
      document.documentElement.dataset.sky = simSettings.skyTheme;
      sceneryDirty = true;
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
      surfacesLayoutDirty = true;
    }

    if (!simSettings.walkOnCards) {
      for (let i = 0; i < penguins.length; i++) {
        if (penguins[i].surfaceId !== -1 && penguins[i].surfaceId !== null) {
          penguins[i].surfaceId = null;
          penguins[i].state = "floater";
        }
      }
    }

    if (
      prev.skyTheme !== simSettings.skyTheme ||
      prev.enableSnow !== simSettings.enableSnow ||
      prev.themeStyle !== simSettings.themeStyle
    ) {
      savePrefs();
    }

    notifyChange();
  }

  // Expose live simulation bridge for the interactive Fluent Options UI & widgets
  window.WinPenguinsSim = {
    MAX_PENGUINS,
    NAMES,
    TEMPERAMENTS,
    QUIRKS,
    SKY_THEMES,
    getDefaults: () => cloneSettings(DEFAULT_SETTINGS),
    getSettings: () => cloneSettings(simSettings),
    applySettings,
    resetDefaults: () => {
      clearSavedPrefs();
      partyMode = false;
      lanternBoosted = false;
      delete document.documentElement.dataset.party;
      sceneryDirty = true;
      for (let i = 0; i < penguins.length; i++) penguins[i].rolePinned = false;
      applySettings(cloneSettings(DEFAULT_SETTINGS), { rebalanceRoles: true });
    },
    dropFish: () => dropFish(),
    dropTrampoline: () => dropTrampoline(),
    spawnPortals: () => spawnPortals(),
    spawnNamedPenguin,
    summonLegendaryKing,
    explodePenguin,
    togglePartyMode,
    triggerNootNoot,
    spawnShootingStar,
    triggerStarShower,
    getSceneryHotspots: () => sceneryHotspots.slice(),
    setSkyTheme,
    cycleSkyTheme,
    clearToys,
    scatterAll,
    getSprites: () => getActiveSprites(),
    getPenguins: () =>
      penguins.map((p) => ({
        id: p.id,
        name: p.name,
        defaultName: p.defaultName,
        hasCustomName: p.hasCustomName,
        role: p.role,
        quirk: p.quirk,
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

  // Optional non-blocking GitHub Release version, stats & SHA-256 sync (falls back cleanly to v2.3.1)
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
        const showcaseTitle = document.getElementById("showcase-title-text");
        const statsPill = document.getElementById("release-stats-pill");
        const shaCode = document.getElementById("sha256-code");

        if (navPill) navPill.textContent = tag;
        if (heroMeta) heroMeta.textContent = `${tag} · Standalone win-x64 .exe`;
        if (footerMeta) footerMeta.textContent = `${tag} · Windows 10 & 11 (x64)`;
        if (showcaseTitle) showcaseTitle.textContent = `WinPenguins ${tag} — Live Preview`;

        const exeAsset = Array.isArray(data.assets)
          ? data.assets.find((a) => typeof a.name === "string" && a.name.toLowerCase().endsWith(".exe"))
          : null;
        const mb = exeAsset && exeAsset.size ? `${(exeAsset.size / (1024 * 1024)).toFixed(1)} MB` : "50.1 MB";
        const downloads = exeAsset && typeof exeAsset.download_count === "number" ? exeAsset.download_count : 0;
        const pubDate = data.published_at
          ? new Date(data.published_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
          : "";

        if (statsPill) {
          const parts = [tag, mb];
          if (downloads >= 5) {
            parts.push(`${downloads.toLocaleString()} downloads`);
          } else if (pubDate) {
            parts.push(`Released ${pubDate}`);
          }
          statsPill.textContent = parts.join(" · ");
        }

        if (shaCode && typeof data.body === "string") {
          const match = data.body.match(/\b[a-fA-F0-9]{64}\b/);
          if (match) {
            shaCode.textContent = match[0].toLowerCase();
          } else if (tag === DEFAULT_VERSION) {
            shaCode.textContent = DEFAULT_SHA256;
          }
        }
      })
      .catch(() => {
        // Offline or rate-limited — static v2.3.1 fallback stays intact.
      });
  }

  wireUiControls();
  syncLatestReleaseTag();
  loadAllSprites().then(() => {
    spawnInitialColony();
    requestAnimationFrame(tick);
  });
})();
