const revealScreen = document.getElementById("reveal-screen");
const revealBtn = document.getElementById("reveal-btn");
const hud = document.getElementById("hud");
const audioToggle = document.getElementById("audio-toggle");
const replayBtn = document.getElementById("replay-btn");
const audio = document.getElementById("bg-music");
const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const codePanel = document.getElementById("code-panel");
const starsEl = document.getElementById("stars");

// Estrellitas sutiles en la portada
for (let i = 0; i < 42; i++) {
  const s = document.createElement("span");
  s.className = "star";
  s.style.left = Math.random() * 100 + "%";
  s.style.top = Math.random() * 100 + "%";
  s.style.setProperty("--dur", (2.2 + Math.random() * 3.8).toFixed(2) + "s");
  starsEl.appendChild(s);
}

// Código decorativo que se desplaza abajo (estilo video)
const codeLines = [
  '<span class="kw">def</span> <span class="fn">build_rose_points</span>(layers=<span class="num">14</span>, petals=<span class="num">17</span>):',
  '    origin = DOME_CENTER + axis * <span class="num">1.04</span>',
  '    <span class="kw">for</span> k <span class="kw">in</span> range(petals):',
  '        reach = ROSE_SIZE * (<span class="num">0.95</span> + <span class="num">0.22</span> * q)',
  '        curl = <span class="num">0.55</span> * q * smoothstep(<span class="num">0.62</span>, <span class="num">1.0</span>, s)',
  '        pos = origin + local @ frame',
  '<span class="kw">def</span> <span class="fn">build_lily_points</span>(lily_dirs, petals=<span class="num">6</span>):',
  '    bend = smoothstep(<span class="num">0.15</span>, <span class="num">1.0</span>, u) * <span class="num">0.48</span>',
  '    vein = np.cos(v * math.pi * <span class="num">0.5</span>)',
  '    <span class="kw">return</span> shade_mosaic(grid, sheet_normals(grid))',
  '<span class="kw">def</span> <span class="fn">butterflies</span>(t):',
  '    pink   = Butterfly(<span class="num">"#ff6ec7"</span>, phase=<span class="num">0.0</span>)',
  '    purple = Butterfly(<span class="num">"#a855f7"</span>, phase=<span class="num">2.3</span>)',
  '    <span class="kw">return</span> [pink.step(t), purple.step(t)]'
];

let started = false;
let startTime = 0;
let cells = [];
let cellSize = 6;
let viewW = 800;
let viewH = 500;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function rgb(r, g, b) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function mix(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}

function addCell(x, y, z, color, ch, delay) {
  cells.push({ x, y, z, color, ch, delay });
}

// Genera una rosa por capas espirales
function addRose(cx, cy, radius, baseZ, rotOffset, palette, delayBase) {
  const rings = 5;
  const chars = ["@", "#", "%", "*", "+"];
  for (let r = 0; r < rings; r++) {
    const q = r / (rings - 1);
    const rad = radius * (0.2 + 0.85 * q);
    const count = Math.floor(10 + r * 9);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rotOffset + r * 0.45;
      const petalWave = 1 + 0.18 * Math.sin(a * 5 + r);
      const px = cx + Math.cos(a) * rad * petalWave;
      const py = cy + Math.sin(a) * rad * 0.78 * petalWave;
      const light = 0.55 + 0.45 * Math.sin(a - 0.8) * 0.5 + q * 0.35;
      const col = mix(palette[0], palette[1], Math.min(1, Math.max(0, q * 0.7 + light * 0.3)));
      const shade = 0.65 + 0.35 * Math.cos(a + 0.6);
      addCell(
        px,
        py,
        baseZ + (1 - q) * 18,
        [col[0] * shade, col[1] * shade, col[2] * shade],
        chars[r % chars.length],
        delayBase + q * 0.25 + (i / count) * 0.15
      );
    }
  }
}

// Genera un lirio de 6 pétalos alargados con centro y vetas
function addLily(cx, cy, size, baseZ, rotOffset, delayBase) {
  const petals = 6;
  const outerCol = [253, 242, 248]; // Blanco rosado
  const midCol = [244, 114, 182];   // Rosa vibrante
  const veinCol = [157, 23, 77];    // Vino magenta

  for (let p = 0; p < petals; p++) {
    const angle = rotOffset + (p / petals) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const perpX = -sinA;
    const perpY = cosA;

    for (let s = 0; s <= 12; s++) {
      const u = s / 12;
      const len = size * u;
      const width = size * 0.28 * Math.sin(Math.pow(u, 0.75) * Math.PI);
      const stepsW = Math.max(1, Math.floor((width * 2) / cellSize));
      for (let wIdx = -stepsW; wIdx <= stepsW; wIdx++) {
        const v = stepsW === 0 ? 0 : wIdx / stepsW;
        const offset = v * width;
        const px = cx + cosA * len + perpX * offset;
        const py = (cy + sinA * len * 0.86) + perpY * offset * 0.86;
        const veinFactor = Math.exp(-Math.abs(v) * 3.5);
        let col = mix(midCol, outerCol, smoothstep(0.15, 0.88, u));
        col = mix(col, veinCol, (1 - u * 0.85) * veinFactor * 0.72);
        const edgeGlow = 0.86 + 0.14 * (1 - Math.abs(v));
        const ch = u > 0.7 ? "·" : Math.abs(v) < 0.28 ? "#" : "+";
        addCell(
          px,
          py,
          baseZ + (1 - Math.abs(v)) * 12 + u * 5,
          [col[0] * edgeGlow, col[1] * edgeGlow, col[2] * edgeGlow],
          ch,
          delayBase + u * 0.35
        );
      }
    }
  }

  // Estambres y centro dorado/magenta
  for (let i = 0; i < 6; i++) {
    const a = rotOffset + (i / 6) * Math.PI * 2 + 0.2;
    const sx = cx + Math.cos(a) * size * 0.24;
    const sy = cy + Math.sin(a) * size * 0.2;
    addCell(sx, sy, baseZ + 22, [253, 224, 71], "*", delayBase + 0.35);
    addCell(cx + Math.cos(a) * size * 0.12, cy + Math.sin(a) * size * 0.1, baseZ + 20, [190, 24, 93], ":", delayBase + 0.28);
  }
  addCell(cx, cy, baseZ + 24, [254, 240, 138], "@", delayBase + 0.25);
}

// Hojas verdes oscuras detrás del ramo
function addLeaf(cx, cy, angle, length, delayBase) {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const perpX = -sinA;
  const perpY = cosA;
  for (let s = 0; s <= 10; s++) {
    const u = s / 10;
    const w = length * 0.26 * Math.sin(u * Math.PI);
    const count = Math.max(1, Math.floor((w * 2) / cellSize));
    for (let j = -count; j <= count; j++) {
      const v = count === 0 ? 0 : j / count;
      const px = cx + cosA * length * u + perpX * v * w;
      const py = cy + sinA * length * u * 0.9 + perpY * v * w * 0.9;
      const col = mix([20, 83, 45], [34, 139, 84], (1 - Math.abs(v)) * 0.7 + u * 0.3);
      addCell(px, py, -10, col, "%", delayBase + u * 0.2);
    }
  }
}

// Papel envoltorio y lazo rosa
function addWrapper(cx, topY, height, delayBase) {
  for (let row = 0; row < height; row += cellSize) {
    const t = row / height;
    const halfW = (1 - t * 0.78) * (height * 0.72);
    for (let dx = -halfW; dx <= halfW; dx += cellSize) {
      const fold = 0.75 + 0.25 * Math.sin((dx / (halfW + 1)) * 9 + t * 2);
      const isRibbon = Math.abs(t - 0.56) < 0.085;
      const col = isRibbon
        ? [244 * fold, 114 * fold, 182 * fold]
        : mix([120, 102, 108], [218, 200, 202], (1 - Math.abs(dx / (halfW + 1))) * 0.65 + 0.25);
      addCell(
        cx + dx,
        topY + row,
        5 + (1 - Math.abs(dx / (halfW + 1))) * 10,
        isRibbon ? col : [col[0] * fold, col[1] * fold, col[2] * fold],
        isRibbon ? "#" : "=",
        delayBase + t * 0.35
      );
    }
  }

  // Moño del lazo
  const knotY = topY + height * 0.56;
  for (let side of [-1, 1]) {
    for (let a = 0; a < Math.PI * 2; a += 0.32) {
      const lx = cx + side * (height * 0.14) + Math.cos(a) * height * 0.11;
      const ly = knotY + Math.sin(a) * height * 0.055;
      addCell(lx, ly, 26, [244, 114, 182], "@", delayBase + 0.42);
    }
  }
}

function buildBouquet() {
  cells = [];
  const scale = Math.min(viewW, viewH) / 520;
  cellSize = Math.max(4.5, Math.min(7.5, 6 * scale));
  const cx = viewW * 0.5;
  const cy = viewH * 0.46;

  // 1. Hojas de fondo
  addLeaf(cx - 58 * scale, cy + 12 * scale, -2.55, 86 * scale, 0.05);
  addLeaf(cx + 58 * scale, cy + 12 * scale, -0.58, 86 * scale, 0.05);
  addLeaf(cx - 18 * scale, cy - 18 * scale, -1.9, 82 * scale, 0.05);
  addLeaf(cx + 22 * scale, cy - 18 * scale, -1.25, 82 * scale, 0.05);

  // 2. Envoltura
  addWrapper(cx, cy + 28 * scale, 165 * scale, 0.1);

  // 3. Rosas oscuras y vino (fondo y relleno)
  const darkRose = [[98, 22, 54], [219, 39, 119]];
  const deepPink = [[131, 24, 67], [244, 114, 182]];
  addRose(cx - 72 * scale, cy - 14 * scale, 34 * scale, 2, 0.3, darkRose, 0.18);
  addRose(cx + 72 * scale, cy - 10 * scale, 35 * scale, 2, 1.1, darkRose, 0.2);
  addRose(cx - 34 * scale, cy - 72 * scale, 32 * scale, 1, 2.0, deepPink, 0.22);
  addRose(cx + 38 * scale, cy - 68 * scale, 33 * scale, 1, 0.8, deepPink, 0.24);
  addRose(cx, cy + 18 * scale, 32 * scale, 4, 1.5, darkRose, 0.26);

  // 4. Lirios protagonistas (rosa claro / blanco con vetas vino)
  addLily(cx - 46 * scale, cy - 30 * scale, 56 * scale, 12, 0.25, 0.38);
  addLily(cx + 46 * scale, cy - 26 * scale, 54 * scale, 12, 0.78, 0.44);
  addLily(cx, cy - 52 * scale, 62 * scale, 16, 0.1, 0.52);

  // Ordenar por profundidad para que las flores queden frente al papel
  cells.sort((a, b) => a.z - b.z);
}

// Mariposa estilo mosaico pixelado (como en el video)
function drawPixelButterfly(x, y, flapPhase, baseAngle, mainColor, lightColor, glow) {
  const flap = 0.28 + 0.72 * Math.abs(Math.sin(flapPhase));
  const pxSize = Math.max(3, Math.round(cellSize * 0.75));
  const pattern = [
    "  **   **  ",
    " **** **** ",
    "****. .****",
    " ***   *** ",
    "  **   **  ",
    "  *     *  "
  ];

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(baseAngle);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;

  for (let r = 0; r < pattern.length; r++) {
    const row = pattern[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === " ") continue;
      const dx = (c - row.length / 2) * pxSize * flap;
      const dy = (r - pattern.length / 2) * pxSize;
      ctx.fillStyle = ch === "." ? lightColor : mainColor;
      ctx.fillRect(dx, dy, pxSize, pxSize);
    }
  }

  // Cuerpo
  ctx.fillStyle = "#0f0a16";
  ctx.fillRect(-pxSize * 0.35, -pxSize * 2.2, pxSize * 0.7, pxSize * 4.4);
  ctx.restore();
}

function render(now) {
  if (!started) return;
  const elapsed = (now - startTime) / 1000;

  // Fondo con leve estela
  ctx.fillStyle = "#050508";
  ctx.fillRect(0, 0, viewW, viewH);

  // Zoom suave estilo video
  const zoom = 1 + 0.1 * Math.sin(Math.min(elapsed, 12) * 0.35);
  ctx.save();
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-viewW / 2, -viewH / 2);

  ctx.font = `bold ${Math.round(cellSize * 1.15)}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const progress = smoothstep(0, 1, (elapsed - c.delay * 3.8) / 1.1);
    if (progress <= 0.01) continue;
    ctx.globalAlpha = progress;
    ctx.fillStyle = rgb(c.color[0], c.color[1], c.color[2]);
    ctx.fillText(c.ch, c.x, c.y);
  }
  ctx.globalAlpha = 1;

  // Dos mariposas: ROSA y MORADA
  const radiusX = Math.min(viewW, viewH) * 0.25;
  const pinkX = viewW * 0.5 + Math.cos(elapsed * 0.85) * radiusX;
  const pinkY = viewH * 0.34 + Math.sin(elapsed * 1.5) * 32;
  drawPixelButterfly(
    pinkX,
    pinkY,
    elapsed * 11,
    Math.sin(elapsed * 0.85) * 0.32,
    "#ff6ec7",
    "#fbcfe8",
    "#ff6ec7"
  );

  const purpleX = viewW * 0.5 + Math.cos(elapsed * 0.7 + 2.6) * (radiusX * 1.08);
  const purpleY = viewH * 0.44 + Math.sin(elapsed * 1.25 + 1.2) * 36;
  drawPixelButterfly(
    purpleX,
    purpleY,
    elapsed * 9.8 + 1.3,
    Math.cos(elapsed * 0.7) * -0.32,
    "#a855f7",
    "#e9d5ff",
    "#a855f7"
  );

  ctx.restore();

  // Scroll de código inferior
  const startIdx = Math.floor(elapsed * 1.3) % codeLines.length;
  const lines = [];
  for (let i = 0; i < 8; i++) {
    lines.push(codeLines[(startIdx + i) % codeLines.length]);
  }
  codePanel.innerHTML = lines.join("\n");

  requestAnimationFrame(render);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = canvas.clientWidth;
  viewH = canvas.clientHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  buildBouquet();
}

revealBtn.addEventListener("click", async () => {
  revealScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  try {
    await audio.play();
    audioToggle.textContent = "♪ Pausar";
  } catch (_) {
    audioToggle.textContent = "♪ Reproducir";
  }
  started = true;
  startTime = performance.now();
  requestAnimationFrame(render);
});

audioToggle.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().catch(() => {});
    audioToggle.textContent = "♪ Pausar";
  } else {
    audio.pause();
    audioToggle.textContent = "♪ Reproducir";
  }
});

replayBtn.addEventListener("click", () => {
  startTime = performance.now();
});

window.addEventListener("resize", resize);
resize();
