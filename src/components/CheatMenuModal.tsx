import React from 'react';
import { CloudSun, Coins, Crosshair, Fuel, KeyRound, Sprout, Tractor, X } from 'lucide-react';
import { Season, WeatherType } from '../game/types';
import { SEASON_LABELS, SEASONS_ORDER, WEATHER_LABELS } from '../game/worldData';

interface CheatMenuModalProps {
  season: Season;
  weather: WeatherType;
  onClose: () => void;
  onAddMoney: (amount: number) => void;
  onUnlockAllArsenal: () => void;
  onUnlockAllPlants: () => void;
  onRipenAllFields: () => void;
  onRefillAllVehicles: () => void;
  onSpawnBonusVehicle: (specId: string) => void;
  onChangeSeasonWeather: (s: Season, w: WeatherType) => void;
}

export const CheatMenuModal: React.FC<CheatMenuModalProps> = ({
  season,
  weather,
  onClose,
  onAddMoney,
  onUnlockAllArsenal,
  onUnlockAllPlants,
  onRipenAllFields,
  onRefillAllVehicles,
  onSpawnBonusVehicle,
  onChangeSeasonWeather,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5">
      <div className="w-full max-w-2xl bg-stone-950 border-2 border-amber-500 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-amber-950/60 border-b border-amber-600/40">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">Секретне меню розробника (Код 1799)</h2>
              <p className="text-xs text-amber-200/80">Миттєвий доступ до грошей, техніки, зброї, заводів і погоди</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <button
              onClick={() => onAddMoney(100000)}
              className="p-3 rounded-xl bg-lime-700 hover:bg-lime-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Coins className="w-4 h-4" />
              +100 000 ₴
            </button>
            <button
              onClick={() => onAddMoney(1000000)}
              className="p-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Coins className="w-4 h-4" />
              +1 000 000 ₴
            </button>
            <button
              onClick={onUnlockAllArsenal}
              className="p-3 rounded-xl bg-red-800 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Crosshair className="w-4 h-4" />
              Вся зброя та інструменти
            </button>
            <button
              onClick={onUnlockAllPlants}
              className="p-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" />
              Всі заводи FS23
            </button>
            <button
              onClick={onRipenAllFields}
              className="p-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Sprout className="w-4 h-4" />
              Дозрівання всіх полів
            </button>
            <button
              onClick={onRefillAllVehicles}
              className="p-3 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Fuel className="w-4 h-4 text-amber-400" />
              Паливо і ремонт 100%
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
            <div className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
              <Tractor className="w-4 h-4 text-amber-400" />
              Миттєво доставити техніку поруч:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'mtz_80', label: 'МТЗ-80' },
                { id: 'john_deere', label: 'John Deere S770' },
                { id: 'claas_tucano', label: 'CLAAS Tucano' },
                { id: 'vw_t4', label: 'VW T4 Бус' },
                { id: 'opel_vectra_b', label: 'Opel Vectra B' },
                { id: 'mb_sprinter', label: 'MB Sprinter' },
                { id: 'dnepr', label: 'Дніпро (Коляска)' },
                { id: 'don_1500a', label: 'ДОН-1500А' },
              ].map((v) => (
                <button
                  key={v.id}
                  onClick={() => onSpawnBonusVehicle(v.id)}
                  className="py-2 px-2 rounded-lg bg-stone-800 hover:bg-amber-600 hover:text-stone-950 text-xs font-bold text-stone-100"
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
            <div className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-sky-400" />
              Пора року та погода:
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {SEASONS_ORDER.map((sKey) => (
                <button
                  key={sKey}
                  onClick={() => onChangeSeasonWeather(sKey, weather)}
                  className={`py-1.5 rounded text-xs font-bold ${
                    season === sKey ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
                  }`}
                >
                  {SEASON_LABELS[sKey]}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['clear', 'cloudy', 'rain', 'fog', 'snow', 'windy'] as WeatherType[]).map((wKey) => (
                <button
                  key={wKey}
                  onClick={() => onChangeSeasonWeather(season, wKey)}
                  className={`py-1.5 rounded text-xs font-bold ${
                    weather === wKey ? 'bg-sky-600 text-white' : 'bg-stone-800 text-stone-300'
                  }`}
                >
                  {WEATHER_LABELS[wKey]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
