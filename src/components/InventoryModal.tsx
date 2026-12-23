import React, { useMemo, useState } from 'react';
import {
  BatteryCharging,
  Briefcase,
  Coffee,
  Droplets,
  Fuel,
  Package,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import { PlayerStats, ToolId } from '../game/types';
import { COOKBOOK_RECIPES, CROP_CATALOG, TOOLS_CATALOG } from '../game/worldData';

export type ConsumableKey =
  | 'foodStock'
  | 'waterBuckets'
  | 'lemonades'
  | 'energyDrinks'
  | 'beer'
  | 'vodka'
  | 'cigarettes';

interface InventoryModalProps {
  stats: PlayerStats;
  activeToolId: ToolId | null;
  onClose: () => void;
  onConsume: (key: ConsumableKey) => void;
  onEatCookedMeal: (mealId: string) => void;
  onEquipTool: (toolId: ToolId | null) => void;
  onChargeTool: (toolId: ToolId) => void;
  onRefuelTool: (toolId: ToolId) => void;
}

type CategoryTab = 'all' | 'food' | 'fuel_to' | 'tools' | 'farm';

export const InventoryModal: React.FC<InventoryModalProps> = ({
  stats,
  activeToolId,
  onClose,
  onConsume,
  onEatCookedMeal,
  onEquipTool,
  onChargeTool,
  onRefuelTool,
}) => {
  const [tab, setTab] = useState<CategoryTab>('all');

  const consumables: { key: ConsumableKey; label: string; effect: string; qty: number }[] = [
    { key: 'foodStock', label: 'Сухпай / Провізія', effect: '+32 ситість', qty: stats.foodStock },
    { key: 'waterBuckets', label: 'Питна вода', effect: '+36 спрага, +8 витривалість', qty: stats.waterBuckets },
    { key: 'lemonades', label: 'Лимонад', effect: '+28 спрага, +12 настрій', qty: stats.lemonades },
    { key: 'energyDrinks', label: 'Енергетик', effect: '+42 витривалість, +18 спрага', qty: stats.energyDrinks },
    { key: 'beer', label: 'Пиво', effect: '+18 настрій, +16 спрага', qty: stats.beer },
    { key: 'vodka', label: 'Горілка', effect: '+26 настрій, -10 витривалість', qty: stats.vodka },
    { key: 'cigarettes', label: 'Сигарети', effect: '+14 настрій, -6 витривалість', qty: stats.cigarettes },
  ];

  const cookedMeals = useMemo(() => {
    return Object.entries(stats.cookbookMeals || {})
      .filter(([, count]) => (count ?? 0) > 0)
      .map(([id, count]) => {
        const spec = COOKBOOK_RECIPES.find((r) => r.id === id);
        return { id, name: spec?.name || id, satiety: spec?.satietyRestore || 30, count: count ?? 0 };
      });
  }, [stats.cookbookMeals]);

  const maintenanceItems = [
    { label: 'Моторне масло', qty: `${stats.motorOilStock} л` },
    { label: 'Масляні фільтри', qty: `${stats.oilFiltersStock} шт` },
    { label: 'Повітряні фільтри', qty: `${stats.airFiltersStock} шт` },
    { label: 'Паливні фільтри', qty: `${stats.fuelFiltersStock} шт` },
    { label: 'Охолоджувальна рідина', qty: `${stats.coolantStock} л` },
    { label: 'Омивач скла', qty: `${stats.washerFluidStock} л` },
    { label: 'Запасні АКБ 12В', qty: `${stats.spareBatteriesStock} шт` },
    { label: 'Автозапчастини', qty: `${stats.partsStock} шт` },
    { label: 'Відпрацьоване масло', qty: `${stats.wasteOilBuckets} ємн` },
    { label: 'Каністри ДП', qty: `${stats.fuelCanisters} шт` },
    { label: 'Чистий бензин А-95', qty: `${stats.purePetrolLiters.toFixed(1)} л` },
    { label: '2Т-масло', qty: `${stats.oil2TLiters.toFixed(1)} л` },
    { label: 'Готова 2Т-суміш', qty: `${stats.petrol2TMixLiters.toFixed(1)} л` },
  ];

  const farmItems = [
    { label: 'Насіння', qty: `${stats.seedsStock} міш.` },
    { label: 'Добрива', qty: `${stats.fertilizerStock} міш.` },
    { label: 'Корм для худоби', qty: `${stats.animalFeedStock} міш.` },
    { label: 'Сіно', qty: `${stats.hayTons.toFixed(1)} т` },
    { label: 'Свіжі колоди', qty: `${stats.rawLogsStock} шт` },
    { label: 'Колоті дрова', qty: `${stats.firewoodStock} шт` },
    { label: 'Молоко', qty: `${stats.milkLiters} л` },
    { label: 'Яйця', qty: `${stats.eggsCount} шт` },
    { label: 'Риба', qty: `${stats.fishCount} шт` },
    { label: 'Гриби', qty: `${stats.mushroomsCount} шт` },
    { label: 'Ягоди', qty: `${stats.berriesCount} шт` },
    { label: 'Мʼясо (дичина/госп.)', qty: `${stats.huntingMeatKg} кг` },
    { label: 'Трофеї / Шкури', qty: `${stats.huntingTrophies} / ${stats.animalPelts}` },
    { label: 'Набої в запасі', qty: `${stats.ammoReserve} шт` },
  ];

  const grainEntries = useMemo(() => {
    return Object.entries(stats.grainStorage)
      .filter(([, amt]) => amt > 0)
      .map(([crop, amt]) => ({
        crop,
        label: CROP_CATALOG[crop as keyof typeof CROP_CATALOG]?.name || crop,
        amt,
      }));
  }, [stats.grainStorage]);

  const ownedToolIds = stats.toolsOwned || [];

  const tabs: { id: CategoryTab; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'Усе', icon: <Package className="w-3.5 h-3.5" /> },
    { id: 'food', label: 'Їжа й напої', icon: <Utensils className="w-3.5 h-3.5" /> },
    { id: 'fuel_to', label: 'Паливо і ТО', icon: <Fuel className="w-3.5 h-3.5" /> },
    { id: 'tools', label: 'Інструменти', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'farm', label: 'Господарство', icon: <Briefcase className="w-3.5 h-3.5" /> },
  ];

  const showFood = tab === 'all' || tab === 'food';
  const showFuel = tab === 'all' || tab === 'fuel_to';
  const showTools = tab === 'all' || tab === 'tools';
  const showFarm = tab === 'all' || tab === 'farm';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-slate-950/92 border border-white/12 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-white">Інвентар</h2>
            <p className="text-xs text-slate-400 tabular-nums">
              Ситість {Math.round(stats.hunger)}% · Спрага {Math.round(stats.thirst)}% · Витривалість {Math.round(stats.stamina)}% · Настрій {Math.round(stats.mood)}%
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-white/12 flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
            title="Закрити [Tab]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-white/10 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {showFood && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Coffee className="w-3.5 h-3.5" />
                <span>Провізія, напої та страви</span>
              </div>
              <div className="divide-y divide-white/8 border border-white/10 rounded-lg overflow-hidden">
                {consumables.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-3 px-3 py-2 bg-white/[0.02]">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{item.label}</div>
                      <div className="text-xs text-slate-400">{item.effect}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-200">{item.qty} шт</span>
                      <button
                        disabled={item.qty <= 0}
                        onClick={() => onConsume(item.key)}
                        className="px-3 py-1.5 rounded-md text-xs font-medium bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors"
                      >
                        Спожити
                      </button>
                    </div>
                  </div>
                ))}
                {cookedMeals.map((meal) => (
                  <div key={meal.id} className="flex items-center justify-between gap-3 px-3 py-2 bg-white/[0.02]">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{meal.name}</div>
                      <div className="text-xs text-slate-400">+{meal.satiety} ситість · домашня страва</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-200">{meal.count} порц.</span>
                      <button
                        onClick={() => onEatCookedMeal(meal.id)}
                        className="px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-500 text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0 transition-colors"
                      >
                        Зʼїсти
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {showTools && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Wrench className="w-3.5 h-3.5" />
                <span>Інструменти та обладнання</span>
              </div>
              {ownedToolIds.length === 0 ? (
                <div className="text-xs text-slate-400 px-3 py-4 border border-white/10 rounded-lg">
                  Придбайте інструменти в «Епіцентрі» або «БудІнструменті» на районі Інгулець.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ownedToolIds.map((tid) => {
                    const spec = TOOLS_CATALOG[tid];
                    if (!spec) return null;
                    const isEquipped = activeToolId === tid;
                    const isBattery = spec.powerKind === 'battery';
                    const isPetrol = spec.powerKind === 'petrol';
                    const bat = Math.round(stats.toolBatteries[tid] ?? 100);
                    const fuel = Math.round(stats.toolFuel[tid] ?? 100);
                    return (
                      <div key={tid} className="p-3 rounded-lg border border-white/10 bg-white/[0.02] flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">{spec.name}</div>
                            <div className="text-xs text-slate-400 tabular-nums">
                              {isBattery ? `АКБ ${bat}%` : isPetrol ? `Бак 2Т ${fuel}%` : spec.brand}
                            </div>
                          </div>
                          <button
                            onClick={() => onEquipTool(isEquipped ? null : tid)}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                              isEquipped
                                ? 'bg-slate-700 text-white hover:bg-slate-600'
                                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            }`}
                          >
                            {isEquipped ? 'Прибрати' : 'В руки'}
                          </button>
                        </div>
                        {(isBattery || isPetrol) && (
                          <div className="flex items-center gap-2 pt-1 border-t border-white/8">
                            {isBattery && (
                              <button
                                onClick={() => onChargeTool(tid)}
                                className="px-2.5 py-1 rounded text-xs text-sky-300 border border-sky-500/30 hover:bg-sky-500/15 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                              >
                                <BatteryCharging className="w-3.5 h-3.5" />
                                Зарядити
                              </button>
                            )}
                            {isPetrol && (
                              <button
                                onClick={() => onRefuelTool(tid)}
                                className="px-2.5 py-1 rounded text-xs text-amber-300 border border-amber-500/30 hover:bg-amber-500/15 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                              >
                                <Droplets className="w-3.5 h-3.5" />
                                Заправити 2Т
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {showFuel && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Fuel className="w-3.5 h-3.5" />
                <span>Паливо, 2Т-суміш та розхідники ТО</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {maintenanceItems.map((m) => (
                  <div key={m.label} className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-300 truncate">{m.label}</span>
                    <span className="text-xs font-mono tabular-nums text-white shrink-0">{m.qty}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {showFarm && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Briefcase className="w-3.5 h-3.5" />
                <span>Господарство, ліс, мисливство та зерно</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {farmItems.map((f) => (
                  <div key={f.label} className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-300 truncate">{f.label}</span>
                    <span className="text-xs font-mono tabular-nums text-white shrink-0">{f.qty}</span>
                  </div>
                ))}
              </div>
              {grainEntries.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs text-slate-400 mb-1.5">Зерносховище</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {grainEntries.map((g) => (
                      <div key={g.crop} className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-200 truncate">{g.label}</span>
                        <span className="text-xs font-mono tabular-nums text-amber-300 shrink-0">{g.amt} т</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
