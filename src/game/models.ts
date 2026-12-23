import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getTerrainHeight } from './terrain';
import { TextureBundle } from './textures';
import { AnimalData, HuntingRifleId, ScopeOptionId, VehicleSpec } from './types';
import { VILLAGES } from './worldData';

function setShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

function makeWheel(
  radius: number,
  width: number,
  treadColor = 0x1a1c20,
  rimColor = 0xd4d4d8,
  rimMatOverride?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: treadColor, roughness: 0.88, metalness: 0.05 });
  const rubberCrownMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.92, metalness: 0.03 });
  const rimMat = rimMatOverride || new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.30, metalness: 0.78 });
  const boltMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.38, metalness: 0.86 });

  // Main rubber carcass + contoured rounded tread crown
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, width * 0.96, 24), tireMat);
  tire.rotation.z = Math.PI / 2;
  g.add(tire);

  const centerCrown = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width * 0.72, 24), rubberCrownMat);
  centerCrown.rotation.z = Math.PI / 2;
  g.add(centerCrown);

  // Sidewall shoulders / radial tire bulge rings
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.80, width * 0.145, 10, 22),
      tireMat
    );
    wall.rotation.y = Math.PI / 2;
    wall.position.x = s * (width * 0.35);
    g.add(wall);
  }

  // Sculpted angled chevron lug tread blocks around heavy wheels (tractors, combines, trucks, motoblocks)
  if (radius >= 0.42) {
    const lugs = radius >= 0.7 ? 16 : 12;
    const lugGeo = new THREE.BoxGeometry(width * 0.46, radius * 0.065, radius * 0.14);
    for (let i = 0; i < lugs; i++) {
      const ang = (i / lugs) * Math.PI * 2;
      for (const side of [-1, 1]) {
        const lug = new THREE.Mesh(lugGeo, rubberCrownMat);
        lug.position.set(
          side * width * 0.22,
          Math.sin(ang) * (radius * 0.995),
          Math.cos(ang) * (radius * 0.995)
        );
        lug.rotation.set(-ang, side * 0.38, 0);
        g.add(lug);
      }
    }
  } else {
    // Car/van circumferential tread ribs
    for (const rx of [-width * 0.22, 0, width * 0.22]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, 0.012, 6, 22), rubberCrownMat);
      rib.rotation.y = Math.PI / 2;
      rib.position.x = rx;
      g.add(rib);
    }
  }

  // Deep-dish metallic rim + outer bead lip
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.57, radius * 0.57, width * 1.01, 20),
    rimMat
  );
  rim.rotation.z = Math.PI / 2;
  g.add(rim);

  for (const s of [-1, 1]) {
    const bead = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.565, radius * 0.032, 8, 20), rimMat);
    bead.rotation.y = Math.PI / 2;
    bead.position.x = s * (width * 0.48);
    g.add(bead);
  }

  const innerDish = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.43, radius * 0.47, width * 0.92, 16),
    boltMat
  );
  innerDish.rotation.z = Math.PI / 2;
  g.add(innerDish);

  // Heavy planetary axle hub cap + lug nuts
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.20, radius * 0.23, width * 1.12, 12),
    boltMat
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const boltCount = radius >= 0.52 ? 8 : 5;
  const boltGeo = new THREE.CylinderGeometry(radius * 0.038, radius * 0.038, width * 1.08, 6);
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, rimMat);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0, Math.sin(a) * radius * 0.34, Math.cos(a) * radius * 0.34);
    g.add(bolt);
  }
  return g;
}

let cachedPlateMat: THREE.MeshStandardMaterial | null = null;
function getLicensePlateMaterial(): THREE.MeshStandardMaterial {
  if (cachedPlateMat) return cachedPlateMat;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 28, 34);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 34, 28, 30);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AE 1799 IH', 142, 34);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cachedPlateMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.25 });
  return cachedPlateMat;
}

export function buildTreeModel(variant: 'oak' | 'autumn' | 'pine' = 'oak'): THREE.Group {
  const g = new THREE.Group();
  if (variant === 'pine') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.26, 5.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.94 })
    );
    trunk.position.y = 2.7;
    g.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x2a4f29, roughness: 0.88 });
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1 - i * 0.36, 2.3, 8), pineMat);
      cone.position.y = 3.2 + i * 1.25;
      g.add(cone);
    }
  } else {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.3, 3.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.94 })
    );
    trunk.position.y = 1.7;
    g.add(trunk);

    const b1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.14, 1.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.94 })
    );
    b1.position.set(0.45, 3.2, 0.2);
    b1.rotation.z = -0.55;
    g.add(b1);

    const foliageColor = variant === 'autumn' ? 0xa3822f : 0x3b632d;
    const foliageMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.87 });
    const clusters: [number, number, number, number][] = [
      [0, 4.4, 0, 1.85],
      [1.0, 3.8, 0.6, 1.35],
      [-0.95, 3.9, -0.5, 1.4],
      [0.2, 5.2, -0.4, 1.25],
      [-0.4, 4.7, 0.85, 1.2],
    ];
    for (const [cx, cy, cz, r] of clusters) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), foliageMat);
      c.position.set(cx, cy, cz);
      g.add(c);
    }
  }
  setShadow(g, true, true);
  return g;
}

export function buildRealisticToolsSet(): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.25, metalness: 0.9 });
  const redHandleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.1 });
  const woodHandleMat = new THREE.MeshStandardMaterial({ color: 0x926239, roughness: 0.85 });

  // 1. Open-end Wrench (Гайковий ключ)
  const wrench = new THREE.Group();
  wrench.position.set(-0.6, 0.04, 0.1);
  const wBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.045), steelMat);
  const wJawL = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 10, Math.PI * 1.4), steelMat);
  wJawL.rotation.x = Math.PI / 2;
  wJawL.position.x = -0.19;
  const wJawR = wJawL.clone();
  wJawR.position.x = 0.19;
  wJawR.rotation.z = Math.PI;
  wrench.add(wBar, wJawL, wJawR);
  g.add(wrench);

  // 2. Hammer (Молоток)
  const hammer = new THREE.Group();
  hammer.position.set(0.05, 0.04, 0.15);
  hammer.rotation.y = 0.35;
  const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.36, 8), woodHandleMat);
  hHandle.rotation.z = Math.PI / 2;
  const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.14), steelMat);
  hHead.position.x = 0.16;
  hammer.add(hHandle, hHead);
  g.add(hammer);

  // 3. Screwdriver (Викрутка)
  const screw = new THREE.Group();
  screw.position.set(-0.15, 0.04, -0.18);
  screw.rotation.y = -0.25;
  const sHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.14, 8), redHandleMat);
  sHandle.rotation.z = Math.PI / 2;
  const sShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), steelMat);
  sShaft.rotation.z = Math.PI / 2;
  sShaft.position.x = 0.15;
  screw.add(sHandle, sShaft);
  g.add(screw);

  // 4. Hydraulic Jack (Домкрат) sitting beside workbench
  const jack = new THREE.Group();
  jack.position.set(0.75, 0.14, 0.0);
  const jBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.22), redHandleMat);
  jBase.position.y = -0.12;
  const jCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.24, 10), redHandleMat);
  const jRam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), steelMat);
  jRam.position.y = 0.16;
  jack.add(jBase, jCyl, jRam);
  g.add(jack);

  return g;
}

export function buildKolunModel(): THREE.Group {
  const axe = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3f, roughness: 0.84 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2f333a, roughness: 0.45, metalness: 0.82 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.22, metalness: 0.92 });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.82, 8), handleMat);
  handle.position.y = 0.41;
  axe.add(handle);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.029, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.9 }));
  grip.position.y = 0.08;
  axe.add(grip);

  // Heavy splitting maul wedge head (колун)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.16), ironMat);
  head.position.set(0, 0.78, -0.04);
  axe.add(head);

  const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.045, 0.12, 4), edgeMat);
  wedge.rotation.x = Math.PI / 2;
  wedge.rotation.z = Math.PI / 4;
  wedge.scale.set(0.65, 1.0, 1.35);
  wedge.position.set(0, 0.78, -0.14);
  axe.add(wedge);

  setShadow(axe, true, false);
  return axe;
}

export function buildPowerToolModel(
  kind: 'chainsaw' | 'esaw' | 'brushcutter' | 'grinder' | 'drill' | 'rotary' | 'impact' | 'impact_wrench' | 'washer' | 'knife' | 'shovel' | 'broom',
  colorHex: string,
  powerKind: 'petrol' | 'cord_220v' | 'battery' | 'manual',
  isUral = false
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.36,
    metalness: 0.14,
    clearcoat: 0.45,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.72, metalness: 0.22 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.92, metalness: 0.04 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd9dce0, roughness: 0.24, metalness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.26, metalness: 0.86 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.86 });

  if (kind === 'knife') {
    // Drop-point hunting/carving knife with walnut scales, brass bolster & curved steel blade
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.135), woodMat);
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 0.016), brassMat);
    bolster.position.set(0, 0, -0.072);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.056, 0.01), brassMat);
    guard.position.set(0, -0.004, -0.082);
    const rivet1 = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.025, 6), brassMat);
    rivet1.rotation.z = Math.PI / 2;
    rivet1.position.set(0, 0, -0.02);
    const rivet2 = rivet1.clone();
    rivet2.position.z = 0.035;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.145), steelMat);
    blade.position.set(0, 0.004, -0.155);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 4), steelMat);
    tip.rotation.x = -Math.PI / 2;
    tip.scale.set(0.25, 1, 1);
    tip.position.set(0, 0.005, -0.245);
    g.add(handle, bolster, guard, rivet1, rivet2, blade, tip);
    setShadow(g, true, false);
    return g;
  }

  if (kind === 'shovel' || kind === 'broom') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 1.18, 10), woodMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, -0.22);
    // Top D-grip handle
    const dStem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.06), darkMat);
    dStem.position.set(0, 0, 0.39);
    const dBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 8), bodyMat);
    dBar.rotation.z = Math.PI / 2;
    dBar.position.set(0, 0, 0.45);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.026, 0.14, 8), steelMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0, -0.78);
    g.add(shaft, dStem, dBar, collar);

    if (kind === 'shovel') {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.32), bodyMat);
      scoop.position.set(0, -0.02, -0.98);
      const lipL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.065, 0.31), bodyMat);
      lipL.position.set(-0.175, 0.01, -0.98);
      const lipR = lipL.clone();
      lipR.position.x = 0.175;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.04), steelMat);
      edge.position.set(0, -0.022, -1.14);
      g.add(scoop, lipL, lipR, edge);
    } else {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.07), woodMat);
      block.position.set(0, -0.02, -0.85);
      const bristlesMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.96 });
      for (let i = -3; i <= 3; i++) {
        const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.042, 0.16), bristlesMat);
        tuft.position.set(i * 0.048, -0.032, -0.95);
        tuft.rotation.y = i * -0.045;
        g.add(tuft);
      }
      g.add(block);
    }
    setShadow(g, true, false);
    return g;
  }

  if (kind === 'brushcutter') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.42, 10), steelMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, -0.02, -0.36);
    const harnessRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 6, 10), darkMat);
    harnessRing.position.set(0, 0.012, -0.02);
    // Bullhorn bike handles with rubber grips + throttle trigger
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), darkMat);
    stem.position.set(0, 0.04, -0.14);
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8), steelMat);
    barL.rotation.z = Math.PI / 2;
    barL.rotation.y = 0.25;
    barL.position.set(-0.16, 0.1, -0.16);
    const barR = barL.clone();
    barR.rotation.y = -0.25;
    barR.position.x = 0.16;
    const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), rubberMat);
    gripL.rotation.x = Math.PI / 2;
    gripL.position.set(-0.31, 0.1, -0.21);
    const gripR = gripL.clone();
    gripR.position.x = 0.31;
    // Lower bevel gearbox + curved shield + cutting disc
    const gearHead = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 10), steelMat);
    gearHead.position.set(0, -0.04, -1.06);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.055, 16, 1, false, 0, Math.PI), bodyMat);
    shield.position.set(0, -0.05, -1.06);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.008, 16), steelMat);
    disc.position.set(0, -0.09, -1.06);
    const discHub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), darkMat);
    discHub.position.set(0, -0.092, -1.06);
    g.userData.spinPart = disc;

    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.17, 0.24), bodyMat);
    motor.position.set(0, 0.02, 0.32);
    g.add(shaft, harnessRing, stem, barL, barR, gripL, gripR, gearHead, shield, disc, discHub, motor);

    if (powerKind === 'petrol') {
      const tank = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.085, 0.17),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 })
      );
      tank.position.set(0, -0.085, 0.32);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 8), darkMat);
      cap.position.set(-0.05, -0.085, 0.41);
      cap.rotation.x = Math.PI / 2;
      const muffler = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.11), darkMat);
      muffler.position.set(0.12, 0.03, 0.32);
      const pullGrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 0.022), rubberMat);
      pullGrip.position.set(-0.11, 0.03, 0.32);
      g.add(tank, cap, muffler, pullGrip);
    } else if (powerKind === 'battery') {
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.14), darkMat);
      bat.position.set(0, 0.08, 0.46);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.015, 0.015),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.2 })
      );
      led.position.set(0, 0.135, 0.46);
      g.add(bat, led);
    } else if (powerKind === 'cord_220v') {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.09, 8), rubberMat);
      boot.position.set(0, -0.08, 0.43);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.42, 6), darkMat);
      cord.rotation.x = Math.PI / 3;
      cord.position.set(0, -0.18, 0.56);
      g.add(boot, cord);
    }
    setShadow(g, true, false);
    return g;
  }

  if (kind === 'washer') {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.15, 0.062), rubberMat);
    grip.position.set(0, -0.08, 0.05);
    grip.rotation.x = 0.24;
    const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.095, 0.27), bodyMat);
    gunBody.position.set(0, 0.015, -0.03);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.09, 0.02), darkMat);
    guard.position.set(0, -0.075, -0.06);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.035), bodyMat);
    trigger.position.set(0, -0.05, 0.0);
    const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.58, 10), steelMat);
    lance.rotation.x = Math.PI / 2;
    lance.position.set(0, 0.02, -0.44);
    const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.055, 8), brassMat);
    coupler.rotation.x = Math.PI / 2;
    coupler.position.set(0, 0.02, -0.18);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.013, 0.08, 10), darkMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.02, -0.75);
    const hoseTail = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 6), darkMat);
    hoseTail.rotation.x = 0.35;
    hoseTail.position.set(0, -0.19, 0.09);

    const sprayGroup = new THREE.Group();
    sprayGroup.position.set(0, 0.02, -0.79);
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sprayCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.8, 12, 1, true), jetMat);
    sprayCone.rotation.x = Math.PI / 2;
    sprayCone.position.z = -1.9;
    const coreStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.075, 4.4, 8),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.68, depthWrite: false })
    );
    coreStream.rotation.x = Math.PI / 2;
    coreStream.position.z = -2.2;
    sprayGroup.add(sprayCone, coreStream);
    sprayGroup.visible = false;
    g.userData.sprayNode = sprayGroup;

    g.add(grip, gunBody, guard, trigger, lance, coupler, nozzle, hoseTail, sprayGroup);
    setShadow(g, true, false);
    return g;
  }

  if (kind === 'chainsaw' || kind === 'esaw') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.33), bodyMat);
    const topCover = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.26), kind === 'esaw' ? darkMat : bodyMat);
    topCover.position.set(0, 0.1, 0.01);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.088, isUral ? 0.56 : 0.48), steelMat);
    bar.position.set(0.048, -0.02, isUral ? -0.4 : -0.36);
    const chainEdge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.104, isUral ? 0.54 : 0.46), darkMat);
    chainEdge.position.set(0.048, -0.02, isUral ? -0.4 : -0.36);
    const barTip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 10), steelMat);
    barTip.rotation.z = Math.PI / 2;
    barTip.position.set(0.048, -0.02, isUral ? -0.68 : -0.6);
    const topHandle = new THREE.Mesh(
      new THREE.TorusGeometry(isUral ? 0.145 : 0.11, 0.013, 8, 14, Math.PI),
      darkMat
    );
    topHandle.position.set(0, isUral ? 0.14 : 0.085, -0.06);
    const rearHandle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.16), rubberMat);
    rearHandle.position.set(0, -0.03, 0.21);
    const brakeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.018), darkMat);
    brakeGuard.position.set(0, 0.09, -0.17);
    brakeGuard.rotation.x = 0.2;
    const muffler = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.1), darkMat);
    muffler.position.set(0.1, -0.01, -0.09);
    g.add(body, topCover, bar, chainEdge, barTip, topHandle, rearHandle, brakeGuard, muffler);

    if (powerKind === 'petrol') {
      const capFuel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), darkMat);
      capFuel.rotation.z = Math.PI / 2;
      capFuel.position.set(-0.095, -0.03, 0.08);
      const capOil = capFuel.clone();
      capOil.position.z = -0.05;
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.024), rubberMat);
      pull.position.set(-0.11, 0.04, 0.03);
      g.add(capFuel, capOil, pull);
    } else if (powerKind === 'battery') {
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.13), darkMat);
      bat.position.set(0, 0.05, 0.2);
      g.add(bat);
    } else if (powerKind === 'cord_220v') {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), darkMat);
      cord.rotation.x = Math.PI / 3;
      cord.position.set(0, -0.09, 0.28);
      g.add(cord);
    }
  } else if (kind === 'grinder') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.32, 12), bodyMat);
    body.rotation.x = Math.PI / 2;
    const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.06, 10), rubberMat);
    rearCap.rotation.x = Math.PI / 2;
    rearCap.position.set(0, 0, 0.15);
    const gearHead = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.075, 12), steelMat);
    gearHead.position.set(0, 0, -0.17);
    const sideHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.15, 8), rubberMat);
    sideHandle.rotation.z = Math.PI / 2;
    sideHandle.position.set(-0.11, 0, -0.16);
    const guard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.032, 16, 1, false, Math.PI * 0.15, Math.PI * 1.15),
      darkMat
    );
    guard.position.set(0, -0.042, -0.17);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.008, 18), new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.78 }));
    disc.position.set(0, -0.058, -0.17);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.018, 8), steelMat);
    flange.position.set(0, -0.061, -0.17);
    g.add(body, rearCap, gearHead, sideHandle, guard, disc, flange);
    g.userData.spinPart = disc;
    if (powerKind === 'battery') {
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.12), darkMat);
      bat.position.set(0, -0.04, 0.2);
      g.add(bat);
    } else if (powerKind === 'cord_220v') {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.25, 6), darkMat);
      cord.rotation.x = 0.6;
      cord.position.set(0, -0.06, 0.26);
      g.add(cord);
    }
  } else {
    // Drill / Impact / Impact Wrench / Rotary Hammer (distinct proportions & nose!)
    const isRotary = kind === 'rotary';
    const isWrench = kind === 'impact_wrench';
    const isImpact = kind === 'impact';
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.145, 0.064), rubberMat);
    grip.position.set(0, -0.08, 0.04);
    grip.rotation.x = 0.2;
    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(isRotary ? 0.078 : 0.068, isRotary ? 0.1 : 0.082, isRotary ? 0.36 : isImpact ? 0.17 : 0.23),
      bodyMat
    );
    upper.position.set(0, 0.022, isRotary ? -0.04 : -0.02);
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.036, isWrench ? 0.06 : 0.042, 12),
      darkMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.022, isRotary ? -0.22 : isImpact ? -0.1 : -0.13);
    const chuck = new THREE.Mesh(
      new THREE.CylinderGeometry(isWrench ? 0.019 : isRotary ? 0.021 : 0.024, isWrench ? 0.024 : 0.029, isRotary ? 0.15 : isWrench ? 0.08 : 0.065, 12),
      steelMat
    );
    chuck.rotation.x = Math.PI / 2;
    chuck.position.set(0, 0.022, isRotary ? -0.29 : isImpact ? -0.135 : -0.17);
    g.add(grip, upper, collar, chuck);

    if (isRotary) {
      const sideH = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8), rubberMat);
      sideH.position.set(0, -0.085, -0.2);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 6), steelMat);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(0.035, -0.03, -0.24);
      const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), steelMat);
      bit.rotation.x = Math.PI / 2;
      bit.position.set(0, 0.022, -0.44);
      g.add(sideH, rod, bit);
    } else if (isWrench) {
      const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.048, 6), darkMat);
      socket.rotation.x = Math.PI / 2;
      socket.position.set(0, 0.022, -0.22);
      g.add(socket);
    } else {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.012, 0.01),
        new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 1.4 })
      );
      led.position.set(0, -0.015, -0.08);
      g.add(led);
    }

    if (powerKind === 'battery') {
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.12), darkMat);
      bat.position.set(0, -0.165, 0.055);
      const accent = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.015, 0.122), bodyMat);
      accent.position.set(0, -0.145, 0.055);
      g.add(bat, accent);
    }
  }

  setShadow(g, true, false);
  return g;
}

export function buildHuntingRifleModel(
  rifleId: HuntingRifleId = 'mosin',
  attachments?: {
    scope?: ScopeOptionId;
    dovetailMounted?: boolean;
    suppressorMounted?: boolean;
    bipodMounted?: boolean;
  }
): THREE.Group {
  const g = new THREE.Group();
  const scopeChoice: ScopeOptionId = attachments?.scope ?? 'iron';
  const isModernBlack = rifleId === 'ar15' || rifleId === 'savage308' || rifleId === 'saiga' || rifleId === 'ak74';
  const stockColor =
    rifleId === 'scar'
      ? 0xb59b71
      : isModernBlack
      ? 0x202327
      : rifleId === 'aksu' || rifleId === 'sks'
      ? 0x9c6434
      : rifleId === 'toz34'
      ? 0x5c361e
      : 0x6b4226;
  const stockMat = new THREE.MeshStandardMaterial({ color: stockColor, roughness: isModernBlack ? 0.52 : 0.78 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.28, metalness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.3, metalness: 0.85 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.5 });
  const fiberBeadMat = new THREE.MeshStandardMaterial({
    color: 0x84cc16,
    emissive: 0x65a30d,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });

  if (rifleId === 'bow') {
    const limb = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.018, 6, 18, Math.PI * 0.88),
      new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.68 })
    );
    limb.rotation.z = Math.PI * 0.56;
    limb.rotation.y = Math.PI / 2;
    limb.position.set(0, 0.02, -0.22);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.82, 5), steelMat);
    string.position.set(0, 0.02, -0.02);
    const arrowGroup = new THREE.Group();
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.68, 6), steelMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.03, -0.32);
    const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.06), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    fletch.position.set(0, 0.03, 0.0);
    arrowGroup.add(arrow, fletch);
    const sightRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0025, 6, 16), barrelMat);
    sightRing.position.set(0, 0.052, -0.28);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 6, 6), fiberBeadMat);
    pin.position.set(0, 0.052, -0.28);
    g.add(limb, string, arrowGroup, sightRing, pin);
    g.userData.magNode = arrowGroup;
    return g;
  }

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.092, 0.42), stockMat);
  stock.position.set(0, -0.032, 0.16);
  const forestock = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, 0.058, rifleId === 'aksu' || rifleId === 'toz34' ? 0.24 : 0.38),
    rifleId === 'ak74' || rifleId === 'scar' ? stockMat : new THREE.MeshStandardMaterial({ color: 0x8a562c, roughness: 0.78 })
  );
  forestock.position.set(0, -0.01, -0.2);
  g.add(stock, forestock);

  let muzzleZ = -0.68;

  // Rear U-notch sight (цілик) & front post/bead (мушка) aligned dead-center at y = 0.052
  const addIronSights = (rearZ: number, frontZ: number) => {
    const rearBase = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.01, 0.022), barrelMat);
    rearBase.position.set(0, 0.041, rearZ);
    const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.018), barrelMat);
    rearL.position.set(-0.0085, 0.051, rearZ);
    const rearR = rearL.clone();
    rearR.position.x = 0.0085;
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.016, 0.012), barrelMat);
    frontPost.position.set(0, 0.043, frontZ);
    const frontBead = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 8, 8), fiberBeadMat);
    frontBead.position.set(0, 0.052, frontZ);
    g.add(rearBase, rearL, rearR, frontPost, frontBead);
  };

  if (rifleId === 'toz34') {
    const barrelPivot = new THREE.Group();
    barrelPivot.position.set(0, 0.01, -0.05);
    const upperB = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.74, 10), barrelMat);
    upperB.rotation.x = Math.PI / 2;
    upperB.position.set(0, 0.022, -0.29);
    const lowerB = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.74, 10), barrelMat);
    lowerB.rotation.x = Math.PI / 2;
    lowerB.position.set(0, -0.002, -0.29);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.006, 0.68), barrelMat);
    rib.position.set(0, 0.036, -0.29);
    const frontBead = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), fiberBeadMat);
    frontBead.position.set(0, 0.042, -0.63);
    barrelPivot.add(upperB, lowerB, rib, frontBead);

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.16), steelMat);
    receiver.position.set(0, 0.012, -0.01);
    const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.01, 0.016), steelMat);
    rearL.position.set(-0.008, 0.049, -0.05);
    const rearR = rearL.clone();
    rearR.position.x = 0.008;
    g.add(barrelPivot, receiver, rearL, rearR);
    g.userData.barrelPivot = barrelPivot;
    muzzleZ = -0.68;
  } else {
    const isAKFamily = rifleId === 'ak74' || rifleId === 'aksu' || rifleId === 'saiga';
    const isARFamily = rifleId === 'ar15' || rifleId === 'scar';
    const barrelLen =
      rifleId === 'aksu' ? 0.44 : rifleId === 'savage308' ? 0.82 : rifleId === 'mosin' ? 0.84 : isAKFamily || isARFamily ? 0.64 : 0.68;
    const barrelCenterZ = -0.32 - (barrelLen - 0.68) * 0.4;
    muzzleZ = barrelCenterZ - barrelLen / 2;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, barrelLen, 10), barrelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.025, barrelCenterZ);
    g.add(barrel);

    if (isAKFamily) {
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.24), barrelMat);
      receiver.position.set(0, 0.01, -0.05);
      const bananaMag = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.16, 0.075),
        new THREE.MeshStandardMaterial({ color: rifleId === 'ak74' ? 0x993e1f : 0x1f2328, roughness: 0.6 })
      );
      bananaMag.position.set(0, -0.095, -0.11);
      bananaMag.rotation.x = 0.24;
      const dovetailRail = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.12), steelMat);
      dovetailRail.position.set(-0.028, 0.02, -0.04);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.044), stockMat);
      grip.position.set(0, -0.068, 0.02);
      grip.rotation.x = -0.3;
      g.add(receiver, bananaMag, dovetailRail, grip);
      g.userData.magNode = bananaMag;
    } else if (isARFamily) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.082, 0.30), stockMat);
      upper.position.set(0, 0.018, -0.08);
      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.062, 0.28), stockMat);
      handguard.position.set(0, 0.022, -0.36);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.072), barrelMat);
      mag.position.set(0, -0.085, -0.14);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.11, 0.045), barrelMat);
      grip.position.set(0, -0.065, 0.01);
      grip.rotation.x = -0.32;
      g.add(upper, handguard, mag, grip);
      g.userData.magNode = mag;
    } else if (rifleId === 'sks') {
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.08, 0.11), barrelMat);
      mag.position.set(0, -0.055, -0.08);
      g.add(mag);
      g.userData.magNode = mag;
    } else if (rifleId === 'savage308') {
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.09), barrelMat);
      mag.position.set(0, -0.06, -0.06);
      const boltKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 6), steelMat);
      boltKnob.rotation.z = Math.PI / 2;
      boltKnob.position.set(0.035, 0.025, 0.02);
      g.add(mag, boltKnob);
      g.userData.magNode = mag;
    } else {
      const boltHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 6), steelMat);
      boltHandle.rotation.z = Math.PI / 2.4;
      boltHandle.position.set(0.03, 0.022, 0.01);
      g.add(boltHandle);
    }

    addIronSights(-0.05, muzzleZ + 0.04);

    if (attachments?.dovetailMounted) {
      const dtMount = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.052, 0.14), steelMat);
      dtMount.position.set(-0.03, 0.044, -0.04);
      const dtTop = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.01, 0.16), steelMat);
      dtTop.position.set(-0.012, 0.066, -0.04);
      g.add(dtMount, dtTop);
    }

    if (scopeChoice === 'holo') {
      const holoGroup = new THREE.Group();
      const holoBase = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.065), barrelMat);
      holoBase.position.set(0, 0.058, -0.06);
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.034, 0.026), barrelMat);
      frameL.position.set(-0.016, 0.078, -0.06);
      const frameR = frameL.clone();
      frameR.position.x = 0.016;
      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.004, 0.026), barrelMat);
      frameTop.position.set(0, 0.095, -0.06);
      const holoGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.028, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
      );
      holoGlass.position.set(0, 0.078, -0.06);
      const redDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.0022, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      redDot.position.set(0, 0.078, -0.058);
      holoGroup.add(holoBase, frameL, frameR, frameTop, holoGlass, redDot);
      g.add(holoGroup);
      g.userData.scopeNode = holoGroup;
    } else if (scopeChoice !== 'iron') {
      const scopeRadius = scopeChoice === 'x12' || rifleId === 'savage308' || rifleId === 'scar' ? 0.027 : rifleId === 'mosin' ? 0.023 : 0.019;
      const scopeLen = scopeChoice === 'x12' ? 0.36 : scopeChoice === 'x8' ? 0.31 : 0.25;
      const scopeGroup = new THREE.Group();
      const mountRing1 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.02), barrelMat);
      mountRing1.position.set(0, 0.056, -0.01);
      const mountRing2 = mountRing1.clone();
      mountRing2.position.z = -0.11;
      const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(scopeRadius, scopeRadius * 0.92, scopeLen, 10), barrelMat);
      scopeTube.rotation.x = Math.PI / 2;
      scopeTube.position.set(0, 0.082, -0.06);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(scopeRadius * 0.88, scopeRadius * 0.88, 0.01, 10), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.082, -0.06 + scopeLen / 2);
      scopeGroup.add(mountRing1, mountRing2, scopeTube, lens);
      g.add(scopeGroup);
      g.userData.scopeNode = scopeGroup;
    }
  }

  // Optional Tactile Attachments: Suppressor & Bipod
  if (attachments?.suppressorMounted && rifleId !== 'toz34') {
    const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.19, 12), barrelMat);
    supp.rotation.x = Math.PI / 2;
    supp.position.set(0, 0.025, muzzleZ - 0.085);
    g.add(supp);
  }

  if (attachments?.bipodMounted) {
    const bipodBase = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.026, 0.05), steelMat);
    bipodBase.position.set(0, -0.042, -0.34);
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 6), barrelMat);
    legL.position.set(-0.048, -0.085, -0.25);
    legL.rotation.x = 1.25;
    legL.rotation.z = 0.18;
    const legR = legL.clone();
    legR.position.x = 0.048;
    legR.rotation.z = -0.18;
    g.add(bipodBase, legL, legR);
  }

  return g;
}

export type WildAnimalSpecies = 'boar' | 'deer' | 'hare' | 'fox' | 'wolf' | 'duck' | 'goose' | 'pheasant';

function prepGeoForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (g.getAttribute('uv')) g.deleteAttribute('uv');
  if (g.getAttribute('tangent')) g.deleteAttribute('tangent');
  return g;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts.map(prepGeoForMerge), false);
  parts.forEach((p) => p.dispose());
  if (!merged) {
    return new THREE.BoxGeometry(0.4, 0.4, 0.8);
  }
  merged.computeVertexNormals();
  return merged;
}

function makePart(geo: THREE.BufferGeometry, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): THREE.BufferGeometry {
  geo.scale(sx, sy, sz);
  if (rx) geo.rotateX(rx);
  if (ry) geo.rotateY(ry);
  if (rz) geo.rotateZ(rz);
  geo.translate(px, py, pz);
  return geo;
}

/**
 * Generates anatomically recognizable merged BufferGeometries for InstancedMesh herds (1,080+ animals).
 * Returns separate `body` (tinted per instance), `head`, optional `accent`, and optional `wingL`/`wingR` for flying birds.
 */
export function createInstancedAnimalGeometries(
  species: 'boar' | 'duck' | 'fox' | 'wolf' | 'hare' | 'pheasant'
): {
  body: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  accent?: THREE.BufferGeometry;
  wing?: THREE.BufferGeometry; // pivoted at wing root (x=0) so L/R mirror cleanly
  wingPivotX?: number;
  wingPivotY?: number;
  wingPivotZ?: number;
} {
  if (species === 'boar') {
    const body = mergeParts([
      // Barrel chest & muscular shoulders sloping to compact rump
      makePart(new THREE.SphereGeometry(0.32, 9, 7), 0, 0.56, 0.24, 0, 0, 0, 0.92, 0.95, 1.32),
      makePart(new THREE.SphereGeometry(0.28, 9, 7), 0, 0.50, -0.26, 0, 0, 0, 0.88, 0.86, 1.18),
      makePart(new THREE.SphereGeometry(0.24, 8, 6), 0, 0.62, 0.52, -0.18, 0, 0, 0.86, 0.92, 0.95), // thick neck/hump
      // 4 sturdy tapered legs
      makePart(new THREE.CylinderGeometry(0.068, 0.042, 0.44, 6), -0.18, 0.22, 0.36, 0.08),
      makePart(new THREE.CylinderGeometry(0.068, 0.042, 0.44, 6), 0.18, 0.22, 0.36, 0.08),
      makePart(new THREE.CylinderGeometry(0.072, 0.042, 0.44, 6), -0.18, 0.22, -0.34, -0.1),
      makePart(new THREE.CylinderGeometry(0.072, 0.042, 0.44, 6), 0.18, 0.22, -0.34, -0.1),
      // Short curled tail
      makePart(new THREE.CylinderGeometry(0.022, 0.015, 0.22, 5), 0, 0.56, -0.62, -0.65),
    ]);
    const head = mergeParts([
      // Tapered boar head + wedge snout + pointed ears
      makePart(new THREE.SphereGeometry(0.19, 8, 6), 0, 0.56, 0.72, 0, 0, 0, 0.86, 0.82, 1.15),
      makePart(new THREE.CylinderGeometry(0.07, 0.125, 0.28, 7), 0, 0.48, 0.96, Math.PI / 2 + 0.18),
      makePart(new THREE.ConeGeometry(0.055, 0.16, 5), -0.11, 0.72, 0.66, -0.25, 0, 0.35),
      makePart(new THREE.ConeGeometry(0.055, 0.16, 5), 0.11, 0.72, 0.66, -0.25, 0, -0.35),
    ]);
    const accent = mergeParts([
      // Curved ivory tusks + dark bristle ridge along spine
      makePart(new THREE.ConeGeometry(0.024, 0.16, 5), -0.09, 0.47, 1.00, 0.45, 0, 0.55),
      makePart(new THREE.ConeGeometry(0.024, 0.16, 5), 0.09, 0.47, 1.00, 0.45, 0, -0.55),
      makePart(new THREE.BoxGeometry(0.08, 0.10, 0.68), 0, 0.85, 0.18, -0.1),
    ]);
    return { body, head, accent };
  }

  if (species === 'wolf') {
    const body = mergeParts([
      // Deep athletic chest + tucked waist + haunches
      makePart(new THREE.SphereGeometry(0.24, 9, 7), 0, 0.64, 0.24, 0, 0, 0, 0.86, 0.96, 1.38),
      makePart(new THREE.SphereGeometry(0.20, 8, 6), 0, 0.62, -0.28, 0, 0, 0, 0.82, 0.86, 1.32),
      makePart(new THREE.CylinderGeometry(0.11, 0.16, 0.36, 7), 0, 0.74, 0.52, 0.52), // muscular neck
      // 4 long wolf legs + paws
      makePart(new THREE.CylinderGeometry(0.054, 0.034, 0.56, 6), -0.14, 0.28, 0.36, 0.05),
      makePart(new THREE.CylinderGeometry(0.054, 0.034, 0.56, 6), 0.14, 0.28, 0.36, 0.05),
      makePart(new THREE.CylinderGeometry(0.062, 0.034, 0.58, 6), -0.14, 0.29, -0.36, -0.09),
      makePart(new THREE.CylinderGeometry(0.062, 0.034, 0.58, 6), 0.14, 0.29, -0.36, -0.09),
      makePart(new THREE.BoxGeometry(0.075, 0.04, 0.12), -0.14, 0.02, 0.40),
      makePart(new THREE.BoxGeometry(0.075, 0.04, 0.12), 0.14, 0.02, 0.40),
      makePart(new THREE.BoxGeometry(0.075, 0.04, 0.12), -0.14, 0.02, -0.32),
      makePart(new THREE.BoxGeometry(0.075, 0.04, 0.12), 0.14, 0.02, -0.32),
    ]);
    const head = mergeParts([
      makePart(new THREE.SphereGeometry(0.145, 8, 6), 0, 0.85, 0.68, 0, 0, 0, 0.92, 0.84, 1.15),
      makePart(new THREE.CylinderGeometry(0.048, 0.088, 0.24, 6), 0, 0.80, 0.88, Math.PI / 2 + 0.08), // muzzle
      makePart(new THREE.ConeGeometry(0.048, 0.16, 5), -0.09, 0.99, 0.64, -0.12, 0, 0.18), // pointed ears
      makePart(new THREE.ConeGeometry(0.048, 0.16, 5), 0.09, 0.99, 0.64, -0.12, 0, -0.18),
    ]);
    const accent = mergeParts([
      // Bushy drooping wolf tail + dark dorsal ruff
      makePart(new THREE.ConeGeometry(0.085, 0.56, 7), 0, 0.50, -0.78, -2.15),
      makePart(new THREE.BoxGeometry(0.14, 0.05, 0.56), 0, 0.86, 0.16),
    ]);
    return { body, head, accent };
  }

  if (species === 'fox') {
    const body = mergeParts([
      makePart(new THREE.SphereGeometry(0.175, 9, 7), 0, 0.42, 0.14, 0, 0, 0, 0.84, 0.84, 1.55),
      makePart(new THREE.SphereGeometry(0.155, 8, 6), 0, 0.41, -0.22, 0, 0, 0, 0.86, 0.82, 1.2),
      makePart(new THREE.CylinderGeometry(0.08, 0.12, 0.28, 7), 0, 0.50, 0.38, 0.62), // slender neck
      // Slender dark-stocking legs
      makePart(new THREE.CylinderGeometry(0.036, 0.025, 0.38, 6), -0.10, 0.19, 0.24, 0.04),
      makePart(new THREE.CylinderGeometry(0.036, 0.025, 0.38, 6), 0.10, 0.19, 0.24, 0.04),
      makePart(new THREE.CylinderGeometry(0.042, 0.025, 0.40, 6), -0.10, 0.20, -0.24, -0.08),
      makePart(new THREE.CylinderGeometry(0.042, 0.025, 0.40, 6), 0.10, 0.20, -0.24, -0.08),
      // Bushy russet tail base
      makePart(new THREE.SphereGeometry(0.095, 7, 6), 0, 0.37, -0.58, 0.2, 0, 0, 0.9, 0.9, 2.3),
    ]);
    const head = mergeParts([
      makePart(new THREE.SphereGeometry(0.115, 8, 6), 0, 0.58, 0.52, 0, 0, 0, 0.95, 0.82, 1.1),
      makePart(new THREE.ConeGeometry(0.068, 0.20, 6), 0, 0.54, 0.69, Math.PI / 2 + 0.06), // sharp fox snout
      makePart(new THREE.ConeGeometry(0.042, 0.15, 5), -0.072, 0.70, 0.48, -0.12, 0, 0.22),
      makePart(new THREE.ConeGeometry(0.042, 0.15, 5), 0.072, 0.70, 0.48, -0.12, 0, -0.22),
    ]);
    const accent = mergeParts([
      // Iconic white tail tip + white chest bib
      makePart(new THREE.SphereGeometry(0.078, 7, 6), 0, 0.33, -0.82, 0.15, 0, 0, 0.85, 0.82, 1.55),
      makePart(new THREE.SphereGeometry(0.095, 6, 5), 0, 0.37, 0.36, 0, 0, 0, 0.9, 1.1, 0.65),
    ]);
    return { body, head, accent };
  }

  if (species === 'hare') {
    const body = mergeParts([
      makePart(new THREE.SphereGeometry(0.16, 9, 7), 0, 0.22, -0.06, 0.18, 0, 0, 0.86, 0.92, 1.38),
      makePart(new THREE.SphereGeometry(0.125, 8, 6), 0, 0.27, 0.14, 0, 0, 0, 0.84, 0.88, 1.05),
      // Powerful folded hind legs
      makePart(new THREE.SphereGeometry(0.085, 7, 6), -0.105, 0.12, -0.14, 0.2, 0, 0, 0.62, 0.78, 1.65),
      makePart(new THREE.SphereGeometry(0.085, 7, 6), 0.105, 0.12, -0.14, 0.2, 0, 0, 0.62, 0.78, 1.65),
      // Front legs
      makePart(new THREE.CylinderGeometry(0.026, 0.020, 0.22, 5), -0.065, 0.11, 0.18, 0.1),
      makePart(new THREE.CylinderGeometry(0.026, 0.020, 0.22, 5), 0.065, 0.11, 0.18, 0.1),
    ]);
    const head = mergeParts([
      makePart(new THREE.SphereGeometry(0.095, 8, 6), 0, 0.37, 0.26, 0, 0, 0, 0.86, 0.86, 1.15),
      // Long swept-back hare ears
      makePart(new THREE.BoxGeometry(0.042, 0.24, 0.028), -0.045, 0.52, 0.18, -0.45, 0, 0.12),
      makePart(new THREE.BoxGeometry(0.042, 0.24, 0.028), 0.045, 0.52, 0.18, -0.45, 0, -0.12),
    ]);
    const accent = mergeParts([
      // Fluffy white cottontail
      makePart(new THREE.SphereGeometry(0.062, 7, 6), 0, 0.22, -0.30),
    ]);
    return { body, head, accent };
  }

  if (species === 'pheasant') {
    const body = mergeParts([
      makePart(new THREE.SphereGeometry(0.165, 9, 7), 0, 0.28, 0, 0.22, 0, 0, 0.78, 0.76, 1.38),
      makePart(new THREE.CylinderGeometry(0.022, 0.018, 0.22, 5), -0.06, 0.11, -0.02),
      makePart(new THREE.CylinderGeometry(0.022, 0.018, 0.22, 5), 0.06, 0.11, -0.02),
      makePart(new THREE.BoxGeometry(0.06, 0.018, 0.09), -0.06, 0.01, 0.01),
      makePart(new THREE.BoxGeometry(0.06, 0.018, 0.09), 0.06, 0.01, 0.01),
    ]);
    const head = mergeParts([
      // Iridescent green/teal neck & head + pale beak
      makePart(new THREE.CylinderGeometry(0.048, 0.068, 0.22, 7), 0, 0.41, 0.17, 0.35),
      makePart(new THREE.SphereGeometry(0.068, 8, 6), 0, 0.52, 0.22),
      makePart(new THREE.ConeGeometry(0.024, 0.085, 5), 0, 0.51, 0.30, Math.PI / 2),
    ]);
    const accent = mergeParts([
      // Long streaming barred copper tail
      makePart(new THREE.ConeGeometry(0.062, 0.68, 6), 0, 0.28, -0.50, -Math.PI / 2 - 0.14, 0, 0, 1.0, 1.0, 0.45),
    ]);
    // Flat feathered wing extending along +X from root x=0
    const wing = mergeParts([
      makePart(new THREE.BoxGeometry(0.36, 0.028, 0.22), 0.18, 0, 0, 0, 0, 0),
      makePart(new THREE.BoxGeometry(0.18, 0.022, 0.16), 0.40, -0.01, -0.04, 0, -0.22, -0.08),
    ]);
    return { body, head, accent, wing, wingPivotX: 0.11, wingPivotY: 0.33, wingPivotZ: 0.02 };
  }

  // Default: 'duck' (realistic mallard silhouette with curved neck, broad bill, tail & flapping wings!)
  const body = mergeParts([
    makePart(new THREE.SphereGeometry(0.20, 9, 7), 0, 0.20, 0, 0.08, 0, 0, 0.84, 0.68, 1.48),
    makePart(new THREE.ConeGeometry(0.12, 0.22, 7), 0, 0.24, -0.32, -Math.PI / 2 + 0.35, 0, 0, 1.0, 1.0, 0.55), // upturned tail
  ]);
  const head = mergeParts([
    makePart(new THREE.CylinderGeometry(0.046, 0.068, 0.24, 7), 0, 0.34, 0.22, 0.38),
    makePart(new THREE.SphereGeometry(0.075, 8, 6), 0, 0.44, 0.29, 0, 0, 0, 0.88, 0.92, 1.12),
  ]);
  const accent = mergeParts([
    // Broad flat orange/yellow duck bill + webbed feet tucked underneath
    makePart(new THREE.BoxGeometry(0.062, 0.028, 0.13), 0, 0.42, 0.40, 0.08),
    makePart(new THREE.BoxGeometry(0.055, 0.018, 0.08), -0.075, 0.04, 0.0),
    makePart(new THREE.BoxGeometry(0.055, 0.018, 0.08), 0.075, 0.04, 0.0),
  ]);
  // Swept mallard wing extending along +X from pivot x=0
  const wing = mergeParts([
    makePart(new THREE.BoxGeometry(0.38, 0.028, 0.22), 0.19, 0, 0, 0, -0.1, 0),
    makePart(new THREE.BoxGeometry(0.28, 0.022, 0.15), 0.46, -0.01, -0.06, 0, -0.32, -0.06),
  ]);
  return { body, head, accent, wing, wingPivotX: 0.14, wingPivotY: 0.26, wingPivotZ: 0.02 };
}

export type DecorativeBirdKind = 'stork' | 'gull' | 'swallow';

/**
 * High-detail instanced geometries for atmospheric soaring 3D birds (Storks, River Gulls, Steppe Swallows).
 * Wing geometries pivot cleanly at x=0 so left/right wings flap smoothly without allocations.
 */
export function createDecorativeBirdGeometries(kind: DecorativeBirdKind): {
  body: THREE.BufferGeometry;
  accent: THREE.BufferGeometry;
  wing: THREE.BufferGeometry;
  wingPivotX: number;
  wingPivotY: number;
  wingPivotZ: number;
} {
  const makePart = (
    geo: THREE.BufferGeometry,
    px = 0,
    py = 0,
    pz = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ): THREE.BufferGeometry => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
    if (rx !== 0) g.rotateX(rx);
    if (ry !== 0) g.rotateY(ry);
    if (rz !== 0) g.rotateZ(rz);
    g.translate(px, py, pz);
    g.deleteAttribute('uv');
    return g;
  };
  const mergeParts = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    merged.computeVertexNormals();
    return merged;
  };

  if (kind === 'stork') {
    // Білий лелека (White Stork): long extended neck, red legs trailing behind, broad soaring wings
    const body = mergeParts([
      makePart(new THREE.SphereGeometry(0.18, 9, 7), 0, 0, 0, 0, 0, 0, 0.78, 0.68, 1.95),
      makePart(new THREE.CylinderGeometry(0.045, 0.075, 0.56, 7), 0, 0.04, 0.52, Math.PI / 2 - 0.06), // extended neck
      makePart(new THREE.SphereGeometry(0.068, 7, 6), 0, 0.06, 0.80, 0, 0, 0, 0.85, 0.85, 1.15), // head
      makePart(new THREE.ConeGeometry(0.12, 0.24, 6), 0, 0.01, -0.40, -Math.PI / 2, 0, 0, 1.35, 1.0, 0.25), // fanned tail
    ]);
    const accent = mergeParts([
      // Long red beak + trailing legs
      makePart(new THREE.ConeGeometry(0.025, 0.28, 5), 0, 0.05, 0.98, Math.PI / 2),
      makePart(new THREE.CylinderGeometry(0.016, 0.014, 0.66, 5), -0.055, -0.05, -0.66, Math.PI / 2 + 0.06),
      makePart(new THREE.CylinderGeometry(0.016, 0.014, 0.66, 5), 0.055, -0.05, -0.66, Math.PI / 2 + 0.06),
    ]);
    // Broad cambered wing with primary feather sweep
    const wing = mergeParts([
      makePart(new THREE.BoxGeometry(0.56, 0.032, 0.30), 0.28, 0, 0.02, 0, -0.08, 0.04),
      makePart(new THREE.BoxGeometry(0.46, 0.024, 0.22), 0.76, 0.02, -0.07, 0, -0.26, -0.05),
      makePart(new THREE.ConeGeometry(0.08, 0.24, 4), 1.06, 0.0, -0.15, 0, 0, -Math.PI / 2, 0.35, 1.0, 0.8),
    ]);
    return { body, accent, wing, wingPivotX: 0.11, wingPivotY: 0.04, wingPivotZ: 0.06 };
  }

  if (kind === 'gull') {
    // River Gull (Чайка): sleek gull silhouette with cambered swept W-wings
    const body = mergeParts([
      makePart(new THREE.SphereGeometry(0.11, 8, 6), 0, 0, 0, 0, 0, 0, 0.76, 0.68, 1.85),
      makePart(new THREE.SphereGeometry(0.055, 7, 5), 0, 0.04, 0.24),
      makePart(new THREE.ConeGeometry(0.075, 0.18, 5), 0, 0.02, -0.26, -Math.PI / 2, 0, 0, 1.4, 1.0, 0.22),
    ]);
    const accent = mergeParts([
      makePart(new THREE.ConeGeometry(0.018, 0.11, 5), 0, 0.035, 0.33, Math.PI / 2 + 0.08),
    ]);
    const wing = mergeParts([
      makePart(new THREE.BoxGeometry(0.32, 0.022, 0.15), 0.16, 0.02, 0.02, 0, -0.14, 0.18),
      makePart(new THREE.BoxGeometry(0.28, 0.018, 0.10), 0.42, 0.04, -0.06, 0, -0.34, -0.24),
    ]);
    return { body, accent, wing, wingPivotX: 0.07, wingPivotY: 0.03, wingPivotZ: 0.04 };
  }

  // Swallow / Swift (Ластівка степова): streamlined crescent wings + forked tail
  const body = mergeParts([
    makePart(new THREE.SphereGeometry(0.068, 7, 5), 0, 0, 0, 0, 0, 0, 0.78, 0.72, 1.75),
    makePart(new THREE.SphereGeometry(0.042, 6, 5), 0, 0.02, 0.14),
    makePart(new THREE.BoxGeometry(0.028, 0.012, 0.18), -0.035, 0.01, -0.18, 0, -0.26, 0),
    makePart(new THREE.BoxGeometry(0.028, 0.012, 0.18), 0.035, 0.01, -0.18, 0, 0.26, 0),
  ]);
  const accent = mergeParts([
    makePart(new THREE.ConeGeometry(0.012, 0.06, 4), 0, 0.015, 0.19, Math.PI / 2),
  ]);
  const wing = mergeParts([
    makePart(new THREE.BoxGeometry(0.20, 0.015, 0.085), 0.10, 0, 0.02, 0, -0.22, 0.06),
    makePart(new THREE.BoxGeometry(0.16, 0.012, 0.055), 0.26, -0.005, -0.05, 0, -0.45, -0.08),
  ]);
  return { body, accent, wing, wingPivotX: 0.04, wingPivotY: 0.01, wingPivotZ: 0.02 };
}

/**
 * 3D Fox Den (лисяча нора): raised earthen mound, dark recessed tunnel entrance & scattered dry soil.
 */
export function buildFoxDenModel(): THREE.Group {
  const g = new THREE.Group();
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x6b4e31, roughness: 0.96 });
  const moundMat = new THREE.MeshStandardMaterial({ color: 0x5c4228, roughness: 0.95 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x16100b, roughness: 1.0 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6d7038, roughness: 0.9 });

  const mound = new THREE.Mesh(new THREE.SphereGeometry(1.65, 10, 8), moundMat);
  mound.scale.set(1.2, 0.48, 1.05);
  mound.position.set(0, 0.2, 0);
  g.add(mound);

  const apron = new THREE.Mesh(new THREE.CircleGeometry(2.1, 10), dirtMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, 0.03, 0.85);
  apron.scale.set(1.0, 0.72, 1.0);
  g.add(apron);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 7, 12, Math.PI), dirtMat);
  arch.position.set(0, 0.25, 1.38);
  g.add(arch);

  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.44, 12), holeMat);
  hole.position.set(0, 0.25, 1.36);
  g.add(hole);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 1.4 - 0.5;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 5), grassMat);
    tuft.position.set(Math.cos(a) * 1.45, 0.35, -0.3 + Math.sin(a) * 0.9);
    g.add(tuft);
  }
  setShadow(g, true, true);
  return g;
}

export function buildWildAnimalModel(species: WildAnimalSpecies): THREE.Group {
  const g = new THREE.Group();

  if (species === 'duck' || species === 'goose' || species === 'pheasant') {
    const isGoose = species === 'goose';
    const isPheasant = species === 'pheasant';
    const sc = isGoose ? 1.32 : isPheasant ? 1.02 : 0.92;
    const featherMat = new THREE.MeshStandardMaterial({
      color: isGoose ? 0x9ca3af : isPheasant ? 0xb45309 : 0x6b5842,
      roughness: 0.84,
    });
    const headMat = new THREE.MeshStandardMaterial({
      color: isGoose ? 0x52525b : isPheasant ? 0x0f766e : 0x166534,
      roughness: 0.68,
      metalness: isPheasant || !isGoose ? 0.14 : 0.02,
    });
    const beakMat = new THREE.MeshStandardMaterial({ color: isPheasant ? 0xd6d3d1 : 0xea580c, roughness: 0.55 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: isGoose ? 0x6b7280 : isPheasant ? 0x7c2d12 : 0x4f4335,
      roughness: 0.85,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22 * sc, 12, 9), featherMat);
    body.scale.set(0.84, 0.72, 1.48);
    body.position.y = (isPheasant ? 0.30 : 0.24) * sc;
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry((isPheasant ? 0.07 : 0.12) * sc, (isPheasant ? 0.65 : 0.24) * sc, 7),
      isPheasant ? new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78 }) : featherMat
    );
    tail.rotation.x = -Math.PI / 2 + (isPheasant ? -0.14 : 0.32);
    tail.scale.set(1, 1, 0.5);
    tail.position.set(0, (isPheasant ? 0.30 : 0.28) * sc, (isPheasant ? -0.46 : -0.32) * sc);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * sc, 0.072 * sc, 0.26 * sc, 8), headMat);
    neck.position.set(0, (isPheasant ? 0.43 : 0.38) * sc, 0.22 * sc);
    neck.rotation.x = 0.36;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.078 * sc, 10, 8), headMat);
    head.position.set(0, (isPheasant ? 0.54 : 0.49) * sc, 0.30 * sc);
    const beak = new THREE.Mesh(
      isPheasant ? new THREE.ConeGeometry(0.025 * sc, 0.09 * sc, 6) : new THREE.BoxGeometry(0.068 * sc, 0.03 * sc, 0.14 * sc),
      beakMat
    );
    if (isPheasant) beak.rotation.x = Math.PI / 2;
    beak.position.set(0, (isPheasant ? 0.53 : 0.47) * sc, 0.40 * sc);

    for (const ex of [-0.055 * sc, 0.055 * sc]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013 * sc, 6, 5), eyeMat);
      eye.position.set(ex, (isPheasant ? 0.555 : 0.505) * sc, 0.33 * sc);
      g.add(eye);
    }

    // Articulated left/right wings for real flight flapping!
    const wingLPivot = new THREE.Group();
    wingLPivot.position.set(-0.14 * sc, (isPheasant ? 0.35 : 0.29) * sc, 0.02 * sc);
    const wingLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42 * sc, 0.03 * sc, 0.22 * sc), wingMat);
    wingLMesh.position.set(-0.21 * sc, 0, -0.02 * sc);
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.26 * sc, 0.022 * sc, 0.14 * sc), headMat);
    tipL.position.set(-0.46 * sc, -0.01 * sc, -0.07 * sc);
    tipL.rotation.y = 0.28;
    wingLPivot.add(wingLMesh, tipL);
    wingLPivot.rotation.z = 1.25; // folded along body on ground

    const wingRPivot = new THREE.Group();
    wingRPivot.position.set(0.14 * sc, (isPheasant ? 0.35 : 0.29) * sc, 0.02 * sc);
    const wingRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42 * sc, 0.03 * sc, 0.22 * sc), wingMat);
    wingRMesh.position.set(0.21 * sc, 0, -0.02 * sc);
    const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.26 * sc, 0.022 * sc, 0.14 * sc), headMat);
    tipR.position.set(0.46 * sc, -0.01 * sc, -0.07 * sc);
    tipR.rotation.y = -0.28;
    wingRPivot.add(wingRMesh, tipR);
    wingRPivot.rotation.z = -1.25;

    for (const fx of [-0.07 * sc, 0.07 * sc]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * sc, 0.014 * sc, 0.18 * sc, 5), beakMat);
      leg.position.set(fx, 0.09 * sc, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.055 * sc, 0.018 * sc, 0.09 * sc), beakMat);
      foot.position.set(fx, 0.01 * sc, 0.02 * sc);
      g.add(leg, foot);
    }

    g.add(body, tail, neck, head, beak, wingLPivot, wingRPivot);
    g.userData.vitalMesh = body;
    g.userData.headMesh = head;
    g.userData.wingL = wingLPivot;
    g.userData.wingR = wingRPivot;
    setShadow(g, true, true);
    return g;
  }

  const matColor =
    species === 'boar'
      ? 0x3b2c22
      : species === 'wolf'
      ? 0x6b7280
      : species === 'deer'
      ? 0xa16e42
      : species === 'fox'
      ? 0xc2541a
      : 0x9a8468;
  const mat = new THREE.MeshStandardMaterial({ color: matColor, roughness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.82 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x09090b });

  const scale = species === 'hare' ? 0.46 : species === 'fox' ? 0.72 : species === 'wolf' ? 0.95 : species === 'boar' ? 1.0 : 1.12;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 12, 9), mat);
  body.scale.set(0.86, 0.86, 1.55);
  body.position.set(0, 0.56 * scale, 0.04 * scale);
  g.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24 * scale, 10, 8), mat);
  chest.scale.set(0.9, 0.92, 1.0);
  chest.position.set(0, 0.58 * scale, 0.28 * scale);
  g.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 0.34 * scale, 8), mat);
  neck.position.set(0, (species === 'deer' ? 0.82 : 0.64) * scale, 0.46 * scale);
  neck.rotation.x = species === 'boar' ? 0.95 : species === 'deer' ? 0.32 : 0.52;
  g.add(neck);

  const headY = (species === 'deer' ? 1.0 : species === 'wolf' ? 0.82 : species === 'boar' ? 0.58 : 0.72) * scale;
  const headZ = (species === 'boar' ? 0.72 : 0.66) * scale;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165 * scale, 10, 8), mat);
  head.scale.set(0.88, 0.84, 1.15);
  head.position.set(0, headY, headZ);
  g.add(head);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.105 * scale, 0.24 * scale, 7), species === 'boar' ? darkMat : mat);
  snout.rotation.x = Math.PI / 2 + 0.08;
  snout.position.set(0, headY - 0.05 * scale, headZ + 0.18 * scale);
  g.add(snout);

  for (const ex of [-0.095 * scale, 0.095 * scale]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02 * scale, 6, 5), eyeMat);
    eye.position.set(ex, headY + 0.04 * scale, headZ + 0.09 * scale);
    g.add(eye);
  }

  if (species === 'deer') {
    const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.38, 6), darkMat);
    antL.position.set(-0.11, 1.28, 0.62);
    antL.rotation.z = 0.32;
    const antR = antL.clone();
    antR.position.x = 0.11;
    antR.rotation.z = -0.32;
    g.add(antL, antR);
  } else if (species === 'boar') {
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
    for (const tx of [-0.10, 0.10]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.16, 6), tuskMat);
      tusk.position.set(tx, headY - 0.09, headZ + 0.24);
      tusk.rotation.set(0.55, 0, tx < 0 ? 0.55 : -0.55);
      g.add(tusk);
    }
    const bristle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.72), darkMat);
    bristle.position.set(0, 0.84, 0.18);
    g.add(bristle);
  } else if (species === 'wolf' || species === 'fox') {
    for (const ex of [-0.09 * scale, 0.09 * scale]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048 * scale, 0.17 * scale, 5), mat);
      ear.position.set(ex, headY + 0.16 * scale, headZ - 0.04 * scale);
      ear.rotation.z = ex < 0 ? 0.22 : -0.22;
      g.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.095 * scale, 8, 6), mat);
    tail.scale.set(0.9, 0.9, 2.4);
    tail.rotation.x = species === 'wolf' ? -0.42 : 0.18;
    tail.position.set(0, 0.50 * scale, -0.58 * scale);
    g.add(tail);
    if (species === 'fox') {
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 7, 6), whiteMat);
      tailTip.scale.set(0.85, 0.85, 1.5);
      tailTip.position.set(0, 0.45 * scale, -0.78 * scale);
      g.add(tailTip);
      const bib = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 7, 6), whiteMat);
      bib.position.set(0, 0.46 * scale, 0.36 * scale);
      g.add(bib);
    }
  } else if (species === 'hare') {
    for (const ex of [-0.055, 0.055]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.24, 0.028), mat);
      ear.position.set(ex, 0.52, 0.24);
      ear.rotation.set(-0.42, 0, ex < 0 ? 0.12 : -0.12);
      g.add(ear);
    }
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 6), whiteMat);
    puff.position.set(0, 0.26, -0.22);
    g.add(puff);
  }

  for (const [lx, lz] of [
    [-0.15 * scale, 0.30 * scale],
    [0.15 * scale, 0.30 * scale],
    [-0.15 * scale, -0.28 * scale],
    [0.15 * scale, -0.28 * scale],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.036 * scale, 0.50 * scale, 7), mat);
    leg.position.set(lx, 0.25 * scale, lz);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * scale, 0.046 * scale, 0.06 * scale, 6), darkMat);
    hoof.position.set(lx, 0.03 * scale, lz);
    g.add(leg, hoof);
  }

  g.userData.vitalMesh = body;
  g.userData.headMesh = head;
  setShadow(g, true, true);
  return g;
}

export interface HomesteadInteractable {
  mesh: THREE.Object3D;
  type: string;
  id: string;
  label: string;
}

export interface HomesteadBuildResult {
  group: THREE.Group;
  interactables: HomesteadInteractable[];
  doorPivot: THREE.Group;
  windowPivot: THREE.Group;
  wicketPivot: THREE.Group;
  gateLeftPivot: THREE.Group;
  gateRightPivot: THREE.Group;
  stoveGlow: THREE.Mesh;
  stumpKolun: THREE.Group;
  choppingLog: THREE.Mesh;
  splitHalfL: THREE.Mesh;
  splitHalfR: THREE.Mesh;
  stumpMesh: THREE.Mesh;
}

/**
 * Authentic Веселий Став homestead with walkable interior house:
 * - Interactive front bright-blue door (swings open/closed)
 * - Interactive pale-blue casement window (opens/closes)
 * - Interior room with wooden floor, rug, Bed (sleep), Sofa (sleep), Stove (cook), Table & Chairs, Wardrobe
 * - Right whitewashed shed/cellar, firewood stack, chopping stump, green ladder
 * - Grapevine pergola + wire gate, Chicken coop + turquoise well, Garage with realistic 3D tools, Garden
 */
export function buildPlayerHomestead(tex: TextureBundle): HomesteadBuildResult {
  const group = new THREE.Group();
  const interactables: HomesteadInteractable[] = [];

  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.whitewash,
    bumpMap: tex.plasterBump,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.02,
  });
  const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd3, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.slateRoof,
    bumpMap: tex.slateBump,
    bumpScale: 0.09,
    roughness: 0.78,
    metalness: 0.1,
  });
  const blueDoorMat = new THREE.MeshStandardMaterial({ color: 0x1d70b8, roughness: 0.62 });
  const paleBlueMat = new THREE.MeshStandardMaterial({ color: 0x7aa4b8, roughness: 0.58 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x2f353b, roughness: 0.55, metalness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4c32, roughness: 0.86 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa5d8ff,
    roughness: 0.08,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  // Yard dirt floor with fallen autumn leaves
  const yardGround = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 40),
    new THREE.MeshStandardMaterial({ map: tex.yardDirtLeaves, bumpMap: tex.groundBump, bumpScale: 0.04, roughness: 0.95 })
  );
  yardGround.rotation.x = -Math.PI / 2;
  yardGround.position.set(0, 0.04, 0);
  yardGround.receiveShadow = true;
  group.add(yardGround);

  // Concrete stepping stones
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8e8d8a, roughness: 0.9 });
  for (let i = 0; i < 9; i++) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.75), stoneMat);
    stone.position.set(-0.8 + Math.sin(i * 0.4) * 0.3, 0.05, -3 + i * 2.1);
    stone.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.08;
    group.add(stone);
  }

  // === 1. REALISTIC WALKABLE HOUSE (-6.5, 0, -2.5) ===
  // Dimensions: X [-9.7 .. -3.3] (width 6.4), Z [-7.7 .. +2.7] (length 10.4), Height 2.85
  const house = new THREE.Group();
  house.position.set(-6.5, 0.05, -2.5);

  // Wooden Interior Floor & Ceiling
  const hFloor = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.12, 10.3), woodMat);
  hFloor.position.set(0, 0.06, 0);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.02, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x8b2e2e, roughness: 0.95 })
  );
  rug.position.set(0, 0.13, 0.5);
  const hCeiling = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.12, 10.3), innerWallMat);
  hCeiling.position.set(0, 2.82, 0);
  house.add(hFloor, rug, hCeiling);

  // Sealed Gable Roof (exact slope + North/South triangular gable walls + solid ridge cap "коньок")
  const halfSpan = 3.22;
  const wallTopY = 2.78;
  const ridgeRise = 1.48;
  const peakY = wallTopY + ridgeRise;
  const slope = Math.atan2(ridgeRise, halfSpan);
  const eaveOverhang = 0.46;
  const ridgeOverlap = 0.14;
  const panelSpan = Math.hypot(halfSpan, ridgeRise) + eaveOverhang + ridgeOverlap;
  const distFromRidge = panelSpan * 0.5 - ridgeOverlap;
  const panelCenterY = peakY - Math.sin(slope) * distFromRidge + 0.07 / Math.cos(slope);

  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(panelSpan, 0.14, 11.1), roofMat);
  roofLeft.position.set(-Math.cos(slope) * distFromRidge, panelCenterY, 0);
  roofLeft.rotation.z = slope;
  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(panelSpan, 0.14, 11.1), roofMat);
  roofRight.position.set(Math.cos(slope) * distFromRidge, panelCenterY, 0);
  roofRight.rotation.z = -slope;

  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 11.16), roofMat);
  ridgeCap.position.set(0, peakY + 0.1, 0);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfSpan, 0);
  gableShape.lineTo(halfSpan, 0);
  gableShape.lineTo(0, ridgeRise);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.24, bevelEnabled: false });
  gableGeo.translate(0, wallTopY, -0.12);
  const northGable = new THREE.Mesh(gableGeo, wallMat);
  northGable.position.z = -5.1;
  const southGable = new THREE.Mesh(gableGeo, wallMat);
  southGable.position.z = 5.1;

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.6, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x994a36, roughness: 0.9 })
  );
  chimney.position.set(-1.2, 4.1, -2.4);
  house.add(roofLeft, roofRight, ridgeCap, northGable, southGable, chimney);

  // Outer & Inner Walls (East wall +X has tight doorway & window frames with ZERO gaps!)
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 10.44), wallMat);
  westWall.position.set(-3.1, 1.4, 0);
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(6.44, 2.8, 0.24), wallMat);
  northWall.position.set(0, 1.4, -5.1);
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(6.44, 2.8, 0.24), wallMat);
  southWall.position.set(0, 1.4, 5.1);
  house.add(westWall, northWall, southWall);

  // East wall (+3.1) segmented tightly around Door (z=-1.60..-0.40) and Window (z=+1.00..+2.20)
  const eastSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 3.62), wallMat);
  eastSeg1.position.set(3.1, 1.4, -3.41);
  const eastAboveDoor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 1.24), wallMat);
  eastAboveDoor.position.set(3.1, 2.48, -1.0);
  const eastMid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 1.42), wallMat);
  eastMid.position.set(3.1, 1.4, 0.30);
  const eastBelowWin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.06, 1.24), wallMat);
  eastBelowWin.position.set(3.1, 0.53, 1.60);
  const eastAboveWin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 1.24), wallMat);
  eastAboveWin.position.set(3.1, 2.43, 1.60);
  const eastSegEnd = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 3.04), wallMat);
  eastSegEnd.position.set(3.1, 1.4, 3.70);
  house.add(eastSeg1, eastAboveDoor, eastMid, eastBelowWin, eastAboveWin, eastSegEnd);

  // Tight Wooden Door Frame / Jambs (лутка + поріг) so closed door has ZERO gaps
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.06, 0.08), blueDoorMat);
  jambL.position.set(3.1, 1.13, -1.58);
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.06, 0.08), blueDoorMat);
  jambR.position.set(3.1, 1.13, -0.42);
  const jambTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1.24), blueDoorMat);
  jambTop.position.set(3.1, 2.13, -1.0);
  const doorThreshold = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.08, 1.24), woodMat);
  doorThreshold.position.set(3.1, 0.11, -1.0);
  // Inner door stop strip (притвор)
  const jambStop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 1.14), blueDoorMat);
  jambStop.position.set(3.04, 1.12, -1.0);
  jambStop.visible = false; // frame edges already overlap
  house.add(jambL, jambR, jambTop, doorThreshold);

  // Interactive Front Bright-Blue Door (flush inside jambs when closed!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(3.14, 0.14, -1.55);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, 1.12), blueDoorMat);
  doorLeaf.position.set(-0.02, 0.99, 0.56);
  const doorPanelTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.65, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x175a96, roughness: 0.65 })
  );
  doorPanelTop.position.set(-0.02, 1.44, 0.56);
  const doorPanelBot = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.65, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x175a96, roughness: 0.65 })
  );
  doorPanelBot.position.set(-0.02, 0.56, 0.56);
  const doorHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.04, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.28 })
  );
  doorHandle.position.set(-0.02, 0.98, 1.01);
  doorPivot.add(doorLeaf, doorPanelTop, doorPanelBot, doorHandle);
  house.add(doorPivot);
  interactables.push({ mesh: doorLeaf, type: 'toggle_door', id: 'home_door', label: '[E] Відчинити / Зачинити двері хати' });

  // Tight Window Casing & Sill (віконна рама + підвіконня) with ZERO gaps
  const wFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.02, 0.07), paleBlueMat);
  wFrameL.position.set(3.1, 1.55, 1.02);
  const wFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.02, 0.07), paleBlueMat);
  wFrameR.position.set(3.1, 1.55, 2.18);
  const wFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 1.24), paleBlueMat);
  wFrameTop.position.set(3.1, 2.04, 1.60);
  const wSill = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 1.28), woodMat);
  wSill.position.set(3.06, 1.05, 1.60);
  house.add(wFrameL, wFrameR, wFrameTop, wSill);

  // Interactive Pale-Blue Window (hinged at z = 1.04, fits flush inside frame)
  const windowPivot = new THREE.Group();
  windowPivot.position.set(3.12, 1.55, 1.04);
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.96, 1.12), paleBlueMat);
  winFrame.position.set(0, 0, 0.56);
  const winMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.94, 0.05), paleBlueMat);
  winMullion.position.set(0, 0, 0.56);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.84, 1.00), glassMat);
  winGlass.position.set(0, 0, 0.56);
  windowPivot.add(winFrame, winMullion, winGlass);
  house.add(windowPivot);
  interactables.push({ mesh: winFrame, type: 'toggle_window', id: 'home_window', label: '[E] Відчинити / Зачинити вікно' });

  // === INTERIOR FURNITURE ===
  // A. Ліжко (Bed) in NW corner
  const bed = new THREE.Group();
  bed.position.set(-1.9, 0.12, -3.5);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 2.1), woodMat);
  bedFrame.position.y = 0.19;
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.18, 1.98),
    new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.9 })
  );
  mattress.position.y = 0.45;
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.14, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.88 })
  );
  pillow.position.set(0, 0.58, -0.7);
  bed.add(bedFrame, mattress, pillow);
  house.add(bed);
  interactables.push({ mesh: mattress, type: 'sleep_bed', id: 'home_bed', label: '[E] Спати на ліжку (До ранку)' });

  // B. Диван (Sofa) along West wall
  const sofa = new THREE.Group();
  sofa.position.set(-2.2, 0.12, 1.6);
  const sofaSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.42, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x7c4a32, roughness: 0.9 })
  );
  sofaSeat.position.y = 0.21;
  const sofaBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.78, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x6b3e29, roughness: 0.9 })
  );
  sofaBack.position.set(-0.42, 0.45, 0);
  sofa.add(sofaSeat, sofaBack);
  house.add(sofa);
  interactables.push({ mesh: sofaSeat, type: 'sleep_sofa', id: 'home_sofa', label: '[E] Відпочити / Спати на дивані' });

  // C. Дров'яна піч / Грубка з чавунною плитою (Wood-Fired Stove!) in NE corner
  const stove = new THREE.Group();
  stove.position.set(1.75, 0.12, -3.95);
  const brickPlasterMat = new THREE.MeshStandardMaterial({ color: 0xe8dfd1, roughness: 0.9 });
  const stoveBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.84, 0.95), brickPlasterMat);
  stoveBody.position.y = 0.42;
  const stovePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.10, 1.02),
    new THREE.MeshStandardMaterial({ color: 0x6d3b2e, roughness: 0.88 })
  );
  stovePlinth.position.y = 0.05;
  const castIronTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.98), darkMetalMat);
  castIronTop.position.y = 0.87;
  // Concentric cast-iron stove rings (кружки)
  const ring1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 16), darkMetalMat);
  ring1.position.set(-0.22, 0.91, 0.08);
  const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 16), darkMetalMat);
  ring2.position.set(0.22, 0.91, 0.08);
  // Cast-iron firebox door & ash pan door on front (+Z)
  const fireboxDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.28, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5, metalness: 0.78 })
  );
  fireboxDoor.position.set(-0.15, 0.52, 0.48);
  const ashDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.14, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.75 })
  );
  ashDoor.position.set(-0.15, 0.22, 0.48);
  // Glowing wood fire embers inside firebox (lit when cooking!)
  const stoveGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.18, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xff5500, emissiveIntensity: 0 })
  );
  stoveGlow.position.set(-0.15, 0.52, 0.495);
  // Metal chimney pipe up to ceiling
  const fluePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.95, 12), darkMetalMat);
  fluePipe.position.set(0.32, 1.85, -0.22);
  // Kettle on cast-iron plate
  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.20, 12),
    new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.22 })
  );
  kettle.position.set(-0.22, 1.01, 0.08);
  // Small stack of chopped firewood beside the wood stove
  const stoveWoodBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.34, 0.55),
    new THREE.MeshStandardMaterial({ map: tex.firewood, roughness: 0.94 })
  );
  stoveWoodBox.position.set(-0.88, 0.17, 0.05);
  stove.add(
    stoveBody,
    stovePlinth,
    castIronTop,
    ring1,
    ring2,
    fireboxDoor,
    ashDoor,
    stoveGlow,
    fluePipe,
    kettle,
    stoveWoodBox
  );
  house.add(stove);
  interactables.push({
    mesh: stoveBody,
    type: 'use_stove',
    id: 'home_stove',
    label: '[E] Розтопити піч на дровах і приготувати їжу',
  });

  // D. Стіл, стільці і Шафа (Table, Chairs, Wardrobe)
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 1.55), woodMat);
  tableTop.position.set(0.3, 0.86, 0.4);
  for (const [tx, tz] of [[-0.45, -0.65], [0.45, -0.65], [-0.45, 0.65], [0.45, 0.65]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.07), woodMat);
    leg.position.set(0.3 + tx, 0.48, 0.4 + tz);
    house.add(leg);
  }
  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.45), woodMat);
  chair.position.set(1.15, 0.36, 0.4);
  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.05, 1.5), woodMat);
  wardrobe.position.set(0.2, 1.14, 4.1);
  house.add(tableTop, chair, wardrobe);

  group.add(house);

  // === 2. RIGHT WHITEWASHED SHED + CELLAR (погріб) ===
  const shed = new THREE.Group();
  shed.position.set(5.8, 0, -3.5);
  const sBody = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.45, 7.6), wallMat);
  sBody.position.y = 1.225;
  const sWedgeShape = new THREE.Shape();
  sWedgeShape.moveTo(-2.4, 2.44);
  sWedgeShape.lineTo(2.4, 2.44);
  sWedgeShape.lineTo(2.4, 2.94);
  sWedgeShape.closePath();
  const sWedgeGeo = new THREE.ExtrudeGeometry(sWedgeShape, { depth: 7.6, bevelEnabled: false });
  sWedgeGeo.translate(0, 0, -3.8);
  const sWedge = new THREE.Mesh(sWedgeGeo, wallMat);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.15, 8.15), roofMat);
  sRoof.position.set(0, 2.74, 0);
  sRoof.rotation.z = Math.atan2(0.5, 4.8);
  shed.add(sBody, sWedge, sRoof);
  group.add(shed);
  interactables.push({ mesh: sBody, type: 'cellar', id: 'home_cellar', label: '[E] Погріб і комора (Запаси продуктів)' });

  // === 3. STACKED FIREWOOD ALLEY + CHOPPING STUMP + GREEN LADDER ===
  const firewoodPile = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.85, 4.2),
    new THREE.MeshStandardMaterial({ map: tex.firewood, roughness: 0.95 })
  );
  firewoodPile.position.set(-1.1, 0.92, -9.2);
  group.add(firewoodPile);

  const blackTarp = new THREE.Mesh(
    new THREE.BoxGeometry(2.95, 0.06, 4.3),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 })
  );
  blackTarp.position.set(-1.1, 1.86, -9.2);
  blackTarp.rotation.z = 0.08;
  group.add(blackTarp);

  const stump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.30, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: 0x73553a, roughness: 0.92 })
  );
  stump.position.set(1.2, 0.325, -6.8);
  group.add(stump);
  interactables.push({ mesh: stump, type: 'chop_wood', id: 'wood_stump', label: '[E] Взяти колун і колоти дрова' });

  // Upright log billet on the chopping stump
  const billetMat = new THREE.MeshStandardMaterial({ color: 0x8b623b, roughness: 0.92 });
  const choppingLog = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.42, 10), billetMat);
  choppingLog.position.set(1.2, 0.86, -6.8);
  group.add(choppingLog);

  // Two split log halves (hidden until axe splits the billet)
  const splitHalfL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.42, 8, 1, false, 0, Math.PI), billetMat);
  splitHalfL.position.set(1.05, 0.86, -6.8);
  splitHalfL.visible = false;
  const splitHalfR = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.42, 8, 1, false, Math.PI, Math.PI), billetMat);
  splitHalfR.position.set(1.35, 0.86, -6.8);
  splitHalfR.visible = false;
  group.add(splitHalfL, splitHalfR);

  // Splitting axe (колун) resting stuck into side of the stump
  const stumpKolun = buildKolunModel();
  stumpKolun.position.set(1.42, 0.66, -6.58);
  stumpKolun.rotation.set(0.35, 0.5, 0.25);
  group.add(stumpKolun);

  const ladder = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 3.2, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x4d7c66, roughness: 0.6, metalness: 0.5 })
  );
  ladder.position.set(-3.1, 1.5, -5.5);
  ladder.rotation.z = -0.28;
  group.add(ladder);

  // === 4. PHOTO-ACCURATE WELDED-WIRE FENCE, DOUBLE GATES, ARCHED WICKET & GRAPEVINE PERGOLA ===
  const rustyPipeMat = new THREE.MeshStandardMaterial({ color: 0x5c4234, roughness: 0.78, metalness: 0.45 });
  const gateFrameMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.62, metalness: 0.65 });
  const wireMeshMat = new THREE.MeshStandardMaterial({
    map: tex.wireFence,
    alphaTest: 0.32,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.7,
    metalness: 0.45,
  });

  // Helper for welded-wire fence span between two points
  const addWireFenceSpan = (x1: number, z1: number, x2: number, z2: number, height = 1.55) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, height), wireMeshMat);
    panel.position.set((x1 + x2) / 2, height / 2 + 0.04, (z1 + z2) / 2);
    panel.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
    group.add(panel);
    // Top & mid thin tension rods
    for (const ry of [0.12, height + 0.02]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 6), gateFrameMat);
      rod.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
      rod.rotation.z = Math.PI / 2;
      rod.rotation.y = -Math.atan2(dz, dx);
      group.add(rod);
    }
  };

  // Front fence posts (rusty steel pipes)
  for (const px of [-15.8, -11.4, -7.0, -2.65, 1.62, 2.78, 7.2, 11.6, 16.0]) {
    const tall = px >= -2.7 && px <= 3.0 ? 2.68 : 1.72;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, tall, 8), rustyPipeMat);
    post.position.set(px, tall / 2, 14.2);
    group.add(post);
  }
  addWireFenceSpan(-15.8, 14.2, -2.65, 14.2, 1.55);
  addWireFenceSpan(2.78, 14.2, 16.0, 14.2, 1.55);

  // Right yard side wire fence (running along the footpath beside the pergola, as in the photo)
  for (const pz of [10.4, 6.6, 2.8, -1.0]) {
    const tall = pz >= 2.5 ? 2.68 : 1.75;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, tall, 8), rustyPipeMat);
    post.position.set(5.2, tall / 2, pz);
    group.add(post);
  }
  addWireFenceSpan(2.78, 14.2, 5.2, 10.4, 1.55);
  addWireFenceSpan(5.2, 10.4, 5.2, -1.0, 1.55);

  // Old wooden pallet leaning against right wire fence & draped rags/brown jug (just like in the photo!)
  const leanPallet = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.92, 0.14), woodMat);
  leanPallet.position.set(4.65, 0.48, 8.2);
  leanPallet.rotation.y = Math.PI / 2;
  leanPallet.rotation.x = 0.24;
  group.add(leanPallet);

  const ragBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.72, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x5c5c42, roughness: 0.96 })
  );
  ragBlanket.position.set(5.12, 0.92, 10.95);
  const ragLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.58, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x8c8175, roughness: 0.96 })
  );
  ragLight.position.set(5.12, 0.74, 10.18);
  const postJug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.55 })
  );
  postJug.position.set(5.05, 1.48, 10.4);
  group.add(ragBlanket, ragLight, postJug);

  // Double-leaf welded lattice vehicle gates (Ворота: x = -2.65 .. +1.62)
  const buildGateWing = (width: number, height: number, hingeDir: 1 | -1) => {
    const wing = new THREE.Group();
    const cx = hingeDir * (width / 2);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, height - 0.08), wireMeshMat);
    mesh.position.set(cx, height / 2 + 0.08, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.05), gateFrameMat);
    topBar.position.set(cx, height + 0.06, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.05), gateFrameMat);
    botBar.position.set(cx, 0.1, 0);
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.04), gateFrameMat);
    midBar.position.set(cx, height * 0.52, 0);
    const sideOuter = new THREE.Mesh(new THREE.BoxGeometry(0.05, height, 0.05), gateFrameMat);
    sideOuter.position.set(hingeDir * 0.025, height / 2 + 0.08, 0);
    const sideInner = new THREE.Mesh(new THREE.BoxGeometry(0.05, height, 0.05), gateFrameMat);
    sideInner.position.set(hingeDir * (width - 0.025), height / 2 + 0.08, 0);
    wing.add(mesh, topBar, botBar, midBar, sideOuter, sideInner);
    return wing;
  };

  const gateLeftPivot = new THREE.Group();
  gateLeftPivot.position.set(-2.65, 0, 14.2);
  gateLeftPivot.add(buildGateWing(2.12, 1.52, 1));
  const gateRightPivot = new THREE.Group();
  gateRightPivot.position.set(1.60, 0, 14.2);
  gateRightPivot.add(buildGateWing(2.12, 1.52, -1));
  group.add(gateLeftPivot, gateRightPivot);

  interactables.push({
    mesh: gateLeftPivot,
    type: 'toggle_gate',
    id: 'yard_gate',
    label: '[E] Відчинити / зачинити ворота',
  });

  // Arched Wicket Gate (Калітка з металевою дугою зверху: x = +1.64 .. +2.76)
  const wicketPivot = new THREE.Group();
  wicketPivot.position.set(2.76, 0, 14.2);
  const wWidth = 1.1;
  const wHeight = 1.72;
  const wMesh = new THREE.Mesh(new THREE.PlaneGeometry(wWidth - 0.08, wHeight - 0.08), wireMeshMat);
  wMesh.position.set(-wWidth / 2, wHeight / 2 + 0.08, 0);
  const wTop = new THREE.Mesh(new THREE.BoxGeometry(wWidth, 0.045, 0.045), gateFrameMat);
  wTop.position.set(-wWidth / 2, wHeight + 0.06, 0);
  const wBot = new THREE.Mesh(new THREE.BoxGeometry(wWidth, 0.045, 0.045), gateFrameMat);
  wBot.position.set(-wWidth / 2, 0.1, 0);
  const wMid = new THREE.Mesh(new THREE.BoxGeometry(wWidth, 0.035, 0.035), gateFrameMat);
  wMid.position.set(-wWidth / 2, 0.94, 0);
  const wSideR = new THREE.Mesh(new THREE.BoxGeometry(0.045, wHeight, 0.045), gateFrameMat);
  wSideR.position.set(-0.025, wHeight / 2 + 0.08, 0);
  const wSideL = new THREE.Mesh(new THREE.BoxGeometry(0.045, wHeight, 0.045), gateFrameMat);
  wSideL.position.set(-wWidth + 0.025, wHeight / 2 + 0.08, 0);
  // Decorative top arch hoop above the wicket gate (дуга над каліткою як на фото)
  const wicketArch = new THREE.Mesh(new THREE.TorusGeometry(wWidth / 2 - 0.02, 0.024, 6, 16, Math.PI), gateFrameMat);
  wicketArch.position.set(-wWidth / 2, wHeight + 0.06, 0);
  wicketPivot.add(wMesh, wTop, wBot, wMid, wSideR, wSideL, wicketArch);
  group.add(wicketPivot);

  // Small dark bucket by the wicket gate post (як на фото!)
  const gateBucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.34, 10),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 })
  );
  gateBucket.position.set(1.68, 0.17, 13.75);
  group.add(gateBucket);

  interactables.push({
    mesh: wicketPivot,
    type: 'toggle_wicket',
    id: 'yard_wicket',
    label: '[E] Відчинити / зачинити калітку',
  });

  // Overhead rusty steel-pipe grapevine pergola spanning from walkway over the yard
  const pergola = new THREE.Group();
  pergola.position.set(0.6, 0, 11.4);
  for (const [px, pz] of [[-3.2, -2.8], [4.6, -2.8], [-3.2, 2.8], [2.1, 2.8]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 2.68, 8), rustyPipeMat);
    post.position.set(px, 1.34, pz);
    pergola.add(post);
  }
  const topBarFront = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 8.2, 7), rustyPipeMat);
  topBarFront.rotation.z = Math.PI / 2;
  topBarFront.position.set(0.7, 2.64, 2.75);
  const topBarBack = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 8.2, 7), rustyPipeMat);
  topBarBack.rotation.z = Math.PI / 2;
  topBarBack.position.set(0.7, 2.64, -2.75);
  const topBarSideR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 6.2, 7), rustyPipeMat);
  topBarSideR.rotation.x = Math.PI / 2;
  topBarSideR.position.set(4.55, 2.64, 0.1);
  const topBarSideL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 6.2, 7), rustyPipeMat);
  topBarSideL.rotation.x = Math.PI / 2;
  topBarSideL.position.set(-3.2, 2.64, 0.1);
  pergola.add(topBarFront, topBarBack, topBarSideR, topBarSideL);

  const vineGreenMat = new THREE.MeshStandardMaterial({ color: 0x5c852d, roughness: 0.85 });
  const vineGoldMat = new THREE.MeshStandardMaterial({ color: 0xa69232, roughness: 0.85 });
  for (let i = 0; i < 20; i++) {
    const leafCluster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), i % 4 === 0 ? vineGoldMat : vineGreenMat);
    const lx = i < 12 ? -2.8 + i * 0.68 : 3.2 + (i % 3) * 0.75;
    const lz = i < 12 ? -2.2 + (i % 3) * 2.1 : -2.6 + (i - 12) * 0.75;
    const ly = i < 12 ? 2.68 : 1.7 + (i % 3) * 0.42;
    leafCluster.position.set(lx, ly, lz);
    leafCluster.scale.set(1.25, 0.55, 1.15);
    pergola.add(leafCluster);
  }
  group.add(pergola);

  // === 5. CHICKEN COOP & TURQUOISE WELL ===
  const coopGroup = new THREE.Group();
  coopGroup.position.set(11.0, 0, -4.5);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.45), woodMat);
  bench.position.set(-2.2, 0.48, 2.8);
  const bucket1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 }));
  bucket1.position.set(-2.6, 0.68, 2.8);
  const bucket2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.5 }));
  bucket2.position.set(-1.9, 0.68, 2.8);
  coopGroup.add(bench, bucket1, bucket2);

  for (let i = 0; i < 5; i++) {
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), darkMetalMat);
    fp.position.set(-3.2 + i * 1.6, 0.75, 2.4);
    coopGroup.add(fp);
  }

  const well = new THREE.Group();
  well.position.set(1.5, 0, -3.5);
  const wellBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.95, 1.35), new THREE.MeshStandardMaterial({ color: 0x2c8c89, roughness: 0.75 }));
  wellBase.position.y = 0.48;
  const wellPostL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), woodMat);
  wellPostL.position.set(-0.55, 1.5, 0);
  const wellPostR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), woodMat);
  wellPostR.position.set(0.55, 1.5, 0);
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.75, 4), roofMat);
  wellRoof.position.set(0, 2.45, 0);
  wellRoof.rotation.y = Math.PI / 4;
  well.add(wellBase, wellPostL, wellPostR, wellRoof);
  coopGroup.add(well);
  group.add(coopGroup);
  interactables.push({ mesh: wellBase, type: 'well', id: 'home_well', label: '[E] Набрати води з колодязя' });

  // === 6. GARAGE WITH REALISTIC 3D TOOLS ===
  const garage = new THREE.Group();
  garage.position.set(-14.5, 0, 5.5);
  const gBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 0.3), wallMat);
  gBack.position.set(0, 1.8, -4.5);
  const gSideL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 9.0), wallMat);
  gSideL.position.set(-3.25, 1.8, 0);
  const gSideR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 9.0), wallMat);
  gSideR.position.set(3.25, 1.8, 0);
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 9.6), roofMat);
  gRoof.position.set(0, 3.7, 0);
  const gFloor = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 9.0), stoneMat);
  gFloor.position.set(0, 0.04, 0);
  const gBench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.85), woodMat);
  gBench.position.set(-1.5, 0.45, -3.8);
  const gCharger = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.6 }));
  gCharger.position.set(-2.2, 1.15, -3.8);
  const tools3D = buildRealisticToolsSet();
  tools3D.position.set(-1.1, 0.92, -3.8);
  garage.add(gBack, gSideL, gSideR, gRoof, gFloor, gBench, gCharger, tools3D);
  group.add(garage);
  interactables.push({ mesh: gBench, type: 'workbench', id: 'garage_bench', label: '[E] Верстак з інструментами (Ремонт / Магазин)' });

  // Static Karcher pressure washer cart parked outside garage entrance
  const karcherCart = new THREE.Group();
  karcherCart.position.set(-10.2, 0.04, 8.6);
  const kYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.12 });
  const kDark = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
  const kTank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.36), kYellow);
  kTank.position.y = 0.36;
  const kHandle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.06), kDark);
  kHandle.position.set(0, 0.72, -0.14);
  const kWheelL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), kDark);
  kWheelL.rotation.z = Math.PI / 2;
  kWheelL.position.set(-0.24, 0.11, -0.08);
  const kWheelR = kWheelL.clone();
  kWheelR.position.x = 0.24;
  const kHoseCoil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14), kDark);
  kHoseCoil.position.set(0, 0.48, 0.21);
  karcherCart.add(kTank, kHandle, kWheelL, kWheelR, kHoseCoil);
  group.add(karcherCart);

  // === 7. VEGETABLE GARDEN BEDS ===
  const gardenSoil = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 10),
    new THREE.MeshStandardMaterial({ map: tex.soilBlack, roughness: 0.98 })
  );
  gardenSoil.rotation.x = -Math.PI / 2;
  gardenSoil.position.set(-2, 0.05, -18.5);
  group.add(gardenSoil);

  const greensMat = new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.85 });
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), greensMat);
      plant.position.set(-6.5 + col * 1.2, 0.18, -15.5 - row * 1.4);
      plant.scale.set(1.1, 0.7, 1.1);
      group.add(plant);
    }
  }
  interactables.push({ mesh: gardenSoil, type: 'garden', id: 'home_garden', label: '[E] Попрацювати на городі' });

  const yardTreeCoords: [number, number, 'oak' | 'autumn' | 'pine'][] = [
    [-11, -13, 'autumn'],
    [13, -12, 'oak'],
    [9, -18, 'autumn'],
    [-12, -21, 'oak'],
    [15, 6, 'autumn'],
    [-18, -5, 'pine'],
  ];
  for (let i = 0; i < yardTreeCoords.length; i++) {
    const t = buildTreeModel(yardTreeCoords[i][2]);
    t.position.set(yardTreeCoords[i][0], 0, yardTreeCoords[i][1]);
    t.scale.setScalar(0.85 + (i % 3) * 0.18);
    group.add(t);
  }

  setShadow(group, true, true);
  return {
    group,
    interactables,
    doorPivot,
    windowPivot,
    wicketPivot,
    gateLeftPivot,
    gateRightPivot,
    stoveGlow,
    stumpKolun,
    choppingLog,
    splitHalfL,
    splitHalfR,
    stumpMesh: stump,
  };
}

function addCabControlConsole(
  parent: THREE.Group,
  darkIron: THREE.Material,
  x: number,
  y: number,
  z: number,
  isCombine: boolean,
  hasComputer: boolean
): { mesh: THREE.Object3D; action: string; label: string }[] {
  const interactables: { mesh: THREE.Object3D; action: string; label: string }[] = [];
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(x, y, z);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.56), darkIron);
  consoleGroup.add(box);

  const mkSwitch = (sx: number, sy: number, sz: number, col: number, action: string, label: string, w = 0.06, h = 0.09, d = 0.06) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.18, roughness: 0.35 })
    );
    m.position.set(sx, sy, sz);
    m.userData.cabAction = action;
    m.userData.cabLabel = label;
    consoleGroup.add(m);
    interactables.push({ mesh: m, action, label });
  };

  mkSwitch(-0.07, 0.12, 0.14, 0xf59e0b, 'toggle_lower', '[E] Опустити / Підняти знаряддя');
  mkSwitch(0.05, 0.12, 0.14, 0x22c55e, 'toggle_work', '[E] Увімкнути / Вимкнути привід');
  mkSwitch(-0.07, 0.11, 0.02, 0xfef08a, 'toggle_lights', '[E] Фари кабіни');

  if (isCombine) {
    mkSwitch(0.05, 0.11, 0.02, 0x38bdf8, 'toggle_hopper', '[E] Відкрити / Закрити бункер');
    mkSwitch(-0.07, 0.11, -0.1, 0xa855f7, 'toggle_auger', '[E] Висунути / Скласти шнек');
    mkSwitch(0.05, 0.11, -0.1, 0xeab308, 'toggle_unload', '[E] Запустити висипання зерна');
  }

  if (hasComputer) {
    const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.32), darkIron);
    monitorFrame.position.set(0.16, 0.32, 0.22);
    monitorFrame.rotation.y = -0.55;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.2, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.15 })
    );
    screen.position.copy(monitorFrame.position);
    screen.rotation.copy(monitorFrame.rotation);
    screen.userData.cabAction = 'open_computer';
    screen.userData.cabLabel = '[E] Бортовий компʼютер комбайна';
    consoleGroup.add(monitorFrame, screen);
    interactables.push({ mesh: screen, action: 'open_computer', label: '[E] Бортовий компʼютер комбайна' });
  }

  parent.add(consoleGroup);
  return interactables;
}

function addMultiPaneCabGlass(
  parent: THREE.Group,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material
) {
  // 4 thin transparent glass panes instead of an opaque cube
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.1), glassMat);
  frontGlass.position.set(cx, cy, cz + d / 2 - 0.02);
  frontGlass.renderOrder = 2;

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, h - 0.14), glassMat);
  rearGlass.position.set(cx, cy, cz - d / 2 + 0.02);
  rearGlass.rotation.y = Math.PI;
  rearGlass.renderOrder = 2;

  const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(d - 0.14, h - 0.12), glassMat);
  leftGlass.position.set(cx - w / 2 + 0.02, cy, cz);
  leftGlass.rotation.y = -Math.PI / 2;
  leftGlass.renderOrder = 2;

  const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(d - 0.14, h - 0.12), glassMat);
  rightGlass.position.set(cx + w / 2 - 0.02, cy, cz);
  rightGlass.rotation.y = Math.PI / 2;
  rightGlass.renderOrder = 2;

  parent.add(frontGlass, rearGlass, leftGlass, rightGlass);

  // Corner pillars
  for (const px of [cx - w / 2 + 0.04, cx + w / 2 - 0.04]) {
    for (const pz of [cz - d / 2 + 0.04, cz + d / 2 - 0.04]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.04, 0.08), frameMat);
      p.position.set(px, cy, pz);
      parent.add(p);
    }
  }
}

let cachedContactShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10,12,14,0.68)');
  grad.addColorStop(0.55, 'rgba(10,12,14,0.34)');
  grad.addColorStop(1, 'rgba(10,12,14,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  cachedContactShadowTex = new THREE.CanvasTexture(c);
  cachedContactShadowTex.needsUpdate = true;
  return cachedContactShadowTex;
}

export function buildVehicleModel(spec: VehicleSpec): THREE.Group {
  const g = new THREE.Group();
  const primary = new THREE.MeshPhysicalMaterial({
    color: spec.primaryColor,
    roughness: 0.36,
    metalness: 0.28,
    clearcoat: 0.68,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15,
  });
  const secondary = new THREE.MeshPhysicalMaterial({
    color: spec.secondaryColor,
    roughness: 0.44,
    metalness: 0.22,
    clearcoat: 0.42,
    clearcoatRoughness: 0.32,
    envMapIntensity: 1.05,
  });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.52, metalness: 0.78 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa5d8ff,
    roughness: 0.05,
    metalness: 0.1,
    reflectivity: 0.9,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfef08a,
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });

  const steeringPivot = new THREE.Group();
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), darkIron);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.03), darkIron);
  steeringPivot.add(wheelRim, spoke);

  const gearLever = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6), darkIron);
  stick.position.y = 0.21;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }));
  knob.position.y = 0.43;
  gearLever.add(stick, knob);

  const hoodPivot = new THREE.Group();
  const blinkerLeftMats: THREE.MeshStandardMaterial[] = [];
  const blinkerRightMats: THREE.MeshStandardMaterial[] = [];
  const addBlinkers = (parent: THREE.Object3D, xOff: number, yPos: number, zFront: number, zRear: number) => {
    const mkMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.08,
        roughness: 0.3,
      });
    const mFL = mkMat();
    const mRL = mkMat();
    const mFR = mkMat();
    const mRR = mkMat();
    blinkerLeftMats.push(mFL, mRL);
    blinkerRightMats.push(mFR, mRR);

    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), mFL);
    fl.position.set(-xOff, yPos, zFront);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), mFR);
    fr.position.set(xOff, yPos, zFront);
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.06), mRL);
    rl.position.set(-xOff, yPos, zRear);
    const rr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.06), mRR);
    rr.position.set(xOff, yPos, zRear);
    parent.add(fl, fr, rl, rr);
  };

  g.userData.headlightMat = headlightMat;
  g.userData.blinkerLeftMats = blinkerLeftMats;
  g.userData.blinkerRightMats = blinkerRightMats;
  g.userData.primaryMat = primary;
  g.userData.basePrimaryColor = spec.primaryColor;
  g.userData.glassMat = glassMat;
  g.userData.cabInteractables = [];
  const modDualWheels: THREE.Object3D[] = [];
  const modLedLightbars: THREE.Object3D[] = [];
  const modBeacons: THREE.Object3D[] = [];
  const modFrontWeights: THREE.Object3D[] = [];
  const modExtraTanks: THREE.Object3D[] = [];
  g.userData.modDualWheels = modDualWheels;
  g.userData.modLedLightbars = modLedLightbars;
  g.userData.modBeacons = modBeacons;
  g.userData.modFrontWeights = modFrontWeights;
  g.userData.modExtraTanks = modExtraTanks;

  if (spec.category === 'motoblock') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 1.08), darkIron);
    chassis.position.set(0, 0.42, 0.12);
    const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.50), darkIron);
    gearbox.position.set(0, 0.36, -0.05);

    // Horizontal ribbed diesel block + cooling head + belt flywheel
    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.58), primary);
    engineBlock.position.set(0, 0.62, 0.38);
    for (let f = 0; f < 5; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.018, 0.26), darkIron);
      fin.position.set(0, 0.52 + f * 0.05, 0.54);
      g.add(fin);
    }
    const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16), darkIron);
    flywheel.rotation.z = Math.PI / 2;
    flywheel.position.set(-0.26, 0.58, 0.34);
    const beltGuard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.58), secondary);
    beltGuard.position.set(-0.28, 0.50, 0.14);

    const radiatorGrille = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.30, 0.08), darkIron);
    radiatorGrille.position.set(0, 0.64, 0.69);
    const fuelTank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.32), secondary);
    fuelTank.position.set(0, 0.88, 0.28);
    const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 10), darkIron);
    tankCap.position.set(0.08, 0.97, 0.28);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.34, 8), darkIron);
    exhaust.position.set(0.24, 0.82, 0.48);

    // Curved mudguards over lugged drive wheels
    for (const s of [-1, 1]) {
      const fender = new THREE.Mesh(
        new THREE.CylinderGeometry(0.39, 0.39, 0.20, 12, 1, true, -0.7, 1.4),
        primary
      );
      fender.rotation.z = Math.PI / 2;
      fender.position.set(s * 0.36, 0.32, 0.1);
      g.add(fender);
    }

    hoodPivot.position.set(0, 0.85, 0.15);
    const hoodCover = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.52), primary);
    hoodCover.position.set(0, 0.05, 0.28);
    hoodPivot.add(hoodCover);

    const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.11, 12), darkIron);
    hlHousing.rotation.x = Math.PI / 2;
    hlHousing.position.set(0, 0.72, 0.69);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.72, 0.74);

    steeringPivot.clear();
    steeringPivot.position.set(0, 0.52, -0.2);
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 1.15, 7), darkIron);
    armL.rotation.x = 1.05;
    armL.rotation.z = -0.22;
    armL.position.set(-0.22, 0.32, -0.45);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 1.15, 7), darkIron);
    armR.rotation.x = 1.05;
    armR.rotation.z = 0.22;
    armR.position.set(0.22, 0.32, -0.45);
    const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    gripL.rotation.x = Math.PI / 2;
    gripL.position.set(-0.36, 0.56, -0.94);
    const gripR = gripL.clone();
    gripR.position.x = 0.36;
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 6), darkIron);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, 0.45, -0.68);
    steeringPivot.add(armL, armR, gripL, gripR, crossBar);

    gearLever.position.set(0.08, 0.48, -0.15);

    const wL = makeWheel(0.32, 0.16, 0x18181b, 0xfacc15);
    wL.position.set(-0.36, 0.32, 0.1);
    const wR = makeWheel(0.32, 0.16, 0x18181b, 0xfacc15);
    wR.position.set(0.36, 0.32, 0.1);

    g.add(chassis, gearbox, engineBlock, flywheel, beltGuard, radiatorGrille, fuelTank, tankCap, exhaust, hoodPivot, hlHousing, hl, steeringPivot, gearLever, wL, wR);
    g.userData.frontWheels = [];
    g.userData.allWheels = [wL, wR];
    g.userData.isHandlebar = true;
    g.userData.cockpitCamPos = new THREE.Vector3(0, 1.56, -1.08);
  } else if (spec.category === 'tractor') {
    const isArticulated = Boolean(spec.isArticulated) || spec.id === 'k_700' || spec.id === 't_150';
    const isK700 = spec.id === 'k_700';
    const isT150 = spec.id === 't_150';
    const scale = isK700 ? 1.24 : isT150 ? 1.14 : 1.0;

    // Helper: sculpted beveled tractor hood + recessed louver grille + chrome trim
    const addSculptedHoodDetails = (hp: THREE.Group, w: number, h: number, len: number, zCenter: number, snoutSlope = 0) => {
      const hoodShape = new THREE.Shape();
      hoodShape.moveTo(-w * 0.49, -h * 0.46);
      hoodShape.lineTo(w * 0.49, -h * 0.46);
      hoodShape.lineTo(w * 0.46, h * 0.32);
      hoodShape.quadraticCurveTo(w * 0.44, h * 0.50, w * 0.24, h * 0.50);
      hoodShape.lineTo(-w * 0.24, h * 0.50);
      hoodShape.quadraticCurveTo(-w * 0.44, h * 0.50, -w * 0.46, h * 0.32);
      hoodShape.closePath();
      const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
        depth: len,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.035,
        bevelSegments: 2,
      });
      hoodGeo.translate(0, 0, -len / 2);
      const hMesh = new THREE.Mesh(hoodGeo, primary);
      hMesh.position.set(0, -0.06 * scale, zCenter);
      if (snoutSlope) hMesh.rotation.x = snoutSlope;
      hp.add(hMesh);

      // Side engine cooling louver vents
      for (const s of [-1, 1]) {
        for (let lv = 0; lv < 4; lv++) {
          const louver = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.28 * scale), darkIron);
          louver.position.set(s * (w * 0.48), -0.06 * scale + (lv - 1.5) * 0.08 * scale, zCenter + 0.1 * scale);
          hp.add(louver);
        }
      }
      // Front radiator grille frame + chrome slat
      const grille = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, h * 0.78, 0.07), darkIron);
      grille.position.set(0, -0.08 * scale, zCenter + len / 2 + 0.02);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.07 * scale, 0.08), secondary);
      badge.position.set(0, 0.10 * scale, zCenter + len / 2 + 0.025);
      hp.add(grille, badge);
    };

    // Helper: realistic rear 3-point hydraulic hitch + PTO + front ballast weight rack
    const addTractorHitchAndBallast = (parentRear: THREE.Object3D, parentFront: THREE.Object3D, rearZ: number, frontZ: number) => {
      // 3-point hitch (lower links + top link + PTO guard)
      for (const s of [-1, 1]) {
        const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.07 * scale, 0.09 * scale, 0.68 * scale), darkIron);
        lowerArm.position.set(s * 0.36 * scale, 0.64 * scale, rearZ - 0.24 * scale);
        const liftRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.025 * scale, 0.52 * scale, 6), darkIron);
        liftRod.position.set(s * 0.36 * scale, 0.92 * scale, rearZ - 0.08 * scale);
        parentRear.add(lowerArm, liftRod);
      }
      const topLink = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * scale, 0.03 * scale, 0.58 * scale, 8), darkIron);
      topLink.rotation.x = Math.PI / 2 - 0.18;
      topLink.position.set(0, 1.08 * scale, rearZ - 0.20 * scale);
      const pto = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.05 * scale, 0.22 * scale, 8), darkIron);
      pto.rotation.x = Math.PI / 2;
      pto.position.set(0, 0.72 * scale, rearZ - 0.08 * scale);
      parentRear.add(topLink, pto);

      // Front cast-iron ballast weights rack
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.76 * scale, 0.16 * scale, 0.32 * scale), darkIron);
      rack.position.set(0, 0.76 * scale, frontZ);
      parentFront.add(rack);
      for (let wi = -2; wi <= 2; wi++) {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.09 * scale, 0.34 * scale, 0.28 * scale), darkIron);
        plate.position.set(wi * 0.12 * scale, 0.86 * scale, frontZ + 0.08 * scale);
        parentFront.add(plate);
      }
    };

    if (isArticulated) {
      // Articulated center joint (z = 0.06 * scale) for authentic K-700A & HTZ T-150K bending
      const jointZ = 0.06 * scale;
      const articFrontPivot = new THREE.Group();
      articFrontPivot.position.set(0, 0, jointZ);
      const articRearPivot = new THREE.Group();
      articRearPivot.position.set(0, 0, jointZ);

      const chromeExhaustMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.90 });
      const engineAluminumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.42, metalness: 0.78 });
      const rustedMufflerMat = new THREE.MeshStandardMaterial({ color: 0x5b3727, roughness: 0.88, metalness: 0.35 });
      const grilleMeshMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.78, metalness: 0.42 });

      // Core heavy lower frames & central articulated hinge with twin steering cylinders
      const frontFrame = new THREE.Mesh(
        new THREE.BoxGeometry((isK700 ? 1.18 : 0.94) * scale, 0.42 * scale, (isK700 ? 2.18 : 2.02) * scale),
        darkIron
      );
      frontFrame.position.set(0, 0.86 * scale, 1.02 * scale);
      const hingeJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.68 * scale, 12), darkIron);
      hingeJoint.position.set(0, 0.88 * scale, 0);
      for (const s of [-1, 1]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.048 * scale, 0.048 * scale, 0.76 * scale, 8), darkIron);
        cyl.rotation.x = Math.PI / 2;
        cyl.rotation.z = s * 0.16;
        cyl.position.set(s * 0.48 * scale, 0.88 * scale, 0.12 * scale);
        articFrontPivot.add(cyl);
      }
      articFrontPivot.add(frontFrame, hingeJoint);

      const rearFrame = new THREE.Mesh(
        new THREE.BoxGeometry((isK700 ? 1.16 : 0.96) * scale, 0.42 * scale, 1.88 * scale),
        darkIron
      );
      rearFrame.position.set(0, 0.86 * scale, -0.92 * scale);
      articRearPivot.add(rearFrame);

      // Front & rear axle housings
      const frontAxleBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15 * scale, 0.15 * scale, (isK700 ? 2.12 : 1.94) * scale, 10),
        darkIron
      );
      frontAxleBeam.rotation.z = Math.PI / 2;
      frontAxleBeam.position.set(0, (isK700 ? 0.84 : 0.76) * scale, 1.18 * scale);
      const rearAxleBeam = frontAxleBeam.clone();
      rearAxleBeam.position.set(0, (isK700 ? 0.84 : 0.76) * scale, -1.08 * scale);
      articFrontPivot.add(frontAxleBeam);
      articRearPivot.add(rearAxleBeam);

      if (isK700) {
        // === K-700A "КІРОВЕЦЬ" — matched 1:1 to yellow reference photo ===
        // 1. Wide heavy projecting yellow front bumper apron with recessed corner headlights & tow clevis
        const kBumper = new THREE.Mesh(new THREE.BoxGeometry(1.76 * scale, 0.30 * scale, 0.44 * scale), primary);
        kBumper.position.set(0, 1.12 * scale, 2.28 * scale);
        const kBumperSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.68 * scale, 0.12 * scale, 0.36 * scale), darkIron);
        kBumperSkirt.position.set(0, 0.94 * scale, 2.24 * scale);
        for (const s of [-1, 1]) {
          const towHook = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.12 * scale, 0.16 * scale), darkIron);
          towHook.position.set(s * 0.28 * scale, 1.06 * scale, 2.52 * scale);
          const hlPod = new THREE.Mesh(new THREE.BoxGeometry(0.18 * scale, 0.15 * scale, 0.12 * scale), darkIron);
          hlPod.position.set(s * 0.76 * scale, 1.16 * scale, 2.46 * scale);
          const hlLens = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.11 * scale, 0.04 * scale), headlightMat);
          hlLens.position.set(s * 0.76 * scale, 1.16 * scale, 2.52 * scale);
          articFrontPivot.add(towHook, hlPod, hlLens);
        }
        articFrontPivot.add(kBumper, kBumperSkirt);

        // 2. Massive wide boxy ribbed K-700A hood (full-front vertical twin radiator grilles + stamped side ribs + perforated vent louvers)
        hoodPivot.position.set(0, 1.24 * scale, 0.36 * scale);
        const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.56 * scale, 0.92 * scale, 1.72 * scale), primary);
        hoodMain.position.set(0, 0.46 * scale, 0.96 * scale);
        const hoodTopCrown = new THREE.Mesh(new THREE.BoxGeometry(1.48 * scale, 0.06 * scale, 1.66 * scale), primary);
        hoodTopCrown.position.set(0, 0.94 * scale, 0.96 * scale);
        hoodPivot.add(hoodMain, hoodTopCrown);

        // Twin stacked front rectangular mesh grilles + yellow center horizontal divider bar
        const upperGrille = new THREE.Mesh(new THREE.BoxGeometry(1.32 * scale, 0.34 * scale, 0.06 * scale), grilleMeshMat);
        upperGrille.position.set(0, 0.68 * scale, 1.82 * scale);
        const grilleDivider = new THREE.Mesh(new THREE.BoxGeometry(1.42 * scale, 0.09 * scale, 0.08 * scale), primary);
        grilleDivider.position.set(0, 0.46 * scale, 1.82 * scale);
        const lowerGrille = new THREE.Mesh(new THREE.BoxGeometry(1.32 * scale, 0.34 * scale, 0.06 * scale), grilleMeshMat);
        lowerGrille.position.set(0, 0.24 * scale, 1.82 * scale);
        hoodPivot.add(upperGrille, grilleDivider, lowerGrille);

        // Horizontal stamped side body ribs & perforated louver rows along the hood sides
        for (const s of [-1, 1]) {
          for (let rb = 0; rb < 3; rb++) {
            const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03 * scale, 0.04 * scale, 1.58 * scale), primary);
            rib.position.set(s * 0.79 * scale, (0.58 + rb * 0.13) * scale, 0.96 * scale);
            hoodPivot.add(rib);
          }
          for (let row = 0; row < 2; row++) {
            for (let slot = 0; slot < 8; slot++) {
              const louverSlot = new THREE.Mesh(new THREE.BoxGeometry(0.03 * scale, 0.036 * scale, 0.055 * scale), darkIron);
              louverSlot.position.set(s * 0.79 * scale, (0.26 + row * 0.08) * scale, (0.58 + slot * 0.095) * scale);
              hoodPivot.add(louverSlot);
            }
          }
        }

        // Signature right-side boxy yellow air-filter canister + tall yellow cyclone mushroom snorkel + tall silver vertical exhaust pipe
        const airFilterHousing = new THREE.Mesh(new THREE.BoxGeometry(0.34 * scale, 0.48 * scale, 0.46 * scale), primary);
        airFilterHousing.position.set(0.84 * scale, 0.62 * scale, 0.16 * scale);
        const cyclonePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * scale, 0.075 * scale, 0.62 * scale, 10), primary);
        cyclonePipe.position.set(0.84 * scale, 1.10 * scale, 0.16 * scale);
        const cycloneCap = new THREE.Mesh(new THREE.CylinderGeometry(0.145 * scale, 0.13 * scale, 0.12 * scale, 12), primary);
        cycloneCap.position.set(0.84 * scale, 1.44 * scale, 0.16 * scale);
        const silverExhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.062 * scale, 0.072 * scale, 1.05 * scale, 12), chromeExhaustMat);
        silverExhaust.position.set(0.56 * scale, 1.08 * scale, 0.36 * scale);
        const exhaustCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.065 * scale, 0.10 * scale, 10), darkIron);
        exhaustCap.position.set(0.56 * scale, 1.63 * scale, 0.36 * scale);
        exhaustCap.rotation.z = -0.35;
        hoodPivot.add(airFilterHousing, cyclonePipe, cycloneCap, silverExhaust, exhaustCap);

        // Engine block visible when hood opens
        const v12Block = new THREE.Mesh(new THREE.BoxGeometry(0.96 * scale, 0.68 * scale, 1.38 * scale), engineAluminumMat);
        v12Block.position.set(0, 1.38 * scale, 1.14 * scale);
        articFrontPivot.add(v12Block, hoodPivot);

        // 3. Curved yellow front wheel arch fenders wrapping over giant front wheels + boarding steps
        for (const s of [-1, 1]) {
          const fFender = new THREE.Mesh(
            new THREE.CylinderGeometry(0.98 * scale, 0.98 * scale, 0.56 * scale, 16, 1, true, -0.78, 1.56),
            primary
          );
          fFender.rotation.z = Math.PI / 2;
          fFender.position.set(s * 0.98 * scale, 0.88 * scale, 1.18 * scale);
          const fSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.52 * scale, 0.08 * scale, 0.55 * scale), primary);
          fSkirt.position.set(s * 0.98 * scale, 1.18 * scale, 0.42 * scale);
          const stepBar = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.05 * scale, 0.44 * scale), darkIron);
          stepBar.position.set(s * 0.98 * scale, 0.86 * scale, 0.12 * scale);
          articFrontPivot.add(fFender, fSkirt, stepBar);
        }

        // 4. Low-profile wide trapezoidal panoramic K-700A Cab directly above the front shoulder
        const cabZ = -0.26 * scale;
        const cabW = 1.66 * scale;
        const cabL = 1.48 * scale;
        const cabLower = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.56 * scale, cabL), primary);
        cabLower.position.set(0, 1.62 * scale, cabZ);
        // Wide slightly-domed yellow K-700A roof + low air vent hatch
        const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.74 * scale, 0.12 * scale, 1.54 * scale), primary);
        cabRoof.position.set(0, 2.66 * scale, cabZ);
        const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(1.42 * scale, 0.08 * scale, 1.24 * scale), primary);
        roofCrown.position.set(0, 2.74 * scale, cabZ);
        articFrontPivot.add(cabLower, cabRoof, roofCrown);
        addMultiPaneCabGlass(articFrontPivot, 0, 2.24 * scale, cabZ, 1.60 * scale, 0.72 * scale, 1.42 * scale, primary, glassMat);
        // Center windshield mullion bar (signature 4-pane K-700A glass look!)
        for (const mx of [-0.42, 0, 0.42]) {
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05 * scale, 0.74 * scale, 0.05 * scale), primary);
          mullion.position.set(mx * scale, 2.24 * scale, cabZ + 0.70 * scale);
          articFrontPivot.add(mullion);
        }

        // 5. Iconic K-700A flat-topped boxy-angled yellow rear fenders over rear giant wheels
        for (const s of [-1, 1]) {
          const fenderTop = new THREE.Mesh(new THREE.BoxGeometry(0.62 * scale, 0.08 * scale, 1.38 * scale), primary);
          fenderTop.position.set(s * 0.98 * scale, 1.84 * scale, -1.08 * scale);
          const fenderFrontDrop = new THREE.Mesh(new THREE.BoxGeometry(0.62 * scale, 0.54 * scale, 0.08 * scale), primary);
          fenderFrontDrop.position.set(s * 0.98 * scale, 1.56 * scale, -0.42 * scale);
          fenderFrontDrop.rotation.x = 0.25;
          const fenderRearDrop = new THREE.Mesh(new THREE.BoxGeometry(0.62 * scale, 0.62 * scale, 0.08 * scale), primary);
          fenderRearDrop.position.set(s * 0.98 * scale, 1.54 * scale, -1.78 * scale);
          fenderRearDrop.rotation.x = -0.32;
          const fenderInnerApron = new THREE.Mesh(new THREE.BoxGeometry(0.07 * scale, 0.56 * scale, 1.36 * scale), primary);
          fenderInnerApron.position.set(s * 0.68 * scale, 1.56 * scale, -1.08 * scale);
          articRearPivot.add(fenderTop, fenderFrontDrop, fenderRearDrop, fenderInnerApron);
        }
        const rearFuelTank = new THREE.Mesh(new THREE.BoxGeometry(0.92 * scale, 0.58 * scale, 0.74 * scale), darkIron);
        rearFuelTank.position.set(0, 1.36 * scale, -1.06 * scale);
        articRearPivot.add(rearFuelTank);

        // Interior seat, dash, controls
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55 * scale, 0.16 * scale, 0.52 * scale), seatMat);
        seat.position.set(0, 1.82 * scale, cabZ - 0.18 * scale);
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.55 * scale, 0.52 * scale, 0.12 * scale), seatMat);
        seatBack.position.set(0, 2.08 * scale, cabZ - 0.42 * scale);
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.18 * scale, 0.34 * scale, 0.34 * scale), darkIron);
        dash.position.set(0, 1.84 * scale, cabZ + 0.48 * scale);
        articFrontPivot.add(seat, seatBack, dash);
        g.userData.cabInteractables = addCabControlConsole(
          articFrontPivot,
          darkIron,
          0.48 * scale,
          1.82 * scale,
          cabZ + 0.12 * scale,
          false,
          false
        );
        steeringPivot.position.set(0, 2.08 * scale, cabZ + 0.32 * scale);
        steeringPivot.rotation.x = -0.62;
        gearLever.position.set(0.24 * scale, 1.62 * scale, cabZ + 0.24 * scale);
        articFrontPivot.add(steeringPivot, gearLever);

        // Wheels (dark gunmetal heavy tractor rims matching Photo 1)
        const wheelR = 0.86;
        const wheelW = 0.58;
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e2025, roughness: 0.42, metalness: 0.65 });
        const wFL = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        wFL.position.set(-0.98 * scale, wheelR, 1.18 * scale);
        const wFR = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        wFR.position.set(0.98 * scale, wheelR, 1.18 * scale);
        const wRL = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        wRL.position.set(-0.98 * scale, wheelR, -1.08 * scale);
        const wRR = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        wRR.position.set(0.98 * scale, wheelR, -1.08 * scale);
        articFrontPivot.add(wFL, wFR);
        articRearPivot.add(wRL, wRR);

        // Toggleable Dual Wheels ("Спарені колеса")
        const dFL = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        dFL.position.set(-0.98 * scale - wheelW * 1.06, wheelR, 1.18 * scale);
        const dFR = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        dFR.position.set(0.98 * scale + wheelW * 1.06, wheelR, 1.18 * scale);
        const dRL = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        dRL.position.set(-0.98 * scale - wheelW * 1.06, wheelR, -1.08 * scale);
        const dRR = makeWheel(wheelR, wheelW, 0x17191c, 0x1e2025, rimMat);
        dRR.position.set(0.98 * scale + wheelW * 1.06, wheelR, -1.08 * scale);
        [dFL, dFR, dRL, dRR].forEach((dw) => {
          dw.visible = false;
          modDualWheels.push(dw);
        });
        articFrontPivot.add(dFL, dFR);
        articRearPivot.add(dRL, dRR);

        // Optional roof LED worklight bar + rotating beacon + front weights + extra tank
        const ledBar = new THREE.Group();
        ledBar.position.set(0, 2.75 * scale, cabZ + 0.68 * scale);
        const ledBody = new THREE.Mesh(new THREE.BoxGeometry(1.18 * scale, 0.08 * scale, 0.12 * scale), darkIron);
        const ledLens = new THREE.Mesh(new THREE.BoxGeometry(1.08 * scale, 0.05 * scale, 0.04 * scale), headlightMat);
        ledLens.position.z = 0.055 * scale;
        ledBar.add(ledBody, ledLens);
        ledBar.visible = false;
        modLedLightbars.push(ledBar);
        articFrontPivot.add(ledBar);

        const beaconGrp = new THREE.Group();
        beaconGrp.position.set(-0.56 * scale, 2.79 * scale, cabZ + 0.2 * scale);
        const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.06, 10), darkIron);
        const bDome = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.07, 0.13, 10),
          new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2 })
        );
        bDome.position.y = 0.09;
        beaconGrp.add(bBase, bDome);
        beaconGrp.visible = false;
        modBeacons.push(beaconGrp);
        articFrontPivot.add(beaconGrp);

        const extraWeights = new THREE.Group();
        for (let wi = -2; wi <= 2; wi++) {
          const wp = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.36 * scale, 0.32 * scale), darkIron);
          wp.position.set(wi * 0.15 * scale, 1.06 * scale, 2.58 * scale);
          extraWeights.add(wp);
        }
        extraWeights.visible = false;
        modFrontWeights.push(extraWeights);
        articFrontPivot.add(extraWeights);

        const auxTank = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.48 * scale, 0.92 * scale), darkIron);
        auxTank.position.set(0.68 * scale, 1.15 * scale, -1.06 * scale);
        auxTank.visible = false;
        modExtraTanks.push(auxTank);
        articRearPivot.add(auxTank);

        addTractorHitchAndBallast(articRearPivot, articFrontPivot, -1.76 * scale, 2.24 * scale);
        addBlinkers(articFrontPivot, 0.88 * scale, 1.38 * scale, 2.48 * scale, cabZ - 0.65 * scale);
        addBlinkers(articRearPivot, 1.05 * scale, 1.56 * scale, -0.45 * scale, -1.74 * scale);

        g.add(articFrontPivot, articRearPivot);
        g.userData.articFrontPivot = articFrontPivot;
        g.userData.articRearPivot = articRearPivot;
        g.userData.frontWheels = [wFL, wFR];
        g.userData.allWheels = [wFL, wFR, wRL, wRR, dFL, dFR, dRL, dRR];
        g.userData.cockpitCamPos = new THREE.Vector3(0, 2.28 * scale, jointZ + cabZ - 0.05 * scale);
      } else {
        // === ХТЗ Т-150К — matched 1:1 to turquoise reference photo ===
        // 1. Narrow rectangular turquoise radiator nose + low front tow frame + U-shaped front step + protruding round headlights
        const noseShell = new THREE.Mesh(new THREE.BoxGeometry(0.92 * scale, 0.78 * scale, 0.34 * scale), primary);
        noseShell.position.set(0, 1.52 * scale, 1.94 * scale);
        const frontGrilleCore = new THREE.Mesh(new THREE.BoxGeometry(0.76 * scale, 0.64 * scale, 0.08 * scale), grilleMeshMat);
        frontGrilleCore.position.set(0, 1.50 * scale, 2.10 * scale);
        articFrontPivot.add(noseShell, frontGrilleCore);
        for (let sl = 0; sl < 5; sl++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.78 * scale, 0.03 * scale, 0.04 * scale), primary);
          slat.position.set(0, (1.26 + sl * 0.12) * scale, 2.12 * scale);
          articFrontPivot.add(slat);
        }
        // Hanging front U-stirrup boarding step & low tow clevis frame (clearly visible under nose in Photo 2)
        const frontStirrup = new THREE.Mesh(new THREE.BoxGeometry(0.46 * scale, 0.24 * scale, 0.05 * scale), darkIron);
        frontStirrup.position.set(0.32 * scale, 0.76 * scale, 1.95 * scale);
        articFrontPivot.add(frontStirrup);
        for (const s of [-1, 1]) {
          const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12 * scale, 0.04 * scale, 0.10 * scale), darkIron);
          bracket.position.set(s * 0.56 * scale, 1.24 * scale, 1.98 * scale);
          const hlCup = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * scale, 0.08 * scale, 0.12 * scale, 12), darkIron);
          hlCup.rotation.x = Math.PI / 2;
          hlCup.position.set(s * 0.64 * scale, 1.26 * scale, 2.04 * scale);
          const hlGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.082 * scale, 0.082 * scale, 0.04 * scale, 12), headlightMat);
          hlGlass.rotation.x = Math.PI / 2;
          hlGlass.position.set(s * 0.64 * scale, 1.26 * scale, 2.10 * scale);
          articFrontPivot.add(bracket, hlCup, hlGlass);
        }

        // 2. Exposed V6 silver engine bay (cutaway side hood look from Photo 2) + turquoise upper hood + cyclone pre-cleaner + rusted muffler
        const v6Block = new THREE.Mesh(new THREE.BoxGeometry(0.68 * scale, 0.54 * scale, 1.22 * scale), darkIron);
        v6Block.position.set(0, 1.32 * scale, 1.12 * scale);
        articFrontPivot.add(v6Block);
        for (const s of [-1, 1]) {
          const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.16 * scale, 1.02 * scale), engineAluminumMat);
          valveCover.position.set(s * 0.24 * scale, 1.62 * scale, 1.12 * scale);
          valveCover.rotation.z = -s * 0.28;
          const exhaustPipeSide = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.04 * scale, 0.96 * scale, 8), engineAluminumMat);
          exhaustPipeSide.rotation.x = Math.PI / 2;
          exhaustPipeSide.position.set(s * 0.36 * scale, 1.46 * scale, 1.10 * scale);
          articFrontPivot.add(valveCover, exhaustPipeSide);
        }
        const oilFilterCan = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.08 * scale, 0.24 * scale, 10), engineAluminumMat);
        oilFilterCan.position.set(0.36 * scale, 1.46 * scale, 1.56 * scale);
        articFrontPivot.add(oilFilterCan);

        hoodPivot.position.set(0, 1.76 * scale, 0.38 * scale);
        const hoodTopDeck = new THREE.Mesh(new THREE.BoxGeometry(0.92 * scale, 0.18 * scale, 1.48 * scale), primary);
        hoodTopDeck.position.set(0, 0.09 * scale, 0.72 * scale);
        const hoodSideLipL = new THREE.Mesh(new THREE.BoxGeometry(0.04 * scale, 0.18 * scale, 1.46 * scale), primary);
        hoodSideLipL.position.set(-0.44 * scale, -0.02 * scale, 0.72 * scale);
        const hoodSideLipR = hoodSideLipL.clone();
        hoodSideLipR.position.x = 0.44 * scale;
        // Signature turquoise cylindrical air pre-cleaner drum + snorkel + black mushroom cone cap
        const airDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.16 * scale, 0.26 * scale, 14), primary);
        airDrum.position.set(0, 0.26 * scale, 0.98 * scale);
        const airTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * scale, 0.065 * scale, 0.34 * scale, 10), primary);
        airTube.position.set(0, 0.52 * scale, 1.04 * scale);
        const mushroomCap = new THREE.Mesh(new THREE.ConeGeometry(0.15 * scale, 0.16 * scale, 12), darkIron);
        mushroomCap.position.set(0, 0.74 * scale, 1.04 * scale);
        // Weathered dark-brown muffler drum sitting just behind air cleaner on hood top (Photo 2!)
        const mufflerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * scale, 0.17 * scale, 0.24 * scale, 12), rustedMufflerMat);
        mufflerDrum.position.set(-0.18 * scale, 0.24 * scale, 0.58 * scale);
        hoodPivot.add(hoodTopDeck, hoodSideLipL, hoodSideLipR, airDrum, airTube, mushroomCap, mufflerDrum);
        articFrontPivot.add(hoodPivot);

        // 3. Flared turquoise front fenders hugging the front wheels cleanly
        for (const s of [-1, 1]) {
          const tFrontFender = new THREE.Mesh(
            new THREE.CylinderGeometry(0.90 * scale, 0.90 * scale, 0.46 * scale, 16, 1, true, -0.75, 1.48),
            primary
          );
          tFrontFender.rotation.z = Math.PI / 2;
          tFrontFender.position.set(s * 0.92 * scale, 0.78 * scale, 1.18 * scale);
          const fenderStepFlare = new THREE.Mesh(new THREE.BoxGeometry(0.46 * scale, 0.06 * scale, 0.56 * scale), primary);
          fenderStepFlare.position.set(s * 0.92 * scale, 1.38 * scale, 0.34 * scale);
          fenderStepFlare.rotation.x = 0.22;
          articFrontPivot.add(tFrontFender, fenderStepFlare);
        }

        // 4. Forward-sloped KhTZ T-150K Cab (slanted windshield pillars + tall door + compressor chest & 2-rung step ladder underneath!)
        const cabZ = -0.22 * scale;
        const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.48 * scale, 0.48 * scale, 1.38 * scale), primary);
        cabBase.position.set(0, 1.56 * scale, cabZ);
        // Sloped windshield side pillars & shorter roof top
        const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.52 * scale, 0.13 * scale, 1.18 * scale), primary);
        cabRoof.position.set(0, 2.74 * scale, cabZ - 0.12 * scale);
        const roofHatch = new THREE.Mesh(new THREE.BoxGeometry(0.76 * scale, 0.07 * scale, 0.64 * scale), primary);
        roofHatch.position.set(0, 2.82 * scale, cabZ - 0.12 * scale);
        articFrontPivot.add(cabBase, cabRoof, roofHatch);

        // Tall rectangular cab side walls/doors + rear door hinges + door grab handles
        for (const s of [-1, 1]) {
          const doorBody = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.62 * scale, 1.04 * scale), primary);
          doorBody.position.set(s * 0.71 * scale, 1.88 * scale, cabZ - 0.14 * scale);
          const rearPillar = new THREE.Mesh(new THREE.BoxGeometry(0.10 * scale, 1.02 * scale, 0.20 * scale), primary);
          rearPillar.position.set(s * 0.71 * scale, 2.24 * scale, cabZ - 0.62 * scale);
          const frontSlantPillar = new THREE.Mesh(new THREE.BoxGeometry(0.09 * scale, 1.04 * scale, 0.10 * scale), primary);
          frontSlantPillar.position.set(s * 0.70 * scale, 2.24 * scale, cabZ + 0.56 * scale);
          frontSlantPillar.rotation.x = 0.24; // signature T-150K backward rake!
          const grabRail = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * scale, 0.018 * scale, 0.68 * scale, 6), primary);
          grabRail.position.set(s * 0.78 * scale, 2.18 * scale, cabZ + 0.36 * scale);
          grabRail.rotation.x = 0.20;
          // Compressor / battery box hanging below cab floor + 2-rung metal step ladder (Photo 2!)
          const underBox = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.32 * scale, 0.72 * scale), primary);
          underBox.position.set(s * 0.52 * scale, 1.18 * scale, cabZ - 0.08 * scale);
          const stepDeck = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.06 * scale, 0.56 * scale), darkIron);
          stepDeck.position.set(s * 0.78 * scale, 1.12 * scale, cabZ - 0.08 * scale);
          const lowerStirrup = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.04 * scale, 0.44 * scale), darkIron);
          lowerStirrup.position.set(s * 0.78 * scale, 0.82 * scale, cabZ - 0.08 * scale);
          articFrontPivot.add(doorBody, rearPillar, frontSlantPillar, grabRail, underBox, stepDeck, lowerStirrup);
        }
        // Slanted front windshield glass + side & rear cab glass
        const frontGlassT150 = new THREE.Mesh(new THREE.PlaneGeometry(1.36 * scale, 0.94 * scale), glassMat);
        frontGlassT150.position.set(0, 2.24 * scale, cabZ + 0.56 * scale);
        frontGlassT150.rotation.x = -0.24;
        frontGlassT150.renderOrder = 2;
        const rearGlassT150 = new THREE.Mesh(new THREE.PlaneGeometry(1.32 * scale, 0.78 * scale), glassMat);
        rearGlassT150.position.set(0, 2.28 * scale, cabZ - 0.69 * scale);
        rearGlassT150.rotation.y = Math.PI;
        rearGlassT150.renderOrder = 2;
        const sideGlassL = new THREE.Mesh(new THREE.PlaneGeometry(0.92 * scale, 0.58 * scale), glassMat);
        sideGlassL.position.set(-0.71 * scale, 2.38 * scale, cabZ - 0.14 * scale);
        sideGlassL.rotation.y = -Math.PI / 2;
        sideGlassL.renderOrder = 2;
        const sideGlassR = sideGlassL.clone();
        sideGlassR.position.x = 0.71 * scale;
        sideGlassR.rotation.y = Math.PI / 2;
        articFrontPivot.add(frontGlassT150, rearGlassT150, sideGlassL, sideGlassR);

        // 5. Rear half-frame sweeping rounded turquoise fenders hugging rear wheels + rear mudflaps + hydraulic tank
        const rearHydraulicBox = new THREE.Mesh(new THREE.BoxGeometry(0.86 * scale, 0.52 * scale, 0.68 * scale), primary);
        rearHydraulicBox.position.set(0, 1.32 * scale, -0.78 * scale);
        articRearPivot.add(rearHydraulicBox);
        for (const s of [-1, 1]) {
          const rearFender = new THREE.Mesh(
            new THREE.CylinderGeometry(0.88 * scale, 0.88 * scale, 0.50 * scale, 16, 1, true, -0.82, 1.64),
            primary
          );
          rearFender.rotation.z = Math.PI / 2;
          rearFender.position.set(s * 0.92 * scale, 0.78 * scale, -1.08 * scale);
          const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.48 * scale, 0.42 * scale, 0.05 * scale), darkIron);
          mudFlap.position.set(s * 0.92 * scale, 0.84 * scale, -1.86 * scale);
          mudFlap.rotation.x = -0.15;
          articRearPivot.add(rearFender, mudFlap);
        }

        // Interior seat, dash, controls
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54 * scale, 0.16 * scale, 0.50 * scale), seatMat);
        seat.position.set(0, 1.84 * scale, cabZ - 0.18 * scale);
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54 * scale, 0.54 * scale, 0.12 * scale), seatMat);
        seatBack.position.set(0, 2.12 * scale, cabZ - 0.42 * scale);
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.12 * scale, 0.34 * scale, 0.34 * scale), darkIron);
        dash.position.set(0, 1.84 * scale, cabZ + 0.42 * scale);
        articFrontPivot.add(seat, seatBack, dash);
        g.userData.cabInteractables = addCabControlConsole(
          articFrontPivot,
          darkIron,
          0.46 * scale,
          1.84 * scale,
          cabZ + 0.06 * scale,
          false,
          false
        );
        steeringPivot.position.set(0, 2.08 * scale, cabZ + 0.24 * scale);
        steeringPivot.rotation.x = -0.62;
        gearLever.position.set(0.24 * scale, 1.62 * scale, cabZ + 0.18 * scale);
        articFrontPivot.add(steeringPivot, gearLever);

        // Matching turquoise deep-dish rims (synced with customColor when repainted!)
        const tRimMat = new THREE.MeshPhysicalMaterial({
          color: spec.primaryColor,
          roughness: 0.38,
          metalness: 0.32,
          clearcoat: 0.45,
        });
        g.userData.paintedRimMat = tRimMat;

        const wheelR = 0.78;
        const wheelW = 0.48;
        const wFL = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        wFL.position.set(-0.92 * scale, wheelR, 1.18 * scale);
        const wFR = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        wFR.position.set(0.92 * scale, wheelR, 1.18 * scale);
        const wRL = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        wRL.position.set(-0.92 * scale, wheelR, -1.08 * scale);
        const wRR = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        wRR.position.set(0.92 * scale, wheelR, -1.08 * scale);
        articFrontPivot.add(wFL, wFR);
        articRearPivot.add(wRL, wRR);

        // Toggleable Dual Wheels ("Спарені колеса")
        const dFL = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        dFL.position.set(-0.92 * scale - wheelW * 1.06, wheelR, 1.18 * scale);
        const dFR = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        dFR.position.set(0.92 * scale + wheelW * 1.06, wheelR, 1.18 * scale);
        const dRL = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        dRL.position.set(-0.92 * scale - wheelW * 1.06, wheelR, -1.08 * scale);
        const dRR = makeWheel(wheelR, wheelW, 0x17191c, 0x00a5b5, tRimMat);
        dRR.position.set(0.92 * scale + wheelW * 1.06, wheelR, -1.08 * scale);
        [dFL, dFR, dRL, dRR].forEach((dw) => {
          dw.visible = false;
          modDualWheels.push(dw);
        });
        articFrontPivot.add(dFL, dFR);
        articRearPivot.add(dRL, dRR);

        // Optional roof LED worklight bar + rotating beacon + front weights + extra tank
        const ledBar = new THREE.Group();
        ledBar.position.set(0, 2.84 * scale, cabZ + 0.44 * scale);
        const ledBody = new THREE.Mesh(new THREE.BoxGeometry(1.06 * scale, 0.08 * scale, 0.12 * scale), darkIron);
        const ledLens = new THREE.Mesh(new THREE.BoxGeometry(0.96 * scale, 0.05 * scale, 0.04 * scale), headlightMat);
        ledLens.position.z = 0.055 * scale;
        ledBar.add(ledBody, ledLens);
        ledBar.visible = false;
        modLedLightbars.push(ledBar);
        articFrontPivot.add(ledBar);

        const beaconGrp = new THREE.Group();
        beaconGrp.position.set(-0.48 * scale, 2.86 * scale, cabZ + 0.02 * scale);
        const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.06, 10), darkIron);
        const bDome = new THREE.Mesh(
          new THREE.CylinderGeometry(0.058, 0.068, 0.12, 10),
          new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2 })
        );
        bDome.position.y = 0.085;
        beaconGrp.add(bBase, bDome);
        beaconGrp.visible = false;
        modBeacons.push(beaconGrp);
        articFrontPivot.add(beaconGrp);

        const extraWeights = new THREE.Group();
        for (let wi = -2; wi <= 2; wi++) {
          const wp = new THREE.Mesh(new THREE.BoxGeometry(0.10 * scale, 0.34 * scale, 0.30 * scale), darkIron);
          wp.position.set(wi * 0.13 * scale, 0.94 * scale, 2.18 * scale);
          extraWeights.add(wp);
        }
        extraWeights.visible = false;
        modFrontWeights.push(extraWeights);
        articFrontPivot.add(extraWeights);

        const auxTank = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.44 * scale, 0.82 * scale), darkIron);
        auxTank.position.set(0.62 * scale, 1.05 * scale, -0.82 * scale);
        auxTank.visible = false;
        modExtraTanks.push(auxTank);
        articRearPivot.add(auxTank);

        addTractorHitchAndBallast(articRearPivot, articFrontPivot, -1.72 * scale, 2.02 * scale);
        addBlinkers(articFrontPivot, 0.82 * scale, 1.32 * scale, 2.08 * scale, cabZ - 0.62 * scale);
        addBlinkers(articRearPivot, 0.96 * scale, 1.36 * scale, -0.45 * scale, -1.74 * scale);

        g.add(articFrontPivot, articRearPivot);
        g.userData.articFrontPivot = articFrontPivot;
        g.userData.articRearPivot = articRearPivot;
        g.userData.frontWheels = [wFL, wFR];
        g.userData.allWheels = [wFL, wFR, wRL, wRR, dFL, dFR, dRL, dRR];
        g.userData.cockpitCamPos = new THREE.Vector3(0, 2.34 * scale, jointZ + cabZ - 0.08 * scale);
      }
    } else {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05 * scale, 0.42 * scale, 3.35 * scale), darkIron);
      frame.position.y = 0.84 * scale;
      // Front oscillating axle beam & steering tie rod
      const frontAxle = new THREE.Mesh(new THREE.BoxGeometry(1.78 * scale, 0.14 * scale, 0.16 * scale), darkIron);
      frontAxle.position.set(0, 0.50 * scale, 1.18 * scale);
      const rearAxleHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.16 * scale, 1.92 * scale, 10), darkIron);
      rearAxleHousing.rotation.z = Math.PI / 2;
      rearAxleHousing.position.set(0, 0.82 * scale, -0.88 * scale);
      g.add(frame, frontAxle, rearAxleHousing);

      // Curved rear mudguard fenders + front fenders
      for (const s of [-1, 1]) {
        const rearFender = new THREE.Mesh(
          new THREE.CylinderGeometry(0.92 * scale, 0.92 * scale, 0.56 * scale, 14, 1, true, -0.8, 1.6),
          primary
        );
        rearFender.rotation.z = Math.PI / 2;
        rearFender.position.set(s * 0.98 * scale, 0.82 * scale, -0.88 * scale);
        const frontFender = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56 * scale, 0.56 * scale, 0.36 * scale, 10, 1, true, -0.65, 1.3),
          darkIron
        );
        frontFender.rotation.z = Math.PI / 2;
        frontFender.position.set(s * 0.92 * scale, 0.48 * scale, 1.18 * scale);
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.05, 0.42 * scale), darkIron);
        step.position.set(s * 0.82 * scale, 0.78 * scale, -0.18 * scale);
        g.add(rearFender, frontFender, step);
      }

      const engineBlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.75 * scale, 0.65 * scale, 1.35 * scale),
        new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.6, metalness: 0.8 })
      );
      engineBlock.position.set(0, 1.35 * scale, 0.75 * scale);
      const batteryBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.22), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 }));
      batteryBox.position.set(0.35 * scale, 1.35 * scale, 0.1 * scale);
      const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.68 * scale, 0.62 * scale, 0.14), new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.35, metalness: 0.85 }));
      radiator.position.set(0, 1.38 * scale, 1.48 * scale);
      g.add(engineBlock, batteryBox, radiator);

      hoodPivot.position.set(0, 1.68 * scale, 0.02 * scale);
      addSculptedHoodDetails(hoodPivot, 0.96 * scale, 0.56 * scale, 1.56 * scale, 0.78 * scale, 0.02);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 1.18 * scale, 10), darkIron);
      exhaust.position.set(0.32 * scale, 0.65 * scale, 1.05 * scale);
      const exCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.14 * scale, 10), darkIron);
      exCap.position.set(0.32 * scale, 1.25 * scale, 1.05 * scale);
      exCap.rotation.z = 0.32;
      const airFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.28, 10), darkIron);
      airFilter.position.set(-0.22 * scale, 0.42 * scale, 1.05 * scale);
      hoodPivot.add(exhaust, exCap, airFilter);

      for (const s of [-1, 1]) {
        const hlPod = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.09, 0.12, 12), darkIron);
        hlPod.rotation.x = Math.PI / 2;
        hlPod.position.set(s * 0.56 * scale, -0.22 * scale, 1.44 * scale);
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.04, 12), headlightMat);
        hl.rotation.x = Math.PI / 2;
        hl.position.set(s * 0.56 * scale, -0.22 * scale, 1.49 * scale);
        hoodPivot.add(hlPod, hl);
      }
      g.add(hoodPivot);

      const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.55 * scale, 0.52 * scale, 1.45 * scale), secondary);
      cabBase.position.set(0, 1.32 * scale, -0.78 * scale);
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.68 * scale, 0.14 * scale, 1.58 * scale), secondary);
      cabRoof.position.set(0, 2.72 * scale, -0.78 * scale);
      const roofVisor = new THREE.Mesh(new THREE.BoxGeometry(1.48 * scale, 0.08 * scale, 0.24 * scale), primary);
      roofVisor.position.set(0, 2.66 * scale, -0.02 * scale);
      g.add(cabBase, cabRoof, roofVisor);
      addMultiPaneCabGlass(g, 0, 2.13 * scale, -0.78 * scale, 1.52 * scale, 1.02 * scale, 1.42 * scale, secondary, glassMat);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55 * scale, 0.16 * scale, 0.52 * scale), seatMat);
      seat.position.set(0, 1.66 * scale, -0.96 * scale);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.55 * scale, 0.58 * scale, 0.12 * scale), seatMat);
      seatBack.position.set(0, 1.98 * scale, -1.2 * scale);
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.12 * scale, 0.36 * scale, 0.34 * scale), darkIron);
      dash.position.set(0, 1.68 * scale, -0.24 * scale);
      const gaugePod = new THREE.Mesh(
        new THREE.BoxGeometry(0.58 * scale, 0.14 * scale, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x1e293b, emissiveIntensity: 0.45 })
      );
      gaugePod.position.set(0, 1.88 * scale, -0.28 * scale);
      g.add(seat, seatBack, dash, gaugePod);

      g.userData.cabInteractables = addCabControlConsole(g, darkIron, 0.48 * scale, 1.66 * scale, -0.62 * scale, false, false);

      steeringPivot.position.set(0, 1.92 * scale, -0.44 * scale);
      steeringPivot.rotation.x = -0.62;
      gearLever.position.set(0.24 * scale, 1.45 * scale, -0.5 * scale);
      g.add(steeringPivot, gearLever);

      const frontR = 0.48;
      const rearR = 0.82;
      const wheelColor = 0xe5e7eb;
      const wFL = makeWheel(frontR, 0.34 * scale, 0x18181b, wheelColor);
      wFL.position.set(-0.92 * scale, frontR, 1.18 * scale);
      const wFR = makeWheel(frontR, 0.34 * scale, 0x18181b, wheelColor);
      wFR.position.set(0.92 * scale, frontR, 1.18 * scale);
      const wRL = makeWheel(rearR, 0.5 * scale, 0x18181b, wheelColor);
      wRL.position.set(-0.98 * scale, rearR, -0.88 * scale);
      const wRR = makeWheel(rearR, 0.5 * scale, 0x18181b, wheelColor);
      wRR.position.set(0.98 * scale, rearR, -0.88 * scale);
      // Optional Dual Rear Wheels for standard tractors
      const dRL = makeWheel(rearR, 0.5 * scale, 0x18181b, wheelColor);
      dRL.position.set(-0.98 * scale - 0.54 * scale, rearR, -0.88 * scale);
      dRL.visible = false;
      const dRR = makeWheel(rearR, 0.5 * scale, 0x18181b, wheelColor);
      dRR.position.set(0.98 * scale + 0.54 * scale, rearR, -0.88 * scale);
      dRR.visible = false;
      modDualWheels.push(dRL, dRR);
      g.add(wFL, wFR, wRL, wRR, dRL, dRR);

      // Optional front weights, extra fuel tank, LED lightbar & beacon
      const stdWeights = new THREE.Group();
      for (let wi = -2; wi <= 2; wi++) {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.09 * scale, 0.36 * scale, 0.28 * scale), darkIron);
        plate.position.set(wi * 0.13 * scale, 0.88 * scale, 1.98 * scale);
        stdWeights.add(plate);
      }
      stdWeights.visible = false;
      modFrontWeights.push(stdWeights);
      const stdAuxTank = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.42 * scale, 0.72 * scale), darkIron);
      stdAuxTank.position.set(-0.68 * scale, 0.92 * scale, -0.15 * scale);
      stdAuxTank.visible = false;
      modExtraTanks.push(stdAuxTank);
      g.add(stdWeights, stdAuxTank);

      addTractorHitchAndBallast(g, g, -1.62 * scale, 1.72 * scale);
      addBlinkers(g, 0.86 * scale, 1.62 * scale, 1.54 * scale, -1.52 * scale);
      g.userData.frontWheels = [wFL, wFR];
      g.userData.allWheels = [wFL, wFR, wRL, wRR, dRL, dRR];
      g.userData.cockpitCamPos = new THREE.Vector3(0, 2.28 * scale, -0.86 * scale);
    }
  } else if (spec.category === 'combine') {
    const isModernClaas = spec.id === 'claas_tucano' || spec.id === 'john_deere';
    const isPotato = spec.id === 'harvester_potato';
    const isBeet = spec.id === 'harvester_beet';
    const isSk6 = spec.id === 'sk6_kolos';
    const isDon = spec.id === 'don_1500a' || spec.id === 'don_1500b';

    const sc = isModernClaas ? 0.96 : isBeet ? 0.98 : 0.84;
    const combineRoot = new THREE.Group();
    combineRoot.scale.set(sc, sc, sc);

    // Stepped hull: rear threshing body stops at z = +0.86 so panoramic cab sits cleanly in front on lower deck!
    const bodyW = isPotato ? 2.25 : isBeet ? 2.85 : isDon ? 2.75 : 2.55;
    const rearBodyL = isPotato ? 3.2 : isBeet ? 4.3 : isDon ? 3.85 : 3.55;
    const rearCenterZ = 0.86 - rearBodyL / 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 2.02, rearBodyL), primary);
    body.position.set(0, 1.78, rearCenterZ);

    // Lower front chassis deck under the cab + heavy drive axle
    const frontChassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.9, 0.72, 1.72), darkIron);
    frontChassis.position.set(0, 1.18, 1.62);
    const frontApron = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.94, 0.34, 1.62), primary);
    frontApron.position.set(0, 1.68, 1.6);
    const rearStrawChopper = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.82, 0.68, 0.85), secondary);
    rearStrawChopper.position.set(0, 1.24, rearCenterZ - rearBodyL / 2 - 0.32);
    rearStrawChopper.rotation.x = 0.35;
    combineRoot.add(body, frontChassis, frontApron, rearStrawChopper);

    // Side belt drive shields, pulley drums & catwalk safety handrails
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.4 });
    const sideShieldL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, rearBodyL * 0.68), secondary);
    sideShieldL.position.set(-bodyW / 2 - 0.04, 1.68, rearCenterZ + 0.12);
    const sideShieldR = sideShieldL.clone();
    sideShieldR.position.x = bodyW / 2 + 0.04;
    // Exposed belt pulleys on side casing
    for (const pz of [0.15, -0.75, -1.55]) {
      const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 14), darkIron);
      pulley.rotation.z = Math.PI / 2;
      pulley.position.set(bodyW / 2 + 0.10, 1.68, pz);
      combineRoot.add(pulley);
    }
    // Catwalk landing + yellow tubular railing on left boarding side
    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 1.55), darkIron);
    catwalk.position.set(-bodyW / 2 - 0.16, 1.88, 1.35);
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 6), railMat);
    topRail.rotation.x = Math.PI / 2;
    topRail.position.set(-bodyW / 2 - 0.36, 2.55, 1.35);
    const railPostF = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6), railMat);
    railPostF.position.set(-bodyW / 2 - 0.36, 2.22, 2.05);
    const railPostR = railPostF.clone();
    railPostR.position.z = 0.65;
    combineRoot.add(sideShieldL, sideShieldR, catwalk, topRail, railPostF, railPostR);

    if (isModernClaas) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 2.9), secondary);
      pod.position.set(0, 2.98, -1.25);
      const radDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.22, 16), shieldMat);
      radDrum.rotation.z = Math.PI / 2;
      radDrum.position.set(bodyW / 2 + 0.06, 2.45, -1.9);
      combineRoot.add(pod, radDrum);
    } else if (isDon) {
      const engDeck = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.62, 1.62), secondary);
      engDeck.position.set(0, 2.96, -2.02);
      const strawHood = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.92, 1.18, 0.72), primary);
      strawHood.position.set(0, 1.48, rearCenterZ - rearBodyL / 2 - 0.22);
      strawHood.rotation.x = 0.26;
      const radBacking = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.78, 0.08), shieldMat);
      radBacking.position.set(0, 2.78, -2.84);
      combineRoot.add(engDeck, strawHood, radBacking);
      for (let s = 0; s < 4; s++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.1), secondary);
        slat.position.set(0, 2.52 + s * 0.17, -2.88);
        combineRoot.add(slat);
      }
      for (let gIdx = 0; gIdx < 5; gIdx++) {
        const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 1.35), shieldMat);
        lBar.position.set(-bodyW / 2 - 0.04, 2.28 + gIdx * 0.11, -1.65);
        const rBar = lBar.clone();
        rBar.position.x = bodyW / 2 + 0.04;
        combineRoot.add(lBar, rBar);
      }
    } else if (isSk6) {
      const humpL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 2.35), primary);
      humpL.position.set(-1.12, 2.75, -0.2);
      const humpR = humpL.clone();
      humpR.position.x = 1.12;
      const radiatorBack = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 0.9), secondary);
      radiatorBack.position.set(0, 2.82, -2.25);
      combineRoot.add(humpL, humpR, radiatorBack);
    }

    // Grain / Root Hopper (hollow bunker with opening lids)
    const hopperGroup = new THREE.Group();
    hopperGroup.position.set(0, 2.82, -0.45);
    const hopperFloor = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 2.08), darkIron);
    hopperFloor.position.set(0, 0.05, 0);
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 2.12), secondary);
    wallL.position.set(-1.05, 0.35, 0);
    const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 2.12), secondary);
    wallR.position.set(1.05, 0.35, 0);
    const wallF = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 0.1), secondary);
    wallF.position.set(0, 0.35, 1.04);
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 0.1), secondary);
    wallB.position.set(0, 0.35, -1.04);

    const wheatMat = new THREE.MeshStandardMaterial({ color: isPotato ? 0xb48a46 : isBeet ? 0x8b4528 : 0xd9a426, roughness: 0.85 });
    const hopperGrain = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.62, 1.95), wheatMat);
    hopperGrain.position.set(0, 0.1, 0);
    hopperGrain.scale.y = 0.02;
    hopperGrain.visible = false;

    const hopperLidLeftPivot = new THREE.Group();
    hopperLidLeftPivot.position.set(-1.06, 0.68, 0);
    const lidLeft = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 2.08), secondary);
    lidLeft.position.set(0.53, 0.02, 0);
    hopperLidLeftPivot.add(lidLeft);

    const hopperLidRightPivot = new THREE.Group();
    hopperLidRightPivot.position.set(1.06, 0.68, 0);
    const lidRight = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 2.08), secondary);
    lidRight.position.set(-0.53, 0.02, 0);
    hopperLidRightPivot.add(lidRight);

    hopperGroup.add(hopperFloor, wallL, wallR, wallF, wallB, hopperGrain, hopperLidLeftPivot, hopperLidRightPivot);

    // Panoramic transparent Combine Cab cleanly mounted ABOVE front deck
    const cabMat = isDon ? secondary : primary;
    const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.28, 1.62), cabMat);
    cabBase.position.set(0, 1.96, 1.68);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.16, 1.84), secondary);
    cabRoof.position.set(0, 3.46, 1.72);
    combineRoot.add(cabBase, cabRoof);
    addMultiPaneCabGlass(combineRoot, 0, 2.74, 1.68, 1.68, 1.32, 1.54, cabMat, glassMat);

    // Boarding ladder + cab mirrors + roof work lights
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 0.42), darkIron);
    ladder.position.set(-1.26, 1.28, 1.55);
    ladder.rotation.z = 0.16;
    const mirL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.16), darkIron);
    mirL.position.set(-1.04, 2.95, 2.38);
    const mirR = mirL.clone();
    mirR.position.x = 1.04;
    for (const wx of [-0.76, -0.35, 0.35, 0.76]) {
      const cHl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 10), headlightMat);
      cHl.rotation.x = Math.PI / 2;
      cHl.position.set(wx, 3.42, 2.58);
      combineRoot.add(cHl);
    }
    combineRoot.add(ladder, mirL, mirR);

    const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.52), seatMat);
    cSeat.position.set(0, 2.18, 1.45);
    const cDash = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.34, 0.3), darkIron);
    cDash.position.set(0, 2.28, 2.18);
    combineRoot.add(cSeat, cDash);

    g.userData.cabInteractables = addCabControlConsole(
      combineRoot,
      darkIron,
      0.52,
      2.28,
      1.72,
      true,
      Boolean(spec.supportsCombineComputer)
    );

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 1.05, 10), darkIron);
    exhaust.position.set(0.95, 3.1, -2.35);

    const headerPivot = new THREE.Group();
    headerPivot.position.set(0, 1.04, 2.15);
    const feederThroat = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.54, 1.02), darkIron);
    feederThroat.position.set(0, -0.1, 0.44);
    // Twin hydraulic feeder lift cylinders
    for (const s of [-1, 1]) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.88, 8), darkIron);
      cyl.rotation.x = 0.85;
      cyl.position.set(s * 0.54, -0.34, 0.28);
      headerPivot.add(cyl);
    }
    headerPivot.add(feederThroat);
    headerPivot.rotation.x = -0.22;

    const augerPivot = new THREE.Group();
    augerPivot.position.set(-1.18, 2.98, -0.5);
    const augerElbow = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 10), secondary);
    augerPivot.add(augerElbow);
    const augerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 12), secondary);
    augerTube.rotation.x = Math.PI / 2 - 0.14;
    augerTube.position.set(0, 0.26, -1.78);
    augerPivot.add(augerTube);
    const augerSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.42, 10), darkIron);
    augerSpout.position.set(0, 0.36, -3.55);
    augerPivot.add(augerSpout);

    const streamMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      roughness: 0.7,
    });
    const grainStream = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.2, 3.1, 8), streamMat);
    grainStream.position.set(0, -1.35, -3.55);
    grainStream.visible = false;
    augerPivot.add(grainStream);

    steeringPivot.position.set(0, 2.52, 1.98);
    steeringPivot.rotation.x = -0.55;
    gearLever.position.set(-0.4, 2.18, 1.82);
    hoodPivot.position.set(0, 2.92, -2.05);

    const wFL = makeWheel(isPotato ? 0.64 : 0.82, 0.54, 0x18181b, 0xe5e7eb);
    wFL.position.set(-1.42, isPotato ? 0.64 : 0.82, 1.38);
    const wFR = makeWheel(isPotato ? 0.64 : 0.82, 0.54, 0x18181b, 0xe5e7eb);
    wFR.position.set(1.42, isPotato ? 0.64 : 0.82, 1.38);
    const wRL = makeWheel(0.5, 0.34, 0x18181b, 0xe5e7eb);
    wRL.position.set(-1.14, 0.5, -2.35);
    const wRR = makeWheel(0.5, 0.34, 0x18181b, 0xe5e7eb);
    wRR.position.set(1.14, 0.5, -2.35);
    const allWheels = [wFL, wFR, wRL, wRR];

    if (isBeet) {
      const wML = makeWheel(0.7, 0.48, 0x18181b, 0xd4d4d8);
      wML.position.set(-1.38, 0.7, -0.5);
      const wMR = makeWheel(0.7, 0.48, 0x18181b, 0xd4d4d8);
      wMR.position.set(1.38, 0.7, -0.5);
      combineRoot.add(wML, wMR);
      allWheels.push(wML, wMR);
    }

    // Optional Dual Front Drive Wheels on combines
    const dFL = makeWheel(isPotato ? 0.64 : 0.82, 0.54, 0x18181b, 0xe5e7eb);
    dFL.position.set(-1.98, isPotato ? 0.64 : 0.82, 1.38);
    dFL.visible = false;
    const dFR = makeWheel(isPotato ? 0.64 : 0.82, 0.54, 0x18181b, 0xe5e7eb);
    dFR.position.set(1.98, isPotato ? 0.64 : 0.82, 1.38);
    dFR.visible = false;
    modDualWheels.push(dFL, dFR);
    allWheels.push(dFL, dFR);

    // Optional combine extra fuel drum
    const cAuxTank = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.96), darkIron);
    cAuxTank.position.set(bodyW / 2 + 0.16, 1.12, -1.25);
    cAuxTank.visible = false;
    modExtraTanks.push(cAuxTank);

    combineRoot.add(body, hopperGroup, exhaust, headerPivot, augerPivot, steeringPivot, gearLever, hoodPivot, wFL, wFR, wRL, wRR, dFL, dFR, cAuxTank);
    addBlinkers(combineRoot, 1.05, 2.25, 2.48, -2.85);
    g.add(combineRoot);
    g.userData.headerPivot = headerPivot;
    g.userData.hopperLidLeft = hopperLidLeftPivot;
    g.userData.hopperLidRight = hopperLidRightPivot;
    g.userData.hopperGrain = hopperGrain;
    g.userData.augerPivot = augerPivot;
    g.userData.augerSpout = augerSpout;
    g.userData.grainStream = grainStream;
    g.userData.frontWheels = [wRL, wRR];
    g.userData.allWheels = allWheels;
    g.userData.cockpitCamPos = new THREE.Vector3(0, 2.86 * sc, 1.58 * sc);
  } else if (spec.category === 'moto') {
    const supportsSidecar = Boolean(spec.supportsSidecar);
    const isEnduro = spec.id === 'enduro_250';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.20, isEnduro ? 0.34 : 0.38, 1.44), darkIron);
    frame.position.y = isEnduro ? 0.76 : 0.64;

    // Contoured teardrop/enduro tank + tank cap + seat cushion
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(isEnduro ? 0.13 : 0.16, isEnduro ? 0.11 : 0.15, 0.56, 10), primary);
    tank.rotation.x = Math.PI / 2;
    tank.scale.set(1.15, 1.0, 0.85);
    tank.position.set(0, isEnduro ? 1.02 : 0.92, 0.24);
    const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), darkIron);
    tankCap.position.set(0, isEnduro ? 1.15 : 1.06, 0.30);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(isEnduro ? 0.22 : 0.28, 0.12, 0.72), darkIron);
    seat.position.set(0, isEnduro ? 0.96 : 0.85, -0.32);

    // Finned cylinder engine block + twin exhaust pipes & mufflers + rear swingarm shocks
    const eng = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.34), new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.4, metalness: 0.82 }));
    eng.position.set(0, 0.52, 0.08);
    const chromeMatMoto = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 });
    if (!isEnduro) {
      for (const s of [-1, 1]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.95, 8), chromeMatMoto);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(s * 0.22, 0.32, -0.32);
        const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), darkIron);
        shock.rotation.x = -0.35;
        shock.position.set(s * 0.14, 0.58, -0.56);
        g.add(pipe, shock);
      }
      // Classic round chrome headlight + twin fork tubes + front & rear fenders
      const hlBucket = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.14, 12), darkIron);
      hlBucket.rotation.x = Math.PI / 2;
      hlBucket.position.set(0, 1.0, 0.66);
      const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12), headlightMat);
      hlLens.rotation.x = Math.PI / 2;
      hlLens.position.set(0, 1.0, 0.73);
      for (const s of [-1, 1]) {
        const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.020, 0.72, 8), chromeMatMoto);
        fork.rotation.x = -0.34;
        fork.position.set(s * 0.10, 0.70, 0.64);
        g.add(fork);
      }
      const frontFender = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 12, 1, true, -0.8, 1.6), primary);
      frontFender.rotation.z = Math.PI / 2;
      frontFender.position.set(0, 0.34, 0.72);
      const rearFender = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.16, 12, 1, true, -0.9, 1.8), primary);
      rearFender.rotation.z = Math.PI / 2;
      rearFender.position.set(0, 0.34, -0.68);
      g.add(hlBucket, hlLens, frontFender, rearFender);
    }

    steeringPivot.position.set(0, isEnduro ? 1.18 : 1.08, 0.58);
    const hbar = new THREE.Mesh(new THREE.BoxGeometry(isEnduro ? 0.82 : 0.76, 0.04, 0.04), darkIron);
    const gripML = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    gripML.rotation.z = Math.PI / 2;
    gripML.position.set(isEnduro ? -0.36 : -0.33, 0, 0);
    const gripMR = gripML.clone();
    gripMR.position.x = -gripML.position.x;
    steeringPivot.clear();
    steeringPivot.add(hbar, gripML, gripMR);

    if (isEnduro) {
      const highFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.52), primary);
      highFender.position.set(0, 0.88, 0.78);
      highFender.rotation.x = 0.25;
      const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.78, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }));
      forkL.position.set(-0.11, 0.75, 0.68);
      forkL.rotation.x = -0.32;
      const forkR = forkL.clone();
      forkR.position.x = 0.11;
      const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.52, 8), darkIron);
      muffler.rotation.x = Math.PI / 2 - 0.35;
      muffler.position.set(0.16, 0.78, -0.52);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.05), primary);
      plate.position.set(0, 1.08, 0.64);
      const hlEnduro = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.04), headlightMat);
      hlEnduro.position.set(0, 1.08, 0.67);
      g.add(highFender, forkL, forkR, muffler, plate, hlEnduro);
    }

    const wF = makeWheel(isEnduro ? 0.38 : 0.34, 0.11, 0x18181b, isEnduro ? 0x1f2937 : 0xd4d4d8);
    wF.position.set(0, isEnduro ? 0.38 : 0.34, 0.72);
    const wR = makeWheel(isEnduro ? 0.36 : 0.34, 0.13, 0x18181b, isEnduro ? 0x1f2937 : 0xd4d4d8);
    wR.position.set(0, isEnduro ? 0.36 : 0.34, -0.68);
    g.add(frame, tank, tankCap, seat, eng, steeringPivot, wF, wR);
    addBlinkers(g, 0.24, isEnduro ? 1.05 : 0.92, 0.62, -0.78);
    g.userData.isHandlebar = true;

    const allW = [wF, wR];
    if (supportsSidecar) {
      const sidecarGroup = new THREE.Group();
      const strut1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), darkIron);
      strut1.rotation.z = Math.PI / 2;
      strut1.position.set(0.45, 0.42, 0.25);
      const strut2 = strut1.clone();
      strut2.position.z = -0.35;

      const sidecarPassengerGroup = new THREE.Group();
      const boat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 1.54), primary);
      boat.position.set(0.95, 0.48, -0.04);
      const sideScreen = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.04), glassMat);
      sideScreen.position.set(0.95, 0.8, 0.32);
      sideScreen.rotation.x = -0.3;
      sidecarPassengerGroup.add(boat, sideScreen);

      const sidecarCargoGroup = new THREE.Group();
      const woodCargoMat = new THREE.MeshStandardMaterial({ color: 0x855836, roughness: 0.9 });
      const cargoFloor = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 1.58), woodCargoMat);
      cargoFloor.position.set(0.95, 0.36, -0.04);
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 1.58), woodCargoMat);
      wallL.position.set(0.52, 0.56, -0.04);
      const wallR = wallL.clone();
      wallR.position.x = 1.38;
      const wallF = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.38, 0.06), woodCargoMat);
      wallF.position.set(0.95, 0.56, 0.72);
      const wallB = wallF.clone();
      wallB.position.z = -0.8;
      sidecarCargoGroup.add(cargoFloor, wallL, wallR, wallF, wallB);
      sidecarCargoGroup.visible = false;

      const wSide = makeWheel(0.32, 0.11, 0x18181b, 0xd4d4d8);
      wSide.position.set(1.32, 0.32, -0.18);
      sidecarGroup.add(strut1, strut2, sidecarPassengerGroup, sidecarCargoGroup, wSide);
      sidecarGroup.visible = spec.id === 'dnepr' || spec.id === 'ural_moto';
      g.add(sidecarGroup);
      g.userData.sidecarGroup = sidecarGroup;
      g.userData.sidecarPassengerGroup = sidecarPassengerGroup;
      g.userData.sidecarCargoGroup = sidecarCargoGroup;
      allW.push(wSide);
    }
    g.userData.frontWheels = [wF];
    g.userData.allWheels = allW;
    g.userData.cockpitCamPos = new THREE.Vector3(0, isEnduro ? 1.52 : 1.45, -0.15);
  } else if (spec.category === 'car') {
    const isVan = spec.id === 'vw_t4' || spec.id === 'vw_t5';
    const isHatch = spec.id === 'vaz_2109';
    const isJeep = spec.id === 'uaz';

    if (isVan) {
      // Sculpted beveled van silhouette with sloped nose & wheel-arch flares
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.86, 4.75), primary);
      lowerBody.position.set(0, 0.72, 0);
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 0.18), darkIron);
      bumperF.position.set(0, 0.38, 2.38);
      const bumperR = bumperF.clone();
      bumperR.position.z = -2.38;
      const rubStripL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 4.55), darkIron);
      rubStripL.position.set(-0.95, 0.62, 0);
      const rubStripR = rubStripL.clone();
      rubStripR.position.x = 0.95;
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.14, 4.65), primary);
      cabRoof.position.set(0, 1.98, -0.05);
      addMultiPaneCabGlass(g, 0, 1.52, -0.04, 1.8, 0.78, 4.55, primary, glassMat);
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 0.42), darkIron);
      dash.position.set(0, 1.18, 1.72);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.06), darkIron);
      grille.position.set(0, 0.76, 2.38);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.06), headlightMat);
      hlL.position.set(-0.68, 0.78, 2.38);
      const hlR = hlL.clone();
      hlR.position.x = 0.68;
      hoodPivot.position.set(0, 1.05, 1.92);
      const shortHood = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 0.56), primary);
      shortHood.position.set(0, -0.04, 0.25);
      shortHood.rotation.x = 0.14;
      hoodPivot.add(shortHood);

      steeringPivot.position.set(-0.46, 1.28, 1.38);
      steeringPivot.rotation.x = -0.52;
      gearLever.position.set(-0.1, 0.92, 1.42);
      const wFL = makeWheel(0.36, 0.23);
      wFL.position.set(-0.92, 0.36, 1.52);
      const wFR = makeWheel(0.36, 0.23);
      wFR.position.set(0.92, 0.36, 1.52);
      const wRL = makeWheel(0.36, 0.23);
      wRL.position.set(-0.92, 0.36, -1.48);
      const wRR = makeWheel(0.36, 0.23);
      wRR.position.set(0.92, 0.36, -1.48);
      g.add(lowerBody, bumperF, bumperR, rubStripL, rubStripR, cabRoof, dash, grille, hlL, hlR, hoodPivot, steeringPivot, gearLever, wFL, wFR, wRL, wRR);
      addBlinkers(g, 0.84, 0.78, 2.39, -2.39);
      g.userData.frontWheels = [wFL, wFR];
      g.userData.allWheels = [wFL, wFR, wRL, wRR];
      g.userData.cockpitCamPos = new THREE.Vector3(-0.46, 1.58, 0.98);
    } else {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 4.15), primary);
      chassis.position.y = isJeep ? 0.72 : 0.56;
      const rockerL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 2.15), darkIron);
      rockerL.position.set(-0.87, isJeep ? 0.48 : 0.32, 0);
      const rockerR = rockerL.clone();
      rockerR.position.x = 0.87;
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.18), darkIron);
      bumperF.position.set(0, isJeep ? 0.48 : 0.34, 2.1);
      const bumperR = bumperF.clone();
      bumperR.position.z = -2.1;
      // Wheel arch flares + door handles + exhaust pipe
      for (const s of [-1, 1]) {
        for (const wz of [1.28, -1.28]) {
          const arch = new THREE.Mesh(
            new THREE.CylinderGeometry(isJeep ? 0.46 : 0.40, isJeep ? 0.46 : 0.40, 0.12, 12, 1, true, -0.9, 1.8),
            darkIron
          );
          arch.rotation.z = Math.PI / 2;
          arch.position.set(s * 0.84, isJeep ? 0.42 : 0.35, wz);
          g.add(arch);
        }
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), darkIron);
        handle.position.set(s * 0.87, isJeep ? 0.88 : 0.72, -0.15);
        g.add(handle);
      }
      const tailPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), darkIron);
      tailPipe.rotation.x = Math.PI / 2;
      tailPipe.position.set(-0.56, isJeep ? 0.40 : 0.26, -2.12);

      const cabLen = isHatch || isJeep ? 2.25 : 1.75;
      const cabZ = isHatch || isJeep ? -0.45 : -0.22;
      const cabMat = isJeep ? new THREE.MeshStandardMaterial({ color: 0x3f4929, roughness: 0.85 }) : primary;
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, cabLen), cabMat);
      cabRoof.position.set(0, isJeep ? 1.82 : 1.48, cabZ);
      addMultiPaneCabGlass(g, 0, isJeep ? 1.42 : 1.15, cabZ, 1.46, isJeep ? 0.68 : 0.56, cabLen - 0.04, cabMat, glassMat);
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.26, 0.34), darkIron);
      dash.position.set(0, isJeep ? 1.1 : 0.88, cabZ + cabLen / 2 - 0.22);

      hoodPivot.position.set(0, isJeep ? 1.02 : 0.85, 0.55);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 1.35), primary);
      hood.position.set(0, 0, 0.68);
      if (!isJeep) hood.rotation.x = 0.04;
      const hoodCrease = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.035, 1.18), primary);
      hoodCrease.position.set(0, 0.04, 0.65);
      hoodPivot.add(hood, hoodCrease);

      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), headlightMat);
      hlL.position.set(-0.6, isJeep ? 0.82 : 0.66, 2.08);
      const hlR = hlL.clone();
      hlR.position.x = 0.6;
      const grilleBackdrop = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.04), darkIron);
      grilleBackdrop.position.set(0, isJeep ? 0.80 : 0.66, 2.07);

      const engine = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.75), darkIron);
      engine.position.set(0, isJeep ? 0.72 : 0.58, spec.id === 'zaporozhets' ? -1.35 : 1.2);

      steeringPivot.position.set(-0.38, isJeep ? 1.18 : 0.96, 0.25);
      steeringPivot.rotation.x = -0.5;
      gearLever.position.set(0, isJeep ? 0.78 : 0.62, 0.1);

      const r = isJeep ? 0.4 : 0.33;
      const wFL = makeWheel(r, 0.22);
      wFL.position.set(-0.84, r, 1.28);
      const wFR = makeWheel(r, 0.22);
      wFR.position.set(0.84, r, 1.28);
      const wRL = makeWheel(r, 0.22);
      wRL.position.set(-0.84, r, -1.28);
      const wRR = makeWheel(r, 0.22);
      wRR.position.set(0.84, r, -1.28);

      g.add(chassis, rockerL, rockerR, bumperF, bumperR, tailPipe, cabRoof, dash, hoodPivot, hlL, hlR, grilleBackdrop, engine, steeringPivot, gearLever, wFL, wFR, wRL, wRR);
      addBlinkers(g, 0.78, isJeep ? 0.82 : 0.66, 2.09, -2.09);
      g.userData.frontWheels = [wFL, wFR];
      g.userData.allWheels = [wFL, wFR, wRL, wRR];
      g.userData.cockpitCamPos = new THREE.Vector3(-0.38, isJeep ? 1.48 : 1.22, -0.15);
    }
  } else if (spec.category === 'truck') {
    const isSprinterOrTransit = spec.id === 'mb_sprinter' || spec.id === 'ford_transit';
    if (isSprinterOrTransit) {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.05, 5.8), primary);
      lower.position.set(0, 0.88, 0);
      const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(2.02, 1.42, 3.85), primary);
      cargoBox.position.set(0, 2.05, -0.95);
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 0.16), darkIron);
      bumperF.position.set(0, 0.50, 2.91);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.06), darkIron);
      grille.position.set(0, 0.96, 2.91);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), headlightMat);
      hlL.position.set(-0.78, 0.96, 2.91);
      const hlR = hlL.clone();
      hlR.position.x = 0.78;
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 1.75), primary);
      cabRoof.position.set(0, 2.52, 1.82);
      addMultiPaneCabGlass(g, 0, 1.98, 1.82, 1.92, 0.92, 1.66, primary, glassMat);
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 0.44), darkIron);
      dash.position.set(0, 1.56, 2.38);
      hoodPivot.position.set(0, 1.28, 2.55);
      const shortHood = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.56), primary);
      shortHood.position.set(0, 0, 0.2);
      shortHood.rotation.x = 0.16;
      hoodPivot.add(shortHood);

      steeringPivot.position.set(-0.5, 1.68, 1.98);
      steeringPivot.rotation.x = -0.52;
      gearLever.position.set(-0.1, 1.28, 2.02);

      const wFL = makeWheel(0.4, 0.25);
      wFL.position.set(-0.98, 0.4, 1.95);
      const wFR = makeWheel(0.4, 0.25);
      wFR.position.set(0.98, 0.4, 1.95);
      const wRL = makeWheel(0.4, 0.27);
      wRL.position.set(-0.98, 0.4, -1.75);
      const wRR = makeWheel(0.4, 0.27);
      wRR.position.set(0.98, 0.4, -1.75);
      g.add(lower, cargoBox, bumperF, grille, hlL, hlR, cabRoof, dash, hoodPivot, steeringPivot, gearLever, wFL, wFR, wRL, wRR);
      addBlinkers(g, 0.92, 0.98, 2.91, -2.91);
      g.userData.frontWheels = [wFL, wFR];
      g.userData.allWheels = [wFL, wFR, wRL, wRR];
      g.userData.cockpitCamPos = new THREE.Vector3(-0.5, 2.06, 1.65);
    } else {
      const isCabOver = spec.id === 'kamaz' || spec.id === 'maz';
      const is6x6 = spec.id === 'ural_truck' || spec.id === 'kamaz' || spec.id === 'kraz';

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 6.8), darkIron);
      frame.position.y = 0.88;
      // Under-frame fuel tank + air brake cylinders + spare wheel
      const fuelDrum = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 1.15), darkIron);
      fuelDrum.position.set(0.92, 0.78, 0.15);
      const spareWheel = makeWheel(0.50, 0.30);
      spareWheel.rotation.z = Math.PI / 2;
      spareWheel.position.set(-0.78, 0.82, 0.12);
      const truckBumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.24, 0.20), darkIron);
      truckBumper.position.set(0, 0.78, isCabOver ? 3.24 : 2.92);
      g.add(fuelDrum, spareWheel, truckBumper);

      const cabZ = isCabOver ? 2.25 : 1.35;
      const cabL = isCabOver ? 1.85 : 1.6;
      const cabLower = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.88, cabL), primary);
      cabLower.position.set(0, 1.48, cabZ);
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.14, cabL), primary);
      cabRoof.position.set(0, 2.66, cabZ);
      const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.22), darkIron);
      sunVisor.position.set(0, 2.60, cabZ + cabL / 2 + 0.08);
      sunVisor.rotation.x = 0.25;
      addMultiPaneCabGlass(g, 0, 2.24, cabZ, 2.16, 0.7, cabL - 0.04, primary, glassMat);
      g.add(sunVisor);

      // Front truck grille + headlights in bumper/fenders
      const grilleZ = isCabOver ? cabZ + cabL / 2 + 0.03 : 2.86;
      const truckGrille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 0.06), darkIron);
      truckGrille.position.set(0, isCabOver ? 1.44 : 1.34, grilleZ);
      g.add(truckGrille);
      for (const s of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), headlightMat);
        hl.rotation.x = Math.PI / 2;
        hl.position.set(s * 0.88, isCabOver ? 1.24 : 1.22, grilleZ + 0.01);
        g.add(hl);
      }

      hoodPivot.position.set(0, 1.58, isCabOver ? 2.9 : 2.15);
      if (!isCabOver) {
        const nose = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.82, 1.36), primary);
        nose.position.set(0, -0.2, 0.65);
        const noseFenderL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 1.22), primary);
        noseFenderL.position.set(-0.96, -0.34, 0.68);
        const noseFenderR = noseFenderL.clone();
        noseFenderR.position.x = 0.96;
        hoodPivot.add(nose, noseFenderL, noseFenderR);
      }

      // Vertical exhaust stack behind cab
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.75, 10), darkIron);
      stack.position.set(-1.12, 1.98, cabZ - cabL / 2 - 0.14);
      g.add(stack);

      // Ribbed/stake-pocket truck cargo bed
      const bedMat = new THREE.MeshStandardMaterial({ color: spec.secondaryColor, roughness: 0.78 });
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.05, 4.2), bedMat);
      bed.position.set(0, 1.62, -1.15);
      for (let st = -1; st <= 1; st++) {
        for (const s of [-1, 1]) {
          const stake = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.08, 0.09), darkIron);
          stake.position.set(s * 1.20, 1.62, -1.15 + st * 1.45);
          g.add(stake);
        }
      }

      steeringPivot.position.set(-0.55, 1.82, isCabOver ? 2.6 : 1.68);
      steeringPivot.rotation.x = -0.6;
      gearLever.position.set(0, 1.4, isCabOver ? 2.35 : 1.45);

      const wFL = makeWheel(0.56, 0.34);
      wFL.position.set(-1.12, 0.56, 2.35);
      const wFR = makeWheel(0.56, 0.34);
      wFR.position.set(1.12, 0.56, 2.35);
      const wRL = makeWheel(0.56, 0.38);
      wRL.position.set(-1.12, 0.56, -1.35);
      const wRR = makeWheel(0.56, 0.38);
      wRR.position.set(1.12, 0.56, -1.35);

      g.add(frame, cabLower, cabRoof, hoodPivot, bed, steeringPivot, gearLever, wFL, wFR, wRL, wRR);
      addBlinkers(g, 1.05, 1.25, 3.25, -3.28);
      const allW = [wFL, wFR, wRL, wRR];
      if (is6x6) {
        const wRL2 = makeWheel(0.56, 0.38);
        wRL2.position.set(-1.12, 0.56, -2.65);
        const wRR2 = makeWheel(0.56, 0.38);
        wRR2.position.set(1.12, 0.56, -2.65);
        g.add(wRL2, wRR2);
        allW.push(wRL2, wRR2);
      }
      g.userData.frontWheels = [wFL, wFR];
      g.userData.allWheels = allW;
      g.userData.cockpitCamPos = new THREE.Vector3(-0.55, 2.22, cabZ);
    }
  } else if (spec.category === 'implement') {
    const w = spec.workWidth || 2.6;
    if (spec.implementKind === 'header') {
      const trough = new THREE.Mesh(new THREE.BoxGeometry(w, 0.78, 1.3), primary);
      trough.position.set(0, 0.45, 0);
      // Internal spiral intake auger drum + sickle cutter guards + outer crop divider torpedoes
      const augerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, w - 0.25, 12), darkIron);
      augerDrum.rotation.z = Math.PI / 2;
      augerDrum.position.set(0, 0.38, 0.26);
      const cutterBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.09, 0.32), darkIron);
      cutterBar.position.set(0, 0.12, 0.72);
      const shieldL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 1.7), secondary);
      shieldL.position.set(-w / 2 - 0.04, 0.45, 0.12);
      const shieldR = shieldL.clone();
      shieldR.position.x = w / 2 + 0.04;
      for (const s of [-1, 1]) {
        const divider = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.72, 8), secondary);
        divider.rotation.x = Math.PI / 2;
        divider.position.set(s * (w / 2 + 0.04), 0.20, 1.08);
        g.add(divider);
      }

      const reel = new THREE.Group();
      reel.position.set(0, 0.80, 0.48);
      const reelShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, w - 0.15, 8), darkIron);
      reelShaft.rotation.z = Math.PI / 2;
      reel.add(reelShaft);
      for (let b = 0; b < 6; b++) {
        const ang = (b / 6) * Math.PI * 2;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.25, 0.05, 0.06), secondary);
        bar.position.set(0, Math.sin(ang) * 0.36, Math.cos(ang) * 0.36);
        reel.add(bar);
      }
      g.add(trough, augerDrum, cutterBar, shieldL, shieldR, reel);
      g.userData.reel = reel;
    } else if (spec.implementKind === 'trailer' || spec.implementKind === 'grain_trailer') {
      const chassisFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 4.1), darkIron);
      chassisFrame.position.set(0, 0.62, 0);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.05, 4.24), primary);
      bed.position.set(0, 1.24, 0);
      // Side reinforcement ribs
      for (let r = -1.5; r <= 1.5; r += 0.75) {
        for (const s of [-1, 1]) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.02, 0.08), secondary);
          rib.position.set(s * 1.13, 1.24, r);
          g.add(rib);
        }
      }
      const drawbarL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 1.5), darkIron);
      drawbarL.rotation.y = -0.22;
      drawbarL.position.set(-0.22, 0.62, 2.55);
      const drawbarR = drawbarL.clone();
      drawbarR.rotation.y = 0.22;
      drawbarR.position.x = 0.22;
      const wFL = makeWheel(0.45, 0.28);
      wFL.position.set(-1.05, 0.45, 1.1);
      const wFR = makeWheel(0.45, 0.28);
      wFR.position.set(1.05, 0.45, 1.1);
      const wRL = makeWheel(0.45, 0.28);
      wRL.position.set(-1.05, 0.45, -1.2);
      const wRR = makeWheel(0.45, 0.28);
      wRR.position.set(1.05, 0.45, -1.2);
      g.add(chassisFrame, bed, drawbarL, drawbarR, wFL, wFR, wRL, wRR);
      g.userData.allWheels = [wFL, wFR, wRL, wRR];
    } else if (spec.implementKind === 'plow') {
      // 3-point hitch tower + angled tubular frame + moldboard shares + coulters + depth gauge wheel
      const hitchTower = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.78, 0.12), darkIron);
      hitchTower.position.set(0, 0.68, 1.45);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 3.3), primary);
      beam.position.set(0, 0.56, 0);
      beam.rotation.y = 0.34;
      const depthWheel = makeWheel(0.24, 0.12, 0x18181b, 0x374151);
      depthWheel.position.set(0.68, 0.24, -1.15);
      g.add(hitchTower, beam, depthWheel);
      const shares = spec.id === 'plow_pln8' ? 6 : spec.id === 'plow_pln5' ? 4 : 3;
      for (let i = 0; i < shares; i++) {
        const sx = -0.45 + i * 0.32;
        const sz = 0.9 - i * 0.52;
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.12), darkIron);
        leg.position.set(sx, 0.42, sz);
        const share = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.10), secondary);
        share.position.set(sx + 0.1, 0.24, sz - 0.08);
        share.rotation.y = 0.55;
        share.rotation.x = 0.18;
        const coulter = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.02, 12), darkIron);
        coulter.rotation.z = Math.PI / 2;
        coulter.position.set(sx - 0.06, 0.22, sz + 0.26);
        g.add(leg, share, coulter);
      }
      g.userData.allWheels = [depthWheel];
    } else if (spec.implementKind === 'seeder') {
      const hopper = new THREE.Mesh(new THREE.BoxGeometry(w, 0.78, 1.05), primary);
      hopper.position.set(0, 1.06, 0);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.08, 1.12), secondary);
      lid.position.set(0, 1.48, 0);
      const footboard = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.06, 0.36), darkIron);
      footboard.position.set(0, 0.62, -0.78);
      const rowCount = Math.max(6, Math.round(w * 2));
      for (let r = 0; r < rowCount; r++) {
        const rx = -w * 0.44 + (r / (rowCount - 1)) * w * 0.88;
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 10), darkIron);
        disc.rotation.z = Math.PI / 2;
        disc.position.set(rx, 0.20, -0.35);
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.58, 6), darkIron);
        tube.position.set(rx, 0.48, -0.22);
        g.add(disc, tube);
      }
      const wL = makeWheel(0.42, 0.22);
      wL.position.set(-w * 0.52, 0.42, 0);
      const wR = makeWheel(0.42, 0.22);
      wR.position.set(w * 0.52, 0.42, 0);
      g.add(hopper, lid, footboard, wL, wR);
      g.userData.allWheels = [wL, wR];
    } else {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 1.75), primary);
      frame.position.set(0, 0.68, 0);
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, w * 0.92, 10), darkIron);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0, 0.22, -0.82);
      const tines = Math.max(5, Math.round(w * 2));
      for (let t = 0; t < tines; t++) {
        const tx = -w * 0.44 + (t / (tines - 1)) * w * 0.88;
        const shank = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.07), darkIron);
        shank.position.set(tx, 0.44, (t % 2 === 0 ? 0.35 : -0.15));
        g.add(shank);
      }
      const wL = makeWheel(0.36, 0.2);
      wL.position.set(-w * 0.45, 0.36, -0.4);
      const wR = makeWheel(0.36, 0.2);
      wR.position.set(w * 0.45, 0.36, -0.4);
      g.add(frame, roller, wL, wR);
      g.userData.allWheels = [wL, wR];
    }
  }

  if (spec.category !== 'implement') {
    const shadowW =
      spec.category === 'combine' ? 4.4 : spec.category === 'truck' ? 3.2 : spec.category === 'tractor' ? 2.8 : spec.category === 'car' ? 2.4 : 1.5;
    const shadowL =
      spec.category === 'combine' ? 7.6 : spec.category === 'truck' ? 7.2 : spec.category === 'tractor' ? 4.8 : spec.category === 'car' ? 5.0 : 2.3;
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(shadowW, shadowL),
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.03;
    g.add(contactShadow);

    // Realistic finishing details: license plates, side mirrors, taillights, chrome grille trim, roof beacon
    const plateMat = getLicensePlateMaterial();
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const revMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xf8fafc,
      emissiveIntensity: 0.2,
      roughness: 0.25,
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.94 });

    if (spec.category === 'car' || spec.category === 'truck' || spec.category === 'tractor' || spec.category === 'combine') {
      const fZ =
        spec.category === 'combine'
          ? 3.1
          : spec.category === 'truck'
          ? spec.id === 'mb_sprinter' || spec.id === 'ford_transit'
            ? 2.92
            : 3.26
          : spec.category === 'tractor'
          ? 2.18
          : spec.id === 'vw_t4' || spec.id === 'vw_t5'
          ? 2.4
          : 2.13;
      const rZ =
        spec.category === 'combine'
          ? -3.2
          : spec.category === 'truck'
          ? -3.32
          : spec.category === 'tractor'
          ? -1.95
          : spec.id === 'vw_t4' || spec.id === 'vw_t5'
          ? -2.4
          : -2.12;
      const pY = spec.category === 'car' ? 0.44 : spec.category === 'truck' ? 0.86 : 1.02;
      const pFront = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.025), plateMat);
      pFront.position.set(0, pY, fZ);
      const pRear = pFront.clone();
      pRear.position.set(0, pY + (spec.category === 'tractor' ? 0.35 : 0.04), rZ);
      g.add(pFront, pRear);

      // Taillight clusters + reverse lights
      const txOff = spec.category === 'combine' ? 1.55 : spec.category === 'truck' ? 1.02 : spec.category === 'tractor' ? 0.82 : 0.66;
      const ty = spec.category === 'car' ? 0.72 : spec.category === 'truck' ? 1.05 : 1.38;
      for (const s of [-1, 1]) {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.05), tailMat);
        tl.position.set(s * txOff, ty, rZ);
        const rl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.052), revMat);
        rl.position.set(s * (txOff - 0.16), ty, rZ);
        g.add(tl, rl);
      }

      // Chrome side mirrors on arms
      const mirrorX = spec.category === 'combine' ? 1.85 : spec.category === 'truck' ? 1.24 : spec.category === 'tractor' ? 1.02 : 0.96;
      const mirrorY = spec.category === 'combine' ? 3.2 : spec.category === 'truck' ? 2.18 : spec.category === 'tractor' ? 2.25 : 1.12;
      const mirrorZ = spec.category === 'combine' ? 2.2 : spec.category === 'truck' ? 2.35 : spec.category === 'tractor' ? 0.52 : 0.52;
      for (const s of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.028), darkIron);
        arm.position.set(s * (mirrorX - 0.08), mirrorY, mirrorZ);
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.06, spec.category === 'car' ? 0.12 : 0.24, 0.12), darkIron);
        housing.position.set(s * mirrorX, mirrorY, mirrorZ);
        const mirrorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.01, spec.category === 'car' ? 0.095 : 0.2, 0.095), chromeMat);
        mirrorGlass.position.set(s * mirrorX, mirrorY, mirrorZ - 0.062);
        g.add(arm, housing, mirrorGlass);
      }

      // Optional roof warning beacon (shown when 'beacon_light' modification is installed)
      if ((spec.category === 'tractor' || spec.category === 'combine' || spec.category === 'truck') && !spec.isArticulated) {
        const beaconGrp = new THREE.Group();
        const beaconY = spec.category === 'combine' ? 3.92 * (spec.id === 'claas_tucano' || spec.id === 'john_deere' ? 0.96 : spec.id === 'harvester_beet' ? 0.98 : 0.84) : spec.category === 'truck' ? 2.74 : 2.80;
        const beaconZ = spec.category === 'combine' ? 1.45 : spec.category === 'truck' ? 2.15 : -0.78;
        beaconGrp.position.set(0.45, beaconY, beaconZ);
        const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 10), darkIron);
        const beaconDome = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.075, 0.13, 10),
          new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2 })
        );
        beaconDome.position.y = 0.09;
        beaconGrp.add(beaconBase, beaconDome);
        beaconGrp.visible = false;
        modBeacons.push(beaconGrp);
        g.add(beaconGrp);
      }

      // Optional roof LED lightbar + front push bumper (for standard tractors, combines, trucks, cars)
      if (!spec.isArticulated) {
        const ledBar = new THREE.Group();
        const ly = spec.category === 'combine' ? 3.45 : spec.category === 'truck' ? 2.76 : spec.category === 'tractor' ? 2.82 : spec.id === 'uaz_469' || spec.id === 'niva_2121' || spec.id === 'vw_t4' || spec.id === 'vw_t5' ? 1.98 : 1.54;
        const lz = spec.category === 'combine' ? 2.15 : spec.category === 'truck' ? 2.75 : spec.category === 'tractor' ? -0.05 : 0.42;
        const lw = spec.category === 'car' ? 1.05 : 1.28;
        ledBar.position.set(0, ly, lz);
        const lbHousing = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.08, 0.11), darkIron);
        const lbLens = new THREE.Mesh(new THREE.BoxGeometry(lw * 0.92, 0.05, 0.04), headlightMat);
        lbLens.position.z = 0.05;
        ledBar.add(lbHousing, lbLens);
        ledBar.visible = false;
        modLedLightbars.push(ledBar);
        g.add(ledBar);

        if (spec.category === 'car' || spec.category === 'truck') {
          const bull = new THREE.Group();
          const bz = spec.category === 'truck' ? 3.36 : spec.id === 'vw_t4' || spec.id === 'vw_t5' ? 2.45 : 2.18;
          const by = spec.category === 'truck' ? 1.02 : 0.56;
          const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.32, 8), chromeMat);
          barTop.rotation.z = Math.PI / 2;
          barTop.position.set(0, by + 0.18, bz);
          const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.36, 8), chromeMat);
          legL.position.set(-0.42, by, bz);
          const legR = legL.clone();
          legR.position.x = 0.42;
          bull.add(barTop, legL, legR);
          bull.visible = false;
          modFrontWeights.push(bull);
          g.add(bull);
        }
      }

      // Front radiator slats for crisp face readability on cars
      if (spec.category === 'car' && spec.id !== 'vw_t4' && spec.id !== 'vw_t5') {
        for (let sl = 0; sl < 3; sl++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.025, 0.04), chromeMat);
          slat.position.set(0, 0.62 + sl * 0.055, 2.09);
          g.add(slat);
        }
      }
    }
  }

  // Tight accurate hitbox metadata matching vehicle dimensions
  const hb =
    spec.category === 'combine'
      ? { hw: 1.95, hd: 3.65, radius: 2.85 }
      : spec.category === 'truck'
      ? { hw: 1.28, hd: 3.35, radius: 2.35 }
      : spec.category === 'tractor'
      ? { hw: 1.18, hd: 2.35, radius: 1.85 }
      : spec.category === 'car'
      ? spec.id === 'vw_t4' || spec.id === 'vw_t5'
        ? { hw: 1.0, hd: 2.42, radius: 1.65 }
        : { hw: 0.92, hd: 2.15, radius: 1.55 }
      : spec.category === 'moto'
      ? { hw: spec.supportsSidecar ? 0.85 : 0.45, hd: 1.15, radius: 0.95 }
      : spec.category === 'motoblock'
      ? { hw: 0.55, hd: 1.05, radius: 0.88 }
      : { hw: Math.max(0.8, (spec.workWidth || 2.4) * 0.5), hd: 1.2, radius: 1.4 };
  g.userData.hitbox = hb;

  g.userData.steeringWheel = steeringPivot;
  g.userData.gearLever = gearLever;
  g.userData.hoodPivot = hoodPivot;
  setShadow(g, true, true);
  return g;
}

export function buildAnimalModel(kind: AnimalData['kind']): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'dog') {
    const tan = new THREE.MeshStandardMaterial({ color: 0xc99c63, roughness: 0.85 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xeae2d3, roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.72), tan);
    body.position.y = 0.42;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.25), cream);
    chest.position.set(0, 0.42, 0.26);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.3), tan);
    head.position.set(0, 0.66, 0.42);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), cream);
    snout.position.set(0, 0.61, 0.6);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.1), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
    collar.position.set(0, 0.53, 0.35);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.08), tan);
    earL.position.set(-0.14, 0.7, 0.38);
    const earR = earL.clone();
    earR.position.x = 0.14;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.32), tan);
    tail.position.set(0, 0.56, -0.45);
    tail.rotation.x = 0.6;
    g.userData.tail = tail;

    for (const [lx, lz] of [[-0.12, 0.24], [0.12, 0.24], [-0.12, -0.24], [0.12, -0.24]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.32, 6), cream);
      leg.position.set(lx, 0.16, lz);
      g.add(leg);
    }
    g.add(body, chest, head, snout, collar, earL, earR, tail);
  } else if (kind === 'chicken' || kind === 'duck' || kind === 'goose' || kind === 'pigeon') {
    const col =
      kind === 'goose' ? 0xe5e7eb : kind === 'duck' ? 0x57534e : kind === 'pigeon' ? 0x94a3b8 : 0x262626;
    const sc = kind === 'goose' ? 1.4 : kind === 'duck' ? 1.05 : kind === 'pigeon' ? 0.78 : 1.0;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18 * sc, 10, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
    body.position.y = 0.25 * sc;
    body.scale.set(0.9, 0.85, 1.25);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.09 * sc, 8, 8),
      new THREE.MeshStandardMaterial({ color: kind === 'duck' ? 0x166534 : kind === 'chicken' ? 0x9a3412 : col, roughness: 0.8 })
    );
    head.position.set(0, 0.44 * sc, 0.18 * sc);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03 * sc, 0.09 * sc, 6), new THREE.MeshStandardMaterial({ color: 0xea580c }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.43 * sc, 0.27 * sc);
    g.add(body, head, beak);
    if (kind === 'pigeon') {
      const loft = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 1.1), new THREE.MeshStandardMaterial({ color: 0x7c5432, roughness: 0.85 }));
      loft.position.set(0, 1.35, -0.8);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.35, 8), new THREE.MeshStandardMaterial({ color: 0x5c3e24 }));
      post.position.set(0, 0.68, -0.8);
      g.add(loft, post);
    }
  } else if (kind === 'rabbit') {
    const fur = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
    const hutch = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.85), new THREE.MeshStandardMaterial({ color: 0x6b4c32, roughness: 0.88 }));
    hutch.position.set(0, 0.55, -0.5);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), fur);
    body.scale.set(0.85, 0.8, 1.3);
    body.position.set(0, 0.16, 0.12);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), fur);
    head.position.set(0, 0.25, 0.26);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.04), fur);
    earL.position.set(-0.04, 0.36, 0.24);
    const earR = earL.clone();
    earR.position.x = 0.04;
    g.add(hutch, body, head, earL, earR);
  } else if (kind === 'cow' || kind === 'bull') {
    const isBull = kind === 'bull';
    const white = new THREE.MeshStandardMaterial({ color: isBull ? 0x452c1e : 0xe7e5e4, roughness: 0.85 });
    const spot = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 });
    const sc = isBull ? 1.12 : 1.0;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85 * sc, 0.85 * sc, 1.75 * sc), white);
    body.position.y = 1.05 * sc;
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.87 * sc, 0.45 * sc, 0.72 * sc), spot);
    patch.position.set(0, 1.15 * sc, -0.2 * sc);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48 * sc, 0.46 * sc, 0.58 * sc), spot);
    head.position.set(0, 1.32 * sc, 1.05 * sc);
    for (const [lx, lz] of [[-0.28, 0.6], [0.28, 0.6], [-0.28, -0.6], [0.28, -0.6]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.7 * sc, 6), white);
      leg.position.set(lx * sc, 0.35 * sc, lz * sc);
      g.add(leg);
    }
    if (isBull) {
      const hMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7 });
      const hL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), hMat);
      hL.rotation.z = 0.6;
      hL.position.set(-0.28, 1.65, 1.15);
      const hR = hL.clone();
      hR.rotation.z = -0.6;
      hR.position.x = 0.28;
      g.add(hL, hR);
    }
    g.add(body, patch, head);
  } else if (kind === 'horse') {
    const coat = new THREE.MeshStandardMaterial({ color: 0x6d3b1e, roughness: 0.78 });
    const mane = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.78, 1.85), coat);
    body.position.y = 1.25;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 0.42), coat);
    neck.position.set(0, 1.68, 0.85);
    neck.rotation.x = 0.45;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.62), coat);
    head.position.set(0, 1.98, 1.16);
    head.rotation.x = 0.35;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.14), mane);
    tail.position.set(0, 1.12, -0.96);
    for (const [lx, lz] of [[-0.26, 0.68], [0.26, 0.68], [-0.26, -0.68], [0.26, -0.68]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.92, 6), coat);
      leg.position.set(lx, 0.46, lz);
      g.add(leg);
    }
    g.add(body, neck, head, tail);
  } else if (kind === 'pig') {
    const pink = new THREE.MeshStandardMaterial({ color: 0xf4b6b6, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 1.05), pink);
    body.position.y = 0.48;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.35, 0.36), pink);
    head.position.set(0, 0.55, 0.65);
    g.add(body, head);
  } else if (kind === 'goat' || kind === 'sheep') {
    const isSheep = kind === 'sheep';
    const woolMat = new THREE.MeshStandardMaterial({ color: isSheep ? 0xf5f5f4 : 0xd6d3d1, roughness: 0.94 });
    const faceMat = new THREE.MeshStandardMaterial({ color: isSheep ? 0x27272a : 0xd6d3d1, roughness: 0.88 });
    const body = new THREE.Mesh(
      isSheep ? new THREE.SphereGeometry(0.42, 10, 8) : new THREE.BoxGeometry(0.4, 0.5, 0.95),
      woolMat
    );
    if (isSheep) body.scale.set(0.92, 0.88, 1.32);
    body.position.y = 0.65;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.36), faceMat);
    head.position.set(0, 0.88, 0.55);
    for (const [lx, lz] of [[-0.16, 0.28], [0.16, 0.28], [-0.16, -0.28], [0.16, -0.28]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.42, 6), faceMat);
      leg.position.set(lx, 0.21, lz);
      g.add(leg);
    }
    g.add(body, head);
  } else {
    const catMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.42), catMat);
    body.position.y = 0.22;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), catMat);
    head.position.set(0, 0.35, 0.22);
    g.add(body, head);
  }
  setShadow(g, true, true);
  return g;
}

export function buildNPCModel(shirtColor = 0x3b82f6): THREE.Group {
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.85, 0.24), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
  legs.position.y = 0.425;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 }));
  torso.position.y = 1.16;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.7 }));
  head.position.y = 1.65;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }));
  cap.position.y = 1.79;
  g.add(legs, torso, head, cap);
  setShadow(g, true, true);
  return g;
}

function createVillageHouseMesh(
  variantIdx: number,
  wallMat: THREE.Material,
  roofMats: THREE.Material[],
  fenceMat: THREE.Material,
  winMat: THREE.Material,
  doorMat: THREE.Material
): THREE.Group {
  const h = new THREE.Group();
  const wScale = 0.92 + (variantIdx % 3) * 0.12;
  const houseW = 9.4 * wScale;
  const houseD = 7.4;

  // Deep stone foundation plinth so houses NEVER float on slopes
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(houseW + 0.3, 1.8, houseD + 0.3),
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 })
  );
  plinth.position.y = -0.82;

  const body = new THREE.Mesh(new THREE.BoxGeometry(houseW, 3.15, houseD), wallMat);
  body.position.y = 1.57;

  // Sealed pitched gable roof (exact trigonometry matching gable triangle + solid ridge cap "коньок")
  const rMat = roofMats[variantIdx % roofMats.length];
  const halfSpan = houseD / 2; // 3.7
  const wallTop = 3.14;
  const ridgeRise = 1.62;
  const peakY = wallTop + ridgeRise; // 4.76
  const slope = Math.atan2(ridgeRise, halfSpan);
  const eaveOverhang = 0.50;
  const ridgeOverlap = 0.14;
  const panelDepth = Math.hypot(halfSpan, ridgeRise) + eaveOverhang + ridgeOverlap;
  const distFromRidge = panelDepth * 0.5 - ridgeOverlap;
  const panelCenterY = peakY - Math.sin(slope) * distFromRidge + 0.08 / Math.cos(slope);

  const rL = new THREE.Mesh(new THREE.BoxGeometry(10.3 * wScale, 0.16, panelDepth), rMat);
  rL.position.set(0, panelCenterY, -Math.cos(slope) * distFromRidge);
  rL.rotation.x = -slope; // Back half slopes down to -Z
  const rR = new THREE.Mesh(new THREE.BoxGeometry(10.3 * wScale, 0.16, panelDepth), rMat);
  rR.position.set(0, panelCenterY, Math.cos(slope) * distFromRidge);
  rR.rotation.x = slope; // Front half slopes down to +Z
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(10.36 * wScale, 0.16, 0.42), rMat);
  ridgeCap.position.set(0, peakY + 0.1, 0);

  // Closed triangular gable end walls (фронтони)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfSpan, 0);
  gableShape.lineTo(halfSpan, 0);
  gableShape.lineTo(0, ridgeRise);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: houseW, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-houseW / 2, wallTop, 0);
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.4, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8f4030, roughness: 0.9 })
  );
  chimney.position.set(-2.1, 4.45, 0.85);

  for (const wx of [-2.6 * wScale, 2.6 * wScale]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 0.14), winMat);
    w.position.set(wx, 1.65, 3.74);
    h.add(w);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.14), doorMat);
  door.position.set(0, 1.02, 3.74);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 1.3), new THREE.MeshStandardMaterial({ color: 0x78716c }));
  porch.position.set(0, -0.22, 4.3);
  const fence = new THREE.Mesh(new THREE.BoxGeometry(14.5 * wScale, 1.15, 0.15), fenceMat);
  fence.position.set(0, 0.58, 6.8);

  if (variantIdx % 2 === 0) {
    const shedPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 1.4, 4.7),
      new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 })
    );
    shedPlinth.position.set(5.4 * wScale + 1.5, -0.65, -2.5);
    const shed = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.3, 4.6), wallMat);
    shed.position.set(5.4 * wScale + 1.5, 1.15, -2.5);
    const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 5.0), roofMats[0]);
    shedRoof.position.set(5.4 * wScale + 1.5, 2.34, -2.5);
    h.add(shedPlinth, shed, shedRoof);
  }

  h.add(plinth, body, gableMesh, rL, rR, ridgeCap, chimney, door, porch, fence);
  return h;
}

/**
 * Веселий Став: 20 житлових хат на 2 сторонах (західний та східний бугор уздовж щебньових вулиць)
 */
export function buildVeselyiStavCluster(tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const wallWhite = new THREE.MeshStandardMaterial({ map: tex.whitewash, bumpMap: tex.plasterBump, bumpScale: 0.035, roughness: 0.9 });
  const wallCream = new THREE.MeshStandardMaterial({ map: tex.whitewash, bumpMap: tex.plasterBump, bumpScale: 0.035, color: 0xf1eadb, roughness: 0.9 });
  const roofSlate = new THREE.MeshStandardMaterial({ map: tex.slateRoof, bumpMap: tex.slateBump, bumpScale: 0.09, roughness: 0.78 });
  const roofGreen = new THREE.MeshStandardMaterial({ bumpMap: tex.slateBump, bumpScale: 0.07, color: 0x265b4a, roughness: 0.62, metalness: 0.22 });
  const roofBrick = new THREE.MeshStandardMaterial({ bumpMap: tex.slateBump, bumpScale: 0.07, color: 0x7d3b2b, roughness: 0.68, metalness: 0.14 });
  const fenceMat = new THREE.MeshStandardMaterial({ map: tex.woodFence, roughness: 0.9 });
  const winMat = new THREE.MeshPhysicalMaterial({ color: 0x6ba2b8, roughness: 0.12, opacity: 0.58, transparent: true });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x573a25, roughness: 0.8 });
  const roofMats = [roofSlate, roofGreen, roofSlate, roofBrick];

  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const wz = 48 + i * 28;

    const westRoadX = -88 + t * 16;
    const westHouseX = westRoadX - 13.5;
    const westY = getTerrainHeight(westHouseX, wz);
    const hw = createVillageHouseMesh(i, i % 2 === 0 ? wallWhite : wallCream, roofMats, fenceMat, winMat, doorMat);
    hw.position.set(westHouseX, westY, wz);
    hw.rotation.y = Math.PI / 2;
    g.add(hw);

    const eastRoadX = 88 - t * 16;
    const eastHouseX = eastRoadX + 13.5;
    const eastZ = wz + 6;
    const eastY = getTerrainHeight(eastHouseX, eastZ);
    const he = createVillageHouseMesh(i + 10, i % 2 === 1 ? wallWhite : wallCream, roofMats, fenceMat, winMat, doorMat);
    he.position.set(eastHouseX, eastY, eastZ);
    he.rotation.y = -Math.PI / 2;
    g.add(he);
  }

  setShadow(g, true, true);
  return g;
}

export function buildVillageCluster(
  tex: TextureBundle,
  housesCount: number,
  baseX = 0,
  baseZ = 0,
  spreadScale = 1
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.whitewash, bumpMap: tex.plasterBump, bumpScale: 0.035, roughness: 0.9 });
  const wallCream = new THREE.MeshStandardMaterial({ map: tex.whitewash, bumpMap: tex.plasterBump, bumpScale: 0.035, color: 0xf0e7d5, roughness: 0.9 });
  const roofSlate = new THREE.MeshStandardMaterial({ map: tex.slateRoof, bumpMap: tex.slateBump, bumpScale: 0.09, roughness: 0.78 });
  const roofGreen = new THREE.MeshStandardMaterial({ bumpMap: tex.slateBump, bumpScale: 0.07, color: 0x265b4a, roughness: 0.62, metalness: 0.22 });
  const roofBrick = new THREE.MeshStandardMaterial({ bumpMap: tex.slateBump, bumpScale: 0.07, color: 0x7d3b2b, roughness: 0.68, metalness: 0.14 });
  const fenceMat = new THREE.MeshStandardMaterial({ map: tex.woodFence, roughness: 0.9 });
  const winMat = new THREE.MeshPhysicalMaterial({ color: 0x6ba2b8, roughness: 0.12, opacity: 0.58, transparent: true });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x573a25, roughness: 0.8 });
  const roofMats = [roofSlate, roofGreen, roofSlate, roofBrick];

  const perStreetRows = housesCount > 18 ? 9 : Math.ceil(housesCount / 2);
  for (let i = 0; i < housesCount; i++) {
    const streetIdx = Math.floor(i / (perStreetRows * 2));
    const localIdx = i % (perStreetRows * 2);
    const side = localIdx % 2 === 0 ? -1 : 1;
    const row = Math.floor(localIdx / 2);
    const halfRows = Math.ceil(perStreetRows / 2);
    const zOff = (row - halfRows) * 28 * spreadScale + streetIdx * 10;
    const streetOffset = streetIdx === 0 ? 0 : (streetIdx % 2 === 1 ? -1 : 1) * 58 * spreadScale;
    const xOff = streetOffset + side * (22 + (row % 2) * 4 * spreadScale);
    const wx = baseX + xOff;
    const wz = baseZ + zOff;

    // Avoid spawning houses inside water basins or directly on top of village landmarks
    const groundY = getTerrainHeight(wx, wz);
    if (groundY < 0.15) continue;
    const hitsLandmark = VILLAGES.some(
      (lv) => lv.isLandmark && Math.hypot(wx - lv.x, wz - lv.z) < 16
    );
    if (hitsLandmark) continue;

    const h = createVillageHouseMesh(i, i % 3 === 0 ? wallCream : wallMat, roofMats, fenceMat, winMat, doorMat);
    h.position.set(xOff, groundY, zOff);
    h.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    g.add(h);
  }
  setShadow(g, true, true);
  return g;
}

function createSignTextureMaterial(title: string, bgHex: string, fgHex: string, sub = ''): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText(title, c.width / 2, sub ? 48 : 64);
  if (sub) {
    ctx.font = '600 22px sans-serif';
    ctx.fillText(sub, c.width / 2, 95);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.1 });
}

/**
 * Інгулецький район:
 * - Проспект Перемоги (широкий бульвар із розділювальною смугою та деревами)
 * - 118+ житлових будинків (14 багатоповерхівок + 104 приватні/малоповерхові будинки на фундаменті)
 * - 44 гаражі (Гаражний кооператив «Інгулець» + дворові бокси)
 * - Автовокзал «Інгулець», Епіцентр, АТБ, VARUS, МаркетОпт, Аврора
 * - Магазини: Рибалка і Снасті, Охота і Зброя, Інструменти, Районний Базар
 */
export function buildInhuletsCityDistrict(tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const baseX = 1180;
  const baseZ = -2960;
  const baseY = getTerrainHeight(baseX, baseZ);
  const relY = (lx: number, lz: number) => getTerrainHeight(baseX + lx, baseZ + lz) - baseY;
  // Minimum height across the building footprint so downhill corners never float
  const safeBaseY = (lx: number, lz: number, hw: number, hd: number) =>
    Math.min(
      relY(lx, lz),
      relY(lx - hw, lz - hd),
      relY(lx + hw, lz - hd),
      relY(lx - hw, lz + hd),
      relY(lx + hw, lz + hd)
    );

  const asphaltMat = new THREE.MeshStandardMaterial({ map: tex.asphalt, roughness: 0.88 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 });
  const medianMat = new THREE.MeshStandardMaterial({ color: 0x3b632d, roughness: 0.92 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22, metalness: 0.35 });
  const roofDarkMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.88 });

  // 1. ПРОСПЕКТ ПЕРЕМОГИ (East-West double boulevard) & ВУЛ. ГІРНИКІВ (North-South)
  const addAvenueStrip = (x1: number, z1: number, x2: number, z2: number, w: number, mat: THREE.Material, yAdd = 0.08) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const segs = 18;
    const geo = new THREE.PlaneGeometry(w, len, 2, segs);
    geo.rotateX(-Math.PI / 2);
    geo.rotateY(Math.atan2(dx, dz));
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const attr = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < attr.count; i++) {
      attr.setY(i, relY(attr.getX(i) + midX, attr.getZ(i) + midZ) + yAdd);
    }
    geo.translate(midX, 0, midZ);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
  };

  // Проспект Перемоги: two divided 7.2m lanes + 4.4m landscaped median + sidewalks
  addAvenueStrip(-350, -6.0, 350, -6.0, 7.2, asphaltMat, 0.09);
  addAvenueStrip(-350, 6.0, 350, 6.0, 7.2, asphaltMat, 0.09);
  addAvenueStrip(-340, 0, 340, 0, 4.4, medianMat, 0.12);
  addAvenueStrip(-340, -11.5, 340, -11.5, 3.6, sidewalkMat, 0.1);
  addAvenueStrip(-340, 11.5, 340, 11.5, 3.6, sidewalkMat, 0.1);
  // Вул. Гірників + бічні житлові проїзди
  addAvenueStrip(0, -285, 0, 285, 11.5, asphaltMat, 0.085);
  for (const sx of [-195, -95, 95, 195]) {
    addAvenueStrip(sx, -270, sx, 270, 6.8, asphaltMat, 0.075);
  }
  for (const sz of [-175, -95, 145, 225]) {
    addAvenueStrip(-295, sz, 295, sz, 6.8, asphaltMat, 0.075);
  }

  // Median boulevard trees & streetlamps along Проспект Перемоги
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
  const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.6 });
  for (let lx = -300; lx <= 300; lx += 32) {
    if (Math.abs(lx) < 12) continue;
    const ly = relY(lx, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 6), lampPoleMat);
    pole.position.set(lx, ly + 3.1, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 1.4), lampBulbMat);
    head.position.set(lx, ly + 6.1, 0);
    g.add(pole, head);
  }

  // 2. ПОВЕРХОВІ БАГАТОПОВЕРХІВКИ (14 будівель із глибоким фундаментом)
  const panelColors = [0xd4d4d8, 0xc7bfb2, 0xbec5cc, 0xd8c8b8];
  const blocks: { x: number; z: number; floors: number; w: number; d: number; rot: number }[] = [
    { x: -140, z: -135, floors: 5, w: 34, d: 13, rot: 0 },
    { x: -50, z: -135, floors: 9, w: 32, d: 14, rot: 0 },
    { x: 45, z: -135, floors: 9, w: 32, d: 14, rot: 0 },
    { x: 140, z: -135, floors: 5, w: 34, d: 13, rot: 0 },
    { x: -140, z: -68, floors: 14, w: 22, d: 20, rot: 0.04 },
    { x: -45, z: -66, floors: 16, w: 22, d: 22, rot: 0 },
    { x: 52, z: -66, floors: 14, w: 22, d: 20, rot: -0.04 },
    { x: 142, z: -68, floors: 9, w: 34, d: 14, rot: 0 },
    { x: 245, z: -65, floors: 9, w: 32, d: 14, rot: Math.PI / 2 },
    { x: -245, z: -65, floors: 5, w: 34, d: 13, rot: Math.PI / 2 },
    { x: -145, z: 108, floors: 9, w: 34, d: 14, rot: 0 },
    { x: 48, z: 105, floors: 5, w: 38, d: 13, rot: 0 },
    { x: 145, z: 105, floors: 16, w: 22, d: 22, rot: 0 },
    { x: 242, z: 105, floors: 9, w: 32, d: 14, rot: Math.PI / 2 },
  ];

  blocks.forEach((b, idx) => {
    const h = b.floors * 3.1;
    const gy = safeBaseY(b.x, b.z, b.w * 0.45, b.d * 0.45);
    const mat = new THREE.MeshStandardMaterial({ color: panelColors[idx % panelColors.length], roughness: 0.85 });

    // 2.2m deep concrete foundation plinth so building never floats
    const found = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 2.4, b.d + 0.6), plinthMat);
    found.position.set(b.x, gy - 0.8, b.z);
    found.rotation.y = b.rot;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.d), mat);
    mesh.position.set(b.x, gy + h / 2, b.z);
    mesh.rotation.y = b.rot;

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.5, b.d + 0.5), roofDarkMat);
    roofCap.position.set(b.x, gy + h + 0.25, b.z);
    roofCap.rotation.y = b.rot;
    g.add(found, mesh, roofCap);

    const rows = Math.min(b.floors, 12);
    for (let fl = 1; fl <= rows; fl++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.82, 1.05, b.d + 0.14), winGlassMat);
      strip.position.set(b.x, gy + fl * (h / (rows + 1)), b.z);
      strip.rotation.y = b.rot;
      g.add(strip);
    }
  });

  // 3. КОМЕРЦІЙНІ ОБʼЄКТИ ТА МАГАЗИНИ НА РАЙОНІ (ПРОСПЕКТ ПЕРЕМОГИ)
  const addCommercialStore = (
    lx: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    wallColor: number,
    fasciaColor: number,
    signTitle: string,
    signBg: string,
    signFg: string,
    signSub = '',
    facingSouth = true
  ) => {
    const gy = safeBaseY(lx, lz, w * 0.48, d * 0.48);
    const sg = new THREE.Group();
    sg.position.set(lx, gy, lz);
    sg.rotation.y = facingSouth ? 0 : Math.PI;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 2.4, d + 0.6), plinthMat);
    plinth.position.y = -1.1;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.72 })
    );
    body.position.y = h / 2;
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.4, 1.35, d + 0.4),
      new THREE.MeshStandardMaterial({ color: fasciaColor, roughness: 0.5 })
    );
    fascia.position.y = h - 0.55;
    const glassFront = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, h * 0.54, 0.18),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.12, opacity: 0.68, transparent: true })
    );
    glassFront.position.set(0, h * 0.34, d / 2 + 0.06);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.4, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    door.position.set(0, 1.2, d / 2 + 0.08);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(w * 0.9, 14), 2.1, 0.24),
      createSignTextureMaterial(signTitle, signBg, signFg, signSub)
    );
    signBoard.position.set(0, h + 1.05, d / 2 + 0.15);

    sg.add(plinth, body, fascia, glassFront, door, signBoard);
    g.add(sg);
  };

  // Автовокзал «Інгулець» (local -145, -26 -> world 1035, -2986)
  addCommercialStore(-145, -26, 26, 5.2, 13, 0xe2e8f0, 0x1d4ed8, 'АВТОВОКЗАЛ', '#1e3a8a', '#facc15', 'ІНГУЛЕЦЬ · ПЛАТФОРМИ 1–4', true);
  // Covered bus platform & parked regional bus
  const avY = relY(-145, -16);
  const platformCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.2, 5.5),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 })
  );
  platformCanopy.position.set(-145, avY + 3.6, -16.5);
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.8, 2.4), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
  busBody.position.set(-148, avY + 1.65, -15.5);
  g.add(platformCanopy, busBody);

  // АТБ-Маркет (-42, -26 -> 1138, -2986)
  addCommercialStore(-42, -26, 24, 4.8, 15, 0x1e293b, 0x1d4ed8, 'АТБ-МАРКЕТ', '#0f172a', '#ef4444', 'ПРОДУКТИ 24/7', true);
  // VARUS (+48, -26 -> 1228, -2986)
  addCommercialStore(48, -26, 26, 5.0, 16, 0xd6d3d1, 0xea580c, 'VARUS', '#ea580c', '#ffffff', 'СУПЕРМАРКЕТ', true);
  // МаркетОпт (+132, -26 -> 1312, -2986)
  addCommercialStore(132, -26, 24, 4.8, 15, 0xf5f5f4, 0x16a34a, 'МаркетОпт', '#15803d', '#ffffff', 'ОПТОВІ ЦІНИ', true);

  // South side of Проспект Перемоги:
  // Епіцентр (-215, 42 -> 965, -2918)
  addCommercialStore(-215, 42, 46, 8.2, 26, 0x1d4ed8, 0xfacc15, 'ЕПІЦЕНТР', '#1d4ed8', '#facc15', 'ІНСТРУМЕНТИ ТА БУДМАТЕРІАЛИ', false);
  // Магазин «Рибалка і Снасті» (-38, 28 -> 1142, -2932)
  addCommercialStore(-38, 28, 16, 4.3, 12, 0xe0f2fe, 0x0284c7, 'РИБАЛКА', '#0369a1', '#fef08a', 'ВУДКИ · СНАСТІ · НАЖИВКА', false);
  // Аврора Мультимаркет (+48, 28 -> 1228, -2932)
  addCommercialStore(48, 28, 18, 4.4, 12, 0xfef9c3, 0xfacc15, 'АВРОРА', '#facc15', '#1e3a8a', 'МУЛЬТИМАРКЕТ', false);
  // Мисливський магазин «Степ-Охота» (+112, 28 -> 1292, -2932)
  addCommercialStore(112, 28, 16, 4.4, 12, 0x3f4d36, 0x78350f, 'ОХОТА · ЗБРОЯ', '#292524', '#f59e0b', 'ЗБРОЯ · ОПТИКА · НАБОЇ', false);
  // Магазин інструментів «БудІнструмент» (+172, 28 -> 1352, -2932)
  addCommercialStore(172, 28, 18, 4.5, 12, 0x27272a, 0xea580c, 'ІНСТРУМЕНТИ', '#c2410c', '#ffffff', 'STIHL · MAKITA · KARCHER', false);
  // Меблевий салон «Модерн» (-120, 28 -> 1060, -2932)
  addCommercialStore(-120, 28, 22, 4.8, 14, 0xfef3c7, 0x92400e, 'МОДЕРН МЕБЛІ', '#78350f', '#fef08a', 'ДИВАНИ · ШАФИ · КИЛИМИ · ДЕКОР', false);
  // СТО «Інгулець-Сервіс» (-270, -26 -> 910, -2986)
  addCommercialStore(-270, -26, 26, 5.4, 15, 0x334155, 0xf59e0b, 'СТО ІНГУЛЕЦЬ', '#0f172a', '#facc15', 'МАСЛО · ФІЛЬТРИ · ШИНИ · АКБ', true);
  // Автомийка самообслуговування (-270, 40 -> 910, -2920)
  addCommercialStore(-270, 40, 24, 4.6, 13, 0x0ea5e9, 0x0369a1, 'АВТОМИЙКА 24/7', '#0284c7', '#ffffff', 'САМООБСЛУГОВУВАННЯ KARCHER', false);

  // 4. БІЛЬШЕ 100 ЖИТЛОВИХ БУДИНКІВ НА РАЙОНІ (106 приватних/котеджних будинків + 14 багатоповерхівок = 120 домів!)
  // Batch rendered via InstancedMesh + anchored with 2.2m deep concrete plinths so ZERO houses ever float!
  const houseSpots: { x: number; z: number; rot: number; colorIdx: number }[] = [];
  const zones: { xStart: number; xEnd: number; zList: number[]; rot: number }[] = [
    // Північні квартали району Інгулець
    { xStart: -285, xEnd: 285, zList: [-248, -214, -192], rot: 0 },
    // Західні та східні житлові вулиці
    { xStart: -288, xEnd: -195, zList: [-125, -92, 92, 126, 168], rot: Math.PI / 2 },
    { xStart: 195, xEnd: 288, zList: [-125, -92, 168, 205, 242], rot: -Math.PI / 2 },
    // Південні житлові квартали за проспектом та базаром
    { xStart: -285, xEnd: 285, zList: [188, 238, 268], rot: Math.PI },
  ];

  for (const zn of zones) {
    for (const hz of zn.zList) {
      for (let hx = zn.xStart; hx <= zn.xEnd; hx += 24) {
        if (Math.abs(hx) < 16) continue; // Keep вул. Гірників clear
        if (Math.hypot(hx + 85, hz - 95) < 35) continue; // Keep Районний Базар clear
        if (Math.hypot(hx + 215, hz - 42) < 42) continue; // Keep Епіцентр clear
        if (houseSpots.length >= 108) break;
        houseSpots.push({ x: hx, z: hz, rot: zn.rot, colorIdx: houseSpots.length });
      }
      if (houseSpots.length >= 108) break;
    }
    if (houseSpots.length >= 108) break;
  }

  if (houseSpots.length > 0) {
    const hCount = houseSpots.length;
    const plinthGeo = new THREE.BoxGeometry(10.8, 2.4, 8.6);
    const wallGeo = new THREE.BoxGeometry(10.2, 3.2, 8.0);
    const roofGeo = new THREE.ConeGeometry(7.2, 2.4, 4);
    roofGeo.rotateY(Math.PI / 4);
    const doorGeo = new THREE.BoxGeometry(1.1, 2.05, 0.2);
    const winGeo = new THREE.BoxGeometry(1.6, 1.15, 0.16);

    const wallInst = new THREE.InstancedMesh(
      wallGeo,
      new THREE.MeshStandardMaterial({ map: tex.whitewash, roughness: 0.88 }),
      hCount
    );
    const plinthInst = new THREE.InstancedMesh(plinthGeo, plinthMat, hCount);
    const roofInst = new THREE.InstancedMesh(
      roofGeo,
      new THREE.MeshStandardMaterial({ map: tex.slateRoof, roughness: 0.78 }),
      hCount
    );
    const doorInst = new THREE.InstancedMesh(
      doorGeo,
      new THREE.MeshStandardMaterial({ color: 0x573a25, roughness: 0.8 }),
      hCount
    );
    const winInst = new THREE.InstancedMesh(winGeo, winGlassMat, hCount * 2);

    const wallTintChoices = [
      new THREE.Color(0xf5f0e4),
      new THREE.Color(0xe9dec8),
      new THREE.Color(0xdbe4ea),
      new THREE.Color(0xf0dfd1),
    ];
    const roofTintChoices = [
      new THREE.Color(0x7c3b2b),
      new THREE.Color(0x285947),
      new THREE.Color(0x6b7280),
      new THREE.Color(0x78350f),
    ];

    const dObj = new THREE.Object3D();
    houseSpots.forEach((hs, idx) => {
      const gy = safeBaseY(hs.x, hs.z, 5.2, 4.1);
      dObj.rotation.set(0, hs.rot, 0);
      dObj.scale.set(1, 1, 1);

      // Deep concrete plinth anchored below ground
      dObj.position.set(hs.x, gy - 0.9, hs.z);
      dObj.updateMatrix();
      plinthInst.setMatrixAt(idx, dObj.matrix);

      // Walls
      dObj.position.set(hs.x, gy + 1.6, hs.z);
      dObj.updateMatrix();
      wallInst.setMatrixAt(idx, dObj.matrix);
      wallInst.setColorAt(idx, wallTintChoices[idx % wallTintChoices.length]);

      // Roof
      dObj.position.set(hs.x, gy + 4.35, hs.z);
      dObj.scale.set(1.12, 1, 0.92);
      dObj.updateMatrix();
      roofInst.setMatrixAt(idx, dObj.matrix);
      roofInst.setColorAt(idx, roofTintChoices[idx % roofTintChoices.length]);

      // Door & 2 front windows
      const fx = Math.sin(hs.rot);
      const fz = Math.cos(hs.rot);
      const rx = Math.cos(hs.rot);
      const rz = -Math.sin(hs.rot);

      dObj.scale.set(1, 1, 1);
      dObj.position.set(hs.x + fx * 4.02, gy + 1.05, hs.z + fz * 4.02);
      dObj.updateMatrix();
      doorInst.setMatrixAt(idx, dObj.matrix);

      dObj.position.set(hs.x + fx * 4.02 - rx * 2.7, gy + 1.75, hs.z + fz * 4.02 - rz * 2.7);
      dObj.updateMatrix();
      winInst.setMatrixAt(idx * 2, dObj.matrix);

      dObj.position.set(hs.x + fx * 4.02 + rx * 2.7, gy + 1.75, hs.z + fz * 4.02 + rz * 2.7);
      dObj.updateMatrix();
      winInst.setMatrixAt(idx * 2 + 1, dObj.matrix);
    });

    [plinthInst, wallInst, roofInst, doorInst, winInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      inst.castShadow = true;
      inst.receiveShadow = true;
      g.add(inst);
    });
  }

  // 5. ГАРАЖНИЙ КООПЕРАТИВ ТА ДВОРОВІ ГАРАЖІ НА РАЙОНІ (44 цегляні/металеві гаражі без літання)
  const garageSpots: { x: number; z: number; rot: number }[] = [];
  // Кооператив біля західних багатоповерхівок (-275..-185, -165..-135)
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 12; i++) {
      garageSpots.push({ x: -272 + i * 7.2, z: -158 + row * 16, rot: row === 0 ? 0 : Math.PI });
    }
  }
  // Кооператив на сході за проспектом (+185..+258, +52..+80)
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 10; i++) {
      garageSpots.push({ x: 184 + i * 7.2, z: 54 + row * 16, rot: row === 0 ? 0 : Math.PI });
    }
  }

  if (garageSpots.length > 0) {
    const gc = garageSpots.length;
    const gPlinth = new THREE.InstancedMesh(new THREE.BoxGeometry(6.6, 1.8, 7.6), plinthMat, gc);
    const gWalls = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.2, 2.7, 7.2),
      new THREE.MeshStandardMaterial({ color: 0xb4b8be, roughness: 0.85 }),
      gc
    );
    const gDoors = new THREE.InstancedMesh(
      new THREE.BoxGeometry(4.4, 2.25, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55, metalness: 0.35 }),
      gc
    );
    const gRoof = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.5, 0.25, 7.6),
      roofDarkMat,
      gc
    );
    const gColors = [new THREE.Color(0x1e40af), new THREE.Color(0x15803d), new THREE.Color(0x7c2d12), new THREE.Color(0x475569)];
    const dObj = new THREE.Object3D();
    garageSpots.forEach((gs, idx) => {
      const gy = safeBaseY(gs.x, gs.z, 3.2, 3.6);
      dObj.rotation.set(0, gs.rot, 0);
      dObj.scale.set(1, 1, 1);

      dObj.position.set(gs.x, gy - 0.75, gs.z);
      dObj.updateMatrix();
      gPlinth.setMatrixAt(idx, dObj.matrix);

      dObj.position.set(gs.x, gy + 1.35, gs.z);
      dObj.updateMatrix();
      gWalls.setMatrixAt(idx, dObj.matrix);

      dObj.position.set(gs.x, gy + 2.75, gs.z);
      dObj.updateMatrix();
      gRoof.setMatrixAt(idx, dObj.matrix);

      const fx = Math.sin(gs.rot);
      const fz = Math.cos(gs.rot);
      dObj.position.set(gs.x + fx * 3.62, gy + 1.15, gs.z + fz * 3.62);
      dObj.updateMatrix();
      gDoors.setMatrixAt(idx, dObj.matrix);
      gDoors.setColorAt(idx, gColors[idx % gColors.length]);
    });
    [gPlinth, gWalls, gDoors, gRoof].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      inst.castShadow = true;
      inst.receiveShadow = true;
      g.add(inst);
    });
  }

  // 6. РАЙОННИЙ БАЗАР at local (-85, +95) -> world ~(1095, -2865)
  const bazarColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706];
  const by = relY(-85, 95);
  const asphaltPad = new THREE.Mesh(new THREE.BoxGeometry(38, 0.24, 28), asphaltMat);
  asphaltPad.position.set(-85, by + 0.04, 95);
  g.add(asphaltPad);

  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const sx = -96 + col * 11;
    const sz = 88 + row * 12;
    const stallCounter = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.0, 2.2), new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.8 }));
    stallCounter.position.set(sx, by + 0.52, sz);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.14, 3.6),
      new THREE.MeshStandardMaterial({ color: bazarColors[i % bazarColors.length], roughness: 0.7 })
    );
    awning.position.set(sx, by + 2.65, sz);
    awning.rotation.x = 0.15;
    g.add(stallCounter, awning);
  }

  setShadow(g, true, true);
  return g;
}

/**
 * Котельня та промзона ІнГЗК (видима з району Інгулець)
 */
export function buildKotelniaPlant(tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const hallMat = new THREE.MeshStandardMaterial({ map: tex.brickSilo, roughness: 0.72, metalness: 0.3 });
  const whiteRingMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f5, roughness: 0.75 });
  const redRingMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.9 });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(46, 18, 28), hallMat);
  hall.position.set(0, 9, 0);
  const hall2 = new THREE.Mesh(new THREE.BoxGeometry(28, 12, 22), hallMat);
  hall2.position.set(-34, 6, 6);
  g.add(hall, hall2);

  // Two tall striped boiler smokestacks visible from Inhulets district
  for (const sx of [-12, 14]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.2, 24, 14), baseMat);
    base.position.set(sx, 12, -16);
    g.add(base);
    for (let ring = 0; ring < 8; ring++) {
      const rMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6 - ring * 0.14, 2.74 - ring * 0.14, 4.2, 14),
        ring % 2 === 0 ? redRingMat : whiteRingMat
      );
      rMesh.position.set(sx, 26 + ring * 4.2, -16);
      g.add(rMesh);
    }
  }
  setShadow(g, true, true);
  return g;
}

export function buildBusStopZupynka(tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ map: tex.slateRoof, roughness: 0.8 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 0.2), wallMat);
  back.position.set(0, 1.2, -1.0);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 2.0), wallMat);
  sideL.position.set(-2.1, 1.2, 0);
  const sideR = sideL.clone();
  sideR.position.x = 2.1;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 2.6), roofMat);
  roof.position.set(0, 2.48, 0.1);
  roof.rotation.x = 0.08;
  const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: 0x7c5332 }));
  bench.position.set(0, 0.52, -0.5);
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x71717a }));
  signPost.position.set(2.6, 1.6, 0.6);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.08), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
  signBoard.position.set(2.6, 2.95, 0.6);
  g.add(back, sideL, sideR, roof, bench, signPost, signBoard);
  setShadow(g, true, true);
  return g;
}

export function buildCemeteryCluster(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.5 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });
  const grassPad = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ color: 0x3c5229, roughness: 0.96 }));
  grassPad.rotation.x = -Math.PI / 2;
  grassPad.position.y = 0.04;
  g.add(grassPad);

  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const px = -12 + col * 8 + (row % 2) * 1.4;
    const pz = -12 + row * 8;
    const mound = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 2.1), new THREE.MeshStandardMaterial({ color: 0x4b3b2d }));
    mound.position.set(px, 0.12, pz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.1), i % 3 === 0 ? stoneMat : metalMat);
    post.position.set(px, 0.85, pz - 0.95);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.1), i % 3 === 0 ? stoneMat : metalMat);
    arm.position.set(px, 1.28, pz - 0.95);
    g.add(mound, post, arm);
  }
  setShadow(g, true, true);
  return g;
}

export function buildPerekopDam(tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 });
  const roadMat = new THREE.MeshStandardMaterial({ map: tex.roadGravel, roughness: 0.9 });
  const dike = new THREE.Mesh(new THREE.BoxGeometry(12, 2.2, 460), roadMat);
  dike.position.y = 0.2;
  const spillway = new THREE.Mesh(new THREE.BoxGeometry(15, 2.8, 36), concrete);
  spillway.position.set(0, 0.4, 0);
  g.add(dike, spillway);
  setShadow(g, true, true);
  return g;
}

export function buildKolosEnterprise(tex: TextureBundle, withMachineryShop = false): THREE.Group {
  const g = new THREE.Group();
  const metalWall = new THREE.MeshStandardMaterial({ map: tex.brickSilo, roughness: 0.55, metalness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ map: tex.slateRoof, roughness: 0.75 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });

  for (let i = 0; i < 2; i++) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(28.5, 2.0, 16.5), plinthMat);
    plinth.position.set(-22, -0.8, -18 + i * 28);
    const hangar = new THREE.Mesh(new THREE.BoxGeometry(28, 7.5, 16), metalWall);
    hangar.position.set(-22, 3.75, -18 + i * 28);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(29.5, 0.3, 17), roofMat);
    roof.position.set(-22, 7.65, -18 + i * 28);
    g.add(plinth, hangar, roof);
  }
  for (let i = 0; i < 3; i++) {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 14, 16), metalWall);
    silo.position.set(16, 7, -18 + i * 13);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.2, 16), metalWall);
    cap.position.set(16, 15.6, -18 + i * 13);
    g.add(silo, cap);
  }
  const officePlinth = new THREE.Mesh(new THREE.BoxGeometry(14.5, 2.0, 10.5), plinthMat);
  officePlinth.position.set(18, -0.8, 22);
  const office = new THREE.Mesh(new THREE.BoxGeometry(14, 4.0, 10), new THREE.MeshStandardMaterial({ map: tex.whitewash, roughness: 0.85 }));
  office.position.set(18, 2.0, 22);
  g.add(officePlinth, office);

  if (withMachineryShop) {
    // Головний Магазин Техніки ТОВ «Колос» (Павільйон + Агросалон)
    const salonPlinth = new THREE.Mesh(new THREE.BoxGeometry(24.6, 2.2, 16.6), plinthMat);
    salonPlinth.position.set(42, -0.9, 10);
    const salonWall = new THREE.Mesh(
      new THREE.BoxGeometry(24, 5.4, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65, metalness: 0.2 })
    );
    salonWall.position.set(42, 2.7, 10);
    const salonTrim = new THREE.Mesh(
      new THREE.BoxGeometry(24.4, 1.3, 16.4),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
    );
    salonTrim.position.set(42, 5.2, 10);
    const salonGlass = new THREE.Mesh(
      new THREE.BoxGeometry(19, 3.2, 0.2),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.12, opacity: 0.68, transparent: true })
    );
    salonGlass.position.set(42, 2.1, 18.08);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(16, 2.2, 0.26),
      createSignTextureMaterial('МАГАЗИН ТЕХНІКИ', '#14532d', '#facc15', 'ТОВ «КОЛОС» · ТРАКТОРИ · КОМБАЙНИ · АВТО')
    );
    signBoard.position.set(42, 6.8, 18.18);
    const lotPad = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.2, 24),
      new THREE.MeshStandardMaterial({ map: tex.asphalt, roughness: 0.88 })
    );
    lotPad.position.set(42, 0.06, 26);
    g.add(salonPlinth, salonWall, salonTrim, salonGlass, signBoard, lotPad);
  }

  setShadow(g, true, true);
  return g;
}

export function buildTrafficVehicleModel(kind: 'car' | 'van' | 'bus' | 'truck', colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.34,
    metalness: 0.32,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e2025, roughness: 0.62, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.15,
    opacity: 0.82,
    transparent: true,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde047,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
    roughness: 0.24,
  });
  const plateMat = getLicensePlateMaterial();

  const wPos: [number, number][] =
    kind === 'bus' || kind === 'truck'
      ? [[-1.08, 2.35], [1.08, 2.35], [-1.08, -2.1], [1.08, -2.1]]
      : [[-0.86, 1.38], [0.86, 1.38], [-0.86, -1.35], [0.86, -1.35]];
  const wR = kind === 'bus' || kind === 'truck' ? 0.48 : 0.35;
  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of wPos) {
    const wh = makeWheel(wR, 0.26, 0x18181b, 0xd4d4d8);
    wh.position.set(wx, wR, wz);
    g.add(wh);
    wheels.push(wh);
  }
  g.userData.wheels = wheels;

  if (kind === 'bus') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.28, 7.8), bodyMat);
    body.position.y = 1.62;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 7.6), trimMat);
    roof.position.y = 2.8;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.88, 7.1), glassMat);
    win.position.y = 2.08;
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 0.2), trimMat);
    bumperF.position.set(0, 0.56, 3.92);
    const bumperR = bumperF.clone();
    bumperR.position.z = -3.92;
    g.add(body, roof, win, bumperF, bumperR);
  } else if (kind === 'truck') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.3, 6.4), trimMat);
    frame.position.y = 0.72;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.9, 2.2), bodyMat);
    cab.position.set(0, 1.56, 2.08);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.74, 2.26), glassMat);
    win.position.set(0, 1.88, 2.1);
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 1.48, 4.35),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
    );
    bed.position.set(0, 1.52, -1.35);
    const tarp = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.82, 4.38),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
    );
    tarp.position.set(0, 2.55, -1.35);
    g.add(frame, cab, win, bed, tarp);
  } else if (kind === 'van') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.72, 4.8), bodyMat);
    body.position.y = 1.18;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 2.15), glassMat);
    win.position.set(0, 1.5, 1.2);
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.18, 0.18), trimMat);
    bumperF.position.set(0, 0.44, 2.42);
    const bumperR = bumperF.clone();
    bumperR.position.z = -2.42;
    g.add(body, win, bumperF, bumperR);
  } else {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.66, 4.36), bodyMat);
    chassis.position.y = 0.68;
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 0.18), trimMat);
    bumperF.position.set(0, 0.42, 2.18);
    const bumperR = bumperF.clone();
    bumperR.position.z = -2.18;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.08), trimMat);
    grille.position.set(0, 0.62, 2.19);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.62, 2.12), bodyMat);
    cabin.position.set(0, 1.28, -0.18);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.48, 1.9), glassMat);
    win.position.set(0, 1.29, -0.18);
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.1), trimMat);
      m.position.set(s * 0.92, 1.04, 0.56);
      g.add(m);
    }
    g.add(chassis, bumperF, bumperR, grille, cabin, win);
  }

  const fZ = kind === 'bus' ? 3.94 : kind === 'truck' ? 3.2 : kind === 'van' ? 2.43 : 2.21;
  const rZ = kind === 'bus' ? -3.94 : kind === 'truck' ? -3.54 : kind === 'van' ? -2.43 : -2.21;
  const hlX = kind === 'bus' || kind === 'truck' ? 0.8 : 0.64;
  const hlY = kind === 'bus' || kind === 'truck' ? 0.95 : 0.68;
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), headMat);
    hl.position.set(s * hlX, hlY, fZ);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.06), tailMat);
    tl.position.set(s * hlX, hlY, rZ);
    g.add(hl, tl);
  }
  const pf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.11, 0.025), plateMat);
  pf.position.set(0, hlY - 0.18, fZ + 0.02);
  const pr = pf.clone();
  pr.position.set(0, hlY - 0.16, rZ - 0.02);
  g.add(pf, pr);

  g.userData.radius = kind === 'bus' ? 3.1 : kind === 'truck' ? 2.6 : kind === 'van' ? 2.0 : 1.75;
  setShadow(g, true, false);
  return g;
}

export function buildAbandonedShop(tex: TextureBundle, state: string): THREE.Group {
  const g = new THREE.Group();
  const isRuined = state === 'ruined';
  const hasRoof = state !== 'ruined' && state !== 'step_clean';
  const cleanWalls = state === 'step_walls' || state === 'step_windows' || state === 'open';
  const hasWindows = state === 'step_windows' || state === 'open';

  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.whitewash,
    color: cleanWalls ? 0xf5f2eb : 0x8b8378,
    roughness: 0.9,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 8.5), wallMat);
  body.position.y = 1.9;
  g.add(body);

  if (hasRoof) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.24, 9.2), new THREE.MeshStandardMaterial({ map: tex.slateRoof, roughness: 0.78 }));
    roof.position.y = 3.92;
    g.add(roof);
  }
  if (hasWindows) {
    const winMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.15, opacity: 0.65, transparent: true });
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 0.15), winMat);
    w1.position.set(-2.5, 2.0, 4.3);
    const w2 = w1.clone();
    w2.position.set(2.5, 2.0, 4.3);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 0.18), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 }));
    door.position.set(0, 1.2, 4.3);
    g.add(w1, w2, door);
  } else if (isRuined) {
    for (let i = 0; i < 4; i++) {
      const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 }));
      rubble.position.set(-3 + i * 2, 0.35, 5.2);
      g.add(rubble);
    }
  }
  setShadow(g, true, true);
  return g;
}

function makeSignTexture(bg: string, fg: string, line1: string, line2?: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (line2) {
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(line1, c.width / 2, 46);
      ctx.font = '600 28px sans-serif';
      ctx.fillText(line2, c.width / 2, 92);
    } else {
      ctx.font = 'bold 50px sans-serif';
      ctx.fillText(line1, c.width / 2, 66);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildStaticBelaz(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 8.8), yellow);
  body.position.y = 2.6;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.2), yellow);
  cab.position.set(1.2, 4.4, 3.0);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.0, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.6 })
  );
  glass.position.set(1.2, 4.5, 4.12);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.5, 6.4), yellow);
  bed.position.set(0, 4.2, -1.0);
  bed.rotation.x = -0.06;
  const ore = new THREE.Mesh(
    new THREE.DodecahedronGeometry(2.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x573b2e, roughness: 0.96 })
  );
  ore.scale.set(1.2, 0.55, 1.35);
  ore.position.set(0, 5.4, -1.1);
  g.add(body, cab, glass, bed, ore);
  const wheelPos: [number, number][] = [
    [-2.7, 2.6], [2.7, 2.6], [-2.7, -2.5], [2.7, -2.5],
  ];
  for (const [wx, wz] of wheelPos) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 1.25, 16), dark);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 1.55, wz);
    g.add(w);
  }
  return g;
}

function buildStaticExcavator(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5, metalness: 0.3 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 });
  const trackL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 8.2), trackMat);
  trackL.position.set(-2.5, 0.8, 0);
  const trackR = trackL.clone();
  trackR.position.x = 2.5;
  const house = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 7.6), bodyMat);
  house.position.set(0, 3.5, -0.4);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 9.5), bodyMat);
  boom.position.set(0, 7.2, 5.2);
  boom.rotation.x = -0.68;
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.2, 0.95), bodyMat);
  stick.position.set(0, 7.6, 9.5);
  stick.rotation.x = 0.25;
  const bucket = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 2.6), trackMat);
  bucket.position.set(0, 4.4, 10.6);
  g.add(trackL, trackR, house, boom, stick, bucket);
  return g;
}

export function buildQuarry(tex: TextureBundle): THREE.Group {
  // Centered at (2160, 0, -2660) — all children ground themselves directly on getTerrainHeight
  const g = new THREE.Group();
  const cx = 2160;
  const cz = -2660;

  // Deep emerald-turquoise mineral pit lake at the bottom of the -42m pit
  const pitLake = new THREE.Mesh(
    new THREE.CircleGeometry(98, 36),
    new THREE.MeshStandardMaterial({ color: 0x165f6d, roughness: 0.14, metalness: 0.35 })
  );
  pitLake.rotation.x = -Math.PI / 2;
  pitLake.scale.set(0.95, 1.25, 1);
  pitLake.position.set(8, -39.5, -18);
  g.add(pitLake);

  // Western crushing/processing plant (ІНГЗК Проммайданчик) around (1710, -2620)
  const plantLx = -450;
  const plantLz = 40;
  const plantBaseY = getTerrainHeight(cx + plantLx, cz + plantLz);
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x73767b, roughness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.52, metalness: 0.55 });
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x7c4a38, roughness: 0.88 });

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(46, 22, 26), concreteMat);
  mainHall.position.set(plantLx, plantBaseY + 11, plantLz);
  const silo1 = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 32, 16), steelMat);
  silo1.position.set(plantLx + 32, plantBaseY + 16, plantLz - 8);
  const silo2 = silo1.clone();
  silo2.position.set(plantLx + 32, plantBaseY + 16, plantLz + 10);
  const conveyor = new THREE.Mesh(new THREE.BoxGeometry(105, 3.2, 4.2), steelMat);
  conveyor.position.set(plantLx + 72, plantBaseY + 13, plantLz + 2);
  conveyor.rotation.z = -0.11;
  const orePile1 = new THREE.Mesh(new THREE.ConeGeometry(28, 16, 12), rustMat);
  orePile1.position.set(plantLx - 18, plantBaseY + 7.5, plantLz - 34);
  const orePile2 = new THREE.Mesh(new THREE.ConeGeometry(22, 13, 12), new THREE.MeshStandardMaterial({ map: tex.quarryRock, roughness: 0.94 }));
  orePile2.position.set(plantLx + 22, plantBaseY + 6.0, plantLz - 38);
  g.add(mainHall, silo1, silo2, conveyor, orePile1, orePile2);

  // Static BelAZ haul trucks & quarry excavators grounded along the serpentine benches
  const truckSpots: [number, number, number][] = [
    [-270, 230, 0.8],
    [130, 325, -1.3],
    [225, 100, -2.6],
    [-175, -195, 1.5],
    [60, 210, 0.2],
  ];
  for (const [lx, lz, rot] of truckSpots) {
    const tr = buildStaticBelaz();
    tr.position.set(lx, getTerrainHeight(cx + lx, cz + lz), lz);
    tr.rotation.y = rot;
    g.add(tr);
  }
  const exSpots: [number, number, number][] = [
    [105, 120, 2.2],
    [-140, 145, -0.7],
  ];
  for (const [lx, lz, rot] of exSpots) {
    const ex = buildStaticExcavator();
    ex.position.set(lx, getTerrainHeight(cx + lx, cz + lz), lz);
    ex.rotation.y = rot;
    g.add(ex);
  }

  // Red/white rim safety marker posts around key haul road bends
  const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const rimPts: [number, number][] = [
    [1810, -2640], [1885, -2420], [2045, -2255], [2305, -2315],
    [2420, -2560], [2395, -2890], [2200, -3010], [1985, -2865],
    [1965, -2570], [2120, -2445], [2265, -2560], [2220, -2740],
  ];
  for (const [wx, wz] of rimPts) {
    const py = getTerrainHeight(wx, wz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 6), postMat);
    post.position.set(wx - cx, py + 1.1, wz - cz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.65, 6), capMat);
    cap.position.set(wx - cx, py + 2.0, wz - cz);
    g.add(post, cap);
  }

  setShadow(g, false, true);
  return g;
}

export function buildOasisShop(): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 4.0, 8.2),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.8 })
  );
  wall.position.y = 2.0;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(12.4, 0.55, 9.2),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55, metalness: 0.2 })
  );
  roof.position.y = 4.25;
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(11.2, 0.22, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 })
  );
  awning.position.set(0, 3.05, 5.0);
  awning.rotation.x = 0.16;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 2.1, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, metalness: 0.35 })
  );
  glass.position.set(0, 1.5, 4.14);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.2, 0.25),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('#1d4ed8', '#fef08a', 'ОАЗИС', 'ПРОДУКТИ') })
  );
  sign.position.set(0, 4.65, 4.4);
  g.add(wall, roof, awning, glass, sign);
  setShadow(g, true, true);
  return g;
}

export function buildCloverKava(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 3.3, 5.4),
    new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.82 })
  );
  wood.position.y = 1.65;
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.45, 5.8),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 })
  );
  trim.position.y = 3.5;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.8, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0x92400e, emissiveIntensity: 0.28, roughness: 0.2 })
  );
  glass.position.set(0, 1.6, 2.74);
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.16, 4.0),
    new THREE.MeshStandardMaterial({ color: 0x785a3d, roughness: 0.9 })
  );
  deck.position.set(0, 0.08, 4.5);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.0, 0.22),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('#14532d', '#bbf7d0', 'CLOVER KAVA', 'КАВА · ВИПІЧКА') })
  );
  sign.position.set(0, 4.15, 2.8);
  // Outdoor café tables
  const tblMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.6 });
  for (const tx of [-2.4, 2.4]) {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 12), tblMat);
    top.position.set(tx, 0.88, 4.8);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 0.82, 8), tblMat);
    leg.position.set(tx, 0.45, 4.8);
    g.add(top, leg);
  }
  g.add(wood, trim, glass, deck, sign);
  setShadow(g, true, true);
  return g;
}

export function buildUkrposhta(indexCode: string): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 3.8, 7.0),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
  );
  base.position.y = 1.9;
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(9.75, 0.62, 7.15),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 })
  );
  band.position.y = 3.55;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.45, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 })
  );
  roof.position.y = 4.05;
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.2, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  door.position.set(0, 1.1, 3.55);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.05, 0.22),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('#facc15', '#1e293b', `УКРПОШТА ${indexCode}`, 'ПОСИЛКИ · ЛИСТИ') })
  );
  sign.position.set(0, 4.65, 3.6);
  g.add(base, band, roof, door, sign);
  setShadow(g, true, true);
  return g;
}

export function buildNovaPoshta(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 3.6, 6.2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 })
  );
  body.position.y = 1.8;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.55, 6.8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 })
  );
  roof.position.y = 3.85;
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.85, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
  );
  fascia.position.set(0, 3.2, 3.16);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.2, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.35 })
  );
  glass.position.set(-1.3, 1.35, 3.14);
  const bay = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.4, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
  );
  bay.position.set(2.3, 1.2, 3.14);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 1.15, 0.22),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('#dc2626', '#ffffff', 'НОВА ПОШТА №1', 'ПУНКТ ДО 30 КГ') })
  );
  sign.position.set(0, 4.55, 3.2);
  g.add(body, roof, fascia, glass, bay, sign);
  setShadow(g, true, true);
  return g;
}

export function buildVillageSchool(lShaped = false): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.2, metalness: 0.4 });
  const main = new THREE.Mesh(new THREE.BoxGeometry(24, 7.2, 10.5), wallMat);
  main.position.y = 3.6;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(25, 0.9, 11.4), roofMat);
  roof.position.y = 7.65;
  g.add(main, roof);
  for (let i = -3; i <= 3; i++) {
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 0.2), winMat);
    w1.position.set(i * 3.1, 2.4, 5.32);
    const w2 = w1.clone();
    w2.position.y = 5.2;
    g.add(w1, w2);
  }
  if (lShaped) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.2, 6.8, 18), wallMat);
    wing.position.set(-7.2, 3.4, 13.5);
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.85, 19.0), roofMat);
    wingRoof.position.set(-7.2, 7.2, 13.5);
    g.add(wing, wingRoof);
  }
  setShadow(g, true, true);
  return g;
}

export function buildOrthodoxChurch(): THREE.Group {
  // White cross-plan Orthodox church with blue-silver domes & gold crosses (matching screenshot 53760)
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.35 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.24, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 });

  const nave = new THREE.Mesh(new THREE.BoxGeometry(12, 8.2, 20), white);
  nave.position.y = 4.1;
  const transept = new THREE.Mesh(new THREE.BoxGeometry(18, 7.6, 9.6), white);
  transept.position.y = 3.8;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 5.2, 12), white);
  drum.position.y = 10.6;
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(3.5, 16, 14), domeMat);
  mainDome.scale.set(1, 1.15, 1);
  mainDome.position.y = 14.2;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 10), goldMat);
  spire.position.y = 18.6;

  // Bell tower on front
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5.2, 13.5, 5.2), white);
  tower.position.set(0, 6.75, 11.4);
  const belfry = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 3.8, 8), roofMat);
  belfry.position.set(0, 15.2, 11.4);
  const bellDome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 12), domeMat);
  bellDome.position.set(0, 17.6, 11.4);

  const sideOffsets: [number, number][] = [
    [-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5],
  ];
  for (const [sx, sz] of sideOffsets) {
    const sd = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 3.0, 10), white);
    sd.position.set(sx, 9.0, sz);
    const sDome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 12), domeMat);
    sDome.position.set(sx, 11.2, sz);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.18), goldMat);
    cross.position.set(sx, 13.1, sz);
    g.add(sd, sDome, cross);
  }
  const fence = new THREE.Mesh(
    new THREE.BoxGeometry(26, 1.1, 29),
    new THREE.MeshStandardMaterial({ color: 0x64748b, wireframe: true })
  );
  fence.position.y = 0.55;

  g.add(nave, transept, drum, mainDome, spire, tower, belfry, bellDome, fence);
  setShadow(g, true, true);
  return g;
}

export function buildAgroBase1(): THREE.Group {
  // 1:1 matching screenshot 1: 5 blue-silver metal hangars + red-brown workshop + concrete apron
  const g = new THREE.Group();
  const concrete = new THREE.Mesh(
    new THREE.BoxGeometry(82, 0.25, 108),
    new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.94 })
  );
  concrete.position.y = 0.12;
  g.add(concrete);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, metalness: 0.2 });
  const blueRoof = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.45, metalness: 0.42 });
  const redRoof = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.58, metalness: 0.25 });

  const addHangar = (x: number, z: number, w: number, d: number, h: number, roofMat: THREE.Material) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.set(x, h / 2, z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.7, d + 1.0), roofMat);
    roof.position.set(x, h + 0.35, z);
    g.add(body, roof);
  };
  // West wing (2 long hangars + office)
  addHangar(-26, -26, 10, 32, 6.2, blueRoof);
  addHangar(-12, -26, 9, 28, 5.8, blueRoof);
  // Central red-brown workshop
  addHangar(14, -4, 12, 22, 6.5, redRoof);
  // South twin grain warehouses
  addHangar(-8, 28, 9.5, 32, 6.0, blueRoof);
  addHangar(10, 28, 9.5, 30, 6.0, blueRoof);
  // North gate office
  addHangar(24, -38, 12, 9, 4.4, blueRoof);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(10, 2.0, 0.3),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('#1e3a8a', '#facc15', 'АГРОБАЗА №1', 'СКЛАДИ · ЗЕРНО · ЗАКУПКА') })
  );
  sign.position.set(28, 4.2, -52);
  g.add(sign);

  setShadow(g, true, true);
  return g;
}

export function buildTykhyiHangars(): THREE.Group {
  // 1:1 matching screenshot 2: Twin silver-white corrugated hangars on farm yard
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(44, 0.22, 66),
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.94 })
  );
  pad.position.y = 0.11;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.72, metalness: 0.22 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.36, metalness: 0.45 });
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(15, 6.5, 42), wallMat);
  h1.position.set(-8.5, 3.25, 0);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(16, 0.7, 43), roofMat);
  r1.position.set(-8.5, 6.85, 0);
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.8, 34), wallMat);
  h2.position.set(8.5, 2.9, -4);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.65, 35), roofMat);
  r2.position.set(8.5, 6.1, -4);
  g.add(pad, h1, r1, h2, r2);
  setShadow(g, true, true);
  return g;
}

export function buildBalkaFarm(): THREE.Group {
  // 1:1 matching screenshot 5: Long livestock barn + twin sheds near the steppe ravine
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.52, metalness: 0.35 });
  const longBarn = new THREE.Mesh(new THREE.BoxGeometry(16, 5.4, 62), wallMat);
  longBarn.position.set(-14, 2.7, 8);
  longBarn.rotation.y = 0.35;
  const longRoof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.65, 63), roofMat);
  longRoof.position.set(-14, 5.7, 8);
  longRoof.rotation.y = 0.35;

  const shed1 = new THREE.Mesh(new THREE.BoxGeometry(11, 4.6, 22), wallMat);
  shed1.position.set(14, 2.3, -18);
  const shed1Roof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 23), roofMat);
  shed1Roof.position.set(14, 4.9, -18);
  const shed2 = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 16), wallMat);
  shed2.position.set(16, 2.1, 6);
  const shed2Roof = new THREE.Mesh(new THREE.BoxGeometry(11, 0.6, 17), roofMat);
  shed2Roof.position.set(16, 4.5, 6);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.5, 0.25),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('#3f6212', '#fef08a', 'ФЕРМА №2', 'БАЛКА ІНГУЛЬЦЯ') })
  );
  sign.position.set(22, 3.8, -28);

  g.add(longBarn, longRoof, shed1, shed1Roof, shed2, shed2Roof, sign);
  setShadow(g, true, true);
  return g;
}

