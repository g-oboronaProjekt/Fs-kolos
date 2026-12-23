import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BatteryCharging,
  Beer,
  BookOpen,
  Check,
  ChefHat,
  Cigarette,
  Flame,
  Fuel,
  Hammer,
  Home,
  Lock,
  ShoppingBag,
  Snowflake,
  Sofa,
  Sparkles,
  Trash2,
  Utensils,
  Waves,
  X,
} from 'lucide-react';
import { gameAudio } from '../game/audio';
import { CookbookRecipeId, PlayerStats, ToolId } from '../game/types';
import {
  COOKBOOK_RECIPES,
  COOKING_PLACE_LABELS,
  FURNITURE_CATALOG,
  TOOLS_CATALOG,
} from '../game/worldData';

export type HouseholdTab = 'cookbook' | 'laundry' | 'cleaning' | 'furniture' | 'craft' | 'stats';

interface HouseholdCookbookModalProps {
  stats: PlayerStats;
  initialTab?: HouseholdTab;
  shopBrandFilter?: 'Епіцентр' | 'Модерн' | 'all';
  onClose: () => void;
  onCookRecipe: (recipeId: CookbookRecipeId) => void;
  onUnlockRecipe: (recipeId: CookbookRecipeId) => void;
  onEatCookbookMeal: (recipeId: CookbookRecipeId) => void;
  onSellCookbookMeal: (recipeId: CookbookRecipeId) => void;
  onLaundryAction: (action: 'scrub' | 'wash_machine' | 'buy_riga' | 'buy_samsung') => void;
  onCleaningAction: (
    action:
      | 'sweep_house'
      | 'vacuum_house'
      | 'empty_rocket_bag'
      | 'buy_dniprom_bag'
      | 'use_dniprom_bag'
      | 'buy_modern_mop'
      | 'buy_rocket'
      | 'buy_dniprom'
      | 'clean_yard_snow'
      | 'clean_yard_leaves'
  ) => void;
  onBuyFurniture: (itemId: string) => void;
  onCraftAction: (action: 'sew_clothes' | 'carve_spoon') => void;
  onConsumeItem: (kind: 'cigarettes' | 'vodka' | 'beer' | 'energyDrinks' | 'lemonades') => void;
  onPowerToolService: (
    action:
      | 'charge_all'
      | 'charge_one'
      | 'mix_2t'
      | 'pour_petrol_from_canister'
      | 'refuel_tool'
      | 'sharpen_saw'
      | 'oil_saw'
      | 'toggle_reverse'
      | 'toggle_speed',
    toolId?: ToolId
  ) => void;
}

export const HouseholdCookbookModal: React.FC<HouseholdCookbookModalProps> = ({
  stats,
  initialTab = 'cookbook',
  shopBrandFilter = 'all',
  onClose,
  onCookRecipe,
  onUnlockRecipe,
  onEatCookbookMeal,
  onSellCookbookMeal,
  onLaundryAction,
  onCleaningAction,
  onBuyFurniture,
  onCraftAction,
  onConsumeItem,
  onPowerToolService,
}) => {
  const [tab, setTab] = useState<HouseholdTab>(initialTab);
  const [brandFilter, setBrandFilter] = useState<'all' | 'Епіцентр' | 'Модерн'>(shopBrandFilter);
  const [selectedSection, setSelectedSection] = useState<string>('ALL');

  // Cooking animation state
  const [cookingId, setCookingId] = useState<CookbookRecipeId | null>(null);
  const [cookProgress, setCookProgress] = useState(0);
  const cookCallbackRef = useRef(onCookRecipe);
  cookCallbackRef.current = onCookRecipe;

  // Interactive washboard scrub slider (0..100)
  const [washboardPos, setWashboardPos] = useState(50);
  const lastWashboardPosRef = useRef(50);
  const scrubAccumRef = useRef(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setBrandFilter(shopBrandFilter);
  }, [shopBrandFilter]);

  useEffect(() => {
    if (!cookingId) return;
    const recipe = COOKBOOK_RECIPES.find((r) => r.id === cookingId);
    const durationMs = Math.max(1500, (recipe?.cookTimeSec || 4) * 550);
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const pct = Math.min(100, ((now - start) / durationMs) * 100);
      setCookProgress(pct);
      if (pct >= 100) {
        const finishedId = cookingId;
        setCookingId(null);
        setCookProgress(0);
        cookCallbackRef.current(finishedId);
        return;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [cookingId]);

  const sections = useMemo(() => {
    const uniq = Array.from(new Set(COOKBOOK_RECIPES.map((r) => r.section)));
    return ['ALL', ...uniq];
  }, []);

  const filteredRecipes = useMemo(() => {
    if (selectedSection === 'ALL') return COOKBOOK_RECIPES;
    return COOKBOOK_RECIPES.filter((r) => r.section === selectedSection);
  }, [selectedSection]);

  const totalComfort = useMemo(() => {
    return FURNITURE_CATALOG.reduce(
      (acc, f) => (stats.houseFurniture.includes(f.id) ? acc + f.comfortBonus : acc),
      15
    );
  }, [stats.houseFurniture]);

  const handleWashboardSlide = (val: number) => {
    const delta = Math.abs(val - lastWashboardPosRef.current);
    lastWashboardPosRef.current = val;
    setWashboardPos(val);
    scrubAccumRef.current += delta;
    if (scrubAccumRef.current >= 45) {
      scrubAccumRef.current = 0;
      gameAudio.playCleaningSound('wash');
      onLaundryAction('scrub');
    }
  };

  const tabs: { id: HouseholdTab; label: string; icon: React.ReactNode }[] = [
    { id: 'cookbook', label: 'Кулінарна книга (25)', icon: <ChefHat className="w-4 h-4" /> },
    { id: 'laundry', label: 'Прання', icon: <Waves className="w-4 h-4" /> },
    { id: 'cleaning', label: 'Прибирання', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'furniture', label: 'Меблі та Дім', icon: <Sofa className="w-4 h-4" /> },
    { id: 'craft', label: 'Ремесло й Напої', icon: <Beer className="w-4 h-4" /> },
    { id: 'stats', label: 'Статистика', icon: <Award className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-stone-950 border border-stone-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-900 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
              <Home className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Хата, Кулінарія та Побут · с. Вільне
              </h2>
              <p className="text-xs text-stone-400">
                Баланс: <span className="text-lime-400 font-semibold">{stats.money.toLocaleString()} ₴</span> · Ситість:{' '}
                {Math.round(stats.hunger)}% · Настрій: {Math.round(stats.mood)}% · Затишок: {totalComfort}%
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-800 text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-1.5 px-4 py-2.5 bg-stone-900/70 border-b border-stone-800">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === t.id
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800 border border-stone-800'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'cookbook' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-stone-900 border border-stone-800">
                <div className="flex items-center gap-2 text-xs text-stone-300">
                  <BookOpen className="w-4 h-4 text-amber-400" />
                  <span>
                    Відкрито рецептів: <b>{stats.unlockedRecipes.length}</b> / {COOKBOOK_RECIPES.length} · Продукти в коморі:{' '}
                    <b>{stats.pantryGroceries}</b> · Вода: <b>{stats.waterBuckets}</b> відер
                  </span>
                </div>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-stone-200"
                >
                  {sections.map((s) => (
                    <option key={s} value={s}>
                      {s === 'ALL' ? 'Усі розділи (25 страв)' : s}
                    </option>
                  ))}
                </select>
              </div>

              {cookingId && (
                <div className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-500/60 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                    <span className="flex items-center gap-2">
                      <Flame className="w-4 h-4 animate-pulse" />
                      Готується: {COOKBOOK_RECIPES.find((r) => r.id === cookingId)?.name}...
                    </span>
                    <span className="font-mono-tech">{Math.round(cookProgress)}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-stone-900 overflow-hidden">
                    <div
                      style={{ width: `${cookProgress}%` }}
                      className="h-full bg-gradient-to-r from-amber-500 to-lime-400 transition-all duration-75"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredRecipes.map((r) => {
                  const unlocked = stats.unlockedRecipes.includes(r.id);
                  const cookedCount = stats.cookbookMeals?.[r.id] || 0;
                  const canAfford = stats.money >= r.ingredientCostUah || stats.pantryGroceries > 0;
                  return (
                    <div
                      key={r.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                        unlocked ? 'bg-stone-900 border-stone-800' : 'bg-stone-950 border-stone-800/70 opacity-85'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{r.icon}</span>
                            <div>
                              <div className="text-sm font-bold text-white flex items-center gap-1.5">
                                <span>{r.name}</span>
                                {r.dairy && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                    Молочне (на продаж)
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400">
                                {r.section} · {COOKING_PLACE_LABELS[r.place]} · {r.cookTimeSec} хв
                              </div>
                            </div>
                          </div>
                          {cookedCount > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-lime-500/20 text-lime-300 font-mono-tech text-xs font-bold">
                              Готово: {cookedCount}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-stone-300">
                          <span className="text-stone-400">Інгредієнти:</span> {r.ingredients.join(', ')}
                        </div>
                        <div className="text-[11px] text-stone-400">
                          Інвентар: {r.equipment} · <span className="italic">{r.stepsText}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-800/80">
                        <div className="text-[11px] font-mono-tech text-stone-300">
                          Ситість +{r.satietyRestore} · Ціна продажу {r.sellPriceUah} ₴
                        </div>
                        <div className="flex items-center gap-1.5">
                          {!unlocked ? (
                            <button
                              onClick={() => onUnlockRecipe(r.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Вивчити (150 ₴)</span>
                            </button>
                          ) : (
                            <>
                              <button
                                disabled={Boolean(cookingId) || !canAfford}
                                onClick={() => setCookingId(r.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-stone-950 text-xs font-bold flex items-center gap-1"
                              >
                                <Utensils className="w-3.5 h-3.5" />
                                <span>Готувати ({stats.pantryGroceries > 0 ? 'з комори' : `${r.ingredientCostUah} ₴`})</span>
                              </button>
                              {cookedCount > 0 && (
                                <>
                                  <button
                                    onClick={() => onEatCookbookMeal(r.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                                  >
                                    Зʼїсти
                                  </button>
                                  <button
                                    onClick={() => onSellCookbookMeal(r.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
                                  >
                                    Продати +{r.sellPriceUah} ₴
                                  </button>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'laundry' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-white">Стан білизни та прання</h3>
                    <p className="text-xs text-stone-400">
                      Поточна техніка:{' '}
                      <b className="text-sky-300">
                        {stats.washerType === 'samsung'
                          ? 'Пральна машина Samsung'
                          : stats.washerType === 'riga'
                          ? 'Пральна машина «Рига» (СРСР б/у)'
                          : 'Пральна дошка (ручне прання)'}
                      </b>
                    </p>
                  </div>
                  <span className="font-mono-tech text-sm font-bold text-amber-300">
                    Бруд: {Math.round(stats.laundryDirt)}%
                  </span>
                </div>

                <div className="w-full h-3 rounded-full bg-stone-800 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(0, Math.min(100, stats.laundryDirt))}%` }}
                    className={`h-full transition-all ${
                      stats.laundryDirt > 65 ? 'bg-amber-500' : stats.laundryDirt > 25 ? 'bg-sky-400' : 'bg-lime-400'
                    }`}
                  />
                </div>

                {stats.washerType === 'washboard' ? (
                  <div className="p-4 rounded-xl bg-stone-950 border border-stone-700 space-y-3">
                    <div className="text-xs text-stone-200 font-semibold">
                      Ручне прання на пральній дошці — рухайте повзунок вгору та вниз!
                    </div>
                    <div className="flex items-center gap-5 justify-center py-2">
                      <div className="h-44 flex items-center justify-center px-4 py-2 rounded-xl bg-stone-900 border border-stone-700">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={washboardPos}
                          onChange={(e) => handleWashboardSlide(Number(e.target.value))}
                          className="w-36 -rotate-90 accent-sky-400 cursor-pointer"
                          aria-label="Пральна дошка вгору-вниз"
                        />
                      </div>
                      <div className="text-xs text-stone-400 max-w-xs space-y-1.5">
                        <p>Перетягуйте рифлений повзунок туди-сюди, щоб відтерти плями з роби та сорочок.</p>
                        <p className="text-amber-300">
                          Придбайте б/у «Ригу» (1 000 ₴) або старенький Samsung (10 000 ₴) для автоматичного прання!
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    disabled={stats.laundryDirt <= 0}
                    onClick={() => {
                      gameAudio.playCleaningSound('wash');
                      onLaundryAction('wash_machine');
                    }}
                    className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-stone-950 font-bold text-sm"
                  >
                    {stats.laundryDirt <= 0
                      ? 'Білизна вже чиста і пахне свіжістю!'
                      : `Запустити прання (${stats.washerType === 'samsung' ? 'Автомат Samsung' : 'Центрифуга Рига'})`}
                  </button>
                )}
              </div>

              <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-3">
                <h3 className="text-base font-bold text-white">Оновлення пральної техніки</h3>
                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">Пральна машина «Рига» (СРСР б/у)</div>
                    <div className="text-xs text-stone-400">Кругла напівавтоматична пралка — швидше за дошку!</div>
                  </div>
                  {stats.washerType === 'riga' || stats.washerType === 'samsung' ? (
                    <span className="px-2.5 py-1 rounded bg-lime-500/20 text-lime-300 text-xs font-bold">Придбано</span>
                  ) : (
                    <button
                      disabled={stats.money < 1000}
                      onClick={() => onLaundryAction('buy_riga')}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold"
                    >
                      1 000 ₴
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">Пральна машина Samsung (б/у автомат)</div>
                    <div className="text-xs text-stone-400">Повний цикл прання й віджиму одним натисканням.</div>
                  </div>
                  {stats.washerType === 'samsung' ? (
                    <span className="px-2.5 py-1 rounded bg-lime-500/20 text-lime-300 text-xs font-bold">Придбано</span>
                  ) : (
                    <button
                      disabled={stats.money < 10000}
                      onClick={() => onLaundryAction('buy_samsung')}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold"
                    >
                      10 000 ₴
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'cleaning' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-3">
                <h3 className="text-base font-bold text-white">Чистота в хаті та на подвірʼї</h3>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-300">Бруд і пил у хаті</span>
                    <span className="font-mono-tech text-amber-300">{Math.round(stats.houseDirt)}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded bg-stone-800 overflow-hidden">
                    <div style={{ width: `${stats.houseDirt}%` }} className="h-full bg-amber-500" />
                  </div>
                </div>

                {stats.season === 'winter' ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-sky-200 flex items-center gap-1">
                        <Snowflake className="w-3.5 h-3.5" /> Замети снігу у дворі
                      </span>
                      <span className="font-mono-tech text-sky-300">{Math.round(stats.yardSnow)}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded bg-stone-800 overflow-hidden">
                      <div style={{ width: `${stats.yardSnow}%` }} className="h-full bg-sky-400" />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">Опале листя та сміття у дворі</span>
                      <span className="font-mono-tech text-lime-300">{Math.round(stats.yardLeaves)}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded bg-stone-800 overflow-hidden">
                      <div style={{ width: `${stats.yardLeaves}%` }} className="h-full bg-lime-500" />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    disabled={stats.houseDirt <= 0}
                    onClick={() => {
                      gameAudio.playCleaningSound('sweep');
                      onCleaningAction('sweep_house');
                    }}
                    className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold"
                  >
                    Підмести й помити ({stats.mopType === 'modern' ? 'Нова швабра' : 'Швабра СРСР'})
                  </button>

                  <button
                    disabled={stats.vacuumType === 'none' || stats.houseDirt <= 0}
                    onClick={() => {
                      gameAudio.playCleaningSound('vacuum');
                      onCleaningAction('vacuum_house');
                    }}
                    className="py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white text-xs font-bold"
                  >
                    Пропилососити (
                    {stats.vacuumType === 'dniprom'
                      ? 'Dnipro-M'
                      : stats.vacuumType === 'rocket'
                      ? 'Ракета СРСР'
                      : 'Немає пилососа'}
                    )
                  </button>

                  {stats.season === 'winter' ? (
                    <button
                      disabled={stats.yardSnow <= 0}
                      onClick={() => {
                        gameAudio.playCleaningSound('sweep');
                        onCleaningAction('clean_yard_snow');
                      }}
                      className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-stone-950 text-xs font-bold"
                    >
                      Відкидати сніг у дворі лопатою
                    </button>
                  ) : (
                    <button
                      disabled={stats.yardLeaves <= 0}
                      onClick={() => {
                        gameAudio.playCleaningSound('sweep');
                        onCleaningAction('clean_yard_leaves');
                      }}
                      className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-white text-xs font-bold"
                    >
                      Підмести двір віником
                    </button>
                  )}
                </div>

                {stats.vacuumType !== 'none' && (
                  <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">
                        Заповненість мішка ({stats.vacuumType === 'rocket' ? 'Тканинний СРСР' : 'Dnipro-M змінний'})
                      </span>
                      <span className="font-mono-tech text-amber-300">{Math.round(stats.vacuumBagDirt)}%</span>
                    </div>
                    <div className="w-full h-2 rounded bg-stone-800 overflow-hidden">
                      <div style={{ width: `${stats.vacuumBagDirt}%` }} className="h-full bg-rose-500" />
                    </div>
                    {stats.vacuumType === 'rocket' ? (
                      <button
                        disabled={stats.vacuumBagDirt <= 0}
                        onClick={() => onCleaningAction('empty_rocket_bag')}
                        className="w-full py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-xs text-stone-200 flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Викинути сміття з мішка («Ракета»)</span>
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          disabled={stats.dnipromBagsOwned <= 0 || stats.vacuumBagDirt <= 0}
                          onClick={() => onCleaningAction('use_dniprom_bag')}
                          className="flex-1 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-xs text-white font-semibold"
                        >
                          Поставити чистий мішок ({stats.dnipromBagsOwned} шт)
                        </button>
                        <button
                          disabled={stats.money < 150}
                          onClick={() => onCleaningAction('buy_dniprom_bag')}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold"
                        >
                          Купити мішок (150 ₴)
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-3">
                <h3 className="text-base font-bold text-white">Інструмент для прибирання</h3>

                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">Нова швабра + сучасний віник</div>
                    <div className="text-xs text-stone-400">Вдвічі швидше прибирання після СРСР комплекту.</div>
                  </div>
                  {stats.mopType === 'modern' ? (
                    <span className="px-2.5 py-1 rounded bg-lime-500/20 text-lime-300 text-xs font-bold">Є</span>
                  ) : (
                    <button
                      disabled={stats.money < 550}
                      onClick={() => onCleaningAction('buy_modern_mop')}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold"
                    >
                      550 ₴
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">Пилосос «Ракета» (СРСР)</div>
                    <div className="text-xs text-stone-400">Багаторазовий мішок — сміття висипаєте самі.</div>
                  </div>
                  {stats.vacuumType === 'rocket' || stats.vacuumType === 'dniprom' ? (
                    <span className="px-2.5 py-1 rounded bg-lime-500/20 text-lime-300 text-xs font-bold">Придбано</span>
                  ) : (
                    <button
                      disabled={stats.money < 1000}
                      onClick={() => onCleaningAction('buy_rocket')}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold"
                    >
                      1 000 ₴
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">Будівельний пилосос Dnipro-M</div>
                    <div className="text-xs text-stone-400">Потужний, миттєво чистить хату. Змінні мішки по 150 ₴.</div>
                  </div>
                  {stats.vacuumType === 'dniprom' ? (
                    <span className="px-2.5 py-1 rounded bg-lime-500/20 text-lime-300 text-xs font-bold">Придбано</span>
                  ) : (
                    <button
                      disabled={stats.money < 4000}
                      onClick={() => onCleaningAction('buy_dniprom')}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold"
                    >
                      4 000 ₴
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'furniture' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-stone-900 border border-stone-800">
                <div className="text-xs text-stone-300">
                  Облаштуйте власну хату! Придбані меблі підвищують затишок і відновлення сил під час сну.
                </div>
                <div className="flex gap-1.5">
                  {(['all', 'Модерн', 'Епіцентр'] as const).map((b) => (
                    <button
                      key={b}
                      onClick={() => setBrandFilter(b)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        brandFilter === b ? 'bg-amber-500 text-stone-950' : 'bg-stone-950 text-stone-300 border border-stone-800'
                      }`}
                    >
                      {b === 'all' ? 'Усі салони' : b}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {FURNITURE_CATALOG.filter((f) => brandFilter === 'all' || f.shop === brandFilter).map((item) => {
                  const owned = stats.houseFurniture.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{item.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-300">
                            {item.shop}
                          </span>
                        </div>
                        <div className="text-xs text-stone-400 mt-0.5">{item.desc}</div>
                        <div className="text-[11px] text-lime-400 mt-1">+{item.comfortBonus}% затишку хати</div>
                      </div>
                      {owned ? (
                        <span className="px-2.5 py-1.5 rounded-lg bg-lime-500/20 text-lime-300 text-xs font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> В хаті
                        </span>
                      ) : (
                        <button
                          disabled={stats.money < item.price}
                          onClick={() => onBuyFurniture(item.id)}
                          className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold whitespace-nowrap"
                        >
                          {item.price.toLocaleString()} ₴
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'craft' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Hammer className="w-4 h-4 text-amber-400" />
                  <span>Домашнє ремесло (Шкіри та Деревина)</span>
                </h3>

                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">Пошити теплий одяг зі шкір</div>
                    <div className="text-xs text-stone-400">
                      Шкір в наявності: <b className="text-amber-300">{stats.animalPelts}</b> · Пошито одягу:{' '}
                      <b className="text-lime-300">{stats.sewnClothes}</b> (продаж на базарі ~950 ₴)
                    </div>
                  </div>
                  <button
                    disabled={stats.animalPelts < 2}
                    onClick={() => onCraftAction('sew_clothes')}
                    className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold"
                  >
                    Пошити (2 шкіри)
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">Вирізати деревʼяну ложку ножем</div>
                    <div className="text-xs text-stone-400">
                      Колод: <b className="text-amber-300">{stats.rawLogsStock}</b> · Ложок:{' '}
                      <b className="text-lime-300">{stats.carvedSpoons}</b> (продаж на базарі ~180 ₴)
                    </div>
                  </div>
                  <button
                    disabled={stats.rawLogsStock < 1}
                    onClick={() => onCraftAction('carve_spoon')}
                    className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-bold"
                  >
                    Вирізати (1 колода)
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 space-y-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-sky-400" />
                  <span>Запаси, Напої та Тютюн</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      { key: 'lemonades', label: 'Лимонад «Ситро»', count: stats.lemonades, desc: '+32 Спрага · +12 Настрій', icon: '🥤' },
                      { key: 'energyDrinks', label: 'Енергетик «Non-Stop»', count: stats.energyDrinks, desc: '+50 Енергія · +20 Спрага', icon: '⚡' },
                      { key: 'beer', label: 'Пиво світле', count: stats.beer, desc: '+18 Настрій · +15 Спрага', icon: '🍺' },
                      { key: 'vodka', label: 'Горілка «Степова»', count: stats.vodka, desc: '+28 Настрій · -12 Енергія', icon: '🥃' },
                      { key: 'cigarettes', label: 'Цигарки (пачка)', count: stats.cigarettes, desc: '+15 Настрій · Знімає стрес', icon: '🚬' },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{item.icon}</span>
                          <span>{item.label}</span>
                          <span className="font-mono-tech text-amber-300">×{item.count}</span>
                        </div>
                        <div className="text-[11px] text-stone-400">{item.desc}</div>
                      </div>
                      <button
                        disabled={item.count <= 0}
                        onClick={() => onConsumeItem(item.key)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-35 text-white text-xs font-semibold"
                      >
                        {item.key === 'cigarettes' ? (
                          <span className="flex items-center gap-1">
                            <Cigarette className="w-3 h-3" /> Закурити
                          </span>
                        ) : (
                          'Випити'
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-2 p-4 rounded-xl bg-stone-900 border border-stone-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-sky-300 flex items-center gap-2">
                    <BatteryCharging className="w-4 h-4" /> Зарядка АКБ інструментів вдома (220В)
                  </h4>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {stats.toolsOwned
                      .filter((tid) => TOOLS_CATALOG[tid]?.powerKind === 'battery')
                      .map((tid) => {
                        const pct = Math.round(stats.toolBatteries[tid] ?? 100);
                        return (
                          <div key={tid} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-stone-950 border border-stone-800 text-xs">
                            <span className="text-stone-200 truncate">{TOOLS_CATALOG[tid].name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`font-mono-tech font-bold ${pct > 30 ? 'text-sky-300' : 'text-red-400'}`}>{pct}%</span>
                              <button
                                disabled={pct >= 100}
                                onClick={() => onPowerToolService('charge_one', tid)}
                                className="px-2 py-1 rounded bg-sky-700 hover:bg-sky-600 disabled:opacity-35 text-[11px] font-bold text-white"
                              >
                                Зарядити
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                  <button
                    onClick={() => onPowerToolService('charge_all')}
                    className="w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white"
                  >
                    Зарядити всі АКБ інструментів (100%)
                  </button>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                    <Fuel className="w-4 h-4" /> Суміш бензин+2Т та заправка пил / коси
                  </h4>
                  <div className="text-xs text-stone-300">
                    А-95: <b>{(stats.purePetrolLiters ?? 0).toFixed(1)} л</b> · Масло 2Т: <b>{stats.oil2TLiters.toFixed(1)} л</b> · Суміш 2Т: <b className="text-lime-300">{stats.petrol2TMixLiters.toFixed(1)} л</b>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      disabled={stats.fuelCanisters <= 0}
                      onClick={() => onPowerToolService('pour_petrol_from_canister')}
                      className="py-1.5 px-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-[11px] font-semibold text-stone-200"
                    >
                      +5 л бензину з каністри
                    </button>
                    <button
                      disabled={(stats.purePetrolLiters ?? 0) < 5 || stats.oil2TLiters < 0.2}
                      onClick={() => onPowerToolService('mix_2t')}
                      className="py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[11px] font-bold text-stone-950"
                    >
                      Змішати 5л + 0.2л 2Т
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                    {stats.toolsOwned
                      .filter((tid) => TOOLS_CATALOG[tid]?.powerKind === 'petrol')
                      .map((tid) => {
                        const tankPct = Math.round(stats.toolFuel?.[tid] ?? 0);
                        return (
                          <div key={tid} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-stone-950 border border-stone-800 text-xs">
                            <span className="text-stone-200 truncate">{TOOLS_CATALOG[tid].name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`font-mono-tech font-bold ${tankPct > 25 ? 'text-amber-300' : 'text-red-400'}`}>Бак {tankPct}%</span>
                              <button
                                disabled={stats.petrol2TMixLiters < 0.5 || tankPct >= 99}
                                onClick={() => onPowerToolService('refuel_tool', tid)}
                                className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-35 text-[11px] font-bold text-white"
                              >
                                Залити 2Т
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'stats' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'Пробіг на техніці', value: `${stats.statsCounters.kmDriven.toFixed(1)} км` },
                { label: 'Оброблено полів', value: `${stats.statsCounters.fieldsWorked}` },
                { label: 'Спіймано риби (вудки)', value: `${stats.statsCounters.fishCaught} шт` },
                { label: 'Підводне полювання', value: `${stats.statsCounters.spearCaught} шт` },
                { label: 'Спиляно дерев', value: `${stats.statsCounters.treesCut}` },
                { label: 'Впольовано дичини', value: `${stats.statsCounters.animalsHunted}` },
                { label: 'Приготовлено страв', value: `${stats.statsCounters.dishesCooked}` },
                { label: 'Заїздів на Мототреку', value: `${stats.statsCounters.racesCompleted}` },
                {
                  label: 'Рекорд кола (Мототрек)',
                  value: stats.statsCounters.bestRaceSec ? `${stats.statsCounters.bestRaceSec.toFixed(1)} с` : '—',
                },
                { label: 'Затишок хати', value: `${totalComfort}%` },
                { label: 'Пошито одягу / Ложок', value: `${stats.sewnClothes} / ${stats.carvedSpoons}` },
                { label: 'Репутація в громаді', value: `${stats.reputation}` },
              ].map((s) => (
                <div key={s.label} className="p-3.5 rounded-xl bg-stone-900 border border-stone-800">
                  <div className="text-[11px] text-stone-400">{s.label}</div>
                  <div className="font-mono-tech text-lg font-bold text-amber-300 mt-1">{s.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
