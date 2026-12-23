import { useCallback, useEffect, useRef, useState } from 'react';
import { BazaarModal } from './components/BazaarModal';
import { CheatMenuModal } from './components/CheatMenuModal';
import { CombineComputerModal } from './components/CombineComputerModal';
import { DistrictShopKind, DistrictShopModal } from './components/DistrictShopModal';
import { FishingModal } from './components/FishingModal';
import { GameHUD } from './components/GameHUD';
import { HouseholdCookbookModal, HouseholdTab } from './components/HouseholdCookbookModal';
import { HuntingOverlay } from './components/HuntingOverlay';
import { ConsumableKey, InventoryModal } from './components/InventoryModal';
import { PoiModal } from './components/PoiModal';
import { PurchaseConfigPayload } from './components/PurchaseConfigurator';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RepairModal } from './components/RepairModal';
import { SettingsMenu } from './components/SettingsMenu';
import { SmartphoneModal } from './components/SmartphoneModal';
import { TouchControls } from './components/TouchControls';
import { TuningResaleModal } from './components/TuningResaleModal';
import { WorldMapModal } from './components/WorldMapModal';
import { gameAudio } from './game/audio';
import { StavEngine } from './game/StavEngine';
import {
  AnimalData,
  AutoRiaListing,
  CafeMenuItem,
  ControlMode,
  CookbookRecipeId,
  CookedItemId,
  CropType,
  FarmBuilding,
  FieldData,
  FinanceRecord,
  FishingRodType,
  GraphicsSettings,
  GreenhouseCropId,
  HudSettings,
  HuntingRifleId,
  KeyBindings,
  MushroomId,
  NPCData,
  OilChangeStep,
  OlxListing,
  OrchardCropId,
  PlayerStats,
  PoiModalKind,
  PostalOrder,
  ProductionPlantId,
  QuestData,
  SaveSlotMeta,
  ScopeOptionId,
  Season,
  SpeargunId,
  SteerStyle,
  TelemetrySnapshot,
  ThrottleStyle,
  TireType,
  ToolId,
  VehicleInstance,
  VehicleModificationId,
  VehiclePartId,
  WeatherType,
  WorkerData,
} from './game/types';
import {
  COOKBOOK_RECIPES,
  COOKED_CATALOG,
  createDefaultParts,
  createInitialAnimals,
  createInitialBuildings,
  createInitialFields,
  createInitialNPCs,
  createInitialPlayerStats,
  createInitialQuests,
  createInitialVehicles,
  createInitialWorkers,
  CROP_CATALOG,
  DAYS_PER_SEASON,
  DEFAULT_HUD_SETTINGS,
  DEFAULT_KEYBINDINGS,
  doesToolRepairPart,
  ensureVehicleMaintenance,
  FISHING_RODS_CATALOG,
  FURNITURE_CATALOG,
  generateAutoRiaListings,
  generateOlxListings,
  getEffectiveFuelCapacity,
  GRAPHICS_PRESETS,
  GREENHOUSE_CATALOG,
  HUNTING_RIFLES,
  INITIAL_POSTAL_ORDERS,
  MUSHROOM_CATALOG,
  ORCHARD_CATALOG,
  PLANTS_CATALOG,
  rollWeatherForSeason,
  SEASON_LABELS,
  SEASONS_ORDER,
  SPEARGUNS_CATALOG,
  TIME_SCALE_OPTIONS,
  TIRE_TYPE_LABELS,
  TOOLS_CATALOG,
  VEHICLE_CATALOG,
  VEHICLE_MOD_CATALOG,
} from './game/worldData';

const SAVE_KEY_PREFIX = 'stav3d_save_slot_';

function advanceCalendarDay(s: PlayerStats) {
  const nextDay = s.day + 1;
  let nextSeasonDay = (s.seasonDay || 1) + 1;
  let nextSeason = s.season;
  if (nextSeasonDay > DAYS_PER_SEASON) {
    nextSeasonDay = 1;
    const idx = SEASONS_ORDER.indexOf(s.season);
    nextSeason = SEASONS_ORDER[(idx + 1) % SEASONS_ORDER.length];
  }
  const nextWeather = rollWeatherForSeason(nextSeason, nextDay * 7 + nextSeasonDay);
  return { nextDay, nextSeasonDay, nextSeason, nextWeather };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StavEngine | null>(null);

  const [started, setStarted] = useState(false);
  const [loadingGame, setLoadingGame] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [controlMode, setControlMode] = useState<ControlMode>('simulator');
  const [throttleStyle, setThrottleStyle] = useState<ThrottleStyle>('pedals');
  const [steerStyle, setSteerStyle] = useState<SteerStyle>('wheel');
  const [graphics, setGraphics] = useState<GraphicsSettings>(() => {
    try {
      const saved = localStorage.getItem('stav3d_graphics');
      if (saved) return { ...GRAPHICS_PRESETS.HIGH, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return GRAPHICS_PRESETS.HIGH;
  });
  useEffect(() => {
    try {
      localStorage.setItem('stav3d_graphics', JSON.stringify(graphics));
    } catch {
      // ignore storage errors
    }
  }, [graphics]);
  const [keyBindings, setKeyBindings] = useState<KeyBindings>(DEFAULT_KEYBINDINGS);
  const [volumes, setVolumes] = useState({ engine: 0.9, transmission: 0.85, environment: 0.9 });
  const [touchEnabled, setTouchEnabled] = useState<boolean>(() =>
    typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)
  );
  const [hudSettings, setHudSettings] = useState<HudSettings>(() => {
    try {
      const saved = localStorage.getItem('stav3d_hud_settings');
      if (saved) return { ...DEFAULT_HUD_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_HUD_SETTINGS;
  });
  const handleUpdateHudSettings = useCallback((next: Partial<HudSettings>) => {
    setHudSettings((prev) => {
      const merged = { ...prev, ...next };
      try {
        localStorage.setItem('stav3d_hud_settings', JSON.stringify(merged));
      } catch {
        // ignore storage errors
      }
      return merged;
    });
  }, []);

  // World & economy state
  const [stats, setStats] = useState<PlayerStats>(createInitialPlayerStats);
  const [vehicles, setVehicles] = useState<VehicleInstance[]>(createInitialVehicles);
  const [fields, setFields] = useState<FieldData[]>(createInitialFields);
  const [buildings, setBuildings] = useState<FarmBuilding[]>(createInitialBuildings);
  const [animals, setAnimals] = useState<AnimalData[]>(createInitialAnimals);
  const [npcs] = useState<NPCData[]>(createInitialNPCs);
  const [quests, setQuests] = useState<QuestData[]>(createInitialQuests);
  const [workers, setWorkers] = useState<WorkerData[]>(createInitialWorkers);
  const [finances, setFinances] = useState<FinanceRecord[]>([
    { id: 'f_init', day: 1, label: 'Стартовий капітал господарства', amount: 165000 },
  ]);
  const [postalOrders, setPostalOrders] = useState<PostalOrder[]>(() => {
    try {
      const saved = localStorage.getItem('stav3d_postal_orders');
      if (saved) return JSON.parse(saved) as PostalOrder[];
    } catch {
      // ignore storage errors
    }
    return INITIAL_POSTAL_ORDERS;
  });
  useEffect(() => {
    try {
      localStorage.setItem('stav3d_postal_orders', JSON.stringify(postalOrders));
    } catch {
      // ignore
    }
  }, [postalOrders]);
  const [agroStorageTier, setAgroStorageTier] = useState<number>(0);

  const [gpsTarget, setGpsTarget] = useState<{ x: number; z: number; name: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<
    | 'none'
    | 'phone'
    | 'map'
    | 'settings'
    | 'repair'
    | 'npc'
    | 'fishing'
    | 'bazaar'
    | 'combine_computer'
    | 'tuning'
    | 'cheat'
    | 'household'
    | 'district_shop'
    | 'inventory'
    | 'poi'
  >('none');
  const [activePoiModal, setActivePoiModal] = useState<{ kind: PoiModalKind; id: string } | null>(null);
  const [repairVehicleUid, setRepairVehicleUid] = useState<string | null>(null);
  const [repairInitialTab, setRepairInitialTab] = useState<'parts' | 'oil' | 'tires' | 'tools' | 'tuning'>('parts');
  const [householdInitialTab, setHouseholdInitialTab] = useState<HouseholdTab>('cookbook');
  const [furnitureBrandFilter, setFurnitureBrandFilter] = useState<'all' | 'Епіцентр' | 'Модерн'>('all');
  const [districtShopKind, setDistrictShopKind] = useState<DistrictShopKind>('shop_atb_inhulets');
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [fishingSpotId, setFishingSpotId] = useState<string>('veselyi_stav');
  const [activeToolId, setActiveToolId] = useState<ToolId | null>(null);
  const [hiredWorkerUids, setHiredWorkerUids] = useState<string[]>([]);
  const [autoRiaListings, setAutoRiaListings] = useState<AutoRiaListing[]>(() => generateAutoRiaListings(1001));
  const [olxListings, setOlxListings] = useState<OlxListing[]>(() => generateOlxListings(2002));

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    speedKmh: 0,
    rpm: 0,
    maxRpm: 3200,
    gear: 0,
    autoGear: 'N',
    clutch: 0,
    throttlePct: 0,
    steerDeg: 0,
    engineOn: false,
    engineStalled: false,
    accOn: false,
    cabinLightOn: false,
    wipersOn: false,
    carWindowOpen: false,
    hasElectricWindows: false,
    ignitionHoldProgress: 0,
    engineWarmupSecLeft: 0,
    engineWarmupTotalSec: 15,
    engineTemp: 42,
    batteryHealth: 100,
    oilLevel: 85,
    coolantLevel: 88,
    tireType: 'summer',
    tireWear: 90,
    wheelSlip: false,
    driveMode: 'RWD',
    availableDriveModes: ['RWD'],
    hasDifflock: false,
    difflock: false,
    leftBlinker: false,
    rightBlinker: false,
    hazardLights: false,
    lightsOn: false,
    fuel: 0,
    fuelMax: 100,
    vehicleName: '',
    vehicleCategory: null,
    vehicleHealth: 100,
    inVehicle: false,
    cockpitView: true,
    handbrake: false,
    attachedImplementName: null,
    attachedHeaderName: null,
    implementLowered: false,
    implementActive: false,
    isCombine: false,
    isCombineComputerSupported: false,
    hopperOpen: false,
    augerExtended: false,
    unloadingActive: false,
    cargoFill: 0,
    cargoMax: 0,
    playerX: 0,
    playerY: 0.25,
    playerZ: 6.5,
    playerYaw: 0,
    nearestVillage: 'Веселий Став',
    interactPrompt: null,
    interactTargetType: null,
    interactTargetId: null,
    cabAimAction: null,
    cabAimLabel: null,
    holdingKolun: false,
    holdingPowerTool: null,
    powerToolHoldProgress: 0,
    chainsawStarted: false,
    chainsawHorizontal: false,
    nearChopStump: false,
    kolunWindup: 0,
    holdingRifle: false,
    aiming: false,
    equippedScope: 'iron',
    ammoLoaded: 5,
    ammoMagSize: 5,
    ammoReserve: 30,
    reloading: false,
    reloadProgress: 0,
    karcherTargetCleanPct: null,
    rifleId: 'toz34',
    rifleName: HUNTING_RIFLES.toz34.name,
    scopeZoom: 1,
    scopeRangeM: 0,
    scopeWindMs: 2.4,
    breathHold: 100,
    scopeTargetName: null,
    scopeTargetVital: false,
    taxiActive: false,
    taxiFare: 0,
    taxiTargetName: null,
    motoRaceActive: false,
    motoRaceTimeSec: 0,
    motoRaceCheckpoint: 0,
    motoRaceTotalCheckpoints: 8,
    fieldInfo: null,
    fps: 60,
    autoLowTriggered: false,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const addFinance = useCallback((label: string, amount: number, dayNum: number) => {
    setFinances((prev) => [{ id: `fin_${Date.now()}_${Math.random()}`, day: dayNum, label, amount }, ...prev.slice(0, 49)]);
  }, []);

  // Refs for latest state inside engine callbacks
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const fieldsRef = useRef(fields);
  fieldsRef.current = fields;
  const vehiclesRef = useRef(vehicles);
  vehiclesRef.current = vehicles;
  const animalsRef = useRef(animals);
  animalsRef.current = animals;

  const handleEngineInteract = useCallback(
    (type: string, id: string) => {
      if (type === 'vehicle_repair' || type === 'workbench') {
        const uid = id === 'garage_bench' ? vehiclesRef.current[0]?.uid : id;
        if (uid) {
          setRepairVehicleUid(uid);
          setRepairInitialTab('parts');
          setActiveModal('repair');
        }
      } else if (type === 'sto_service') {
        const uid = engineRef.current?.getNearestVehicleUid(18) || vehiclesRef.current[0]?.uid;
        if (uid) {
          setRepairVehicleUid(uid);
          setRepairInitialTab('oil');
          setActiveModal('repair');
        }
      } else if (type === 'carwash_self') {
        setActiveToolId('karcher_k5');
        engineRef.current?.equipPowerTool('karcher_k5');
        showToast('Автомийка самообслуговування: Karcher у руках! Наведіть на машину й утримуйте щоб змити бруд.');
      } else if (type === 'household') {
        setHouseholdInitialTab('cookbook');
        setFurnitureBrandFilter('all');
        setActiveModal('household');
      } else if (type === 'furniture_shop') {
        setHouseholdInitialTab('furniture');
        setFurnitureBrandFilter('Модерн');
        setActiveModal('household');
      } else if (
        type === 'shop_atb_inhulets' ||
        type === 'shop_varus_inhulets' ||
        type === 'shop_marketopt_inhulets' ||
        type === 'shop_aurora_inhulets' ||
        type === 'shop_epicentr_inhulets' ||
        type === 'shop_fishing_inhulets' ||
        type === 'shop_hunting_inhulets' ||
        type === 'shop_tools_inhulets' ||
        type === 'machinery_shop'
      ) {
        setDistrictShopKind(type);
        setActiveModal('district_shop');
      } else if (type === 'bazaar') {
        setActiveModal('bazaar');
      } else if (
        type === 'poi_oasis' ||
        type === 'poi_clover_kava' ||
        type === 'poi_ukrposhta' ||
        type === 'poi_nova_poshta' ||
        type === 'poi_agrobase' ||
        type === 'poi_church'
      ) {
        const kindMap: Record<string, PoiModalKind> = {
          poi_oasis: 'oasis',
          poi_clover_kava: 'clover_kava',
          poi_ukrposhta: 'ukrposhta',
          poi_nova_poshta: 'nova_poshta',
          poi_agrobase: 'agrobase',
          poi_church: 'church',
        };
        setActivePoiModal({ kind: kindMap[type], id });
        setActiveModal('poi');
      } else if (type === 'combine_computer') {
        setActiveModal('combine_computer');
      } else if (type === 'tuning_resale') {
        const nearUid = engineRef.current?.getNearestVehicleUid(10) || vehiclesRef.current[0]?.uid || null;
        setRepairVehicleUid(nearUid);
        setActiveModal('tuning');
      } else if (type === 'taxi_complete') {
        const fare = parseInt(id, 10) || 450;
        setStats((s) => ({ ...s, money: s.money + fare, reputation: s.reputation + 2 }));
        addFinance('Перевезення пасажира (Таксі)', fare, statsRef.current.day);
        showToast(`Пасажира доставлено! Заробіток у таксі: +${fare} ₴ (+2 репутації).`);
      } else if (type === 'toggle_door') {
        engineRef.current?.toggleHouseDoor();
      } else if (type === 'toggle_window') {
        engineRef.current?.toggleHouseWindow();
      } else if (type === 'toggle_wicket') {
        engineRef.current?.toggleYardWicket();
      } else if (type === 'toggle_gate') {
        engineRef.current?.toggleYardGate();
      } else if (type === 'use_stove') {
        if (statsRef.current.firewoodStock <= 0) {
          showToast('У печі немає дров! Наколіть дров на пеньку у дворі [E].');
          return;
        }
        if (statsRef.current.foodStock <= 0) {
          engineRef.current?.triggerStoveEffect();
          setStats((s) => ({
            ...s,
            firewoodStock: Math.max(0, s.firewoodStock - 1),
            stamina: Math.min(100, s.stamina + 18),
          }));
          showToast('Ви розтопили піч дровами (-1 дрова). У хаті тепло (+18% бадьорості).');
          return;
        }
        engineRef.current?.triggerStoveEffect();
        setStats((s) => ({
          ...s,
          firewoodStock: Math.max(0, s.firewoodStock - 1),
          foodStock: Math.max(0, s.foodStock - 1),
          hunger: Math.min(100, s.hunger + 45),
          stamina: Math.min(100, s.stamina + 25),
        }));
        showToast('Розтопили плиту на дровах і приготували гарячу страву! Ситість +45%, дрова -1.');
      } else if (type === 'mow_grass') {
        setStats((s) => ({ ...s, hayTons: +(s.hayTons + 0.4).toFixed(1) }));
        showToast('Траву скошено! +0.4 т сіна на господарство.');
      } else if (type === 'npc') {
        setActiveNpcId(id);
        setActiveModal('npc');
      } else if (type === 'abandoned_shop' || type === 'farm_office' || type === 'village_shop') {
        setActiveModal('phone');
        showToast(
          type === 'abandoned_shop'
            ? 'Керування відновленням магазину відкрито у смартфоні (вкладка Агро).'
            : 'Сільмаг відкрито у смартфоні.'
        );
      } else if (type === 'house_rest' || type === 'sleep_bed' || type === 'sleep_sofa') {
        setStats((s) => {
          const { nextDay, nextSeasonDay, nextSeason, nextWeather } = advanceCalendarDay(s);
          return {
            ...s,
            day: nextDay,
            seasonDay: nextSeasonDay,
            season: nextSeason,
            timeOfDay: 7.5,
            stamina: 100,
            hunger: Math.max(30, s.hunger - 12),
            weather: nextWeather,
          };
        });
        showToast(
          type === 'sleep_sofa'
            ? 'Ви поспали на дивані в хаті. Настав новий ранок, посіви підросли!'
            : 'Ви виспалися на ліжку до ранку. Настав новий день, посіви підросли!'
        );
      } else if (type === 'cut_tree') {
        const idx = parseInt(id, 10);
        if (!Number.isNaN(idx) && engineRef.current?.cutTreeByIndex(idx)) {
          setStats((s) => ({
            ...s,
            stamina: Math.max(10, s.stamina - 10),
            rawLogsStock: s.rawLogsStock + 2,
            firewoodStock: s.firewoodStock + 4,
            money: s.money + 450,
            statsCounters: { ...s.statsCounters, treesCut: s.statsCounters.treesCut + 1 },
          }));
          showToast('Дерево спиляно! +2 колоди, +4 вʼязанки дров та 450 ₴.');
        }
      } else if (type === 'cut_tree_knotty') {
        const idx = parseInt(id, 10);
        if (!Number.isNaN(idx) && engineRef.current?.cutTreeByIndex(idx)) {
          setStats((s) => ({
            ...s,
            stamina: Math.max(10, s.stamina - 12),
            knottyLogsStock: s.knottyLogsStock + 2,
            rawLogsStock: s.rawLogsStock + 2,
            money: s.money + 450,
            statsCounters: { ...s.statsCounters, treesCut: s.statsCounters.treesCut + 1 },
          }));
          showToast('Дерево спиляно на чурбаки! Підійдіть до пенька з колуном, щоб нарубати дров (+450 ₴).');
        }
      } else if (type === 'cellar') {
        setStats((s) => ({ ...s, hunger: Math.min(100, s.hunger + 30) }));
        showToast('Ви перекусили домашніми запасами з погреба (+30% ситості).');
      } else if (type === 'chop_wood') {
        const power = parseInt(id, 10) || 75;
        const gained = power >= 75 ? 4 : 2;
        setStats((s) => {
          const useKnotty = s.knottyLogsStock > 0;
          return {
            ...s,
            stamina: Math.max(15, s.stamina - (power >= 75 ? 7 : 5)),
            knottyLogsStock: useKnotty ? Math.max(0, s.knottyLogsStock - 1) : s.knottyLogsStock,
            firewoodStock: s.firewoodStock + gained,
          };
        });
        showToast(
          power >= 75
            ? `Потужний удар колуном! Поліно розколото (+${gained} вʼязанки дров)!`
            : `Поліно розколото (+${gained} вʼязанки дров). Для +4 замахуйтесь вище!`
        );
      } else if (type === 'well') {
        gameAudio.playWaterSplash();
        setStats((s) => ({
          ...s,
          waterBuckets: s.waterBuckets + 2,
          thirst: Math.min(100, s.thirst + 40),
          stamina: Math.min(100, s.stamina + 15),
        }));
        showToast('Набрано +2 відра свіжої криничної води! Спрага +40%, бадьорість +15%.');
      } else if (type === 'carve_spoon') {
        setStats((s) => {
          if (s.rawLogsStock <= 0 && s.firewoodStock <= 0) {
            showToast('Потрібна колода або поліно для вирізання ложки!');
            return s;
          }
          showToast('Вирізано деревʼяну ложку (+1 шт, можна продати на базарі)!');
          return {
            ...s,
            rawLogsStock: s.rawLogsStock > 0 ? s.rawLogsStock - 1 : s.rawLogsStock,
            firewoodStock: s.rawLogsStock > 0 ? s.firewoodStock : Math.max(0, s.firewoodStock - 1),
            carvedSpoons: s.carvedSpoons + 1,
          };
        });
      } else if (type === 'yard_clean') {
        gameAudio.playCleaningSound('sweep');
        setStats((s) => ({
          ...s,
          yardSnow: id === 'shovel' ? Math.max(0, s.yardSnow - 28) : s.yardSnow,
          yardLeaves: id === 'broom' ? Math.max(0, s.yardLeaves - 28) : s.yardLeaves,
          mood: Math.min(100, s.mood + 6),
          stamina: Math.max(10, s.stamina - 4),
        }));
        showToast(id === 'shovel' ? 'Сніг у дворі частково розчищено!' : 'Листя у дворі підметено!');
      } else if (type === 'moto_race') {
        engineRef.current?.startMotoRace();
      } else if (type === 'moto_race_finish') {
        const sec = parseFloat(id) || 45;
        setStats((s) => {
          const best = s.statsCounters.bestRaceSec;
          return {
            ...s,
            money: s.money + 1200,
            reputation: s.reputation + 4,
            statsCounters: {
              ...s.statsCounters,
              racesCompleted: s.statsCounters.racesCompleted + 1,
              bestRaceSec: best === null ? sec : Math.min(best, sec),
            },
          };
        });
        addFinance(`Перемога на Мототреку (${sec.toFixed(1)} с)`, 1200, statsRef.current.day);
        showToast(`ФІНІШ МОТОТРЕКУ за ${sec.toFixed(1)} с! Нагорода +1 200 ₴ і +4 репутації!`);
      } else if (type === 'km_driven') {
        const deltaKm = parseFloat(id) || 0;
        if (deltaKm > 0) {
          setStats((s) => ({
            ...s,
            statsCounters: { ...s.statsCounters, kmDriven: +(s.statsCounters.kmDriven + deltaKm).toFixed(3) },
          }));
        }
      } else if (type === 'vehicle_battery') {
        const [vUid, hStr] = id.split(':');
        const nextBat = Math.max(0, Math.min(100, parseFloat(hStr || '0')));
        if (vUid && !Number.isNaN(nextBat)) {
          setVehicles((prev) =>
            prev.map((v) =>
              v.uid === vUid
                ? { ...v, parts: { ...v.parts, battery: { ...v.parts.battery, health: Math.round(nextBat) } } }
                : v
            )
          );
        }
      } else if (type === 'tool_consume') {
        const [toolId, batDeltaStr, petDeltaStr, oilDeltaStr, sharpDeltaStr] = id.split(':');
        const batD = parseFloat(batDeltaStr || '0');
        const petD = parseFloat(petDeltaStr || '0');
        const oilD = parseFloat(oilDeltaStr || '0');
        const sharpD = parseFloat(sharpDeltaStr || '0');
        setStats((s) => ({
          ...s,
          toolBatteries:
            toolId && batD > 0
              ? { ...s.toolBatteries, [toolId]: Math.max(0, (s.toolBatteries[toolId] ?? 100) - batD) }
              : s.toolBatteries,
          toolFuel:
            toolId && petD > 0
              ? { ...s.toolFuel, [toolId]: Math.max(0, +((s.toolFuel?.[toolId] ?? 0) - petD).toFixed(1)) }
              : s.toolFuel,
          chainsawOil: Math.max(0, +(s.chainsawOil - oilD).toFixed(2)),
          chainsawSharpness: Math.max(0, +(s.chainsawSharpness - sharpD).toFixed(2)),
        }));
      } else if (type === 'garden') {
        setStats((s) => ({
          ...s,
          foodStock: s.foodStock + 2,
          money: s.money + 320,
          greenhouseProduce: {
            ...s.greenhouseProduce,
            tomato: s.greenhouseProduce.tomato + 2,
            cucumber: s.greenhouseProduce.cucumber + 2,
          },
        }));
        showToast('Зібрано свіжі овочі з городу (+2 помідори, +2 огірки, +2 порції їжі).');
      } else if (type === 'fishing') {
        setFishingSpotId(id || 'veselyi_stav');
        setActiveModal('fishing');
      } else if (type === 'hunting_kill') {
        const [species, distStr, vitalFlag] = id.split(':');
        const distM = parseInt(distStr || '45', 10) || 45;
        const isVital = vitalFlag === '1';
        const meta: Record<string, { label: string; meat: number; poultry?: boolean }> = {
          boar: { label: 'Дикий кабан', meat: 34 },
          deer: { label: 'Козуля степова', meat: 22 },
          hare: { label: 'Заєць-русак', meat: 3.5 },
          fox: { label: 'Лисиця', meat: 4.0 },
          wolf: { label: 'Вовк степовий', meat: 18 },
          duck: { label: 'Дика качка (крижень)', meat: 2.2, poultry: true },
          goose: { label: 'Дика гуска сіра', meat: 4.4, poultry: true },
          pheasant: { label: 'Фазан', meat: 1.8, poultry: true },
        };
        const info = meta[species] || meta.boar;
        const gainedMeat = +(info.meat * (isVital ? 1.15 : 0.9)).toFixed(1);
        setStats((s) => ({
          ...s,
          huntingMeatKg: +(s.huntingMeatKg + gainedMeat).toFixed(1),
          huntingTrophies: s.huntingTrophies + 1,
          animalPelts: s.animalPelts + 1,
          meatInventory: {
            ...s.meatInventory,
            poultry: info.poultry ? +(s.meatInventory.poultry + gainedMeat).toFixed(1) : s.meatInventory.poultry,
            game: !info.poultry ? +(s.meatInventory.game + gainedMeat).toFixed(1) : s.meatInventory.game,
          },
          statsCounters: { ...s.statsCounters, animalsHunted: s.statsCounters.animalsHunted + 1 },
        }));
        showToast(
          `Розібрано здобич: ${info.label} (${distM} м${isVital ? ', точний постріл' : ''}) · +${gainedMeat} кг мʼяса, +1 шкіра!`
        );
      } else if (type === 'worker_wage') {
        const [, wageStr, vehName] = id.split(':');
        const wage = parseInt(wageStr || '150', 10) || 150;
        setStats((s) => {
          if (s.money < wage) {
            return s;
          }
          return { ...s, money: s.money - wage };
        });
        addFinance(`Зарплата наймиту (${vehName || 'техніка'})`, -wage, stats.day);
      } else if (type === 'worker_done') {
        const [vehName, reason] = id.split(':');
        showToast(`Наймит (${vehName || 'техніка'}): ${reason || 'роботу завершено'}`);
        setHiredWorkerUids(engineRef.current?.getHiredWorkerVehicleUids() || []);
      } else if (type === 'power_tool_repair') {
        const [vUid, tidRaw] = id.split(':');
        const tid = tidRaw as ToolId;
        const toolMeta = TOOLS_CATALOG[tid];
        let repairedCount = 0;
        setVehicles((prev) =>
          prev.map((v) => {
            if (v.uid !== vUid) return v;
            const nextParts = { ...v.parts };
            for (const key of Object.keys(nextParts) as VehiclePartId[]) {
              const p = nextParts[key];
              if (p.health < 100 && doesToolRepairPart(tid, p.id, p.requiredTool)) {
                nextParts[key] = { ...p, health: Math.min(100, p.health + 45), installed: true };
                repairedCount++;
              }
            }
            if (repairedCount === 0) {
              const lowest = (Object.keys(nextParts) as VehiclePartId[]).sort(
                (a, b) => nextParts[a].health - nextParts[b].health
              )[0];
              if (lowest && nextParts[lowest].health < 100) {
                nextParts[lowest] = { ...nextParts[lowest], health: Math.min(100, nextParts[lowest].health + 30) };
                repairedCount = 1;
              }
            }
            return { ...v, parts: nextParts };
          })
        );
        showToast(
          repairedCount > 0
            ? `${toolMeta?.name}: вузли техніки обслуговано та підтягнуто!`
            : 'Усі сумісні вузли техніки вже в ідеальному стані (100%).'
        );
      } else if (type === 'forage_forest') {
        const mKinds: MushroomId[] = ['oyster', 'champignon', 'blueleg', 'sinyukha'];
        const chosen = mKinds[Math.floor(Math.random() * mKinds.length)];
        const m = 2 + Math.floor(Math.random() * 3);
        const b = 1 + Math.floor(Math.random() * 3);
        setStats((s) => ({
          ...s,
          mushroomsCount: s.mushroomsCount + m,
          berriesCount: s.berriesCount + b,
          mushrooms: { ...s.mushrooms, [chosen]: s.mushrooms[chosen] + m },
        }));
        showToast(
          `Лісова прогулянка: знайдено ${m} кг грибів (${MUSHROOM_CATALOG[chosen].name}) та ${b} кг ягід.`
        );
      } else if (type === 'animal' || type === 'animals_yard') {
        if (id === 'tuzik') {
          gameAudio.playDogBark();
          setAnimals((prev) => prev.map((a) => (a.id === 'tuzik' ? { ...a, happiness: 100 } : a)));
          showToast('Тузик радісно гавкнув і замахав хвостом! Вірний друг.');
        } else {
          setStats((s) => ({ ...s, eggsCount: s.eggsCount + 4, milkLiters: s.milkLiters + 6 }));
          showToast('Тварин нагодовано, зібрано свіжі яйця (+4) та молоко (+6 л)!');
        }
      } else if (type === 'refuel_station') {
        const vUid = engineRef.current?.getNearestVehicleUid(7);
        if (vUid) {
          setVehicles((prev) =>
            prev.map((v) => {
              if (v.uid !== vUid) return v;
              const spec = VEHICLE_CATALOG.find((s) => s.id === v.specId);
              return { ...v, fuel: spec ? getEffectiveFuelCapacity(spec, v) : 100 };
            })
          );
          setStats((s) => ({ ...s, money: Math.max(0, s.money - 1200) }));
          showToast('Техніку заправлено до повного баку (-1 200 ₴).');
        } else {
          showToast('Підженіть техніку ближче до бочки для заправки.');
        }
      } else if (type === 'sell_grain') {
        setActiveModal('phone');
        showToast('Елеватор ТОВ «Колос»: відкрийте вкладку «Агро і Ферма» для продажу зерна.');
      } else if (type === 'field_plow') {
        setFields((prev) =>
          prev.map((f) => {
            if (f.id === id && f.state === 'fallow') {
              if (f.ownership === 'neighbor_contract' && f.contractRewardUah) {
                setStats((s) => ({
                  ...s,
                  money: s.money + f.contractRewardUah!,
                  reputation: s.reputation + 2,
                  statsCounters: { ...s.statsCounters, fieldsWorked: s.statsCounters.fieldsWorked + 1 },
                }));
                showToast(`Контракт сусіда (${f.name}) виконано! +${f.contractRewardUah} ₴!`);
                return { ...f, state: 'plowed', workProgress: 0 };
              }
              setStats((s) => ({
                ...s,
                statsCounters: { ...s.statsCounters, fieldsWorked: s.statsCounters.fieldsWorked + 1 },
              }));
              return { ...f, state: 'plowed', workProgress: 0 };
            }
            return f;
          })
        );
        showToast('Поле зорано / прокультивовано!');
      } else if (type === 'field_seed') {
        if (statsRef.current.seedsStock <= 0) {
          showToast('Немає насіння! Купіть у магазині в смартфоні або в Епіцентрі.');
          return;
        }
        const chosenCrop = statsRef.current.selectedSeedCrop || 'wheat';
        setStats((s) => ({ ...s, seedsStock: Math.max(0, s.seedsStock - 1) }));
        setFields((prev) =>
          prev.map((f) => (f.id === id && f.state === 'plowed' ? { ...f, state: 'seeded', crop: chosenCrop, workProgress: 0 } : f))
        );
        showToast(`Поле засіяно культурою «${CROP_CATALOG[chosenCrop].name}»! Переночуйте, щоб урожай дозрів.`);
      } else if (type === 'field_harvest') {
        const [fieldId, inHopperStr, overflowStr] = id.split(':');
        const f = fieldsRef.current.find((item) => item.id === fieldId);
        if (!f || f.state !== 'ripe') return;
        const crop = f.crop || 'wheat';
        const inHopper = parseFloat(inHopperStr || '0');
        const overflow = parseFloat(overflowStr || '0');
        if (overflow > 0) {
          setStats((s) => ({
            ...s,
            grainStorage: { ...s.grainStorage, [crop]: +((s.grainStorage[crop] || 0) + overflow).toFixed(1) },
          }));
        }
        setFields((prev) => prev.map((item) => (item.id === fieldId ? { ...item, state: 'fallow', crop: null, workProgress: 0 } : item)));
        setStats((s) => ({
          ...s,
          statsCounters: { ...s.statsCounters, fieldsWorked: s.statsCounters.fieldsWorked + 1 },
        }));
        setQuests((prev) =>
          prev.map((q) => (q.id === 'q_harvest_wheat' && !q.completed ? { ...q, progress: 1, completed: true } : q))
        );
        showToast(
          overflow > 0
            ? `Намолочено в бункер +${inHopper.toFixed(1)} т (надлишок +${overflow.toFixed(1)} т у сховище). Висуньте шнек [O] і висипте [G]!`
            : `Намолочено в бункер +${inHopper.toFixed(1)} т! Висуньте шнек [O] і висипте зерно [G].`
        );
      } else if (type === 'combine_unload') {
        const [cropRaw, tonsStr] = id.split(':');
        const crop = (cropRaw || 'wheat') as CropType;
        const tons = parseFloat(tonsStr || '0');
        if (tons > 0) {
          setStats((s) => ({
            ...s,
            grainStorage: { ...s.grainStorage, [crop]: +((s.grainStorage[crop] || 0) + tons).toFixed(2) },
          }));
        }
      }
    },
    [addFinance, showToast]
  );

  const interactCallbackRef = useRef(handleEngineInteract);
  interactCallbackRef.current = handleEngineInteract;

  // Mount Three.js Engine once
  useEffect(() => {
    if (!started || !canvasMountRef.current || engineRef.current) return;

    const engine = new StavEngine(canvasMountRef.current, graphics, keyBindings, controlMode, {
      onTelemetry: (t) => setTelemetry(t),
      onInteract: (type, id) => interactCallbackRef.current(type, id),
      onToast: (m) => showToast(m),
      onAutoLowQuality: () => {
        // Never downgrade graphics preset; mobile pixel ratio & zone culling optimize under the hood.
      },
      onTimeTick: (hoursDelta) => {
        setStats((s) => {
          const next = s.timeOfDay + hoursDelta;
          if (next >= 24) {
            const { nextDay, nextSeasonDay, nextSeason, nextWeather } = advanceCalendarDay(s);
            return {
              ...s,
              day: nextDay,
              seasonDay: nextSeasonDay,
              season: nextSeason,
              weather: nextWeather,
              timeOfDay: next - 24,
            };
          }
          return { ...s, timeOfDay: next };
        });
      },
    });

    engine.syncVehicles(vehiclesRef.current);
    engine.syncFields(fieldsRef.current);
    engine.syncAnimals(animalsRef.current);
    engine.syncNPCs(npcs);
    engine.setEnvironment(statsRef.current.timeOfDay, statsRef.current.season, statsRef.current.weather);
    engine.setTimeScale(statsRef.current.timeScale);
    engine.setThrottleStyle(throttleStyle);
    engine.setAmmoReserve(statsRef.current.ammoReserve);
    engine.setHuntingWeapon(
      statsRef.current.equippedRifle,
      statsRef.current.equippedScope,
      statsRef.current.dovetailMountsOwned,
      {
        dovetailMounted: statsRef.current.dovetailMounted,
        suppressorMounted: statsRef.current.suppressorMounted,
        bipodMounted: statsRef.current.bipodMounted,
      }
    );
    engine.syncToolState({
      toolBatteries: statsRef.current.toolBatteries,
      toolFuel: statsRef.current.toolFuel || {},
      toolReverse: statsRef.current.toolReverse,
      toolSpeedGear: statsRef.current.toolSpeedGear,
      petrol2TMixLiters: statsRef.current.petrol2TMixLiters,
      chainsawSharpness: statsRef.current.chainsawSharpness,
      chainsawOil: statsRef.current.chainsawOil,
    });
    engine.startLoop();
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  // Sync dynamic React state -> Engine & Audio
  useEffect(() => {
    engineRef.current?.syncVehicles(vehicles);
  }, [vehicles]);

  useEffect(() => {
    engineRef.current?.syncFields(fields);
  }, [fields]);

  useEffect(() => {
    engineRef.current?.setEnvironment(stats.timeOfDay, stats.season, stats.weather);
  }, [stats.timeOfDay, stats.season, stats.weather]);

  useEffect(() => {
    engineRef.current?.syncToolState({
      toolBatteries: stats.toolBatteries,
      toolFuel: stats.toolFuel || {},
      toolReverse: stats.toolReverse,
      toolSpeedGear: stats.toolSpeedGear,
      petrol2TMixLiters: stats.petrol2TMixLiters,
      chainsawSharpness: stats.chainsawSharpness,
      chainsawOil: stats.chainsawOil,
    });
  }, [
    stats.toolBatteries,
    stats.toolFuel,
    stats.toolReverse,
    stats.toolSpeedGear,
    stats.petrol2TMixLiters,
    stats.chainsawSharpness,
    stats.chainsawOil,
  ]);

  useEffect(() => {
    engineRef.current?.setAmmoReserve(stats.ammoReserve);
  }, [stats.ammoReserve]);

  useEffect(() => {
    engineRef.current?.setTimeScale(stats.timeScale);
  }, [stats.timeScale]);

  useEffect(() => {
    engineRef.current?.setGraphicsSettings(graphics);
  }, [graphics]);

  useEffect(() => {
    engineRef.current?.setControlMode(controlMode);
  }, [controlMode]);

  useEffect(() => {
    engineRef.current?.setThrottleStyle(throttleStyle);
  }, [throttleStyle]);

  useEffect(() => {
    engineRef.current?.setKeyBindings(keyBindings);
  }, [keyBindings]);

  useEffect(() => {
    gameAudio.setVolumeChannels(volumes);
  }, [volumes]);

  // Advance crops when day rolls over & announce season changes
  const prevDayRef = useRef(stats.day);
  const prevSeasonRef = useRef(stats.season);
  useEffect(() => {
    if (stats.day > prevDayRef.current) {
      setFields((prevF) =>
        prevF.map((f) => {
          if (f.state === 'seeded') return { ...f, state: 'growing', growthProgress: 50 };
          if (f.state === 'growing') return { ...f, state: 'ripe', growthProgress: 100 };
          return f;
        })
      );
    }
    prevDayRef.current = stats.day;
  }, [stats.day]);

  useEffect(() => {
    if (started && stats.season !== prevSeasonRef.current) {
      showToast(`Настала пора року: ${SEASON_LABELS[stats.season]} (${DAYS_PER_SEASON} днів)!`);
    }
    prevSeasonRef.current = stats.season;
  }, [stats.season, started, showToast]);

  // Check village arrival quest (Зелений Гай)
  useEffect(() => {
    if (telemetry.nearestVillage === 'Зелений Гай') {
      setQuests((prev) =>
        prev.map((q) => {
          if (q.id === 'q_deliver_zelenyi' && !q.completed) {
            setStats((s) => ({ ...s, money: s.money + q.rewardUah }));
            showToast(`Завдання «${q.title}» виконано! +${q.rewardUah} ₴`);
            return { ...q, progress: 1, completed: true };
          }
          return q;
        })
      );
    }
  }, [telemetry.nearestVillage, showToast]);

  const switchToolByIndex = useCallback(
    (idx: number) => {
      const selectable = stats.toolsOwned.filter((tid) => TOOLS_CATALOG[tid]?.kind !== 'hand');
      const curIdx = activeToolId ? selectable.indexOf(activeToolId) : -1;
      const page = curIdx >= 0 ? Math.floor(curIdx / 9) : 0;
      const target = selectable[page * 9 + idx];
      if (!target) return;
      const next = activeToolId === target ? null : target;
      setActiveToolId(next);
      engineRef.current?.equipPowerTool(next);
    },
    [stats.toolsOwned, activeToolId]
  );

  const switchToolStep = useCallback(
    (delta: -1 | 1) => {
      const selectable = stats.toolsOwned.filter((tid) => TOOLS_CATALOG[tid]?.kind !== 'hand');
      if (selectable.length === 0) return;
      const curIdx = activeToolId ? selectable.indexOf(activeToolId) : -1;
      const nextIdx = curIdx === -1 ? 0 : (curIdx + delta + selectable.length) % selectable.length;
      const next = selectable[nextIdx];
      setActiveToolId(next);
      engineRef.current?.equipPowerTool(next);
    },
    [stats.toolsOwned, activeToolId]
  );

  // Global hotkeys for Phone [P], Map [M], Esc, Tools [1-9 / Left-Right], & Secret Cheat Code "1799"
  const cheatBufRef = useRef('');
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (/^[0-9]$/.test(e.key)) {
        cheatBufRef.current = (cheatBufRef.current + e.key).slice(-4);
        if (cheatBufRef.current === '1799') {
          cheatBufRef.current = '';
          setActiveModal('cheat');
          showToast('Секретний код 1799 активовано!');
          return;
        }
        if (activeModal === 'none' && !telemetry.inVehicle && e.key >= '1' && e.key <= '9') {
          switchToolByIndex(parseInt(e.key, 10) - 1);
          return;
        }
      }
      if (activeModal === 'none' && !telemetry.inVehicle) {
        if (e.code === 'ArrowLeft') {
          switchToolStep(-1);
          return;
        } else if (e.code === 'ArrowRight') {
          switchToolStep(1);
          return;
        }
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        setActiveModal((m) => (m === 'inventory' ? 'none' : 'inventory'));
      } else if (e.code === keyBindings.phone) {
        setActiveModal((m) => (m === 'phone' ? 'none' : 'phone'));
      } else if (e.code === keyBindings.worldMap) {
        setActiveModal((m) => (m === 'map' ? 'none' : 'map'));
      } else if (e.code === 'Escape') {
        setActiveModal((m) => (m === 'none' ? 'settings' : 'none'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, keyBindings, showToast, activeModal, telemetry.inVehicle, switchToolByIndex, switchToolStep]);

  // Save / Load offline slots
  const getSaveSlots = (): (SaveSlotMeta | null)[] => {
    return [0, 1, 2, 3].map((slot) => {
      try {
        const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed.meta as SaveSlotMeta;
      } catch {
        return null;
      }
    });
  };

  const handleSaveSlot = useCallback(
    (slot: number) => {
      const payload = {
        meta: {
          slot,
          savedAt: new Date().toLocaleTimeString('uk-UA'),
          day: stats.day,
          money: stats.money,
          season: stats.season,
          village: telemetry.nearestVillage,
        } satisfies SaveSlotMeta,
        stats,
        vehicles,
        fields,
        buildings,
        quests,
        workers,
      };
      localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, JSON.stringify(payload));
      showToast(slot === 0 ? 'Автозбереження виконано.' : `Гру збережено у слот №${slot}!`);
    },
    [stats, vehicles, fields, buildings, quests, workers, telemetry.nearestVillage, showToast]
  );

  const handleLoadSlot = useCallback(
    (slot: number) => {
      try {
        const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const defaults = createInitialPlayerStats();
        const ps = parsed.stats || {};
        const loadedStats: PlayerStats = {
          ...defaults,
          ...ps,
          grainStorage: { ...defaults.grainStorage, ...(ps.grainStorage || {}) },
          greenhouseProduce: { ...defaults.greenhouseProduce, ...(ps.greenhouseProduce || {}) },
          orchardProduce: { ...defaults.orchardProduce, ...(ps.orchardProduce || {}) },
          mushrooms: { ...defaults.mushrooms, ...(ps.mushrooms || {}) },
          cookedPantry: { ...defaults.cookedPantry, ...(ps.cookedPantry || {}) },
          cookbookMeals: { ...defaults.cookbookMeals, ...(ps.cookbookMeals || {}) },
          unlockedRecipes: Array.isArray(ps.unlockedRecipes) ? ps.unlockedRecipes : defaults.unlockedRecipes,
          meatInventory: { ...defaults.meatInventory, ...(ps.meatInventory || {}) },
          plantBuffers: { ...defaults.plantBuffers, ...(ps.plantBuffers || {}) },
          toolBatteries: { ...defaults.toolBatteries, ...(ps.toolBatteries || {}) },
          toolFuel: { ...defaults.toolFuel, ...(ps.toolFuel || {}) },
          purePetrolLiters: ps.purePetrolLiters ?? defaults.purePetrolLiters,
          houseFurniture: Array.isArray(ps.houseFurniture) ? ps.houseFurniture : defaults.houseFurniture,
          ownedSpearguns: Array.isArray(ps.ownedSpearguns) ? ps.ownedSpearguns : defaults.ownedSpearguns,
          ownedRods: Array.isArray(ps.ownedRods) ? ps.ownedRods : defaults.ownedRods,
          ownedPlants: Array.isArray(ps.ownedPlants) ? ps.ownedPlants : defaults.ownedPlants,
          ownedRifles: Array.isArray(ps.ownedRifles) ? ps.ownedRifles : defaults.ownedRifles,
          toolsOwned: Array.isArray(ps.toolsOwned) ? ps.toolsOwned : defaults.toolsOwned,
          statsCounters: { ...defaults.statsCounters, ...(ps.statsCounters || {}) },
        };
        prevDayRef.current = loadedStats.day;
        prevSeasonRef.current = loadedStats.season;
        setStats(loadedStats);
        if (Array.isArray(parsed.vehicles)) {
          setVehicles(parsed.vehicles.map((v: VehicleInstance) => ensureVehicleMaintenance(v)));
        }
        if (Array.isArray(parsed.fields)) setFields(parsed.fields);
        if (Array.isArray(parsed.buildings)) setBuildings(parsed.buildings);
        if (Array.isArray(parsed.quests)) setQuests(parsed.quests);
        if (Array.isArray(parsed.workers)) setWorkers(parsed.workers);
        setActiveModal('none');
        showToast(`Завантажено збереження (День ${loadedStats.day}).`);
      } catch {
        showToast('Помилка читання збереження.');
      }
    },
    [showToast]
  );

  const handleReturnToMainMenu = useCallback(() => {
    handleSaveSlot(0);
    gameAudio.stopEngineLoop();
    setActiveModal('none');
    setStarted(false);
  }, [handleSaveSlot]);

  // Auto-save every 45 seconds once started
  useEffect(() => {
    if (!started) return;
    const id = setInterval(() => handleSaveSlot(0), 45000);
    return () => clearInterval(id);
  }, [started, handleSaveSlot]);

  // Repair handlers
  const handleToggleHood = (uid: string) => {
    setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, hoodOpen: !v.hoodOpen } : v)));
  };

  const handleRepairPart = (uid: string, partId: VehiclePartId, tool: ToolId) => {
    if (partId === 'battery') {
      if (stats.spareBatteriesStock <= 0) {
        showToast('Немає запасного АКБ! Купіть нову АКБ в Епіцентрі, БудІнструменті або на СТО.');
        return;
      }
      gameAudio.playRepairTool();
      setStats((s) => ({ ...s, spareBatteriesStock: s.spareBatteriesStock - 1 }));
      setVehicles((prev) =>
        prev.map((v) =>
          v.uid === uid
            ? { ...v, parts: { ...v.parts, battery: { ...v.parts.battery, health: 100, installed: true } } }
            : v
        )
      );
      showToast('Акумулятор на техніці замінено на новий (100%)!');
      return;
    }
    if (stats.partsStock <= 0) {
      showToast('Немає запчастин! Купіть ремкомплект у магазині або на верстаку.');
      return;
    }
    const spec = TOOLS_CATALOG[tool];
    if (spec?.kind === 'grinder') gameAudio.playPowerTool('grinder');
    else if (spec?.kind === 'impact' || spec?.kind === 'impact_wrench') gameAudio.playPowerTool('impact');
    else if (spec?.kind === 'drill' || spec?.kind === 'rotary') gameAudio.playPowerTool('drill');
    else gameAudio.playRepairTool();

    setStats((s) => ({ ...s, partsStock: s.partsStock - 1 }));
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.uid !== uid) return v;
        const p = v.parts[partId];
        if (!doesToolRepairPart(tool, partId, p.requiredTool)) return v;
        return {
          ...v,
          parts: { ...v.parts, [partId]: { ...p, health: 100, installed: true } },
        };
      })
    );
    showToast(`Вузол відремонтовано до 100% (${spec?.brand || 'Інструмент'})!`);
  };

  const handleToggleInstallPart = (uid: string, partId: VehiclePartId) => {
    gameAudio.playRepairTool();
    setVehicles((prev) =>
      prev.map((v) =>
        v.uid === uid
          ? { ...v, parts: { ...v.parts, [partId]: { ...v.parts[partId], installed: !v.parts[partId].installed } } }
          : v
      )
    );
  };

  const handleRefuelCanister = (uid: string) => {
    if (stats.fuelCanisters <= 0) {
      showToast('Немає каністр! Купіть пальне у магазині.');
      return;
    }
    setStats((s) => ({ ...s, fuelCanisters: s.fuelCanisters - 1 }));
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.uid !== uid) return v;
        const spec = VEHICLE_CATALOG.find((s) => s.id === v.specId);
        const cap = spec ? getEffectiveFuelCapacity(spec, v) : 100;
        return { ...v, fuel: Math.min(cap, v.fuel + 20) };
      })
    );
    showToast('Залито 20 л пального з каністри.');
  };

  const handleHireMechanic = (uid: string) => {
    if (stats.money < 4500) {
      showToast('Недостатньо коштів (потрібно 4 500 ₴).');
      return;
    }
    gameAudio.playRepairTool();
    setStats((s) => ({ ...s, money: s.money - 4500 }));
    addFinance('Послуги механіка (повний ремонт)', -4500, stats.day);
    setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, parts: createDefaultParts(1.16) } : v)));
    showToast('Механік повністю відремонтував машину!');
  };

  const handleOilStepAction = (uid: string, action: 'advance' | 'reset') => {
    if (action === 'reset') {
      setVehicles((prev) =>
        prev.map((v) =>
          v.uid === uid ? { ...v, oilChangeStep: 'idle', jackedUp: false, underCar: false } : v
        )
      );
      return;
    }
    const order: OilChangeStep[] = [
      'idle',
      'hood_open',
      'pan_ready',
      'jacked',
      'under_car',
      'drain_opened',
      'oil_drained',
      'old_filter_off',
      'new_filter_on',
      'drain_closed',
      'oil_filled',
    ];
    const veh = vehicles.find((v) => v.uid === uid);
    if (!veh) return;
    const cur = veh.oilChangeStep || 'idle';
    const nextIdx = order.indexOf(cur) + 1;
    if (nextIdx >= order.length) {
      setVehicles((prev) =>
        prev.map((v) => (v.uid === uid ? { ...v, oilChangeStep: 'idle', jackedUp: false, underCar: false } : v))
      );
      return;
    }
    const nextStep = order[nextIdx];
    if (nextStep === 'new_filter_on' && stats.oilFiltersStock <= 0) {
      return showToast('Немає нового масляного фільтра! Купіть в Епіцентрі.');
    }
    if (nextStep === 'oil_filled' && stats.motorOilStock <= 0) {
      return showToast('Немає нового моторного масла! Купіть в Епіцентрі.');
    }
    gameAudio.playRepairTool();
    if (nextStep === 'new_filter_on') {
      setStats((s) => ({ ...s, oilFiltersStock: Math.max(0, s.oilFiltersStock - 1) }));
    }
    if (nextStep === 'oil_drained') {
      setStats((s) => ({ ...s, wasteOilBuckets: s.wasteOilBuckets + 1 }));
    }
    if (nextStep === 'oil_filled') {
      setStats((s) => ({ ...s, motorOilStock: Math.max(0, s.motorOilStock - 1) }));
    }
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.uid !== uid) return v;
        return {
          ...v,
          oilChangeStep: nextStep,
          hoodOpen: nextStep !== 'idle' ? true : v.hoodOpen,
          jackedUp: nextStep === 'jacked' || nextStep === 'under_car' || nextStep === 'drain_opened' || nextStep === 'oil_drained' || nextStep === 'old_filter_off' || nextStep === 'new_filter_on',
          underCar: nextStep === 'under_car' || nextStep === 'drain_opened' || nextStep === 'oil_drained' || nextStep === 'old_filter_off' || nextStep === 'new_filter_on',
          oilFilterHealth: nextStep === 'new_filter_on' ? 100 : v.oilFilterHealth,
          oilLevel: nextStep === 'oil_filled' ? 100 : nextStep === 'oil_drained' ? 0 : v.oilLevel,
          oilQuality: nextStep === 'oil_filled' ? 100 : v.oilQuality,
          maintenanceLog:
            nextStep === 'oil_filled'
              ? [`День ${stats.day}: Повна заміна масла і фільтра`, ...(v.maintenanceLog || []).slice(0, 9)]
              : v.maintenanceLog,
        };
      })
    );
    if (nextStep === 'oil_filled') showToast('Моторне масло та фільтр замінено (100%)!');
  };

  const handleServiceFluidOrFilter = (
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
  ) => {
    if (kind === 'top_oil') {
      if (stats.motorOilStock <= 0) return showToast('Немає моторного масла!');
      setStats((s) => ({ ...s, motorOilStock: s.motorOilStock - 1 }));
      setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, oilLevel: 100 } : v)));
      showToast('Долито свіже моторне масло до норми.');
    } else if (kind === 'top_coolant') {
      if (stats.coolantStock <= 0) return showToast('Немає охолоджувальної рідини!');
      setStats((s) => ({ ...s, coolantStock: s.coolantStock - 1 }));
      setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, coolantLevel: 100, engineTemp: Math.min(v.engineTemp || 70, 75) } : v)));
      showToast('Охолоджувальну рідину долито!');
    } else if (kind === 'top_washer') {
      if (stats.washerFluidStock <= 0) return showToast('Немає омивайки!');
      setStats((s) => ({ ...s, washerFluidStock: s.washerFluidStock - 1 }));
      setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, washerFluidLevel: 100 } : v)));
      showToast('Омивайку залито в бачок.');
    } else if (kind === 'swap_air_filter') {
      if (stats.airFiltersStock <= 0) return showToast('Немає повітряного фільтра!');
      setStats((s) => ({ ...s, airFiltersStock: s.airFiltersStock - 1 }));
      setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, airFilterHealth: 100 } : v)));
      showToast('Встановлено новий повітряний фільтр (100%)!');
    } else if (kind === 'swap_fuel_filter') {
      if (stats.fuelFiltersStock <= 0) return showToast('Немає паливного фільтра!');
      setStats((s) => ({ ...s, fuelFiltersStock: s.fuelFiltersStock - 1 }));
      setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, fuelFilterHealth: 100 } : v)));
      showToast('Встановлено новий паливний фільтр (100%)!');
    } else if (kind === 'swap_battery') {
      if (stats.spareBatteriesStock <= 0) return showToast('Немає запасного АКБ!');
      setStats((s) => ({ ...s, spareBatteriesStock: s.spareBatteriesStock - 1 }));
      setVehicles((prev) =>
        prev.map((v) =>
          v.uid === uid
            ? { ...v, parts: { ...v.parts, battery: { ...v.parts.battery, health: 100, installed: true } } }
            : v
        )
      );
      showToast('Новий АКБ встановлено на машину (100%)!');
    } else if (kind === 'buy_swap_battery') {
      if (stats.money < 3500) return showToast('Потрібно 3 500 ₴ для купівлі і заміни АКБ на СТО.');
      setStats((s) => ({ ...s, money: s.money - 3500 }));
      addFinance('СТО: заміна АКБ 12В', -3500, stats.day);
      setVehicles((prev) =>
        prev.map((v) =>
          v.uid === uid
            ? { ...v, parts: { ...v.parts, battery: { ...v.parts.battery, health: 100, installed: true } } }
            : v
        )
      );
      showToast('На СТО придбано і встановлено нову АКБ (100%)!');
    } else if (kind === 'buy_winch') {
      if (stats.money < 6500) return showToast('Потрібно 6 500 ₴ для купівлі лебідки.');
      setStats((s) => ({ ...s, money: s.money - 6500 }));
      addFinance('Лебідка на техніку', -6500, stats.day);
      setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, winchOwned: true } : v)));
      showToast('Встановлено потужну лебідку для самовитягування!');
    } else if (kind === 'set_tire' && tireType) {
      const prices: Record<TireType, number> = { summer: 1800, winter: 2800, chains: 3600 };
      const cost = prices[tireType];
      if (stats.money < cost) return showToast(`Потрібно ${cost} ₴ для шиномонтажу.`);
      setStats((s) => ({ ...s, money: s.money - cost }));
      addFinance(`Шиномонтаж: ${TIRE_TYPE_LABELS[tireType]}`, -cost, stats.day);
      setVehicles((prev) => prev.map((v) => (v.uid === uid ? { ...v, tireType, tireWear: 100 } : v)));
      showToast(`Встановлено: ${TIRE_TYPE_LABELS[tireType]} (знос 100%)!`);
    }
    gameAudio.playRepairTool();
  };

  const handlePowerToolService = (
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
  ) => {
    if (action === 'charge_all') {
      if (!stats.toolsOwned.includes('charger')) {
        return showToast('Потрібен Зарядний пристрій АКБ! Купіть у БудІнструменті.');
      }
      const nextBat: Record<string, number> = { ...stats.toolBatteries };
      for (const k of Object.keys(nextBat)) nextBat[k] = 100;
      setStats((s) => ({ ...s, toolBatteries: nextBat }));
      showToast('Усі акумулятори інструментів заряджено до 100%!');
    } else if (action === 'charge_one' && toolId) {
      if (!stats.toolsOwned.includes('charger')) {
        return showToast('Потрібен Зарядний пристрій АКБ! Купіть у БудІнструменті.');
      }
      setStats((s) => ({ ...s, toolBatteries: { ...s.toolBatteries, [toolId]: 100 } }));
      showToast(`АКБ інструмента «${TOOLS_CATALOG[toolId]?.name || toolId}» заряджено до 100%!`);
    } else if (action === 'pour_petrol_from_canister') {
      if (stats.fuelCanisters <= 0) return showToast('Немає каністр пального!');
      setStats((s) => ({
        ...s,
        fuelCanisters: Math.max(0, s.fuelCanisters - 1),
        purePetrolLiters: +((s.purePetrolLiters || 0) + 5).toFixed(1),
      }));
      showToast('Перелито +5 л чистого бензину А-95 для суміші 2Т.');
    } else if (action === 'mix_2t') {
      if ((stats.purePetrolLiters || 0) < 5 || stats.oil2TLiters < 0.2) {
        return showToast('Потрібно 5 л чистого бензину А-95 та 0.2 л масла 2Т!');
      }
      setStats((s) => ({
        ...s,
        purePetrolLiters: +((s.purePetrolLiters || 0) - 5).toFixed(1),
        oil2TLiters: +(s.oil2TLiters - 0.2).toFixed(1),
        petrol2TMixLiters: +(s.petrol2TMixLiters + 5).toFixed(1),
      }));
      showToast('Змішано бензин + 2Т масло: готово +5 л паливної суміші!');
    } else if (action === 'refuel_tool' && toolId) {
      if (stats.petrol2TMixLiters < 0.5) {
        return showToast('Немає готової суміші бензин+2Т! Спочатку змішайте бензин і масло 2Т.');
      }
      setStats((s) => ({
        ...s,
        petrol2TMixLiters: +(s.petrol2TMixLiters - 0.5).toFixed(1),
        toolFuel: { ...s.toolFuel, [toolId]: 100 },
      }));
      gameAudio.playWaterSplash();
      showToast(`Залито 0.5 л суміші 2Т у бак: «${TOOLS_CATALOG[toolId]?.name || toolId}» (100%)!`);
    } else if (action === 'sharpen_saw') {
      gameAudio.playRepairTool();
      setStats((s) => ({ ...s, chainsawSharpness: 100 }));
      showToast('Ланцюг бензопили нагострено до 100%!');
    } else if (action === 'oil_saw') {
      if (stats.oil2TLiters < 0.2) return showToast('Немає масла 2Т!');
      setStats((s) => ({ ...s, oil2TLiters: +(s.oil2TLiters - 0.2).toFixed(1), chainsawOil: 100 }));
      showToast('Змазку ланцюга поповнено до 100%!');
    } else if (action === 'toggle_reverse') {
      setStats((s) => ({ ...s, toolReverse: !s.toolReverse }));
    } else if (action === 'toggle_speed') {
      setStats((s) => ({ ...s, toolSpeedGear: s.toolSpeedGear === 1 ? 2 : 1 }));
    }
  };

  const handlePaintVehicle = (uid: string, hex: string, cost: number, colorName: string) => {
    if (stats.money < cost) {
      showToast(`Недостатньо коштів (потрібно ${cost.toLocaleString('uk-UA')} ₴).`);
      return;
    }
    gameAudio.playRepairTool();
    setStats((s) => ({ ...s, money: s.money - cost }));
    addFinance(`Фарбування техніки: ${colorName}`, -cost, stats.day);
    setVehicles((prev) =>
      prev.map((v) => (v.uid === uid ? { ...v, customColor: hex || undefined } : v))
    );
    engineRef.current?.setVehicleCustomColor(uid, hex);
    showToast(`Техніку перефарбовано: ${colorName} (-${cost.toLocaleString('uk-UA')} ₴)!`);
  };

  const handleToggleVehicleMod = (uid: string, modId: VehicleModificationId) => {
    const veh = vehicles.find((v) => v.uid === uid);
    const mod = VEHICLE_MOD_CATALOG.find((m) => m.id === modId);
    if (!veh || !mod) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === veh.specId);
    const curMods = veh.mods || [];
    const installed = curMods.includes(modId);

    if (installed) {
      const nextMods = curMods.filter((id) => id !== modId);
      const nextStage: 0 | 1 | 2 =
        modId === 'engine_stage1' || modId === 'engine_stage2' ? 0 : veh.engineStage ?? 0;
      const nextTint = modId === 'window_tint' ? 0 : veh.windowTint ?? 0;
      const nextSidecar = modId === 'sidecar' ? false : veh.sidecarAttached;
      gameAudio.playRepairTool();
      setVehicles((prev) =>
        prev.map((v) => {
          if (v.uid !== uid) return v;
          const nextFuel = spec ? Math.min(v.fuel, getEffectiveFuelCapacity(spec, { mods: nextMods })) : v.fuel;
          return {
            ...v,
            mods: nextMods,
            engineStage: nextStage,
            windowTint: nextTint,
            sidecarAttached: nextSidecar,
            fuel: nextFuel,
          };
        })
      );
      engineRef.current?.setVehicleMods(uid, {
        mods: nextMods,
        engineStage: nextStage,
        windowTint: nextTint,
        sidecarAttached: nextSidecar,
      });
      showToast(`Модифікацію знято: ${mod.name}.`);
      return;
    }

    if (stats.money < mod.price) {
      showToast(`Потрібно ${mod.price.toLocaleString('uk-UA')} ₴ для встановлення «${mod.name}».`);
      return;
    }
    let nextMods = [...curMods];
    if (mod.exclusiveGroup) {
      nextMods = nextMods.filter((id) => {
        const other = VEHICLE_MOD_CATALOG.find((m) => m.id === id);
        return other?.exclusiveGroup !== mod.exclusiveGroup;
      });
    }
    nextMods.push(modId);
    const nextStage: 0 | 1 | 2 = nextMods.includes('engine_stage2')
      ? 2
      : nextMods.includes('engine_stage1')
      ? 1
      : 0;
    const nextTint = modId === 'window_tint' ? Math.max(0.5, veh.windowTint ?? 0) : veh.windowTint ?? 0;
    const nextSidecar = modId === 'sidecar' ? true : veh.sidecarAttached;

    gameAudio.playRepairTool();
    setStats((s) => ({ ...s, money: s.money - mod.price }));
    addFinance(`Модифікація (${spec?.name || veh.specId}): ${mod.name}`, -mod.price, stats.day);
    setVehicles((prev) =>
      prev.map((v) =>
        v.uid === uid
          ? {
              ...v,
              mods: nextMods,
              engineStage: nextStage,
              windowTint: nextTint,
              sidecarAttached: nextSidecar,
            }
          : v
      )
    );
    engineRef.current?.setVehicleMods(uid, {
      mods: nextMods,
      engineStage: nextStage,
      windowTint: nextTint,
      sidecarAttached: nextSidecar,
    });
    showToast(`Встановлено: ${mod.name} (-${mod.price.toLocaleString('uk-UA')} ₴)!`);
  };

  const spawnOrDeliverVehicle = useCallback(
    (specId: string, rent = false, conditionOverride?: number, config?: PurchaseConfigPayload) => {
      const spec = VEHICLE_CATALOG.find((s) => s.id === specId);
      if (!spec) return;
      // Spawn all purchased/rented vehicles neatly on the Kolos Machinery Shop asphalt lot
      // Salon sits at (1722, -470) depth 16 -> z: -478..-462; open lot pad is x: 1705..1739, z: -460..-442
      const lotSlots: [number, number][] = [
        [1710, -456], [1716, -456], [1722, -456], [1728, -456], [1734, -456],
        [1710, -448], [1716, -448], [1722, -448], [1728, -448], [1734, -448],
      ];
      const existingAtLot = vehicles.filter((v) => Math.hypot(v.x - 1722, v.z - (-452)) < 26);
      let chosen = lotSlots[existingAtLot.length % lotSlots.length];
      for (const slot of lotSlots) {
        if (!existingAtLot.some((ev) => Math.hypot(ev.x - slot[0], ev.z - slot[1]) < 3.6)) {
          chosen = slot;
          break;
        }
      }
      const [sx, sz] = chosen;
      let headerV: VehicleInstance | null = null;
      if (spec.category === 'combine' && spec.defaultHeaderId) {
        const hSpec = VEHICLE_CATALOG.find((s) => s.id === spec.defaultHeaderId);
        if (hSpec) {
          headerV = ensureVehicleMaintenance({
            uid: `hdr_${spec.defaultHeaderId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            specId: hSpec.id,
            x: sx,
            y: 0,
            z: sz + 4.8,
            rotationY: 0,
            fuel: 0,
            cargoFill: 0,
            cargoCrop: null,
            engineOn: false,
            hoodOpen: false,
            owned: !rent,
            rented: rent,
            attachedImplementUid: null,
            attachedHeaderUid: null,
            implementLowered: false,
            implementActive: false,
            hopperOpen: false,
            augerExtended: false,
            unloadingActive: false,
            parts: createDefaultParts(1.1),
          });
        }
      }
      const chosenMods = config?.mods ? [...config.mods] : [];
      const engineStage: 0 | 1 | 2 = chosenMods.includes('engine_stage2')
        ? 2
        : chosenMods.includes('engine_stage1')
        ? 1
        : 0;
      const windowTint = chosenMods.includes('window_tint') ? 0.5 : 0;
      const sidecarAttached = config
        ? chosenMods.includes('sidecar')
        : Boolean(spec.supportsSidecar);

      const newV: VehicleInstance = ensureVehicleMaintenance({
        uid: `v_${specId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        specId,
        x: sx,
        y: 0,
        z: sz,
        rotationY: 0,
        fuel: getEffectiveFuelCapacity(spec, { mods: chosenMods }),
        cargoFill: 0,
        cargoCrop: null,
        engineOn: false,
        hoodOpen: false,
        owned: !rent,
        rented: rent,
        attachedImplementUid: null,
        attachedHeaderUid: headerV ? headerV.uid : null,
        implementLowered: false,
        implementActive: false,
        hopperOpen: false,
        augerExtended: false,
        unloadingActive: false,
        customColor: config?.customColor,
        mods: chosenMods,
        engineStage,
        windowTint,
        sidecarAttached,
        parts: createDefaultParts(conditionOverride !== undefined ? Math.max(0.35, Math.min(1.1, conditionOverride)) : 1.1),
      });
      setVehicles((prev) => (headerV ? [...prev, newV, headerV] : [...prev, newV]));
      setGpsTarget({ x: sx, z: sz, name: `Магазин техніки ТОВ «Колос» (${spec.name})` });
      engineRef.current?.setGpsTarget({ x: sx, z: sz });
    },
    [vehicles]
  );

  // Start Loading Screen animation
  useEffect(() => {
    if (!loadingGame) return;
    setLoadingProgress(4);
    const id = setInterval(() => {
      setLoadingProgress((p) => {
        if (p >= 100) {
          clearInterval(id);
          setLoadingGame(false);
          setStarted(true);
          return 100;
        }
        return Math.min(100, p + 8 + Math.floor(Math.random() * 10));
      });
    }, 90);
    return () => clearInterval(id);
  }, [loadingGame]);

  if (loadingGame) {
    return (
      <div className="h-full w-full bg-stone-950 text-stone-100 flex flex-col items-center justify-center p-6 bg-[radial-gradient(ellipse_at_bottom,#1c3318_0%,#0c0a09_75%)]">
        <div className="w-full max-w-xl bg-stone-900/90 border border-amber-500/40 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5 text-center">
          <div className="text-xs font-mono-tech text-amber-400">Карпівська громада · с. Вільне · Веселий Став · Інгулець</div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">STAV 3D</h1>
          <div className="text-xs text-stone-300">
            Підказка: тримайте [I] або кнопку «Пуск» для запуску двигуна та прогрівайте техніку перед виїздом на поле!
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono-tech text-amber-300">
              <span>Завантаження рельєфу, 15 сіл, техніки та господарства...</span>
              <span>{loadingProgress}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-stone-800 overflow-hidden">
              <div
                style={{ width: `${loadingProgress}%` }}
                className="h-full bg-gradient-to-r from-amber-500 to-lime-400 transition-all duration-100"
              />
            </div>
          </div>
          <div className="text-[11px] text-amber-200/80">
            Попередження: усі персонажі вигадані, гра створена за мотивами Олега Висоцького (розробника).
          </div>
        </div>
      </div>
    );
  }

  // Start Screen before entering 3D world
  if (!started) {
    const slots = getSaveSlots();
    const latestSlot = slots.find((s): s is SaveSlotMeta => s !== null) || null;
    return (
      <div className="h-full w-full overflow-y-auto touch-pan-y bg-stone-950 text-stone-100 flex items-start sm:items-center justify-center p-4 sm:p-8 bg-[radial-gradient(ellipse_at_top,#292524_0%,#0c0a09_75%)]">
        <div className="my-auto w-full max-w-3xl bg-stone-900 border border-stone-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-2">
            <div className="text-xs font-mono-tech text-amber-400">
              Карпівська громада · Криворізький район · Дніпропетровська область
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">STAV 3D</h1>
            <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
              Реалістичний 3D-симулятор сільського життя: власна хата з піччю й теплицею у Веселому Ставу, мотоблок «Зубр», заводи FS23, районний базар в Інгульці, перекуп та тюнінг авто, 15 сіл і Великий Карʼєр.
            </p>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs font-medium">
              ⚠️ Попередження: всі персонажі вигадані, за мотивами Олега Висоцького (розробника).
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-semibold text-stone-300">Коробка передач і керування технікою:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => setControlMode('simulator')}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  controlMode === 'simulator'
                    ? 'bg-amber-600/20 border-amber-500 text-white'
                    : 'bg-stone-950 border-stone-800 text-stone-300 hover:border-stone-700'
                }`}
              >
                <div className="font-bold text-sm sm:text-base">Симулятор (МКПП)</div>
                <div className="text-xs text-stone-400 mt-1">
                  Ручна КПП (R, N, 1–5), педаль зчеплення [Ctrl], запуск з ключа та прогрів двигуна.
                </div>
              </button>
              <button
                onClick={() => setControlMode('arcade')}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  controlMode === 'arcade'
                    ? 'bg-amber-600/20 border-amber-500 text-white'
                    : 'bg-stone-950 border-stone-800 text-stone-300 hover:border-stone-700'
                }`}
              >
                <div className="font-bold text-sm sm:text-base">Аркада (Автомат D·N·R)</div>
                <div className="text-xs text-stone-400 mt-1">
                  АКПП D / N / R без зчеплення — запуск кнопкою або [I], плавний прогрів та вибір приводу 4×4.
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-stone-400">Спосіб подачі газу:</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setThrottleStyle('pedals')}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold ${
                      throttleStyle === 'pedals'
                        ? 'bg-amber-600/25 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    Газ педалями
                  </button>
                  <button
                    onClick={() => setThrottleStyle('slider')}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold ${
                      throttleStyle === 'slider'
                        ? 'bg-amber-600/25 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    Повзунок тяги
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-stone-400">Керування поворотом:</div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setSteerStyle('wheel')}
                    className={`py-2 px-2 rounded-lg border text-xs font-bold ${
                      steerStyle === 'wheel'
                        ? 'bg-amber-600/25 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    Кермо
                  </button>
                  <button
                    onClick={() => setSteerStyle('buttons')}
                    className={`py-2 px-2 rounded-lg border text-xs font-bold ${
                      steerStyle === 'buttons'
                        ? 'bg-amber-600/25 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    Кнопки ◄ ►
                  </button>
                  <button
                    onClick={() => setSteerStyle('slider')}
                    className={`py-2 px-2 rounded-lg border text-xs font-bold ${
                      steerStyle === 'slider'
                        ? 'bg-amber-600/25 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    Повзунок
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-stone-300">Пора року (по {DAYS_PER_SEASON} днів):</div>
              <div className="grid grid-cols-4 gap-1.5">
                {SEASONS_ORDER.map((sKey) => (
                  <button
                    key={sKey}
                    onClick={() =>
                      setStats((s) => ({
                        ...s,
                        season: sKey,
                        seasonDay: 1,
                        weather: rollWeatherForSeason(sKey, 1),
                      }))
                    }
                    className={`py-2 rounded-lg text-xs font-bold border ${
                      stats.season === sKey
                        ? 'bg-amber-600 text-stone-950 border-amber-400'
                        : 'bg-stone-950 text-stone-300 border-stone-800'
                    }`}
                  >
                    {SEASON_LABELS[sKey]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-stone-300">Швидкість часу (Time Scale):</div>
              <div className="grid grid-cols-6 gap-1.5">
                {TIME_SCALE_OPTIONS.map((sc) => (
                  <button
                    key={sc}
                    onClick={() => setStats((s) => ({ ...s, timeScale: sc }))}
                    className={`py-2 rounded-lg text-xs font-mono-tech font-bold border ${
                      stats.timeScale === sc
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-stone-950 text-stone-300 border-stone-800'
                    }`}
                  >
                    {sc}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-300">Якість графіки:</div>
            <div className="grid grid-cols-4 gap-2">
              {(['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setGraphics({ ...GRAPHICS_PRESETS[p] })}
                  className={`py-2 rounded-lg text-xs font-bold border ${
                    graphics.preset === p
                      ? 'bg-amber-600 text-stone-950 border-amber-400'
                      : 'bg-stone-950 text-stone-300 border-stone-800'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-stone-400">
              Підтримка Windows PC (WASD + Миша) та Android (сенсорний інтерфейс) · Офлайн-збереження
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <PWAInstallButton />
              {latestSlot && (
                <button
                  onClick={() => {
                    gameAudio.unlock();
                    handleLoadSlot(latestSlot.slot);
                    setLoadingGame(true);
                  }}
                  className="px-5 py-3.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-100 font-bold text-sm sm:text-base transition-colors"
                >
                  Продовжити (День {latestSlot.day})
                </button>
              )}
              <button
                onClick={() => {
                  gameAudio.unlock();
                  setLoadingGame(true);
                }}
                className="px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-base shadow-lg transition-colors"
              >
                Почати гру у Веселому Ставу
              </button>
            </div>
          </div>
        </div>
        <OfflineIndicator />
      </div>
    );
  }

  const activeSpec = telemetry.inVehicle
    ? VEHICLE_CATALOG.find((s) => s.name === telemetry.vehicleName)
    : undefined;
  const canTaxi = Boolean(activeSpec?.supportsTaxi);
  const repairVehicle = repairVehicleUid ? vehicles.find((v) => v.uid === repairVehicleUid) : null;
  const activeNpc = activeNpcId ? npcs.find((n) => n.id === activeNpcId) : null;

  const hasDeliveryVanNearby = vehicles.some((v) => {
    const sp = VEHICLE_CATALOG.find((s) => s.id === v.specId);
    return (
      (v.owned || v.rented) &&
      sp?.supportsBazaarCargo &&
      Math.hypot(v.x - telemetry.playerX, v.z - telemetry.playerZ) < 40
    );
  });

  return (
    <div className="relative w-full h-full bg-stone-950 overflow-hidden">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-stone-950/95 border border-amber-500/70 text-xs sm:text-sm font-medium text-amber-100 shadow-2xl max-w-md text-center">
          {toast}
        </div>
      )}

      {/* Main HUD */}
      <GameHUD
        telemetry={telemetry}
        stats={stats}
        controlMode={controlMode}
        throttleStyle={throttleStyle}
        canTaxi={canTaxi}
        winchOwned={Boolean(vehicles.find((v) => v.uid === engineRef.current?.getActiveVehicleUid())?.winchOwned)}
        activeQuest={quests.find((q) => !q.completed)}
        gpsTarget={gpsTarget}
        touchEnabled={touchEnabled}
        activeToolId={activeToolId}
        hudSettings={hudSettings}
        onUpdateHudSettings={handleUpdateHudSettings}
        onOpenInventory={() => setActiveModal((m) => (m === 'inventory' ? 'none' : 'inventory'))}
        onToggleTouch={() => setTouchEnabled((v) => !v)}
        onOpenPhone={() => setActiveModal('phone')}
        onOpenMap={() => setActiveModal('map')}
        onOpenSettings={() => setActiveModal('settings')}
        onOpenRepair={() => {
          const uid = engineRef.current?.getNearestVehicleUid(8) || vehicles[0]?.uid;
          if (uid) {
            setRepairVehicleUid(uid);
            setRepairInitialTab('parts');
            setActiveModal('repair');
          }
        }}
        onOpenHousehold={() => {
          setHouseholdInitialTab('cookbook');
          setFurnitureBrandFilter('all');
          setActiveModal('household');
        }}
        onOpenCombineComputer={() => setActiveModal('combine_computer')}
        onInteractClick={() => engineRef.current?.handleInteractPress()}
        onExecuteCabAction={(action) => engineRef.current?.executeCabAction(action)}
        onToggleTaxi={() => engineRef.current?.toggleTaxiJob()}
        onCycleTimeScale={() => {
          setStats((s) => {
            const idx = TIME_SCALE_OPTIONS.indexOf(s.timeScale as (typeof TIME_SCALE_OPTIONS)[number]);
            const nextScale = TIME_SCALE_OPTIONS[(idx + 1) % TIME_SCALE_OPTIONS.length] ?? 30;
            showToast(`Швидкість часу (Time Scale): ${nextScale}×`);
            return { ...s, timeScale: nextScale };
          });
        }}
        onSwitchVehicle={(d) => engineRef.current?.switchVehicle(d)}
        onToggleCamera={() => engineRef.current?.toggleCameraView()}
        onToggleAcc={() => engineRef.current?.toggleAccPower()}
        onToggleCabinLight={() => engineRef.current?.toggleCabinLight()}
        onToggleWipers={() => engineRef.current?.toggleWipers()}
        onToggleCarWindow={() => engineRef.current?.toggleCarWindow()}
        onToggleLights={() => engineRef.current?.toggleHeadlights()}
        onToggleLeftBlinker={() => engineRef.current?.toggleLeftBlinker()}
        onToggleRightBlinker={() => engineRef.current?.toggleRightBlinker()}
        onToggleHazardLights={() => engineRef.current?.toggleHazardLights()}
        onHonkHorn={() => engineRef.current?.honkHorn()}
        onActivateWinch={() => engineRef.current?.activateWinch()}
        onToggleIgnition={() => engineRef.current?.toggleVehicleIgnition()}
        onIgnitionHold={(holding) => engineRef.current?.setIgnitionHolding(holding)}
        onSetAutoGear={(mode) => engineRef.current?.setAutoGear(mode)}
        onSetDriveMode={(mode) => engineRef.current?.setDriveMode(mode)}
        onToggleDifflock={() => engineRef.current?.toggleDifflock()}
        onHitchImplement={() => engineRef.current?.triggerHitchImplement()}
        onToggleImplementLower={() => engineRef.current?.toggleImplementLower()}
        onToggleImplementActive={() => engineRef.current?.toggleImplementActive()}
        onToggleCombineHopper={() => engineRef.current?.toggleCombineHopper()}
        onToggleCombineAuger={() => engineRef.current?.toggleCombineAuger()}
        onToggleCombineUnload={() => engineRef.current?.toggleCombineUnload()}
        onEnterExitVehicle={() => {
          setActiveToolId(null);
          engineRef.current?.triggerEnterExit();
        }}
        onKolunWindup={(v) => engineRef.current?.setKolunWindup(v)}
        onKolunRelease={() => engineRef.current?.releaseKolunStrike()}
        onDropKolun={() => engineRef.current?.setHoldingKolun(false)}
        onToggleRifle={() => {
          setActiveToolId(null);
          engineRef.current?.toggleRifle();
        }}
        onEquipTool={(tid) => {
          setActiveToolId(tid);
          engineRef.current?.equipPowerTool(tid);
        }}
        onSwitchToolStep={switchToolStep}
        onUseActiveTool={() => engineRef.current?.useActivePowerTool()}
        onPullChainsawCord={() => engineRef.current?.pullChainsawCord()}
        onToggleChainsawAngle={() => engineRef.current?.toggleChainsawAngle()}
        onSetPowerToolHolding={(h) => engineRef.current?.setPowerToolHolding(h)}
        onQuickChargeTool={(tid) => handlePowerToolService('charge_one', tid)}
        onQuickRefuelTool={(tid) => handlePowerToolService('refuel_tool', tid)}
      />

      {/* Hunting & Optics Overlay */}
      {activeModal === 'none' && (
        <HuntingOverlay
          telemetry={telemetry}
          ownedRifles={stats.ownedRifles}
          dovetailOwned={stats.dovetailMountsOwned}
          suppressorOwned={stats.suppressorOwned}
          bipodOwned={stats.bipodOwned}
          dovetailMounted={stats.dovetailMounted}
          suppressorMounted={stats.suppressorMounted}
          bipodMounted={stats.bipodMounted}
          equippedScope={stats.equippedScope}
          onSelectWeapon={(id: HuntingRifleId, scope: ScopeOptionId) => {
            setStats((s) => ({ ...s, equippedRifle: id, equippedScope: scope }));
            engineRef.current?.setHuntingWeapon(id, scope, stats.dovetailMountsOwned, {
              dovetailMounted: stats.dovetailMounted,
              suppressorMounted: stats.suppressorMounted,
              bipodMounted: stats.bipodMounted,
            });
          }}
          onToggleAttachment={(kind) => {
            setStats((s) => {
              const next = {
                ...s,
                dovetailMounted: kind === 'dovetail' ? !s.dovetailMounted : s.dovetailMounted,
                suppressorMounted: kind === 'suppressor' ? !s.suppressorMounted : s.suppressorMounted,
                bipodMounted: kind === 'bipod' ? !s.bipodMounted : s.bipodMounted,
              };
              engineRef.current?.setHuntingWeapon(next.equippedRifle, next.equippedScope, next.dovetailMountsOwned, {
                dovetailMounted: next.dovetailMounted,
                suppressorMounted: next.suppressorMounted,
                bipodMounted: next.bipodMounted,
              });
              return next;
            });
          }}
          onCycleZoom={() => engineRef.current?.cycleScopeZoom()}
          onReload={() => engineRef.current?.reloadRifle()}
          onSetBreathHold={(active) => engineRef.current?.setBreathHold(active)}
          onFireShot={() => engineRef.current?.fireHuntingShot()}
          onHolsterRifle={() => engineRef.current?.toggleRifle(false)}
        />
      )}

      {/* Steering Wheel / Clutch Pedal / Throttle Slider / Android Touch Controls */}
      {(touchEnabled || telemetry.inVehicle) && activeModal === 'none' && engineRef.current && (
        <TouchControls
          touchEnabled={touchEnabled}
          controlMode={controlMode}
          throttleStyle={throttleStyle}
          steerStyle={steerStyle}
          inVehicle={telemetry.inVehicle}
          engineOn={telemetry.engineOn}
          autoGear={telemetry.autoGear}
          driveMode={telemetry.driveMode}
          availableDriveModes={telemetry.availableDriveModes}
          hasDifflock={telemetry.hasDifflock}
          difflock={telemetry.difflock}
          implementLowered={telemetry.implementLowered}
          implementActive={telemetry.implementActive}
          throttlePct={telemetry.throttlePct}
          steerDeg={telemetry.steerDeg}
          clutchActive={controlMode === 'simulator' && telemetry.clutch > 0}
          leftBlinker={telemetry.leftBlinker}
          rightBlinker={telemetry.rightBlinker}
          hazardLights={telemetry.hazardLights}
          winchOwned={Boolean(vehicles.find((v) => v.uid === engineRef.current?.getActiveVehicleUid())?.winchOwned)}
          inputState={engineRef.current.input}
          onInteract={() => engineRef.current?.handleInteractPress()}
          onEnterExit={() => engineRef.current?.triggerEnterExit()}
          onGearUp={() => engineRef.current?.shiftGear(1)}
          onGearDown={() => engineRef.current?.shiftGear(-1)}
          onSetAutoGear={(mode) => engineRef.current?.setAutoGear(mode)}
          onCycleDriveMode={() => engineRef.current?.cycleDriveMode()}
          onToggleDifflock={() => engineRef.current?.toggleDifflock()}
          onIgnition={() => engineRef.current?.toggleVehicleIgnition()}
          onIgnitionHold={(holding) => engineRef.current?.setIgnitionHolding(holding)}
          onToggleLeftBlinker={() => engineRef.current?.toggleLeftBlinker()}
          onToggleRightBlinker={() => engineRef.current?.toggleRightBlinker()}
          onToggleHazard={() => engineRef.current?.toggleHazardLights()}
          onHonkHorn={() => engineRef.current?.honkHorn()}
          onActivateWinch={() => engineRef.current?.activateWinch()}
          onHitch={() => engineRef.current?.triggerHitchImplement()}
          onLowerImplement={() => engineRef.current?.toggleImplementLower()}
          onToggleImplementActive={() => engineRef.current?.toggleImplementActive()}
          onToggleCamera={() => engineRef.current?.toggleCameraView()}
        />
      )}

      {/* Repair & Oil Maintenance Modal */}
      {activeModal === 'repair' && repairVehicle && (
        <RepairModal
          vehicle={repairVehicle}
          stats={stats}
          initialTab={repairInitialTab}
          onClose={() => setActiveModal('none')}
          onToggleHood={handleToggleHood}
          onRepairPart={handleRepairPart}
          onToggleInstallPart={handleToggleInstallPart}
          onRefuelCanister={handleRefuelCanister}
          onHireMechanic={handleHireMechanic}
          onOilStepAction={handleOilStepAction}
          onServiceFluidOrFilter={handleServiceFluidOrFilter}
          onDisposeWasteOil={() => {
            if (stats.wasteOilBuckets <= 0) return;
            const bonus = stats.wasteOilBuckets * 90;
            setStats((s) => ({ ...s, wasteOilBuckets: 0, money: s.money + bonus }));
            showToast(`Відпрацьоване масло здано на утилізацію (+${bonus} ₴)!`);
          }}
          onPowerToolService={handlePowerToolService}
          onPaintVehicle={handlePaintVehicle}
          onToggleVehicleMod={handleToggleVehicleMod}
        />
      )}

      {/* Dual World Map */}
      {activeModal === 'map' && (
        <WorldMapModal
          playerX={telemetry.playerX}
          playerZ={telemetry.playerZ}
          fields={fields}
          gpsTarget={gpsTarget}
          onSetGpsTarget={(t) => {
            setGpsTarget(t);
            engineRef.current?.setGpsTarget(t ? { x: t.x, z: t.z } : null);
          }}
          onTeleportToVillage={(x, z, name) => {
            engineRef.current?.teleportPlayer(x, z);
            showToast(`Ви прибули: ${name}`);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Smartphone */}
      {activeModal === 'phone' && (
        <SmartphoneModal
          stats={stats}
          fields={fields}
          buildings={buildings}
          quests={quests}
          npcs={npcs}
          animals={animals}
          workers={workers}
          finances={finances}
          playerX={telemetry.playerX}
          playerZ={telemetry.playerZ}
          onClose={() => setActiveModal('none')}
          onSetGps={(t) => {
            setGpsTarget(t);
            engineRef.current?.setGpsTarget({ x: t.x, z: t.z });
            showToast(`GPS маршрут прокладено: ${t.name}`);
          }}
          onSelectSeedCrop={(crop) => {
            setStats((s) => ({ ...s, selectedSeedCrop: crop }));
            showToast(`Обрано культуру для сівби: ${CROP_CATALOG[crop].name}`);
          }}
          onBuyField={(id) => {
            const f = fields.find((x) => x.id === id);
            if (!f || stats.money < f.price) return showToast('Недостатньо коштів для купівлі землі.');
            setStats((s) => ({ ...s, money: s.money - f.price }));
            addFinance(`Купівля поля: ${f.name}`, -f.price, stats.day);
            setFields((prev) => prev.map((x) => (x.id === id ? { ...x, ownership: 'owned' } : x)));
            showToast(`Ви купили ${f.name}!`);
          }}
          onRentField={(id) => {
            const f = fields.find((x) => x.id === id);
            if (!f || stats.money < f.rentPerDay) return showToast('Недостатньо коштів для оренди.');
            setStats((s) => ({ ...s, money: s.money - f.rentPerDay }));
            addFinance(`Оренда поля: ${f.name}`, -f.rentPerDay, stats.day);
            setFields((prev) => prev.map((x) => (x.id === id ? { ...x, ownership: 'rented' } : x)));
            showToast(`Орендовано ${f.name}.`);
          }}
          onSellField={(id) => {
            const f = fields.find((x) => x.id === id);
            if (!f) return;
            const payout = Math.round(f.price * 0.85);
            setStats((s) => ({ ...s, money: s.money + payout }));
            addFinance(`Продаж поля: ${f.name}`, payout, stats.day);
            setFields((prev) => prev.map((x) => (x.id === id ? { ...x, ownership: 'for_sale' } : x)));
            showToast(`Поле продано (+${payout.toLocaleString('uk-UA')} ₴).`);
          }}
          onSellGrain={(crop: CropType) => {
            const tons = stats.grainStorage[crop] || 0;
            if (tons <= 0) return;
            const pricePerTon = CROP_CATALOG[crop]?.pricePerTon || 6500;
            const total = Math.round(tons * pricePerTon);
            setStats((s) => ({ ...s, money: s.money + total, grainStorage: { ...s.grainStorage, [crop]: 0 } }));
            addFinance(`Продаж врожаю (${CROP_CATALOG[crop].name}, ${tons} т)`, total, stats.day);
            showToast(`Продано ${tons} т (${CROP_CATALOG[crop].name}) за ${total.toLocaleString('uk-UA')} ₴!`);
          }}
          onHarvestGardenItem={(kind, id) => {
            if (kind === 'greenhouse') {
              const gid = id as GreenhouseCropId;
              const name = GREENHOUSE_CATALOG[gid]?.name || id;
              setStats((s) => ({
                ...s,
                stamina: Math.max(10, s.stamina - 3),
                greenhouseProduce: { ...s.greenhouseProduce, [gid]: (s.greenhouseProduce[gid] || 0) + 3 },
              }));
              showToast(`Зібрано в теплиці: +3 кг (${name}).`);
            } else {
              const oid = id as OrchardCropId;
              const name = ORCHARD_CATALOG[oid]?.name || id;
              setStats((s) => ({
                ...s,
                stamina: Math.max(10, s.stamina - 3),
                orchardProduce: { ...s.orchardProduce, [oid]: (s.orchardProduce[oid] || 0) + 3 },
              }));
              showToast(`Зібрано у садку/на баштані: +3 кг (${name}).`);
            }
          }}
          onCookRecipe={(item: CookedItemId) => {
            const meta = COOKED_CATALOG[item];
            setStats((s) => ({
              ...s,
              stamina: Math.max(10, s.stamina - 4),
              cookedPantry: { ...s.cookedPantry, [item]: (s.cookedPantry[item] || 0) + 1 },
            }));
            showToast(`Приготовлено та заготовлено: ${meta.name}! Можна продати на базарі.`);
          }}
          onBuyPlant={(plantId: ProductionPlantId) => {
            const plant = PLANTS_CATALOG[plantId];
            if (!plant) return;
            if (stats.ownedPlants.includes(plantId)) return showToast('Цей завод уже у вашій власності!');
            if (stats.money < plant.price) return showToast('Недостатньо коштів для придбання заводу.');
            setStats((s) => ({
              ...s,
              money: s.money - plant.price,
              ownedPlants: [...s.ownedPlants, plantId],
            }));
            addFinance(`Купівля заводу: ${plant.name}`, -plant.price, stats.day);
            showToast(`Вітаємо! Ви придбали ${plant.name}.`);
          }}
          onRunPlant={(plantId: ProductionPlantId) => {
            const plant = PLANTS_CATALOG[plantId];
            if (!plant || !stats.ownedPlants.includes(plantId)) return;
            const bonusUah = 1800;
            setStats((s) => ({
              ...s,
              money: s.money + bonusUah,
              cookedPantry: {
                ...s.cookedPantry,
                [plant.outputItem]: (s.cookedPantry[plant.outputItem] || 0) + 2,
              },
            }));
            addFinance(`Виробництво: ${plant.name}`, bonusUah, stats.day);
            showToast(
              `${plant.name}: вироблено +2 од. продукції (${COOKED_CATALOG[plant.outputItem].name}) та прибуток +${bonusUah} ₴!`
            );
          }}
          onBuySupply={(kind, toolId) => {
            if (kind === 'tool' && toolId) {
              const tid = toolId as ToolId;
              const t = TOOLS_CATALOG[tid];
              if (stats.toolsOwned.includes(tid)) return showToast('Цей інструмент вже куплений!');
              if (stats.money < t.price) return showToast('Недостатньо коштів!');
              setStats((s) => ({ ...s, money: s.money - t.price, toolsOwned: [...s.toolsOwned, tid] }));
              addFinance(`Інструмент: ${t.name}`, -t.price, stats.day);
              return showToast(`Куплено: ${t.name}`);
            }
            if (kind === 'rod' && toolId) {
              const rid = toolId as FishingRodType;
              const rod = FISHING_RODS_CATALOG[rid];
              if (stats.ownedRods.includes(rid)) return showToast('Ця вудка вже у вас є!');
              if (stats.money < rod.price) return showToast('Недостатньо коштів!');
              setStats((s) => ({ ...s, money: s.money - rod.price, ownedRods: [...s.ownedRods, rid] }));
              addFinance(`Риболовля: ${rod.name}`, -rod.price, stats.day);
              return showToast(`Доставлено: ${rod.name}`);
            }
            const map = {
              parts: { cost: 2400, msg: '+5 ремкомплектів запчастин' },
              fuel: { cost: 1150, msg: '+1 каністра пального (20 л)' },
              seeds: { cost: 3200, msg: '+10 мішків насіння' },
              fertilizer: { cost: 2800, msg: '+8 мішків добрив' },
              feed: { cost: 950, msg: '+10 мішків комбікорму' },
              food: { cost: 650, msg: '+5 порцій їжі' },
              bait: { cost: 180, msg: '+10 наживки і прикормки' },
            } as const;
            const entry = map[kind as keyof typeof map];
            if (!entry || stats.money < entry.cost) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - entry.cost,
              partsStock: kind === 'parts' ? s.partsStock + 5 : s.partsStock,
              fuelCanisters: kind === 'fuel' ? s.fuelCanisters + 1 : s.fuelCanisters,
              seedsStock: kind === 'seeds' ? s.seedsStock + 10 : s.seedsStock,
              fertilizerStock: kind === 'fertilizer' ? s.fertilizerStock + 8 : s.fertilizerStock,
              animalFeedStock: kind === 'feed' ? s.animalFeedStock + 10 : s.animalFeedStock,
              foodStock: kind === 'food' ? s.foodStock + 5 : s.foodStock,
              fishingBaitStock: kind === 'bait' ? s.fishingBaitStock + 10 : s.fishingBaitStock,
            }));
            addFinance(entry.msg, -entry.cost, stats.day);
            showToast(`Куплено: ${entry.msg}`);
          }}
          onAdvanceBuilding={(id, action) => {
            const b = buildings.find((x) => x.id === id);
            if (!b) return;
            if (b.kind === 'farm_rentable' && action === 'rent') {
              if (stats.money < b.rentPerDay) return showToast('Недостатньо коштів.');
              setStats((s) => ({ ...s, money: s.money - b.rentPerDay }));
              setBuildings((prev) => prev.map((x) => (x.id === id ? { ...x, state: 'rented' } : x)));
              showToast(`Орендовано: ${b.name}`);
            } else if (b.kind === 'farm_ruined') {
              if (stats.money < 18000) return showToast('Потрібно 18 000 ₴ для відновлення.');
              setStats((s) => ({ ...s, money: s.money - 18000 }));
              setBuildings((prev) => prev.map((x) => (x.id === id ? { ...x, state: 'good' } : x)));
              showToast(`${b.name} відновлено!`);
            } else if (b.kind === 'abandoned_shop') {
              if (action === 'buy') {
                if (stats.money < b.price) return showToast('Недостатньо коштів.');
                setStats((s) => ({ ...s, money: s.money - b.price }));
                setBuildings((prev) => prev.map((x) => (x.id === id ? { ...x, state: 'step_clean' } : x)));
                engineRef.current?.updateShopVisual('step_clean');
                showToast('Ви викупили занедбаний магазин і прибрали сміття!');
              } else if (action === 'step') {
                const nextMap: Record<string, { next: FarmBuilding['state']; cost: number; msg: string }> = {
                  step_clean: { next: 'step_roof', cost: 12000, msg: 'Дах відремонтовано!' },
                  step_roof: { next: 'step_walls', cost: 10000, msg: 'Стіни поштукатурено та побілено!' },
                  step_walls: { next: 'step_windows', cost: 15000, msg: 'Встановлено вікна, двері та полиці!' },
                  step_windows: { next: 'open', cost: 0, msg: 'Сільський магазин «Ставок» урочисто відкрито!' },
                };
                const step = nextMap[b.state];
                if (!step || stats.money < step.cost) return showToast('Недостатньо коштів.');
                setStats((s) => ({ ...s, money: s.money - step.cost }));
                setBuildings((prev) => prev.map((x) => (x.id === id ? { ...x, state: step.next } : x)));
                engineRef.current?.updateShopVisual(step.next);
                if (step.next === 'open') {
                  setQuests((prev) =>
                    prev.map((q) => (q.id === 'q_restore_shop' ? { ...q, progress: 5, completed: true } : q))
                  );
                }
                showToast(step.msg);
              } else if (action === 'hire_seller') {
                setBuildings((prev) => prev.map((x) => (x.id === id ? { ...x, hasSeller: true } : x)));
                setStats((s) => ({ ...s, money: s.money + 3400 }));
                showToast('Продавця найнято! Магазин приносить стабільний прибуток.');
              }
            }
          }}
          onToggleWorker={(id) => {
            setWorkers((prev) => prev.map((w) => (w.id === id ? { ...w, hired: !w.hired } : w)));
          }}
          onCareAnimal={(id, action) => {
            const animal = animals.find((a) => a.id === id);
            if (!animal) return;
            if (action === 'feed') {
              if (stats.animalFeedStock <= 0) return showToast('Немає комбікорму.');
              setStats((s) => ({ ...s, animalFeedStock: s.animalFeedStock - 1 }));
              setAnimals((prev) => prev.map((a) => (a.id === id ? { ...a, hunger: 100, happiness: 100 } : a)));
            } else if (action === 'collect') {
              setStats((s) => ({ ...s, milkLiters: s.milkLiters + 5, eggsCount: s.eggsCount + 3 }));
              setAnimals((prev) => prev.map((a) => (a.id === id ? { ...a, productReady: false } : a)));
              showToast('Продукцію зібрано (+5 л молока, +3 яйця)!');
            } else if (action === 'slaughter') {
              if (animal.kind === 'dog' || animal.kind === 'cat') {
                return showToast('Домашніх улюбленців на мʼясо пускати не можна!');
              }
              const porkAdd = animal.kind === 'pig' ? 18 : 0;
              const beefAdd = animal.kind === 'cow' || animal.kind === 'bull' ? 35 : 0;
              const rabbitAdd = animal.kind === 'rabbit' ? 3 : 0;
              const poultryAdd = animal.kind === 'chicken' || animal.kind === 'duck' || animal.kind === 'goose' ? 3 : 0;
              setStats((s) => ({
                ...s,
                meatInventory: {
                  ...s.meatInventory,
                  pork: s.meatInventory.pork + porkAdd,
                  beef: s.meatInventory.beef + beefAdd,
                  rabbit: s.meatInventory.rabbit + rabbitAdd,
                  poultry: s.meatInventory.poultry + poultryAdd,
                },
              }));
              showToast(`Заготовлено домашнє мʼясо від господарства (${animal.name})!`);
            }
          }}
          onSellFarmGoods={() => {
            const total = Math.round(
              stats.milkLiters * 38 +
                stats.eggsCount * 6 +
                stats.mushroomsCount * 140 +
                stats.berriesCount * 120 +
                stats.fishCount * 160 +
                stats.hayTons * 2200 +
                stats.huntingMeatKg * 210 +
                stats.huntingTrophies * 850
            );
            if (total <= 0) return showToast('Немає продукції, риби, дичини або сіна на продаж.');
            setStats((s) => ({
              ...s,
              money: s.money + total,
              milkLiters: 0,
              eggsCount: 0,
              mushroomsCount: 0,
              berriesCount: 0,
              fishCount: 0,
              hayTons: 0,
              huntingMeatKg: 0,
              huntingTrophies: 0,
            }));
            addFinance('Продаж продукції, риби та дичини', total, stats.day);
            showToast(`Продано продукцію, рибу та дичину на ${total.toLocaleString('uk-UA')} ₴!`);
          }}
          onOpenTuning={() => {
            setRepairVehicleUid(engineRef.current?.getNearestVehicleUid(10) || vehicles[0]?.uid || null);
            setActiveModal('tuning');
          }}
          onOpenBazaar={() => setActiveModal('bazaar')}
          vehicles={vehicles}
          hiredWorkerUids={hiredWorkerUids}
          onBuyVehicle={(specId, rent, config) => {
            const spec = VEHICLE_CATALOG.find((s) => s.id === specId);
            if (!spec) return;
            const cost = (rent ? spec.rentPerDay : spec.price) + (config?.extraCost || 0);
            if (stats.money < cost) return showToast('Недостатньо коштів!');
            setStats((s) => ({ ...s, money: s.money - cost }));
            const modNote = config?.mods?.length ? ` + ${config.mods.length} мод.` : '';
            const colorNote = config?.colorName ? ` (${config.colorName})` : '';
            addFinance(`Доставка (${rent ? 'Оренда' : 'Купівля'}): ${spec.name}${colorNote}${modNote}`, -cost, stats.day);
            spawnOrDeliverVehicle(specId, rent, undefined, config);
            showToast(`${spec.name}${colorNote}${modNote} очікує на майданчику ТОВ «Колос»! (GPS прокладено)`);
          }}
          onToggleVehicleWorker={(vehicleUid) => {
            engineRef.current?.toggleHiredWorker(vehicleUid);
            setHiredWorkerUids(engineRef.current?.getHiredWorkerVehicleUids() || []);
          }}
          autoRiaListings={autoRiaListings}
          olxListings={olxListings}
          onRefreshAutoRia={() => {
            setAutoRiaListings(generateAutoRiaListings(Date.now()));
            showToast('Оголошення АВТО.РІА оновлено!');
          }}
          onBargainAutoRia={(listingId) => {
            setAutoRiaListings((prev) =>
              prev.map((ad) => {
                if (ad.id !== listingId || ad.bargainUsed) return ad;
                const newPrice = Math.max(5000, Math.round((ad.price * 0.92) / 100) * 100);
                showToast(`Продавець скинув ціну на ${ad.title}: ${(ad.price - newPrice).toLocaleString('uk-UA')} ₴!`);
                return { ...ad, price: newPrice, bargainUsed: true };
              })
            );
          }}
          onBuyAutoRia={(listing) => {
            if (stats.money < listing.price) return showToast('Недостатньо коштів!');
            setStats((s) => ({ ...s, money: s.money - listing.price }));
            addFinance(`АВТО.РІА (купівля б/у): ${listing.title}`, -listing.price, stats.day);
            spawnOrDeliverVehicle(listing.specId, false, listing.conditionPct / 100);
            setAutoRiaListings((prev) => prev.filter((a) => a.id !== listing.id));
            showToast(`${listing.title} куплено на АВТО.РІА! Очікує на майданчику ТОВ «Колос» (GPS прокладено).`);
          }}
          onSellVehicleAutoRia={(vehicleUid, payout) => {
            const v = vehicles.find((x) => x.uid === vehicleUid);
            if (!v || !v.owned) return;
            const sp = VEHICLE_CATALOG.find((x) => x.id === v.specId);
            setVehicles((prev) => prev.filter((x) => x.uid !== vehicleUid));
            setHiredWorkerUids((prev) => prev.filter((id) => id !== vehicleUid));
            setStats((s) => ({ ...s, money: s.money + payout }));
            addFinance(`АВТО.РІА (продаж): ${sp?.name || v.specId}`, payout, stats.day);
            showToast(`Продано на АВТО.РІА: ${sp?.name || v.specId} (+${payout.toLocaleString('uk-UA')} ₴)!`);
          }}
          onRefreshOlx={() => {
            setOlxListings(generateOlxListings(Date.now()));
            showToast('Свіжі оголошення OLX завантажено!');
          }}
          onBuyOlx={(listing) => {
            if (stats.money < listing.price) return showToast('Недостатньо коштів!');
            if (listing.kind === 'tool' && listing.toolId && stats.toolsOwned.includes(listing.toolId as ToolId)) {
              return showToast('У вас вже є такий інструмент.');
            }
            if (listing.kind === 'rod' && listing.toolId && stats.ownedRods.includes(listing.toolId as FishingRodType)) {
              return showToast('У вас вже є така вудка.');
            }
            setStats((s) => {
              const next = { ...s, money: s.money - listing.price };
              if (listing.kind === 'parts') next.partsStock += 5;
              else if (listing.kind === 'fuel') next.fuelCanisters += 20;
              else if (listing.kind === 'seeds') next.seedsStock += 10;
              else if (listing.kind === 'fertilizer') next.fertilizerStock += 8;
              else if (listing.kind === 'feed') next.animalFeedStock += 10;
              else if (listing.kind === 'food') next.foodStock += 5;
              else if (listing.kind === 'bait') next.fishingBaitStock += 10;
              else if (listing.kind === 'tool' && listing.toolId) next.toolsOwned = [...s.toolsOwned, listing.toolId as ToolId];
              else if (listing.kind === 'rod' && listing.toolId) next.ownedRods = [...s.ownedRods, listing.toolId as FishingRodType];
              return next;
            });
            setOlxListings((prev) => prev.filter((x) => x.id !== listing.id));
            addFinance(`OLX (покупка): ${listing.title}`, -listing.price, stats.day);
            showToast(`Куплено на OLX: ${listing.title} (${listing.olxDelivery ? 'OLX Доставка' : 'самовивіз'})!`);
          }}
          onSellOlxBundle={(bundle) => {
            if (bundle === 'pelts') {
              if (stats.animalPelts <= 0) return;
              const total = Math.round(stats.animalPelts * 650);
              setStats((s) => ({ ...s, animalPelts: 0, money: s.money + total }));
              addFinance('OLX (продаж шкір)', total, stats.day);
              showToast(`Шкіри продано на OLX (+${total.toLocaleString('uk-UA')} ₴)!`);
            } else if (bundle === 'meat') {
              const kg =
                stats.huntingMeatKg +
                stats.meatInventory.game +
                stats.meatInventory.poultry +
                stats.meatInventory.pork +
                stats.meatInventory.beef +
                stats.meatInventory.rabbit;
              if (kg <= 0.1) return;
              const total = Math.round(kg * 245);
              setStats((s) => ({
                ...s,
                huntingMeatKg: 0,
                meatInventory: { pork: 0, beef: 0, rabbit: 0, poultry: 0, game: 0 },
                money: s.money + total,
              }));
              addFinance(`OLX (продаж мʼяса ${kg.toFixed(1)} кг)`, total, stats.day);
              showToast(`Продано ${kg.toFixed(1)} кг мʼяса на OLX (+${total.toLocaleString('uk-UA')} ₴)!`);
            } else if (bundle === 'firewood') {
              if (stats.firewoodStock <= 0) return;
              const total = Math.round(stats.firewoodStock * 185);
              setStats((s) => ({ ...s, firewoodStock: 0, money: s.money + total }));
              addFinance('OLX (продаж дров)', total, stats.day);
              showToast(`Дрова продано на OLX (+${total.toLocaleString('uk-UA')} ₴)!`);
            } else if (bundle === 'milk_eggs') {
              if (stats.milkLiters <= 0 && stats.eggsCount <= 0) return;
              const total = Math.round(stats.milkLiters * 45 + stats.eggsCount * 7);
              setStats((s) => ({ ...s, milkLiters: 0, eggsCount: 0, money: s.money + total }));
              addFinance('OLX (продаж молока і яєць)', total, stats.day);
              showToast(`Молоко та яйця продано на OLX (+${total.toLocaleString('uk-UA')} ₴)!`);
            }
          }}
        />
      )}

      {/* Районний Базар Modal */}
      {activeModal === 'bazaar' && (
        <BazaarModal
          stats={stats}
          hasDeliveryVanNearby={hasDeliveryVanNearby}
          onClose={() => setActiveModal('none')}
          onSellAllProduce={(bonusMultiplier) => {
            let sum = 0;
            for (const [k, v] of Object.entries(stats.greenhouseProduce)) {
              sum += v * (GREENHOUSE_CATALOG[k as GreenhouseCropId]?.unitPrice || 50);
            }
            for (const [k, v] of Object.entries(stats.orchardProduce)) {
              sum += v * (ORCHARD_CATALOG[k as OrchardCropId]?.unitPrice || 45);
            }
            for (const [k, v] of Object.entries(stats.mushrooms)) {
              sum += v * (MUSHROOM_CATALOG[k as MushroomId]?.unitPrice || 120);
            }
            for (const [k, v] of Object.entries(stats.cookedPantry)) {
              sum += v * (COOKED_CATALOG[k as CookedItemId]?.price || 150);
            }
            for (const v of Object.values(stats.cookbookMeals || {})) {
              sum += (v || 0) * 180;
            }
            sum += (stats.carvedSpoons || 0) * 180 + (stats.sewnClothes || 0) * 950;
            sum +=
              stats.meatInventory.pork * 190 +
              stats.meatInventory.beef * 240 +
              stats.meatInventory.rabbit * 260 +
              stats.meatInventory.poultry * 165;
            sum += stats.mushroomsCount * 140 + stats.berriesCount * 120 + stats.fishCount * 165;
            const total = Math.round(sum * (1 + stats.reputation * 0.002) * bonusMultiplier);
            if (total <= 0) return;
            const zeroGreen: Record<GreenhouseCropId, number> = {
              tomato: 0,
              cucumber: 0,
              radish: 0,
              carrot: 0,
              garlic: 0,
              onion: 0,
              bell_pepper: 0,
              hot_pepper: 0,
            };
            const zeroOrch: Record<OrchardCropId, number> = {
              apples: 0,
              pears: 0,
              strawberry: 0,
              watermelon: 0,
              melon: 0,
              horseradish: 0,
            };
            const zeroMush: Record<MushroomId, number> = {
              oyster: 0,
              champignon: 0,
              blueleg: 0,
              sinyukha: 0,
            };
            const zeroCooked: Record<CookedItemId, number> = {
              ajika: 0,
              canned_tomatoes: 0,
              canned_cucumbers: 0,
              sauerkraut: 0,
              flour: 0,
              sunflower_oil: 0,
              sugar: 0,
              bread: 0,
            };
            setStats((s) => ({
              ...s,
              money: s.money + total,
              reputation: s.reputation + 2,
              greenhouseProduce: zeroGreen,
              orchardProduce: zeroOrch,
              mushrooms: zeroMush,
              cookedPantry: zeroCooked,
              cookbookMeals: {},
              carvedSpoons: 0,
              sewnClothes: 0,
              meatInventory: { pork: 0, beef: 0, rabbit: 0, poultry: 0, game: s.meatInventory.game },
              mushroomsCount: 0,
              berriesCount: 0,
              fishCount: 0,
            }));
            addFinance('Продаж товару на Районному Базарі', total, stats.day);
            showToast(`Товар продано на базарі за ${total.toLocaleString('uk-UA')} ₴!`);
          }}
          onBuyFood={(cost, foodAmount, hungerBoost, label) => {
            if (stats.money < cost) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - cost,
              foodStock: s.foodStock + foodAmount,
              hunger: Math.min(100, s.hunger + hungerBoost),
            }));
            addFinance(`Базар (Їжа): ${label}`, -cost, stats.day);
            showToast(`Куплено: ${label} (+${hungerBoost}% ситості, +${foodAmount} запас).`);
          }}
          onCompleteChangeGame={(rewardUah, repDelta, success) => {
            setStats((s) => ({
              ...s,
              money: s.money + rewardUah,
              reputation: Math.max(0, s.reputation + repDelta),
            }));
            if (success && rewardUah > 0) {
              addFinance('Базар: точна здача покупцю', rewardUah, stats.day);
            }
          }}
        />
      )}

      {/* Бортовий Сенсорний Компʼютер Комбайна */}
      {activeModal === 'combine_computer' && (
        <CombineComputerModal
          telemetry={telemetry}
          onClose={() => setActiveModal('none')}
          onToggleLower={() => engineRef.current?.toggleImplementLower()}
          onToggleActive={() => engineRef.current?.toggleImplementActive()}
          onToggleHopper={() => engineRef.current?.toggleCombineHopper()}
          onToggleAuger={() => engineRef.current?.toggleCombineAuger()}
          onToggleUnload={() => engineRef.current?.toggleCombineUnload()}
        />
      )}

      {/* Тюнінг, Коляска Мотоцикла та Перекуп Авто */}
      {activeModal === 'tuning' && (
        <TuningResaleModal
          vehicles={vehicles}
          stats={stats}
          initialVehicleUid={repairVehicleUid}
          onClose={() => setActiveModal('none')}
          onPaintVehicle={handlePaintVehicle}
          onTintWindows={(uid, tint) => {
            if (stats.money < 1200) return showToast('Потрібно 1 200 ₴ для тонування.');
            setStats((s) => ({ ...s, money: s.money - 1200 }));
            setVehicles((prev) =>
              prev.map((v) => {
                if (v.uid !== uid) return v;
                const mods: VehicleModificationId[] = (v.mods || []).filter((id) => id !== 'window_tint');
                if (tint > 0) mods.push('window_tint');
                return { ...v, windowTint: tint, mods };
              })
            );
            engineRef.current?.setVehicleWindowTint(uid, tint);
            showToast('Тонування скла встановлено (-1 200 ₴)!');
          }}
          onSetStage={(uid, stage) => {
            const cost = stage === 2 ? 9500 : stage === 1 ? 4500 : 0;
            if (cost > 0 && stats.money < cost) return showToast(`Потрібно ${cost} ₴ для чіп-тюнінгу.`);
            if (cost > 0) setStats((s) => ({ ...s, money: s.money - cost }));
            setVehicles((prev) =>
              prev.map((v) => {
                if (v.uid !== uid) return v;
                const mods: VehicleModificationId[] = (v.mods || []).filter(
                  (id) => id !== 'engine_stage1' && id !== 'engine_stage2'
                );
                if (stage === 1) mods.push('engine_stage1');
                if (stage === 2) mods.push('engine_stage2');
                return { ...v, engineStage: stage, mods };
              })
            );
            engineRef.current?.setVehicleEngineStage(uid, stage);
            showToast(`Встановлено прошивку двигуна: Stage ${stage}!`);
          }}
          onToggleSidecar={(uid) => {
            if (stats.money < 1800) return showToast('Потрібно 1 800 ₴ для монтажу/демонтажу коляски.');
            const attached = engineRef.current?.toggleMotorcycleSidecar(uid);
            setStats((s) => ({ ...s, money: s.money - 1800 }));
            setVehicles((prev) =>
              prev.map((v) => {
                if (v.uid !== uid) return v;
                const nextAttached = attached ?? !v.sidecarAttached;
                const mods: VehicleModificationId[] = (v.mods || []).filter((id) => id !== 'sidecar');
                if (nextAttached) mods.push('sidecar');
                return { ...v, sidecarAttached: nextAttached, mods };
              })
            );
            showToast(attached ? 'Коляску прикріплено до мотоцикла!' : 'Коляску знято для одиночної їзди!');
          }}
          onToggleVehicleMod={handleToggleVehicleMod}
          onBuyResaleCar={(uid, cost) => {
            if (stats.money < cost) return showToast('Недостатньо коштів для викупу авто.');
            setStats((s) => ({ ...s, money: s.money - cost }));
            addFinance('Перекуп: викуп авто на відновлення', -cost, stats.day);
            setVehicles((prev) =>
              prev.map((v) =>
                v.uid === uid
                  ? {
                      ...v,
                      owned: true,
                      forResale: false,
                      x: telemetry.playerX + 5,
                      z: telemetry.playerZ + 6,
                    }
                  : v
              )
            );
            showToast('Авто викуплено на перекуп! Відремонтуйте/підфарбуйте і продайте дорожче.');
          }}
          onRepairBeforeSell={(uid) => {
            if (stats.money < 2500) return showToast('Потрібно 2 500 ₴ для передпродажної підготовки.');
            setStats((s) => ({ ...s, money: s.money - 2500 }));
            setVehicles((prev) =>
              prev.map((v) => (v.uid === uid ? { ...v, parts: createDefaultParts(1.18) } : v))
            );
            gameAudio.playRepairTool();
            showToast('Марафет і ремонт виконано: стан вузлів 100%!');
          }}
          onSellResaleCar={(uid, payout) => {
            setStats((s) => ({ ...s, money: s.money + payout }));
            addFinance('Перекуп: вигідний продаж авто', payout, stats.day);
            setVehicles((prev) =>
              prev.map((v) =>
                v.uid === uid
                  ? { ...v, owned: false, rented: false, forResale: true, x: 1138, z: -2905 }
                  : v
              )
            );
            showToast(`Автомобіль продано на авторинку за ${payout.toLocaleString('uk-UA')} ₴!`);
          }}
        />
      )}

      {/* Secret Developer Cheat Menu (Код 1799) */}
      {activeModal === 'cheat' && (
        <CheatMenuModal
          season={stats.season}
          weather={stats.weather}
          onClose={() => setActiveModal('none')}
          onAddMoney={(amount) => {
            setStats((s) => ({ ...s, money: s.money + amount }));
            showToast(`Нараховано +${amount.toLocaleString('uk-UA')} ₴!`);
          }}
          onUnlockAllArsenal={() => {
            const allRifles = Object.keys(HUNTING_RIFLES) as HuntingRifleId[];
            const allTools = Object.keys(TOOLS_CATALOG) as ToolId[];
            setStats((s) => ({
              ...s,
              ownedRifles: allRifles,
              toolsOwned: allTools,
              dovetailMountsOwned: true,
              partsStock: Math.max(s.partsStock, 50),
              fuelCanisters: Math.max(s.fuelCanisters, 20),
            }));
            engineRef.current?.setHuntingWeapon(stats.equippedRifle, stats.equippedScope, true);
            showToast('Розблоковано всю зброю, ластівчин хвіст та всі інструменти!');
          }}
          onUnlockAllPlants={() => {
            const allPlants = Object.keys(PLANTS_CATALOG) as ProductionPlantId[];
            setStats((s) => ({ ...s, ownedPlants: allPlants }));
            showToast('Усі 5 виробничих заводів FS23 тепер у вашій власності!');
          }}
          onRipenAllFields={() => {
            setFields((prev) =>
              prev.map((f) => ({
                ...f,
                state: 'ripe',
                crop: f.crop || 'wheat',
                growthProgress: 100,
              }))
            );
            showToast('Усі поля дозріли до жнив!');
          }}
          onRefillAllVehicles={() => {
            setVehicles((prev) =>
              prev.map((v) => {
                const sp = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                return {
                  ...v,
                  fuel: sp ? getEffectiveFuelCapacity(sp, v) : v.fuel,
                  parts: createDefaultParts(1.2),
                };
              })
            );
            showToast('Всю техніку заправлено та відремонтовано до 100%!');
          }}
          onSpawnBonusVehicle={(specId) => {
            spawnOrDeliverVehicle(specId, false);
            const sp = VEHICLE_CATALOG.find((x) => x.id === specId);
            showToast(`${sp?.name || specId} очікує на майданчику магазину техніки ТОВ «Колос»!`);
          }}
          onChangeSeasonWeather={(season, weather) => {
            setStats((s) => ({
              ...s,
              season,
              seasonDay: s.season !== season ? 1 : s.seasonDay,
              weather,
            }));
          }}
        />
      )}

      {/* Interactive Fishing, Boating & Spearfishing Modal */}
      {activeModal === 'fishing' && (
        <FishingModal
          spotId={fishingSpotId}
          stats={stats}
          onClose={() => setActiveModal('none')}
          onCatch={(speciesName, weightKg, valueUah) => {
            setStats((s) => ({
              ...s,
              fishCount: s.fishCount + 1,
              money: s.money + valueUah,
              statsCounters: { ...s.statsCounters, fishCaught: s.statsCounters.fishCaught + 1 },
            }));
            addFinance(`Риболовля: ${speciesName} (${weightKg} кг)`, valueUah, stats.day);
            showToast(`Улов: ${speciesName} (${weightKg} кг) · +${valueUah} ₴!`);
          }}
          onSpearCatch={(speciesName, weightKg, valueUah) => {
            setStats((s) => ({
              ...s,
              fishCount: s.fishCount + 1,
              money: s.money + valueUah,
              statsCounters: { ...s.statsCounters, spearCaught: s.statsCounters.spearCaught + 1 },
            }));
            addFinance(`Підводне полювання: ${speciesName} (${weightKg} кг)`, valueUah, stats.day);
            showToast(`Підводна здобич: ${speciesName} (${weightKg} кг) · +${valueUah} ₴!`);
          }}
          onEquipSpeargun={(id: SpeargunId) => {
            setStats((s) => ({ ...s, equippedSpeargun: id }));
            showToast(`Екіпіровано підводну рушницю: ${SPEARGUNS_CATALOG[id].name}`);
          }}
          onBoatAction={(action) => {
            if (action === 'inflate') {
              setStats((s) => ({ ...s, boatInflated: !s.boatInflated }));
              showToast(stats.boatInflated ? 'Катер складено в багажник.' : 'Надувний катер накачано!');
            } else if (action === 'oars') {
              setStats((s) => ({ ...s, oarsDeployed: !s.oarsDeployed }));
              showToast(stats.oarsDeployed ? 'Весла прибрано.' : 'Весла встановлено — можна спускати на воду та пливти!');
            } else if (action === 'set_net') {
              setStats((s) => ({ ...s, fishNetsStock: Math.max(0, s.fishNetsStock - 1) }));
              showToast('Сітку поставлено з човна!');
            } else if (action === 'collect_net') {
              const reward = 420 + Math.floor(Math.random() * 380);
              setStats((s) => ({
                ...s,
                fishNetsStock: s.fishNetsStock + 1,
                fishCount: s.fishCount + 3,
                money: s.money + reward,
                statsCounters: { ...s.statsCounters, fishCaught: s.statsCounters.fishCaught + 3 },
              }));
              showToast(`Витягнуто сітку: +3 рибины, +${reward} ₴!`);
            } else if (action === 'set_crab') {
              setStats((s) => ({ ...s, crabTrapsStock: Math.max(0, s.crabTrapsStock - 1) }));
              showToast('Раколовку закинуто на дно!');
            } else if (action === 'collect_crab') {
              const reward = 340 + Math.floor(Math.random() * 260);
              setStats((s) => ({
                ...s,
                crabTrapsStock: s.crabTrapsStock + 1,
                money: s.money + reward,
                statsCounters: { ...s.statsCounters, fishCaught: s.statsCounters.fishCaught + 2 },
              }));
              showToast(`Улов раків з раколовки! +${reward} ₴!`);
            }
          }}
        />
      )}

      {/* Household, Cookbook (25 dishes), Laundry, Cleaning, Furniture & Stats Modal */}
      {activeModal === 'household' && (
        <HouseholdCookbookModal
          stats={stats}
          initialTab={householdInitialTab}
          shopBrandFilter={furnitureBrandFilter}
          onClose={() => setActiveModal('none')}
          onCookRecipe={(recipeId: CookbookRecipeId) => {
            const recipe = COOKBOOK_RECIPES.find((r) => r.id === recipeId);
            if (!recipe) return;
            setStats((s) => {
              const usePantry = s.pantryGroceries > 0;
              const cost = usePantry ? 0 : recipe.ingredientCostUah;
              if (s.money < cost) {
                showToast('Недостатньо коштів на інгредієнти!');
                return s;
              }
              return {
                ...s,
                money: s.money - cost,
                pantryGroceries: usePantry ? s.pantryGroceries - 1 : s.pantryGroceries,
                cookbookMeals: {
                  ...s.cookbookMeals,
                  [recipeId]: (s.cookbookMeals?.[recipeId] || 0) + 1,
                },
                statsCounters: { ...s.statsCounters, dishesCooked: s.statsCounters.dishesCooked + 1 },
              };
            });
            showToast(`Приготовано: ${recipe.name}!`);
          }}
          onUnlockRecipe={(recipeId: CookbookRecipeId) => {
            if (stats.money < 150) return showToast('Потрібно 150 ₴ для запису рецепта.');
            setStats((s) => ({
              ...s,
              money: s.money - 150,
              unlockedRecipes: s.unlockedRecipes.includes(recipeId) ? s.unlockedRecipes : [...s.unlockedRecipes, recipeId],
            }));
            showToast('Новий рецепт додано до Кулінарної книги!');
          }}
          onEatCookbookMeal={(recipeId: CookbookRecipeId) => {
            const recipe = COOKBOOK_RECIPES.find((r) => r.id === recipeId);
            if (!recipe) return;
            setStats((s) => ({
              ...s,
              hunger: Math.min(100, s.hunger + recipe.satietyRestore),
              thirst: Math.min(100, s.thirst + (recipe.section.includes('НАПОЇ') ? 35 : 8)),
              mood: Math.min(100, s.mood + 12),
              cookbookMeals: {
                ...s.cookbookMeals,
                [recipeId]: Math.max(0, (s.cookbookMeals?.[recipeId] || 1) - 1),
              },
            }));
            showToast(`Смачно! Зʼїдено: ${recipe.name} (+${recipe.satietyRestore}% ситості).`);
          }}
          onSellCookbookMeal={(recipeId: CookbookRecipeId) => {
            const recipe = COOKBOOK_RECIPES.find((r) => r.id === recipeId);
            if (!recipe) return;
            setStats((s) => ({
              ...s,
              money: s.money + recipe.sellPriceUah,
              cookbookMeals: {
                ...s.cookbookMeals,
                [recipeId]: Math.max(0, (s.cookbookMeals?.[recipeId] || 1) - 1),
              },
            }));
            addFinance(`Продаж страви: ${recipe.name}`, recipe.sellPriceUah, stats.day);
            showToast(`Продано: ${recipe.name} (+${recipe.sellPriceUah} ₴)!`);
          }}
          onLaundryAction={(action) => {
            if (action === 'scrub') {
              setStats((s) => ({ ...s, laundryDirt: Math.max(0, s.laundryDirt - 12), stamina: Math.max(10, s.stamina - 1) }));
            } else if (action === 'wash_machine') {
              setStats((s) => ({ ...s, laundryDirt: 0, mood: Math.min(100, s.mood + 8) }));
              showToast('Білизну випрано до ідеальної чистоти!');
            } else if (action === 'buy_riga') {
              if (stats.money < 1000) return showToast('Потрібно 1 000 ₴!');
              setStats((s) => ({ ...s, money: s.money - 1000, washerType: 'riga' }));
              showToast('Придбано пральну машину «Рига» (б/у)!');
            } else if (action === 'buy_samsung') {
              if (stats.money < 10000) return showToast('Потрібно 10 000 ₴!');
              setStats((s) => ({ ...s, money: s.money - 10000, washerType: 'samsung' }));
              showToast('Придбано пральну машину Samsung!');
            }
          }}
          onCleaningAction={(action) => {
            if (action === 'sweep_house') {
              const power = stats.mopType === 'modern' ? 35 : 20;
              setStats((s) => ({ ...s, houseDirt: Math.max(0, s.houseDirt - power), mood: Math.min(100, s.mood + 5) }));
            } else if (action === 'vacuum_house') {
              if (stats.vacuumBagDirt >= 95) {
                return showToast(
                  stats.vacuumType === 'rocket'
                    ? 'Мішок «Ракети» повен! Висипте сміття перед прибиранням.'
                    : 'Мішок «Дніпро-М» повен! Поставте новий змінний мішок (150 ₴).'
                );
              }
              const power = stats.vacuumType === 'dniprom' ? 50 : 32;
              setStats((s) => ({
                ...s,
                houseDirt: Math.max(0, s.houseDirt - power),
                vacuumBagDirt: Math.min(100, s.vacuumBagDirt + 25),
                mood: Math.min(100, s.mood + 6),
              }));
            } else if (action === 'empty_rocket_bag') {
              setStats((s) => ({ ...s, vacuumBagDirt: 0 }));
              showToast('Сміття з тканинного мішка «Ракета» викинуто!');
            } else if (action === 'buy_dniprom_bag') {
              if (stats.money < 150) return showToast('Потрібно 150 ₴!');
              setStats((s) => ({ ...s, money: s.money - 150, dnipromBagsOwned: s.dnipromBagsOwned + 1 }));
            } else if (action === 'use_dniprom_bag') {
              if (stats.dnipromBagsOwned <= 0) return;
              setStats((s) => ({ ...s, dnipromBagsOwned: s.dnipromBagsOwned - 1, vacuumBagDirt: 0 }));
              showToast('Встановлено новий чистий мішок у Dnipro-M!');
            } else if (action === 'buy_modern_mop') {
              if (stats.money < 550) return showToast('Потрібно 550 ₴!');
              setStats((s) => ({ ...s, money: s.money - 550, mopType: 'modern', broomType: 'modern' }));
              showToast('Придбано сучасну швабру і віник!');
            } else if (action === 'buy_rocket') {
              if (stats.money < 1000) return showToast('Потрібно 1 000 ₴!');
              setStats((s) => ({ ...s, money: s.money - 1000, vacuumType: 'rocket' }));
              showToast('Придбано пилосос СРСР «Ракета»!');
            } else if (action === 'buy_dniprom') {
              if (stats.money < 4000) return showToast('Потрібно 4 000 ₴!');
              setStats((s) => ({ ...s, money: s.money - 4000, vacuumType: 'dniprom', dnipromBagsOwned: s.dnipromBagsOwned + 1 }));
              showToast('Придбано будівельний пилосос Dnipro-M (+1 мішок у комплекті)!');
            } else if (action === 'clean_yard_snow') {
              setStats((s) => ({ ...s, yardSnow: Math.max(0, s.yardSnow - 35), mood: Math.min(100, s.mood + 6) }));
            } else if (action === 'clean_yard_leaves') {
              setStats((s) => ({ ...s, yardLeaves: Math.max(0, s.yardLeaves - 35), mood: Math.min(100, s.mood + 5) }));
            }
          }}
          onBuyFurniture={(itemId) => {
            const item = FURNITURE_CATALOG.find((f) => f.id === itemId);
            if (!item || stats.houseFurniture.includes(itemId)) return;
            if (stats.money < item.price) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - item.price,
              houseFurniture: [...s.houseFurniture, itemId],
              mood: Math.min(100, s.mood + 10),
            }));
            addFinance(`Меблі (${item.shop}): ${item.name}`, -item.price, stats.day);
            showToast(`Встановлено в хаті: ${item.name}!`);
          }}
          onCraftAction={(action) => {
            if (action === 'sew_clothes') {
              if (stats.animalPelts < 2) return showToast('Потрібно 2 шкіри!');
              setStats((s) => ({ ...s, animalPelts: s.animalPelts - 2, sewnClothes: s.sewnClothes + 1 }));
              showToast('Пошито теплий одяг зі шкір (+1 шт)!');
            } else if (action === 'carve_spoon') {
              if (stats.rawLogsStock < 1) return showToast('Потрібна 1 колода!');
              setStats((s) => ({ ...s, rawLogsStock: s.rawLogsStock - 1, carvedSpoons: s.carvedSpoons + 1 }));
              showToast('Вирізано деревʼяну ложку (+1 шт)!');
            }
          }}
          onConsumeItem={(kind) => {
            setStats((s) => {
              if (s[kind] <= 0) return s;
              const next = { ...s, [kind]: s[kind] - 1 };
              if (kind === 'lemonades') {
                next.thirst = Math.min(100, s.thirst + 32);
                next.mood = Math.min(100, s.mood + 12);
              } else if (kind === 'energyDrinks') {
                next.stamina = Math.min(100, s.stamina + 50);
                next.thirst = Math.min(100, s.thirst + 20);
              } else if (kind === 'beer') {
                next.mood = Math.min(100, s.mood + 18);
                next.thirst = Math.min(100, s.thirst + 15);
              } else if (kind === 'vodka') {
                next.mood = Math.min(100, s.mood + 28);
                next.stamina = Math.max(10, s.stamina - 12);
              } else if (kind === 'cigarettes') {
                next.mood = Math.min(100, s.mood + 15);
              }
              return next;
            });
          }}
          onPowerToolService={handlePowerToolService}
        />
      )}

      {/* Районні Магазини (АТБ, Варус, МаркетОпт, Аврора, Епіцентр, Рибалка, Степ-Охота, БудІнструмент) та ТОВ Колос */}
      {activeModal === 'district_shop' && (
        <DistrictShopModal
          shopKind={districtShopKind}
          stats={stats}
          vehicles={vehicles}
          onClose={() => setActiveModal('none')}
          onOpenFurniture={() => {
            setHouseholdInitialTab('furniture');
            setFurnitureBrandFilter('Епіцентр');
            setActiveModal('household');
          }}
          onBuyItem={(itemKey, cost, label) => {
            if (stats.money < cost) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - cost,
              pantryGroceries: itemKey === 'groceries_5' ? s.pantryGroceries + 5 : s.pantryGroceries,
              foodStock: itemKey === 'food_5' ? s.foodStock + 5 : s.foodStock,
              lemonades: itemKey === 'lemonade_2' ? s.lemonades + 2 : s.lemonades,
              energyDrinks: itemKey === 'energy_2' ? s.energyDrinks + 2 : s.energyDrinks,
              beer: itemKey === 'beer_2' ? s.beer + 2 : s.beer,
              vodka: itemKey === 'vodka_1' ? s.vodka + 1 : s.vodka,
              cigarettes: itemKey === 'cigarettes_1' ? s.cigarettes + 1 : s.cigarettes,
              animalFeedStock: itemKey === 'feed_10' ? s.animalFeedStock + 10 : s.animalFeedStock,
              dnipromBagsOwned: itemKey === 'dniprom_bag' ? s.dnipromBagsOwned + 1 : s.dnipromBagsOwned,
              waterBuckets: itemKey === 'water_3' ? s.waterBuckets + 3 : s.waterBuckets,
              fishingBaitStock: itemKey === 'bait_10' ? s.fishingBaitStock + 10 : s.fishingBaitStock,
              washerFluidStock: itemKey === 'washer_fluid_2' ? s.washerFluidStock + 2 : s.washerFluidStock,
              partsStock: itemKey === 'parts_5' ? s.partsStock + 5 : s.partsStock,
              motorOilStock: itemKey === 'motor_oil_2' ? s.motorOilStock + 2 : s.motorOilStock,
              oilFiltersStock: itemKey === 'oil_filter_2' ? s.oilFiltersStock + 2 : s.oilFiltersStock,
              airFiltersStock: itemKey === 'air_filter_2' ? s.airFiltersStock + 2 : s.airFiltersStock,
              fuelFiltersStock: itemKey === 'fuel_filter_2' ? s.fuelFiltersStock + 2 : s.fuelFiltersStock,
              coolantStock: itemKey === 'coolant_2' ? s.coolantStock + 2 : s.coolantStock,
              spareBatteriesStock: itemKey === 'battery_1' ? s.spareBatteriesStock + 1 : s.spareBatteriesStock,
              oil2TLiters: itemKey === 'oil_2t_2' ? s.oil2TLiters + 2 : s.oil2TLiters,
              purePetrolLiters: itemKey === 'pure_petrol_5' ? +((s.purePetrolLiters || 0) + 5).toFixed(1) : s.purePetrolLiters,
              petrol2TMixLiters: itemKey === 'petrol_2t_5' ? s.petrol2TMixLiters + 5 : s.petrol2TMixLiters,
              fuelCanisters: itemKey === 'fuel_can' ? s.fuelCanisters + 1 : s.fuelCanisters,
              seedsStock: itemKey === 'seeds_10' ? s.seedsStock + 10 : s.seedsStock,
              fertilizerStock: itemKey === 'seeds_10' ? s.fertilizerStock + 8 : s.fertilizerStock,
              boatOwned: itemKey === 'boat_inflatable' ? true : s.boatOwned,
              fishNetsStock: itemKey === 'fish_net_1' ? s.fishNetsStock + 1 : s.fishNetsStock,
              crabTrapsStock: itemKey === 'crab_trap_1' ? s.crabTrapsStock + 1 : s.crabTrapsStock,
              ammoReserve: itemKey === 'ammo_24' ? s.ammoReserve + 24 : s.ammoReserve,
              dovetailMountsOwned: itemKey === 'dovetail' ? true : s.dovetailMountsOwned,
              dovetailMounted: itemKey === 'dovetail' ? true : s.dovetailMounted,
              suppressorOwned: itemKey === 'suppressor' ? true : s.suppressorOwned,
              suppressorMounted: itemKey === 'suppressor' ? true : s.suppressorMounted,
              bipodOwned: itemKey === 'bipod' ? true : s.bipodOwned,
              bipodMounted: itemKey === 'bipod' ? true : s.bipodMounted,
            }));
            addFinance(label, -cost, stats.day);
            showToast(`Куплено: ${label}`);
          }}
          onBuyTool={(toolId) => {
            const spec = TOOLS_CATALOG[toolId];
            if (!spec || stats.toolsOwned.includes(toolId)) return;
            if (stats.money < spec.price) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - spec.price,
              toolsOwned: [...s.toolsOwned, toolId],
              toolBatteries: spec.powerKind === 'battery' ? { ...s.toolBatteries, [toolId]: 100 } : s.toolBatteries,
              toolFuel: spec.powerKind === 'petrol' ? { ...s.toolFuel, [toolId]: 25 } : s.toolFuel,
            }));
            addFinance(`Інструмент: ${spec.name}`, -spec.price, stats.day);
            showToast(`Придбано інструмент: ${spec.name}`);
          }}
          onBuyWeapon={(rifleId) => {
            const w = HUNTING_RIFLES[rifleId];
            if (!w || stats.ownedRifles.includes(rifleId)) return;
            if (stats.money < w.price) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - w.price,
              ownedRifles: [...s.ownedRifles, rifleId],
              equippedRifle: rifleId,
            }));
            engineRef.current?.setHuntingWeapon(rifleId, stats.equippedScope, stats.dovetailMountsOwned, {
              dovetailMounted: stats.dovetailMounted,
              suppressorMounted: stats.suppressorMounted,
              bipodMounted: stats.bipodMounted,
            });
            addFinance(`Степ-Охота: ${w.name}`, -w.price, stats.day);
            showToast(`Придбано за ліцензією: ${w.name}`);
          }}
          onBuySpeargun={(speargunId) => {
            const gun = SPEARGUNS_CATALOG[speargunId];
            if (!gun || stats.ownedSpearguns.includes(speargunId)) return;
            if (stats.money < gun.price) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - gun.price,
              ownedSpearguns: [...s.ownedSpearguns, speargunId],
              equippedSpeargun: speargunId,
            }));
            addFinance(`Підводна рушниця: ${gun.name}`, -gun.price, stats.day);
            showToast(`Придбано: ${gun.name}`);
          }}
          onBuyRod={(rodId) => {
            const rod = FISHING_RODS_CATALOG[rodId];
            if (!rod || stats.ownedRods.includes(rodId)) return;
            if (stats.money < rod.price) return showToast('Недостатньо коштів!');
            setStats((s) => ({ ...s, money: s.money - rod.price, ownedRods: [...s.ownedRods, rodId] }));
            addFinance(`Риболовля: ${rod.name}`, -rod.price, stats.day);
            showToast(`Придбано: ${rod.name}`);
          }}
          onBuyVehicle={(specId, rent, config) => {
            const spec = VEHICLE_CATALOG.find((s) => s.id === specId);
            if (!spec) return;
            const cost = (rent ? spec.rentPerDay : spec.price) + (config?.extraCost || 0);
            if (stats.money < cost) return showToast('Недостатньо коштів!');
            setStats((s) => ({ ...s, money: s.money - cost }));
            const modNote = config?.mods?.length ? ` + ${config.mods.length} мод.` : '';
            const colorNote = config?.colorName ? ` (${config.colorName})` : '';
            addFinance(`ТОВ Колос (${rent ? 'Оренда' : 'Купівля'}): ${spec.name}${colorNote}${modNote}`, -cost, stats.day);
            spawnOrDeliverVehicle(specId, rent, undefined, config);
            showToast(`${spec.name}${colorNote}${modNote} оформлено та очікує на майданчику ТОВ «Колос»! (GPS прокладено)`);
          }}
        />
      )}

      {/* NPC Dialogue Modal */}
      {activeModal === 'npc' && activeNpc && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-lg bg-stone-900 border border-stone-700 rounded-xl p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-base text-white">{activeNpc.name}</div>
                <div className="text-xs text-amber-400">
                  {activeNpc.role} · {activeNpc.village}
                </div>
              </div>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{activeNpc.dialogue}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModal('none')}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-stone-950"
              >
                Добре, бувайте!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings & Unity Export Menu */}
      {activeModal === 'settings' && (
        <SettingsMenu
          graphics={graphics}
          controlMode={controlMode}
          throttleStyle={throttleStyle}
          steerStyle={steerStyle}
          keyBindings={keyBindings}
          touchEnabled={touchEnabled}
          season={stats.season}
          seasonDay={stats.seasonDay}
          weather={stats.weather}
          timeScale={stats.timeScale}
          volumes={volumes}
          saveSlots={getSaveSlots()}
          onChangeGraphics={setGraphics}
          onChangeControlMode={setControlMode}
          onChangeThrottleStyle={setThrottleStyle}
          onChangeSteerStyle={setSteerStyle}
          onChangeKeyBindings={setKeyBindings}
          onChangeVolumes={setVolumes}
          onUnlockCheat={() => setActiveModal('cheat')}
          onToggleTouch={() => setTouchEnabled((v) => !v)}
          onChangeSeasonWeather={(season: Season, weather: WeatherType) =>
            setStats((s) => ({
              ...s,
              season,
              seasonDay: s.season !== season ? 1 : s.seasonDay,
              weather,
            }))
          }
          onChangeTimeScale={(timeScale: number) => setStats((s) => ({ ...s, timeScale }))}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onReturnToMainMenu={handleReturnToMainMenu}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Categorized Inventory Modal [Tab] */}
      {activeModal === 'inventory' && (
        <InventoryModal
          stats={stats}
          activeToolId={activeToolId}
          onClose={() => setActiveModal('none')}
          onConsume={(key: ConsumableKey) => {
            setStats((s) => {
              if ((s[key] || 0) <= 0) return s;
              const next = { ...s, [key]: s[key] - 1 };
              if (key === 'foodStock') next.hunger = Math.min(100, s.hunger + 32);
              else if (key === 'waterBuckets') {
                next.thirst = Math.min(100, s.thirst + 36);
                next.stamina = Math.min(100, s.stamina + 8);
              } else if (key === 'lemonades') {
                next.thirst = Math.min(100, s.thirst + 28);
                next.mood = Math.min(100, s.mood + 12);
              } else if (key === 'energyDrinks') {
                next.stamina = Math.min(100, s.stamina + 42);
                next.thirst = Math.min(100, s.thirst + 18);
              } else if (key === 'beer') {
                next.mood = Math.min(100, s.mood + 18);
                next.thirst = Math.min(100, s.thirst + 16);
              } else if (key === 'vodka') {
                next.mood = Math.min(100, s.mood + 26);
                next.stamina = Math.max(10, s.stamina - 10);
              } else if (key === 'cigarettes') {
                next.mood = Math.min(100, s.mood + 14);
                next.stamina = Math.max(10, s.stamina - 6);
              }
              return next;
            });
          }}
          onEatCookedMeal={(mealId) => {
            const spec = COOKBOOK_RECIPES.find((r) => r.id === mealId);
            if (!spec) return;
            setStats((s) => ({
              ...s,
              hunger: Math.min(100, s.hunger + spec.satietyRestore),
              mood: Math.min(100, s.mood + 10),
              cookbookMeals: {
                ...s.cookbookMeals,
                [mealId]: Math.max(0, (s.cookbookMeals?.[mealId as CookbookRecipeId] || 1) - 1),
              },
            }));
            showToast(`Смачно! Зʼїдено: ${spec.name} (+${spec.satietyRestore}% ситості).`);
          }}
          onEquipTool={(tid) => {
            setActiveToolId(tid);
            engineRef.current?.equipPowerTool(tid);
          }}
          onChargeTool={(tid) => handlePowerToolService('charge_one', tid)}
          onRefuelTool={(tid) => handlePowerToolService('refuel_tool', tid)}
        />
      )}

      {/* Interactive POI Modal (Нова Пошта, Укрпошта, Оазис, Clover kava, Агробаза, Храм) */}
      {activeModal === 'poi' && activePoiModal && (
        <PoiModal
          kind={activePoiModal.kind}
          poiId={activePoiModal.id}
          stats={stats}
          postalOrders={postalOrders}
          agroStorageTier={agroStorageTier}
          onClose={() => setActiveModal('none')}
          onBuyCafeItem={(item: CafeMenuItem) => {
            if (stats.money < item.price) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - item.price,
              hunger: Math.min(100, s.hunger + item.hunger),
              thirst: Math.min(100, s.thirst + item.thirst),
              stamina: Math.min(100, s.stamina + item.stamina),
              mood: Math.min(100, s.mood + item.mood),
            }));
            addFinance(`Clover kava: ${item.name}`, -item.price, stats.day);
            showToast(`Смачного! ${item.name} (-${item.price} ₴).`);
          }}
          onBuyOasisItem={(itemKey, qty, price, label) => {
            if (stats.money < price) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - price,
              [itemKey]: ((s[itemKey as keyof PlayerStats] as number) || 0) + qty,
            }));
            addFinance(`Оазис: ${label}`, -price, stats.day);
            showToast(`Куплено в «Оазис»: ${label} (+${qty}).`);
          }}
          onAcceptPostalOrder={(orderId) => {
            const ord = postalOrders.find((o) => o.id === orderId);
            if (!ord) return;
            setPostalOrders((prev) =>
              prev.map((o) => (o.id === orderId ? { ...o, status: 'carrying' } : o))
            );
            showToast(`Посилку взято: ${ord.title} (${ord.weightKg} кг).`);
          }}
          onDeliverPostalOrder={(orderId) => {
            const ord = postalOrders.find((o) => o.id === orderId);
            if (!ord) return;
            setPostalOrders((prev) =>
              prev.map((o) => (o.id === orderId ? { ...o, status: 'delivered' } : o))
            );
            setStats((s) => ({
              ...s,
              money: s.money + ord.rewardUah,
              reputation: s.reputation + 2,
              partsStock: ord.isIncomingPickup ? s.partsStock + 3 : s.partsStock,
            }));
            addFinance(`Пошта: ${ord.title}`, ord.rewardUah, stats.day);
            showToast(`Посилку доставлено! +${ord.rewardUah} ₴ (+2 репутації).`);
          }}
          onSellAgroBulk={(kind, amount, price) => {
            setStats((s) => {
              if (kind === 'grain') {
                const entry = Object.entries(s.grainStorage).find(([, v]) => v > 0);
                if (!entry) return s;
                const [crop, avail] = entry;
                const take = Math.min(avail, amount);
                return {
                  ...s,
                  money: s.money + price,
                  grainStorage: { ...s.grainStorage, [crop]: +Math.max(0, avail - take).toFixed(2) },
                };
              }
              if (kind === 'milk') return { ...s, money: s.money + price, milkLiters: Math.max(0, s.milkLiters - amount) };
              if (kind === 'eggs') return { ...s, money: s.money + price, eggsCount: Math.max(0, s.eggsCount - amount) };
              return { ...s, money: s.money + price, hayTons: +Math.max(0, s.hayTons - amount).toFixed(1) };
            });
            addFinance(`Агробаза продаж (${kind})`, price, stats.day);
            showToast(`Продано на агробазі: +${price.toLocaleString('uk-UA')} ₴!`);
          }}
          onBuyAgroBulk={(kind, qty, price) => {
            if (stats.money < price) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - price,
              animalFeedStock: kind === 'feed' ? s.animalFeedStock + qty : s.animalFeedStock,
              fertilizerStock: kind === 'fertilizer' ? s.fertilizerStock + qty : s.fertilizerStock,
              seedsStock: kind === 'seeds' ? s.seedsStock + qty : s.seedsStock,
              fuelCanisters: kind === 'diesel' ? s.fuelCanisters + qty : s.fuelCanisters,
            }));
            addFinance(`Агробаза опт (${kind})`, -price, stats.day);
            showToast(`Закуплено оптом на агробазі (-${price.toLocaleString('uk-UA')} ₴).`);
          }}
          onUpgradeAgroStorage={() => {
            const cost = 15000 + agroStorageTier * 10000;
            if (stats.money < cost) return showToast(`Потрібно ${cost.toLocaleString('uk-UA')} ₴!`);
            setStats((s) => ({ ...s, money: s.money - cost, reputation: s.reputation + 5 }));
            setAgroStorageTier((t) => t + 1);
            addFinance('Агробаза: модернізація ангару', -cost, stats.day);
            showToast(`Склад агробази розширено до рівня ${agroStorageTier + 1}!`);
          }}
          onChurchDonate={(amount) => {
            if (amount > 0 && stats.money < amount) return showToast('Недостатньо коштів!');
            setStats((s) => ({
              ...s,
              money: s.money - amount,
              mood: Math.min(100, s.mood + (amount > 0 ? 35 : 18)),
              stamina: Math.min(100, s.stamina + (amount > 0 ? 25 : 15)),
              reputation: s.reputation + (amount > 0 ? 4 : 0),
            }));
            if (amount > 0) {
              addFinance('Пожертва у храм 53760', -amount, stats.day);
              showToast(`Дякуємо за пожертву (${amount} ₴)! Настрій і бадьорість відновлено.`);
            } else {
              showToast('Ви спокійно помолились і відпочили у храмі. Настрій +18%.');
            }
          }}
        />
      )}
      <OfflineIndicator />
    </div>
  );
}
