(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX_PENGUINS = 32;
  const INITIAL_PENGUINS = REDUCED_MOTION ? 6 : 11;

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
  const colonyCanvas = document.getElementById("colony-canvas");
  if (!snowCanvas || !colonyCanvas) return;

  const snowCtx = snowCanvas.getContext("2d");
  const ctx = colonyCanvas.getContext("2d");

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvases() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    [snowCanvas, colonyCanvas].forEach((c) => {
      c.width = Math.round(viewW * dpr);
      c.height = Math.round(viewH * dpr);
      c.style.width = `${viewW}px`;
      c.style.height = `${viewH}px`;
    });

    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvases();
  window.addEventListener("resize", resizeCanvases, { passive: true });

  // ===========================
  // Snow Engine
  // ===========================
  let snowEnabled = true;
  const flakes = [];
  const FLAKE_COUNT = REDUCED_MOTION ? 40 : 105;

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

  function refreshSurfaces() {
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
    return viewH - 9;
  }

  // ===========================
  // Colony Simulation
  // ===========================
  let nextNameIndex = 0;
  const penguins = [];
  const fishes = [];
  const particles = [];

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
    const role = opts.role || ROLES[Math.floor(Math.random() * ROLES.length)];
    const scale = role === "Baby" ? 0.78 : 1.0;
    const size = Math.round(46 * scale);
    const x = typeof opts.x === "number" ? opts.x : 40 + Math.random() * Math.max(100, viewW - 80);
    const y = typeof opts.y === "number" ? opts.y : -size - Math.random() * 140;

    const speedBase = role === "Baby" ? 56 : (temperament === "Chill" ? 36 : 48);

    return {
      id: Math.random().toString(36).slice(2),
      name: pickUniqueName(),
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
      emote: opts.initialEmote || null, // heart | angry | curious | sparkle | zzz | exclaim
      emoteTimer: opts.initialEmote ? 1.8 : 0,
      hoverAlpha: opts.highlightName ? 1 : 0,
      highlightTimer: opts.highlightName ? 3.2 : 0,
      hopOffset: 0,
      hopVy: 0,
      petCooldown: 0,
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
    refreshSurfaces();
    const previewSurface = cachedSurfaces.find((s) => s.top > 120 && s.top < viewH - 120) || null;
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
    updateCounter();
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
      const wantsLabel = pointer.hoveredPenguin === p || pointer.draggedPenguin === p || p.highlightTimer > 0;
      const targetAlpha = wantsLabel ? 1 : 0;
      p.hoverAlpha += (targetAlpha - p.hoverAlpha) * Math.min(1, dt * 10);

      // Gentle mood drift back to baseline
      const restMood = p.temperament === "Grumpy" ? -8 : (p.temperament === "Cuddly" ? 24 : 12);
      p.mood += (restMood - p.mood) * dt * 0.05;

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

        // Land on card surface (skip if grabbed near top)
        let landed = false;
        if (p.vy >= 0) {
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
              if (p.temperament === "Dramatic") {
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
        const surf = findSurfaceById(p.surfaceId);
        if (!surf) {
          p.state = "floater";
          p.surfaceId = null;
          continue;
        }
        p.y = surf.top;
        minX = surf.left;
        maxX = surf.right;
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

      let moveSpeed = p.baseSpeed;
      if (targetFish) {
        p.dir = targetFish.x >= p.x ? 1 : 0;
        moveSpeed = p.baseSpeed * 1.65;
        if (bestFishDist < 20) {
          const idx = fishes.indexOf(targetFish);
          if (idx >= 0) fishes.splice(idx, 1);
          p.mood = Math.min(50, p.mood + 26);
          p.hopVy = -180;
          showEmote(p, "heart", 2.0);
          spawnSparkles(p.x, p.y - p.size * 0.6, "#ffbc52", 8);
        }
      } else if (pointer.active && pointer.draggedPenguin === null) {
        const dx = pointer.x - p.x;
        const dy = pointer.y - (p.y - p.size * 0.45);
        const dist = Math.hypot(dx, dy);
        const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);

        // Shy startles from fast cursor
        if (p.temperament === "Shy" && dist < 85 && pointerSpeed > 420 && p.petCooldown <= 0) {
          p.dir = dx >= 0 ? 0 : 1;
          moveSpeed = p.baseSpeed * 1.9;
          p.petCooldown = 1.4;
          showEmote(p, "exclaim", 1.1);
        } else if (p.temperament === "Curious" && dist > 38 && dist < 155 && Math.abs(dy) < 55 && pointerSpeed < 120) {
          p.dir = dx >= 0 ? 1 : 0;
          if (p.emoteTimer <= 0 && Math.random() < 0.03) {
            showEmote(p, "curious", 1.3);
          }
        }
      }

      p.vx = (p.dir === 1 ? 1 : -1) * moveSpeed;
      p.x += p.vx * dt;
      p.frame = (p.frame + dt * (8.5 * (moveSpeed / 48))) % 8;

      // Occasional climb onto a nearby visible card from the floor
      if (p.surfaceId === -1 && p.stateTimer > 4.5 && !targetFish && Math.random() < 0.004) {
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
      if (!targetFish && p.stateTimer > 5 && Math.random() < napChance) {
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

      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fillStyle = `rgba(232, 245, 255, ${f.alpha.toFixed(2)})`;
      snowCtx.fill();
    }
  }

  function drawAccessory(p, drawX, drawY, size) {
    const cx = drawX + size * 0.5;
    const topY = drawY + size * 0.14;
    const faceOffset = p.dir === 1 ? size * 0.05 : -size * 0.05;

    ctx.save();
    if (p.role === "King") {
      // Golden 3-point crown
      ctx.fillStyle = "#f9c742";
      ctx.strokeStyle = "#8a5a00";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 8, topY + 2);
      ctx.lineTo(cx - 9, topY - 6);
      ctx.lineTo(cx - 3.5, topY - 2);
      ctx.lineTo(cx, topY - 8);
      ctx.lineTo(cx + 3.5, topY - 2);
      ctx.lineTo(cx + 9, topY - 6);
      ctx.lineTo(cx + 8, topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.role === "Chef") {
      // Crisp white chef toque
      ctx.fillStyle = "#f6f9ff";
      ctx.strokeStyle = "rgba(35, 50, 75, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx - 4.5, topY - 4, 4.5, 0, Math.PI * 2);
      ctx.arc(cx + 4.5, topY - 4, 4.5, 0, Math.PI * 2);
      ctx.arc(cx, topY - 6.5, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 6.5, topY - 3, 13, 5);
      ctx.strokeRect(cx - 6.5, topY - 3, 13, 5);
    } else if (p.role === "DJ") {
      // Neon cyan headphones
      ctx.strokeStyle = "#4be3ff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, topY + 3, 9.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.fillStyle = "#ff4e9b";
      ctx.fillRect(cx - 11.5, topY + 2, 3.6, 7);
      ctx.fillRect(cx + 7.9, topY + 2, 3.6, 7);
    } else if (p.role === "Sleepy") {
      // Cozy nightcap
      ctx.fillStyle = "#5c8dff";
      ctx.beginPath();
      ctx.moveTo(cx - 7, topY + 2);
      ctx.quadraticCurveTo(cx + faceOffset * -1.8, topY - 10, cx - faceOffset * 2.5, topY - 3);
      ctx.lineTo(cx + 7, topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx - faceOffset * 2.5, topY - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.role === "Baby") {
      // Little warm scarf
      ctx.fillStyle = "#ff5b6c";
      ctx.fillRect(cx - 6, drawY + size * 0.46, 12, 3.2);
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

  function renderColony() {
    ctx.clearRect(0, 0, viewW, viewH);

    // Draw fishes
    for (let i = 0; i < fishes.length; i++) {
      drawFish(fishes[i]);
    }

    // Draw penguins
    if (spritesReady) {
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

        drawEmote(p, p.x, drawY);
        drawNameplate(p, p.x, drawY);
      }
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
    return Boolean(target.closest("a, button, input, textarea, select, summary, [role='button'], [role='tab']"));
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
    const hit = overUi ? null : hitTestPenguin(nx, ny);
    pointer.hoveredPenguin = hit;

    if (hit) {
      document.body.style.cursor = "grab";
      const speed = Math.hypot(pointer.vx, pointer.vy);
      // Gentle cursor petting when moving softly across a penguin
      if (speed > 25 && speed < 520 && hit.petCooldown <= 0) {
        pointer.petAccum += speed * 0.016;
        if (pointer.petAccum > 28) {
          pointer.petAccum = 0;
          hit.petCooldown = 1.6;
          if (hit.temperament === "Grumpy") {
            hit.mood = Math.max(-45, hit.mood - 12);
            hit.dir = nx >= hit.x ? 0 : 1;
            hit.hopVy = -110;
            showEmote(hit, "angry", 1.7);
          } else {
            hit.mood = Math.min(50, hit.mood + 12);
            hit.hopVy = -95;
            showEmote(hit, hit.temperament === "Cuddly" ? "heart" : "sparkle", 1.6);
            spawnSparkles(hit.x, hit.y - hit.size * 0.65, hit.temperament === "Cuddly" ? "#ff689b" : "#ffd866", 5);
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
    if (e.button !== 0 || isInteractiveTarget(e.target)) return;
    const hit = hitTestPenguin(e.clientX, e.clientY);
    if (!hit) return;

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
      if (p.temperament === "Grumpy") {
        p.mood = Math.max(-45, p.mood - 8);
        showEmote(p, "angry", 1.5);
      } else {
        p.mood = Math.min(50, p.mood + 10);
        showEmote(p, p.temperament === "Cuddly" ? "heart" : "sparkle", 1.5);
        spawnSparkles(p.x, p.y - p.size * 0.6, "#74d3ff", 5);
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

    refreshSurfaces();
    renderSnow(dt, now / 1000);
    stepFishes(dt);
    stepPenguins(dt);
    stepParticles(dt);
    renderColony();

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

    // Showcase screenshot tabs
    const tabBtns = document.querySelectorAll(".win-tab");
    const desktopImg = document.getElementById("showcase-img-desktop");
    const optionsImg = document.getElementById("showcase-img-options");
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-preview");
        tabBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        if (desktopImg && optionsImg) {
          desktopImg.classList.toggle("is-visible", mode === "desktop");
          optionsImg.classList.toggle("is-visible", mode === "options");
        }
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
        updateCounter();
      });
    }

    const toggleSnowBtn = document.getElementById("btn-toggle-snow");
    const snowLabel = document.getElementById("snow-btn-label");
    if (toggleSnowBtn) {
      toggleSnowBtn.addEventListener("click", () => {
        snowEnabled = !snowEnabled;
        toggleSnowBtn.classList.toggle("is-active", snowEnabled);
        toggleSnowBtn.setAttribute("aria-pressed", snowEnabled ? "true" : "false");
        if (snowLabel) {
          snowLabel.textContent = snowEnabled ? "Snow" : "Snow Off";
        }
        if (!snowEnabled) {
          snowCtx.clearRect(0, 0, viewW, viewH);
        }
      });
    }
  }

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
