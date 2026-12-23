import React, { useState } from 'react';
import {
  Crosshair,
  Fish,
  Fuel,
  Hammer,
  Paintbrush,
  Package,
  Ship,
  ShoppingBag,
  ShoppingCart,
  Tractor,
  Wrench,
  X,
} from 'lucide-react';
import {
  HuntingRifleId,
  PlayerStats,
  SpeargunId,
  ToolId,
  VehicleInstance,
} from '../game/types';
import {
  FISHING_RODS_CATALOG,
  HUNTING_RIFLES,
  SPEARGUNS_CATALOG,
  TOOLS_CATALOG,
  VEHICLE_CATALOG,
} from '../game/worldData';
import { PurchaseConfigPayload, PurchaseConfigurator } from './PurchaseConfigurator';

export type DistrictShopKind =
  | 'shop_atb_inhulets'
  | 'shop_varus_inhulets'
  | 'shop_marketopt_inhulets'
  | 'shop_aurora_inhulets'
  | 'shop_epicentr_inhulets'
  | 'shop_fishing_inhulets'
  | 'shop_hunting_inhulets'
  | 'shop_tools_inhulets'
  | 'machinery_shop';

interface DistrictShopModalProps {
  shopKind: DistrictShopKind;
  stats: PlayerStats;
  vehicles: VehicleInstance[];
  onClose: () => void;
  onBuyItem: (itemKey: string, cost: number, label: string) => void;
  onBuyTool: (toolId: ToolId) => void;
  onBuyWeapon: (rifleId: HuntingRifleId) => void;
  onBuySpeargun: (speargunId: SpeargunId) => void;
  onBuyRod: (rodId: keyof typeof FISHING_RODS_CATALOG) => void;
  onBuyVehicle: (specId: string, rent: boolean, config?: PurchaseConfigPayload) => void;
  onOpenFurniture?: () => void;
}

const SHOP_TITLES: Record<DistrictShopKind, { title: string; subtitle: string }> = {
  shop_atb_inhulets: { title: 'АТБ-Маркет (пр. Перемоги, Інгулець)', subtitle: 'Продукти харчування, напої, енергетики, пиво та тютюн' },
  shop_varus_inhulets: { title: 'Супермаркет VARUS (Інгулець)', subtitle: 'Свіжі продукти, кулінарія, напої та господарські товари' },
  shop_marketopt_inhulets: { title: 'МаркетОпт (Інгулець)', subtitle: 'Гуртові продукти, крупи, корм для худоби та насіння' },
  shop_aurora_inhulets: { title: 'Мультимаркет «Аврора» (Інгулець)', subtitle: 'Мішки для пилососа, відра, побут, інструменти та дрібниці' },
  shop_epicentr_inhulets: { title: 'ТЦ «Епіцентр» (Інгулець)', subtitle: 'Інструменти, автотовари, мастила, фільтри, АКБ та меблі' },
  shop_fishing_inhulets: { title: 'Магазин «Рибалка» (Інгулець)', subtitle: 'Вудки, надувний катер, сітки, раколовки та підводні рушниці' },
  shop_hunting_inhulets: { title: 'Мисливський салон «Степ-Охота»', subtitle: 'Єдиний ліцензований магазин зброї, оптики, обвісів та набоїв' },
  shop_tools_inhulets: { title: 'Магазин «БудІнструмент» (Інгулець)', subtitle: 'Dnipro-M, STIHL, Makita, DeWALT, Karcher, 2Т масло та бензин' },
  machinery_shop: { title: 'ТОВ «Колос» — Магазин техніки', subtitle: 'Трактори, комбайни, легкові авто, мотоцикли, причепи та жатки' },
};

export const DistrictShopModal: React.FC<DistrictShopModalProps> = ({
  shopKind,
  stats,
  vehicles,
  onClose,
  onBuyItem,
  onBuyTool,
  onBuyWeapon,
  onBuySpeargun,
  onBuyRod,
  onBuyVehicle,
  onOpenFurniture,
}) => {
  const [fleetFilter, setFleetFilter] = useState<
    'all' | 'motoblock' | 'tractor' | 'combine' | 'moto' | 'car' | 'truck' | 'implement'
  >('all');
  const [configSpecId, setConfigSpecId] = useState<string | null>(null);

  const meta = SHOP_TITLES[shopKind];
  const isGrocery =
    shopKind === 'shop_atb_inhulets' ||
    shopKind === 'shop_varus_inhulets' ||
    shopKind === 'shop_marketopt_inhulets';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-stone-950 border border-amber-500/50 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-900 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">{meta.title}</h2>
              <p className="text-xs text-stone-400">
                {meta.subtitle} · Баланс:{' '}
                <span className="text-lime-400 font-bold">{stats.money.toLocaleString('uk-UA')} ₴</span>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {isGrocery && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { key: 'groceries_5', name: 'Набір продуктів для кулінарії (+5 порцій у комору)', cost: 420, desc: 'Для приготування страв у Кулінарній книзі' },
                { key: 'food_5', name: 'Готова їжа та перекус (+5 од.)', cost: 580, desc: 'Швидко поїсти або розігріти на печі' },
                { key: 'lemonade_2', name: 'Лимонад «Ситро» (2 пляшки)', cost: 90, desc: 'Добре тамує спрагу влітку' },
                { key: 'energy_2', name: 'Енергетик «Non-Stop» (2 б.)', cost: 130, desc: '+50% бадьорості для довгої роботи' },
                { key: 'beer_2', name: 'Пиво світле (2 пляшки)', cost: 140, desc: 'Ігровий напій' },
                { key: 'vodka_1', name: 'Горілка «Степова» (0.5 л)', cost: 210, desc: 'Ігровий товар з асортименту маркету' },
                { key: 'cigarettes_1', name: 'Цигарки (1 пачка)', cost: 120, desc: 'Ігровий товар маркету' },
                { key: 'feed_10', name: 'Комбікорм для худоби (+10 мішків)', cost: 880, desc: 'Для корів, свиней, кіз та птиці' },
              ].map((item) => (
                <button
                  key={item.key}
                  disabled={stats.money < item.cost}
                  onClick={() => onBuyItem(item.key, item.cost, item.name)}
                  className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{item.name}</div>
                    <div className="text-xs text-stone-400 mt-0.5">{item.desc}</div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 font-mono-tech text-xs font-bold shrink-0">
                    {item.cost} ₴
                  </span>
                </button>
              ))}
            </div>
          )}

          {shopKind === 'shop_aurora_inhulets' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { key: 'dniprom_bag', name: 'Змінний мішок для пилососа «Дніпро-М»', cost: 150, desc: 'Потрібен для заміни заповненого мішка' },
                  { key: 'water_3', name: 'Вода питна / господарська (+3 відра)', cost: 60, desc: 'Для побуту та кухні' },
                  { key: 'bait_10', name: 'Рибальська прикормка й гачки (+10)', cost: 180, desc: 'Для кращого кльову' },
                  { key: 'washer_fluid_2', name: 'Омивайка скла «Зима/Літо» (+2 л)', cost: 160, desc: 'Доливати в бачок авто й трактора' },
                  { key: 'lemonade_2', name: 'Лимонад + снеки до хати', cost: 90, desc: 'Швидке поповнення запасів' },
                  { key: 'parts_5', name: 'Дрібний кріплення та ремкомплект (+5)', cost: 2200, desc: 'Гайки, болти та прокладки' },
                ].map((item) => (
                  <button
                    key={item.key}
                    disabled={stats.money < item.cost}
                    onClick={() => onBuyItem(item.key, item.cost, item.name)}
                    className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{item.name}</div>
                      <div className="text-xs text-stone-400 mt-0.5">{item.desc}</div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 font-mono-tech text-xs font-bold shrink-0">
                      {item.cost} ₴
                    </span>
                  </button>
                ))}
              </div>
              {onOpenFurniture && (
                <button
                  onClick={onOpenFurniture}
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
                >
                  Побутова техніка (пилососи, пралка, нова швабра) → Відкрити Хату та Побут
                </button>
              )}
            </div>
          )}

          {shopKind === 'shop_epicentr_inhulets' && (
            <div className="space-y-4">
              {onOpenFurniture && (
                <div className="p-3.5 rounded-xl bg-sky-950/50 border border-sky-500/40 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">Відділ меблів, плит та ремонту («Епіцентр Дім»)</div>
                    <div className="text-xs text-stone-300">Телевізор, газова/електро плита, мангал та євроремонт хати</div>
                  </div>
                  <button
                    onClick={onOpenFurniture}
                    className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-stone-950 text-xs font-bold shrink-0"
                  >
                    Меблі й Ремонт
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { key: 'motor_oil_2', name: 'Моторне масло 10W-40 (+2 каністри)', cost: 920, desc: 'Для заміни й доливу масла в авто й трактор' },
                  { key: 'oil_filter_2', name: 'Масляні фільтри (+2 шт)', cost: 440, desc: 'Обовʼязково міняти при заміні масла' },
                  { key: 'air_filter_2', name: 'Повітряні фільтри (+2 шт)', cost: 520, desc: 'Впливає на тягу та витрату пального' },
                  { key: 'fuel_filter_2', name: 'Паливні фільтри (+2 шт)', cost: 480, desc: 'Захищає паливну систему від засмічення' },
                  { key: 'coolant_2', name: 'Антифриз / Охолоджувальна рідина (+2)', cost: 560, desc: 'Щоб двигун не перегрівався у полі' },
                  { key: 'washer_fluid_2', name: 'Омивайка скла (+2 баклажки)', cost: 160, desc: 'Чисте лобове скло' },
                  { key: 'battery_1', name: 'Автомобільний АКБ 12V 74Ah (+1 шт)', cost: 3400, desc: 'Запасний акумулятор для заміни на техніці' },
                  { key: 'oil_2t_2', name: 'Масло 2Т для суміші (+2 л)', cost: 420, desc: 'Змішується з бензином А-95 для бензопил і мотокоси' },
                  { key: 'pure_petrol_5', name: 'Бензин А-95 чистий (+5 л)', cost: 290, desc: 'Для приготування паливної суміші 2Т' },
                  { key: 'fuel_can', name: 'Каністра пального ДП/А-95 (20 л)', cost: 1150, desc: 'Пальне для тракторів, авто та комбайнів' },
                  { key: 'dniprom_bag', name: 'Змінний мішок для пилососа Дніпро-М', cost: 150, desc: 'Будівельні мішки' },
                  { key: 'seeds_10', name: 'Насіння (+10 мішків) + Добрива (+8)', cost: 5400, desc: 'Повний агрокомплект для сівби' },
                ].map((item) => (
                  <button
                    key={item.key}
                    disabled={stats.money < item.cost}
                    onClick={() => onBuyItem(item.key, item.cost, item.name)}
                    className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{item.name}</div>
                      <div className="text-[11px] text-stone-400">{item.desc}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-amber-500 text-stone-950 font-mono-tech text-xs font-bold shrink-0">
                      {item.cost} ₴
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {shopKind === 'shop_fishing_inhulets' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {!stats.boatOwned && (
                  <button
                    disabled={stats.money < 14500}
                    onClick={() => onBuyItem('boat_inflatable', 14500, 'Надувний катер з веслами')}
                    className="p-3.5 rounded-xl bg-sky-950/50 border border-sky-500/60 hover:border-sky-400 disabled:opacity-45 text-left flex items-center justify-between gap-3 sm:col-span-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <Ship className="w-6 h-6 text-sky-400 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-white">Надувний катер + Весла («Колібрі» 330)</div>
                        <div className="text-xs text-stone-300">
                          Приїхати до води → дістати → розкласти → надути → поставити весла → спустити на воду → поплисти!
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-sky-500 text-stone-950 font-mono-tech text-xs font-bold shrink-0">
                      14 500 ₴
                    </span>
                  </button>
                )}

                <button
                  disabled={stats.money < 650}
                  onClick={() => onBuyItem('fish_net_1', 650, 'Рибальська сітка (ставка +1)')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-white">Ставна рибальська сітка (+1 шт)</div>
                    <div className="text-[11px] text-stone-400">У наявності: {stats.fishNetsStock}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-amber-500 text-stone-950 font-mono-tech text-xs font-bold">650 ₴</span>
                </button>

                <button
                  disabled={stats.money < 450}
                  onClick={() => onBuyItem('crab_trap_1', 450, 'Раколовка складана (+1)')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-white">Раколовка «Гармошка» (+1 шт)</div>
                    <div className="text-[11px] text-stone-400">У наявності: {stats.crabTrapsStock}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-amber-500 text-stone-950 font-mono-tech text-xs font-bold">450 ₴</span>
                </button>
              </div>

              <div>
                <h3 className="text-xs font-bold text-stone-300 mb-2 flex items-center gap-1.5">
                  <Fish className="w-4 h-4 text-sky-400" />
                  <span>Вудки та спінінги</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(FISHING_RODS_CATALOG) as (keyof typeof FISHING_RODS_CATALOG)[]).map((rid) => {
                    const rod = FISHING_RODS_CATALOG[rid];
                    const owned = stats.ownedRods.includes(rid);
                    return (
                      <div key={rid} className="p-3 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white">{rod.name}</div>
                          <div className="text-[11px] text-stone-400">{rod.desc}</div>
                        </div>
                        {owned ? (
                          <span className="text-xs font-bold text-lime-400">Куплено</span>
                        ) : (
                          <button
                            disabled={stats.money < rod.price}
                            onClick={() => onBuyRod(rid)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold"
                          >
                            {rod.price} ₴
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-stone-300 mb-2 flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4 text-cyan-400" />
                  <span>Рушниці для підводного полювання (Озеро Дикий / Річка Інгулець)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(Object.keys(SPEARGUNS_CATALOG) as SpeargunId[]).map((gid) => {
                    const gun = SPEARGUNS_CATALOG[gid];
                    const owned = stats.ownedSpearguns.includes(gid);
                    return (
                      <div key={gid} className="p-3 rounded-xl bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white">{gun.name}</div>
                          <div className="text-[10px] text-cyan-300">{gun.categoryName}</div>
                          <div className="text-[11px] text-stone-400 mt-1">{gun.desc}</div>
                        </div>
                        {owned ? (
                          <span className="text-xs font-bold text-lime-400">В арсеналі ✓</span>
                        ) : (
                          <button
                            disabled={stats.money < gun.price}
                            onClick={() => onBuySpeargun(gid)}
                            className="w-full py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-stone-950 text-xs font-bold"
                          >
                            Купити ({gun.price.toLocaleString()} ₴)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {shopKind === 'shop_hunting_inhulets' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <button
                  disabled={stats.money < 650}
                  onClick={() => onBuyItem('ammo_24', 650, 'Набої мисливські (+24 шт)')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left"
                >
                  <div className="text-xs font-bold text-white">Набої (+24 шт)</div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">650 ₴ · Запас: {stats.ammoReserve}</div>
                </button>
                <button
                  disabled={stats.dovetailMountsOwned || stats.money < 2500}
                  onClick={() => onBuyItem('dovetail', 2500, 'Планка «Ластівчин хвіст»')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left"
                >
                  <div className="text-xs font-bold text-white">Ластівчин хвіст</div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">
                    {stats.dovetailMountsOwned ? 'Куплено ✓' : '2 500 ₴'}
                  </div>
                </button>
                <button
                  disabled={stats.suppressorOwned || stats.money < 3800}
                  onClick={() => onBuyItem('suppressor', 3800, 'Глушник / Саундмодератор')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left"
                >
                  <div className="text-xs font-bold text-white">Глушник (Саундмод)</div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">
                    {stats.suppressorOwned ? 'Куплено ✓' : '3 800 ₴'}
                  </div>
                </button>
                <button
                  disabled={stats.bipodOwned || stats.money < 2200}
                  onClick={() => onBuyItem('bipod', 2200, 'Складані сошки')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 disabled:opacity-45 text-left"
                >
                  <div className="text-xs font-bold text-white">Сошки (стабілізація)</div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">
                    {stats.bipodOwned ? 'Куплено ✓' : '2 200 ₴'}
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(HUNTING_RIFLES) as HuntingRifleId[]).map((rid) => {
                  const spec = HUNTING_RIFLES[rid];
                  const owned = stats.ownedRifles.includes(rid);
                  return (
                    <div key={rid} className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex justify-between">
                          <span className="text-sm font-bold text-white">{spec.name}</span>
                          <span className="text-[11px] font-mono-tech text-amber-300">{spec.caliber}</span>
                        </div>
                        <div className="text-xs text-stone-400 mt-1">{spec.desc}</div>
                      </div>
                      {owned ? (
                        <span className="text-xs font-bold text-lime-400">В сейфі / арсеналі ✓</span>
                      ) : (
                        <button
                          disabled={stats.money < spec.price}
                          onClick={() => onBuyWeapon(rid)}
                          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-stone-950 text-xs font-bold"
                        >
                          Купити за ліцензією ({spec.price.toLocaleString('uk-UA')} ₴)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {shopKind === 'shop_tools_inhulets' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <button
                  disabled={stats.money < 420}
                  onClick={() => onBuyItem('oil_2t_2', 420, 'Масло 2Т (+2 л)')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                >
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Fuel className="w-3.5 h-3.5 text-amber-400" /> Масло 2Т (+2 л)
                  </div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">420 ₴</div>
                </button>
                <button
                  disabled={stats.money < 290}
                  onClick={() => onBuyItem('pure_petrol_5', 290, 'Чистий бензин А-95 (+5 л)')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                >
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-orange-400" /> Бензин А-95 (+5 л)
                  </div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">290 ₴ (для суміші 2Т)</div>
                </button>
                <button
                  disabled={stats.money < 3400}
                  onClick={() => onBuyItem('battery_1', 3400, 'Автомобільний АКБ 12V 74Ah (+1 шт)')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                >
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-lime-400" /> Запасний АКБ 12V
                  </div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">3 400 ₴ (для техніки)</div>
                </button>
                <button
                  disabled={stats.money < 2400}
                  onClick={() => onBuyItem('parts_5', 2400, 'Ремкомплект (+5)')}
                  className="p-3 rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500 text-left"
                >
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-sky-400" /> Запчастини (+5 шт)
                  </div>
                  <div className="text-xs text-amber-400 font-mono-tech mt-0.5">2 400 ₴</div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.keys(TOOLS_CATALOG) as ToolId[]).map((tid) => {
                  const spec = TOOLS_CATALOG[tid];
                  const owned = stats.toolsOwned.includes(tid);
                  return (
                    <div key={tid} className="p-3 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Hammer className="w-3.5 h-3.5" style={{ color: spec.color }} />
                          <span>{spec.name}</span>
                        </div>
                        <div className="text-[11px] text-stone-400">{spec.desc}</div>
                      </div>
                      {owned ? (
                        <span className="text-xs font-bold text-lime-400 shrink-0">Є</span>
                      ) : (
                        <button
                          disabled={stats.money < spec.price}
                          onClick={() => onBuyTool(tid)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-stone-950 text-xs font-bold shrink-0"
                        >
                          {spec.price} ₴
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {shopKind === 'machinery_shop' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'Уся техніка'],
                    ['motoblock', 'Мотоблоки'],
                    ['tractor', 'Трактори'],
                    ['combine', 'Комбайни'],
                    ['moto', 'Мото/Ендуро'],
                    ['car', 'Авто / Буси'],
                    ['truck', 'Вантажівки'],
                    ['implement', 'Жатки / Причепи'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setFleetFilter(k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      fleetFilter === k ? 'bg-amber-500 text-stone-950' : 'bg-stone-900 text-stone-300 border border-stone-800'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {configSpecId && (() => {
                const cfgSpec = VEHICLE_CATALOG.find((s) => s.id === configSpecId);
                if (!cfgSpec) return null;
                return (
                  <PurchaseConfigurator
                    spec={cfgSpec}
                    playerMoney={stats.money}
                    onConfirmBuy={(specId, rent, cfg) => {
                      onBuyVehicle(specId, rent, cfg);
                      setConfigSpecId(null);
                    }}
                    onCancel={() => setConfigSpecId(null)}
                  />
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {VEHICLE_CATALOG.filter((s) => fleetFilter === 'all' || s.category === fleetFilter).map((spec) => {
                  const ownedCount = vehicles.filter((v) => v.specId === spec.id && (v.owned || v.rented)).length;
                  const canCustomize = spec.category !== 'implement';
                  return (
                    <div key={spec.id} className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-white flex items-center gap-1.5">
                            <Tractor className="w-4 h-4 text-amber-400" />
                            {spec.name}
                          </span>
                          {ownedCount > 0 && (
                            <span className="text-[11px] font-mono-tech text-lime-400">У парку: {ownedCount}</span>
                          )}
                        </div>
                        <div className="text-xs text-stone-400 mt-1">
                          {spec.powerHp > 0
                            ? `${spec.powerHp} к.с. · до ${spec.maxSpeedKmh} км/год · КПП ${spec.gears} ст.`
                            : `Ширина / місткість: ${spec.workWidth || spec.cargoCapacity}`}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          disabled={stats.money < spec.price}
                          onClick={() => onBuyVehicle(spec.id, false)}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-xs font-bold text-stone-950 flex items-center justify-center gap-1"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Купити ({spec.price.toLocaleString('uk-UA')} ₴)</span>
                        </button>
                        {canCustomize && (
                          <button
                            onClick={() => setConfigSpecId(configSpecId === spec.id ? null : spec.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border ${
                              configSpecId === spec.id
                                ? 'bg-sky-600 text-white border-sky-400'
                                : 'bg-stone-800 hover:bg-stone-700 text-sky-300 border-stone-700'
                            }`}
                            title="Обрати колір та модифікації"
                          >
                            <Paintbrush className="w-3.5 h-3.5" />
                            <span>Колір і моди</span>
                          </button>
                        )}
                        {spec.rentPerDay > 0 && (
                          <button
                            disabled={stats.money < spec.rentPerDay}
                            onClick={() => onBuyVehicle(spec.id, true)}
                            className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-xs font-medium text-stone-200"
                          >
                            Оренда ({spec.rentPerDay} ₴/д)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
