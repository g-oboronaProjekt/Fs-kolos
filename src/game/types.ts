export type ControlMode = 'simulator' | 'arcade';
export type AutoGearMode = 'D' | 'N' | 'R';
export type DriveMode = 'RWD' | 'FWD' | '4x4';
export type ThrottleStyle = 'pedals' | 'slider';
export type SteerStyle = 'wheel' | 'buttons' | 'slider';
export type GraphicsPreset = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'fog' | 'snow' | 'windy';
export type TimeScaleOption = 1 | 5 | 15 | 30 | 60 | 120;
export type RoadKind = 'highway' | 'marked' | 'worn' | 'battered' | 'gravel' | 'dirt';

export interface RoadSegmentDef {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  kind: RoadKind;
}

export interface HudSettings {
  compactMode: boolean;
  showMiniMap: boolean;
  showCompass: boolean;
  showVitals: boolean;
  showQuestGps: boolean;
  showFieldInfo: boolean;
  showHints: boolean;
  opacityPct: number;
}

export type CropType =
  | 'wheat'
  | 'barley'
  | 'corn'
  | 'sunflower'
  | 'potato'
  | 'buckwheat'
  | 'rapeseed'
  | 'soy'
  | 'oats'
  | 'hops'
  | 'sugar_beet';

export type GreenhouseCropId =
  | 'tomato'
  | 'cucumber'
  | 'radish'
  | 'carrot'
  | 'garlic'
  | 'onion'
  | 'bell_pepper'
  | 'hot_pepper';

export type OrchardCropId =
  | 'apples'
  | 'pears'
  | 'strawberry'
  | 'watermelon'
  | 'melon'
  | 'horseradish';

export type MushroomId = 'oyster' | 'champignon' | 'blueleg' | 'sinyukha';

export type CookedItemId =
  | 'ajika'
  | 'canned_tomatoes'
  | 'canned_cucumbers'
  | 'sauerkraut'
  | 'flour'
  | 'sunflower_oil'
  | 'sugar'
  | 'bread';

export type CookingPlaceId = 'gas_stove' | 'electric_stove' | 'ukrainian_oven' | 'mangal' | 'campfire';

export type CookbookRecipeId =
  | 'borsch'
  | 'mushroom_soup'
  | 'chicken_soup'
  | 'varenyky'
  | 'holubtsi'
  | 'deruny'
  | 'fried_potatoes'
  | 'banosh'
  | 'plov'
  | 'fried_eggs'
  | 'mlyntsi'
  | 'omelette'
  | 'home_bread'
  | 'pampushky'
  | 'pyrizhky'
  | 'cottage_cheese'
  | 'sour_cream'
  | 'syrnyky'
  | 'kompot'
  | 'uzvar'
  | 'home_lemonade'
  | 'pickled_cucumbers'
  | 'sauerkraut_dish'
  | 'cherry_jam'
  | 'apple_jam';

export interface CookbookRecipeSpec {
  id: CookbookRecipeId;
  section: string;
  name: string;
  icon: string;
  color: string;
  ingredients: string[];
  ingredientCostUah: number;
  cookTimeSec: number;
  equipment: string;
  place: CookingPlaceId;
  satietyRestore: number;
  sellPriceUah: number;
  dairy?: boolean;
  stepsText: string;
}

export type ProductionPlantId = 'miller' | 'oil_press' | 'sugar_plant' | 'cannery' | 'bakery';

export type FieldState = 'fallow' | 'plowed' | 'seeded' | 'growing' | 'ripe';
export type FishingRodType = 'bamboo' | 'float' | 'feeder' | 'spinning' | 'net';
export type SpeargunId = 'pneumatic_mares' | 'crossbow_arbalet' | 'spring_rpp';

export interface SpeargunSpec {
  id: SpeargunId;
  name: string;
  categoryName: string;
  price: number;
  power: number;
  accuracy: number;
  noise: number;
  desc: string;
}

export type HuntingRifleId =
  | 'toz34'
  | 'sks'
  | 'mosin'
  | 'savage308'
  | 'bow'
  | 'ar15'
  | 'scar'
  | 'ak74'
  | 'aksu'
  | 'saiga';

export type ScopeOptionId = 'iron' | 'holo' | 'x4' | 'x8' | 'x12';

export interface HuntingRifleSpec {
  id: HuntingRifleId;
  name: string;
  caliber: string;
  desc: string;
  zoomSteps: number[];
  availableScopes: ScopeOptionId[];
  requiresDovetailMount?: boolean;
  fireMode: 'bolt' | 'semi' | 'double' | 'bow';
  price: number;
  maxRangeM: number;
  baseSway: number;
  recoil: number;
  vitalBonus: number;
  magSize: number;
  reloadSec: number;
}

export type DlssLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface GraphicsSettings {
  preset: GraphicsPreset;
  resolution: '720p' | '1080p' | '1440p' | 'native';
  renderScale: number; // 0.5 - 1.5
  textureQuality: 'low' | 'medium' | 'high' | 'ultra';
  drawDistance: number; // 300 - 2200
  shadowQuality: 'off' | 'low' | 'medium' | 'high';
  shadowResolution: 512 | 1024 | 2048 | 4096;
  grassDensity: number; // 0 - 1
  waterQuality: 'low' | 'medium' | 'high';
  reflections: boolean;
  antialiasing: boolean;
  ambientOcclusion: boolean;
  postProcessing: boolean;
  fpsLimit: 30 | 60 | 120 | 0;
  dynamicResolution: boolean;
  vsync: boolean;
  rayTracing: boolean;
  dlssLevel?: DlssLevel;
  auto120Fps?: boolean;
}

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  sprint: string;
  jump: string;
  interact: string;
  enterExit: string;
  handbrake: string;
  hoodRepair: string;
  gearUp: string;
  gearDown: string;
  clutch: string;
  ignition: string;
  cameraToggle: string;
  implementHitch: string;
  implementWork: string;
  phone: string;
  worldMap: string;
}

export type VehicleCategory = 'motoblock' | 'tractor' | 'combine' | 'moto' | 'car' | 'truck' | 'implement';
export type ImplementKind =
  | 'plow'
  | 'trailer'
  | 'seeder'
  | 'cultivator'
  | 'mower'
  | 'baler'
  | 'grain_trailer'
  | 'header';

export type VehiclePartId =
  | 'engine'
  | 'battery'
  | 'radiator'
  | 'belts'
  | 'fuel_system'
  | 'tires'
  | 'brakes'
  | 'transmission'
  | 'electrics';

export type TireType = 'summer' | 'winter' | 'chains';

export type VehicleModificationId =
  | 'twin_wheels'
  | 'front_weights'
  | 'extra_tank'
  | 'led_worklights'
  | 'beacon_light'
  | 'window_tint'
  | 'engine_stage1'
  | 'engine_stage2'
  | 'sidecar';

export interface VehicleColorOption {
  id: string;
  name: string;
  hex: string;
  buyPrice: number;
  repaintPrice: number;
}

export interface VehicleModificationSpec {
  id: VehicleModificationId;
  name: string;
  desc: string;
  price: number;
  categories: VehicleCategory[];
  exclusiveGroup?: string;
}

export type OilChangeStep =
  | 'idle'
  | 'hood_open'
  | 'pan_ready'
  | 'jacked'
  | 'under_car'
  | 'drain_opened'
  | 'oil_drained'
  | 'old_filter_off'
  | 'new_filter_on'
  | 'drain_closed'
  | 'oil_filled';

export type ToolId =
  | 'wrench_set'
  | 'socket_set'
  | 'ratchet'
  | 'screwdriver'
  | 'pliers'
  | 'hammer'
  | 'jack'
  | 'compressor'
  | 'charger'
  | 'puller'
  | 'chainsaw_ural'
  | 'chainsaw_stihl'
  | 'chainsaw_dniprom'
  | 'esaw_dniprom_wire'
  | 'esaw_makita_bat'
  | 'esaw_dewalt_bat'
  | 'brushcutter_petrol'
  | 'brushcutter_battery'
  | 'brushcutter_cord'
  | 'grinder_dniprom'
  | 'grinder_makita_bat'
  | 'drill_dniprom'
  | 'drill_dewalt'
  | 'rotary_makita'
  | 'impact_dewalt'
  | 'wrench_impact_dniprom'
  | 'karcher_k5'
  | 'karcher_hd'
  | 'knife_hunter'
  | 'snow_shovel'
  | 'broom_ussr';

export interface ToolSpec {
  name: string;
  brand: 'Стандарт' | 'Урал' | 'STIHL' | 'Dnipro-M' | 'Makita' | 'DeWALT' | 'Karcher';
  powerKind: 'manual' | 'petrol' | 'cord_220v' | 'battery';
  kind:
    | 'hand'
    | 'chainsaw'
    | 'esaw'
    | 'brushcutter'
    | 'grinder'
    | 'drill'
    | 'rotary'
    | 'impact'
    | 'impact_wrench'
    | 'washer'
    | 'knife'
    | 'shovel'
    | 'broom';
  price: number;
  desc: string;
  color: string;
  speedMult?: number;
  batteryDrainPerMin?: number;
}

export interface VehiclePartState {
  id: VehiclePartId;
  name: string;
  health: number; // 0 - 100
  requiredTool: ToolId;
  installed: boolean;
}

export interface VehicleSpec {
  id: string;
  name: string;
  category: VehicleCategory;
  implementKind?: ImplementKind;
  powerHp: number;
  maxSpeedKmh: number;
  gears: number;
  idleRpm?: number;
  maxRpm?: number;
  fuelCapacity: number;
  price: number;
  rentPerDay: number;
  primaryColor: string;
  secondaryColor: string;
  workWidth?: number;
  cargoCapacity?: number;
  supportsSidecar?: boolean;
  supportsCargoSidecar?: boolean;
  supportsTaxi?: boolean;
  supportsBazaarCargo?: boolean;
  supportsCombineComputer?: boolean;
  isArticulated?: boolean;
  defaultHeaderId?: string;
  availableDriveModes?: DriveMode[];
  defaultDriveMode?: DriveMode;
  hasDifflock?: boolean;
  wikiRef: string;
}

export interface VehicleInstance {
  uid: string;
  specId: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  fuel: number;
  cargoFill: number;
  cargoCrop: CropType | null;
  engineOn: boolean;
  hoodOpen: boolean;
  owned: boolean;
  rented: boolean;
  attachedImplementUid: string | null;
  attachedHeaderUid?: string | null;
  implementLowered: boolean;
  implementActive: boolean;
  hopperOpen: boolean;
  augerExtended: boolean;
  unloadingActive: boolean;
  customColor?: string;
  windowTint?: number;
  engineStage?: 0 | 1 | 2;
  mods?: VehicleModificationId[];
  sidecarAttached?: boolean;
  sidecarMode?: 'passenger' | 'cargo';
  forResale?: boolean;
  dirt?: number; // 0 (clean) .. 1 (muddy)
  // Detailed maintenance & fluids
  tireType?: TireType;
  tireWear?: number; // 0 (worn) .. 100 (new)
  winchOwned?: boolean;
  oilLevel?: number; // 0..100
  oilQuality?: number; // 0..100
  oilFilterHealth?: number; // 0..100
  airFilterHealth?: number; // 0..100
  fuelFilterHealth?: number; // 0..100
  coolantLevel?: number; // 0..100
  washerFluidLevel?: number; // 0..100
  engineTemp?: number; // Celsius (20..120)
  engineHours?: number;
  jackedUp?: boolean;
  underCar?: boolean;
  oilChangeStep?: OilChangeStep;
  maintenanceLog?: string[];
  driveMode?: DriveMode;
  difflock?: boolean;
  parts: Record<VehiclePartId, VehiclePartState>;
}

export interface FieldData {
  id: string;
  name: string;
  village: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  hectares: number;
  soilHealth: number; // 0 - 100
  fertilized: boolean;
  crop: CropType | null;
  state: FieldState;
  growthProgress: number; // 0 - 100
  workProgress?: number; // 0 - 100 gradual plowing/harvesting progress!
  ownership: 'owned' | 'rented' | 'for_sale' | 'neighbor_contract';
  contractRewardUah?: number;
  price: number;
  rentPerDay: number;
  yieldPerHa: number;
}

export interface VillageData {
  id: string;
  name: string;
  x: number;
  z: number;
  population: number;
  areaHa?: number;
  areaKm2?: number;
  description: string;
  hasShop?: boolean;
  isQuarry?: boolean;
  isEnterprise?: boolean;
  isLandmark?: boolean;
}

export interface NPCData {
  id: string;
  name: string;
  role: string;
  village: string;
  x: number;
  z: number;
  dialogue: string;
  questId?: string;
}

export interface QuestData {
  id: string;
  title: string;
  giver: string;
  village: string;
  description: string;
  rewardUah: number;
  completed: boolean;
  active: boolean;
  type: 'deliver' | 'repair' | 'harvest' | 'restore_shop' | 'forage';
  progress: number;
  target: number;
}

export interface AnimalData {
  id: string;
  kind: 'dog' | 'cow' | 'pig' | 'goat' | 'sheep' | 'chicken' | 'cat' | 'duck' | 'goose' | 'pigeon' | 'rabbit' | 'horse' | 'bull';
  name: string;
  x: number;
  z: number;
  hunger: number; // 0 - 100
  happiness: number;
  productReady: boolean;
  productLabel?: string;
}

export interface FarmBuilding {
  id: string;
  name: string;
  location: string;
  kind: 'farm_rentable' | 'farm_ruined' | 'abandoned_shop' | 'garage' | 'hangar' | 'warehouse';
  state: 'good' | 'rented' | 'ruined' | 'step_clean' | 'step_roof' | 'step_walls' | 'step_windows' | 'open';
  price: number;
  rentPerDay: number;
  dailyIncome: number;
  hasSeller?: boolean;
  stockLevel?: number;
}

export interface WorkerData {
  id: string;
  name: string;
  role: 'Тракторист' | 'Комбайнер' | 'Механік' | 'Продавець' | 'Різноробочий';
  hired: boolean;
  dailyWage: number;
  assignedTask: string;
}

export interface FinanceRecord {
  id: string;
  day: number;
  label: string;
  amount: number;
}

export interface PlayerStats {
  money: number;
  reputation: number;
  hunger: number;
  stamina: number;
  thirst: number;
  mood: number;
  day: number;
  seasonDay: number;
  timeOfDay: number;
  timeScale: number;
  season: Season;
  weather: WeatherType;
  selectedSeedCrop: CropType;
  grainStorage: Record<CropType, number>;
  greenhouseProduce: Record<GreenhouseCropId, number>;
  orchardProduce: Record<OrchardCropId, number>;
  mushrooms: Record<MushroomId, number>;
  cookedPantry: Record<CookedItemId, number>;
  cookbookMeals: Partial<Record<CookbookRecipeId, number>>;
  unlockedRecipes: CookbookRecipeId[];
  pantryGroceries: number; // general groceries count bought at ATB / Varus / MarketOpt / Bazaar
  meatInventory: {
    pork: number;
    beef: number;
    rabbit: number;
    poultry: number;
    game: number;
  };
  ownedPlants: ProductionPlantId[];
  plantBuffers: Record<ProductionPlantId, number>;
  milkLiters: number;
  eggsCount: number;
  mushroomsCount: number;
  berriesCount: number;
  fishCount: number;
  hayTons: number;
  huntingMeatKg: number;
  huntingTrophies: number;
  animalPelts: number;
  sewnClothes: number;
  carvedSpoons: number;
  pigeonFlockSize: number;
  rabbitsCount: number;
  equippedRifle: HuntingRifleId;
  ownedRifles: HuntingRifleId[];
  dovetailMountsOwned: boolean;
  dovetailMounted?: boolean;
  suppressorOwned?: boolean;
  suppressorMounted?: boolean;
  bipodOwned?: boolean;
  bipodMounted?: boolean;
  equippedScope: ScopeOptionId;
  ammoReserve: number;
  ownedRods: FishingRodType[];
  fishingBaitStock: number;
  // Boat & spearfishing
  boatOwned: boolean;
  boatInflated: boolean;
  oarsDeployed: boolean;
  fishNetsStock: number;
  crabTrapsStock: number;
  ownedSpearguns: SpeargunId[];
  equippedSpeargun: SpeargunId | null;
  // Tools & Supplies
  toolsOwned: ToolId[];
  toolBatteries: Record<string, number>; // 0..100 for battery tools
  toolFuel: Record<string, number>; // 0..100 tank level for petrol saws & brushcutters
  toolReverse: boolean;
  toolSpeedGear: 1 | 2;
  purePetrolLiters: number; // чистий бензин А-95 для змішування з 2Т маслом
  petrol2TMixLiters: number; // готова суміш бензин + 2Т масло
  oil2TLiters: number;
  chainsawSharpness: number; // 0..100
  chainsawOil: number; // 0..100
  // Maintenance consumables
  motorOilStock: number;
  oilFiltersStock: number;
  airFiltersStock: number;
  fuelFiltersStock: number;
  coolantStock: number;
  washerFluidStock: number;
  wasteOilBuckets: number;
  spareBatteriesStock: number;
  oilDrainPanOwned: boolean;
  partsStock: number;
  seedsStock: number;
  fertilizerStock: number;
  animalFeedStock: number;
  foodStock: number;
  // Wood & Household
  rawLogsStock: number;
  knottyLogsStock: number;
  firewoodStock: number;
  waterBuckets: number;
  fuelCanisters: number;
  broomType: 'ussr' | 'modern';
  mopType: 'ussr' | 'modern';
  vacuumType: 'none' | 'rocket' | 'dniprom';
  vacuumBagDirt: number; // 0..100
  dnipromBagsOwned: number;
  washerType: 'washboard' | 'riga' | 'samsung';
  laundryDirt: number; // 0..100
  houseDirt: number; // 0..100
  yardSnow: number; // 0..100
  yardLeaves: number; // 0..100
  houseFurniture: string[];
  // Consumables (drinks & cigarettes)
  cigarettes: number;
  vodka: number;
  beer: number;
  energyDrinks: number;
  lemonades: number;
  // Stats
  statsCounters: {
    kmDriven: number;
    fieldsWorked: number;
    fishCaught: number;
    spearCaught: number;
    treesCut: number;
    animalsHunted: number;
    dishesCooked: number;
    racesCompleted: number;
    bestRaceSec: number | null;
  };
}

export interface TelemetrySnapshot {
  speedKmh: number;
  rpm: number;
  maxRpm: number;
  gear: number;
  autoGear: AutoGearMode;
  clutch: number;
  throttlePct: number;
  steerDeg: number;
  engineOn: boolean;
  accOn: boolean;
  cabinLightOn: boolean;
  wipersOn: boolean;
  carWindowOpen: boolean;
  hasElectricWindows: boolean;
  ignitionHoldProgress: number;
  engineStalled: boolean;
  engineWarmupSecLeft: number;
  engineWarmupTotalSec: number;
  engineTemp: number;
  oilLevel: number;
  coolantLevel: number;
  batteryHealth: number;
  tireType: TireType;
  tireWear: number;
  wheelSlip: boolean;
  driveMode: DriveMode;
  availableDriveModes: DriveMode[];
  hasDifflock: boolean;
  difflock: boolean;
  leftBlinker: boolean;
  rightBlinker: boolean;
  hazardLights: boolean;
  lightsOn: boolean;
  fuel: number;
  fuelMax: number;
  vehicleName: string;
  vehicleCategory: VehicleCategory | null;
  vehicleHealth: number;
  inVehicle: boolean;
  cockpitView: boolean;
  handbrake: boolean;
  attachedImplementName: string | null;
  attachedHeaderName: string | null;
  implementLowered: boolean;
  implementActive: boolean;
  isCombine: boolean;
  isCombineComputerSupported: boolean;
  hopperOpen: boolean;
  augerExtended: boolean;
  unloadingActive: boolean;
  cargoFill: number;
  cargoMax: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  nearestVillage: string;
  interactPrompt: string | null;
  interactTargetType: string | null;
  interactTargetId: string | null;
  cabAimAction: string | null;
  cabAimLabel: string | null;
  holdingKolun: boolean;
  holdingPowerTool: ToolId | null;
  powerToolHoldProgress: number; // 0..1
  chainsawStarted: boolean;
  chainsawHorizontal: boolean;
  nearChopStump: boolean;
  kolunWindup: number;
  holdingRifle: boolean;
  aiming: boolean;
  equippedScope: ScopeOptionId;
  rifleId: HuntingRifleId;
  rifleName: string;
  ammoLoaded: number;
  ammoMagSize: number;
  ammoReserve: number;
  reloading: boolean;
  reloadProgress: number;
  scopeZoom: number;
  scopeRangeM: number;
  scopeWindMs: number;
  breathHold: number;
  scopeTargetName: string | null;
  scopeTargetVital: boolean;
  karcherTargetCleanPct: number | null;
  taxiActive: boolean;
  taxiFare: number;
  taxiTargetName: string | null;
  motoRaceActive: boolean;
  motoRaceTimeSec: number;
  motoRaceCheckpoint: number;
  motoRaceTotalCheckpoints: number;
  fieldInfo: {
    name: string;
    ownership: string;
    cropLabel: string;
    soilHealth: number;
    fertilized: boolean;
    workProgress: number;
  } | null;
  fps: number;
  autoLowTriggered: boolean;
}

export interface SaveSlotMeta {
  slot: number;
  savedAt: string;
  day: number;
  money: number;
  season: Season;
  village: string;
}

export type PoiModalKind = 'nova_poshta' | 'ukrposhta' | 'oasis' | 'clover_kava' | 'agrobase' | 'church' | 'school';

export interface PostalOrder {
  id: string;
  title: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  weightKg: number;
  rewardUah: number;
  reputationReward: number;
  status: 'available' | 'carrying' | 'delivered';
  isIncomingPickup?: boolean;
}

export interface CafeMenuItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  stamina: number;
  thirst: number;
  hunger: number;
  mood: number;
}

export interface AutoRiaListing {
  id: string;
  specId: string;
  title: string;
  year: number;
  mileageKm: number;
  conditionPct: number; // 35 - 98
  price: number;
  city: string;
  sellerName: string;
  phone: string;
  description: string;
  bargainUsed?: boolean;
  isUrgent?: boolean;
}

export type OlxSupplyKind =
  | 'parts'
  | 'fuel'
  | 'seeds'
  | 'fertilizer'
  | 'feed'
  | 'food'
  | 'bait'
  | 'tool'
  | 'rod';

export interface OlxListing {
  id: string;
  title: string;
  category: 'tools' | 'agro' | 'auto' | 'fishing' | 'household';
  kind: OlxSupplyKind;
  toolId?: ToolId | FishingRodType;
  qty: number;
  price: number;
  oldPrice: number;
  condition: string;
  city: string;
  sellerName: string;
  description: string;
  olxDelivery: boolean;
}

export interface DlssProfile {
  level: DlssLevel;
  label: string;
  shortName: string;
  scale: number; // internal render resolution multiplier
  sharpness: number; // 0 - 1 CAS sharpening
  shadowInterval: number; // frames between shadow map updates
  targetFps: number;
  desc: string;
}
