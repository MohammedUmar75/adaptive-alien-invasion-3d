import * as THREE from 'three';

export interface LaserBeamRig {
  group: THREE.Group;
  impactLight: THREE.PointLight;
  update: (params: {
    dt: number;
    elapsed: number;
    active: boolean;
    originX: number;
    originY: number;
    originZ: number;
    beamLength: number;
    beamHalfWidth: number;
    laserLevel: number;
    overdriveActive: boolean;
    impactZ: number | null;
    hittingTarget: boolean;
    primaryColorHex: number;
    secondaryColorHex: number;
  }) => void;
  dispose: () => void;
}

const _beamColorPrimary = new THREE.Color();
const _beamColorSecondary = new THREE.Color();
const _beamColorWhite = new THREE.Color(0xffffff);

/**
 * Multi-layered custom GLSL Continuous Hyper-Ion Laser Beam rig:
 * - White-hot turbulent inner plasma core
 * - Helical ionized outer energy sheath with Fresnel rim falloff
 * - Twin counter-rotating muzzle containment rings + muzzle flare orb
 * - Dynamic target impact flare orb + contact plasma ring + PointLight
 */
export function createLaserBeamRig(): LaserBeamRig {
  const group = new THREE.Group();
  group.visible = false;
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Inner Blinding Plasma Core (unit-length cylinder along -Z: y from 0..1 rotated to -Z)
  const coreGeo = new THREE.CylinderGeometry(0.24, 0.28, 1, 14, 1, true);
  coreGeo.translate(0, 0.5, 0);
  coreGeo.rotateX(-Math.PI / 2);
  disposables.push(coreGeo);

  const coreMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0 },
      uColorCore: { value: new THREE.Color(0xffffff) },
      uColorEdge: { value: new THREE.Color(0x00f0ff) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPower;
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float wave1 = sin(vUv.y * 42.0 - uTime * 34.0 + vUv.x * 6.2831);
        float wave2 = cos(vUv.y * 24.0 - uTime * 22.0 - vUv.x * 12.566);
        float pulse = 0.78 + 0.22 * (wave1 * 0.6 + wave2 * 0.4);
        float centerMask = pow(ndotv, 1.35);
        // Taper gracefully near the very far end only
        float farFade = smoothstep(1.0, 0.92, vUv.y);
        float muzzleHot = smoothstep(0.0, 0.04, vUv.y);
        vec3 col = mix(uColorEdge * 1.4, uColorCore * 1.65, centerMask) * pulse;
        float alpha = clamp((0.35 + centerMask * 0.75) * farFade * (0.4 + 0.6 * muzzleHot) * uPower, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  disposables.push(coreMat);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  group.add(coreMesh);

  // 2. Outer Helical Ionized Energy Sheath
  const sheathGeo = new THREE.CylinderGeometry(0.62, 0.74, 1, 18, 1, true);
  sheathGeo.translate(0, 0.5, 0);
  sheathGeo.rotateX(-Math.PI / 2);
  disposables.push(sheathGeo);

  const sheathMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0 },
      uColorPrimary: { value: new THREE.Color(0x00e5ff) },
      uColorSecondary: { value: new THREE.Color(0xc084fc) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPower;
      uniform vec3 uColorPrimary;
      uniform vec3 uColorSecondary;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndotv, 1.6);

        // Twin counter-rotating helical ion ribbons racing forward along the beam
        float helixA = 0.5 + 0.5 * sin(vUv.x * 12.56637 + vUv.y * 28.0 - uTime * 26.0);
        float helixB = 0.5 + 0.5 * sin(-vUv.x * 18.84955 + vUv.y * 19.0 - uTime * 20.0);
        float shockRings = pow(0.5 + 0.5 * sin(vUv.y * 36.0 - uTime * 38.0), 4.0);

        float ribbons = pow(helixA, 2.4) * 0.65 + pow(helixB, 3.0) * 0.45 + shockRings * 0.55;
        float farFade = smoothstep(1.0, 0.88, vUv.y);

        vec3 col = mix(uColorPrimary, uColorSecondary, clamp(helixB * 0.7 + shockRings * 0.3, 0.0, 1.0));
        col *= (1.15 + shockRings * 0.8);

        float alpha = clamp((fresnel * 0.45 + ribbons * 0.52) * farFade * uPower, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  disposables.push(sheathMat);
  const sheathMesh = new THREE.Mesh(sheathGeo, sheathMat);
  group.add(sheathMesh);

  // 3. Muzzle Focusing Emitter Rings + White-Hot Emitter Orb
  const muzzleGroup = new THREE.Group();
  const muzzleOrbGeo = new THREE.SphereGeometry(0.46, 14, 12);
  const muzzleOrbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const muzzleOrb = new THREE.Mesh(muzzleOrbGeo, muzzleOrbMat);
  muzzleGroup.add(muzzleOrb);

  const ringGeo1 = new THREE.TorusGeometry(0.75, 0.065, 8, 22);
  const ringGeo2 = new THREE.TorusGeometry(1.06, 0.05, 8, 22);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const muzzleRing1 = new THREE.Mesh(ringGeo1, ringMat);
  const muzzleRing2 = new THREE.Mesh(ringGeo2, ringMat);
  muzzleRing2.position.z = -0.55;
  muzzleGroup.add(muzzleRing1, muzzleRing2);
  group.add(muzzleGroup);
  disposables.push(muzzleOrbGeo, muzzleOrbMat, ringGeo1, ringGeo2, ringMat);

  // 4. Dynamic Contact Impact Flare + Scorching Contact Ring
  const impactGroup = new THREE.Group();
  const impactCoreGeo = new THREE.SphereGeometry(0.72, 14, 12);
  const impactCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const impactCore = new THREE.Mesh(impactCoreGeo, impactCoreMat);
  impactGroup.add(impactCore);

  const impactHaloGeo = new THREE.RingGeometry(0.65, 1.55, 24);
  const impactHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const impactHalo = new THREE.Mesh(impactHaloGeo, impactHaloMat);
  impactGroup.add(impactHalo);
  group.add(impactGroup);
  disposables.push(impactCoreGeo, impactCoreMat, impactHaloGeo, impactHaloMat);

  // 5. Dynamic Impact PointLight illuminating struck enemy / boss hulls
  const impactLight = new THREE.PointLight(0x00f0ff, 0, 18, 1.6);
  group.add(impactLight);

  let beamPower = 0;

  return {
    group,
    impactLight,
    update({
      dt,
      elapsed,
      active,
      originX,
      originY,
      originZ,
      beamLength,
      beamHalfWidth,
      laserLevel,
      overdriveActive,
      impactZ,
      hittingTarget,
      primaryColorHex,
      secondaryColorHex,
    }) {
      const targetPower = active ? 1 : 0;
      const rampRate = active ? 22 : 16;
      beamPower += (targetPower - beamPower) * (1 - Math.exp(-rampRate * dt));

      if (beamPower < 0.015) {
        group.visible = false;
        impactLight.intensity = 0;
        return;
      }

      group.visible = true;
      group.position.set(originX, originY, originZ);

      // Dynamically match the equipped starfighter's laser energy signature
      _beamColorPrimary.setHex(primaryColorHex);
      _beamColorSecondary.setHex(secondaryColorHex);
      if (overdriveActive) {
        // Supercharge the ship's signature hue toward hot radiant plasma during Overdrive
        _beamColorPrimary.lerp(_beamColorWhite, 0.24);
        _beamColorSecondary.lerp(_beamColorWhite, 0.16);
      }

      const radiusScale = Math.max(0.55, beamHalfWidth * 1.05) * (0.45 + 0.55 * beamPower);
      const jitter = 0.94 + Math.sin(elapsed * 58) * 0.08;

      coreMesh.scale.set(radiusScale * jitter, radiusScale * jitter, beamLength);
      sheathMesh.scale.set(radiusScale * 1.12, radiusScale * 1.12, beamLength);

      coreMat.uniforms.uTime.value = elapsed;
      coreMat.uniforms.uPower.value = beamPower;
      coreMat.uniforms.uColorEdge.value.copy(_beamColorPrimary);

      sheathMat.uniforms.uTime.value = elapsed;
      sheathMat.uniforms.uPower.value = beamPower;
      sheathMat.uniforms.uColorPrimary.value.copy(_beamColorPrimary);
      sheathMat.uniforms.uColorSecondary.value.copy(_beamColorSecondary);

      // Muzzle emitter animation
      muzzleOrb.scale.setScalar((0.75 + Math.sin(elapsed * 45) * 0.18) * radiusScale);
      muzzleOrbMat.opacity = 0.9 * beamPower;
      muzzleRing1.rotation.z = elapsed * 8.5;
      muzzleRing2.rotation.z = -elapsed * 6.2;
      muzzleRing1.scale.setScalar(radiusScale * 0.95);
      muzzleRing2.scale.setScalar(radiusScale * 0.85);
      ringMat.color.copy(_beamColorPrimary);
      ringMat.opacity = 0.85 * beamPower;

      // Dynamic Impact Flare at closest struck enemy or boss
      if (hittingTarget && impactZ !== null) {
        const localImpactZ = impactZ - originZ;
        impactGroup.visible = true;
        impactGroup.position.set(0, 0, localImpactZ);
        const flareScale = (0.95 + Math.sin(elapsed * 62) * 0.25) * radiusScale;
        impactCore.scale.setScalar(flareScale);
        impactCoreMat.opacity = 0.95 * beamPower;
        impactHalo.scale.setScalar(flareScale * 1.15);
        impactHalo.rotation.z = elapsed * 9.0;
        impactHaloMat.color.copy(_beamColorPrimary);
        impactHaloMat.opacity = 0.85 * beamPower;

        impactLight.position.set(0, 1.4, localImpactZ + 0.8);
        impactLight.color.copy(_beamColorPrimary);
        impactLight.intensity = (24 + laserLevel * 6) * beamPower;
      } else {
        impactGroup.visible = false;
        impactLight.position.set(0, 0.8, -6);
        impactLight.color.copy(_beamColorPrimary);
        impactLight.intensity = 10 * beamPower;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Specialized Act Boss GLSL Shader #1:
 * Animated 3D Singularities / Magma Plasma Reactor Core.
 * Reacts live to Phase 2 (uPhase), attack telegraph windup (uTelegraph), and damage hits (uDamageFlash).
 */
export function createBossPlasmaCoreMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 }, // 0 = Phase 1 crimson-gold, 1 = Phase 2 supercharged violet-crimson
      uTelegraph: { value: 0 }, // 0..1 boss attack windup charge surge
      uDamageFlash: { value: 0 }, // 0..1 white-hot impact flash
    },
    vertexShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform float uTelegraph;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        // Subtle organic plasma breathing + intense tremor during telegraph windup
        float pulse = sin(position.x * 6.0 + uTime * 5.0) * cos(position.y * 6.0 - uTime * 4.5);
        float disp = (0.04 + uPhase * 0.035 + uTelegraph * 0.09) * pulse;
        vec3 displaced = position + normal * disp;
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform float uTelegraph;
      uniform float uDamageFlash;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      float plasmaNoise(vec3 p, float t) {
        float n = sin(p.x * 5.5 + t * 2.8) * cos(p.y * 5.2 - t * 2.3);
        n += 0.55 * sin(p.z * 7.8 + p.x * 4.2 - t * 4.1);
        n += 0.35 * cos(p.y * 9.5 - p.z * 6.4 + t * 5.4);
        return n * 0.5 + 0.5;
      }

      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.0);
        float p1 = plasmaNoise(vLocalPos * 2.2, uTime * (1.0 + uPhase * 0.65));
        float p2 = plasmaNoise(vLocalPos * 4.4 + vec3(p1), -uTime * 1.4);
        float veins = smoothstep(0.32, 0.85, p1 * 0.55 + p2 * 0.45);

        // Phase 1: Deep molten obsidian-orange to incandescent amber core
        vec3 p1Dark = vec3(0.45, 0.05, 0.04);
        vec3 p1Bright = vec3(1.0, 0.42, 0.08);
        vec3 p1Rim = vec3(1.0, 0.78, 0.25);

        // Phase 2: Volatile singularity violet-crimson with scorching magenta-white corona
        vec3 p2Dark = vec3(0.28, 0.02, 0.38);
        vec3 p2Bright = vec3(1.0, 0.14, 0.48);
        vec3 p2Rim = vec3(0.85, 0.35, 1.0);

        vec3 darkCol = mix(p1Dark, p2Dark, uPhase);
        vec3 brightCol = mix(p1Bright, p2Bright, uPhase);
        vec3 rimCol = mix(p1Rim, p2Rim, uPhase);

        vec3 col = mix(darkCol, brightCol * 0.92, veins);
        col += rimCol * fresnel * (0.72 + uTelegraph * 0.75);
        col += vec3(1.0, 0.92, 0.8) * (uTelegraph * 0.42 * pow(veins, 2.0) + uDamageFlash * 0.55);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Specialized Act Boss GLSL Shader #2:
 * Procedural Hexagonal Aegis Barrier Dome enveloping Act Boss dreadnoughts.
 * Displays crisp glowing hex cells, scan waves, hit-impact ripples, and Phase 2 instability.
 */
export function createBossHexShieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uHpRatio: { value: 1.0 },
      uHitPulse: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform float uHpRatio;
      uniform float uHitPulse;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      varying vec2 vUv;

      // Exact 2D hexagonal distance field (distance from cell center to nearest edge)
      float hexEdgeDist(vec2 p) {
        p = abs(p);
        float c = dot(p, normalize(vec2(1.0, 1.73205)));
        return max(c, p.x);
      }

      float hexGrid(vec2 uv) {
        vec2 r = vec2(1.0, 1.73205);
        vec2 h = r * 0.5;
        vec2 a = mod(uv, r) - h;
        vec2 b = mod(uv - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float dist = hexEdgeDist(gv);
        return smoothstep(0.41, 0.49, dist);
      }

      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.35);

        vec2 gridUv = vec2(vUv.x * 24.0 + uTime * 0.25, vUv.y * 12.0);
        float hexLines = hexGrid(gridUv);

        // Traveling energy wave sweeping down the shield
        float scan = pow(0.5 + 0.5 * sin(vLocalPos.y * 3.8 - uTime * 4.5 + vLocalPos.z * 1.4), 5.0);
        // Phase 2 instability flicker when damaged
        float glitch = uPhase * 0.18 * (0.5 + 0.5 * sin(uTime * 28.0 + vLocalPos.x * 9.0));

        vec3 p1Color = vec3(1.0, 0.36, 0.14); // Crimson-Amber Aegis
        vec3 p2Color = vec3(0.88, 0.18, 0.95); // Overclocked Violet-Crimson Aegis
        vec3 hitColor = vec3(0.18, 0.92, 1.0); // Electric Cyan impact flash

        vec3 baseCol = mix(p1Color, p2Color, uPhase);
        vec3 col = mix(baseCol, hitColor, clamp(uHitPulse * 0.55, 0.0, 1.0));
        col *= (0.68 + scan * 0.35 + uHitPulse * 0.32);

        float integrityAlpha = 0.24 + 0.22 * clamp(uHpRatio, 0.15, 1.0);
        float alpha = (fresnel * 0.44 + hexLines * (0.22 + fresnel * 0.36) + scan * 0.12 + uHitPulse * 0.18 + glitch) * integrityAlpha;
        alpha = clamp(alpha, 0.0, 0.38);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

/**
 * Specialized Act Boss GLSL Shader #3:
 * Deep-Space Singularity Warp-Rift Vortex behind the Boss Arena.
 * Smoothly fades in via uIntensity whenever an Act Boss enters the battlefield.
 */
export function createBossRiftShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 }, // 0 = hidden, 1 = full boss warp-rift
      uPhase: { value: 0 }, // 0 = Phase 1 crimson-amber, 1 = Phase 2 volatile violet-crimson
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPhase;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        // Swirling logarithmic accretion vortex arms
        float swirl = angle * 4.0 - r * 9.5 + uTime * (1.8 + uPhase * 1.1);
        float arms = 0.5 + 0.5 * sin(swirl);
        float fineArms = 0.5 + 0.5 * cos(angle * 7.0 + r * 14.0 - uTime * 2.6);

        // Bright event-horizon ring around r ~ 0.34
        float horizonRing = exp(-pow((r - 0.34) * 9.0, 2.0));
        float outerShock = exp(-pow((r - (0.58 + 0.04 * sin(uTime * 3.0))) * 7.5, 2.0));
        // Dark singularity core inside r < 0.24 with glowing plasma rim
        float coreCutout = smoothstep(0.14, 0.32, r);
        float radialMask = smoothstep(1.0, 0.28, r);

        vec3 p1Primary = vec3(1.0, 0.28, 0.08);
        vec3 p1Secondary = vec3(0.58, 0.08, 0.35);
        vec3 p2Primary = vec3(0.85, 0.12, 0.95);
        vec3 p2Secondary = vec3(1.0, 0.16, 0.24);

        vec3 c1 = mix(p1Primary, p2Primary, uPhase);
        vec3 c2 = mix(p1Secondary, p2Secondary, uPhase);

        float vortexGlow = (pow(arms, 2.2) * 0.55 + fineArms * 0.25) * radialMask * coreCutout;
        vec3 col = mix(c2, c1, arms) * vortexGlow * 1.35;
        col += mix(c1, vec3(1.0, 0.86, 0.65), 0.45) * (horizonRing * 1.25 + outerShock * 0.55);

        float alpha = clamp((vortexGlow * 0.85 + horizonRing * 0.85 + outerShock * 0.38) * radialMask * uIntensity, 0.0, 0.85);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
