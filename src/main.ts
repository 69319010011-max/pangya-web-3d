import * as THREE from 'three';
import './style.css';
import { CHARACTERS } from './data/characters';
import { CLUBS } from './data/clubs';
import { GolfPhysics } from './game/GolfPhysics';
import { soundFX } from './game/SoundFX';
import { BlueLagoonScene, PIN_POS, TEE_POS } from './scene/BlueLagoonScene';
import { buildCharacterRig, CharacterRig } from './scene/CharacterBuilder';
import { BotState, SwingPhase } from './types';
import { HudManager } from './ui/HudManager';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.5, 1200);
const world = new BlueLagoonScene();
const physics = new GolfPhysics();

// Golf ball mesh
const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.24, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
);
ballMesh.castShadow = true;
world.scene.add(ballMesh);

// Aiming trajectory line
const aimLineGeo = new THREE.BufferGeometry();
const aimLineMat = new THREE.LineDashedMaterial({
  color: 0xffea00,
  dashSize: 1.5,
  gapSize: 1,
});
const aimLine = new THREE.Line(aimLineGeo, aimLineMat);
world.scene.add(aimLine);

// Persistent state
let coins = Number(localStorage.getItem('pangya_coins') ?? '500');
let unlockedIds: string[] = JSON.parse(localStorage.getItem('pangya_unlocked') ?? '["pangya_girl"]');
let activeCharId = localStorage.getItem('pangya_char') ?? 'pangya_girl';

function saveProgress(): void {
  localStorage.setItem('pangya_coins', String(coins));
  localStorage.setItem('pangya_unlocked', JSON.stringify(unlockedIds));
  localStorage.setItem('pangya_char', activeCharId);
}

let characterRig: CharacterRig | null = null;
function spawnCharacter(charId: string): void {
  if (characterRig) {
    world.scene.remove(characterRig.group);
  }
  const def = CHARACTERS.find((c) => c.id === charId) ?? CHARACTERS[0];
  characterRig = buildCharacterRig(def);
  world.scene.add(characterRig.group);
}

// Game state
let clubIdx = 0;
let strokes = 1;
let aimAngleRad = 0;
let camYawOffset = 0;
let zoomMode = false;
let tomahawkActive = false;
let spinX = 0;
let spinY = 0;
let windDirRad = Math.random() * Math.PI * 2;
let windSpeed = Math.floor(Math.random() * 6) + 1;
let botsEnabled = true;

let swingPhase: SwingPhase = 'idle';
let cursorPos = 0;
let cursorDir = 1;
let lockedPower = 0;
let swingAnimTimer = 0;
let lastSafePos = TEE_POS.clone();

let bots: BotState[] = [
  { name: 'Bot โดราเอมอน', characterId: 'dora_cat', strokes: 0, distanceToPin: 210, finished: false, position: { ...TEE_POS } },
  { name: 'Bot โกโจ', characterId: 'jjk_sorcerer', strokes: 0, distanceToPin: 210, finished: false, position: { ...TEE_POS } },
];

const hud = new HudManager(document.getElementById('hud-root')!, {
  onHitClick: handleHitClick,
  onClubChange: (delta) => {
    if (swingPhase !== 'idle') return;
    clubIdx = (clubIdx + delta + CLUBS.length) % CLUBS.length;
    updateAimLine();
    syncHud();
  },
  onAimDelta: (deltaRad) => {
    if (swingPhase !== 'idle') return;
    aimAngleRad += deltaRad;
    updateAimLine();
  },
  onToggleZoom: () => {
    zoomMode = !zoomMode;
  },
  onToggleTomahawk: () => {
    if (swingPhase !== 'idle') return;
    tomahawkActive = !tomahawkActive;
    syncHud();
  },
  onSpinChange: (sx, sy) => {
    spinX = sx;
    spinY = sy;
  },
  onSelectCharacter: (charId) => {
    activeCharId = charId;
    saveProgress();
    spawnCharacter(charId);
    hud.refreshShop(coins, unlockedIds, activeCharId);
    syncHud();
  },
  onBuyCharacter: (charId) => {
    const def = CHARACTERS.find((c) => c.id === charId);
    if (!def || coins < def.price) return;
    coins -= def.price;
    unlockedIds.push(charId);
    activeCharId = charId;
    saveProgress();
    spawnCharacter(charId);
    hud.refreshShop(coins, unlockedIds, activeCharId);
    syncHud();
    hud.showBanner(`ปลดล็อก ${def.name}!`);
  },
  onToggleBots: () => {
    botsEnabled = !botsEnabled;
    syncHud();
  },
  onRestartHole: resetHole,
});

function getActiveChar() {
  return CHARACTERS.find((c) => c.id === activeCharId) ?? CHARACTERS[0];
}

function resetHole(): void {
  ballMesh.position.copy(TEE_POS);
  ballMesh.position.y = world.getHeightAt(TEE_POS.x, TEE_POS.z) + 0.24;
  lastSafePos.copy(TEE_POS);
  strokes = 1;
  clubIdx = 0;
  aimAngleRad = 0;
  camYawOffset = 0;
  zoomMode = false;
  tomahawkActive = false;
  swingPhase = 'idle';
  cursorPos = 0;
  lockedPower = 0;
  windDirRad = Math.random() * Math.PI * 2;
  windSpeed = Math.floor(Math.random() * 6) + 1;
  bots = [
    { name: 'Bot โดราเอมอน', characterId: 'dora_cat', strokes: 0, distanceToPin: 210, finished: false, position: { ...TEE_POS } },
    { name: 'Bot โกโจ', characterId: 'jjk_sorcerer', strokes: 0, distanceToPin: 210, finished: false, position: { ...TEE_POS } },
  ];
  hud.updateSwingBar(0, 0, 'กดปุ่ม "ตี" เพื่อเริ่ม');
  updateAimLine();
  syncHud();
}

function syncHud(): void {
  const dist = Math.hypot(ballMesh.position.x - PIN_POS.x, ballMesh.position.z - PIN_POS.z);
  hud.updateInfo(
    dist,
    strokes,
    coins,
    getActiveChar(),
    CLUBS[clubIdx],
    windDirRad,
    windSpeed,
    botsEnabled,
    tomahawkActive
  );
  hud.refreshShop(coins, unlockedIds, activeCharId);
}

function handleHitClick(): void {
  if (swingPhase === 'idle') {
    swingPhase = 'power';
    cursorPos = 0;
    cursorDir = 1;
    hud.updateSwingBar(0, 0, 'กดอีกครั้งเพื่อล็อกความแรง!');
  } else if (swingPhase === 'power') {
    lockedPower = Math.max(0.15, cursorPos);
    swingPhase = 'impact';
    cursorDir = -1;
    hud.updateSwingBar(cursorPos, lockedPower, 'กดตรงโซนสีชมพูเพื่อติด PANGYA!');
  } else if (swingPhase === 'impact') {
    const charDef = getActiveChar();
    const zoneHalf = 0.035 * (charDef.buff.pangyaZoneScale ?? 1);
    const isPangya = Math.abs(cursorPos) <= zoneHalf;
    const impactOffset = isPangya ? 0 : cursorPos * 2.5;

    soundFX.playHit(isPangya);
    if (isPangya) {
      hud.showBanner('PANGYA!');
    }

    lastSafePos.copy(ballMesh.position);
    swingPhase = 'flying';
    swingAnimTimer = 0.35;
    aimLine.visible = false;

    physics.launch(
      {
        startPos: ballMesh.position.clone(),
        aimAngleRad,
        powerRatio: lockedPower * (isPangya ? 1.05 : 1.0),
        impactOffset,
        club: CLUBS[clubIdx],
        spinX,
        spinY,
        windDirRad,
        windSpeed,
        buff: charDef.buff,
        isTomahawk: tomahawkActive,
      },
      world
    );
    tomahawkActive = false;
    hud.updateSwingBar(0, 0, 'ลูกกำลังลอย...');
  }
}

function simulateBotTurn(): void {
  if (!botsEnabled) return;
  for (const bot of bots) {
    if (bot.finished) continue;
    bot.strokes += 1;
    const progress = 0.55 + Math.random() * 0.35;
    bot.distanceToPin = Math.max(0, bot.distanceToPin * (1 - progress));
    if (bot.distanceToPin < 3 || bot.strokes >= 5) {
      bot.distanceToPin = 0;
      bot.finished = true;
    }
  }
}

function updateAimLine(): void {
  aimLine.visible = swingPhase === 'idle';
  if (!aimLine.visible) return;

  const club = CLUBS[clubIdx];
  const charDef = getActiveChar();
  const points: THREE.Vector3[] = [];
  const start = ballMesh.position.clone();
  const dirX = -Math.sin(aimAngleRad);
  const dirZ = -Math.cos(aimAngleRad);
  const steps = charDef.buff.showFullTrajectory ? 24 : 14;
  const maxDist = club.maxYards * (1 + (charDef.buff.powerBonus ?? 0));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const d = maxDist * t;
    const arcY = club.id === 'PT' ? 0.1 : Math.sin(t * Math.PI) * (club.loftDeg * 0.45);
    points.push(new THREE.Vector3(start.x + dirX * d, start.y + arcY, start.z + dirZ * d));
  }
  aimLineGeo.setFromPoints(points);
  aimLine.computeLineDistances();
}

// Mouse drag for camera/aiming
let isDragging = false;
let prevMouseX = 0;
canvas.addEventListener('pointerdown', (e) => {
  isDragging = true;
  prevMouseX = e.clientX;
});
window.addEventListener('pointerup', () => {
  isDragging = false;
});
window.addEventListener('pointermove', (e) => {
  if (!isDragging || swingPhase !== 'idle') return;
  const dx = e.clientX - prevMouseX;
  prevMouseX = e.clientX;
  aimAngleRad -= dx * 0.004;
  camYawOffset = 0;
  updateAimLine();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Initialize
spawnCharacter(activeCharId);
resetHole();

let lastTime = performance.now();
function animate(now: number): void {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  world.update(now / 1000);

  // Swing bar movement
  const charDef = getActiveChar();
  const barSpeed = 1.35 * (charDef.buff.barSpeedScale ?? 1);
  if (swingPhase === 'power') {
    cursorPos += cursorDir * barSpeed * dt;
    if (cursorPos >= 1) {
      cursorPos = 1;
      cursorDir = -1;
    } else if (cursorPos <= 0) {
      cursorPos = 0;
      cursorDir = 1;
    }
    hud.updateSwingBar(cursorPos, cursorPos, 'กดอีกครั้งเพื่อล็อกความแรง!');
  } else if (swingPhase === 'impact') {
    cursorPos += cursorDir * barSpeed * 1.1 * dt;
    if (cursorPos <= -0.1) {
      // Missed impact
      cursorPos = 0;
      handleHitClick();
    } else {
      hud.updateSwingBar(Math.max(0, cursorPos), lockedPower, 'กดตรงโซนสีชมพูเพื่อติด PANGYA!');
    }
  }

  // Character positioning & swing animation (stay at shot origin while ball flies)
  if (characterRig) {
    const dirX = -Math.sin(aimAngleRad);
    const dirZ = -Math.cos(aimAngleRad);
    const sideX = Math.cos(aimAngleRad);
    const sideZ = -Math.sin(aimAngleRad);
    const anchorPos = swingPhase === 'flying' ? lastSafePos : ballMesh.position;

    characterRig.group.position.set(
      anchorPos.x - sideX * 1.15 - dirX * 0.2,
      anchorPos.y - 0.24,
      anchorPos.z - sideZ * 1.15 - dirZ * 0.2
    );
    characterRig.group.rotation.y = aimAngleRad + Math.PI / 2;

    if (swingAnimTimer > 0) {
      swingAnimTimer -= dt;
      characterRig.clubPivot.rotation.x = -1.2;
    } else {
      characterRig.clubPivot.rotation.x = 0.25;
    }
  }

  // Ball physics
  if (swingPhase === 'flying') {
    physics.step(dt, world, CLUBS[clubIdx]);
    ballMesh.position.copy(physics.pos);
    ballMesh.position.y = Math.max(ballMesh.position.y, world.getHeightAt(physics.pos.x, physics.pos.z) + 0.24);

    if (!physics.active) {
      if (physics.holedOut) {
        soundFX.playCup();
        simulateBotTurn();
        const reward = strokes <= 3 ? 250 : strokes === 4 ? 150 : 80;
        coins += reward;
        saveProgress();
        swingPhase = 'hole_complete';
        hud.showScoreboard(strokes, charDef.name, botsEnabled ? bots : [], reward);
      } else if (physics.lastSurface === 'water') {
        hud.showBanner('OB / ตกน้ำ! +1 สโตรก');
        ballMesh.position.copy(lastSafePos);
        strokes += 2;
        swingPhase = 'idle';
        updateAimLine();
        syncHud();
      } else {
        simulateBotTurn();
        strokes += 1;
        // Auto-switch to Putter on green
        if (world.getSurfaceAt(ballMesh.position.x, ballMesh.position.z) === 'green') {
          clubIdx = CLUBS.length - 1;
        }
        // Aim toward pin automatically
        aimAngleRad = Math.atan2(-(PIN_POS.x - ballMesh.position.x), -(PIN_POS.z - ballMesh.position.z));
        swingPhase = 'idle';
        hud.updateSwingBar(0, 0, 'กดปุ่ม "ตี" เพื่อเริ่ม');
        updateAimLine();
        syncHud();
      }
    }
  }

  // Camera follow
  if (swingPhase === 'flying') {
    const camTarget = ballMesh.position.clone();
    camera.position.lerp(new THREE.Vector3(camTarget.x + 6, camTarget.y + 7, camTarget.z + 14), 0.08);
    camera.lookAt(camTarget);
  } else if (zoomMode) {
    camera.position.lerp(new THREE.Vector3(PIN_POS.x + 8, PIN_POS.y + 18, PIN_POS.z + 24), 0.08);
    camera.lookAt(PIN_POS);
  } else {
    const angle = aimAngleRad + camYawOffset;
    const backX = Math.sin(angle) * 11;
    const backZ = Math.cos(angle) * 11;
    camera.position.lerp(
      new THREE.Vector3(ballMesh.position.x + backX, ballMesh.position.y + 4.8, ballMesh.position.z + backZ),
      0.12
    );
    camera.lookAt(
      ballMesh.position.x - Math.sin(angle) * 28,
      ballMesh.position.y + 2.2,
      ballMesh.position.z - Math.cos(angle) * 28
    );
  }

  renderer.render(world.scene, camera);
}

requestAnimationFrame(animate);
