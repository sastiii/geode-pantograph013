const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const scaleSlider = document.getElementById("scale-slider");
const scaleValue = document.getElementById("scale-value");
const blueprintSlider = document.getElementById("blueprint-slider");
const blueprintValue = document.getElementById("blueprint-value");
const toggleTraceBtn = document.getElementById("toggle-trace-btn");
const clearBtn = document.getElementById("clear-btn");
const soundBtn = document.getElementById("sound-btn");
const statusText = document.getElementById("status-text");
const scoreText = document.getElementById("score-text");

const startScreen = document.getElementById("start-screen");
const playBtn = document.getElementById("play-btn");
const instructionsBtn = document.getElementById("instructions-btn");
const levelsBtn = document.getElementById("levels-btn");
const instructionsPanel = document.getElementById("instructions-panel");
const levelsPanel = document.getElementById("levels-panel");
const levelButtons = document.querySelectorAll(".level-btn");
const levelCompleteOverlay = document.getElementById("level-complete-overlay");
const nextLevelBtn = document.getElementById("next-level-btn");
const replayLevelBtn = document.getElementById("replay-level-btn");
const restartGameBtn = document.getElementById("restart-game-btn");
const loseOverlay = document.getElementById("lose-overlay");
const loseTagline = document.getElementById("lose-tagline");
const retryLevelBtn = document.getElementById("retry-level-btn");
const loseRestartBtn = document.getElementById("lose-restart-btn");
const hudLevel = document.getElementById("hud-level");
const hudScore = document.getElementById("hud-score");
const hudProgressFill = document.getElementById("hud-progress-fill");
const hudProgressText = document.getElementById("hud-progress-text");
const barrierPills = [
  document.getElementById("barrier-red"),
  document.getElementById("barrier-amber"),
  document.getElementById("barrier-cyan"),
];

const BASE_WIDTH = 960;
const BASE_HEIGHT = 580;

const scene = {
  width: BASE_WIDTH,
  height: BASE_HEIGHT,
  dpr: 1,
};

const state = {
  scale: Number(scaleSlider.value),
  drawing: true,
  isPointerDown: false,
  draggingAnchor: false,
  anchor: { x: 90, y: 290 },
  tracer: { x: 260, y: 290 },
  padCenter: { x: 260, y: 290 },
  padRadius: 115,
  geodeCenter: { x: 650, y: 290 },
  geodeRadius: 215,
  carvedPoints: [],
  segments: [],
  lastStylus: null,
  activeBlueprint: 0,
  snappedVertex: -1,
  matchedVertices: new Set(),
  patternCompleted: false,
  level3Unlocked: false,
  level3Stage: 0,
  score: 0,
  lives: 3,
  gameOver: false,
  hitCooldown: 0,
};

const level3Patterns = [
  {
    name: "Obsidian Rosette",
    scale: 2.2,
    points: Array.from({ length: 12 }, (_, i) => {
      const a = (Math.PI / 6) * i - Math.PI / 2;
      const r = i % 2 === 0 ? 0.84 : 0.42;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }),
  },
  {
    name: "Prism Spire",
    scale: 2.4,
    points: Array.from({ length: 14 }, (_, i) => {
      const a = (Math.PI / 7) * i - Math.PI / 2;
      const r = i % 2 === 0 ? 0.86 : 0.34;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }),
  },
  {
    name: "Grand Geode Lotus",
    scale: 2.6,
    points: Array.from({ length: 16 }, (_, i) => {
      const a = (Math.PI / 8) * i - Math.PI / 2;
      const r = i % 4 === 0 ? 0.88 : i % 2 === 0 ? 0.62 : 0.36;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }),
  },
];

const blueprints = [
  {
    name: "Quartz Diamond",
    points: [
      { x: 0, y: -0.78 },
      { x: 0.58, y: 0 },
      { x: 0, y: 0.78 },
      { x: -0.58, y: 0 },
    ],
  },
  {
    name: "Amethyst Hexagon",
    points: Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      return { x: Math.cos(a) * 0.74, y: Math.sin(a) * 0.74 };
    }),
  },
  {
    name: "Obsidian Rosette",
    points: Array.from({ length: 12 }, (_, i) => {
      const a = (Math.PI / 6) * i - Math.PI / 2;
      const r = i % 2 === 0 ? 0.84 : 0.42;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }),
  },
];

const keys = new Set();

const player = {
  x: 430,
  y: 440,
  vx: 0,
  vy: 0,
  speed: 240,
  accel: 12,
  target: null,
  facing: 1,
  walkPhase: 0,
  isMoving: false,
  nearPad: false,
  radius: 18,
  hitFlash: 0,
  lastTime: 0,
};

const obstacles = [
  { x: 145, y: 470, r: 24, color: "#f472b6", glow: "#f9a8d4", bump: 0 },
  { x: 395, y: 155, r: 22, color: "#a855f7", glow: "#d8b4fe", bump: 0 },
  { x: 435, y: 500, r: 20, color: "#6366f1", glow: "#a5b4fc", bump: 0 },
];

const shards = [
  { x: 260, y: 465, baseX: 260, baseY: 465, r: 12, field: 78, type: "repulse", color: "#2dd4bf", pulse: 0, moveX: 90, moveY: 0, speed: 1.4, phase: 0, minLevel: 0 },
  { x: 410, y: 310, baseX: 410, baseY: 310, r: 12, field: 82, type: "slow", color: "#f472b6", pulse: 0, moveX: 0, moveY: 75, speed: 1.8, phase: 1.7, minLevel: 0 },
  { x: 290, y: 205, baseX: 290, baseY: 205, r: 13, field: 72, type: "repulse", color: "#38bdf8", pulse: 0, moveX: 70, moveY: 40, speed: 2.2, phase: 0.8, minLevel: 2 },
  { x: 475, y: 390, baseX: 475, baseY: 390, r: 13, field: 74, type: "slow", color: "#c084fc", pulse: 0, moveX: 55, moveY: 60, speed: 2.0, phase: 2.5, minLevel: 2 },
];

const barriers = [
  { x: 325, y: 200, w: 12, h: 120, color: "#ef4444", glow: "rgba(239,68,68,0.65)", label: "RED", phase: 0, state: "active", alpha: 1 },
  { x: 455, y: 215, w: 12, h: 130, color: "#f59e0b", glow: "rgba(245,158,11,0.65)", label: "AMBER", phase: 2.2, state: "warning", alpha: 0.7 },
  { x: 210, y: 115, w: 120, h: 12, color: "#06b6d4", glow: "rgba(6,182,212,0.65)", label: "CYAN", phase: 4.4, state: "open", alpha: 0.2 },
];

const environment = {
  crystals: [
    // Top-left cluster
    { x: 42, y: 18, w: 22, h: 86, angle: 0.35, color: "#a855f7", glow: "#c084fc" },
    { x: 70, y: 10, w: 16, h: 62, angle: 0.52, color: "#2dd4bf", glow: "#5eead4" },
    { x: 20, y: 42, w: 18, h: 70, angle: 0.18, color: "#7c3aed", glow: "#a78bfa" },
    // Top-right cluster
    { x: 910, y: 16, w: 24, h: 92, angle: -0.32, color: "#2dd4bf", glow: "#5eead4" },
    { x: 878, y: 12, w: 18, h: 66, angle: -0.5, color: "#f472b6", glow: "#f9a8d4" },
    { x: 940, y: 48, w: 16, h: 72, angle: -0.18, color: "#7c3aed", glow: "#c4b5fd" },
    // Bottom-left cluster
    { x: 44, y: 562, w: 26, h: 98, angle: -0.28, color: "#7c3aed", glow: "#a78bfa" },
    { x: 76, y: 572, w: 18, h: 64, angle: -0.46, color: "#f472b6", glow: "#f9a8d4" },
    { x: 18, y: 525, w: 18, h: 74, angle: -0.12, color: "#2dd4bf", glow: "#5eead4" },
    // Bottom-right cluster
    { x: 912, y: 562, w: 26, h: 104, angle: 0.3, color: "#a855f7", glow: "#d8b4fe" },
    { x: 876, y: 572, w: 18, h: 68, angle: 0.48, color: "#2dd4bf", glow: "#5eead4" },
    { x: 940, y: 520, w: 18, h: 72, angle: 0.14, color: "#6366f1", glow: "#a5b4fc" },
  ],
  motes: Array.from({ length: 28 }, (_, i) => ({
    x: ((i * 137) % BASE_WIDTH),
    y: ((i * 91) % BASE_HEIGHT),
    r: 1.2 + (i % 3) * 0.9,
    speed: 0.0005 + (i % 5) * 0.00018,
    phase: i * 1.3,
    color: i % 3 === 0 ? "#5eead4" : i % 3 === 1 ? "#d8b4fe" : "#f9a8d4",
  })),
};

const sound = {
  ctx: null,
  enabled: false,
  musicTimer: null,
  step: 0,
  notes: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63],
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },
  playTone(freq, duration = 0.25, type = "sine", volume = 0.08) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },
  playSnap() {
    this.playTone(660 + Math.random() * 140, 0.22, "triangle", 0.09);
  },
  playBump() {
    this.playTone(170, 0.16, "sawtooth", 0.05);
  },
  playComplete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.35, "sine", 0.1), i * 110);
    });
  },
  startMusic() {
    if (this.musicTimer) return;
    this.musicTimer = setInterval(() => {
      if (!this.enabled) return;
      const freq = this.notes[this.step % this.notes.length];
      this.playTone(freq, 0.9, "sine", 0.025);
      this.step += 1;
    }, 950);
  },
  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  },
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.init();
      this.startMusic();
      this.playSnap();
    } else {
      this.stopMusic();
    }
    return this.enabled;
  },
};

function resizeCanvas() {
  const parent = canvas.parentElement;
  const availableWidth = parent ? parent.clientWidth - 28 : BASE_WIDTH;
  const aspect = BASE_HEIGHT / BASE_WIDTH;

  const displayWidth = Math.max(300, Math.min(availableWidth, 980));
  const displayHeight = Math.round(displayWidth * aspect);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  scene.width = displayWidth;
  scene.height = displayHeight;
  scene.dpr = dpr;

  canvas.style.width = `${displayWidth}px`;
  canvas.style.height = `${displayHeight}px`;
  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);

  // Scale drawing coordinate space so the logical 960x580 scene fits cleanly
  const scaleX = (displayWidth * dpr) / BASE_WIDTH;
  const scaleY = (displayHeight * dpr) / BASE_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
}

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * BASE_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * BASE_HEIGHT,
  };
}

function clampToPad(point) {
  const dx = point.x - state.padCenter.x;
  const dy = point.y - state.padCenter.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= state.padRadius) return point;
  return {
    x: state.padCenter.x + (dx / dist) * state.padRadius,
    y: state.padCenter.y + (dy / dist) * state.padRadius,
  };
}

function getOutputStylus(tracer) {
  const dx = tracer.x - state.padCenter.x;
  const dy = tracer.y - state.padCenter.y;
  return {
    x: state.geodeCenter.x + dx * state.scale,
    y: state.geodeCenter.y + dy * state.scale,
  };
}

function snapToBlueprintVertex(point) {
  const pattern = blueprints[state.activeBlueprint] || blueprints[0];
  const radius = state.padRadius * 0.9;
  const snapThreshold = state.activeBlueprint === 2 ? 12 : 16;

  state.snappedVertex = -1;
  for (let i = 0; i < pattern.points.length; i++) {
    const p = pattern.points[i];
    const vx = state.padCenter.x + p.x * radius;
    const vy = state.padCenter.y + p.y * radius;
    if (Math.hypot(point.x - vx, point.y - vy) <= snapThreshold) {
      state.snappedVertex = i;
      return { x: vx, y: vy };
    }
  }
  return point;
}

function updateTracer(rawPoint) {
  const clamped = clampToPad(rawPoint);
  state.tracer = snapToBlueprintVertex(clamped);
  const stylus = getOutputStylus(state.tracer);

  if (state.drawing && state.isPointerDown) {
    const distFromCenter = Math.hypot(
      stylus.x - state.geodeCenter.x,
      stylus.y - state.geodeCenter.y
    );

    if (distFromCenter <= state.geodeRadius - 12) {
      if (state.lastStylus) {
        state.segments.push({
          x1: state.lastStylus.x,
          y1: state.lastStylus.y,
          x2: stylus.x,
          y2: stylus.y,
        });
      }
      state.carvedPoints.push(stylus);
      state.lastStylus = stylus;

      const pattern = blueprints[state.activeBlueprint] || blueprints[0];
      if (state.snappedVertex >= 0 && !state.matchedVertices.has(state.snappedVertex)) {
        state.matchedVertices.add(state.snappedVertex);
        // Award accuracy points for each newly connected blueprint vertex
        state.score += state.activeBlueprint === 2 ? 40 : state.activeBlueprint === 1 ? 30 : 25;
        sound.playSnap();
      }

      const total = pattern.points.length;
      const hit = state.matchedVertices.size;
      const pct = Math.round((hit / total) * 100);

      if (hit >= total && !state.patternCompleted) {
        state.patternCompleted = true;
        sound.playComplete();
        const bonus = state.activeBlueprint === 2 ? 500 : state.activeBlueprint === 1 ? 300 : 150;
        state.score += bonus;
        scoreText.textContent = `Score: ${state.score} · ${pattern.name} Complete! (+${bonus})`;
        statusText.textContent = `Awesome! You accurately traced ${pattern.name} for +${bonus} bonus pts!`;
        if (levelCompleteOverlay) {
          const titleEl = document.getElementById("complete-title");
          const taglineEl = levelCompleteOverlay.querySelector(".start-tagline");
          const rewardItems = levelCompleteOverlay.querySelectorAll(".reward-item");
          if (state.activeBlueprint === 0) {
            if (titleEl) titleEl.textContent = "Level 1 Complete!";
            if (taglineEl) taglineEl.textContent = "You mastered the Quartz Diamond two-node pantograph";
            if (rewardItems[0]) rewardItems[0].innerHTML = "<strong>+150</strong><span>Crystal Shards</span>";
            if (rewardItems[1]) rewardItems[1].innerHTML = "<strong>★</strong><span>Quartz Apprentice</span>";
            if (nextLevelBtn) nextLevelBtn.textContent = "Continue to Level 2";
            levelCompleteOverlay.classList.remove("hidden");
          } else if (state.activeBlueprint === 1) {
            state.level3Unlocked = true;
            if (levelButtons[2]) {
              levelButtons[2].disabled = false;
              levelButtons[2].textContent = "3 · Obsidian";
            }
            if (titleEl) titleEl.textContent = "Level 2 Complete!";
            if (taglineEl) taglineEl.textContent = "Level 3 (Obsidian Star) is now unlocked!";
            if (rewardItems[0]) rewardItems[0].innerHTML = "<strong>+300</strong><span>Crystal Shards</span>";
            if (rewardItems[1]) rewardItems[1].innerHTML = "<strong>◆</strong><span>Amethyst Artisan</span>";
            if (nextLevelBtn) nextLevelBtn.textContent = "Continue to Level 3";
            levelCompleteOverlay.classList.remove("hidden");
          } else if (state.activeBlueprint === 2 && state.level3Stage < level3Patterns.length - 1) {
            state.level3Stage += 1;
            const nextPat = level3Patterns[state.level3Stage];
            blueprints[2] = nextPat;
            state.scale = nextPat.scale;
            scaleSlider.value = String(nextPat.scale);
            scaleValue.textContent = `${nextPat.scale.toFixed(1)}x`;
            state.segments = [];
            state.carvedPoints = [];
            state.lastStylus = null;
            state.matchedVertices.clear();
            state.patternCompleted = false;
            scoreText.textContent = `Stage ${state.level3Stage + 1}/${level3Patterns.length}: ${nextPat.name}`;
            statusText.textContent = `Challenge up! Trace ${nextPat.name} at ${nextPat.scale.toFixed(1)}x scale.`;
          } else if (state.activeBlueprint === 2) {
            if (titleEl) titleEl.textContent = "Victory! Master Geode Carved!";
            if (taglineEl) taglineEl.textContent = "You conquered every Level 3 scaling challenge!";
            if (rewardItems[0]) rewardItems[0].innerHTML = "<strong>+1000</strong><span>Crystal Shards</span>";
            if (rewardItems[1]) rewardItems[1].innerHTML = "<strong>✦</strong><span>Grand Pantographer</span>";
            if (nextLevelBtn) nextLevelBtn.textContent = "Play Again";
            levelCompleteOverlay.classList.remove("hidden");
          }
        }
      } else if (!state.patternCompleted) {
        scoreText.textContent = `Score: ${state.score} · Accuracy: ${pct}% (${hit}/${total} pts)`;
        statusText.textContent =
          state.snappedVertex >= 0
            ? `Snapped to blueprint point ${state.snappedVertex + 1}`
            : "Carving crystal facet...";
      }
    } else {
      state.lastStylus = null;
      statusText.textContent = "Stylus reached geode rim";
    }
  }
}

function drawBlueprintShape(center, radius, pattern, strokeStyle, lineWidth, fillStyle) {
  const pts = pattern.points;
  if (!pts || pts.length < 2) return;

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = center.x + p.x * radius;
    const py = center.y + p.y * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();

  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Small guide vertices (highlight matched & snapped points)
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const px = center.x + p.x * radius;
    const py = center.y + p.y * radius;
    const matched = state.matchedVertices.has(i);
    const snapped = state.snappedVertex === i;

    ctx.beginPath();
    ctx.arc(px, py, snapped ? 6.5 : matched ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = matched ? "#5eead4" : snapped ? "#f472b6" : strokeStyle;
    if (matched || snapped) {
      ctx.shadowColor = matched ? "#2dd4bf" : "#f472b6";
      ctx.shadowBlur = 10;
    } else {
      ctx.shadowBlur = 0;
    }
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawGeode() {
  const { x, y } = state.geodeCenter;
  const r = state.activeBlueprint === 2 ? state.geodeRadius + 24 : state.geodeRadius;

  // Outer stone shell
  ctx.beginPath();
  ctx.arc(x, y, r + 14, 0, Math.PI * 2);
  ctx.fillStyle = "#34304a";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#5b547d";
  ctx.stroke();

  // Inner crystal cavity
  const grad = ctx.createRadialGradient(x, y, 20, x, y, r);
  grad.addColorStop(0, "#1c1338");
  grad.addColorStop(0.7, "#3b216b");
  grad.addColorStop(0.92, "#7c3aed");
  grad.addColorStop(1, "#c4b5fd");

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Scaled target shape projected on the giant crystal wall
  const pattern = blueprints[state.activeBlueprint] || blueprints[0];
  const targetRadius = Math.min(r - 22, state.padRadius * state.scale);
  drawBlueprintShape(
    state.geodeCenter,
    targetRadius,
    pattern,
    "rgba(216, 180, 254, 0.72)",
    2.5,
    "rgba(168, 85, 247, 0.08)"
  );

  ctx.save();
  ctx.fillStyle = "rgba(233, 213, 255, 0.8)";
  ctx.font = "12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Target: ${pattern.name}`, x, y + r - 18);
  ctx.restore();

  // Carved lines
  if (state.segments.length > 0) {
    ctx.save();
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.shadowColor = "#2dd4bf";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (const seg of state.segments) {
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawTracerPad() {
  const { x, y } = state.padCenter;
  const r = state.padRadius;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = player.nearPad ? "rgba(45, 212, 191, 0.14)" : "rgba(167, 139, 250, 0.08)";
  ctx.fill();
  ctx.lineWidth = player.nearPad ? 3 : 2;
  ctx.strokeStyle = player.nearPad ? "rgba(45, 212, 191, 0.85)" : "rgba(167, 139, 250, 0.45)";
  if (player.nearPad) {
    ctx.shadowColor = "#2dd4bf";
    ctx.shadowBlur = 14;
  }
  ctx.stroke();

  // Miniature blueprint crosshair & concentric guide ring
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(196, 181, 253, 0.22)";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Miniature blueprint pattern inside the Tracer Pad
  const pattern = blueprints[state.activeBlueprint] || blueprints[0];
  drawBlueprintShape(
    state.padCenter,
    r * 0.9,
    pattern,
    "rgba(94, 234, 212, 0.85)",
    2,
    "rgba(45, 212, 191, 0.08)"
  );

  ctx.fillStyle = player.nearPad ? "#5eead4" : "#b0a9d4";
  ctx.font = "13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    player.nearPad
      ? `Blueprint ${r}px · ${state.scale.toFixed(1)}x (Hold Space or Drag)`
      : `Blueprint ${r}px · Scale ${state.scale.toFixed(1)}x`,
    x,
    y + r + 24
  );
}

function drawQuartzBar(p1, p2, highlight = "#e9d5ff") {
  ctx.save();
  // Soft outer glow
  ctx.strokeStyle = "rgba(168, 85, 247, 0.35)";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Translucent quartz rod body
  const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
  grad.addColorStop(0, "rgba(243, 232, 255, 0.9)");
  grad.addColorStop(0.5, highlight);
  grad.addColorStop(1, "rgba(94, 234, 212, 0.85)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Inner crystalline glint
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
  ctx.restore();
}

function drawFacetNode(pt, radius, fill, stroke, label) {
  ctx.save();
  ctx.translate(pt.x, pt.y);
  ctx.shadowColor = fill;
  ctx.shadowBlur = 14;

  // Diamond-cut quartz node
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius, 0);
  ctx.lineTo(0, radius);
  ctx.lineTo(-radius, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.55);
  ctx.lineTo(radius * 0.55, 0);
  ctx.lineTo(0, radius * 0.15);
  ctx.lineTo(-radius * 0.55, 0);
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.fillStyle = "#e9d5ff";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 0, radius + 14);
  }
  ctx.restore();
}

function drawPantographArms(stylus) {
  const anchor = state.anchor;
  const tracer = state.tracer;

  // Level 1: Simple two-node pantograph (Tracer -> Stylus) for the intro challenge
  if (state.activeBlueprint === 0) {
    drawQuartzBar(tracer, stylus, "#99f6e4");
    drawFacetNode(tracer, 12, "#a855f7", "#ffffff", "Tracer");
    drawFacetNode(
      stylus,
      10,
      state.drawing ? "#2dd4bf" : "#f59e0b",
      "#ffffff",
      "Stylus"
    );

    ctx.save();
    ctx.fillStyle = "rgba(233, 213, 255, 0.85)";
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    const hit = state.matchedVertices.size;
    const total = blueprints[0].points.length;
    ctx.fillText(
      `Level 1 Intro: Connect all ${total} Quartz Diamond points (${hit}/${total})`,
      BASE_WIDTH * 0.5,
      36
    );
    ctx.restore();
    return;
  }

  // Levels 2 & 3: Advanced multi-node pantograph linkage
  const midX = (anchor.x + stylus.x) * 0.5;
  const midY = (anchor.y + stylus.y) * 0.5;
  const upperJoint = {
    x: midX - (tracer.y - anchor.y) * 0.18,
    y: Math.min(anchor.y, stylus.y) - 92,
  };
  const lowerJoint = {
    x: tracer.x + (stylus.x - anchor.x) * 0.22,
    y: Math.max(anchor.y, tracer.y) + 78,
  };
  const pivotHub = {
    x: (anchor.x + upperJoint.x + lowerJoint.x + stylus.x) * 0.25,
    y: (anchor.y + upperJoint.y + lowerJoint.y + stylus.y) * 0.25,
  };

  // Connecting quartz facet rods
  drawQuartzBar(anchor, upperJoint, "#d8b4fe");
  drawQuartzBar(upperJoint, stylus, "#99f6e4");
  drawQuartzBar(anchor, tracer, "#c4b5fd");
  drawQuartzBar(tracer, upperJoint, "#f5d0fe");
  drawQuartzBar(tracer, lowerJoint, "#a5b4fc");
  drawQuartzBar(lowerJoint, stylus, "#5eead4");
  drawQuartzBar(pivotHub, anchor, "#a78bfa");
  drawQuartzBar(pivotHub, upperJoint, "#e879f9");
  drawQuartzBar(pivotHub, lowerJoint, "#818cf8");
  drawQuartzBar(pivotHub, stylus, "#2dd4bf");

  // Level 3: Extra harmonic stabilizer nodes for the complex multi-node pantograph
  if (state.activeBlueprint === 2) {
    const crownNode = {
      x: (upperJoint.x + stylus.x) * 0.5,
      y: upperJoint.y - 26,
    };
    const keelNode = {
      x: (lowerJoint.x + stylus.x) * 0.5,
      y: lowerJoint.y + 24,
    };
    drawQuartzBar(upperJoint, crownNode, "#f0abfc");
    drawQuartzBar(crownNode, stylus, "#5eead4");
    drawQuartzBar(crownNode, pivotHub, "#c084fc");
    drawQuartzBar(lowerJoint, keelNode, "#818cf8");
    drawQuartzBar(keelNode, stylus, "#2dd4bf");
    drawQuartzBar(keelNode, pivotHub, "#f472b6");
    drawFacetNode(crownNode, 7, "#f0abfc", "#ffffff", "Crown");
    drawFacetNode(keelNode, 7, "#38bdf8", "#ffffff", "Keel");
  }

  // Linked diamond nodes
  drawFacetNode(anchor, 10, "#94a3b8", "#f8fafc", "Anchor");
  drawFacetNode(upperJoint, 8, "#c084fc", "#f5d0fe");
  drawFacetNode(lowerJoint, 8, "#818cf8", "#e0e7ff");
  drawFacetNode(pivotHub, 9, "#e879f9", "#ffffff", "Hub");
  drawFacetNode(tracer, 11, "#a855f7", "#ffffff", "Tracer");
  drawFacetNode(
    stylus,
    9,
    state.drawing ? "#2dd4bf" : "#f59e0b",
    "#ffffff",
    "Stylus"
  );

  // Active level challenge banner
  ctx.save();
  ctx.fillStyle = "rgba(233, 213, 255, 0.88)";
  ctx.font = "12px system-ui, sans-serif";
  ctx.textAlign = "center";
  const activePattern = blueprints[state.activeBlueprint] || blueprints[1];
  const hit = state.matchedVertices.size;
  const total = activePattern.points.length;
  const levelNum = state.activeBlueprint + 1;
  ctx.fillText(
    `Level ${levelNum}: Multi-Node Pantograph · Connect ${activePattern.name} points (${hit}/${total})`,
    BASE_WIDTH * 0.5,
    36
  );
  ctx.restore();
}

function drawCaveBackground() {
  const bg = ctx.createRadialGradient(
    state.geodeCenter.x,
    state.geodeCenter.y,
    40,
    BASE_WIDTH * 0.5,
    BASE_HEIGHT * 0.5,
    620
  );
  bg.addColorStop(0, "#211542");
  bg.addColorStop(0.55, "#110c26");
  bg.addColorStop(1, "#060510");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

  // Subtle ambient cave light shafts
  ctx.save();
  ctx.globalAlpha = 0.07;
  const shaft = ctx.createLinearGradient(180, 0, 760, BASE_HEIGHT);
  shaft.addColorStop(0, "#2dd4bf");
  shaft.addColorStop(0.5, "#a855f7");
  shaft.addColorStop(1, "transparent");
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(140, 0);
  ctx.lineTo(360, 0);
  ctx.lineTo(820, BASE_HEIGHT);
  ctx.lineTo(520, BASE_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Top cave rock wall
  ctx.fillStyle = "#161229";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(BASE_WIDTH, 0);
  ctx.lineTo(BASE_WIDTH, 68);
  ctx.lineTo(890, 46);
  ctx.lineTo(815, 22);
  ctx.lineTo(720, 38);
  ctx.lineTo(630, 18);
  ctx.lineTo(510, 34);
  ctx.lineTo(410, 16);
  ctx.lineTo(300, 32);
  ctx.lineTo(195, 20);
  ctx.lineTo(105, 48);
  ctx.lineTo(0, 72);
  ctx.closePath();
  ctx.fill();

  // Bottom cave rock wall
  ctx.beginPath();
  ctx.moveTo(0, BASE_HEIGHT);
  ctx.lineTo(0, BASE_HEIGHT - 74);
  ctx.lineTo(95, BASE_HEIGHT - 44);
  ctx.lineTo(185, BASE_HEIGHT - 22);
  ctx.lineTo(290, BASE_HEIGHT - 38);
  ctx.lineTo(420, BASE_HEIGHT - 18);
  ctx.lineTo(540, BASE_HEIGHT - 36);
  ctx.lineTo(670, BASE_HEIGHT - 20);
  ctx.lineTo(790, BASE_HEIGHT - 40);
  ctx.lineTo(885, BASE_HEIGHT - 54);
  ctx.lineTo(BASE_WIDTH, BASE_HEIGHT - 72);
  ctx.lineTo(BASE_WIDTH, BASE_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawCrystalCluster(c, time) {
  const pulse = 0.78 + Math.sin(time * 0.002 + c.x * 0.05) * 0.22;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);

  ctx.shadowColor = c.glow;
  ctx.shadowBlur = 18 * pulse;

  const isBottom = c.y > BASE_HEIGHT / 2;
  const dir = isBottom ? -1 : 1;
  const h = c.h;
  const w = c.w;

  // Main faceted crystal body
  const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, dir * h);
  grad.addColorStop(0, c.color);
  grad.addColorStop(0.7, c.glow);
  grad.addColorStop(1, "#ffffff");

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.35, dir * h * 0.72);
  ctx.lineTo(0, dir * h);
  ctx.lineTo(w * 0.35, dir * h * 0.72);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  // Inner facet highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, dir * h);
  ctx.lineTo(w * 0.35, dir * h * 0.72);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFloatingMotes(time) {
  ctx.save();
  for (const m of environment.motes) {
    const x = m.x + Math.sin(time * m.speed + m.phase) * 14;
    const y = m.y + Math.cos(time * m.speed * 0.9 + m.phase) * 10;
    const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 0.0024 + m.phase));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = m.color;
    ctx.shadowColor = m.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x, y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function updatePlayer(time) {
  const dt = player.lastTime ? Math.min((time - player.lastTime) / 1000, 0.05) : 0;
  player.lastTime = time;

  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

  if (dx !== 0 || dy !== 0) {
    // Keyboard overrides any active mouse move target
    player.target = null;
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
  } else if (player.target) {
    const tx = player.target.x - player.x;
    const ty = player.target.y - player.y;
    const dist = Math.hypot(tx, ty);
    if (dist > 8) {
      dx = tx / dist;
      dy = ty / dist;
    } else {
      player.target = null;
    }
  }

  const desiredVx = dx * player.speed;
  const desiredVy = dy * player.speed;
  const blend = Math.min(1, player.accel * dt);
  player.vx += (desiredVx - player.vx) * blend;
  player.vy += (desiredVy - player.vy) * blend;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const currentSpeed = Math.hypot(player.vx, player.vy);
  if (currentSpeed > 12) {
    if (Math.abs(player.vx) > 6) player.facing = player.vx > 0 ? 1 : -1;
    player.isMoving = true;
    player.walkPhase += dt * (7 + (currentSpeed / player.speed) * 6);
  } else {
    player.isMoving = false;
  }

  // Keep player inside the open cavern area
  player.x = Math.max(48, Math.min(BASE_WIDTH - 48, player.x));
  player.y = Math.max(105, Math.min(BASE_HEIGHT - 85, player.y));

  // Circle-circle collision detection with crystal obstacles
  if (state.hitCooldown > 0) state.hitCooldown = Math.max(0, state.hitCooldown - dt);
  if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt * 3);
  for (const obs of obstacles) {
    if (obs.bump > 0) obs.bump = Math.max(0, obs.bump - dt * 3);
    const ox = player.x - obs.x;
    const oy = player.y - obs.y;
    const dist = Math.hypot(ox, oy);
    const minDist = player.radius + obs.r;
    if (dist < minDist) {
      const nx = dist > 0.001 ? ox / dist : 1;
      const ny = dist > 0.001 ? oy / dist : 0;
      const overlap = minDist - dist;
      player.x += nx * overlap;
      player.y += ny * overlap;
      player.vx *= 0.4;
      player.vy *= 0.4;
      player.target = null;
      player.hitFlash = 1;
      obs.bump = 1;
      sound.playBump();
      if (state.hitCooldown <= 0 && !state.gameOver) {
        state.lives = Math.max(0, state.lives - 1);
        state.hitCooldown = 1.2;
        if (state.lives === 0) triggerLose();
        else statusText.textContent = `Crystal obstacle collision! Lives left: ${state.lives}`;
      } else {
        statusText.textContent = "Crystal obstacle collision!";
      }
    }
  }

  // Resonant crystal shard field interactions affecting player movement
  const movingShards = state.activeBlueprint >= 1;
  for (const shard of shards) {
    if (state.activeBlueprint < shard.minLevel) continue;
    if (movingShards) {
      shard.x = shard.baseX + Math.sin(time * 0.001 * shard.speed + shard.phase) * shard.moveX;
      shard.y = shard.baseY + Math.cos(time * 0.001 * shard.speed + shard.phase) * shard.moveY;
    } else {
      shard.x = shard.baseX;
      shard.y = shard.baseY;
    }

    const sx = player.x - shard.x;
    const sy = player.y - shard.y;
    const dist = Math.hypot(sx, sy);
    const coreMin = player.radius + shard.r;
    if (dist < coreMin && dist > 0.001) {
      // Smooth elastic bounce off the solid crystal shard core
      const nx = sx / dist;
      const ny = sy / dist;
      player.x += nx * (coreMin - dist);
      player.y += ny * (coreMin - dist);
      player.vx = nx * 210;
      player.vy = ny * 210;
      player.target = null;
      shard.pulse = 1;
      statusText.textContent = "Bounced off resonant crystal shard!";
    } else if (dist < shard.field && dist > 0.001) {
      shard.pulse = 1;
      const strength = 1 - dist / shard.field;
      if (shard.type === "repulse") {
        // Push the player gently outward from the shard
        const force = 260 * strength * dt;
        player.vx += (sx / dist) * force;
        player.vy += (sy / dist) * force;
        statusText.textContent = "Repulsed by resonant crystal shard!";
      } else if (shard.type === "slow") {
        // Dampen movement speed inside the humming shard field
        const damp = Math.max(0.55, 1 - strength * 0.45);
        player.vx *= damp;
        player.vy *= damp;
        statusText.textContent = "Slowed by humming crystal shard!";
      }
    } else if (shard.pulse > 0) {
      shard.pulse = Math.max(0, shard.pulse - dt * 2.5);
    }
  }

  // Update color-coded barriers (active -> warning -> open) & block player when active
  const isLevel3 = state.activeBlueprint === 2;
  const cycleSec = isLevel3 ? 3.0 : state.activeBlueprint >= 1 ? 4.4 : 6.6;
  const activeEnd = isLevel3 ? 1.5 : state.activeBlueprint >= 1 ? 2.1 : 2.8;
  const warningEnd = isLevel3 ? 2.2 : state.activeBlueprint >= 1 ? 3.2 : 4.2;
  for (const b of barriers) {
    const t = ((time * 0.001) + b.phase) % cycleSec;
    if (t < activeEnd) {
      b.state = "active";
      b.timeLeft = Math.max(0, activeEnd - t);
    } else if (t < warningEnd) {
      b.state = "warning";
      b.timeLeft = Math.max(0, warningEnd - t);
    } else {
      b.state = "open";
      b.timeLeft = Math.max(0, cycleSec - t);
    }

    const targetAlpha =
      b.state === "active"
        ? 1
        : b.state === "warning"
          ? 0.45 + 0.4 * Math.abs(Math.sin(time * 0.015))
          : 0.16;
    b.alpha += (targetAlpha - b.alpha) * Math.min(1, dt * 8);

    if (b.state === "active") {
      const closestX = Math.max(b.x, Math.min(player.x, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(player.y, b.y + b.h));
      const bx = player.x - closestX;
      const by = player.y - closestY;
      const bDist = Math.hypot(bx, by);
      if (bDist < player.radius) {
        const nx = bDist > 0.001 ? bx / bDist : 1;
        const ny = bDist > 0.001 ? by / bDist : 0;
        const overlap = player.radius - bDist;
        player.x += nx * overlap;
        player.y += ny * overlap;
        player.vx *= 0.35;
        player.vy *= 0.35;
        player.target = null;
        statusText.textContent = `${b.label} barrier is active! Wait for it to open.`;
      }
    }
  }

  // Check proximity to the Tracer Pad for pantograph interaction
  const padDist = Math.hypot(player.x - state.padCenter.x, player.y - state.padCenter.y);
  player.nearPad = padDist <= state.padRadius + 48;

  // When player is near the pad or holding Space, link character movement to the pantograph
  if (player.nearPad && (keys.has("Space") || (player.isMoving && !state.isPointerDown))) {
    const mapped = clampToPad({ x: player.x, y: player.y });
    if (keys.has("Space")) {
      const prevDown = state.isPointerDown;
      state.isPointerDown = true;
      updateTracer(mapped);
      state.isPointerDown = prevDown;
    } else {
      state.tracer = mapped;
    }
  }
}

function drawPlayer(time) {
  const bob = player.isMoving
    ? Math.abs(Math.sin(player.walkPhase)) * -5
    : Math.sin(time * 0.004) * 2.5;
  const legSwing = player.isMoving ? Math.sin(player.walkPhase) * 9 : 0;
  const armSwing = player.isMoving ? Math.cos(player.walkPhase) * 8 : 0;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Soft ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.beginPath();
  ctx.ellipse(0, 26, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  ctx.scale(player.facing, 1);

  // Back leg
  ctx.strokeStyle = "#6366f1";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, 6);
  ctx.lineTo(-4 - legSwing, 23);
  ctx.stroke();

  // Front leg
  ctx.strokeStyle = "#818cf8";
  ctx.beginPath();
  ctx.moveTo(4, 6);
  ctx.lineTo(4 + legSwing, 23);
  ctx.stroke();

  // Cloak / torso
  const bodyGrad = ctx.createLinearGradient(-12, -16, 12, 12);
  bodyGrad.addColorStop(0, "#7c3aed");
  bodyGrad.addColorStop(1, "#312e81");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-11, 10);
  ctx.lineTo(-8, -14);
  ctx.lineTo(8, -14);
  ctx.lineTo(12, 10);
  ctx.closePath();
  ctx.fill();

  // Lantern arm holding a glowing crystal shard
  ctx.strokeStyle = "#c4b5fd";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(6, -8);
  ctx.lineTo(16, -2 + armSwing * 0.4);
  ctx.stroke();

  ctx.save();
  ctx.translate(18, -3 + armSwing * 0.4);
  ctx.fillStyle = "#5eead4";
  ctx.shadowColor = "#2dd4bf";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(4, 0);
  ctx.lineTo(0, 7);
  ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Head
  ctx.fillStyle = "#e0e7ff";
  ctx.beginPath();
  ctx.arc(0, -23, 10, 0, Math.PI * 2);
  ctx.fill();

  // Explorer crystal visor / eyes
  ctx.fillStyle = "#2dd4bf";
  ctx.shadowColor = "#2dd4bf";
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(4, -24, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Small amethyst crest on hood
  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.moveTo(-3, -32);
  ctx.lineTo(0, -39);
  ctx.lineTo(3, -32);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawObstacles(time) {
  for (const obs of obstacles) {
    const pulse = 1 + obs.bump * 0.14 + Math.sin(time * 0.003 + obs.x) * 0.03;
    ctx.save();
    ctx.translate(obs.x, obs.y);
    ctx.scale(pulse, pulse);

    ctx.shadowColor = obs.bump > 0 ? "#ffffff" : obs.glow;
    ctx.shadowBlur = obs.bump > 0 ? 24 : 14;

    // Faceted crystal cluster obstacle (hexagon)
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * obs.r;
      const py = Math.sin(a) * obs.r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(-obs.r * 0.25, -obs.r * 0.25, 2, 0, 0, obs.r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.45, obs.glow);
    grad.addColorStop(1, obs.color);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = obs.bump > 0 ? "#5eead4" : "rgba(255,255,255,0.45)";
    ctx.stroke();
    ctx.restore();
  }
}

function drawShards(time) {
  for (const shard of shards) {
    if (state.activeBlueprint < shard.minLevel) continue;
    const wave = 0.5 + 0.5 * Math.sin(time * 0.005 + shard.x * 0.03);
    const ringRadius = shard.field * (0.45 + wave * 0.55);

    ctx.save();
    ctx.translate(shard.x, shard.y);

    // Expanding resonance wave ring
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = shard.color;
    ctx.globalAlpha = 0.18 + shard.pulse * 0.35 + (1 - wave) * 0.18;
    ctx.lineWidth = shard.pulse > 0 ? 2.5 : 1.5;
    ctx.stroke();

    // Subtle field boundary
    ctx.globalAlpha = 0.12 + shard.pulse * 0.12;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, shard.field, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Core floating shard
    ctx.globalAlpha = 1;
    ctx.rotate(Math.sin(time * 0.002 + shard.y) * 0.18);
    ctx.shadowColor = shard.color;
    ctx.shadowBlur = 16 + shard.pulse * 12;
    ctx.fillStyle = shard.color;
    ctx.beginPath();
    ctx.moveTo(0, -shard.r * 1.45);
    ctx.lineTo(shard.r * 0.72, 0);
    ctx.lineTo(0, shard.r * 1.45);
    ctx.lineTo(-shard.r * 0.72, 0);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath();
    ctx.moveTo(0, -shard.r * 0.9);
    ctx.lineTo(shard.r * 0.35, 0);
    ctx.lineTo(0, shard.r * 0.2);
    ctx.lineTo(-shard.r * 0.35, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

function drawBarriers(time) {
  for (const b of barriers) {
    ctx.save();
    ctx.globalAlpha = b.alpha;
    ctx.fillStyle = b.color;
    ctx.shadowColor = b.glow;
    ctx.shadowBlur = b.state === "active" ? 18 : b.state === "warning" ? 12 : 4;

    if (b.state === "open") {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.setLineDash([]);
    } else {
      ctx.fillRect(b.x, b.y, b.w, b.h);
      // Animated energy shimmer
      const shimmer = 0.25 + 0.35 * Math.sin(time * 0.012 + b.phase);
      ctx.fillStyle = `rgba(255, 255, 255, ${shimmer})`;
      if (b.w < b.h) {
        ctx.fillRect(b.x + 3, b.y, b.w - 6, b.h);
      } else {
        ctx.fillRect(b.x, b.y + 3, b.w, b.h - 6);
      }
    }

    // Emitter end caps
    ctx.globalAlpha = 0.95;
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#e2e8f0";
    if (b.w < b.h) {
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, b.y, 6, 0, Math.PI * 2);
      ctx.arc(b.x + b.w / 2, b.y + b.h, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(b.x, b.y + b.h / 2, 6, 0, Math.PI * 2);
      ctx.arc(b.x + b.w, b.y + b.h / 2, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timed countdown badge in Level 3
    if (state.activeBlueprint === 2 && typeof b.timeLeft === "number") {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        `${b.label} ${b.timeLeft.toFixed(1)}s`,
        b.x + b.w / 2,
        b.y - 10
      );
    }
    ctx.restore();
  }
}

function updateHud() {
  const levelNames = ["1 · Quartz", "2 · Amethyst", "3 · Obsidian"];
  if (hudLevel) hudLevel.textContent = levelNames[state.activeBlueprint] || "1 · Quartz";
  if (hudScore) hudScore.textContent = String(state.score);

  const pattern = blueprints[state.activeBlueprint] || blueprints[0];
  const pct = Math.round((state.matchedVertices.size / Math.max(1, pattern.points.length)) * 100);
  if (hudProgressFill) hudProgressFill.style.width = `${pct}%`;
  if (hudProgressText) hudProgressText.textContent = `${pct}%`;

  barriers.forEach((b, i) => {
    const pill = barrierPills[i];
    if (!pill) return;
    pill.classList.toggle("active", b.state === "active");
    pill.classList.toggle("warning", b.state === "warning");
    pill.textContent = `${b.label} ${b.state.toUpperCase()}`;
  });
}

function render(time = 0) {
  updatePlayer(time);
  updateHud();
  ctx.clearRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

  drawCaveBackground();
  for (const crystal of environment.crystals) {
    drawCrystalCluster(crystal, time);
  }
  drawFloatingMotes(time);

  drawObstacles(time);
  drawShards(time);
  drawBarriers(time);
  drawTracerPad();
  drawGeode();
  const stylus = getOutputStylus(state.tracer);
  drawPantographArms(stylus);
  drawPlayer(time);

  requestAnimationFrame(render);
}

function bindEvents() {
  window.addEventListener("resize", resizeCanvas);

  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space"].includes(event.code)) {
      keys.add(event.code);
      event.preventDefault();
    }
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
    if (event.code === "Space") {
      state.lastStylus = null;
    }
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });

  canvas.addEventListener("pointerdown", (event) => {
    const pt = getCanvasPoint(event);
    const anchorDist = Math.hypot(pt.x - state.anchor.x, pt.y - state.anchor.y);
    const padDist = Math.hypot(pt.x - state.padCenter.x, pt.y - state.padCenter.y);

    if (anchorDist <= 18) {
      state.draggingAnchor = true;
      canvas.setPointerCapture(event.pointerId);
      statusText.textContent = "Repositioning pantograph anchor...";
    } else if (padDist <= state.padRadius + 16) {
      state.isPointerDown = true;
      state.lastStylus = null;
      canvas.setPointerCapture(event.pointerId);
      updateTracer(pt);
    } else {
      // Click outside the Tracer Pad to smoothly walk the player there
      player.target = pt;
      statusText.textContent = "Moving explorer...";
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    const pt = getCanvasPoint(event);
    if (state.draggingAnchor) {
      state.anchor.x = Math.max(40, Math.min(260, pt.x));
      state.anchor.y = Math.max(110, Math.min(BASE_HEIGHT - 110, pt.y));
    } else if (state.isPointerDown) {
      updateTracer(pt);
    }
  });

  canvas.addEventListener("pointerup", () => {
    state.isPointerDown = false;
    state.draggingAnchor = false;
    state.lastStylus = null;
    statusText.textContent = "Ready — drag the Tracer Pad or Anchor node";
  });

  canvas.addEventListener("pointercancel", () => {
    state.isPointerDown = false;
    state.draggingAnchor = false;
    state.lastStylus = null;
  });

  scaleSlider.addEventListener("input", () => {
    state.scale = Number(scaleSlider.value);
    scaleValue.textContent = `${state.scale.toFixed(1)}x`;
  });

  if (blueprintSlider && blueprintValue) {
    blueprintSlider.addEventListener("input", () => {
      state.padRadius = Number(blueprintSlider.value);
      blueprintValue.textContent = `${state.padRadius}px`;
      state.tracer = clampToPad(state.tracer);
      statusText.textContent = `Miniature blueprint set to ${state.padRadius}px (${state.scale.toFixed(1)}x scale)`;
    });
  }

  toggleTraceBtn.addEventListener("click", () => {
    state.drawing = !state.drawing;
    state.lastStylus = null;
    toggleTraceBtn.textContent = state.drawing ? "Pause Drawing" : "Resume Drawing";
    statusText.textContent = state.drawing ? "Drawing enabled" : "Drawing paused";
  });

  if (soundBtn) {
    soundBtn.addEventListener("click", () => {
      const on = sound.toggle();
      soundBtn.textContent = on ? "Sound: On" : "Sound: Off";
      soundBtn.classList.toggle("primary", on);
      statusText.textContent = on ? "Crystal audio enabled" : "Audio muted";
    });
  }

  clearBtn.addEventListener("click", () => {
    state.segments = [];
    state.carvedPoints = [];
    state.lastStylus = null;
    state.matchedVertices.clear();
    state.patternCompleted = false;
    scoreText.textContent = "Crystals traced: 0";
    statusText.textContent = "Geode cleared";
  });

  if (playBtn && startScreen) {
    playBtn.addEventListener("click", () => {
      startScreen.classList.add("hidden");
      statusText.textContent = "Game started — drag on the left Tracer Pad";
    });
  }

  if (instructionsBtn && instructionsPanel && levelsPanel) {
    instructionsBtn.addEventListener("click", () => {
      levelsPanel.classList.add("hidden");
      instructionsPanel.classList.toggle("hidden");
    });
  }

  if (levelsBtn && levelsPanel && instructionsPanel) {
    levelsBtn.addEventListener("click", () => {
      instructionsPanel.classList.add("hidden");
      levelsPanel.classList.toggle("hidden");
    });
  }

  if (levelButtons[2] && !state.level3Unlocked) {
    levelButtons[2].disabled = true;
    levelButtons[2].textContent = "3 · Locked";
  }

  levelButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      if (idx === 2 && !state.level3Unlocked) {
        statusText.textContent = "Complete Level 2 to unlock Level 3!";
        return;
      }
      levelButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const newScale = Number(btn.dataset.scale);
      state.scale = newScale;
      state.activeBlueprint = idx % blueprints.length;
      state.matchedVertices.clear();
      state.patternCompleted = false;
      scaleSlider.value = String(newScale);
      scaleValue.textContent = `${newScale.toFixed(1)}x`;
      statusText.textContent = `Selected ${btn.dataset.label} — ${blueprints[state.activeBlueprint].name}`;
    });
  });

  if (replayLevelBtn) {
    replayLevelBtn.addEventListener("click", () => resetLevel(state.activeBlueprint));
  }
  if (retryLevelBtn) {
    retryLevelBtn.addEventListener("click", () => resetLevel(state.activeBlueprint));
  }
  if (restartGameBtn) {
    restartGameBtn.addEventListener("click", () => {
      state.score = 0;
      state.level3Stage = 0;
      resetLevel(0);
    });
  }
  if (loseRestartBtn) {
    loseRestartBtn.addEventListener("click", () => {
      state.score = 0;
      state.level3Stage = 0;
      resetLevel(0);
    });
  }

  if (nextLevelBtn && levelCompleteOverlay) {
    nextLevelBtn.addEventListener("click", () => {
      levelCompleteOverlay.classList.add("hidden");
      const nextIdx = state.activeBlueprint === 0 ? 1 : 2;
      const nextScale = nextIdx === 1 ? 1.8 : 2.2;
      state.activeBlueprint = nextIdx;
      state.scale = nextScale;
      scaleSlider.value = String(nextScale);
      scaleValue.textContent = `${nextScale.toFixed(1)}x`;
      state.segments = [];
      state.carvedPoints = [];
      state.lastStylus = null;
      state.matchedVertices.clear();
      state.patternCompleted = false;
      levelButtons.forEach((b, i) => b.classList.toggle("active", i === nextIdx));
      scoreText.textContent = "Crystals traced: 0";
      statusText.textContent =
        nextIdx === 1
          ? "Level 2: Amethyst Hexagon unlocked!"
          : "Level 3: Obsidian Star unlocked!";
    });
  }
}

function resetLevel(levelIndex) {
  const scales = [1.5, 1.8, 2.2];
  state.activeBlueprint = levelIndex;
  state.scale = scales[levelIndex] || 1.5;
  state.segments = [];
  state.carvedPoints = [];
  state.lastStylus = null;
  state.matchedVertices.clear();
  state.patternCompleted = false;
  state.lives = 3;
  state.gameOver = false;
  state.hitCooldown = 0;
  player.x = 430;
  player.y = 440;
  player.vx = 0;
  player.vy = 0;
  player.target = null;
  scaleSlider.value = String(state.scale);
  scaleValue.textContent = `${state.scale.toFixed(1)}x`;
  levelButtons.forEach((b, i) => b.classList.toggle("active", i === levelIndex));
  if (levelCompleteOverlay) levelCompleteOverlay.classList.add("hidden");
  if (loseOverlay) loseOverlay.classList.add("hidden");
  statusText.textContent = `Level ${levelIndex + 1} started — 3 crystal lives remaining`;
}

function triggerLose() {
  if (state.gameOver) return;
  state.gameOver = true;
  sound.playBump();
  if (loseTagline) {
    loseTagline.textContent = `You lost all crystal integrity on Level ${state.activeBlueprint + 1}. Score: ${state.score}`;
  }
  if (loseOverlay) loseOverlay.classList.remove("hidden");
  statusText.textContent = `Level ${state.activeBlueprint + 1} failed — replay or restart!`;
}

function initScene() {
  resizeCanvas();
  bindEvents();
  requestAnimationFrame(render);
}

initScene();
