import React, { useState } from 'react';
import {
  Briefcase,
  Car,
  CheckCircle2,
  ClipboardList,
  Compass,
  Dog,
  DollarSign,
  Factory,
  Fish,
  Paintbrush,
  PhoneCall,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  Tag,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  AnimalData,
  AutoRiaListing,
  CookedItemId,
  CropType,
  FarmBuilding,
  FieldData,
  FinanceRecord,
  FishingRodType,
  GreenhouseCropId,
  NPCData,
  OlxListing,
  OrchardCropId,
  PlayerStats,
  ProductionPlantId,
  QuestData,
  ToolId,
  VehicleInstance,
  WorkerData,
} from '../game/types';
import {
  COOKED_CATALOG,
  CROP_CATALOG,
  DAYS_PER_SEASON,
  FISHING_RODS_CATALOG,
  getEffectiveFuelCapacity,
  getWeatherFishingForecast,
  GREENHOUSE_CATALOG,
  MUSHROOM_CATALOG,
  ORCHARD_CATALOG,
  PLANTS_CATALOG,
  SEASON_LABELS,
  TOOLS_CATALOG,
  VEHICLE_CATALOG,
  VILLAGES,
  WEATHER_LABELS,
  WORLD_TO_KM,
} from '../game/worldData';
import { PurchaseConfigPayload, PurchaseConfigurator } from './PurchaseConfigurator';

interface SmartphoneModalProps {
  stats: PlayerStats;
  fields: FieldData[];
  buildings: FarmBuilding[];
  quests: QuestData[];
  npcs: NPCData[];
  animals: AnimalData[];
  workers: WorkerData[];
  finances: FinanceRecord[];
  playerX: number;
  playerZ: number;
  onClose: () => void;
  onSetGps: (t: { x: number; z: number; name: string }) => void;
  onSelectSeedCrop: (crop: CropType) => void;
  onBuyField: (id: string) => void;
  onRentField: (id: string) => void;
  onSellField: (id: string) => void;
  onSellGrain: (crop: CropType) => void;
  onHarvestGardenItem: (kind: 'greenhouse' | 'orchard', id: string) => void;
  onCookRecipe: (item: CookedItemId) => void;
  onBuyPlant: (plantId: ProductionPlantId) => void;
  onRunPlant: (plantId: ProductionPlantId) => void;
  onBuySupply: (
    kind: 'parts' | 'seeds' | 'fertilizer' | 'feed' | 'food' | 'fuel' | 'bait' | 'tool' | 'rod',
    toolId?: ToolId | FishingRodType
  ) => void;
  onAdvanceBuilding: (id: string, action: 'buy' | 'rent' | 'step' | 'hire_seller') => void;
  onToggleWorker: (id: string) => void;
  onCareAnimal: (id: string, action: 'feed' | 'collect' | 'slaughter') => void;
  onSellFarmGoods: () => void;
  onOpenTuning: () => void;
  onOpenBazaar: () => void;
  vehicles: VehicleInstance[];
  hiredWorkerUids: string[];
  onBuyVehicle: (specId: string, rent: boolean, config?: PurchaseConfigPayload) => void;
  onToggleVehicleWorker: (vehicleUid: string) => void;
  autoRiaListings: AutoRiaListing[];
  olxListings: OlxListing[];
  onRefreshAutoRia: () => void;
  onBargainAutoRia: (listingId: string) => void;
  onBuyAutoRia: (listing: AutoRiaListing) => void;
  onSellVehicleAutoRia: (vehicleUid: string, payout: number) => void;
  onRefreshOlx: () => void;
  onBuyOlx: (listing: OlxListing) => void;
  onSellOlxBundle: (bundle: 'pelts' | 'meat' | 'firewood' | 'milk_eggs') => void;
}

type PhoneApp = 'gps' | 'quests' | 'agro' | 'plants' | 'shop' | 'autoria' | 'olx' | 'contacts';

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  stats,
  fields,
  buildings,
  quests,
  npcs,
  animals,
  workers,
  finances,
  playerX,
  playerZ,
  onClose,
  onSetGps,
  onSelectSeedCrop,
  onBuyField,
  onRentField,
  onSellField,
  onSellGrain,
  onHarvestGardenItem,
  onCookRecipe,
  onBuyPlant,
  onRunPlant,
  onBuySupply,
  onAdvanceBuilding,
  onToggleWorker,
  onCareAnimal,
  onSellFarmGoods,
  onOpenTuning,
  onOpenBazaar,
  vehicles,
  hiredWorkerUids,
  onBuyVehicle,
  onToggleVehicleWorker,
  autoRiaListings,
  olxListings,
  onRefreshAutoRia,
  onBargainAutoRia,
  onBuyAutoRia,
  onSellVehicleAutoRia,
  onRefreshOlx,
  onBuyOlx,
  onSellOlxBundle,
}) => {
  const [app, setApp] = useState<PhoneApp>('gps');
  const [vehCatFilter, setVehCatFilter] = useState<'all' | 'tractor' | 'combine' | 'car' | 'trailer'>('all');
  const [shopConfigSpecId, setShopConfigSpecId] = useState<string | null>(null);
  const [riaMode, setRiaMode] = useState<'buy' | 'sell'>('buy');
  const [olxMode, setOlxMode] = useState<'buy' | 'sell'>('buy');
  const [olxCat, setOlxCat] = useState<'all' | 'tools' | 'agro' | 'auto' | 'fishing' | 'household'>('all');

  const tabs: { id: PhoneApp; label: string; icon: React.ReactNode }[] = [
    { id: 'gps', label: 'GPS', icon: <Compass className="w-4 h-4" /> },
    { id: 'quests', label: 'Завдання', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'agro', label: 'Агро і Посів', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'plants', label: 'Теплиця і Заводи', icon: <Factory className="w-4 h-4" /> },
    { id: 'shop', label: 'Доставка (Товари)', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'autoria', label: 'АВТО.РІА', icon: <Car className="w-4 h-4" /> },
    { id: 'olx', label: 'OLX', icon: <Tag className="w-4 h-4" /> },
    { id: 'contacts', label: 'Тварини і Люди', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3">
      <div className="w-full max-w-4xl h-[88vh] flex flex-col bg-stone-950 border-4 border-stone-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Phone Status Bar */}
        <div className="flex items-center justify-between px-5 py-3 bg-stone-900 border-b border-stone-800">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-display text-base font-bold text-white">Смартфон STAV</span>
            <span className="text-xs text-stone-400 font-mono-tech tabular-nums">
              День {stats.day} · {SEASON_LABELS[stats.season]} {stats.seasonDay}/{DAYS_PER_SEASON} ·{' '}
              {WEATHER_LABELS[stats.weather]} · {stats.money.toLocaleString('uk-UA')} ₴ · Реп: {stats.reputation}
            </span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-800 text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* App Nav Strip */}
        <div className="flex overflow-x-auto gap-1 px-4 py-2 bg-stone-900/70 border-b border-stone-800">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setApp(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                app === t.id ? 'bg-amber-600 text-stone-950' : 'bg-stone-800/80 text-stone-300 hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* App Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {app === 'gps' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-stone-900 border border-stone-800 text-xs text-stone-300 flex flex-wrap items-center justify-between gap-2">
                {(() => {
                  const fc = getWeatherFishingForecast(stats.season, stats.weather);
                  return (
                    <>
                      <span>
                        Прогноз кльову: <strong className="text-sky-300">{fc.fishingBite} ({fc.bitePct}%)</strong> ·{' '}
                        <span className="text-amber-200">{fc.mushroomsActive ? 'Грибний сезон активний!' : fc.mudRisk}</span>
                      </span>
                    </>
                  );
                })()}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-stone-200">Навігація по селах, району Інгулець та карʼєру</div>
                  <div className="text-[11px] text-stone-400">Округа: 17,3 × 19,6 км · 320–350 км² суцільно (~180 км² між селами, без ПівдГЗК)</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={onOpenTuning}
                    className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                    Тюнінг / Перекуп / Коляска
                  </button>
                  <button
                    onClick={onOpenBazaar}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Базар Інгулець
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {VILLAGES.map((v) => {
                  const km = (Math.hypot(v.x - playerX, v.z - playerZ) * WORLD_TO_KM).toFixed(1);
                  return (
                    <div key={v.id} className="p-3.5 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-white flex flex-wrap items-center gap-1.5">
                          <span>{v.name}</span>
                          {v.areaHa && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/50 text-[10px] font-mono-tech text-emerald-300">
                              {v.areaHa.toFixed(2).replace('.', ',')} га ({(v.areaKm2 ?? v.areaHa / 100).toFixed(3).replace('.', ',')} км²)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-stone-400 mt-0.5">{v.description}</div>
                        <div className="text-[11px] font-mono-tech text-amber-400 mt-1 tabular-nums">Пряма відстань: {km} км</div>
                      </div>
                      <button
                        onClick={() => {
                          onSetGps({ x: v.x, z: v.z, name: v.name });
                          onClose();
                        }}
                        className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-stone-950 shrink-0"
                      >
                        Маршрут
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {app === 'quests' && (
            <div className="space-y-2.5">
              {quests.map((q) => (
                <div key={q.id} className="p-4 rounded-lg bg-stone-900 border border-stone-800 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {q.completed && <CheckCircle2 className="w-4 h-4 text-lime-400" />}
                      <span className="font-semibold text-sm text-white">{q.title}</span>
                    </div>
                    <div className="text-xs text-stone-400 mt-1">{q.description}</div>
                    <div className="text-[11px] text-stone-500 mt-1">
                      Замовник: {q.giver} ({q.village}) · Прогрес: {q.progress}/{q.target}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tech text-sm font-bold text-lime-400 tabular-nums">
                      +{q.rewardUah.toLocaleString('uk-UA')} ₴
                    </div>
                    <div className="text-[11px] text-stone-400">{q.completed ? 'Виконано' : 'Активне'}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {app === 'agro' && (
            <div className="space-y-5">
              {/* Culture Choice for Seeder */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                  <Sprout className="w-4 h-4 text-lime-400" />
                  Обрати культуру для посіву сівалкою (11 культур)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(CROP_CATALOG) as CropType[]).map((crop) => (
                    <button
                      key={crop}
                      onClick={() => onSelectSeedCrop(crop)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        stats.selectedSeedCrop === crop
                          ? 'bg-lime-600 text-stone-950 border-lime-400'
                          : 'bg-stone-900 text-stone-300 border-stone-700 hover:border-stone-500'
                      }`}
                    >
                      {CROP_CATALOG[crop].name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grain Storage */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Склад зерна та врожаю (продаж на елеватор)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(CROP_CATALOG) as CropType[]).map((crop) => {
                    const tons = stats.grainStorage[crop] || 0;
                    const meta = CROP_CATALOG[crop];
                    return (
                      <div key={crop} className="p-3 rounded-lg bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-stone-200">{meta.name}</div>
                          <div className="font-mono-tech text-base font-bold text-amber-400 tabular-nums">{tons.toFixed(1)} т</div>
                          <div className="text-[11px] text-stone-400 tabular-nums">{meta.pricePerTon} ₴/т</div>
                        </div>
                        <button
                          disabled={tons <= 0.05}
                          onClick={() => onSellGrain(crop)}
                          className="py-1.5 rounded bg-lime-600 hover:bg-lime-500 disabled:opacity-40 text-xs font-bold text-stone-950"
                        >
                          Продати
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Fields */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Земельні ділянки та поля</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {fields.map((f) => (
                    <div key={f.id} className="p-3.5 rounded-lg bg-stone-900 border border-stone-800 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-semibold text-sm text-white">{f.name}</div>
                          <div className="text-xs text-stone-400">
                            {f.village} · {f.hectares} га · Ґрунт {f.soilHealth}% · Урожайність {f.yieldPerHa} т/га
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-amber-400">
                          {f.ownership === 'owned' ? 'Власне' : f.ownership === 'rented' ? 'В оренді' : 'Продається'}
                        </span>
                      </div>
                      <div className="text-xs text-stone-300">
                        Стан: <strong>{f.state}</strong> {f.crop ? `(${CROP_CATALOG[f.crop]?.name || f.crop})` : ''}
                      </div>
                      <div className="flex gap-2">
                        {f.ownership === 'for_sale' && (
                          <>
                            <button
                              onClick={() => onBuyField(f.id)}
                              className="flex-1 py-1.5 rounded bg-lime-600 hover:bg-lime-500 text-xs font-bold text-stone-950"
                            >
                              Купити ({f.price.toLocaleString('uk-UA')} ₴)
                            </button>
                            <button
                              onClick={() => onRentField(f.id)}
                              className="px-3 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-xs font-medium text-stone-200"
                            >
                              Оренда ({f.rentPerDay} ₴/д)
                            </button>
                          </>
                        )}
                        {f.ownership === 'owned' && (
                          <button
                            onClick={() => onSellField(f.id)}
                            className="px-3 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-xs text-stone-300"
                          >
                            Продати землю (+{Math.round(f.price * 0.85).toLocaleString('uk-UA')} ₴)
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Farm Buildings & Abandoned Shop */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Споруди ферми та відновлення села</h3>
                <div className="space-y-2">
                  {buildings.map((b) => (
                    <div key={b.id} className="p-3.5 rounded-lg bg-stone-900 border border-stone-800 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-white">{b.name}</div>
                        <div className="text-xs text-stone-400">
                          {b.location} · Стан: <span className="text-amber-300">{b.state}</span>
                          {b.dailyIncome > 0 && ` · Прибуток після ремонту: ${b.dailyIncome} ₴/день`}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {b.kind === 'farm_rentable' && b.state !== 'rented' && (
                          <button
                            onClick={() => onAdvanceBuilding(b.id, 'rent')}
                            className="px-3 py-1.5 rounded bg-amber-600 text-xs font-bold text-stone-950"
                          >
                            Орендувати ({b.rentPerDay} ₴/день)
                          </button>
                        )}
                        {b.kind === 'farm_ruined' && b.state === 'ruined' && (
                          <button
                            onClick={() => onAdvanceBuilding(b.id, 'step')}
                            className="px-3 py-1.5 rounded bg-lime-600 text-xs font-bold text-stone-950"
                          >
                            Відновити (18 000 ₴)
                          </button>
                        )}
                        {b.kind === 'abandoned_shop' && b.state !== 'open' && (
                          <button
                            onClick={() => onAdvanceBuilding(b.id, b.state === 'ruined' ? 'buy' : 'step')}
                            className="px-3 py-1.5 rounded bg-amber-600 text-xs font-bold text-stone-950"
                          >
                            {b.state === 'ruined'
                              ? `Купити магазин (${b.price.toLocaleString('uk-UA')} ₴)`
                              : b.state === 'step_clean'
                              ? 'Відремонтувати дах (12 000 ₴)'
                              : b.state === 'step_roof'
                              ? 'Відновити стіни (10 000 ₴)'
                              : b.state === 'step_walls'
                              ? 'Вікна, двері та товар (15 000 ₴)'
                              : 'Відкрити магазин!'}
                          </button>
                        )}
                        {b.kind === 'abandoned_shop' && b.state === 'open' && !b.hasSeller && (
                          <button
                            onClick={() => onAdvanceBuilding(b.id, 'hire_seller')}
                            className="px-3 py-1.5 rounded bg-lime-600 text-xs font-bold text-stone-950"
                          >
                            Найняти продавця (750 ₴/день)
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Workers Brigade */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Робоча бригада</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {workers.map((w) => (
                    <div key={w.id} className="p-3 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-white">{w.name}</div>
                        <div className="text-xs text-stone-400">
                          {w.role} · {w.dailyWage} ₴/день
                        </div>
                      </div>
                      <button
                        onClick={() => onToggleWorker(w.id)}
                        className={`px-3 py-1.5 rounded text-xs font-bold ${
                          w.hired ? 'bg-red-900/70 text-red-200' : 'bg-emerald-700 text-white'
                        }`}
                      >
                        {w.hired ? 'Звільнити' : 'Найняти'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hired Workers on Player Machinery */}
              <div>
                <h3 className="text-sm font-bold text-white mb-1">Наймити на власну техніку (600 ₴/хв)</h3>
                <p className="text-[11px] text-stone-400 mb-2">
                  Наймит сам виїде на найближче власне чи орендоване поле й виконуватиме оранку, посів або жнива, доки ви займаєтесь іншим.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {vehicles
                    .filter((v) => {
                      if (!v.owned && !v.rented) return false;
                      const sp = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                      return sp && (sp.category === 'tractor' || sp.category === 'combine' || sp.category === 'motoblock');
                    })
                    .map((v) => {
                      const sp = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                      const isActive = hiredWorkerUids.includes(v.uid);
                      return (
                        <div
                          key={v.uid}
                          className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                            isActive ? 'bg-emerald-950/50 border-emerald-600/60' : 'bg-stone-900 border-stone-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{sp?.name || v.specId}</div>
                            <div className="text-[11px] text-stone-400 font-mono-tech tabular-nums">
                              Пальне: {Math.round(v.fuel)} / {sp ? getEffectiveFuelCapacity(sp, v) : 0} л
                              {isActive ? ' · В роботі на полі' : ''}
                            </div>
                          </div>
                          <button
                            onClick={() => onToggleVehicleWorker(v.uid)}
                            className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 ${
                              isActive
                                ? 'bg-red-800/80 hover:bg-red-700 text-red-100'
                                : 'bg-amber-600 hover:bg-amber-500 text-stone-950'
                            }`}
                          >
                            {isActive ? 'Зупинити' : 'Запустити наймита'}
                          </button>
                        </div>
                      );
                    })}
                  {vehicles.filter((v) => {
                    if (!v.owned && !v.rented) return false;
                    const sp = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                    return sp && (sp.category === 'tractor' || sp.category === 'combine' || sp.category === 'motoblock');
                  }).length === 0 && (
                    <div className="p-3 rounded-lg bg-stone-900 border border-stone-800 text-xs text-stone-400 col-span-full">
                      У вас поки немає тракторів, комбайнів чи мотоблоків. Придбайте техніку у вкладці «Доставка (Товари)».
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {app === 'plants' && (
            <div className="space-y-5">
              {/* Greenhouse & Orchard */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Теплиця (помідори, огірки, перець, часник, цибуля)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(GREENHOUSE_CATALOG) as GreenhouseCropId[]).map((gid) => (
                    <div key={gid} className="p-2.5 rounded-lg bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-white">{GREENHOUSE_CATALOG[gid].name}</div>
                        <div className="font-mono-tech text-sm font-bold text-emerald-400 tabular-nums">
                          {(stats.greenhouseProduce[gid] || 0)} кг · {GREENHOUSE_CATALOG[gid].unitPrice} ₴/кг
                        </div>
                      </div>
                      <button
                        onClick={() => onHarvestGardenItem('greenhouse', gid)}
                        className="py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-[11px] font-bold text-white"
                      >
                        Зібрати (+3 кг)
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2">Сад і Баштан (яблука, груші, полуниця, кавуни, дині, хрін)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(ORCHARD_CATALOG) as OrchardCropId[]).map((oid) => (
                    <div key={oid} className="p-2.5 rounded-lg bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-white">{ORCHARD_CATALOG[oid].name}</div>
                        <div className="font-mono-tech text-sm font-bold text-amber-300 tabular-nums">
                          {(stats.orchardProduce[oid] || 0)} кг · {ORCHARD_CATALOG[oid].unitPrice} ₴/кг
                        </div>
                      </div>
                      <button
                        onClick={() => onHarvestGardenItem('orchard', oid)}
                        className="py-1 rounded bg-amber-600 hover:bg-amber-500 text-[11px] font-bold text-stone-950"
                      >
                        Зібрати (+4 кг)
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cooking & Preserves */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                  <UtensilsCrossed className="w-4 h-4 text-orange-400" />
                  Кухня та Консервація (аджика, закрутки, випічка)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(COOKED_CATALOG) as CookedItemId[]).map((cid) => (
                    <div key={cid} className="p-3 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-white">{COOKED_CATALOG[cid].name}</div>
                        <div className="text-[11px] text-amber-300 font-mono-tech tabular-nums">
                          У коморі: {stats.cookedPantry[cid] || 0} шт · {COOKED_CATALOG[cid].price} ₴/шт
                        </div>
                      </div>
                      <button
                        onClick={() => onCookRecipe(cid)}
                        className="px-3 py-1.5 rounded bg-orange-600 hover:bg-orange-500 text-xs font-bold text-white shrink-0"
                      >
                        Приготувати
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* FS23 Production Plants */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                  <Factory className="w-4 h-4 text-sky-400" />
                  Переробні заводи та підприємства (FS23)
                </h3>
                <div className="space-y-2">
                  {(Object.keys(PLANTS_CATALOG) as ProductionPlantId[]).map((pid) => {
                    const plant = PLANTS_CATALOG[pid];
                    const owned = stats.ownedPlants.includes(pid);
                    return (
                      <div key={pid} className="p-3.5 rounded-lg bg-stone-900 border border-stone-800 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-bold text-white">{plant.name}</div>
                          <div className="text-xs text-stone-400">{plant.desc}</div>
                        </div>
                        {owned ? (
                          <button
                            onClick={() => onRunPlant(pid)}
                            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                          >
                            Запустити цикл (+{COOKED_CATALOG[plant.outputItem].name})
                          </button>
                        ) : (
                          <button
                            onClick={() => onBuyPlant(pid)}
                            className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-stone-950"
                          >
                            Купити завод ({plant.price.toLocaleString('uk-UA')} ₴)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {app === 'shop' && (
            <div className="space-y-5">
              <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Куплена або орендована техніка одразу ставиться на майданчик магазину техніки ТОВ «Колос» (з автопрокладанням GPS). Зброя — лише в салоні «Степ-Охота».
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      onSetGps({ x: 1722, z: -456, name: 'ТОВ «Колос» (Техніка)' });
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded bg-amber-500 text-stone-950 font-bold"
                  >
                    GPS → ТОВ Колос
                  </button>
                  <button
                    onClick={() => {
                      onSetGps({ x: 1292, z: -2932, name: '«Степ-Охота» (Зброя)' });
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded bg-stone-800 text-stone-100 font-semibold border border-stone-600"
                  >
                    GPS → Степ-Охота
                  </button>
                </div>
              </div>

              {/* Vehicle Purchase & Rental */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-white">Купівля та оренда техніки (доставка в магазин ТОВ «Колос»)</h3>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['all', 'Всі'],
                        ['tractor', 'Трактори'],
                        ['combine', 'Комбайни'],
                        ['car', 'Авто'],
                        ['trailer', 'Причепи'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => setVehCatFilter(id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                          vehCatFilter === id
                            ? 'bg-amber-600 text-stone-950'
                            : 'bg-stone-800 text-stone-300 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {shopConfigSpecId && (() => {
                  const cfgSpec = VEHICLE_CATALOG.find((x) => x.id === shopConfigSpecId);
                  if (!cfgSpec) return null;
                  return (
                    <div className="mb-3">
                      <PurchaseConfigurator
                        spec={cfgSpec}
                        playerMoney={stats.money}
                        onConfirmBuy={(specId, rent, cfg) => {
                          onBuyVehicle(specId, rent, cfg);
                          setShopConfigSpecId(null);
                        }}
                        onCancel={() => setShopConfigSpecId(null)}
                      />
                    </div>
                  );
                })()}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                  {VEHICLE_CATALOG.filter((sp) => {
                    if (sp.category === 'implement' && sp.implementKind === 'header') return false;
                    if (vehCatFilter === 'all') return true;
                    if (vehCatFilter === 'tractor') return sp.category === 'tractor' || sp.category === 'motoblock';
                    if (vehCatFilter === 'car') return sp.category === 'car' || sp.category === 'truck' || sp.category === 'moto';
                    if (vehCatFilter === 'trailer') return sp.category === 'implement';
                    return sp.category === vehCatFilter;
                  }).map((sp) => (
                    <div
                      key={sp.id}
                      className="p-3 rounded-lg bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{sp.name}</div>
                          <div className="text-[11px] text-stone-400">
                            {sp.powerHp > 0 ? `${sp.powerHp} к.с. · ` : ''}
                            {sp.fuelCapacity > 0 ? `Бак ${sp.fuelCapacity} л · ` : ''}
                            {sp.maxSpeedKmh > 0 ? `до ${sp.maxSpeedKmh} км/год` : 'Причіпне / Агрегат'}
                          </div>
                        </div>
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                          style={{ backgroundColor: sp.primaryColor }}
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => onBuyVehicle(sp.id, false)}
                          className="flex-1 py-1.5 px-2 rounded bg-lime-600 hover:bg-lime-500 text-[11px] font-bold text-stone-950 font-mono-tech tabular-nums"
                        >
                          Купити · {sp.price.toLocaleString('uk-UA')} ₴
                        </button>
                        {sp.category !== 'implement' && (
                          <button
                            onClick={() => setShopConfigSpecId(shopConfigSpecId === sp.id ? null : sp.id)}
                            className={`px-2 py-1.5 rounded border text-[11px] font-semibold flex items-center gap-1 ${
                              shopConfigSpecId === sp.id
                                ? 'bg-sky-600 text-white border-sky-400'
                                : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-sky-300'
                            }`}
                          >
                            <Paintbrush className="w-3 h-3" />
                            <span>Колір/Моди</span>
                          </button>
                        )}
                        {sp.rentPerDay > 0 && (
                          <button
                            onClick={() => onBuyVehicle(sp.id, true)}
                            className="px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700 text-[11px] font-semibold text-amber-300 font-mono-tech tabular-nums shrink-0"
                          >
                            Оренда {sp.rentPerDay.toLocaleString('uk-UA')} ₴
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2">Сільмаг: інструменти, запчастини та витратні матеріали</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    onClick={() => onBuySupply('parts')}
                    className="p-3 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                  >
                    <div className="text-sm font-semibold text-white">Ремкомплект запчастин (+5 шт)</div>
                    <div className="text-xs text-amber-400 font-mono-tech mt-1">2 400 ₴</div>
                  </button>
                  <button
                    onClick={() => onBuySupply('fuel')}
                    className="p-3 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                  >
                    <div className="text-sm font-semibold text-white">Каністра ДП / Бензин (20 л)</div>
                    <div className="text-xs text-amber-400 font-mono-tech mt-1">1 150 ₴</div>
                  </button>
                  <button
                    onClick={() => onBuySupply('seeds')}
                    className="p-3 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                  >
                    <div className="text-sm font-semibold text-white">Насіння посівне (+10 мішків)</div>
                    <div className="text-xs text-amber-400 font-mono-tech mt-1">3 200 ₴</div>
                  </button>
                  <button
                    onClick={() => onBuySupply('fertilizer')}
                    className="p-3 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                  >
                    <div className="text-sm font-semibold text-white">Мінеральні добрива (+8 мішків)</div>
                    <div className="text-xs text-amber-400 font-mono-tech mt-1">2 800 ₴</div>
                  </button>
                  <button
                    onClick={() => onBuySupply('feed')}
                    className="p-3 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                  >
                    <div className="text-sm font-semibold text-white">Комбікорм для тварин (+10 шт)</div>
                    <div className="text-xs text-amber-400 font-mono-tech mt-1">950 ₴</div>
                  </button>
                  <button
                    onClick={() => onBuySupply('food')}
                    className="p-3 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                  >
                    <div className="text-sm font-semibold text-white">Продукти до хати (+5 порцій)</div>
                    <div className="text-xs text-amber-400 font-mono-tech mt-1">650 ₴</div>
                  </button>
                  <button
                    onClick={() => onBuySupply('bait')}
                    className="p-3 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                  >
                    <div className="text-sm font-semibold text-white">Наживка і прикормка (+10)</div>
                    <div className="text-xs text-amber-400 font-mono-tech mt-1">180 ₴</div>
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                  <Fish className="w-4 h-4 text-sky-400" />
                  Все для риболовлі (доставка на пошту)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(FISHING_RODS_CATALOG) as FishingRodType[]).map((rid) => {
                    const rod = FISHING_RODS_CATALOG[rid];
                    const owned = stats.ownedRods.includes(rid);
                    return (
                      <div key={rid} className="p-3 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-white">{rod.name}</div>
                          <div className="text-[11px] text-stone-400">{rod.desc}</div>
                        </div>
                        {owned ? (
                          <span className="text-xs font-semibold text-lime-400 shrink-0">Є</span>
                        ) : (
                          <button
                            onClick={() => onBuySupply('rod', rid)}
                            className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white shrink-0"
                          >
                            {rod.price} ₴
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2">
                  Інструменти, бензопили та електроінструмент (Dnipro-M, STIHL, Makita, DeWALT, Урал)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(TOOLS_CATALOG) as ToolId[]).map((tid) => {
                    const owned = stats.toolsOwned.includes(tid);
                    const spec = TOOLS_CATALOG[tid];
                    const powerLabel =
                      spec.powerKind === 'cord_220v'
                        ? 'Дріт 220В'
                        : spec.powerKind === 'battery'
                        ? 'Акумулятор'
                        : spec.powerKind === 'petrol'
                        ? 'Бензин'
                        : 'Ручний';
                    return (
                      <div key={tid} className="p-3 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: spec.color }} />
                            <span className="text-xs font-semibold text-white">{spec.name}</span>
                            <span className="text-[10px] font-mono-tech text-sky-300">{powerLabel}</span>
                          </div>
                          <div className="text-[11px] text-stone-400 mt-0.5">{spec.desc}</div>
                        </div>
                        {owned ? (
                          <span className="text-xs font-semibold text-lime-400 shrink-0">Куплено</span>
                        ) : (
                          <button
                            onClick={() => onBuySupply('tool', tid)}
                            className="px-3 py-1.5 rounded bg-amber-600 text-xs font-bold text-stone-950 shrink-0"
                          >
                            {spec.price} ₴
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-lime-400" />
                  Фінансовий журнал
                </h3>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {finances.slice(0, 15).map((rec) => (
                    <div key={rec.id} className="flex justify-between text-xs px-3 py-1.5 rounded bg-stone-900">
                      <span className="text-stone-300">
                        День {rec.day} · {rec.label}
                      </span>
                      <span className={`font-mono-tech font-bold tabular-nums ${rec.amount >= 0 ? 'text-lime-400' : 'text-red-400'}`}>
                        {rec.amount >= 0 ? '+' : ''}
                        {rec.amount.toLocaleString('uk-UA')} ₴
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {app === 'contacts' && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Dog className="w-4 h-4 text-amber-400" />
                    Комора, мʼясо, гриби та продукція (Молоко: {stats.milkLiters} л · Яйця: {stats.eggsCount} · Кролі: {stats.rabbitsCount} · Голуби: {stats.pigeonFlockSize})
                  </h3>
                  <button
                    onClick={onSellFarmGoods}
                    className="px-3 py-1.5 rounded bg-lime-600 hover:bg-lime-500 text-xs font-bold text-stone-950"
                  >
                    Продати фермерські товари
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3 text-xs">
                  <div className="p-2 rounded bg-stone-900 border border-stone-800">Свинина: <strong>{stats.meatInventory.pork.toFixed(1)} кг</strong></div>
                  <div className="p-2 rounded bg-stone-900 border border-stone-800">Яловичина: <strong>{stats.meatInventory.beef.toFixed(1)} кг</strong></div>
                  <div className="p-2 rounded bg-stone-900 border border-stone-800">Кролятина: <strong>{stats.meatInventory.rabbit.toFixed(1)} кг</strong></div>
                  <div className="p-2 rounded bg-stone-900 border border-stone-800">Птиця/Качка: <strong>{stats.meatInventory.poultry.toFixed(1)} кг</strong></div>
                  <div className="p-2 rounded bg-stone-900 border border-stone-800">Дичина: <strong>{(stats.meatInventory.game + stats.huntingMeatKg).toFixed(1)} кг</strong></div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-xs">
                  {(Object.keys(MUSHROOM_CATALOG) as (keyof typeof MUSHROOM_CATALOG)[]).map((mk) => (
                    <div key={mk} className="p-2 rounded bg-stone-900 border border-stone-800">
                      {MUSHROOM_CATALOG[mk].name}: <strong>{(stats.mushrooms[mk] || 0).toFixed(1)} кг</strong>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {animals.map((a) => (
                    <div key={a.id} className="p-3 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-white">{a.name}</div>
                        <div className="text-xs text-stone-400">
                          Ситість {a.hunger}% · Настрій {a.happiness}%
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => onCareAnimal(a.id, 'feed')}
                          className="px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-xs text-stone-200"
                        >
                          Погодувати
                        </button>
                        {a.productReady && (
                          <button
                            onClick={() => onCareAnimal(a.id, 'collect')}
                            className="px-2.5 py-1.5 rounded bg-amber-600 text-xs font-bold text-stone-950"
                          >
                            {a.productLabel || 'Зібрати'}
                          </button>
                        )}
                        {(a.kind === 'pig' || a.kind === 'bull' || a.kind === 'rabbit') && (
                          <button
                            onClick={() => onCareAnimal(a.id, 'slaughter')}
                            className="px-2 py-1.5 rounded bg-red-900/70 hover:bg-red-800 text-[11px] font-bold text-red-100"
                          >
                            На мʼясо
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2">Мешканці громади</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {npcs.map((n) => (
                    <div key={n.id} className="p-3 rounded-lg bg-stone-900 border border-stone-800">
                      <div className="text-sm font-semibold text-white">{n.name}</div>
                      <div className="text-xs text-amber-400">
                        {n.role} · {n.village}
                      </div>
                      <p className="text-xs text-stone-300 mt-1">{n.dialogue}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {app === 'autoria' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-red-950/35 border border-red-600/40 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-base font-bold text-white flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-red-600 text-white text-xs font-black tracking-wide">AUTO.RIA</span>
                    <span>Ринок б/у авто та агротехніки</span>
                  </div>
                  <div className="text-[11px] text-stone-300 mt-0.5">
                    Перевірені оголошення по району. Куплена техніка зʼявляється на майданчику ТОВ «Колос».
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setRiaMode('buy')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      riaMode === 'buy' ? 'bg-red-600 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    Купити ({autoRiaListings.length})
                  </button>
                  <button
                    onClick={() => setRiaMode('sell')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      riaMode === 'sell' ? 'bg-red-600 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    Продати своє
                  </button>
                  {riaMode === 'buy' && (
                    <button
                      onClick={onRefreshAutoRia}
                      className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1 text-xs font-semibold"
                      title="Оновити оголошення"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {riaMode === 'buy' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {autoRiaListings.map((ad) => {
                    const spec = VEHICLE_CATALOG.find((x) => x.id === ad.specId);
                    const condColor =
                      ad.conditionPct >= 80
                        ? 'text-lime-400'
                        : ad.conditionPct >= 60
                        ? 'text-amber-400'
                        : 'text-orange-400';
                    return (
                      <div
                        key={ad.id}
                        className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-sm text-white truncate">{ad.title}</span>
                                <span className="text-[11px] font-mono-tech text-stone-400">{ad.year} р.</span>
                                {ad.isUrgent && (
                                  <span className="px-1.5 py-0.5 rounded bg-red-600/80 text-[10px] font-bold text-white">
                                    ТЕРМІНОВО
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400">
                                {ad.city} · {ad.mileageKm.toLocaleString('uk-UA')}{' '}
                                {spec?.category === 'tractor' || spec?.category === 'combine' ? 'м·год' : 'км'} · Стан:{' '}
                                <span className={`font-bold ${condColor}`}>{ad.conditionPct}%</span>
                              </div>
                            </div>
                            <span
                              className="w-4 h-4 rounded-full shrink-0 border border-white/20 mt-0.5"
                              style={{ backgroundColor: spec?.primaryColor || '#78716c' }}
                            />
                          </div>
                          <p className="text-xs text-stone-300 leading-snug">{ad.description}</p>
                          <div className="text-[11px] text-stone-500 flex items-center gap-1.5">
                            <PhoneCall className="w-3 h-3" />
                            <span>
                              {ad.sellerName} · {ad.phone}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-800">
                          <div className="font-mono-tech text-base font-black text-lime-400 tabular-nums">
                            {ad.price.toLocaleString('uk-UA')} ₴
                          </div>
                          <div className="flex gap-1.5">
                            {!ad.bargainUsed && (
                              <button
                                onClick={() => onBargainAutoRia(ad.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-[11px] font-semibold text-amber-300"
                              >
                                Торг
                              </button>
                            )}
                            <button
                              onClick={() => onBuyAutoRia(ad)}
                              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
                            >
                              Купити
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {autoRiaListings.length === 0 && (
                    <div className="col-span-full p-6 rounded-xl bg-stone-900 border border-stone-800 text-center text-xs text-stone-400">
                      Усі оголошення розкупили! Натисніть кнопку оновлення, щоб побачити нові пропозиції.
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {vehicles
                    .filter((v) => v.owned)
                    .map((v) => {
                      const sp = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                      const vals = Object.values(v.parts || {});
                      const avgCond = vals.length
                        ? Math.round(vals.reduce((a, b) => a + b.health, 0) / vals.length)
                        : 85;
                      const payout = Math.max(
                        1500,
                        Math.round(((sp?.price || 20000) * (0.48 + (avgCond / 100) * 0.34)) / 100) * 100
                      );
                      return (
                        <div
                          key={v.uid}
                          className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">{sp?.name || v.specId}</div>
                            <div className="text-xs text-stone-400 font-mono-tech tabular-nums">
                              Стан: {avgCond}% · Оцінка: {payout.toLocaleString('uk-UA')} ₴
                            </div>
                          </div>
                          <button
                            onClick={() => onSellVehicleAutoRia(v.uid, payout)}
                            className="px-3 py-1.5 rounded-lg bg-lime-600 hover:bg-lime-500 text-xs font-bold text-stone-950 shrink-0"
                          >
                            Продати
                          </button>
                        </div>
                      );
                    })}
                  {vehicles.filter((v) => v.owned).length === 0 && (
                    <div className="col-span-full p-5 rounded-xl bg-stone-900 border border-stone-800 text-center text-xs text-stone-400">
                      У вас немає власної техніки для продажу.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {app === 'olx' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-teal-950/40 border border-teal-500/40 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-base font-bold text-white flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-teal-400 text-stone-950 text-xs font-black tracking-wider">OLX</span>
                    <span>Оголошення, барахолка та OLX Доставка</span>
                  </div>
                  <div className="text-[11px] text-stone-300 mt-0.5">
                    Купуйте б/у інструменти та матеріали зі знижкою або продавайте врожай, шкіри та дрова на +15% дорожче!
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setOlxMode('buy')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      olxMode === 'buy' ? 'bg-teal-400 text-stone-950' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    Купити ({olxListings.length})
                  </button>
                  <button
                    onClick={() => setOlxMode('sell')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      olxMode === 'sell' ? 'bg-teal-400 text-stone-950' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    Продати (+15%)
                  </button>
                  {olxMode === 'buy' && (
                    <button
                      onClick={onRefreshOlx}
                      className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1 text-xs font-semibold"
                      title="Оновити оголошення OLX"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {olxMode === 'buy' ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['all', 'Всі'],
                        ['tools', 'Інструмент'],
                        ['agro', 'Агро'],
                        ['auto', 'Автотовари'],
                        ['fishing', 'Рибалка'],
                        ['household', 'Дім'],
                      ] as const
                    ).map(([cid, label]) => (
                      <button
                        key={cid}
                        onClick={() => setOlxCat(cid)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                          olxCat === cid ? 'bg-teal-400 text-stone-950' : 'bg-stone-800 text-stone-300 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {olxListings
                      .filter((it) => olxCat === 'all' || it.category === olxCat)
                      .map((it) => (
                        <div
                          key={it.id}
                          className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-bold text-xs sm:text-sm text-white leading-snug">{it.title}</div>
                              {it.olxDelivery && (
                                <span className="px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-400/50 text-[10px] font-bold text-teal-300 shrink-0">
                                  OLX Доставка
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-stone-400">
                              {it.city} · {it.condition} · {it.sellerName}
                            </div>
                            <p className="text-xs text-stone-300">{it.description}</p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-800">
                            <div>
                              <span className="font-mono-tech text-sm font-black text-teal-300 tabular-nums">
                                {it.price.toLocaleString('uk-UA')} ₴
                              </span>
                              <span className="ml-2 text-[11px] text-stone-500 line-through font-mono-tech tabular-nums">
                                {it.oldPrice.toLocaleString('uk-UA')} ₴
                              </span>
                            </div>
                            <button
                              onClick={() => onBuyOlx(it)}
                              className="px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-xs font-bold text-stone-950"
                            >
                              Купити
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white">Шкіри диких тварин</div>
                      <div className="text-xs text-stone-400 font-mono-tech tabular-nums">
                        Є: {stats.animalPelts} шт · {Math.round(stats.animalPelts * 650).toLocaleString('uk-UA')} ₴
                      </div>
                    </div>
                    <button
                      disabled={stats.animalPelts <= 0}
                      onClick={() => onSellOlxBundle('pelts')}
                      className="px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 disabled:opacity-40 text-xs font-bold text-stone-950 shrink-0"
                    >
                      Продати
                    </button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white">Дичина та домашнє мʼясо</div>
                      <div className="text-xs text-stone-400 font-mono-tech tabular-nums">
                        Є:{' '}
                        {(
                          stats.huntingMeatKg +
                          stats.meatInventory.game +
                          stats.meatInventory.poultry +
                          stats.meatInventory.pork +
                          stats.meatInventory.beef +
                          stats.meatInventory.rabbit
                        ).toFixed(1)}{' '}
                        кг
                      </div>
                    </div>
                    <button
                      disabled={
                        stats.huntingMeatKg +
                          stats.meatInventory.game +
                          stats.meatInventory.poultry +
                          stats.meatInventory.pork +
                          stats.meatInventory.beef +
                          stats.meatInventory.rabbit <=
                        0.1
                      }
                      onClick={() => onSellOlxBundle('meat')}
                      className="px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 disabled:opacity-40 text-xs font-bold text-stone-950 shrink-0"
                    >
                      Продати
                    </button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white">Дрова рубані</div>
                      <div className="text-xs text-stone-400 font-mono-tech tabular-nums">
                        Є: {stats.firewoodStock} шт · {Math.round(stats.firewoodStock * 185).toLocaleString('uk-UA')} ₴
                      </div>
                    </div>
                    <button
                      disabled={stats.firewoodStock <= 0}
                      onClick={() => onSellOlxBundle('firewood')}
                      className="px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 disabled:opacity-40 text-xs font-bold text-stone-950 shrink-0"
                    >
                      Продати
                    </button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white">Домашнє молоко та яйця</div>
                      <div className="text-xs text-stone-400 font-mono-tech tabular-nums">
                        {stats.milkLiters} л молока · {stats.eggsCount} яєць
                      </div>
                    </div>
                    <button
                      disabled={stats.milkLiters <= 0 && stats.eggsCount <= 0}
                      onClick={() => onSellOlxBundle('milk_eggs')}
                      className="px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 disabled:opacity-40 text-xs font-bold text-stone-950 shrink-0"
                    >
                      Продати
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
