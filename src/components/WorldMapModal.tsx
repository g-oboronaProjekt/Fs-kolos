import React, { useEffect, useRef, useState } from 'react';
import { Compass, Globe2, MapPin, Navigation, Satellite, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  getBalkaFactor,
  getDistanceToInhulets,
  getDistanceToVysun,
  getDykyiIslandFactor,
  getInhuletsDumpNorm,
  getInhuletsQuarryNorm,
  getInhuletsTailingsNorm,
  getTerrainHeight,
} from '../game/terrain';
import { FieldData } from '../game/types';
import {
  BALKA_VALLEYS,
  DYKYI_ISLAND,
  INHULETS_RIVER_CURVE_POINTS,
  OBLAST_BORDER_POINTS,
  SATELLITE_MOSAIC_PATCHES,
  VILLAGES,
  VYSUN_RIVER_CURVE_POINTS,
  WATER_PONDS,
  WINDBREAK_BELTS,
  WORLD_ROADS,
  WORLD_TO_KM,
} from '../game/worldData';

interface WorldMapModalProps {
  initialMode?: 'satellite' | 'satellite_gps' | 'scheme';
  playerX: number;
  playerZ: number;
  fields: FieldData[];
  gpsTarget: { x: number; z: number; name: string } | null;
  onSetGpsTarget: (t: { x: number; z: number; name: string } | null) => void;
  onTeleportToVillage?: (x: number, z: number, name: string) => void;
  onClose: () => void;
}

const MIN_X = -2350;
const MAX_X = 2600;
const MIN_Z = -4250;
const MAX_Z = 1350;

// Authentic steppe harvest patchwork blending FS26 wheat/amber tones with real Google Maps olive/chernozem hues
const MOSAIC_COLORS = ['#b58f44', '#9c824a', '#55693a', '#4a3d31', '#7d6e4a', '#475a31', '#c7a24f', '#6b5c41'];

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  initialMode = 'satellite_gps',
  playerX,
  playerZ,
  fields,
  gpsTarget,
  onSetGpsTarget,
  onTeleportToVillage,
  onClose,
}) => {
  const [mapMode, setMapMode] = useState<'satellite' | 'satellite_gps' | 'scheme'>(initialMode);
  const [showLabels, setShowLabels] = useState(initialMode !== 'satellite');
  const [zoom, setZoom] = useState(1);
  const satCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const toPct = (wx: number, wz: number) => ({
    x: ((wx - MIN_X) / (MAX_X - MIN_X)) * 100,
    y: ((wz - MIN_Z) / (MAX_Z - MIN_Z)) * 100,
  });

  // Render 1:1 Satellite Orthophoto matching real Kryvyi Rih / Karpivka / Veselyi Stav / Inhulets screenshots
  useEffect(() => {
    if (mapMode === 'scheme') return;
    const canvas = satCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const img = ctx.createImageData(W, H);
    const data = img.data;

    const spanX = MAX_X - MIN_X;
    const spanZ = MAX_Z - MIN_Z;

    // 1. Pixel-level satellite terrain + hillshade + water + quarry ІнГЗК + відвали
    for (let py = 0; py < H; py++) {
      const wz = MIN_Z + (py / H) * spanZ;
      for (let px = 0; px < W; px++) {
        const wx = MIN_X + (px / W) * spanX;
        const h = getTerrainHeight(wx, wz);

        const hx = getTerrainHeight(wx + 12, wz) - h;
        const hz = getTerrainHeight(wx, wz + 12) - h;
        const shade = Math.max(0.62, Math.min(1.26, 1.0 - (hx * 0.042 + hz * 0.042)));

        const n1 = Math.sin(wx * 0.023 + wz * 0.017) * Math.cos(wx * 0.011 - wz * 0.029);
        const n2 = Math.sin(wx * 0.09 + wz * 0.07) * 0.5;

        let r = 64 + n1 * 11 + n2 * 5;
        let g = 84 + n1 * 13 + n2 * 6;
        let b = 47 + n1 * 7 + n2 * 4;

        const qNorm = getInhuletsQuarryNorm(wx, wz);
        const dumpNorm = getInhuletsDumpNorm(wx, wz);
        const tailNorm = getInhuletsTailingsNorm(wx, wz);

        const iNorm = getDykyiIslandFactor(wx, wz);
        const rDist = getDistanceToInhulets(wx, wz);
        const vDist = getDistanceToVysun(wx, wz);
        const inDykyiLagoon = Math.hypot(wx - DYKYI_ISLAND.x, wz - DYKYI_ISLAND.z) < DYKYI_ISLAND.lagoonR;

        if (qNorm < 1.04) {
          if (qNorm < 0.25) {
            // Deep emerald-blue pit bottom lake
            r = 22;
            g = 94;
            b = 110;
          } else {
            const ring = Math.floor((1 - qNorm) * 14) % 2;
            r = ring === 0 ? 156 : 108;
            g = ring === 0 ? 102 : 94;
            b = ring === 0 ? 78 : 88;
          }
        } else if (dumpNorm < 1.06) {
          const ring = Math.floor((1 - dumpNorm) * 9) % 2;
          r = ring === 0 ? 158 : 124;
          g = ring === 0 ? 148 : 118;
          b = ring === 0 ? 132 : 108;
        } else if (tailNorm < 1.08) {
          if (tailNorm < 0.62) {
            // Pale turquoise mineral lagoon inside tailings ("Відкал")
            r = 78;
            g = 168;
            b = 180;
          } else if (tailNorm < 0.78) {
            // Pale mineral beaches
            r = 166;
            g = 184;
            b = 178;
          } else {
            // Raised grey slag dike embankment
            r = 112;
            g = 110;
            b = 104;
          }
        } else if (iNorm < 1.05) {
          if (iNorm < 0.84) {
            // Острів Дикий lush green island core inside Річка Інгулець
            r = 56;
            g = 98;
            b = 44;
          } else {
            // Sandy river island shore
            r = 152;
            g = 142;
            b = 106;
          }
        } else if (h < -0.25 || rDist < 30 || vDist < 28 || inDykyiLagoon) {
          // Rivers & ponds (water-body relief — muted natural blue-slate matching FS26 & real satellite)
          r = 46;
          g = 96 + Math.max(0, h + 4) * 4;
          b = 118 + Math.max(0, h + 4) * 5;
        } else {
          const balkaF = getBalkaFactor(wx, wz);
          if (balkaF > 0.08) {
            // Subtle lush olive-green valley floor inside steppe gullies (балки)
            r = r * (1 - balkaF * 0.34) + 52 * (balkaF * 0.34);
            g = g * (1 - balkaF * 0.24) + 78 * (balkaF * 0.24);
            b = b * (1 - balkaF * 0.32) + 40 * (balkaF * 0.32);
          } else if (h > 8.5) {
            r += 16;
            g += 12;
            b += 6;
          }
        }

        const idx = (py * W + px) * 4;
        data[idx] = Math.max(0, Math.min(255, Math.round(r * shade)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * shade)));
        data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * shade)));
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    const toPx = (wx: number, wz: number) => ({
      x: ((wx - MIN_X) / spanX) * W,
      y: ((wz - MIN_Z) / spanZ) * H,
    });

    // 2. Satellite rectangular agricultural patchwork (1:1 matching Google Maps fields)
    for (const p of SATELLITE_MOSAIC_PATCHES) {
      const topL = toPx(p.x - p.w / 2, p.z - p.d / 2);
      const pw = (p.w / spanX) * W;
      const ph = (p.d / spanZ) * H;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = MOSAIC_COLORS[p.tone % MOSAIC_COLORS.length];
      ctx.fillRect(topL.x, topL.y, pw, ph);
      ctx.strokeStyle = 'rgba(20, 32, 16, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(topL.x, topL.y, pw, ph);
      ctx.restore();
    }

    // 3. Player's interactive fields with furrow striping
    for (const f of fields) {
      const topL = toPx(f.x - f.width / 2, f.z - f.depth / 2);
      const fw = (f.width / spanX) * W;
      const fh = (f.depth / spanZ) * H;
      ctx.save();
      ctx.fillStyle =
        f.state === 'ripe'
          ? '#c4962c'
          : f.state === 'growing'
          ? '#4b7a32'
          : f.state === 'seeded'
          ? '#4e3b2b'
          : f.state === 'plowed'
          ? '#3b2b1e'
          : '#574634';
      ctx.fillRect(topL.x, topL.y, fw, fh);

      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      for (let sy = topL.y + 2; sy < topL.y + fh; sy += 3.5) {
        ctx.beginPath();
        ctx.moveTo(topL.x, sy);
        ctx.lineTo(topL.x + fw, sy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.strokeRect(topL.x, topL.y, fw, fh);
      ctx.restore();
    }

    // 4. Urban Street Grid in Випханка / Інгулець (Кривий Ріг)
    const urbTop = toPx(940, -3220);
    const urbW = (520 / spanX) * W;
    const urbH = (480 / spanZ) * H;
    ctx.save();
    ctx.fillStyle = 'rgba(138, 134, 128, 0.58)';
    ctx.fillRect(urbTop.x, urbTop.y, urbW, urbH);
    ctx.strokeStyle = 'rgba(220, 216, 208, 0.55)';
    ctx.lineWidth = 1.1;
    for (let gx = 0; gx <= 5; gx++) {
      const rx = urbTop.x + (gx / 5) * urbW;
      ctx.beginPath();
      ctx.moveTo(rx, urbTop.y);
      ctx.lineTo(rx, urbTop.y + urbH);
      ctx.stroke();
    }
    for (let gy = 0; gy <= 4; gy++) {
      const ry = urbTop.y + (gy / 4) * urbH;
      ctx.beginPath();
      ctx.moveTo(urbTop.x, ry);
      ctx.lineTo(urbTop.x + urbW, ry);
      ctx.stroke();
    }
    ctx.restore();

    // 4.2 Green Dendritic Steppe Gullies / Balkas (drawn under rivers/roads matching FS26 & real maps)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const balka of BALKA_VALLEYS) {
      const outerW = Math.max(8, (balka.width * 1.15 / spanX) * W);
      ctx.strokeStyle = 'rgba(56, 78, 42, 0.56)';
      ctx.lineWidth = outerW;
      ctx.beginPath();
      balka.points.forEach(([bx, bz], idx) => {
        const bp = toPx(bx, bz);
        if (idx === 0) ctx.moveTo(bp.x, bp.y);
        else ctx.lineTo(bp.x, bp.y);
      });
      ctx.stroke();

      ctx.strokeStyle = 'rgba(38, 60, 30, 0.62)';
      ctx.lineWidth = Math.max(3.5, outerW * 0.44);
      ctx.beginPath();
      balka.points.forEach(([bx, bz], idx) => {
        const bp = toPx(bx, bz);
        if (idx === 0) ctx.moveTo(bp.x, bp.y);
        else ctx.lineTo(bp.x, bp.y);
      });
      ctx.stroke();
    }
    ctx.restore();

    // 4.5 Smooth Satellite River & Pond Overlays + Острів Дикий (р. Інгулець & р. Висунь)
    const strokeSmoothRiver = (pts: [number, number][], widthWorld: number) => {
      const riverPxW = Math.max(4.5, (widthWorld / spanX) * W);
      // Soft earthen bank halo
      ctx.strokeStyle = 'rgba(130, 128, 96, 0.55)';
      ctx.lineWidth = riverPxW + 3.0;
      ctx.beginPath();
      pts.forEach(([rx, rz], idx) => {
        const rp = toPx(rx, rz);
        if (idx === 0) ctx.moveTo(rp.x, rp.y);
        else ctx.lineTo(rp.x, rp.y);
      });
      ctx.stroke();

      // Natural blue-slate water ribbon
      ctx.strokeStyle = '#3f7688';
      ctx.lineWidth = riverPxW;
      ctx.beginPath();
      pts.forEach(([rx, rz], idx) => {
        const rp = toPx(rx, rz);
        if (idx === 0) ctx.moveTo(rp.x, rp.y);
        else ctx.lineTo(rp.x, rp.y);
      });
      ctx.stroke();
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeSmoothRiver(INHULETS_RIVER_CURVE_POINTS, 52);
    strokeSmoothRiver(VYSUN_RIVER_CURVE_POINTS, 46);

    // Lagoon & green Острів Дикий on river near Сидорівка
    const dlp = toPx(DYKYI_ISLAND.x, DYKYI_ISLAND.z);
    ctx.fillStyle = '#3f7688';
    ctx.beginPath();
    ctx.ellipse(dlp.x, dlp.y, (DYKYI_ISLAND.lagoonR / spanX) * W, (DYKYI_ISLAND.lagoonR / spanZ) * H, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b4a578';
    ctx.beginPath();
    ctx.ellipse(dlp.x, dlp.y, ((DYKYI_ISLAND.rx + 4) / spanX) * W, ((DYKYI_ISLAND.rz + 4) / spanZ) * H, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b6a2c';
    ctx.beginPath();
    ctx.ellipse(dlp.x, dlp.y, (DYKYI_ISLAND.rx / spanX) * W, (DYKYI_ISLAND.rz / spanZ) * H, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const p of WATER_PONDS) {
      const pp = toPx(p.x, p.z);
      ctx.fillStyle = '#376c80';
      ctx.beginPath();
      ctx.ellipse(pp.x, pp.y, (p.rx / spanX) * W, (p.rz / spanZ) * H, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp river name watermarks along meanders (matching FS26 & real map)
    ctx.font = 'italic 600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(220, 240, 248, 0.9)';
    ctx.strokeStyle = 'rgba(18, 30, 34, 0.85)';
    ctx.lineWidth = 3;

    const vLbl = toPx(-2130, -1580);
    ctx.save();
    ctx.translate(vLbl.x + 12, vLbl.y);
    ctx.rotate(-Math.PI * 0.43);
    ctx.strokeText('р. Висунь', 0, 0);
    ctx.fillText('р. Висунь', 0, 0);
    ctx.restore();

    const iLbl = toPx(1940, -1100);
    ctx.save();
    ctx.translate(iLbl.x + 14, iLbl.y);
    ctx.rotate(-Math.PI * 0.32);
    ctx.strokeText('р. Інгулець', 0, 0);
    ctx.fillText('р. Інгулець', 0, 0);
    ctx.restore();

    const iLblS = toPx(1540, 790);
    ctx.save();
    ctx.translate(iLblS.x, iLblS.y - 6);
    ctx.rotate(-0.18);
    ctx.strokeText('р. Інгулець', 0, 0);
    ctx.fillText('р. Інгулець', 0, 0);
    ctx.restore();

    ctx.restore();

    // 5. Accurate Road Network matching surface types (траса, побита, щебьонка, грунтовка)
    const drawSeg = (x1: number, z1: number, x2: number, z2: number, lw: number, col: string, centerDash = false) => {
      const p1 = toPx(x1, z1);
      const p2 = toPx(x2, z2);
      ctx.strokeStyle = 'rgba(0,0,0,0.34)';
      ctx.lineWidth = lw + 1.4;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      if (centerDash) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 242, 232, 0.72)';
        ctx.lineWidth = 0.7;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      }
    };

    // 5. Canonical Shared Road Network from WORLD_ROADS (matching 3D world 1:1)
    const roadStyle: Record<string, { lw: number; col: string; dash?: boolean }> = {
      highway: { lw: 4.4, col: '#484b52', dash: true },
      marked: { lw: 3.4, col: '#52565e', dash: true },
      worn: { lw: 2.9, col: '#6b6964' },
      battered: { lw: 2.8, col: '#635d56' },
      gravel: { lw: 2.5, col: '#949088' },
      dirt: { lw: 2.2, col: '#7d6b52' },
    };
    for (const r of WORLD_ROADS) {
      const st = roadStyle[r.kind] || roadStyle.dirt;
      drawSeg(r.x1, r.z1, r.x2, r.z2, st.lw, st.col, Boolean(st.dash));
    }

    // 6. Dashed Oblast Border Line (Межа Дніпропетровської / Херсонської обл.)
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 232, 224, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    OBLAST_BORDER_POINTS.forEach(([bx, bz], idx) => {
      const p = toPx(bx, bz);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.restore();

    // 7. Dense Windbreak Shelterbelts (лісосмуги / посадки) & Forests from satellite top-down
    const drawCanopyCluster = (cx: number, cy: number, rad: number) => {
      ctx.fillStyle = 'rgba(12, 22, 10, 0.35)';
      ctx.beginPath();
      ctx.arc(cx + 1.8, cy + 1.8, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#24421b';
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#365f29';
      ctx.beginPath();
      ctx.arc(cx - rad * 0.25, cy - rad * 0.25, rad * 0.62, 0, Math.PI * 2);
      ctx.fill();
    };

    for (const belt of WINDBREAK_BELTS) {
      const len = Math.hypot(belt.x2 - belt.x1, belt.z2 - belt.z1);
      const steps = Math.max(6, Math.floor(len / 34));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const p = toPx(belt.x1 + (belt.x2 - belt.x1) * t, belt.z1 + (belt.z2 - belt.z1) * t);
        drawCanopyCluster(p.x, p.y, 3.6 + (s % 2) * 0.9);
      }
    }

    // Forest groves near Veselyi Stav & Inhulets riverbanks
    for (let i = 0; i < 85; i++) {
      const tx = -85 - ((i * 37) % 210);
      const tz = 25 + ((i * 53) % 190);
      const p = toPx(tx, tz);
      drawCanopyCluster(p.x, p.y, 3.6 + (i % 3) * 0.8);
    }

    // 8. Village house roofs & yards visible from satellite (including 20 houses on 2 hillside ridges in Веселий Став)
    const drawHouseRoof = (wx: number, wz: number, roofCol: string) => {
      const hp = toPx(wx, wz);
      ctx.fillStyle = 'rgba(205, 195, 178, 0.44)';
      ctx.fillRect(hp.x - 3.6, hp.y - 2.7, 7.2, 5.4);
      ctx.fillStyle = roofCol;
      ctx.fillRect(hp.x - 2.3, hp.y - 1.6, 4.6, 3.2);
    };

    for (const v of VILLAGES) {
      if (v.isQuarry) continue;
      if (v.id === 'veselyi_stav') {
        for (let i = 0; i < 10; i++) {
          const t = i / 9;
          const wz = 48 + i * 28;
          const westRoadX = -88 + t * 16;
          drawHouseRoof(westRoadX - 13.5, wz, i % 3 === 0 ? '#9e4736' : i % 3 === 1 ? '#2b6652' : '#85807a');
          const eastRoadX = 88 - t * 16;
          drawHouseRoof(eastRoadX + 13.5, wz + 6, (i + 1) % 3 === 0 ? '#9e4736' : (i + 1) % 3 === 1 ? '#2b6652' : '#85807a');
        }
        continue;
      }

      const houseCountsSat: Record<string, number> = {
        karpivka: 30,
        tykhyi_stav: 24,
        shyroka_dacha: 22,
        andriivka: 20,
        oleksandriia: 16,
        radyvycheve: 14,
        zelenyi_hai: 12,
        vyshneve: 12,
        tsvitkove: 10,
        mohylivka: 8,
        demianivka: 6,
        malynivka: 9,
        yablunivka: 10,
        chervone: 12,
        novomalynivka: 9,
        zelenyi_stav: 11,
        pryhira: 15,
      };
      const count = v.isEnterprise ? 7 : v.id === 'inhulets_city' ? 24 : houseCountsSat[v.id] || 10;
      const spreadScale = v.areaHa ? Math.max(0.62, Math.min(1.65, Math.sqrt(v.areaHa / 100))) : 1.0;
      const perStreetRows = count > 18 ? 9 : Math.ceil(count / 2);
      for (let i = 0; i < count; i++) {
        const streetIdx = Math.floor(i / (perStreetRows * 2));
        const localIdx = i % (perStreetRows * 2);
        const side = localIdx % 2 === 0 ? -1 : 1;
        const row = Math.floor(localIdx / 2);
        const halfRows = Math.ceil(perStreetRows / 2);
        const zOff = (row - halfRows) * 28 * spreadScale + streetIdx * 10;
        const streetOffset = streetIdx === 0 ? 0 : (streetIdx % 2 === 1 ? -1 : 1) * 58 * spreadScale;
        const xOff = streetOffset + side * (22 + (row % 2) * 4 * spreadScale);
        const roofCol = v.isEnterprise ? '#60a5fa' : i % 3 === 0 ? '#9e4736' : i % 3 === 1 ? '#2b6652' : '#85807a';
        drawHouseRoof(v.x + xOff, v.z + zOff, roofCol);
      }
    }
  }, [mapMode, fields]);

  const playerPct = toPct(playerX, playerZ);
  const targetPct = gpsTarget ? toPct(gpsTarget.x, gpsTarget.z) : null;

  const inhuletsPathD = INHULETS_RIVER_CURVE_POINTS.map(([rx, rz], idx) => {
    const p = toPct(rx, rz);
    return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }).join(' ');

  const vysunPathD = VYSUN_RIVER_CURVE_POINTS.map(([rx, rz], idx) => {
    const p = toPct(rx, rz);
    return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }).join(' ');

  const borderPathD = OBLAST_BORDER_POINTS.map(([bx, bz], idx) => {
    const p = toPct(bx, bz);
    return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }).join(' ');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[89vh] flex flex-col bg-[#161913] border border-[#7c8f4c]/55 rounded-xl shadow-2xl overflow-hidden">
        {/* FS26-Inspired Top Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#121510] border-b border-[#7c8f4c]/40">
          <div className="flex items-center gap-2.5">
            <Satellite className="w-4 h-4 text-[#b7cf68]" />
            <div className="px-2.5 py-0.5 rounded bg-[#232a1b] border border-[#7c8f4c]/55">
              <h2 className="font-display text-sm sm:text-base font-bold tracking-wide text-[#e8f0cf]">
                FS26 · МАПА: р-н ШИРОКЕ / КАРПІВКА–ПРИГІРʼЯ
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#1c2118] border border-[#4e5b34]/60">
            <button
              onClick={() => {
                setMapMode('satellite');
                setShowLabels(false);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                mapMode === 'satellite' ? 'bg-[#a4bc53] text-[#141710]' : 'text-stone-300 hover:text-white'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              Супутник
            </button>
            <button
              onClick={() => {
                setMapMode('satellite_gps');
                setShowLabels(true);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                mapMode === 'satellite_gps' ? 'bg-[#a4bc53] text-[#141710]' : 'text-stone-300 hover:text-white'
              }`}
            >
              <Satellite className="w-3.5 h-3.5" />
              Супутник + GPS
            </button>
            <button
              onClick={() => {
                setMapMode('scheme');
                setShowLabels(true);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                mapMode === 'scheme' ? 'bg-[#a4bc53] text-[#141710]' : 'text-stone-300 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Схема
            </button>
            <button
              onClick={() => setShowLabels((v) => !v)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors border ${
                showLabels
                  ? 'bg-[#2a331e] text-[#cfe389] border-[#7c8f4c]/60'
                  : 'bg-transparent text-stone-400 border-transparent hover:text-stone-200'
              }`}
              title="Показати або сховати назви сіл"
            >
              Підписи
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.25).toFixed(2)))}
              className="p-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-200"
              title="Зменшити"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono-tech text-xs text-stone-300 w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.25).toFixed(2)))}
              className="p-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-200"
              title="Збільшити"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-2 rounded hover:bg-stone-800 text-stone-300 ml-1">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Map Canvas with FS26 Tactical Corner Frame & Pinned Compass Rose */}
        <div className="flex-1 relative overflow-hidden bg-[#181c14]">
          {/* Subtle FS26 lime-olive corner brackets */}
          <div className="pointer-events-none absolute top-2 left-2 w-7 h-7 border-t-2 border-l-2 border-[#a8bd59]/75 z-20" />
          <div className="pointer-events-none absolute top-2 right-2 w-7 h-7 border-t-2 border-r-2 border-[#a8bd59]/75 z-20" />
          <div className="pointer-events-none absolute bottom-2 left-2 w-7 h-7 border-b-2 border-l-2 border-[#a8bd59]/75 z-20" />
          <div className="pointer-events-none absolute bottom-2 right-2 w-7 h-7 border-b-2 border-r-2 border-[#a8bd59]/75 z-20" />

          {/* Crisp Vector Compass Rose (top-right corner like FS26 reference) */}
          <div className="pointer-events-none absolute top-4 right-4 z-20 w-16 h-16 flex items-center justify-center rounded-full bg-black/35 border border-[#a8bd59]/45 shadow-lg">
            <svg viewBox="0 0 64 64" className="w-14 h-14">
              <circle cx="32" cy="32" r="24" fill="none" stroke="rgba(220,232,190,0.45)" strokeWidth="1" />
              <polygon points="32,8 36,30 32,26 28,30" fill="#f3f5ea" />
              <polygon points="32,56 36,34 32,38 28,34" fill="rgba(215,220,205,0.65)" />
              <polygon points="8,32 30,28 26,32 30,36" fill="rgba(215,220,205,0.65)" />
              <polygon points="56,32 34,28 38,32 34,36" fill="rgba(215,220,205,0.65)" />
              <polygon points="16,16 29,29 25,31" fill="rgba(200,210,180,0.5)" />
              <polygon points="48,16 35,29 39,31" fill="rgba(200,210,180,0.5)" />
              <polygon points="16,48 29,35 25,33" fill="rgba(200,210,180,0.5)" />
              <polygon points="48,48 35,35 39,33" fill="rgba(200,210,180,0.5)" />
              <circle cx="32" cy="32" r="3.2" fill="#b7cf68" stroke="#181c14" strokeWidth="1" />
              <text x="32" y="6.8" textAnchor="middle" fill="#f5f8ee" fontSize="6.5" fontWeight="700">N</text>
              <text x="32" y="62.2" textAnchor="middle" fill="#d6ddc6" fontSize="6" fontWeight="600">S</text>
              <text x="5.2" y="34" textAnchor="middle" fill="#d6ddc6" fontSize="6" fontWeight="600">W</text>
              <text x="58.8" y="34" textAnchor="middle" fill="#d6ddc6" fontSize="6" fontWeight="600">E</text>
            </svg>
          </div>

          <div className="w-full h-full overflow-auto touch-pan-x touch-pan-y">
            <div
              style={{
                width: `${100 * zoom}%`,
                height: `${100 * zoom}%`,
                minWidth: '720px',
                minHeight: '640px',
              }}
              className="relative bg-[#273022]"
            >
            {mapMode !== 'scheme' ? (
              <canvas
                ref={satCanvasRef}
                width={940}
                height={930}
                className="absolute inset-0 w-full h-full object-fill"
              />
            ) : (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full bg-[#2b3a27]">
                {SATELLITE_MOSAIC_PATCHES.map((p, i) => {
                  const tl = toPct(p.x - p.w / 2, p.z - p.d / 2);
                  const br = toPct(p.x + p.w / 2, p.z + p.d / 2);
                  return (
                    <rect
                      key={i}
                      x={tl.x}
                      y={tl.y}
                      width={br.x - tl.x}
                      height={br.y - tl.y}
                      fill={MOSAIC_COLORS[p.tone % MOSAIC_COLORS.length]}
                      fillOpacity="0.65"
                      stroke="#1f2d1a"
                      strokeWidth="0.12"
                    />
                  );
                })}
                {fields.map((f) => {
                  const p = toPct(f.x, f.z);
                  return (
                    <rect
                      key={f.id}
                      x={p.x - 1.2}
                      y={p.y - 1.0}
                      width={2.4}
                      height={2.0}
                      fill={f.state === 'ripe' ? '#ca9a2e' : f.state === 'growing' ? '#4f7a38' : '#3a2d22'}
                      stroke="#1c1917"
                      strokeWidth="0.15"
                    />
                  );
                })}
                {WINDBREAK_BELTS.map((b, idx) => (
                  <line
                    key={idx}
                    x1={toPct(b.x1, b.z1).x}
                    y1={toPct(b.x1, b.z1).y}
                    x2={toPct(b.x2, b.z2).x}
                    y2={toPct(b.x2, b.z2).y}
                    stroke="#1f461a"
                    strokeWidth="0.7"
                    strokeLinecap="round"
                  />
                ))}
                {/* Green steppe gullies/ravines (балки) underneath ponds/rivers/roads */}
                {BALKA_VALLEYS.map((balka) => {
                  const d = balka.points
                    .map(([bx, bz], idx) => {
                      const p = toPct(bx, bz);
                      return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
                    })
                    .join(' ');
                  return (
                    <path
                      key={balka.id}
                      d={d}
                      fill="none"
                      stroke="#39572b"
                      strokeOpacity="0.65"
                      strokeWidth={(balka.width / (MAX_X - MIN_X)) * 100}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
                {/* Ponds from shared WATER_PONDS + 1:1 Шламосховище / Відкал */}
                {WATER_PONDS.map((p) => {
                  const cp = toPct(p.x, p.z);
                  const rxPct = (p.rx / (MAX_X - MIN_X)) * 100;
                  const ryPct = (p.rz / (MAX_Z - MIN_Z)) * 100;
                  return <ellipse key={p.id} cx={cp.x} cy={cp.y} rx={rxPct} ry={ryPct} fill="#376c80" />;
                })}
                {/* 1:1 Trapezoid Tailings Lagoon ("Відкал") with raised dike */}
                {(() => {
                  const nw = toPct(890, -1705);
                  const ne = toPct(1415, -1705);
                  const se = toPct(1470, -1245);
                  const sw = toPct(855, -1245);
                  const tc = toPct(1160, -1480);
                  return (
                    <g>
                      <polygon
                        points={`${nw.x},${nw.y} ${ne.x},${ne.y} ${se.x},${se.y} ${sw.x},${sw.y}`}
                        fill="#a4b4b0"
                        stroke="#71717a"
                        strokeWidth="0.65"
                      />
                      <ellipse cx={tc.x} cy={tc.y} rx="4.4" ry="3.3" fill="#4ea8b5" />
                    </g>
                  );
                })()}
                {/* Meandering Інгулець & Висунь Rivers + Острів Дикий (біля Сидорівки) */}
                <path d={inhuletsPathD} fill="none" stroke="#3f7688" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                <path d={vysunPathD} fill="none" stroke="#3f7688" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
                <text x={toPct(-2115, -1580).x + 2} y={toPct(-2115, -1580).y} fill="#dbeff5" fontSize="1.6" fontStyle="italic" fontWeight="600">р. Висунь</text>
                <text x={toPct(1940, -1100).x + 1.5} y={toPct(1940, -1100).y} fill="#dbeff5" fontSize="1.6" fontStyle="italic" fontWeight="600">р. Інгулець</text>
                {(() => {
                  const dip = toPct(DYKYI_ISLAND.x, DYKYI_ISLAND.z);
                  const spanX = MAX_X - MIN_X;
                  const spanZ = MAX_Z - MIN_Z;
                  return (
                    <g>
                      <ellipse
                        cx={dip.x}
                        cy={dip.y}
                        rx={(DYKYI_ISLAND.lagoonR / spanX) * 100}
                        ry={(DYKYI_ISLAND.lagoonR / spanZ) * 100}
                        fill="#2b6e82"
                      />
                      <ellipse
                        cx={dip.x}
                        cy={dip.y}
                        rx={(DYKYI_ISLAND.rx / spanX) * 100}
                        ry={(DYKYI_ISLAND.rz / spanZ) * 100}
                        fill="#4b7b35"
                        stroke="#cab98b"
                        strokeWidth="0.22"
                      />
                    </g>
                  );
                })()}
                {/* Urban Випханка / Інгулець */}
                <rect
                  x={toPct(940, -3220).x}
                  y={toPct(940, -3220).y}
                  width={toPct(1460, -3220).x - toPct(940, -3220).x}
                  height={toPct(1460, -2740).y - toPct(940, -3220).y}
                  fill="#78716c"
                  fillOpacity="0.55"
                />
                {/* 1:1 Southern Spoil Dump (Відвал ІнГЗК) */}
                {(() => {
                  const dp = toPct(1760, -2140);
                  return (
                    <g>
                      <ellipse cx={dp.x} cy={dp.y} rx="4.4" ry="4.0" fill="#8b8378" stroke="#a89f91" strokeWidth="0.3" />
                      <ellipse cx={dp.x} cy={dp.y} rx="2.7" ry="2.4" fill="#a29a8e" stroke="#78716c" strokeWidth="0.2" />
                    </g>
                  );
                })()}
                {/* 1:1 Northern Open-Pit Quarry ІнГЗК at (2160, -2660) */}
                {(() => {
                  const qp = toPct(2160, -2660);
                  return (
                    <g transform={`rotate(-9 ${qp.x} ${qp.y})`}>
                      <ellipse cx={qp.x} cy={qp.y} rx="6.6" ry="9.0" fill="#8f5d47" stroke="#574a44" strokeWidth="0.3" />
                      <ellipse cx={qp.x} cy={qp.y} rx="5.1" ry="7.0" fill="#6b564b" stroke="#a86d52" strokeWidth="0.25" />
                      <ellipse cx={qp.x} cy={qp.y} rx="3.4" ry="4.6" fill="#463e3c" stroke="#78716c" strokeWidth="0.2" />
                      <ellipse cx={qp.x} cy={qp.y} rx="1.8" ry="2.5" fill="#165f6d" />
                    </g>
                  );
                })()}
                {/* Oblast border dashed */}
                <path d={borderPathD} fill="none" stroke="#e7e5e4" strokeWidth="0.35" strokeDasharray="1.2 1.0" />
                {/* Canonical Shared Road Network from WORLD_ROADS */}
                <g fill="none">
                  {WORLD_ROADS.map((r, i) => {
                    const p1 = toPct(r.x1, r.z1);
                    const p2 = toPct(r.x2, r.z2);
                    const stroke =
                      r.kind === 'highway'
                        ? '#475569'
                        : r.kind === 'marked'
                        ? '#64748b'
                        : r.kind === 'worn'
                        ? '#78716c'
                        : r.kind === 'battered'
                        ? '#6b635a'
                        : r.kind === 'gravel'
                        ? '#a8a29e'
                        : '#927757';
                    const sw =
                      r.kind === 'highway'
                        ? '0.72'
                        : r.kind === 'marked'
                        ? '0.52'
                        : r.kind === 'gravel'
                        ? '0.38'
                        : '0.42';
                    return (
                      <line
                        key={i}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={stroke}
                        strokeWidth={sw}
                        strokeDasharray={r.kind === 'dirt' ? '0.8 0.4' : r.kind === 'battered' ? '1.0 0.4' : undefined}
                      />
                    );
                  })}
                </g>
              </svg>
            )}

            {/* Overlay GPS Route */}
            {mapMode !== 'satellite' && targetPct && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                <line
                  x1={playerPct.x}
                  y1={playerPct.y}
                  x2={targetPct.x}
                  y2={targetPct.y}
                  stroke="#f59e0b"
                  strokeWidth="0.6"
                  strokeDasharray="1.5 1"
                />
              </svg>
            )}

            {/* Villages */}
            {VILLAGES.map((v) => {
              const p = toPct(v.x, v.z);
              const distKm = (Math.hypot(v.x - playerX, v.z - playerZ) * WORLD_TO_KM).toFixed(1);
              const isSelected = gpsTarget?.name === v.name;
              return (
                <div
                  key={v.id}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  {!showLabels ? (
                    <button
                      onClick={() => onSetGpsTarget({ x: v.x, z: v.z, name: v.name })}
                      title={`${v.name} (${distKm} км)`}
                      className={`w-2.5 h-2.5 rounded-full border border-stone-950 shadow ${
                        isSelected
                          ? 'bg-amber-400'
                          : v.isQuarry
                          ? 'bg-orange-400/90'
                          : v.isLandmark
                          ? 'bg-sky-300/90'
                          : 'bg-white/85'
                      }`}
                    />
                  ) : (
                    <button
                      onClick={() => onSetGpsTarget({ x: v.x, z: v.z, name: v.name })}
                      className="group flex flex-col items-center"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap border shadow ${
                          isSelected
                            ? 'bg-amber-500 text-stone-950 border-amber-300'
                            : v.isQuarry
                            ? 'bg-orange-950/90 text-orange-200 border-orange-600/60'
                            : v.isEnterprise
                            ? 'bg-emerald-950/90 text-emerald-200 border-emerald-600/60'
                            : v.isLandmark
                            ? 'bg-sky-950/90 text-sky-200 border-sky-600/60'
                            : 'bg-stone-950/90 text-stone-100 border-stone-700 hover:border-amber-400'
                        }`}
                      >
                        {v.name}{v.areaHa ? ` (${v.areaHa.toFixed(1)} га)` : ''} · {distKm} км
                      </span>
                      <MapPin className={`w-3.5 h-3.5 mt-0.5 ${isSelected ? 'text-amber-400' : 'text-stone-100'}`} />
                    </button>
                  )}
                </div>
              );
            })}

            {/* Player position pin */}
            <div
              style={{ left: `${playerPct.x}%`, top: `${playerPct.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            >
              <div className="w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow-lg" />
            </div>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-[#121510] border-t border-[#7c8f4c]/35 text-xs text-stone-300">
          <div>
            {!showLabels
              ? 'Округа р-н Широке / Карпівка–Пригірʼя (17,3 × 19,6 км): р. Висунь (захід), р. Інгулець (схід/південь), зелені балки, 23 населені пункти, Острів Дикий та карʼєр ІнГЗК.'
              : 'Натисніть на село, Інгулець, Висунь, Острів Дикий або карʼєр для маршруту GPS та швидкого переїзду.'}
          </div>
          {gpsTarget && (
            <div className="flex items-center gap-2">
              <span className="text-amber-400 font-semibold flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5" />
                Маршрут: {gpsTarget.name}
              </span>
              {onTeleportToVillage && (
                <button
                  onClick={() => {
                    onTeleportToVillage(gpsTarget.x, gpsTarget.z + 18, gpsTarget.name);
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold"
                >
                  Швидкий переїзд
                </button>
              )}
              <button
                onClick={() => onSetGpsTarget(null)}
                className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200"
              >
                Скинути
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
