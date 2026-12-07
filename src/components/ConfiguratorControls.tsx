import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Flame, Layers, Lightbulb, Sparkles } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brandConfig';
import {
  ADDON_PRICES,
  CLADDING_ORIENTATIONS,
  FACADE_FINISHES,
  FOUNDATION_OPTIONS,
  ROOF_COLORS,
  STEAM_WOODS,
  STOVE_OPTIONS,
} from '@/config/options';
import { formatByn } from '@/config/pricing';
import { getSaunaModel, SAUNA_MODELS, type SaunaCategory } from '@/config/saunaModels';
import { useConfiguratorStore, type ConfigTab } from '@/store/useConfiguratorStore';
import { withBase } from '@/scene/utils/assets';

const TABS: { id: ConfigTab; label: string }[] = [
  { id: 'project', label: 'Проект' },
  { id: 'finish', label: 'Отделка' },
  { id: 'options', label: 'Опции' },
];

const MODEL_GROUPS: { category: SaunaCategory; title: string }[] = [
  { category: 'single', title: 'Одномодульные' },
  { category: 'double', title: 'Двухмодульные' },
];

export function ConfiguratorControls() {
  const modelId = useConfiguratorStore((s) => s.modelId);
  const facadeFinish = useConfiguratorStore((s) => s.facadeFinish);
  const claddingOrientation = useConfiguratorStore((s) => s.claddingOrientation);
  const roofColor = useConfiguratorStore((s) => s.roofColor);
  const steamWood = useConfiguratorStore((s) => s.steamWood);
  const stoveType = useConfiguratorStore((s) => s.stoveType);
  const foundationType = useConfiguratorStore((s) => s.foundationType);
  const hasPlungeTub = useConfiguratorStore((s) => s.hasPlungeTub);
  const hasArchLighting = useConfiguratorStore((s) => s.hasArchLighting);
  const hasPergola = useConfiguratorStore((s) => s.hasPergola);
  const activeTab = useConfiguratorStore((s) => s.activeTab);

  const selectModel = useConfiguratorStore((s) => s.selectModel);
  const setFacadeFinish = useConfiguratorStore((s) => s.setFacadeFinish);
  const setCladdingOrientation = useConfiguratorStore((s) => s.setCladdingOrientation);
  const setRoofColor = useConfiguratorStore((s) => s.setRoofColor);
  const setSteamWood = useConfiguratorStore((s) => s.setSteamWood);
  const setStoveType = useConfiguratorStore((s) => s.setStoveType);
  const setFoundationType = useConfiguratorStore((s) => s.setFoundationType);
  const togglePlungeTub = useConfiguratorStore((s) => s.togglePlungeTub);
  const toggleArchLighting = useConfiguratorStore((s) => s.toggleArchLighting);
  const togglePergola = useConfiguratorStore((s) => s.togglePergola);
  const setActiveTab = useConfiguratorStore((s) => s.setActiveTab);

  const [specsExpanded, setSpecsExpanded] = useState(false);
  const activeModel = getSaunaModel(modelId);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* 3-Tab Switcher */}
      <div className="border-b border-[#1F3024]/10 bg-white px-4 pt-3 pb-2.5">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F3F0E8] p-1">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#1F3024] text-white shadow-sm'
                    : 'text-[#5C655E] hover:text-[#161B17]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tab Content */}
      <div className="ms-scroll flex-1 space-y-5 overflow-y-auto p-4">
        {activeTab === 'project' && (
          <>
            <div>
              <div className="mb-2.5 flex items-baseline justify-between">
                <h2 className="text-sm font-extrabold text-[#161B17]">
                  Модельный ряд Modul S
                </h2>
                <span className="text-xs font-medium text-[#5C655E]">4 точных проекта</span>
              </div>

              <div className="space-y-4">
                {MODEL_GROUPS.map((grp) => {
                  const groupModels = SAUNA_MODELS.filter((m) => m.category === grp.category);
                  return (
                    <div key={grp.category}>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C655E]">
                          {grp.title}
                        </span>
                        <span className="rounded-md bg-[#F3F0E8] px-1.5 py-0.5 text-[10px] font-bold text-[#1F3024]">
                          {groupModels.length} проекта
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {groupModels.map((m) => {
                          const selected = m.id === modelId;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => selectModel(m.id)}
                              className={`group flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                                selected
                                  ? 'border-[#1F3024] bg-[#1F3024]/[0.04] ring-1 ring-[#1F3024]'
                                  : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                              }`}
                            >
                              <img
                                src={withBase(m.extImage)}
                                alt={m.name}
                                className="h-16 w-20 shrink-0 rounded-xl object-cover"
                                loading="lazy"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[11px] font-bold text-[#5C655E]">
                                    {m.projectNumber}
                                  </span>
                                  <span className="rounded-md bg-[#F3F0E8] px-1.5 py-0.5 text-[10px] font-bold text-[#1F3024]">
                                    {m.roofType === 'gable' ? 'Двускатная' : 'Плоская'}
                                  </span>
                                </div>
                                <div className="mt-0.5 truncate text-sm font-extrabold text-[#161B17]">
                                  {m.name}
                                </div>
                                <div className="mt-1 flex items-center justify-between text-xs">
                                  <span className="font-medium text-[#5C655E]">
                                    {m.widthM} × {m.depthM} м
                                  </span>
                                  <span className="font-extrabold tabular-nums text-[#1F3024]">
                                    {formatByn(m.basePriceByn)}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active model summary */}
            <div className="rounded-2xl border border-[#1F3024]/10 bg-white p-3.5">
              <div className="text-xs font-bold text-[#1F3024]">Планировка и формат</div>
              <p className="mt-1 text-xs leading-relaxed text-[#5C655E]">
                {activeModel.layoutSummary}.
              </p>
              <div className="mt-2.5 inline-flex rounded-lg bg-[#F3F0E8] px-2.5 py-1 text-[11px] font-semibold text-[#161B17]">
                {activeModel.terraceLabel}
              </div>
            </div>
          </>
        )}

        {activeTab === 'finish' && (
          <>
            {/* Facade Finish */}
            <div>
              <h3 className="mb-2.5 text-sm font-extrabold text-[#161B17]">
                Наружная отделка фасада
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {FACADE_FINISHES.map((fin) => {
                  const selected = fin.id === facadeFinish;
                  return (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => setFacadeFinish(fin.id)}
                      className={`flex flex-col rounded-xl border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                          : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <div className="flex items-center gap-1">
                          <span
                            className="h-5 w-5 rounded-full border border-black/15 shadow-inner"
                            style={{ backgroundColor: fin.hex }}
                          />
                          {fin.accentHex && (
                            <span
                              className="-ml-2 h-5 w-5 rounded-full border border-white shadow-inner"
                              style={{ backgroundColor: fin.accentHex }}
                            />
                          )}
                        </div>
                        {selected && <Check className="h-4 w-4 text-[#1F3024]" />}
                      </div>
                      <div className="mt-2 text-xs font-extrabold text-[#161B17]">
                        {fin.name}
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[#5C655E]">
                        {fin.priceByn > 0 ? `+ ${formatByn(fin.priceByn)}` : 'В базе'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cladding Orientation */}
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-[#161B17]">
                Раскладка имитации бруса
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {CLADDING_ORIENTATIONS.map((or) => {
                  const selected = or.id === claddingOrientation;
                  return (
                    <button
                      key={or.id}
                      type="button"
                      onClick={() => setCladdingOrientation(or.id)}
                      style={{
                        backgroundColor: selected ? '#1F3024' : '#FFFFFF',
                        color: selected ? '#FFFFFF' : '#161B17',
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold ${
                        selected ? 'border-[#1F3024]' : 'border-[#1F3024]/20 hover:opacity-90'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>{or.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Roof & Trim RAL */}
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-[#161B17]">
                Кровля, окна и доборы (RAL)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {ROOF_COLORS.map((rc) => {
                  const selected = rc.id === roofColor;
                  return (
                    <button
                      key={rc.id}
                      type="button"
                      onClick={() => setRoofColor(rc.id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                          : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-lg border border-black/15"
                        style={{ backgroundColor: rc.hex }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#161B17]">
                          {rc.name}
                        </div>
                        <div className="text-[10px] font-semibold text-[#5C655E]">{rc.ral}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Steam Room Interior Timber */}
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-[#161B17]">
                Вагонка и полок в парной
              </h3>
              <div className="space-y-2">
                {STEAM_WOODS.map((sw) => {
                  const selected = sw.id === steamWood;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setSteamWood(sw.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                          : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                      }`}
                    >
                      <span
                        className="h-7 w-7 shrink-0 rounded-lg border border-black/15"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#161B17]">{sw.name}</span>
                          <span className="text-xs font-bold tabular-nums text-[#1F3024]">
                            {sw.priceByn > 0 ? `+ ${formatByn(sw.priceByn)}` : 'В базе'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5C655E]">{sw.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'options' && (
          <>
            {/* Stove Selection */}
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-[#161B17]">Печь в парной</h3>
              <div className="space-y-2">
                {STOVE_OPTIONS.map((st) => {
                  const selected = st.id === stoveType;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStoveType(st.id)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                          : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                      }`}
                    >
                      <Flame className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#161B17]">{st.name}</span>
                          <span className="text-xs font-bold tabular-nums text-[#1F3024]">
                            {st.priceByn > 0 ? `+ ${formatByn(st.priceByn)}` : 'В базе'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5C655E]">{st.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Foundation & Skirting */}
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-[#161B17]">
                Основание и оформление цоколя
              </h3>
              <div className="space-y-2">
                {FOUNDATION_OPTIONS.map((fo) => {
                  const selected = fo.id === foundationType;
                  return (
                    <button
                      key={fo.id}
                      type="button"
                      onClick={() => setFoundationType(fo.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                          : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-[#161B17]">{fo.name}</div>
                        <div className="mt-0.5 text-[11px] text-[#5C655E]">{fo.description}</div>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-[#1F3024]">
                        {fo.priceByn > 0 ? `+ ${formatByn(fo.priceByn)}` : 'В базе'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add-ons */}
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-[#161B17]">Дополнительные опции</h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={togglePlungeTub}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    hasPlungeTub
                      ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                      : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#1F3024]" />
                    <div>
                      <div className="text-xs font-extrabold text-[#161B17]">
                        Купель Фурако с подогревом
                      </div>
                      <div className="text-[11px] text-[#5C655E]">
                        {activeModel.includesTubInBase
                          ? 'Включена в базу этого проекта'
                          : `+ ${formatByn(ADDON_PRICES.plungeTub)}`}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      hasPlungeTub ? 'bg-[#1F3024]' : 'bg-[#D6D3CB]'
                    }`}
                  >
                    <div
                      className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        hasPlungeTub ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={toggleArchLighting}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    hasArchLighting
                      ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                      : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                    <div>
                      <div className="text-xs font-extrabold text-[#161B17]">
                        Архитектурная LED-подсветка
                      </div>
                      <div className="text-[11px] text-[#5C655E]">
                        Фасадные бра, софиты и полки · + {formatByn(ADDON_PRICES.archLighting)}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      hasArchLighting ? 'bg-[#1F3024]' : 'bg-[#D6D3CB]'
                    }`}
                  >
                    <div
                      className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        hasArchLighting ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={togglePergola}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    hasPergola
                      ? 'border-[#1F3024] bg-[#1F3024]/[0.05] ring-1 ring-[#1F3024]'
                      : 'border-[#1F3024]/12 bg-white hover:border-[#1F3024]/35'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#1F3024]" />
                    <div>
                      <div className="text-xs font-extrabold text-[#161B17]">
                        Реечная пергола / ширма террасы
                      </div>
                      <div className="text-[11px] text-[#5C655E]">
                        {activeModel.defaultPergola
                          ? 'Включена в базу этого проекта'
                          : `+ ${formatByn(ADDON_PRICES.pergola)}`}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      hasPergola ? 'bg-[#1F3024]' : 'bg-[#D6D3CB]'
                    }`}
                  >
                    <div
                      className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        hasPergola ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>
              </div>
            </div>

            {/* Included Base Spec Accordion */}
            <div className="rounded-2xl border border-[#1F3024]/12 bg-white">
              <button
                type="button"
                onClick={() => setSpecsExpanded((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left text-xs font-extrabold text-[#161B17]"
              >
                <span>Что уже входит в базу «Под ключ»</span>
                {specsExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[#5C655E]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5C655E]" />
                )}
              </button>
              {specsExpanded && (
                <ul className="space-y-1.5 border-t border-[#1F3024]/10 px-3.5 py-3 text-[11px] leading-snug text-[#5C655E]">
                  {BRAND_CONFIG.baseSpecs.map((sp, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#1F3024]" />
                      <span>{sp}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
