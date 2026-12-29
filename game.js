const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const scaleSlider = document.getElementById("scale-slider");
const scaleValue = document.getElementById("scale-value");
const toggleTraceBtn = document.getElementById("toggle-trace-btn");
const clearBtn = document.getElementById("clear-btn");
const statusText = document.getElementById("status-text");
const scoreText = document.getElementById("score-text");

const startScreen = document.getElementById("start-screen");
const playBtn = document.getElementById("play-btn");
const instructionsBtn = document.getElementById("instructions-btn");
const levelsBtn = document.getElementById("levels-btn");
const instructionsPanel = document.getElementById("instructions-panel");
const levelsPanel = document.getElementById("levels-panel");
const levelButtons = document.querySelectorAll(".level-btn");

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
  anchor: { x: 90, y: 290 },
  tracer: { x: 260, y: 290 },
  padCenter: { x: 260, y: 290 },
  padRadius: 115,
  geodeCenter: { x: 650, y: 290 },
  geodeRadius: 215,
  carvedPoints: [],
  segments: [],
  lastStylus: null,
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

function updateTracer(rawPoint) {
  state.tracer = clampToPad(rawPoint);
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
      scoreText.textContent = `Crystals traced: ${state.segments.length}`;
      statusText.textContent = "Carving crystal facet...";
    } else {
      state.lastStylus = null;
      statusText.textContent = "Stylus reached geode rim";
    }
  }
}

function drawGeode() {
  const { x, y } = state.geodeCenter;
  const r = state.geodeRadius;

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

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(167, 139, 250, 0.08)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
  ctx.stroke();

  ctx.fillStyle = "#b0a9d4";
  ctx.font = "13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Tracer Pad", x, y + r + 24);
}

function drawPantographArms(stylus) {
  const anchor = state.anchor;
  const tracer = state.tracer;

  const elbow = {
    x: (anchor.x + stylus.x) * 0.5,
    y: Math.min(anchor.y, stylus.y) - 95,
  };

  ctx.save();
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(226, 232, 255, 0.65)";

  ctx.beginPath();
  ctx.moveTo(anchor.x, anchor.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(stylus.x, stylus.y);
  ctx.moveTo(anchor.x, anchor.y);
  ctx.lineTo(tracer.x, tracer.y);
  ctx.lineTo(stylus.x, stylus.y);
  ctx.stroke();

  for (const pt of [anchor, elbow]) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#94a3b8";
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(tracer.x, tracer.y, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#a78bfa";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(stylus.x, stylus.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = state.drawing ? "#2dd4bf" : "#f59e0b";
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

  drawTracerPad();
  drawGeode();
  const stylus = getOutputStylus(state.tracer);
  drawPantographArms(stylus);

  requestAnimationFrame(render);
}

function bindEvents() {
  window.addEventListener("resize", resizeCanvas);

  canvas.addEventListener("pointerdown", (event) => {
    state.isPointerDown = true;
    state.lastStylus = null;
    canvas.setPointerCapture(event.pointerId);
    updateTracer(getCanvasPoint(event));
  });

  canvas.addEventListener("pointermove", (event) => {
    updateTracer(getCanvasPoint(event));
  });

  canvas.addEventListener("pointerup", () => {
    state.isPointerDown = false;
    state.lastStylus = null;
    statusText.textContent = "Ready — drag or move cursor on the left pad";
  });

  canvas.addEventListener("pointercancel", () => {
    state.isPointerDown = false;
    state.lastStylus = null;
  });

  scaleSlider.addEventListener("input", () => {
    state.scale = Number(scaleSlider.value);
    scaleValue.textContent = `${state.scale.toFixed(1)}x`;
  });

  toggleTraceBtn.addEventListener("click", () => {
    state.drawing = !state.drawing;
    state.lastStylus = null;
    toggleTraceBtn.textContent = state.drawing ? "Pause Drawing" : "Resume Drawing";
    statusText.textContent = state.drawing ? "Drawing enabled" : "Drawing paused";
  });

  clearBtn.addEventListener("click", () => {
    state.segments = [];
    state.carvedPoints = [];
    state.lastStylus = null;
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

  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      levelButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const newScale = Number(btn.dataset.scale);
      state.scale = newScale;
      scaleSlider.value = String(newScale);
      scaleValue.textContent = `${newScale.toFixed(1)}x`;
      statusText.textContent = `Selected ${btn.dataset.label}`;
    });
  });
}

function initScene() {
  resizeCanvas();
  bindEvents();
  requestAnimationFrame(render);
}

initScene();
