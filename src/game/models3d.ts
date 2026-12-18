import * as THREE from 'three';
import { PowerUpType } from './types';

function createSweptWingGeometry(
  span: number,
  rootChord: number,
  tipChord: number,
  sweepBack: number,
  thickness = 0.14
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Mirror-symmetric wing planform in X/Y (later rotated flat into X/Z)
  shape.moveTo(0, rootChord * 0.5);
  shape.lineTo(span, -sweepBack + tipChord * 0.5);
  shape.lineTo(span, -sweepBack - tipChord * 0.5);
  shape.lineTo(0, -rootChord * 0.55);
  shape.lineTo(-span, -sweepBack - tipChord * 0.5);
  shape.lineTo(-span, -sweepBack + tipChord * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -thickness / 2, 0);
  geo.computeVertexNormals();
  return geo;
}

export function createVedFighter(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.65,
    roughness: 0.32,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.45,
    roughness: 0.42,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.25,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.88,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });

  // 1. Central fuselage
  const fuselageGeo = new THREE.CylinderGeometry(0.42, 0.56, 5.2, 12);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  fuselage.castShadow = true;
  group.add(fuselage);

  // 2. Nose radome cone (pointing -Z)
  const noseGeo = new THREE.ConeGeometry(0.42, 2.2, 12);
  noseGeo.rotateX(-Math.PI / 2);
  noseGeo.translate(0, 0, -3.7);
  const nose = new THREE.Mesh(noseGeo, trimMat);
  nose.castShadow = true;
  group.add(nose);

  // 3. Swept main delta wings
  const mainWingGeo = createSweptWingGeometry(3.6, 2.8, 0.9, 1.4, 0.12);
  mainWingGeo.translate(0, -0.05, 0.55);
  const mainWings = new THREE.Mesh(mainWingGeo, hullMat);
  mainWings.castShadow = true;
  group.add(mainWings);

  // 4. Forward canard fins
  const canardGeo = createSweptWingGeometry(1.4, 0.9, 0.35, 0.45, 0.08);
  canardGeo.translate(0, 0.06, -1.65);
  const canards = new THREE.Mesh(canardGeo, trimMat);
  group.add(canards);

  // 5. Glossy amber cockpit canopy
  const canopyGeo = new THREE.CapsuleGeometry(0.32, 1.35, 8, 12);
  canopyGeo.rotateX(Math.PI / 2);
  canopyGeo.scale(0.95, 0.72, 1.0);
  canopyGeo.translate(0, 0.34, -1.25);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  group.add(canopy);

  // 6. Twin canted vertical stabilizers
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(1.2, 0);
  tailShape.lineTo(0.85, 1.15);
  tailShape.lineTo(0.25, 1.15);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
  });
  tailGeo.rotateY(Math.PI / 2);
  tailGeo.translate(-0.04, 0.15, 2.45);

  const leftTail = new THREE.Mesh(tailGeo, titaniumMat);
  leftTail.position.set(-0.62, 0, 0);
  leftTail.rotation.z = 0.28;
  group.add(leftTail);

  const rightTail = new THREE.Mesh(tailGeo, titaniumMat);
  rightTail.position.set(0.62, 0, 0);
  rightTail.rotation.z = -0.28;
  group.add(rightTail);

  // 7. Twin air intakes
  const intakeGeo = new THREE.BoxGeometry(0.38, 0.36, 1.8);
  const leftIntake = new THREE.Mesh(intakeGeo, titaniumMat);
  leftIntake.position.set(-0.62, -0.14, -0.3);
  group.add(leftIntake);
  const rightIntake = new THREE.Mesh(intakeGeo, titaniumMat);
  rightIntake.position.set(0.62, -0.14, -0.3);
  group.add(rightIntake);

  // 8. Twin nozzles + afterburner flames
  const nozzleGeo = new THREE.CylinderGeometry(0.26, 0.22, 0.7, 10);
  nozzleGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.22, 1.7, 10);
  flameGeo.rotateX(Math.PI / 2);
  flameGeo.translate(0, 0, 0.85);

  const flames: THREE.Mesh[] = [];
  [-0.36, 0.36].forEach((xOff) => {
    const nozzle = new THREE.Mesh(nozzleGeo, titaniumMat);
    nozzle.position.set(xOff, -0.02, 2.75);
    group.add(nozzle);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(xOff, -0.02, 3.05);
    group.add(flame);
    flames.push(flame);
  });

  // 9. Wingtip missile pylons
  const pylonGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8);
  pylonGeo.rotateX(Math.PI / 2);
  const accentRed = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.4,
    metalness: 0.3,
  });
  [-3.55, 3.55].forEach((xOff) => {
    const pylon = new THREE.Mesh(pylonGeo, accentRed);
    pylon.position.set(xOff, -0.08, 1.65);
    group.add(pylon);
  });

  // 10. Translucent Aegis Energy Shield Dome
  const shieldGeo = new THREE.IcosahedronGeometry(3.9, 1);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });
  const shieldDome = new THREE.Mesh(shieldGeo, shieldMat);
  shieldDome.visible = false;
  group.add(shieldDome);

  group.userData = { flames, shieldDome };
  return group;
}

export function createDhairyaFighter(): THREE.Group {
  const group = new THREE.Group();

  const oliveMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    metalness: 0.55,
    roughness: 0.38,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.82,
    roughness: 0.22,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.8,
    roughness: 0.3,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    metalness: 0.1,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.48, 4.4, 10).rotateX(Math.PI / 2),
    oliveMat
  );
  group.add(body);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 1.8, 10).rotateX(-Math.PI / 2).translate(0, 0, -3.1),
    goldMat
  );
  group.add(nose);

  // Forward-swept tactical wing silhouette
  const wingGeo = createSweptWingGeometry(3.2, 2.2, 0.85, -0.7, 0.1);
  wingGeo.translate(0, -0.04, 0.4);
  group.add(new THREE.Mesh(wingGeo, oliveMat));

  const canopy = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 1.1, 8, 10).rotateX(Math.PI / 2).translate(0, 0.28, -1.0),
    canopyMat
  );
  group.add(canopy);

  const finGeo = new THREE.BoxGeometry(0.1, 0.95, 1.0);
  [-0.5, 0.5].forEach((x) => {
    const fin = new THREE.Mesh(finGeo, goldMat);
    fin.position.set(x, 0.45, 1.7);
    fin.rotation.z = x < 0 ? 0.25 : -0.25;
    group.add(fin);
  });

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 });
  const flames: THREE.Mesh[] = [];
  [-0.3, 0.3].forEach((x) => {
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.5, 8).rotateX(Math.PI / 2),
      darkMat
    );
    nozzle.position.set(x, 0, 2.35);
    group.add(nozzle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 1.4, 8).rotateX(Math.PI / 2).translate(0, 0, 0.7),
      flameMat
    );
    flame.position.set(x, 0, 2.6);
    group.add(flame);
    flames.push(flame);
  });

  group.userData = { flames };
  return group;
}

export function createEnemyJet(kind: 'SCOUT' | 'BOMBER' | 'TURRET'): THREE.Group {
  const group = new THREE.Group();

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: kind === 'BOMBER' ? 0x475569 : kind === 'TURRET' ? 0x334155 : 0xdc2626,
    metalness: 0.7,
    roughness: 0.35,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.85,
    roughness: 0.28,
  });
  const coreGlow = new THREE.MeshBasicMaterial({
    color: kind === 'TURRET' ? 0x22d3ee : 0xf97316,
  });

  if (kind === 'TURRET') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.28, 8, 16), darkMetal);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), coreGlow);
    group.add(core);
    for (let i = 0; i < 4; i++) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 1.2), crimsonMat);
      const a = (Math.PI * 2 * i) / 4;
      pod.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75);
      group.add(pod);
    }
    group.userData = { spinRing: ring };
    return group;
  }

  if (kind === 'BOMBER') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 4.6), crimsonMat);
    group.add(hull);
    const wingGeo = createSweptWingGeometry(4.4, 2.2, 1.2, 0.6, 0.18);
    group.add(new THREE.Mesh(wingGeo, darkMetal));
    [-2.4, 2.4].forEach((x) => {
      const boom = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 3.8, 8).rotateX(Math.PI / 2),
        crimsonMat
      );
      boom.position.set(x, -0.1, 0.2);
      group.add(boom);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), coreGlow);
      pod.position.set(x, -0.1, 2.15);
      group.add(pod);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 1.4), coreGlow);
    bridge.position.set(0, 0.55, 1.1);
    group.add(bridge);
    return group;
  }

  // SCOUT interceptor facing +Z (flying toward player)
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 3.4, 8).rotateX(Math.PI / 2),
    crimsonMat
  );
  group.add(body);
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 1.3, 8).rotateX(Math.PI / 2).translate(0, 0, 2.35),
    darkMetal
  );
  group.add(nose);
  const wingGeo = createSweptWingGeometry(2.3, 1.6, 0.55, -0.7, 0.1);
  group.add(new THREE.Mesh(wingGeo, crimsonMat));
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.85), coreGlow);
  visor.position.set(0, 0.3, 0.6);
  group.add(visor);
  return group;
}

export function createBossModel(sectorId: number): THREE.Group {
  const group = new THREE.Group();
  const gunmetal = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.82,
    roughness: 0.28,
  });
  const crimsonArmor = new THREE.MeshStandardMaterial({
    color: sectorId === 2 ? 0x7e22ce : 0xb91c1c,
    metalness: 0.65,
    roughness: 0.35,
  });
  const goldAccent = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.2,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: sectorId === 2 ? 0x22d3ee : 0xef4444,
  });

  // Main Dreadnought Hull
  const hullW = sectorId === 3 ? 6.5 : 5.2;
  const hullL = sectorId === 3 ? 13 : 10;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(hullW, 2.1, hullL), gunmetal);
  hull.castShadow = true;
  group.add(hull);

  // Armored Bow Wedge
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(hullW * 0.62, 4.5, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2),
    crimsonArmor
  );
  bow.scale.set(1.0, 0.45, 1.0);
  bow.position.set(0, 0, hullL / 2 + 2.2);
  group.add(bow);

  // Massive Swept Dreadnought Wings
  const wingSpan = sectorId === 3 ? 14 : 11;
  const wings = new THREE.Mesh(createSweptWingGeometry(wingSpan, 6.2, 2.6, 2.0, 0.45), crimsonArmor);
  wings.position.set(0, -0.1, -0.5);
  group.add(wings);

  // Command Bridge Tower
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 3.6), gunmetal);
  bridge.position.set(0, 1.65, -0.8);
  group.add(bridge);
  const bridgeVisor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.4), coreMat);
  bridgeVisor.position.set(0, 1.75, 1.05);
  group.add(bridgeVisor);

  // Twin Wing Nacelles / Rotors
  const rotors: THREE.Object3D[] = [];
  [-wingSpan * 0.62, wingSpan * 0.62].forEach((x) => {
    const nacelle = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.15, 5.5, 10).rotateX(Math.PI / 2),
      gunmetal
    );
    nacelle.position.set(x, 0.1, 0.5);
    group.add(nacelle);

    const cannon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.35, 3.2, 8).rotateX(Math.PI / 2),
      goldAccent
    );
    cannon.position.set(x, -0.35, 3.8);
    group.add(cannon);

    if (sectorId === 1) {
      const rotorHub = new THREE.Group();
      rotorHub.position.set(x, 1.35, 0.4);
      const blade1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.45), goldAccent);
      const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 4.4), goldAccent);
      rotorHub.add(blade1, blade2);
      group.add(rotorHub);
      rotors.push(rotorHub);
    }
  });

  // Glowing Reactor Core(s)
  const mainCore = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 14), coreMat);
  mainCore.position.set(0, -0.3, hullL / 2 + 0.6);
  group.add(mainCore);

  if (sectorId === 3) {
    // Eclipse Flagship additional flank prongs & upper spine
    [-4.2, 4.2].forEach((x) => {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 8.5), goldAccent);
      prong.position.set(x, 0.4, 4.2);
      group.add(prong);
    });
  }

  group.userData = { rotors, mainCore };
  return group;
}

const badgeTextureCache = new Map<PowerUpType, THREE.CanvasTexture>();

function getPowerUpBadgeTexture(type: PowerUpType, maxAnisotropy: number): THREE.CanvasTexture {
  const cached = badgeTextureCache.get(type);
  if (cached) return cached;

  const meta: Record<PowerUpType, { bg: string; fg: string; label: string }> = {
    LASER: { bg: '#0891b2', fg: '#ecfeff', label: 'L' },
    SHIELD: { bg: '#2563eb', fg: '#eff6ff', label: 'S' },
    SPREAD: { bg: '#ea580c', fg: '#fff7ed', label: 'W' },
    DHAIRYA: { bg: '#ca8a04', fg: '#fefce8', label: 'D' },
    BOMB: { bg: '#dc2626', fg: '#fef2f2', label: 'B' },
    REPAIR: { bg: '#16a34a', fg: '#f0fdf4', label: '+' },
  };

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = meta[type].bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.fillStyle = meta[type].fg;
  ctx.font = 'bold 76px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(meta[type].label, 64, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  badgeTextureCache.set(type, tex);
  return tex;
}

export function createPowerUpBeacon(type: PowerUpType, maxAnisotropy: number): THREE.Group {
  const colorMap: Record<PowerUpType, number> = {
    LASER: 0x22d3ee,
    SHIELD: 0x3b82f6,
    SPREAD: 0xf97316,
    DHAIRYA: 0xfacc15,
    BOMB: 0xef4444,
    REPAIR: 0x22c55e,
  };
  const group = new THREE.Group();

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1, 0),
    new THREE.MeshBasicMaterial({ color: colorMap[type] })
  );
  group.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.14, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.2 })
  );
  group.add(ring);

  const spriteMat = new THREE.SpriteMaterial({
    map: getPowerUpBadgeTexture(type, maxAnisotropy),
    transparent: true,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2.3, 2.3, 1);
  sprite.position.set(0, 2.3, 0);
  group.add(sprite);

  group.userData = { core, ring };
  return group;
}
