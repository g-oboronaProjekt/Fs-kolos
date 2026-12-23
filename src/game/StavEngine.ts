import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from './audio';
import {
  buildAbandonedShop,
  buildAgroBase1,
  buildAnimalModel,
  buildBalkaFarm,
  buildBusStopZupynka,
  buildCemeteryCluster,
  buildCloverKava,
  buildFoxDenModel,
  buildHuntingRifleModel,
  buildInhuletsCityDistrict,
  buildKolunModel,
  buildKolosEnterprise,
  buildKotelniaPlant,
  buildNovaPoshta,
  buildNPCModel,
  buildOasisShop,
  buildOrthodoxChurch,
  buildPerekopDam,
  buildPlayerHomestead,
  buildPowerToolModel,
  buildQuarry,
  buildTrafficVehicleModel,
  buildTykhyiHangars,
  buildUkrposhta,
  buildVehicleModel,
  buildVeselyiStavCluster,
  buildVillageCluster,
  buildVillageSchool,
  buildWildAnimalModel,
  createDecorativeBirdGeometries,
  createInstancedAnimalGeometries,
  DecorativeBirdKind,
  WildAnimalSpecies,
} from './models';
import {
  getBalkaFactor,
  getDistanceToInhulets,
  getDistanceToVysun,
  getDykyiIslandFactor,
  getInhuletsDumpNorm,
  getInhuletsQuarryNorm,
  getInhuletsTailingsNorm,
  getTerrainHeight,
} from './terrain';
import { createProceduralTextures, TextureBundle } from './textures';
import {
  AnimalData,
  AutoGearMode,
  ControlMode,
  DlssLevel,
  DriveMode,
  FieldData,
  GraphicsSettings,
  HuntingRifleId,
  KeyBindings,
  NPCData,
  ScopeOptionId,
  Season,
  TelemetrySnapshot,
  ThrottleStyle,
  TireType,
  ToolId,
  VehicleInstance,
  VehicleModificationId,
  VehicleSpec,
  WeatherType,
} from './types';
import {
  CROP_CATALOG,
  DLSS_PROFILES,
  DYKYI_ISLAND,
  ensureVehicleMaintenance,
  getEffectiveFuelCapacity,
  getVehicleRpmRange,
  HUNTING_RIFLES,
  INHULETS_RIVER_CURVE_POINTS,
  INHULETS_RIVER_POINTS,
  SATELLITE_MOSAIC_PATCHES,
  TIRE_TYPE_LABELS,
  TOOLS_CATALOG,
  VEHICLE_CATALOG,
  VILLAGES,
  VYSUN_RIVER_CURVE_POINTS,
  VYSUN_RIVER_POINTS,
  WATER_PONDS,
  WINDBREAK_BELTS,
  WORLD_ROADS,
} from './worldData';

// Reusable math temporaries (zero per-frame GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _cClean = new THREE.Color();
const _cMud = new THREE.Color(0x5b4630);
const _instDummy = new THREE.Object3D();
const _instRayVec = new THREE.Vector3();
const _birdDummy = new THREE.Object3D();
const _birdWingOffset = new THREE.Vector3();

type InstAnimalSpecies = 'boar' | 'duck' | 'fox' | 'wolf' | 'hare' | 'pheasant';
interface InstAnimalData {
  species: InstAnimalSpecies;
  name: string;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  timer: number;
  alive: boolean;
  respawnTimer: number;
  instIdx: number;
  scale: number;
  hitRadius: number;
  bodyHeight: number;
  headOffset: number;
  isWater: boolean;
  homeX: number;
  homeZ: number;
  inWindbreak?: boolean;
  // Flight state for ducks & pheasants
  canFly?: boolean;
  flightState?: 'ground' | 'takeoff' | 'flying' | 'landing';
  alt?: number;
  targetAlt?: number;
  flightTimer?: number;
  wingPhase?: number;
  // Fox den & village-visit AI
  foxState?: 'at_den' | 'prowling' | 'visiting_village';
  villageTargetX?: number;
  villageTargetZ?: number;
}
interface InstAnimalBatch {
  species: InstAnimalSpecies;
  body: THREE.InstancedMesh;
  head: THREE.InstancedMesh;
  accent?: THREE.InstancedMesh;
  wingL?: THREE.InstancedMesh;
  wingR?: THREE.InstancedMesh;
  wingPivotX?: number;
  wingPivotY?: number;
  wingPivotZ?: number;
}
interface DecorativeBirdData {
  kind: DecorativeBirdKind;
  instIdx: number;
  centerX: number;
  centerZ: number;
  x: number;
  z: number;
  y: number;
  yaw: number;
  turnRate: number;
  orbitRadius: number;
  orbitAngle: number;
  speed: number;
  baseAlt: number;
  scale: number;
  wingPhase: number;
  flapSpeed: number;
  glideTimer: number;
  isGliding: boolean;
  bank: number;
}
interface DecorativeBirdBatch {
  kind: DecorativeBirdKind;
  body: THREE.InstancedMesh;
  accent: THREE.InstancedMesh;
  wingL: THREE.InstancedMesh;
  wingR: THREE.InstancedMesh;
  wingPivotX: number;
  wingPivotY: number;
  wingPivotZ: number;
}
interface LootCarcass {
  id: string;
  species: WildAnimalSpecies;
  name: string;
  x: number;
  z: number;
  distM: number;
  isVital: boolean;
  mesh: THREE.Group;
  ring: THREE.Mesh;
  heroAnimal?: {
    group: THREE.Group;
    alive: boolean;
    respawnTimer: number;
    alt?: number;
    flightState?: 'ground' | 'takeoff' | 'flying' | 'landing';
  };
  instAnimal?: InstAnimalData;
}
interface SeasonalAiFarmer {
  group: THREE.Group;
  implementMesh?: THREE.Object3D;
  wheels: THREE.Object3D[];
  fieldX: number;
  fieldZ: number;
  width: number;
  depth: number;
  rowOffset: number;
  rowSpacing: number;
  progress: number;
  dir: 1 | -1;
  speed: number;
  wheelSpin: number;
  seasonKind: 'tractor' | 'combine';
}
interface VillageResident {
  group: THREE.Group;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  yaw: number;
  timer: number;
  radius: number;
}
interface TrafficRoadSeg {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  len: number;
  dx: number;
  dz: number;
  nx: number;
  nz: number;
  width: number;
}
interface TrafficVehicle {
  group: THREE.Group;
  kind: 'car' | 'van' | 'bus' | 'truck';
  segIdx: number;
  t: number; // 0..1 along segment
  dir: 1 | -1;
  baseSpeed: number;
  curSpeed: number;
  laneOffset: number;
  hw: number;
  hd: number;
  radius: number;
  wheelSpin: number;
  wheels: THREE.Object3D[];
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
  handbrake: boolean;
  clutch: boolean;
  joyX: number; // -1..1 touch joystick
  joyY: number; // -1..1 touch joystick
  steerAxis: number; // -1..1 touch steering wheel
  throttleLever: number; // -1..1 FS 20/23/26 тяга lever
  lookDeltaX: number;
  lookDeltaY: number;
}

export interface EngineCallbacks {
  onTelemetry: (t: TelemetrySnapshot) => void;
  onInteract: (type: string, id: string) => void;
  onToast: (msg: string) => void;
  onAutoLowQuality: () => void;
  onTimeTick: (hoursDelta: number) => void;
}

interface FieldVisual {
  field: FieldData;
  mesh: THREE.Mesh;
  cropOverlay: THREE.Mesh;
}

interface VehicleRuntime {
  instance: VehicleInstance;
  group: THREE.Group;
  speed: number; // m/s
  rpm: number;
  gear: number; // -1, 0, 1..5
  autoGear: AutoGearMode;
  steerAngle: number;
  stalled: boolean;
  wheelSpin: number;
  headerAnim: number; // 0 = raised, 1 = lowered
  hopperAnim: number; // 0 = closed, 1 = open
  augerAnim: number; // 0 = folded, 1 = extended
  impLiftAnim: number; // 0 = raised, 1 = lowered
  unloadAccum: number;
  warmupRemaining: number; // 15s cars/moto/motoblock, 20s tractors/trucks/combines
  warmupTotal: number;
  warmupAnnounced: boolean;
  leftBlinker: boolean;
  rightBlinker: boolean;
  hazardLights: boolean;
  wheelSlip: boolean;
  overheatAnnounced: boolean;
  kmAccum: number;
  velY: number;
  accOn: boolean;
  cabinLightOn: boolean;
  wipersOn: boolean;
  carWindowOpen: boolean;
  wiperPhase: number;
  carWindowAnim: number;
  hiredWorkerActive: boolean;
  hiredWorkerFieldId: string | null;
  hiredWorkerRowOffset: number;
  hiredWorkerDir: 1 | -1;
  hiredWorkerPayAccum: number;
}

export class StavEngine {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private bounceLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyDome!: THREE.Mesh;
  private skyUniforms!: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uCloudCover: { value: number };
    uTime: { value: number };
  };
  private groundMesh!: THREE.Mesh;
  private groundMat!: THREE.MeshStandardMaterial;
  private groundHeights: Float32Array | null = null;
  private readonly groundSegs = 340;
  private readonly groundSize = 10000;
  private textures!: TextureBundle;
  private isSoftwareGl = false;
  private isMobileGpu = false;
  private mobileDynScale = 1.0;
  private shadowFrameCounter = 0;
  private lastShadowX = Number.NaN;
  private lastShadowZ = Number.NaN;
  private lastShadowSunY = Number.NaN;
  private cullFrameCounter = 0;
  private distanceZones: { obj: THREE.Object3D; x: number; z: number; radius: number }[] = [];

  private frameId = 0;
  private lastTime = performance.now();
  private disposed = false;

  // Game entities
  private vehicles = new Map<string, VehicleRuntime>();
  private fieldVisuals = new Map<string, FieldVisual>();
  private animalMeshes = new Map<string, THREE.Group>();
  private npcMeshes = new Map<string, THREE.Group>();
  private interactables: { pos: THREE.Vector3; radius: number; type: string; id: string; label: string }[] = [];
  private shopGroup: THREE.Group | null = null;
  private dustPoints!: THREE.Points;
  private weatherPoints!: THREE.Points;
  private dustPositions!: Float32Array;
  private weatherPositions!: Float32Array;

  // Interactive house, gate, wicket & mowing state
  private doorPivot: THREE.Group | null = null;
  private doorOpen = false;
  private windowPivot: THREE.Group | null = null;
  private windowOpen = false;
  private wicketPivot: THREE.Group | null = null;
  private wicketOpen = false;
  private gateLeftPivot: THREE.Group | null = null;
  private gateRightPivot: THREE.Group | null = null;
  private gateOpen = false;
  private stoveGlow: THREE.Mesh | null = null;
  private stoveTimer = 0;
  private lightsOn = false;
  private mowablePatches: { x: number; z: number; y: number; rotY: number; scale: number; cut: boolean }[] = [];
  private grassInstanced: THREE.InstancedMesh | null = null;
  private grassDummy = new THREE.Object3D();
  private mowedBuffer = 0;

  // Seasonal shared materials updated dynamically in setEnvironment
  private treeCrownMat: THREE.MeshStandardMaterial | null = null;
  private treeSubCrownMat: THREE.MeshStandardMaterial | null = null;
  private bushMat: THREE.MeshStandardMaterial | null = null;
  private grassMat: THREE.MeshStandardMaterial | null = null;
  private waterMat: THREE.MeshStandardMaterial | null = null;

  // Cuttable trees & windbreak shelterbelts (посадки)
  private cuttableTrees: { x: number; z: number; y: number; sc: number; rot: number; cut: boolean }[] = [];
  private treeTrunksInst: THREE.InstancedMesh | null = null;
  private treeCrownsInst: THREE.InstancedMesh | null = null;
  private treeUpperInst: THREE.InstancedMesh | null = null;
  private treeDummy = new THREE.Object3D();

  // First-person Wood Chopping (Колун + повзунок замаху + кнопка удару)
  private holdingKolun = false;
  private kolunWindup = 0; // 0..1
  private kolunSwingTimer = 0;
  private kolunSwingPower = 0;
  private kolunSwingHitDone = false;
  private heldKolun!: THREE.Group;
  private stumpKolun: THREE.Group | null = null;
  private choppingLog: THREE.Mesh | null = null;
  private splitHalfL: THREE.Mesh | null = null;
  private splitHalfR: THREE.Mesh | null = null;
  private stumpWorldPos = new THREE.Vector3(1.2, 0.65, -6.8);
  private splitAnimTimer = 0;

  // American Marksman Hunting Rifle + Iron Sights + Attachments + Reload + 3D Wild Animals
  private holdingRifle = false;
  private aiming = false;
  private rifleId: HuntingRifleId = 'mosin';
  private equippedScope: ScopeOptionId = 'x4';
  private dovetailOwned = false;
  private dovetailMounted = false;
  private suppressorMounted = false;
  private bipodMounted = false;
  private magAmmo: Record<HuntingRifleId, number> = {
    toz34: 2,
    bow: 1,
    sks: 10,
    aksu: 30,
    ak74: 30,
    saiga: 8,
    ar15: 30,
    scar: 20,
    mosin: 5,
    savage308: 4,
  };
  private ammoReserve = 48;
  private reloadTimer = 0;
  private reloadTotal = 2.0;
  private scopeZoom = 1;
  private breathHold = 1; // 0..1 stamina of breath hold
  private holdingBreath = false;
  private scopeWindMs = 2.4;
  private scopeRangeM = 0;
  private scopeTargetName: string | null = null;
  private scopeTargetVital = false;
  private karcherTargetCleanPct: number | null = null;
  private rifleRecoil = 0;
  private heldRifle!: THREE.Group;
  private raycaster = new THREE.Raycaster();
  private pointerDownAt = 0;
  private wildAnimals: {
    group: THREE.Group;
    species: WildAnimalSpecies;
    name: string;
    x: number;
    z: number;
    yaw: number;
    speed: number;
    timer: number;
    alive: boolean;
    respawnTimer: number;
    flightState?: 'ground' | 'takeoff' | 'flying' | 'landing';
    alt?: number;
    targetAlt?: number;
    flightTimer?: number;
    wingPhase?: number;
    homeX: number;
    homeZ: number;
  }[] = [];
  private instAnimals: InstAnimalData[] = [];
  private instAnimalBatches = new Map<InstAnimalSpecies, InstAnimalBatch>();
  private decorativeBirds: DecorativeBirdData[] = [];
  private decorativeBirdBatches = new Map<DecorativeBirdKind, DecorativeBirdBatch>();
  private foxDens: { x: number; z: number }[] = [];
  private lootCarcasses: LootCarcass[] = [];
  private lootSeq = 1;
  private villageResidents: VillageResident[] = [];
  private seasonalAiFarmers: SeasonalAiFarmer[] = [];
  private trafficRoads: TrafficRoadSeg[] = [];
  private trafficVehicles: TrafficVehicle[] = [];
  private trafficHonkCooldown = 0;

  // Surface zones for suspension bounce on battered / gravel / dirt roads
  private roadSurfaceZones: {
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    width: number;
    bump: number;
    dust: number;
    surface: 'asphalt' | 'gravel' | 'dirt';
  }[] = [];

  // Branded Held Power Tool (Бензопила / Електропила / Мотокоса / Лопата / Болгарка)
  private activePowerToolId: ToolId | null = null;
  private heldPowerToolGroup: THREE.Group | null = null;
  private toolUseAnim = 0;
  private powerToolHolding = false;
  private powerToolHoldProgress = 0;
  private chainsawStarted = false;
  private chainsawHorizontal = false;
  private logStrikesRemaining = 2;
  private toolBatteries: Record<string, number> = {};
  private toolFuel: Record<string, number> = {};
  private toolReverse = false;
  private toolSpeedGear: 1 | 2 = 1;
  private petrol2TMixLiters = 5;
  private chainsawSharpness = 100;
  private chainsawOil = 100;
  private toolConsumeAccum = 0;
  private lastSyncedVehicleBattery: Record<string, number> = {};

  // Solid hitboxes (AABB + circles) for houses, shops, trees, fences & gates
  private boxColliders: { x: number; z: number; hw: number; hd: number; tag?: string }[] = [];
  private circleColliders: { x: number; z: number; r: number; treeIdx?: number }[] = [];

  // Moto Race Track state & 3D checkpoints
  private motoCheckpoints: { x: number; z: number; arch: THREE.Group }[] = [];
  private motoRaceActive = false;
  private motoRaceTimeSec = 0;
  private motoRaceCheckpoint = 0;

  // Blinker & Hold-to-Start Ignition state
  private ignitionHolding = false;
  private ignitionHoldSec = 0;
  private ignitionNeedSec = 0.7;
  private justStartedAtMs = 0;
  private cabinLightNode: THREE.PointLight | null = null;
  private blinkerBlinkPhase = false;
  private blinkerTimer = 0;
  private lastWorkHintAt = 0;

  // 1st-person cab switch aim & Taxi ride state
  private cabAimAction: string | null = null;
  private cabAimLabel: string | null = null;
  private taxiActive = false;
  private taxiFare = 0;
  private taxiTargetName: string | null = null;
  private taxiTargetPos: { x: number; z: number } | null = null;
  private prevSpeed = 0;

  // Player state
  private playerPos = new THREE.Vector3(0, 1.97, 6.5);
  private playerVelY = 0;
  private playerOnGround = true;
  private yaw = Math.PI; // looking toward house/yard initially
  private pitch = -0.05;
  private vehicleLookYaw = 0;
  private vehicleLookPitch = -0.06;
  private activeVehicleUid: string | null = null;
  private cockpitView = true;
  private lastDriveHintAt = 0;

  // Controls & settings
  private controlMode: ControlMode = 'simulator';
  private throttleStyle: ThrottleStyle = 'pedals';
  private graphics: GraphicsSettings;
  private keyBindings: KeyBindings;
  private keysDown = new Set<string>();
  public input: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    handbrake: false,
    clutch: false,
    joyX: 0,
    joyY: 0,
    steerAxis: 0,
    throttleLever: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  };

  // Environment state
  private season: Season = 'autumn';
  private weather: WeatherType = 'cloudy';
  private timeOfDay = 9.5;
  private timeScale = 30;
  private gpsTarget: { x: number; z: number } | null = null;
  private gpsMarker!: THREE.Mesh;

  // FPS & Dynamic resolution / DLSS 1-5 CAS Upscaler
  private fpsSamples: number[] = [];
  private currentFps = 60;
  private lowFpsCounter = 0;
  private autoLowTriggered = false;
  private lastTelemetryEmit = 0;
  private lastRenderStamp = 0;
  private dlssTarget: THREE.WebGLRenderTarget | null = null;
  private dlssScene: THREE.Scene | null = null;
  private dlssCamera: THREE.OrthographicCamera | null = null;
  private dlssMat: THREE.ShaderMaterial | null = null;
  private dlssQuadGeo: THREE.PlaneGeometry | null = null;
  private dlssDynScale = 1.0;
  private dlssTargetW = 0;
  private dlssTargetH = 0;
  private pointerDragging = false;
  private activeLookPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private callbacks: EngineCallbacks;

  constructor(
    container: HTMLElement,
    graphics: GraphicsSettings,
    keyBindings: KeyBindings,
    controlMode: ControlMode,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.graphics = { ...graphics };
    this.keyBindings = { ...keyBindings };
    this.controlMode = controlMode;
    this.callbacks = callbacks;

    this.initRenderer();
    this.initScene();
    this.bindEvents();
  }

  private initRenderer() {
    let gpuStr = '';
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        gpuStr = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuStr);
      } catch {
        return true;
      }
    })();

    this.isMobileGpu =
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      /Mali|Adreno|PowerVR|Apple GPU/i.test(gpuStr) ||
      (navigator.maxTouchPoints > 1 && window.innerWidth <= 1024);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.graphics.antialiasing,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.graphics.shadowQuality !== 'off';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.applyResolutionScale();

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.startLoop();
    });
  }

  private freezeStaticObject(obj: THREE.Object3D) {
    obj.updateMatrixWorld(true);
    obj.traverse((child) => {
      child.matrixAutoUpdate = false;
    });
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fb4c4);
    this.scene.fog = new THREE.FogExp2(0x9fb4c4, 0.00105);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(72, w / h, 0.15, this.graphics.drawDistance);
    this.scene.add(this.camera);

    this.heldKolun = buildKolunModel();
    this.heldKolun.position.set(0.36, -0.34, -0.56);
    this.heldKolun.rotation.set(-0.2, -0.08, 0.12);
    this.heldKolun.visible = false;
    this.camera.add(this.heldKolun);

    this.heldRifle = buildHuntingRifleModel(this.rifleId);
    this.heldRifle.position.set(0.24, -0.22, -0.45);
    this.heldRifle.visible = false;
    this.camera.add(this.heldRifle);

    // Photorealistic Procedural Sky Dome (Rayleigh + Mie + Cloud Wisps, single lightweight draw call)
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x3a6fa8) },
      uHorizonColor: { value: new THREE.Color(0xaec6d9) },
      uSunColor: { value: new THREE.Color(0xfff1cf) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.65, 0.35).normalize() },
      uCloudCover: { value: 0.32 },
      uTime: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uCloudCover;
        uniform float uTime;
        varying vec3 vWorldDir;

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          float horizonFactor = pow(1.0 - h, 2.4);
          vec3 col = mix(uTopColor, uHorizonColor, horizonFactor);

          // Procedural wispy atmospheric clouds above horizon
          if (dir.y > 0.02) {
            vec2 uv = dir.xz / (dir.y + 0.16) * 1.45 + vec2(uTime * 0.004, uTime * 0.002);
            float n = sin(uv.x * 2.1 + sin(uv.y * 1.7)) * 0.5 + 0.5;
            float n2 = sin(uv.y * 3.8 - cos(uv.x * 2.9)) * 0.5 + 0.5;
            float cloud = smoothstep(0.58 - uCloudCover * 0.35, 0.92, (n * 0.6 + n2 * 0.4));
            float fade = smoothstep(0.02, 0.25, dir.y);
            vec3 cloudCol = mix(uHorizonColor * 1.06, uSunColor, 0.22);
            col = mix(col, cloudCol, cloud * fade * (0.28 + uCloudCover * 0.45));
          }

          // Sun disc + warm Mie atmospheric glow
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.32;
          float disc = smoothstep(0.9991, 0.9997, sunDot) * 1.45;
          col += uSunColor * (halo + disc) * (1.0 - uCloudCover * 0.55);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), skyMat);
    this.skyDome.scale.setScalar(this.graphics.drawDistance * 0.92);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Outdoor PBR Environment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-Point Photorealistic Outdoor Lighting Rig (Sun + Sky/Ground Hemisphere + Warm Earth Bounce)
    this.hemiLight = new THREE.HemisphereLight(0xc2dcf0, 0x524534, 0.75);
    this.scene.add(this.hemiLight);

    const effShadowSize = this.isMobileGpu ? Math.min(2048, this.graphics.shadowResolution) : this.graphics.shadowResolution;
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.52);
    this.sunLight.position.set(80, 120, 60);
    this.sunLight.castShadow = !this.isSoftwareGl && this.graphics.shadowQuality !== 'off';
    this.sunLight.shadow.mapSize.set(effShadowSize, effShadowSize);
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.028;
    this.sunLight.shadow.autoUpdate = false;
    this.sunLight.shadow.needsUpdate = true;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.bounceLight = new THREE.DirectionalLight(0xd9be94, 0.24);
    this.bounceLight.position.set(-70, 35, -55);
    this.bounceLight.castShadow = false;
    this.scene.add(this.bounceLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Seamless 3D Rolling-Hills Open World Terrain with Per-Vertex Coloration & Micro-Bump Relief
    this.groundMat = new THREE.MeshStandardMaterial({
      map: this.textures.meadowGrass,
      bumpMap: this.textures.groundBump,
      bumpScale: 0.08,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });
    const segs = this.groundSegs;
    const groundGeo = new THREE.PlaneGeometry(this.groundSize, this.groundSize, segs, segs);
    groundGeo.rotateX(-Math.PI / 2);
    const posAttr = groundGeo.attributes.position as THREE.BufferAttribute;
    this.groundHeights = new Float32Array(posAttr.count);
    const colors = new Float32Array(posAttr.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < posAttr.count; i++) {
      const gx = posAttr.getX(i);
      const gz = posAttr.getZ(i);
      const gy = getTerrainHeight(gx, gz);
      posAttr.setY(i, gy);
      this.groundHeights[i] = gy;

      // 1:1 photorealistic soil/bank/quarry/dump/tailings color modulation
      const qNorm = getInhuletsQuarryNorm(gx, gz);
      const dumpNorm = getInhuletsDumpNorm(gx, gz);
      const tailNorm = getInhuletsTailingsNorm(gx, gz);

      if (qNorm < 1.05) {
        const ring = Math.floor(Math.max(0, 1 - qNorm) * 14) % 2;
        if (qNorm < 0.34) {
          c.setRGB(0.28, 0.34, 0.38); // deep ironstone slate near pit bottom
        } else if (ring === 0) {
          c.setRGB(0.76, 0.48, 0.37); // oxidized red iron-ore bench
        } else {
          c.setRGB(0.56, 0.50, 0.46); // dark grey-brown rock wall
        }
      } else if (dumpNorm < 1.06) {
        const ring = Math.floor(Math.max(0, 1 - dumpNorm) * 9) % 2;
        if (ring === 0) {
          c.setRGB(0.76, 0.72, 0.64); // pale mineral ochre bench
        } else {
          c.setRGB(0.60, 0.57, 0.52); // grey waste rock slope
        }
      } else if (tailNorm < 1.08) {
        if (tailNorm < 0.78) {
          c.setRGB(0.72, 0.86, 0.84); // pale whitish-cyan mineral beach inside tailings
        } else {
          c.setRGB(0.56, 0.56, 0.54); // raised grey slag embankment dike
        }
      } else if (getDykyiIslandFactor(gx, gz) < 1.15) {
        if (gy < 0.72) {
          c.setRGB(0.82, 0.76, 0.60); // warm sandy beach around Острів Дикий
        } else {
          c.setRGB(0.82, 0.94, 0.74); // lush green island meadow
        }
      } else if (getDistanceToInhulets(gx, gz) < 42 || getDistanceToVysun(gx, gz) < 40 || gy < 0.75) {
        if (gy < 0.25) {
          c.setRGB(0.62, 0.66, 0.56); // damp river/pond silt & shoreline
        } else {
          c.setRGB(0.75, 0.79, 0.69); // rich moist river/pond bank loam
        }
      } else {
        const balkaF = getBalkaFactor(gx, gz);
        if (balkaF > 0.12) {
          const patch = Math.sin(gx * 0.008) * Math.cos(gz * 0.008) * 0.05;
          // Lush green meadow slopes inside steppe gullies (балки)
          c.setRGB(
            (0.95 + patch) * (1 - balkaF * 0.22) + 0.64 * (balkaF * 0.22),
            (0.96 + patch * 0.8) * (1 - balkaF * 0.12) + 0.88 * (balkaF * 0.12),
            0.91 * (1 - balkaF * 0.26) + 0.58 * (balkaF * 0.26)
          );
        } else {
          const patch = Math.sin(gx * 0.008) * Math.cos(gz * 0.008) * 0.07;
          c.setRGB(0.95 + patch, 0.96 + patch * 0.8, 0.91);
        }
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    groundGeo.computeVertexNormals();
    this.groundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    this.groundMesh.receiveShadow = true;
    this.freezeStaticObject(this.groundMesh);
    this.scene.add(this.groundMesh);

    this.buildRoadNetworkAndWater();
    this.buildHomesteadAndWorldProps();
    this.buildParticles();

    // GPS Beacon Pillar
    this.gpsMarker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 90, 10),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45 })
    );
    this.gpsMarker.visible = false;
    this.scene.add(this.gpsMarker);

    // Pre-compile scene shaders once so mobile GPUs don't stutter during panning
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildRoadNetworkAndWater() {
    type RoadKind = 'highway' | 'marked' | 'worn' | 'battered' | 'gravel' | 'dirt';
    const roadMats: Record<RoadKind, THREE.MeshStandardMaterial> = {
      highway: new THREE.MeshStandardMaterial({ map: this.textures.roadHighway, bumpMap: this.textures.roadBump, bumpScale: 0.03, roughness: 0.74, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      marked: new THREE.MeshStandardMaterial({ map: this.textures.asphalt, bumpMap: this.textures.roadBump, bumpScale: 0.05, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      worn: new THREE.MeshStandardMaterial({ map: this.textures.roadWorn, bumpMap: this.textures.roadBump, bumpScale: 0.08, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      battered: new THREE.MeshStandardMaterial({ map: this.textures.roadBattered, bumpMap: this.textures.roadBump, bumpScale: 0.12, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      gravel: new THREE.MeshStandardMaterial({ map: this.textures.roadGravel, bumpMap: this.textures.roadBump, bumpScale: 0.11, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      dirt: new THREE.MeshStandardMaterial({ map: this.textures.dirtRoad, bumpMap: this.textures.groundBump, bumpScale: 0.09, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    };
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x265e70,
      map: this.textures.waterRipple,
      bumpMap: this.textures.waterBump,
      bumpScale: 0.14,
      roughness: 0.09,
      metalness: 0.48,
      envMapIntensity: 1.35,
    });
    this.waterMat = waterMat;

    const addRoadSegment = (x1: number, z1: number, x2: number, z2: number, width: number, kind: RoadKind) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) return;
      const segs = Math.max(10, Math.min(180, Math.ceil(len / 9)));
      const geo = new THREE.PlaneGeometry(width, len, 4, segs);
      geo.rotateX(-Math.PI / 2);
      geo.rotateY(Math.atan2(dx, dz));
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const yLift = kind === 'highway' || kind === 'marked' ? 0.125 : kind === 'dirt' ? 0.105 : 0.115;
      const attr = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        const wx = attr.getX(i) + midX;
        const wz = attr.getZ(i) + midZ;
        attr.setY(i, this.getRenderedTerrainHeight(wx, wz) + yLift);
      }
      geo.translate(midX, 0, midZ);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, roadMats[kind]);
      mesh.receiveShadow = true;
      this.freezeStaticObject(mesh);
      this.scene.add(mesh);

      const bump =
        kind === 'battered' ? 1.0 : kind === 'gravel' ? 0.65 : kind === 'dirt' ? 0.55 : kind === 'worn' ? 0.32 : 0;
      const dust = kind === 'dirt' ? 1.0 : kind === 'gravel' ? 0.75 : kind === 'battered' ? 0.3 : 0;
      const surface: 'asphalt' | 'gravel' | 'dirt' =
        kind === 'dirt' ? 'dirt' : kind === 'gravel' ? 'gravel' : 'asphalt';
      this.roadSurfaceZones.push({ x1, z1, x2, z2, width: width + 2, bump, dust, surface });
    };

    // === ЄДИНА МЕРЕЖА ДОРІГ (WORLD_ROADS): 1:1 з рельєфом, супутниковою та схемною картами ===
    for (const r of WORLD_ROADS) {
      addRoadSegment(r.x1, r.z1, r.x2, r.z2, r.width, r.kind);
    }

    // 1. Elliptical Ponds + Dedicated Shoreline Bank Collars (окремий рельєф водойм)
    const shoreCollarMat = new THREE.MeshStandardMaterial({
      map: this.textures.groundBump,
      color: 0x706c55,
      roughness: 0.94,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (const p of WATER_PONDS) {
      // Water sheet at -0.08m inside sculpted basin (-1.8m..-2.5m)
      const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 36), waterMat);
      pond.rotation.x = -Math.PI / 2;
      pond.scale.set(p.rx * 0.96, p.rz * 0.96, 1);
      pond.position.set(p.x, -0.08, p.z);
      pond.receiveShadow = true;
      this.scene.add(pond);

      // Sloped shoreline bank collar around each pond: outer edge tucked -0.35m below terrain so zero gap can ever appear
      const collarGeo = new THREE.RingGeometry(0.84, 1.18, 36, 3);
      collarGeo.rotateX(-Math.PI / 2);
      const cAttr = collarGeo.attributes.position as THREE.BufferAttribute;
      for (let ci = 0; ci < cAttr.count; ci++) {
        const lx = cAttr.getX(ci);
        const lz = cAttr.getZ(ci);
        const nr = Math.hypot(lx, lz);
        const wx = p.x + lx * p.rx;
        const wz = p.z + lz * p.rz;
        cAttr.setX(ci, wx);
        cAttr.setZ(ci, wz);
        if (nr < 0.91) {
          cAttr.setY(ci, -0.95);
        } else if (nr < 1.0) {
          cAttr.setY(ci, 0.16);
        } else {
          cAttr.setY(ci, this.getRenderedTerrainHeight(wx, wz) - 0.35);
        }
      }
      collarGeo.computeVertexNormals();
      const collar = new THREE.Mesh(collarGeo, shoreCollarMat);
      collar.receiveShadow = true;
      this.freezeStaticObject(collar);
      this.scene.add(collar);
    }

    // 1:1 Шламосховище / Відкал ("Технологічний річковий перекат") pale turquoise mineral lagoon inside dike
    const tailingsWater = new THREE.Mesh(
      new THREE.CircleGeometry(1, 32),
      new THREE.MeshStandardMaterial({ color: 0x4ea8b5, roughness: 0.16, metalness: 0.25 })
    );
    tailingsWater.rotation.x = -Math.PI / 2;
    tailingsWater.scale.set(235, 185, 1);
    tailingsWater.position.set(1160, -0.32, -1480);
    this.scene.add(tailingsWater);

    // Fishing docks at multiple water locations + Shyroka Dacha large pond + Острів Дикий (Сидорівка)
    const fishingSpots: { x: number; z: number; id: string; label: string }[] = [
      { x: 36, z: -14, id: 'veselyi_stav', label: '[E] Рибалка / Катер (Веселий Став) — Вудка, Сітка, Раколовка' },
      { x: 35, z: -960, id: 'zelenyi_hai', label: '[E] Рибалка (Ставок Зелений Гай)' },
      { x: -24, z: 360, id: 'svobodne_pond', label: '[E] Рибалка (Ставок біля Свободного)' },
      { x: -1096, z: 560, id: 'krasnivka_pond', label: '[E] Рибалка (Ставок біля Краснівки)' },
      { x: 1142, z: 312, id: 'o_dykyi', label: '[E] Острів Дикий (р. Інгулець, Сидорівка) — Катер, Сітки та Підводне полювання' },
      { x: -1740, z: -1040, id: 'tykhyi_stav', label: '[E] Рибалка (Тихий Став)' },
      { x: 1205, z: -3320, id: 'shyroka_pond', label: '[E] Рибалка (Великий ставок Широка Дача — Інгулець)' },
      { x: 2210, z: -380, id: 'inhulets_river', label: '[E] Рибалка на річці Інгулець (Андріївка)' },
      { x: -2112, z: -336, id: 'vysun_river', label: '[E] Рибалка на річці Висунь (Новоблакитне)' },
      { x: 360, z: -3088, id: 'zelenyi_stav_pond', label: '[E] Рибалка (Ставок Зелений Став)' },
    ];
    for (const fs of fishingSpots) {
      const dock = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.25, 6.5),
        new THREE.MeshStandardMaterial({ map: this.textures.woodFence, roughness: 0.9 })
      );
      dock.position.set(fs.x, 0.24, fs.z);
      this.scene.add(dock);
      this.interactables.push({
        pos: new THREE.Vector3(fs.x, 1, fs.z),
        radius: 6.0,
        type: 'fishing',
        id: fs.id,
        label: fs.label,
      });
    }

    // 2. High-Resolution Sculpted Riverbed Relief + Continuous Glossy Water Ribbons (р. Інгулець та р. Висунь)
    const buildGroundedRiver = (
      curvePts: [number, number][],
      riverSteps: number,
      bankProfileOffsets: number[],
      innerBedHalf: number,
      shoreHalf: number,
      waterHalfWidth: number,
      skipIslandMask: boolean
    ) => {
      const riverSamples: { x: number; z: number; tx: number; tz: number; t: number }[] = [];
      const cumLen: number[] = [0];
      for (let i = 1; i < curvePts.length; i++) {
        const [x0, z0] = curvePts[i - 1];
        const [x1, z1] = curvePts[i];
        cumLen.push(cumLen[i - 1] + Math.hypot(x1 - x0, z1 - z0));
      }
      const totalRiverLen = cumLen[cumLen.length - 1] || 1;
      let segCursor = 0;
      for (let i = 0; i <= riverSteps; i++) {
        const t = i / riverSteps;
        const targetS = t * totalRiverLen;
        while (segCursor < cumLen.length - 2 && cumLen[segCursor + 1] < targetS) {
          segCursor++;
        }
        const s0 = cumLen[segCursor];
        const s1 = cumLen[segCursor + 1];
        const localT = s1 > s0 ? (targetS - s0) / (s1 - s0) : 0;
        const [x0, z0] = curvePts[segCursor];
        const [x1, z1] = curvePts[segCursor + 1];
        const px = x0 + (x1 - x0) * localT;
        const pz = z0 + (z1 - z0) * localT;
        const prevPt = curvePts[Math.max(0, segCursor - 1)];
        const nextPt = curvePts[Math.min(curvePts.length - 1, segCursor + 2)];
        const dx = nextPt[0] - prevPt[0];
        const dz = nextPt[1] - prevPt[1];
        const dLen = Math.hypot(dx, dz) || 1;
        riverSamples.push({ x: px, z: pz, tx: dx / dLen, tz: dz / dLen, t });
      }

      const bankProfileCols = bankProfileOffsets.length;
      const bankVerts: number[] = [];
      const bankCols: number[] = [];
      const bankUvs: number[] = [];
      const bankIdx: number[] = [];

      for (let i = 0; i <= riverSteps; i++) {
        const smp = riverSamples[i];
        const ux = -smp.tz;
        const uz = smp.tx;

        for (let j = 0; j < bankProfileCols; j++) {
          const off = bankProfileOffsets[j];
          const absOff = Math.abs(off);
          const wx = smp.x + ux * off;
          const wz = smp.z + uz * off;
          const iNorm = skipIslandMask ? getDykyiIslandFactor(wx, wz) : 99;
          let vy: number;
          if (iNorm < 1.08) {
            vy = Math.min(-0.95, this.getRenderedTerrainHeight(wx, wz) - 0.35);
          } else if (absOff <= innerBedHalf) {
            vy = -2.45;
          } else if (absOff <= shoreHalf) {
            vy = -0.35;
          } else if (absOff <= shoreHalf + 10) {
            vy = Math.max(0.75, this.getRenderedTerrainHeight(wx, wz) - 0.02);
          } else {
            // Bury outermost apron -0.45m inside rendered terrain triangles so river NEVER floats above valleys!
            vy = this.getRenderedTerrainHeight(wx, wz) - 0.45;
          }
          bankVerts.push(wx, vy, wz);
          bankUvs.push(j / (bankProfileCols - 1), smp.t * 38);

          if (absOff <= innerBedHalf) {
            bankCols.push(0.24, 0.29, 0.26); // dark river silt bed
          } else if (absOff <= shoreHalf) {
            bankCols.push(0.46, 0.44, 0.34); // wet sandy underwater bank
          } else if (absOff <= shoreHalf + 10) {
            bankCols.push(0.58, 0.56, 0.42); // sandy-loam shoreline crest
          } else {
            bankCols.push(0.40, 0.48, 0.30); // grassy riverbank terrace
          }
        }
      }
      for (let i = 0; i < riverSteps; i++) {
        for (let j = 0; j < bankProfileCols - 1; j++) {
          const a = i * bankProfileCols + j;
          const b = (i + 1) * bankProfileCols + j;
          const c = (i + 1) * bankProfileCols + j + 1;
          const d = i * bankProfileCols + j + 1;
          bankIdx.push(a, b, d, b, c, d);
        }
      }
      const bankGeo = new THREE.BufferGeometry();
      bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bankVerts, 3));
      bankGeo.setAttribute('color', new THREE.Float32BufferAttribute(bankCols, 3));
      bankGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bankUvs, 2));
      bankGeo.setIndex(bankIdx);
      bankGeo.computeVertexNormals();
      const riverBankMesh = new THREE.Mesh(
        bankGeo,
        new THREE.MeshStandardMaterial({
          map: this.textures.groundBump,
          vertexColors: true,
          roughness: 0.94,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      riverBankMesh.receiveShadow = true;
      this.freezeStaticObject(riverBankMesh);
      this.scene.add(riverBankMesh);

      const waterVerts: number[] = [];
      const waterUvs: number[] = [];
      const waterIdx: number[] = [];
      const wOffsets = [-waterHalfWidth, 0, waterHalfWidth];
      for (let i = 0; i <= riverSteps; i++) {
        const smp = riverSamples[i];
        const ux = -smp.tz;
        const uz = smp.tx;
        for (let j = 0; j < 3; j++) {
          const off = wOffsets[j];
          waterVerts.push(smp.x + ux * off, -0.08, smp.z + uz * off);
          waterUvs.push(j * 0.5, smp.t * 44);
        }
      }
      for (let i = 0; i < riverSteps; i++) {
        for (let j = 0; j < 2; j++) {
          const a = i * 3 + j;
          const b = (i + 1) * 3 + j;
          const c = (i + 1) * 3 + j + 1;
          const d = i * 3 + j + 1;
          waterIdx.push(a, b, d, b, c, d);
        }
      }
      const riverWaterGeo = new THREE.BufferGeometry();
      riverWaterGeo.setAttribute('position', new THREE.Float32BufferAttribute(waterVerts, 3));
      riverWaterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(waterUvs, 2));
      riverWaterGeo.setIndex(waterIdx);
      riverWaterGeo.computeVertexNormals();
      const riverWaterMesh = new THREE.Mesh(riverWaterGeo, waterMat);
      riverWaterMesh.receiveShadow = true;
      this.freezeStaticObject(riverWaterMesh);
      this.scene.add(riverWaterMesh);
    };

    // 2a. Річка Інгулець (east/south)
    buildGroundedRiver(
      INHULETS_RIVER_CURVE_POINTS,
      260,
      [-48, -36, -26.5, -14, 0, 14, 26.5, 36, 48],
      14.5,
      27,
      25.5,
      true
    );

    // 2b. Річка Висунь (west)
    buildGroundedRiver(
      VYSUN_RIVER_CURVE_POINTS,
      240,
      [-44, -33, -24, -12, 0, 12, 24, 33, 44],
      12.5,
      24.5,
      23.2,
      false
    );

    // 2c. Острів Дикий (біля Сидорівки на р. Інгулець): wide river lagoon water + sandy beach collar + island bushes
    const dykyiLagoonWater = new THREE.Mesh(new THREE.CircleGeometry(DYKYI_ISLAND.lagoonR - 4, 42), waterMat);
    dykyiLagoonWater.rotation.x = -Math.PI / 2;
    dykyiLagoonWater.position.set(DYKYI_ISLAND.x, -0.08, DYKYI_ISLAND.z);
    dykyiLagoonWater.receiveShadow = true;
    this.freezeStaticObject(dykyiLagoonWater);
    this.scene.add(dykyiLagoonWater);

    const islandShoreMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.93 });
    const islandShore = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.06, 36), islandShoreMat);
    islandShore.rotation.x = -Math.PI / 2;
    islandShore.scale.set(DYKYI_ISLAND.rx, DYKYI_ISLAND.rz, 1);
    islandShore.position.set(DYKYI_ISLAND.x, 0.05, DYKYI_ISLAND.z);
    islandShore.receiveShadow = true;
    this.freezeStaticObject(islandShore);
    this.scene.add(islandShore);

    const islandReedMat = new THREE.MeshStandardMaterial({ color: 0x4b6e35, roughness: 0.9 });
    for (let ri = 0; ri < 18; ri++) {
      const ang = (ri / 18) * Math.PI * 2;
      const rx = DYKYI_ISLAND.x + Math.cos(ang) * DYKYI_ISLAND.rx * 0.88;
      const rz = DYKYI_ISLAND.z + Math.sin(ang) * DYKYI_ISLAND.rz * 0.88;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 5), islandReedMat);
      tuft.position.set(rx, Math.max(0.2, this.getRenderedTerrainHeight(rx, rz)) + 0.9, rz);
      this.scene.add(tuft);
    }

    // Андріївка bridge aligned cleanly across the Інгулець river channel at (2165, -425)
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(2165, 1.55, -425);
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.85 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(58, 0.55, 11.2), bridgeMat);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(58, 0.95, 0.35), bridgeMat);
    railL.position.set(0, 0.65, -5.3);
    const railR = railL.clone();
    railR.position.z = 5.3;
    const pierL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 10.6), bridgeMat);
    pierL.position.set(-16, -1.6, 0);
    const pierR = pierL.clone();
    pierR.position.x = 16;
    bridgeGroup.add(deck, railL, railR, pierL, pierR);
    this.scene.add(bridgeGroup);

    // Степовий Мототрек (Moto Race Track around (145, -680) with 8 oval dirt checkpoints + ramps)
    const trackCenterX = 145;
    const trackCenterZ = -680;
    const trackRx = 72;
    const trackRz = 48;
    const postMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.35 });
    const trackDirtMat = roadMats.dirt;
    this.motoCheckpoints = [];
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2;
      const a1 = ((i + 1) / 8) * Math.PI * 2;
      const x0 = trackCenterX + Math.cos(a0) * trackRx;
      const z0 = trackCenterZ + Math.sin(a0) * trackRz;
      const x1 = trackCenterX + Math.cos(a1) * trackRx;
      const z1 = trackCenterZ + Math.sin(a1) * trackRz;
      addRoadSegment(x0, z0, x1, z1, 7.8, 'dirt');

      const arch = new THREE.Group();
      const gy = getTerrainHeight(x0, z0);
      arch.position.set(x0, gy, z0);
      arch.rotation.y = a0;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.2, 8), postMat);
      pL.position.set(-4.2, 2.1, 0);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.2, 8), postMat);
      pR.position.set(4.2, 2.1, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.65, 0.25), i === 0 ? bannerMat : postMat);
      bar.position.set(0, 4.1, 0);
      arch.add(pL, pR, bar);
      this.scene.add(arch);
      this.motoCheckpoints.push({ x: x0, z: z0, arch });
    }
    // Dirt jump ramp on south straight
    const rampY = getTerrainHeight(trackCenterX, trackCenterZ + trackRz);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.6, 5.5), trackDirtMat);
    ramp.position.set(trackCenterX, rampY + 0.25, trackCenterZ + trackRz);
    ramp.rotation.x = 0.14;
    this.scene.add(ramp);
    const startArchPos = this.motoCheckpoints[0];
    this.interactables.push({
      pos: new THREE.Vector3(startArchPos.x, getTerrainHeight(startArchPos.x, startArchPos.z) + 1, startArchPos.z),
      radius: 8,
      type: 'moto_race',
      id: 'start_moto_race',
      label: '[E] Старт мотогонки «Степове кільце» (8 чекпоїнтів)',
    });
  }

  private buildHomesteadAndWorldProps() {
    // 1. Player's authentic Веселий Став Yard with walkable house interior
    const homeY = getTerrainHeight(0, 0);
    const homestead = buildPlayerHomestead(this.textures);
    homestead.group.position.set(0, homeY, 0);
    this.scene.add(homestead.group);
    homestead.group.updateMatrixWorld(true);

    this.doorPivot = homestead.doorPivot;
    this.windowPivot = homestead.windowPivot;
    this.wicketPivot = homestead.wicketPivot;
    this.gateLeftPivot = homestead.gateLeftPivot;
    this.gateRightPivot = homestead.gateRightPivot;
    this.stoveGlow = homestead.stoveGlow;
    this.stumpKolun = homestead.stumpKolun;
    this.choppingLog = homestead.choppingLog;
    this.splitHalfL = homestead.splitHalfL;
    this.splitHalfR = homestead.splitHalfR;
    homestead.stumpMesh.getWorldPosition(this.stumpWorldPos);

    for (const item of homestead.interactables) {
      const wp = new THREE.Vector3();
      item.mesh.getWorldPosition(wp);
      this.interactables.push({
        pos: wp,
        radius: item.type === 'sleep_bed' || item.type === 'sleep_sofa' || item.type === 'use_stove' ? 2.4 : 2.9,
        type: item.type,
        id: item.id,
        label: item.label,
      });
    }

    // Chicken coop interactable
    this.interactables.push({
      pos: new THREE.Vector3(10, homeY + 1, -3),
      radius: 3.8,
      type: 'animals_yard',
      id: 'coop_yard',
      label: '[E] Погодувати курей / Зібрати яйця',
    });

    // Fuel tank at yard garage
    const barrelY = getTerrainHeight(-19.5, 9.5);
    const fuelBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.35, 12),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.5 })
    );
    fuelBarrel.position.set(-19.5, barrelY + 0.68, 9.5);
    fuelBarrel.castShadow = true;
    this.freezeStaticObject(fuelBarrel);
    this.scene.add(fuelBarrel);
    this.interactables.push({
      pos: new THREE.Vector3(-19.5, barrelY + 1, 9.5),
      radius: 3.5,
      type: 'refuel_station',
      id: 'home_fuel',
      label: '[E] Заправка з бочки (ДП / Бензин)',
    });

    // 2. Farm outside Веселий Став (4 buildings + animal pen + garage/hangar)
    const farmY = getTerrainHeight(-45, -175);
    const farmGroup = buildKolosEnterprise(this.textures);
    farmGroup.scale.set(0.65, 0.65, 0.65);
    farmGroup.position.set(-45, farmY, -175);
    this.freezeStaticObject(farmGroup);
    this.scene.add(farmGroup);
    this.distanceZones.push({ obj: farmGroup, x: -45, z: -175, radius: 140 });
    this.interactables.push({
      pos: new THREE.Vector3(-45, farmY + 1, -162),
      radius: 5,
      type: 'farm_office',
      id: 'farm_hq',
      label: '[E] Управління фермою та корпусами',
    });

    // 3. Abandoned Shop in Веселий Став
    const shopY = getTerrainHeight(36, 30);
    this.shopGroup = buildAbandonedShop(this.textures, 'ruined');
    this.shopGroup.position.set(36, shopY, 30);
    this.scene.add(this.shopGroup);
    this.interactables.push({
      pos: new THREE.Vector3(36, shopY + 1, 34),
      radius: 5.5,
      type: 'abandoned_shop',
      id: 'bld_abandoned_shop',
      label: '[E] Занедбаний сільський магазин «Ставок»',
    });

    // 4. Веселий Став (20 хат на 2 сторонах на бугрі) + інші села + Район Інгулець + Котельня + Зупинка + Кладовище + ТОВ «Колос» + Кар'єр
    const veselyiCluster = buildVeselyiStavCluster(this.textures);
    this.freezeStaticObject(veselyiCluster);
    this.scene.add(veselyiCluster);
    this.distanceZones.push({ obj: veselyiCluster, x: 0, z: 180, radius: 260 });

    const houseCounts: Record<string, number> = {
      karpivka: 30,       // 554.30 га
      tykhyi_stav: 24,    // 247.29 га
      shyroka_dacha: 22,  // 238.90 га
      andriivka: 20,      // 210.90 га
      oleksandriia: 16,   // 153.10 га
      radyvycheve: 14,    // 106.80 га
      zelenyi_hai: 12,    // 65.90 га
      vyshneve: 12,       // 65.40 га
      tsvitkove: 10,      // 54.80 га
      mohylivka: 8,       // 33.30 га
      demianivka: 6,      // 16.40 га
      mykolaivka: 11,
      sydorivka: 12,
      svobodne: 10,
      novoblakytne: 10,
      pryvillia: 10,
      krasnivka: 10,
      zoria: 9,
      malynivka: 9,
      yablunivka: 10,
      chervone: 12,
      novomalynivka: 9,
      zelenyi_stav: 11,
      pryhira: 15,
    };

    for (const v of VILLAGES) {
      if (v.id === 'veselyi_stav') continue;
      if (v.id === 'inhulets_city') {
        const city = buildInhuletsCityDistrict(this.textures);
        city.position.set(v.x, getTerrainHeight(v.x, v.z), v.z);
        this.freezeStaticObject(city);
        this.scene.add(city);
        this.distanceZones.push({ obj: city, x: v.x, z: v.z, radius: 340 });
      } else if (v.id === 'kotelnia' || v.id === 'kotelnia_ingzk') {
        const kot = buildKotelniaPlant(this.textures);
        kot.position.set(v.x, getTerrainHeight(v.x, v.z), v.z);
        this.freezeStaticObject(kot);
        this.scene.add(kot);
        this.distanceZones.push({ obj: kot, x: v.x, z: v.z, radius: 240 });
      } else if (v.id === 'zupynka') {
        const stop = buildBusStopZupynka(this.textures);
        stop.position.set(v.x, getTerrainHeight(v.x, v.z), v.z);
        this.freezeStaticObject(stop);
        this.scene.add(stop);
        this.distanceZones.push({ obj: stop, x: v.x, z: v.z, radius: 120 });
      } else if (v.id === 'cemetery' || v.id === 'kladovyshche') {
        const cem = buildCemeteryCluster();
        cem.position.set(v.x, getTerrainHeight(v.x, v.z), v.z);
        this.freezeStaticObject(cem);
        this.scene.add(cem);
        this.distanceZones.push({ obj: cem, x: v.x, z: v.z, radius: 140 });
      } else if (v.id === 'perekop_dam') {
        const dam = buildPerekopDam(this.textures);
        dam.position.set(v.x, getTerrainHeight(v.x, v.z), v.z);
        this.freezeStaticObject(dam);
        this.scene.add(dam);
        this.distanceZones.push({ obj: dam, x: v.x, z: v.z, radius: 360 });
      } else if (v.id === 'bazaar' || v.id === 'bazar_inhulets') {
        const by = getTerrainHeight(v.x, v.z);
        this.interactables.push({
          pos: new THREE.Vector3(v.x, by + 1, v.z),
          radius: 9,
          type: 'bazaar',
          id: 'inhulets_bazaar',
          label: '[E] Районний Базар Інгулець (Продаж / Покупка / Здача)',
        });
      } else if (v.isQuarry) {
        const q = buildQuarry(this.textures);
        q.position.set(v.x, 0, v.z);
        this.freezeStaticObject(q);
        this.scene.add(q);
        this.distanceZones.push({ obj: q, x: v.x, z: v.z, radius: 750 });
      } else if (v.id === 'oasis_karpivka') {
        const oy = getTerrainHeight(v.x, v.z);
        const oasis = buildOasisShop();
        oasis.position.set(v.x, oy, v.z);
        this.freezeStaticObject(oasis);
        this.scene.add(oasis);
        this.boxColliders.push({ x: v.x, z: v.z, hw: 5.8, hd: 4.2 });
        this.interactables.push({
          pos: new THREE.Vector3(v.x, oy + 1, v.z + 6.5),
          radius: 7.5,
          type: 'poi_oasis',
          id: v.id,
          label: '[E] Продуктовий магазин «Оазис» (Карпівка)',
        });
      } else if (v.id === 'clover_kava_karpivka') {
        const cy = getTerrainHeight(v.x, v.z);
        const cafe = buildCloverKava();
        cafe.position.set(v.x, cy, v.z);
        this.freezeStaticObject(cafe);
        this.scene.add(cafe);
        this.boxColliders.push({ x: v.x, z: v.z, hw: 3.8, hd: 2.9 });
        this.interactables.push({
          pos: new THREE.Vector3(v.x, cy + 1, v.z + 6.0),
          radius: 7.0,
          type: 'poi_clover_kava',
          id: v.id,
          label: '[E] Кавʼярня «Clover kava» (Кава, випічка, відпочинок)',
        });
      } else if (v.id === 'school_karpivka') {
        const sy = getTerrainHeight(v.x, v.z);
        const sch = buildVillageSchool(false);
        sch.position.set(v.x, sy, v.z);
        this.freezeStaticObject(sch);
        this.scene.add(sch);
        this.boxColliders.push({ x: v.x, z: v.z, hw: 12.2, hd: 5.5 });
      } else if (v.id === 'ukrposhta_53742' || v.id === 'ukrposhta_53760') {
        const uy = getTerrainHeight(v.x, v.z);
        const code = v.id === 'ukrposhta_53742' ? '53742' : '53760';
        const up = buildUkrposhta(code);
        up.position.set(v.x, uy, v.z);
        this.freezeStaticObject(up);
        this.scene.add(up);
        this.boxColliders.push({ x: v.x, z: v.z, hw: 4.9, hd: 3.6 });
        this.interactables.push({
          pos: new THREE.Vector3(v.x, uy + 1, v.z + 5.8),
          radius: 7.5,
          type: 'poi_ukrposhta',
          id: v.id,
          label: `[E] Укрпошта ${code} (Посилки та курʼєрські рейси)`,
        });
      } else if (v.id === 'nova_poshta_tykhyi') {
        const ny = getTerrainHeight(v.x, v.z);
        const np = buildNovaPoshta();
        np.position.set(v.x, ny, v.z);
        this.freezeStaticObject(np);
        this.scene.add(np);
        this.boxColliders.push({ x: v.x, z: v.z, hw: 4.4, hd: 3.2 });
        this.interactables.push({
          pos: new THREE.Vector3(v.x, ny + 1, v.z + 5.5),
          radius: 7.5,
          type: 'poi_nova_poshta',
          id: v.id,
          label: '[E] Нова Пошта №1 (до 30 кг) — Посилки та доставка',
        });
      } else if (v.id === 'yesenina_stop_tykhyi') {
        const stY = getTerrainHeight(v.x, v.z);
        const stop = buildBusStopZupynka(this.textures);
        stop.position.set(v.x, stY, v.z);
        this.freezeStaticObject(stop);
        this.scene.add(stop);
      } else if (v.id === 'agrobase_karpivka') {
        const ay = getTerrainHeight(v.x, v.z);
        const ab = buildAgroBase1();
        ab.position.set(v.x, ay, v.z);
        this.freezeStaticObject(ab);
        this.scene.add(ab);
        this.distanceZones.push({ obj: ab, x: v.x, z: v.z, radius: 340 });
        this.boxColliders.push(
          { x: v.x - 26, z: v.z - 26, hw: 5.2, hd: 16.2 },
          { x: v.x - 12, z: v.z - 26, hw: 4.7, hd: 14.2 },
          { x: v.x + 14, z: v.z - 4, hw: 6.2, hd: 11.2 },
          { x: v.x - 8, z: v.z + 28, hw: 5.0, hd: 16.2 },
          { x: v.x + 10, z: v.z + 28, hw: 5.0, hd: 15.2 },
          { x: v.x + 24, z: v.z - 38, hw: 6.2, hd: 4.7 }
        );
        this.interactables.push({
          pos: new THREE.Vector3(v.x + 22, ay + 1, v.z - 18),
          radius: 12,
          type: 'poi_agrobase',
          id: v.id,
          label: '[E] Агробаза №1 (Склади, гуртовий продаж, закупівля)',
        });
      } else if (v.id === 'agro_hangars_tykhyi') {
        const hy = getTerrainHeight(v.x, v.z);
        const hg = buildTykhyiHangars();
        hg.position.set(v.x, hy, v.z);
        this.freezeStaticObject(hg);
        this.scene.add(hg);
        this.distanceZones.push({ obj: hg, x: v.x, z: v.z, radius: 260 });
        this.boxColliders.push(
          { x: v.x - 8.5, z: v.z, hw: 7.7, hd: 21.2 },
          { x: v.x + 8.5, z: v.z - 4, hw: 5.5, hd: 17.2 }
        );
        this.interactables.push({
          pos: new THREE.Vector3(v.x + 2, hy + 1, v.z + 24),
          radius: 10,
          type: 'poi_agrobase',
          id: v.id,
          label: '[E] Зерносклади Тихий Став (Зберігання / Торгівля)',
        });
      } else if (v.id === 'church_53760') {
        const chy = getTerrainHeight(v.x, v.z);
        const ch = buildOrthodoxChurch();
        ch.position.set(v.x, chy, v.z);
        this.freezeStaticObject(ch);
        this.scene.add(ch);
        this.boxColliders.push({ x: v.x, z: v.z, hw: 9.2, hd: 10.5 });
        this.interactables.push({
          pos: new THREE.Vector3(v.x, chy + 1, v.z + 15.5),
          radius: 8,
          type: 'poi_church',
          id: v.id,
          label: '[E] Православний Храм 53760 (Спокій та пожертва)',
        });
      } else if (v.id === 'school_53760') {
        const s2y = getTerrainHeight(v.x, v.z);
        const s2 = buildVillageSchool(true);
        s2.position.set(v.x, s2y, v.z);
        this.freezeStaticObject(s2);
        this.scene.add(s2);
        this.boxColliders.push(
          { x: v.x, z: v.z, hw: 12.2, hd: 5.4 },
          { x: v.x - 7.2, z: v.z + 13.5, hw: 5.2, hd: 9.2 }
        );
      } else if (v.id === 'farm_balka_53760') {
        const fy = getTerrainHeight(v.x, v.z);
        const fb = buildBalkaFarm();
        fb.position.set(v.x, fy, v.z);
        this.freezeStaticObject(fb);
        this.scene.add(fb);
        this.distanceZones.push({ obj: fb, x: v.x, z: v.z, radius: 280 });
        this.boxColliders.push(
          { x: v.x - 14, z: v.z + 8, hw: 8.5, hd: 31 },
          { x: v.x + 14, z: v.z - 18, hw: 5.8, hd: 11.2 },
          { x: v.x + 16, z: v.z + 6, hw: 5.2, hd: 8.2 }
        );
        this.interactables.push({
          pos: new THREE.Vector3(v.x + 18, fy + 1, v.z - 32),
          radius: 12,
          type: 'poi_agrobase',
          id: v.id,
          label: '[E] Степова ферма №2 (Корми, молоко, худоба, склади)',
        });
      } else if (v.isEnterprise) {
        const ky = getTerrainHeight(v.x, v.z);
        const kolos = buildKolosEnterprise(this.textures, true);
        kolos.position.set(v.x, ky, v.z);
        this.freezeStaticObject(kolos);
        this.scene.add(kolos);
        this.distanceZones.push({ obj: kolos, x: v.x, z: v.z, radius: 280 });
        // Exact building-only colliders for Kolos Enterprise & Machinery Shop (lot remains fully open)
        this.boxColliders.push(
          { x: v.x - 22, z: v.z - 18, hw: 14.2, hd: 8.2 }, // Hangar 1
          { x: v.x - 22, z: v.z + 10, hw: 14.2, hd: 8.2 }, // Hangar 2
          { x: v.x + 18, z: v.z + 22, hw: 7.2, hd: 5.2 },  // Office
          { x: v.x + 42, z: v.z + 10, hw: 12.2, hd: 8.2 }  // Machinery Shop Salon
        );
        for (let si = 0; si < 3; si++) {
          this.circleColliders.push({ x: v.x + 16, z: v.z - 18 + si * 13, r: 4.6 });
        }
        this.interactables.push({
          pos: new THREE.Vector3(v.x, ky + 1, v.z + 25),
          radius: 7,
          type: 'sell_grain',
          id: 'kolos_elevator',
          label: '[E] Елеватор ТОВ «Колос» (Продати зерно / Заправка)',
        });
      } else if (!v.isLandmark) {
        const spreadScale = v.areaHa ? Math.max(0.62, Math.min(1.65, Math.sqrt(v.areaHa / 100))) : 1.0;
        const cluster = buildVillageCluster(this.textures, houseCounts[v.id] || 12, v.x, v.z, spreadScale);
        cluster.position.set(v.x, 0, v.z);
        this.freezeStaticObject(cluster);
        this.scene.add(cluster);
        this.distanceZones.push({ obj: cluster, x: v.x, z: v.z, radius: Math.round(270 * Math.max(1, spreadScale)) });
        if (v.hasShop) {
          const vy = getTerrainHeight(v.x, v.z);
          this.interactables.push({
            pos: new THREE.Vector3(v.x, vy + 1, v.z + 8),
            radius: 6,
            type: 'village_shop',
            id: `shop_${v.id}`,
            label: `[E] Сільмаг (${v.name}) — Товари та запчастини`,
          });
        }
      }
    }

    // Solid colliders for player homestead walls, fences, shed, garage, well & firewood
    this.boxColliders.push(
      { x: -6.5, z: -2.5, hw: 3.15, hd: 5.05, tag: 'player_house' },
      { x: 5.8, z: -3.5, hw: 2.55, hd: 3.9 },
      { x: -1.1, z: -9.2, hw: 1.55, hd: 2.2 },
      { x: -17.8, z: 5.5, hw: 0.35, hd: 4.5 },
      { x: -11.2, z: 5.5, hw: 0.35, hd: 4.5 },
      { x: -14.5, z: 1.0, hw: 3.4, hd: 0.35 },
      { x: -9.2, z: 14.2, hw: 6.5, hd: 0.32 },
      { x: 9.4, z: 14.2, hw: 6.5, hd: 0.32 },
      { x: 5.2, z: 4.7, hw: 0.32, hd: 5.7 },
      { x: -0.52, z: 14.2, hw: 2.1, hd: 0.25, tag: 'yard_gate' },
      { x: 2.2, z: 14.2, hw: 0.56, hd: 0.25, tag: 'yard_wicket' },
      { x: 36, z: 30, hw: 5.2, hd: 4.2 },
      // Exact building-only colliders for secondary farm at (-45, -175), scale 0.65
      { x: -45 - 22 * 0.65, z: -175 - 18 * 0.65, hw: 14.2 * 0.65, hd: 8.2 * 0.65 },
      { x: -45 - 22 * 0.65, z: -175 + 10 * 0.65, hw: 14.2 * 0.65, hd: 8.2 * 0.65 },
      { x: -45 + 18 * 0.65, z: -175 + 22 * 0.65, hw: 7.2 * 0.65, hd: 5.2 * 0.65 }
    );
    for (let si = 0; si < 3; si++) {
      this.circleColliders.push({ x: -45 + 16 * 0.65, z: -175 + (-18 + si * 13) * 0.65, r: 4.6 * 0.65 });
    }
    this.circleColliders.push({ x: 12.5, z: -8.0, r: 0.95 }); // well

    // Household cookbook / laundry / cleaning interactable inside house
    this.interactables.push({
      pos: new THREE.Vector3(-6.2, homeY + 1, -1.8),
      radius: 3.5,
      type: 'household',
      id: 'home_household',
      label: '[E] Кулінарна книга, Прання, Прибирання та Інтерʼєр',
    });

    // Veselyi Stav village houses colliders
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const wz = 48 + i * 28;
      const westHouseX = -88 + t * 16 - 13.5;
      const eastHouseX = 88 - t * 16 + 13.5;
      this.boxColliders.push({ x: westHouseX, z: wz, hw: 4.5, hd: 4.0 });
      this.boxColliders.push({ x: eastHouseX, z: wz + 6, hw: 4.5, hd: 4.0 });
    }

    // Авторинок "Перекуп", Тюнінг-бокс, ТОВ Колос салон, СТО, Автомийка та районні магазини
    const districtBx = 1180;
    const districtBz = -2960;
    const commercialColliders: [number, number, number, number][] = [
      [-145, -26, 13, 6.5],
      [-42, -26, 12, 7.5],
      [48, -26, 13, 8],
      [132, -26, 12, 7.5],
      [-215, 42, 23, 13],
      [-38, 28, 8, 6],
      [48, 28, 9, 6],
      [112, 28, 8, 6],
      [172, 28, 9, 6],
      [-120, 28, 11, 7],
      [-270, -26, 13, 7.5],
      [-270, 40, 12, 6.5],
    ];
    for (const [lx, lz, hw, hd] of commercialColliders) {
      this.boxColliders.push({ x: districtBx + lx, z: districtBz + lz, hw, hd });
    }
    const blockColliders: [number, number, number, number][] = [
      [-140, -135, 17, 6.5], [-50, -135, 16, 7], [45, -135, 16, 7], [140, -135, 17, 6.5],
      [-140, -68, 11, 10], [-45, -66, 11, 11], [52, -66, 11, 10], [142, -68, 17, 7],
      [245, -65, 7, 16], [-245, -65, 7, 17], [-145, 108, 17, 7], [48, 105, 19, 6.5],
      [145, 105, 11, 11], [242, 105, 7, 16],
    ];
    for (const [lx, lz, hw, hd] of blockColliders) {
      this.boxColliders.push({ x: districtBx + lx, z: districtBz + lz, hw, hd });
    }

    this.interactables.push(
      {
        pos: new THREE.Vector3(1135, getTerrainHeight(1135, -2905) + 1, -2905),
        radius: 8,
        type: 'tuning_resale',
        id: 'inhulets_auto',
        label: '[E] Авторинок «Перекуп» та Тюнінг-бокс',
      },
      {
        pos: new THREE.Vector3(-14, homeY + 1, 11.5),
        radius: 4.5,
        type: 'tuning_resale',
        id: 'home_tuning',
        label: '[E] Тюнінг, фарба, тонування та коляска мотоцикла',
      },
      {
        pos: new THREE.Vector3(965, getTerrainHeight(965, -2918) + 1, -2918),
        radius: 16,
        type: 'village_shop',
        id: 'shop_epicentr_inhulets',
        label: '[E] Гіпермаркет «Епіцентр» (Інструменти, Меблі, Сад)',
      },
      {
        pos: new THREE.Vector3(1060, getTerrainHeight(1060, -2932) + 1, -2932),
        radius: 11,
        type: 'furniture_shop',
        id: 'shop_modern_inhulets',
        label: '[E] Меблевий салон «Модерн» (Кастомізація хати)',
      },
      {
        pos: new THREE.Vector3(910, getTerrainHeight(910, -2986) + 1, -2986),
        radius: 12,
        type: 'sto_service',
        id: 'sto_inhulets',
        label: '[E] СТО «Інгулець» (Масло, фільтри, шини, АКБ, ТО)',
      },
      {
        pos: new THREE.Vector3(910, getTerrainHeight(910, -2920) + 1, -2920),
        radius: 12,
        type: 'carwash_self',
        id: 'carwash_inhulets',
        label: '[E] Автомийка самообслуговування 24/7 (Karcher)',
      },
      {
        pos: new THREE.Vector3(1138, getTerrainHeight(1138, -2986) + 1, -2986),
        radius: 11,
        type: 'village_shop',
        id: 'shop_atb_inhulets',
        label: '[E] АТБ-Маркет (Продукти, напої, побут)',
      },
      {
        pos: new THREE.Vector3(1228, getTerrainHeight(1228, -2986) + 1, -2986),
        radius: 11,
        type: 'village_shop',
        id: 'shop_varus_inhulets',
        label: '[E] Супермаркет VARUS (Продукти та кулінарія)',
      },
      {
        pos: new THREE.Vector3(1312, getTerrainHeight(1312, -2986) + 1, -2986),
        radius: 11,
        type: 'village_shop',
        id: 'shop_marketopt_inhulets',
        label: '[E] МаркетОпт (Оптові продукти та бакалія)',
      },
      {
        pos: new THREE.Vector3(1228, getTerrainHeight(1228, -2932) + 1, -2932),
        radius: 10,
        type: 'village_shop',
        id: 'shop_aurora_inhulets',
        label: '[E] Мультимаркет «Аврора» (Госптовари та дрібниці)',
      },
      {
        pos: new THREE.Vector3(1142, getTerrainHeight(1142, -2932) + 1, -2932),
        radius: 10,
        type: 'village_shop',
        id: 'shop_fishing_inhulets',
        label: '[E] Магазин «Рибалка» (Вудки, сітки, гарпуни, катер)',
      },
      {
        pos: new THREE.Vector3(1292, getTerrainHeight(1292, -2932) + 1, -2932),
        radius: 10,
        type: 'village_shop',
        id: 'shop_hunting_inhulets',
        label: '[E] Магазин «Степ-Охота» (Зброя, приціли, набої)',
      },
      {
        pos: new THREE.Vector3(1352, getTerrainHeight(1352, -2932) + 1, -2932),
        radius: 10,
        type: 'village_shop',
        id: 'shop_tools_inhulets',
        label: '[E] Магазин «БудІнструмент» (STIHL, Makita, Dnipro-M)',
      },
      {
        pos: new THREE.Vector3(1722, getTerrainHeight(1722, -456) + 1, -456),
        radius: 16,
        type: 'machinery_shop',
        id: 'kolos_machinery',
        label: '[E] Магазин техніки ТОВ «Колос» (Трактори, комбайни, авто)',
      }
    );

    // 5. Realistic Multi-Tier Trees (1050+), Wildflowers, 1080+ Wild Game, Decorative Birds, Fox Dens, Villagers, Seasonal AI Farmers & Road Traffic
    this.buildWindbreaksAndForest();
    this.spawnWildAnimals();
    this.spawnInstancedWildAnimals();
    this.spawnDecorativeBirds();
    this.spawnVillageResidents();
    this.spawnSeasonalAiFarmers();
    this.spawnRoadTraffic();
  }

  private spawnWildAnimals() {
    const spots: { x: number; z: number; species: WildAnimalSpecies; name: string }[] = [
      { x: -152, z: -220, species: 'boar', name: 'Дикий кабан' },
      { x: -158, z: -310, species: 'wolf', name: 'Вовк степовий' },
      { x: -155, z: 95, species: 'deer', name: 'Козуля' },
      { x: -130, z: 140, species: 'hare', name: 'Заєць-русак' },
      { x: -175, z: 45, species: 'fox', name: 'Лисиця' },
      { x: 52, z: -28, species: 'duck', name: 'Дика качка (крижень)' },
      { x: 64, z: -42, species: 'goose', name: 'Дика гуска сіра' },
      { x: 74, z: -18, species: 'duck', name: 'Дика качка (крижень)' },
      { x: 45, z: -930, species: 'duck', name: 'Дика качка (крижень)' },
      { x: 42, z: -990, species: 'goose', name: 'Дика гуска сіра' },
      { x: 2195, z: -365, species: 'duck', name: 'Дика качка інгулецька' },
      { x: -165, z: -480, species: 'deer', name: 'Козуля' },
      { x: 165, z: -520, species: 'hare', name: 'Заєць-русак' },
      { x: -395, z: -850, species: 'boar', name: 'Дикий кабан' },
      { x: -1520, z: -1350, species: 'deer', name: 'Олень' },
      { x: -1525, z: -1480, species: 'wolf', name: 'Вовк степовий' },
      { x: 1580, z: -180, species: 'fox', name: 'Лисиця' },
      { x: 1740, z: 60, species: 'deer', name: 'Козуля' },
      { x: 1320, z: 220, species: 'boar', name: 'Дикий кабан' },
      { x: -740, z: -1780, species: 'hare', name: 'Заєць-русак' },
      { x: -420, z: -2420, species: 'deer', name: 'Козуля' },
      { x: 182, z: -1650, species: 'boar', name: 'Дикий кабан' },
      { x: 522, z: -1150, species: 'wolf', name: 'Вовк степовий' },
      { x: 96, z: 135, species: 'pheasant', name: 'Фазан' },
    ];
    for (const s of spots) {
      const g = buildWildAnimalModel(s.species);
      const y = Math.max(getTerrainHeight(s.x, s.z), -0.15);
      g.position.set(s.x, y, s.z);
      this.scene.add(g);
      const isBird = s.species === 'duck' || s.species === 'goose';
      this.wildAnimals.push({
        group: g,
        species: s.species,
        name: s.name,
        x: s.x,
        z: s.z,
        yaw: Math.random() * Math.PI * 2,
        speed: s.species === 'hare' ? 2.8 : s.species === 'wolf' ? 3.2 : s.species === 'deer' ? 2.1 : isBird ? 1.8 : 1.9,
        timer: Math.random() * 5,
        alive: true,
        respawnTimer: 0,
        flightState: isBird && Math.random() < 0.4 ? 'flying' : 'ground',
        alt: isBird && Math.random() < 0.4 ? 10 + Math.random() * 8 : 0,
        targetAlt: 12 + Math.random() * 10,
        flightTimer: 4 + Math.random() * 9,
        wingPhase: Math.random() * Math.PI * 2,
        homeX: s.x,
        homeZ: s.z,
      });
    }
  }

  private spawnInstancedWildAnimals() {
    // 1,080+ realistic anatomically merged wild animals across 6 requested species:
    // - Boars (190) & Wolves (140): live inside WINDBREAK_BELTS (посадки)
    // - Foxes (160): anchored to 24 visible 3D fox dens (нори), periodically visiting villages
    // - Ducks (220): near ponds/river with animated flapping wings, taking off frequently & landing
    // - Hares (220): open steppe & field edges
    // - Pheasants (150): windbreaks & grass edges with short flush flights
    const speciesDefs: {
      species: InstAnimalSpecies;
      name: string;
      count: number;
      baseColors: number[];
      headColor: number;
      accentColor?: number;
      wingColor?: number;
      hitR: number;
      bodyY: number;
      headOffset: number;
      speed: number;
      isWater: boolean;
      canFly?: boolean;
    }[] = [
      {
        species: 'boar',
        name: 'Дикий кабан',
        count: 190,
        baseColors: [0x3b2c22, 0x473528, 0x2f231b, 0x523e2e],
        headColor: 0x2e2119,
        accentColor: 0xebe3d3,
        hitR: 0.95,
        bodyY: 0.56,
        headOffset: 0.72,
        speed: 2.6,
        isWater: false,
      },
      {
        species: 'duck',
        name: 'Дика качка (крижень)',
        count: 220,
        baseColors: [0x6b5842, 0x5b4b38, 0x7a654b, 0x545d4d],
        headColor: 0x166534,
        accentColor: 0xeab308,
        wingColor: 0x4a3f33,
        hitR: 0.62,
        bodyY: 0.28,
        headOffset: 0.28,
        speed: 1.9,
        isWater: true,
        canFly: true,
      },
      {
        species: 'fox',
        name: 'Лисиця',
        count: 160,
        baseColors: [0xc2541a, 0xd06224, 0xad4414, 0xb85224],
        headColor: 0xc2541a,
        accentColor: 0xf8fafc,
        hitR: 0.75,
        bodyY: 0.44,
        headOffset: 0.52,
        speed: 3.3,
        isWater: false,
      },
      {
        species: 'wolf',
        name: 'Вовк степовий',
        count: 140,
        baseColors: [0x6b7280, 0x575d68, 0x7a7872, 0x4b5563],
        headColor: 0x4b5563,
        accentColor: 0x374151,
        hitR: 0.92,
        bodyY: 0.64,
        headOffset: 0.68,
        speed: 3.7,
        isWater: false,
      },
      {
        species: 'hare',
        name: 'Заєць-русак',
        count: 220,
        baseColors: [0x9a8468, 0x877259, 0xa89276, 0x7d6b55],
        headColor: 0x8d785e,
        accentColor: 0xf5f5f4,
        hitR: 0.52,
        bodyY: 0.24,
        headOffset: 0.26,
        speed: 4.3,
        isWater: false,
      },
      {
        species: 'pheasant',
        name: 'Фазан',
        count: 150,
        baseColors: [0xb45309, 0x9a3412, 0xc2410c, 0xa16207],
        headColor: 0x0f766e,
        accentColor: 0xd97706,
        wingColor: 0x7c2d12,
        hitR: 0.58,
        bodyY: 0.30,
        headOffset: 0.22,
        speed: 2.8,
        isWater: false,
        canFly: true,
      },
    ];

    const col = new THREE.Color();
    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Build 24 real 3D Fox Dens (нори) — 4 right near Veselyi Stav outskirts + 20 around steppe & villages
    this.foxDens = [];
    const fixedDens: [number, number][] = [
      [-125, 22], [148, 36], [-138, 178], [158, -125],
      [-215, -310], [210, -340], [-360, -540], [380, -490],
    ];
    for (const [dx, dz] of fixedDens) {
      this.foxDens.push({ x: dx, z: dz });
    }
    const villageList = VILLAGES.filter((v) => !v.isLandmark && !v.isEnterprise);
    for (let i = 0; i < 16; i++) {
      const vil = villageList[i % villageList.length];
      const ang = rand() * Math.PI * 2;
      const dist = 115 + rand() * 145;
      const dx = vil.x + Math.cos(ang) * dist;
      const dz = vil.z + Math.sin(ang) * dist;
      if (getInhuletsQuarryNorm(dx, dz) < 1.2 || getInhuletsDumpNorm(dx, dz) < 1.15) continue;
      this.foxDens.push({ x: dx, z: dz });
    }
    for (const d of this.foxDens) {
      const denMesh = buildFoxDenModel();
      denMesh.position.set(d.x, getTerrainHeight(d.x, d.z), d.z);
      denMesh.rotation.y = rand() * Math.PI * 2;
      this.freezeStaticObject(denMesh);
      this.scene.add(denMesh);
      this.distanceZones.push({ obj: denMesh, x: d.x, z: d.z, radius: 190 });
    }

    const pickWindbreakPoint = (): { x: number; z: number } => {
      const belt = WINDBREAK_BELTS[Math.floor(rand() * WINDBREAK_BELTS.length)];
      const t = 0.05 + rand() * 0.9;
      const dx = belt.x2 - belt.x1;
      const dz = belt.z2 - belt.z1;
      const len = Math.max(1, Math.hypot(dx, dz));
      const nx = -dz / len;
      const nz = dx / len;
      const offset = (rand() - 0.5) * 26;
      return {
        x: belt.x1 + dx * t + nx * offset,
        z: belt.z1 + dz * t + nz * offset,
      };
    };

    const duckAnchors = [
      { x: 55, z: -30, r: 95 },
      { x: 45, z: -960, r: 120 },
      { x: 1060, z: -3320, r: 165 },
      { x: DYKYI_ISLAND.x, z: DYKYI_ISLAND.z, r: 135 },
      { x: 2195, z: -365, r: 140 },
      ...INHULETS_RIVER_POINTS.filter((_, i) => i % 2 === 0).map((p) => ({ x: p[0], z: p[1], r: 85 })),
      ...VYSUN_RIVER_POINTS.filter((_, i) => i % 2 === 0).map((p) => ({ x: p[0], z: p[1], r: 78 })),
    ];

    for (const def of speciesDefs) {
      const geos = createInstancedAnimalGeometries(def.species);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.02 });
      const headMat = new THREE.MeshStandardMaterial({
        color: def.headColor,
        roughness: def.species === 'duck' || def.species === 'pheasant' ? 0.65 : 0.84,
        metalness: def.species === 'duck' || def.species === 'pheasant' ? 0.14 : 0.02,
      });
      const body = new THREE.InstancedMesh(geos.body, bodyMat, def.count);
      const head = new THREE.InstancedMesh(geos.head, headMat, def.count);
      body.frustumCulled = false;
      head.frustumCulled = false;
      body.receiveShadow = true;

      let accent: THREE.InstancedMesh | undefined;
      if (geos.accent) {
        const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor ?? 0xd6d3d1, roughness: 0.8 });
        accent = new THREE.InstancedMesh(geos.accent, accentMat, def.count);
        accent.frustumCulled = false;
        this.scene.add(accent);
      }

      let wingL: THREE.InstancedMesh | undefined;
      let wingR: THREE.InstancedMesh | undefined;
      if (geos.wing) {
        const wingMat = new THREE.MeshStandardMaterial({
          color: def.wingColor ?? 0x4f4335,
          roughness: 0.84,
          side: THREE.DoubleSide,
        });
        wingL = new THREE.InstancedMesh(geos.wing, wingMat, def.count);
        wingR = new THREE.InstancedMesh(geos.wing, wingMat, def.count);
        wingL.frustumCulled = false;
        wingR.frustumCulled = false;
        this.scene.add(wingL, wingR);
      }

      this.scene.add(body, head);

      const batch: InstAnimalBatch = {
        species: def.species,
        body,
        head,
        accent,
        wingL,
        wingR,
        wingPivotX: geos.wingPivotX,
        wingPivotY: geos.wingPivotY,
        wingPivotZ: geos.wingPivotZ,
      };
      this.instAnimalBatches.set(def.species, batch);

      for (let i = 0; i < def.count; i++) {
        let ax = 0;
        let az = 0;
        let homeX = 0;
        let homeZ = 0;
        let inWindbreak = false;
        let foxState: InstAnimalData['foxState'];
        let villageTargetX: number | undefined;
        let villageTargetZ: number | undefined;

        for (let attempt = 0; attempt < 25; attempt++) {
          if (def.isWater) {
            const anc = duckAnchors[Math.floor(rand() * duckAnchors.length)];
            const ang = rand() * Math.PI * 2;
            const rad = 6 + rand() * anc.r;
            ax = anc.x + Math.cos(ang) * rad;
            az = anc.z + Math.sin(ang) * rad;
            homeX = anc.x;
            homeZ = anc.z;
            break;
          } else if (def.species === 'boar' || def.species === 'wolf') {
            // Wolves and boars live specifically inside WINDBREAK_BELTS (посадки)!
            const wp = pickWindbreakPoint();
            ax = wp.x;
            az = wp.z;
            homeX = wp.x;
            homeZ = wp.z;
            inWindbreak = true;
            if (Math.hypot(ax, az) < 40) continue;
            if (getInhuletsQuarryNorm(ax, az) < 1.18) continue;
            break;
          } else if (def.species === 'fox') {
            const den = this.foxDens[i % this.foxDens.length];
            homeX = den.x;
            homeZ = den.z;
            const ang = rand() * Math.PI * 2;
            const rad = 2.5 + rand() * 14;
            ax = den.x + Math.cos(ang) * rad;
            az = den.z + Math.sin(ang) * rad;
            // Some foxes start already sneaking toward a village so players notice them!
            if (i % 5 === 0) {
              const nearV = villageList.reduce((best, cv) =>
                Math.hypot(cv.x - den.x, cv.z - den.z) < Math.hypot(best.x - den.x, best.z - den.z) ? cv : best
              );
              foxState = 'visiting_village';
              villageTargetX = nearV.x + (rand() - 0.5) * 44;
              villageTargetZ = nearV.z + (rand() - 0.5) * 44;
            } else {
              foxState = 'at_den';
            }
            break;
          } else if (def.species === 'pheasant') {
            const useBelt = rand() < 0.65;
            if (useBelt) {
              const wp = pickWindbreakPoint();
              ax = wp.x + (rand() - 0.5) * 28;
              az = wp.z + (rand() - 0.5) * 28;
            } else {
              ax = (rand() - 0.5) * 3200;
              az = -2200 + rand() * 3400;
            }
            homeX = ax;
            homeZ = az;
            if (Math.hypot(ax, az) < 34) continue;
            if (getInhuletsQuarryNorm(ax, az) < 1.18) continue;
            if (getTerrainHeight(ax, az) < -0.3) continue;
            break;
          } else {
            // Hares across steppe & outskirts
            const near = i < 32;
            if (near) {
              const ang = rand() * Math.PI * 2;
              const rad = 45 + rand() * 210;
              ax = Math.cos(ang) * rad;
              az = Math.sin(ang) * rad;
            } else {
              ax = (rand() - 0.5) * 4400;
              az = -2800 + rand() * 4400;
            }
            homeX = ax;
            homeZ = az;
            if (Math.hypot(ax, az) < 34) continue;
            if (getInhuletsQuarryNorm(ax, az) < 1.18) continue;
            if (getInhuletsDumpNorm(ax, az) < 1.10) continue;
            if (getInhuletsTailingsNorm(ax, az) < 1.08) continue;
            if (getTerrainHeight(ax, az) < -0.35) continue;
            break;
          }
        }
        const scale = 0.88 + rand() * 0.28;
        const yaw = rand() * Math.PI * 2;
        const startFlying = def.species === 'duck' && rand() < 0.34;
        const data: InstAnimalData = {
          species: def.species,
          name: def.name,
          x: ax,
          z: az,
          yaw,
          speed: def.speed * (0.82 + rand() * 0.36),
          timer: 1 + rand() * 6,
          alive: true,
          respawnTimer: 0,
          instIdx: i,
          scale,
          hitRadius: def.hitR * scale,
          bodyHeight: def.bodyY * scale,
          headOffset: def.headOffset * scale,
          isWater: def.isWater,
          homeX,
          homeZ,
          inWindbreak,
          canFly: def.canFly,
          flightState: startFlying ? 'flying' : 'ground',
          alt: startFlying ? 8 + rand() * 14 : 0,
          targetAlt: 10 + rand() * 12,
          flightTimer: startFlying ? 6 + rand() * 10 : 4 + rand() * 9,
          wingPhase: rand() * Math.PI * 2,
          foxState,
          villageTargetX,
          villageTargetZ,
        };
        this.instAnimals.push(data);
        col.setHex(def.baseColors[Math.floor(rand() * def.baseColors.length)]);
        body.setColorAt(i, col);
        this.writeInstAnimalTransform(batch, data);
      }
      body.instanceMatrix.needsUpdate = true;
      head.instanceMatrix.needsUpdate = true;
      if (body.instanceColor) body.instanceColor.needsUpdate = true;
      if (accent) accent.instanceMatrix.needsUpdate = true;
      if (wingL) wingL.instanceMatrix.needsUpdate = true;
      if (wingR) wingR.instanceMatrix.needsUpdate = true;
    }
  }

  private writeInstAnimalTransform(batch: InstAnimalBatch, a: InstAnimalData) {
    const baseGroundY = a.isWater ? Math.max(getTerrainHeight(a.x, a.z), -0.18) : getTerrainHeight(a.x, a.z);
    if (!a.alive) {
      _instDummy.position.set(a.x, -60, a.z);
      _instDummy.scale.set(0.001, 0.001, 0.001);
      _instDummy.rotation.set(0, 0, 0);
      _instDummy.updateMatrix();
      batch.body.setMatrixAt(a.instIdx, _instDummy.matrix);
      batch.head.setMatrixAt(a.instIdx, _instDummy.matrix);
      if (batch.accent) batch.accent.setMatrixAt(a.instIdx, _instDummy.matrix);
      if (batch.wingL) batch.wingL.setMatrixAt(a.instIdx, _instDummy.matrix);
      if (batch.wingR) batch.wingR.setMatrixAt(a.instIdx, _instDummy.matrix);
      return;
    }

    const alt = a.alt || 0;
    const sc = a.scale;
    const pitch = a.flightState === 'takeoff' ? -0.26 : a.flightState === 'landing' ? 0.22 : 0;

    _instDummy.position.set(a.x, baseGroundY + alt, a.z);
    _instDummy.rotation.set(pitch, a.yaw, 0);
    _instDummy.scale.set(sc, sc, sc);
    _instDummy.updateMatrix();
    batch.body.setMatrixAt(a.instIdx, _instDummy.matrix);
    batch.head.setMatrixAt(a.instIdx, _instDummy.matrix);
    if (batch.accent) batch.accent.setMatrixAt(a.instIdx, _instDummy.matrix);

    if (batch.wingL && batch.wingR) {
      const px = (batch.wingPivotX ?? 0.13) * sc;
      const py = (batch.wingPivotY ?? 0.28) * sc;
      const pz = (batch.wingPivotZ ?? 0.02) * sc;
      const cosY = Math.cos(a.yaw);
      const sinY = Math.sin(a.yaw);
      const airborne = a.flightState && a.flightState !== 'ground';
      const flap = airborne ? Math.sin(a.wingPhase ?? 0) * 0.72 : -1.18;

      // Right wing (+X side)
      _instDummy.position.set(a.x + px * cosY + pz * sinY, baseGroundY + alt + py, a.z - px * sinY + pz * cosY);
      _instDummy.rotation.set(pitch, a.yaw, flap);
      _instDummy.scale.set(sc, sc, sc);
      _instDummy.updateMatrix();
      batch.wingR.setMatrixAt(a.instIdx, _instDummy.matrix);

      // Left wing (mirrored across X via negative X scale)
      _instDummy.position.set(a.x - px * cosY + pz * sinY, baseGroundY + alt + py, a.z + px * sinY + pz * cosY);
      _instDummy.rotation.set(pitch, a.yaw, -flap);
      _instDummy.scale.set(-sc, sc, sc);
      _instDummy.updateMatrix();
      batch.wingL.setMatrixAt(a.instIdx, _instDummy.matrix);
    }
  }

  private spawnDecorativeBirds() {
    this.decorativeBirds = [];
    this.decorativeBirdBatches.clear();

    const kindDefs: {
      kind: DecorativeBirdKind;
      count: number;
      bodyColor: number;
      accentColor: number;
      wingColor: number;
    }[] = [
      { kind: 'stork', count: 36, bodyColor: 0xfafaf9, accentColor: 0xdc2626, wingColor: 0x1e293b },
      { kind: 'gull', count: 76, bodyColor: 0xf8fafc, accentColor: 0xf59e0b, wingColor: 0xcbd5e1 },
      { kind: 'swallow', count: 108, bodyColor: 0x1e293b, accentColor: 0xb45309, wingColor: 0x334155 },
    ];

    let seed = 8841;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const villageAnchors = VILLAGES.filter((v) => !v.isLandmark && !v.isQuarry);
    const waterAnchors = [
      ...INHULETS_RIVER_CURVE_POINTS.filter((_, idx) => idx % 3 === 0).map(([x, z]) => ({ x, z })),
      ...VYSUN_RIVER_CURVE_POINTS.filter((_, idx) => idx % 3 === 0).map(([x, z]) => ({ x, z })),
      { x: DYKYI_ISLAND.x, z: DYKYI_ISLAND.z },
      ...WATER_PONDS.map((p) => ({ x: p.x, z: p.z })),
    ];
    const fieldAnchors = SATELLITE_MOSAIC_PATCHES.length > 0
      ? SATELLITE_MOSAIC_PATCHES.map((f) => ({ x: f.x, z: f.z }))
      : villageAnchors.map((v) => ({ x: v.x, z: v.z }));

    for (const def of kindDefs) {
      const geos = createDecorativeBirdGeometries(def.kind);
      const bodyMat = new THREE.MeshStandardMaterial({ color: def.bodyColor, roughness: 0.72, metalness: 0.04 });
      const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.65, metalness: 0.06 });
      const wingMat = new THREE.MeshStandardMaterial({
        color: def.wingColor,
        roughness: 0.76,
        metalness: 0.04,
        side: THREE.DoubleSide,
      });

      const body = new THREE.InstancedMesh(geos.body, bodyMat, def.count);
      const accent = new THREE.InstancedMesh(geos.accent, accentMat, def.count);
      const wingL = new THREE.InstancedMesh(geos.wing, wingMat, def.count);
      const wingR = new THREE.InstancedMesh(geos.wing, wingMat, def.count);

      body.frustumCulled = false;
      accent.frustumCulled = false;
      wingL.frustumCulled = false;
      wingR.frustumCulled = false;

      this.scene.add(body, accent, wingL, wingR);

      const batch: DecorativeBirdBatch = {
        kind: def.kind,
        body,
        accent,
        wingL,
        wingR,
        wingPivotX: geos.wingPivotX,
        wingPivotY: geos.wingPivotY,
        wingPivotZ: geos.wingPivotZ,
      };
      this.decorativeBirdBatches.set(def.kind, batch);

      for (let i = 0; i < def.count; i++) {
        let anchor: { x: number; z: number };
        let orbitRadius: number;
        let speed: number;
        let baseAlt: number;
        let scale: number;
        let flapSpeed: number;

        if (def.kind === 'stork') {
          anchor = villageAnchors[i % villageAnchors.length] ?? { x: 0, z: 0 };
          orbitRadius = 65 + rand() * 145;
          speed = 8.5 + rand() * 3.5;
          baseAlt = 26 + rand() * 22;
          scale = 1.35 + rand() * 0.35;
          flapSpeed = 7.5 + rand() * 2.0;
        } else if (def.kind === 'gull') {
          anchor = waterAnchors[Math.floor(rand() * waterAnchors.length)] ?? { x: 40, z: -20 };
          orbitRadius = 45 + rand() * 120;
          speed = 10.5 + rand() * 4.0;
          baseAlt = 8 + rand() * 14;
          scale = 1.0 + rand() * 0.25;
          flapSpeed = 10.5 + rand() * 2.5;
        } else {
          const pool = i % 3 === 0 ? villageAnchors : fieldAnchors;
          anchor = pool[Math.floor(rand() * pool.length)] ?? { x: 0, z: 0 };
          orbitRadius = 35 + rand() * 95;
          speed = 13.5 + rand() * 5.0;
          baseAlt = 5.5 + rand() * 10.5;
          scale = 0.92 + rand() * 0.26;
          flapSpeed = 16.5 + rand() * 4.0;
        }

        const orbitAngle = rand() * Math.PI * 2;
        const turnDir = rand() < 0.5 ? 1 : -1;
        const x = anchor.x + Math.cos(orbitAngle) * orbitRadius;
        const z = anchor.z + Math.sin(orbitAngle) * orbitRadius;
        const yaw = Math.atan2(-Math.sin(orbitAngle) * turnDir, Math.cos(orbitAngle) * turnDir);
        const bird: DecorativeBirdData = {
          kind: def.kind,
          instIdx: i,
          centerX: anchor.x,
          centerZ: anchor.z,
          x,
          z,
          y: Math.max(getTerrainHeight(x, z), 0) + baseAlt,
          yaw,
          turnRate: turnDir * (speed / orbitRadius),
          orbitRadius,
          orbitAngle,
          speed,
          baseAlt,
          scale,
          wingPhase: rand() * Math.PI * 2,
          flapSpeed,
          glideTimer: 1.5 + rand() * 4.5,
          isGliding: def.kind === 'stork' ? rand() < 0.55 : rand() < 0.35,
          bank: turnDir * 0.22,
        };
        this.decorativeBirds.push(bird);
        this.writeDecorativeBirdTransform(batch, bird, 0);
      }

      body.instanceMatrix.needsUpdate = true;
      accent.instanceMatrix.needsUpdate = true;
      wingL.instanceMatrix.needsUpdate = true;
      wingR.instanceMatrix.needsUpdate = true;
    }
  }

  private writeDecorativeBirdTransform(batch: DecorativeBirdBatch, b: DecorativeBirdData, pitch: number) {
    const sc = b.scale;
    const flap = b.isGliding
      ? Math.sin(b.wingPhase * 0.25) * 0.08 + 0.06
      : Math.sin(b.wingPhase) * (b.kind === 'stork' ? 0.58 : b.kind === 'gull' ? 0.66 : 0.78);

    _birdDummy.position.set(b.x, b.y, b.z);
    _birdDummy.rotation.set(pitch, b.yaw, b.bank, 'YXZ');
    _birdDummy.scale.set(sc, sc, sc);
    _birdDummy.updateMatrix();
    batch.body.setMatrixAt(b.instIdx, _birdDummy.matrix);
    batch.accent.setMatrixAt(b.instIdx, _birdDummy.matrix);

    const px = batch.wingPivotX * sc;
    const py = batch.wingPivotY * sc;
    const pz = batch.wingPivotZ * sc;

    // Right wing (+X)
    _birdWingOffset.set(px, py, pz).applyEuler(_birdDummy.rotation);
    _birdDummy.position.set(b.x + _birdWingOffset.x, b.y + _birdWingOffset.y, b.z + _birdWingOffset.z);
    _birdDummy.rotation.set(pitch, b.yaw, b.bank + flap, 'YXZ');
    _birdDummy.scale.set(sc, sc, sc);
    _birdDummy.updateMatrix();
    batch.wingR.setMatrixAt(b.instIdx, _birdDummy.matrix);

    // Left wing (-X mirrored) — restore body orientation for offset calculation
    _birdDummy.rotation.set(pitch, b.yaw, b.bank, 'YXZ');
    _birdWingOffset.set(-px, py, pz).applyEuler(_birdDummy.rotation);
    _birdDummy.position.set(b.x + _birdWingOffset.x, b.y + _birdWingOffset.y, b.z + _birdWingOffset.z);
    _birdDummy.rotation.set(pitch, b.yaw, b.bank - flap, 'YXZ');
    _birdDummy.scale.set(-sc, sc, sc);
    _birdDummy.updateMatrix();
    batch.wingL.setMatrixAt(b.instIdx, _birdDummy.matrix);
  }

  private updateDecorativeBirds(dt: number, nowMs: number) {
    if (this.decorativeBirds.length === 0) return;
    const tSec = nowMs * 0.001;
    for (let i = 0; i < this.decorativeBirds.length; i++) {
      const b = this.decorativeBirds[i];
      b.glideTimer -= dt;
      if (b.glideTimer <= 0) {
        b.isGliding = !b.isGliding;
        if (b.kind === 'stork') {
          b.glideTimer = b.isGliding ? 3.5 + (i % 4) * 0.9 : 2.2 + (i % 3) * 0.6;
        } else if (b.kind === 'gull') {
          b.glideTimer = b.isGliding ? 2.4 + (i % 3) * 0.7 : 2.6 + (i % 4) * 0.5;
        } else {
          b.glideTimer = b.isGliding ? 1.0 + (i % 3) * 0.35 : 2.4 + (i % 5) * 0.4;
        }
      }

      if (b.kind === 'swallow') {
        // Swallows weave agile figure-eight & sweeping arcs
        const wobble = Math.sin(tSec * 1.45 + i * 0.7) * 0.45;
        b.orbitAngle += b.turnRate * dt;
        const r = b.orbitRadius * (1 + Math.sin(b.orbitAngle * 2 + i) * 0.18);
        const nx = b.centerX + Math.cos(b.orbitAngle) * r;
        const nz = b.centerZ + Math.sin(b.orbitAngle) * r;
        const dx = nx - b.x;
        const dz = nz - b.z;
        b.x = nx;
        b.z = nz;
        b.yaw = Math.atan2(dx, dz) + wobble * 0.25;
        b.bank = THREE.MathUtils.clamp(b.turnRate * 0.95 + wobble * 0.35, -0.45, 0.45);
      } else {
        b.orbitAngle += b.turnRate * dt;
        const nx = b.centerX + Math.cos(b.orbitAngle) * b.orbitRadius;
        const nz = b.centerZ + Math.sin(b.orbitAngle) * b.orbitRadius;
        const dx = nx - b.x;
        const dz = nz - b.z;
        b.x = nx;
        b.z = nz;
        b.yaw = Math.atan2(dx, dz);
        b.bank = THREE.MathUtils.clamp(b.turnRate * 1.35, -0.34, 0.34);
      }

      const thermalWave = Math.sin(tSec * 0.65 + i * 0.85) * (b.kind === 'stork' ? 2.4 : 1.35);
      const targetY = Math.max(getTerrainHeight(b.x, b.z), 0) + b.baseAlt + thermalWave;
      const dy = targetY - b.y;
      b.y += dy * Math.min(1, dt * 2.5);
      const pitch = THREE.MathUtils.clamp(-dy * 0.08, -0.24, 0.24);
      b.wingPhase += dt * (b.isGliding ? 2.2 : b.flapSpeed);

      const batch = this.decorativeBirdBatches.get(b.kind);
      if (batch) this.writeDecorativeBirdTransform(batch, b, pitch);
    }

    this.decorativeBirdBatches.forEach((batch) => {
      batch.body.instanceMatrix.needsUpdate = true;
      batch.accent.instanceMatrix.needsUpdate = true;
      batch.wingL.instanceMatrix.needsUpdate = true;
      batch.wingR.instanceMatrix.needsUpdate = true;
    });
  }

  private spawnLootCarcass(
    species: WildAnimalSpecies,
    name: string,
    x: number,
    z: number,
    distM: number,
    isVital: boolean,
    heroAnimal?: LootCarcass['heroAnimal'],
    instAnimal?: InstAnimalData
  ) {
    const id = `carcass_${this.lootSeq++}`;
    const gy = Math.max(getTerrainHeight(x, z), -0.1);
    let mesh: THREE.Group;
    if (heroAnimal) {
      mesh = heroAnimal.group;
      heroAnimal.alt = 0;
      heroAnimal.flightState = 'ground';
      mesh.position.set(x, gy + 0.14, z);
      mesh.rotation.set(0, mesh.rotation.y, Math.PI / 2);
      mesh.visible = true;
    } else {
      mesh = buildWildAnimalModel(species);
      mesh.position.set(x, gy + 0.14, z);
      mesh.rotation.set(0, instAnimal?.yaw ?? 0, Math.PI / 2);
      this.scene.add(mesh);
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.92, 20),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, gy + 0.08, z);
    this.scene.add(ring);

    this.lootCarcasses.push({ id, species, name, x, z, distM, isVital, mesh, ring, heroAnimal, instAnimal });
    this.interactables.push({
      pos: new THREE.Vector3(x, gy + 0.8, z),
      radius: 4.5,
      type: 'loot_carcass',
      id,
      label: `[E] Розібрати здобич: ${name} (мʼясо, шкіра)`,
    });
    this.callbacks.onToast(`Здобич підстрелено: ${name} (${distM} м)! Підійдіть і натисніть [E], щоб забрати шкіру й мʼясо.`);
  }

  private collectLootCarcass(id: string) {
    const idx = this.lootCarcasses.findIndex((c) => c.id === id);
    if (idx === -1) return;
    const c = this.lootCarcasses[idx];
    this.lootCarcasses.splice(idx, 1);
    const iIdx = this.interactables.findIndex((it) => it.type === 'loot_carcass' && it.id === id);
    if (iIdx !== -1) this.interactables.splice(iIdx, 1);
    this.scene.remove(c.ring);
    (c.ring.geometry as THREE.BufferGeometry).dispose();
    if (c.heroAnimal) {
      c.heroAnimal.group.visible = false;
      c.heroAnimal.respawnTimer = 75;
    } else {
      this.scene.remove(c.mesh);
      if (c.instAnimal) {
        c.instAnimal.respawnTimer = 75;
      }
    }
    this.callbacks.onInteract('hunting_kill', `${c.species}:${c.distM}:${c.isVital ? 1 : 0}`);
  }

  private spawnVillageResidents() {
    // Populate villagers right inside house yards & beside porches in Veselyi Stav & nearby villages
    const palette = [0x2563eb, 0x16a34a, 0xd97706, 0x9333ea, 0xb91c1c, 0x0f766e, 0xca8a04, 0x475569];
    const addResident = (rx: number, rz: number, colorIdx: number) => {
      const m = buildNPCModel(palette[colorIdx % palette.length]);
      const gy = getTerrainHeight(rx, rz);
      m.position.set(rx, gy, rz);
      const yaw = Math.random() * Math.PI * 2;
      m.rotation.y = yaw;
      this.scene.add(m);
      this.villageResidents.push({
        group: m,
        homeX: rx,
        homeZ: rz,
        x: rx,
        z: rz,
        yaw,
        timer: Math.random() * 5,
        radius: 2.2,
      });
    };

    // Veselyi Stav: 20 houses on west & east hills (matching buildVeselyiStavCluster exact yard positions)
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const wz = 48 + i * 28;
      // West house is at westRoadX - 13.5 facing +X (yard/porch is at +4..+6 along +X)
      const westRoadX = -88 + t * 16;
      addResident(westRoadX - 8.2, wz + 0.5, i);
      // East house is at eastRoadX + 13.5 facing -X (yard/porch is at -4..-6 along -X)
      const eastRoadX = 88 - t * 16;
      addResident(eastRoadX + 8.2, wz + 6.5, i + 3);
    }

    // Other villages: villagers inside house yards along village streets (matching buildVillageCluster)
    for (const v of VILLAGES) {
      if (v.isLandmark || v.isEnterprise || v.id === 'veselyi_stav') continue;
      const count = 4;
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const zOff = (row - 1) * 28 + 2;
        const xOff = side * (16.8 + (row % 2) * 3); // right inside the yard fence beside porch
        addResident(v.x + xOff, v.z + zOff, i + v.name.length);
      }
    }
  }

  private spawnSeasonalAiFarmers() {
    // Remove previous seasonal AI farmer meshes when season swaps
    for (const f of this.seasonalAiFarmers) {
      this.scene.remove(f.group);
    }
    this.seasonalAiFarmers = [];

    // Work on unowned fields (for_sale) across the map
    const unownedParcels: { x: number; z: number; width: number; depth: number; crop: string }[] = [
      { x: 90, z: -1080, width: 102, depth: 86, crop: 'corn' },      // field_4 (Зел. Гай)
      { x: -360, z: -1950, width: 110, depth: 92, crop: 'barley' },  // field_5 (Вишневе)
      { x: 1550, z: -320, width: 130, depth: 102, crop: 'wheat' },   // field_6 (Андріївка)
      { x: -580, z: -960, width: 96, depth: 84, crop: 'sunflower' }, // ambient steppe field
      { x: 340, z: -760, width: 104, depth: 86, crop: 'wheat' },     // ambient steppe field
    ];

    const isCombineSeason = this.season === 'autumn' || this.season === 'summer';
    const isWinter = this.season === 'winter';

    unownedParcels.forEach((p, idx) => {
      const seasonKind: 'tractor' | 'combine' =
        isCombineSeason && idx % 2 === 0 ? 'combine' : 'tractor';
      const specId =
        seasonKind === 'combine'
          ? idx % 4 === 0 ? 'sk5_niva' : 'don_1500a'
          : idx % 3 === 0 ? 'mtz_80' : idx % 3 === 1 ? 't_150' : 'john_deere_8r';
      const spec = VEHICLE_CATALOG.find((s) => s.id === specId) || VEHICLE_CATALOG[0];
      const g = buildVehicleModel(spec);
      const wheels = ((g.userData.allWheels as THREE.Object3D[] | undefined) ?? []).slice();

      let implementMesh: THREE.Object3D | undefined;
      if (seasonKind === 'combine') {
        const hdrSpec = VEHICLE_CATALOG.find((s) => s.id === (specId === 'don_1500a' ? 'header_don' : 'header_niva'));
        if (hdrSpec) {
          const hm = buildVehicleModel(hdrSpec);
          hm.position.set(0, -0.1, 4.1);
          g.add(hm);
          implementMesh = hm;
        }
      } else if (!isWinter) {
        const impId = this.season === 'spring' ? 'seeder_sz36' : 'cultivator_kps';
        const impSpec = VEHICLE_CATALOG.find((s) => s.id === impId);
        if (impSpec) {
          const im = buildVehicleModel(impSpec);
          im.position.set(0, -0.05, -4.3);
          g.add(im);
          implementMesh = im;
        }
      }

      const startX = p.x - p.width * 0.4 + ((idx * 17) % Math.max(20, p.width * 0.6));
      const startZ = p.z - p.depth * 0.42;
      g.position.set(startX, this.getDriveableSurfaceY(startX, startZ), startZ);
      this.scene.add(g);

      this.seasonalAiFarmers.push({
        group: g,
        implementMesh,
        wheels,
        fieldX: p.x,
        fieldZ: p.z,
        width: p.width,
        depth: p.depth,
        rowOffset: -p.width * 0.42 + (idx % 3) * 14,
        rowSpacing: seasonKind === 'combine' ? 6.2 : 4.8,
        progress: (idx * 0.27) % 1,
        dir: idx % 2 === 0 ? 1 : -1,
        speed: isWinter ? 0 : seasonKind === 'combine' ? 3.2 : 4.6,
        wheelSpin: 0,
        seasonKind,
      });
    });
  }

  private updateSeasonalAiFarmers(dt: number) {
    if (this.seasonalAiFarmers.length === 0) return;
    const isWinter = this.season === 'winter';
    const px = this.activeVehicleUid
      ? this.vehicles.get(this.activeVehicleUid)?.group.position.x ?? this.playerPos.x
      : this.playerPos.x;
    const pz = this.activeVehicleUid
      ? this.vehicles.get(this.activeVehicleUid)?.group.position.z ?? this.playerPos.z
      : this.playerPos.z;

    for (const f of this.seasonalAiFarmers) {
      if (!isWinter && f.speed > 0) {
        f.progress += (f.speed * dt * f.dir) / Math.max(20, f.depth * 0.85);
        if (f.progress >= 1 || f.progress <= 0) {
          f.progress = f.progress >= 1 ? 0.99 : 0.01;
          f.dir = f.dir === 1 ? -1 : 1;
          f.rowOffset += f.rowSpacing;
          if (f.rowOffset > f.width * 0.42) f.rowOffset = -f.width * 0.42;
        }
      }
      const rx = f.fieldX + f.rowOffset;
      const rz = f.fieldZ + (f.progress - 0.5) * f.depth * 0.86;
      const distP = Math.hypot(rx - px, rz - pz);
      f.group.visible = distP < 480;
      if (!f.group.visible) {
        f.group.position.set(rx, f.group.position.y, rz);
        continue;
      }
      const ry = this.getDriveableSurfaceY(rx, rz);
      f.group.position.set(rx, ry, rz);
      f.group.rotation.y = f.dir === 1 ? 0 : Math.PI;
      if (!isWinter) {
        f.wheelSpin += f.speed * dt * 1.4;
        for (let w = 0; w < f.wheels.length; w++) {
          f.wheels[w].rotation.x = f.wheelSpin;
        }
      }
    }
  }

  public toggleHiredWorker(vehicleUid: string, fieldId?: string): boolean {
    const rt = this.vehicles.get(vehicleUid);
    if (!rt) return false;
    if (rt.hiredWorkerActive) {
      rt.hiredWorkerActive = false;
      rt.hiredWorkerFieldId = null;
      rt.speed = 0;
      this.callbacks.onToast('Наймита знято з техніки.');
      return false;
    }
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (!spec || (spec.category !== 'tractor' && spec.category !== 'combine' && spec.category !== 'motoblock')) {
      this.callbacks.onToast('Наймита можна посадити лише на трактор, комбайн або мотоблок.');
      return false;
    }
    // Choose explicit field or nearest owned/rented field
    let targetField: FieldData | null = null;
    if (fieldId) {
      targetField = this.fieldVisuals.get(fieldId)?.field ?? null;
    }
    if (!targetField) {
      let bestD = Infinity;
      for (const fv of this.fieldVisuals.values()) {
        if (fv.field.ownership === 'for_sale') continue;
        const d = Math.hypot(fv.field.x - rt.group.position.x, fv.field.z - rt.group.position.z);
        if (d < bestD) {
          bestD = d;
          targetField = fv.field;
        }
      }
    }
    if (!targetField) {
      this.callbacks.onToast('Немає власного або орендованого поля для роботи наймита!');
      return false;
    }
    if (rt.instance.fuel < 1) {
      this.callbacks.onToast('У техніці закінчилось пальне — заправте перед запуском наймита!');
      return false;
    }
    rt.hiredWorkerActive = true;
    rt.hiredWorkerFieldId = targetField.id;
    rt.hiredWorkerRowOffset = -targetField.width * 0.36;
    rt.hiredWorkerDir = 1;
    rt.hiredWorkerPayAccum = 0;
    rt.instance.engineOn = true;
    rt.warmupRemaining = 0;
    rt.instance.implementLowered = true;
    rt.instance.implementActive = true;
    if (spec.category === 'combine') rt.instance.hopperOpen = true;
    this.callbacks.onToast(`Наймит виїхав на ${targetField.name} (600 ₴/хв роботи).`);
    return true;
  }

  public getHiredWorkerVehicleUids(): string[] {
    const out: string[] = [];
    for (const [uid, rt] of this.vehicles.entries()) {
      if (rt.hiredWorkerActive) out.push(uid);
    }
    return out;
  }

  private updateHiredWorkers(dt: number) {
    for (const rt of this.vehicles.values()) {
      if (!rt.hiredWorkerActive) continue;
      if (this.activeVehicleUid === rt.instance.uid) {
        // Player took over the wheel
        rt.hiredWorkerActive = false;
        rt.hiredWorkerFieldId = null;
        this.callbacks.onToast('Ви перехопили керування — наймита зупинено.');
        continue;
      }
      const fv = rt.hiredWorkerFieldId ? this.fieldVisuals.get(rt.hiredWorkerFieldId) : undefined;
      const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
      if (!fv || !spec) {
        rt.hiredWorkerActive = false;
        continue;
      }
      const f = fv.field;
      const isCombine = spec.category === 'combine';

      // Deduct wage periodically (150 ₴ every 15 real seconds = 600 ₴/min)
      rt.hiredWorkerPayAccum += dt;
      if (rt.hiredWorkerPayAccum >= 15) {
        rt.hiredWorkerPayAccum -= 15;
        this.callbacks.onInteract('worker_wage', `${rt.instance.uid}:150:${spec.name}`);
      }

      // Burn fuel steadily
      rt.instance.fuel = Math.max(0, rt.instance.fuel - dt * 0.045);
      if (rt.instance.fuel <= 0.1) {
        rt.hiredWorkerActive = false;
        rt.instance.engineOn = false;
        rt.speed = 0;
        this.callbacks.onInteract('worker_done', `${spec.name}:закінчилось пальне`);
        continue;
      }

      // Move smoothly toward target row on field
      const targetX = f.x + rt.hiredWorkerRowOffset;
      const targetZ = f.z + (rt.hiredWorkerDir === 1 ? f.depth * 0.40 : -f.depth * 0.40);
      const dx = targetX - rt.group.position.x;
      const dz = targetZ - rt.group.position.z;
      const dist = Math.hypot(dx, dz);
      const spd = isCombine ? 3.8 : 5.2;

      if (dist > 2.0) {
        const yaw = Math.atan2(dx, dz);
        rt.group.rotation.y = yaw;
        rt.group.position.x += (dx / dist) * spd * dt;
        rt.group.position.z += (dz / dist) * spd * dt;
        rt.speed = spd;
        rt.wheelSpin += spd * dt * 1.5;
        (rt.group.userData.allWheels as THREE.Object3D[] | undefined)?.forEach((w) => {
          w.rotation.x = rt.wheelSpin;
        });
      } else {
        rt.hiredWorkerDir = rt.hiredWorkerDir === 1 ? -1 : 1;
        rt.hiredWorkerRowOffset += isCombine ? 5.6 : 4.2;
        if (rt.hiredWorkerRowOffset > f.width * 0.36) {
          rt.hiredWorkerRowOffset = -f.width * 0.36;
        }
      }

      const ry = this.getDriveableSurfaceY(rt.group.position.x, rt.group.position.z);
      rt.group.position.y = ry;
      rt.instance.x = rt.group.position.x;
      rt.instance.z = rt.group.position.z;
      rt.instance.y = ry;
      rt.instance.rotationY = rt.group.rotation.y;

      // Actually advance field work when inside the field!
      if (Math.abs(rt.group.position.x - f.x) < f.width * 0.5 && Math.abs(rt.group.position.z - f.z) < f.depth * 0.5) {
        const rate = isCombine ? 7.5 : 8.5;
        if (isCombine && f.state === 'ripe') {
          const cap = Math.max(1, spec.cargoCapacity || 6);
          if (rt.instance.cargoFill >= cap - 0.05) {
            rt.hiredWorkerActive = false;
            rt.speed = 0;
            this.callbacks.onInteract('worker_done', `${spec.name}:бункер повний!`);
            continue;
          }
          f.workProgress = Math.min(100, (f.workProgress ?? 0) + rate * dt);
          if (f.workProgress >= 100) {
            f.workProgress = 0;
            const tons = +(f.hectares * f.yieldPerHa).toFixed(1);
            const inHopper = +Math.min(cap - rt.instance.cargoFill, tons).toFixed(2);
            const overflow = +Math.max(0, tons - inHopper).toFixed(2);
            rt.instance.cargoFill = +(rt.instance.cargoFill + inHopper).toFixed(2);
            rt.instance.cargoCrop = f.crop || 'wheat';
            this.callbacks.onInteract('field_harvest', `${f.id}:${inHopper.toFixed(1)}:${overflow.toFixed(1)}`);
            rt.hiredWorkerActive = false;
            rt.speed = 0;
            this.callbacks.onInteract('worker_done', `${spec.name}:жнива ${f.name} завершено!`);
          }
        } else if (f.state === 'fallow') {
          f.workProgress = Math.min(100, (f.workProgress ?? 0) + rate * dt);
          if (f.workProgress >= 100) {
            f.workProgress = 0;
            this.callbacks.onInteract('field_plow', f.id);
            rt.hiredWorkerActive = false;
            rt.speed = 0;
            this.callbacks.onInteract('worker_done', `${spec.name}:оранку ${f.name} завершено!`);
          }
        } else if (f.state === 'plowed') {
          f.workProgress = Math.min(100, (f.workProgress ?? 0) + rate * dt);
          if (f.workProgress >= 100) {
            f.workProgress = 0;
            this.callbacks.onInteract('field_seed', f.id);
            rt.hiredWorkerActive = false;
            rt.speed = 0;
            this.callbacks.onInteract('worker_done', `${spec.name}:посів ${f.name} завершено!`);
          }
        } else {
          rt.hiredWorkerActive = false;
          rt.speed = 0;
          this.callbacks.onInteract('worker_done', `${spec.name}:робота на ${f.name} виконана`);
        }
      }
    }
  }

  private spawnRoadTraffic() {
    this.trafficRoads = [];
    for (const r of WORLD_ROADS) {
      if (r.kind !== 'highway' && r.kind !== 'marked' && r.kind !== 'worn') continue;
      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const len = Math.hypot(dx, dz);
      if (len < 38) continue;
      this.trafficRoads.push({
        x1: r.x1,
        z1: r.z1,
        x2: r.x2,
        z2: r.z2,
        len,
        dx: dx / len,
        dz: dz / len,
        nx: -dz / len,
        nz: dx / len,
        width: r.width,
      });
    }
    if (this.trafficRoads.length === 0) return;

    const palette: { kind: 'car' | 'van' | 'bus' | 'truck'; color: number; speed: number; hw: number; hd: number }[] = [
      { kind: 'car', color: 0x1d4ed8, speed: 12.5, hw: 0.96, hd: 2.25 },
      { kind: 'car', color: 0xe2e8f0, speed: 13.8, hw: 0.96, hd: 2.25 },
      { kind: 'car', color: 0xb91c1c, speed: 14.2, hw: 0.96, hd: 2.25 },
      { kind: 'car', color: 0x334155, speed: 11.8, hw: 0.96, hd: 2.25 },
      { kind: 'car', color: 0x15803d, speed: 12.2, hw: 0.96, hd: 2.25 },
      { kind: 'van', color: 0xf1f5f9, speed: 10.6, hw: 1.08, hd: 2.65 },
      { kind: 'van', color: 0x475569, speed: 10.2, hw: 1.08, hd: 2.65 },
      { kind: 'bus', color: 0xeab308, speed: 9.0, hw: 1.28, hd: 4.35 },
      { kind: 'truck', color: 0x3f6212, speed: 8.6, hw: 1.26, hd: 3.95 },
      { kind: 'truck', color: 0xd97706, speed: 8.8, hw: 1.26, hd: 3.95 },
    ];

    const count = 24;
    for (let i = 0; i < count; i++) {
      const segIdx = Math.floor((i / count) * this.trafficRoads.length);
      const seg = this.trafficRoads[segIdx];
      const spec = palette[i % palette.length];
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneOffset = Math.min(2.6, Math.max(1.6, seg.width * 0.24));
      const g = buildTrafficVehicleModel(spec.kind, spec.color);
      const t = (i * 0.37) % 1;
      const rx = seg.x1 + seg.dx * seg.len * t + seg.nx * laneOffset * dir;
      const rz = seg.z1 + seg.dz * seg.len * t + seg.nz * laneOffset * dir;
      g.position.set(rx, this.getDriveableSurfaceY(rx, rz), rz);
      g.rotation.y = Math.atan2(seg.dx * dir, seg.dz * dir);
      this.scene.add(g);

      const wheels = ((g.userData.wheels as THREE.Object3D[] | undefined) ?? []).slice();
      this.trafficVehicles.push({
        group: g,
        kind: spec.kind,
        segIdx,
        t,
        dir,
        baseSpeed: spec.speed,
        curSpeed: spec.speed,
        laneOffset,
        hw: spec.hw,
        hd: spec.hd,
        radius: (g.userData.radius as number) || Math.hypot(spec.hw, spec.hd),
        wheelSpin: 0,
        wheels,
      });
    }
  }

  private updateRoadTraffic(dt: number) {
    if (this.trafficVehicles.length === 0 || this.trafficRoads.length === 0) return;
    if (this.trafficHonkCooldown > 0) this.trafficHonkCooldown -= dt;

    const px = this.activeVehicleUid
      ? this.vehicles.get(this.activeVehicleUid)?.group.position.x ?? this.playerPos.x
      : this.playerPos.x;
    const pz = this.activeVehicleUid
      ? this.vehicles.get(this.activeVehicleUid)?.group.position.z ?? this.playerPos.z
      : this.playerPos.z;

    for (let i = 0; i < this.trafficVehicles.length; i++) {
      const tv = this.trafficVehicles[i];
      const seg = this.trafficRoads[tv.segIdx];
      const fx = seg.dx * tv.dir;
      const fz = seg.dz * tv.dir;

      // Check obstacle directly ahead (player, player's parked/active vehicles, or other traffic)
      let blocked = false;
      const cx = tv.group.position.x;
      const cz = tv.group.position.z;
      const stopDist = tv.hd + 7.5;

      // Player / active vehicle ahead
      const pdx = px - cx;
      const pdz = pz - cz;
      const pAhead = pdx * fx + pdz * fz;
      const pLat = Math.abs(pdx * (-fz) + pdz * fx);
      if (pAhead > 0.5 && pAhead < stopDist && pLat < tv.hw + 2.4) {
        blocked = true;
        if (this.trafficHonkCooldown <= 0 && pAhead < stopDist - 1.5 && Math.hypot(pdx, pdz) < 22) {
          this.trafficHonkCooldown = 6.5;
          gameAudio.playHorn(tv.kind === 'truck' || tv.kind === 'bus');
        }
      }

      // Parked vehicles ahead
      if (!blocked && Math.hypot(pdx, pdz) < 160) {
        for (const rt of this.vehicles.values()) {
          const vdx = rt.group.position.x - cx;
          const vdz = rt.group.position.z - cz;
          const ahead = vdx * fx + vdz * fz;
          const lat = Math.abs(vdx * (-fz) + vdz * fx);
          if (ahead > 0.5 && ahead < stopDist + 1.5 && lat < tv.hw + 2.2) {
            blocked = true;
            break;
          }
        }
      }

      // Other traffic ahead in same lane
      if (!blocked) {
        for (let j = 0; j < this.trafficVehicles.length; j++) {
          if (i === j) continue;
          const other = this.trafficVehicles[j];
          const odx = other.group.position.x - cx;
          const odz = other.group.position.z - cz;
          const ahead = odx * fx + odz * fz;
          const lat = Math.abs(odx * (-fz) + odz * fx);
          if (ahead > 0.5 && ahead < tv.hd + other.hd + 6.0 && lat < tv.hw + other.hw + 0.8) {
            blocked = true;
            break;
          }
        }
      }

      const targetSpd = blocked ? 0 : tv.baseSpeed;
      tv.curSpeed = THREE.MathUtils.damp(tv.curSpeed, targetSpd, blocked ? 6.5 : 1.8, dt);

      // Advance along segment
      tv.t += (tv.curSpeed * dt * tv.dir) / seg.len;
      if (tv.t >= 1 || tv.t <= 0) {
        // Flip cleanly into the return lane at segment end so cars stay right on roads
        tv.t = tv.t >= 1 ? 0.995 : 0.005;
        tv.dir = tv.dir === 1 ? -1 : 1;
      }

      const curSeg = this.trafficRoads[tv.segIdx];
      const rx = curSeg.x1 + curSeg.dx * curSeg.len * tv.t + curSeg.nx * tv.laneOffset * tv.dir;
      const rz = curSeg.z1 + curSeg.dz * curSeg.len * tv.t + curSeg.nz * tv.laneOffset * tv.dir;
      const distPlayer = Math.hypot(rx - px, rz - pz);
      tv.group.visible = distPlayer < 420;
      if (!tv.group.visible) {
        tv.group.position.x = rx;
        tv.group.position.z = rz;
        continue;
      }

      const ry = this.getDriveableSurfaceY(rx, rz);
      tv.group.position.set(rx, ry, rz);
      const yaw = Math.atan2(curSeg.dx * tv.dir, curSeg.dz * tv.dir);
      tv.group.rotation.y = yaw;
      const hF = this.getDriveableSurfaceY(rx + Math.sin(yaw) * 1.8, rz + Math.cos(yaw) * 1.8);
      const hB = this.getDriveableSurfaceY(rx - Math.sin(yaw) * 1.8, rz - Math.cos(yaw) * 1.8);
      tv.group.rotation.x = Math.atan2(hB - hF, 3.6);

      tv.wheelSpin += tv.curSpeed * dt * 2.1;
      for (let w = 0; w < tv.wheels.length; w++) {
        tv.wheels[w].rotation.x = tv.wheelSpin;
      }
    }
  }

  private buildWindbreaksAndForest() {
    // 1) Realistic multi-cluster cuttable trees + dense Ukrainian windbreak belts (посадки)
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.30, 3.6, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.94 });
    const crownGeo = new THREE.DodecahedronGeometry(1.9, 1);
    const crownMat = new THREE.MeshStandardMaterial({
      color: this.season === 'autumn' ? 0x9b8636 : 0x3b632d,
      roughness: 0.87,
    });
    const subCrownMat = new THREE.MeshStandardMaterial({
      color: this.season === 'autumn' ? 0xb57c2e : 0x2f5425,
      roughness: 0.88,
    });
    this.treeCrownMat = crownMat;
    this.treeSubCrownMat = subCrownMat;

    this.cuttableTrees = [];
    const addTree = (tx: number, tz: number, sc: number) => {
      if (Math.hypot(tx, tz) < 26) return;
      if (getInhuletsQuarryNorm(tx, tz) < 1.12) return;
      if (getInhuletsDumpNorm(tx, tz) < 1.08) return;
      if (getInhuletsTailingsNorm(tx, tz) < 1.06) return;
      if (Math.hypot(tx + 595, tz + 2885) < 62) return; // Agrobase #1
      if (Math.hypot(tx + 1838, tz + 1042) < 38) return; // Tykhyi hangars
      if (Math.hypot(tx - 1648, tz + 1012) < 42) return; // Balka farm #2
      if (Math.hypot(tx - 1812, tz + 1122) < 24) return; // Church 53760
      const ty = getTerrainHeight(tx, tz);
      if (ty < 0.08) return; // Never spawn trees underwater in river or ponds
      this.cuttableTrees.push({
        x: tx,
        z: tz,
        y: ty,
        sc,
        rot: this.cuttableTrees.length * 0.7,
        cut: false,
      });
    };

    // Shelterbelts (посадки) along fields & inter-village roads
    WINDBREAK_BELTS.forEach((belt, bIdx) => {
      const len = Math.hypot(belt.x2 - belt.x1, belt.z2 - belt.z1);
      const steps = Math.max(4, Math.floor(len / 14));
      const nx = -(belt.z2 - belt.z1) / Math.max(1, len);
      const nz = (belt.x2 - belt.x1) / Math.max(1, len);
      const rows = belt.rows || 2;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const bx = belt.x1 + (belt.x2 - belt.x1) * t;
        const bz = belt.z1 + (belt.z2 - belt.z1) * t;
        for (let r = 0; r < rows; r++) {
          const offset = (r - (rows - 1) * 0.5) * 6.5;
          const jitter = Math.sin(s * 2.3 + r + bIdx) * 1.8;
          addTree(
            bx + nx * (offset + jitter),
            bz + nz * (offset + jitter),
            0.88 + ((s + r + bIdx) % 5) * 0.1
          );
        }
      }
    });

    // Dense forest near Veselyi Stav pond & west woods (for mushroom foraging & woodcutting!)
    for (let i = 0; i < 240; i++) {
      addTree(-85 - ((i * 37) % 260), 25 + ((i * 53) % 240), 0.72 + (i % 8) * 0.11);
    }
    // Riverbank groves along Інгулець & Острів Дикий (trees on the island + banks around Shyroka pond)
    for (let i = 0; i < 38; i++) {
      const ang = i * 0.65;
      const rad = 6 + (i % 5) * 6.2;
      const ix = DYKYI_ISLAND.x + Math.cos(ang) * rad;
      const iz = DYKYI_ISLAND.z + Math.sin(ang) * (rad * 0.72);
      addTree(ix, iz, 0.78 + (i % 4) * 0.11);
    }
    for (let i = 0; i < 160; i++) {
      const ang = i * 0.77;
      const rx = DYKYI_ISLAND.x + Math.cos(ang) * (DYKYI_ISLAND.lagoonR + 18 + (i % 5) * 20);
      const rz = DYKYI_ISLAND.z + Math.sin(ang) * (DYKYI_ISLAND.lagoonR + 16 + (i % 4) * 18);
      addTree(rx, rz, 0.76 + (i % 7) * 0.12);
    }
    // Scenic hill groves, Svobodne, Krasnivka & Demianivka northern woods across open world (1050+ total!)
    for (let i = 0; i < 420; i++) {
      const hx = Math.sin(i * 1.93) * 1650;
      const hz = -1650 + Math.cos(i * 2.41) * 1850;
      if (Math.hypot(hx - 2150, hz + 2380) > 520 && Math.hypot(hx - 1180, hz + 2960) > 360) {
        addTree(hx, hz, 0.74 + (i % 8) * 0.11);
      }
    }

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, this.cuttableTrees.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, this.cuttableTrees.length);
    const crownsUpper = new THREE.InstancedMesh(crownGeo, subCrownMat, this.cuttableTrees.length);
    trunks.castShadow = !this.isSoftwareGl;
    crowns.castShadow = !this.isSoftwareGl;
    crownsUpper.castShadow = !this.isSoftwareGl;

    this.cuttableTrees.forEach((tr, i) => {
      this.treeDummy.position.set(tr.x, tr.y + 1.8 * tr.sc, tr.z);
      this.treeDummy.scale.set(tr.sc, tr.sc, tr.sc);
      this.treeDummy.rotation.y = tr.rot;
      this.treeDummy.updateMatrix();
      trunks.setMatrixAt(i, this.treeDummy.matrix);

      this.treeDummy.position.set(tr.x, tr.y + 4.3 * tr.sc, tr.z);
      this.treeDummy.scale.set(tr.sc * 1.12, tr.sc * 0.92, tr.sc * 1.12);
      this.treeDummy.updateMatrix();
      crowns.setMatrixAt(i, this.treeDummy.matrix);

      this.treeDummy.position.set(tr.x + Math.sin(i) * 0.8 * tr.sc, tr.y + 5.2 * tr.sc, tr.z + Math.cos(i) * 0.8 * tr.sc);
      this.treeDummy.scale.set(tr.sc * 0.72, tr.sc * 0.72, tr.sc * 0.72);
      this.treeDummy.updateMatrix();
      crownsUpper.setMatrixAt(i, this.treeDummy.matrix);

      this.circleColliders.push({ x: tr.x, z: tr.z, r: 0.45 * tr.sc, treeIdx: i });
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    crownsUpper.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    crownsUpper.computeBoundingSphere();
    this.treeTrunksInst = trunks;
    this.treeCrownsInst = crowns;
    this.treeUpperInst = crownsUpper;
    this.scene.add(trunks, crowns, crownsUpper);

    // 2) Dense Village & Field-Border Bushes (кущі — нерегулярні скупчення)
    const bushGeo = new THREE.DodecahedronGeometry(0.68, 0);
    const bushMat = new THREE.MeshStandardMaterial({
      color: this.season === 'autumn' ? 0x6f7a32 : 0x365f2b,
      roughness: 0.94,
    });
    this.bushMat = bushMat;
    const bushCoords: [number, number, number][] = [];
    for (let i = 0; i < 420; i++) {
      const bx = i < 140 ? (Math.random() - 0.5) * 300 : (Math.random() - 0.5) * 2100;
      const bz = i < 140 ? -240 + Math.random() * 340 : -2600 + Math.random() * 3000;
      if (Math.hypot(bx, bz) < 28) continue;
      bushCoords.push([bx, bz, 0.7 + Math.random() * 0.75]);
    }
    const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCoords.length);
    bushes.castShadow = !this.isSoftwareGl;
    bushes.receiveShadow = true;
    const dummy = new THREE.Object3D();
    bushCoords.forEach(([bx, bz, sc], i) => {
      const by = getTerrainHeight(bx, bz);
      dummy.position.set(bx, by + 0.34 * sc, bz);
      dummy.scale.set(sc * 1.25, sc * 0.78, sc * 1.15);
      dummy.rotation.y = i * 1.1;
      dummy.updateMatrix();
      bushes.setMatrixAt(i, dummy.matrix);
    });
    bushes.instanceMatrix.needsUpdate = true;
    bushes.computeBoundingSphere();
    this.scene.add(bushes);

    // 2b) Wildflowers (степові польові квіти — 480 квітучих кущиків)
    const flowerGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, 480);
    const flowerColors = [new THREE.Color(0xfacc15), new THREE.Color(0xf472b6), new THREE.Color(0xa78bfa), new THREE.Color(0xfef08a), new THREE.Color(0xfb7185)];
    let fIdx = 0;
    for (let i = 0; i < 480; i++) {
      const fx = i < 200 ? (Math.random() - 0.5) * 260 : (Math.random() - 0.5) * 1800;
      const fz = i < 200 ? -240 + Math.random() * 340 : -2400 + Math.random() * 2800;
      if (Math.hypot(fx, fz) < 22) continue;
      const fy = getTerrainHeight(fx, fz);
      dummy.position.set(fx, fy + 0.22, fz);
      dummy.scale.set(1.2, 0.75, 1.2);
      dummy.rotation.y = i * 0.9;
      dummy.updateMatrix();
      flowerInst.setMatrixAt(fIdx, dummy.matrix);
      flowerInst.setColorAt(fIdx, flowerColors[i % flowerColors.length]);
      fIdx++;
    }
    flowerInst.count = fIdx;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    flowerInst.computeBoundingSphere();
    this.scene.add(flowerInst);

    // 2c) Grazing Pasture Herds & Pond Flocks (1020+ корів, овець, кіз, гусей, качок, курей)
    const herdBodyGeo = new THREE.BoxGeometry(0.95, 0.65, 1.45);
    const herdBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const herdInst = new THREE.InstancedMesh(herdBodyGeo, herdBodyMat, 1020);
    const herdTints = [
      new THREE.Color(0xf5f5f4), // sheep/goat/goose white
      new THREE.Color(0x78350f), // cow brown
      new THREE.Color(0x27272a), // cow/goat dark
      new THREE.Color(0xd97706), // chicken/duck ochre
      new THREE.Color(0x52525b), // wild goose grey
    ];
    let hCount = 0;
    const pastureCenters: [number, number][] = [
      [-140, 220], [160, 280], [-200, -450], [280, -350], [-420, -2800],
      [-45, 360], [-95, 560], [-1130, 560], [DYKYI_ISLAND.x, DYKYI_ISLAND.z], [85, -15], [1060, -3320],
      [460, 420], [-140, 760], [65, -960], [1900, -380], [-1780, -1040],
    ];
    for (let i = 0; i < 1020; i++) {
      const pc = pastureCenters[i % pastureCenters.length];
      const ang = (i * 2.399) % (Math.PI * 2);
      const rad = 18 + (i % 19) * 5.2;
      const ax = pc[0] + Math.cos(ang) * rad;
      const az = pc[1] + Math.sin(ang) * rad;
      const ay = Math.max(getTerrainHeight(ax, az), -0.08);
      const isBird = i % 3 === 0;
      dummy.position.set(ax, ay + (isBird ? 0.25 : 0.48), az);
      dummy.scale.set(isBird ? 0.42 : 0.95, isBird ? 0.45 : 0.95, isBird ? 0.48 : 0.95);
      dummy.rotation.y = (i * 1.3) % (Math.PI * 2);
      dummy.updateMatrix();
      herdInst.setMatrixAt(hCount, dummy.matrix);
      herdInst.setColorAt(hCount, herdTints[i % herdTints.length]);
      hCount++;
    }
    herdInst.count = hCount;
    herdInst.instanceMatrix.needsUpdate = true;
    if (herdInst.instanceColor) herdInst.instanceColor.needsUpdate = true;
    herdInst.computeBoundingSphere();
    this.scene.add(herdInst);

    // 3) Mowable Tall Meadow Grass (реалістичні кущики трави, що стоять рівно на поверхні)
    const grassGeo = (() => {
      const pos: number[] = [];
      const blades = [
        { ang: 0, w: 0.24, h: 0.72, tilt: 0.14 },
        { ang: Math.PI / 3, w: 0.22, h: 0.85, tilt: -0.12 },
        { ang: (Math.PI * 2) / 3, w: 0.24, h: 0.68, tilt: 0.15 },
      ];
      for (const b of blades) {
        const c = Math.cos(b.ang);
        const s = Math.sin(b.ang);
        const x1 = -c * b.w;
        const z1 = -s * b.w;
        const x2 = c * b.w;
        const z2 = s * b.w;
        const xt = -s * b.tilt;
        const zt = c * b.tilt;
        pos.push(x1, 0, z1, x2, 0, z2, xt, b.h, zt);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return g;
    })();
    const grassMat = new THREE.MeshStandardMaterial({
      color: this.season === 'autumn' ? 0x999142 : 0x568232,
      roughness: 0.94,
      side: THREE.DoubleSide,
    });
    this.grassMat = grassMat;
    this.mowablePatches = [];
    for (let i = 0; i < 950; i++) {
      const gx = i < 550 ? -150 + Math.random() * 300 : -450 + Math.random() * 900;
      const gz = i < 550 ? -180 + Math.random() * 280 : -650 + Math.random() * 850;
      if (Math.abs(gx) < 22 && gz > -26 && gz < 26) continue;
      if (Math.hypot(gx - 85, gz + 15) < 58) continue;
      const gy = getTerrainHeight(gx, gz);
      this.mowablePatches.push({
        x: gx,
        z: gz,
        y: gy,
        rotY: Math.random() * Math.PI * 2,
        scale: 0.8 + Math.random() * 0.55,
        cut: false,
      });
    }
    this.grassInstanced = new THREE.InstancedMesh(grassGeo, grassMat, this.mowablePatches.length);
    this.grassInstanced.receiveShadow = true;
    this.grassInstanced.frustumCulled = false;
    this.mowablePatches.forEach((p, i) => {
      this.grassDummy.position.set(p.x, p.y - 0.02, p.z);
      this.grassDummy.scale.set(p.scale, p.scale, p.scale);
      this.grassDummy.rotation.y = p.rotY;
      this.grassDummy.updateMatrix();
      this.grassInstanced!.setMatrixAt(i, this.grassDummy.matrix);
    });
    this.grassInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.grassInstanced);

    // Mushroom & Berry foraging spot in the nearby forest
    const fy = getTerrainHeight(-135, 75);
    this.interactables.push({
      pos: new THREE.Vector3(-135, fy + 1, 75),
      radius: 6,
      type: 'forage_forest',
      id: 'forest_mushrooms',
      label: '[E] Зібрати гриби та лісові ягоди / Полювання',
    });
  }

  private buildParticles() {
    // Dust particles for driving on dirt roads / fields
    const dustCount = 120;
    this.dustPositions = new Float32Array(dustCount * 3);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    this.dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0xa89478, size: 1.1, transparent: true, opacity: 0.42, depthWrite: false })
    );
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);

    // Weather particles (rain / snow)
    const wCount = 500;
    this.weatherPositions = new Float32Array(wCount * 3);
    for (let i = 0; i < wCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 60;
      this.weatherPositions[i * 3 + 1] = Math.random() * 25;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.weatherPoints = new THREE.Points(
      wGeo,
      new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.18, transparent: true, opacity: 0.65 })
    );
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);
  }

  /**
   * Exact barycentric elevation sampler over the rendered 320x320 ground mesh triangles
   * so roads, vehicles, and players match the visible 3D polygons identically (zero hover/sinking).
   */
  private getRenderedTerrainHeight(x: number, z: number): number {
    const heights = this.groundHeights;
    if (!heights) return getTerrainHeight(x, z);
    const half = this.groundSize / 2;
    const segs = this.groundSegs;
    const cell = this.groundSize / segs;
    const fx = THREE.MathUtils.clamp((x + half) / cell, 0, segs - 0.0001);
    const fz = THREE.MathUtils.clamp((z + half) / cell, 0, segs - 0.0001);
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    const stride = segs + 1;
    const hTL = heights[iz * stride + ix];
    const hTR = heights[iz * stride + ix + 1];
    const hBL = heights[(iz + 1) * stride + ix];
    const hBR = heights[(iz + 1) * stride + ix + 1];
    // Three.js PlaneGeometry splits each quad along the diagonal (TR -> BL)
    if (tx + tz <= 1) {
      return hTL + tx * (hTR - hTL) + tz * (hBL - hTL);
    }
    return hBR + (1 - tx) * (hBL - hBR) + (1 - tz) * (hTR - hBR);
  }

  private getDriveableSurfaceY(x: number, z: number): number {
    let y = this.getRenderedTerrainHeight(x, z);
    // Андріївка bridge deck over Інгулець river (x=2165, z=-425)
    if (Math.abs(x - 2165) < 28 && Math.abs(z + 425) < 6.5) {
      const ramp = Math.min(1, Math.max(0, (28 - Math.abs(x - 2165)) / 6));
      y = Math.max(y, THREE.MathUtils.lerp(y, 1.82, ramp));
    }
    // Deep quarry pit goes down to -42m: NEVER clamp to -0.35m or vehicles fly over the pit!
    return Math.max(y, -55);
  }

  public syncVehicles(rawList: VehicleInstance[]) {
    for (const raw of rawList) {
      const v = ensureVehicleMaintenance(raw);
      v.implementLowered = v.implementLowered ?? false;
      v.implementActive = v.implementActive ?? false;
      v.hopperOpen = v.hopperOpen ?? false;
      v.augerExtended = v.augerExtended ?? false;
      v.unloadingActive = v.unloadingActive ?? false;
      v.dirt = v.dirt ?? 0.28;
      if (!this.vehicles.has(v.uid)) {
        const spec = VEHICLE_CATALOG.find((s) => s.id === v.specId);
        if (!spec) continue;
        const group = buildVehicleModel(spec);
        const gy = this.getDriveableSurfaceY(v.x, v.z);
        group.position.set(v.x, gy, v.z);
        group.rotation.y = v.rotationY;
        this.applyVehicleVisualTuning(group, v);
        this.scene.add(group);
        const warmupTotal = ['tractor', 'truck', 'combine'].includes(spec.category) ? 20 : 15;
        this.vehicles.set(v.uid, {
          instance: v,
          group,
          speed: 0,
          rpm: getVehicleRpmRange(spec).idleRpm,
          gear: 0,
          autoGear: 'N',
          steerAngle: 0,
          stalled: false,
          wheelSpin: 0,
          headerAnim: v.implementLowered ? 1 : 0,
          hopperAnim: v.hopperOpen ? 1 : 0,
          augerAnim: v.augerExtended ? 1 : 0,
          impLiftAnim: v.implementLowered ? 1 : 0,
          unloadAccum: 0,
          warmupRemaining: warmupTotal,
          warmupTotal,
          warmupAnnounced: false,
          leftBlinker: false,
          rightBlinker: false,
          hazardLights: false,
          wheelSlip: false,
          overheatAnnounced: false,
          kmAccum: 0,
          velY: 0,
          accOn: false,
          cabinLightOn: false,
          wipersOn: false,
          carWindowOpen: false,
          wiperPhase: 0,
          carWindowAnim: 0,
          hiredWorkerActive: false,
          hiredWorkerFieldId: null,
          hiredWorkerRowOffset: 0,
          hiredWorkerDir: 1,
          hiredWorkerPayAccum: 0,
        });
      } else {
        const rt = this.vehicles.get(v.uid)!;
        const prev = rt.instance;
        v.cargoFill = prev.cargoFill;
        v.cargoCrop = prev.cargoCrop;
        v.attachedImplementUid = prev.attachedImplementUid;
        v.attachedHeaderUid = prev.attachedHeaderUid;
        v.implementLowered = prev.implementLowered;
        v.implementActive = prev.implementActive;
        v.hopperOpen = prev.hopperOpen;
        v.augerExtended = prev.augerExtended;
        v.unloadingActive = prev.unloadingActive;
        v.dirt = prev.dirt ?? v.dirt ?? 0.28;
        v.engineTemp = prev.engineTemp ?? v.engineTemp;
        v.driveMode = prev.driveMode ?? v.driveMode;
        v.difflock = prev.difflock ?? v.difflock;
        v.engineOn = prev.engineOn;
        if (v.fuel <= prev.fuel) {
          v.fuel = prev.fuel;
        }
        const lastBat = this.lastSyncedVehicleBattery[v.uid];
        if (lastBat !== undefined && v.parts.battery.health <= lastBat && prev.parts.battery.health < v.parts.battery.health) {
          v.parts.battery.health = prev.parts.battery.health;
        }
        this.lastSyncedVehicleBattery[v.uid] = Math.round(v.parts.battery.health);
        rt.instance = v;
        this.applyVehicleVisualTuning(rt.group, v);
        const hoodPivot = rt.group.userData.hoodPivot as THREE.Group | undefined;
        if (hoodPivot) {
          hoodPivot.rotation.x = v.hoodOpen ? -0.95 : 0;
        }
      }
    }

    // Snap any attached headers/implements onto parked combines & tractors immediately
    for (const rt of this.vehicles.values()) {
      rt.group.updateMatrixWorld(true);
      if (rt.instance.attachedHeaderUid) {
        const hdrRt = this.vehicles.get(rt.instance.attachedHeaderUid);
        const headerPivot = rt.group.userData.headerPivot as THREE.Group | undefined;
        if (hdrRt && headerPivot) {
          headerPivot.rotation.x = rt.instance.implementLowered ? 0.04 : -0.24;
          headerPivot.updateMatrixWorld(true);
          _v1.set(0, -0.35, 1.38).applyMatrix4(headerPivot.matrixWorld);
          headerPivot.getWorldQuaternion(_q1);
          hdrRt.group.position.copy(_v1);
          hdrRt.group.quaternion.copy(_q1);
          hdrRt.instance.x = hdrRt.group.position.x;
          hdrRt.instance.z = hdrRt.group.position.z;
        }
      }
    }
  }

  private applyVehicleVisualTuning(group: THREE.Group, v: VehicleInstance) {
    const primaryMat = group.userData.primaryMat as THREE.MeshPhysicalMaterial | undefined;
    const paintedRimMat = group.userData.paintedRimMat as THREE.MeshPhysicalMaterial | undefined;
    const baseHex = v.customColor || (group.userData.basePrimaryColor as string | undefined);
    const dirt = THREE.MathUtils.clamp(v.dirt ?? 0, 0, 1);
    if (baseHex && (primaryMat || paintedRimMat)) {
      _cClean.set(baseHex).lerp(_cMud, dirt * 0.44);
      if (primaryMat) {
        primaryMat.color.copy(_cClean);
        primaryMat.roughness = 0.36 + dirt * 0.54;
        primaryMat.clearcoat = Math.max(0.04, 0.68 - dirt * 0.62);
      }
      if (paintedRimMat) {
        paintedRimMat.color.copy(_cClean);
        paintedRimMat.roughness = 0.42 + dirt * 0.5;
        paintedRimMat.clearcoat = Math.max(0.04, 0.58 - dirt * 0.54);
      }
    }
    const mods = v.mods || [];
    const dualWheels = group.userData.modDualWheels as THREE.Object3D[] | undefined;
    dualWheels?.forEach((o) => { o.visible = mods.includes('twin_wheels'); });
    const ledBars = group.userData.modLedLightbars as THREE.Object3D[] | undefined;
    ledBars?.forEach((o) => { o.visible = mods.includes('led_worklights'); });
    const beacons = group.userData.modBeacons as THREE.Object3D[] | undefined;
    beacons?.forEach((o) => { o.visible = mods.includes('beacon_light'); });
    const frontWeights = group.userData.modFrontWeights as THREE.Object3D[] | undefined;
    frontWeights?.forEach((o) => { o.visible = mods.includes('front_weights'); });
    const extraTanks = group.userData.modExtraTanks as THREE.Object3D[] | undefined;
    extraTanks?.forEach((o) => { o.visible = mods.includes('extra_tank'); });

    const glassMat = group.userData.glassMat as THREE.MeshStandardMaterial | undefined;
    if (glassMat && typeof v.windowTint === 'number') {
      const tint = THREE.MathUtils.clamp(v.windowTint, 0, 1);
      glassMat.opacity = 0.28 + tint * 0.56;
      glassMat.color.setHex(tint > 0.5 ? 0x18181b : tint > 0.2 ? 0x334155 : 0xbae6fd);
    }
    const sidecarGroup = group.userData.sidecarGroup as THREE.Group | undefined;
    if (sidecarGroup) {
      sidecarGroup.visible = Boolean(v.sidecarAttached);
      const pGrp = group.userData.sidecarPassengerGroup as THREE.Object3D | undefined;
      const cGrp = group.userData.sidecarCargoGroup as THREE.Object3D | undefined;
      if (pGrp && cGrp) {
        const isCargo = v.sidecarMode === 'cargo';
        pGrp.visible = !isCargo;
        cGrp.visible = isCargo;
      }
    }
  }

  public setVehicleCustomColor(uid: string, hexColor: string) {
    const rt = this.vehicles.get(uid);
    if (!rt) return;
    rt.instance.customColor = hexColor;
    this.applyVehicleVisualTuning(rt.group, rt.instance);
  }

  public setVehicleWindowTint(uid: string, tint: number) {
    const rt = this.vehicles.get(uid);
    if (!rt) return;
    rt.instance.windowTint = THREE.MathUtils.clamp(tint, 0, 1);
    this.applyVehicleVisualTuning(rt.group, rt.instance);
  }

  public setVehicleEngineStage(uid: string, stage: 0 | 1 | 2) {
    const rt = this.vehicles.get(uid);
    if (!rt) return;
    rt.instance.engineStage = stage;
  }

  public setVehicleMods(
    uid: string,
    opts: {
      mods: VehicleModificationId[];
      engineStage?: 0 | 1 | 2;
      windowTint?: number;
      sidecarAttached?: boolean;
    }
  ) {
    const rt = this.vehicles.get(uid);
    if (!rt) return;
    rt.instance.mods = [...opts.mods];
    if (opts.engineStage !== undefined) rt.instance.engineStage = opts.engineStage;
    if (opts.windowTint !== undefined) rt.instance.windowTint = opts.windowTint;
    if (opts.sidecarAttached !== undefined) rt.instance.sidecarAttached = opts.sidecarAttached;
    this.applyVehicleVisualTuning(rt.group, rt.instance);
  }

  public toggleMotorcycleSidecar(uid: string): boolean {
    const rt = this.vehicles.get(uid);
    if (!rt) return false;
    rt.instance.sidecarAttached = !rt.instance.sidecarAttached;
    this.applyVehicleVisualTuning(rt.group, rt.instance);
    gameAudio.playRepairTool();
    return Boolean(rt.instance.sidecarAttached);
  }

  public toggleMotorcycleSidecarMode(uid: string): 'passenger' | 'cargo' {
    const rt = this.vehicles.get(uid);
    if (!rt) return 'passenger';
    rt.instance.sidecarMode = rt.instance.sidecarMode === 'cargo' ? 'passenger' : 'cargo';
    this.applyVehicleVisualTuning(rt.group, rt.instance);
    gameAudio.playRepairTool();
    return rt.instance.sidecarMode;
  }

  public syncToolState(opts: {
    toolBatteries: Record<string, number>;
    toolFuel: Record<string, number>;
    toolReverse: boolean;
    toolSpeedGear: 1 | 2;
    petrol2TMixLiters: number;
    chainsawSharpness: number;
    chainsawOil: number;
  }) {
    this.toolBatteries = opts.toolBatteries;
    this.toolFuel = opts.toolFuel;
    this.toolReverse = opts.toolReverse;
    this.toolSpeedGear = opts.toolSpeedGear;
    this.petrol2TMixLiters = opts.petrol2TMixLiters;
    this.chainsawSharpness = opts.chainsawSharpness;
    this.chainsawOil = opts.chainsawOil;
  }

  public toggleTaxiJob() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    const spec = rt ? VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId) : null;
    if (!spec?.supportsTaxi) {
      this.callbacks.onToast('Для таксі та перевезень пасажирів оберіть авто або мікроавтобус!');
      return;
    }
    if (this.taxiActive) {
      this.taxiActive = false;
      this.taxiTargetName = null;
      this.taxiTargetPos = null;
      this.taxiFare = 0;
      this.callbacks.onToast('Замовлення таксі скасовано.');
      return;
    }
    const candidates = VILLAGES.filter(
      (v) =>
        !v.isLandmark &&
        Math.hypot(v.x - this.playerPos.x, v.z - this.playerPos.z) > 250
    );
    const target = candidates[Math.floor(Math.random() * candidates.length)] || VILLAGES[0];
    const dist = Math.hypot(target.x - this.playerPos.x, target.z - this.playerPos.z);
    this.taxiActive = true;
    this.taxiTargetName = target.name;
    this.taxiTargetPos = { x: target.x, z: target.z };
    this.taxiFare = Math.round(350 + dist * 0.48);
    this.setGpsTarget({ x: target.x, z: target.z });
    this.callbacks.onToast(`Таксі: пасажир сів у салон! Довезіть у ${target.name} (+${this.taxiFare} ₴).`);
  }

  public syncFields(fields: FieldData[]) {
    for (const f of fields) {
      if (!this.fieldVisuals.has(f.id)) {
        const mat = new THREE.MeshStandardMaterial({ map: this.textures.soilBlack, roughness: 0.96 });
        const geo = new THREE.PlaneGeometry(f.width, f.depth, 10, 10);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          pos.setY(i, getTerrainHeight(f.x + pos.getX(i), f.z + pos.getZ(i)) + 0.05);
        }
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(f.x, 0, f.z);
        mesh.receiveShadow = true;
        this.scene.add(mesh);

        const fieldY = getTerrainHeight(f.x, f.z);
        const cropOverlay = new THREE.Mesh(
          new THREE.BoxGeometry(f.width - 1.5, 0.85, f.depth - 1.5),
          new THREE.MeshStandardMaterial({ color: 0xca9a2e, roughness: 0.9 })
        );
        cropOverlay.position.set(f.x, fieldY + 0.42, f.z);
        this.scene.add(cropOverlay);

        this.fieldVisuals.set(f.id, { field: f, mesh, cropOverlay });
      }
      const fv = this.fieldVisuals.get(f.id)!;
      fv.field = f;
      const mat = fv.mesh.material as THREE.MeshStandardMaterial;
      mat.map = f.state === 'plowed' || f.state === 'seeded' ? this.textures.soilPlowed : this.textures.soilBlack;
      mat.needsUpdate = true;

      const baseY = getTerrainHeight(f.x, f.z);
      if (f.state === 'growing' || f.state === 'ripe') {
        fv.cropOverlay.visible = true;
        const cropMat = fv.cropOverlay.material as THREE.MeshStandardMaterial;
        if (f.state === 'growing') {
          cropMat.color.setHex(0x4a7c32);
          fv.cropOverlay.scale.y = 0.45;
          fv.cropOverlay.position.y = baseY + 0.2;
        } else {
          const ripeHex =
            f.crop === 'sunflower' || f.crop === 'rapeseed'
              ? 0xeab308
              : f.crop === 'corn'
              ? 0xd97706
              : f.crop === 'buckwheat'
              ? 0xa16207
              : f.crop === 'hops'
              ? 0x3f6212
              : f.crop === 'sugar_beet' || f.crop === 'potato'
              ? 0x4d7c0f
              : 0xd4a93a;
          cropMat.color.setHex(ripeHex);
          fv.cropOverlay.scale.y = 1.0;
          fv.cropOverlay.position.y = baseY + 0.42;
        }
      } else {
        fv.cropOverlay.visible = false;
      }
    }
  }

  public syncAnimals(animals: AnimalData[]) {
    for (const a of animals) {
      if (!this.animalMeshes.has(a.id)) {
        const m = buildAnimalModel(a.kind);
        const ay = getTerrainHeight(a.x, a.z);
        m.position.set(a.x, ay, a.z);
        this.scene.add(m);
        this.animalMeshes.set(a.id, m);
        this.interactables.push({
          pos: new THREE.Vector3(a.x, ay + 0.6, a.z),
          radius: 3.0,
          type: 'animal',
          id: a.id,
          label: `[E] ${a.name} (${a.kind === 'dog' ? 'Погладити Тузика' : 'Догляд / Продукція'})`,
        });
      }
    }
  }

  public syncNPCs(npcs: NPCData[]) {
    const colors = [0x3b82f6, 0x16a34a, 0xd97706, 0x7c3aed];
    npcs.forEach((n, idx) => {
      if (!this.npcMeshes.has(n.id)) {
        const m = buildNPCModel(colors[idx % colors.length]);
        const ny = getTerrainHeight(n.x, n.z);
        m.position.set(n.x, ny, n.z);
        this.scene.add(m);
        this.npcMeshes.set(n.id, m);
        this.interactables.push({
          pos: new THREE.Vector3(n.x, ny + 1, n.z),
          radius: 3.4,
          type: 'npc',
          id: n.id,
          label: `[E] Поговорити: ${n.name} (${n.role})`,
        });
      }
    });
  }

  public updateShopVisual(state: string) {
    if (this.shopGroup) {
      this.scene.remove(this.shopGroup);
    }
    this.shopGroup = buildAbandonedShop(this.textures, state);
    this.shopGroup.position.set(36, getTerrainHeight(36, 30), 30);
    this.scene.add(this.shopGroup);
  }

  public setTimeScale(scale: number) {
    this.timeScale = Math.max(1, Math.min(120, scale || 30));
  }

  public setEnvironment(timeOfDay: number, season: Season, weather: WeatherType) {
    const seasonChanged = this.season !== season;
    this.timeOfDay = timeOfDay;
    this.season = season;
    this.weather = weather;
    if (seasonChanged && this.scene) {
      this.spawnSeasonalAiFarmers();
    }

    // Sun arc & seasonal elevation/warmth
    const seasonalElev = season === 'summer' ? 140 : season === 'spring' ? 128 : season === 'autumn' ? 115 : 92;
    const sunAngle = ((timeOfDay - 6) / 12) * Math.PI;
    const dayFactor = Math.max(0.06, Math.sin(sunAngle));
    const twilight = (timeOfDay >= 5.2 && timeOfDay < 7.5) || (timeOfDay > 17.5 && timeOfDay <= 20.5);
    this.sunLight.position.set(Math.cos(sunAngle) * 125, Math.max(10, Math.sin(sunAngle) * seasonalElev), 65);
    const weatherDim = weather === 'rain' || weather === 'fog' ? 0.62 : weather === 'cloudy' || weather === 'snow' ? 0.78 : 1.0;
    this.sunLight.intensity = dayFactor * 1.48 * weatherDim;
    this.sunLight.color.setHex(
      twilight ? 0xffbe7a : season === 'winter' ? 0xeef5ff : season === 'autumn' ? 0xffe4b8 : 0xfff3d6
    );
    this.hemiLight.intensity = 0.24 + dayFactor * 0.56 * (weather === 'fog' ? 0.85 : 1);

    // Sky, Atmospheric Dome & Fog color by time / season / weather
    const sky = new THREE.Color();
    const skyTop = new THREE.Color();
    if (timeOfDay < 5.5 || timeOfDay > 20.5) {
      sky.setHex(season === 'winter' ? 0x192436 : 0x0f172a);
      skyTop.setHex(0x060b16);
    } else if (twilight && weather !== 'rain' && weather !== 'fog') {
      sky.setHex(season === 'winter' ? 0x8fa3ba : 0xd9926c);
      skyTop.setHex(season === 'winter' ? 0x3b5375 : 0x365282);
    } else if (weather === 'rain' || weather === 'cloudy') {
      sky.setHex(season === 'winter' ? 0x9aa9bd : 0x8496a4);
      skyTop.setHex(season === 'winter' ? 0x627387 : 0x526575);
    } else if (weather === 'fog') {
      sky.setHex(0xb8c2cb);
      skyTop.setHex(0x8fa0b0);
    } else if (season === 'winter') {
      sky.setHex(0xcbe0f0);
      skyTop.setHex(0x5b89b8);
    } else if (season === 'autumn') {
      sky.setHex(0xa8c4d8);
      skyTop.setHex(0x3a6ea5);
    } else if (season === 'spring') {
      sky.setHex(0x98cef0);
      skyTop.setHex(0x2a76bd);
    } else {
      sky.setHex(0x88c3ed);
      skyTop.setHex(0x216bb5);
    }
    this.scene.background = sky;
    if (this.skyUniforms) {
      this.skyUniforms.uTopColor.value.copy(skyTop);
      this.skyUniforms.uHorizonColor.value.copy(sky);
      this.skyUniforms.uSunColor.value.copy(this.sunLight.color);
      this.skyUniforms.uSunDir.value
        .set(Math.cos(sunAngle) * 125, Math.max(8, Math.sin(sunAngle) * seasonalElev), 65)
        .normalize();
      this.skyUniforms.uCloudCover.value =
        weather === 'rain' || weather === 'fog' ? 0.92 : weather === 'cloudy' || weather === 'snow' ? 0.72 : 0.25;
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(sky);
      this.scene.fog.density =
        weather === 'fog'
          ? 0.0092
          : weather === 'rain' || weather === 'snow'
          ? 0.0032
          : weather === 'cloudy'
          ? 0.0017
          : 0.00095;
    }

    // 4-Season Palette: Ground texture, Trees, Bushes, Grass & Water
    if (season === 'winter') {
      if (this.groundMat.map !== this.textures.winterSnow) {
        this.groundMat.map = this.textures.winterSnow;
        this.groundMat.needsUpdate = true;
      }
      this.groundMat.color.setHex(0xffffff);
      this.treeCrownMat?.color.setHex(0xd6e0ec);
      this.treeSubCrownMat?.color.setHex(0xa8b8cc);
      this.bushMat?.color.setHex(0xb0bece);
      this.grassMat?.color.setHex(0xdce6f0);
      this.waterMat?.color.setHex(0x638599);
    } else if (season === 'autumn') {
      if (this.groundMat.map !== this.textures.autumnGrass) {
        this.groundMat.map = this.textures.autumnGrass;
        this.groundMat.needsUpdate = true;
      }
      this.groundMat.color.setHex(0xffffff);
      this.treeCrownMat?.color.setHex(0xc26d24);
      this.treeSubCrownMat?.color.setHex(0xd99b26);
      this.bushMat?.color.setHex(0x7c7b2c);
      this.grassMat?.color.setHex(0xa6943f);
      this.waterMat?.color.setHex(0x285666);
    } else if (season === 'summer') {
      if (this.groundMat.map !== this.textures.meadowGrass) {
        this.groundMat.map = this.textures.meadowGrass;
        this.groundMat.needsUpdate = true;
      }
      this.groundMat.color.setHex(0xffffff);
      this.treeCrownMat?.color.setHex(0x345e27);
      this.treeSubCrownMat?.color.setHex(0x294d20);
      this.bushMat?.color.setHex(0x335927);
      this.grassMat?.color.setHex(0x568232);
      this.waterMat?.color.setHex(0x265e70);
    } else {
      // spring
      if (this.groundMat.map !== this.textures.springGrass) {
        this.groundMat.map = this.textures.springGrass;
        this.groundMat.needsUpdate = true;
      }
      this.groundMat.color.setHex(0xffffff);
      this.treeCrownMat?.color.setHex(0x4f8e38);
      this.treeSubCrownMat?.color.setHex(0x41782e);
      this.bushMat?.color.setHex(0x478031);
      this.grassMat?.color.setHex(0x639e3e);
      this.waterMat?.color.setHex(0x2b6e82);
    }

    // Dynamic wind strength for hunting & precipitation
    this.scopeWindMs =
      weather === 'windy' ? 6.4 : weather === 'rain' || weather === 'snow' ? 4.1 : weather === 'fog' ? 0.9 : 2.1;

    // Weather particles: Snow, Rain, or Windy Autumn Leaves / Winter Drift
    const isSnow = weather === 'snow' || (season === 'winter' && weather === 'rain');
    const isWindyLeaves = weather === 'windy' && season === 'autumn';
    const isWindySnow = weather === 'windy' && season === 'winter';
    const showWeather = isSnow || weather === 'rain' || isWindyLeaves || isWindySnow;
    this.weatherPoints.visible = showWeather;
    const wMat = this.weatherPoints.material as THREE.PointsMaterial;
    if (isWindyLeaves) {
      wMat.color.setHex(0xd97706);
      wMat.size = 0.28;
    } else if (isSnow || isWindySnow) {
      wMat.color.setHex(0xf1f5f9);
      wMat.size = isWindySnow ? 0.26 : 0.36;
    } else {
      wMat.color.setHex(0xbae6fd);
      wMat.size = 0.17;
    }
  }

  public setGraphicsSettings(next: GraphicsSettings) {
    const prevDlss = this.graphics.dlssLevel ?? 0;
    const nextDlss = next.dlssLevel ?? 0;
    this.graphics = { ...next };
    if (prevDlss !== nextDlss) {
      this.dlssDynScale = 1.0;
    }
    this.applyResolutionScale();
    this.syncDlssPass();
    this.camera.far = next.drawDistance;
    this.camera.updateProjectionMatrix();
    if (this.skyDome) {
      this.skyDome.scale.setScalar(next.drawDistance * 0.92);
    }

    const enableShadow = !this.isSoftwareGl && next.shadowQuality !== 'off';
    this.renderer.shadowMap.enabled = enableShadow;
    this.sunLight.castShadow = enableShadow;
    const capForDlss = nextDlss >= 5 ? 1024 : nextDlss >= 3 ? 2048 : 4096;
    const effShadowSize = Math.min(
      capForDlss,
      this.isMobileGpu ? Math.min(2048, next.shadowResolution) : next.shadowResolution
    );
    if (this.sunLight.shadow.mapSize.width !== effShadowSize) {
      this.sunLight.shadow.mapSize.set(effShadowSize, effShadowSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
    this.sunLight.shadow.needsUpdate = true;
  }

  private getActiveDlssLevel(): DlssLevel {
    return (this.graphics.dlssLevel ?? 0) as DlssLevel;
  }

  private getEffectiveDlssScale(): number {
    const lvl = this.getActiveDlssLevel();
    const profile = DLSS_PROFILES[lvl] || DLSS_PROFILES[0];
    const auto120 = Boolean(this.graphics.auto120Fps);
    const baseScale = lvl > 0 ? profile.scale : auto120 ? 0.9 : 1.0;
    return Math.max(0.32, Math.min(1.0, baseScale * this.dlssDynScale));
  }

  private syncDlssPass() {
    if (!this.renderer || this.isSoftwareGl) return;
    const lvl = this.getActiveDlssLevel();
    const wantUpscale = lvl > 0 || Boolean(this.graphics.auto120Fps);
    if (!wantUpscale) {
      if (this.dlssTarget) {
        this.dlssTarget.dispose();
        this.dlssTarget = null;
      }
      this.dlssTargetW = 0;
      this.dlssTargetH = 0;
      return;
    }

    if (!this.dlssScene || !this.dlssCamera || !this.dlssMat) {
      this.dlssScene = new THREE.Scene();
      this.dlssCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.dlssQuadGeo = new THREE.PlaneGeometry(2, 2);
      this.dlssMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          tDiffuse: { value: null },
          uTexelSize: { value: new THREE.Vector2(1 / 640, 1 / 360) },
          uSharpness: { value: 0.6 },
          uExposure: { value: this.renderer.toneMappingExposure || 1.12 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform vec2 uTexelSize;
          uniform float uSharpness;
          uniform float uExposure;
          varying vec2 vUv;

          // ACES Filmic approximation matching Three.js tone mapping
          vec3 acesFilm(vec3 x) {
            const float a = 2.51;
            const float b = 0.03;
            const float c = 2.43;
            const float d = 0.59;
            const float e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
          }

          vec3 linearToSrgb(vec3 c) {
            return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
          }

          void main() {
            // 5-tap AMD FidelityFX CAS-inspired Contrast-Adaptive Sharpening + upscale
            vec3 c = texture2D(tDiffuse, vUv).rgb;
            vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, -uTexelSize.y)).rgb;
            vec3 s = texture2D(tDiffuse, vUv + vec2(0.0, uTexelSize.y)).rgb;
            vec3 e = texture2D(tDiffuse, vUv + vec2(uTexelSize.x, 0.0)).rgb;
            vec3 w = texture2D(tDiffuse, vUv + vec2(-uTexelSize.x, 0.0)).rgb;

            vec3 minRGB = min(min(min(n, s), min(e, w)), c);
            vec3 maxRGB = max(max(max(n, s), max(e, w)), c);

            vec3 amp = clamp(min(minRGB, 2.0 - maxRGB) / max(maxRGB, vec3(0.0001)), 0.0, 1.0);
            amp = sqrt(amp);
            float peak = -mix(0.08, 0.22, clamp(uSharpness, 0.0, 1.0));
            vec3 weight = amp * peak;

            vec3 sharpened = (c + (n + s + e + w) * weight) / max(vec3(0.0001), vec3(1.0) + 4.0 * weight);
            vec3 col = clamp(sharpened, 0.0, 16.0);
            col = acesFilm(col * uExposure);
            col = linearToSrgb(col);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });
      const quad = new THREE.Mesh(this.dlssQuadGeo, this.dlssMat);
      this.dlssScene.add(quad);
    }

    const cw = Math.max(160, this.container.clientWidth || window.innerWidth);
    const ch = Math.max(120, this.container.clientHeight || window.innerHeight);
    const baseDpr = Math.min(window.devicePixelRatio || 1, this.isMobileGpu ? 1.5 : 2.0);
    const effScale = this.getEffectiveDlssScale();
    const tw = Math.max(200, Math.round(cw * baseDpr * effScale));
    const th = Math.max(140, Math.round(ch * baseDpr * effScale));

    if (!this.dlssTarget || Math.abs(tw - this.dlssTargetW) > 4 || Math.abs(th - this.dlssTargetH) > 4) {
      if (this.dlssTarget) this.dlssTarget.dispose();
      const gl = this.renderer.getContext();
      const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      const supportsHalfFloat =
        isWebGL2 &&
        Boolean(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
      this.dlssTarget = new THREE.WebGLRenderTarget(tw, th, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false,
      });
      this.dlssTargetW = tw;
      this.dlssTargetH = th;
    }

    const profile = DLSS_PROFILES[lvl] || DLSS_PROFILES[0];
    this.dlssMat.uniforms.tDiffuse.value = this.dlssTarget.texture;
    this.dlssMat.uniforms.uTexelSize.value.set(1 / Math.max(1, this.dlssTargetW), 1 / Math.max(1, this.dlssTargetH));
    this.dlssMat.uniforms.uSharpness.value = lvl > 0 ? profile.sharpness : 0.35;
    this.dlssMat.uniforms.uExposure.value = this.renderer.toneMappingExposure || 1.12;
  }

  private applyResolutionScale() {
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
    // When DLSS CAS upscale pass is active, keep canvas output at crisp display ratio while dlssTarget scales internally
    if (this.getActiveDlssLevel() > 0 || this.graphics.auto120Fps) {
      this.renderer.setPixelRatio(Math.min(this.isMobileGpu ? 1.5 : 2.0, baseDpr));
      this.syncDlssPass();
      return;
    }
    if (this.isMobileGpu) {
      const mobileCap = this.graphics.preset === 'ULTRA' ? 1.28 : this.graphics.preset === 'HIGH' ? 1.12 : 1.0;
      const ratio = Math.max(0.55, Math.min(mobileCap, baseDpr * this.graphics.renderScale * this.mobileDynScale));
      this.renderer.setPixelRatio(ratio);
    } else {
      this.renderer.setPixelRatio(Math.max(0.5, Math.min(2.0, baseDpr * this.graphics.renderScale)));
    }
  }

  public setControlMode(mode: ControlMode) {
    this.controlMode = mode;
  }

  public setThrottleStyle(style: ThrottleStyle) {
    this.throttleStyle = style;
    this.input.throttleLever = 0;
  }

  public setKeyBindings(kb: KeyBindings) {
    this.keyBindings = { ...kb };
  }

  public setGpsTarget(target: { x: number; z: number } | null) {
    this.gpsTarget = target;
    if (target) {
      this.gpsMarker.visible = true;
      this.gpsMarker.position.set(target.x, 45, target.z);
    } else {
      this.gpsMarker.visible = false;
    }
  }

  public teleportPlayer(x: number, z: number) {
    const gy = getTerrainHeight(x, z);
    if (this.activeVehicleUid) {
      const rt = this.vehicles.get(this.activeVehicleUid);
      if (rt) {
        rt.instance.x = x;
        rt.instance.z = z;
        rt.speed = 0;
        rt.group.position.set(x, gy, z);
      }
    } else {
      this.playerPos.set(x, gy + 1.72, z);
    }
  }

  public toggleHouseDoor() {
    this.doorOpen = !this.doorOpen;
    gameAudio.playDoorCreak(this.doorOpen);
    this.callbacks.onToast(this.doorOpen ? 'Двері хати відчинено.' : 'Двері хати зачинено.');
  }

  public toggleHouseWindow() {
    this.windowOpen = !this.windowOpen;
    gameAudio.playDoorCreak(this.windowOpen);
    this.callbacks.onToast(this.windowOpen ? 'Вікно прочинено для провітрювання.' : 'Вікно зачинено.');
  }

  public toggleYardWicket() {
    this.wicketOpen = !this.wicketOpen;
    gameAudio.playDoorCreak(this.wicketOpen);
    this.callbacks.onToast(this.wicketOpen ? 'Калітку відчинено.' : 'Калітку зачинено.');
  }

  public toggleYardGate() {
    this.gateOpen = !this.gateOpen;
    gameAudio.playDoorCreak(this.gateOpen);
    this.callbacks.onToast(this.gateOpen ? 'Ворота двору відчинено.' : 'Ворота двору зачинено.');
  }

  public triggerStoveEffect() {
    this.stoveTimer = 5.0;
    gameAudio.playStoveCook();
  }

  private vehicleHasElectricWindows(spec: VehicleSpec | undefined): boolean {
    if (!spec) return false;
    return spec.category === 'car' || spec.category === 'truck' || Boolean(spec.supportsCombineComputer);
  }

  private vehicleHasPower(rt: VehicleRuntime): boolean {
    if (rt.instance.engineOn) return true;
    return rt.accOn && rt.instance.parts.battery.installed && rt.instance.parts.battery.health >= 5;
  }

  public toggleAccPower() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    if (rt.instance.engineOn) {
      this.callbacks.onToast('Двигун вже працює — уся електрика активна.');
      return;
    }
    if (!rt.accOn) {
      if (!rt.instance.parts.battery.installed || rt.instance.parts.battery.health < 5) {
        this.callbacks.onToast('АКБ розряджений! Замініть акумулятор у ТО/СТО [H].');
        return;
      }
      rt.accOn = true;
      gameAudio.playDoorCreak(true);
      this.callbacks.onToast('ACC увімкнено: працюють світло, фари, дворніки та електроскло (двигун вимкнений).');
    } else {
      rt.accOn = false;
      rt.cabinLightOn = false;
      rt.wipersOn = false;
      this.lightsOn = false;
      const mat = rt.group.userData.headlightMat as THREE.MeshStandardMaterial | undefined;
      if (mat) mat.emissiveIntensity = 0.1;
      if (this.cabinLightNode) this.cabinLightNode.intensity = 0;
      this.callbacks.onToast('ACC вимкнено: живлення 12В відключено.');
    }
  }

  public toggleCabinLight() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    if (!rt.cabinLightOn && !this.vehicleHasPower(rt)) {
      this.callbacks.onToast('Увімкніть ACC [Y] або заведіть двигун, щоб увімкнути світло в салоні!');
      return;
    }
    rt.cabinLightOn = !rt.cabinLightOn;
    if (!this.cabinLightNode) {
      this.cabinLightNode = new THREE.PointLight(0xffe7b8, 0, 6.5, 1.4);
      this.scene.add(this.cabinLightNode);
    }
    this.cabinLightNode.intensity = rt.cabinLightOn ? 2.4 : 0;
    this.callbacks.onToast(rt.cabinLightOn ? 'Світло в салоні увімкнено.' : 'Світло в салоні вимкнено.');
  }

  public toggleWipers() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (spec && (spec.category === 'moto' || spec.category === 'motoblock')) {
      this.callbacks.onToast('На цій техніці немає двірників.');
      return;
    }
    if (!rt.wipersOn && !this.vehicleHasPower(rt)) {
      this.callbacks.onToast('Увімкніть ACC [Y] або заведіть двигун, щоб увімкнути дворніки!');
      return;
    }
    rt.wipersOn = !rt.wipersOn;
    this.callbacks.onToast(rt.wipersOn ? 'Дворніки увімкнено.' : 'Дворніки вимкнено.');
  }

  public toggleCarWindow() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (!this.vehicleHasElectricWindows(spec)) {
      this.callbacks.onToast('Ця техніка не має електросклопідйомників.');
      return;
    }
    if (!this.vehicleHasPower(rt)) {
      this.callbacks.onToast('Увімкніть ACC [Y] або заведіть двигун, щоб відкрити електроскло!');
      return;
    }
    rt.carWindowOpen = !rt.carWindowOpen;
    gameAudio.playDoorCreak(rt.carWindowOpen);
    this.callbacks.onToast(rt.carWindowOpen ? 'Вікно опущено (електросклопідйомник).' : 'Вікно піднято.');
  }

  public toggleHeadlights() {
    if (this.activeVehicleUid) {
      const rt = this.vehicles.get(this.activeVehicleUid);
      if (rt && !this.lightsOn && !this.vehicleHasPower(rt)) {
        this.callbacks.onToast('Увімкніть ACC [Y] або заведіть двигун, щоб увімкнути фари!');
        return;
      }
      this.lightsOn = !this.lightsOn;
      const mat = rt?.group.userData.headlightMat as THREE.MeshStandardMaterial | undefined;
      if (mat) {
        const hasLed = Boolean(rt?.instance.mods?.includes('led_worklights'));
        mat.emissiveIntensity = this.lightsOn ? (hasLed ? 3.4 : 2.4) : 0.1;
      }
    } else {
      this.lightsOn = !this.lightsOn;
    }
    this.callbacks.onToast(this.lightsOn ? 'Фари увімкнено.' : 'Фари вимкнено.');
  }

  public switchVehicle(delta: number) {
    const drivables: string[] = [];
    for (const [uid, rt] of this.vehicles.entries()) {
      const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
      if (!spec || spec.category === 'implement') continue;
      if (!rt.instance.owned && !rt.instance.rented) continue;
      drivables.push(uid);
    }
    if (drivables.length === 0) return;

    const currentIdx = this.activeVehicleUid ? drivables.indexOf(this.activeVehicleUid) : -1;
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + delta + drivables.length) % drivables.length;
    const nextUid = drivables[nextIdx];

    if (this.activeVehicleUid) {
      const oldRt = this.vehicles.get(this.activeVehicleUid);
      if (oldRt) oldRt.speed = 0;
      gameAudio.stopEngineLoop();
    }

    this.setHoldingKolun(false);
    this.toggleRifle(false);
    this.equipPowerTool(null);
    this.activeVehicleUid = nextUid;
    this.vehicleLookYaw = 0;
    this.vehicleLookPitch = -0.06;
    this.input.throttleLever = 0;
    const rt = this.vehicles.get(nextUid)!;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (rt.instance.engineOn && spec) {
      gameAudio.startEngineLoop(spec.id, spec.category);
    }
    gameAudio.setCockpitMuffled(Boolean(this.cockpitView && spec && spec.category !== 'moto' && spec.category !== 'motoblock'));
    this.callbacks.onToast(`Перемкнено на: ${spec?.name || 'Техніка'}`);
  }

  public cutTreeByIndex(idx: number): boolean {
    const tr = this.cuttableTrees[idx];
    if (!tr || tr.cut || !this.treeTrunksInst || !this.treeCrownsInst || !this.treeUpperInst) return false;
    tr.cut = true;
    gameAudio.playTreeCut();

    // Turn tree trunk into a cut stump and clear foliage crowns
    this.treeDummy.position.set(tr.x, tr.y + 0.35 * tr.sc, tr.z);
    this.treeDummy.scale.set(tr.sc * 1.15, tr.sc * 0.22, tr.sc * 1.15);
    this.treeDummy.rotation.y = tr.rot;
    this.treeDummy.updateMatrix();
    this.treeTrunksInst.setMatrixAt(idx, this.treeDummy.matrix);

    this.treeDummy.position.set(tr.x, tr.y - 20, tr.z);
    this.treeDummy.scale.set(0, 0, 0);
    this.treeDummy.updateMatrix();
    this.treeCrownsInst.setMatrixAt(idx, this.treeDummy.matrix);
    this.treeUpperInst.setMatrixAt(idx, this.treeDummy.matrix);

    this.treeTrunksInst.instanceMatrix.needsUpdate = true;
    this.treeCrownsInst.instanceMatrix.needsUpdate = true;
    this.treeUpperInst.instanceMatrix.needsUpdate = true;
    return true;
  }

  public setIgnitionHolding(holding: boolean) {
    if (!this.activeVehicleUid) {
      this.ignitionHolding = false;
      this.ignitionHoldSec = 0;
      return;
    }
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;

    if (holding) {
      if (rt.instance.engineOn) {
        if (performance.now() - this.justStartedAtMs < 600) return;
        rt.instance.engineOn = false;
        this.ignitionHolding = false;
        this.ignitionHoldSec = 0;
        gameAudio.stopEngineLoop();
        this.callbacks.onToast('Двигун заглушено.');
        return;
      }
      if (!this.ignitionHolding) {
        if (rt.instance.fuel <= 0.05) {
          this.callbacks.onToast('Немає пального! Заправте машину.');
          return;
        }
        if (rt.instance.parts.battery.health < 5 || !rt.instance.parts.battery.installed) {
          this.callbacks.onToast('АКБ на техніці розрядився! Замініть акумулятор на новий в ТО/СТО [H].');
          return;
        }
        if (rt.instance.parts.engine.health < 10 || rt.instance.parts.electrics.health < 10) {
          this.callbacks.onToast('Двигун або електрика несправні! Відкрийте капот [H] і проведіть ремонт.');
          return;
        }
        if ((rt.instance.oilLevel ?? 80) < 8) {
          this.callbacks.onToast('Критично низький рівень масла! Долийте масло в ТО [H].');
          return;
        }
        const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
        this.ignitionNeedSec = spec && ['tractor', 'truck', 'combine'].includes(spec.category) ? 0.9 : 0.65;
        if (spec) gameAudio.playEngineStart(spec.id, spec.category);
      }
      this.ignitionHolding = true;
    } else {
      if (this.ignitionHolding && !rt.instance.engineOn) {
        this.callbacks.onToast('Утримуйте кнопку стартера ~1 сек до запуску двигуна!');
      }
      this.ignitionHolding = false;
      this.ignitionHoldSec = 0;
    }
  }

  public toggleVehicleIgnition() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    if (rt.instance.engineOn) {
      if (performance.now() - this.justStartedAtMs < 600) return;
      rt.instance.engineOn = false;
      gameAudio.stopEngineLoop();
      this.callbacks.onToast('Двигун заглушено.');
      return;
    }
    const parts = rt.instance.parts;
    if (rt.instance.fuel <= 0.05) {
      this.callbacks.onToast('Немає пального! Заправте машину.');
      return;
    }
    if (parts.battery.health < 5 || !parts.battery.installed) {
      this.callbacks.onToast('АКБ на техніці сів! Замініть акумулятор на новий у ТО/СТО [H].');
      return;
    }
    if (parts.engine.health < 10 || parts.electrics.health < 10) {
      this.callbacks.onToast('Двигун несправний! Відкрийте капот [H] і проведіть ремонт.');
      return;
    }
    if ((rt.instance.oilLevel ?? 80) < 8) {
      this.callbacks.onToast('Недостатній рівень масла! Долийте або замініть масло в ТО [H].');
      return;
    }
    rt.instance.engineOn = true;
    rt.accOn = true;
    rt.stalled = false;
    rt.overheatAnnounced = false;
    this.justStartedAtMs = performance.now();
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    const range = spec ? getVehicleRpmRange(spec) : { idleRpm: 800, maxRpm: 3500 };
    rt.rpm = range.idleRpm;
    if (spec) {
      gameAudio.playEngineStart(spec.id, spec.category);
      gameAudio.startEngineLoop(spec.id, spec.category);
    }
    if (rt.warmupRemaining > 0.25) {
      rt.warmupAnnounced = false;
      this.callbacks.onToast(
        `${spec?.name || 'Техніка'} заведена! Прогрів двигуна: ${Math.ceil(rt.warmupRemaining)} сек.`
      );
    } else {
      this.callbacks.onToast(`${spec?.name || 'Техніка'} заведена! Двигун прогрітий.`);
    }
  }

  public setAutoGear(mode: AutoGearMode) {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    if (rt.autoGear === mode) return;
    if ((mode === 'D' && rt.speed < -2.2) || (mode === 'R' && rt.speed > 2.2)) {
      this.callbacks.onToast('Пригальмуйте перед перемиканням D ↔ R!');
      return;
    }
    rt.autoGear = mode;
    if (mode === 'N') rt.gear = 0;
    else if (mode === 'R') rt.gear = -1;
    else rt.gear = Math.max(1, rt.gear);
    gameAudio.playGearShift();
    if (mode === 'R') {
      this.callbacks.onToast('АКПП: R (Задній хід) — тисніть Газ [W] назад, [S] — гальмо.');
    } else if (mode === 'D') {
      this.callbacks.onToast('АКПП: D (Драйв) — автомат сам перемикає передачі!');
    } else {
      this.callbacks.onToast('АКПП: N (Нейтраль).');
    }
  }

  public setDriveMode(mode: DriveMode) {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    const available = spec?.availableDriveModes ?? ['RWD'];
    if (!available.includes(mode)) return;
    rt.instance.driveMode = mode;
    gameAudio.playGearShift();
    const label = mode === '4x4' ? '4×4 (Повний привід)' : mode === 'FWD' ? 'Передній привід (FWD)' : 'Задній привід (RWD)';
    this.callbacks.onToast(`Привід увімкнено: ${label}`);
  }

  public cycleDriveMode() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    const available = spec?.availableDriveModes ?? ['RWD'];
    if (available.length <= 1) {
      this.callbacks.onToast('На цій техніці фіксований привід.');
      return;
    }
    const cur = rt.instance.driveMode && available.includes(rt.instance.driveMode) ? rt.instance.driveMode : available[0];
    const next = available[(available.indexOf(cur) + 1) % available.length];
    this.setDriveMode(next);
  }

  public toggleDifflock() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (!spec?.hasDifflock) {
      this.callbacks.onToast('Ця техніка не оснащена блокуванням диференціала (Diflock).');
      return;
    }
    rt.instance.difflock = !rt.instance.difflock;
    gameAudio.playGearShift();
    this.callbacks.onToast(
      rt.instance.difflock
        ? 'Diflock УВІМКНЕНО — максимальна прохідність по багнюці та снігу!'
        : 'Diflock ВИМКНЕНО — легше керування на поворотах.'
    );
  }

  public shiftGear(delta: number) {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (!spec) return;

    // Arcade Automatic Gearbox (D / N / R, no clutch)
    if (this.controlMode === 'arcade') {
      const order: AutoGearMode[] = spec.category === 'moto' && !spec.supportsSidecar ? ['N', 'D'] : ['R', 'N', 'D'];
      const curIdx = order.indexOf(rt.autoGear);
      const nextMode = order[Math.max(0, Math.min(order.length - 1, curIdx + delta))];
      if (nextMode && nextMode !== rt.autoGear) {
        this.setAutoGear(nextMode);
      }
      return;
    }

    const maxGear = spec.gears || 5;
    const minGear = spec.category === 'moto' && !spec.supportsSidecar ? 0 : -1;
    const next = Math.max(minGear, Math.min(maxGear, rt.gear + delta));
    if (next === rt.gear) return;

    // 3 realistic KPP validation systems in Simulator mode
    const clutchHeld =
      this.input.clutch ||
      this.keysDown.has(this.keyBindings.clutch) ||
      this.keysDown.has('ControlLeft');
    const absSpeed = Math.abs(rt.speed);

    if (spec.category === 'combine') {
      // Combine Hydrostatic Range (-1 R, 0 N, 1 Робота, 2 Транспорт)
      if (!rt.instance.engineOn && next !== 0) {
        this.callbacks.onToast('Для гідростатики комбайна спочатку запустіть двигун!');
        return;
      }
      if (((rt.gear >= 1 && next < 0) || (rt.gear < 0 && next >= 1)) && absSpeed > 1.0) {
        this.callbacks.onToast('Зупиніться перед реверсом ходу комбайна!');
        return;
      }
    } else if (spec.category === 'moto') {
      // Motorcycle sequential gearbox (1-N-2-3-4-5): clutch or stationary
      if (next === -1 && absSpeed > 0.8) {
        this.callbacks.onToast('Зупиніться для ввімкнення заднього ходу мотоцикла!');
        return;
      }
      if (rt.instance.engineOn && !clutchHeld && absSpeed < 0.8 && next !== 0 && rt.gear === 0) {
        this.callbacks.onToast('Витисніть зчеплення [Ctrl / Счеп.], щоб увімкнути передачу мотоцикла!');
        return;
      }
    } else {
      // Cars / Tractors / Trucks: clutch always works even under gas/motion! Only block bad shifts without clutch
      if (next === -1 && rt.speed > 1.6) {
        this.callbacks.onToast('Зупиніть машину перед увімкненням задньої передачі (R)!');
        return;
      }
      if (rt.instance.engineOn && !clutchHeld && next !== 0 && absSpeed > 2.2) {
        const maxSp = (spec.maxSpeedKmh / 3.6);
        const targetBand = maxSp * (Math.abs(next) / Math.max(1, maxGear));
        if (Math.abs(absSpeed - targetBand) > maxSp * 0.45) {
          this.callbacks.onToast('Витисніть зчеплення [Ctrl / Счеп.] для перемикання передачі на ходу!');
          return;
        }
      }
    }

    rt.gear = next;
    gameAudio.playGearShift();
  }

  public toggleLeftBlinker() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    rt.hazardLights = false;
    rt.leftBlinker = !rt.leftBlinker;
    if (rt.leftBlinker) rt.rightBlinker = false;
  }

  public toggleRightBlinker() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    rt.hazardLights = false;
    rt.rightBlinker = !rt.rightBlinker;
    if (rt.rightBlinker) rt.leftBlinker = false;
  }

  public toggleHazardLights() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    rt.hazardLights = !rt.hazardLights;
    if (rt.hazardLights) {
      rt.leftBlinker = false;
      rt.rightBlinker = false;
    }
  }

  public honkHorn() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    const spec = rt ? VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId) : null;
    const isHeavy = spec?.category === 'truck' || spec?.category === 'tractor' || spec?.category === 'combine';
    gameAudio.playHorn(isHeavy);
  }

  public activateWinch() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    if (!rt.instance.winchOwned) {
      this.callbacks.onToast('Лебідка не встановлена! Придбайте та встановіть її на СТО [H].');
      return;
    }
    const dir = rt.gear === -1 ? -1 : 1;
    rt.group.position.x += Math.sin(rt.group.rotation.y) * 5.2 * dir;
    rt.group.position.z += Math.cos(rt.group.rotation.y) * 5.2 * dir;
    rt.speed = dir * 3.5;
    rt.wheelSlip = false;
    gameAudio.playRepairTool();
    this.callbacks.onToast('Лебідка витягла техніку на 5 м!');
  }

  public startMotoRace() {
    if (!this.activeVehicleUid) {
      this.callbacks.onToast('Сідайте на мотоцикл, ендуро або мопед, щоб стартувати на мототреку!');
      return;
    }
    const rt = this.vehicles.get(this.activeVehicleUid);
    const spec = rt ? VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId) : null;
    if (spec?.category !== 'moto') {
      this.callbacks.onToast('Мотогонка тільки для мотоциклів, ендуро та мопедів!');
      return;
    }
    this.motoRaceActive = true;
    this.motoRaceTimeSec = 0;
    this.motoRaceCheckpoint = 1;
    const nextCp = this.motoCheckpoints[1];
    if (nextCp) this.setGpsTarget({ x: nextCp.x, z: nextCp.z });
    gameAudio.playHorn(false);
    this.callbacks.onToast('СТАРТ МОТОГОНКИ! Пройдіть усі 8 чекпоїнтів на максимальній швидкості!');
  }

  public toggleCameraView() {
    this.cockpitView = !this.cockpitView;
    const rt = this.activeVehicleUid ? this.vehicles.get(this.activeVehicleUid) : null;
    const spec = rt ? VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId) : null;
    gameAudio.setCockpitMuffled(Boolean(this.activeVehicleUid && this.cockpitView && spec && spec.category !== 'moto' && spec.category !== 'motoblock'));
  }

  public triggerEnterExit() {
    if (this.activeVehicleUid) {
      const rt = this.vehicles.get(this.activeVehicleUid);
      if (rt) {
        rt.speed = 0;
        const exitX = rt.group.position.x - Math.cos(rt.group.rotation.y) * 2.4;
        const exitZ = rt.group.position.z + Math.sin(rt.group.rotation.y) * 2.4;
        this.playerPos.set(exitX, this.getDriveableSurfaceY(exitX, exitZ) + 1.72, exitZ);
        gameAudio.stopEngineLoop();
        gameAudio.setCockpitMuffled(false);
      }
      this.activeVehicleUid = null;
      this.cabAimAction = null;
      this.cabAimLabel = null;
      return;
    }

    // Find closest drivable vehicle within 5.5m
    let bestUid: string | null = null;
    let bestDist = 5.5;
    for (const [uid, rt] of this.vehicles.entries()) {
      const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
      if (!spec || spec.category === 'implement') continue;
      if (!rt.instance.owned && !rt.instance.rented) continue;
      const dist = Math.hypot(rt.group.position.x - this.playerPos.x, rt.group.position.z - this.playerPos.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestUid = uid;
      }
    }

    if (bestUid) {
      this.setHoldingKolun(false);
      this.toggleRifle(false);
      this.equipPowerTool(null);
      this.activeVehicleUid = bestUid;
      this.vehicleLookYaw = 0;
      this.vehicleLookPitch = -0.06;
      this.input.throttleLever = 0;
      const rt = this.vehicles.get(bestUid)!;
      const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
      if (rt.instance.engineOn && spec) {
        gameAudio.startEngineLoop(spec.id, spec.category);
      }
      gameAudio.setCockpitMuffled(Boolean(this.cockpitView && spec && spec.category !== 'moto' && spec.category !== 'motoblock'));
      const modeHint =
        this.controlMode === 'simulator'
          ? 'Заведіть мотор кнопкою або [I], передачі [R]/[Z].'
          : this.throttleStyle === 'slider'
          ? 'Заведіть мотор кнопкою або [I], тяга повзунком або [W]/[S].'
          : 'Заведіть мотор кнопкою або [I], газ [W], гальмо [S].';
      this.callbacks.onToast(`Ви сіли в ${spec?.name}. ${modeHint}`);
    }
  }

  public triggerHitchImplement() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const vehSpec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);

    // Combines attach/detach detachable front headers ('header')!
    if (vehSpec?.category === 'combine') {
      if (rt.instance.attachedHeaderUid) {
        const hdr = this.vehicles.get(rt.instance.attachedHeaderUid);
        if (hdr) {
          const fx = rt.group.position.x + Math.sin(rt.group.rotation.y) * 4.5;
          const fz = rt.group.position.z + Math.cos(rt.group.rotation.y) * 4.5;
          hdr.group.position.set(fx, this.getDriveableSurfaceY(fx, fz), fz);
          hdr.group.rotation.set(0, rt.group.rotation.y, 0);
          hdr.instance.x = fx;
          hdr.instance.z = fz;
          hdr.instance.rotationY = rt.group.rotation.y;
        }
        rt.instance.attachedHeaderUid = null;
        rt.instance.implementLowered = false;
        rt.instance.implementActive = false;
        gameAudio.playGearShift();
        this.callbacks.onToast('Жатку відчеплено від комбайна.');
        return;
      }

      let bestHdr: VehicleRuntime | null = null;
      let bestDist = 11.5;
      for (const other of this.vehicles.values()) {
        const spec = VEHICLE_CATALOG.find((s) => s.id === other.instance.specId);
        if (spec?.category !== 'implement' || spec.implementKind !== 'header') continue;
        const d = Math.hypot(other.group.position.x - rt.group.position.x, other.group.position.z - rt.group.position.z);
        if (d < bestDist) {
          bestDist = d;
          bestHdr = other;
        }
      }
      if (bestHdr) {
        rt.instance.attachedHeaderUid = bestHdr.instance.uid;
        const hSpec = VEHICLE_CATALOG.find((s) => s.id === bestHdr!.instance.specId);
        gameAudio.playGearShift();
        this.callbacks.onToast(`Причеплено жатку: ${hSpec?.name}. Опустіть [B], увімкніть [V] і відкрийте бункер [U]!`);
      } else {
        this.callbacks.onToast('Поблизу немає жатки комбайна (підʼїдьте впритул до жатки).');
      }
      return;
    }

    if (rt.instance.attachedImplementUid) {
      rt.instance.attachedImplementUid = null;
      rt.instance.implementLowered = false;
      rt.instance.implementActive = false;
      gameAudio.playGearShift();
      this.callbacks.onToast('Обладнання відчеплено.');
      return;
    }

    let bestImp: VehicleRuntime | null = null;
    let bestDist = 7.5;
    for (const other of this.vehicles.values()) {
      const spec = VEHICLE_CATALOG.find((s) => s.id === other.instance.specId);
      if (spec?.category !== 'implement' || spec.implementKind === 'header') continue;
      const d = Math.hypot(other.group.position.x - rt.group.position.x, other.group.position.z - rt.group.position.z);
      if (d < bestDist) {
        bestDist = d;
        bestImp = other;
      }
    }
    if (bestImp) {
      rt.instance.attachedImplementUid = bestImp.instance.uid;
      const spec = VEHICLE_CATALOG.find((s) => s.id === bestImp!.instance.specId);
      gameAudio.playGearShift();
      this.callbacks.onToast(`Причеплено: ${spec?.name}. Спочатку опустіть [B], потім увімкніть [V]!`);
    } else {
      this.callbacks.onToast('Поблизу немає причіпного обладнання.');
    }
  }

  // FS20 Step 1: Lower / Raise header or attached implement
  public toggleImplementLower() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (spec?.category === 'combine' && !rt.instance.attachedHeaderUid) {
      this.callbacks.onToast('Спочатку причепіть жатку до комбайна [Q]!');
      return;
    }
    if (spec?.category === 'combine' || rt.instance.attachedImplementUid) {
      rt.instance.implementLowered = !rt.instance.implementLowered;
      gameAudio.playGearShift();
      if (rt.instance.implementLowered) {
        this.callbacks.onToast(
          rt.instance.implementActive
            ? 'Жатку / агрегат опущено — можна працювати!'
            : 'Опущено [B]! Тепер натисніть «Увімкнути» [V].'
        );
      } else {
        this.callbacks.onToast('Жатку / агрегат піднято.');
      }
    } else {
      this.callbacks.onToast('Спочатку причепіть агрегат [Q].');
    }
  }

  // FS20 Step 2: Turn On / Turn Off header reel or PTO
  public toggleImplementActive() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (spec?.category === 'combine' || rt.instance.attachedImplementUid) {
      rt.instance.implementActive = !rt.instance.implementActive;
      gameAudio.playGearShift();
      if (rt.instance.implementActive) {
        this.callbacks.onToast(
          rt.instance.implementLowered
            ? 'Агрегат увімкнено — робота активна!'
            : 'Агрегат увімкнено [V]! Опустіть його [B], щоб почати роботу.'
        );
      } else {
        this.callbacks.onToast('Агрегат вимкнено.');
      }
    } else {
      this.callbacks.onToast('Спочатку причепіть агрегат [Q].');
    }
  }

  // Combine Bunker Lid Open / Close (ДОН-1500, Нива, Колос, John Deere)
  public toggleCombineHopper() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (spec?.category !== 'combine') return;
    rt.instance.hopperOpen = !rt.instance.hopperOpen;
    gameAudio.playGearShift();
    this.callbacks.onToast(
      rt.instance.hopperOpen
        ? 'Бункер комбайна відкрито! Готовий до збору врожаю.'
        : 'Кришки бункера закрито.'
    );
  }

  // Combine Unloading Auger Pipe Extend / Fold
  public toggleCombineAuger() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (spec?.category !== 'combine') return;
    rt.instance.augerExtended = !rt.instance.augerExtended;
    if (!rt.instance.augerExtended && rt.instance.unloadingActive) {
      rt.instance.unloadingActive = false;
      if (rt.unloadAccum > 0.01) {
        this.callbacks.onInteract('combine_unload', `${rt.instance.cargoCrop || 'wheat'}:${rt.unloadAccum.toFixed(2)}`);
        rt.unloadAccum = 0;
      }
    }
    gameAudio.playGearShift();
    this.callbacks.onToast(
      rt.instance.augerExtended
        ? 'Розвантажувальний шнек висунуто! Натисніть «Висипати» [G].'
        : 'Шнек складено в транспортне положення.'
    );
  }

  // Combine Unloading Auger Start / Stop pouring wheat
  public toggleCombineUnload() {
    if (!this.activeVehicleUid) return;
    const rt = this.vehicles.get(this.activeVehicleUid);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
    if (spec?.category !== 'combine') return;
    if (!rt.instance.augerExtended) {
      this.callbacks.onToast('Спочатку висуньте розвантажувальний шнек [O]!');
      return;
    }
    if (!rt.instance.unloadingActive && rt.instance.cargoFill <= 0.01) {
      this.callbacks.onToast('Бункер порожній — намолотіть зерна на полі!');
      return;
    }
    rt.instance.unloadingActive = !rt.instance.unloadingActive;
    if (!rt.instance.unloadingActive && rt.unloadAccum > 0.01) {
      this.callbacks.onInteract('combine_unload', `${rt.instance.cargoCrop || 'wheat'}:${rt.unloadAccum.toFixed(2)}`);
      rt.unloadAccum = 0;
    }
    gameAudio.playGearShift();
    this.callbacks.onToast(
      rt.instance.unloadingActive ? 'Розвантаження зерна зі шнека запущено!' : 'Розвантаження зупинено.'
    );
  }

  public triggerImplementWork() {
    this.toggleImplementLower();
  }

  public getActiveVehicleUid(): string | null {
    return this.activeVehicleUid;
  }

  public getNearestVehicleUid(maxDist = 6): string | null {
    if (this.activeVehicleUid) return this.activeVehicleUid;
    let best: string | null = null;
    let dMin = maxDist;
    for (const [uid, rt] of this.vehicles.entries()) {
      const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
      if (spec?.category === 'implement') continue;
      const d = Math.hypot(rt.group.position.x - this.playerPos.x, rt.group.position.z - this.playerPos.z);
      if (d < dMin) {
        dMin = d;
        best = uid;
      }
    }
    return best;
  }

  private bindEvents() {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      this.keysDown.add(e.code);

      if (e.code === this.keyBindings.enterExit) this.triggerEnterExit();
      else if (e.code === this.keyBindings.ignition && !e.repeat) this.setIgnitionHolding(true);
      else if (e.code === 'KeyR' && !this.activeVehicleUid && this.holdingRifle) this.reloadRifle();
      else if (e.code === this.keyBindings.gearUp) this.shiftGear(1);
      else if (e.code === this.keyBindings.gearDown) this.shiftGear(-1);
      else if (e.code === this.keyBindings.cameraToggle) this.toggleCameraView();
      else if (e.code === this.keyBindings.implementHitch) this.triggerHitchImplement();
      else if (e.code === this.keyBindings.implementWork) this.toggleImplementLower();
      else if (e.code === 'KeyV') this.toggleImplementActive();
      else if (e.code === 'KeyU') this.toggleCombineHopper();
      else if (e.code === 'KeyO') this.toggleCombineAuger();
      else if (e.code === 'KeyG') this.toggleCombineUnload();
      else if (e.code === this.keyBindings.interact) this.handleInteractPress();
      else if (e.code === 'KeyL') this.toggleHeadlights();
      else if (e.code === 'KeyY' && this.activeVehicleUid) this.toggleAccPower();
      else if (e.code === 'KeyN' && this.activeVehicleUid) this.toggleWipers();
      else if (e.code === 'Period' && this.activeVehicleUid) this.toggleCarWindow();
      else if (e.code === 'Comma' && this.activeVehicleUid) this.toggleCabinLight();
      else if (e.code === 'BracketLeft') this.toggleLeftBlinker();
      else if (e.code === 'BracketRight') this.toggleRightBlinker();
      else if (e.code === 'Backslash') this.toggleHazardLights();
      else if (e.code === 'KeyK') this.honkHorn();
      else if (e.code === 'KeyT') this.activateWinch();
      else if (e.code === 'KeyX' && this.activeVehicleUid) this.cycleDriveMode();
      else if (e.code === 'KeyJ' && this.activeVehicleUid) this.toggleDifflock();
      else if (e.code === this.keyBindings.hoodRepair) {
        const uid = this.getNearestVehicleUid(6);
        if (uid) this.callbacks.onInteract('vehicle_repair', uid);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keysDown.delete(e.code);
      if (e.code === this.keyBindings.ignition) this.setIgnitionHolding(false);
    };

    const canvas = this.renderer.domElement;
    const applyLookDelta = (dx: number, dy: number, sens: number) => {
      const aimFactor = this.scopeZoom > 1 ? 0.35 : this.aiming ? 0.58 : 1.0;
      if (this.activeVehicleUid) {
        this.vehicleLookYaw -= dx * sens;
        if (this.cockpitView) {
          this.vehicleLookYaw = THREE.MathUtils.clamp(this.vehicleLookYaw, -2.05, 2.05);
        }
        this.vehicleLookPitch = THREE.MathUtils.clamp(this.vehicleLookPitch - dy * sens, -0.75, 0.65);
      } else {
        this.yaw -= dx * sens * aimFactor;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * aimFactor, -1.25, 1.25);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
      gameAudio.unlock();
      if (e.pointerType === 'mouse') {
        if (e.button === 2 && !this.activeVehicleUid && this.holdingRifle) {
          e.preventDefault();
          this.toggleAimOrOptic();
          return;
        }
        if (e.button === 0) {
          this.pointerDownAt = performance.now();
          this.pointerDragging = true;
          this.activeLookPointerId = e.pointerId;
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
          if (!this.activeVehicleUid && this.activePowerToolId && document.pointerLockElement === canvas) {
            this.setPowerToolHolding(true);
            return;
          }
          if (!this.activeVehicleUid && this.holdingRifle && document.pointerLockElement === canvas) {
            this.fireHuntingShot();
            return;
          }
          if (document.pointerLockElement !== canvas) {
            try {
              const p = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch {
              // ignore if pointer lock blocked by iframe
            }
          }
        }
      } else if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        this.pointerDragging = true;
        this.activeLookPointerId = e.pointerId;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === canvas) {
        applyLookDelta(e.movementX, e.movementY, 0.0023);
      } else if (this.pointerDragging && this.activeLookPointerId === e.pointerId) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        applyLookDelta(dx, dy, 0.0042);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button === 0) {
        if (!this.activeVehicleUid && this.powerToolHolding) {
          this.setPowerToolHolding(false);
        }
        if (
          !this.activeVehicleUid &&
          this.holdingRifle &&
          document.pointerLockElement !== canvas &&
          performance.now() - this.pointerDownAt < 210
        ) {
          this.fireHuntingShot();
        }
      }
      if (this.activeLookPointerId === e.pointerId) {
        this.pointerDragging = false;
        this.activeLookPointerId = null;
      }
    };
    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.syncDlssPass();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupListeners = () => {};

  public setHoldingKolun(hold: boolean) {
    this.holdingKolun = hold;
    this.kolunWindup = 0;
    this.kolunSwingTimer = 0;
    if (hold) {
      this.toggleRifle(false);
      this.equipPowerTool(null);
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // ignore
        }
      }
    }
    if (this.heldKolun) {
      this.heldKolun.visible = hold;
      this.heldKolun.position.set(0.36, -0.34, -0.56);
      this.heldKolun.rotation.set(-0.2, -0.08, 0.12);
    }
    if (this.stumpKolun) {
      this.stumpKolun.visible = !hold;
    }
  }

  public setAmmoReserve(amount: number) {
    this.ammoReserve = Math.max(0, Math.floor(amount));
  }

  private getEffectiveScope(): ScopeOptionId {
    const spec = HUNTING_RIFLES[this.rifleId];
    if (!spec.availableScopes.includes(this.equippedScope)) return 'iron';
    if (this.equippedScope !== 'iron' && spec.requiresDovetailMount && !(this.dovetailOwned && this.dovetailMounted)) {
      return 'iron';
    }
    return this.equippedScope;
  }

  public setHuntingWeapon(
    id: HuntingRifleId,
    scope: ScopeOptionId = 'iron',
    dovetailOwned = false,
    attachments?: { dovetailMounted?: boolean; suppressorMounted?: boolean; bipodMounted?: boolean }
  ) {
    this.rifleId = id;
    this.equippedScope = scope;
    this.dovetailOwned = dovetailOwned;
    if (attachments) {
      if (typeof attachments.dovetailMounted === 'boolean') this.dovetailMounted = attachments.dovetailMounted;
      if (typeof attachments.suppressorMounted === 'boolean') this.suppressorMounted = attachments.suppressorMounted;
      if (typeof attachments.bipodMounted === 'boolean') this.bipodMounted = attachments.bipodMounted;
    } else if (dovetailOwned) {
      this.dovetailMounted = true;
    }
    this.reloadTimer = 0;
    const spec = HUNTING_RIFLES[id];
    const effScope = this.getEffectiveScope();
    const wasVisible = this.heldRifle?.visible ?? false;
    if (this.heldRifle) {
      this.camera.remove(this.heldRifle);
    }
    this.heldRifle = buildHuntingRifleModel(id, {
      scope: effScope,
      dovetailMounted: Boolean(spec.requiresDovetailMount && this.dovetailOwned && this.dovetailMounted),
      suppressorMounted: this.suppressorMounted,
      bipodMounted: this.bipodMounted,
    });
    this.heldRifle.position.set(0.24, -0.22, -0.45);
    this.heldRifle.visible = wasVisible && this.scopeZoom === 1;
    this.camera.add(this.heldRifle);

    const allowedSteps = this.getAllowedZoomSteps();
    if (!allowedSteps.includes(this.scopeZoom)) {
      this.scopeZoom = 1;
      this.aiming = false;
      this.camera.fov = 72;
      this.camera.updateProjectionMatrix();
      if (this.heldRifle) this.heldRifle.visible = this.holdingRifle;
    }
  }

  public setHuntingRifle(id: HuntingRifleId) {
    this.setHuntingWeapon(id, this.equippedScope, this.dovetailOwned, {
      dovetailMounted: this.dovetailMounted,
      suppressorMounted: this.suppressorMounted,
      bipodMounted: this.bipodMounted,
    });
  }

  private getAllowedZoomSteps(): number[] {
    const spec = HUNTING_RIFLES[this.rifleId];
    const effScope = this.getEffectiveScope();
    if (effScope === 'iron' || effScope === 'holo') {
      return [1];
    }
    const maxAllowed = effScope === 'x12' ? 12 : effScope === 'x8' ? 8 : 4;
    return spec.zoomSteps.filter((z) => z === 1 || z <= maxAllowed);
  }

  public toggleRifle(force?: boolean) {
    if (this.activeVehicleUid) return;
    const next = typeof force === 'boolean' ? force : !this.holdingRifle;
    this.holdingRifle = next;
    this.reloadTimer = 0;
    if (next) {
      this.setHoldingKolun(false);
      this.equipPowerTool(null);
    } else {
      this.scopeZoom = 1;
      this.aiming = false;
      this.holdingBreath = false;
      this.camera.fov = 72;
      this.camera.updateProjectionMatrix();
    }
    if (this.heldRifle) {
      this.heldRifle.visible = next && this.scopeZoom === 1;
    }
  }

  public toggleAimOrOptic() {
    if (!this.holdingRifle || this.reloadTimer > 0) return;
    const effScope = this.getEffectiveScope();
    if (effScope === 'iron' || effScope === 'holo') {
      this.aiming = !this.aiming;
      this.scopeZoom = 1;
      return;
    }
    const steps = this.getAllowedZoomSteps();
    if (this.scopeZoom > 1 || this.aiming) {
      this.scopeZoom = 1;
      this.aiming = false;
    } else if (steps.length > 1) {
      this.scopeZoom = steps[1];
      this.aiming = true;
    } else {
      this.aiming = !this.aiming;
    }
    if (this.heldRifle) {
      this.heldRifle.visible = this.scopeZoom === 1;
    }
  }

  public cycleScopeZoom() {
    if (!this.holdingRifle || this.reloadTimer > 0) return;
    const effScope = this.getEffectiveScope();
    if (effScope === 'iron' || effScope === 'holo') {
      this.aiming = !this.aiming;
      this.scopeZoom = 1;
      return;
    }
    const steps = this.getAllowedZoomSteps();
    if (steps.length <= 1) {
      this.aiming = !this.aiming;
      return;
    }
    const curIdx = steps.indexOf(this.scopeZoom);
    const nextZoom = steps[(curIdx + 1) % steps.length] || 1;
    this.scopeZoom = nextZoom;
    this.aiming = nextZoom > 1;
    if (this.heldRifle) {
      this.heldRifle.visible = this.scopeZoom === 1;
    }
  }

  public reloadRifle() {
    if (!this.holdingRifle || this.reloadTimer > 0) return;
    const spec = HUNTING_RIFLES[this.rifleId];
    const current = this.magAmmo[this.rifleId] ?? 0;
    if (current >= spec.magSize) {
      this.callbacks.onToast('Магазин уже повний.');
      return;
    }
    if (this.ammoReserve <= 0) {
      gameAudio.playEmptyClick();
      this.callbacks.onToast('Немає набоїв у запасі! Купіть в Інвентарі [Tab] або Зброярні.');
      return;
    }
    this.scopeZoom = 1;
    this.aiming = false;
    this.reloadTotal = spec.reloadSec;
    this.reloadTimer = spec.reloadSec;
    if (this.heldRifle) this.heldRifle.visible = true;
    const sndKind =
      spec.fireMode === 'bow' ? 'bow' : spec.fireMode === 'double' ? 'double' : spec.fireMode === 'bolt' ? 'bolt' : 'mag';
    gameAudio.playReloadSound(sndKind);
  }

  public setBreathHold(active: boolean) {
    this.holdingBreath = active;
  }

  public fireHuntingShot() {
    if (!this.holdingRifle || this.reloadTimer > 0) return;
    const spec = HUNTING_RIFLES[this.rifleId];
    const loaded = this.magAmmo[this.rifleId] ?? 0;
    if (loaded <= 0) {
      gameAudio.playEmptyClick();
      if (this.ammoReserve > 0) {
        this.reloadRifle();
      } else {
        this.callbacks.onToast('Магазин порожній і запас набоїв вичерпано! Купіть набої в Інвентарі [Tab].');
      }
      return;
    }

    this.magAmmo[this.rifleId] = loaded - 1;
    if (this.rifleId === 'bow') {
      gameAudio.playBowShot();
    } else {
      gameAudio.playRifleShot(this.suppressorMounted);
    }
    const bipodMod = this.bipodMounted && (this.aiming || this.scopeZoom > 1) ? 0.55 : 1.0;
    this.rifleRecoil = spec.recoil * bipodMod;

    const aimMod = this.scopeZoom > 1 ? 0.45 : this.aiming ? 0.6 : 1.35;
    const swayAmt =
      (this.holdingBreath && this.breathHold > 0.1 ? 0.00035 : spec.baseSway * aimMod) * bipodMod;
    const rx = (Math.random() - 0.5) * swayAmt;
    const ry = (Math.random() - 0.5) * swayAmt;
    this.raycaster.setFromCamera(new THREE.Vector2(rx, ry), this.camera);

    let hitAnimal: (typeof this.wildAnimals)[number] | null = null;
    let hitInstAnimal: InstAnimalData | null = null;
    let bestDist = spec.maxRangeM / 1.4;
    let isVital = false;

    for (const wa of this.wildAnimals) {
      if (!wa.alive) continue;
      const hits = this.raycaster.intersectObject(wa.group, true);
      if (hits.length > 0 && hits[0].distance < bestDist) {
        bestDist = hits[0].distance;
        hitAnimal = wa;
        isVital = hits[0].object === wa.group.userData.headMesh;
      }
    }

    // Also test against the 1,080+ instanced wild animals (supports mid-air wingshooting on ducks!)
    const rayOrig = this.raycaster.ray.origin;
    const rayDir = this.raycaster.ray.direction;
    for (let i = 0; i < this.instAnimals.length; i++) {
      const ia = this.instAnimals[i];
      if (!ia.alive) continue;
      const approxDist = Math.hypot(ia.x - rayOrig.x, ia.z - rayOrig.z);
      if (approxDist > bestDist + 24) continue;
      const ay = (ia.isWater ? Math.max(getTerrainHeight(ia.x, ia.z), -0.18) : getTerrainHeight(ia.x, ia.z)) + (ia.alt || 0);
      _instRayVec.set(ia.x - rayOrig.x, ay + ia.bodyHeight - rayOrig.y, ia.z - rayOrig.z);
      const proj = _instRayVec.dot(rayDir);
      if (proj < 0 || proj >= bestDist) continue;
      const perpSq = _instRayVec.lengthSq() - proj * proj;
      if (perpSq <= ia.hitRadius * ia.hitRadius) {
        bestDist = proj;
        hitAnimal = null;
        hitInstAnimal = ia;
        const hx = ia.x + Math.sin(ia.yaw) * ia.headOffset;
        const hz = ia.z + Math.cos(ia.yaw) * ia.headOffset;
        _instRayVec.set(hx - rayOrig.x, ay + ia.bodyHeight * 1.25 - rayOrig.y, hz - rayOrig.z);
        const hp = _instRayVec.dot(rayDir);
        isVital = hp > 0 && (_instRayVec.lengthSq() - hp * hp) <= (ia.hitRadius * 0.45) ** 2;
      }
    }

    if (hitAnimal) {
      hitAnimal.alive = false;
      hitAnimal.respawnTimer = 99999; // stays down until player skins/loots it!
      const distM = Math.round(bestDist * 1.4);
      this.spawnLootCarcass(hitAnimal.species, hitAnimal.name, hitAnimal.x, hitAnimal.z, distM, isVital, hitAnimal);
    } else if (hitInstAnimal) {
      hitInstAnimal.alive = false;
      hitInstAnimal.respawnTimer = 99999; // stays down until player skins/loots it!
      const batch = this.instAnimalBatches.get(hitInstAnimal.species);
      if (batch) {
        this.writeInstAnimalTransform(batch, hitInstAnimal);
        batch.body.instanceMatrix.needsUpdate = true;
        batch.head.instanceMatrix.needsUpdate = true;
        if (batch.accent) batch.accent.instanceMatrix.needsUpdate = true;
        if (batch.wingL) batch.wingL.instanceMatrix.needsUpdate = true;
        if (batch.wingR) batch.wingR.instanceMatrix.needsUpdate = true;
      }
      const distM = Math.round(bestDist * 1.4);
      this.spawnLootCarcass(hitInstAnimal.species, hitInstAnimal.name, hitInstAnimal.x, hitInstAnimal.z, distM, isVital, undefined, hitInstAnimal);
    } else if (this.rifleId !== 'bow') {
      // Quiet bow or suppressed rifle reduces wildlife spook radius significantly!
      const spookRadius = this.suppressorMounted ? 36 : 120;
      for (const wa of this.wildAnimals) {
        if (wa.alive && Math.hypot(wa.x - this.playerPos.x, wa.z - this.playerPos.z) < spookRadius) {
          wa.yaw = Math.atan2(wa.x - this.playerPos.x, wa.z - this.playerPos.z);
          wa.timer = 4.5;
          if ((wa.species === 'duck' || wa.species === 'goose') && wa.flightState === 'ground') {
            wa.flightState = 'takeoff';
            wa.targetAlt = 11 + Math.random() * 10;
          }
        }
      }
      for (let i = 0; i < this.instAnimals.length; i++) {
        const ia = this.instAnimals[i];
        if (ia.alive && Math.hypot(ia.x - this.playerPos.x, ia.z - this.playerPos.z) < spookRadius) {
          ia.yaw = Math.atan2(ia.x - this.playerPos.x, ia.z - this.playerPos.z);
          ia.timer = 5.0;
          if (ia.canFly && ia.flightState === 'ground') {
            ia.flightState = 'takeoff';
            ia.targetAlt = 10 + Math.random() * 12;
          }
        }
      }
    }

    if (this.magAmmo[this.rifleId] === 0 && this.ammoReserve > 0 && this.rifleId === 'bow') {
      this.reloadRifle();
    }
  }

  public equipPowerTool(toolId: ToolId | null) {
    this.powerToolHolding = false;
    this.powerToolHoldProgress = 0;
    this.chainsawStarted = false;
    this.chainsawHorizontal = false;
    this.karcherTargetCleanPct = null;
    gameAudio.stopSawingLoop();
    gameAudio.stopWasherLoop();

    if (this.heldPowerToolGroup) {
      this.camera.remove(this.heldPowerToolGroup);
      this.heldPowerToolGroup = null;
    }
    this.activePowerToolId = toolId;
    if (!toolId || this.activeVehicleUid) return;

    this.setHoldingKolun(false);
    this.toggleRifle(false);

    const spec = TOOLS_CATALOG[toolId];
    if (!spec || spec.kind === 'hand') return;

    const model = buildPowerToolModel(spec.kind, spec.color, spec.powerKind, toolId === 'chainsaw_ural');
    model.position.set(0.32, -0.3, -0.52);
    model.rotation.set(0.05, 0.08, 0);
    this.camera.add(model);
    this.heldPowerToolGroup = model;
  }

  public pullChainsawCord() {
    if (!this.activePowerToolId) return;
    const spec = TOOLS_CATALOG[this.activePowerToolId];
    if (!spec || (spec.kind !== 'chainsaw' && spec.kind !== 'esaw' && spec.kind !== 'brushcutter')) return;
    const tank = this.toolFuel[this.activePowerToolId] ?? 0;
    if (spec.powerKind === 'petrol' && tank <= 0.5) {
      this.callbacks.onToast('Бак пустий! Зробіть суміш бензин+2Т масло і залийте в бак.');
      return;
    }
    gameAudio.playChainsawPullCord();
    this.chainsawStarted = true;
    this.toolUseAnim = 0.35;
    this.callbacks.onToast(`${spec.name} заведена! Затисніть кнопку роботи біля цілі.`);
  }

  public toggleChainsawAngle() {
    if (!this.activePowerToolId || !this.heldPowerToolGroup) return;
    this.chainsawHorizontal = !this.chainsawHorizontal;
    this.heldPowerToolGroup.rotation.z = this.chainsawHorizontal ? -Math.PI / 2 : 0;
    this.callbacks.onToast(
      this.chainsawHorizontal ? 'Шина пили повернута на 90° (горизонтальне валяння).' : 'Шина пили вертикально (0°).'
    );
  }

  public setPowerToolHolding(holding: boolean) {
    if (!holding) {
      this.powerToolHolding = false;
      this.powerToolHoldProgress = 0;
      gameAudio.stopSawingLoop();
      gameAudio.stopWasherLoop();
      const spray = this.heldPowerToolGroup?.userData.sprayNode as THREE.Object3D | undefined;
      if (spray) spray.visible = false;
      return;
    }
    if (!this.activePowerToolId || this.activeVehicleUid) return;
    const spec = TOOLS_CATALOG[this.activePowerToolId];
    if (!spec) return;

    if (spec.powerKind === 'cord_220v' && Math.hypot(this.playerPos.x, this.playerPos.z) > 45) {
      this.callbacks.onToast(`${spec.name} працює від 220В — підійдіть ближче до хати або оберіть АКБ/бензин!`);
      return;
    }
    if (spec.powerKind === 'battery' && (this.toolBatteries[this.activePowerToolId] ?? 100) <= 1) {
      this.callbacks.onToast(`Розряджений АКБ (${spec.name})! Зарядіть акумулятор у Майстерні [H] або вдома.`);
      return;
    }
    if (spec.powerKind === 'petrol') {
      const tank = this.toolFuel[this.activePowerToolId] ?? 0;
      if (tank <= 0.5) {
        this.callbacks.onToast('Бак пустий! Залийте суміш (Бензин + 2Т масло) у бачок!');
        return;
      }
      if ((spec.kind === 'chainsaw' || spec.kind === 'esaw' || spec.kind === 'brushcutter') && !this.chainsawStarted) {
        this.pullChainsawCord();
        return;
      }
    }
    this.powerToolHolding = true;
    if (spec.kind === 'washer') {
      gameAudio.startWasherLoop();
      const spray = this.heldPowerToolGroup?.userData.sprayNode as THREE.Object3D | undefined;
      if (spray) spray.visible = true;
    } else if (spec.kind === 'chainsaw' || spec.kind === 'esaw' || spec.kind === 'brushcutter') {
      gameAudio.startSawingLoop(spec.powerKind !== 'petrol');
    } else if (spec.kind === 'broom' || spec.kind === 'shovel') {
      gameAudio.playCleaningSound('sweep');
    } else {
      const soundKind =
        spec.kind === 'grinder' ? 'grinder' : spec.kind === 'impact' || spec.kind === 'impact_wrench' ? 'impact' : 'drill';
      gameAudio.playPowerTool(soundKind);
    }
  }

  public useActivePowerTool() {
    if (!this.activePowerToolId || this.activeVehicleUid) return;
    const spec = TOOLS_CATALOG[this.activePowerToolId];
    if (!spec) return;

    if (spec.powerKind === 'cord_220v' && Math.hypot(this.playerPos.x, this.playerPos.z) > 45) {
      this.callbacks.onToast(`${spec.name} працює від розетки 220В — підійдіть до хати або візьміть АКБ/бензо!`);
      return;
    }
    if (spec.powerKind === 'battery' && (this.toolBatteries[this.activePowerToolId] ?? 100) <= 1) {
      this.callbacks.onToast(`АКБ інструмента ${spec.name} розряджений! Поставте на зарядку в Майстерні [H].`);
      return;
    }

    if (spec.kind === 'washer') {
      this.callbacks.onToast('Підійдіть до техніки та затисніть кнопку мийки або ЛКМ!');
      return;
    }
    if (spec.kind === 'knife') {
      this.toolUseAnim = 0.35;
      gameAudio.playWoodChop();
      this.callbacks.onInteract('carve_spoon', 'knife');
      return;
    }
    if (spec.kind === 'shovel' || spec.kind === 'broom') {
      this.toolUseAnim = 0.4;
      gameAudio.playCleaningSound('sweep');
      this.callbacks.onInteract('yard_clean', spec.kind);
      return;
    }

    if (spec.kind === 'chainsaw' || spec.kind === 'esaw' || spec.kind === 'brushcutter') {
      if (spec.powerKind === 'petrol' && !this.chainsawStarted) {
        this.pullChainsawCord();
        return;
      }
      this.toolUseAnim = 0.5;
      gameAudio.playChainsawRev(spec.powerKind !== 'petrol');
      this.callbacks.onToast(
        spec.kind === 'brushcutter'
          ? 'Затисніть кнопку роботи біля трави, щоб скосити сіно!'
          : 'Затисніть кнопку роботи біля дерева, щоб спиляти його!'
      );
    } else {
      this.toolUseAnim = 0.5;
      if (spec.powerKind === 'battery') {
        const curBat = this.toolBatteries[this.activePowerToolId] ?? 100;
        const nxtBat = Math.max(0, curBat - 4);
        this.toolBatteries[this.activePowerToolId] = nxtBat;
        this.callbacks.onInteract('tool_consume', `${this.activePowerToolId}:4.00:0:0:0`);
        if (nxtBat <= 1) {
          this.callbacks.onToast(`АКБ інструмента ${spec.name} сів! Поставте на зарядку.`);
        }
      }
      const soundKind =
        spec.kind === 'grinder' ? 'grinder' : spec.kind === 'impact' || spec.kind === 'impact_wrench' ? 'impact' : 'drill';
      gameAudio.playPowerTool(soundKind);
      const nearVeh = this.getNearestVehicleUid(5.5);
      if (nearVeh) {
        this.callbacks.onInteract('power_tool_repair', `${nearVeh}:${this.activePowerToolId}`);
        return;
      }
      this.callbacks.onToast(`${spec.name} у роботі! Підійдіть до техніки для ремонту.`);
    }
  }

  public setKolunWindup(norm: number) {
    if (!this.holdingKolun || this.kolunSwingTimer > 0) return;
    this.kolunWindup = THREE.MathUtils.clamp(norm, 0, 1);
  }

  public releaseKolunStrike() {
    if (!this.holdingKolun || this.kolunSwingTimer > 0) return;
    this.kolunSwingPower = this.kolunWindup;
    this.kolunWindup = 0;
    this.kolunSwingTimer = 0.36;
    this.kolunSwingHitDone = false;
  }

  public executeCabAction(action: string) {
    if (!this.activeVehicleUid) return;
    if (action === 'toggle_lower') this.toggleImplementLower();
    else if (action === 'toggle_work') this.toggleImplementActive();
    else if (action === 'toggle_lights') this.toggleHeadlights();
    else if (action === 'toggle_hopper') this.toggleCombineHopper();
    else if (action === 'toggle_auger') this.toggleCombineAuger();
    else if (action === 'toggle_unload') this.toggleCombineUnload();
    else if (action === 'toggle_ignition') this.toggleVehicleIgnition();
    else if (action === 'open_computer') {
      this.callbacks.onInteract('combine_computer', this.activeVehicleUid);
    }
  }

  public handleInteractPress() {
    if (this.activeVehicleUid && this.cockpitView && this.cabAimAction) {
      this.executeCabAction(this.cabAimAction);
      return;
    }
    const prompt = this.findNearestInteractable();
    if (prompt) {
      if (prompt.type === 'chop_wood') {
        const next = !this.holdingKolun;
        this.setHoldingKolun(next);
        this.callbacks.onToast(
          next
            ? 'Колун у руках! Замахніться повзунком і натисніть «Відпустити» біля пенька.'
            : 'Ви поклали колун назад на пеньок.'
        );
        return;
      }
      if (prompt.type === 'loot_carcass') {
        this.collectLootCarcass(prompt.id);
        return;
      }
      this.callbacks.onInteract(prompt.type, prompt.id);
    }
  }

  private findNearestInteractable(): { type: string; id: string; label: string } | null {
    if (this.activeVehicleUid) return null;
    let best: { type: string; id: string; label: string } | null = null;
    let bestD = 999;

    for (const item of this.interactables) {
      const d = Math.hypot(item.pos.x - this.playerPos.x, item.pos.z - this.playerPos.z);
      if (d < item.radius && d < bestD) {
        bestD = d;
        best = item;
      }
    }
    if (best && best.type === 'chop_wood') {
      best = {
        ...best,
        label: this.holdingKolun ? '[E] Покласти колун на пеньок' : '[E] Взяти колун у руки',
      };
    }

    // Also check nearby vehicle for F / H
    const vUid = this.getNearestVehicleUid(5.2);
    if (vUid && bestD > 3.2) {
      const rt = this.vehicles.get(vUid)!;
      const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
      return {
        type: 'vehicle_repair',
        id: vUid,
        label: `[F] Сісти в ${spec?.name}  ·  [H] Капот / Ремонт`,
      };
    }

    // Check nearby cuttable tree when on foot
    if (!best) {
      let bestTreeIdx = -1;
      let bestTreeDist = 3.6;
      for (let i = 0; i < this.cuttableTrees.length; i++) {
        const tr = this.cuttableTrees[i];
        if (tr.cut) continue;
        const d = Math.hypot(tr.x - this.playerPos.x, tr.z - this.playerPos.z);
        if (d < bestTreeDist) {
          bestTreeDist = d;
          bestTreeIdx = i;
        }
      }
      if (bestTreeIdx >= 0) {
        return {
          type: 'cut_tree',
          id: String(bestTreeIdx),
          label: '[E] Спиляти дерево (+4 дрова і 450 ₴)',
        };
      }
    }

    return best;
  }

  public startLoop() {
    this.lastTime = performance.now();
    this.lastRenderStamp = this.lastTime;
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();

      // Respect explicit 30 / 60 FPS cap (120 / 0 run unthrottled on every vsync / 120Hz frame)
      const cap = this.graphics.fpsLimit;
      if (!this.isSoftwareGl && cap > 0 && cap < 120) {
        const minInterval = 1000 / cap - 1.5;
        if (now - this.lastRenderStamp < minInterval) {
          this.frameId = requestAnimationFrame(tick);
          return;
        }
      }
      this.lastRenderStamp = now;

      const rawDt = (now - this.lastTime) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.lastTime = now;

      this.update(dt, now);
      if (!this.isSoftwareGl && this.dlssTarget && this.dlssScene && this.dlssCamera && this.dlssMat) {
        this.renderer.setRenderTarget(this.dlssTarget);
        this.renderer.render(this.scene, this.camera);
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.dlssScene, this.dlssCamera);
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 70);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number, nowMs: number) {
    // Track FPS & smoothly tune internal mobile pixel ratio WITHOUT lowering graphics preset or disabling effects
    const instFps = 1 / dt;
    this.fpsSamples.push(instFps);
    if (this.fpsSamples.length > 30) this.fpsSamples.shift();
    this.currentFps = Math.round(this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length);

    const dlssLvl = this.getActiveDlssLevel();
    if (!this.isSoftwareGl && (this.graphics.auto120Fps || dlssLvl > 0)) {
      const target = this.graphics.auto120Fps ? 105 : (DLSS_PROFILES[dlssLvl]?.targetFps || 60) * 0.9;
      if (this.currentFps < target && this.dlssDynScale > 0.62) {
        this.lowFpsCounter += dt;
        if (this.lowFpsCounter > 0.85) {
          this.lowFpsCounter = 0;
          this.dlssDynScale = Math.max(0.62, +(this.dlssDynScale - 0.08).toFixed(2));
          this.syncDlssPass();
        }
      } else if (this.currentFps >= target + 12 && this.dlssDynScale < 1.0) {
        this.lowFpsCounter += dt;
        if (this.lowFpsCounter > 2.2) {
          this.lowFpsCounter = 0;
          this.dlssDynScale = Math.min(1.0, +(this.dlssDynScale + 0.05).toFixed(2));
          this.syncDlssPass();
        }
      } else {
        this.lowFpsCounter = 0;
      }
    } else if (this.isMobileGpu && !this.isSoftwareGl) {
      if (this.currentFps < 30 && this.mobileDynScale > 0.88) {
        this.lowFpsCounter += dt;
        if (this.lowFpsCounter > 2.2) {
          this.lowFpsCounter = 0;
          this.mobileDynScale = Math.max(0.88, +(this.mobileDynScale - 0.06).toFixed(2));
          this.applyResolutionScale();
        }
      } else if (this.currentFps > 48 && this.mobileDynScale < 1.0) {
        this.lowFpsCounter = 0;
        this.mobileDynScale = Math.min(1.0, +(this.mobileDynScale + 0.04).toFixed(2));
        this.applyResolutionScale();
      } else {
        this.lowFpsCounter = 0;
      }
    }

    // Apply touch look deltas (works both on foot AND in vehicle!)
    if (this.input.lookDeltaX !== 0 || this.input.lookDeltaY !== 0) {
      if (this.activeVehicleUid) {
        this.vehicleLookYaw -= this.input.lookDeltaX * 0.0052;
        if (this.cockpitView) {
          this.vehicleLookYaw = THREE.MathUtils.clamp(this.vehicleLookYaw, -2.05, 2.05);
        }
        this.vehicleLookPitch = THREE.MathUtils.clamp(this.vehicleLookPitch - this.input.lookDeltaY * 0.0052, -0.75, 0.65);
      } else {
        this.yaw -= this.input.lookDeltaX * 0.0052;
        this.pitch = THREE.MathUtils.clamp(this.pitch - this.input.lookDeltaY * 0.0052, -1.25, 1.25);
      }
      this.input.lookDeltaX = 0;
      this.input.lookDeltaY = 0;
    }

    // Advance game clock according to selectable Time Scale (e.g. 1x = real time, 30x = 30 game sec / real sec)
    this.callbacks.onTimeTick((dt * this.timeScale) / 3600);

    // Smoothly animate interactive house door, window, yard wicket, double gates & wood stove fire
    if (this.doorPivot) {
      this.doorPivot.rotation.y = THREE.MathUtils.lerp(this.doorPivot.rotation.y, this.doorOpen ? 1.42 : 0, dt * 7);
    }
    if (this.windowPivot) {
      this.windowPivot.rotation.y = THREE.MathUtils.lerp(this.windowPivot.rotation.y, this.windowOpen ? -1.18 : 0, dt * 7);
    }
    if (this.wicketPivot) {
      this.wicketPivot.rotation.y = THREE.MathUtils.lerp(this.wicketPivot.rotation.y, this.wicketOpen ? -1.35 : 0, dt * 7);
    }
    if (this.gateLeftPivot && this.gateRightPivot) {
      this.gateLeftPivot.rotation.y = THREE.MathUtils.lerp(this.gateLeftPivot.rotation.y, this.gateOpen ? -1.45 : 0, dt * 5.5);
      this.gateRightPivot.rotation.y = THREE.MathUtils.lerp(this.gateRightPivot.rotation.y, this.gateOpen ? 1.45 : 0, dt * 5.5);
    }
    if (this.stoveGlow) {
      const mat = this.stoveGlow.material as THREE.MeshStandardMaterial;
      if (this.stoveTimer > 0) {
        this.stoveTimer = Math.max(0, this.stoveTimer - dt);
        mat.emissiveIntensity = 1.7 + Math.sin(nowMs * 0.018) * 0.35;
      } else {
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0, dt * 2.5);
      }
    }

    // Animate animated water ripples & sky dome clouds
    if (this.textures) {
      this.textures.waterRipple.offset.x = (this.textures.waterRipple.offset.x + dt * 0.012) % 1;
      this.textures.waterRipple.offset.y = (this.textures.waterRipple.offset.y + dt * 0.008) % 1;
      this.textures.waterBump.offset.x = (this.textures.waterBump.offset.x - dt * 0.01) % 1;
      this.textures.waterBump.offset.y = (this.textures.waterBump.offset.y + dt * 0.014) % 1;
    }
    if (this.skyUniforms) {
      this.skyUniforms.uTime.value = nowMs * 0.001;
    }

    // Animate first-person splitting axe (колун) wind-up & chop strike
    if (this.holdingKolun && this.heldKolun) {
      if (this.kolunSwingTimer > 0) {
        this.kolunSwingTimer = Math.max(0, this.kolunSwingTimer - dt);
        const progress = 1 - this.kolunSwingTimer / 0.36;
        const startX = -0.2 + this.kolunSwingPower * 1.38;
        if (progress < 0.45) {
          const t = progress / 0.45;
          this.heldKolun.rotation.x = THREE.MathUtils.lerp(startX, -1.45, t * t);
          this.heldKolun.position.y = THREE.MathUtils.lerp(-0.34 + this.kolunSwingPower * 0.28, -0.44, t);
          this.heldKolun.position.z = THREE.MathUtils.lerp(-0.56 + this.kolunSwingPower * 0.14, -0.66, t);
        } else {
          if (!this.kolunSwingHitDone) {
            this.kolunSwingHitDone = true;
            const distStump = Math.hypot(this.playerPos.x - this.stumpWorldPos.x, this.playerPos.z - this.stumpWorldPos.z);
            if (distStump <= 3.8) {
              if (this.kolunSwingPower < 0.3) {
                this.callbacks.onToast('Замалий замах! Відведіть колун повзунком вище перед тим як відпустити.');
              } else {
                gameAudio.playWoodChop();
                this.logStrikesRemaining -= this.kolunSwingPower >= 0.88 ? 2 : 1;
                if (this.logStrikesRemaining > 0) {
                  this.callbacks.onToast(`Надрубано поліно! Залишилось ударів: ${this.logStrikesRemaining}`);
                } else {
                  this.logStrikesRemaining = 1 + Math.floor(Math.random() * 3);
                  this.splitAnimTimer = 0.85;
                  if (this.choppingLog) this.choppingLog.visible = false;
                  if (this.splitHalfL && this.splitHalfR) {
                    this.splitHalfL.visible = true;
                    this.splitHalfR.visible = true;
                  }
                  this.callbacks.onInteract('chop_wood', String(Math.round(this.kolunSwingPower * 100)));
                }
              }
            } else {
              this.callbacks.onToast('Підійдіть до пенька біля дровітні, щоб розколоти поліно!');
            }
          }
          const rec = (progress - 0.45) / 0.55;
          this.heldKolun.rotation.x = THREE.MathUtils.lerp(-1.45, -0.2, rec);
          this.heldKolun.position.y = THREE.MathUtils.lerp(-0.44, -0.34, rec);
          this.heldKolun.position.z = THREE.MathUtils.lerp(-0.66, -0.56, rec);
        }
      } else {
        const targetRotX = -0.2 + this.kolunWindup * 1.38;
        const targetPosY = -0.34 + this.kolunWindup * 0.28;
        const targetPosZ = -0.56 + this.kolunWindup * 0.14;
        this.heldKolun.rotation.x = THREE.MathUtils.lerp(this.heldKolun.rotation.x, targetRotX, dt * 16);
        this.heldKolun.rotation.z = THREE.MathUtils.lerp(this.heldKolun.rotation.z, 0.12 - this.kolunWindup * 0.18, dt * 16);
        this.heldKolun.position.y = THREE.MathUtils.lerp(this.heldKolun.position.y, targetPosY, dt * 16);
        this.heldKolun.position.z = THREE.MathUtils.lerp(this.heldKolun.position.z, targetPosZ, dt * 16);
      }
    }

    // Animate split wood halves flying apart and spawning a fresh log on the stump
    if (this.splitAnimTimer > 0) {
      this.splitAnimTimer = Math.max(0, this.splitAnimTimer - dt);
      const t = 1 - this.splitAnimTimer / 0.85;
      if (this.splitHalfL && this.splitHalfR) {
        this.splitHalfL.position.set(1.2 - 0.12 - t * 0.42, 0.86 - t * t * 0.52, -6.8);
        this.splitHalfL.rotation.z = t * 1.15;
        this.splitHalfR.position.set(1.2 + 0.12 + t * 0.42, 0.86 - t * t * 0.52, -6.8);
        this.splitHalfR.rotation.z = -t * 1.15;
      }
      if (this.splitAnimTimer === 0) {
        if (this.splitHalfL) this.splitHalfL.visible = false;
        if (this.splitHalfR) this.splitHalfR.visible = false;
        if (this.choppingLog) this.choppingLog.visible = true;
      }
    }

    // Animate Hunting Rifle, Iron Sights / Holo Aiming, Reload Animation, Breathing Sway & Smooth FOV
    const effScope = this.getEffectiveScope();
    const targetFov =
      !this.holdingRifle || this.reloadTimer > 0
        ? 72
        : this.scopeZoom === 12
        ? 7
        : this.scopeZoom === 8
        ? 11
        : this.scopeZoom === 4
        ? 22
        : this.aiming
        ? effScope === 'holo'
          ? 44
          : 50
        : 72;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 14));
      this.camera.updateProjectionMatrix();
    }

    if (this.holdingRifle) {
      const spec = HUNTING_RIFLES[this.rifleId];
      if (this.reloadTimer > 0) {
        this.reloadTimer = Math.max(0, this.reloadTimer - dt);
        const p = 1 - this.reloadTimer / Math.max(0.1, this.reloadTotal);
        if (this.heldRifle) {
          this.heldRifle.visible = true;
          this.heldRifle.position.set(0.24, -0.25 - Math.sin(p * Math.PI) * 0.06, -0.44);
          this.heldRifle.rotation.set(-0.26 * Math.sin(p * Math.PI), 0.14 * Math.sin(p * Math.PI), -0.35 * Math.sin(p * Math.PI));
          const magNode = this.heldRifle.userData.magNode as THREE.Object3D | undefined;
          if (magNode) {
            magNode.position.y = (this.rifleId === 'bow' ? 0.03 : -0.095) - Math.sin(p * Math.PI) * 0.18;
          }
          const barrelPivot = this.heldRifle.userData.barrelPivot as THREE.Object3D | undefined;
          if (barrelPivot) {
            barrelPivot.rotation.x = -Math.sin(p * Math.PI) * 0.42;
          }
        }
        if (this.reloadTimer === 0) {
          const curMag = this.magAmmo[this.rifleId] ?? 0;
          const need = Math.max(0, spec.magSize - curMag);
          const taken = Math.min(need, this.ammoReserve);
          this.magAmmo[this.rifleId] = curMag + taken;
          this.ammoReserve = Math.max(0, this.ammoReserve - taken);
          if (this.heldRifle) {
            this.heldRifle.rotation.set(0, 0, 0);
            const barrelPivot = this.heldRifle.userData.barrelPivot as THREE.Object3D | undefined;
            if (barrelPivot) barrelPivot.rotation.x = 0;
          }
          if (taken > 0) {
            this.callbacks.onInteract('ammo_reload', String(taken));
          }
        }
      } else {
        if (this.holdingBreath) {
          this.breathHold = Math.max(0, this.breathHold - dt * 0.25);
        } else {
          this.breathHold = Math.min(1, this.breathHold + dt * 0.18);
        }
        this.rifleRecoil = Math.max(0, this.rifleRecoil - dt * 4.5);
        if (this.heldRifle) {
          this.heldRifle.visible = this.scopeZoom <= 1;
          if (this.heldRifle.visible) {
            const aimY = effScope === 'holo' ? -0.078 : -0.052;
            const aimZ = effScope === 'holo' ? -0.28 : -0.32;
            const swayFactor = (this.holdingBreath && this.breathHold > 0.1 ? 0.15 : 1.0) * (this.bipodMounted ? 0.5 : 1.0);
            const swayX = Math.sin(nowMs * 0.0022) * (this.aiming ? 0.0014 : 0.004) * swayFactor;
            const swayY = Math.cos(nowMs * 0.0031) * (this.aiming ? 0.0014 : 0.004) * swayFactor;
            const targetX = (this.aiming ? 0 : 0.24) + swayX;
            const targetY = (this.aiming ? aimY : -0.22) + swayY + this.rifleRecoil * 0.032;
            const targetZ = (this.aiming ? aimZ : -0.45) + this.rifleRecoil * 0.08;
            this.heldRifle.position.lerp(_v1.set(targetX, targetY, targetZ), Math.min(1, dt * 16));
            this.heldRifle.rotation.x = THREE.MathUtils.lerp(this.heldRifle.rotation.x, this.rifleRecoil * 0.12, dt * 14);
            this.heldRifle.rotation.y = THREE.MathUtils.lerp(this.heldRifle.rotation.y, 0, dt * 14);
            this.heldRifle.rotation.z = THREE.MathUtils.lerp(this.heldRifle.rotation.z, 0, dt * 14);
          }
        }
        if (this.scopeZoom > 1 || this.aiming) {
          this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
          let foundDist = 0;
          let targetName: string | null = null;
          let targetVital = false;
          for (const wa of this.wildAnimals) {
            if (!wa.alive) continue;
            const hits = this.raycaster.intersectObject(wa.group, true);
            if (hits.length > 0 && (foundDist === 0 || hits[0].distance < foundDist)) {
              foundDist = hits[0].distance;
              targetName = wa.name;
              targetVital = hits[0].object === wa.group.userData.headMesh;
            }
          }
          const sOrig = this.raycaster.ray.origin;
          const sDir = this.raycaster.ray.direction;
          for (let i = 0; i < this.instAnimals.length; i++) {
            const ia = this.instAnimals[i];
            if (!ia.alive) continue;
            const d2d = Math.hypot(ia.x - sOrig.x, ia.z - sOrig.z);
            if (d2d > 260 || (foundDist > 0 && d2d > foundDist + 24)) continue;
            const ay = (ia.isWater ? Math.max(getTerrainHeight(ia.x, ia.z), -0.18) : getTerrainHeight(ia.x, ia.z)) + (ia.alt || 0);
            _instRayVec.set(ia.x - sOrig.x, ay + ia.bodyHeight - sOrig.y, ia.z - sOrig.z);
            const proj = _instRayVec.dot(sDir);
            if (proj <= 0 || (foundDist > 0 && proj >= foundDist)) continue;
            if (_instRayVec.lengthSq() - proj * proj <= ia.hitRadius * ia.hitRadius) {
              foundDist = proj;
              targetName = ia.name;
              const hx = ia.x + Math.sin(ia.yaw) * ia.headOffset;
              const hz = ia.z + Math.cos(ia.yaw) * ia.headOffset;
              _instRayVec.set(hx - sOrig.x, ay + ia.bodyHeight * 1.25 - sOrig.y, hz - sOrig.z);
              const hp = _instRayVec.dot(sDir);
              targetVital = hp > 0 && (_instRayVec.lengthSq() - hp * hp) <= (ia.hitRadius * 0.45) ** 2;
            }
          }
          if (foundDist === 0 && this.scopeZoom > 1) {
            const gHits = this.raycaster.intersectObject(this.groundMesh, false);
            if (gHits.length > 0) foundDist = gHits[0].distance;
          }
          this.scopeRangeM = Math.round(foundDist * 1.4);
          this.scopeTargetName = targetName;
          this.scopeTargetVital = targetVital;
        } else {
          this.scopeTargetName = null;
          this.scopeTargetVital = false;
        }
      }
    }

    // Animate Held Branded Power Tool (Chainsaw / Karcher Washer / Wrench / Grinder)
    this.karcherTargetCleanPct = null;
    if (this.heldPowerToolGroup && this.activePowerToolId) {
      const spec = TOOLS_CATALOG[this.activePowerToolId];
      if (spec?.kind === 'washer') {
        // Find nearest vehicle in front of player within 8.5m for Karcher washing
        const lookFwdX = -Math.sin(this.yaw);
        const lookFwdZ = -Math.cos(this.yaw);
        let washRt: VehicleRuntime | null = null;
        let bestDist = 8.5;
        for (const rt of this.vehicles.values()) {
          const dx = rt.group.position.x - this.playerPos.x;
          const dz = rt.group.position.z - this.playerPos.z;
          const d = Math.hypot(dx, dz);
          if (d < bestDist) {
            const dot = d > 0.2 ? (dx * lookFwdX + dz * lookFwdZ) / d : 1;
            if (dot > 0.55 || d < 3.4) {
              bestDist = d;
              washRt = rt;
            }
          }
        }
        if (washRt) {
          this.karcherTargetCleanPct = Math.round((1 - (washRt.instance.dirt ?? 0)) * 100);
        }
        const spray = this.heldPowerToolGroup.userData.sprayNode as THREE.Object3D | undefined;
        if (this.powerToolHolding) {
          if (spray) {
            spray.visible = true;
            const pulse = 0.92 + Math.sin(nowMs * 0.045) * 0.1;
            spray.scale.set(pulse, pulse, 1);
          }
          this.heldPowerToolGroup.position.z = -0.52 + Math.sin(nowMs * 0.06) * 0.008;
          if (washRt) {
            const prevDirt = washRt.instance.dirt ?? 0;
            if (prevDirt > 0) {
              const rate = this.activePowerToolId === 'karcher_hd' ? 0.52 : 0.34;
              const nextDirt = Math.max(0, prevDirt - dt * rate);
              washRt.instance.dirt = nextDirt;
              this.applyVehicleVisualTuning(washRt.group, washRt.instance);
              this.karcherTargetCleanPct = Math.round((1 - nextDirt) * 100);
              this.powerToolHoldProgress = 1 - nextDirt;
              if (nextDirt === 0) {
                this.callbacks.onInteract('karcher_clean', washRt.instance.uid);
              }
            } else {
              this.powerToolHoldProgress = 1;
            }
          }
        } else if (spray) {
          spray.visible = false;
        }
      } else if (this.powerToolHolding && spec) {
        this.heldPowerToolGroup.position.z = -0.52 - Math.sin(nowMs * 0.055) * 0.028;
        const spin = this.heldPowerToolGroup.userData.spinPart as THREE.Object3D | undefined;
        if (spin) spin.rotation.y += dt * 32;

        if (spec.kind === 'chainsaw' || spec.kind === 'esaw') {
          let bestIdx = -1;
          let bestDist = 5.0;
          for (let i = 0; i < this.cuttableTrees.length; i++) {
            const tr = this.cuttableTrees[i];
            if (tr.cut) continue;
            const d = Math.hypot(tr.x - this.playerPos.x, tr.z - this.playerPos.z);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          }
          const nearStump = Math.hypot(this.playerPos.x - this.stumpWorldPos.x, this.playerPos.z - this.stumpWorldPos.z) <= 4.2;
          const cutSpeedMult = (spec.speedMult || 1) * (0.5 + (this.chainsawSharpness / 100) * 0.5) * (this.toolSpeedGear === 2 ? 1.2 : 0.9);
          if (bestIdx >= 0 || nearStump) {
            this.powerToolHoldProgress = Math.min(1, this.powerToolHoldProgress + (dt * cutSpeedMult) / 4.2);
            if (this.powerToolHoldProgress >= 1) {
              this.powerToolHoldProgress = 0;
              this.powerToolHolding = false;
              gameAudio.stopSawingLoop();
              if (bestIdx >= 0) {
                const tr = this.cuttableTrees[bestIdx];
                this.callbacks.onInteract(tr && tr.sc >= 1.22 ? 'cut_tree_knotty' : 'cut_tree', String(bestIdx));
              } else {
                this.callbacks.onInteract('chop_wood', '100');
              }
            }
          } else {
            this.powerToolHoldProgress = Math.max(0, this.powerToolHoldProgress - dt * 0.5);
          }
        } else if (spec.kind === 'brushcutter') {
          const mowRadius = 2.8;
          let changed = false;
          for (let i = 0; i < this.mowablePatches.length; i++) {
            const p = this.mowablePatches[i];
            if (p.cut) continue;
            if (Math.hypot(p.x - this.playerPos.x, p.z - this.playerPos.z) < mowRadius) {
              p.cut = true;
              this.grassDummy.position.set(p.x, p.y + 0.08, p.z);
              this.grassDummy.scale.set(p.scale, 0.12, p.scale);
              this.grassDummy.rotation.y = p.rotY;
              this.grassDummy.updateMatrix();
              this.grassInstanced?.setMatrixAt(i, this.grassDummy.matrix);
              changed = true;
              this.mowedBuffer++;
              if (this.mowedBuffer >= 4) {
                this.mowedBuffer = 0;
                this.callbacks.onInteract('mow_grass', 'hay');
              }
            }
          }
          if (changed && this.grassInstanced) {
            this.grassInstanced.instanceMatrix.needsUpdate = true;
          }
          this.powerToolHoldProgress = Math.min(1, (this.powerToolHoldProgress + dt * 0.8) % 1);
        } else if (spec.kind === 'shovel' || spec.kind === 'broom') {
          this.powerToolHoldProgress = Math.min(1, this.powerToolHoldProgress + dt / 1.4);
          if (this.powerToolHoldProgress >= 1) {
            this.powerToolHoldProgress = 0;
            this.powerToolHolding = false;
            this.callbacks.onInteract('yard_clean', spec.kind);
          }
        } else {
          const nearVeh = this.getNearestVehicleUid(5.5);
          if (nearVeh) {
            const speedBoost = (spec.speedMult || 1) * (this.toolSpeedGear === 2 ? 1.25 : 0.9);
            this.powerToolHoldProgress = Math.min(1, this.powerToolHoldProgress + (dt * speedBoost) / 1.6);
            if (this.powerToolHoldProgress >= 1) {
              this.powerToolHoldProgress = 0;
              this.powerToolHolding = false;
              this.callbacks.onInteract('power_tool_repair', `${nearVeh}:${this.activePowerToolId}`);
            }
          }
        }

        // Drain tool battery / individual 2T tank fuel / chain oil & sharpness continuously while working
        this.toolConsumeAccum += dt;
        if (this.toolConsumeAccum >= 0.75) {
          const sec = this.toolConsumeAccum;
          this.toolConsumeAccum = 0;
          const batDelta = spec.powerKind === 'battery' ? ((spec.batteryDrainPerMin || 16) / 60) * sec : 0;
          const petDelta = spec.powerKind === 'petrol' ? (spec.kind === 'brushcutter' ? 0.55 : 0.65) * sec : 0; // % of tank per sec
          const oilDelta = spec.kind === 'chainsaw' || spec.kind === 'esaw' ? 0.35 * sec : 0;
          const sharpDelta = spec.kind === 'chainsaw' || spec.kind === 'esaw' ? 0.45 * sec : 0;
          if (batDelta > 0) {
            const cur = this.toolBatteries[this.activePowerToolId] ?? 100;
            const nxt = Math.max(0, cur - batDelta);
            this.toolBatteries[this.activePowerToolId] = nxt;
            if (nxt <= 0.5) {
              this.setPowerToolHolding(false);
              this.callbacks.onToast(`АКБ інструмента ${spec.name} розрядився! Зарядіть на зарядці.`);
            }
          }
          if (petDelta > 0) {
            const curTank = this.toolFuel[this.activePowerToolId] ?? 0;
            const nxtTank = Math.max(0, curTank - petDelta);
            this.toolFuel[this.activePowerToolId] = nxtTank;
            if (nxtTank <= 0.5) {
              this.setPowerToolHolding(false);
              this.chainsawStarted = false;
              gameAudio.playStallSputter();
              this.callbacks.onToast(`Бак ${spec.name} порожній! Залийте суміш бензин+2Т масло!`);
            }
          }
          if (batDelta > 0 || petDelta > 0 || oilDelta > 0 || sharpDelta > 0) {
            this.callbacks.onInteract(
              'tool_consume',
              `${this.activePowerToolId}:${batDelta.toFixed(2)}:${petDelta.toFixed(2)}:${oilDelta.toFixed(2)}:${sharpDelta.toFixed(2)}`
            );
          }
        }
      } else if (this.toolUseAnim > 0) {
        this.toolUseAnim = Math.max(0, this.toolUseAnim - dt);
        this.heldPowerToolGroup.position.z = -0.52 - Math.sin(nowMs * 0.055) * 0.025;
        const spin = this.heldPowerToolGroup.userData.spinPart as THREE.Object3D | undefined;
        if (spin) spin.rotation.y += dt * 28;
      } else {
        this.heldPowerToolGroup.position.z = -0.52;
      }
    }

    // Patrol, Flight & Flee AI for hero 3D Wild Animals (distance-culled for weak-phone FPS!)
    for (const wa of this.wildAnimals) {
      if (!wa.alive) {
        if (wa.respawnTimer < 50000) {
          wa.respawnTimer -= dt;
          if (wa.respawnTimer <= 0) {
            wa.alive = true;
            wa.x = wa.homeX;
            wa.z = wa.homeZ;
            wa.alt = 0;
            wa.flightState = 'ground';
            wa.group.visible = true;
            wa.group.rotation.z = 0;
            wa.group.position.set(wa.x, getTerrainHeight(wa.x, wa.z), wa.z);
          }
        }
        continue;
      }
      const distPlayer = Math.hypot(wa.x - this.playerPos.x, wa.z - this.playerPos.z);
      wa.group.visible = distPlayer < 290;
      if (distPlayer >= 260) continue;
      const isBird = wa.species === 'duck' || wa.species === 'goose';
      if (isBird) {
        wa.flightTimer = (wa.flightTimer ?? 5) - dt;
        if (wa.flightState === 'ground') {
          if (distPlayer < 28 || wa.flightTimer <= 0) {
            wa.flightState = 'takeoff';
            wa.targetAlt = 10 + Math.random() * 11;
            wa.yaw = distPlayer < 28 ? Math.atan2(wa.x - this.playerPos.x, wa.z - this.playerPos.z) : Math.random() * Math.PI * 2;
          } else {
            wa.timer -= dt;
            if (wa.timer <= 0) {
              wa.timer = 2.5 + Math.random() * 4;
              wa.yaw += (Math.random() - 0.5) * 2.1;
            }
            wa.x += Math.sin(wa.yaw) * wa.speed * 0.45 * dt;
            wa.z += Math.cos(wa.yaw) * wa.speed * 0.45 * dt;
          }
        } else if (wa.flightState === 'takeoff') {
          wa.alt = (wa.alt ?? 0) + 6.5 * dt;
          wa.wingPhase = (wa.wingPhase ?? 0) + dt * 16;
          wa.x += Math.sin(wa.yaw) * wa.speed * 3.8 * dt;
          wa.z += Math.cos(wa.yaw) * wa.speed * 3.8 * dt;
          if (wa.alt >= (wa.targetAlt ?? 12)) {
            wa.flightState = 'flying';
            wa.flightTimer = 8 + Math.random() * 9;
          }
        } else if (wa.flightState === 'flying') {
          wa.wingPhase = (wa.wingPhase ?? 0) + dt * 12;
          const homeD = Math.hypot(wa.homeX - wa.x, wa.homeZ - wa.z);
          if (homeD > 130) {
            wa.yaw = THREE.MathUtils.lerp(wa.yaw, Math.atan2(wa.homeX - wa.x, wa.homeZ - wa.z), dt * 0.8);
          } else {
            wa.yaw += Math.sin(nowMs * 0.0008 + wa.homeX) * 0.4 * dt;
          }
          wa.x += Math.sin(wa.yaw) * wa.speed * 4.8 * dt;
          wa.z += Math.cos(wa.yaw) * wa.speed * 4.8 * dt;
          if (wa.flightTimer <= 0) wa.flightState = 'landing';
        } else if (wa.flightState === 'landing') {
          wa.alt = Math.max(0, (wa.alt ?? 0) - 4.4 * dt);
          wa.wingPhase = (wa.wingPhase ?? 0) + dt * 11;
          wa.x += Math.sin(wa.yaw) * wa.speed * 2.3 * dt;
          wa.z += Math.cos(wa.yaw) * wa.speed * 2.3 * dt;
          if (wa.alt <= 0.05) {
            wa.alt = 0;
            wa.flightState = 'ground';
            wa.flightTimer = 5 + Math.random() * 8;
          }
        }
        const wL = wa.group.userData.wingL as THREE.Object3D | undefined;
        const wR = wa.group.userData.wingR as THREE.Object3D | undefined;
        if (wL && wR) {
          const flap = wa.flightState !== 'ground' ? Math.sin(wa.wingPhase ?? 0) * 0.72 : 1.25;
          wL.rotation.z = flap;
          wR.rotation.z = -flap;
        }
        const baseY = Math.max(getTerrainHeight(wa.x, wa.z), -0.15);
        wa.group.position.set(wa.x, baseY + (wa.alt ?? 0), wa.z);
        wa.group.rotation.y = wa.yaw;
        wa.group.rotation.x = wa.flightState === 'takeoff' ? -0.25 : wa.flightState === 'landing' ? 0.2 : 0;
      } else {
        wa.timer -= dt;
        if (distPlayer < 22) {
          wa.yaw = Math.atan2(wa.x - this.playerPos.x, wa.z - this.playerPos.z);
          wa.x += Math.sin(wa.yaw) * wa.speed * 2.1 * dt;
          wa.z += Math.cos(wa.yaw) * wa.speed * 2.1 * dt;
        } else {
          if (wa.timer <= 0) {
            wa.timer = 3 + Math.random() * 5;
            wa.yaw += (Math.random() - 0.5) * 2.2;
          }
          wa.x += Math.sin(wa.yaw) * wa.speed * 0.55 * dt;
          wa.z += Math.cos(wa.yaw) * wa.speed * 0.55 * dt;
        }
        wa.group.position.set(wa.x, getTerrainHeight(wa.x, wa.z), wa.z);
        wa.group.rotation.y = wa.yaw;
      }
    }

    // Distance-culled AI for 1,080+ instanced wild animals (ducks flying/landing, foxes visiting villages, wolves/boars in windbreaks)
    if (this.instAnimals.length > 0) {
      const refX = this.activeVehicleUid
        ? this.vehicles.get(this.activeVehicleUid)?.group.position.x ?? this.playerPos.x
        : this.playerPos.x;
      const refZ = this.activeVehicleUid
        ? this.vehicles.get(this.activeVehicleUid)?.group.position.z ?? this.playerPos.z
        : this.playerPos.z;
      const dirtyBatches = new Set<InstAnimalSpecies>();
      for (let i = 0; i < this.instAnimals.length; i++) {
        const ia = this.instAnimals[i];
        if (!ia.alive) {
          if (ia.respawnTimer < 50000) {
            ia.respawnTimer -= dt;
            if (ia.respawnTimer <= 0) {
              ia.alive = true;
              ia.x = ia.homeX;
              ia.z = ia.homeZ;
              ia.alt = 0;
              ia.flightState = 'ground';
              const b = this.instAnimalBatches.get(ia.species);
              if (b) {
                this.writeInstAnimalTransform(b, ia);
                dirtyBatches.add(ia.species);
              }
            }
          }
          continue;
        }
        const distP = Math.hypot(ia.x - refX, ia.z - refZ);
        if (distP > 310 && ia.flightState !== 'flying') continue;

        if (ia.canFly) {
          ia.flightTimer = (ia.flightTimer ?? 5) - dt;
          if (ia.flightState === 'ground') {
            const spookDist = ia.species === 'duck' ? 30 : 20;
            if (distP < spookDist || (ia.species === 'duck' && ia.flightTimer <= 0)) {
              ia.flightState = 'takeoff';
              ia.targetAlt = ia.species === 'duck' ? 9 + Math.random() * 14 : 4 + Math.random() * 5;
              ia.yaw = distP < spookDist ? Math.atan2(ia.x - refX, ia.z - refZ) : Math.random() * Math.PI * 2;
            } else {
              ia.timer -= dt;
              if (ia.timer <= 0) {
                ia.timer = 2.5 + Math.random() * 4.5;
                const homeD = Math.hypot(ia.homeX - ia.x, ia.homeZ - ia.z);
                ia.yaw = homeD > 55 ? Math.atan2(ia.homeX - ia.x, ia.homeZ - ia.z) : ia.yaw + (Math.random() - 0.5) * 2.0;
              }
              ia.x += Math.sin(ia.yaw) * ia.speed * 0.4 * dt;
              ia.z += Math.cos(ia.yaw) * ia.speed * 0.4 * dt;
            }
          } else if (ia.flightState === 'takeoff') {
            ia.alt = (ia.alt ?? 0) + (ia.species === 'duck' ? 7.2 : 5.5) * dt;
            ia.wingPhase = (ia.wingPhase ?? 0) + dt * 16;
            ia.x += Math.sin(ia.yaw) * ia.speed * 3.8 * dt;
            ia.z += Math.cos(ia.yaw) * ia.speed * 3.8 * dt;
            if (ia.alt >= (ia.targetAlt ?? 12)) {
              ia.flightState = 'flying';
              ia.flightTimer = ia.species === 'duck' ? 7 + Math.random() * 11 : 3 + Math.random() * 4;
            }
          } else if (ia.flightState === 'flying') {
            ia.wingPhase = (ia.wingPhase ?? 0) + dt * 12;
            const homeD = Math.hypot(ia.homeX - ia.x, ia.homeZ - ia.z);
            if (homeD > 165) {
              const targetYaw = Math.atan2(ia.homeX - ia.x, ia.homeZ - ia.z);
              ia.yaw = targetYaw;
            } else {
              ia.yaw += Math.sin(nowMs * 0.0007 + i) * 0.45 * dt;
            }
            ia.x += Math.sin(ia.yaw) * ia.speed * 4.8 * dt;
            ia.z += Math.cos(ia.yaw) * ia.speed * 4.8 * dt;
            if (ia.flightTimer <= 0) ia.flightState = 'landing';
          } else if (ia.flightState === 'landing') {
            ia.alt = Math.max(0, (ia.alt ?? 0) - 4.8 * dt);
            ia.wingPhase = (ia.wingPhase ?? 0) + dt * 10;
            ia.x += Math.sin(ia.yaw) * ia.speed * 2.2 * dt;
            ia.z += Math.cos(ia.yaw) * ia.speed * 2.2 * dt;
            if (ia.alt <= 0.05) {
              ia.alt = 0;
              ia.flightState = 'ground';
              ia.flightTimer = ia.species === 'duck' ? 5 + Math.random() * 9 : 14 + Math.random() * 18;
            }
          }
        } else if (ia.species === 'fox') {
          ia.timer -= dt;
          if (distP < 18) {
            // Flee back to its den when startled close up
            ia.foxState = 'prowling';
            ia.yaw = Math.atan2(ia.homeX - ia.x, ia.homeZ - ia.z);
            ia.x += Math.sin(ia.yaw) * ia.speed * 1.8 * dt;
            ia.z += Math.cos(ia.yaw) * ia.speed * 1.8 * dt;
          } else if (ia.foxState === 'visiting_village' && ia.villageTargetX !== undefined && ia.villageTargetZ !== undefined) {
            const vd = Math.hypot(ia.villageTargetX - ia.x, ia.villageTargetZ - ia.z);
            if (vd > 12) {
              ia.yaw = Math.atan2(ia.villageTargetX - ia.x, ia.villageTargetZ - ia.z);
              ia.x += Math.sin(ia.yaw) * ia.speed * 0.9 * dt;
              ia.z += Math.cos(ia.yaw) * ia.speed * 0.9 * dt;
            } else if (ia.timer <= 0) {
              ia.foxState = 'at_den';
              ia.timer = 18 + Math.random() * 25;
            }
          } else {
            const hd = Math.hypot(ia.homeX - ia.x, ia.homeZ - ia.z);
            if (hd > 18) {
              ia.yaw = Math.atan2(ia.homeX - ia.x, ia.homeZ - ia.z);
              ia.x += Math.sin(ia.yaw) * ia.speed * 0.85 * dt;
              ia.z += Math.cos(ia.yaw) * ia.speed * 0.85 * dt;
            } else if (ia.timer <= 0) {
              if (Math.random() < 0.24) {
                const vils = VILLAGES.filter((v) => !v.isLandmark && !v.isEnterprise);
                const nearV = vils.reduce((best, cv) =>
                  Math.hypot(cv.x - ia.homeX, cv.z - ia.homeZ) < Math.hypot(best.x - ia.homeX, best.z - ia.homeZ) ? cv : best
                );
                ia.foxState = 'visiting_village';
                ia.villageTargetX = nearV.x + (Math.random() - 0.5) * 44;
                ia.villageTargetZ = nearV.z + (Math.random() - 0.5) * 44;
                ia.timer = 20 + Math.random() * 14;
              } else {
                ia.foxState = 'at_den';
                ia.timer = 4 + Math.random() * 6;
                ia.yaw += (Math.random() - 0.5) * 2.2;
              }
            } else {
              ia.x += Math.sin(ia.yaw) * ia.speed * 0.35 * dt;
              ia.z += Math.cos(ia.yaw) * ia.speed * 0.35 * dt;
            }
          }
        } else {
          // Wolves & boars roam within windbreak belts; hares roam the open steppe
          ia.timer -= dt;
          if (distP < 24) {
            ia.yaw = Math.atan2(ia.x - refX, ia.z - refZ);
            ia.x += Math.sin(ia.yaw) * ia.speed * 1.9 * dt;
            ia.z += Math.cos(ia.yaw) * ia.speed * 1.9 * dt;
          } else {
            if (ia.timer <= 0) {
              ia.timer = 2.8 + Math.random() * 5.2;
              const homeD = Math.hypot(ia.homeX - ia.x, ia.homeZ - ia.z);
              const leash = ia.inWindbreak ? 58 : 120;
              ia.yaw = homeD > leash
                ? Math.atan2(ia.homeX - ia.x, ia.homeZ - ia.z) + (Math.random() - 0.5) * 0.7
                : ia.yaw + (Math.random() - 0.5) * 2.1;
            }
            ia.x += Math.sin(ia.yaw) * ia.speed * 0.5 * dt;
            ia.z += Math.cos(ia.yaw) * ia.speed * 0.5 * dt;
          }
        }
        // Keep land animals out of the deep quarry pit
        if (!ia.isWater && getInhuletsQuarryNorm(ia.x, ia.z) < 1.12) {
          ia.yaw += Math.PI;
          ia.x += Math.sin(ia.yaw) * 1.2;
          ia.z += Math.cos(ia.yaw) * 1.2;
        }
        const batch = this.instAnimalBatches.get(ia.species);
        if (batch) {
          this.writeInstAnimalTransform(batch, ia);
          dirtyBatches.add(ia.species);
        }
      }
      dirtyBatches.forEach((sp) => {
        const b = this.instAnimalBatches.get(sp);
        if (!b) return;
        b.body.instanceMatrix.needsUpdate = true;
        b.head.instanceMatrix.needsUpdate = true;
        if (b.accent) b.accent.instanceMatrix.needsUpdate = true;
        if (b.wingL) b.wingL.instanceMatrix.needsUpdate = true;
        if (b.wingR) b.wingR.instanceMatrix.needsUpdate = true;
      });
    }

    // Update atmospheric soaring 3D birds (White Storks, River Gulls, Steppe Swallows)
    this.updateDecorativeBirds(dt, nowMs);

    // Subtle pulsing ground rings on downed lootable carcasses
    for (let i = 0; i < this.lootCarcasses.length; i++) {
      const c = this.lootCarcasses[i];
      const pulse = 0.88 + Math.sin(nowMs * 0.005 + i) * 0.14;
      c.ring.scale.set(pulse, pulse, 1);
    }

    // Animate villagers inside house yards (distance-culled)
    for (let i = 0; i < this.villageResidents.length; i++) {
      const vr = this.villageResidents[i];
      const d = Math.hypot(vr.x - this.playerPos.x, vr.z - this.playerPos.z);
      vr.group.visible = d < 240;
      if (!vr.group.visible) continue;
      vr.timer -= dt;
      if (vr.timer <= 0) {
        vr.timer = 2.5 + Math.random() * 4.5;
        const hd = Math.hypot(vr.homeX - vr.x, vr.homeZ - vr.z);
        vr.yaw = hd > vr.radius ? Math.atan2(vr.homeX - vr.x, vr.homeZ - vr.z) : Math.random() * Math.PI * 2;
      }
      if (vr.timer > 1.2) {
        vr.x += Math.sin(vr.yaw) * 0.48 * dt;
        vr.z += Math.cos(vr.yaw) * 0.48 * dt;
      }
      vr.group.position.set(vr.x, getTerrainHeight(vr.x, vr.z), vr.z);
      vr.group.rotation.y = vr.yaw;
    }

    // Update seasonal AI farmers on unowned fields, hired workers on player machinery & road traffic
    this.updateSeasonalAiFarmers(dt);
    this.updateHiredWorkers(dt);
    this.updateRoadTraffic(dt);

    // Animate Tuzik tail & animals
    const tuzik = this.animalMeshes.get('tuzik');
    if (tuzik) {
      const tail = tuzik.userData.tail as THREE.Object3D | undefined;
      if (tail) tail.rotation.z = Math.sin(nowMs * 0.012) * 0.45;
      const distToPlayer = Math.hypot(tuzik.position.x - this.playerPos.x, tuzik.position.z - this.playerPos.z);
      if (distToPlayer < 18 && distToPlayer > 2.6) {
        const targetAng = Math.atan2(this.playerPos.x - tuzik.position.x, this.playerPos.z - tuzik.position.z);
        tuzik.rotation.y = THREE.MathUtils.lerp(tuzik.rotation.y, targetAng, dt * 2.5);
        tuzik.position.x += Math.sin(targetAng) * dt * 1.1;
        tuzik.position.z += Math.cos(targetAng) * dt * 1.1;
      }
      tuzik.position.y = getTerrainHeight(tuzik.position.x, tuzik.position.z);
    }

    // Merge keyboard (WASD + Arrows) + touch input
    const fwd = (this.keysDown.has(this.keyBindings.forward) || this.keysDown.has('ArrowUp') || this.input.forward || this.input.joyY > 0.2) ? 1 : 0;
    const bwd = (this.keysDown.has(this.keyBindings.backward) || this.keysDown.has('ArrowDown') || this.input.backward || this.input.joyY < -0.2) ? 1 : 0;
    const lft = (this.keysDown.has(this.keyBindings.left) || this.keysDown.has('ArrowLeft') || this.input.left || this.input.joyX < -0.2) ? 1 : 0;
    const rgt = (this.keysDown.has(this.keyBindings.right) || this.keysDown.has('ArrowRight') || this.input.right || this.input.joyX > 0.2) ? 1 : 0;
    const sprint = this.keysDown.has(this.keyBindings.sprint) || this.input.sprint;
    const jump = this.keysDown.has(this.keyBindings.jump) || this.input.jump;
    const handbrake = this.keysDown.has(this.keyBindings.handbrake) || this.input.handbrake;
    const clutch =
      this.controlMode === 'simulator'
        ? this.keysDown.has(this.keyBindings.clutch) || this.input.clutch
        : false;

    // Hold-to-start starter crank progression (drains vehicle battery gently) + Blinker 2Hz timer
    if (this.ignitionHolding && this.activeVehicleUid) {
      const rt = this.vehicles.get(this.activeVehicleUid);
      if (rt && !rt.instance.engineOn) {
        if (rt.instance.parts.battery.health < 5 || !rt.instance.parts.battery.installed) {
          this.ignitionHolding = false;
          this.ignitionHoldSec = 0;
          this.callbacks.onToast('АКБ на техніці розрядився! Замініть акумулятор у СТО/ТО [H].');
        } else {
          this.ignitionHoldSec += dt;
          rt.instance.parts.battery.health = Math.max(0, rt.instance.parts.battery.health - dt * 1.0);
          rt.rpm = 340 + Math.sin(nowMs * 0.04) * 55;
          if (this.ignitionHoldSec >= this.ignitionNeedSec) {
            this.ignitionHolding = false;
            this.ignitionHoldSec = 0;
            this.toggleVehicleIgnition();
          }
        }
      }
    }

    // Vehicle battery discharge (ACC / lights / wipers / cabin light / hazards while engine off)
    for (const rt of this.vehicles.values()) {
      const isActive = this.activeVehicleUid === rt.instance.uid;
      if (rt.wipersOn && this.vehicleHasPower(rt)) {
        rt.wiperPhase += dt * 4.2;
      }
      rt.carWindowAnim = THREE.MathUtils.lerp(rt.carWindowAnim, rt.carWindowOpen ? 1 : 0, Math.min(1, dt * 6));
      if (isActive && this.cabinLightNode) {
        this.cabinLightNode.position.set(
          rt.group.position.x,
          rt.group.position.y + 1.85,
          rt.group.position.z
        );
        this.cabinLightNode.intensity = rt.cabinLightOn && this.vehicleHasPower(rt) ? 2.6 : 0;
      }

      let drainPerSec = 0;
      if (rt.instance.engineOn) {
        const beltWearFactor = rt.instance.parts.belts.health < 65 ? 1.8 : 1.0;
        const seasonFactor = this.season === 'winter' ? 1.5 : 1.0;
        const lightsLoad = isActive && this.lightsOn ? 0.022 : 0.008;
        drainPerSec = lightsLoad * beltWearFactor * seasonFactor;
      } else {
        if (rt.accOn) drainPerSec += 0.06;
        if (isActive && this.lightsOn) drainPerSec += 0.35;
        if (rt.wipersOn) drainPerSec += 0.14;
        if (rt.cabinLightOn) drainPerSec += 0.07;
        if (rt.hazardLights || rt.leftBlinker || rt.rightBlinker) drainPerSec += 0.25;
      }
      if (drainPerSec > 0 && rt.instance.parts.battery.installed && rt.instance.parts.battery.health > 0) {
        const nextBat = Math.max(0, rt.instance.parts.battery.health - drainPerSec * dt);
        rt.instance.parts.battery.health = nextBat;
        if (!rt.instance.engineOn && nextBat <= 4 && (rt.accOn || rt.hazardLights || (isActive && this.lightsOn))) {
          if (isActive) this.lightsOn = false;
          rt.accOn = false;
          rt.wipersOn = false;
          rt.cabinLightOn = false;
          rt.hazardLights = false;
          rt.leftBlinker = false;
          rt.rightBlinker = false;
          if (this.cabinLightNode) this.cabinLightNode.intensity = 0;
          this.callbacks.onToast('АКБ на техніці сів через електрику/фари! Замініть АКБ на новий у ТО/СТО [H].');
        }
        const prevSynced = this.lastSyncedVehicleBattery[rt.instance.uid];
        if (prevSynced === undefined || Math.floor(nextBat) < prevSynced) {
          this.lastSyncedVehicleBattery[rt.instance.uid] = Math.floor(nextBat);
          this.callbacks.onInteract('vehicle_battery', `${rt.instance.uid}:${nextBat.toFixed(1)}`);
        }
      }
    }

    this.blinkerTimer += dt;
    if (this.blinkerTimer >= 0.48) {
      this.blinkerTimer = 0;
      this.blinkerBlinkPhase = !this.blinkerBlinkPhase;
      if (this.activeVehicleUid) {
        const rt = this.vehicles.get(this.activeVehicleUid);
        if (rt && (rt.leftBlinker || rt.rightBlinker || rt.hazardLights)) {
          gameAudio.playBlinkerTick(this.blinkerBlinkPhase);
        }
      }
    }
    for (const rt of this.vehicles.values()) {
      const lMats = rt.group.userData.blinkerLeftMats as THREE.MeshStandardMaterial[] | undefined;
      const rMats = rt.group.userData.blinkerRightMats as THREE.MeshStandardMaterial[] | undefined;
      const lOn = (rt.leftBlinker || rt.hazardLights) && this.blinkerBlinkPhase;
      const rOn = (rt.rightBlinker || rt.hazardLights) && this.blinkerBlinkPhase;
      lMats?.forEach((m) => { m.emissiveIntensity = lOn ? 3.2 : 0.05; });
      rMats?.forEach((m) => { m.emissiveIntensity = rOn ? 3.2 : 0.05; });
      if (rt.instance.mods?.includes('beacon_light')) {
        const beacons = rt.group.userData.modBeacons as THREE.Object3D[] | undefined;
        const active = rt.instance.engineOn || rt.accOn;
        beacons?.forEach((b) => {
          if (active) b.rotation.y += dt * 7.5;
          const dome = b.children[1] as THREE.Mesh | undefined;
          const dMat = dome?.material as THREE.MeshStandardMaterial | undefined;
          if (dMat) {
            dMat.emissiveIntensity = active ? (this.blinkerBlinkPhase ? 2.8 : 0.9) : 0.25;
          }
        });
      }
    }

    // Progress engine warm-up & cool-down
    for (const rt of this.vehicles.values()) {
      if (rt.instance.engineOn) {
        if (rt.warmupRemaining > 0) {
          rt.warmupRemaining = Math.max(0, rt.warmupRemaining - dt);
          if (rt.warmupRemaining <= 0 && !rt.warmupAnnounced) {
            rt.warmupAnnounced = true;
            if (this.activeVehicleUid === rt.instance.uid) {
              const sp = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId);
              this.callbacks.onToast(`${sp?.name || 'Двигун'} прогріто до робочої температури — можна їхати!`);
            }
          }
        }
      } else {
        if (rt.warmupRemaining < rt.warmupTotal) {
          rt.warmupRemaining = Math.min(rt.warmupTotal, rt.warmupRemaining + dt * 0.08);
          if (rt.warmupRemaining > 2) rt.warmupAnnounced = false;
        }
        rt.instance.engineTemp = Math.max(22, (rt.instance.engineTemp ?? 42) - dt * 0.45);
      }
    }

    if (this.activeVehicleUid) {
      this.updateVehicleDrive(dt, fwd, bwd, lft, rgt, handbrake, clutch);
    } else {
      this.updatePlayerWalk(dt, fwd - bwd, rgt - lft, sprint, jump);
    }

    // Keep Sky Dome centered around camera + Texel-snapped global shadows following player + Zone Culling
    if (this.skyDome) {
      this.skyDome.position.copy(this.camera.position);
    }
    if (this.sunLight.castShadow) {
      const sunAngle = ((this.timeOfDay - 6) / 12) * Math.PI;
      const seasonalElev =
        this.season === 'summer' ? 140 : this.season === 'spring' ? 128 : this.season === 'autumn' ? 115 : 92;
      const sunOx = Math.cos(sunAngle) * 125;
      const sunOy = Math.max(10, Math.sin(sunAngle) * seasonalElev);
      const sunOz = 65;
      const texel = (62 * 2) / Math.max(512, this.sunLight.shadow.mapSize.width);
      const snapX = Math.round(this.playerPos.x / texel) * texel;
      const snapZ = Math.round(this.playerPos.z / texel) * texel;
      this.sunLight.target.position.set(snapX, 0, snapZ);
      this.sunLight.target.updateMatrixWorld();
      this.sunLight.position.set(snapX + sunOx, sunOy, snapZ + sunOz);

      this.shadowFrameCounter++;
      const dlssProfile = DLSS_PROFILES[this.getActiveDlssLevel()] || DLSS_PROFILES[0];
      let shadowInterval = dlssProfile.shadowInterval;
      if (this.graphics.auto120Fps) shadowInterval = Math.max(shadowInterval, this.currentFps < 80 ? 8 : 4);
      if (this.isMobileGpu) shadowInterval = Math.max(shadowInterval, this.currentFps < 45 ? 8 : 4);
      const shadowDirty =
        Boolean(this.activeVehicleUid) ||
        Number.isNaN(this.lastShadowX) ||
        Math.abs(snapX - this.lastShadowX) > 0.25 ||
        Math.abs(snapZ - this.lastShadowZ) > 0.25 ||
        Math.abs(sunOy - this.lastShadowSunY) > 0.5;
      if (shadowDirty && this.shadowFrameCounter >= shadowInterval) {
        this.shadowFrameCounter = 0;
        this.lastShadowX = snapX;
        this.lastShadowZ = snapZ;
        this.lastShadowSunY = sunOy;
        this.sunLight.shadow.needsUpdate = true;
      }
    }

    this.cullFrameCounter++;
    if (this.cullFrameCounter >= 6) {
      this.cullFrameCounter = 0;
      const baseDraw = this.graphics.drawDistance;
      const maxDraw = this.isMobileGpu ? Math.min(baseDraw, Math.max(460, baseDraw * 0.78)) : baseDraw;
      const px = this.playerPos.x;
      const pz = this.playerPos.z;
      for (let i = 0; i < this.distanceZones.length; i++) {
        const z = this.distanceZones[i];
        const dx = z.x - px;
        const dz = z.z - pz;
        const lim = maxDraw + z.radius;
        z.obj.visible = dx * dx + dz * dz <= lim * lim;
      }
    }

    this.updateWeatherAndDust(dt);

    // Emit React HUD telemetry at ~15Hz
    if (nowMs - this.lastTelemetryEmit > 65) {
      this.lastTelemetryEmit = nowMs;
      this.emitTelemetry(handbrake, clutch);
    }
  }

  private resolveCollision(x: number, z: number, radius: number, isVehicle = false): { x: number; z: number; hit: boolean } {
    let rx = x;
    let rz = z;
    let hit = false;

    for (let i = 0; i < this.boxColliders.length; i++) {
      const b = this.boxColliders[i];
      if (b.tag === 'player_house') continue; // handled with doorway logic on foot
      if (b.tag === 'yard_gate' && this.gateOpen) continue;
      if (b.tag === 'yard_wicket' && this.wicketOpen) continue;
      const dx = rx - b.x;
      const dz = rz - b.z;
      if (Math.abs(dx) > b.hw + radius + 2 || Math.abs(dz) > b.hd + radius + 2) continue;
      const cx = Math.max(b.x - b.hw, Math.min(b.x + b.hw, rx));
      const cz = Math.max(b.z - b.hd, Math.min(b.z + b.hd, rz));
      const vx = rx - cx;
      const vz = rz - cz;
      const d2 = vx * vx + vz * vz;
      if (d2 < radius * radius) {
        hit = true;
        const d = Math.sqrt(d2);
        if (d > 0.001) {
          const push = radius - d;
          rx += (vx / d) * push;
          rz += (vz / d) * push;
        } else {
          // Inside box: push along shallowest axis
          const penX = b.hw + radius - Math.abs(dx);
          const penZ = b.hd + radius - Math.abs(dz);
          if (penX < penZ) rx += (dx >= 0 ? 1 : -1) * penX;
          else rz += (dz >= 0 ? 1 : -1) * penZ;
        }
      }
    }

    for (let i = 0; i < this.circleColliders.length; i++) {
      const c = this.circleColliders[i];
      if (c.treeIdx !== undefined && this.cuttableTrees[c.treeIdx]?.cut) continue;
      const dx = rx - c.x;
      const dz = rz - c.z;
      const minR = c.r + radius;
      if (Math.abs(dx) > minR || Math.abs(dz) > minR) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 < minR * minR && d2 > 0.0001) {
        hit = true;
        const d = Math.sqrt(d2);
        const push = minR - d;
        rx += (dx / d) * push;
        rz += (dz / d) * push;
      }
    }

    if (isVehicle) {
      // Vehicles cannot clip through player's house
      const hx = -6.5;
      const hz = -2.5;
      const hw = 3.2;
      const hd = 5.1;
      const cx = Math.max(hx - hw, Math.min(hx + hw, rx));
      const cz = Math.max(hz - hd, Math.min(hz + hd, rz));
      const vx = rx - cx;
      const vz = rz - cz;
      const d2 = vx * vx + vz * vz;
      if (d2 < radius * radius) {
        hit = true;
        const d = Math.max(0.01, Math.sqrt(d2));
        rx += (vx / d) * (radius - d);
        rz += (vz / d) * (radius - d);
      }
    }

    return { x: rx, z: rz, hit };
  }

  private resolveObbCirclePush(
    rx: number,
    rz: number,
    radius: number,
    bx: number,
    bz: number,
    yaw: number,
    hw: number,
    hd: number
  ): { x: number; z: number; hit: boolean } {
    const dx = rx - bx;
    const dz = rz - bz;
    const maxR = hw + hd + radius + 0.5;
    if (Math.abs(dx) > maxR || Math.abs(dz) > maxR) return { x: rx, z: rz, hit: false };
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    // Transform circle center into box local space (Three.js rotation.y: x'=x*cos-z*sin, z'=x*sin+z*cos)
    const lx = dx * cosY - dz * sinY;
    const lz = dx * sinY + dz * cosY;
    const clx = Math.max(-hw, Math.min(hw, lx));
    const clz = Math.max(-hd, Math.min(hd, lz));
    const vx = lx - clx;
    const vz = lz - clz;
    const d2 = vx * vx + vz * vz;
    if (d2 >= radius * radius) return { x: rx, z: rz, hit: false };
    let nlx = lx;
    let nlz = lz;
    if (d2 > 0.0001) {
      const d = Math.sqrt(d2);
      const push = radius - d;
      nlx += (vx / d) * push;
      nlz += (vz / d) * push;
    } else {
      const penX = hw + radius - Math.abs(lx);
      const penZ = hd + radius - Math.abs(lz);
      if (penX < penZ) nlx += (lx >= 0 ? 1 : -1) * penX;
      else nlz += (lz >= 0 ? 1 : -1) * penZ;
    }
    // Transform back to world space
    return {
      x: bx + nlx * cosY + nlz * sinY,
      z: bz - nlx * sinY + nlz * cosY,
      hit: true,
    };
  }

  private resolveEntityHitboxes(
    x: number,
    z: number,
    radius: number,
    skipUid?: string,
    skipAttachedOf?: VehicleInstance
  ): { x: number; z: number; hit: boolean; hitTraffic?: TrafficVehicle } {
    let rx = x;
    let rz = z;
    let hit = false;
    let hitTraffic: TrafficVehicle | undefined;

    for (const [uid, rt] of this.vehicles.entries()) {
      if (uid === skipUid) continue;
      if (skipAttachedOf) {
        if (uid === skipAttachedOf.attachedImplementUid || uid === skipAttachedOf.attachedHeaderUid) continue;
      }
      const hb = (rt.group.userData.hitbox as { hw: number; hd: number; radius: number } | undefined) || {
        hw: 1.05,
        hd: 2.1,
        radius: 2.35,
      };
      const res = this.resolveObbCirclePush(
        rx,
        rz,
        radius,
        rt.group.position.x,
        rt.group.position.z,
        rt.group.rotation.y,
        hb.hw,
        hb.hd
      );
      if (res.hit) {
        rx = res.x;
        rz = res.z;
        hit = true;
      }
    }

    for (let i = 0; i < this.trafficVehicles.length; i++) {
      const tv = this.trafficVehicles[i];
      if (!tv.group.visible) continue;
      const res = this.resolveObbCirclePush(
        rx,
        rz,
        radius,
        tv.group.position.x,
        tv.group.position.z,
        tv.group.rotation.y,
        tv.hw,
        tv.hd
      );
      if (res.hit) {
        rx = res.x;
        rz = res.z;
        hit = true;
        hitTraffic = tv;
      }
    }

    return { x: rx, z: rz, hit, hitTraffic };
  }

  private updatePlayerWalk(dt: number, moveZ: number, moveX: number, sprint: boolean, jump: boolean) {
    const speed = sprint ? 7.8 : 4.2;
    _v1.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); // forward
    _v2.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); // right

    _v3.set(0, 0, 0);
    _v3.addScaledVector(_v1, moveZ);
    _v3.addScaledVector(_v2, moveX);
    if (_v3.lengthSq() > 0.01) {
      _v3.normalize().multiplyScalar(speed * dt);
      const nextX = this.playerPos.x + _v3.x;
      const nextZ = this.playerPos.z + _v3.z;

      // Simple house wall collision so player enters cleanly via the open blue door
      const hx = -6.5;
      const hz = -2.5;
      const inHouseBounds = nextX > hx - 3.3 && nextX < hx + 3.3 && nextZ > hz - 5.2 && nextZ < hz + 5.2;
      const wasInHouse = this.playerPos.x > hx - 3.3 && this.playerPos.x < hx + 3.3 && this.playerPos.z > hz - 5.2 && this.playerPos.z < hz + 5.2;
      const atEastWall = Math.abs(nextX - (hx + 3.1)) < 0.48 && nextZ > hz - 5.2 && nextZ < hz + 5.2;
      const inDoorway = nextZ > hz - 1.65 && nextZ < hz - 0.35;
      const blockedByWall =
        (inHouseBounds !== wasInHouse && (!atEastWall || !inDoorway || !this.doorOpen)) ||
        (atEastWall && (!inDoorway || !this.doorOpen));

      if (!blockedByWall) {
        const res = this.resolveCollision(nextX, nextZ, 0.42, false);
        const entRes = this.resolveEntityHitboxes(res.x, res.z, 0.42);
        this.playerPos.x = entRes.x;
        this.playerPos.z = entRes.z;
      }
      if (this.playerOnGround) {
        gameAudio.playFootstep(sprint);
      }
    }

    const groundY = this.getDriveableSurfaceY(this.playerPos.x, this.playerPos.z);
    const inHouseFloor =
      this.playerPos.x > -9.6 && this.playerPos.x < -3.4 && this.playerPos.z > -7.6 && this.playerPos.z < 2.6;
    const minY = (inHouseFloor ? Math.max(groundY, getTerrainHeight(0, 0) + 0.17) : groundY) + 1.72;
    if (_v3.lengthSq() > 0.0001 && this.playerOnGround) {
      gameAudio.playFootstep(sprint, inHouseFloor);
    }

    if (jump && this.playerOnGround) {
      this.playerVelY = 5.4;
      this.playerOnGround = false;
    }
    this.playerVelY -= 16 * dt;
    this.playerPos.y += this.playerVelY * dt;
    if (this.playerPos.y <= minY) {
      this.playerPos.y = minY;
      this.playerVelY = 0;
      this.playerOnGround = true;
    }

    // Clamp to open world bounds
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -3500, 3500);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -3800, 3500);

    // Subtle walk bob
    const bob = _v3.lengthSq() > 0.001 && this.playerOnGround ? Math.sin(performance.now() * (sprint ? 0.014 : 0.009)) * 0.045 : 0;
    this.camera.position.set(this.playerPos.x, this.playerPos.y + bob, this.playerPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  private getSurfaceRoughnessAt(x: number, z: number): { bump: number; dust: number; surface: 'asphalt' | 'gravel' | 'dirt' } {
    for (let i = 0; i < this.roadSurfaceZones.length; i++) {
      const r = this.roadSurfaceZones[i];
      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const l2 = dx * dx + dz * dz;
      if (l2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((x - r.x1) * dx + (z - r.z1) * dz) / l2));
      const d = Math.hypot(x - (r.x1 + t * dx), z - (r.z1 + t * dz));
      if (d <= r.width * 0.65) {
        return { bump: r.bump, dust: r.dust, surface: r.surface };
      }
    }
    return { bump: 0.45, dust: 0.6, surface: 'dirt' };
  }

  private updateVehicleDrive(
    dt: number,
    fwd: number,
    bwd: number,
    lft: number,
    rgt: number,
    handbrake: boolean,
    clutch: boolean
  ) {
    const rt = this.vehicles.get(this.activeVehicleUid!);
    if (!rt) return;
    const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId)!;
    const rpmRange = getVehicleRpmRange(spec);
    const airEff = 0.72 + ((rt.instance.airFilterHealth ?? 80) / 100) * 0.28;
    const fuelEff = 0.75 + ((rt.instance.fuelFilterHealth ?? 80) / 100) * 0.25;
    const stageMult = (rt.instance.engineStage === 2 ? 1.24 : rt.instance.engineStage === 1 ? 1.12 : 1.0) * airEff * fuelEff;
    const maxSpeedMs = (spec.maxSpeedKmh / 3.6) * stageMult * (rt.instance.parts.engine.health / 100);
    const isDiesel = spec.category === 'tractor' || spec.category === 'combine' || spec.category === 'truck' || spec.category === 'motoblock';

    // Tire grip, Drivetrain (FWD / RWD / 4x4), Diflock & winter/mud wheel slip
    const surfPre = this.getSurfaceRoughnessAt(rt.group.position.x, rt.group.position.z);
    const tireType: TireType = rt.instance.tireType || 'summer';
    const isSlippery = (this.season === 'winter' || this.weather === 'rain') && surfPre.surface === 'dirt';
    const driveMode: DriveMode = rt.instance.driveMode || spec.defaultDriveMode || 'RWD';
    const difflockOn = Boolean(spec.hasDifflock && rt.instance.difflock);

    let gripMult =
      tireType === 'chains'
        ? 1.0
        : tireType === 'winter'
        ? this.season === 'winter' ? 0.96 : 0.88
        : isSlippery ? 0.56 : 0.95;

    if (driveMode === '4x4') {
      gripMult = Math.min(1.08, gripMult + (surfPre.surface === 'dirt' || isSlippery ? 0.28 : 0.06));
    } else if (driveMode === 'FWD') {
      gripMult = Math.min(1.02, gripMult + (isSlippery ? 0.1 : 0.02));
    }
    if (difflockOn) {
      gripMult = Math.min(1.12, gripMult + (surfPre.surface === 'dirt' || isSlippery ? 0.24 : 0.04));
    }
    const hasTwinWheels = Boolean(rt.instance.mods?.includes('twin_wheels'));
    const hasFrontWeights = Boolean(rt.instance.mods?.includes('front_weights'));
    if (hasTwinWheels) {
      gripMult = Math.min(1.18, gripMult + (surfPre.surface === 'dirt' || isSlippery ? 0.22 : 0.05));
    }
    if (hasFrontWeights) {
      gripMult = Math.min(1.18, gripMult + 0.07);
    }

    rt.wheelSlip =
      isSlippery &&
      tireType === 'summer' &&
      driveMode !== '4x4' &&
      !difflockOn &&
      !hasTwinWheels &&
      Math.abs(rt.speed) > 1.2;

    // Responsive Steering
    const keySteer = lft - rgt;
    const rawSteer = Math.abs(keySteer) > 0.05 ? keySteer : -this.input.steerAxis;
    const targetSteer = THREE.MathUtils.clamp(rawSteer, -1, 1) * 0.64;
    rt.steerAngle = THREE.MathUtils.damp(rt.steerAngle, targetSteer, 11.5, dt);

    if (this.throttleStyle === 'slider') {
      if (fwd > 0 && bwd === 0) {
        this.input.throttleLever = THREE.MathUtils.clamp(this.input.throttleLever + dt * 0.85, -1, 1);
      } else if (bwd > 0 && fwd === 0) {
        this.input.throttleLever = THREE.MathUtils.clamp(this.input.throttleLever - dt * 0.85, -1, 1);
      }
      if (handbrake) this.input.throttleLever = 0;
    }
    const lever = this.throttleStyle === 'slider' && Math.abs(this.input.throttleLever) >= 0.04 ? this.input.throttleLever : 0;

    // STRICT Warm-up Lock (без прогріву не їде!)
    const isWarmingUp = rt.instance.engineOn && rt.warmupRemaining > 0;
    const wantsMove = fwd > 0 || bwd > 0 || Math.abs(lever) > 0.04;
    const rpmSpan = rpmRange.maxRpm - rpmRange.idleRpm;

    if (isWarmingUp) {
      const revGas = this.throttleStyle === 'slider' ? Math.abs(lever) : Math.max(fwd, bwd);
      rt.rpm = THREE.MathUtils.damp(rt.rpm, rpmRange.idleRpm + revGas * rpmSpan * 0.55, 6, dt);
      rt.speed = THREE.MathUtils.damp(rt.speed, 0, 9, dt);
      if (wantsMove && !clutch && performance.now() - this.lastDriveHintAt > 2500) {
        this.lastDriveHintAt = performance.now();
        this.callbacks.onToast(`Двигун ще не прогрітий (${Math.ceil(rt.warmupRemaining)} с)! Без прогріву не їде.`);
      }
    } else if (this.controlMode === 'arcade') {
      // ARCADE AUTOMATIC TRANSMISSION (D / N / R, NO CLUTCH)
      const effFwd = this.throttleStyle === 'slider' ? Math.max(0, lever) : fwd;
      const effBwd = this.throttleStyle === 'slider' ? Math.max(0, -lever) : bwd;
      if (wantsMove && !rt.instance.engineOn && performance.now() - this.lastDriveHintAt > 3000) {
        this.lastDriveHintAt = performance.now();
        this.callbacks.onToast('Двигун вимкнено! Утримуйте кнопку стартера або [I] до запуску.');
      }

      if (rt.instance.engineOn && rt.instance.fuel > 0.1) {
        if (rt.autoGear === 'N') {
          rt.gear = 0;
          rt.speed = THREE.MathUtils.damp(rt.speed, 0, handbrake ? 9 : effBwd > 0 ? 10 : 1.2, dt);
          rt.rpm = THREE.MathUtils.damp(rt.rpm, rpmRange.idleRpm + effFwd * rpmSpan * 0.78, 6, dt);
          if (effFwd > 0.1 && performance.now() - this.lastDriveHintAt > 3200) {
            this.lastDriveHintAt = performance.now();
            this.callbacks.onToast('Автомат на N (Нейтраль)! Оберіть D або R (кнопки D/N/R або [R]/[Z]).');
          }
        } else if (rt.autoGear === 'D') {
          if (effFwd > 0 && !handbrake) {
            const targetSp = (this.throttleStyle === 'slider' ? effFwd * maxSpeedMs : maxSpeedMs) * gripMult;
            const accel = (isDiesel ? 7.8 : 10.6) * (driveMode === '4x4' ? 1.12 : 1.0) * gripMult;
            rt.speed = rt.speed < targetSp ? Math.min(targetSp, rt.speed + accel * effFwd * dt) : Math.max(targetSp, rt.speed - accel * dt);
          } else if (effBwd > 0) {
            const brakePow = 13 * effBwd * (rt.instance.parts.brakes.health / 100);
            rt.speed = THREE.MathUtils.damp(rt.speed, 0, brakePow, dt);
          } else {
            rt.speed = THREE.MathUtils.damp(rt.speed, 0, handbrake ? 9 : 1.5, dt);
          }
          rt.speed = Math.max(0, Math.min(maxSpeedMs * gripMult, rt.speed));
          rt.gear = Math.max(1, Math.min(spec.gears, Math.ceil((Math.abs(rt.speed) / Math.max(1, maxSpeedMs)) * spec.gears) || 1));
          rt.rpm = THREE.MathUtils.clamp(
            rpmRange.idleRpm + (Math.abs(rt.speed) / Math.max(1, maxSpeedMs)) * rpmSpan * 0.85 + effFwd * rpmSpan * 0.15,
            rpmRange.idleRpm,
            rpmRange.maxRpm
          );
        } else {
          // Reverse (R)
          const revMax = maxSpeedMs * 0.42 * gripMult;
          if (effFwd > 0 && !handbrake) {
            const accel = (isDiesel ? 6.8 : 9.2) * (driveMode === '4x4' ? 1.12 : 1.0) * gripMult;
            rt.speed = Math.max(-revMax, rt.speed - accel * effFwd * dt);
          } else if (effBwd > 0) {
            const brakePow = 13 * effBwd * (rt.instance.parts.brakes.health / 100);
            rt.speed = THREE.MathUtils.damp(rt.speed, 0, brakePow, dt);
          } else {
            rt.speed = THREE.MathUtils.damp(rt.speed, 0, handbrake ? 9 : 1.8, dt);
          }
          rt.speed = Math.min(0, rt.speed);
          rt.gear = -1;
          rt.rpm = THREE.MathUtils.clamp(
            rpmRange.idleRpm + (Math.abs(rt.speed) / Math.max(1, revMax)) * rpmSpan * 0.72 + effFwd * rpmSpan * 0.14,
            rpmRange.idleRpm,
            rpmRange.maxRpm
          );
        }
      } else {
        rt.rpm = this.ignitionHolding ? rt.rpm : 0;
        rt.speed = THREE.MathUtils.damp(rt.speed, 0, handbrake ? 9 : 2.2, dt);
      }
    } else {
      // SIMULATOR MODE (3 KPP Systems + Clutch Pedal + Ignition + Stall)
      if (rt.instance.engineOn && rt.instance.fuel > 0.1) {
        const gearRatio = rt.gear === -1 ? -0.38 : rt.gear === 0 ? 0 : rt.gear / Math.max(1, spec.gears);
        const gearTopSpeed = maxSpeedMs * Math.abs(gearRatio) * gripMult;
        const effFwd = this.throttleStyle === 'slider' ? Math.max(0, lever) : fwd;
        const effBwd = this.throttleStyle === 'slider' ? Math.max(0, -lever) : bwd;

        if (rt.gear === 0 && effFwd > 0 && performance.now() - this.lastDriveHintAt > 3500) {
          this.lastDriveHintAt = performance.now();
          this.callbacks.onToast('Коробка на нейтралці (N) — увімкніть передачу [R] (зчеплення [Ctrl]).');
        }

        if (rt.gear === 0 || clutch) {
          const targetRpm = rpmRange.idleRpm + effFwd * rpmSpan * 0.85;
          rt.rpm = THREE.MathUtils.damp(rt.rpm, targetRpm, 6, dt);
          rt.speed = THREE.MathUtils.damp(rt.speed, 0, handbrake ? 7 : 0.45, dt);
        } else {
          if (rt.gear >= 3 && Math.abs(rt.speed) < 1.1 && effFwd > 0 && rt.rpm < rpmRange.idleRpm + rpmSpan * 0.22) {
            rt.instance.engineOn = false;
            rt.stalled = true;
            rt.rpm = 0;
            gameAudio.stopEngineLoop();
            gameAudio.playStallSputter();
            this.callbacks.onToast('Двигун заглох! Рушайте з 1-ї передачі або витисніть зчеплення [Ctrl].');
          } else {
            const dir = rt.gear === -1 ? -1 : 1;
            const torque = (isDiesel ? 7.4 : 10.0) * (1.28 - Math.abs(gearRatio) * 0.45) * gripMult * (driveMode === '4x4' ? 1.14 : 1.0);
            if (effFwd > 0 && !handbrake) {
              rt.speed += dir * torque * effFwd * dt;
            }
            if (effBwd > 0) {
              const brakeStrength = 12 * effBwd * (rt.instance.parts.brakes.health / 100);
              rt.speed = THREE.MathUtils.damp(rt.speed, 0, brakeStrength, dt);
            } else {
              rt.speed = THREE.MathUtils.damp(rt.speed, 0, handbrake ? 8 : 0.85, dt);
            }
            rt.speed = THREE.MathUtils.clamp(rt.speed, -maxSpeedMs * 0.38 * gripMult, gearTopSpeed);
            rt.rpm = THREE.MathUtils.clamp(
              rpmRange.idleRpm + (Math.abs(rt.speed) / Math.max(1.5, gearTopSpeed)) * rpmSpan * 0.88 + effFwd * rpmSpan * 0.12,
              rpmRange.idleRpm * 0.8,
              rpmRange.maxRpm
            );
          }
        }
      } else {
        if ((fwd > 0 || bwd > 0 || Math.abs(lever) > 0.1) && performance.now() - this.lastDriveHintAt > 3500) {
          this.lastDriveHintAt = performance.now();
          this.callbacks.onToast('Двигун вимкнено — утримуйте кнопку стартера або [I] до запуску.');
        }
        rt.rpm = this.ignitionHolding ? rt.rpm : 0;
        rt.speed = THREE.MathUtils.damp(rt.speed, 0, 2.5, dt);
      }
    }

    // Engine temperature, overheating, realistic stalling & Neutral fuel consumption
    if (rt.instance.engineOn) {
      const idleBurn = 0.008; // still burns fuel in Neutral!
      const driveBurnMult = driveMode === '4x4' ? 1.12 : 1.0;
      const loadBurn = (Math.abs(rt.speed) * 0.004 + (rt.rpm / Math.max(1, rpmRange.maxRpm)) * 0.006) * driveBurnMult;
      rt.instance.fuel = Math.max(0, rt.instance.fuel - (idleBurn + loadBurn) * dt);
      if (rt.instance.fuel <= 0) {
        rt.instance.engineOn = false;
        gameAudio.stopEngineLoop();
        this.callbacks.onToast('Закінчилося пальне!');
      }

      const coolantFactor = 1.6 - ((rt.instance.coolantLevel ?? 85) / 100) * 0.9;
      const radFactor = 1.5 - (rt.instance.parts.radiator.health / 100) * 0.8;
      const oilFactor = 1.4 - ((rt.instance.oilLevel ?? 85) / 100) * 0.7;
      const rpmNorm = rt.rpm / Math.max(1, rpmRange.maxRpm);
      const targetTemp = 78 + rpmNorm * 24 * Math.max(0.7, coolantFactor * radFactor * oilFactor * 0.65);
      rt.instance.engineTemp = THREE.MathUtils.lerp(rt.instance.engineTemp ?? 42, Math.min(120, targetTemp), dt * 0.18);
      rt.instance.engineHours = +((rt.instance.engineHours ?? 0) + dt / 3600).toFixed(4);

      if ((rt.instance.engineTemp ?? 80) >= 104 && !rt.overheatAnnounced) {
        rt.overheatAnnounced = true;
        this.callbacks.onToast('УВАГА: Двигун перегрівається! Перевірте тосол і радіатор [H].');
      }
      if ((rt.instance.engineTemp ?? 80) >= 115) {
        rt.instance.engineOn = false;
        rt.stalled = true;
        rt.rpm = 0;
        gameAudio.stopEngineLoop();
        gameAudio.playStallSputter();
        this.callbacks.onToast('ПЕРЕГРІВ ДВИГУНА (115°C)! Мотор заглох — остудіть і долийте охолоджувачку!');
      } else if (((rt.instance.fuelFilterHealth ?? 80) < 20 || (rt.instance.oilQuality ?? 80) < 18) && Math.random() < dt * 0.045) {
        rt.instance.engineOn = false;
        rt.stalled = true;
        rt.rpm = 0;
        gameAudio.stopEngineLoop();
        gameAudio.playStallSputter();
        this.callbacks.onToast('Двигун заглох через брудний фільтр/масло! Проведіть ТО [H].');
      }
    }
    gameAudio.updateEngineRpm(rt.rpm, rt.instance.engineOn);

    // Move & turn vehicle with solid object collisions
    const gasActive = fwd > 0 || bwd > 0 || Math.abs(lever) > 0.05;
    const canTurnInPlace = Math.abs(rt.steerAngle) > 0.05 && (spec.category === 'motoblock' ? rt.instance.engineOn && gasActive : Math.abs(rt.speed) > 0.04);
    if (Math.abs(rt.speed) > 0.04 || canTurnInPlace) {
      const speedRatio = Math.min(1.4, Math.abs(rt.speed) / 2.2 + 0.42);
      const dirSign = Math.abs(rt.speed) > 0.08 ? Math.sign(rt.speed) : (lever < -0.05 || bwd > 0 ? -1 : 1);
      const diffTurnMult = rt.instance.difflock ? 0.84 : rt.instance.driveMode === 'FWD' ? 1.05 : 1.0;
      const turnRate = dirSign * speedRatio * rt.steerAngle * diffTurnMult * (spec.category === 'motoblock' ? 1.55 : spec.isArticulated ? 1.15 : 1.28);
      rt.group.rotation.y += turnRate * dt;
      const candX = rt.group.position.x + Math.sin(rt.group.rotation.y) * rt.speed * dt;
      const candZ = rt.group.position.z + Math.cos(rt.group.rotation.y) * rt.speed * dt;
      const hb = (rt.group.userData.hitbox as { hw: number; hd: number; radius: number } | undefined);
      const vehRad = hb
        ? Math.min(hb.hw, hb.hd) * 0.92 + 0.35
        : spec.category === 'combine' || spec.category === 'truck'
        ? 2.2
        : spec.category === 'moto'
        ? 0.85
        : 1.55;
      const col = this.resolveCollision(candX, candZ, vehRad, true);
      const entCol = this.resolveEntityHitboxes(col.x, col.z, vehRad, rt.instance.uid, rt.instance);
      if ((col.hit || entCol.hit) && Math.abs(rt.speed) > 1.8) {
        rt.speed *= entCol.hitTraffic ? 0.15 : 0.25;
        if (entCol.hitTraffic) {
          entCol.hitTraffic.curSpeed = 0;
          gameAudio.playHorn(entCol.hitTraffic.kind === 'truck' || entCol.hitTraffic.kind === 'bus');
        }
      }
      rt.group.position.x = entCol.x;
      rt.group.position.z = entCol.z;
      rt.instance.x = entCol.x;
      rt.instance.z = entCol.z;
      rt.instance.rotationY = rt.group.rotation.y;

      const distStep = Math.abs(rt.speed) * dt;
      rt.kmAccum += distStep / 1000;
      rt.instance.tireWear = Math.max(0, (rt.instance.tireWear ?? 88) - distStep * 0.0012);
      if (rt.kmAccum >= 0.25) {
        this.callbacks.onInteract('km_driven', rt.kmAccum.toFixed(2));
        rt.kmAccum = 0;
      }
    }

    // Moto Race Track checkpoint progression
    if (this.motoRaceActive && spec.category === 'moto') {
      this.motoRaceTimeSec += dt;
      const targetCp = this.motoCheckpoints[this.motoRaceCheckpoint];
      if (targetCp && Math.hypot(rt.group.position.x - targetCp.x, rt.group.position.z - targetCp.z) < 9.5) {
        gameAudio.playHorn(false);
        this.motoRaceCheckpoint++;
        if (this.motoRaceCheckpoint >= this.motoCheckpoints.length) {
          this.motoRaceActive = false;
          this.motoRaceCheckpoint = 0;
          this.setGpsTarget(null);
          this.callbacks.onInteract('moto_race_finish', this.motoRaceTimeSec.toFixed(1));
        } else {
          const nxt = this.motoCheckpoints[this.motoRaceCheckpoint];
          this.setGpsTarget({ x: nxt.x, z: nxt.z });
          this.callbacks.onToast(`Чекпоїнт ${this.motoRaceCheckpoint}/${this.motoCheckpoints.length}!`);
        }
      }
    }

    // Subtle suspension bounce & dirt accumulation on gravel / dirt roads
    if (Math.abs(rt.speed) > 1.2) {
      const dirtRate = (surfPre.surface === 'dirt' ? 0.011 : surfPre.surface === 'gravel' ? 0.007 : 0.002) * (this.weather === 'rain' ? 1.8 : 1.0);
      const prevD = rt.instance.dirt ?? 0;
      const nextD = Math.min(1, prevD + dt * dirtRate);
      if (Math.floor(nextD * 25) !== Math.floor(prevD * 25)) {
        rt.instance.dirt = nextD;
        this.applyVehicleVisualTuning(rt.group, rt.instance);
      } else {
        rt.instance.dirt = nextD;
      }
    }
    const roadJitter =
      surfPre.bump > 0 && Math.abs(rt.speed) > 1.2
        ? Math.sin(rt.wheelSpin * 2.7) * 0.032 * surfPre.bump * Math.min(1, Math.abs(rt.speed) / 8)
        : 0;

    // Realistic gravity & falling when driving off pit rims / ledges (fixes floating over holes!)
    const vehY = this.getDriveableSurfaceY(rt.group.position.x, rt.group.position.z);
    if (rt.group.position.y > vehY + 0.14) {
      rt.velY -= 20.0 * dt;
      rt.group.position.y += rt.velY * dt;
      if (rt.group.position.y <= vehY) {
        rt.group.position.y = vehY;
        rt.velY = 0;
      }
    } else {
      rt.group.position.y = vehY + Math.max(-0.02, roadJitter);
      rt.velY = 0;
    }
    rt.instance.y = rt.group.position.y;

    gameAudio.updateTireSurfaceNoise(Math.abs(rt.speed) * 3.6, surfPre.surface);
    if (bwd > 0 && Math.abs(rt.speed) > 2.2 && this.prevSpeed > rt.speed + 0.12) {
      gameAudio.playBrakeSqueal();
    }
    gameAudio.updateReverseWarning(rt.speed < -0.55 || rt.gear === -1);
    this.prevSpeed = rt.speed;

    // Check Taxi completion upon reaching target village
    if (this.taxiActive && this.taxiTargetPos && Math.hypot(rt.group.position.x - this.taxiTargetPos.x, rt.group.position.z - this.taxiTargetPos.z) < 55) {
      const reward = this.taxiFare;
      this.taxiActive = false;
      this.taxiTargetName = null;
      this.taxiTargetPos = null;
      this.taxiFare = 0;
      this.setGpsTarget(null);
      this.callbacks.onInteract('taxi_complete', String(reward));
    }

    // Crisp wheelbase slope pitch & roll alignment so vehicles hug steep quarry benches cleanly
    const sinY = Math.sin(rt.group.rotation.y);
    const cosY = Math.cos(rt.group.rotation.y);
    const hFront = this.getDriveableSurfaceY(rt.group.position.x + sinY * 2.1, rt.group.position.z + cosY * 2.1);
    const hBack = this.getDriveableSurfaceY(rt.group.position.x - sinY * 2.1, rt.group.position.z - cosY * 2.1);
    const hRight = this.getDriveableSurfaceY(rt.group.position.x + cosY * 1.15, rt.group.position.z - sinY * 1.15);
    const hLeft = this.getDriveableSurfaceY(rt.group.position.x - cosY * 1.15, rt.group.position.z + sinY * 1.15);
    rt.group.rotation.x = THREE.MathUtils.lerp(rt.group.rotation.x, Math.atan2(hBack - hFront, 4.2), Math.min(1, dt * 11));
    rt.group.rotation.z = THREE.MathUtils.lerp(rt.group.rotation.z, Math.atan2(hLeft - hRight, 2.3) + roadJitter * 0.5, Math.min(1, dt * 11));

    // Animate 3D wheels, articulated tractor frame (К-700 / Т-150), steering wheel & gearstick
    rt.wheelSpin += rt.speed * dt * 1.6;
    const allWheels = rt.group.userData.allWheels as THREE.Object3D[] | undefined;
    allWheels?.forEach((w) => {
      w.rotation.x = rt.wheelSpin;
    });
    const articFront = rt.group.userData.articFrontPivot as THREE.Object3D | undefined;
    const articRear = rt.group.userData.articRearPivot as THREE.Object3D | undefined;
    if (articFront && articRear) {
      articFront.rotation.y = rt.steerAngle * 0.55;
      articRear.rotation.y = -rt.steerAngle * 0.42;
    } else {
      const frontWheels = rt.group.userData.frontWheels as THREE.Object3D[] | undefined;
      frontWheels?.forEach((w) => {
        w.rotation.y = rt.steerAngle;
      });
    }
    const sw = rt.group.userData.steeringWheel as THREE.Object3D | undefined;
    if (sw) {
      if (rt.group.userData.isHandlebar) {
        sw.rotation.y = rt.steerAngle * 0.65;
      } else {
        sw.rotation.z = rt.steerAngle * 2.8;
      }
    }
    const gl = rt.group.userData.gearLever as THREE.Object3D | undefined;
    if (gl) gl.rotation.x = rt.gear * 0.08;

    rt.group.updateMatrixWorld(true);

    // Combine 3D animations & Detachable Header Snapping
    const headerPivot = rt.group.userData.headerPivot as THREE.Group | undefined;
    if (headerPivot) {
      rt.headerAnim = THREE.MathUtils.damp(rt.headerAnim, rt.instance.implementLowered ? 1 : 0, 7, dt);
      headerPivot.rotation.x = THREE.MathUtils.lerp(-0.24, 0.04, rt.headerAnim);
      headerPivot.updateMatrixWorld(true);
    }

    if (rt.instance.attachedHeaderUid) {
      const hdrRt = this.vehicles.get(rt.instance.attachedHeaderUid);
      if (hdrRt) {
        if (headerPivot) {
          _v1.set(0, -0.35, 1.38).applyMatrix4(headerPivot.matrixWorld);
          headerPivot.getWorldQuaternion(_q1);
          hdrRt.group.position.copy(_v1);
          hdrRt.group.quaternion.copy(_q1);
        } else {
          const hx = rt.group.position.x + Math.sin(rt.group.rotation.y) * 3.8;
          const hz = rt.group.position.z + Math.cos(rt.group.rotation.y) * 3.8;
          hdrRt.group.position.set(hx, vehY + (rt.instance.implementLowered ? 0.05 : 0.45), hz);
          hdrRt.group.rotation.y = rt.group.rotation.y;
        }
        hdrRt.instance.x = hdrRt.group.position.x;
        hdrRt.instance.z = hdrRt.group.position.z;
        const hReel = hdrRt.group.userData.reel as THREE.Object3D | undefined;
        if (hReel && rt.instance.implementActive) {
          hReel.rotation.x += dt * 5.2;
        }
      }
    }

    const reel = rt.group.userData.reel as THREE.Object3D | undefined;
    if (reel && rt.instance.implementActive) {
      reel.rotation.x += dt * 5.2;
    }

    if (spec.category === 'combine') {
      rt.hopperAnim = THREE.MathUtils.damp(rt.hopperAnim, rt.instance.hopperOpen ? 1 : 0, 6, dt);
      const lidL = rt.group.userData.hopperLidLeft as THREE.Group | undefined;
      const lidR = rt.group.userData.hopperLidRight as THREE.Group | undefined;
      if (lidL) lidL.rotation.z = rt.hopperAnim * 1.85;
      if (lidR) lidR.rotation.z = -rt.hopperAnim * 1.85;

      const hopperGrain = rt.group.userData.hopperGrain as THREE.Mesh | undefined;
      if (hopperGrain) {
        const cap = Math.max(1, spec.cargoCapacity || 6);
        const fillRatio = THREE.MathUtils.clamp(rt.instance.cargoFill / cap, 0, 1);
        hopperGrain.visible = fillRatio > 0.01;
        hopperGrain.scale.y = Math.max(0.05, fillRatio);
        hopperGrain.position.y = 0.08 + fillRatio * 0.34;
      }

      rt.augerAnim = THREE.MathUtils.damp(rt.augerAnim, rt.instance.augerExtended ? 1 : 0, 5.5, dt);
      const augerPivot = rt.group.userData.augerPivot as THREE.Group | undefined;
      if (augerPivot) {
        augerPivot.rotation.y = rt.augerAnim * (Math.PI * 0.48);
      }

      const grainStream = rt.group.userData.grainStream as THREE.Mesh | undefined;
      const isPouring =
        rt.instance.unloadingActive &&
        rt.instance.augerExtended &&
        rt.augerAnim > 0.82 &&
        rt.instance.cargoFill > 0.005;

      if (grainStream) {
        grainStream.visible = isPouring;
        if (isPouring) {
          const wobble = 0.92 + Math.sin(performance.now() * 0.025) * 0.12;
          grainStream.scale.set(wobble, 1, wobble);
        }
      }

      if (isPouring) {
        const drain = Math.min(rt.instance.cargoFill, dt * 1.1);
        rt.instance.cargoFill = Math.max(0, +(rt.instance.cargoFill - drain).toFixed(3));

        let receiver: VehicleRuntime | null = null;
        let recCap = 0;
        for (const other of this.vehicles.values()) {
          if (other.instance.uid === rt.instance.uid) continue;
          const oSpec = VEHICLE_CATALOG.find((s) => s.id === other.instance.specId);
          if (!oSpec || !oSpec.cargoCapacity) continue;
          if (oSpec.category !== 'truck' && oSpec.implementKind !== 'trailer' && oSpec.implementKind !== 'grain_trailer') continue;
          const dist = Math.hypot(
            other.group.position.x - rt.group.position.x,
            other.group.position.z - rt.group.position.z
          );
          if (dist < 10.5 && other.instance.cargoFill < oSpec.cargoCapacity - 0.01) {
            receiver = other;
            recCap = oSpec.cargoCapacity;
            break;
          }
        }

        if (receiver) {
          receiver.instance.cargoFill = Math.min(recCap, +(receiver.instance.cargoFill + drain).toFixed(3));
          receiver.instance.cargoCrop = rt.instance.cargoCrop || 'wheat';
        } else {
          rt.unloadAccum += drain;
          if (rt.unloadAccum >= 0.25) {
            this.callbacks.onInteract('combine_unload', `${rt.instance.cargoCrop || 'wheat'}:${rt.unloadAccum.toFixed(2)}`);
            rt.unloadAccum = 0;
          }
        }

        if (rt.instance.cargoFill <= 0.005) {
          rt.instance.cargoFill = 0;
          rt.instance.unloadingActive = false;
          if (rt.unloadAccum > 0.01) {
            this.callbacks.onInteract('combine_unload', `${rt.instance.cargoCrop || 'wheat'}:${rt.unloadAccum.toFixed(2)}`);
            rt.unloadAccum = 0;
          }
          if (grainStream) grainStream.visible = false;
          this.callbacks.onToast('Бункер комбайна повністю висипано!');
        }
      }
    }

    // Tow attached implement behind tractor or motoblock (smooth lower/raise animation)
    if (rt.instance.attachedImplementUid) {
      const imp = this.vehicles.get(rt.instance.attachedImplementUid);
      if (imp) {
        rt.impLiftAnim = THREE.MathUtils.damp(rt.impLiftAnim, rt.instance.implementLowered ? 1 : 0, 8, dt);
        const distBack = spec.category === 'motoblock' ? 2.4 : 3.8;
        const tx = rt.group.position.x - Math.sin(rt.group.rotation.y) * distBack;
        const tz = rt.group.position.z - Math.cos(rt.group.rotation.y) * distBack;
        const liftOffset = THREE.MathUtils.lerp(0.22, -0.04, rt.impLiftAnim);
        const impY = this.getDriveableSurfaceY(tx, tz) + liftOffset;
        imp.group.position.set(tx, impY, tz);
        imp.group.rotation.y = THREE.MathUtils.lerp(imp.group.rotation.y, rt.group.rotation.y, dt * 4.5);
        imp.instance.x = tx;
        imp.instance.z = tz;
        imp.instance.rotationY = imp.group.rotation.y;

        const impSpec = VEHICLE_CATALOG.find((s) => s.id === imp.instance.specId);
        if (rt.instance.implementLowered && rt.instance.implementActive && impSpec?.implementKind === 'mower' && Math.abs(rt.speed) > 0.3 && this.grassInstanced) {
          const mowRadius = (impSpec.workWidth || 3.2) * 0.78;
          let changed = false;
          for (let i = 0; i < this.mowablePatches.length; i++) {
            const p = this.mowablePatches[i];
            if (p.cut) continue;
            if (Math.hypot(p.x - tx, p.z - tz) < mowRadius) {
              p.cut = true;
              this.grassDummy.position.set(p.x, p.y + 0.08, p.z);
              this.grassDummy.scale.set(p.scale, 0.12, p.scale);
              this.grassDummy.rotation.y = p.rotY;
              this.grassDummy.updateMatrix();
              this.grassInstanced.setMatrixAt(i, this.grassDummy.matrix);
              changed = true;
              this.mowedBuffer++;
              if (this.mowedBuffer >= 6) {
                this.mowedBuffer = 0;
                this.callbacks.onInteract('mow_grass', 'hay');
              }
            }
          }
          if (changed) {
            this.grassInstanced.instanceMatrix.needsUpdate = true;
          }
        }
      }
    }

    // Farming interaction when working a field (requires lowered + turned on!)
    if ((rt.instance.implementLowered || rt.instance.implementActive) && Math.abs(rt.speed) > 0.5) {
      this.checkFieldWork(rt, spec, dt);
    }

    // Update Camera (Fixed First-Person Cockpit OR 3rd-Person Orbit Chase)
    if (this.cockpitView) {
      const localCam = (rt.group.userData.cockpitCamPos as THREE.Vector3) || _v1.set(0, 2.0, -0.4);
      _v2.copy(localCam).applyMatrix4(rt.group.matrixWorld);
      this.camera.position.copy(_v2);
      this.camera.rotation.order = 'YXZ';
      this.vehicleLookYaw = THREE.MathUtils.clamp(this.vehicleLookYaw, -1.55, 1.55);
      this.vehicleLookPitch = THREE.MathUtils.clamp(this.vehicleLookPitch, -0.55, 0.45);
      this.camera.rotation.y = rt.group.rotation.y + Math.PI + this.vehicleLookYaw;
      this.camera.rotation.x = this.vehicleLookPitch;

      // Cockpit interactive 3D levers/switches & board computer raycast
      const cabList = rt.group.userData.cabInteractables as { mesh: THREE.Object3D; action: string; label: string }[] | undefined;
      if (cabList && cabList.length > 0) {
        this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
        let hitAction: string | null = null;
        let hitLabel: string | null = null;
        let minDist = 2.6;
        for (const item of cabList) {
          const hits = this.raycaster.intersectObject(item.mesh, true);
          if (hits.length > 0 && hits[0].distance < minDist) {
            minDist = hits[0].distance;
            hitAction = item.action;
            hitLabel = item.label;
          }
        }
        this.cabAimAction = hitAction;
        this.cabAimLabel = hitLabel;
      } else {
        this.cabAimAction = null;
        this.cabAimLabel = null;
      }
    } else {
      this.cabAimAction = null;
      this.cabAimLabel = null;
      if (!this.pointerDragging && Math.abs(rt.speed) > 1.8) {
        this.vehicleLookYaw = THREE.MathUtils.lerp(this.vehicleLookYaw, 0, dt * 1.4);
      }
      const chaseDist = spec.category === 'combine' || spec.category === 'truck' ? 11.5 : spec.category === 'motoblock' ? 4.2 : 7.5;
      const chaseH = spec.category === 'combine' ? 4.8 : spec.category === 'motoblock' ? 2.2 : 3.4;
      const orbitYaw = rt.group.rotation.y + this.vehicleLookYaw;
      const cx = rt.group.position.x - Math.sin(orbitYaw) * chaseDist * Math.cos(this.vehicleLookPitch * 0.45);
      const cz = rt.group.position.z - Math.cos(orbitYaw) * chaseDist * Math.cos(this.vehicleLookPitch * 0.45);
      const chaseGroundY = this.getDriveableSurfaceY(cx, cz);
      const targetH = vehY + chaseH - this.vehicleLookPitch * 3.0;
      _v1.set(cx, Math.max(targetH, chaseGroundY + 1.8), cz);
      this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(rt.group.position.x, rt.group.position.y + 1.4, rt.group.position.z);
    }

    this.playerPos.set(rt.group.position.x, vehY + 1.72, rt.group.position.z);
  }

  private lastFieldToastAt = 0;
  private checkFieldWork(rt: VehicleRuntime, spec: VehicleSpec, dt: number) {
    const isCombine = spec.category === 'combine';
    const px = rt.group.position.x;
    const pz = rt.group.position.z;
    for (const fv of this.fieldVisuals.values()) {
      const f = fv.field;
      if (f.ownership === 'for_sale') continue;
      if (Math.abs(px - f.x) < f.width / 2 && Math.abs(pz - f.z) < f.depth / 2) {
        const now = performance.now();

        if (isCombine && !rt.instance.attachedHeaderUid) {
          if (now - this.lastFieldToastAt >= 1800) {
            this.lastFieldToastAt = now;
            this.callbacks.onToast('Причепіть жатку комбайна [Q], опустіть [B] і увімкніть [V]!');
          }
          return;
        }
        if (!rt.instance.implementLowered) {
          if (now - this.lastFieldToastAt >= 1800) {
            this.lastFieldToastAt = now;
            this.callbacks.onToast('Інструмент увімкнено, але не опущено! Натисніть «Опустити» [B].');
          }
          return;
        }
        if (!rt.instance.implementActive) {
          if (now - this.lastFieldToastAt >= 1800) {
            this.lastFieldToastAt = now;
            this.callbacks.onToast('Інструмент опущено! Тепер натисніть «Увімкнути» [V].');
          }
          return;
        }

        if (isCombine && f.state === 'ripe') {
          if (!rt.instance.hopperOpen) {
            if (now - this.lastFieldToastAt >= 1800) {
              this.lastFieldToastAt = now;
              this.callbacks.onToast('Відкрийте бункер комбайна [U], щоб молотити врожай!');
            }
            return;
          }
          const cap = Math.max(1, spec.cargoCapacity || 6);
          if (rt.instance.cargoFill >= cap - 0.05) {
            if (now - this.lastFieldToastAt >= 1800) {
              this.lastFieldToastAt = now;
              this.callbacks.onToast('Бункер комбайна повний! Висуньте шнек [O] і висипте зерно [G].');
            }
            return;
          }
          const rate = Math.min(26, 8 + Math.abs(rt.speed) * 2.4);
          f.workProgress = Math.min(100, (f.workProgress ?? 0) + rate * dt);
          if (f.workProgress >= 100) {
            f.workProgress = 0;
            const tons = +(f.hectares * f.yieldPerHa).toFixed(1);
            const inHopper = +Math.min(cap - rt.instance.cargoFill, tons).toFixed(2);
            const overflow = +Math.max(0, tons - inHopper).toFixed(2);
            rt.instance.cargoFill = +(rt.instance.cargoFill + inHopper).toFixed(2);
            rt.instance.cargoCrop = f.crop || 'wheat';
            this.lastFieldToastAt = now;
            this.callbacks.onInteract('field_harvest', `${f.id}:${inHopper.toFixed(1)}:${overflow.toFixed(1)}`);
          } else if (now - this.lastFieldToastAt >= 2600) {
            this.lastFieldToastAt = now;
            this.callbacks.onToast(`Жнива ${f.name}: ${Math.round(f.workProgress)}%`);
          }
        } else if (rt.instance.attachedImplementUid) {
          const imp = this.vehicles.get(rt.instance.attachedImplementUid);
          const impSpec = imp ? VEHICLE_CATALOG.find((s) => s.id === imp.instance.specId) : null;
          if (!impSpec) return;
          const workWidth = impSpec.workWidth || 3.0;
          const rate = Math.min(30, (6 + Math.abs(rt.speed) * 2.2) * (workWidth / 3.2));
          if ((impSpec.implementKind === 'plow' || impSpec.implementKind === 'cultivator') && f.state === 'fallow') {
            f.workProgress = Math.min(100, (f.workProgress ?? 0) + rate * dt);
            if (f.workProgress >= 100) {
              f.workProgress = 0;
              this.callbacks.onInteract('field_plow', f.id);
            } else if (now - this.lastWorkHintAt >= 2600) {
              this.lastWorkHintAt = now;
              this.callbacks.onToast(`Оранка ${f.name}: ${Math.round(f.workProgress)}%`);
            }
          } else if (impSpec.implementKind === 'seeder' && f.state === 'plowed') {
            f.workProgress = Math.min(100, (f.workProgress ?? 0) + rate * dt);
            if (f.workProgress >= 100) {
              f.workProgress = 0;
              this.callbacks.onInteract('field_seed', f.id);
            } else if (now - this.lastWorkHintAt >= 2600) {
              this.lastWorkHintAt = now;
              this.callbacks.onToast(`Посів ${f.name}: ${Math.round(f.workProgress)}%`);
            }
          }
        }
      }
    }
  }

  private updateWeatherAndDust(dt: number) {
    if (this.weatherPoints.visible) {
      const isSnow = this.weather === 'snow' || (this.season === 'winter' && this.weather === 'rain');
      const isWindy = this.weather === 'windy';
      const speedY = isWindy ? 1.9 : isSnow ? 3.5 : 18.0;
      const windDriftX = isWindy ? 7.5 : isSnow ? 1.8 : 2.6;
      const windDriftZ = isWindy ? 2.4 : 0.5;
      const px = this.playerPos.x;
      const py = this.playerPos.y;
      const pz = this.playerPos.z;
      const arr = this.weatherPositions;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += windDriftX * dt;
        arr[i + 1] -= speedY * dt;
        arr[i + 2] += windDriftZ * dt;

        if (arr[i] - px > 30) arr[i] -= 60;
        else if (arr[i] - px < -30) arr[i] += 60;
        if (arr[i + 2] - pz > 30) arr[i + 2] -= 60;
        else if (arr[i + 2] - pz < -30) arr[i + 2] += 60;

        if (arr[i + 1] < py - 4 || arr[i + 1] > py + 26) {
          arr[i] = px + (Math.random() - 0.5) * 60;
          arr[i + 1] = py + 14 + Math.random() * 10;
          arr[i + 2] = pz + (Math.random() - 0.5) * 60;
        }
      }
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
    }

    if (this.activeVehicleUid) {
      const rt = this.vehicles.get(this.activeVehicleUid);
      if (rt && Math.abs(rt.speed) > 1.5) {
        const idx = Math.floor(Math.random() * (this.dustPositions.length / 3)) * 3;
        this.dustPositions[idx] = rt.group.position.x + (Math.random() - 0.5) * 2.2;
        this.dustPositions[idx + 1] = rt.group.position.y + 0.45 + Math.random() * 0.6;
        this.dustPositions[idx + 2] = rt.group.position.z + (Math.random() - 0.5) * 2.2;
        this.dustPoints.geometry.attributes.position.needsUpdate = true;
      }
    }
  }

  private emitTelemetry(handbrake: boolean, clutch: boolean) {
    let nearestVillage = 'Поля Карпівської громади';
    let minD = 99999;
    for (const v of VILLAGES) {
      const d = Math.hypot(v.x - this.playerPos.x, v.z - this.playerPos.z);
      if (d < 360 && d < minD) {
        minD = d;
        nearestVillage = v.name;
      }
    }

    let fieldInfo: TelemetrySnapshot['fieldInfo'] = null;
    for (const fv of this.fieldVisuals.values()) {
      const f = fv.field;
      if (Math.abs(this.playerPos.x - f.x) < f.width / 2 && Math.abs(this.playerPos.z - f.z) < f.depth / 2) {
        fieldInfo = {
          name: f.name,
          ownership:
            f.ownership === 'owned'
              ? 'Ваше'
              : f.ownership === 'rented'
              ? 'Оренда'
              : f.ownership === 'neighbor_contract'
              ? 'Сусідське (+250₴)'
              : 'Продається',
          cropLabel: f.crop ? CROP_CATALOG[f.crop]?.name || f.crop : f.state === 'plowed' ? 'Зоране' : 'Пар',
          soilHealth: f.soilHealth,
          fertilized: f.fertilized,
          workProgress: Math.round(f.workProgress ?? 0),
        };
        break;
      }
    }

    const nearChopStump =
      !this.activeVehicleUid &&
      Math.hypot(this.playerPos.x - this.stumpWorldPos.x, this.playerPos.z - this.stumpWorldPos.z) <= 3.8;

    const prompt = this.findNearestInteractable();
    if (this.activeVehicleUid) {
      const rt = this.vehicles.get(this.activeVehicleUid)!;
      const spec = VEHICLE_CATALOG.find((s) => s.id === rt.instance.specId)!;
      const rpmRange = getVehicleRpmRange(spec);
      const partsArr = Object.values(rt.instance.parts);
      const avgHealth = Math.round(partsArr.reduce((s, p) => s + p.health, 0) / partsArr.length);
      const impRt = rt.instance.attachedImplementUid ? this.vehicles.get(rt.instance.attachedImplementUid) : null;
      const impSpec = impRt ? VEHICLE_CATALOG.find((s) => s.id === impRt.instance.specId) : null;
      const hdrRt = rt.instance.attachedHeaderUid ? this.vehicles.get(rt.instance.attachedHeaderUid) : null;
      const hdrSpec = hdrRt ? VEHICLE_CATALOG.find((s) => s.id === hdrRt.instance.specId) : null;

      this.callbacks.onTelemetry({
        speedKmh: Math.round(Math.abs(rt.speed) * 3.6),
        rpm: Math.round(rt.rpm),
        maxRpm: rpmRange.maxRpm,
        gear: rt.gear,
        autoGear: rt.autoGear,
        clutch: this.controlMode === 'simulator' && clutch ? 1 : 0,
        throttlePct: Math.round(this.input.throttleLever * 100),
        steerDeg: Math.round((-rt.steerAngle / 0.64) * 135),
        engineOn: rt.instance.engineOn,
        accOn: rt.accOn,
        cabinLightOn: rt.cabinLightOn,
        wipersOn: rt.wipersOn,
        carWindowOpen: rt.carWindowOpen,
        hasElectricWindows: this.vehicleHasElectricWindows(spec),
        ignitionHoldProgress: this.ignitionHolding
          ? Math.min(1, this.ignitionHoldSec / Math.max(0.1, this.ignitionNeedSec))
          : 0,
        engineStalled: rt.stalled,
        engineWarmupSecLeft: Math.ceil(rt.warmupRemaining),
        engineWarmupTotalSec: rt.warmupTotal,
        engineTemp: Math.round(rt.instance.engineTemp ?? 42),
        oilLevel: Math.round(rt.instance.oilLevel ?? 84),
        coolantLevel: Math.round(rt.instance.coolantLevel ?? 86),
        batteryHealth: Math.round(rt.instance.parts.battery.health),
        tireType: rt.instance.tireType || 'summer',
        tireWear: Math.round(rt.instance.tireWear ?? 88),
        wheelSlip: rt.wheelSlip,
        driveMode: rt.instance.driveMode || spec.defaultDriveMode || 'RWD',
        availableDriveModes: spec.availableDriveModes ?? ['RWD'],
        hasDifflock: Boolean(spec.hasDifflock),
        difflock: Boolean(spec.hasDifflock && rt.instance.difflock),
        leftBlinker: rt.leftBlinker,
        rightBlinker: rt.rightBlinker,
        hazardLights: rt.hazardLights,
        lightsOn: this.lightsOn,
        fuel: rt.instance.fuel,
        fuelMax: getEffectiveFuelCapacity(spec, rt.instance),
        vehicleName: spec.name,
        vehicleCategory: spec.category,
        vehicleHealth: avgHealth,
        inVehicle: true,
        cockpitView: this.cockpitView,
        handbrake,
        attachedImplementName: impSpec?.name || null,
        attachedHeaderName: hdrSpec?.name || null,
        implementLowered: rt.instance.implementLowered,
        implementActive: rt.instance.implementActive,
        isCombine: spec.category === 'combine',
        isCombineComputerSupported: Boolean(spec.supportsCombineComputer),
        hopperOpen: rt.instance.hopperOpen,
        augerExtended: rt.instance.augerExtended,
        unloadingActive: rt.instance.unloadingActive,
        cargoFill: rt.instance.cargoFill,
        cargoMax: spec.cargoCapacity || 0,
        playerX: this.playerPos.x,
        playerY: this.playerPos.y,
        playerZ: this.playerPos.z,
        playerYaw: rt.group.rotation.y,
        nearestVillage,
        interactPrompt: this.cabAimLabel,
        interactTargetType: this.cabAimAction ? 'cab_switch' : null,
        interactTargetId: this.cabAimAction,
        cabAimAction: this.cabAimAction,
        cabAimLabel: this.cabAimLabel,
        holdingKolun: false,
        holdingPowerTool: null,
        powerToolHoldProgress: 0,
        chainsawStarted: false,
        chainsawHorizontal: false,
        nearChopStump: false,
        kolunWindup: 0,
        holdingRifle: false,
        aiming: false,
        equippedScope: this.getEffectiveScope(),
        rifleId: this.rifleId,
        rifleName: HUNTING_RIFLES[this.rifleId].name,
        ammoLoaded: this.magAmmo[this.rifleId] ?? 0,
        ammoMagSize: HUNTING_RIFLES[this.rifleId].magSize,
        ammoReserve: this.ammoReserve,
        reloading: false,
        reloadProgress: 0,
        scopeZoom: 1,
        scopeRangeM: 0,
        scopeWindMs: this.scopeWindMs,
        breathHold: 100,
        scopeTargetName: null,
        scopeTargetVital: false,
        karcherTargetCleanPct: null,
        taxiActive: this.taxiActive,
        taxiFare: this.taxiFare,
        taxiTargetName: this.taxiTargetName,
        motoRaceActive: this.motoRaceActive,
        motoRaceTimeSec: +this.motoRaceTimeSec.toFixed(1),
        motoRaceCheckpoint: this.motoRaceCheckpoint,
        motoRaceTotalCheckpoints: this.motoCheckpoints.length,
        fieldInfo,
        fps: this.currentFps,
        autoLowTriggered: this.autoLowTriggered,
      });
    } else {
      const rSpec = HUNTING_RIFLES[this.rifleId];
      this.callbacks.onTelemetry({
        speedKmh: 0,
        rpm: 0,
        maxRpm: 6000,
        gear: 0,
        autoGear: 'N',
        clutch: 0,
        throttlePct: 0,
        steerDeg: 0,
        engineOn: false,
        accOn: false,
        cabinLightOn: false,
        wipersOn: false,
        carWindowOpen: false,
        hasElectricWindows: false,
        ignitionHoldProgress: 0,
        engineStalled: false,
        engineWarmupSecLeft: 0,
        engineWarmupTotalSec: 15,
        engineTemp: 25,
        oilLevel: 100,
        coolantLevel: 100,
        batteryHealth: 100,
        tireType: 'summer',
        tireWear: 100,
        wheelSlip: false,
        driveMode: 'RWD',
        availableDriveModes: ['RWD'],
        hasDifflock: false,
        difflock: false,
        leftBlinker: false,
        rightBlinker: false,
        hazardLights: false,
        lightsOn: this.lightsOn,
        fuel: 0,
        fuelMax: 100,
        vehicleName: '',
        vehicleCategory: null,
        vehicleHealth: 100,
        inVehicle: false,
        cockpitView: false,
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
        playerX: this.playerPos.x,
        playerY: this.playerPos.y,
        playerZ: this.playerPos.z,
        playerYaw: this.yaw,
        nearestVillage,
        interactPrompt: prompt?.label || null,
        interactTargetType: prompt?.type || null,
        interactTargetId: prompt?.id || null,
        cabAimAction: null,
        cabAimLabel: null,
        holdingKolun: this.holdingKolun,
        holdingPowerTool: this.activePowerToolId,
        powerToolHoldProgress: this.powerToolHoldProgress,
        chainsawStarted: this.chainsawStarted,
        chainsawHorizontal: this.chainsawHorizontal,
        nearChopStump,
        kolunWindup: Math.round(this.kolunWindup * 100),
        holdingRifle: this.holdingRifle,
        aiming: this.aiming,
        equippedScope: this.getEffectiveScope(),
        rifleId: this.rifleId,
        rifleName: rSpec.name,
        ammoLoaded: this.magAmmo[this.rifleId] ?? 0,
        ammoMagSize: rSpec.magSize,
        ammoReserve: this.ammoReserve,
        reloading: this.reloadTimer > 0,
        reloadProgress: this.reloadTimer > 0 ? 1 - this.reloadTimer / Math.max(0.1, this.reloadTotal) : 0,
        scopeZoom: this.scopeZoom,
        scopeRangeM: this.scopeRangeM,
        scopeWindMs: this.scopeWindMs,
        breathHold: Math.round(this.breathHold * 100),
        scopeTargetName: this.scopeTargetName,
        scopeTargetVital: this.scopeTargetVital,
        karcherTargetCleanPct: this.karcherTargetCleanPct,
        taxiActive: false,
        taxiFare: 0,
        taxiTargetName: null,
        motoRaceActive: false,
        motoRaceTimeSec: 0,
        motoRaceCheckpoint: 0,
        motoRaceTotalCheckpoints: this.motoCheckpoints.length,
        fieldInfo,
        fps: this.currentFps,
        autoLowTriggered: this.autoLowTriggered,
      });
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    gameAudio.stopSawingLoop();
    gameAudio.stopWasherLoop();
    gameAudio.stopEngineLoop();
    this.dlssTarget?.dispose();
    this.dlssMat?.dispose();
    this.dlssQuadGeo?.dispose();
    this.textures?.dispose();
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
