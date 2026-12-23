import React, { useState } from 'react';
import { Crosshair, Eye, EyeOff, RotateCw, Shield, Target, Wind, X } from 'lucide-react';
import { HuntingRifleId, ScopeOptionId, TelemetrySnapshot } from '../game/types';
import { HUNTING_RIFLES, SCOPE_LABELS } from '../game/worldData';

interface HuntingOverlayProps {
  telemetry: TelemetrySnapshot;
  ownedRifles: HuntingRifleId[];
  dovetailOwned: boolean;
  suppressorOwned?: boolean;
  bipodOwned?: boolean;
  dovetailMounted?: boolean;
  suppressorMounted?: boolean;
  bipodMounted?: boolean;
  equippedScope: ScopeOptionId;
  onSelectWeapon: (id: HuntingRifleId, scope: ScopeOptionId) => void;
  onToggleAttachment?: (kind: 'dovetail' | 'suppressor' | 'bipod') => void;
  onCycleZoom: () => void;
  onReload?: () => void;
  onSetBreathHold: (active: boolean) => void;
  onFireShot: () => void;
  onHolsterRifle: () => void;
}

const SHORT_NAMES: Record<HuntingRifleId, string> = {
  toz34: 'ТОЗ-34',
  bow: 'Лук Bear',
  sks: 'СКС 7.62',
  aksu: 'АКС-74У',
  ak74: 'АК-74',
  saiga: 'Сайга-МК',
  ar15: 'AR-15',
  scar: 'SCAR-H',
  mosin: 'Мосіна',
  savage308: 'Savage .308',
};

const FIRE_MODE_LABELS: Record<string, string> = {
  double: 'Двостволка',
  bolt: 'Болтова',
  semi: 'Напівавтомат',
  bow: 'Лук',
};

export const HuntingOverlay: React.FC<HuntingOverlayProps> = ({
  telemetry,
  ownedRifles,
  dovetailOwned,
  suppressorOwned,
  bipodOwned,
  dovetailMounted,
  suppressorMounted,
  bipodMounted,
  equippedScope,
  onSelectWeapon,
  onToggleAttachment,
  onCycleZoom,
  onReload,
  onSetBreathHold,
  onFireShot,
  onHolsterRifle,
}) => {
  // Weapon HUD panel is hidden by default ("сховай ХУд зброї") until player toggles it open
  const [hudExpanded, setHudExpanded] = useState(false);

  if (!telemetry.holdingRifle || telemetry.inVehicle) return null;

  const rifle = HUNTING_RIFLES[telemetry.rifleId] || HUNTING_RIFLES.toz34;
  const arsenal: HuntingRifleId[] = ownedRifles.length > 0 ? ownedRifles : ['toz34'];
  const scoped = telemetry.scopeZoom > 1;
  const ironAiming = !scoped && telemetry.aiming;
  const steps = rifle.zoomSteps;
  const nextZoom = steps[(steps.indexOf(telemetry.scopeZoom) + 1) % steps.length] || 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Optical Scope / Holo Overlay */}
      {scoped && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div
            style={{
              background:
                'radial-gradient(circle at center, rgba(0,0,0,0) 31%, rgba(0,0,0,0.68) 38%, rgba(5,5,5,0.97) 48%)',
            }}
            className="absolute inset-0"
          />

          <svg viewBox="0 0 400 400" className="relative w-[min(78vw,78vh)] h-[min(78vw,78vh)]">
            <circle cx="200" cy="200" r="186" fill="none" stroke="#1c1917" strokeWidth="8" />
            <circle cx="200" cy="200" r="181" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />

            <line x1="16" y1="200" x2="132" y2="200" stroke="#09090b" strokeWidth="3.2" />
            <line x1="268" y1="200" x2="384" y2="200" stroke="#09090b" strokeWidth="3.2" />
            <line x1="200" y1="16" x2="200" y2="132" stroke="#09090b" strokeWidth="3.2" />
            <line x1="200" y1="268" x2="200" y2="384" stroke="#09090b" strokeWidth="3.2" />

            <line x1="132" y1="200" x2="268" y2="200" stroke="rgba(24,24,27,0.9)" strokeWidth="1" />
            <line x1="200" y1="132" x2="200" y2="268" stroke="rgba(24,24,27,0.9)" strokeWidth="1" />
            {[-48, -32, -16, 16, 32, 48].map((off) => (
              <React.Fragment key={off}>
                <circle cx={200 + off} cy="200" r="1.7" fill="#09090b" />
                <circle cx="200" cy={200 + off} r="1.7" fill="#09090b" />
              </React.Fragment>
            ))}

            <circle
              cx="200"
              cy="200"
              r="2.4"
              fill={telemetry.scopeTargetVital ? '#ef4444' : telemetry.scopeTargetName ? '#f59e0b' : '#22c55e'}
            />
          </svg>

          <div className="fixed top-20 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-stone-950/90 border border-stone-700 text-xs font-mono-tech text-stone-100">
            <span className="text-stone-300 font-semibold">{rifle.name}</span>
            <span className="text-stone-600">|</span>
            <span className="text-amber-400 font-bold">Зум ×{telemetry.scopeZoom}</span>
            <span className="text-stone-600">|</span>
            <span className="flex items-center gap-1 tabular-nums">
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              {telemetry.scopeRangeM > 0 ? `${telemetry.scopeRangeM} м` : '--- м'}
            </span>
            <span className="text-stone-600">|</span>
            <span className="flex items-center gap-1 text-sky-300 tabular-nums">
              <Wind className="w-3.5 h-3.5" />
              {telemetry.scopeWindMs.toFixed(1)} м/с
            </span>
            {telemetry.scopeTargetName && (
              <>
                <span className="text-stone-600">|</span>
                <span className={telemetry.scopeTargetVital ? 'text-red-400 font-bold' : 'text-amber-300 font-semibold'}>
                  {telemetry.scopeTargetName} {telemetry.scopeTargetVital ? '(УБІЙНА ЗОНА!)' : ''}
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Iron-Sight Front Post Reticle when aiming down iron sights (мушка) */}
      {ironAiming && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
          <svg viewBox="0 0 120 120" className="w-24 h-24 opacity-85">
            <path d="M 38 64 L 52 64 L 52 54 M 68 54 L 68 64 L 82 64" stroke="#1c1917" strokeWidth="3.5" fill="none" />
            <line x1="60" y1="68" x2="60" y2="57" stroke="#1c1917" strokeWidth="2.8" />
            <circle cx="60" cy="57" r="1.8" fill={telemetry.scopeTargetVital ? '#ef4444' : '#f59e0b'} />
          </svg>
        </div>
      )}

      {/* Reload indicator */}
      {telemetry.reloading && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-stone-950/90 border border-amber-500 text-xs font-mono-tech text-amber-300">
          Перезарядка: {Math.round(telemetry.reloadProgress * 100)}%
        </div>
      )}

      {/* Compact minimal pill when Weapon HUD is hidden */}
      <div className="pointer-events-auto fixed right-3 sm:right-5 bottom-24 flex flex-col items-end gap-2">
        {!hudExpanded ? (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-950/88 border border-stone-700 shadow-xl">
            <span className="text-[11px] font-bold text-amber-300">{SHORT_NAMES[telemetry.rifleId] || rifle.name}</span>
            <span className="text-[11px] font-mono-tech text-stone-200 tabular-nums">
              {telemetry.ammoLoaded}/{telemetry.ammoMagSize} ({telemetry.ammoReserve})
            </span>
            <button
              onClick={onCycleZoom}
              title="Прицілитись у мушку / оптику [ПКМ]"
              className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[10px] font-bold text-sky-300"
            >
              Мушка
            </button>
            {onReload && (
              <button
                onClick={onReload}
                title="Перезарядити [R]"
                className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[10px] font-bold text-amber-300"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            )}
            <button
              onClick={onFireShot}
              className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-[10px] font-bold text-white"
            >
              Постріл
            </button>
            <button
              onClick={() => setHudExpanded(true)}
              className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[10px] font-semibold text-stone-200"
            >
              Обвіси
            </button>
            <button onClick={onHolsterRifle} title="Сховати зброю" className="p-1 rounded hover:bg-stone-800 text-stone-400">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="w-72 rounded-xl bg-stone-950/94 border border-stone-700 p-3 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 truncate">
                <Crosshair className="w-4 h-4 shrink-0" />
                <span className="truncate">{rifle.name}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setHudExpanded(false)}
                  className="px-2 py-0.5 rounded bg-stone-800 text-[10px] text-stone-300 hover:text-white"
                >
                  Згорнути
                </button>
                <button onClick={onHolsterRifle} title="Сховати зброю" className="p-1 rounded hover:bg-stone-800 text-stone-300">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] text-stone-400 font-semibold">
                Арсенал (купівля лише в «Степ-Охота») · Патрони: {telemetry.ammoLoaded}/{telemetry.ammoMagSize} (резерв {telemetry.ammoReserve})
              </div>
              <div className="grid grid-cols-2 gap-1 max-h-24 overflow-y-auto pr-0.5">
                {arsenal.map((rid) => {
                  const active = rid === telemetry.rifleId;
                  return (
                    <button
                      key={rid}
                      onClick={() => onSelectWeapon(rid, equippedScope)}
                      className={`px-2 py-1 rounded text-[10px] font-bold border text-left truncate ${
                        active
                          ? 'bg-amber-500 text-stone-950 border-amber-300'
                          : 'bg-stone-900 hover:bg-stone-800 text-stone-200 border-stone-700'
                      }`}
                    >
                      {SHORT_NAMES[rid] || rid}
                    </button>
                  );
                })}
              </div>
              <div className="text-[10px] text-stone-400 leading-tight">
                {rifle.caliber} · {FIRE_MODE_LABELS[rifle.fireMode]} · до {rifle.maxRangeM} м
              </div>
            </div>

            {/* Приціл та обвіси (інвентар прямо на зброї) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-stone-400">
                <span>Приціл та обвіси:</span>
                {rifle.requiresDovetailMount && !dovetailOwned && (
                  <span className="text-red-400">Потрібен «ластівчин хвіст»</span>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {rifle.availableScopes.map((sc) => {
                  const locked = sc !== 'iron' && !!rifle.requiresDovetailMount && (!dovetailOwned || !dovetailMounted);
                  const active = equippedScope === sc;
                  return (
                    <button
                      key={sc}
                      disabled={locked}
                      onClick={() => onSelectWeapon(telemetry.rifleId, sc)}
                      title={SCOPE_LABELS[sc]}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        active
                          ? 'bg-sky-600 text-white border-sky-400'
                          : 'bg-stone-900 text-stone-300 border-stone-700 hover:border-stone-500'
                      } disabled:opacity-40`}
                    >
                      {sc === 'iron' ? 'Мушка' : sc === 'holo' ? 'Колім' : sc}
                    </button>
                  );
                })}
              </div>

              {onToggleAttachment && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {dovetailOwned && (
                    <button
                      onClick={() => onToggleAttachment('dovetail')}
                      className={`px-2 py-0.5 rounded text-[10px] border flex items-center gap-1 ${
                        dovetailMounted ? 'bg-lime-700/80 border-lime-500 text-white' : 'bg-stone-900 border-stone-700 text-stone-400'
                      }`}
                    >
                      <Shield className="w-3 h-3" /> Планка
                    </button>
                  )}
                  {suppressorOwned && (
                    <button
                      onClick={() => onToggleAttachment('suppressor')}
                      className={`px-2 py-0.5 rounded text-[10px] border ${
                        suppressorMounted ? 'bg-lime-700/80 border-lime-500 text-white' : 'bg-stone-900 border-stone-700 text-stone-400'
                      }`}
                    >
                      Глушник
                    </button>
                  )}
                  {bipodOwned && (
                    <button
                      onClick={() => onToggleAttachment('bipod')}
                      className={`px-2 py-0.5 rounded text-[10px] border ${
                        bipodMounted ? 'bg-lime-700/80 border-lime-500 text-white' : 'bg-stone-900 border-stone-700 text-stone-400'
                      }`}
                    >
                      Сошки
                    </button>
                  )}
                </div>
              )}
            </div>

            {telemetry.scopeTargetName && (
              <div
                className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                  telemetry.scopeTargetVital
                    ? 'bg-red-950/70 border-red-600 text-red-200'
                    : 'bg-amber-950/60 border-amber-700 text-amber-200'
                }`}
              >
                На мушці: {telemetry.scopeTargetName} ({telemetry.scopeRangeM} м)
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={onCycleZoom}
                className={`py-2 px-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 border ${
                  scoped || ironAiming
                    ? 'bg-amber-500 text-stone-950 border-amber-300'
                    : 'bg-stone-800 hover:bg-stone-700 text-stone-100 border-stone-600'
                }`}
              >
                {scoped ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{nextZoom > 1 ? `×${nextZoom}` : 'Мушка'}</span>
              </button>

              {onReload && (
                <button
                  onClick={onReload}
                  className="py-2 px-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[11px] font-semibold text-amber-200 flex items-center justify-center gap-1"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>Заряд</span>
                </button>
              )}

              <button
                onPointerDown={() => onSetBreathHold(true)}
                onPointerUp={() => onSetBreathHold(false)}
                onPointerLeave={() => onSetBreathHold(false)}
                onPointerCancel={() => onSetBreathHold(false)}
                className="py-2 px-1.5 rounded-lg bg-sky-900/70 hover:bg-sky-800 border border-sky-600/60 text-[11px] font-semibold text-sky-100 select-none"
              >
                Подих
              </button>
            </div>

            <button
              onClick={onFireShot}
              className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-bold text-xs shadow-lg"
            >
              ПОСТРІЛ
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
