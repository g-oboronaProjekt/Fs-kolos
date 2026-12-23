import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  whitewash: THREE.CanvasTexture;
  slateRoof: THREE.CanvasTexture;
  yardDirtLeaves: THREE.CanvasTexture;
  firewood: THREE.CanvasTexture;
  soilBlack: THREE.CanvasTexture;
  soilPlowed: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  roadHighway: THREE.CanvasTexture;
  roadWorn: THREE.CanvasTexture;
  roadBattered: THREE.CanvasTexture;
  roadGravel: THREE.CanvasTexture;
  dirtRoad: THREE.CanvasTexture;
  quarryRock: THREE.CanvasTexture;
  meadowGrass: THREE.CanvasTexture;
  springGrass: THREE.CanvasTexture;
  autumnGrass: THREE.CanvasTexture;
  winterSnow: THREE.CanvasTexture;
  brickSilo: THREE.CanvasTexture;
  woodFence: THREE.CanvasTexture;
  wireFence: THREE.CanvasTexture;
  waterRipple: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  slateBump: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): TextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Whitewashed plaster wall (weathered village clay/lime plaster)
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#ddd7ce';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 8;
    wctx.fillStyle = Math.random() > 0.35 ? 'rgba(180,170,158,0.18)' : 'rgba(125,112,96,0.16)';
    wctx.beginPath();
    wctx.arc(x, y, r, 0, Math.PI * 2);
    wctx.fill();
  }
  // Damp lower edge patina like the real photo
  const grad = wctx.createLinearGradient(0, 190, 0, 256);
  grad.addColorStop(0, 'rgba(90,85,72,0)');
  grad.addColorStop(1, 'rgba(72,68,56,0.45)');
  wctx.fillStyle = grad;
  wctx.fillRect(0, 190, 256, 66);
  const whitewash = finalizeTexture(wc, 2, 1, aniso);

  // 2. Corrugated slate roof (шифер)
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#6c7073';
  sctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const g = sctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#4f5458');
    g.addColorStop(0.5, '#868b8f');
    g.addColorStop(1, '#4f5458');
    sctx.fillStyle = g;
    sctx.fillRect(x, 0, 16, 256);
  }
  for (let i = 0; i < 400; i++) {
    sctx.fillStyle = 'rgba(75,85,55,0.22)'; // moss speckles
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const slateRoof = finalizeTexture(sc, 3, 2, aniso);

  // 3. Yard dirt with autumn fallen leaves (like IMG_20261025_104224)
  const [yc, yctx] = makeCanvas(512, 512);
  yctx.fillStyle = '#3d3126';
  yctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) {
    yctx.fillStyle = Math.random() > 0.5 ? 'rgba(42,32,24,0.4)' : 'rgba(78,62,48,0.35)';
    yctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
  }
  const leafColors = ['#c99e3b', '#9e6b2b', '#b88635', '#735728', '#d4b457'];
  for (let i = 0; i < 420; i++) {
    yctx.save();
    yctx.translate(Math.random() * 512, Math.random() * 512);
    yctx.rotate(Math.random() * Math.PI * 2);
    yctx.fillStyle = leafColors[i % leafColors.length];
    yctx.beginPath();
    yctx.ellipse(0, 0, 4 + Math.random() * 4, 2 + Math.random() * 2, 0, 0, Math.PI * 2);
    yctx.fill();
    yctx.restore();
  }
  const yardDirtLeaves = finalizeTexture(yc, 6, 6, aniso);

  // 4. Stacked firewood logs (like IMG_20261025_104057)
  const [fc, fctx] = makeCanvas(256, 256);
  fctx.fillStyle = '#241a12';
  fctx.fillRect(0, 0, 256, 256);
  for (let y = 12; y < 256; y += 22) {
    for (let x = 12; x < 256; x += 24) {
      const ox = x + (Math.random() - 0.5) * 6;
      const oy = y + (Math.random() - 0.5) * 4;
      const r = 8 + Math.random() * 4;
      fctx.fillStyle = '#5c412b';
      fctx.beginPath();
      fctx.arc(ox, oy, r, 0, Math.PI * 2);
      fctx.fill();
      fctx.fillStyle = '#b98f5c';
      fctx.beginPath();
      fctx.arc(ox, oy, r * 0.78, 0, Math.PI * 2);
      fctx.fill();
      fctx.strokeStyle = '#8b653d';
      fctx.lineWidth = 1;
      fctx.beginPath();
      fctx.arc(ox, oy, r * 0.4, 0, Math.PI * 2);
      fctx.stroke();
    }
  }
  const firewood = finalizeTexture(fc, 3, 2, aniso);

  // 5. Black chernozem soil
  const [bc, bctx] = makeCanvas(256, 256);
  bctx.fillStyle = '#2b241d';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    bctx.fillStyle = Math.random() > 0.5 ? 'rgba(20,16,12,0.5)' : 'rgba(65,55,44,0.35)';
    bctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const soilBlack = finalizeTexture(bc, 8, 8, aniso);

  // 6. Plowed furrows
  const [pc, pctx] = makeCanvas(256, 256);
  pctx.fillStyle = '#241b14';
  pctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const fg = pctx.createLinearGradient(0, y, 0, y + 16);
    fg.addColorStop(0, '#18110c');
    fg.addColorStop(0.5, '#3b2d21');
    fg.addColorStop(1, '#18110c');
    pctx.fillStyle = fg;
    pctx.fillRect(0, y, 256, 16);
  }
  const soilPlowed = finalizeTexture(pc, 10, 10, aniso);

  // 7. Standard marked asphalt road (звичайна дорога з розміткою)
  const [ac, actx] = makeCanvas(256, 256);
  actx.fillStyle = '#383b40';
  actx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    actx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    actx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  actx.fillStyle = '#d4d4d8';
  actx.fillRect(124, 16, 8, 96);
  actx.fillRect(124, 144, 8, 96);
  const asphalt = finalizeTexture(ac, 1, 24, aniso);

  // 7b. Wide smooth highway (траса з бічними лініями та осьовою розміткою)
  const [hc, hctx] = makeCanvas(256, 256);
  hctx.fillStyle = '#2c2f34';
  hctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    hctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    hctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  hctx.fillStyle = '#f4f4f5';
  hctx.fillRect(12, 0, 6, 256);
  hctx.fillRect(238, 0, 6, 256);
  hctx.fillRect(124, 12, 8, 102);
  hctx.fillRect(124, 140, 8, 102);
  const roadHighway = finalizeTexture(hc, 1, 28, aniso);

  // 7c. Slightly worn asphalt without markings (дорога без розмітки трохи побита)
  const [wrc, wrctx] = makeCanvas(256, 256);
  wrctx.fillStyle = '#44464a';
  wrctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    wrctx.fillStyle = Math.random() > 0.5 ? 'rgba(215,215,215,0.06)' : 'rgba(18,18,20,0.14)';
    wrctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  for (let i = 0; i < 24; i++) {
    wrctx.fillStyle = i % 2 === 0 ? 'rgba(32,33,36,0.65)' : 'rgba(90,88,84,0.45)';
    wrctx.beginPath();
    wrctx.ellipse(24 + Math.random() * 208, Math.random() * 256, 7 + Math.random() * 14, 4 + Math.random() * 8, Math.random(), 0, Math.PI * 2);
    wrctx.fill();
  }
  const roadWorn = finalizeTexture(wrc, 1, 22, aniso);

  // 7d. Heavily battered / potholed asphalt without markings (дуже побита без розмітки)
  const [brc, brctx] = makeCanvas(256, 256);
  brctx.fillStyle = '#4b4946';
  brctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    brctx.fillStyle = Math.random() > 0.45 ? 'rgba(125,112,96,0.22)' : 'rgba(28,25,22,0.24)';
    brctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 3);
  }
  for (let i = 0; i < 42; i++) {
    const px = 20 + Math.random() * 216;
    const py = Math.random() * 256;
    const rx = 8 + Math.random() * 18;
    const ry = 6 + Math.random() * 12;
    brctx.fillStyle = i % 3 === 0 ? '#5c4b39' : '#2b2824';
    brctx.beginPath();
    brctx.ellipse(px, py, rx, ry, Math.random() * 3, 0, Math.PI * 2);
    brctx.fill();
    brctx.strokeStyle = 'rgba(180,170,155,0.25)';
    brctx.lineWidth = 1.5;
    brctx.stroke();
  }
  const roadBattered = finalizeTexture(brc, 1, 22, aniso);

  // 7e. Crushed stone / gravel road (щебьонка)
  const [grc, grctx] = makeCanvas(256, 256);
  grctx.fillStyle = '#7c7b77';
  grctx.fillRect(0, 0, 256, 256);
  grctx.fillStyle = 'rgba(78,76,72,0.36)';
  grctx.fillRect(42, 0, 48, 256);
  grctx.fillRect(166, 0, 48, 256);
  for (let i = 0; i < 3600; i++) {
    const tone = i % 3 === 0 ? '#a1a1aa' : i % 3 === 1 ? '#52525b' : '#d4d4d8';
    grctx.fillStyle = tone;
    grctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  const roadGravel = finalizeTexture(grc, 1, 24, aniso);

  // 8. Country dirt road (грунтовка)
  const [dc, dctx] = makeCanvas(256, 256);
  dctx.fillStyle = '#6c5a46';
  dctx.fillRect(0, 0, 256, 256);
  // Tire ruts
  dctx.fillStyle = 'rgba(46,37,28,0.45)';
  dctx.fillRect(46, 0, 44, 256);
  dctx.fillRect(166, 0, 44, 256);
  for (let i = 0; i < 1200; i++) {
    dctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,115,92,0.35)' : 'rgba(45,35,24,0.35)';
    dctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const dirtRoad = finalizeTexture(dc, 1, 20, aniso);

  // 9. Quarry terraced iron-ore rock
  const [qc, qctx] = makeCanvas(256, 256);
  qctx.fillStyle = '#6b5c54';
  qctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    qctx.fillStyle = y % 48 === 0 ? 'rgba(122,74,58,0.35)' : 'rgba(68,64,60,0.4)';
    qctx.fillRect(0, y, 256, 12);
  }
  for (let i = 0; i < 1000; i++) {
    qctx.fillStyle = Math.random() > 0.5 ? 'rgba(155,105,82,0.22)' : 'rgba(35,32,30,0.25)';
    qctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 3);
  }
  const quarryRock = finalizeTexture(qc, 12, 12, aniso);

  // 10. Meadow grass (Summer)
  const [mc, mctx] = makeCanvas(256, 256);
  mctx.fillStyle = '#4c6936';
  mctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    mctx.fillStyle = Math.random() > 0.4 ? 'rgba(92,122,58,0.4)' : 'rgba(54,78,34,0.45)';
    mctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
  }
  const meadowGrass = finalizeTexture(mc, 60, 60, aniso);

  // 10b. Spring fresh meadow with wildflowers
  const [spc, spctx] = makeCanvas(256, 256);
  spctx.fillStyle = '#5a8239';
  spctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    spctx.fillStyle = Math.random() > 0.45 ? 'rgba(116,162,72,0.42)' : 'rgba(66,102,40,0.42)';
    spctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
  }
  for (let i = 0; i < 45; i++) {
    spctx.fillStyle = i % 3 === 0 ? 'rgba(253,224,71,0.75)' : 'rgba(255,255,255,0.7)';
    spctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const springGrass = finalizeTexture(spc, 60, 60, aniso);

  // 10c. Autumn steppe golden-ochre grass & fallen leaves
  const [auc, auctx] = makeCanvas(256, 256);
  auctx.fillStyle = '#7c6f3b';
  auctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1900; i++) {
    auctx.fillStyle = Math.random() > 0.5 ? 'rgba(154,128,58,0.42)' : 'rgba(92,82,42,0.42)';
    auctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
  }
  for (let i = 0; i < 180; i++) {
    auctx.fillStyle = i % 2 === 0 ? 'rgba(194,109,36,0.55)' : 'rgba(217,155,46,0.5)';
    auctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const autumnGrass = finalizeTexture(auc, 60, 60, aniso);

  // 10d. Winter snowfield texture
  const [snc, snctx] = makeCanvas(256, 256);
  snctx.fillStyle = '#dce6f2';
  snctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    snctx.fillStyle = Math.random() > 0.45 ? 'rgba(255,255,255,0.55)' : 'rgba(182,198,218,0.35)';
    snctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 6, 3);
  }
  const winterSnow = finalizeTexture(snc, 60, 60, aniso);

  // 11. Silo / Industrial metal sheets
  const [ic, ictx] = makeCanvas(256, 256);
  ictx.fillStyle = '#9ca3af';
  ictx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ictx.fillStyle = 'rgba(55,65,81,0.25)';
    ictx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 12) {
    ictx.fillStyle = 'rgba(255,255,255,0.08)';
    ictx.fillRect(x, 0, 4, 256);
  }
  const brickSilo = finalizeTexture(ic, 4, 3, aniso);

  // 12. Wooden fence planks
  const [vc, vctx] = makeCanvas(256, 256);
  vctx.fillStyle = '#6f5338';
  vctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    vctx.fillStyle = '#4a3520';
    vctx.fillRect(x, 0, 2, 256);
  }
  const woodFence = finalizeTexture(vc, 4, 1, aniso);

  // 12b. Welded steel wire-grid fence & gates (зварна сітка як на фото)
  const [wfc, wfctx] = makeCanvas(256, 256);
  wfctx.clearRect(0, 0, 256, 256);
  wfctx.strokeStyle = '#252629';
  wfctx.lineWidth = 4;
  for (let x = 0; x <= 256; x += 32) {
    wfctx.beginPath();
    wfctx.moveTo(x, 0);
    wfctx.lineTo(x, 256);
    wfctx.stroke();
  }
  wfctx.lineWidth = 3.5;
  for (let y = 0; y <= 256; y += 26) {
    wfctx.beginPath();
    wfctx.moveTo(0, y);
    wfctx.lineTo(256, y);
    wfctx.stroke();
  }
  // Subtle rust patina highlights on intersections
  wfctx.fillStyle = 'rgba(122,74,46,0.42)';
  for (let x = 0; x <= 256; x += 64) {
    for (let y = 0; y <= 256; y += 52) {
      wfctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }
  const wireFence = finalizeTexture(wfc, 6, 2, aniso);

  // 13. Water ripples (rich deep blue-teal with light wave highlights)
  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#205363';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    rctx.fillStyle = i % 2 === 0 ? 'rgba(130,210,225,0.14)' : 'rgba(14,45,58,0.18)';
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 16 + Math.random() * 20, 2);
  }
  const waterRipple = finalizeTexture(rc, 18, 18, aniso);

  // 14. Linear grayscale bump maps (NoColorSpace for physically crisp relief!)
  const [gbc, gbctx] = makeCanvas(256, 256);
  gbctx.fillStyle = '#808080';
  gbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = Math.random() > 0.5 ? 165 : 95;
    gbctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
    gbctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 4, 3 + Math.random() * 4);
  }
  const groundBump = finalizeTexture(gbc, 60, 60, aniso, false);

  const [rbc, rbctx] = makeCanvas(256, 256);
  rbctx.fillStyle = '#808080';
  rbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    const v = Math.random() > 0.5 ? 195 : 65;
    rbctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    rbctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const roadBump = finalizeTexture(rbc, 1, 24, aniso, false);

  const [sbc, sbctx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x += 16) {
    const sg = sbctx.createLinearGradient(x, 0, x + 16, 0);
    sg.addColorStop(0, '#383838');
    sg.addColorStop(0.5, '#e0e0e0');
    sg.addColorStop(1, '#383838');
    sbctx.fillStyle = sg;
    sbctx.fillRect(x, 0, 16, 256);
  }
  const slateBump = finalizeTexture(sbc, 3, 2, aniso, false);

  const [pbc, pbctx] = makeCanvas(256, 256);
  pbctx.fillStyle = '#808080';
  pbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const v = Math.random() > 0.5 ? 155 : 105;
    pbctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
    pbctx.beginPath();
    pbctx.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 0, Math.PI * 2);
    pbctx.fill();
  }
  const plasterBump = finalizeTexture(pbc, 2, 1, aniso, false);

  const [wbc, wbctx] = makeCanvas(256, 256);
  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 550; i++) {
    const v = i % 2 === 0 ? 190 : 75;
    wbctx.fillStyle = `rgba(${v},${v},${v},0.36)`;
    wbctx.beginPath();
    wbctx.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 14, 2 + Math.random() * 2, 0, 0, Math.PI * 2);
    wbctx.fill();
  }
  const waterBump = finalizeTexture(wbc, 20, 20, aniso, false);

  return {
    whitewash,
    slateRoof,
    yardDirtLeaves,
    firewood,
    soilBlack,
    soilPlowed,
    asphalt,
    roadHighway,
    roadWorn,
    roadBattered,
    roadGravel,
    dirtRoad,
    quarryRock,
    meadowGrass,
    springGrass,
    autumnGrass,
    winterSnow,
    brickSilo,
    woodFence,
    wireFence,
    waterRipple,
    groundBump,
    roadBump,
    slateBump,
    plasterBump,
    waterBump,
    dispose: () => {
      whitewash.dispose();
      slateRoof.dispose();
      yardDirtLeaves.dispose();
      firewood.dispose();
      soilBlack.dispose();
      soilPlowed.dispose();
      asphalt.dispose();
      roadHighway.dispose();
      roadWorn.dispose();
      roadBattered.dispose();
      roadGravel.dispose();
      dirtRoad.dispose();
      quarryRock.dispose();
      meadowGrass.dispose();
      springGrass.dispose();
      autumnGrass.dispose();
      winterSnow.dispose();
      brickSilo.dispose();
      woodFence.dispose();
      wireFence.dispose();
      waterRipple.dispose();
      groundBump.dispose();
      roadBump.dispose();
      slateBump.dispose();
      plasterBump.dispose();
      waterBump.dispose();
    },
  };
}
