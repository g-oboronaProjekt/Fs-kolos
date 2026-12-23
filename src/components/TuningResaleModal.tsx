import React, { useMemo, useState } from 'react';
import { Car, Coins, Gauge, Paintbrush, Sparkles, Wrench, X } from 'lucide-react';
import { PlayerStats, VehicleInstance, VehicleModificationId } from '../game/types';
import { getCompatibleVehicleMods, VEHICLE_CATALOG, VEHICLE_COLOR_OPTIONS } from '../game/worldData';

interface TuningResaleModalProps {
  vehicles: VehicleInstance[];
  stats: PlayerStats;
  initialVehicleUid?: string | null;
  onClose: () => void;
  onPaintVehicle: (uid: string, hexColor: string, cost: number, colorName: string) => void;
  onTintWindows: (uid: string, tint: number) => void;
  onSetStage: (uid: string, stage: 0 | 1 | 2) => void;
  onToggleSidecar: (uid: string) => void;
  onToggleVehicleMod: (uid: string, modId: VehicleModificationId) => void;
  onBuyResaleCar: (uid: string, cost: number) => void;
  onSellResaleCar: (uid: string, payout: number) => void;
  onRepairBeforeSell: (uid: string) => void;
}

export const TuningResaleModal: React.FC<TuningResaleModalProps> = ({
  vehicles,
  stats,
  initialVehicleUid,
  onClose,
  onPaintVehicle,
  onTintWindows,
  onSetStage,
  onToggleSidecar,
  onToggleVehicleMod,
  onBuyResaleCar,
  onSellResaleCar,
  onRepairBeforeSell,
}) => {
  const [tab, setTab] = useState<'tuning' | 'resale'>('tuning');

  const ownedVehicles = useMemo(
    () => vehicles.filter((v) => (v.owned || v.rented) && VEHICLE_CATALOG.find((s) => s.id === v.specId)?.category !== 'implement'),
    [vehicles]
  );

  const [selectedUid, setSelectedUid] = useState<string>(() => {
    if (initialVehicleUid && ownedVehicles.some((v) => v.uid === initialVehicleUid)) return initialVehicleUid;
    return ownedVehicles[0]?.uid || '';
  });

  const selectedVeh = ownedVehicles.find((v) => v.uid === selectedUid) || ownedVehicles[0];
  const selectedSpec = selectedVeh ? VEHICLE_CATALOG.find((s) => s.id === selectedVeh.specId) : null;

  const avgHealth = (v: VehicleInstance) => {
    const vals = Object.values(v.parts);
    return Math.round(vals.reduce((s, p) => s + p.health, 0) / Math.max(1, vals.length));
  };

  const resaleOffers = useMemo(() => {
    return vehicles.filter((v) => v.forResale && !v.owned);
  }, [vehicles]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-stone-950 border border-sky-600/60 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-900 border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <Paintbrush className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">Автосервіс, Тюнінг і Перекуп авто</h2>
              <p className="text-xs text-stone-400">
                Фарбування, тонування, Stage 1/2, коляска на радянські мотоцикли та перепродаж авто · Баланс: {stats.money.toLocaleString('uk-UA')} ₴
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-1.5 px-5 py-2.5 bg-stone-900/60 border-b border-stone-800">
          <button
            onClick={() => setTab('tuning')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'tuning' ? 'bg-sky-600 text-white' : 'bg-stone-800 text-stone-300'
            }`}
          >
            Тюнінг, Колір, Тонування, Коляска
          </button>
          <button
            onClick={() => setTab('resale')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'resale' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            Перекуп машин (Купив → Відремонтував → Продав)
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'tuning' && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {ownedVehicles.map((v) => {
                  const s = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                  return (
                    <button
                      key={v.uid}
                      onClick={() => setSelectedUid(v.uid)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        selectedVeh?.uid === v.uid
                          ? 'bg-sky-600 text-white border-sky-400'
                          : 'bg-stone-900 text-stone-300 border-stone-800'
                      }`}
                    >
                      {s?.name || v.specId}
                    </button>
                  );
                })}
              </div>

              {selectedVeh && selectedSpec && (
                <div className="space-y-4">
                  {/* Paint */}
                  <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2.5">
                    <div className="flex justify-between text-xs font-bold text-white">
                      <span>Фарбування кузова (платно за прайсом фарби)</span>
                      <span className="text-stone-400">Поточний колір: {selectedVeh.customColor || selectedSpec.primaryColor}</span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {VEHICLE_COLOR_OPTIONS.map((c) => {
                        const swatch = c.hex || selectedSpec.primaryColor;
                        const isCur = (selectedVeh.customColor || '') === c.hex;
                        return (
                          <button
                            key={c.id}
                            disabled={isCur || stats.money < c.repaintPrice}
                            onClick={() => onPaintVehicle(selectedVeh.uid, c.hex, c.repaintPrice, c.name)}
                            title={c.name}
                            className={`p-2 rounded-lg border flex flex-col items-center gap-1 disabled:opacity-45 ${
                              isCur ? 'bg-sky-600/20 border-sky-400' : 'bg-stone-950 border-stone-700 hover:border-white'
                            }`}
                          >
                            <span className="w-6 h-6 rounded-full border border-white/40" style={{ backgroundColor: swatch }} />
                            <span className="text-[10px] text-stone-200 truncate w-full text-center">{c.name.split(' ')[0]}</span>
                            <span className="text-[9px] font-mono-tech text-amber-300">
                              {isCur ? 'Поточний' : `${c.repaintPrice.toLocaleString('uk-UA')} ₴`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tint + Stage Tuning */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                      <div className="text-xs font-bold text-white">Тонування скла (1 200 ₴)</div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Без тону (0%)', val: 0 },
                          { label: 'Євро (50%)', val: 0.5 },
                          { label: 'Бункер (90%)', val: 0.9 },
                        ].map((t) => (
                          <button
                            key={t.val}
                            onClick={() => onTintWindows(selectedVeh.uid, t.val)}
                            className={`py-2 px-2 rounded-lg text-xs font-bold border ${
                              Math.abs((selectedVeh.windowTint || 0) - t.val) < 0.1
                                ? 'bg-sky-600 text-white border-sky-400'
                                : 'bg-stone-950 text-stone-300 border-stone-800'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Gauge className="w-4 h-4 text-amber-400" />
                        Чіп-тюнінг двигуна (Stage)
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Сток', stage: 0 as const, cost: 0 },
                          { label: 'Stage 1 (+18%) 4500₴', stage: 1 as const, cost: 4500 },
                          { label: 'Stage 2 (+35%) 9500₴', stage: 2 as const, cost: 9500 },
                        ].map((st) => (
                          <button
                            key={st.stage}
                            onClick={() => onSetStage(selectedVeh.uid, st.stage)}
                            className={`py-2 px-1.5 rounded-lg text-[11px] font-bold border ${
                              (selectedVeh.engineStage || 0) === st.stage
                                ? 'bg-amber-600 text-stone-950 border-amber-400'
                                : 'bg-stone-950 text-stone-300 border-stone-800'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Technical Modifications (Twin wheels, LED, Beacon, Front weights, Extra tank) */}
                  <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2.5">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-sky-400" />
                      <span>Додаткові модифікації техніки (Спарка, LED, Маячок, Балки, Бак)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {getCompatibleVehicleMods(selectedSpec)
                        .filter((m) => m.id !== 'engine_stage1' && m.id !== 'engine_stage2' && m.id !== 'window_tint' && m.id !== 'sidecar')
                        .map((mod) => {
                          const installed = (selectedVeh.mods || []).includes(mod.id);
                          return (
                            <div
                              key={mod.id}
                              className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                                installed ? 'bg-emerald-950/35 border-emerald-600/60' : 'bg-stone-950 border-stone-800'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{mod.name}</div>
                                <div className="text-[10px] text-stone-400 truncate">{mod.desc}</div>
                              </div>
                              <button
                                disabled={!installed && stats.money < mod.price}
                                onClick={() => onToggleVehicleMod(selectedVeh.uid, mod.id)}
                                className={`px-2.5 py-1 rounded text-[11px] font-bold shrink-0 font-mono-tech ${
                                  installed
                                    ? 'bg-stone-800 text-emerald-300 border border-emerald-700/50'
                                    : 'bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-stone-950'
                                }`}
                              >
                                {installed ? 'Зняти ✓' : `${mod.price.toLocaleString('uk-UA')} ₴`}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Motorcycle Sidecar */}
                  {selectedSpec.supportsSidecar && (
                    <div className="p-4 rounded-xl bg-stone-900 border border-amber-500/50 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white">Боковий причіп «Коляска» для радянського мотоцикла</div>
                        <div className="text-xs text-stone-400">
                          Можна зняти для одиночної швидкої їзди або причепити для перевезення вантажу/товару (1 800 ₴)
                        </div>
                      </div>
                      <button
                        onClick={() => onToggleSidecar(selectedVeh.uid)}
                        className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-stone-950"
                      >
                        {selectedVeh.sidecarAttached ? 'Зняти коляску' : 'Поставити коляску'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {tab === 'resale' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-amber-400" />
                  Вживані авто на викуп (биті / потребують ремонту)
                </h3>
                {resaleOffers.length === 0 ? (
                  <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 text-xs text-stone-400">
                    Усі доступні авто на перекуп вже викуплено у вашу власність!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {resaleOffers.map((v) => {
                      const s = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                      const health = avgHealth(v);
                      const buyPrice = Math.round((s?.price || 60000) * 0.45);
                      return (
                        <div key={v.uid} className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                          <div className="flex justify-between">
                            <span className="font-bold text-sm text-white">{s?.name}</span>
                            <span className="font-mono-tech text-xs text-red-400 tabular-nums">Стан: {health}%</span>
                          </div>
                          <div className="text-xs text-stone-400">
                            Ціна після повного ремонту та тюнінгу перевищить {(s?.price || 60000).toLocaleString('uk-UA')} ₴!
                          </div>
                          <button
                            onClick={() => onBuyResaleCar(v.uid, buyPrice)}
                            className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-stone-950"
                          >
                            Викупити на перекуп ({buyPrice.toLocaleString('uk-UA')} ₴)
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-lime-400" />
                  Ваші машини — підготовка і продаж на авторинку
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ownedVehicles.map((v) => {
                    const s = VEHICLE_CATALOG.find((x) => x.id === v.specId);
                    if (!s) return null;
                    const health = avgHealth(v);
                    const stageMult = 1 + (v.engineStage || 0) * 0.16;
                    const paintBonus = v.customColor ? 1.08 : 1.0;
                    const sellPrice = Math.round(s.price * (0.55 + (health / 100) * 0.65) * stageMult * paintBonus);
                    return (
                      <div key={v.uid} className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm text-white">{s.name}</span>
                          <span className="text-xs font-mono-tech text-amber-300 tabular-nums">Стан {health}%</span>
                        </div>
                        <div className="flex gap-2">
                          {health < 98 && (
                            <button
                              onClick={() => onRepairBeforeSell(v.uid)}
                              className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-xs font-bold text-white flex items-center gap-1"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              Марафет (2 500 ₴)
                            </button>
                          )}
                          <button
                            disabled={ownedVehicles.length <= 1}
                            onClick={() => onSellResaleCar(v.uid, sellPrice)}
                            className="flex-1 py-1.5 rounded-lg bg-lime-600 hover:bg-lime-500 disabled:opacity-40 text-xs font-bold text-stone-950 flex items-center justify-center gap-1"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Продати (+{sellPrice.toLocaleString('uk-UA')} ₴)</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
