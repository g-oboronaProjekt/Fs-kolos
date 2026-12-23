import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Anchor, CloudRain, Crosshair, Fish, Ship, Sparkles, Trophy, Waves, X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { FishingRodType, PlayerStats, SpeargunId } from '../game/types';
import { SPEARGUNS_CATALOG, getWeatherFishingForecast } from '../game/worldData';

interface FishingModalProps {
  spotId: string;
  stats?: PlayerStats;
  onClose: () => void;
  onCatch: (speciesName: string, weightKg: number, valueUah: number) => void;
  onSpearCatch?: (speciesName: string, weightKg: number, valueUah: number) => void;
  onEquipSpeargun?: (id: SpeargunId) => void;
  onBoatAction?: (action: 'inflate' | 'oars' | 'set_net' | 'collect_net' | 'set_crab' | 'collect_crab') => void;
}

interface RodSpec {
  id: FishingRodType;
  name: string;
  subtitle: string;
  castMaxM: number;
  tensionSafety: number;
  biteSpeed: number;
  baits: string[];
  color: string;
}

const ROD_SPECS: RodSpec[] = [
  {
    id: 'bamboo',
    name: 'Бамбукова вудка',
    subtitle: 'Стартова дідівська класика біля очерету',
    castMaxM: 12,
    tensionSafety: 0.9,
    biteSpeed: 1.0,
    baits: ['Хлібний мʼякуш', 'Червоний червʼяк', 'Тісто з макухою'],
    color: '#ca8a04',
  },
  {
    id: 'float',
    name: 'Звичайна (Поплавкова)',
    subtitle: 'Універсальна телескопічна з котушкою',
    castMaxM: 24,
    tensionSafety: 1.05,
    biteSpeed: 1.15,
    baits: ['Опариш', 'Гнойовий червʼяк', 'Варена кукурудза'],
    color: '#0284c7',
  },
  {
    id: 'feeder',
    name: 'Фідер',
    subtitle: 'Донна снасть з годівницею на великого коропа',
    castMaxM: 48,
    tensionSafety: 1.25,
    biteSpeed: 1.2,
    baits: ['Макуха + горох', 'Полуничний бойл', 'Пучок червʼяків'],
    color: '#16a34a',
  },
  {
    id: 'spinning',
    name: 'Спінінг',
    subtitle: 'Активна проводка блешні на хижака',
    castMaxM: 55,
    tensionSafety: 1.3,
    biteSpeed: 1.25,
    baits: ['Силікон (віброхвіст)', 'Коливна блешня', 'Воблер-мінноу'],
    color: '#dc2626',
  },
  {
    id: 'net',
    name: 'Рибальська сітка (Павук)',
    subtitle: 'Закид сітки з берега на кілька рибин одразу',
    castMaxM: 18,
    tensionSafety: 1.4,
    biteSpeed: 1.35,
    baits: ['Прикормка (макуха + пшениця)', 'Сирий хліб у сітці'],
    color: '#9333ea',
  },
];

interface FishSpecies {
  name: string;
  minKg: number;
  maxKg: number;
  pricePerKg: number;
  strength: number;
  rods: FishingRodType[];
}

const FISH_TABLE: FishSpecies[] = [
  { name: 'Карась сріблястий', minKg: 0.35, maxKg: 1.4, pricePerKg: 110, strength: 0.75, rods: ['bamboo', 'float', 'feeder', 'net'] },
  { name: 'Плоскирка / Плітка', minKg: 0.25, maxKg: 0.9, pricePerKg: 95, strength: 0.65, rods: ['bamboo', 'float', 'net'] },
  { name: 'Короп дзеркальний', minKg: 1.6, maxKg: 6.8, pricePerKg: 165, strength: 1.35, rods: ['float', 'feeder', 'net'] },
  { name: 'Лящ річковий', minKg: 0.9, maxKg: 3.1, pricePerKg: 145, strength: 1.0, rods: ['float', 'feeder', 'net'] },
  { name: 'Окунь смугастий', minKg: 0.3, maxKg: 1.3, pricePerKg: 150, strength: 0.9, rods: ['bamboo', 'float', 'spinning', 'net'] },
  { name: 'Щука звичайна', minKg: 1.2, maxKg: 5.5, pricePerKg: 210, strength: 1.45, rods: ['spinning'] },
  { name: 'Судак інгулецький', minKg: 1.4, maxKg: 4.8, pricePerKg: 245, strength: 1.35, rods: ['spinning', 'feeder'] },
  { name: 'Сом глибинний', minKg: 3.5, maxKg: 11.5, pricePerKg: 230, strength: 1.75, rods: ['feeder', 'spinning'] },
];

const SPOT_NAMES: Record<string, string> = {
  veselyi_stav: 'Ставок Веселий Став (71,90 га)',
  zelenyi_hai: 'Ставок Зелений Гай',
  tykhyi_stav: 'Тихий Став (глибока балка)',
  svobodne_pond: 'Ставок між Свободним та Веселим Ставом',
  krasnivka_pond: 'Ставок біля Краснівки',
  shyroka_pond: 'Великий ставок (Широка Дача — Інгулець)',
  o_dykyi: 'Острів Дикий (р. Інгулець біля Сидорівки — підводне полювання)',
  inhulets_river: 'Річка Інгулець (плесо)',
};

type FishingPhase = 'idle' | 'charging' | 'waiting' | 'bite' | 'fighting' | 'caught' | 'lost';
type FishingTab = 'rods' | 'spearfishing' | 'forecast';

interface SpearTarget {
  id: number;
  name: string;
  x: number;
  y: number;
  vx: number;
  weight: number;
  pricePerKg: number;
  r: number;
  color: string;
}

export const FishingModal: React.FC<FishingModalProps> = ({
  spotId,
  stats,
  onClose,
  onCatch,
  onSpearCatch,
  onEquipSpeargun,
  onBoatAction,
}) => {
  const [activeTab, setActiveTab] = useState<FishingTab>(spotId === 'o_dykyi' ? 'spearfishing' : 'rods');
  const [rodType, setRodType] = useState<FishingRodType>('bamboo');
  const rod = useMemo(() => ROD_SPECS.find((r) => r.id === rodType) || ROD_SPECS[0], [rodType]);
  const [baitIdx, setBaitIdx] = useState(0);

  const [phase, setPhase] = useState<FishingPhase>('idle');
  const [castPower, setCastPower] = useState(50);
  const [fishDistM, setFishDistM] = useState(0);
  const [tension, setTension] = useState(18);
  const [activeFish, setActiveFish] = useState<{ species: FishSpecies; weight: number } | null>(null);
  const [lastResult, setLastResult] = useState<{ name: string; weight: number; value: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState('Оберіть снасть (за замовчуванням Бамбукова) і натисніть «Закинути».');
  const [isReeling, setIsReeling] = useState(false);

  // Spearfishing state
  const [spearMsg, setSpearMsg] = useState('Наведіть приціл гарпуна на рибу і клікніть для пострілу!');
  const [deployedNets, setDeployedNets] = useState(0);
  const [deployedTraps, setDeployedTraps] = useState(0);
  const [spearTargets, setSpearTargets] = useState<SpearTarget[]>([
    { id: 1, name: 'Щука озерна', x: 90, y: 78, vx: 38, weight: 2.6, pricePerKg: 220, r: 19, color: '#84cc16' },
    { id: 2, name: 'Короп трофейний', x: 260, y: 120, vx: -28, weight: 4.1, pricePerKg: 175, r: 22, color: '#f59e0b' },
    { id: 3, name: 'Сом ямний', x: 180, y: 150, vx: 22, weight: 6.4, pricePerKg: 235, r: 25, color: '#64748b' },
    { id: 4, name: 'Судак сріблястий', x: 310, y: 58, vx: -42, weight: 1.9, pricePerKg: 245, r: 17, color: '#cbd5e1' },
  ]);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const reelingRef = useRef(isReeling);
  reelingRef.current = isReeling;
  const castDirRef = useRef(1);
  const waitTimerRef = useRef(0);
  const biteWindowRef = useRef(0);

  const forecast = useMemo(
    () => getWeatherFishingForecast(stats?.season || 'autumn', stats?.weather || 'cloudy'),
    [stats?.season, stats?.weather]
  );

  useEffect(() => {
    setBaitIdx(0);
  }, [rodType]);

  // Animate spearfishing underwater fish targets
  useEffect(() => {
    if (activeTab !== 'spearfishing') return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSpearTargets((prev) =>
        prev.map((t) => {
          let nx = t.x + t.vx * dt;
          let nvx = t.vx;
          if (nx < 32) {
            nx = 32;
            nvx = Math.abs(nvx);
          } else if (nx > 368) {
            nx = 368;
            nvx = -Math.abs(nvx);
          }
          const ny = Math.max(40, Math.min(158, t.y + Math.sin(now * 0.002 + t.id) * 14 * dt));
          return { ...t, x: nx, y: ny, vx: nvx };
        })
      );
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [activeTab]);

  useEffect(() => {
    let last = performance.now();
    let raf = 0;

    const pickFishForRod = () => {
      const pool = FISH_TABLE.filter((f) => f.rods.includes(rodType));
      const spec = pool[Math.floor(Math.random() * pool.length)] || FISH_TABLE[0];
      const spotBonus =
        spotId === 'inhulets_river' || spotId === 'tykhyi_stav' || spotId === 'o_dykyi' || spotId === 'shyroka_pond'
          ? 1.15
          : 1.0;
      const netCount = rodType === 'net' ? 1 + Math.floor(Math.random() * 3) : 1;
      const weight = +(
        (spec.minKg + Math.random() * (spec.maxKg - spec.minKg)) *
        spotBonus *
        netCount
      ).toFixed(2);
      return {
        species: netCount > 1 ? { ...spec, name: `${spec.name} (${netCount} шт. в сітці)` } : spec,
        weight,
      };
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (phaseRef.current === 'charging') {
        setCastPower((prev) => {
          let next = prev + castDirRef.current * dt * 135;
          if (next >= 100) {
            next = 100;
            castDirRef.current = -1;
          } else if (next <= 10) {
            next = 10;
            castDirRef.current = 1;
          }
          return next;
        });
      } else if (phaseRef.current === 'waiting') {
        const speedBoost = rodType === 'spinning' && reelingRef.current ? 2.4 : 1.0;
        waitTimerRef.current -= dt * speedBoost;
        if (rodType === 'spinning' && reelingRef.current) {
          setFishDistM((d) => Math.max(2, d - dt * 4.5));
        }
        if (waitTimerRef.current <= 0) {
          gameAudio.playWaterSplash();
          const candidate = pickFishForRod();
          setActiveFish(candidate);
          biteWindowRef.current = rodType === 'net' ? 4.5 : rodType === 'feeder' ? 3.2 : 2.3;
          setPhase('bite');
          setStatusMsg(rodType === 'net' ? 'У СІТЦІ Є РИБА! Тисніть «ВИТЯГНУТИ СІТКУ»!' : 'КЛЮЄ! Швидко тисніть «ПІДСІКТИ»!');
        }
      } else if (phaseRef.current === 'bite') {
        biteWindowRef.current -= dt;
        if (biteWindowRef.current <= 0) {
          setPhase('lost');
          setStatusMsg('Риба зійшла — не встигли підсікти / витягнути вчасно.');
        }
      } else if (phaseRef.current === 'fighting') {
        const fishPull =
          (activeFish?.species.strength || 1.0) *
          (0.65 + 0.45 * Math.sin(now * 0.005) + (Math.sin(now * 0.013) > 0.65 ? 0.55 : 0));

        setTension((prevT) => {
          const reelLoad = reelingRef.current ? 46 / rod.tensionSafety : -24;
          const nextT = Math.max(5, Math.min(105, prevT + (reelLoad + fishPull * 18 - 10) * dt));
          if (nextT >= 100) {
            setPhase('lost');
            setIsReeling(false);
            setStatusMsg('Снасть обірвалась через надмірний натяг! Відпускайте кнопку в червоній зоні.');
            return 100;
          }
          return nextT;
        });

        setFishDistM((prevD) => {
          const pullRate = reelingRef.current ? 6.2 * rod.tensionSafety : -fishPull * 2.1;
          const nextD = Math.max(0, Math.min(rod.castMaxM + 6, prevD - pullRate * dt));
          if (nextD <= 0.4) {
            setIsReeling(false);
            if (activeFish) {
              const val = Math.round(activeFish.weight * activeFish.species.pricePerKg);
              setLastResult({ name: activeFish.species.name, weight: activeFish.weight, value: val });
              setPhase('caught');
              setStatusMsg(`УСПІХ! Впіймано: ${activeFish.species.name} (${activeFish.weight.toFixed(2)} кг)!`);
              gameAudio.playWaterSplash();
              onCatch(activeFish.species.name, activeFish.weight, val);
            }
            return 0;
          }
          return nextD;
        });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rodType, rod, spotId, activeFish, onCatch]);

  const startChargeOrCast = () => {
    if (phase === 'idle' || phase === 'caught' || phase === 'lost') {
      setPhase('charging');
      setStatusMsg('Тисніть «ЗАКИНУТИ ЗАРАЗ» на потрібній силі!');
    } else if (phase === 'charging') {
      const dist = Math.max(4, Math.round((castPower / 100) * rod.castMaxM));
      setFishDistM(dist);
      setTension(15);
      waitTimerRef.current = (2.1 + Math.random() * 2.8) / rod.biteSpeed;
      gameAudio.playWaterSplash();
      setPhase('waiting');
      setStatusMsg(
        rodType === 'net'
          ? `Сітку закинуто на ${dist} м (${rod.baits[baitIdx]}). Чекайте заходу риби...`
          : rodType === 'spinning'
          ? `Закинуто блешню на ${dist} м. Утримуйте «ПІДМОТУВАТИ» для гри приманки!`
          : `Закинуто на ${dist} м (${rod.baits[baitIdx]}). Слідкуйте за поплавком...`
      );
    }
  };

  const handleStrike = () => {
    if (phase !== 'bite') return;
    gameAudio.playReelClick();
    if (rodType === 'net' && activeFish) {
      const val = Math.round(activeFish.weight * activeFish.species.pricePerKg);
      setLastResult({ name: activeFish.species.name, weight: activeFish.weight, value: val });
      setPhase('caught');
      setStatusMsg(`УСПІХ! Витягнуто сітку: ${activeFish.species.name} (${activeFish.weight.toFixed(2)} кг)!`);
      gameAudio.playWaterSplash();
      onCatch(activeFish.species.name, activeFish.weight, val);
      return;
    }
    setTension(42);
    setPhase('fighting');
    setStatusMsg('ПІДСІЧЕНО! Тягніть рибу та стежте, щоб натяг не зайшов у червону зону!');
  };

  const handleReelStart = () => {
    setIsReeling(true);
    if (phase === 'fighting' || phase === 'waiting') {
      gameAudio.playReelClick();
    }
  };
  const handleReelStop = () => setIsReeling(false);

  const handleShootSpear = (target: SpearTarget) => {
    const ownedGuns = stats?.ownedSpearguns || [];
    if (ownedGuns.length === 0) {
      setSpearMsg('Спочатку придбайте підводну рушницю у рибальському магазині на районі!');
      return;
    }
    const activeGunId = stats?.equippedSpeargun || ownedGuns[0];
    const gun = SPEARGUNS_CATALOG[activeGunId];
    const hitChance = Math.min(0.98, (gun?.accuracy || 75) / 100 + 0.12);
    gameAudio.playWaterSplash();
    if (Math.random() <= hitChance) {
      const val = Math.round(target.weight * target.pricePerKg);
      setSpearMsg(`Влучно (${gun.name})! Впольовано: ${target.name} (${target.weight.toFixed(1)} кг · +${val} ₴)!`);
      if (onSpearCatch) onSpearCatch(target.name, target.weight, val);
      else onCatch(target.name, target.weight, val);
      setSpearTargets((prev) =>
        prev.map((t) =>
          t.id === target.id
            ? {
                ...t,
                x: t.vx > 0 ? 45 : 355,
                weight: +(1.4 + Math.random() * 5.2).toFixed(1),
              }
            : t
        )
      );
    } else {
      setSpearMsg('Гарпун пройшов поруч — риба злякалась та відпливла!');
    }
  };

  const tensionColor = tension > 80 ? 'bg-red-500' : tension > 55 ? 'bg-amber-400' : 'bg-lime-400';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-stone-950 border border-stone-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-900 border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <Fish className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Риболовля · {SPOT_NAMES[spotId] || 'Ставок Веселий Став'}
              </h2>
              <p className="text-xs text-stone-400">
                Вудки, Сітки, Підводне полювання, Надувний катер та Прогноз кльову
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal tabs */}
        <div className="flex flex-wrap gap-1.5 px-4 py-2.5 bg-stone-900/70 border-b border-stone-800">
          <button
            onClick={() => setActiveTab('rods')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              activeTab === 'rods' ? 'bg-sky-500 text-stone-950' : 'bg-stone-900 text-stone-300 border border-stone-800'
            }`}
          >
            <Fish className="w-3.5 h-3.5" />
            <span>Вудки та сітка</span>
          </button>
          <button
            onClick={() => setActiveTab('spearfishing')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              activeTab === 'spearfishing'
                ? 'bg-sky-500 text-stone-950'
                : 'bg-stone-900 text-stone-300 border border-stone-800'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Підводне полювання та Катер</span>
          </button>
          <button
            onClick={() => setActiveTab('forecast')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              activeTab === 'forecast'
                ? 'bg-sky-500 text-stone-950'
                : 'bg-stone-900 text-stone-300 border border-stone-800'
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" />
            <span>Прогноз кльову, погоди та грибів</span>
          </button>
        </div>

        {activeTab === 'rods' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                <div className="text-xs font-bold text-stone-300">Оберіть вудку / сітку</div>
                <div className="space-y-1.5">
                  {ROD_SPECS.map((r) => {
                    const locked = phase === 'waiting' || phase === 'bite' || phase === 'fighting';
                    const owned = !stats || stats.ownedRods.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        disabled={locked || !owned}
                        onClick={() => setRodType(r.id)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                          rodType === r.id
                            ? 'bg-sky-950/60 border-sky-400 text-white'
                            : 'bg-stone-950 border-stone-800 text-stone-300 hover:border-stone-600'
                        } disabled:opacity-45`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>{r.name}</span>
                          <span className="font-mono-tech text-[10px] text-sky-300">
                            {owned ? `до ${r.castMaxM} м` : 'Не куплено'}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">{r.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                <div className="text-xs font-bold text-stone-300">Наживка / Приманка</div>
                <div className="space-y-1.5">
                  {rod.baits.map((b, idx) => (
                    <button
                      key={b}
                      disabled={phase === 'waiting' || phase === 'bite' || phase === 'fighting'}
                      onClick={() => setBaitIdx(idx)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs border ${
                        baitIdx === idx
                          ? 'bg-amber-600/20 border-amber-500 text-amber-200 font-semibold'
                          : 'bg-stone-950 border-stone-800 text-stone-300'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 flex flex-col justify-between gap-4">
              <div className="relative h-64 sm:h-72 rounded-xl overflow-hidden border border-stone-700 bg-gradient-to-b from-sky-900 via-teal-900 to-slate-950 flex flex-col justify-between p-4">
                <div className="flex items-center justify-between z-10">
                  <div className="px-2.5 py-1 rounded bg-black/60 text-xs font-semibold text-sky-200 flex items-center gap-1.5">
                    <Waves className="w-3.5 h-3.5" />
                    <span>{rod.name}</span>
                  </div>
                  <div className="px-2.5 py-1 rounded bg-black/60 font-mono-tech text-xs text-amber-300 tabular-nums">
                    {phase === 'idle' || phase === 'charging'
                      ? `Сила закиду: ${Math.round(castPower)}%`
                      : `Дистанція: ${fishDistM.toFixed(1)} м`}
                  </div>
                </div>

                <svg viewBox="0 0 400 180" className="absolute inset-0 w-full h-full pointer-events-none">
                  <rect x="0" y="72" width="400" height="108" fill="rgba(12, 74, 110, 0.45)" />
                  <line x1="0" y1="72" x2="400" y2="72" stroke="rgba(186, 230, 253, 0.4)" strokeWidth="1.5" />

                  {rodType === 'net' ? (
                    <path d="M 30 176 L 155 48 L 245 48" stroke="#a855f7" strokeWidth="3" fill="none" />
                  ) : (
                    <path
                      d={phase === 'fighting' ? 'M 20 178 Q 95 95 190 52' : 'M 20 178 Q 110 85 215 36'}
                      stroke={rod.color}
                      strokeWidth={rodType === 'bamboo' ? 5 : 3.5}
                      fill="none"
                      strokeLinecap="round"
                    />
                  )}

                  {(phase === 'waiting' || phase === 'bite' || phase === 'fighting') && (
                    <>
                      <line
                        x1={rodType === 'net' ? 245 : phase === 'fighting' ? 190 : 215}
                        y1={rodType === 'net' ? 48 : phase === 'fighting' ? 52 : 36}
                        x2={215 + Math.min(155, (fishDistM / Math.max(1, rod.castMaxM)) * 145)}
                        y2={phase === 'bite' ? 84 : phase === 'fighting' ? 105 : 72}
                        stroke="#e2e8f0"
                        strokeWidth="1.2"
                      />
                      {rodType === 'net' ? (
                        <polygon
                          points={`${210 + Math.min(130, (fishDistM / 18) * 120)},78 ${250 + Math.min(130, (fishDistM / 18) * 120)},78 ${230 + Math.min(130, (fishDistM / 18) * 120)},122`}
                          fill="rgba(192,132,252,0.35)"
                          stroke="#e9d5ff"
                          strokeDasharray="3 2"
                        />
                      ) : phase === 'fighting' ? (
                        <g transform={`translate(${215 + Math.min(155, (fishDistM / Math.max(1, rod.castMaxM)) * 145)}, 108)`}>
                          <ellipse cx="0" cy="0" rx="14" ry="7" fill="#f59e0b" />
                          <polygon points="12,0 22,-6 22,6" fill="#d97706" />
                        </g>
                      ) : (
                        <g
                          transform={`translate(${215 + Math.min(155, (fishDistM / Math.max(1, rod.castMaxM)) * 145)}, ${
                            phase === 'bite' ? 82 : 70
                          })`}
                        >
                          <circle
                            cx="0"
                            cy="4"
                            r={phase === 'bite' ? 14 : 9}
                            fill="none"
                            stroke="rgba(224,242,254,0.45)"
                            strokeWidth="1.4"
                          />
                          <rect x="-2.5" y="-10" width="5" height="14" rx="2" fill="#ef4444" />
                          <rect x="-2.5" y="0" width="5" height="6" fill="#f8fafc" />
                        </g>
                      )}
                    </>
                  )}
                </svg>

                <div className="z-10 flex flex-col items-center justify-center my-auto">
                  {phase === 'bite' && (
                    <button
                      onClick={handleStrike}
                      className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-display text-lg font-bold shadow-2xl border-2 border-amber-300"
                    >
                      {rodType === 'net' ? 'ВИТЯГНУТИ СІТКУ!' : 'КЛЮЄ! ПІДСІКТИ!'}
                    </button>
                  )}
                  {phase === 'caught' && lastResult && (
                    <div className="px-5 py-3 rounded-xl bg-stone-950/92 border border-lime-400 text-center shadow-2xl">
                      <div className="flex items-center justify-center gap-1.5 text-lime-400 font-bold text-sm">
                        <Trophy className="w-4 h-4" />
                        <span>Трофейний улов!</span>
                      </div>
                      <div className="text-lg font-bold text-white mt-0.5">{lastResult.name}</div>
                      <div className="text-xs font-mono-tech text-amber-300 tabular-nums">
                        Вага: {lastResult.weight.toFixed(2)} кг · Вартість: {lastResult.value} ₴
                      </div>
                    </div>
                  )}
                </div>

                <div className="z-10 px-3 py-1.5 rounded-lg bg-black/70 text-xs text-stone-100 text-center">{statusMsg}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-stone-900 border border-stone-800 space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-stone-300">Сила закиду</span>
                    <span className="font-mono-tech text-amber-400 tabular-nums">{Math.round(castPower)}%</span>
                  </div>
                  <div className="w-full h-3 rounded bg-stone-800 overflow-hidden">
                    <div style={{ width: `${castPower}%` }} className="h-full bg-sky-400" />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-stone-900 border border-stone-800 space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-stone-300">Натяг жилки / снасті</span>
                    <span className={`font-mono-tech tabular-nums ${tension > 80 ? 'text-red-400 font-bold' : 'text-lime-400'}`}>
                      {Math.round(tension)}%
                    </span>
                  </div>
                  <div className="w-full h-3 rounded bg-stone-800 overflow-hidden">
                    <div style={{ width: `${Math.min(100, tension)}%` }} className={`h-full transition-all duration-75 ${tensionColor}`} />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {(phase === 'idle' || phase === 'charging' || phase === 'caught' || phase === 'lost') && (
                  <button
                    onClick={startChargeOrCast}
                    className="flex-1 py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Anchor className="w-4 h-4" />
                    <span>{phase === 'charging' ? 'ЗАКИНУТИ ЗАРАЗ' : 'РОЗПОЧАТИ ЗАКИД'}</span>
                  </button>
                )}

                {phase === 'bite' && (
                  <button
                    onClick={handleStrike}
                    className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{rodType === 'net' ? 'ВИТЯГНУТИ СІТКУ!' : 'ПІДСІКТИ РИБУ!'}</span>
                  </button>
                )}

                {(phase === 'waiting' || phase === 'fighting') && rodType !== 'net' && (
                  <button
                    onPointerDown={handleReelStart}
                    onPointerUp={handleReelStop}
                    onPointerLeave={handleReelStop}
                    onPointerCancel={handleReelStop}
                    className={`flex-1 py-3.5 px-4 rounded-xl font-bold text-sm select-none shadow-lg transition-colors ${
                      isReeling ? 'bg-amber-500 text-stone-950' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {phase === 'waiting'
                      ? rodType === 'spinning'
                        ? 'ПІДМОТУВАТИ ПРИМАНКУ (Утримуйте)'
                        : 'ПІДТЯГНУТИ ПОПЛАВОК'
                      : isReeling
                      ? 'ТЯГНЕМО РИБУ... (Відпустіть щоб зменшити натяг)'
                      : 'ТЯГНУТИ КОТУШКОЮ (Утримуйте)'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'spearfishing' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                <div className="text-xs font-bold text-stone-200 flex items-center gap-1.5">
                  <Ship className="w-4 h-4 text-sky-400" />
                  <span>Човен, Весла, Сітки та Раколовки</span>
                </div>
                <div className="text-[11px] text-stone-400">
                  Надувний катер: <b className="text-stone-200">{stats?.boatOwned ? 'У власності' : 'Не куплено'}</b>
                  {stats?.boatOwned && (
                    <>
                      {' · '}
                      {stats.boatInflated ? 'Накачаний' : 'Складений'} ·{' '}
                      {stats.oarsDeployed ? 'Весла поставлені' : 'Без весел'}
                    </>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    disabled={!stats?.boatOwned}
                    onClick={() => onBoatAction?.('inflate')}
                    className="py-1.5 px-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-[11px] font-semibold"
                  >
                    {stats?.boatInflated ? 'Спустити човен' : 'Накачати човен'}
                  </button>
                  <button
                    disabled={!stats?.boatOwned || !stats?.boatInflated}
                    onClick={() => onBoatAction?.('oars')}
                    className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-[11px] font-semibold"
                  >
                    {stats?.oarsDeployed ? 'Прибрати весла' : 'Поставити весла'}
                  </button>
                  <button
                    disabled={(stats?.fishNetsStock || 0) <= 0}
                    onClick={() => {
                      setDeployedNets((n) => n + 1);
                      onBoatAction?.('set_net');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-[11px] font-semibold"
                  >
                    Поставити сітку ({stats?.fishNetsStock || 0})
                  </button>
                  <button
                    disabled={deployedNets <= 0}
                    onClick={() => {
                      setDeployedNets((n) => Math.max(0, n - 1));
                      onBoatAction?.('collect_net');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-[11px] font-bold"
                  >
                    Перевірити сітки ({deployedNets})
                  </button>
                  <button
                    disabled={(stats?.crabTrapsStock || 0) <= 0}
                    onClick={() => {
                      setDeployedTraps((n) => n + 1);
                      onBoatAction?.('set_crab');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-rose-700 hover:bg-rose-600 disabled:opacity-40 text-white text-[11px] font-semibold"
                  >
                    Поставити раколовку ({stats?.crabTrapsStock || 0})
                  </button>
                  <button
                    disabled={deployedTraps <= 0}
                    onClick={() => {
                      setDeployedTraps((n) => Math.max(0, n - 1));
                      onBoatAction?.('collect_crab');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-[11px] font-bold"
                  >
                    Витягти раколовки ({deployedTraps})
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                <div className="text-xs font-bold text-stone-200">Підводні рушниці (Оз. Дикий / Річка)</div>
                {(Object.keys(SPEARGUNS_CATALOG) as SpeargunId[]).map((gid) => {
                  const g = SPEARGUNS_CATALOG[gid];
                  const owned = stats?.ownedSpearguns?.includes(gid);
                  const equipped = stats?.equippedSpeargun === gid;
                  return (
                    <button
                      key={gid}
                      disabled={!owned}
                      onClick={() => onEquipSpeargun?.(gid)}
                      className={`w-full text-left p-2.5 rounded-lg border ${
                        equipped
                          ? 'bg-sky-950/70 border-sky-400 text-white'
                          : 'bg-stone-950 border-stone-800 text-stone-300'
                      } disabled:opacity-45`}
                    >
                      <div className="flex justify-between text-xs font-bold">
                        <span>{g.name}</span>
                        <span className="text-sky-300">{owned ? (equipped ? 'В руках' : 'Обрати') : 'В магазині'}</span>
                      </div>
                      <div className="text-[10px] text-stone-400 mt-0.5">
                        Сила: {g.power} · Точність: {g.accuracy}% · Шум: {g.noise}%
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-3">
              <div className="relative h-64 sm:h-80 rounded-xl overflow-hidden border border-cyan-700/70 bg-gradient-to-b from-cyan-900 via-teal-950 to-slate-950 p-3 flex flex-col justify-between">
                <div className="flex justify-between text-xs text-cyan-200 z-10">
                  <span className="px-2 py-0.5 rounded bg-black/50">Підводний режим · Клікайте по рибі для пострілу</span>
                  <span className="px-2 py-0.5 rounded bg-black/50 font-mono-tech">
                    Видимість: {spotId === 'o_dykyi' ? 'Кришталева (Острів Дикий, Інгулець)' : 'Добра (2.5 м)'}
                  </span>
                </div>

                <svg viewBox="0 0 400 180" className="absolute inset-0 w-full h-full cursor-crosshair">
                  {spearTargets.map((t) => (
                    <g
                      key={t.id}
                      transform={`translate(${t.x}, ${t.y}) scale(${t.vx >= 0 ? 1 : -1}, 1)`}
                      onClick={() => handleShootSpear(t)}
                      className="cursor-pointer hover:opacity-90"
                    >
                      <ellipse cx="0" cy="0" rx={t.r} ry={t.r * 0.45} fill={t.color} />
                      <polygon points={`${-t.r + 2},0 ${-t.r - 11},-8 ${-t.r - 11},8`} fill={t.color} />
                      <circle cx={t.r * 0.55} cy={-2} r="2.2" fill="#0f172a" />
                    </g>
                  ))}
                </svg>

                <div className="z-10 px-3 py-1.5 rounded-lg bg-black/70 text-xs text-cyan-100 text-center">{spearMsg}</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'forecast' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
              <div className="text-xs text-stone-400">Прогноз кльову риби</div>
              <div className="text-xl font-bold text-sky-300">
                {forecast.fishingBite} ({forecast.bitePct}%)
              </div>
              <div className="w-full h-2.5 rounded bg-stone-800 overflow-hidden">
                <div style={{ width: `${forecast.bitePct}%` }} className="h-full bg-sky-400" />
              </div>
              <p className="text-xs text-stone-300 pt-1">
                Найнадійніше клює у хмарну погоду, ранковий туман та після теплого дощу.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
              <div className="text-xs text-stone-400">Прогноз грибів (вешенки, шампіньйони, синьоножки)</div>
              <div className={`text-lg font-bold ${forecast.mushroomsActive ? 'text-lime-400' : 'text-amber-300'}`}>
                {forecast.mushroomsActive ? 'Грибна хвиля активна!' : 'Помірна поява грибів'}
              </div>
              <p className="text-xs text-stone-300">{forecast.mushroomText}</p>
            </div>

            <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-1.5">
              <div className="text-xs text-stone-400">Стан ґрунтових доріг і прохідність</div>
              <div className="text-sm font-bold text-white">{forecast.mudRisk}</div>
            </div>

            <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-1.5">
              <div className="text-xs text-stone-400">Порада синоптика на завтра</div>
              <div className="text-sm font-bold text-amber-200">{forecast.nextWeatherHint}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
