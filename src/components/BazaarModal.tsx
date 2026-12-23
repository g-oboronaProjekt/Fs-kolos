import React, { useMemo, useState } from 'react';
import { Award, Banknote, Coins, ShoppingBag, Sparkles, Utensils, X } from 'lucide-react';
import { PlayerStats } from '../game/types';
import {
  COOKED_CATALOG,
  GREENHOUSE_CATALOG,
  MUSHROOM_CATALOG,
  ORCHARD_CATALOG,
} from '../game/worldData';

interface BazaarModalProps {
  stats: PlayerStats;
  hasDeliveryVanNearby: boolean;
  onClose: () => void;
  onSellAllProduce: (bonusMultiplier: number) => void;
  onBuyFood: (cost: number, foodAmount: number, hungerBoost: number, label: string) => void;
  onCompleteChangeGame: (rewardUah: number, repDelta: number, success: boolean) => void;
}

const UAH_BILLS = [200, 100, 50, 20, 10, 5, 2, 1];

interface CustomerOrder {
  buyerName: string;
  itemName: string;
  priceUah: number;
  paidBill: number;
}

function generateOrder(seed: number): CustomerOrder {
  const names = ['Пані Олена', 'Дядько Василь', 'Тітка Надія', 'Студент Максим', 'Майстер Сергій', 'Бабуся Марія'];
  const items = [
    { name: 'Свіжі помідори та огірки (2 кг)', price: 164 },
    { name: 'Домашня аджика та часник', price: 285 },
    { name: 'Кошик вешенок і печериць', price: 215 },
    { name: 'Кавун, яблука та паляниця', price: 147 },
    { name: 'Домашній кролик та мед', price: 378 },
    { name: 'Мелений хлібний набір + олія', price: 432 },
  ];
  const item = items[seed % items.length];
  const paidBill = item.price <= 190 ? 200 : item.price <= 450 ? 500 : 1000;
  return {
    buyerName: names[seed % names.length],
    itemName: item.name,
    priceUah: item.price,
    paidBill,
  };
}

export const BazaarModal: React.FC<BazaarModalProps> = ({
  stats,
  hasDeliveryVanNearby,
  onClose,
  onSellAllProduce,
  onBuyFood,
  onCompleteChangeGame,
}) => {
  const [tab, setTab] = useState<'trade' | 'food' | 'change'>('trade');
  const [orderSeed, setOrderSeed] = useState(() => Math.floor(Math.random() * 100));
  const [selectedChange, setSelectedChange] = useState<number[]>([]);
  const [changeFeedback, setChangeFeedback] = useState<string | null>(null);

  const order = useMemo(() => generateOrder(orderSeed), [orderSeed]);
  const expectedChange = order.paidBill - order.priceUah;
  const givenSum = selectedChange.reduce((acc, v) => acc + v, 0);

  const produceTotalValue = useMemo(() => {
    let sum = 0;
    for (const [k, v] of Object.entries(stats.greenhouseProduce)) {
      sum += v * (GREENHOUSE_CATALOG[k as keyof typeof GREENHOUSE_CATALOG]?.unitPrice || 50);
    }
    for (const [k, v] of Object.entries(stats.orchardProduce)) {
      sum += v * (ORCHARD_CATALOG[k as keyof typeof ORCHARD_CATALOG]?.unitPrice || 45);
    }
    for (const [k, v] of Object.entries(stats.mushrooms)) {
      sum += v * (MUSHROOM_CATALOG[k as keyof typeof MUSHROOM_CATALOG]?.unitPrice || 120);
    }
    for (const [k, v] of Object.entries(stats.cookedPantry)) {
      sum += v * (COOKED_CATALOG[k as keyof typeof COOKED_CATALOG]?.price || 150);
    }
    for (const v of Object.values(stats.cookbookMeals || {})) {
      sum += (v || 0) * 180;
    }
    sum += (stats.carvedSpoons || 0) * 180 + (stats.sewnClothes || 0) * 950;
    sum += stats.meatInventory.pork * 190 + stats.meatInventory.beef * 240 + stats.meatInventory.rabbit * 260 + stats.meatInventory.poultry * 165;
    sum += stats.mushroomsCount * 140 + stats.berriesCount * 120 + stats.fishCount * 165;
    return Math.round(sum * (1 + stats.reputation * 0.002) * (hasDeliveryVanNearby ? 1.15 : 1.0));
  }, [stats, hasDeliveryVanNearby]);

  const handleConfirmChange = () => {
    if (givenSum === expectedChange) {
      const tip = 85 + Math.round(order.priceUah * 0.15) + (hasDeliveryVanNearby ? 50 : 0);
      setChangeFeedback(`Точна здача ${expectedChange} ₴! Покупець задоволений: +${tip} ₴ і +3 репутації.`);
      onCompleteChangeGame(order.priceUah + tip, 3, true);
      setSelectedChange([]);
      setOrderSeed((s) => s + 1);
    } else {
      setChangeFeedback(
        `Помилка в розрахунку! Потрібно було дати ${expectedChange} ₴, а ви набрали ${givenSum} ₴ (-2 репутації).`
      );
      onCompleteChangeGame(0, -2, false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-stone-950 border border-amber-600/60 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-900 border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">Районний Базар — Інгулець</h2>
              <p className="text-xs text-stone-400">
                Торгівля врожаєм, смачна їжа та каса «Дати здачу» · Репутація: <strong className="text-amber-300">{stats.reputation}</strong>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-1.5 px-5 py-2.5 bg-stone-900/60 border-b border-stone-800">
          <button
            onClick={() => setTab('trade')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'trade' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            Продати свій товар
          </button>
          <button
            onClick={() => setTab('change')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'change' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            Дати здачу (Каса)
          </button>
          <button
            onClick={() => setTab('food')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'food' ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'
            }`}
          >
            Купити їжу та продукти
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'trade' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">Гуртовий та роздрібний збут на базарі</span>
                  <span className="text-xs font-mono-tech text-lime-400 font-bold tabular-nums">
                    Орієнтовна сума: {produceTotalValue.toLocaleString('uk-UA')} ₴
                  </span>
                </div>
                <p className="text-xs text-stone-400">
                  {hasDeliveryVanNearby
                    ? 'Ваш бус/вантажівка поруч (+15% до ціни за свіжий привіз на точку!).'
                    : 'Підженіть Volkswagen Transporter T4/T5, Sprinter або ГАЗ-53 до базару для бонусу +15%.'}
                </p>
                <button
                  disabled={produceTotalValue <= 0}
                  onClick={() => onSellAllProduce(hasDeliveryVanNearby ? 1.15 : 1.0)}
                  className="w-full py-3 rounded-xl bg-lime-600 hover:bg-lime-500 disabled:opacity-40 text-stone-950 font-bold text-sm"
                >
                  Продати овочі, фрукти, гриби, консервацію і мʼясо ({produceTotalValue.toLocaleString('uk-UA')} ₴)
                </button>
              </div>
            </div>
          )}

          {tab === 'change' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-stone-900 border border-amber-500/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-bold text-white">{order.buyerName}</span>
                  </div>
                  <span className="text-xs font-mono-tech text-stone-400">Порахуйте точну здачу</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-stone-950 border border-stone-800">
                    <div className="text-[11px] text-stone-400">Покупка</div>
                    <div className="text-xs font-semibold text-stone-100 mt-0.5">{order.itemName}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-stone-950 border border-stone-800">
                    <div className="text-[11px] text-stone-400">До сплати</div>
                    <div className="text-base font-mono-tech font-bold text-amber-300 tabular-nums">{order.priceUah} ₴</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-stone-950 border border-stone-800">
                    <div className="text-[11px] text-stone-400">Дає купюру</div>
                    <div className="text-base font-mono-tech font-bold text-lime-400 tabular-nums">{order.paidBill} ₴</div>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-between">
                  <span className="text-xs text-stone-300 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-400" />
                    Набрана вами здача:
                  </span>
                  <span className="text-lg font-mono-tech font-bold text-white tabular-nums">{givenSum} ₴</span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {UAH_BILLS.map((bill) => (
                    <button
                      key={bill}
                      onClick={() => setSelectedChange((prev) => [...prev, bill])}
                      className="py-2 rounded-lg bg-stone-800 hover:bg-amber-600 hover:text-stone-950 border border-stone-600 font-mono-tech text-xs font-bold text-stone-100 flex items-center justify-center gap-1"
                    >
                      <Banknote className="w-3.5 h-3.5" />
                      <span>+{bill} ₴</span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedChange([])}
                    className="px-4 py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200"
                  >
                    Скинути
                  </button>
                  <button
                    onClick={handleConfirmChange}
                    className="flex-1 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Видати здачу покупцю</span>
                  </button>
                </div>

                {changeFeedback && (
                  <div className="p-2.5 rounded-lg bg-stone-950 border border-amber-500/40 text-xs text-amber-200">
                    {changeFeedback}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'food' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { name: 'Гаряча шаурма на районі', cost: 135, food: 0, hunger: 45, desc: 'Миттєво втамовує голод +45%' },
                { name: 'Домашній обід (борщ + котлета)', cost: 185, food: 1, hunger: 65, desc: '+65% ситості і +1 порція додому' },
                { name: 'Сало з часником і чорним хлібом', cost: 240, food: 3, hunger: 35, desc: '+3 порції їжі в комору' },
                { name: 'Свіжі пиріжки з картоплею (6 шт)', cost: 110, food: 2, hunger: 30, desc: '+2 порції і швидкий перекус' },
                { name: 'Ковбаса домашня + сир', cost: 420, food: 5, hunger: 25, desc: '+5 порцій в хату' },
                { name: 'Квас бочковий і фрукти', cost: 85, food: 1, hunger: 20, desc: 'Освіжає в спеку на базарі' },
              ].map((item) => (
                <button
                  key={item.name}
                  onClick={() => onBuyFood(item.cost, item.food, item.hunger, item.name)}
                  className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 text-left space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-amber-400" />
                      {item.name}
                    </span>
                    <span className="font-mono-tech text-xs font-bold text-amber-300 tabular-nums">{item.cost} ₴</span>
                  </div>
                  <div className="text-xs text-stone-400">{item.desc}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
