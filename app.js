const hud = document.getElementById("hud");
const audioToggle = document.getElementById("audio-toggle");
const camToggle = document.getElementById("cam-toggle");
const replayBtn = document.getElementById("replay-btn");
const audio = document.getElementById("bg-music");
const container = document.getElementById("canvas-wrap");
const codePanel = document.getElementById("code-panel");
const starsEl = document.getElementById("stars");

if (starsEl) {
  for (let i = 0; i < 36; i++) {
    const s = document.createElement("span");
    s.className = "star";
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 100 + "%";
    s.style.setProperty("--dur", (2.2 + Math.random() * 3.8).toFixed(2) + "s");
    starsEl.appendChild(s);
  }
}

const codeLines = [
  '<span class="kw">def</span> <span class="fn">build_rose_points</span>(layers=<span class="num">14</span>, petals=<span class="num">17</span>):',
  '    origin = DOME_CENTER + axis * <span class="num">1.04</span>',
  '    <span class="kw">for</span> k <span class="kw">in</span> range(petals):',
  '        reach = ROSE_SIZE * (<span class="num">0.95</span> + <span class="num">0.22</span> * q)',
  '        curl = <span class="num">0.55</span> * q * smoothstep(<span class="num">0.62</span>, <span class="num">1.0</span>, s)',
  '        pos = origin + local @ frame',
  '    <span class="kw">return</span> render_3d(butterflies=[<span class="num">"pink"</span>, <span class="num">"purple"</span>])'
];

let started = false;
let startTime = 0;
let autoZoom = true;
let onReplay = () => {};

window.iniciarRamo = function () {
  started = true;
  startTime = performance.now();
  onReplay();
};

if (audioToggle && audio) {
  audioToggle.addEventListener("click", () => {
    if (audio.paused) {
      audio.play().catch(() => {});
      audioToggle.textContent = "♪ Pausar";
    } else {
      audio.pause();
      audioToggle.textContent = "♪ Reproducir";
    }
  });
}

if (camToggle) {
  camToggle.addEventListener("click", () => {
    autoZoom = !autoZoom;
    camToggle.textContent = autoZoom ? "🎥 Auto-Zoom: ON" : "🎥 Auto-Zoom: OFF";
  });
}

if (replayBtn) {
  replayBtn.addEventListener("click", () => {
    startTime = performance.now();
    onReplay();
  });
}

// Escena 3D con Three.js (y fallback 2D si no carga)
try {
  const THREE = await import("three");
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050508);
  scene.fog = new THREE.FogExp2(0x050508, 0.011);

  const w = Math.max(1, container.clientWidth);
  const h = Math.max(1, container.clientHeight);
  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 300);
  camera.position.set(0, 8, 66);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 3, 0);

  scene.add(new THREE.AmbientLight(0xffdce8, 0.72));
  const keyLight = new THREE.DirectionalLight(0xfff1f6, 1.9);
  keyLight.position.set(24, 42, 36);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc084fc, 1.1);
  rimLight.position.set(-28, 16, -24);
  scene.add(rimLight);

  const warmLight = new THREE.PointLight(0xff6ec7, 1.4, 90);
  warmLight.position.set(0, 12, 18);
  scene.add(warmLight);

  const VOXEL = 0.72;
  const voxels = [];
  const bouquetGroup = new THREE.Group();
  scene.add(bouquetGroup);

  function pushVoxel(x, y, z, hex, delay, scale = 1) {
    voxels.push({
      target: new THREE.Vector3(x, y, z),
      start: new THREE.Vector3(
        x + (Math.random() - 0.5) * 32,
        y + 18 + Math.random() * 24,
        z + (Math.random() - 0.5) * 32
      ),
      color: new THREE.Color(hex),
      delay,
      scale: scale * (0.9 + Math.random() * 0.1)
    });
  }

  function addConeWrapper() {
    const height = 19;
    for (let i = 0; i < 650; i++) {
      const t = Math.random();
      const y = -1 - t * height;
      const radius = (1 - t * 0.82) * 12.2;
      const angle = Math.random() * Math.PI * 2;
      const shell = 0.78 + 0.22 * Math.random();
      const isRibbon = Math.abs(t - 0.54) < 0.065;
      const col = isRibbon
        ? (Math.random() > 0.35 ? 0xf472b6 : 0xfbcfe8)
        : (Math.random() > 0.5 ? 0xd8c3c6 : 0x9b8289);
      pushVoxel(
        Math.cos(angle) * radius * shell,
        y,
        Math.sin(angle) * radius * shell,
        col,
        0.1 + t * 0.35,
        isRibbon ? 1.05 : 0.96
      );
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 45; k++) {
        const a = (k / 45) * Math.PI * 2;
        pushVoxel(
          side * 3.4 + Math.cos(a) * 2.5,
          -11.2 + Math.sin(a) * 1.3,
          11.2 + Math.cos(a) * 0.8,
          k % 3 === 0 ? 0xfbcfe8 : 0xec4899,
          0.45,
          0.92
        );
      }
    }
  }

  function addRose3D(cx, cy, cz, radius, delayBase, darkHex, lightHex) {
    const cDark = new THREE.Color(darkHex);
    const cLight = new THREE.Color(lightHex);
    for (let i = 0; i < 220; i++) {
      const u = Math.random();
      const theta = u * Math.PI * 10;
      const r = radius * Math.pow(u, 0.55);
      const col = cDark.clone().lerp(cLight, Math.min(1, u * 1.15));
      pushVoxel(
        cx + Math.cos(theta) * r,
        cy + Math.sin(theta * 2.2) * (radius * 0.25) * u + (1 - u) * radius * 0.35,
        cz + Math.sin(theta) * r * 0.85,
        col.getHex(),
        delayBase + u * 0.35,
        0.98
      );
    }
  }

  // Lirios completamente abiertos en estrella con estambres dorados
  function addLily3D(cx, cy, cz, length, rotY, tiltX, delayBase) {
    const petals = 6;
    const cBase = new THREE.Color(0x9d174d);
    const cMid = new THREE.Color(0xf472b6);
    const cTip = new THREE.Color(0xfdf2f8);
    const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, rotY, 0));

    for (let p = 0; p < petals; p++) {
      const pAngle = (p / petals) * Math.PI * 2;
      const cosA = Math.cos(pAngle);
      const sinA = Math.sin(pAngle);
      const perpX = -sinA;
      const perpZ = cosA;

      for (let s = 0; s <= 16; s++) {
        const u = s / 16;
        const radial = u * length * 1.18;
        const archY = Math.sin(u * Math.PI * 0.85) * (length * 0.24) - Math.pow(u, 2.2) * (length * 0.16);
        const width = length * 0.3 * Math.sin(Math.pow(u, 0.68) * Math.PI);
        const steps = Math.max(1, Math.floor(width * 2.3));

        for (let w = -steps; w <= steps; w++) {
          const v = steps === 0 ? 0 : w / steps;
          const local = new THREE.Vector3(
            cosA * radial + perpX * (v * width),
            archY - Math.abs(v) * 0.55,
            sinA * radial + perpZ * (v * width)
          ).applyQuaternion(quat);

          const vein = Math.exp(-Math.abs(v) * 3.2);
          const col = cMid.clone()
            .lerp(cTip, Math.max(0, (u - 0.22) / 0.78))
            .lerp(cBase, (1 - u * 0.85) * vein * 0.7);

          pushVoxel(
            cx + local.x,
            cy + local.y,
            cz + local.z,
            col.getHex(),
            delayBase + u * 0.32,
            0.94
          );
        }
      }
    }

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      for (let k = 1; k <= 5; k++) {
        const r = k * 0.75;
        const stLocal = new THREE.Vector3(
          Math.cos(a) * r,
          k * 0.58,
          Math.sin(a) * r
        ).applyQuaternion(quat);
        pushVoxel(
          cx + stLocal.x,
          cy + stLocal.y,
          cz + stLocal.z,
          k === 5 ? 0xfde047 : 0xbe185d,
          delayBase + 0.36,
          k === 5 ? 0.82 : 0.45
        );
      }
    }
    pushVoxel(cx, cy + 1.2, cz, 0xfef08a, delayBase + 0.34, 0.85);
  }

  for (let i = 0; i < 180; i++) {
    const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
    const dist = 6 + Math.random() * 14;
    pushVoxel(
      Math.cos(angle) * dist,
      -1 + Math.sin(angle) * dist * 0.5 + (Math.random() - 0.5) * 3,
      -5 - Math.random() * 6,
      Math.random() > 0.4 ? 0x1f7a4c : 0x14532d,
      0.08 + Math.random() * 0.25,
      1.05
    );
  }

  addConeWrapper();
  addRose3D(-8.5, 4.5, -2.5, 5.4, 0.22, 0x6b1438, 0xdb2777);
  addRose3D(8.5, 5.0, -2.0, 5.6, 0.26, 0x6b1438, 0xe11d48);
  addRose3D(-4.2, 11.5, -3.5, 5.0, 0.3, 0x831843, 0xf472b6);
  addRose3D(4.6, 11.0, -3.0, 5.2, 0.34, 0x831843, 0xec4899);
  addRose3D(0.0, 2.5, 2.0, 5.2, 0.38, 0x500724, 0xbe185d);

  addLily3D(-6.2, 4.0, 4.2, 10.5, 0.45, 0.82, 0.52);
  addLily3D(6.2, 4.6, 4.5, 10.2, -0.5, 0.85, 0.58);
  addLily3D(0.0, 8.8, 5.6, 11.8, 0.08, 0.76, 0.66);

  const instanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(VOXEL, VOXEL, VOXEL),
    new THREE.MeshStandardMaterial({ roughness: 0.52, metalness: 0.08 }),
    voxels.length
  );
  const dummy = new THREE.Object3D();
  voxels.forEach((v, idx) => {
    instanced.setColorAt(idx, v.color);
    dummy.position.copy(v.start);
    dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    instanced.setMatrixAt(idx, dummy.matrix);
  });
  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  bouquetGroup.add(instanced);

  function createVoxelButterfly(wingHex, tipHex) {
    const g = new THREE.Group();
    const wingGeo = new THREE.BoxGeometry(0.62, 0.62, 0.35);
    const leftWing = new THREE.Group();
    const rightWing = new THREE.Group();
    const offsets = [[0.6, 0.5], [1.2, 0.9], [1.7, 0.5], [1.4, 0.0], [0.6, -0.3], [1.1, -0.7], [0.7, -1.1]];
    offsets.forEach(([x, y], i) => {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? tipHex : wingHex,
        emissive: wingHex,
        emissiveIntensity: 0.38,
        roughness: 0.35
      });
      const mL = new THREE.Mesh(wingGeo, mat); mL.position.set(-x, y, 0); leftWing.add(mL);
      const mR = new THREE.Mesh(wingGeo, mat); mR.position.set(x, y, 0); rightWing.add(mR);
    });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.8, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x120b1a })
    );
    g.add(leftWing, rightWing, body);
    scene.add(g);
    return { group: g, leftWing, rightWing };
  }

  const pinkButterfly = createVoxelButterfly(0xff6ec7, 0xfbcfe8);
  const purpleButterfly = createVoxelButterfly(0xa855f7, 0xe9d5ff);

  window.addEventListener("resize", () => {
    const nw = Math.max(1, container.clientWidth);
    const nh = Math.max(1, container.clientHeight);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  function animate(now) {
    requestAnimationFrame(animate);
    const t = started ? (now - startTime) / 1000 : 0;

    if (started) {
      for (let i = 0; i < voxels.length; i++) {
        const v = voxels[i];
        const raw = Math.max(0, Math.min(1, (t - v.delay * 3.2) / 1.35));
        const ease = 1 - Math.pow(1 - raw, 3);
        dummy.position.lerpVectors(v.start, v.target, ease);
        dummy.scale.setScalar(raw <= 0.01 ? 0.0001 : v.scale * ease);
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      }
      instanced.instanceMatrix.needsUpdate = true;

      const pAngle = t * 0.68;
      pinkButterfly.group.position.set(
        Math.cos(pAngle) * 14.5,
        11.5 + Math.sin(t * 1.4) * 2.8,
        11.5 + Math.sin(pAngle) * 8.5
      );
      pinkButterfly.group.rotation.y = -pAngle;
      const flapP = Math.sin(t * 12) * 0.72;
      pinkButterfly.leftWing.rotation.y = flapP;
      pinkButterfly.rightWing.rotation.y = -flapP;

      const mAngle = t * 0.56 + 2.5;
      purpleButterfly.group.position.set(
        Math.cos(mAngle) * 16.0,
        7.2 + Math.sin(t * 1.15 + 1.1) * 3.2,
        10.0 + Math.sin(mAngle) * 9.0
      );
      purpleButterfly.group.rotation.y = -mAngle;
      const flapM = Math.sin(t * 10.5 + 1.2) * 0.72;
      purpleButterfly.leftWing.rotation.y = flapM;
      purpleButterfly.rightWing.rotation.y = -flapM;

      if (autoZoom) {
        const zoomWave = Math.sin(Math.min(t, 14) * 0.26);
        camera.position.z += (62 - zoomWave * 19 - camera.position.z) * 0.03;
        camera.position.y += (8 + zoomWave * 4.5 - camera.position.y) * 0.03;
        bouquetGroup.rotation.y = Math.sin(t * 0.25) * 0.35;
      }

      const idx = Math.floor(t * 1.4) % codeLines.length;
      const slice = [];
      for (let k = 0; k < 7; k++) slice.push(codeLines[(idx + k) % codeLines.length]);
      if (codePanel) codePanel.innerHTML = slice.join("\n");
    }

    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
} catch (err) {
  console.warn("Fallback 2D activado:", err);
  const c = document.createElement("canvas");
  c.style.width = "100%";
  c.style.height = "100%";
  container.innerHTML = "";
  container.appendChild(c);
  const ctx = c.getContext("2d");

  function draw2D(now) {
    c.width = container.clientWidth;
    c.height = container.clientHeight;
    const t = started ? (now - startTime) / 1000 : 0;
    ctx.fillStyle = "#050508";
    ctx.fillRect(0, 0, c.width, c.height);
    const cx = c.width / 2, cy = c.height / 2;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.15;
      ctx.fillStyle = i % 2 === 0 ? "#f472b6" : "#fbcfe8";
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 42, cy - 20 + Math.sin(a) * 32, 34, 16, a, 0, Math.PI * 2);
      ctx.fill();
    }
    const drawB = (bx, by, col) => {
      const f = 0.3 + Math.abs(Math.sin(t * 12)) * 0.7;
      ctx.fillStyle = col;
      ctx.fillRect(bx - 12 * f, by - 6, 10 * f, 12);
      ctx.fillRect(bx + 2, by - 6, 10 * f, 12);
    };
    drawB(cx + Math.cos(t) * 110, cy - 60 + Math.sin(t * 1.8) * 20, "#ff6ec7");
    drawB(cx + Math.cos(t * 0.8 + 2.4) * 125, cy - 30 + Math.sin(t * 1.4) * 24, "#a855f7");
    requestAnimationFrame(draw2D);
  }
  requestAnimationFrame(draw2D);
}
