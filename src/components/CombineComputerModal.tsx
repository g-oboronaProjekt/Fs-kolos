import React from 'react';
import { ArrowDownToLine, Droplets, Gauge, Monitor, PackageOpen, Power, Wheat, X } from 'lucide-react';
import { TelemetrySnapshot } from '../game/types';

interface CombineComputerModalProps {
  telemetry: TelemetrySnapshot;
  onClose: () => void;
  onToggleLower: () => void;
  onToggleActive: () => void;
  onToggleHopper: () => void;
  onToggleAuger: () => void;
  onToggleUnload: () => void;
}

export const CombineComputerModal: React.FC<CombineComputerModalProps> = ({
  telemetry,
  onClose,
  onToggleLower,
  onToggleActive,
  onToggleHopper,
  onToggleAuger,
  onToggleUnload,
}) => {
  const fillPct = Math.min(100, Math.round((telemetry.cargoFill / Math.max(0.1, telemetry.cargoMax)) * 100));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-2xl bg-slate-950 border-4 border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Touchscreen Terminal Bezel */}
        <div className="flex items-center justify-between px-5 py-3 bg-emerald-950 border-b border-emerald-700/60">
          <div className="flex items-center gap-2.5">
            <Monitor className="w-5 h-5 text-lime-400" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Бортовий термінал · {telemetry.vehicleName}
              </h2>
              <div className="text-[11px] font-mono-tech text-lime-300">
                Сенсорний компʼютер управління жаткою та молотаркою
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-emerald-900 text-stone-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Live Sensor Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                Оберти барабана
              </div>
              <div className="text-xl font-mono-tech font-bold text-white mt-1 tabular-nums">
                {telemetry.implementActive ? Math.max(680, Math.round(telemetry.rpm * 0.42)) : 0} об/хв
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-[11px] text-slate-400">Завантаження бункера</div>
              <div className="text-xl font-mono-tech font-bold text-amber-400 mt-1 tabular-nums">
                {fillPct}% ({telemetry.cargoFill.toFixed(1)} т)
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                Вологість зерна
              </div>
              <div className="text-xl font-mono-tech font-bold text-cyan-300 mt-1 tabular-nums">13.8%</div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-[11px] text-slate-400">Паливо / Швидкість</div>
              <div className="text-xl font-mono-tech font-bold text-lime-400 mt-1 tabular-nums">
                {telemetry.speedKmh} км/год
              </div>
            </div>
          </div>

          {/* Hopper Fill Bar */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300">
                Жатка: <strong className="text-emerald-300">{telemetry.attachedHeaderName || 'Не причеплена'}</strong>
              </span>
              <span className="font-mono-tech text-amber-300 tabular-nums">
                {telemetry.cargoFill.toFixed(1)} / {telemetry.cargoMax.toFixed(1)} т
              </span>
            </div>
            <div className="w-full h-4 rounded-lg bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${fillPct}%` }}
                className={`h-full transition-all ${fillPct > 85 ? 'bg-amber-500' : 'bg-lime-500'}`}
              />
            </div>
          </div>

          {/* Interactive Touchscreen Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <button
              onClick={onToggleLower}
              className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 ${
                telemetry.implementLowered
                  ? 'bg-amber-600 text-stone-950 border-amber-300'
                  : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-400'
              }`}
            >
              <ArrowDownToLine className="w-5 h-5" />
              <div className="text-xs font-bold">{telemetry.implementLowered ? 'Підняти жатку [B]' : 'Опустити жатку [B]'}</div>
            </button>

            <button
              onClick={onToggleActive}
              className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 ${
                telemetry.implementActive
                  ? 'bg-emerald-600 text-white border-emerald-300'
                  : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-emerald-400'
              }`}
            >
              <Power className="w-5 h-5" />
              <div className="text-xs font-bold">{telemetry.implementActive ? 'Вимкнути молотарку [V]' : 'Увімкнути молотарку [V]'}</div>
            </button>

            <button
              onClick={onToggleHopper}
              className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 ${
                telemetry.hopperOpen
                  ? 'bg-amber-500 text-stone-950 border-amber-300'
                  : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-400'
              }`}
            >
              <PackageOpen className="w-5 h-5" />
              <div className="text-xs font-bold">{telemetry.hopperOpen ? 'Закрити бункер [U]' : 'Відкрити бункер [U]'}</div>
            </button>

            <button
              onClick={onToggleAuger}
              className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 ${
                telemetry.augerExtended
                  ? 'bg-sky-600 text-white border-sky-300'
                  : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-400'
              }`}
            >
              <Monitor className="w-5 h-5" />
              <div className="text-xs font-bold">{telemetry.augerExtended ? 'Скласти шнек [O]' : 'Висунути шнек [O]'}</div>
            </button>

            <button
              onClick={onToggleUnload}
              className={`sm:col-span-2 p-3 rounded-xl border text-left flex flex-col justify-between gap-2 ${
                telemetry.unloadingActive
                  ? 'bg-lime-500 text-stone-950 border-lime-300'
                  : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-lime-400'
              }`}
            >
              <Wheat className="w-5 h-5" />
              <div className="text-xs font-bold">{telemetry.unloadingActive ? 'Зупинити вивантаження [G]' : 'Запустити вивантаження зерна [G]'}</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
