import React, { useMemo, useState } from 'react';
import { Paintbrush, ShoppingCart, Sparkles, X } from 'lucide-react';
import { VehicleModificationId, VehicleSpec } from '../game/types';
import { getCompatibleVehicleMods, VEHICLE_COLOR_OPTIONS } from '../game/worldData';

export interface PurchaseConfigPayload {
  customColor?: string;
  mods: VehicleModificationId[];
  extraCost: number;
  colorName?: string;
}

interface PurchaseConfiguratorProps {
  spec: VehicleSpec;
  playerMoney: number;
  onConfirmBuy: (specId: string, rent: boolean, config: PurchaseConfigPayload) => void;
  onCancel: () => void;
}

export const PurchaseConfigurator: React.FC<PurchaseConfiguratorProps> = ({
  spec,
  playerMoney,
  onConfirmBuy,
  onCancel,
}) => {
  const [selectedColorId, setSelectedColorId] = useState<string>('factory');
  const [selectedMods, setSelectedMods] = useState<VehicleModificationId[]>([]);

  const compatibleMods = useMemo(() => getCompatibleVehicleMods(spec), [spec]);
  const selectedColor = VEHICLE_COLOR_OPTIONS.find((c) => c.id === selectedColorId) || VEHICLE_COLOR_OPTIONS[0];

  const toggleMod = (modId: VehicleModificationId) => {
    const modSpec = compatibleMods.find((m) => m.id === modId);
    if (!modSpec) return;
    setSelectedMods((prev) => {
      if (prev.includes(modId)) {
        return prev.filter((id) => id !== modId);
      }
      let next = [...prev];
      if (modSpec.exclusiveGroup) {
        next = next.filter((id) => {
          const other = compatibleMods.find((m) => m.id === id);
          return other?.exclusiveGroup !== modSpec.exclusiveGroup;
        });
      }
      next.push(modId);
      return next;
    });
  };

  const modsCost = selectedMods.reduce((sum, id) => {
    const m = compatibleMods.find((x) => x.id === id);
    return sum + (m?.price || 0);
  }, 0);
  const extraCost = selectedColor.buyPrice + modsCost;
  const totalBuyCost = spec.price + extraCost;
  const totalRentCost = spec.rentPerDay + Math.round(extraCost * 0.2);

  return (
    <div className="p-4 rounded-xl bg-stone-900 border border-amber-500/60 space-y-3.5 shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            <Paintbrush className="w-4 h-4 text-amber-400" />
            <span>Комплектація перед купівлею: {spec.name}</span>
          </div>
          <div className="text-xs text-stone-400 mt-0.5">
            База: {spec.price.toLocaleString('uk-UA')} ₴ · Додатково:{' '}
            <span className="text-amber-300 font-mono-tech">+{extraCost.toLocaleString('uk-UA')} ₴</span> · Разом:{' '}
            <span className="text-lime-400 font-bold font-mono-tech">{totalBuyCost.toLocaleString('uk-UA')} ₴</span>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300"
          title="Закрити конфігуратор"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Paint Selection */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-stone-200">
          Фарбування з заводу: <span className="text-amber-300">{selectedColor.name}</span>{' '}
          <span className="font-mono-tech text-stone-400">
            ({selectedColor.buyPrice > 0 ? `+${selectedColor.buyPrice.toLocaleString('uk-UA')} ₴` : 'безкоштовно'})
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {VEHICLE_COLOR_OPTIONS.map((c) => {
            const swatch = c.hex || spec.primaryColor;
            const active = selectedColorId === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedColorId(c.id)}
                className={`p-1.5 rounded-lg border text-left flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-white'
                    : 'bg-stone-950 border-stone-800 text-stone-300 hover:border-stone-600'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                  style={{ backgroundColor: swatch }}
                />
                <div className="min-w-0 leading-tight">
                  <div className="text-[10px] font-semibold truncate">{c.name.split(' ')[0]}</div>
                  <div className="text-[9px] font-mono-tech text-amber-300">
                    {c.buyPrice > 0 ? `+${c.buyPrice}₴` : '0₴'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modifications Selection */}
      {compatibleMods.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-stone-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Модифікації та додаткове обладнання</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
            {compatibleMods.map((mod) => {
              const checked = selectedMods.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  onClick={() => toggleMod(mod.id)}
                  className={`p-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                    checked
                      ? 'bg-sky-600/20 border-sky-400 text-white'
                      : 'bg-stone-950 border-stone-800 text-stone-300 hover:border-stone-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{mod.name}</div>
                    <div className="text-[10px] text-stone-400 truncate">{mod.desc}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded font-mono-tech text-[11px] font-bold shrink-0 ${
                      checked ? 'bg-sky-500 text-stone-950' : 'bg-stone-800 text-amber-300'
                    }`}
                  >
                    {checked ? 'Обрано ✓' : `+${mod.price.toLocaleString('uk-UA')} ₴`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          disabled={playerMoney < totalBuyCost}
          onClick={() =>
            onConfirmBuy(spec.id, false, {
              customColor: selectedColor.hex || undefined,
              mods: selectedMods,
              extraCost,
              colorName: selectedColor.hex ? selectedColor.name : undefined,
            })
          }
          className="flex-1 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-xs font-bold text-stone-950 flex items-center justify-center gap-1.5 font-mono-tech tabular-nums"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>Купити в комплектації ({totalBuyCost.toLocaleString('uk-UA')} ₴)</span>
        </button>
        {spec.rentPerDay > 0 && (
          <button
            disabled={playerMoney < totalRentCost}
            onClick={() =>
              onConfirmBuy(spec.id, true, {
                customColor: selectedColor.hex || undefined,
                mods: selectedMods,
                extraCost: Math.round(extraCost * 0.2),
                colorName: selectedColor.hex ? selectedColor.name : undefined,
              })
            }
            className="px-3.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-xs font-semibold text-amber-300 font-mono-tech tabular-nums"
          >
            Оренда ({totalRentCost.toLocaleString('uk-UA')} ₴/д)
          </button>
        )}
      </div>
    </div>
  );
};
