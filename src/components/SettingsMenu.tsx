import React, { useState } from 'react';
import { FolderCode, Gamepad2, Home, KeyRound, Monitor, Save, Sliders, Volume2, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import {
  DAYS_PER_SEASON,
  DLSS_PROFILES,
  GRAPHICS_PRESETS,
  SEASON_LABELS,
  SEASONS_ORDER,
  TIME_SCALE_OPTIONS,
  WEATHER_LABELS,
} from '../game/worldData';
import {
  ControlMode,
  DlssLevel,
  GraphicsPreset,
  GraphicsSettings,
  KeyBindings,
  SaveSlotMeta,
  Season,
  SteerStyle,
  ThrottleStyle,
  WeatherType,
} from '../game/types';

interface VolumeChannels {
  engine: number;
  transmission: number;
  environment: number;
}

interface SettingsMenuProps {
  graphics: GraphicsSettings;
  controlMode: ControlMode;
  throttleStyle: ThrottleStyle;
  steerStyle: SteerStyle;
  keyBindings: KeyBindings;
  touchEnabled: boolean;
  season: Season;
  seasonDay: number;
  weather: WeatherType;
  timeScale: number;
  volumes: VolumeChannels;
  saveSlots: (SaveSlotMeta | null)[];
  onChangeGraphics: (g: GraphicsSettings) => void;
  onChangeControlMode: (m: ControlMode) => void;
  onChangeThrottleStyle: (t: ThrottleStyle) => void;
  onChangeSteerStyle: (s: SteerStyle) => void;
  onChangeKeyBindings: (kb: KeyBindings) => void;
  onChangeVolumes: (v: VolumeChannels) => void;
  onUnlockCheat: () => void;
  onToggleTouch: () => void;
  onChangeSeasonWeather: (s: Season, w: WeatherType) => void;
  onChangeTimeScale: (scale: number) => void;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onReturnToMainMenu: () => void;
  onClose: () => void;
}

type SettingsTab = 'graphics' | 'controls' | 'saves' | 'unity';

export const SettingsMenu: React.FC<SettingsMenuProps> = ({
  graphics,
  controlMode,
  throttleStyle,
  steerStyle,
  keyBindings,
  touchEnabled,
  season,
  seasonDay,
  weather,
  timeScale,
  volumes,
  saveSlots,
  onChangeGraphics,
  onChangeControlMode,
  onChangeThrottleStyle,
  onChangeSteerStyle,
  onChangeKeyBindings,
  onChangeVolumes,
  onUnlockCheat,
  onToggleTouch,
  onChangeSeasonWeather,
  onChangeTimeScale,
  onSaveSlot,
  onLoadSlot,
  onReturnToMainMenu,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('graphics');
  const [listeningKey, setListeningKey] = useState<keyof KeyBindings | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState(false);

  const applyPreset = (preset: GraphicsPreset) => {
    onChangeGraphics({ ...GRAPHICS_PRESETS[preset] });
  };

  const handleRemap = (field: keyof KeyBindings, e: React.KeyboardEvent) => {
    e.preventDefault();
    onChangeKeyBindings({ ...keyBindings, [field]: e.code });
    setListeningKey(null);
  };

  const submitSecretCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (codeInput.trim() === '1799') {
      setCodeError(false);
      setCodeInput('');
      onUnlockCheat();
    } else {
      setCodeError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="w-full max-w-4xl h-[88vh] flex flex-col bg-stone-900 border border-stone-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sliders className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">Налаштування та Пауза — STAV 3D</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onReturnToMainMenu}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-red-900/80 border border-stone-700 hover:border-red-500/70 text-xs font-semibold text-stone-100 transition-colors"
            >
              <Home className="w-4 h-4 text-amber-400" />
              <span>Головне меню</span>
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-300" title="Продовжити гру">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 py-2.5 bg-stone-950/60 border-b border-stone-800">
          <button
            onClick={() => setTab('graphics')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'graphics' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            <Monitor className="w-4 h-4" />
            Графіка, Звук і Погода
          </button>
          <button
            onClick={() => setTab('controls')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'controls' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Керування і Чіт-код
          </button>
          <button
            onClick={() => setTab('saves')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'saves' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            <Save className="w-4 h-4" />
            Збереження (Офлайн)
          </button>
          <button
            onClick={() => setTab('unity')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'unity' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            <FolderCode className="w-4 h-4" />
            Unity (Android APK / Windows EXE)
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto touch-pan-y p-5 space-y-5">
          {tab === 'graphics' && (
            <div className="space-y-5">
              {/* 3 Independent Audio Volume Sliders */}
              <div className="p-4 rounded-lg bg-stone-950 border border-stone-800 space-y-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-stone-200">
                  <Volume2 className="w-4 h-4 text-amber-400" />
                  <span>Регулювання звуку (3 окремі канали)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <div className="flex justify-between text-stone-300">
                      <span>Двигун і форсунки</span>
                      <span className="font-mono-tech text-amber-300 tabular-nums">{Math.round(volumes.engine * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volumes.engine}
                      onChange={(e) => onChangeVolumes({ ...volumes, engine: parseFloat(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-stone-300">
                      <span>Трансмісія і колеса</span>
                      <span className="font-mono-tech text-amber-300 tabular-nums">{Math.round(volumes.transmission * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volumes.transmission}
                      onChange={(e) => onChangeVolumes({ ...volumes, transmission: parseFloat(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-stone-300">
                      <span>Природа, пили, зброя</span>
                      <span className="font-mono-tech text-amber-300 tabular-nums">{Math.round(volumes.environment * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volumes.environment}
                      onChange={(e) => onChangeVolumes({ ...volumes, environment: parseFloat(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </label>
                </div>
              </div>

              {/* 4 Main Presets */}
              <div>
                <div className="text-xs font-semibold text-stone-300 mb-2">Основні режими якості</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as GraphicsPreset[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => applyPreset(p)}
                      className={`py-2.5 rounded-lg text-xs font-bold border transition-colors ${
                        graphics.preset === p
                          ? 'bg-amber-600 text-stone-950 border-amber-400'
                          : 'bg-stone-950 text-stone-200 border-stone-800 hover:border-stone-600'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* DLSS 1-5 Super-Resolution & Auto 120 FPS */}
              {(() => {
                const activeDlss = (graphics.dlssLevel ?? 0) as DlssLevel;
                const prof = DLSS_PROFILES[activeDlss] || DLSS_PROFILES[0];
                return (
                  <div className="p-4 rounded-lg bg-stone-950 border border-emerald-700/60 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-emerald-300">
                          DLSS 1–5 (CAS Super-Resolution) · до 120 FPS
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">{prof.desc}</div>
                      </div>
                      <span className="font-mono-tech text-[11px] font-bold px-2.5 py-1 rounded bg-emerald-950 border border-emerald-600/50 text-emerald-300 tabular-nums">
                        Рендер {Math.round(prof.scale * 100)}% · CAS {Math.round(prof.sharpness * 100)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {([0, 1, 2, 3, 4, 5] as DlssLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          onClick={() =>
                            onChangeGraphics({
                              ...graphics,
                              dlssLevel: lvl,
                              fpsLimit: lvl >= 3 ? 120 : graphics.fpsLimit,
                            })
                          }
                          className={`py-2 rounded-lg text-xs font-bold border transition-colors ${
                            activeDlss === lvl
                              ? 'bg-emerald-500 text-stone-950 border-emerald-300'
                              : 'bg-stone-900 text-stone-200 border-stone-700 hover:border-emerald-600/70'
                          }`}
                        >
                          {DLSS_PROFILES[lvl].shortName}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                      <span className="text-stone-200">
                        Авто-буст 120 FPS (динамічний рендер + розумні тіні навіть на максимальній графіці)
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(graphics.auto120Fps)}
                        onChange={(e) =>
                          onChangeGraphics({
                            ...graphics,
                            auto120Fps: e.target.checked,
                            fpsLimit: e.target.checked ? 120 : graphics.fpsLimit,
                            dlssLevel: e.target.checked && activeDlss === 0 ? 3 : activeDlss,
                          })
                        }
                        className="w-4 h-4 accent-emerald-500 shrink-0"
                      />
                    </label>
                  </div>
                );
              })()}

              {/* Individual Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                  <span className="text-stone-300">Роздільна здатність</span>
                  <select
                    value={graphics.resolution}
                    onChange={(e) => onChangeGraphics({ ...graphics, resolution: e.target.value as GraphicsSettings['resolution'] })}
                    className="bg-stone-900 border border-stone-700 rounded px-2 py-1 text-white"
                  >
                    <option value="720p">1280×720</option>
                    <option value="1080p">1920×1080</option>
                    <option value="1440p">2560×1440</option>
                    <option value="native">Рідна (екран)</option>
                  </select>
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between gap-3">
                  <span className="text-stone-300">Масштаб рендерингу ({Math.round(graphics.renderScale * 100)}%)</span>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.05"
                    value={graphics.renderScale}
                    onChange={(e) => onChangeGraphics({ ...graphics, renderScale: parseFloat(e.target.value) })}
                  />
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                  <span className="text-stone-300">Якість текстур</span>
                  <select
                    value={graphics.textureQuality}
                    onChange={(e) => onChangeGraphics({ ...graphics, textureQuality: e.target.value as GraphicsSettings['textureQuality'] })}
                    className="bg-stone-900 border border-stone-700 rounded px-2 py-1 text-white"
                  >
                    <option value="low">Низька</option>
                    <option value="medium">Середня</option>
                    <option value="high">Висока</option>
                    <option value="ultra">Ультра</option>
                  </select>
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between gap-3">
                  <span className="text-stone-300">Дальність прорисовки ({graphics.drawDistance} м)</span>
                  <input
                    type="range"
                    min="400"
                    max="2200"
                    step="100"
                    value={graphics.drawDistance}
                    onChange={(e) => onChangeGraphics({ ...graphics, drawDistance: parseInt(e.target.value, 10) })}
                  />
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                  <span className="text-stone-300">Якість тіней</span>
                  <select
                    value={graphics.shadowQuality}
                    onChange={(e) => onChangeGraphics({ ...graphics, shadowQuality: e.target.value as GraphicsSettings['shadowQuality'] })}
                    className="bg-stone-900 border border-stone-700 rounded px-2 py-1 text-white"
                  >
                    <option value="off">Вимк</option>
                    <option value="low">Низька</option>
                    <option value="medium">Середня</option>
                    <option value="high">Висока</option>
                  </select>
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                  <span className="text-stone-300">Роздільна здатність тіней</span>
                  <select
                    value={graphics.shadowResolution}
                    onChange={(e) =>
                      onChangeGraphics({ ...graphics, shadowResolution: parseInt(e.target.value, 10) as 512 | 1024 | 2048 | 4096 })
                    }
                    className="bg-stone-900 border border-stone-700 rounded px-2 py-1 text-white"
                  >
                    <option value={512}>512×512</option>
                    <option value={1024}>1024×1024</option>
                    <option value={2048}>2048×2048</option>
                    <option value={4096}>4096×4096</option>
                  </select>
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between gap-3">
                  <span className="text-stone-300">Трава та рослинність ({Math.round(graphics.grassDensity * 100)}%)</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={graphics.grassDensity}
                    onChange={(e) => onChangeGraphics({ ...graphics, grassDensity: parseFloat(e.target.value) })}
                  />
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                  <span className="text-stone-300">Якість води</span>
                  <select
                    value={graphics.waterQuality}
                    onChange={(e) => onChangeGraphics({ ...graphics, waterQuality: e.target.value as GraphicsSettings['waterQuality'] })}
                    className="bg-stone-900 border border-stone-700 rounded px-2 py-1 text-white"
                  >
                    <option value="low">Низька</option>
                    <option value="medium">Середня</option>
                    <option value="high">Висока</option>
                  </select>
                </label>

                <label className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                  <span className="text-stone-300">Обмеження FPS</span>
                  <select
                    value={graphics.fpsLimit}
                    onChange={(e) =>
                      onChangeGraphics({ ...graphics, fpsLimit: parseInt(e.target.value, 10) as 30 | 60 | 120 | 0 })
                    }
                    className="bg-stone-900 border border-stone-700 rounded px-2 py-1 text-white"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                    <option value={120}>120 FPS</option>
                    <option value={0}>Без ліміту</option>
                  </select>
                </label>

                {(
                  [
                    ['reflections', 'Відбиття на воді і склі'],
                    ['antialiasing', 'Згладжування (MSAA)'],
                    ['ambientOcclusion', 'Ambient Occlusion (SSAO)'],
                    ['postProcessing', 'Постобробка (ACES Filmic)'],
                    ['dynamicResolution', 'Динамічна роздільність (авто-зниження на слабких ПК/Android)'],
                    ['vsync', 'Вертикальна синхронізація (VSync)'],
                    ['rayTracing', 'Ray Tracing (у браузері PBR + PMREM; у Unity URP — Real-time Shadows / GI)'],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-stone-300">{label}</span>
                    <input
                      type="checkbox"
                      checked={graphics[field]}
                      onChange={(e) => onChangeGraphics({ ...graphics, [field]: e.target.checked })}
                      className="w-4 h-4 accent-amber-500"
                    />
                  </label>
                ))}
              </div>

              {/* Season, Weather & Time Scale */}
              <div className="p-4 rounded-lg bg-stone-950 border border-stone-800 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-stone-200">Пори року, Погода та Швидкість часу (Time Scale)</div>
                  <div className="text-[11px] font-mono-tech text-amber-300 tabular-nums">
                    1 пора року = {DAYS_PER_SEASON} днів · День {seasonDay}/{DAYS_PER_SEASON}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-stone-400">Пора року (зміна кожні 7 днів):</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {SEASONS_ORDER.map((sKey) => (
                        <button
                          key={sKey}
                          onClick={() => onChangeSeasonWeather(sKey, weather)}
                          className={`py-2 rounded-lg font-bold border transition-colors ${
                            season === sKey
                              ? 'bg-amber-600 text-stone-950 border-amber-400'
                              : 'bg-stone-900 text-stone-300 border-stone-700 hover:border-stone-500'
                          }`}
                        >
                          {SEASON_LABELS[sKey]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] text-stone-400">Поточна погода:</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['clear', 'cloudy', 'rain', 'fog', 'snow', 'windy'] as WeatherType[]).map((wKey) => (
                        <button
                          key={wKey}
                          onClick={() => onChangeSeasonWeather(season, wKey)}
                          className={`py-2 rounded-lg font-bold border transition-colors ${
                            weather === wKey
                              ? 'bg-sky-600 text-white border-sky-400'
                              : 'bg-stone-900 text-stone-300 border-stone-700 hover:border-stone-500'
                          }`}
                        >
                          {WEATHER_LABELS[wKey]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span>Швидкість плину часу (Time Scale):</span>
                    <span className="font-mono-tech text-stone-300">
                      {timeScale === 1 ? 'Реальний час (1×)' : `${timeScale}× швидше`}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {TIME_SCALE_OPTIONS.map((sc) => (
                      <button
                        key={sc}
                        onClick={() => onChangeTimeScale(sc)}
                        className={`py-2 rounded-lg font-mono-tech font-bold border transition-colors ${
                          timeScale === sc
                            ? 'bg-emerald-600 text-white border-emerald-400'
                            : 'bg-stone-900 text-stone-300 border-stone-700 hover:border-stone-500'
                        }`}
                      >
                        {sc}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-5">
              <div>
                <div className="text-xs font-semibold text-stone-300 mb-2">Режим коробки передач (КПП)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => onChangeControlMode('simulator')}
                    className={`p-4 rounded-lg border text-left ${
                      controlMode === 'simulator'
                        ? 'bg-amber-600/20 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    <div className="font-bold text-sm">Симулятор (МКПП + Зчеплення)</div>
                    <div className="text-xs text-stone-400 mt-1">
                      Ручне перемикання передач (R, N, 1–5), запуск двигуна [I], можливість заглухнути при старті.
                    </div>
                  </button>
                  <button
                    onClick={() => onChangeControlMode('arcade')}
                    className={`p-4 rounded-lg border text-left ${
                      controlMode === 'arcade'
                        ? 'bg-amber-600/20 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    <div className="font-bold text-sm">Аркада (Автоматична КПП D·N·R)</div>
                    <div className="text-xs text-stone-400 mt-1">
                      Автомат D / N / R без педалі зчеплення та заглухання; перемикання [R/Z], привід [X], Diflock [J].
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-semibold text-stone-300 mb-2">Керування газом</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onChangeThrottleStyle('pedals')}
                      className={`p-3 rounded-lg border text-left ${
                        throttleStyle === 'pedals'
                          ? 'bg-amber-600/20 border-amber-500 text-white'
                          : 'bg-stone-950 border-stone-800 text-stone-300'
                      }`}
                    >
                      <div className="font-bold text-xs sm:text-sm">Газ педалями</div>
                      <div className="text-[11px] text-stone-400 mt-0.5">Педаль газу, гальма та стоп</div>
                    </button>
                    <button
                      onClick={() => onChangeThrottleStyle('slider')}
                      className={`p-3 rounded-lg border text-left ${
                        throttleStyle === 'slider'
                          ? 'bg-amber-600/20 border-amber-500 text-white'
                          : 'bg-stone-950 border-stone-800 text-stone-300'
                      }`}
                    >
                      <div className="font-bold text-xs sm:text-sm">Повзунок тяги</div>
                      <div className="text-[11px] text-stone-400 mt-0.5">Тримає обрану швидкість</div>
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-stone-300 mb-2">Стиль повороту</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => onChangeSteerStyle('wheel')}
                      className={`p-3 rounded-lg border text-center ${
                        steerStyle === 'wheel'
                          ? 'bg-amber-600/20 border-amber-500 text-white'
                          : 'bg-stone-950 border-stone-800 text-stone-300'
                      }`}
                    >
                      <div className="font-bold text-xs">Кермо</div>
                      <div className="text-[10px] text-stone-400 mt-0.5">Круглий руль</div>
                    </button>
                    <button
                      onClick={() => onChangeSteerStyle('buttons')}
                      className={`p-3 rounded-lg border text-center ${
                        steerStyle === 'buttons'
                          ? 'bg-amber-600/20 border-amber-500 text-white'
                          : 'bg-stone-950 border-stone-800 text-stone-300'
                      }`}
                    >
                      <div className="font-bold text-xs">Кнопки</div>
                      <div className="text-[10px] text-stone-400 mt-0.5">◄ / ►</div>
                    </button>
                    <button
                      onClick={() => onChangeSteerStyle('slider')}
                      className={`p-3 rounded-lg border text-center ${
                        steerStyle === 'slider'
                          ? 'bg-amber-600/20 border-amber-500 text-white'
                          : 'bg-stone-950 border-stone-800 text-stone-300'
                      }`}
                    >
                      <div className="font-bold text-xs">Повзунок</div>
                      <div className="text-[10px] text-stone-400 mt-0.5">Слайдер</div>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">Сенсорне керування Android</div>
                  <div className="text-xs text-stone-400">Віртуальний джойстик, педалі, кнопки КПП та огляду</div>
                </div>
                <button
                  onClick={onToggleTouch}
                  className={`px-4 py-2 rounded-lg text-xs font-bold ${
                    touchEnabled ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-200'
                  }`}
                >
                  {touchEnabled ? 'Увімкнено' : 'Вимкнено'}
                </button>
              </div>

              {/* Secret Cheat Code Unlock */}
              <form onSubmit={submitSecretCode} className="p-3.5 rounded-lg bg-stone-950 border border-stone-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-semibold text-white">Секретний код доступу (Чіт-меню)</div>
                    <div className="text-[11px] text-stone-400">Введіть код для доступу до панелі розробника або натисніть його з клавіатури</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value);
                      setCodeError(false);
                    }}
                    placeholder="Код..."
                    className={`w-28 px-2.5 py-1.5 rounded bg-stone-900 border text-xs text-white font-mono-tech ${
                      codeError ? 'border-red-500' : 'border-stone-700'
                    }`}
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold"
                  >
                    Відкрити
                  </button>
                </div>
              </form>

              <div>
                <div className="text-xs font-semibold text-stone-300 mb-2">Перепризначення клавіш ПК (Підтримка геймпада активна)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {(
                    [
                      ['forward', 'Вперед / Газ'],
                      ['backward', 'Назад / Гальмо'],
                      ['left', 'Ліворуч'],
                      ['right', 'Праворуч'],
                      ['sprint', 'Біг'],
                      ['jump', 'Стрибок'],
                      ['interact', 'Взаємодія / Клац в кабіні'],
                      ['enterExit', 'Посадка / Вихід із техніки'],
                      ['ignition', 'Запуск / Зупинка двигуна'],
                      ['gearUp', 'КПП + / Перехід в D'],
                      ['gearDown', 'КПП - / Перехід в R'],
                      ['clutch', 'Зчеплення (лише Симулятор)'],
                      ['handbrake', 'Ручне гальмо'],
                      ['cameraToggle', 'Вид з кабіни / 3-тя особа'],
                      ['hoodRepair', 'Капот і ремонт'],
                      ['implementHitch', 'Причепити агрегат / жатку'],
                      ['implementWork', 'Опустити / Підняти (увімк. [V], бункер [U], шнек [O]/[G])'],
                      ['phone', 'Телефон персонажа'],
                      ['worldMap', 'Карта світу'],
                    ] as [keyof KeyBindings, string][]
                  ).map(([field, label]) => (
                    <div key={field} className="p-2.5 rounded bg-stone-950 border border-stone-800 flex items-center justify-between">
                      <span className="text-stone-300">{label}</span>
                      {listeningKey === field ? (
                        <input
                          autoFocus
                          readOnly
                          value="Натисніть клавішу..."
                          onKeyDown={(e) => handleRemap(field, e)}
                          onBlur={() => setListeningKey(null)}
                          className="w-32 text-center bg-amber-600 text-stone-950 font-bold rounded px-2 py-1"
                        />
                      ) : (
                        <button
                          onClick={() => setListeningKey(field)}
                          className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 font-mono-tech text-amber-300"
                        >
                          {keyBindings[field]}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'saves' && (
            <div className="space-y-3">
              <div className="text-xs text-stone-400">
                Повністю офлайн-збереження у локальному сховищі браузера (слоти 1–3 + автозбереження).
              </div>
              {[0, 1, 2, 3].map((slot) => {
                const meta = saveSlots[slot];
                return (
                  <div key={slot} className="p-4 rounded-lg bg-stone-950 border border-stone-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm text-white">
                        {slot === 0 ? 'Автозбереження' : `Слот збереження №${slot}`}
                      </div>
                      {meta ? (
                        <div className="text-xs text-stone-400 mt-0.5">
                          День {meta.day} · {meta.money.toLocaleString('uk-UA')} ₴ · {meta.village} · {meta.savedAt}
                        </div>
                      ) : (
                        <div className="text-xs text-stone-500 mt-0.5">Порожній слот</div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {slot !== 0 && (
                        <button
                          onClick={() => onSaveSlot(slot)}
                          className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-xs font-bold text-stone-950"
                        >
                          Зберегти
                        </button>
                      )}
                      {meta && (
                        <button
                          onClick={() => onLoadSlot(slot)}
                          className="px-3.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-white"
                        >
                          Завантажити
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'unity' && (
            <div className="space-y-4 text-xs text-stone-300 leading-relaxed">
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-700/60 space-y-3">
                <div className="font-semibold text-sm text-emerald-200">
                  Швидке встановлення STAV 3D на Android як додатку (PWA)
                </div>
                <p className="text-stone-200">
                  Гру можна встановити прямо з браузера на екран смартфона — вона запускається на весь екран з власною іконкою, сенсорним керуванням та офлайн-кешем (як APK, без сторонніх магазинів).
                </p>
                <PWAInstallButton compact />
              </div>

              <div className="p-4 rounded-lg bg-amber-950/40 border border-amber-700/60 text-amber-100 space-y-2">
                <div>
                  <strong>Чесна технічна примітка щодо .APK та .EXE:</strong> Хмарний браузерний редактор не має встановленого Android SDK чи Unity Editor, тому не може згенерувати підписаний двійковий файл <strong>.apk</strong> напряму всередині браузера.
                </div>
                <div>
                  Якщо потрібен саме файл <strong>.apk</strong> для передачі друзям: опублікуйте гру за HTTPS-посиланням і спакуйте її у <strong>.apk</strong> через сервіс <strong>PWABuilder</strong>, або зберіть нативний проєкт із папки <code className="text-amber-300">/unity-project/</code> у Unity Editor.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
