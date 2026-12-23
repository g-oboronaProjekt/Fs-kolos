import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowDownToLine,
  Axe,
  Backpack,
  BatteryCharging,
  Camera,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudFog,
  CloudRain,
  Compass,
  Crosshair,
  Droplets,
  Flame,
  Fuel,
  Hammer,
  Home,
  KeyRound,
  Lightbulb,
  Link2,
  LogIn,
  Map as MapIcon,
  Menu,
  Monitor,
  PackageOpen,
  PanelTopOpen,
  Power,
  RotateCw,
  ShoppingBasket,
  SlidersHorizontal,
  Snowflake,
  Sun,
  Touchpad,
  Tractor,
  Trophy,
  Volume2,
  Wheat,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { getTerrainHeight } from '../game/terrain';
import {
  AutoGearMode,
  ControlMode,
  DriveMode,
  HudSettings,
  PlayerStats,
  QuestData,
  TelemetrySnapshot,
  ThrottleStyle,
  ToolId,
} from '../game/types';
import {
  BALKA_VALLEYS,
  CROP_CATALOG,
  DAYS_PER_SEASON,
  DYKYI_ISLAND,
  INHULETS_RIVER_POINTS,
  OBLAST_BORDER_POINTS,
  SATELLITE_MOSAIC_PATCHES,
  SEASON_LABELS,
  TIRE_TYPE_LABELS,
  TOOLS_CATALOG,
  VILLAGES,
  VYSUN_RIVER_POINTS,
  WATER_PONDS,
  WEATHER_LABELS,
  WINDBREAK_BELTS,
  WORLD_TO_KM,
} from '../game/worldData';

interface GameHUDProps {
  telemetry: TelemetrySnapshot;
  stats: PlayerStats;
  controlMode: ControlMode;
  throttleStyle: ThrottleStyle;
  canTaxi: boolean;
  winchOwned?: boolean;
  activeQuest: QuestData | undefined;
  gpsTarget: { x: number; z: number; name: string } | null;
  touchEnabled: boolean;
  activeToolId: ToolId | null;
  hudSettings: HudSettings;
  onUpdateHudSettings: (next: Partial<HudSettings>) => void;
  onOpenInventory: () => void;
  onToggleTouch: () => void;
  onOpenPhone: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onOpenRepair: () => void;
  onOpenHousehold: () => void;
  onOpenCombineComputer: () => void;
  onInteractClick: () => void;
  onExecuteCabAction: (action: string) => void;
  onToggleTaxi: () => void;
  onCycleTimeScale: () => void;
  onSwitchVehicle: (delta: number) => void;
  onToggleCamera: () => void;
  onToggleAcc: () => void;
  onToggleCabinLight: () => void;
  onToggleWipers: () => void;
  onToggleCarWindow: () => void;
  onToggleLights: () => void;
  onToggleLeftBlinker: () => void;
  onToggleRightBlinker: () => void;
  onToggleHazardLights: () => void;
  onHonkHorn: () => void;
  onActivateWinch: () => void;
  onToggleIgnition: () => void;
  onIgnitionHold: (holding: boolean) => void;
  onSetAutoGear: (mode: AutoGearMode) => void;
  onSetDriveMode: (mode: DriveMode) => void;
  onToggleDifflock: () => void;
  onHitchImplement: () => void;
  onToggleImplementLower: () => void;
  onToggleImplementActive: () => void;
  onToggleCombineHopper: () => void;
  onToggleCombineAuger: () => void;
  onToggleCombineUnload: () => void;
  onEnterExitVehicle: () => void;
  onKolunWindup: (norm: number) => void;
  onKolunRelease: () => void;
  onDropKolun: () => void;
  onToggleRifle: () => void;
  onEquipTool: (toolId: ToolId | null) => void;
  onSwitchToolStep: (delta: -1 | 1) => void;
  onUseActiveTool: () => void;
  onPullChainsawCord: () => void;
  onToggleChainsawAngle: () => void;
  onSetPowerToolHolding: (holding: boolean) => void;
  onQuickChargeTool: (toolId: ToolId) => void;
  onQuickRefuelTool: (toolId: ToolId) => void;
}

function WeatherIcon({ weather }: { weather: string }) {
  if (weather === 'rain') return <CloudRain className="w-4 h-4 text-sky-400" />;
  if (weather === 'snow') return <Snowflake className="w-4 h-4 text-sky-200" />;
  if (weather === 'fog') return <CloudFog className="w-4 h-4 text-stone-300" />;
  if (weather === 'windy') return <Wind className="w-4 h-4 text-teal-300" />;
  if (weather === 'cloudy') return <Cloud className="w-4 h-4 text-stone-300" />;
  return <Sun className="w-4 h-4 text-amber-400" />;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  telemetry,
  stats,
  controlMode,
  throttleStyle,
  canTaxi,
  winchOwned = false,
  activeQuest,
  gpsTarget,
  touchEnabled,
  activeToolId,
  hudSettings,
  onUpdateHudSettings,
  onOpenInventory,
  onToggleTouch,
  onOpenPhone,
  onOpenMap,
  onOpenSettings,
  onOpenRepair,
  onOpenHousehold,
  onOpenCombineComputer,
  onInteractClick,
  onExecuteCabAction,
  onToggleTaxi,
  onCycleTimeScale,
  onSwitchVehicle,
  onToggleCamera,
  onToggleAcc,
  onToggleCabinLight,
  onToggleWipers,
  onToggleCarWindow,
  onToggleLights,
  onToggleLeftBlinker,
  onToggleRightBlinker,
  onToggleHazardLights,
  onHonkHorn,
  onActivateWinch,
  onToggleIgnition,
  onIgnitionHold,
  onSetAutoGear,
  onSetDriveMode,
  onToggleDifflock,
  onHitchImplement,
  onToggleImplementLower,
  onToggleImplementActive,
  onToggleCombineHopper,
  onToggleCombineAuger,
  onToggleCombineUnload,
  onEnterExitVehicle,
  onKolunWindup,
  onKolunRelease,
  onDropKolun,
  onToggleRifle,
  onEquipTool,
  onSwitchToolStep,
  onUseActiveTool,
  onPullChainsawCord,
  onToggleChainsawAngle,
  onSetPowerToolHolding,
  onQuickChargeTool,
  onQuickRefuelTool,
}) => {
  const [showHudMenu, setShowHudMenu] = useState(false);
  const startedHoldRef = useRef(false);
  const hours = Math.floor(stats.timeOfDay) % 24;
  const mins = Math.floor((stats.timeOfDay % 1) * 60);
  const timeStr = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

  const headingDeg = Math.round((((-telemetry.playerYaw * 180) / Math.PI) % 360 + 360) % 360);
  const CARDINALS = ['Пн', 'ПнСх', 'Сх', 'ПдСх', 'Пд', 'ПдЗх', 'Зх', 'ПнЗх'];
  const cardinalLabel = CARDINALS[Math.round(headingDeg / 45) % 8];
  const altMeters = Math.round(telemetry.playerY);
  const gpsDistKm = gpsTarget
    ? (Math.hypot(gpsTarget.x - telemetry.playerX, gpsTarget.z - telemetry.playerZ) * WORLD_TO_KM).toFixed(1)
    : null;
  const gpsBearingDeg = gpsTarget
    ? Math.round((((Math.atan2(gpsTarget.x - telemetry.playerX, -(gpsTarget.z - telemetry.playerZ)) * 180) / Math.PI) % 360 + 360) % 360)
    : null;
  const gpsRelDeg = gpsBearingDeg !== null ? ((gpsBearingDeg - headingDeg + 540) % 360) - 180 : null;
  const hasPower = telemetry.engineOn || telemetry.accOn;
  const compact = hudSettings.compactMode;
  const btnSz = compact ? 'w-8 h-8' : 'w-9 h-9';
  const hudOpacity = Math.max(0.45, Math.min(1, hudSettings.opacityPct / 100));

  const gearLabel =
    controlMode === 'arcade'
      ? telemetry.autoGear === 'D' && telemetry.gear > 0
        ? `D${telemetry.gear}`
        : telemetry.autoGear
      : telemetry.gear === -1
      ? 'R'
      : telemetry.gear === 0
      ? 'N'
      : String(telemetry.gear);
  const rpmPct = Math.min(100, Math.round((telemetry.rpm / Math.max(1500, telemetry.maxRpm || 3200)) * 100));
  const fuelPct = Math.min(100, Math.round((telemetry.fuel / Math.max(1, telemetry.fuelMax)) * 100));

  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapSpan = 1200;
  const toMini = (wx: number, wz: number) => {
    const dx = ((wx - telemetry.playerX) / mapSpan) * 108 + 54;
    const dz = ((wz - telemetry.playerZ) / mapSpan) * 108 + 54;
    return { x: Math.max(4, Math.min(104, dx)), y: Math.max(4, Math.min(104, dz)) };
  };

  useEffect(() => {
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const S = 108;
    const img = ctx.createImageData(S, S);
    const data = img.data;
    const px0 = telemetry.playerX;
    const pz0 = telemetry.playerZ;
    const half = mapSpan / 2;

    for (let y = 0; y < S; y++) {
      const wz = pz0 - half + (y / S) * mapSpan;
      for (let x = 0; x < S; x++) {
        const wx = px0 - half + (x / S) * mapSpan;
        const h = getTerrainHeight(wx, wz);
        const shade = Math.max(0.7, Math.min(1.25, 1.0 - (getTerrainHeight(wx + 10, wz + 10) - h) * 0.04));
        let r = 64;
        let g = 86;
        let b = 46;
        if (h < -0.5) {
          r = 28;
          g = 80;
          b = 108;
        } else if (Math.hypot(wx - 2150, wz + 2380) < 280) {
          r = 102;
          g = 86;
          b = 76;
        }
        const i = (y * S + x) * 4;
        data[i] = Math.min(255, Math.round(r * shade));
        data[i + 1] = Math.min(255, Math.round(g * shade));
        data[i + 2] = Math.min(255, Math.round(b * shade));
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    ctx.fillStyle = 'rgba(130, 112, 74, 0.25)';
    for (const p of SATELLITE_MOSAIC_PATCHES) {
      const rx = ((p.x - p.w / 2 - px0 + half) / mapSpan) * S;
      const ry = ((p.z - p.d / 2 - pz0 + half) / mapSpan) * S;
      const rw = (p.w / mapSpan) * S;
      const rh = (p.d / mapSpan) * S;
      if (rx + rw > 0 && rx < S && ry + rh > 0 && ry < S) {
        ctx.fillRect(rx, ry, rw, rh);
      }
    }

    ctx.strokeStyle = 'rgba(54, 82, 40, 0.55)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (const balka of BALKA_VALLEYS) {
      ctx.beginPath();
      balka.points.forEach(([bx, bz], idx) => {
        const mx = ((bx - px0 + half) / mapSpan) * S;
        const my = ((bz - pz0 + half) / mapSpan) * S;
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();
    }

    ctx.strokeStyle = '#3a7a8f';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    INHULETS_RIVER_POINTS.forEach(([rx, rz], idx) => {
      const mx = ((rx - px0 + half) / mapSpan) * S;
      const my = ((rz - pz0 + half) / mapSpan) * S;
      if (idx === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.stroke();

    ctx.lineWidth = 2.8;
    ctx.beginPath();
    VYSUN_RIVER_POINTS.forEach(([rx, rz], idx) => {
      const mx = ((rx - px0 + half) / mapSpan) * S;
      const my = ((rz - pz0 + half) / mapSpan) * S;
      if (idx === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.stroke();

    // Ponds & Острів Дикий lagoon on HUD minimap
    for (const p of WATER_PONDS) {
      const mx = ((p.x - px0 + half) / mapSpan) * S;
      const my = ((p.z - pz0 + half) / mapSpan) * S;
      const rx = (p.rx / mapSpan) * S;
      const ry = (p.rz / mapSpan) * S;
      if (mx + rx > 0 && mx - rx < S && my + ry > 0 && my - ry < S) {
        ctx.fillStyle = '#256c85';
        ctx.beginPath();
        ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const dimx = ((DYKYI_ISLAND.x - px0 + half) / mapSpan) * S;
    const dimy = ((DYKYI_ISLAND.z - pz0 + half) / mapSpan) * S;
    const dir = (DYKYI_ISLAND.lagoonR / mapSpan) * S;
    if (dimx + dir > 0 && dimx - dir < S && dimy + dir > 0 && dimy - dir < S) {
      ctx.fillStyle = '#256c85';
      ctx.beginPath();
      ctx.arc(dimx, dimy, dir, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#477a32';
      ctx.beginPath();
      ctx.ellipse(dimx, dimy, (DYKYI_ISLAND.rx / mapSpan) * S, (DYKYI_ISLAND.rz / mapSpan) * S, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(235, 232, 224, 0.65)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    OBLAST_BORDER_POINTS.forEach(([bx, bz], idx) => {
      const mx = ((bx - px0 + half) / mapSpan) * S;
      const my = ((bz - pz0 + half) / mapSpan) * S;
      if (idx === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#24451c';
    ctx.lineWidth = 2.0;
    for (const belt of WINDBREAK_BELTS) {
      const x1 = ((belt.x1 - px0 + half) / mapSpan) * S;
      const y1 = ((belt.z1 - pz0 + half) / mapSpan) * S;
      const x2 = ((belt.x2 - px0 + half) / mapSpan) * S;
      const y2 = ((belt.z2 - pz0 + half) / mapSpan) * S;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }, [telemetry.playerX, telemetry.playerZ]);

  const heldSpec = telemetry.holdingPowerTool ? TOOLS_CATALOG[telemetry.holdingPowerTool] : null;
  const isSawHeld = heldSpec && (heldSpec.kind === 'chainsaw' || heldSpec.kind === 'esaw');

  return (
    <div
      style={{ opacity: hudOpacity }}
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between ${compact ? 'p-1.5 sm:p-2.5' : 'p-2.5 sm:p-3.5'}`}
    >
      {/* Subtle windshield wiper sweep overlay when wipers are active */}
      {telemetry.inVehicle && telemetry.wipersOn && hasPower && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden opacity-45">
          <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="w-full h-full">
            <g className="origin-[310px_605px] animate-[wipersweep_1.35s_ease-in-out_infinite]">
              <line x1="310" y1="605" x2="110" y2="210" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" />
              <line x1="150" y1="290" x2="70" y2="125" stroke="#1e293b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <g className="origin-[760px_605px] animate-[wipersweep_1.35s_ease-in-out_infinite]">
              <line x1="760" y1="605" x2="555" y2="210" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" />
              <line x1="595" y1="290" x2="515" y2="125" stroke="#1e293b" strokeWidth="11" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 relative z-20">
        {/* Compact Top-Left Satellite Mini-Map */}
        {hudSettings.showMiniMap ? (
          <div className="pointer-events-auto hidden sm:flex flex-col gap-1">
            <button
              onClick={onOpenMap}
              title="Відкрити супутникову мапу [M]"
              className={`relative ${compact ? 'w-24 h-24' : 'w-28 h-28'} rounded-md bg-slate-950/82 backdrop-blur-md border border-white/15 overflow-hidden shadow-lg hover:border-amber-400 transition-colors`}
            >
              <canvas ref={miniCanvasRef} width={108} height={108} className="absolute inset-0 w-full h-full" />
              {VILLAGES.map((v) => {
                const p = toMini(v.x, v.z);
                return (
                  <div
                    key={v.id}
                    style={{ left: p.x - 2, top: p.y - 2 }}
                    className={`absolute w-1.5 h-1.5 rounded-full border border-black/70 ${
                      v.isQuarry
                        ? 'bg-orange-400'
                        : v.isEnterprise
                        ? 'bg-amber-400'
                        : v.isLandmark
                        ? 'bg-sky-300'
                        : 'bg-emerald-300'
                    }`}
                  />
                );
              })}
              <div
                style={{ transform: `rotate(${-telemetry.playerYaw}rad)` }}
                className="absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 w-3 h-3 border-l-2 border-t-2 border-white rotate-45 shadow"
              />
              <span className="absolute top-0.5 right-1 px-1 rounded bg-black/55 text-[8px] font-semibold text-amber-300">
                СУПУТНИК
              </span>
              <span className="absolute bottom-0 inset-x-0 px-1 py-0.5 bg-black/65 text-[9px] font-semibold text-stone-100 truncate text-left">
                {telemetry.nearestVillage}
              </span>
            </button>
            <div className="flex items-center justify-between px-1.5 py-0.5 rounded bg-slate-950/80 backdrop-blur-sm border border-white/10 text-[9px] font-mono-tech text-slate-300 tabular-nums">
              <span>{telemetry.fps} FPS</span>
              <span>
                Д{stats.day} · {stats.seasonDay}/{DAYS_PER_SEASON}
              </span>
            </div>
          </div>
        ) : (
          <div className="hidden sm:block w-8" />
        )}

        {/* Top-Center Compact Status Bar + Compass & Elevation */}
        <div className="pointer-events-auto mx-auto flex flex-col items-center gap-1 relative">
          <div className="flex flex-wrap items-center justify-center gap-1">
            <button
              onClick={onOpenMap}
              title="Карта [M]"
              className={`${btnSz} rounded-md bg-slate-950/80 backdrop-blur-md border border-white/14 hover:border-amber-400 flex items-center justify-center text-emerald-400 shadow-lg`}
            >
              <MapIcon className="w-3.5 h-3.5" />
            </button>

            <div className={`${compact ? 'h-8 px-2 text-[11px]' : 'h-9 px-2.5 sm:px-3 text-xs'} rounded-md bg-slate-950/80 backdrop-blur-md border border-white/14 flex items-center gap-1.5 sm:gap-2 font-semibold text-stone-100 shadow-lg whitespace-nowrap`}>
              <button
                onClick={onOpenSettings}
                title={`Пора року та погода: ${SEASON_LABELS[stats.season]} ${stats.seasonDay}/${DAYS_PER_SEASON}, ${WEATHER_LABELS[stats.weather]}`}
                className="flex items-center gap-1 px-1 py-0.5 -mx-0.5 rounded hover:bg-white/10 transition-colors"
              >
                <WeatherIcon weather={stats.weather} />
                <span className="hidden sm:inline">{SEASON_LABELS[stats.season]}</span>
                <span className="text-[10px] font-mono-tech text-amber-300 tabular-nums">
                  {stats.seasonDay}/{DAYS_PER_SEASON}
                </span>
              </button>
              <span className="text-white/20">|</span>
              <span className="font-mono-tech tabular-nums">{timeStr}</span>
              <button
                onClick={onCycleTimeScale}
                title="Швидкість часу (Time Scale)"
                className="px-1 py-0.5 rounded bg-white/10 hover:bg-amber-500 hover:text-stone-950 text-[10px] font-mono-tech font-bold text-amber-300 transition-colors tabular-nums"
              >
                {stats.timeScale}×
              </button>
              <span className="text-white/20 hidden sm:inline">|</span>
              <span className="font-mono-tech font-bold text-lime-400 tabular-nums">
                {stats.money.toLocaleString('uk-UA')} ₴
              </span>
            </div>

            <button
              onClick={onOpenInventory}
              title="Інвентар [Tab]"
              className={`${btnSz} rounded-md bg-slate-950/80 backdrop-blur-md border border-white/14 hover:border-amber-400 flex items-center justify-center text-amber-300 shadow-lg`}
            >
              <Backpack className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onOpenPhone}
              title="Смартфон / Магазин [P]"
              className={`${btnSz} rounded-md bg-slate-950/80 backdrop-blur-md border border-white/14 hover:border-amber-400 flex items-center justify-center text-amber-400 shadow-lg`}
            >
              <ShoppingBasket className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onOpenRepair}
              title="ТО та Ремонт техніки [H]"
              className={`${btnSz} rounded-md bg-slate-950/80 backdrop-blur-md border border-white/14 hover:border-amber-400 flex items-center justify-center text-sky-400 shadow-lg`}
            >
              <Wrench className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onOpenHousehold}
              title="Хата та Побут"
              className={`${btnSz} rounded-md bg-slate-950/80 backdrop-blur-md border border-white/14 hover:border-amber-400 flex items-center justify-center text-amber-200 shadow-lg`}
            >
              <Home className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setShowHudMenu((v) => !v)}
              title="Налаштування HUD"
              className={`${btnSz} rounded-md border flex items-center justify-center shadow-lg transition-colors ${
                showHudMenu
                  ? 'bg-amber-500 border-amber-300 text-slate-950'
                  : 'bg-slate-950/80 backdrop-blur-md border-white/14 text-slate-200 hover:border-amber-400'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onToggleTouch}
              title="Сенсорні кнопки"
              className={`${btnSz} rounded-md border flex items-center justify-center shadow-lg ${
                touchEnabled
                  ? 'bg-amber-600 border-amber-400 text-stone-950'
                  : 'bg-slate-950/80 backdrop-blur-md border-white/14 text-stone-300'
              }`}
            >
              <Touchpad className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onOpenSettings}
              title="Меню і Налаштування [Esc]"
              className={`${btnSz} rounded-md bg-slate-950/80 backdrop-blur-md border border-white/14 hover:border-amber-400 flex items-center justify-center text-white shadow-lg`}
            >
              <Menu className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Sleek Compass + Altitude + Nearest Village + GPS Bearing Strip */}
          {hudSettings.showCompass && (
            <div className="px-2.5 py-1 rounded-md bg-slate-950/72 backdrop-blur-md border border-white/10 flex items-center gap-2.5 text-[10px] font-mono-tech text-slate-200 tabular-nums shadow">
              <span className="flex items-center gap-1 text-amber-300 font-bold">
                <Compass className="w-3 h-3" />
                {cardinalLabel} {String(headingDeg).padStart(3, '0')}°
              </span>
              <span className="text-white/20">|</span>
              <span className={altMeters < -2 ? 'text-sky-300 font-bold' : 'text-slate-300'}>
                Вис. {altMeters > 0 ? `+${altMeters}` : altMeters} м
              </span>
              <span className="text-white/20 hidden sm:inline">|</span>
              <span className="text-slate-200 max-w-[130px] truncate hidden sm:inline">
                {telemetry.nearestVillage}
              </span>
              {gpsTarget && gpsRelDeg !== null && (
                <>
                  <span className="text-white/20">|</span>
                  <span className="text-emerald-300 flex items-center gap-1 whitespace-nowrap">
                    <span style={{ display: 'inline-block', transform: `rotate(${gpsRelDeg}deg)` }}>▲</span>
                    {gpsDistKm} км
                  </span>
                </>
              )}
            </div>
          )}

          {/* Quick HUD Customization Popover */}
          {showHudMenu && (
            <div className="absolute top-full mt-1.5 right-0 w-60 rounded-xl bg-slate-950/94 backdrop-blur-md border border-white/15 p-3 shadow-2xl space-y-2 text-[11px] text-slate-100 z-50">
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-semibold text-amber-300">Налаштування HUD</span>
                <button
                  onClick={() => setShowHudMenu(false)}
                  className="text-slate-400 hover:text-white text-[10px]"
                >
                  Закрити
                </button>
              </div>
              {(
                [
                  ['compactMode', 'Компактний режим'],
                  ['showMiniMap', 'Міні-мапа'],
                  ['showCompass', 'Компас і висота'],
                  ['showVitals', 'Шкали стану (їжа/вода)'],
                  ['showQuestGps', 'Завдання та GPS'],
                  ['showFieldInfo', 'Інфо про поле'],
                  ['showHints', 'Підказки клавіш'],
                ] as [keyof HudSettings, string][]
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-2 cursor-pointer select-none">
                  <span className="text-slate-200">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(hudSettings[key])}
                    onChange={(e) => onUpdateHudSettings({ [key]: e.target.checked })}
                    className="accent-amber-400 w-3.5 h-3.5"
                  />
                </label>
              ))}
              <div className="pt-1 border-t border-white/10 space-y-1">
                <div className="flex justify-between text-[10px] font-mono-tech text-slate-300 tabular-nums">
                  <span>Прозорість HUD</span>
                  <span>{hudSettings.opacityPct}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={hudSettings.opacityPct}
                  onChange={(e) => onUpdateHudSettings({ opacityPct: Number(e.target.value) })}
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Compact Quest / GPS / Taxi / Moto Race */}
        <div className="hidden lg:flex flex-col items-end gap-1 max-w-[235px]">
          {telemetry.motoRaceActive && (
            <div className="bg-amber-950/90 border border-amber-400/80 rounded-md px-2.5 py-1 text-right shadow-xl">
              <div className="text-[10px] font-bold text-amber-300 flex items-center justify-end gap-1">
                <Trophy className="w-3 h-3" />
                <span>Чекпоїнт {telemetry.motoRaceCheckpoint}/{telemetry.motoRaceTotalCheckpoints}</span>
              </div>
              <div className="font-mono-tech text-[11px] font-bold text-white tabular-nums">
                {telemetry.motoRaceTimeSec.toFixed(1)} с
              </div>
            </div>
          )}
          {hudSettings.showQuestGps && activeQuest && (
            <div className="bg-slate-950/78 backdrop-blur-md border border-white/12 rounded-md px-2 py-1 text-right">
              <div className="text-[10px] font-semibold text-amber-300 truncate">{activeQuest.title}</div>
              <div className="text-[9px] text-slate-300 truncate">{activeQuest.description}</div>
            </div>
          )}
          {hudSettings.showQuestGps && gpsTarget && gpsDistKm && (
            <div className="bg-slate-950/78 backdrop-blur-md border border-amber-500/35 rounded px-2 py-0.5 text-[10px] text-amber-300 font-mono-tech tabular-nums">
              GPS → {gpsTarget.name} ({gpsDistKm} км)
            </div>
          )}
          {telemetry.taxiActive && telemetry.taxiTargetName && (
            <div className="bg-emerald-950/90 border border-emerald-500/60 rounded px-2 py-0.5 text-[10px] text-emerald-200 font-semibold">
              Таксі: {telemetry.taxiTargetName} (+{telemetry.taxiFare} ₴)
            </div>
          )}
        </div>
      </div>

      {/* CENTER CROSSHAIR & INTERACT PROMPT (On Foot OR First-Person Cab Raycast) */}
      {!telemetry.inVehicle ? (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-white/85 shadow" />
          {telemetry.interactPrompt && (
            <button
              onClick={onInteractClick}
              className="pointer-events-auto absolute mt-16 px-4 py-2 rounded-lg bg-stone-950/92 border border-amber-500/70 text-xs sm:text-sm font-medium text-stone-100 shadow-xl hover:bg-stone-900"
            >
              {telemetry.interactPrompt}
            </button>
          )}
        </div>
      ) : telemetry.cockpitView && telemetry.cabAimAction && telemetry.cabAimLabel ? (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow" />
          <button
            onClick={() => onExecuteCabAction(telemetry.cabAimAction!)}
            className="pointer-events-auto absolute mt-16 px-3.5 py-1.5 rounded-lg bg-stone-950/92 border border-amber-500/80 text-xs font-bold text-amber-200 shadow-xl hover:bg-stone-900"
          >
            {telemetry.cabAimLabel}
          </button>
        </div>
      ) : null}

      {/* WOOD CHOPPING PANEL (Колун) */}
      {!telemetry.inVehicle && telemetry.holdingKolun && (
        <div className="pointer-events-auto fixed right-4 bottom-48 sm:bottom-20 w-64 sm:w-72 rounded-xl bg-stone-950/95 border border-amber-500/70 p-3 shadow-2xl space-y-2.5 z-30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs sm:text-sm">
              <Axe className="w-4 h-4" />
              <span>Колун у руках</span>
            </div>
            <button
              onClick={onDropKolun}
              className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[10px] font-semibold text-stone-200"
            >
              Покласти
            </button>
          </div>

          <div className={`text-[11px] leading-snug ${telemetry.nearChopStump ? 'text-emerald-300' : 'text-stone-300'}`}>
            {telemetry.nearChopStump
              ? 'Пеньок перед вами: замахніться повзунком і вдарте (поліно колеться за 1–3 удари)!'
              : 'Підійдіть до пенька біля дровітні у дворі, щоб розколоти поліно.'}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono-tech tabular-nums">
              <span className="text-stone-300">Замах колуном</span>
              <span
                className={
                  telemetry.kolunWindup >= 75
                    ? 'text-lime-400 font-bold'
                    : telemetry.kolunWindup >= 30
                    ? 'text-amber-300 font-bold'
                    : 'text-stone-400'
                }
              >
                {telemetry.kolunWindup}%{' '}
                {telemetry.kolunWindup >= 75 ? '(сильний)' : telemetry.kolunWindup >= 30 ? '(середній)' : '(слабкий)'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={telemetry.kolunWindup}
              onChange={(e) => onKolunWindup(Number(e.target.value) / 100)}
              onInput={(e) => onKolunWindup(Number((e.target as HTMLInputElement).value) / 100)}
              className="w-full h-3 rounded-lg accent-amber-500 cursor-pointer touch-pan-x"
            />
          </div>

          <button
            onClick={onKolunRelease}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-stone-950 font-bold text-xs sm:text-sm shadow-lg transition-colors"
          >
            ВІДПУСТИТИ КОЛУН (ВДАРИТИ)
          </button>
        </div>
      )}

      {/* CHAINSAW / POWER TOOL PANEL */}
      {!telemetry.inVehicle && heldSpec && (
        <div className="pointer-events-auto fixed right-4 bottom-48 sm:bottom-20 w-68 rounded-xl bg-stone-950/95 border border-orange-500/75 p-3 shadow-2xl space-y-2.5 z-30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-orange-300 font-bold text-xs truncate">
              <Flame className="w-4 h-4 shrink-0" />
              <span className="truncate">{heldSpec.name}</span>
            </div>
            <button
              onClick={() => onEquipTool(null)}
              className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[10px] font-semibold text-stone-200 shrink-0"
            >
              Сховати
            </button>
          </div>

          {heldSpec.powerKind === 'battery' && telemetry.holdingPowerTool && (
            <div className="space-y-1 p-2 rounded-lg bg-stone-900/90 border border-stone-800">
              <div className="flex justify-between items-center text-[10px] font-mono-tech">
                <span className="text-sky-300 flex items-center gap-1">
                  <BatteryCharging className="w-3 h-3" /> АКБ інструмента
                </span>
                <span className={(stats.toolBatteries[telemetry.holdingPowerTool] ?? 100) <= 20 ? 'text-red-400 font-bold animate-pulse' : 'text-sky-200 font-bold'}>
                  {Math.round(stats.toolBatteries[telemetry.holdingPowerTool] ?? 100)}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded bg-stone-800 overflow-hidden">
                <div
                  style={{ width: `${Math.round(stats.toolBatteries[telemetry.holdingPowerTool] ?? 100)}%` }}
                  className={`h-full ${(stats.toolBatteries[telemetry.holdingPowerTool] ?? 100) <= 20 ? 'bg-red-500' : 'bg-sky-400'}`}
                />
              </div>
              {(stats.toolBatteries[telemetry.holdingPowerTool] ?? 100) < 95 && (
                <button
                  onClick={() => onQuickChargeTool(telemetry.holdingPowerTool!)}
                  className="w-full py-1 rounded bg-sky-700 hover:bg-sky-600 text-[10px] font-bold text-white"
                >
                  Зарядити АКБ (від розетки 220В)
                </button>
              )}
            </div>
          )}

          {heldSpec.powerKind === 'petrol' && telemetry.holdingPowerTool && (
            <div className="space-y-1 p-2 rounded-lg bg-stone-900/90 border border-stone-800">
              <div className="flex justify-between items-center text-[10px] font-mono-tech">
                <span className="text-amber-300 flex items-center gap-1">
                  <Fuel className="w-3 h-3" /> Бак (суміш 2Т)
                </span>
                <span className={(stats.toolFuel?.[telemetry.holdingPowerTool] ?? 0) <= 20 ? 'text-red-400 font-bold animate-pulse' : 'text-amber-200 font-bold'}>
                  {Math.round(stats.toolFuel?.[telemetry.holdingPowerTool] ?? 0)}% · {stats.petrol2TMixLiters.toFixed(1)}л
                </span>
              </div>
              <div className="w-full h-1.5 rounded bg-stone-800 overflow-hidden">
                <div
                  style={{ width: `${Math.round(stats.toolFuel?.[telemetry.holdingPowerTool] ?? 0)}%` }}
                  className={`h-full ${(stats.toolFuel?.[telemetry.holdingPowerTool] ?? 0) <= 20 ? 'bg-red-500' : 'bg-amber-400'}`}
                />
              </div>
              {(stats.toolFuel?.[telemetry.holdingPowerTool] ?? 0) < 95 && (
                <button
                  onClick={() => onQuickRefuelTool(telemetry.holdingPowerTool!)}
                  className="w-full py-1 rounded bg-amber-600 hover:bg-amber-500 text-[10px] font-bold text-stone-950"
                >
                  Залити суміш 2Т в бак (0.5 л)
                </button>
              )}
            </div>
          )}

          {isSawHeld ? (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                {heldSpec.powerKind === 'petrol' ? (
                  <button
                    onClick={onPullChainsawCord}
                    className={`py-2 px-2 rounded-lg text-[11px] font-bold border ${
                      telemetry.chainsawStarted
                        ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                        : 'bg-amber-600 hover:bg-amber-500 border-amber-400 text-stone-950'
                    }`}
                  >
                    {telemetry.chainsawStarted ? 'Заведена ✓' : 'Смикнути шнурок'}
                  </button>
                ) : (
                  <div className="py-2 px-2 rounded-lg text-[11px] font-bold border bg-sky-950/70 border-sky-600 text-sky-200 text-center">
                    {heldSpec.powerKind === 'cord_220v' ? 'Живлення 220В' : 'АКБ Готова ✓'}
                  </div>
                )}

                <button
                  onClick={onToggleChainsawAngle}
                  className="py-2 px-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[11px] font-semibold text-stone-100 flex items-center justify-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                  <span>{telemetry.chainsawHorizontal ? '90° Валка' : '0° Розпил'}</span>
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono-tech text-stone-300 tabular-nums">
                  <span>Прогрес валки (тримайте 5 сек)</span>
                  <span className="text-amber-300 font-bold">{Math.round(telemetry.powerToolHoldProgress * 100)}%</span>
                </div>
                <div className="w-full h-2 rounded bg-stone-800 overflow-hidden">
                  <div
                    style={{ width: `${Math.round(telemetry.powerToolHoldProgress * 100)}%` }}
                    className="h-full bg-orange-500 transition-all duration-75"
                  />
                </div>
              </div>

              <button
                onPointerDown={() => onSetPowerToolHolding(true)}
                onPointerUp={() => onSetPowerToolHolding(false)}
                onPointerLeave={() => onSetPowerToolHolding(false)}
                onPointerCancel={() => onSetPowerToolHolding(false)}
                className="w-full py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 active:bg-red-600 text-white font-bold text-xs shadow-lg select-none touch-none"
              >
                УТРИМУЙТЕ ЩОБ ПИЛЯТИ ДЕРЕВО
              </button>
            </>
          ) : heldSpec.kind === 'washer' ? (
            <div className="space-y-2">
              {telemetry.karcherTargetCleanPct !== null && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono-tech text-sky-200">
                    <span>Чистота машини</span>
                    <span>{telemetry.karcherTargetCleanPct}%</span>
                  </div>
                  <div className="w-full h-2 rounded bg-stone-800 overflow-hidden">
                    <div style={{ width: `${telemetry.karcherTargetCleanPct}%` }} className="h-full bg-sky-400" />
                  </div>
                </div>
              )}
              <button
                onPointerDown={() => onSetPowerToolHolding(true)}
                onPointerUp={() => onSetPowerToolHolding(false)}
                onPointerLeave={() => onSetPowerToolHolding(false)}
                onPointerCancel={() => onSetPowerToolHolding(false)}
                className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg select-none touch-none"
              >
                <Droplets className="w-4 h-4" />
                <span>УТРИМУЙТЕ ЩОБ МИТИ ТЕХНІКУ</span>
              </button>
            </div>
          ) : heldSpec.kind === 'brushcutter' ? (
            <div className="space-y-1.5">
              {heldSpec.powerKind === 'petrol' && (
                <button
                  onClick={onPullChainsawCord}
                  className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-bold border ${
                    telemetry.chainsawStarted
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-amber-600 hover:bg-amber-500 border-amber-400 text-stone-950'
                  }`}
                >
                  {telemetry.chainsawStarted ? 'Мотокоса заведена ✓' : 'Смикнути шнурок стартера'}
                </button>
              )}
              {heldSpec.powerKind === 'cord_220v' && (
                <div className="text-[10px] text-sky-300 font-semibold">Живлення від розетки 220В (біля хати)</div>
              )}
              <button
                onPointerDown={() => onSetPowerToolHolding(true)}
                onPointerUp={() => onSetPowerToolHolding(false)}
                onPointerLeave={() => onSetPowerToolHolding(false)}
                onPointerCancel={() => onSetPowerToolHolding(false)}
                className="w-full py-2.5 rounded-lg bg-lime-600 hover:bg-lime-500 text-stone-950 font-bold text-xs shadow-lg select-none touch-none"
              >
                УТРИМУЙТЕ ЩОБ КОСИТИ ТРАВУ
              </button>
            </div>
          ) : (
            <button
              onClick={onUseActiveTool}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg"
            >
              <Hammer className="w-4 h-4" />
              <span>
                {heldSpec.kind === 'shovel'
                  ? 'Відкидати сніг у дворі'
                  : heldSpec.kind === 'broom'
                  ? 'Підмести двір віником'
                  : heldSpec.kind === 'knife'
                  ? 'Вирізати ложку з дерева'
                  : 'Застосувати до техніки'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* BOTTOM BAR */}
      <div className="flex items-end justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {/* < Tractor > Switcher */}
          <div className="h-9 sm:h-10 rounded-md bg-stone-950/90 border border-stone-700 flex items-center overflow-hidden shadow-lg">
            <button
              onClick={() => onSwitchVehicle(-1)}
              title="Попередня техніка"
              className="w-8 h-full flex items-center justify-center hover:bg-stone-800 text-stone-200"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-2 flex items-center gap-1.5 text-amber-400">
              <Tractor className="w-4 h-4" />
              <span className="hidden md:inline text-[11px] font-semibold text-stone-200 max-w-[120px] truncate">
                {telemetry.inVehicle ? telemetry.vehicleName : 'Техніка'}
              </span>
            </div>
            <button
              onClick={() => onSwitchVehicle(1)}
              title="Наступна техніка"
              className="w-8 h-full flex items-center justify-center hover:bg-stone-800 text-stone-200"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Action Icon Strip */}
          <div className="h-9 sm:h-10 rounded-md bg-stone-950/90 border border-stone-700 flex items-center divide-x divide-stone-800 shadow-lg">
            {telemetry.inVehicle && (
              <>
                <button
                  onClick={onToggleCamera}
                  title="Камера [C]"
                  className="w-9 sm:w-10 h-full flex items-center justify-center hover:bg-stone-800 text-stone-200"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <button
                  onClick={onHitchImplement}
                  title="Причепити / Відчепити (або жатку комбайна) [Q]"
                  className={`w-9 sm:w-10 h-full flex items-center justify-center hover:bg-stone-800 ${
                    telemetry.attachedImplementName || telemetry.attachedHeaderName ? 'text-emerald-400' : 'text-stone-300'
                  }`}
                >
                  <Link2 className="w-4 h-4" />
                </button>
                <button
                  onClick={onToggleImplementLower}
                  title="Опустити / Підняти жатку або агрегат [B]"
                  className={`px-2 h-full flex items-center gap-1 hover:bg-stone-800 text-[10px] font-bold ${
                    telemetry.implementLowered ? 'bg-amber-950/80 text-amber-400' : 'text-stone-300'
                  }`}
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{telemetry.implementLowered ? 'Підняти' : 'Опустити'}</span>
                </button>
                <button
                  onClick={onToggleImplementActive}
                  title="Увімкнути / Вимкнути жатку або агрегат [V]"
                  className={`px-2 h-full flex items-center gap-1 hover:bg-stone-800 text-[10px] font-bold ${
                    telemetry.implementActive ? 'bg-emerald-950/80 text-emerald-400' : 'text-stone-300'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{telemetry.implementActive ? 'Вимкн' : 'Увімкн'}</span>
                </button>
                <button
                  onClick={onToggleLights}
                  title="Фари [L]"
                  className={`w-9 sm:w-10 h-full flex items-center justify-center hover:bg-stone-800 ${
                    telemetry.lightsOn ? 'text-yellow-300' : 'text-stone-300'
                  }`}
                >
                  <Lightbulb className="w-4 h-4" />
                </button>
                <button
                  onClick={onToggleLeftBlinker}
                  title="Лівий поворотник"
                  className={`w-8 h-full flex items-center justify-center text-xs font-bold hover:bg-stone-800 ${
                    telemetry.leftBlinker ? 'text-amber-400 animate-pulse' : 'text-stone-400'
                  }`}
                >
                  ◄
                </button>
                <button
                  onClick={onToggleHazardLights}
                  title="Аварійка"
                  className={`w-8 h-full flex items-center justify-center hover:bg-stone-800 ${
                    telemetry.hazardLights ? 'text-red-400 animate-pulse' : 'text-stone-400'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onToggleRightBlinker}
                  title="Правий поворотник"
                  className={`w-8 h-full flex items-center justify-center text-xs font-bold hover:bg-stone-800 ${
                    telemetry.rightBlinker ? 'text-amber-400 animate-pulse' : 'text-stone-400'
                  }`}
                >
                  ►
                </button>
                <button
                  onClick={onHonkHorn}
                  title="Звуковий сигнал [H/J]"
                  className="w-8 h-full flex items-center justify-center hover:bg-stone-800 text-stone-200"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
                {winchOwned && (
                  <button
                    onClick={onActivateWinch}
                    title="Витягнути лебідкою"
                    className="px-2 h-full flex items-center gap-1 hover:bg-stone-800 text-[10px] font-bold text-cyan-300"
                  >
                    <Anchor className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Лебідка</span>
                  </button>
                )}
                {canTaxi && (
                  <button
                    onClick={onToggleTaxi}
                    title="Робота в таксі між селами та районом"
                    className={`px-2 h-full flex items-center gap-1 text-[10px] font-bold ${
                      telemetry.taxiActive ? 'bg-emerald-600 text-white' : 'text-amber-300 hover:bg-stone-800'
                    }`}
                  >
                    <CarFront className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{telemetry.taxiActive ? 'Таксі ✓' : 'Таксі'}</span>
                  </button>
                )}
              </>
            )}
            <button
              onClick={onEnterExitVehicle}
              title="Сісти / Вийти з техніки [F]"
              className="w-9 sm:w-10 h-full flex items-center justify-center hover:bg-stone-800 text-white"
            >
              <LogIn className="w-4 h-4" />
            </button>
          </div>

          {/* Combine FS20 Strip: Бункер [U] + Шнек [O] + Висипати [G] + Компʼютер */}
          {telemetry.inVehicle && telemetry.isCombine && (
            <div className="h-10 rounded-md bg-stone-950/92 border border-amber-500/60 flex items-center divide-x divide-stone-800 shadow-lg">
              <button
                onClick={onToggleCombineHopper}
                title="Відкрити / Закрити бункер комбайна [U]"
                className={`px-2.5 h-full flex items-center gap-1 text-[10px] sm:text-xs font-bold ${
                  telemetry.hopperOpen ? 'bg-amber-600 text-stone-950' : 'text-amber-300 hover:bg-stone-800'
                }`}
              >
                <PackageOpen className="w-3.5 h-3.5" />
                <span>Бункер</span>
              </button>
              <button
                onClick={onToggleCombineAuger}
                title="Висунути / Скласти розвантажувальний шнек [O]"
                className={`px-2.5 h-full flex items-center gap-1 text-[10px] sm:text-xs font-bold ${
                  telemetry.augerExtended ? 'bg-sky-600 text-white' : 'text-sky-300 hover:bg-stone-800'
                }`}
              >
                <span>{telemetry.augerExtended ? 'Шнек ◄' : 'Шнек ►'}</span>
              </button>
              <button
                onClick={onToggleCombineUnload}
                title="Увімкнути / Зупинити висипання пшениці [G]"
                className={`px-2.5 h-full flex items-center gap-1 text-[10px] sm:text-xs font-bold ${
                  telemetry.unloadingActive ? 'bg-lime-500 text-stone-950' : 'text-lime-300 hover:bg-stone-800'
                }`}
              >
                <Wheat className="w-3.5 h-3.5" />
                <span>{telemetry.unloadingActive ? 'Ллється...' : 'Висипати'}</span>
              </button>
              {telemetry.isCombineComputerSupported && (
                <button
                  onClick={onOpenCombineComputer}
                  title="Бортовий сенсорний компʼютер комбайна"
                  className="px-2.5 h-full flex items-center gap-1 text-[10px] sm:text-xs font-bold text-emerald-300 hover:bg-stone-800"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Компʼютер</span>
                </button>
              )}
            </div>
          )}

          {!telemetry.inVehicle && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={onToggleRifle}
                title="Полювання (Зброя / Приціл)"
                className={`h-9 sm:h-10 px-2.5 rounded-md border flex items-center gap-1.5 text-xs font-bold shadow-lg ${
                  telemetry.holdingRifle
                    ? 'bg-red-600 border-red-400 text-white'
                    : 'bg-stone-950/90 border-stone-700 text-stone-200 hover:border-amber-500'
                }`}
              >
                <Crosshair className="w-4 h-4" />
                <span className="hidden sm:inline">Охота</span>
              </button>

              {/* 1-9 & ◄ ► Tool Selector (paged for all owned tools) */}
              {(() => {
                const allSelectable = stats.toolsOwned.filter((tid) => TOOLS_CATALOG[tid]?.kind !== 'hand');
                const activeIdx = activeToolId ? allSelectable.indexOf(activeToolId) : -1;
                const page = activeIdx >= 0 ? Math.floor(activeIdx / 9) : 0;
                const totalPages = Math.max(1, Math.ceil(allSelectable.length / 9));
                const visibleTools = allSelectable.slice(page * 9, page * 9 + 9);
                return (
                  <div className="h-9 sm:h-10 rounded-md bg-stone-950/90 border border-stone-700 flex items-center divide-x divide-stone-800 shadow-lg">
                    <button
                      onClick={() => onSwitchToolStep(-1)}
                      title="Попередній інструмент [◄]"
                      className="w-7 h-full flex items-center justify-center hover:bg-stone-800 text-stone-300"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    {visibleTools.map((tid, idx) => {
                      const spec = TOOLS_CATALOG[tid];
                      const active = activeToolId === tid;
                      return (
                        <button
                          key={tid}
                          onClick={() => onEquipTool(active ? null : tid)}
                          title={`[${idx + 1}] ${spec.name}`}
                          className={`h-full px-2 flex items-center gap-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-amber-500 text-stone-950'
                              : 'text-stone-200 hover:bg-stone-800'
                          }`}
                        >
                          <span className="text-[9px] font-mono-tech opacity-75">{idx + 1}</span>
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: spec.color }} />
                          <span className="max-w-[66px] truncate hidden sm:inline">{spec.brand}</span>
                        </button>
                      );
                    })}
                    {totalPages > 1 && (
                      <span className="px-1.5 text-[9px] font-mono-tech text-stone-400">
                        {page + 1}/{totalPages}
                      </span>
                    )}
                    <button
                      onClick={() => onSwitchToolStep(1)}
                      title="Наступний інструмент [►]"
                      className="w-7 h-full flex items-center justify-center hover:bg-stone-800 text-stone-300"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })()}

              {hudSettings.showVitals && (
                <div className="hidden xl:flex items-center gap-2 h-8 px-2.5 rounded-md bg-slate-950/78 backdrop-blur-md border border-white/10 text-[10px] font-mono-tech text-slate-300 tabular-nums">
                  <span>Їжа <strong className={stats.hunger < 25 ? 'text-red-400' : 'text-white'}>{Math.round(stats.hunger)}%</strong></span>
                  <span className="text-white/20">·</span>
                  <span>Вода <strong className={stats.thirst < 25 ? 'text-red-400' : 'text-sky-300'}>{Math.round(stats.thirst)}%</strong></span>
                  <span className="text-white/20">·</span>
                  <span>Сил <strong className={stats.stamina < 25 ? 'text-amber-300' : 'text-lime-300'}>{Math.round(stats.stamina)}%</strong></span>
                  <span className="text-white/20">·</span>
                  <span>Наст <strong className="text-emerald-300">{Math.round(stats.mood)}%</strong></span>
                  <span className="text-white/20">·</span>
                  <span className="text-amber-200">{CROP_CATALOG[stats.selectedSeedCrop]?.name || 'Пшениця'}</span>
                </div>
              )}
            </div>
          )}

          {/* Compact Vitals strip inside vehicle too when enabled */}
          {telemetry.inVehicle && hudSettings.showVitals && (
            <div className="hidden xl:flex items-center gap-2 h-8 px-2.5 rounded-md bg-slate-950/76 backdrop-blur-md border border-white/10 text-[10px] font-mono-tech text-slate-300 tabular-nums">
              <span>Їжа <strong className={stats.hunger < 25 ? 'text-red-400' : 'text-white'}>{Math.round(stats.hunger)}%</strong></span>
              <span className="text-white/20">·</span>
              <span>Вода <strong className={stats.thirst < 25 ? 'text-red-400' : 'text-sky-300'}>{Math.round(stats.thirst)}%</strong></span>
              <span className="text-white/20">·</span>
              <span>Сил <strong className="text-lime-300">{Math.round(stats.stamina)}%</strong></span>
            </div>
          )}
        </div>

        {/* Bottom-Right: FIELD INFO + Compact Vehicle Dashboard */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 relative z-20">
          {hudSettings.showFieldInfo && telemetry.fieldInfo && (
            <div className={`${compact ? 'w-52' : 'w-56 sm:w-60'} bg-slate-950/84 backdrop-blur-md border border-white/14 rounded-md overflow-hidden shadow-xl text-[10px]`}>
              <div className="px-2 py-0.5 bg-white/5 border-b border-white/10 font-bold tracking-wide text-slate-200">
                ПОЛЕ · {telemetry.fieldInfo.ownership}
              </div>
              <div className="p-2 space-y-0.5">
                <div className="flex justify-between text-amber-300 font-semibold">
                  <span>Культура</span>
                  <span>{telemetry.fieldInfo.cropLabel}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Родючість</span>
                  <span className="font-mono-tech tabular-nums">{telemetry.fieldInfo.soilHealth}%</span>
                </div>
                {telemetry.fieldInfo.workProgress > 0 && (
                  <div className="pt-0.5 space-y-0.5">
                    <div className="flex justify-between text-[9px] text-lime-300 font-mono-tech tabular-nums">
                      <span>Прогрес</span>
                      <span>{Math.round(telemetry.fieldInfo.workProgress)}%</span>
                    </div>
                    <div className="w-full h-1 rounded bg-white/10 overflow-hidden">
                      <div style={{ width: `${telemetry.fieldInfo.workProgress}%` }} className="h-full bg-lime-400" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {telemetry.inVehicle && (
            <div className={`${compact ? 'w-60 sm:w-64 p-2' : 'w-64 sm:w-72 p-2.5'} bg-slate-950/86 backdrop-blur-md border border-white/14 rounded-md shadow-xl`}>
              <div className="flex items-center justify-between mb-1 gap-1.5">
                <span className="text-[11px] font-semibold text-stone-100 truncate">{telemetry.vehicleName}</span>
                <span className="text-[9px] font-mono-tech text-slate-400 tabular-nums shrink-0">
                  Стан {telemetry.vehicleHealth}%
                </span>
              </div>

              <div className="flex items-baseline justify-between mb-1">
                <div className="flex items-baseline gap-1">
                  <span className={`font-display ${compact ? 'text-2xl' : 'text-2xl sm:text-3xl'} font-bold text-white tabular-nums leading-none`}>
                    {telemetry.speedKmh}
                  </span>
                  <span className="text-[10px] text-slate-400">км/год</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {controlMode === 'arcade' ? (
                    <div className="flex items-center gap-0.5 bg-black/50 border border-white/12 rounded p-0.5">
                      {(['R', 'N', 'D'] as AutoGearMode[]).map((m) => (
                        <button
                          key={m}
                          onClick={() => onSetAutoGear(m)}
                          title={`Режим АКПП ${m}`}
                          className={`px-1.5 py-0.5 rounded font-mono-tech text-[10px] font-bold transition-colors ${
                            telemetry.autoGear === m
                              ? m === 'R'
                                ? 'bg-red-600 text-white'
                                : m === 'D'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-amber-500 text-stone-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {m === 'D' && telemetry.autoGear === 'D' && telemetry.gear > 0 ? `D${telemetry.gear}` : m}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-right">
                      <div className="text-[8px] text-slate-400">КПП</div>
                      <div className="font-mono-tech text-sm font-bold text-amber-400 leading-none">{gearLabel}</div>
                    </div>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                      if (!telemetry.engineOn) {
                        startedHoldRef.current = true;
                        onIgnitionHold(true);
                      } else {
                        startedHoldRef.current = false;
                      }
                    }}
                    onPointerUp={(e) => {
                      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                      onIgnitionHold(false);
                    }}
                    onPointerCancel={() => {
                      startedHoldRef.current = false;
                      onIgnitionHold(false);
                    }}
                    onClick={() => {
                      if (startedHoldRef.current) {
                        startedHoldRef.current = false;
                        return;
                      }
                      if (telemetry.engineOn) onToggleIgnition();
                    }}
                    title={telemetry.engineOn ? 'Заглушити двигун [I]' : 'Утримуйте [I] ~1 с щоб завести мотор'}
                    className={`relative overflow-hidden px-2 py-1 rounded-md border flex items-center gap-1 transition-colors select-none touch-none ${
                      telemetry.engineOn
                        ? 'bg-lime-950/75 border-lime-500/70 text-lime-300 hover:bg-lime-900/80'
                        : telemetry.ignitionHoldProgress > 0
                        ? 'bg-amber-600/90 border-amber-300 text-slate-950'
                        : 'bg-amber-950/90 border-amber-500 text-amber-200 hover:bg-amber-900/90'
                    }`}
                  >
                    {!telemetry.engineOn && telemetry.ignitionHoldProgress > 0 && (
                      <div
                        style={{ width: `${Math.round(telemetry.ignitionHoldProgress * 100)}%` }}
                        className="absolute inset-y-0 left-0 bg-amber-300/45 pointer-events-none"
                      />
                    )}
                    <KeyRound className="w-3.5 h-3.5 relative z-10" />
                    <div className="text-left leading-tight relative z-10">
                      <div className="text-[8px] opacity-85">
                        {telemetry.engineOn
                          ? 'МОТОР'
                          : telemetry.ignitionHoldProgress > 0
                          ? 'ЗАПУСК...'
                          : 'ПУСК'}
                      </div>
                      <div className="font-mono-tech text-[10px] font-bold tabular-nums">
                        {telemetry.engineOn ? telemetry.rpm : telemetry.accOn ? 'ACC' : 'ВИМК'}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="w-full h-1 bg-white/10 rounded overflow-hidden mb-1.5">
                <div
                  style={{ width: `${rpmPct}%` }}
                  className={`h-full transition-all duration-75 ${rpmPct > 85 ? 'bg-red-500' : 'bg-amber-400'}`}
                />
              </div>

              {/* 12V Electrics Row: ACC + Headlights + Cabin Light + Wipers + Electric Window */}
              <div className="mb-1.5 flex flex-wrap items-center gap-1 text-[9px] font-mono-tech">
                <button
                  onClick={onToggleAcc}
                  title="Запалювання ACC 12В (працює без мотора) [Y]"
                  className={`px-1.5 py-0.5 rounded border flex items-center gap-0.5 font-bold transition-colors ${
                    telemetry.accOn || telemetry.engineOn
                      ? 'bg-amber-500 border-amber-300 text-slate-950'
                      : 'bg-black/40 border-white/15 text-slate-300 hover:border-amber-400'
                  }`}
                >
                  <Zap className="w-2.5 h-2.5" />
                  ACC
                </button>
                <button
                  onClick={onToggleLights}
                  title="Фари [L]"
                  className={`px-1.5 py-0.5 rounded border flex items-center gap-0.5 font-bold transition-colors ${
                    telemetry.lightsOn
                      ? 'bg-yellow-300 border-yellow-200 text-slate-950'
                      : 'bg-black/40 border-white/15 text-slate-300 hover:border-yellow-300'
                  }`}
                >
                  <Lightbulb className="w-2.5 h-2.5" />
                  Фари
                </button>
                <button
                  onClick={onToggleCabinLight}
                  title="Світло в салоні [,]"
                  className={`px-1.5 py-0.5 rounded border font-bold transition-colors ${
                    telemetry.cabinLightOn
                      ? 'bg-amber-200 border-amber-100 text-slate-950'
                      : 'bg-black/40 border-white/15 text-slate-300 hover:border-amber-300'
                  }`}
                >
                  Салон
                </button>
                {telemetry.vehicleCategory !== 'moto' && telemetry.vehicleCategory !== 'motoblock' && (
                  <button
                    onClick={onToggleWipers}
                    title="Дворніки [N]"
                    className={`px-1.5 py-0.5 rounded border font-bold transition-colors ${
                      telemetry.wipersOn
                        ? 'bg-sky-500 border-sky-300 text-slate-950'
                        : 'bg-black/40 border-white/15 text-slate-300 hover:border-sky-400'
                    }`}
                  >
                    Дворн.
                  </button>
                )}
                {telemetry.hasElectricWindows && (
                  <button
                    onClick={onToggleCarWindow}
                    title="Електросклопідйомник [.]"
                    className={`px-1.5 py-0.5 rounded border flex items-center gap-0.5 font-bold transition-colors ${
                      telemetry.carWindowOpen
                        ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                        : 'bg-black/40 border-white/15 text-slate-300 hover:border-emerald-400'
                    }`}
                  >
                    <PanelTopOpen className="w-2.5 h-2.5" />
                    {telemetry.carWindowOpen ? 'Вікно ↓' : 'Вікно'}
                  </button>
                )}
              </div>

              {/* Drivetrain (FWD / RWD / 4x4) & Diflock */}
              {(telemetry.availableDriveModes.length > 1 || telemetry.hasDifflock) && (
                <div className="mb-1.5 flex items-center justify-between gap-1 text-[9px]">
                  <div className="flex items-center gap-1">
                    {telemetry.availableDriveModes.length > 1 ? (
                      telemetry.availableDriveModes.map((dm) => (
                        <button
                          key={dm}
                          onClick={() => onSetDriveMode(dm)}
                          title="Перемкнути привід [X]"
                          className={`px-1.5 py-0.5 rounded border font-mono-tech font-bold transition-colors ${
                            telemetry.driveMode === dm
                              ? dm === '4x4'
                                ? 'bg-sky-600 border-sky-400 text-white'
                                : 'bg-amber-500 border-amber-300 text-stone-950'
                              : 'bg-black/40 border-white/15 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          {dm === 'FWD' ? 'Перед' : dm === 'RWD' ? 'Зад' : '4×4'}
                        </button>
                      ))
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-black/40 border border-white/12 font-mono-tech text-slate-300">
                        {telemetry.driveMode === 'FWD' ? 'Передній' : telemetry.driveMode === '4x4' ? '4×4' : 'Задній'}
                      </span>
                    )}
                  </div>
                  {telemetry.hasDifflock && (
                    <button
                      onClick={onToggleDifflock}
                      title="Блокування диференціала [J]"
                      className={`px-1.5 py-0.5 rounded border font-mono-tech font-bold transition-colors ${
                        telemetry.difflock
                          ? 'bg-amber-600 border-amber-300 text-stone-950'
                          : 'bg-black/40 border-white/15 text-slate-300 hover:border-amber-500'
                      }`}
                    >
                      Diflock {telemetry.difflock ? 'ВКЛ' : 'ВИМК'}
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between text-[9px] text-slate-300 font-mono-tech tabular-nums">
                <span>
                  Бак {telemetry.fuel.toFixed(1)}/{telemetry.fuelMax}л ({fuelPct}%)
                </span>
                <div className="flex items-center gap-1">
                  {controlMode === 'simulator' && telemetry.clutch > 0 && (
                    <span className="px-1 rounded bg-amber-500 text-stone-950 font-bold">ЗЧЕПЛ</span>
                  )}
                  {telemetry.wheelSlip && (
                    <span className="px-1 rounded bg-red-600 text-white font-bold">БУКС</span>
                  )}
                  {throttleStyle === 'slider' ? (
                    <span className="text-amber-300 font-bold">
                      {telemetry.throttlePct > 0 ? `+${telemetry.throttlePct}%` : `${telemetry.throttlePct}%`}
                    </span>
                  ) : (
                    telemetry.handbrake && <span className="text-red-400 font-bold">РУЧН</span>
                  )}
                </div>
              </div>

              <div className="mt-0.5 flex items-center justify-between text-[9px] font-mono-tech text-slate-300 tabular-nums gap-1">
                <span className={telemetry.engineTemp >= 104 ? 'text-red-400 font-bold' : ''}>
                  {Math.round(telemetry.engineTemp)}°C
                </span>
                <span className={telemetry.batteryHealth <= 18 ? 'text-red-400 font-bold' : telemetry.batteryHealth <= 40 ? 'text-amber-300' : 'text-lime-300'}>
                  АКБ {telemetry.batteryHealth}%
                </span>
                <span>Ол.{Math.round(telemetry.oilLevel)}%</span>
                <span className="text-sky-300 truncate">{TIRE_TYPE_LABELS[telemetry.tireType]?.split(' ')[0]}</span>
              </div>

              {telemetry.engineOn && telemetry.engineWarmupSecLeft > 0 && (
                <div className="mt-1 space-y-0.5">
                  <div className="flex items-center justify-between text-[9px] font-mono-tech tabular-nums">
                    <span className="text-amber-300">Прогрів</span>
                    <span className="text-amber-200 font-bold">
                      {telemetry.engineWarmupSecLeft}/{telemetry.engineWarmupTotalSec} с
                    </span>
                  </div>
                  <div className="w-full h-1 bg-white/10 rounded overflow-hidden">
                    <div
                      style={{
                        width: `${Math.round(
                          ((telemetry.engineWarmupTotalSec - telemetry.engineWarmupSecLeft) /
                            Math.max(1, telemetry.engineWarmupTotalSec)) *
                            100
                        )}%`,
                      }}
                      className="h-full bg-orange-400 transition-all duration-200"
                    />
                  </div>
                </div>
              )}

              {(telemetry.isCombine || telemetry.attachedImplementName) && (
                <div className="mt-1 pt-1 border-t border-white/10 space-y-0.5 text-[9px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-emerald-300 truncate">
                      {telemetry.isCombine
                        ? telemetry.attachedHeaderName || 'Жатку відчеплено [Q]'
                        : telemetry.attachedImplementName}
                    </span>
                    <span className="font-semibold shrink-0">
                      <span className={telemetry.implementLowered ? 'text-amber-400' : 'text-slate-400'}>
                        {telemetry.implementLowered ? 'Опущ.' : 'Підн.'}
                      </span>
                      {' · '}
                      <span className={telemetry.implementActive ? 'text-lime-400' : 'text-slate-400'}>
                        {telemetry.implementActive ? 'Увімк' : 'Вимк'}
                      </span>
                    </span>
                  </div>
                  {telemetry.isCombine && (
                    <div className="flex items-center justify-between font-mono-tech text-amber-300 tabular-nums">
                      <span>Бункер: {telemetry.hopperOpen ? 'ВІДКР' : 'ЗАКР'}</span>
                      <span>
                        {telemetry.cargoFill.toFixed(1)}/{telemetry.cargoMax.toFixed(1)} т
                      </span>
                    </div>
                  )}
                </div>
              )}

              {hudSettings.showHints && (
                <div className="mt-1 text-[8px] text-slate-400 flex flex-wrap gap-x-1.5 leading-tight">
                  <span>[I] Мотор</span>
                  <span>[Y] ACC</span>
                  <span>[L] Фари</span>
                  <span>[N] Дворн</span>
                  {telemetry.hasElectricWindows && <span>[.] Вікно</span>}
                  <span>[R/Z] КПП</span>
                  {telemetry.availableDriveModes.length > 1 && <span>[X] Привід</span>}
                  {telemetry.hasDifflock && <span>[J] Diflock</span>}
                  <span>[Q/B/V] Агр.</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
