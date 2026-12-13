import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

import { buildCity } from './city.js';
import { SkyBird } from './bird.js';
import { FlightAudioEngine } from './audio.js';

// ============================================================================
// RENDERER & SCENE SETUP
// ============================================================================
const container = document.getElementById('canvas-container');

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8c3a5, 0.0018);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.2,
  2000
);

// ============================================================================
// REALISTIC ATMOSPHERIC SKY + REAL-TIME PMREM ENVIRONMENT REFLECTIONS
// ============================================================================
const sky = new Sky();
sky.scale.setScalar(4500);
scene.add(sky);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
let envRenderTarget = null;

// Sun & Hemisphere Lights
const sunLight = new THREE.DirectionalLight(0xfff1d6, 3.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 520;
const d = 160;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);
scene.add(sunLight.target);

const hemiLight = new THREE.HemisphereLight(0x9ec5fe, 0x4b5563, 0.95);
scene.add(hemiLight);

const TIME_PRESETS = {
  golden: {
    elevation: 11,
    azimuth: 145,
    turbidity: 6.5,
    rayleigh: 2.3,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.84,
    sunColor: 0xffd29d,
    sunIntensity: 3.1,
    hemiSky: 0xffe4c4,
    hemiGround: 0x3b4252,
    hemiIntensity: 0.95,
    fogColor: 0xd9b89c,
    fogDensity: 0.00175,
    exposure: 1.04,
    windowEmissive: 0.45,
    cloudColor: 0xfff1df,
  },
  day: {
    elevation: 52,
    azimuth: 160,
    turbidity: 2.8,
    rayleigh: 1.15,
    mieCoefficient: 0.003,
    mieDirectionalG: 0.78,
    sunColor: 0xffffff,
    sunIntensity: 3.5,
    hemiSky: 0xbfe0ff,
    hemiGround: 0x525b66,
    hemiIntensity: 1.1,
    fogColor: 0xc8dcf0,
    fogDensity: 0.00135,
    exposure: 1.0,
    windowEmissive: 0.05,
    cloudColor: 0xffffff,
  },
  dusk: {
    elevation: 1.8,
    azimuth: 132,
    turbidity: 10.0,
    rayleigh: 3.4,
    mieCoefficient: 0.01,
    mieDirectionalG: 0.9,
    sunColor: 0xff8c5a,
    sunIntensity: 1.55,
    hemiSky: 0x4f5d8c,
    hemiGround: 0x161b26,
    hemiIntensity: 0.65,
    fogColor: 0x262f47,
    fogDensity: 0.0022,
    exposure: 0.96,
    windowEmissive: 1.65,
    cloudColor: 0xc9968c,
  },
};

// ============================================================================
// BUILD CITY, BIRD, CLOUDS, CHECKPOINTS, THERMALS & AMBIENT FLOCK
// ============================================================================
const city = buildCity(scene);
const bird = new SkyBird(scene);
const audio = new FlightAudioEngine();

// Fluffy Volumetric-Style 3D Clouds
const cloudGroup = new THREE.Group();
scene.add(cloudGroup);
const cloudMat = new THREE.MeshStandardMaterial({
  color: 0xfff1df,
  roughness: 0.96,
  metalness: 0.0,
  transparent: true,
  opacity: 0.9,
});
const clouds = [];

function buildClouds() {
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 24; i++) {
    const cg = new THREE.Group();
    const puffs = 5 + (i % 4);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const sx = 12 + ((i * 7 + p * 11) % 14);
      const sy = 5 + ((i * 5 + p * 7) % 6);
      const sz = 10 + ((i * 3 + p * 13) % 12);
      m.scale.set(sx, sy, sz);
      m.position.set(
        (p - puffs / 2) * 10 + Math.sin(i + p) * 4,
        Math.cos(p * 1.5) * 2.5,
        Math.sin(p * 2.1) * 6
      );
      cg.add(m);
    }
    const angle = (i / 24) * Math.PI * 2;
    const dist = 110 + (i % 5) * 85;
    cg.position.set(
      Math.cos(angle) * dist,
      195 + (i % 4) * 26,
      Math.sin(angle) * dist
    );
    cloudGroup.add(cg);
    clouds.push({ mesh: cg, speed: 1.8 + (i % 4) * 0.7 });
  }
}
buildClouds();

// Scenic City Tour Route (Sky Rings!)
const TOUR_WAYPOINTS = [
  new THREE.Vector3(0, 32, 85),      // Above river approaching central bridge
  new THREE.Vector3(0, 20, 0),       // Swooping right over the central arch bridge!
  new THREE.Vector3(68, 42, -55),    // Circling east Central Park & towers
  new THREE.Vector3(105, 68, -125),  // Climbing through downtown glass spires
  new THREE.Vector3(0, 56, -155),    // Crossing north river bridge
  new THREE.Vector3(-95, 74, -90),   // West financial towers canyon
  new THREE.Vector3(-68, 36, 0),     // Skimming over West Central Park pond
  new THREE.Vector3(-102, 52, 95),   // Historic midtown boulevard
  new THREE.Vector3(-34, 46, 155),   // South approach back to the river
];

const ringGroup = new THREE.Group();
scene.add(ringGroup);

const activeRingGeo = new THREE.TorusGeometry(9.5, 0.42, 14, 48);
const activeRingMat = new THREE.MeshBasicMaterial({
  color: 0xfbbf24,
  transparent: true,
  opacity: 0.92,
});
const innerRingGeo = new THREE.TorusGeometry(8.2, 0.14, 10, 48);
const innerRingMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.65,
});

const activeRingMesh = new THREE.Group();
activeRingMesh.add(new THREE.Mesh(activeRingGeo, activeRingMat));
activeRingMesh.add(new THREE.Mesh(innerRingGeo, innerRingMat));
ringGroup.add(activeRingMesh);

// Preview ghost for next ring after active
const nextRingMat = new THREE.MeshBasicMaterial({
  color: 0x38bdf8,
  transparent: true,
  opacity: 0.25,
});
const nextRingMesh = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.25, 10, 36), nextRingMat);
ringGroup.add(nextRingMesh);

let activeWaypointIdx = 0;

function positionRings() {
  const curr = TOUR_WAYPOINTS[activeWaypointIdx];
  const next = TOUR_WAYPOINTS[(activeWaypointIdx + 1) % TOUR_WAYPOINTS.length];
  const prev = TOUR_WAYPOINTS[(activeWaypointIdx - 1 + TOUR_WAYPOINTS.length) % TOUR_WAYPOINTS.length];

  activeRingMesh.position.copy(curr);
  activeRingMesh.lookAt(next);

  nextRingMesh.position.copy(next);
  nextRingMesh.lookAt(TOUR_WAYPOINTS[(activeWaypointIdx + 2) % TOUR_WAYPOINTS.length]);
}
positionRings();

// Thermal Updraft Columns (Golden Shimmering Air Currents)
const THERMAL_SPOTS = [
  new THREE.Vector3(-68, 0, 0),
  new THREE.Vector3(68, 0, 0),
  new THREE.Vector3(0, 0, -90),
  new THREE.Vector3(0, 0, 90),
];
const thermalMeshes = [];
const thermalGeo = new THREE.CylinderGeometry(7.5, 9.5, 110, 20, 1, true);
const thermalMat = new THREE.MeshBasicMaterial({
  color: 0xfde68a,
  transparent: true,
  opacity: 0.08,
  side: THREE.DoubleSide,
  depthWrite: false,
});

THERMAL_SPOTS.forEach((pos) => {
  const m = new THREE.Mesh(thermalGeo, thermalMat);
  m.position.set(pos.x, 55, pos.z);
  scene.add(m);
  thermalMeshes.push(m);
});

// Ambient Flock of City Birds (Gliding Pigeons / Gulls)
const ambientBirds = [];
const ambMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
const ambBodyGeo = new THREE.ConeGeometry(0.18, 0.8, 6);
ambBodyGeo.rotateX(Math.PI / 2);
const ambWingGeo = new THREE.BoxGeometry(1.1, 0.04, 0.26);

for (let i = 0; i < 20; i++) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(ambBodyGeo, ambMat);
  const wL = new THREE.Mesh(ambWingGeo, ambMat);
  wL.position.x = -0.5;
  const wR = new THREE.Mesh(ambWingGeo, ambMat);
  wR.position.x = 0.5;
  g.add(body, wL, wR);
  scene.add(g);
  ambientBirds.push({
    group: g,
    wL,
    wR,
    centerX: (i % 2 === 0 ? -68 : 68) + ((i * 19) % 40) - 20,
    centerZ: ((i * 37) % 180) - 90,
    radius: 26 + (i % 5) * 14,
    height: 28 + (i % 6) * 14,
    speed: 0.25 + (i % 4) * 0.08,
    phase: i * 0.9,
  });
}

// ============================================================================
// APPLY TIME OF DAY & GENERATE REAL-TIME SKY ENVIRONMENT MAP
// ============================================================================
function setTimeOfDay(presetKey) {
  const p = TIME_PRESETS[presetKey];
  if (!p) return;

  const uniforms = sky.material.uniforms;
  uniforms['turbidity'].value = p.turbidity;
  uniforms['rayleigh'].value = p.rayleigh;
  uniforms['mieCoefficient'].value = p.mieCoefficient;
  uniforms['mieDirectionalG'].value = p.mieDirectionalG;

  const phi = THREE.MathUtils.degToRad(90 - p.elevation);
  const theta = THREE.MathUtils.degToRad(p.azimuth);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  uniforms['sunPosition'].value.copy(sunDir);

  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  sunLight.userData.sunDir = sunDir.clone();

  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;

  scene.fog.color.setHex(p.fogColor);
  scene.fog.density = p.fogDensity;
  renderer.toneMappingExposure = p.exposure;
  cloudMat.color.setHex(p.cloudColor);
  city.setWindowEmissive(p.windowEmissive);

  // Generate realistic reflections on all skyscrapers & river water from Sky!
  if (envRenderTarget) envRenderTarget.dispose();
  envRenderTarget = pmremGenerator.fromScene(sky);
  scene.environment = envRenderTarget.texture;

  document.querySelectorAll('.time-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.time === presetKey);
  });
}

setTimeOfDay('golden');

// ============================================================================
// GAME STATE, INPUTS & UI HOOKS
// ============================================================================
const gameState = {
  started: false,
  autopilot: true, // gentle scenic tour behind start screen
  cameraMode: 0, // 0: Chase, 1: Close Dynamic, 2: First-Person Bird's Eye
  score: 0,
  ringsCollected: 0,
  combo: 1,
  lastRingTime: -10,
};

const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  boost: false,
  brake: false,
};

const CAM_LABELS = ['Kamera: Takip', 'Kamera: Yakın', 'Kamera: Kuş Gözü'];

const hudEl = document.getElementById('hud');
const startOverlay = document.getElementById('start-overlay');
const btnTour = document.getElementById('btn-tour');
const btnCam = document.getElementById('btn-cam');
const btnAudio = document.getElementById('btn-audio');
const autopilotBadge = document.getElementById('autopilot-badge');
const toastEl = document.getElementById('flight-toast');
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

function setAutopilot(enabled) {
  gameState.autopilot = enabled;
  btnTour.classList.toggle('active', enabled);
  autopilotBadge.classList.toggle('hidden', !enabled);
}

function startGame(withAutopilot) {
  gameState.started = true;
  startOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  setAutopilot(withAutopilot);
  if (withAutopilot) {
    showToast('Otopilot Şehir Turu Başladı — İstediğin zaman WASD ile devral!');
  } else {
    showToast('Uçuş Başladı — Altın Halkalardan Geç!');
  }
}

document.getElementById('btn-start-play').addEventListener('click', () => startGame(false));
document.getElementById('btn-start-tour').addEventListener('click', () => startGame(true));

btnTour.addEventListener('click', () => {
  setAutopilot(!gameState.autopilot);
  showToast(gameState.autopilot ? 'Otopilot Şehir Turu Açık' : 'Manuel Kontrol Aktif');
});

btnCam.addEventListener('click', () => {
  gameState.cameraMode = (gameState.cameraMode + 1) % 3;
  btnCam.textContent = CAM_LABELS[gameState.cameraMode];
  bird.visual.visible = gameState.cameraMode !== 2;
});

btnAudio.addEventListener('click', async () => {
  const on = await audio.toggle();
  btnAudio.textContent = on ? 'Ses: Açık' : 'Ses: Kapalı';
  btnAudio.classList.toggle('active', on);
});

document.querySelectorAll('.time-btn').forEach((btn) => {
  btn.addEventListener('click', () => setTimeOfDay(btn.dataset.time));
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || e.code === 'ArrowUp') input.up = true;
  if (k === 's' || e.code === 'ArrowDown') input.down = true;
  if (k === 'a' || e.code === 'ArrowLeft') input.left = true;
  if (k === 'd' || e.code === 'ArrowRight') input.right = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.boost = true;
  if (e.code === 'Space') {
    e.preventDefault();
    input.brake = true;
  }

  // Pressing movement keys automatically takes manual control from autopilot!
  if (gameState.started && gameState.autopilot && (input.up || input.down || input.left || input.right)) {
    setAutopilot(false);
    showToast('Manuel Kontrol Devralındı');
  }

  if (k === 't' && gameState.started) {
    setAutopilot(!gameState.autopilot);
  } else if (k === 'v' && gameState.started) {
    btnCam.click();
  } else if (k === 'm') {
    btnAudio.click();
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || e.code === 'ArrowUp') input.up = false;
  if (k === 's' || e.code === 'ArrowDown') input.down = false;
  if (k === 'a' || e.code === 'ArrowLeft') input.left = false;
  if (k === 'd' || e.code === 'ArrowRight') input.right = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.boost = false;
  if (e.code === 'Space') input.brake = false;
});

// ============================================================================
// LIVE MINIMAP RADAR
// ============================================================================
const miniCanvas = document.getElementById('minimap');
const miniCtx = miniCanvas.getContext('2d');

function drawMinimap() {
  const w = miniCanvas.width;
  const h = miniCanvas.height;
  const scale = w / 520;
  const cx = w / 2;
  const cy = h / 2;

  miniCtx.clearRect(0, 0, w, h);

  // River stripe
  miniCtx.fillStyle = 'rgba(56, 189, 248, 0.28)';
  miniCtx.fillRect(cx - 17 * scale, 0, 34 * scale, h);

  // Buildings footprints
  miniCtx.fillStyle = 'rgba(203, 213, 225, 0.25)';
  for (let i = 0; i < city.colliders.length; i++) {
    const b = city.colliders[i];
    const x = cx + b.minX * scale;
    const z = cy + b.minZ * scale;
    const bw = (b.maxX - b.minX) * scale;
    const bd = (b.maxZ - b.minZ) * scale;
    miniCtx.fillRect(x, z, Math.max(2, bw), Math.max(2, bd));
  }

  // Active Checkpoint Ring
  const wp = TOUR_WAYPOINTS[activeWaypointIdx];
  miniCtx.beginPath();
  miniCtx.arc(cx + wp.x * scale, cy + wp.z * scale, 5, 0, Math.PI * 2);
  miniCtx.strokeStyle = '#fbbf24';
  miniCtx.lineWidth = 2;
  miniCtx.stroke();

  // Bird Arrow
  const bx = cx + bird.position.x * scale;
  const bz = cy + bird.position.z * scale;
  miniCtx.save();
  miniCtx.translate(bx, bz);
  miniCtx.rotate(-bird.yaw);
  miniCtx.beginPath();
  miniCtx.moveTo(0, -6);
  miniCtx.lineTo(4.5, 5);
  miniCtx.lineTo(0, 2.5);
  miniCtx.lineTo(-4.5, 5);
  miniCtx.closePath();
  miniCtx.fillStyle = '#38bdf8';
  miniCtx.fill();
  miniCtx.restore();
}

// ============================================================================
// RESIZE HANDLER
// ============================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================================
// MAIN ANIMATION & SIMULATION LOOP
// ============================================================================
const clock = new THREE.Clock();
const camTargetPos = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const smoothLookAt = new THREE.Vector3(0, 46, 150);

const hudScore = document.getElementById('hud-score');
const hudCombo = document.getElementById('hud-combo');
const hudRings = document.getElementById('hud-rings');
const hudSpeed = document.getElementById('hud-speed');
const hudAlt = document.getElementById('hud-alt');
const hudFps = document.getElementById('hud-fps');
const hudStaminaBar = document.getElementById('hud-stamina-bar');
const hudStaminaPct = document.getElementById('hud-stamina-pct');

let frameCount = 0;
let fpsAccum = 0;
let elapsed = 0;

// Reveal Start Overlay once first frame is ready
setTimeout(() => {
  document.getElementById('loader').classList.add('fade-out');
  startOverlay.classList.remove('hidden');
}, 450);

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // FPS counter
  frameCount++;
  fpsAccum += dt;
  if (fpsAccum >= 0.45) {
    hudFps.textContent = String(Math.round(frameCount / fpsAccum));
    frameCount = 0;
    fpsAccum = 0;
  }

  // Check if bird is inside a Thermal Updraft
  let insideThermal = false;
  for (const tPos of THERMAL_SPOTS) {
    if (Math.hypot(bird.position.x - tPos.x, bird.position.z - tPos.z) < 10.5 && bird.position.y < 115) {
      insideThermal = true;
      break;
    }
  }
  if (insideThermal && !bird.inThermal && gameState.started) {
    showToast('Sıcak Hava Akımı — Yükseliyorsun!');
  }
  bird.inThermal = insideThermal;

  // Update Bird Physics
  const wpTarget = gameState.autopilot ? TOUR_WAYPOINTS[activeWaypointIdx] : null;
  bird.update(dt, input, city.colliders, city.cityHalf, wpTarget);

  // Check Ring Checkpoint Collection
  const activeWP = TOUR_WAYPOINTS[activeWaypointIdx];
  if (bird.position.distanceTo(activeWP) < 13.5) {
    if (elapsed - gameState.lastRingTime < 14) {
      gameState.combo = Math.min(8, gameState.combo + 1);
    } else {
      gameState.combo = 1;
    }
    gameState.lastRingTime = elapsed;
    gameState.ringsCollected++;
    const pts = 100 * gameState.combo;
    gameState.score += pts;

    hudScore.textContent = String(gameState.score);
    hudRings.textContent = String(gameState.ringsCollected);
    if (gameState.combo > 1) {
      hudCombo.textContent = `x${gameState.combo}`;
      hudCombo.classList.remove('hidden');
    } else {
      hudCombo.classList.add('hidden');
    }

    bird.stamina = Math.min(100, bird.stamina + 35);
    bird.speed = Math.min(50, bird.speed + 6);
    audio.playRingCollect(gameState.combo);
    if (gameState.started) {
      showToast(`+${pts} PUAN · Halka #${gameState.ringsCollected}`);
    }

    activeWaypointIdx = (activeWaypointIdx + 1) % TOUR_WAYPOINTS.length;
    positionRings();
  }

  // Animate Checkpoint Ring & Thermals
  activeRingMesh.rotation.z = elapsed * 0.9;
  const ringPulse = 1.0 + Math.sin(elapsed * 3.5) * 0.04;
  activeRingMesh.scale.setScalar(ringPulse);
  thermalMeshes.forEach((m, i) => {
    m.rotation.y = elapsed * (0.4 + i * 0.08);
  });

  // Update Moving City Traffic & Water
  city.update(dt, elapsed);

  // Drift Clouds
  for (const c of clouds) {
    c.mesh.position.x += c.speed * dt;
    if (c.mesh.position.x > 460) c.mesh.position.x = -460;
  }

  // Animate Ambient City Birds
  for (const ab of ambientBirds) {
    const a = elapsed * ab.speed + ab.phase;
    const nx = ab.centerX + Math.cos(a) * ab.radius;
    const nz = ab.centerZ + Math.sin(a) * ab.radius;
    ab.group.position.set(nx, ab.height + Math.sin(elapsed * 1.2 + ab.phase) * 2.0, nz);
    ab.group.rotation.y = -a;
    const flap = Math.sin(elapsed * 7.5 + ab.phase * 3) * 0.45;
    ab.wL.rotation.z = flap;
    ab.wR.rotation.z = -flap;
  }

  // Keep directional shadow frustum centered around the bird for crisp shadows everywhere!
  if (sunLight.userData.sunDir) {
    sunLight.position.copy(bird.position).addScaledVector(sunLight.userData.sunDir, 220);
    sunLight.target.position.copy(bird.position);
  }

  // Dynamic Chase / Close / First-Person Camera
  const forward = new THREE.Vector3(
    -Math.sin(bird.yaw) * Math.cos(bird.pitch),
    Math.sin(bird.pitch),
    -Math.cos(bird.yaw) * Math.cos(bird.pitch)
  );

  if (gameState.cameraMode === 2) {
    // First-person bird's eye view
    camera.position.copy(bird.position).addScaledVector(forward, 0.9);
    camera.position.y += 0.25;
    camLookAt.copy(bird.position).addScaledVector(forward, 45);
    camera.lookAt(camLookAt);
  } else {
    const dist = gameState.cameraMode === 1 ? 6.2 : 10.5;
    const heightOff = gameState.cameraMode === 1 ? 2.1 : 3.4;
    camTargetPos
      .copy(bird.position)
      .addScaledVector(forward, -dist)
      .add(new THREE.Vector3(0, heightOff, 0));

    camera.position.lerp(camTargetPos, 1 - Math.exp(-dt * 6.5));
    camLookAt.copy(bird.position).addScaledVector(forward, 16);
    smoothLookAt.lerp(camLookAt, 1 - Math.exp(-dt * 9.0));
    camera.lookAt(smoothLookAt);
  }

  // Dynamic FOV speed sensation
  const targetFov = 58 + THREE.MathUtils.clamp((bird.speed - 20) * 0.55, 0, 18);
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-dt * 4.0));
    camera.updateProjectionMatrix();
  }

  // Update Audio & Telemetry HUD
  audio.updateWind(bird.speed, bird.position.y);
  hudSpeed.textContent = String(Math.round(bird.speed * 3.6));
  hudAlt.textContent = String(Math.round(bird.position.y));
  const stam = Math.round(bird.stamina);
  hudStaminaBar.style.width = `${stam}%`;
  hudStaminaPct.textContent = `${stam}%`;

  if (gameState.started) {
    drawMinimap();
  }

  renderer.render(scene, camera);
}

animate();
