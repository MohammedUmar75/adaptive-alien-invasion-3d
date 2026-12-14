import * as THREE from 'three';
import { NANO_BANANA_ASSETS } from './assets';
import {
  hasActiveDecalArtwork,
  renderShipDecalCanvas,
  resolveShipPalette,
} from './customization';
import { createBossHexShieldMaterial, createBossPlasmaCoreMaterial } from './shaders';
import { getShipSpec } from './ships';
import type { AlienStrategy, EnemyClass, PowerUpType, ShipCustomization, ShipId } from './types';

export interface PlayerShipRig {
  group: THREE.Group;
  thrusterFlames: THREE.Mesh[];
  shieldMesh: THREE.Mesh;
  shieldMaterial: THREE.ShaderMaterial;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  engineLight: THREE.PointLight;
  muzzleLight: THREE.PointLight;
  dispose: () => void;
}

export interface CockpitRig {
  group: THREE.Group;
  leftCannon: THREE.Mesh;
  rightCannon: THREE.Mesh;
  accentMat: THREE.MeshBasicMaterial;
  combinerMat: THREE.MeshBasicMaterial;
  warningMat: THREE.MeshBasicMaterial;
  muzzleLight: THREE.PointLight;
  warningLight: THREE.PointLight;
  reticleRing: THREE.Mesh;
  consoleBars: THREE.Mesh[];
  setAccentColor: (hex: number) => void;
  dispose: () => void;
}

export interface AlienAnimatedParts {
  gyroRing?: THREE.Object3D;
  outerRing?: THREE.Object3D;
  innerRing?: THREE.Object3D;
  coreOrb?: THREE.Mesh;
  chargeOrbs?: THREE.Mesh[];
  wings?: THREE.Object3D[];
  scannerEye?: THREE.Object3D;
  lockRing?: THREE.Mesh;
  hunterThrusters?: THREE.Mesh[];
  bossPlasmaMat?: THREE.ShaderMaterial;
  bossHexShield?: THREE.Mesh;
  bossHexShieldMat?: THREE.ShaderMaterial;
}

export interface AlienModelRig {
  group: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  animatedParts: AlienAnimatedParts;
  dispose: () => void;
}

export interface PowerUpModelRig {
  group: THREE.Group;
  coreGroup: THREE.Group;
  outerRing: THREE.Group;
  innerRing: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  dispose: () => void;
}

export interface MeteorModelRig {
  group: THREE.Group;
  rockMesh: THREE.Mesh;
  flameTail: THREE.Mesh;
  innerTail: THREE.Mesh;
  debrisGroup: THREE.Group;
  rockMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface HullTextureSet {
  bumpMap: THREE.CanvasTexture;
  armorMap: THREE.Texture;
  maxAnisotropy: number;
  dispose: () => void;
}

function createShieldFresnelMaterial(colorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uOpacity: { value: 0.72 },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        float ndotv = abs(dot(normalize(vNormalWorld), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndotv, 2.2);
        float scan = 0.5 + 0.5 * sin(vLocalPos.y * 8.0 - uTime * 5.0 + vLocalPos.z * 3.0);
        float alpha = clamp((fresnel * 0.78 + scan * 0.16 * fresnel + 0.08) * uOpacity, 0.0, 0.9);
        vec3 col = uColor * (1.25 + scan * 0.35);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export function createHullBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#828282';
    ctx.fillRect(0, 0, size, size);

    // Subtle anisotropic brushed titanium grain (clean, non-noisy)
    for (let y = 0; y < size; y += 2) {
      const shade = 124 + Math.floor(Math.sin(y * 0.24) * 9 + Math.cos(y * 0.71) * 4);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }

    // Precision aerospace composite armor panel seams
    ctx.strokeStyle = '#1f1f1f';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, size - 24, size - 24);
    ctx.beginPath();
    ctx.moveTo(256, 12);
    ctx.lineTo(256, 500);
    ctx.moveTo(12, 256);
    ctx.lineTo(500, 256);
    ctx.moveTo(12, 128);
    ctx.lineTo(500, 128);
    ctx.moveTo(12, 384);
    ctx.lineTo(500, 384);
    ctx.moveTo(128, 128);
    ctx.lineTo(128, 384);
    ctx.moveTo(384, 128);
    ctx.lineTo(384, 384);
    ctx.stroke();

    // Beveled highlight edges beside seams for sharper specular break-up
    ctx.strokeStyle = '#a8a8a8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, size - 32, size - 32);

    // Recessed access hatch vents
    ctx.fillStyle = '#525252';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(156, 162 + i * 16, 72, 6);
      ctx.fillRect(284, 310 + i * 16, 72, 6);
    }

    // Precision flush rivets along panel boundaries
    ctx.fillStyle = '#dcdcdc';
    const rivetCoords = [26, 114, 142, 242, 270, 370, 398, 486];
    for (const rx of rivetCoords) {
      for (const ry of [26, 142, 270, 398, 486]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

export function createHullTextureSet(maxAnisotropy: number): HullTextureSet {
  const bumpMap = createHullBumpTexture(maxAnisotropy);
  const loader = new THREE.TextureLoader();
  const armorMap = loader.load(NANO_BANANA_ASSETS.hullArmorTexture);
  armorMap.colorSpace = THREE.SRGBColorSpace;
  armorMap.wrapS = THREE.RepeatWrapping;
  armorMap.wrapT = THREE.RepeatWrapping;
  armorMap.repeat.set(1.5, 1.5);
  armorMap.anisotropy = Math.max(1, maxAnisotropy);

  return {
    bumpMap,
    armorMap,
    maxAnisotropy: Math.max(1, maxAnisotropy),
    dispose() {
      bumpMap.dispose();
      armorMap.dispose();
    },
  };
}

/**
 * Modular 10-Chassis Composite 3D Starfighter Factory supporting all 100 unique spaceships
 * plus live per-ship Hangar Studio liveries, custom paint, emblems, decals, and callsigns.
 */
export function createPlayerShipModel(
  shipId: ShipId,
  hullTextures: HullTextureSet,
  customization?: ShipCustomization | null,
): PlayerShipRig {
  const spec = getShipSpec(shipId);
  const { bumpMap: hullBump, armorMap, maxAnisotropy } = hullTextures;
  const group = new THREE.Group();
  const thrusterFlames: THREE.Mesh[] = [];
  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [];
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const { palette: p } = resolveShipPalette(spec, customization);
  const variant = spec.index % 3;

  const hullMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(p.primary).multiplyScalar(0.76),
      map: armorMap,
      metalness: 0.64,
      roughness: 0.48,
      clearcoat: 0.16,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.48,
      bumpMap: hullBump,
      bumpScale: 0.056,
    }),
  );

  const darkArmorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(p.armor).multiplyScalar(0.84),
      map: armorMap,
      metalness: 0.6,
      roughness: 0.56,
      clearcoat: 0.1,
      clearcoatRoughness: 0.46,
      envMapIntensity: 0.44,
      bumpMap: hullBump,
      bumpScale: 0.044,
    }),
  );

  const titaniumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6d7d92,
      metalness: 0.82,
      roughness: 0.42,
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.54,
    }),
  );

  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b101b,
      metalness: 0.34,
      roughness: 0.78,
      envMapIntensity: 0.36,
    }),
  );

  const canopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: p.canopy,
      metalness: 0.12,
      roughness: 0.1,
      clearcoat: 0.82,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.68,
      transparent: true,
      opacity: 0.82,
      emissive: p.glow,
      emissiveIntensity: 0.06,
    }),
  );

  const hudGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: p.glow,
    }),
  );

  const navPortMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9362e,
      emissive: 0xc82323,
      emissiveIntensity: 0.92,
      roughness: 0.24,
    }),
  );

  const navStarboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22b859,
      emissive: 0x169444,
      emissiveIntensity: 0.92,
      roughness: 0.24,
    }),
  );

  const glowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: p.glow,
      emissive: p.glow,
      emissiveIntensity: 0.78,
      roughness: 0.28,
    }),
  );

  const accentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(p.accent).multiplyScalar(0.84),
      emissive: p.accent,
      emissiveIntensity: 0.24,
      roughness: 0.44,
      metalness: 0.54,
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.5,
    }),
  );

  hitFlashMaterials.push(hullMat, darkArmorMat);

  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: p.glow,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const innerFlameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xeaf6ff,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  // Realistic framed glass aerospace cockpit with recessed pilot seat & glowing HUD console
  const addAerospaceCockpit = (y: number, z: number, scaleX = 1.0, scaleZ = 1.0) => {
    const cockpitGroup = new THREE.Group();
    cockpitGroup.position.set(0, y, z);

    // Dark recessed cockpit tub & pilot seat silhouette
    const tub = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56 * scaleX, 0.18, 1.38 * scaleZ)),
      carbonMat,
    );
    tub.position.set(0, -0.06, 0);
    cockpitGroup.add(tub);

    const pilotSeat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24 * scaleX, 0.22, 0.28)),
      darkArmorMat,
    );
    pilotSeat.position.set(0, 0.04, 0.16 * scaleZ);
    cockpitGroup.add(pilotSeat);

    const pilotHelmet = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 10, 8)),
      titaniumMat,
    );
    pilotHelmet.position.set(0, 0.15, 0.08 * scaleZ);
    cockpitGroup.add(pilotHelmet);

    // Glowing holographic dash panel inside the canopy
    const hudScreen = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32 * scaleX, 0.09, 0.04)),
      hudGlowMat,
    );
    hudScreen.position.set(0, 0.1, -0.34 * scaleZ);
    hudScreen.rotation.x = -0.35;
    cockpitGroup.add(hudScreen);

    // Sculpted transparent clearcoat glass canopy
    const glass = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.42, 18, 12).scale(0.88 * scaleX, 0.62, 2.05 * scaleZ)),
      canopyMat,
    );
    glass.position.set(0, 0.02, 0);
    cockpitGroup.add(glass);

    // Titanium canopy framing bow & windscreen arch
    const frameArch1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.35 * scaleX, 0.026, 6, 16, Math.PI)),
      titaniumMat,
    );
    frameArch1.position.set(0, -0.02, -0.22 * scaleZ);
    cockpitGroup.add(frameArch1);

    const frameArch2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.33 * scaleX, 0.024, 6, 16, Math.PI)),
      titaniumMat,
    );
    frameArch2.position.set(0, -0.02, 0.26 * scaleZ);
    cockpitGroup.add(frameArch2);

    const spineStrut = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.04, 1.32 * scaleZ)),
      titaniumMat,
    );
    spineStrut.position.set(0, 0.25, 0.02);
    cockpitGroup.add(spineStrut);

    group.add(cockpitGroup);
  };

  // Realistic vectored multi-stage titanium jet/ion exhaust nozzle + afterburner Mach plume
  const addThruster = (x: number, y: number, z: number, radius = 0.24, length = 1.6) => {
    const outerShroud = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 1.15, radius * 1.24, 0.72, 14).rotateX(Math.PI / 2)),
      darkArmorMat,
    );
    outerShroud.position.set(x, y, z - 0.12);
    group.add(outerShroud);

    // Tapered titanium vectoring petals bell
    const nozzleBell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 1.06, radius * 0.88, 0.42, 14).rotateX(Math.PI / 2)),
      titaniumMat,
    );
    nozzleBell.position.set(x, y, z + 0.34);
    group.add(nozzleBell);

    // Dark recessed carbon exhaust throat
    const throat = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.74, radius * 0.74, 0.18, 12).rotateX(Math.PI / 2)),
      carbonMat,
    );
    throat.position.set(x, y, z + 0.48);
    group.add(throat);

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius * 0.86, 0.038, 6, 16)), glowMat);
    ring.position.set(x, y, z + 0.54);
    group.add(ring);

    const outerFlame = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(radius * 0.94, length, 10).rotateX(Math.PI / 2)),
      flameMat,
    );
    outerFlame.position.set(x, y, z + 0.54 + length * 0.48);
    group.add(outerFlame);
    thrusterFlames.push(outerFlame);

    const coreFlame = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(radius * 0.46, length * 0.65, 8).rotateX(Math.PI / 2)),
      innerFlameMat,
    );
    coreFlame.position.set(x, y, z + 0.54 + length * 0.34);
    group.add(coreFlame);
    thrusterFlames.push(coreFlame);
  };

  // Universal aerospace intake cowls, heat-sink louvers, chin emitter & port/starboard nav strobes
  const addAerospaceDetails = (intakeX: number, wingtipX: number, wingtipZ: number, tailZ: number) => {
    // Flanking turbine air-intakes with dark recessed louvers
    [-intakeX, intakeX].forEach((ix) => {
      const cowl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.24, 1.05)), titaniumMat);
      cowl.position.set(ix, -0.02, -0.15);
      group.add(cowl);

      const intakeHole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.17, 0.12)), carbonMat);
      intakeHole.position.set(ix, -0.02, -0.66);
      group.add(intakeHole);

      // Heat-sink radiator fins along dorsal stern shoulder
      for (let k = 0; k < 3; k++) {
        const louver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.14)), carbonMat);
        louver.position.set(ix * 0.82, 0.26, 0.52 + k * 0.24);
        group.add(louver);
      }
    });

    // Aviation wingtip navigation strobe pods (Port = Red, Starboard = Green)
    const portLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), navPortMat);
    portLight.position.set(-wingtipX, 0.02, wingtipZ);
    group.add(portLight);

    const starboardLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), navStarboardMat);
    starboardLight.position.set(wingtipX, 0.02, wingtipZ);
    group.add(starboardLight);

    // Under-chin Hyper-Ion Laser Emitter Lens & Nose Sensor Pitot Probe
    const chinLens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 10).rotateX(Math.PI / 2)),
      titaniumMat,
    );
    chinLens.position.set(0, -0.16, -2.05);
    group.add(chinLens);

    const chinCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), glowMat);
    chinCore.position.set(0, -0.16, -2.24);
    group.add(chinCore);

    const pitot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.015, 0.032, 0.65, 6).rotateX(Math.PI / 2)),
      titaniumMat,
    );
    pitot.position.set(0, 0.02, tailZ);
    group.add(pitot);
  };

  switch (spec.chassis) {
    case 'phantom':
    case 'wraith': {
      const bodyShape = new THREE.Shape();
      bodyShape.moveTo(0, 2.65);
      bodyShape.lineTo(0.54, 0.45);
      bodyShape.lineTo(0.68, -1.45);
      bodyShape.lineTo(0, -1.9);
      bodyShape.lineTo(-0.68, -1.45);
      bodyShape.lineTo(-0.54, 0.45);
      bodyShape.closePath();

      const bodyGeo = trackGeo(
        new THREE.ExtrudeGeometry(bodyShape, {
          depth: 0.3,
          bevelEnabled: true,
          bevelThickness: 0.09,
          bevelSize: 0.08,
          bevelSegments: 2,
        }),
      );
      bodyGeo.rotateX(-Math.PI / 2);
      bodyGeo.translate(0, -0.14, 0);
      group.add(new THREE.Mesh(bodyGeo, hullMat));

      const wingShape = new THREE.Shape();
      wingShape.moveTo(-2.8, 1.0);
      wingShape.lineTo(-2.15, -1.25);
      wingShape.lineTo(-0.52, -0.75);
      wingShape.lineTo(0.52, -0.75);
      wingShape.lineTo(2.15, -1.25);
      wingShape.lineTo(2.8, 1.0);
      wingShape.lineTo(2.2, 1.1);
      wingShape.lineTo(1.25, -0.25);
      wingShape.lineTo(-1.25, -0.25);
      wingShape.lineTo(-2.2, 1.1);
      wingShape.closePath();

      const wingGeo = trackGeo(
        new THREE.ExtrudeGeometry(wingShape, {
          depth: 0.1,
          bevelEnabled: true,
          bevelThickness: 0.035,
          bevelSize: 0.04,
          bevelSegments: 2,
        }),
      );
      wingGeo.rotateX(-Math.PI / 2);
      wingGeo.translate(0, -0.06, 0);
      group.add(new THREE.Mesh(wingGeo, darkArmorMat));

      addAerospaceCockpit(0.32, -0.25, 0.94, 1.04);

      [-2.45, 2.45].forEach((x) => {
        const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.1, 2.15)), glowMat);
        strip.position.set(x, 0.05, -0.1);
        strip.rotation.y = x > 0 ? 0.22 : -0.22;
        group.add(strip);

        const fang = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.12, 0.85, 6).rotateX(-Math.PI / 2)),
          accentMat,
        );
        fang.position.set(x * 0.95, 0.04, -1.28);
        group.add(fang);
      });

      if (spec.chassis === 'wraith') {
        const phaseRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.18, 0.055, 8, 24)), glowMat);
        phaseRing.position.set(0, 0.1, 0.6);
        group.add(phaseRing);
      }

      addAerospaceDetails(0.76, 2.78, -0.85, -2.85);
      addThruster(-0.46, 0, 1.58, 0.22, 1.8);
      addThruster(0.46, 0, 1.58, 0.22, 1.8);
      break;
    }

    case 'vanguard':
    case 'sentinel':
    case 'titan': {
      const spread = spec.chassis === 'titan' ? 1.75 : 1.45;
      const centerPod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.54, 3.0)), darkArmorMat);
      centerPod.position.set(0, 0.04, 0.15);
      group.add(centerPod);

      [-spread, spread].forEach((x) => {
        const pontoon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.46, 3.7)), hullMat);
        pontoon.position.set(x, 0, -0.15);
        group.add(pontoon);

        const prow = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.44, 1.25, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2)),
          accentMat,
        );
        prow.position.set(x, 0, -2.55);
        group.add(prow);

        const winglet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.12, 1.7)), darkArmorMat);
        winglet.position.set(x * 1.48, -0.05, 0.45);
        winglet.rotation.z = x > 0 ? -0.22 : 0.22;
        group.add(winglet);

        const railStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 2.5)), glowMat);
        railStrip.position.set(x, 0.27, -0.35);
        group.add(railStrip);
      });

      addAerospaceCockpit(0.42, -0.2, 1.18, 0.88);

      const mainBarrel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.19, 2.25, 10).rotateX(Math.PI / 2)),
        titaniumMat,
      );
      mainBarrel.position.set(0, 0.12, -1.7);
      group.add(mainBarrel);

      const muzzle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.17, 0.045, 6, 14)), glowMat);
      muzzle.position.set(0, 0.12, -2.84);
      group.add(muzzle);

      if (spec.chassis === 'titan' || spec.chassis === 'sentinel') {
        const dorsalShield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.12, 0.55)), accentMat);
        dorsalShield.position.set(0, 0.34, 0.85);
        group.add(dorsalShield);
      }

      addAerospaceDetails(0.86, spread * 1.76, 0.45, -3.05);
      addThruster(-spread, 0, 1.68, 0.28, 1.65);
      addThruster(0, 0.05, 1.68, 0.26, 1.85);
      addThruster(spread, 0, 1.68, 0.28, 1.65);
      break;
    }

    case 'valkyrie':
    case 'omega': {
      const bodyShape = new THREE.Shape();
      bodyShape.moveTo(0, 2.8);
      bodyShape.lineTo(0.6, 0.7);
      bodyShape.lineTo(0.78, -1.4);
      bodyShape.lineTo(0.36, -1.85);
      bodyShape.lineTo(-0.36, -1.85);
      bodyShape.lineTo(-0.78, -1.4);
      bodyShape.lineTo(-0.6, 0.7);
      bodyShape.closePath();

      const bodyGeo = trackGeo(
        new THREE.ExtrudeGeometry(bodyShape, {
          depth: 0.36,
          bevelEnabled: true,
          bevelThickness: 0.1,
          bevelSize: 0.09,
          bevelSegments: 3,
        }),
      );
      bodyGeo.rotateX(-Math.PI / 2);
      bodyGeo.translate(0, -0.18, 0);
      group.add(new THREE.Mesh(bodyGeo, hullMat));

      const wingGeo = trackGeo(new THREE.BoxGeometry(2.55, 0.11, 0.96));
      const railGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 2.25, 8).rotateX(Math.PI / 2));
      const tipGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
      [
        { x: -1.58, y: 0.38, rz: 0.28 },
        { x: 1.58, y: 0.38, rz: -0.28 },
        { x: -1.58, y: -0.34, rz: -0.28 },
        { x: 1.58, y: -0.34, rz: 0.28 },
      ].forEach((w) => {
        const wing = new THREE.Mesh(wingGeo, darkArmorMat);
        wing.position.set(w.x, w.y, 0.32);
        wing.rotation.z = w.rz;
        group.add(wing);

        const rail = new THREE.Mesh(railGeo, titaniumMat);
        rail.position.set(w.x * 1.52, w.y * 1.65, -0.4);
        group.add(rail);

        const tip = new THREE.Mesh(tipGeo, glowMat);
        tip.position.set(w.x * 1.52, w.y * 1.65, -1.52);
        group.add(tip);
      });

      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.92, 0.05, 8, 24)), accentMat);
      halo.position.set(0, 0.06, 1.25);
      group.add(halo);

      if (spec.chassis === 'omega') {
        const outerHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.48, 0.045, 8, 28)), glowMat);
        outerHalo.position.set(0, 0.06, 0.85);
        group.add(outerHalo);

        const lanceNose = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.22, 1.35, 6).rotateX(-Math.PI / 2)),
          glowMat,
        );
        lanceNose.position.set(0, 0.06, -3.2);
        group.add(lanceNose);
      }

      addAerospaceCockpit(0.36, -0.25, 0.96, 1.05);
      addAerospaceDetails(0.82, 2.72, 0.32, -3.1);

      addThruster(-0.54, 0.12, 1.62, 0.22, 1.95);
      addThruster(0.54, 0.12, 1.62, 0.22, 1.95);
      addThruster(0, -0.18, 1.68, 0.25, 2.2);
      break;
    }

    case 'lancer':
    case 'corsair': {
      const isCorsair = spec.chassis === 'corsair';
      const spine = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.58, 4.4, 8).rotateX(Math.PI / 2)),
        hullMat,
      );
      spine.position.set(0, 0.02, -0.45);
      group.add(spine);

      const wingSpan = isCorsair ? 3.2 : 2.35;
      const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wingSpan * 2, 0.12, 1.15)), darkArmorMat);
      wing.position.set(0, -0.04, 0.45);
      group.add(wing);

      [-wingSpan * 0.88, wingSpan * 0.88].forEach((x) => {
        const pod = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 2.4, 10).rotateX(Math.PI / 2)),
          titaniumMat,
        );
        pod.position.set(x, 0.02, -0.15);
        group.add(pod);

        const glowTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.15, 0.65, 6).rotateX(-Math.PI / 2)), glowMat);
        glowTip.position.set(x, 0.02, -1.6);
        group.add(glowTip);
      });

      addAerospaceCockpit(0.34, -0.1, 0.92, 1.0);

      const noseSpike = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.2, 1.2, 8).rotateX(-Math.PI / 2)),
        accentMat,
      );
      noseSpike.position.set(0, 0.04, -3.1);
      group.add(noseSpike);

      addAerospaceDetails(0.72, wingSpan * 0.98, 0.45, -3.45);
      addThruster(-0.55, -0.02, 1.62, 0.23, 1.7);
      addThruster(0.55, -0.02, 1.62, 0.23, 1.7);
      if (isCorsair) addThruster(0, 0.12, 1.65, 0.22, 1.9);
      break;
    }

    default: {
      // Sculpted stealth aerospace interceptor fuselage with 3-segment bevels & strakes
      const bodyShape = new THREE.Shape();
      bodyShape.moveTo(0, 2.55);
      bodyShape.lineTo(0.44, 1.25);
      bodyShape.lineTo(0.74, 0.25);
      bodyShape.lineTo(0.92, -1.25);
      bodyShape.lineTo(0.46, -1.78);
      bodyShape.lineTo(-0.46, -1.78);
      bodyShape.lineTo(-0.92, -1.25);
      bodyShape.lineTo(-0.74, 0.25);
      bodyShape.lineTo(-0.44, 1.25);
      bodyShape.closePath();

      const bodyGeo = trackGeo(
        new THREE.ExtrudeGeometry(bodyShape, {
          depth: 0.36,
          bevelEnabled: true,
          bevelThickness: 0.12,
          bevelSize: 0.1,
          bevelSegments: 3,
        }),
      );
      bodyGeo.rotateX(-Math.PI / 2);
      bodyGeo.translate(0, -0.16, 0);
      const fuselage = new THREE.Mesh(bodyGeo, hullMat);
      fuselage.castShadow = true;
      group.add(fuselage);

      // Swept compound delta-airfoil wings with forward strakes
      const wingShape = new THREE.Shape();
      wingShape.moveTo(-2.78, -1.25);
      wingShape.lineTo(-1.35, 0.15);
      wingShape.lineTo(-0.62, 0.72);
      wingShape.lineTo(0.62, 0.72);
      wingShape.lineTo(1.35, 0.15);
      wingShape.lineTo(2.78, -1.25);
      wingShape.lineTo(2.42, -1.72);
      wingShape.lineTo(0.78, -1.08);
      wingShape.lineTo(-0.78, -1.08);
      wingShape.lineTo(-2.42, -1.72);
      wingShape.closePath();

      const wingGeo = trackGeo(
        new THREE.ExtrudeGeometry(wingShape, {
          depth: 0.11,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.05,
          bevelSegments: 3,
        }),
      );
      wingGeo.rotateX(-Math.PI / 2);
      wingGeo.translate(0, -0.1, 0);
      group.add(new THREE.Mesh(wingGeo, darkArmorMat));

      // Forward stealth canards flanking the cockpit nose
      [-0.78, 0.78].forEach((cx) => {
        const canard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.06, 0.36)), titaniumMat);
        canard.position.set(cx, 0.02, -0.92);
        canard.rotation.y = cx > 0 ? -0.45 : 0.45;
        group.add(canard);
      });

      addAerospaceCockpit(0.36, -0.16, 0.96, 1.0);

      // Twin canted stealth vertical tail stabilizers (F-22 / starfighter profile)
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.lineTo(0.95, 0);
      finShape.lineTo(0.62, 0.76);
      finShape.lineTo(0.18, 0.76);
      finShape.closePath();
      const finGeo = trackGeo(
        new THREE.ExtrudeGeometry(finShape, {
          depth: 0.055,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2,
        }),
      );
      finGeo.rotateY(Math.PI / 2);
      [-0.68, 0.68].forEach((fx) => {
        const fin = new THREE.Mesh(finGeo, darkArmorMat);
        fin.position.set(fx, 0.18, 1.48);
        fin.rotation.z = fx > 0 ? -0.34 : 0.34;
        group.add(fin);
      });

      // Detailed wing-mounted multi-stage railgun cannons with cooling jackets & muzzle brakes
      const cannonGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.105, 1.95, 10).rotateX(Math.PI / 2));
      const shroudGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.85));
      const muzzleGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.092, 0.3, 10).rotateX(Math.PI / 2));

      [-1.42, 1.42].forEach((xPos) => {
        const shroud = new THREE.Mesh(shroudGeo, darkArmorMat);
        shroud.position.set(xPos, 0.05, 0.05);
        group.add(shroud);

        const barrel = new THREE.Mesh(cannonGeo, titaniumMat);
        barrel.position.set(xPos, 0.04, -0.58);
        group.add(barrel);

        const muzzle = new THREE.Mesh(muzzleGeo, glowMat);
        muzzle.position.set(xPos, 0.04, -1.62);
        group.add(muzzle);

        // Sleek wing armor chevron accent
        const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.05, 0.72)), accentMat);
        trim.position.set(xPos * 1.36, 0.03, 0.76);
        trim.rotation.y = xPos > 0 ? -0.46 : 0.46;
        group.add(trim);
      });

      // Sleek metallic radome nose cone
      const noseTip = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.24, 0.88, 10).rotateX(-Math.PI / 2)),
        titaniumMat,
      );
      noseTip.position.set(0, 0.03, -2.76);
      group.add(noseTip);

      addAerospaceDetails(0.88, 2.78, 1.34, -3.28);
      addThruster(-0.5, -0.02, 1.54, 0.24, 1.72);
      addThruster(0.5, -0.02, 1.54, 0.24, 1.72);
      break;
    }
  }

  // Distinct per-ship structural accent fins so adjacent ships inside a tier look visibly unique
  if (variant === 1) {
    [-0.95, 0.95].forEach((x) => {
      const stabilizer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.52, 0.9)), accentMat);
      stabilizer.position.set(x, 0.34, 1.02);
      stabilizer.rotation.z = x > 0 ? -0.32 : 0.32;
      group.add(stabilizer);
    });
  } else if (variant === 2) {
    const spineStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.1, 1.85)), glowMat);
    spineStrip.position.set(0, 0.36, 0.72);
    group.add(spineStrip);
  }

  // Custom 3D Dorsal Emblem, Livery Decal, & Stenciled Callsign Projection
  if (customization && hasActiveDecalArtwork(customization)) {
    const decalCanvas = renderShipDecalCanvas(customization);
    const decalTex = new THREE.CanvasTexture(decalCanvas);
    decalTex.colorSpace = THREE.SRGBColorSpace;
    decalTex.anisotropy = maxAnisotropy;
    decalTex.needsUpdate = true;
    ownedTextures.push(decalTex);

    const decalMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: decalTex,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.28,
        metalness: 0.26,
        emissive: 0xffffff,
        emissiveMap: decalTex,
        emissiveIntensity: 0.14,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        depthWrite: false,
      }),
    );

    const createProjectedDecalPlate = (
      width: number,
      depth: number,
      cx: number,
      cz: number,
      yPos: number,
    ) => {
      const geo = trackGeo(new THREE.PlaneGeometry(width, depth));
      geo.rotateX(-Math.PI / 2);
      const posAttr = geo.attributes.position;
      const uvAttr = geo.attributes.uv;
      for (let i = 0; i < posAttr.count; i++) {
        const wx = posAttr.getX(i) + cx;
        const wz = posAttr.getZ(i) + cz;
        const u = THREE.MathUtils.clamp((wx + 2.75) / 5.5, 0, 1);
        const v = THREE.MathUtils.clamp(1 - (wz + 2.4) / 4.8, 0, 1);
        uvAttr.setXY(i, u, v);
      }
      uvAttr.needsUpdate = true;
      const plate = new THREE.Mesh(geo, decalMat);
      plate.position.set(cx, yPos, cz);
      plate.renderOrder = 2;
      group.add(plate);
    };

    // Tightly contoured plates across nose, dorsal spine behind canopy, and port/starboard wings
    createProjectedDecalPlate(0.92, 1.48, 0, -1.35, 0.355);
    createProjectedDecalPlate(1.34, 1.72, 0, 0.72, 0.355);
    createProjectedDecalPlate(1.88, 1.72, -1.62, 0.62, 0.105);
    createProjectedDecalPlate(1.88, 1.72, 1.62, 0.62, 0.105);
  }

  // Next-Gen GLSL Fresnel Energy Shield Dome
  const shieldMaterial = trackMat(createShieldFresnelMaterial(p.glow));
  const shieldMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.85, 24, 18)),
    shieldMaterial,
  );
  shieldMesh.visible = false;
  shieldMesh.renderOrder = 4;
  group.add(shieldMesh);

  const engineLight = new THREE.PointLight(p.glow, 2.2, 7.5, 2.0);
  engineLight.position.set(0, 0.32, 2.25);
  group.add(engineLight);

  const muzzleLight = new THREE.PointLight(p.glow, 0, 8.5, 2.0);
  muzzleLight.position.set(0, 0.3, -2.35);
  group.add(muzzleLight);

  return {
    group,
    thrusterFlames,
    shieldMesh,
    shieldMaterial,
    hitFlashMaterials,
    engineLight,
    muzzleLight,
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
      for (const t of ownedTextures) t.dispose();
    },
  };
}

/**
 * Diegetic 3D Holographic ALIEN CORE Predicted Intercept Marker on the defense plane.
 */
export function createAiInterceptMarker(): {
  group: THREE.Group;
  ring: THREE.Mesh;
  outerRing: THREE.Mesh;
  beam: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const ringGeo = new THREE.RingGeometry(1.05, 1.42, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const outerRingGeo = new THREE.RingGeometry(1.75, 1.92, 28);
  outerRingGeo.rotateX(-Math.PI / 2);

  const material = new THREE.MeshBasicMaterial({
    color: 0xff7b29,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const ring = new THREE.Mesh(ringGeo, material);
  group.add(ring);

  const outerRing = new THREE.Mesh(outerRingGeo, material);
  outerRing.position.y = 0.02;
  group.add(outerRing);

  const beamGeo = new THREE.BoxGeometry(0.14, 0.04, 11);
  const beam = new THREE.Mesh(beamGeo, material);
  beam.position.set(0, 0.03, -6.2);
  group.add(beam);

  group.visible = false;

  return {
    group,
    ring,
    outerRing,
    beam,
    material,
    dispose() {
      ringGeo.dispose();
      outerRingGeo.dispose();
      beamGeo.dispose();
      material.dispose();
    },
  };
}

interface CachedAlienSharedAssets {
  hunter: {
    bodyGeo: THREE.BufferGeometry;
    fangGeo: THREE.BufferGeometry;
    conduitGeo: THREE.BufferGeometry;
    tipGeo: THREE.BufferGeometry;
    finGeo: THREE.BufferGeometry;
    thrusterGeo: THREE.BufferGeometry;
    eyeHousingGeo: THREE.BufferGeometry;
    opticCoreGeo: THREE.BufferGeometry;
    lockRingGeo: THREE.BufferGeometry;
    neonCyanMat: THREE.MeshStandardMaterial;
    predatorOrangeMat: THREE.MeshStandardMaterial;
    thrusterMat: THREE.MeshBasicMaterial;
  };
  dodger: {
    dartGeo: THREE.BufferGeometry;
    wingGeo: THREE.BufferGeometry;
    tipGeo: THREE.BufferGeometry;
    gyroRingGeo: THREE.BufferGeometry;
    coreGeo: THREE.BufferGeometry;
    neonVioletMat: THREE.MeshStandardMaterial;
    cyanCoreMat: THREE.MeshStandardMaterial;
  };
  commander: {
    hullGeo: THREE.BufferGeometry;
    crownGeo: THREE.BufferGeometry;
    coreGeo: THREE.BufferGeometry;
    bossCoreGeo: THREE.BufferGeometry;
    bossShieldGeo: THREE.BufferGeometry;
    outerRingGeo: THREE.BufferGeometry;
    innerRingGeo: THREE.BufferGeometry;
    pylonGeo: THREE.BufferGeometry;
    wingFinGeo: THREE.BufferGeometry;
    cannonGeo: THREE.BufferGeometry;
    chargeOrbGeo: THREE.BufferGeometry;
    ventGeo: THREE.BufferGeometry;
    goldTrimMat: THREE.MeshStandardMaterial;
    chargeMat: THREE.MeshStandardMaterial;
  };
}

let cachedAlienAssets: CachedAlienSharedAssets | null = null;

function getSharedAlienAssets(): CachedAlienSharedAssets {
  if (cachedAlienAssets) return cachedAlienAssets;

  const shape = new THREE.Shape();
  shape.moveTo(0, 1.05);
  shape.lineTo(0.85, 0.65);
  shape.lineTo(1.52, -0.45);
  shape.lineTo(1.18, -1.25);
  shape.lineTo(0.55, -0.68);
  shape.lineTo(0, -1.12);
  shape.lineTo(-0.55, -0.68);
  shape.lineTo(-1.18, -1.25);
  shape.lineTo(-1.52, -0.45);
  shape.lineTo(-0.85, 0.65);
  shape.closePath();

  const hunterBodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  hunterBodyGeo.rotateX(Math.PI / 2);
  hunterBodyGeo.translate(0, 0.18, 0);

  cachedAlienAssets = {
    hunter: {
      bodyGeo: hunterBodyGeo,
      fangGeo: new THREE.ConeGeometry(0.24, 1.65, 6).rotateX(Math.PI / 2),
      conduitGeo: new THREE.BoxGeometry(0.09, 0.1, 1.38),
      tipGeo: new THREE.OctahedronGeometry(0.14, 0),
      finGeo: new THREE.BoxGeometry(0.12, 0.55, 0.92),
      thrusterGeo: new THREE.ConeGeometry(0.18, 0.88, 8).rotateX(-Math.PI / 2),
      eyeHousingGeo: new THREE.CylinderGeometry(0.38, 0.44, 0.28, 8),
      opticCoreGeo: new THREE.SphereGeometry(0.28, 12, 10).scale(1.25, 0.65, 0.95),
      lockRingGeo: new THREE.TorusGeometry(0.68, 0.045, 6, 18),
      neonCyanMat: new THREE.MeshStandardMaterial({
        color: 0x1a7f94,
        emissive: 0x0b586b,
        emissiveIntensity: 0.38,
        roughness: 0.38,
      }),
      predatorOrangeMat: new THREE.MeshStandardMaterial({
        color: 0xb8511a,
        emissive: 0x8f2e00,
        emissiveIntensity: 0.44,
        roughness: 0.36,
      }),
      thrusterMat: new THREE.MeshBasicMaterial({
        color: 0x268ea8,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    },
    dodger: {
      dartGeo: new THREE.OctahedronGeometry(0.82, 0).scale(0.86, 0.48, 1.62),
      wingGeo: new THREE.BoxGeometry(1.05, 0.1, 0.78),
      tipGeo: new THREE.BoxGeometry(0.13, 0.13, 0.96),
      gyroRingGeo: new THREE.TorusGeometry(0.95, 0.055, 8, 22),
      coreGeo: new THREE.SphereGeometry(0.26, 12, 10),
      neonVioletMat: new THREE.MeshStandardMaterial({
        color: 0x8f3ca1,
        emissive: 0x621473,
        emissiveIntensity: 0.38,
        roughness: 0.38,
      }),
      cyanCoreMat: new THREE.MeshStandardMaterial({
        color: 0x228496,
        emissive: 0x0a5d6e,
        emissiveIntensity: 0.42,
        roughness: 0.36,
      }),
    },
    commander: {
      hullGeo: new THREE.CylinderGeometry(1.18, 1.42, 0.86, 6),
      crownGeo: new THREE.CylinderGeometry(0.68, 1.08, 0.44, 6),
      coreGeo: new THREE.IcosahedronGeometry(0.52, 1),
      bossCoreGeo: new THREE.IcosahedronGeometry(0.62, 3),
      bossShieldGeo: new THREE.SphereGeometry(2.68, 30, 22),
      outerRingGeo: new THREE.TorusGeometry(1.76, 0.075, 8, 28),
      innerRingGeo: new THREE.TorusGeometry(1.32, 0.06, 8, 22),
      pylonGeo: new THREE.BoxGeometry(1.42, 0.44, 1.2),
      wingFinGeo: new THREE.BoxGeometry(0.82, 0.72, 0.22),
      cannonGeo: new THREE.CylinderGeometry(0.17, 0.24, 1.55, 10).rotateX(Math.PI / 2),
      chargeOrbGeo: new THREE.SphereGeometry(0.26, 12, 10),
      ventGeo: new THREE.CylinderGeometry(0.24, 0.32, 0.64, 8).rotateX(Math.PI / 2),
      goldTrimMat: new THREE.MeshStandardMaterial({
        color: 0xb57f33,
        metalness: 0.78,
        roughness: 0.38,
        emissive: 0x8a4b04,
        emissiveIntensity: 0.2,
      }),
      chargeMat: new THREE.MeshStandardMaterial({
        color: 0x1b7c91,
        emissive: 0x0c5f73,
        emissiveIntensity: 0.48,
        roughness: 0.32,
      }),
    },
  };

  return cachedAlienAssets;
}

/**
 * Creates high-craft neon sci-fi 3D alien ships for HUNTER, DODGER, and COMMANDER/BOSS
 * sharing static geometries/materials while disposing per-instance materials cleanly.
 */
export function createAlienModel(
  enemyClass: EnemyClass,
  isBoss: boolean,
  hullTextures: HullTextureSet,
): AlienModelRig {
  const { bumpMap: hullBump, armorMap } = hullTextures;
  const shared = getSharedAlienAssets();
  const group = new THREE.Group();
  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const ownedMats: THREE.Material[] = [];

  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const dispose = () => {
    for (const m of ownedMats) m.dispose();
  };

  if (enemyClass === 'hunter') {
    const h = shared.hunter;
    const carapaceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x263f6e,
        map: armorMap,
        metalness: 0.72,
        roughness: 0.42,
        envMapIntensity: 0.42,
        bumpMap: hullBump,
        bumpScale: 0.048,
      }),
    );
    const darkPlateMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x111a2e,
        map: armorMap,
        metalness: 0.48,
        roughness: 0.72,
        envMapIntensity: 0.32,
      }),
    );
    flashMaterials.push(carapaceMat, darkPlateMat);

    group.add(new THREE.Mesh(h.bodyGeo, carapaceMat));

    const hunterThrusters: THREE.Mesh[] = [];
    [-1, 1].forEach((side) => {
      const fang = new THREE.Mesh(h.fangGeo, darkPlateMat);
      fang.position.set(side * 0.98, -0.02, 0.92);
      fang.rotation.y = side * -0.22;
      group.add(fang);

      const conduit = new THREE.Mesh(h.conduitGeo, h.neonCyanMat);
      conduit.position.set(side * 1.24, 0.12, 0.36);
      conduit.rotation.y = side * -0.18;
      group.add(conduit);

      const tip = new THREE.Mesh(h.tipGeo, h.predatorOrangeMat);
      tip.position.set(side * 0.8, -0.02, 1.72);
      group.add(tip);

      const fin = new THREE.Mesh(h.finGeo, darkPlateMat);
      fin.position.set(side * 0.52, 0.38, -0.25);
      fin.rotation.z = side * -0.35;
      fin.rotation.x = 0.2;
      group.add(fin);

      const flame = new THREE.Mesh(h.thrusterGeo, h.thrusterMat);
      flame.position.set(side * 0.52, 0.02, -1.25);
      group.add(flame);
      hunterThrusters.push(flame);
    });

    const scannerGroup = new THREE.Group();
    scannerGroup.position.set(0, 0.22, 0.58);
    scannerGroup.add(new THREE.Mesh(h.eyeHousingGeo, darkPlateMat));

    const opticCore = new THREE.Mesh(h.opticCoreGeo, h.predatorOrangeMat);
    opticCore.position.set(0, 0.02, 0.22);
    scannerGroup.add(opticCore);
    group.add(scannerGroup);

    const lockRing = new THREE.Mesh(
      h.lockRingGeo,
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xcc5314,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    lockRing.position.set(0, 0.12, 1.15);
    group.add(lockRing);

    return {
      group,
      flashMaterials,
      animatedParts: {
        scannerEye: scannerGroup,
        lockRing,
        hunterThrusters,
      },
      dispose,
    };
  }

  if (enemyClass === 'dodger') {
    const d = shared.dodger;
    const chassisMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x35205e,
        map: armorMap,
        metalness: 0.68,
        roughness: 0.46,
        envMapIntensity: 0.4,
        bumpMap: hullBump,
        bumpScale: 0.04,
      }),
    );
    const wingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x191233,
        map: armorMap,
        metalness: 0.46,
        roughness: 0.72,
        envMapIntensity: 0.32,
      }),
    );
    flashMaterials.push(chassisMat, wingMat);

    group.add(new THREE.Mesh(d.dartGeo, chassisMat));

    const leftWing = new THREE.Mesh(d.wingGeo, wingMat);
    leftWing.position.set(-0.94, 0, -0.12);
    leftWing.rotation.z = 0.24;
    group.add(leftWing);

    const rightWing = new THREE.Mesh(d.wingGeo, wingMat);
    rightWing.position.set(0.94, 0, -0.12);
    rightWing.rotation.z = -0.24;
    group.add(rightWing);

    [-1.42, 1.42].forEach((x) => {
      const tip = new THREE.Mesh(d.tipGeo, d.neonVioletMat);
      tip.position.set(x, -0.08, -0.04);
      group.add(tip);
    });

    const gyroRing = new THREE.Mesh(d.gyroRingGeo, d.neonVioletMat);
    gyroRing.rotation.x = Math.PI / 2;
    group.add(gyroRing);

    const core = new THREE.Mesh(d.coreGeo, d.cyanCoreMat);
    core.position.set(0, 0.08, 0.84);
    group.add(core);

    return {
      group,
      flashMaterials,
      animatedParts: {
        gyroRing,
        wings: [leftWing, rightWing],
      },
      dispose,
    };
  }

  // COMMANDER / ACT BOSS DREADNOUGHT
  const c = shared.commander;
  const scale = isBoss ? 2.45 : 1.25;
  const obsidianMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222b47,
      map: armorMap,
      metalness: 0.74,
      roughness: 0.42,
      envMapIntensity: 0.42,
      bumpMap: hullBump,
      bumpScale: 0.05,
    }),
  );
  const armorPlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x382459,
      map: armorMap,
      metalness: 0.5,
      roughness: 0.66,
      envMapIntensity: 0.34,
      bumpMap: hullBump,
      bumpScale: 0.04,
    }),
  );
  const coreOrbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb83c12,
      emissive: 0x992400,
      emissiveIntensity: 0.62,
      roughness: 0.3,
    }),
  );
  flashMaterials.push(obsidianMat, armorPlateMat);

  group.add(new THREE.Mesh(c.hullGeo, obsidianMat));

  const crown = new THREE.Mesh(c.crownGeo, armorPlateMat);
  crown.position.y = 0.58;
  group.add(crown);

  const bossPlasmaMat = isBoss ? trackMat(createBossPlasmaCoreMaterial()) : undefined;
  const coreOrb = new THREE.Mesh(
    isBoss ? c.bossCoreGeo : c.coreGeo,
    bossPlasmaMat ?? coreOrbMat,
  );
  coreOrb.position.set(0, 0.3, 0.82);
  group.add(coreOrb);

  // Specialized Act Boss Hexagonal Aegis Energy Barrier Dome
  let bossHexShield: THREE.Mesh | undefined;
  let bossHexShieldMat: THREE.ShaderMaterial | undefined;
  if (isBoss) {
    bossHexShieldMat = trackMat(createBossHexShieldMaterial());
    bossHexShield = new THREE.Mesh(c.bossShieldGeo, bossHexShieldMat);
    bossHexShield.scale.set(1.18, 0.72, 1.04);
    bossHexShield.position.set(0, 0.14, 0.15);
    group.add(bossHexShield);
  }

  const outerRing = new THREE.Mesh(c.outerRingGeo, c.goldTrimMat);
  outerRing.rotation.x = Math.PI / 2;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(c.innerRingGeo, c.chargeMat);
  innerRing.rotation.x = Math.PI / 3;
  group.add(innerRing);

  const chargeOrbs: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const pylon = new THREE.Mesh(c.pylonGeo, armorPlateMat);
    pylon.position.set(side * 1.82, 0, -0.08);
    pylon.rotation.z = side * -0.18;
    group.add(pylon);

    const wingFin = new THREE.Mesh(c.wingFinGeo, c.goldTrimMat);
    wingFin.position.set(side * 2.45, 0.28, -0.35);
    wingFin.rotation.z = side * -0.45;
    group.add(wingFin);

    const cannon = new THREE.Mesh(c.cannonGeo, obsidianMat);
    cannon.position.set(side * 1.62, -0.12, 0.82);
    group.add(cannon);

    const orbMat = trackMat(c.chargeMat.clone());
    const chargeOrb = new THREE.Mesh(c.chargeOrbGeo, orbMat);
    chargeOrb.position.set(side * 1.62, -0.12, 1.62);
    group.add(chargeOrb);
    chargeOrbs.push(chargeOrb);
  });

  [-0.68, 0.68].forEach((x) => {
    const vent = new THREE.Mesh(c.ventGeo, c.goldTrimMat);
    vent.position.set(x, 0, -1.3);
    group.add(vent);
  });

  group.scale.setScalar(scale);

  return {
    group,
    flashMaterials,
    animatedParts: {
      outerRing,
      innerRing,
      coreOrb,
      chargeOrbs,
      bossPlasmaMat,
      bossHexShield,
      bossHexShieldMat,
    },
    dispose,
  };
}

export function getStrategyAccentColor(strategy: AlienStrategy): number {
  switch (strategy) {
    case 'CLASSIC_MARCH':
      return 0x38bdf8;
    case 'DIRECTION_TRAP':
      return 0xff7b29;
    case 'ANTI_CAMP_PRESSURE':
      return 0xff3b30;
    case 'EVASIVE_SCATTER':
      return 0xc084fc;
    case 'PINCER_ENVELOPMENT':
      return 0xf472b6;
    case 'PREDICTIVE_SYNC':
      return 0x00f0ff;
    case 'MERCY_CALIBRATION':
      return 0x34d399;
    case 'APEX_OVERCLOCK':
      return 0xfbbf24;
  }
}

export function createPowerUpModel(type: PowerUpType): PowerUpModelRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const palette: Record<PowerUpType, { primary: number; secondary: number; hot: number }> = {
    rapid_fire: { primary: 0x00e5ff, secondary: 0x38bdf8, hot: 0xe0fbff },
    triple_spread: { primary: 0xff8a2b, secondary: 0xfbbf24, hot: 0xfff3d6 },
    shield: { primary: 0x3b82f6, secondary: 0x38bdf8, hot: 0xdbeafe },
    repair: { primary: 0x10b981, secondary: 0x34d399, hot: 0xd1fae5 },
    overdrive: { primary: 0xc084fc, secondary: 0xe879f9, hot: 0xf5d0fe },
  };
  const colors = palette[type];

  const coreMat = track(
    new THREE.MeshPhysicalMaterial({
      color: colors.primary,
      emissive: colors.primary,
      emissiveIntensity: 2.9,
      roughness: 0.1,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );

  const hotCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: colors.hot,
    }),
  );

  const titaniumFrameMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcebf9,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 0.72,
    }),
  );

  const darkTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x101c30,
      metalness: 0.78,
      roughness: 0.34,
    }),
  );

  const energyRingMat = track(
    new THREE.MeshBasicMaterial({
      color: colors.secondary,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const shellGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: colors.secondary,
      emissive: colors.primary,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );

  const beaconMat = track(
    new THREE.MeshBasicMaterial({
      color: colors.primary,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Distinct high-readability 3D holographic core silhouette per power-up type
  const coreGroup = new THREE.Group();
  if (type === 'repair') {
    // Sculpted 3D emerald nanite cross with bright white core hub
    const barA = track(new THREE.BoxGeometry(0.76, 0.24, 0.24));
    const barB = track(new THREE.BoxGeometry(0.24, 0.76, 0.24));
    const hub = track(new THREE.OctahedronGeometry(0.24, 0));
    coreGroup.add(new THREE.Mesh(barA, coreMat), new THREE.Mesh(barB, coreMat), new THREE.Mesh(hub, hotCoreMat));
  } else if (type === 'triple_spread') {
    // Tri-prism spread cluster (3 angled crystal emitter spikes)
    const prismGeo = track(new THREE.ConeGeometry(0.22, 0.72, 4));
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const spike = new THREE.Mesh(prismGeo, coreMat);
      spike.position.set(Math.cos(ang) * 0.26, 0.02, Math.sin(ang) * 0.26);
      spike.rotation.z = -Math.cos(ang) * 0.34;
      spike.rotation.x = Math.sin(ang) * 0.34;
      coreGroup.add(spike);
    }
    const centerGeo = track(new THREE.OctahedronGeometry(0.22, 0));
    coreGroup.add(new THREE.Mesh(centerGeo, hotCoreMat));
  } else if (type === 'shield') {
    // Hexagonal barrier crystal with layered inner core
    const hexGeo = track(new THREE.CylinderGeometry(0.5, 0.5, 0.22, 6));
    const hexMesh = new THREE.Mesh(hexGeo, coreMat);
    hexMesh.rotation.x = Math.PI / 2;
    const innerOrb = track(new THREE.IcosahedronGeometry(0.24, 0));
    coreGroup.add(hexMesh, new THREE.Mesh(innerOrb, hotCoreMat));
  } else if (type === 'overdrive') {
    // Faceted singularity dodecahedron with blazing star heart
    const dodGeo = track(new THREE.DodecahedronGeometry(0.46, 0));
    const heartGeo = track(new THREE.OctahedronGeometry(0.24, 0));
    coreGroup.add(new THREE.Mesh(dodGeo, coreMat), new THREE.Mesh(heartGeo, hotCoreMat));
  } else {
    // Rapid-fire twin plasma bolt crystal turbine
    const boltGeo = track(new THREE.OctahedronGeometry(0.36, 0));
    boltGeo.scale(0.65, 1.45, 0.65);
    const leftBolt = new THREE.Mesh(boltGeo, coreMat);
    leftBolt.position.x = -0.22;
    const rightBolt = new THREE.Mesh(boltGeo, coreMat);
    rightBolt.position.x = 0.22;
    const sparkGeo = track(new THREE.SphereGeometry(0.18, 8, 8));
    coreGroup.add(leftBolt, rightBolt, new THREE.Mesh(sparkGeo, hotCoreMat));
  }
  group.add(coreGroup);

  // Translucent faceted holographic containment crystal shell
  const shellGeo = track(new THREE.IcosahedronGeometry(0.76, 0));
  const shellMesh = new THREE.Mesh(shellGeo, shellGlassMat);
  group.add(shellMesh);

  // Top & Bottom Precision Magnetic Containment Caps
  const capGeo = track(new THREE.CylinderGeometry(0.26, 0.42, 0.16, 8));
  const capCollarGeo = track(new THREE.TorusGeometry(0.36, 0.032, 6, 16));
  for (const dir of [-1, 1]) {
    const cap = new THREE.Mesh(capGeo, darkTrimMat);
    cap.position.y = dir * 0.84;
    if (dir < 0) cap.rotation.x = Math.PI;
    group.add(cap);

    const collar = new THREE.Mesh(capCollarGeo, energyRingMat);
    collar.position.y = dir * 0.77;
    collar.rotation.x = Math.PI / 2;
    group.add(collar);
  }

  // Outer Titanium Gyroscopic Ring with 4 Cardinal Emitter Nodes
  const outerRing = new THREE.Group();
  const outerTorusGeo = track(new THREE.TorusGeometry(1.04, 0.055, 8, 28));
  outerRing.add(new THREE.Mesh(outerTorusGeo, titaniumFrameMat));
  const nodeGeo = track(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const node = new THREE.Mesh(nodeGeo, energyRingMat);
    node.position.set(Math.cos(a) * 1.04, Math.sin(a) * 1.04, 0);
    outerRing.add(node);
  }
  outerRing.rotation.x = 0.45;
  group.add(outerRing);

  // Inner Counter-Rotating Radiant Plasma Ring
  const innerTorusGeo = track(new THREE.TorusGeometry(0.88, 0.038, 8, 24));
  const innerRing = new THREE.Mesh(innerTorusGeo, energyRingMat);
  innerRing.rotation.y = Math.PI / 3;
  group.add(innerRing);

  // Vertical Holographic Beacon Pillar for dramatic visual presence in combat
  const beaconGeo = track(new THREE.CylinderGeometry(0.14, 0.62, 2.5, 12, 1, true));
  const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
  beaconMesh.position.y = 0.15;
  group.add(beaconMesh);

  return {
    group,
    coreGroup,
    outerRing,
    innerRing,
    beaconMesh,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

interface MeteorTextureBundle {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
}

let cachedMeteorTextures: MeteorTextureBundle | null = null;
function getMeteorTextureBundle(): MeteorTextureBundle {
  if (cachedMeteorTextures) return cachedMeteorTextures;

  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const ectx = emCanvas.getContext('2d');

  if (actx && bctx && ectx) {
    // Base carbonaceous basalt & dark silicate regolith
    actx.fillStyle = '#3b3538';
    actx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, size, size);

    // Stratified mineral patches (iron-oxide ochre, slate basalt, nickel-iron glint)
    for (let i = 0; i < 140; i++) {
      const cx = (i * 137) % size;
      const cy = (i * 89) % size;
      const r = 10 + (i % 9) * 7;
      const grad = actx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
      const tone =
        i % 4 === 0
          ? 'rgba(92, 74, 66, 0.42)'
          : i % 4 === 1
            ? 'rgba(34, 30, 36, 0.58)'
            : i % 4 === 2
              ? 'rgba(116, 108, 114, 0.34)'
              : 'rgba(134, 88, 62, 0.28)';
      grad.addColorStop(0, tone);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      actx.fillStyle = grad;
      actx.beginPath();
      actx.arc(cx, cy, r, 0, Math.PI * 2);
      actx.fill();

      const bVal = i % 2 === 0 ? 172 : 84;
      const bGrad = bctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      bGrad.addColorStop(0, `rgba(${bVal},${bVal},${bVal},0.48)`);
      bGrad.addColorStop(1, 'rgba(128,128,128,0)');
      bctx.fillStyle = bGrad;
      bctx.beginPath();
      bctx.arc(cx, cy, r, 0, Math.PI * 2);
      bctx.fill();
    }

    // Crisp impact craters with sunken dark floors and dusty light rims
    for (let i = 0; i < 42; i++) {
      const cx = (i * 113 + 31) % size;
      const cy = (i * 71 + 47) % size;
      const r = 9 + (i % 7) * 6.5;

      // Crater ejecta rim highlight
      actx.strokeStyle = 'rgba(164, 152, 148, 0.42)';
      actx.lineWidth = 2.4;
      actx.beginPath();
      actx.arc(cx, cy, r * 1.06, 0, Math.PI * 2);
      actx.stroke();

      // Crater interior basin shadow
      const bowl = actx.createRadialGradient(cx - r * 0.18, cy - r * 0.18, r * 0.1, cx, cy, r);
      bowl.addColorStop(0, 'rgba(16, 13, 18, 0.82)');
      bowl.addColorStop(0.75, 'rgba(42, 36, 40, 0.56)');
      bowl.addColorStop(1, 'rgba(130, 120, 118, 0.25)');
      actx.fillStyle = bowl;
      actx.beginPath();
      actx.arc(cx, cy, r, 0, Math.PI * 2);
      actx.fill();

      // Matching bump crater (dark bowl, bright rim)
      const bBowl = bctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.15);
      bBowl.addColorStop(0, 'rgba(20,20,20,0.92)');
      bBowl.addColorStop(0.72, 'rgba(55,55,55,0.75)');
      bBowl.addColorStop(0.92, 'rgba(230,230,230,0.88)');
      bBowl.addColorStop(1, 'rgba(128,128,128,0)');
      bctx.fillStyle = bBowl;
      bctx.beginPath();
      bctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
      bctx.fill();
    }

    // Fine rocky micro-grit & metallic iron-nickel flecks
    for (let i = 0; i < 360; i++) {
      const x = (i * 97 + (i % 13) * 19) % size;
      const y = (i * 61 + (i % 17) * 23) % size;
      actx.fillStyle = i % 5 === 0 ? 'rgba(206, 200, 194, 0.5)' : 'rgba(18, 16, 20, 0.55)';
      actx.fillRect(x, y, 2, 2);
      bctx.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.6)' : 'rgba(36,36,36,0.6)';
      bctx.fillRect(x, y, 2, 2);
    }

    // Realistic glowing thermal-ablation magma veins (incandescent orange-white fractures)
    for (let i = 0; i < 14; i++) {
      let px = (i * 83 + 29) % size;
      let py = (i * 127 + 41) % size;
      ectx.lineCap = 'round';

      // Outer molten amber heat halo
      ectx.strokeStyle = 'rgba(255, 86, 20, 0.72)';
      ectx.lineWidth = 6.5;
      ectx.beginPath();
      ectx.moveTo(px, py);
      const pts: Array<[number, number]> = [[px, py]];
      for (let seg = 0; seg < 4; seg++) {
        px += ((i + seg) % 2 === 0 ? 1 : -1) * (16 + ((i * 7 + seg * 13) % 22));
        py += (seg % 2 === 0 ? 1 : -1) * (12 + ((i * 11 + seg * 5) % 18));
        pts.push([px, py]);
        ectx.lineTo(px, py);
      }
      ectx.stroke();

      // White-hot inner fracture core
      ectx.strokeStyle = 'rgba(255, 224, 152, 0.95)';
      ectx.lineWidth = 2.0;
      ectx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ectx.moveTo(x, y) : ectx.lineTo(x, y)));
      ectx.stroke();

      // Recessed crack in bump map
      bctx.strokeStyle = 'rgba(16,16,16,0.9)';
      bctx.lineWidth = 3;
      bctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? bctx.moveTo(x, y) : bctx.lineTo(x, y)));
      bctx.stroke();
    }
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  const emissive = new THREE.CanvasTexture(emCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.wrapS = THREE.RepeatWrapping;
  emissive.wrapT = THREE.RepeatWrapping;

  cachedMeteorTextures = { albedo, bump, emissive };
  return cachedMeteorTextures;
}

const METEOR_CRATER_DIRS = [
  new THREE.Vector3(0.76, 0.42, 0.49).normalize(),
  new THREE.Vector3(-0.68, 0.55, -0.48).normalize(),
  new THREE.Vector3(0.22, -0.86, 0.45).normalize(),
  new THREE.Vector3(-0.82, -0.25, 0.52).normalize(),
  new THREE.Vector3(0.35, 0.34, -0.87).normalize(),
  new THREE.Vector3(-0.18, -0.44, -0.88).normalize(),
  new THREE.Vector3(0.88, -0.32, -0.34).normalize(),
];

/**
 * Photorealistic 3D Cratered Basalt Asteroid Meteor hazard with true 3D concave impact craters,
 * 512x512 rock diffuse + bump + thermal ablation maps, leading-edge plasma bow shock,
 * multi-layered atmospheric re-entry wake, and tumbling ablation fragments.
 */
const METEOR_GEO_VARIANTS = 4;
const cachedMeteorRockGeos: THREE.BufferGeometry[] = [];

function getCachedMeteorRockGeometry(variantIndex: number): THREE.BufferGeometry {
  if (cachedMeteorRockGeos.length === 0) {
    const v = new THREE.Vector3();
    const dir = new THREE.Vector3();
    for (let variant = 0; variant < METEOR_GEO_VARIANTS; variant++) {
      const rockGeo = new THREE.IcosahedronGeometry(1, 2);
      const pos = rockGeo.attributes.position;
      const seed = variant * 3.17 + 1.1;

      for (let i = 0; i < pos.count; i++) {
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
        dir.copy(v).normalize();

        const fbm =
          Math.sin(dir.x * 3.2 + seed) * Math.cos(dir.y * 2.7 - seed) * 0.16 +
          Math.cos(dir.z * 4.5 + dir.x * 3.1) * 0.11 +
          Math.sin(dir.y * 7.8 - dir.z * 6.4 + seed) * 0.055;

        let craterDelta = 0;
        for (let c = 0; c < METEOR_CRATER_DIRS.length; c++) {
          const cDir = METEOR_CRATER_DIRS[c];
          const dot = THREE.MathUtils.clamp(dir.dot(cDir), -1, 1);
          const ang = Math.acos(dot);
          const cRadius = 0.28 + (c % 3) * 0.085;
          if (ang < cRadius * 1.38) {
            const u = ang / cRadius;
            if (u < 1.0) {
              craterDelta -= (1.0 - u * u) * 0.14;
            } else {
              const rimT = (u - 1.0) / 0.38;
              craterDelta += Math.sin((1.0 - rimT) * Math.PI) * 0.036;
            }
          }
        }

        const radialScale = THREE.MathUtils.clamp(0.92 + fbm + craterDelta, 0.64, 1.24);
        pos.setXYZ(
          i,
          dir.x * radialScale * 1.06,
          dir.y * radialScale * 0.84,
          dir.z * radialScale * 0.96,
        );
      }
      rockGeo.computeVertexNormals();
      cachedMeteorRockGeos.push(rockGeo);
    }
  }
  return cachedMeteorRockGeos[variantIndex % cachedMeteorRockGeos.length];
}

export function createMeteorModel(radius: number): MeteorModelRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const rockGeo = getCachedMeteorRockGeometry(Math.floor(Math.random() * METEOR_GEO_VARIANTS));

  const texBundle = getMeteorTextureBundle();
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0x7c726f,
    map: texBundle.albedo,
    bumpMap: texBundle.bump,
    bumpScale: 0.19,
    emissive: 0xff5a1a,
    emissiveMap: texBundle.emissive,
    emissiveIntensity: 1.95,
    roughness: 0.92,
    metalness: 0.28,
  });
  disposables.push(rockMaterial);

  const rockMesh = new THREE.Mesh(rockGeo, rockMaterial);
  rockMesh.scale.setScalar(radius);
  group.add(rockMesh);

  // Lazy-cached soft volumetric plume & bow-shock textures (zero hard geometric edges)
  const { plumeTex, coreTex, glowTex } = getMeteorPlumeTextures();

  // Soft volumetric leading-edge incandescent atmospheric halo (sprite billboard)
  const bowHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xff8a2b,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bowHalo = new THREE.Sprite(bowHaloMat);
  bowHalo.scale.set(radius * 3.1, radius * 3.1, 1);
  bowHalo.position.set(0, 0, radius * 0.22);
  group.add(bowHalo);
  disposables.push(bowHaloMat);

  // Crossed soft-alpha volumetric fiery plasma plume ribbons (eliminates geometric cone silhouette)
  const outerPlumeGeo = new THREE.PlaneGeometry(radius * 2.85, radius * 7.4);
  outerPlumeGeo.rotateX(-Math.PI / 2);
  outerPlumeGeo.translate(0, 0, -radius * 3.65);
  const outerPlumeMat = new THREE.MeshBasicMaterial({
    map: plumeTex,
    color: 0xff6b24,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const flameTail = new THREE.Mesh(outerPlumeGeo, outerPlumeMat);
  const outerCross = new THREE.Mesh(outerPlumeGeo, outerPlumeMat);
  outerCross.rotation.z = Math.PI * 0.5;
  flameTail.add(outerCross);
  const outerDiag = new THREE.Mesh(outerPlumeGeo, outerPlumeMat);
  outerDiag.rotation.z = Math.PI * 0.25;
  flameTail.add(outerDiag);
  group.add(flameTail);
  disposables.push(outerPlumeGeo, outerPlumeMat);

  // White-gold supersonic plasma core streaks inside the fiery wake
  const innerPlumeGeo = new THREE.PlaneGeometry(radius * 1.45, radius * 4.5);
  innerPlumeGeo.rotateX(-Math.PI / 2);
  innerPlumeGeo.translate(0, 0, -radius * 2.15);
  const innerPlumeMat = new THREE.MeshBasicMaterial({
    map: coreTex,
    color: 0xfff0c2,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const innerTail = new THREE.Mesh(innerPlumeGeo, innerPlumeMat);
  const innerCross = new THREE.Mesh(innerPlumeGeo, innerPlumeMat);
  innerCross.rotation.z = Math.PI * 0.5;
  innerTail.add(innerCross);
  group.add(innerTail);
  disposables.push(innerPlumeGeo, innerPlumeMat);

  // 4 jagged ablation debris shards tumbling in the meteor's turbulent wake
  const debrisGroup = new THREE.Group();
  const fragGeo = new THREE.DodecahedronGeometry(radius * 0.17, 0);
  const fragMat = new THREE.MeshStandardMaterial({
    color: 0x4a403e,
    emissive: 0xff5a1f,
    emissiveIntensity: 0.95,
    roughness: 0.92,
    metalness: 0.2,
  });
  disposables.push(fragGeo, fragMat);

  const fragOffsets: Array<[number, number, number, number]> = [
    [radius * 0.88, radius * 0.34, -radius * 1.55, 1.05],
    [-radius * 0.82, -radius * 0.24, -radius * 2.35, 0.8],
    [radius * 0.36, -radius * 0.52, -radius * 3.15, 0.65],
    [-radius * 0.42, radius * 0.46, -radius * 3.85, 0.52],
  ];
  for (const [fx, fy, fz, fs] of fragOffsets) {
    const frag = new THREE.Mesh(fragGeo, fragMat);
    frag.position.set(fx, fy, fz);
    frag.scale.set(fs * 1.25, fs * 0.78, fs);
    frag.rotation.set(fx * 2, fy * 3, fz);
    debrisGroup.add(frag);
  }
  group.add(debrisGroup);

  return {
    group,
    rockMesh,
    flameTail,
    innerTail,
    debrisGroup,
    rockMaterial,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

let cachedPlumeTextures: {
  plumeTex: THREE.CanvasTexture;
  coreTex: THREE.CanvasTexture;
  glowTex: THREE.CanvasTexture;
} | null = null;

function getMeteorPlumeTextures(): {
  plumeTex: THREE.CanvasTexture;
  coreTex: THREE.CanvasTexture;
  glowTex: THREE.CanvasTexture;
} {
  if (cachedPlumeTextures) return cachedPlumeTextures;

  const makePlume = (isCore: boolean): THREE.CanvasTexture => {
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      // Bottom of canvas (y = h) maps to meteor rock base (+Z); top (y = 0) is trailing tip (-Z)
      // Draw multiple wispy overlapping turbulent fire tongues that fade cleanly to 0 at edges
      const tongues = isCore ? 5 : 9;
      for (let i = 0; i < tongues; i++) {
        const offsetX = (i - (tongues - 1) * 0.5) * (isCore ? 8 : 10);
        const cx = w * 0.5 + offsetX;
        const tongueLen = h * (0.58 + ((i * 37) % 10) * 0.038);
        const halfWidth = (isCore ? 18 : 28) * (1 - Math.abs(offsetX) / (w * 0.55));
        const grad = ctx.createLinearGradient(cx, h, cx, h - tongueLen);
        if (isCore) {
          grad.addColorStop(0.0, 'rgba(255, 252, 232, 0.95)');
          grad.addColorStop(0.28, 'rgba(255, 214, 128, 0.72)');
          grad.addColorStop(0.68, 'rgba(255, 132, 42, 0.24)');
          grad.addColorStop(1.0, 'rgba(255, 80, 16, 0.0)');
        } else {
          grad.addColorStop(0.0, 'rgba(255, 200, 112, 0.78)');
          grad.addColorStop(0.24, 'rgba(255, 114, 34, 0.62)');
          grad.addColorStop(0.58, 'rgba(210, 52, 18, 0.28)');
          grad.addColorStop(0.85, 'rgba(120, 26, 12, 0.08)');
          grad.addColorStop(1.0, 'rgba(40, 10, 6, 0.0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - halfWidth, h);
        ctx.quadraticCurveTo(cx - halfWidth * 0.65, h - tongueLen * 0.45, cx + offsetX * 0.35, h - tongueLen);
        ctx.quadraticCurveTo(cx + halfWidth * 0.65, h - tongueLen * 0.45, cx + halfWidth, h);
        ctx.closePath();
        ctx.fill();
      }

      // Soft radial vignette mask along left/right & top borders so ZERO hard plane edges ever show
      ctx.globalCompositeOperation = 'destination-in';
      const horizMask = ctx.createLinearGradient(0, 0, w, 0);
      horizMask.addColorStop(0.0, 'rgba(255,255,255,0)');
      horizMask.addColorStop(0.18, 'rgba(255,255,255,0.85)');
      horizMask.addColorStop(0.5, 'rgba(255,255,255,1)');
      horizMask.addColorStop(0.82, 'rgba(255,255,255,0.85)');
      horizMask.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = horizMask;
      ctx.fillRect(0, 0, w, h);

      const vertMask = ctx.createLinearGradient(0, 0, 0, h);
      vertMask.addColorStop(0.0, 'rgba(255,255,255,0)');
      vertMask.addColorStop(0.25, 'rgba(255,255,255,0.85)');
      vertMask.addColorStop(0.92, 'rgba(255,255,255,1)');
      vertMask.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = vertMask;
      ctx.fillRect(0, 0, w, h);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d');
  if (gctx) {
    const rad = gctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    rad.addColorStop(0.0, 'rgba(255, 240, 196, 0.92)');
    rad.addColorStop(0.28, 'rgba(255, 148, 52, 0.54)');
    rad.addColorStop(0.62, 'rgba(235, 68, 18, 0.16)');
    rad.addColorStop(1.0, 'rgba(180, 30, 8, 0.0)');
    gctx.fillStyle = rad;
    gctx.fillRect(0, 0, 128, 128);
  }
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;

  cachedPlumeTextures = {
    plumeTex: makePlume(false),
    coreTex: makePlume(true),
    glowTex,
  };
  return cachedPlumeTextures;
}

/**
 * First-Person 3D Holographic Starfighter Cockpit Interior Rig (attached to camera).
 * Leaves the central sightline completely unobstructed while framing the viewport
 * with titanium canopy struts, glareshield coaming, twin forward gun barrels, and a combiner rim.
 */
export function createCockpitRig(hullTextures: HullTextureSet, accentHex = 0x00e5ff): CockpitRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const consoleBars: THREE.Mesh[] = [];

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x182640,
    map: hullTextures.armorMap,
    bumpMap: hullTextures.bumpMap,
    bumpScale: 0.028,
    metalness: 0.86,
    roughness: 0.3,
    clearcoat: 0.62,
  });
  const titaniumTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x6f8eb5,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.5,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x0a1120,
    metalness: 0.78,
    roughness: 0.46,
  });
  const accentMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const combinerMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const warningMat = new THREE.MeshBasicMaterial({
    color: 0xff3b4d,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(frameMat, titaniumTrimMat, darkMetalMat, accentMat, combinerMat, warningMat);

  // Left & Right Swept Canopy A-Pillar Struts with secondary structural ribs & glowing optical strips
  const strutGeo = new THREE.BoxGeometry(0.062, 1.44, 0.1);
  const strutRibGeo = new THREE.BoxGeometry(0.022, 1.38, 0.045);
  const strutTrimGeo = new THREE.BoxGeometry(0.014, 1.28, 0.016);
  const boltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6).rotateZ(Math.PI / 2);
  disposables.push(strutGeo, strutRibGeo, strutTrimGeo, boltGeo);

  [-1, 1].forEach((side) => {
    const strut = new THREE.Mesh(strutGeo, frameMat);
    strut.position.set(side * 1.13, 0.14, -1.16);
    strut.rotation.z = side * 0.36;
    strut.rotation.y = side * -0.22;
    group.add(strut);

    const rib = new THREE.Mesh(strutRibGeo, titaniumTrimMat);
    rib.position.set(side * 1.09, 0.14, -1.13);
    rib.rotation.z = side * 0.36;
    rib.rotation.y = side * -0.22;
    group.add(rib);

    const trim = new THREE.Mesh(strutTrimGeo, accentMat);
    trim.position.set(side * 1.06, 0.14, -1.12);
    trim.rotation.z = side * 0.36;
    trim.rotation.y = side * -0.22;
    group.add(trim);

    // Overhead warning strobe bars mounted on the upper canopy corners
    const warnStripGeo = new THREE.BoxGeometry(0.28, 0.018, 0.02);
    disposables.push(warnStripGeo);
    const warnStrip = new THREE.Mesh(warnStripGeo, warningMat);
    warnStrip.position.set(side * 0.62, 0.72, -1.11);
    warnStrip.rotation.z = side * -0.06;
    group.add(warnStrip);
  });

  // Sculpted Upper Canopy Arch Header Beam + Center Optical Sensor Pod
  const topArchGeo = new THREE.BoxGeometry(1.84, 0.072, 0.12);
  const topArch = new THREE.Mesh(topArchGeo, frameMat);
  topArch.position.set(0, 0.77, -1.14);
  group.add(topArch);

  const sensorPodGeo = new THREE.BoxGeometry(0.28, 0.042, 0.08);
  const sensorPod = new THREE.Mesh(sensorPodGeo, darkMetalMat);
  sensorPod.position.set(0, 0.725, -1.11);
  group.add(sensorPod);

  const sensorLensGeo = new THREE.BoxGeometry(0.14, 0.01, 0.012);
  const sensorLens = new THREE.Mesh(sensorLensGeo, accentMat);
  sensorLens.position.set(0, 0.715, -1.07);
  group.add(sensorLens);
  disposables.push(topArchGeo, sensorPodGeo, sensorLensGeo);

  // Sculpted Lower Dashboard Glareshield Coaming + HUD Combiner Projector Hood
  const dashGeo = new THREE.BoxGeometry(2.42, 0.25, 0.44);
  const dash = new THREE.Mesh(dashGeo, darkMetalMat);
  dash.position.set(0, -0.68, -1.12);
  dash.rotation.x = 0.18;
  group.add(dash);

  const projectorHoodGeo = new THREE.BoxGeometry(0.52, 0.065, 0.22);
  const projectorHood = new THREE.Mesh(projectorHoodGeo, frameMat);
  projectorHood.position.set(0, -0.535, -1.08);
  group.add(projectorHood);

  const projectorLensGeo = new THREE.PlaneGeometry(0.36, 0.09);
  const projectorLens = new THREE.Mesh(projectorLensGeo, combinerMat);
  projectorLens.position.set(0, -0.5, -1.07);
  projectorLens.rotation.x = -Math.PI / 2 + 0.12;
  group.add(projectorLens);

  const dashRimGeo = new THREE.BoxGeometry(1.68, 0.014, 0.018);
  const dashRim = new THREE.Mesh(dashRimGeo, accentMat);
  dashRim.position.set(0, -0.54, -1.16);
  group.add(dashRim);

  // Left & Right Angled 3D MFD Instrument Housings + Dynamic Status LED Console Banks
  const mfdBezelGeo = new THREE.BoxGeometry(0.5, 0.36, 0.05);
  const sideWingGeo = new THREE.BoxGeometry(0.36, 0.12, 0.46);
  const barGeo = new THREE.BoxGeometry(0.055, 0.012, 0.014);
  disposables.push(dashGeo, projectorHoodGeo, projectorLensGeo, dashRimGeo, mfdBezelGeo, sideWingGeo, barGeo);

  [-1, 1].forEach((side) => {
    const bezel = new THREE.Mesh(mfdBezelGeo, frameMat);
    bezel.position.set(side * 0.87, -0.53, -1.08);
    bezel.rotation.y = side * -0.34;
    bezel.rotation.x = -0.18;
    group.add(bezel);

    // Side avionics bolster bank along cockpit flanks
    const sideBank = new THREE.Mesh(sideWingGeo, darkMetalMat);
    sideBank.position.set(side * 1.18, -0.56, -0.96);
    sideBank.rotation.y = side * -0.42;
    group.add(sideBank);

    // 4 animated holographic instrument pips per side console
    for (let b = 0; b < 4; b++) {
      const pip = new THREE.Mesh(barGeo, accentMat);
      pip.position.set(side * (0.56 + b * 0.068), -0.515, -1.09);
      pip.rotation.y = side * -0.24;
      group.add(pip);
      consoleBars.push(pip);
    }
  });

  // Twin Forward Wing-Root Plasma Cannon Barrels with heat-shroud collars visible outside lower canopy
  const cannonGeo = new THREE.CylinderGeometry(0.036, 0.056, 1.02, 10).rotateX(Math.PI / 2);
  const shroudGeo = new THREE.CylinderGeometry(0.062, 0.064, 0.24, 8).rotateX(Math.PI / 2);
  const cannonTipGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.09, 10).rotateX(Math.PI / 2);
  disposables.push(cannonGeo, shroudGeo, cannonTipGeo);

  const leftCannon = new THREE.Mesh(cannonGeo, frameMat);
  leftCannon.position.set(-0.76, -0.44, -1.52);
  leftCannon.rotation.y = -0.04;
  const leftShroud = new THREE.Mesh(shroudGeo, titaniumTrimMat);
  leftShroud.position.set(0, 0, -0.12);
  const leftTip = new THREE.Mesh(cannonTipGeo, accentMat);
  leftTip.position.set(0, 0, -0.49);
  leftCannon.add(leftShroud, leftTip);
  group.add(leftCannon);

  const rightCannon = new THREE.Mesh(cannonGeo, frameMat);
  rightCannon.position.set(0.76, -0.44, -1.52);
  rightCannon.rotation.y = 0.04;
  const rightShroud = new THREE.Mesh(shroudGeo, titaniumTrimMat);
  rightShroud.position.set(0, 0, -0.12);
  const rightTip = new THREE.Mesh(cannonTipGeo, accentMat);
  rightTip.position.set(0, 0, -0.49);
  rightCannon.add(rightShroud, rightTip);
  group.add(rightCannon);

  // Subtle Holographic HUD Combiner Glass Bevel & Rotating Optical Ring in front of pilot
  const combinerEdgeGeo = new THREE.RingGeometry(0.285, 0.298, 6);
  const combinerEdge = new THREE.Mesh(combinerEdgeGeo, combinerMat);
  combinerEdge.position.set(0, -0.02, -1.04);
  combinerEdge.scale.set(1.28, 0.84, 1);
  group.add(combinerEdge);

  const reticleRingGeo = new THREE.RingGeometry(0.11, 0.118, 24);
  const reticleRing = new THREE.Mesh(reticleRingGeo, combinerMat);
  reticleRing.position.set(0, -0.01, -1.03);
  group.add(reticleRing);
  disposables.push(combinerEdgeGeo, reticleRingGeo);

  // Cockpit interior ambient glow, dynamic muzzle-flash canopy wash, and red warning strobe light
  const cockpitGlow = new THREE.PointLight(accentHex, 1.5, 2.5, 2);
  cockpitGlow.position.set(0, -0.32, -0.82);
  group.add(cockpitGlow);

  const muzzleLight = new THREE.PointLight(accentHex, 0, 3.6, 2);
  muzzleLight.position.set(0, -0.25, -1.85);
  group.add(muzzleLight);

  const warningLight = new THREE.PointLight(0xff3b4d, 0, 2.8, 2);
  warningLight.position.set(0, 0.56, -0.95);
  group.add(warningLight);

  group.visible = false;

  return {
    group,
    leftCannon,
    rightCannon,
    accentMat,
    combinerMat,
    warningMat,
    muzzleLight,
    warningLight,
    reticleRing,
    consoleBars,
    setAccentColor(hex: number) {
      accentMat.color.setHex(hex);
      combinerMat.color.setHex(hex);
      cockpitGlow.color.setHex(hex);
      muzzleLight.color.setHex(hex);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

export interface WingmanShipRig {
  group: THREE.Group;
  thrusterFlames: THREE.Mesh[];
  shieldMesh: THREE.Mesh;
  shieldMaterial: THREE.ShaderMaterial;
  flashMaterials: THREE.MeshStandardMaterial[];
  beaconMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

/**
 * Builds a sleek, compact composite 3D tactical escort starfighter (~0.68x player scale)
 * with realistic metallic aerospace hull panels, swept delta wings, tinted cockpit canopy,
 * twin forward wing-root rail cannons, squadron accent stripes, and twin animated thrusters.
 */
export function createWingmanShipModel(
  side: 'port' | 'starboard',
  textures: HullTextureSet,
  accentHex: number,
): WingmanShipRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Grounded matte-satin military aerospace finishes matching player starfighter lighting calibration
  const hullColor = side === 'port' ? 0x4d5c6e : 0x485668;
  const armorColor = 0x1e2736;

  const hullMat = track(
    new THREE.MeshPhysicalMaterial({
      color: hullColor,
      metalness: 0.62,
      roughness: 0.5,
      clearcoat: 0.16,
      clearcoatRoughness: 0.36,
      map: textures.armorMap,
      bumpMap: textures.bumpMap,
      bumpScale: 0.045,
      envMapIntensity: 0.48,
    }),
  );

  const armorMat = track(
    new THREE.MeshStandardMaterial({
      color: armorColor,
      metalness: 0.64,
      roughness: 0.56,
      bumpMap: textures.bumpMap,
      bumpScale: 0.035,
      envMapIntensity: 0.44,
    }),
  );

  const stripeMat = track(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.36,
      metalness: 0.38,
      roughness: 0.42,
      envMapIntensity: 0.46,
    }),
  );

  const canopyMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x091322,
      emissive: accentHex,
      emissiveIntensity: 0.07,
      metalness: 0.18,
      roughness: 0.12,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.72,
    }),
  );

  const gunMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x172030,
      metalness: 0.76,
      roughness: 0.4,
      envMapIntensity: 0.5,
    }),
  );

  const beaconMat = track(
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.74,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const flameMat = track(
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.74,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const flameCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe6f4ff,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  // 1. Primary Silhouette: Tapered Forward Nose & Central Aerospace Fuselage
  const noseGeo = track(new THREE.ConeGeometry(0.32, 1.35, 6).rotateX(-Math.PI / 2));
  noseGeo.scale(1.18, 0.58, 1.0);
  const nose = new THREE.Mesh(noseGeo, hullMat);
  nose.position.set(0, 0.01, -1.18);
  group.add(nose);

  const fuselageGeo = track(new THREE.BoxGeometry(0.68, 0.34, 1.65));
  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  fuselage.position.set(0, 0.02, 0.06);
  group.add(fuselage);

  // Dorsal spine armor cowl
  const spineGeo = track(new THREE.BoxGeometry(0.36, 0.18, 1.28));
  const spine = new THREE.Mesh(spineGeo, armorMat);
  spine.position.set(0, 0.2, 0.24);
  group.add(spine);

  // 2. Swept Forward-Cant Delta Wings (Extruded with aerospace bevel)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.28, 0.52);
  wingShape.lineTo(1.78, 0.88);
  wingShape.lineTo(1.88, 0.62);
  wingShape.lineTo(0.84, -0.34);
  wingShape.lineTo(0.28, -0.58);
  wingShape.closePath();

  const wingGeo = track(
    new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
  );
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, hullMat);
  rightWing.position.set(0, 0.04, 0.04);
  group.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, hullMat);
  leftWing.scale.x = -1;
  leftWing.position.set(0, 0.04, 0.04);
  group.add(leftWing);

  // Wingtip vertical stabilizers + squadron identification stripes + beacons
  const finGeo = track(new THREE.BoxGeometry(0.06, 0.42, 0.56));
  const stripeGeo = track(new THREE.BoxGeometry(0.46, 0.055, 0.18));
  const beaconGeo = track(new THREE.SphereGeometry(0.065, 8, 8));
  const cannonGeo = track(new THREE.CylinderGeometry(0.032, 0.046, 0.92, 8).rotateX(Math.PI / 2));
  const muzzleTipGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 8).rotateX(Math.PI / 2));

  for (const dir of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, armorMat);
    fin.position.set(dir * 1.78, 0.18, 0.62);
    fin.rotation.z = dir * -0.26;
    group.add(fin);

    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(dir * 1.15, 0.075, 0.36);
    stripe.rotation.y = dir * -0.28;
    group.add(stripe);

    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(dir * 1.84, 0.38, 0.64);
    group.add(beacon);

    const cannon = new THREE.Mesh(cannonGeo, gunMetalMat);
    cannon.position.set(dir * 0.78, -0.05, -0.58);
    const tip = new THREE.Mesh(muzzleTipGeo, stripeMat);
    tip.position.set(0, 0, -0.45);
    cannon.add(tip);
    group.add(cannon);
  }

  // 3. Sleek Tinted Cockpit Canopy
  const canopyGeo = track(new THREE.SphereGeometry(0.27, 14, 10));
  canopyGeo.scale(0.86, 0.55, 2.15);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.22, -0.32);
  group.add(canopy);

  // 4. Twin Rear Ion Thruster Nacelles & Animated Exhaust Cones
  const nozzleGeo = track(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 10).rotateX(Math.PI / 2));
  const flameOuterGeo = track(new THREE.ConeGeometry(0.14, 0.95, 10).rotateX(Math.PI / 2));
  flameOuterGeo.translate(0, 0, 0.46);
  const flameInnerGeo = track(new THREE.ConeGeometry(0.07, 0.58, 8).rotateX(Math.PI / 2));
  flameInnerGeo.translate(0, 0, 0.28);

  const thrusterFlames: THREE.Mesh[] = [];
  for (const dir of [-1, 1]) {
    const nozzle = new THREE.Mesh(nozzleGeo, gunMetalMat);
    nozzle.position.set(dir * 0.34, -0.01, 0.96);
    group.add(nozzle);

    const flame = new THREE.Mesh(flameOuterGeo, flameMat);
    flame.position.set(dir * 0.34, -0.01, 1.06);
    const inner = new THREE.Mesh(flameInnerGeo, flameCoreMat);
    flame.add(inner);
    group.add(flame);
    thrusterFlames.push(flame);
  }

  // 5. Fresnel Energy Deflector Shield Dome (pulses on wingman impact)
  const shieldMaterial = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(accentHex) },
        uOpacity: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.4);
          gl_FragColor = vec4(uColor, fresnel * uOpacity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const shieldGeo = track(new THREE.SphereGeometry(1.45, 16, 12));
  shieldGeo.scale(1.28, 0.6, 1.06);
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMaterial);
  shieldMesh.visible = false;
  group.add(shieldMesh);

  // Calibrated compact escort scale relative to player starfighter
  group.scale.setScalar(0.74);

  return {
    group,
    thrusterFlames,
    shieldMesh,
    shieldMaterial,
    flashMaterials: [hullMat, armorMat],
    beaconMat,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

export interface HomingMissileRig {
  group: THREE.Group;
  flame: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds a sleek 3D aerospace seeker homing missile with matte-titanium fuselage,
 * crimson lock-warhead nosecone, cruciform stabilizing tail fins, and incandescent rocket plume.
 */
export function createHomingMissileModel(): HomingMissileRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const bodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b586b,
      metalness: 0.72,
      roughness: 0.42,
      envMapIntensity: 0.55,
    }),
  );
  const warheadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.62,
      metalness: 0.35,
      roughness: 0.35,
    }),
  );
  const finMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.7,
      roughness: 0.48,
    }),
  );
  const flameMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff9436,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  // Cylindrical missile airframe oriented along -Z (forward)
  const bodyGeo = track(new THREE.CylinderGeometry(0.11, 0.125, 1.32, 8).rotateX(Math.PI / 2));
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  // Pointed crimson seeker warhead cone at front (-Z)
  const noseGeo = track(new THREE.ConeGeometry(0.11, 0.46, 8).rotateX(-Math.PI / 2));
  const nose = new THREE.Mesh(noseGeo, warheadMat);
  nose.position.z = -0.88;
  group.add(nose);

  // Glowing seeker ring collar
  const collarGeo = track(new THREE.TorusGeometry(0.115, 0.022, 6, 12));
  const collar = new THREE.Mesh(collarGeo, warheadMat);
  collar.position.z = -0.58;
  group.add(collar);

  // 4 cruciform rear stabilizing fins
  const finGeo = track(new THREE.BoxGeometry(0.03, 0.38, 0.32));
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, finMat);
    fin.position.z = 0.48;
    fin.rotation.z = (i * Math.PI) / 2 + Math.PI / 4;
    group.add(fin);
  }

  // Incandescent rocket thruster plume (+Z rear)
  const flameGeo = track(new THREE.ConeGeometry(0.115, 0.96, 8).rotateX(Math.PI / 2));
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.z = 1.12;
  group.add(flame);

  return {
    group,
    flame,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}


