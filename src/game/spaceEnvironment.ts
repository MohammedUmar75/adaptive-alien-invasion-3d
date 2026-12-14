import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NANO_BANANA_ASSETS } from './assets';
import { createBossRiftShaderMaterial } from './shaders';
import { PLAYFIELD_HALF_WIDTH, PLAYER_Z } from './types';

export interface SpaceEnvironmentRig {
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    speedBoost?: number,
    moodAccent?: 'normal' | 'boss' | 'overdrive',
    bossPhase?: number,
  ) => void;
  dispose: () => void;
}

function loadRepeatingTexture(
  loader: THREE.TextureLoader,
  url: string,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture {
  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function createNebulaTexture(primary: string, secondary: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const blobs = [
      { x: 210, y: 240, r: 240, color: primary },
      { x: 335, y: 185, r: 190, color: secondary },
      { x: 170, y: 320, r: 170, color: accent },
      { x: 295, y: 300, r: 165, color: primary },
    ];
    for (const b of blobs) {
      const grad = ctx.createRadialGradient(b.x, b.y, 8, b.x, b.y, b.r);
      grad.addColorStop(0, b.color);
      grad.addColorStop(1, 'rgba(4,7,18,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExoplanetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#2a1647');
    grad.addColorStop(0.18, '#73386b');
    grad.addColorStop(0.36, '#e2946b');
    grad.addColorStop(0.5, '#f4c78e');
    grad.addColorStop(0.66, '#b85a68');
    grad.addColorStop(0.84, '#4e276b');
    grad.addColorStop(1, '#1a0e32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Swirling atmospheric storm bands
    for (let y = 10; y < 246; y += 9) {
      ctx.fillStyle = y % 18 === 0 ? 'rgba(255, 224, 178, 0.28)' : 'rgba(102, 40, 118, 0.24)';
      ctx.fillRect(0, y, 512, 3 + (y % 4));
    }
    // Great storm oval
    const storm = ctx.createRadialGradient(310, 136, 4, 310, 136, 28);
    storm.addColorStop(0, 'rgba(255, 198, 138, 0.85)');
    storm.addColorStop(0.6, 'rgba(214, 92, 82, 0.55)');
    storm.addColorStop(1, 'rgba(214, 92, 82, 0)');
    ctx.fillStyle = storm;
    ctx.fillRect(270, 104, 80, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

function createPlanetSurfaceTexture(
  kind: 'mars' | 'ice' | 'volcanic' | 'moon',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (kind === 'mars') {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#e8edf5');
      grad.addColorStop(0.11, '#c86b42');
      grad.addColorStop(0.45, '#a84428');
      grad.addColorStop(0.75, '#7c2e1c');
      grad.addColorStop(0.9, '#b85c38');
      grad.addColorStop(1, '#dde6f2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);

      // Dark basalt plains & dusty craters
      for (let i = 0; i < 42; i++) {
        const cx = ((i * 97) % 490) + 11;
        const cy = 28 + ((i * 53) % 200);
        const r = 8 + (i % 6) * 6;
        const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(68, 22, 14, 0.55)' : 'rgba(224, 128, 76, 0.35)');
        g.addColorStop(1, 'rgba(68, 22, 14, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Canyon rift scar
      ctx.strokeStyle = 'rgba(54, 16, 10, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(140, 124);
      ctx.quadraticCurveTo(255, 138, 370, 118);
      ctx.stroke();
    } else if (kind === 'ice') {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#b5f3ff');
      grad.addColorStop(0.22, '#38bdf8');
      grad.addColorStop(0.48, '#1d6fd6');
      grad.addColorStop(0.72, '#0ea5e9');
      grad.addColorStop(1, '#9beeff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);

      for (let y = 14; y < 242; y += 11) {
        ctx.fillStyle = y % 22 === 0 ? 'rgba(210, 248, 255, 0.32)' : 'rgba(12, 56, 128, 0.28)';
        ctx.fillRect(0, y, 512, 4 + (y % 3));
      }
      const storm = ctx.createRadialGradient(195, 142, 4, 195, 142, 30);
      storm.addColorStop(0, 'rgba(18, 42, 112, 0.85)');
      storm.addColorStop(0.7, 'rgba(56, 189, 248, 0.35)');
      storm.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = storm;
      ctx.fillRect(160, 110, 70, 64);
    } else if (kind === 'volcanic') {
      ctx.fillStyle = '#1b141a';
      ctx.fillRect(0, 0, 512, 256);
      // Basalt tectonic plates
      for (let i = 0; i < 36; i++) {
        const cx = (i * 89) % 512;
        const cy = (i * 61) % 256;
        const r = 14 + (i % 5) * 8;
        ctx.fillStyle = 'rgba(42, 32, 44, 0.65)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glowing molten magma veins
      for (let i = 0; i < 18; i++) {
        const sx = (i * 71) % 512;
        const sy = 20 + ((i * 47) % 210);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 96, 24, 0.88)' : 'rgba(255, 184, 56, 0.9)';
        ctx.lineWidth = i % 3 === 0 ? 3.2 : 1.8;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 28, sy - 18, sx + 56, sy + 24, sx + 94, sy + 6);
        ctx.stroke();
      }
    } else {
      // Cratered Moon (Luna)
      ctx.fillStyle = '#8b95a8';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 60; i++) {
        const cx = (i * 73) % 512;
        const cy = 14 + ((i * 43) % 228);
        const r = 4 + (i % 7) * 4.5;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(64, 72, 88, 0.55)' : 'rgba(182, 194, 214, 0.35)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(214, 224, 240, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

function createPlanetaryRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 32);
    for (let x = 0; x < 256; x++) {
      const t = x / 255;
      // Cassini gap around t = 0.58..0.66
      const gap = t > 0.58 && t < 0.66 ? 0.08 : 1.0;
      const edgeFade = Math.sin(t * Math.PI);
      const band = 0.55 + 0.45 * Math.sin(t * 48) * Math.cos(t * 19);
      const alpha = Math.max(0, Math.min(0.85, edgeFade * band * gap * 0.72));
      const r = Math.round(235 + 20 * Math.sin(t * 14));
      const g = Math.round(184 + 30 * Math.cos(t * 22));
      const b = Math.round(138 + 45 * Math.sin(t * 9));
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCrateredAsteroidGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1.12, 2);
  const pos = geo.attributes.position;
  const dirs = [
    new THREE.Vector3(0.75, 0.45, 0.48).normalize(),
    new THREE.Vector3(-0.72, -0.3, 0.62).normalize(),
    new THREE.Vector3(0.2, -0.82, -0.53).normalize(),
    new THREE.Vector3(-0.35, 0.72, -0.6).normalize(),
  ];
  const dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    dir.set(x, y, z).normalize();
    const wave =
      Math.sin(dir.x * 3.4 + dir.y * 2.5) * 0.14 +
      Math.cos(dir.z * 3.9 - dir.x * 2.3) * 0.12 +
      Math.sin(dir.y * 5.1 + dir.z * 2.4) * 0.06;
    let crater = 0;
    for (let c = 0; c < dirs.length; c++) {
      const ang = Math.acos(THREE.MathUtils.clamp(dir.dot(dirs[c]), -1, 1));
      if (ang < 0.42) {
        const u = ang / 0.42;
        crater -= (1 - u * u) * 0.13;
      }
    }
    const scale = THREE.MathUtils.clamp(0.9 + wave + crater, 0.68, 1.18);
    pos.setXYZ(i, x * scale * 1.05, y * scale * 0.82, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function createAtmosphereShaderMaterial(rimColorHex: number, innerColorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRimColor: { value: new THREE.Color(rimColorHex) },
      uInnerColor: { value: new THREE.Color(innerColorHex) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uInnerColor;
      uniform float uTime;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        float ndotv = clamp(dot(normalize(vNormalWorld), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.75);
        float pulse = 0.92 + 0.08 * sin(uTime * 1.4 + vNormalWorld.y * 4.0);
        vec3 col = mix(uInnerColor, uRimColor, fresnel) * (1.25 * pulse);
        gl_FragColor = vec4(col, fresnel * 0.82);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

const _moodColorTarget = new THREE.Color();
const _moodRailTarget = new THREE.Color();

export function buildSpaceEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): SpaceEnvironmentRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textureLoader = new THREE.TextureLoader();

  scene.background = new THREE.Color(0x030612);
  scene.fog = new THREE.FogExp2(0x030612, 0.0046);

  // Nano Banana Panoramic Cosmic Nebula Sky Dome (immersive deep-space backdrop)
  const skyTex = loadRepeatingTexture(textureLoader, NANO_BANANA_ASSETS.spaceNebulaSkybox, maxAniso);
  const skyGeo = new THREE.SphereGeometry(215, 40, 28);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    color: 0x6b8ec4,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.rotation.y = Math.PI * 0.42;
  scene.add(skyDome);
  disposables.push(skyTex, skyGeo, skyMat);

  // Procedural Studio RoomEnvironment for crisp PBR metallic reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  disposables.push(envTex);

  // Grounded cinematic deep-space 3-point lighting rig (sculpts metallic hulls without washing them out)
  const hemiLight = new THREE.HemisphereLight(0x7cb4f0, 0x150d34, 0.82);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1da, 2.1);
  keyLight.position.set(28, 34, 26);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 92;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x00d8f2, 1.12);
  rimLight.position.set(-24, 16, -30);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0x8bb6f2, 0.42);
  fillLight.position.set(0, 12, 34);
  scene.add(fillLight);

  const purpleAccent = new THREE.PointLight(0xa855f7, 18, 82, 1.5);
  purpleAccent.position.set(-18, 11, -18);
  scene.add(purpleAccent);

  const earthBounceLight = new THREE.PointLight(0x38bdf8, 14, 96, 1.55);
  earthBounceLight.position.set(28, -12, -38);
  scene.add(earthBounceLight);

  const dummy = new THREE.Object3D();

  // 0. Distant Deep-Space Multi-Color Starfield (1,200 background stars for layered parallax depth)
  const DEEP_STAR_COUNT = 1200;
  const starPositions = new Float32Array(DEEP_STAR_COUNT * 3);
  const starColors = new Float32Array(DEEP_STAR_COUNT * 3);
  const deepPalette = [
    new THREE.Color(0xe6f7ff),
    new THREE.Color(0x93c5fd),
    new THREE.Color(0x7dd3fc),
    new THREE.Color(0xfde68a),
    new THREE.Color(0xd8b4fe),
  ];
  for (let i = 0; i < DEEP_STAR_COUNT; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 135 + Math.random() * 55;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = deepPalette[i % deepPalette.length];
    const br = 0.6 + Math.random() * 0.4;
    starColors[i * 3] = c.r * br;
    starColors[i * 3 + 1] = c.g * br;
    starColors[i * 3 + 2] = c.b * br;
  }
  const deepStarGeo = new THREE.BufferGeometry();
  deepStarGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  deepStarGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const deepStarMat = new THREE.PointsMaterial({
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    fog: false,
  });
  const deepStars = new THREE.Points(deepStarGeo, deepStarMat);
  scene.add(deepStars);
  disposables.push(deepStarGeo, deepStarMat);

  // 1. High-Speed Warp Star-Streaks (440 elongated light needles rushing past for strong forward flight sensation)
  const STREAK_COUNT = 440;
  const streakGeo = new THREE.BoxGeometry(0.08, 0.08, 2.9);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const starStreaks = new THREE.InstancedMesh(streakGeo, streakMat, STREAK_COUNT);
  starStreaks.frustumCulled = false;
  disposables.push(streakGeo, streakMat);

  const streakData = new Float32Array(STREAK_COUNT * 4); // x, y, z, speedFactor
  const streakPalette = [
    new THREE.Color(0xe6f7ff),
    new THREE.Color(0x38f2ff),
    new THREE.Color(0xc4b5fd),
    new THREE.Color(0xffd2a6),
    new THREE.Color(0x7dd3fc),
  ];

  for (let i = 0; i < STREAK_COUNT; i++) {
    const x = (Math.random() - 0.5) * 168;
    const y = (Math.random() - 0.5) * 86 + 3;
    const z = -125 + Math.random() * 165;
    const speedFactor = 0.65 + Math.random() * 1.45;
    streakData[i * 4] = x;
    streakData[i * 4 + 1] = y;
    streakData[i * 4 + 2] = z;
    streakData[i * 4 + 3] = speedFactor;

    dummy.position.set(x, y, z);
    dummy.scale.set(0.8, 0.8, 0.7 + speedFactor * 0.85);
    dummy.updateMatrix();
    starStreaks.setMatrixAt(i, dummy.matrix);
    starStreaks.setColorAt(i, streakPalette[i % streakPalette.length]);
  }
  starStreaks.instanceMatrix.needsUpdate = true;
  if (starStreaks.instanceColor) starStreaks.instanceColor.needsUpdate = true;
  scene.add(starStreaks);

  // 2. Sculpted Cratered Parallax Asteroid Belt (flanking the orbital corridor)
  const ROCK_COUNT = 64;
  const rockGeo = createCrateredAsteroidGeometry();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x6b676e,
    roughness: 0.9,
    metalness: 0.18,
  });
  const asteroids = new THREE.InstancedMesh(rockGeo, rockMat, ROCK_COUNT);
  asteroids.frustumCulled = false;
  disposables.push(rockGeo, rockMat);

  const rockData = new Float32Array(ROCK_COUNT * 5); // x, y, z, scale, rotSpeed
  for (let i = 0; i < ROCK_COUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (PLAYFIELD_HALF_WIDTH + 6.4 + Math.random() * 29);
    const y = -8 + Math.random() * 23;
    const z = -120 + Math.random() * 155;
    const s = 0.6 + Math.random() * 1.95;
    const rs = (Math.random() - 0.5) * 1.4;
    rockData[i * 5] = x;
    rockData[i * 5 + 1] = y;
    rockData[i * 5 + 2] = z;
    rockData[i * 5 + 3] = s;
    rockData[i * 5 + 4] = rs;

    const shade = 0.68 + Math.random() * 0.54;
    const warmTint = i % 3 === 0 ? 1.08 : 0.96;
    asteroids.setColorAt(i, new THREE.Color(0.46 * shade * warmTint, 0.43 * shade, 0.45 * shade));
  }
  if (asteroids.instanceColor) asteroids.instanceColor.needsUpdate = true;
  scene.add(asteroids);

  // 3. Outer Orbital Warp-Gate Pylons with Energy Beacons rushing past along the flight corridor
  const PYLON_PAIRS = 7;
  const pylonSpacing = 22;
  const pylonGroup = new THREE.Group();
  const pylonBodyGeo = new THREE.BoxGeometry(0.68, 5.5, 0.96);
  const pylonCapGeo = new THREE.BoxGeometry(1.05, 0.42, 1.2);
  const pylonGlowGeo = new THREE.BoxGeometry(0.2, 4.6, 0.24);
  const pylonBeaconGeo = new THREE.OctahedronGeometry(0.32, 0);
  const pylonArmorTex = loadRepeatingTexture(textureLoader, NANO_BANANA_ASSETS.hullArmorTexture, maxAniso, 1, 3);
  const pylonMat = new THREE.MeshPhysicalMaterial({
    color: 0x456694,
    map: pylonArmorTex,
    metalness: 0.85,
    roughness: 0.3,
    clearcoat: 0.35,
  });
  const pylonGlowMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.88,
  });
  const pylonBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff9f43,
    emissive: 0xff7b29,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  disposables.push(
    pylonArmorTex,
    pylonBodyGeo,
    pylonCapGeo,
    pylonGlowGeo,
    pylonBeaconGeo,
    pylonMat,
    pylonGlowMat,
    pylonBeaconMat,
  );

  const pylonNodes: THREE.Group[] = [];
  for (let i = 0; i < PYLON_PAIRS; i++) {
    const pair = new THREE.Group();
    const zPos = -110 + i * pylonSpacing;
    pair.position.set(0, -1.6, zPos);

    [-1, 1].forEach((side) => {
      const x = side * (PLAYFIELD_HALF_WIDTH + 2.5);
      const pillar = new THREE.Mesh(pylonBodyGeo, pylonMat);
      pillar.position.set(x, 0, 0);
      pillar.rotation.z = side * 0.22;
      pair.add(pillar);

      const cap = new THREE.Mesh(pylonCapGeo, pylonMat);
      cap.position.set(x - side * 0.56, 2.55, 0);
      cap.rotation.z = side * 0.22;
      pair.add(cap);

      const strip = new THREE.Mesh(pylonGlowGeo, pylonGlowMat);
      strip.position.set(x - side * 0.4, 0.1, 0.3);
      strip.rotation.z = side * 0.22;
      pair.add(strip);

      const beacon = new THREE.Mesh(pylonBeaconGeo, pylonBeaconMat);
      beacon.position.set(x - side * 0.68, 3.02, 0);
      pair.add(beacon);
    });

    pylonGroup.add(pair);
    pylonNodes.push(pair);
  }
  scene.add(pylonGroup);

  // 4. Layered Deep-Space Nebulae Clouds (3 lush additive volumetric layers)
  const nebTex1 = createNebulaTexture('rgba(56, 189, 248, 0.42)', 'rgba(139, 92, 246, 0.36)', 'rgba(30, 64, 175, 0.28)');
  const nebTex2 = createNebulaTexture('rgba(192, 132, 252, 0.36)', 'rgba(255, 122, 41, 0.28)', 'rgba(0, 229, 255, 0.24)');
  const nebTex3 = createNebulaTexture('rgba(14, 165, 233, 0.28)', 'rgba(236, 72, 153, 0.24)', 'rgba(59, 130, 246, 0.22)');
  disposables.push(nebTex1, nebTex2, nebTex3);

  const nebPlaneGeo = new THREE.PlaneGeometry(122, 70);
  disposables.push(nebPlaneGeo);

  const nebMat1 = new THREE.MeshBasicMaterial({
    map: nebTex1,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const nebula1 = new THREE.Mesh(nebPlaneGeo, nebMat1);
  nebula1.position.set(-28, 19, -90);
  nebula1.rotation.z = 0.22;
  scene.add(nebula1);

  const nebMat2 = new THREE.MeshBasicMaterial({
    map: nebTex2,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const nebula2 = new THREE.Mesh(nebPlaneGeo, nebMat2);
  nebula2.position.set(34, 15, -98);
  nebula2.rotation.z = -0.32;
  scene.add(nebula2);

  const nebMat3 = new THREE.MeshBasicMaterial({
    map: nebTex3,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const nebula3 = new THREE.Mesh(nebPlaneGeo, nebMat3);
  nebula3.position.set(0, 28, -112);
  scene.add(nebula3);
  disposables.push(nebMat1, nebMat2, nebMat3);

  // 5. Earth 2150 Horizon Planet + Custom GLSL Fresnel Atmosphere + Twin Orbital Defense Rings
  const earthGroup = new THREE.Group();
  const earthTex = loadRepeatingTexture(textureLoader, NANO_BANANA_ASSETS.earth2150Surface, maxAniso);
  disposables.push(earthTex);
  const earthGeo = new THREE.SphereGeometry(26, 44, 32);
  const earthMat = new THREE.MeshStandardMaterial({
    color: 0xe6f4ff,
    map: earthTex,
    emissive: 0x5c82aa,
    emissiveMap: earthTex,
    emissiveIntensity: 0.5,
    roughness: 0.62,
    metalness: 0.16,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  earthGroup.add(earthMesh);

  // True GLSL Fresnel Atmospheric Rim Glow
  const atmoGeo = new THREE.SphereGeometry(27.35, 36, 26);
  const atmoMat = createAtmosphereShaderMaterial(0x38f2ff, 0x1d4ed8);
  const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
  earthGroup.add(atmoMesh);

  // Glowing 2150 planetary orbital defense rings + orbiting defense beacon node
  const earthRingGeo = new THREE.TorusGeometry(31.6, 0.18, 8, 72);
  const earthRingMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const earthOrbitalRing = new THREE.Mesh(earthRingGeo, earthRingMat);
  earthOrbitalRing.rotation.x = Math.PI * 0.46;
  earthOrbitalRing.rotation.y = -0.22;
  earthGroup.add(earthOrbitalRing);

  const earthRingOuterGeo = new THREE.TorusGeometry(33.4, 0.08, 6, 72);
  const earthRingOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff9f43,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const earthOuterRing = new THREE.Mesh(earthRingOuterGeo, earthRingOuterMat);
  earthOuterRing.rotation.x = Math.PI * 0.46;
  earthOuterRing.rotation.y = -0.22;
  earthGroup.add(earthOuterRing);

  earthGroup.position.set(38, -33, -70);
  scene.add(earthGroup);
  disposables.push(
    earthGeo,
    earthMat,
    atmoGeo,
    atmoMat,
    earthRingGeo,
    earthRingMat,
    earthRingOuterGeo,
    earthRingOuterMat,
  );

  // 5b. Earth's Cratered Moon (Luna) orbiting above Earth's horizon
  const moonTex = createPlanetSurfaceTexture('moon', maxAniso);
  const moonGeo = new THREE.SphereGeometry(4.4, 28, 22);
  const moonMat = new THREE.MeshStandardMaterial({
    color: 0xd8e2f0,
    map: moonTex,
    roughness: 0.9,
    metalness: 0.05,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(16, -5.5, -56);
  scene.add(moonMesh);
  disposables.push(moonTex, moonGeo, moonMat);

  // 6. Distant Saturnian Ringed Gas Giant with Fresnel Halo & Cassini Ring (upper-left cosmic landmark)
  const exoGroup = new THREE.Group();
  const exoTex = createExoplanetTexture(maxAniso);
  const exoGeo = new THREE.SphereGeometry(9.2, 32, 24);
  const exoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: exoTex,
    roughness: 0.64,
    metalness: 0.1,
    emissive: 0x3b174f,
    emissiveIntensity: 0.42,
  });
  const exoMesh = new THREE.Mesh(exoGeo, exoMat);
  exoGroup.add(exoMesh);

  const exoAtmoGeo = new THREE.SphereGeometry(9.85, 28, 20);
  const exoAtmoMat = createAtmosphereShaderMaterial(0xffb366, 0x7e22ce);
  exoGroup.add(new THREE.Mesh(exoAtmoGeo, exoAtmoMat));

  const ringTex = createPlanetaryRingTexture();
  const ringGeo = new THREE.RingGeometry(12.2, 19.4, 64);
  // Remap RingGeometry UVs radially so our concentric ring texture renders crisp bands & Cassini gap
  const ringPos = ringGeo.attributes.position;
  const ringUv = ringGeo.attributes.uv;
  for (let i = 0; i < ringPos.count; i++) {
    const r = Math.hypot(ringPos.getX(i), ringPos.getY(i));
    ringUv.setXY(i, (r - 12.2) / (19.4 - 12.2), 0.5);
  }
  const ringMat = new THREE.MeshBasicMaterial({
    map: ringTex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const exoRing = new THREE.Mesh(ringGeo, ringMat);
  exoRing.rotation.x = Math.PI * 0.42;
  exoRing.rotation.y = 0.25;
  exoGroup.add(exoRing);
  exoGroup.position.set(-41, 12.5, -80);
  scene.add(exoGroup);
  disposables.push(exoTex, exoGeo, exoMat, exoAtmoGeo, exoAtmoMat, ringTex, ringGeo, ringMat);

  // 6b. Crimson Desert World (Mars-class planet on the left orbital flank)
  const marsGroup = new THREE.Group();
  const marsTex = createPlanetSurfaceTexture('mars', maxAniso);
  const marsGeo = new THREE.SphereGeometry(6.8, 30, 22);
  const marsMat = new THREE.MeshStandardMaterial({
    color: 0xffd7c2,
    map: marsTex,
    roughness: 0.84,
    metalness: 0.08,
    emissive: 0x451408,
    emissiveIntensity: 0.34,
  });
  const marsMesh = new THREE.Mesh(marsGeo, marsMat);
  marsGroup.add(marsMesh);
  const marsAtmoGeo = new THREE.SphereGeometry(7.35, 24, 18);
  const marsAtmoMat = createAtmosphereShaderMaterial(0xff7b3b, 0x9a2e16);
  marsGroup.add(new THREE.Mesh(marsAtmoGeo, marsAtmoMat));
  marsGroup.position.set(-39, -11.5, -62);
  scene.add(marsGroup);
  disposables.push(marsTex, marsGeo, marsMat, marsAtmoGeo, marsAtmoMat);

  // 6c. Glacial Sapphire Ice Giant (upper-right deep-space backdrop with subtle ice ring)
  const iceGroup = new THREE.Group();
  const iceTex = createPlanetSurfaceTexture('ice', maxAniso);
  const iceGeo = new THREE.SphereGeometry(7.6, 30, 22);
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xe6f8ff,
    map: iceTex,
    roughness: 0.52,
    metalness: 0.14,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.48,
  });
  const iceMesh = new THREE.Mesh(iceGeo, iceMat);
  iceGroup.add(iceMesh);
  const iceAtmoGeo = new THREE.SphereGeometry(8.2, 24, 18);
  const iceAtmoMat = createAtmosphereShaderMaterial(0x67e8f9, 0x0284c7);
  iceGroup.add(new THREE.Mesh(iceAtmoGeo, iceAtmoMat));
  const iceRingGeo = new THREE.TorusGeometry(11.4, 0.16, 8, 56);
  const iceRingMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const iceRing = new THREE.Mesh(iceRingGeo, iceRingMat);
  iceRing.rotation.x = Math.PI * 0.44;
  iceRing.rotation.y = -0.35;
  iceGroup.add(iceRing);
  iceGroup.position.set(27, 13.0, -86);
  scene.add(iceGroup);
  disposables.push(iceTex, iceGeo, iceMat, iceAtmoGeo, iceAtmoMat, iceRingGeo, iceRingMat);

  // 6d. Volcanic Magma Exoplanet (smoldering far-center-left deep vista)
  const lavaGroup = new THREE.Group();
  const lavaTex = createPlanetSurfaceTexture('volcanic', maxAniso);
  const lavaGeo = new THREE.SphereGeometry(5.2, 26, 20);
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xc2b2b8,
    map: lavaTex,
    emissive: 0xff5a1f,
    emissiveMap: lavaTex,
    emissiveIntensity: 1.35,
    roughness: 0.78,
    metalness: 0.22,
  });
  const lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
  lavaGroup.add(lavaMesh);
  const lavaAtmoGeo = new THREE.SphereGeometry(5.7, 22, 16);
  const lavaAtmoMat = createAtmosphereShaderMaterial(0xff5a1f, 0x7c1d1d);
  lavaGroup.add(new THREE.Mesh(lavaAtmoGeo, lavaAtmoMat));
  lavaGroup.position.set(-14, 9.5, -94);
  scene.add(lavaGroup);
  disposables.push(lavaTex, lavaGeo, lavaMat, lavaAtmoGeo, lavaAtmoMat);

  // 7. Clean Deep-Space Flight Corridor Perimeter Rails (nothing rendered below the spaceship)
  const halfW = PLAYFIELD_HALF_WIDTH;
  const zMin = -42;
  const zMax = PLAYER_Z + 8;
  const gridY = -1.45;

  // Glowing Defense Perimeter Rails on far flanks (reactive to Boss / Overdrive mood)
  const railGeo = new THREE.BoxGeometry(0.16, 0.16, zMax - zMin);
  const railMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.44,
  });
  [-halfW, halfW].forEach((x) => {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(x, gridY + 0.06, (zMin + zMax) * 0.5);
    scene.add(rail);
  });
  disposables.push(railGeo, railMat);

  // Specialized Act Boss Singularity Warp-Rift Portal behind the boss arena
  const bossRiftGeo = new THREE.PlaneGeometry(54, 54);
  const bossRiftMat = createBossRiftShaderMaterial();
  const bossRiftMesh = new THREE.Mesh(bossRiftGeo, bossRiftMat);
  bossRiftMesh.position.set(0, 5.2, -37);
  bossRiftMesh.visible = false;
  scene.add(bossRiftMesh);
  disposables.push(bossRiftGeo, bossRiftMat);

  let bossRiftIntensity = 0;
  let bossRiftPhase = 0;

  return {
    update(
      dt: number,
      elapsed: number,
      playerX: number,
      speedBoost = 1.0,
      moodAccent = 'normal',
      bossPhase = 1,
    ) {
      const flightMult = Math.max(0.4, speedBoost);

      // Update atmosphere shader clocks across all planets
      atmoMat.uniforms.uTime.value = elapsed;
      exoAtmoMat.uniforms.uTime.value = elapsed * 0.8;
      marsAtmoMat.uniforms.uTime.value = elapsed * 0.9;
      iceAtmoMat.uniforms.uTime.value = elapsed * 0.75;
      lavaAtmoMat.uniforms.uTime.value = elapsed * 1.15;

      // Smoothly drive Act Boss Singularity Warp-Rift shader
      const targetRift = moodAccent === 'boss' ? 1.0 : 0.0;
      const targetPhase = bossPhase >= 2 ? 1.0 : 0.0;
      bossRiftIntensity += (targetRift - bossRiftIntensity) * (1 - Math.exp(-3.0 * dt));
      bossRiftPhase += (targetPhase - bossRiftPhase) * (1 - Math.exp(-2.8 * dt));
      if (bossRiftIntensity > 0.01) {
        bossRiftMesh.visible = true;
        bossRiftMat.uniforms.uTime.value = elapsed;
        bossRiftMat.uniforms.uIntensity.value = bossRiftIntensity;
        bossRiftMat.uniforms.uPhase.value = bossRiftPhase;
        bossRiftMesh.position.x = playerX * 0.12;
      } else {
        bossRiftMesh.visible = false;
      }

      // Dynamic environmental lighting & corridor color shift for Boss / Overdrive
      const targetRimHex =
        moodAccent === 'boss'
          ? bossPhase >= 2
            ? 0xd946ef
            : 0xff4d3b
          : moodAccent === 'overdrive'
            ? 0xc084fc
            : 0x00e5ff;
      const targetRailHex =
        moodAccent === 'boss'
          ? bossPhase >= 2
            ? 0xe879f9
            : 0xff6b2b
          : moodAccent === 'overdrive'
            ? 0xc084fc
            : 0x00e5ff;
      const colorDamp = 1 - Math.exp(-3.5 * dt);
      rimLight.color.lerp(_moodColorTarget.setHex(targetRimHex), colorDamp);
      railMat.color.lerp(_moodRailTarget.setHex(targetRailHex), colorDamp);
      pylonGlowMat.color.lerp(_moodRailTarget, colorDamp);

      // 1. Rush star-streaks rapidly toward +Z (high-speed forward flight sensation)
      const baseStreakSpeed = 50 * flightMult * dt;
      for (let i = 0; i < STREAK_COUNT; i++) {
        const idx = i * 4;
        const sf = streakData[idx + 3];
        streakData[idx + 2] += baseStreakSpeed * sf;
        if (streakData[idx + 2] > 40) {
          streakData[idx + 2] = -125;
        }
        dummy.position.set(streakData[idx], streakData[idx + 1], streakData[idx + 2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.75, 0.75, (0.8 + sf * 0.92) * Math.min(2.2, flightMult));
        dummy.updateMatrix();
        starStreaks.setMatrixAt(i, dummy.matrix);
      }
      starStreaks.instanceMatrix.needsUpdate = true;

      // 2. Rush sculpted parallax asteroids past on outer flanks
      const rockSpeed = 24 * flightMult * dt;
      for (let i = 0; i < ROCK_COUNT; i++) {
        const idx = i * 5;
        rockData[idx + 2] += rockSpeed;
        if (rockData[idx + 2] > 36) {
          rockData[idx + 2] = -120;
        }
        const rs = rockData[idx + 4];
        dummy.position.set(rockData[idx], rockData[idx + 1], rockData[idx + 2]);
        dummy.rotation.set(elapsed * rs, elapsed * rs * 0.7, elapsed * rs * 0.4);
        dummy.scale.setScalar(rockData[idx + 3]);
        dummy.updateMatrix();
        asteroids.setMatrixAt(i, dummy.matrix);
      }
      asteroids.instanceMatrix.needsUpdate = true;

      // 3. Scroll orbital warp-gate pylons past the ship
      const pylonSpeed = 30 * flightMult * dt;
      const totalPylonSpan = PYLON_PAIRS * pylonSpacing;
      for (let i = 0; i < pylonNodes.length; i++) {
        const node = pylonNodes[i];
        node.position.z += pylonSpeed;
        if (node.position.z > PLAYER_Z + 18) {
          node.position.z -= totalPylonSpan;
        }
      }

      // 4. Rotate Earth, Moon, Ringed Giant, Mars, Ice Giant, Volcanic Planet, starfield & nebulae
      deepStars.rotation.y = elapsed * 0.0025;
      skyDome.rotation.y = Math.PI * 0.42 + elapsed * 0.004;
      earthMesh.rotation.y = elapsed * 0.032;
      earthOrbitalRing.rotation.z = elapsed * 0.08;
      earthOuterRing.rotation.z = -elapsed * 0.055;
      moonMesh.rotation.y = elapsed * 0.04;
      exoMesh.rotation.y = -elapsed * 0.048;
      marsMesh.rotation.y = elapsed * 0.042;
      iceMesh.rotation.y = -elapsed * 0.054;
      iceRing.rotation.z = elapsed * 0.06;
      lavaMesh.rotation.y = elapsed * 0.065;
      nebula1.rotation.z = 0.22 + Math.sin(elapsed * 0.08) * 0.04;
      nebula2.rotation.z = -0.32 + Math.cos(elapsed * 0.07) * 0.04;
    },
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
