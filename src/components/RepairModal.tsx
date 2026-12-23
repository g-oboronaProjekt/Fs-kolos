import React, { useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Droplets,
  Filter,
  Fuel,
  Gauge,
  Paintbrush,
  RefreshCw,
  Settings,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { OilChangeStep, PlayerStats, TireType, ToolId, VehicleInstance, VehicleModificationId, VehiclePartId } from '../game/types';
import { doesToolRepairPart, getCompatibleVehicleMods, TIRE_TYPE_LABELS, TOOLS_CATALOG, VEHICLE_CATALOG, VEHICLE_COLOR_OPTIONS } from '../game/worldData';

interface RepairModalProps {
  vehicle: VehicleInstance;
  stats: PlayerStats;
  initialTab?: 'parts' | 'oil' | 'tires' | 'tools' | 'tuning';
  onClose: () => void;
  onToggleHood: (uid: string) => void;
  onRepairPart: (uid: string, partId: VehiclePartId, tool: ToolId) => void;
  onToggleInstallPart: (uid: string, partId: VehiclePartId, tool: ToolId) => void;
  onRefuelCanister: (uid: string) => void;
  onHireMechanic: (uid: string) => void;
  onOilStepAction: (uid: string, action: 'advance' | 'reset') => void;
  onServiceFluidOrFilter: (
    uid: string,
    kind:
      | 'top_oil'
      | 'top_coolant'
      | 'top_washer'
      | 'swap_air_filter'
      | 'swap_fuel_filter'
      | 'swap_battery'
      | 'buy_swap_battery'
      | 'buy_winch'
      | 'set_tire',
    tireType?: TireType
  ) => void;
  onDisposeWasteOil: () => void;
  onPowerToolService: (
    action:
      | 'charge_all'
      | 'charge_one'
      | 'mix_2t'
      | 'pour_petrol_from_canister'
      | 'refuel_tool'
      | 'sharpen_saw'
      | 'oil_saw'
      | 'toggle_reverse'
      | 'toggle_speed',
    toolId?: ToolId
  ) => void;
  onPaintVehicle?: (uid: string, hexColor: string, cost: number, colorName: string) => void;
  onToggleVehicleMod?: (uid: string, modId: VehicleModificationId) => void;
}

const OIL_STEPS_ORDER: { id: OilChangeStep; title: string; actionLabel: string }[] = [
  { id: 'idle', title: '1. Початок ТО (відкрити капот)', actionLabel: 'Відкрити капот і почати ТО' },
  { id: 'hood_open', title: '2. Підготувати ємність для відпрацьованого масла', actionLabel: 'Підставити ємність для зливу' },
  { id: 'pan_ready', title: '3. Піддомкратити машину домкратом', actionLabel: 'Підняти авто домкратом' },
  { id: 'jacked', title: '4. Залізти під машину з набором ключів', actionLabel: 'Залізти під машину' },
  { id: 'under_car', title: '5. Відкрутити зливну пробку піддона', actionLabel: 'Відкрутити зливну пробку' },
  { id: 'drain_opened', title: '6. Злити старе відпрацьоване масло в ємність', actionLabel: 'Злити старе масло' },
  { id: 'oil_drained', title: '7. Відкрутити старий масляний фільтр', actionLabel: 'Зняти старий фільтр' },
  { id: 'old_filter_off', title: '8. Закрутити новий масляний фільтр', actionLabel: 'Встановити новий фільтр' },
  { id: 'new_filter_on', title: '9. Закрутити пробку, вилізти та опустити домкрат', actionLabel: 'Закрити злив і опустити авто' },
  { id: 'drain_closed', title: '10. Залити свіже моторне масло та перевірити рівень', actionLabel: 'Залити нове масло (100%)' },
  { id: 'oil_filled', title: 'Завершено! Моторне масло замінено', actionLabel: 'Почати нове ТО пізніше' },
];

function ToolIllustration({ toolId }: { toolId: ToolId }) {
  switch (toolId) {
    case 'wrench_set':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <path d="M9 27L22 14a5 5 0 0 1 6-6l-3 3 2 2 3-3a5 5 0 0 1-6 6L11 29a2 2 0 0 1-2-2Z" fill="#d4d4d8" stroke="#52525b" strokeWidth="1.4" />
        </svg>
      );
    case 'socket_set':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="6" y="10" width="24" height="16" rx="2" fill="#991b1b" stroke="#450a0a" strokeWidth="1.4" />
          <rect x="9" y="14" width="4" height="8" rx="1" fill="#e4e4e7" />
          <rect x="16" y="13" width="4" height="9" rx="1" fill="#e4e4e7" />
          <rect x="23" y="12" width="4" height="10" rx="1" fill="#e4e4e7" />
        </svg>
      );
    case 'ratchet':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <circle cx="24" cy="12" r="5" fill="#d4d4d8" stroke="#52525b" strokeWidth="1.5" />
          <rect x="7" y="21" width="14" height="4.5" rx="2" transform="rotate(-40 14 23)" fill="#dc2626" />
          <line x1="16" y1="20" x2="21" y2="15" stroke="#e4e4e7" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'screwdriver':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="6" y="21" width="11" height="6" rx="2.5" transform="rotate(-45 11 24)" fill="#dc2626" />
          <line x1="15" y1="20" x2="28" y2="7" stroke="#e4e4e7" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="27,6 30,5 29,8" fill="#a1a1aa" />
        </svg>
      );
    case 'pliers':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <path d="M12 28L18 16L25 8M24 28L18 16L11 8" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" fill="none" />
          <circle cx="18" cy="16" r="2.6" fill="#d4d4d8" />
        </svg>
      );
    case 'hammer':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <line x1="8" y1="28" x2="22" y2="14" stroke="#a16207" strokeWidth="3.8" strokeLinecap="round" />
          <rect x="17" y="7" width="12" height="6.5" rx="1" transform="rotate(45 23 10)" fill="#d4d4d8" stroke="#52525b" strokeWidth="1.2" />
        </svg>
      );
    case 'jack':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="9" y="26" width="18" height="4" rx="1" fill="#b91c1c" />
          <rect x="14" y="13" width="8" height="13" fill="#dc2626" />
          <rect x="16" y="7" width="4" height="7" fill="#e4e4e7" />
          <rect x="13" y="6" width="10" height="2.5" rx="1" fill="#52525b" />
        </svg>
      );
    case 'compressor':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="7" y="15" width="22" height="11" rx="5" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.4" />
          <rect x="13" y="9" width="10" height="6" rx="1" fill="#3f3f46" />
          <circle cx="24" cy="11" r="2.5" fill="#f4f4f5" />
        </svg>
      );
    case 'charger':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="8" y="11" width="20" height="17" rx="2" fill="#18181b" stroke="#52525b" strokeWidth="1.4" />
          <rect x="11" y="14" width="14" height="5" fill="#14532d" />
          <path d="M18 19l-2 4h3l-1 4" stroke="#facc15" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
      );
    default: {
      const meta = TOOLS_CATALOG[toolId];
      const col = meta?.color || '#ea580c';
      if (meta?.kind === 'chainsaw' || meta?.kind === 'esaw' || meta?.kind === 'brushcutter') {
        return (
          <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
            <rect x="4" y="13" width="13" height="10" rx="2" fill={col} stroke="#18181b" strokeWidth="1.2" />
            <rect x="17" y="16" width="15" height="4.5" rx="2" fill="#d4d4d8" stroke="#52525b" strokeWidth="1" />
            <path d="M5 13V9h7v4" stroke="#18181b" strokeWidth="2" fill="none" />
          </svg>
        );
      }
      if (meta?.kind === 'grinder') {
        return (
          <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
            <rect x="6" y="14" width="17" height="7" rx="2" fill={col} stroke="#18181b" strokeWidth="1.2" />
            <circle cx="25" cy="18" r="6.5" fill="#9ca3af" stroke="#3f3f46" strokeWidth="1.4" />
            <circle cx="25" cy="18" r="2" fill="#27272a" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="8" y="9" width="16" height="7" rx="1.8" fill={col} stroke="#18181b" strokeWidth="1.2" />
          <rect x="24" y="10.5" width="7" height="4" rx="1" fill="#52525b" />
          <rect x="12" y="16" width="5" height="10" rx="1.5" fill="#27272a" />
          <rect x="9" y="25" width="11" height="4" rx="1" fill={col} />
        </svg>
      );
    }
  }
}

export const RepairModal: React.FC<RepairModalProps> = ({
  vehicle,
  stats,
  initialTab = 'parts',
  onClose,
  onToggleHood,
  onRepairPart,
  onToggleInstallPart,
  onRefuelCanister,
  onHireMechanic,
  onOilStepAction,
  onServiceFluidOrFilter,
  onDisposeWasteOil,
  onPowerToolService,
  onPaintVehicle,
  onToggleVehicleMod,
}) => {
  const [tab, setTab] = useState<'parts' | 'oil' | 'tires' | 'tools' | 'tuning'>(initialTab);
  const [selectedTool, setSelectedTool] = useState<ToolId>(stats.toolsOwned[0] || 'wrench_set');
  const spec = VEHICLE_CATALOG.find((s) => s.id === vehicle.specId);
  const compatibleMods = spec ? getCompatibleVehicleMods(spec) : [];
  const activeMods = vehicle.mods || [];
  const parts = Object.values(vehicle.parts);

  const curOilStep = vehicle.oilChangeStep || 'idle';
  const oilStepIdx = Math.max(
    0,
    OIL_STEPS_ORDER.findIndex((s) => s.id === curOilStep)
  );
  const currentStepMeta = OIL_STEPS_ORDER[oilStepIdx] || OIL_STEPS_ORDER[0];
  const batteryTools = stats.toolsOwned.filter((tid) => TOOLS_CATALOG[tid]?.powerKind === 'battery');
  const petrolTools = stats.toolsOwned.filter((tid) => TOOLS_CATALOG[tid]?.powerKind === 'petrol');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-stone-900 border border-stone-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-950 border-b border-stone-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              СТО та Технічне обслуговування: {spec?.name}
            </h2>
            <p className="text-xs text-stone-400">
              Мотогодини: {(vehicle.engineHours ?? 14.5).toFixed(1)} год · Темп: {Math.round(vehicle.engineTemp ?? 42)}°C · Запчастини: {stats.partsStock} шт · Масло: {stats.motorOilStock} л
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 py-2.5 bg-stone-950/70 border-b border-stone-800">
          {[
            { id: 'parts', label: 'Вузли та Ремонт', icon: Wrench },
            { id: 'oil', label: 'Масло, Фільтри та Рідини (ТО)', icon: Droplets },
            { id: 'tires', label: 'Шини, АКБ та Лебідка', icon: Gauge },
            { id: 'tuning', label: 'Колір і Модифікації', icon: Paintbrush },
            { id: 'tools', label: 'Обслуговування інструментів', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  tab === t.id ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'parts' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="space-y-3">
                <div className="p-4 rounded-lg bg-stone-950 border border-stone-800 space-y-2.5">
                  <div className="text-xs font-semibold text-stone-300">Доступ до двигуна</div>
                  <button
                    onClick={() => onToggleHood(vehicle.uid)}
                    className={`w-full py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors ${
                      vehicle.hoodOpen ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 hover:bg-stone-700 text-stone-100'
                    }`}
                  >
                    {vehicle.hoodOpen ? 'Закрити капот' : 'Відкрити капот'}
                  </button>

                  <button
                    onClick={() => onRefuelCanister(vehicle.uid)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-medium text-stone-100"
                  >
                    <Fuel className="w-4 h-4 text-amber-400" />
                    Заправити з каністри (+20 л · є {stats.fuelCanisters})
                  </button>

                  <button
                    onClick={() => onHireMechanic(vehicle.uid)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-xs font-semibold text-white"
                  >
                    <Wrench className="w-4 h-4" />
                    Майстер СТО (Повний ремонт 4 500 ₴)
                  </button>
                </div>

                <div className="p-4 rounded-lg bg-stone-950 border border-stone-800">
                  <div className="text-xs font-semibold text-stone-300 mb-2">Ящик з інструментами</div>
                  <div className="grid grid-cols-1 gap-1.5 max-h-72 overflow-y-auto pr-1">
                    {(Object.keys(TOOLS_CATALOG) as ToolId[]).map((tid) => {
                      const owned = stats.toolsOwned.includes(tid);
                      const active = selectedTool === tid;
                      const meta = TOOLS_CATALOG[tid];
                      return (
                        <button
                          key={tid}
                          disabled={!owned}
                          onClick={() => setSelectedTool(tid)}
                          className={`text-left px-2.5 py-2 rounded border text-xs transition-colors flex items-center gap-2.5 ${
                            !owned
                              ? 'bg-stone-900/40 border-stone-800/50 text-stone-600 cursor-not-allowed'
                              : active
                              ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                              : 'bg-stone-900 border-stone-800 text-stone-200 hover:border-stone-600'
                          }`}
                        >
                          <ToolIllustration toolId={tid} />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold flex justify-between gap-2">
                              <span className="truncate">{meta.name}</span>
                              {!owned ? (
                                <span className="shrink-0">Немає</span>
                              ) : meta.powerKind !== 'manual' ? (
                                <span className="shrink-0 text-[10px] font-mono-tech text-sky-300">
                                  {meta.powerKind === 'cord_220v' ? '220В' : meta.powerKind === 'battery' ? 'АКБ' : 'Бенз'}
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">{meta.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-2.5">
                {!vehicle.hoodOpen && (
                  <div className="p-3 rounded-lg bg-amber-950/50 border border-amber-700/60 text-xs text-amber-200">
                    Відкрийте капот зліва, щоб оглянути та відремонтувати вузли двигуна, АКБ, радіатор і ремені.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {parts.map((part) => {
                    const toolMeta = TOOLS_CATALOG[part.requiredTool];
                    const selectedMeta = TOOLS_CATALOG[selectedTool];
                    const toolMatches = doesToolRepairPart(selectedTool, part.id, part.requiredTool);
                    const isPowerShortcut = toolMatches && selectedTool !== part.requiredTool;
                    const needsHood = ['engine', 'battery', 'radiator', 'belts', 'fuel_system', 'electrics'].includes(part.id);
                    const accessible = !needsHood || vehicle.hoodOpen;

                    return (
                      <div key={part.id} className="p-3.5 rounded-lg bg-stone-950 border border-stone-800 flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-stone-100">{part.name}</span>
                            <span className={`font-mono-tech text-xs font-bold ${part.health >= 70 ? 'text-lime-400' : part.health >= 35 ? 'text-amber-400' : 'text-red-400'}`}>
                              {part.health}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-stone-800 rounded mt-1.5 overflow-hidden">
                            <div
                              style={{ width: `${part.health}%` }}
                              className={`h-full ${part.health >= 70 ? 'bg-lime-500' : part.health >= 35 ? 'bg-amber-500' : 'bg-red-500'}`}
                            />
                          </div>
                          <div className="mt-2 flex items-center gap-2 text-[11px] text-stone-400">
                            <ToolIllustration toolId={isPowerShortcut ? selectedTool : part.requiredTool} />
                            <span>
                              {isPowerShortcut ? (
                                <span className="text-sky-300 flex items-center gap-1 font-semibold">
                                  <Zap className="w-3 h-3" /> {selectedMeta.brand}: швидкий електроремонт
                                </span>
                              ) : (
                                <>
                                  Потрібен інструмент: <br />
                                  <strong className={toolMatches ? 'text-amber-300' : 'text-stone-300'}>{toolMeta.name}</strong>
                                </>
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            disabled={!accessible || !toolMatches}
                            onClick={() => onToggleInstallPart(vehicle.uid, part.id, selectedTool)}
                            className="px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-[11px] font-medium text-stone-200"
                          >
                            {part.installed ? 'Зняти' : 'Встановити'}
                          </button>
                          <button
                            disabled={
                              !accessible ||
                              !toolMatches ||
                              part.health >= 100 ||
                              (part.id === 'battery' && stats.spareBatteriesStock <= 0)
                            }
                            onClick={() => onRepairPart(vehicle.uid, part.id, selectedTool)}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-xs font-bold text-stone-950"
                          >
                            {part.id === 'battery' ? <BatteryCharging className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            {part.id === 'battery' ? `Замінити АКБ (${stats.spareBatteriesStock} шт)` : 'Відремонтувати'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'oil' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Left: Interactive 10-step Oil & Filter Change */}
              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                    <Droplets className="w-4 h-4" /> Покрокова заміна масла та фільтра
                  </h3>
                  <span className="text-[11px] text-stone-400">Можна перервати й продовжити пізніше</span>
                </div>
                <div className="text-xs text-stone-300">
                  В наявності: Масло <strong>{stats.motorOilStock} л</strong> · Масляні фільтри <strong>{stats.oilFiltersStock}</strong> · Піддон <strong>{stats.oilDrainPanOwned ? 'Є' : 'Немає'}</strong> · Відпрацьоване масло: <strong>{stats.wasteOilBuckets} відр.</strong>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {OIL_STEPS_ORDER.slice(0, 10).map((st, idx) => {
                    const done = oilStepIdx > idx;
                    const active = oilStepIdx === idx;
                    return (
                      <div
                        key={st.id}
                        className={`px-3 py-1.5 rounded border text-xs flex items-center justify-between ${
                          done
                            ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
                            : active
                            ? 'bg-amber-950/50 border-amber-500 text-amber-200 font-semibold'
                            : 'bg-stone-900 border-stone-800 text-stone-500'
                        }`}
                      >
                        <span>{st.title}</span>
                        <span>{done ? '✓ Виконано' : active ? '● Зараз' : 'Очікує'}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onOilStepAction(vehicle.uid, 'advance')}
                    className="flex-1 py-2.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs"
                  >
                    {currentStepMeta.actionLabel}
                  </button>
                  {curOilStep !== 'idle' && (
                    <button
                      onClick={() => onOilStepAction(vehicle.uid, 'reset')}
                      className="px-3 py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs"
                    >
                      Скинути цикл
                    </button>
                  )}
                </div>
                {stats.wasteOilBuckets > 0 && (
                  <button
                    onClick={onDisposeWasteOil}
                    className="w-full py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs text-amber-300 font-semibold"
                  >
                    Утилізувати відпрацьоване масло ({stats.wasteOilBuckets} відр. · +80 ₴ екобонус)
                  </button>
                )}
              </div>

              {/* Right: Fluids, Filters Inspection & Maintenance Log */}
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-2.5">
                  <h3 className="text-sm font-bold text-stone-100 flex items-center gap-2">
                    <Filter className="w-4 h-4 text-sky-400" /> Стан фільтрів та рівні рідин
                  </h3>
                  {[
                    { label: 'Рівень моторного масла', val: Math.round(vehicle.oilLevel ?? 84), btn: `Долити масло (є ${stats.motorOilStock}л)`, action: 'top_oil' as const },
                    { label: 'Якість масла', val: Math.round(vehicle.oilQuality ?? 78), btn: null, action: null },
                    { label: 'Масляний фільтр', val: Math.round(vehicle.oilFilterHealth ?? 76), btn: null, action: null },
                    { label: 'Повітряний фільтр', val: Math.round(vehicle.airFilterHealth ?? 80), btn: `Замінити (є ${stats.airFiltersStock})`, action: 'swap_air_filter' as const },
                    { label: 'Паливний фільтр', val: Math.round(vehicle.fuelFilterHealth ?? 82), btn: `Замінити (є ${stats.fuelFiltersStock})`, action: 'swap_fuel_filter' as const },
                    { label: 'Охолоджувальна рідина (Тосол)', val: Math.round(vehicle.coolantLevel ?? 86), btn: `Долити тосол (є ${stats.coolantStock}л)`, action: 'top_coolant' as const },
                    { label: 'Омивач скла', val: Math.round(vehicle.washerFluidLevel ?? 75), btn: `Долити омивач (є ${stats.washerFluidStock}л)`, action: 'top_washer' as const },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-stone-300">{row.label}</span>
                        <div className="flex items-center gap-2">
                          <span className={`font-mono-tech font-bold ${row.val >= 65 ? 'text-lime-400' : row.val >= 30 ? 'text-amber-400' : 'text-red-400'}`}>
                            {row.val}%
                          </span>
                          {row.btn && row.action && (
                            <button
                              onClick={() => onServiceFluidOrFilter(vehicle.uid, row.action!)}
                              className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[11px] text-amber-300"
                            >
                              {row.btn}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-1.5 bg-stone-800 rounded overflow-hidden">
                        <div style={{ width: `${row.val}%` }} className={`h-full ${row.val >= 65 ? 'bg-lime-500' : row.val >= 30 ? 'bg-amber-500' : 'bg-red-500'}`} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-stone-950 border border-stone-800">
                  <div className="text-xs font-bold text-stone-300 mb-2">Журнал технічного обслуговування</div>
                  <div className="space-y-1 max-h-32 overflow-y-auto text-[11px] text-stone-400">
                    {(vehicle.maintenanceLog || []).slice().reverse().map((entry, idx) => (
                      <div key={idx} className="border-b border-stone-900 pb-1">• {entry}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'tires' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3">
                <h3 className="text-sm font-bold text-stone-100">Сезонні шини та прохідність</h3>
                <div className="text-xs text-stone-400">
                  Поточна гума: <strong className="text-amber-300">{TIRE_TYPE_LABELS[vehicle.tireType || 'summer']}</strong> · Знос протектора: <strong className="text-lime-400">{Math.round(vehicle.tireWear ?? 88)}%</strong>
                </div>
                <div className="space-y-2">
                  {(['summer', 'winter', 'chains'] as TireType[]).map((tt) => (
                    <button
                      key={tt}
                      onClick={() => onServiceFluidOrFilter(vehicle.uid, 'set_tire', tt)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs font-semibold flex justify-between ${
                        (vehicle.tireType || 'summer') === tt
                          ? 'bg-amber-600/20 border-amber-500 text-amber-200'
                          : 'bg-stone-900 border-stone-800 text-stone-200 hover:border-stone-600'
                      }`}
                    >
                      <span>{TIRE_TYPE_LABELS[tt]}</span>
                      <span>{(vehicle.tireType || 'summer') === tt ? 'Встановлено' : 'Перевзути (650 ₴)'}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3">
                <h3 className="text-sm font-bold text-stone-100">Акумулятор та Офроуд-лебідка</h3>
                <div className="p-3 rounded-lg bg-stone-900 border border-stone-800 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-300">Стан АКБ на машині</span>
                    <span
                      className={`font-mono-tech font-bold ${
                        vehicle.parts.battery.health >= 50
                          ? 'text-lime-400'
                          : vehicle.parts.battery.health >= 20
                          ? 'text-amber-400'
                          : 'text-red-400'
                      }`}
                    >
                      {Math.round(vehicle.parts.battery.health)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-800 rounded overflow-hidden">
                    <div
                      style={{ width: `${Math.round(vehicle.parts.battery.health)}%` }}
                      className={`h-full ${
                        vehicle.parts.battery.health >= 50 ? 'bg-lime-500' : vehicle.parts.battery.health >= 20 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                    />
                  </div>
                  <div className="text-[11px] text-stone-400">
                    АКБ на техніці розряджається при запуску, фарах та їзді й потребує заміни на нову.
                  </div>
                  <button
                    disabled={stats.spareBatteriesStock <= 0}
                    onClick={() => onServiceFluidOrFilter(vehicle.uid, 'swap_battery')}
                    className="w-full py-2 px-3 rounded-lg bg-sky-700 hover:bg-sky-600 disabled:opacity-40 text-xs font-bold text-white"
                  >
                    Встановити запасну АКБ (є {stats.spareBatteriesStock} шт)
                  </button>
                  <button
                    disabled={stats.money < 3500}
                    onClick={() => onServiceFluidOrFilter(vehicle.uid, 'buy_swap_battery')}
                    className="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-xs font-bold text-stone-950"
                  >
                    Купити і поставити нову АКБ на СТО (3 500 ₴)
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-stone-900 border border-stone-800 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-300">Електрична лебідка (клавіша [T])</span>
                    <span className={vehicle.winchOwned ? 'text-lime-400 font-bold' : 'text-stone-400'}>
                      {vehicle.winchOwned ? 'Встановлено' : 'Відсутня'}
                    </span>
                  </div>
                  <button
                    disabled={vehicle.winchOwned}
                    onClick={() => onServiceFluidOrFilter(vehicle.uid, 'buy_winch')}
                    className="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-xs font-bold text-stone-950"
                  >
                    {vehicle.winchOwned ? 'Лебідка готова до роботи' : 'Купити і встановити лебідку (6 500 ₴)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'tools' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3">
                <h3 className="text-sm font-bold text-sky-300 flex items-center gap-2">
                  <BatteryCharging className="w-4 h-4" /> Зарядка АКБ електроінструментів (220В)
                </h3>
                {batteryTools.length === 0 ? (
                  <p className="text-xs text-stone-400">Купіть акумуляторні інструменти (мотокосу, пилу, шуруповерт Makita / DeWALT) в БудІнструменті.</p>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {batteryTools.map((tid) => {
                      const pct = Math.round(stats.toolBatteries[tid] ?? 100);
                      return (
                        <div key={tid} className="space-y-1 p-2 rounded-lg bg-stone-900 border border-stone-800">
                          <div className="flex justify-between items-center text-xs text-stone-200 gap-2">
                            <span className="truncate">{TOOLS_CATALOG[tid].name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`font-mono-tech font-bold ${pct > 30 ? 'text-sky-300' : 'text-red-400'}`}>{pct}%</span>
                              <button
                                disabled={pct >= 100}
                                onClick={() => onPowerToolService('charge_one', tid)}
                                className="px-2 py-0.5 rounded bg-sky-700 hover:bg-sky-600 disabled:opacity-35 text-[11px] font-semibold text-white"
                              >
                                Зарядити
                              </button>
                            </div>
                          </div>
                          <div className="w-full h-1.5 bg-stone-800 rounded overflow-hidden">
                            <div style={{ width: `${pct}%` }} className={`h-full ${pct > 30 ? 'bg-sky-500' : 'bg-red-500'}`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <button
                  onClick={() => onPowerToolService('charge_all')}
                  className="w-full py-2 px-3 rounded-lg bg-sky-700 hover:bg-sky-600 text-xs font-bold text-white"
                >
                  Зарядити всі АКБ інструментів до 100%
                </button>

                <div className="pt-2 border-t border-stone-800 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onPowerToolService('toggle_reverse')}
                    className="py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200 flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Реверс: {stats.toolReverse ? 'Назад' : 'Вперед'}
                  </button>
                  <button
                    onClick={() => onPowerToolService('toggle_speed')}
                    className="py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200"
                  >
                    Швидкість: {stats.toolSpeedGear}-га ({stats.toolSpeedGear === 2 ? 'Швидка' : 'Тяга'})
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3">
                <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Fuel className="w-4 h-4" /> Бензин + 2Т масло та Заправка пил/мотокіс
                </h3>
                <div className="p-2.5 rounded-lg bg-stone-900 border border-stone-800 text-xs text-stone-300 space-y-1">
                  <div>Чистий бензин А-95: <strong className="text-amber-300">{(stats.purePetrolLiters ?? 0).toFixed(1)} л</strong> (каністр: {stats.fuelCanisters})</div>
                  <div>Масло 2Т: <strong className="text-amber-300">{stats.oil2TLiters.toFixed(1)} л</strong></div>
                  <div>Готова суміш (бензин+2Т): <strong className="text-lime-400">{stats.petrol2TMixLiters.toFixed(1)} л</strong></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    disabled={stats.fuelCanisters <= 0}
                    onClick={() => onPowerToolService('pour_petrol_from_canister')}
                    className="py-2 px-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-xs font-semibold text-stone-200"
                  >
                    Взяти +5 л бензину з каністри
                  </button>
                  <button
                    disabled={(stats.purePetrolLiters ?? 0) < 5 || stats.oil2TLiters < 0.2}
                    onClick={() => onPowerToolService('mix_2t')}
                    className="py-2 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-xs font-bold text-stone-950"
                  >
                    Змішати 5л А-95 + 0.2л 2Т
                  </button>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {petrolTools.map((tid) => {
                    const tankPct = Math.round(stats.toolFuel?.[tid] ?? 0);
                    return (
                      <div key={tid} className="p-2 rounded-lg bg-stone-900 border border-stone-800 space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-stone-200 truncate">{TOOLS_CATALOG[tid].name}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-mono-tech font-bold ${tankPct > 25 ? 'text-amber-300' : 'text-red-400'}`}>
                              Бак {tankPct}%
                            </span>
                            <button
                              disabled={stats.petrol2TMixLiters < 0.5 || tankPct >= 99}
                              onClick={() => onPowerToolService('refuel_tool', tid)}
                              className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-35 text-[11px] font-semibold text-white"
                            >
                              Залити (0.5л)
                            </button>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-stone-800 rounded overflow-hidden">
                          <div style={{ width: `${tankPct}%` }} className={`h-full ${tankPct > 25 ? 'bg-amber-500' : 'bg-red-500'}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] text-stone-400">
                  Гострота ланцюга: <strong>{Math.round(stats.chainsawSharpness)}%</strong> · Масло ланцюга: <strong>{Math.round(stats.chainsawOil)}%</strong>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onPowerToolService('sharpen_saw')}
                    className="py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200"
                  >
                    Наточити ланцюг (100%)
                  </button>
                  <button
                    onClick={() => onPowerToolService('oil_saw')}
                    className="py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200"
                  >
                    Змастити шину/ланцюг
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'tuning' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Paintbrush className="w-4 h-4 text-sky-400" />
                      <span>Перефарбування техніки в гаражі (потрібен компресор/послуги маляра)</span>
                    </h3>
                    <div className="text-xs text-stone-400 mt-0.5">
                      Баланс: <span className="text-lime-400 font-bold">{stats.money.toLocaleString('uk-UA')} ₴</span> · Поточний колір: {vehicle.customColor || spec?.primaryColor}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                  {VEHICLE_COLOR_OPTIONS.map((c) => {
                    const targetHex = c.hex || spec?.primaryColor || '#f5c400';
                    const isCurrent = (vehicle.customColor || '') === c.hex;
                    return (
                      <button
                        key={c.id}
                        disabled={isCurrent || stats.money < c.repaintPrice || !onPaintVehicle}
                        onClick={() => onPaintVehicle?.(vehicle.uid, c.hex, c.repaintPrice, c.name)}
                        className={`p-2.5 rounded-lg border text-left flex flex-col gap-1.5 transition-colors disabled:opacity-45 ${
                          isCurrent
                            ? 'bg-sky-600/20 border-sky-400 text-white'
                            : 'bg-stone-900 border-stone-800 text-stone-200 hover:border-amber-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="w-5 h-5 rounded-full border border-white/40 shrink-0"
                            style={{ backgroundColor: targetHex }}
                          />
                          <span className="text-[11px] font-mono-tech font-bold text-amber-300">
                            {isCurrent ? 'Поточний' : `${c.repaintPrice.toLocaleString('uk-UA')} ₴`}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold truncate">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Модифікації та покращення ({spec?.name})</span>
                </h3>
                {compatibleMods.length === 0 ? (
                  <p className="text-xs text-stone-400">Для даного агрегату/причепа модифікації не передбачені.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {compatibleMods.map((mod) => {
                      const installed = activeMods.includes(mod.id);
                      return (
                        <div
                          key={mod.id}
                          className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                            installed ? 'bg-emerald-950/35 border-emerald-600/60' : 'bg-stone-900 border-stone-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white">{mod.name}</div>
                            <div className="text-[11px] text-stone-400 mt-0.5">{mod.desc}</div>
                          </div>
                          <button
                            disabled={!onToggleVehicleMod || (!installed && stats.money < mod.price)}
                            onClick={() => onToggleVehicleMod?.(vehicle.uid, mod.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 font-mono-tech tabular-nums ${
                              installed
                                ? 'bg-stone-800 hover:bg-red-900/70 text-emerald-300 hover:text-red-200 border border-emerald-700/50'
                                : 'bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-stone-950'
                            }`}
                          >
                            {installed ? 'Зняти ✓' : `${mod.price.toLocaleString('uk-UA')} ₴`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
