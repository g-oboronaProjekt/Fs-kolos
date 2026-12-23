import {
  BALKA_VALLEYS,
  DYKYI_ISLAND,
  INHULETS_RIVER_CURVE_POINTS,
  VILLAGES,
  VYSUN_RIVER_CURVE_POINTS,
  WATER_PONDS,
  WORLD_ROADS,
} from './worldData';

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    val += amp * (smoothNoise(x * freq, z * freq) * 2 - 1);
    freq *= 2.1;
    amp *= 0.45;
  }
  return val;
}

function distToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const l2 = dx * dx + dz * dz;
  if (l2 === 0) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

function computePolylineBounds(pts: [number, number][]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [px, pz] = pts[i];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  return { minX, maxX, minZ, maxZ };
}

const INHULETS_BOUNDS = computePolylineBounds(INHULETS_RIVER_CURVE_POINTS);
const VYSUN_BOUNDS = computePolylineBounds(VYSUN_RIVER_CURVE_POINTS);
const BALKA_META = BALKA_VALLEYS.map((b) => ({
  ...b,
  bounds: computePolylineBounds(b.points),
}));

export function getDistanceToInhulets(x: number, z: number): number {
  if (
    x < INHULETS_BOUNDS.minX - 180 ||
    x > INHULETS_BOUNDS.maxX + 180 ||
    z < INHULETS_BOUNDS.minZ - 180 ||
    z > INHULETS_BOUNDS.maxZ + 180
  ) {
    return 9999;
  }
  let minD = 99999;
  for (let i = 0; i < INHULETS_RIVER_CURVE_POINTS.length - 1; i++) {
    const [x1, z1] = INHULETS_RIVER_CURVE_POINTS[i];
    const [x2, z2] = INHULETS_RIVER_CURVE_POINTS[i + 1];
    const d = distToSegment(x, z, x1, z1, x2, z2);
    if (d < minD) minD = d;
  }
  return minD;
}

export function getDistanceToVysun(x: number, z: number): number {
  if (
    x < VYSUN_BOUNDS.minX - 180 ||
    x > VYSUN_BOUNDS.maxX + 180 ||
    z < VYSUN_BOUNDS.minZ - 180 ||
    z > VYSUN_BOUNDS.maxZ + 180
  ) {
    return 9999;
  }
  let minD = 99999;
  for (let i = 0; i < VYSUN_RIVER_CURVE_POINTS.length - 1; i++) {
    const [x1, z1] = VYSUN_RIVER_CURVE_POINTS[i];
    const [x2, z2] = VYSUN_RIVER_CURVE_POINTS[i + 1];
    const d = distToSegment(x, z, x1, z1, x2, z2);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Returns 0..1 intensity inside the nearest green steppe gully (балка) and its carved depression in meters.
 */
export function getBalkaFactor(x: number, z: number): number {
  let best = 0;
  for (let i = 0; i < BALKA_META.length; i++) {
    const b = BALKA_META[i];
    const pad = b.width;
    if (
      x < b.bounds.minX - pad ||
      x > b.bounds.maxX + pad ||
      z < b.bounds.minZ - pad ||
      z > b.bounds.maxZ + pad
    ) {
      continue;
    }
    let minD = 9999;
    const pts = b.points;
    for (let j = 0; j < pts.length - 1; j++) {
      const d = distToSegment(x, z, pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1]);
      if (d < minD) minD = d;
    }
    if (minD < b.width) {
      const t = 1 - minD / b.width;
      const smooth = t * t * (3 - 2 * t);
      if (smooth > best) best = smooth;
    }
  }
  return best;
}

export function getBalkaDepression(x: number, z: number): number {
  let maxDrop = 0;
  for (let i = 0; i < BALKA_META.length; i++) {
    const b = BALKA_META[i];
    const pad = b.width;
    if (
      x < b.bounds.minX - pad ||
      x > b.bounds.maxX + pad ||
      z < b.bounds.minZ - pad ||
      z > b.bounds.maxZ + pad
    ) {
      continue;
    }
    let minD = 9999;
    const pts = b.points;
    for (let j = 0; j < pts.length - 1; j++) {
      const d = distToSegment(x, z, pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1]);
      if (d < minD) minD = d;
    }
    if (minD < b.width) {
      const t = 1 - minD / b.width;
      const drop = b.depth * t * t * (3 - 2 * t);
      if (drop > maxDrop) maxDrop = drop;
    }
  }
  return maxDrop;
}

export function getDykyiIslandFactor(x: number, z: number): number {
  return Math.hypot((x - DYKYI_ISLAND.x) / DYKYI_ISLAND.rx, (z - DYKYI_ISLAND.z) / DYKYI_ISLAND.rz);
}

/**
 * Normalized elliptical distance inside the Northern InGZK Open-Pit Quarry (0 = pit bottom, 1 = outer rim)
 */
export function getInhuletsQuarryNorm(x: number, z: number): number {
  const dx = x - 2160;
  const dz = z + 2660;
  // Rotated slightly -9 degrees like real InGZK main north-south pit
  const cosA = 0.988;
  const sinA = -0.156;
  const lx = dx * cosA - dz * sinA;
  const lz = dx * sinA + dz * cosA;
  return Math.hypot(lx / 345, lz / 465);
}

/**
 * Normalized distance inside the Southern Terraced Spoil Dump / Pit Plateau ("Відвал №2")
 */
export function getInhuletsDumpNorm(x: number, z: number): number {
  const dx = x - 1760;
  const dz = z + 2140;
  return Math.hypot(dx / 235, dz / 215);
}

/**
 * Normalized distance inside the Trapezoid Tailings Lagoon ("Відкал / Технологічний перекат")
 */
export function getInhuletsTailingsNorm(x: number, z: number): number {
  const dx = x - 1160;
  const dz = z + 1480;
  // Taper slightly on the north & west edges to mimic real trapezoid tailings dam
  const taper = 1 - Math.max(0, Math.min(0.18, (-dz / 250) * 0.14));
  const nx = Math.abs(dx) / (305 * taper);
  const nz = Math.abs(dz) / 240;
  const cheb = Math.max(nx, nz);
  const eucl = Math.hypot(nx, nz) * 0.78;
  return cheb * 0.65 + eucl * 0.35;
}

/**
 * Dedicated Water-Body Relief (окремий рельєф для водойм):
 * Carves true depressed riverbeds, terraced floodplain banks, elliptical pond basins,
 * and the raised Острів Дикий lagoon channel along Річка Інгулець.
 */
export function applyWaterBodyRelief(x: number, z: number, baseH: number): number {
  let h = baseH;

  // 1. Річка Інгулець floodplain terrace + deep carved channel (-2.45m bed, water surface at -0.08m)
  // Smoothly lift low valleys up to at least +1.25m near the river so water NEVER floats above terrain!
  const rDist = getDistanceToInhulets(x, z);
  if (rDist < 165) {
    const valleyT = 1 - Math.max(0, Math.min(1, (rDist - 46) / 119));
    const smoothV = valleyT * valleyT * (3 - 2 * valleyT);
    const boundedH = Math.max(1.25, Math.min(h, 4.4));
    h = h * (1 - smoothV) + boundedH * smoothV;

    if (rDist < 48) {
      if (rDist <= 26) {
        h = -2.45;
      } else {
        const bankT = (rDist - 26) / 22;
        const smoothB = bankT * bankT * (3 - 2 * bankT);
        const rimH = Math.max(1.15, h);
        h = -2.45 * (1 - smoothB) + rimH * smoothB;
      }
    }
  }

  // 1b. Річка Висунь (western boundary river) — identical sculpted grounded channel (-2.45m bed, water at -0.08m)
  const vDist = getDistanceToVysun(x, z);
  if (vDist < 165) {
    const valleyT = 1 - Math.max(0, Math.min(1, (vDist - 42) / 123));
    const smoothV = valleyT * valleyT * (3 - 2 * valleyT);
    const boundedH = Math.max(1.25, Math.min(h, 4.4));
    h = h * (1 - smoothV) + boundedH * smoothV;

    if (vDist < 46) {
      if (vDist <= 24) {
        h = -2.45;
      } else {
        const bankT = (vDist - 24) / 22;
        const smoothB = bankT * bankT * (3 - 2 * bankT);
        const rimH = Math.max(1.15, h);
        h = -2.45 * (1 - smoothB) + rimH * smoothB;
      }
    }
  }

  // 2. Острів Дикий (біля Сидорівки на річці Інгулець): wide river lagoon + raised green island
  const dLagoon = Math.hypot(x - DYKYI_ISLAND.x, z - DYKYI_ISLAND.z);
  const lagOuter = DYKYI_ISLAND.lagoonR + 70;
  if (dLagoon < lagOuter) {
    // Ensure outer terrain around the lagoon is solidly above water level
    if (dLagoon >= DYKYI_ISLAND.lagoonR - 6) {
      const outerT = 1 - Math.max(0, Math.min(1, (dLagoon - (DYKYI_ISLAND.lagoonR + 18)) / 52));
      const smoothO = outerT * outerT * (3 - 2 * outerT);
      h = h * (1 - smoothO) + Math.max(1.15, h) * smoothO;
    }

    if (dLagoon <= DYKYI_ISLAND.lagoonR - 6) {
      h = Math.min(h, -2.15);
    } else if (dLagoon < DYKYI_ISLAND.lagoonR + 28) {
      const t = (dLagoon - (DYKYI_ISLAND.lagoonR - 6)) / 34;
      const st = t * t * (3 - 2 * t);
      const bankH = Math.max(1.15, h);
      h = Math.min(h, -2.15 * (1 - st) + bankH * st);
    }

    const iNorm = getDykyiIslandFactor(x, z);
    if (iNorm < 1.2) {
      if (iNorm <= 0.84) {
        const dome = 1 - iNorm / 0.84;
        const islandH = 0.98 + dome * dome * 1.25;
        h = Math.max(h, islandH);
      } else {
        const shoreT = (iNorm - 0.84) / 0.36;
        const smoothS = shoreT * shoreT * (3 - 2 * shoreT);
        h = 0.98 * (1 - smoothS) + -2.15 * smoothS;
      }
    }
  }

  // 3. Elliptical pond basins (ensure earthen shoreline >= +0.95m so ponds never float)
  for (let i = 0; i < WATER_PONDS.length; i++) {
    const p = WATER_PONDS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    if (Math.abs(dx) > p.rx * 1.85 || Math.abs(dz) > p.rz * 1.85) continue;
    const normD = Math.hypot(dx / p.rx, dz / p.rz);
    if (normD < 1.75) {
      if (normD >= 1.12) {
        const outerT = 1 - (normD - 1.12) / 0.63;
        const smoothO = outerT * outerT * (3 - 2 * outerT);
        h = h * (1 - smoothO) + Math.max(0.95, h) * smoothO;
      } else if (normD <= 0.84) {
        h = Math.min(h, p.depth);
      } else {
        const t = (normD - 0.84) / 0.28;
        const st = t * t * (3 - 2 * t);
        const rimH = Math.max(0.95, h);
        h = p.depth * (1 - st) + rimH * st;
      }
    }
  }

  return h;
}

export function getRawTerrainHeight(x: number, z: number): number {
  let h = fbm(x * 0.0018, z * 0.0018) * 11.5 + fbm(x * 0.0055, z * 0.0055) * 2.8;
  h += 1.8;

  // Dendritic green steppe gullies/ravines (балки) cutting gently from the watershed toward both rivers
  const balkaDrop = getBalkaDepression(x, z);
  if (balkaDrop > 0) {
    h -= balkaDrop;
  }

  // Flatten player's yard & immediate Veselyi Stav homestead around (0, 0)
  const distHome = Math.hypot(x, z);
  if (distHome < 95) {
    const t = Math.max(0, Math.min(1, (distHome - 45) / 50));
    const smoothT = t * t * (3 - 2 * t);
    h = 0.25 * (1 - smoothT) + h * smoothT;
  }

  // Веселий Став: два пологих бугри по обидва боки центральної балки
  if (z > 28 && z < 380) {
    const zBlend = Math.min(1, (z - 28) / 40) * Math.min(1, (380 - z) / 50);
    const dCenter = Math.abs(x);
    if (dCenter < 35) {
      h -= 1.2 * Math.cos((dCenter / 35) * (Math.PI / 2)) * zBlend;
    }
    const dWest = Math.abs(x + 88);
    if (dWest < 64) {
      h += 4.6 * Math.cos((dWest / 64) * (Math.PI / 2)) * zBlend;
    }
    const dEast = Math.abs(x - 88);
    if (dEast < 64) {
      h += 4.9 * Math.cos((dEast / 64) * (Math.PI / 2)) * zBlend;
    }
  }

  // Сидорівка entrance hill (kept west of Острів Дикий channel)
  const dSydHill = Math.hypot(x - 940, z - 310);
  if (dSydHill < 110) {
    h += 5.4 * Math.cos((dSydHill / 110) * (Math.PI / 2));
  }

  // Level village centers & farm pads scaled by real village area (ha)
  for (const v of VILLAGES) {
    if (v.isQuarry || v.id === 'veselyi_stav' || v.isLandmark) continue;
    const areaScale = v.areaHa ? Math.max(0.62, Math.min(1.85, Math.sqrt(v.areaHa / 95))) : 1.0;
    const radius = v.id === 'inhulets_city' ? 520 : v.id === 'kolos_enterprise' ? 210 : Math.round(175 * areaScale);
    const inner = v.id === 'inhulets_city' ? 375 : v.id === 'kolos_enterprise' ? 130 : Math.round(105 * areaScale);
    const d = Math.hypot(x - v.x, z - v.z);
    if (d < radius) {
      const t = Math.max(0, Math.min(1, (d - inner) / (radius - inner)));
      const smoothT = t * t * (3 - 2 * t);
      const targetH = v.id === 'inhulets_city' ? 2.4 : v.id === 'kolos_enterprise' ? 1.4 : 1.15;
      h = targetH * (1 - smoothT) + h * smoothT;
    }
  }

  // Farm pad (-45, -175)
  const dFarm = Math.hypot(x + 45, z + 175);
  if (dFarm < 85) {
    const t = Math.max(0, Math.min(1, (dFarm - 42) / 43));
    h = 0.55 * (1 - t) + h * t;
  }

  // Dedicated sculpted water-body relief (ponds, river, Острів Дикий)
  h = applyWaterBodyRelief(x, z, h);

  // 1:1 Шламосховище / Відкал ("Технологічний річковий перекат"):
  // Raised dike embankment (+6.5m) surrounding pale turquoise mineral lagoon (-0.8m)
  const tailNorm = getInhuletsTailingsNorm(x, z);
  if (tailNorm < 1.18) {
    if (tailNorm < 0.78) {
      const innerBlend = Math.min(1, (0.78 - tailNorm) / 0.14);
      h = h * (1 - innerBlend) + -0.75 * innerBlend;
    } else if (tailNorm < 1.02) {
      const crest = Math.sin(((tailNorm - 0.78) / 0.24) * Math.PI);
      h = h * (1 - crest * 0.75) + 6.8 * crest;
    } else {
      const outer = 1 - (tailNorm - 1.02) / 0.16;
      h += outer * 2.2;
    }
  }

  // 1:1 Південний терасований відвал ІнГЗК ("Відвал №2") between main pit and tailings
  const dumpNorm = getInhuletsDumpNorm(x, z);
  if (dumpNorm < 1.08) {
    const dElev = Math.max(0, 1 - dumpNorm / 1.08);
    const benches = Math.floor(dElev * 5) / 5 * 0.28 + dElev * 0.72;
    // Slight central crater depression just like real satellite map!
    const centerDip = dumpNorm < 0.26 ? (0.26 - dumpNorm) * 18 : 0;
    h = h * (1 - Math.min(1, dElev * 1.4)) + (3.0 + benches * 24 - centerDip);
  }

  // 1:1 Північний залізорудний Кар'єр ІнГЗК — величезна терасована яма глибиною -42 м
  const qNorm = getInhuletsQuarryNorm(x, z);
  if (qNorm < 1.12) {
    // Flatten base rim around pit lip smoothly
    const rimWeight = Math.max(0, Math.min(1, (1.12 - qNorm) / 0.15));
    h = h * (1 - rimWeight) + 4.2 * rimWeight;
    if (qNorm < 0.98) {
      const depthFrac = Math.min(1, (0.98 - qNorm) / 0.74);
      const benches = Math.floor(depthFrac * 8) / 8 * 0.25 + depthFrac * 0.75;
      h = 4.2 - benches * 46.2; // down to -42m at bottom
    }
  }

  return h;
}

/**
 * Returns road-leveled terrain elevation (Y in meters) so every road ribbon lies flush on top of the terrain mesh.
 */
export function getTerrainHeight(x: number, z: number): number {
  let h = getRawTerrainHeight(x, z);

  // Preserve open river channel under the Andriivka bridge span instead of filling the riverbed with road terrain
  const onAndriivkaBridge = Math.abs(x - 2165) < 34 && Math.abs(z + 425) < 16;

  // Smoothly grade terrain cross-section along road corridors so hills never cut through roads
  let bestBlend = 0;
  let roadTargetH = h;

  if (!onAndriivkaBridge) {
    for (let i = 0; i < WORLD_ROADS.length; i++) {
      const r = WORLD_ROADS[i];
      const shoulder = r.width * 0.55 + 7.5;
      const minX = (r.x1 < r.x2 ? r.x1 : r.x2) - shoulder;
      if (x < minX) continue;
      const maxX = (r.x1 > r.x2 ? r.x1 : r.x2) + shoulder;
      if (x > maxX) continue;
      const minZ = (r.z1 < r.z2 ? r.z1 : r.z2) - shoulder;
      if (z < minZ) continue;
      const maxZ = (r.z1 > r.z2 ? r.z1 : r.z2) + shoulder;
      if (z > maxZ) continue;

      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const l2 = dx * dx + dz * dz;
      if (l2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((x - r.x1) * dx + (z - r.z1) * dz) / l2));
      const projX = r.x1 + t * dx;
      const projZ = r.z1 + t * dz;
      const d = Math.hypot(x - projX, z - projZ);
      if (d < shoulder) {
        const flatHalf = r.width * 0.55;
        const w =
          d <= flatHalf
            ? 1
            : 1 - (d - flatHalf) / (shoulder - flatHalf);
        const smoothW = w * w * (3 - 2 * w);
        if (smoothW > bestBlend) {
          bestBlend = smoothW;
          roadTargetH = getRawTerrainHeight(projX, projZ);
        }
      }
    }
  }

  if (bestBlend > 0) {
    h = h * (1 - bestBlend) + roadTargetH * bestBlend;
  }

  // Re-enforce water body relief so road corridors never bury rivers or ponds
  h = applyWaterBodyRelief(x, z, h);

  return h;
}
