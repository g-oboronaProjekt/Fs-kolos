import React from 'react';
import { Coffee, Heart, PackageCheck, ShoppingBag, Truck, Warehouse, X } from 'lucide-react';
import { CafeMenuItem, PlayerStats, PoiModalKind, PostalOrder } from '../game/types';
import { CLOVER_KAVA_MENU, CROP_CATALOG } from '../game/worldData';

interface PoiModalProps {
  kind: PoiModalKind;
  poiId: string;
  stats: PlayerStats;
  postalOrders: PostalOrder[];
  agroStorageTier: number;
  onClose: () => void;
  onBuyCafeItem: (item: CafeMenuItem) => void;
  onBuyOasisItem: (itemKey: string, qty: number, price: number, label: string) => void;
  onAcceptPostalOrder: (orderId: string) => void;
  onDeliverPostalOrder: (orderId: string) => void;
  onSellAgroBulk: (kind: 'grain' | 'milk' | 'eggs' | 'hay', amount: number, price: number) => void;
  onBuyAgroBulk: (kind: 'feed' | 'fertilizer' | 'seeds' | 'diesel', qty: number, price: number) => void;
  onUpgradeAgroStorage: () => void;
  onChurchDonate: (amount: number) => void;
}

const OASIS_ITEMS = [
  { key: 'foodStock', label: 'Хліб і провізія', desc: 'Ситий перекус у дорогу', price: 85, qty: 2 },
  { key: 'waterBuckets', label: 'Пляшка води 2 л', desc: 'Втамовує спрагу', price: 35, qty: 2 },
  { key: 'lemonades', label: 'Лимонад', desc: 'Свіжий напій (+настрій)', price: 50, qty: 2 },
  { key: 'energyDrinks', label: 'Енергетик', desc: '+витривалість за кермом', price: 75, qty: 1 },
  { key: 'beer', label: 'Пиво', desc: 'Пляшка світлого', price: 65, qty: 2 },
  { key: 'vodka', label: 'Горілка', desc: '0.5 л', price: 140, qty: 1 },
  { key: 'cigarettes', label: 'Сигарети', desc: 'Пачка', price: 110, qty: 1 },
];

export const PoiModal: React.FC<PoiModalProps> = ({
  kind,
  poiId,
  stats,
  postalOrders,
  agroStorageTier,
  onClose,
  onBuyCafeItem,
  onBuyOasisItem,
  onAcceptPostalOrder,
  onDeliverPostalOrder,
  onSellAgroBulk,
  onBuyAgroBulk,
  onUpgradeAgroStorage,
  onChurchDonate,
}) => {
  const title =
    kind === 'nova_poshta'
      ? 'Нова Пошта. Пункт №1 (до 30 кг)'
      : kind === 'ukrposhta'
      ? poiId === 'ukrposhta_53742'
        ? 'Укрпошта 53742 (Карпівка)'
        : 'Укрпошта 53760 (Могилівка)'
      : kind === 'oasis'
      ? 'Магазин «Оазис» (Карпівка)'
      : kind === 'clover_kava'
      ? 'Кавʼярня «Clover kava» (Карпівка)'
      : kind === 'church'
      ? 'Православний Храм 53760 (Могилівка)'
      : poiId === 'agrobase_karpivka'
      ? 'Агробаза №1 (5 ангарів, Карпівка)'
      : poiId === 'agro_hangars_tykhyi'
      ? 'Зерносклади та ангари (Тихий Став)'
      : 'Степова ферма №2 (Балка Інгульця)';

  const totalGrain = Object.values(stats.grainStorage).reduce((s, n) => s + n, 0);
  const firstGrainCrop = Object.entries(stats.grainStorage).find(([, amt]) => amt > 0);
  const firstGrainName = firstGrainCrop
    ? CROP_CATALOG[firstGrainCrop[0] as keyof typeof CROP_CATALOG]?.name || firstGrainCrop[0]
    : 'Зерно';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-xl bg-slate-950/94 border border-white/12 text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-white truncate">{title}</h2>
            <p className="text-xs text-slate-400 tabular-nums">
              Баланс {Math.round(stats.money).toLocaleString('uk-UA')} ₴ · Репутація {stats.reputation}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-white/12 flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {(kind === 'nova_poshta' || kind === 'ukrposhta') && (
            <>
              <div className="flex items-center gap-2 text-xs text-slate-300 pb-1">
                <Truck className="w-4 h-4 text-amber-400" />
                <span>Забирайте вхідні посилки або доставляйте відправлення до 30 кг між відділеннями.</span>
              </div>
              <div className="divide-y divide-white/8 border border-white/10 rounded-lg overflow-hidden">
                {postalOrders.map((o) => {
                  const canAccept = o.status === 'available' && (o.isIncomingPickup || o.fromId === poiId);
                  const canDeliver = o.status === 'carrying' && (o.isIncomingPickup || o.toId === poiId);
                  return (
                    <div key={o.id} className="p-3 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white">{o.title}</div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          {o.isIncomingPickup ? 'Видача у відділенні' : `${o.fromName} → ${o.toName}`} · {o.weightKg} кг · +{o.rewardUah} ₴
                        </div>
                      </div>
                      <div className="shrink-0">
                        {o.status === 'delivered' ? (
                          <span className="text-xs font-medium text-emerald-400 flex items-center gap-1">
                            <PackageCheck className="w-3.5 h-3.5" /> Доставлено
                          </span>
                        ) : canDeliver ? (
                          <button
                            onClick={() => onDeliverPostalOrder(o.id)}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                          >
                            Здати (+{o.rewardUah} ₴)
                          </button>
                        ) : canAccept ? (
                          <button
                            onClick={() => onAcceptPostalOrder(o.id)}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 whitespace-nowrap"
                          >
                            {o.isIncomingPickup ? 'Отримати' : 'Взяти рейс'}
                          </button>
                        ) : o.status === 'carrying' ? (
                          <span className="text-xs text-amber-300">У дорозі до: {o.toName}</span>
                        ) : (
                          <span className="text-xs text-slate-500">Забрати в: {o.fromName}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {kind === 'clover_kava' && (
            <>
              <div className="flex items-center gap-2 text-xs text-slate-300 pb-1">
                <Coffee className="w-4 h-4 text-emerald-400" />
                <span>Гаряча кава та випічка — відновлює витривалість, спрагу й настрій.</span>
              </div>
              <div className="divide-y divide-white/8 border border-white/10 rounded-lg overflow-hidden">
                {CLOVER_KAVA_MENU.map((item) => (
                  <div key={item.id} className="p-3 bg-white/[0.02] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white">{item.name}</div>
                      <div className="text-xs text-slate-400">{item.desc}</div>
                    </div>
                    <button
                      disabled={stats.money < item.price}
                      onClick={() => onBuyCafeItem(item)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-40 whitespace-nowrap shrink-0 tabular-nums"
                    >
                      {item.price} ₴
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {kind === 'oasis' && (
            <>
              <div className="flex items-center gap-2 text-xs text-slate-300 pb-1">
                <ShoppingBag className="w-4 h-4 text-sky-400" />
                <span>Сільський продуктовий магазин «Оазис».</span>
              </div>
              <div className="divide-y divide-white/8 border border-white/10 rounded-lg overflow-hidden">
                {OASIS_ITEMS.map((item) => (
                  <div key={item.key} className="p-3 bg-white/[0.02] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white">{item.label} (×{item.qty})</div>
                      <div className="text-xs text-slate-400">{item.desc}</div>
                    </div>
                    <button
                      disabled={stats.money < item.price}
                      onClick={() => onBuyOasisItem(item.key, item.qty, item.price, item.label)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap shrink-0 tabular-nums"
                    >
                      {item.price} ₴
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {kind === 'agrobase' && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg border border-white/10 bg-white/[0.02] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white flex items-center gap-2">
                    <Warehouse className="w-4 h-4 text-amber-400" />
                    Оренда / розширення складів (рівень {agroStorageTier})
                  </div>
                  <div className="text-xs text-slate-400">
                    Бонус місткості: +{agroStorageTier * 500} кг · Поточний запас зерна: {totalGrain} т
                  </div>
                </div>
                <button
                  disabled={stats.money < 6500}
                  onClick={onUpgradeAgroStorage}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap shrink-0 tabular-nums"
                >
                  +500 кг · 6 500 ₴
                </button>
              </div>

              <div>
                <div className="text-xs font-semibold text-amber-300 mb-2">Гуртовий продаж продукції</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    disabled={totalGrain <= 0}
                    onClick={() => onSellAgroBulk('grain', Math.min(5, totalGrain), 4800)}
                    className="px-3 py-2.5 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">Продати {firstGrainName} (до 5 т)</div>
                    <div className="text-xs text-emerald-400 tabular-nums">4 800 ₴ / т</div>
                  </button>
                  <button
                    disabled={stats.hayTons < 1}
                    onClick={() => onSellAgroBulk('hay', 1, 2400)}
                    className="px-3 py-2.5 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">Продати сіно (1 т)</div>
                    <div className="text-xs text-emerald-400 tabular-nums">Є {stats.hayTons.toFixed(1)} т · +2 400 ₴</div>
                  </button>
                  <button
                    disabled={stats.milkLiters < 10}
                    onClick={() => onSellAgroBulk('milk', 10, 460)}
                    className="px-3 py-2.5 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">Здати молоко (10 л)</div>
                    <div className="text-xs text-emerald-400 tabular-nums">Є {stats.milkLiters} л · +460 ₴</div>
                  </button>
                  <button
                    disabled={stats.eggsCount < 10}
                    onClick={() => onSellAgroBulk('eggs', 10, 120)}
                    className="px-3 py-2.5 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">Здати яйця (10 шт)</div>
                    <div className="text-xs text-emerald-400 tabular-nums">Є {stats.eggsCount} шт · +120 ₴</div>
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-amber-300 mb-2">Гуртова закупівля</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    disabled={stats.money < 900}
                    onClick={() => onBuyAgroBulk('feed', 5, 900)}
                    className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">Корм ×5</div>
                    <div className="text-xs text-amber-300 tabular-nums">900 ₴</div>
                  </button>
                  <button
                    disabled={stats.money < 1400}
                    onClick={() => onBuyAgroBulk('fertilizer', 5, 1400)}
                    className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">Добрива ×5</div>
                    <div className="text-xs text-amber-300 tabular-nums">1 400 ₴</div>
                  </button>
                  <button
                    disabled={stats.money < 1200}
                    onClick={() => onBuyAgroBulk('seeds', 5, 1200)}
                    className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">Насіння ×5</div>
                    <div className="text-xs text-amber-300 tabular-nums">1 200 ₴</div>
                  </button>
                  <button
                    disabled={stats.money < 1100}
                    onClick={() => onBuyAgroBulk('diesel', 2, 1100)}
                    className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] disabled:opacity-40 text-left"
                  >
                    <div className="text-xs font-medium text-white">ДП каністри ×2</div>
                    <div className="text-xs text-amber-300 tabular-nums">1 100 ₴</div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {kind === 'church' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Heart className="w-4 h-4 text-amber-300" />
                <span>Тихе місце у центрі села біля Укрпошти 53760. Допомагає відновити спокій та настрій.</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={() => onChurchDonate(0)}
                  className="px-4 py-3 rounded-lg border border-white/12 bg-white/[0.03] hover:bg-white/[0.08] text-left"
                >
                  <div className="text-sm font-medium text-white">Тихо відпочити біля храму</div>
                  <div className="text-xs text-slate-400">Безкоштовно · +15 настрій, +12 витривалість</div>
                </button>
                <button
                  disabled={stats.money < 100}
                  onClick={() => onChurchDonate(100)}
                  className="px-4 py-3 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-40 text-left"
                >
                  <div className="text-sm font-medium text-amber-200">Поставити свічку / пожертва</div>
                  <div className="text-xs text-amber-300/80 tabular-nums">100 ₴ · +35 настрій, +2 репутація</div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
