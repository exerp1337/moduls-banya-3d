import {
  Camera,
  DoorOpen,
  Image as ImageIcon,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
} from 'lucide-react';
import {
  useConfiguratorStore,
  type CameraPreset,
  type GraphicsPreset,
  type LightingMood,
} from '@/store/useConfiguratorStore';
import { getSaunaModel } from '@/config/saunaModels';

const MOODS: { id: LightingMood; label: string; icon: typeof Sun }[] = [
  { id: 'day', label: 'День', icon: Sun },
  { id: 'sunset', label: 'Закат', icon: Sunrise },
  { id: 'evening', label: 'Вечер', icon: Moon },
];

const GRAPHICS: { id: GraphicsPreset; label: string }[] = [
  { id: 'eco', label: 'Эко' },
  { id: 'standard', label: 'Стандарт' },
  { id: 'ultra', label: 'Ультра' },
];

const CAMERAS: { id: CameraPreset; label: string; shortLabel: string }[] = [
  { id: 'hero', label: '3/4 Фасад', shortLabel: '3/4' },
  { id: 'terrace', label: 'Терраса', shortLabel: 'Терраса' },
  { id: 'cutaway', label: 'Сверху', shortLabel: 'Сверху' },
  { id: 'interior', label: 'Внутри', shortLabel: 'Внутри' },
  { id: 'side', label: 'Сбоку', shortLabel: 'Сбоку' },
];

export function ViewportControls({
  onOpenReference,
}: {
  onOpenReference: () => void;
}) {
  const modelId = useConfiguratorStore((s) => s.modelId);
  const lightingMood = useConfiguratorStore((s) => s.lightingMood);
  const graphicsPreset = useConfiguratorStore((s) => s.graphicsPreset);
  const roofCutaway = useConfiguratorStore((s) => s.roofCutaway);
  const doorsOpen = useConfiguratorStore((s) => s.doorsOpen);
  const cameraPreset = useConfiguratorStore((s) => s.cameraPreset);
  const fps = useConfiguratorStore((s) => s.fps);

  const setLightingMood = useConfiguratorStore((s) => s.setLightingMood);
  const setGraphicsPreset = useConfiguratorStore((s) => s.setGraphicsPreset);
  const toggleRoofCutaway = useConfiguratorStore((s) => s.toggleRoofCutaway);
  const toggleDoorsOpen = useConfiguratorStore((s) => s.toggleDoorsOpen);
  const setCameraPreset = useConfiguratorStore((s) => s.setCameraPreset);

  const model = getSaunaModel(modelId);

  return (
    <>
      {/* Top Bar over 3D Stage — single slim row on mobile so 3D stays unobstructed */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-1.5 p-2 sm:flex-wrap sm:items-start sm:gap-2 sm:p-4">
        {/* Brand Identity Pill */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-[#101A14]/72 px-2 py-1 text-white shadow-md backdrop-blur-md sm:gap-2.5 sm:rounded-2xl sm:bg-[#101A14]/88 sm:px-3.5 sm:py-2 sm:shadow-lg">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-[#DFD5C2] text-[9px] font-extrabold tracking-tight text-[#101A14] sm:h-8 sm:w-8 sm:rounded-xl sm:text-xs">
            MS
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="hidden text-sm font-bold tracking-tight sm:inline">Modul S</span>
              <span className="text-[11px] font-bold text-[#DFD5C2] sm:rounded-md sm:bg-white/12 sm:px-1.5 sm:py-0.5 sm:font-semibold">
                {model.projectNumber}
              </span>
            </div>
            <div className="hidden text-[11px] text-white/75 sm:block">
              Брест · {model.areaLabel} ({model.widthM}×{model.depthM} м)
            </div>
          </div>
        </div>

        {/* Right Controls: compact unified bar on mobile, expanded pills on desktop */}
        <div className="pointer-events-auto flex items-center justify-end gap-1 sm:flex-wrap sm:gap-2">
          {/* Day / Sunset / Evening */}
          <div className="flex items-center rounded-xl border border-white/15 bg-[#101A14]/72 p-0.5 text-white shadow-md backdrop-blur-md sm:bg-[#101A14]/86 sm:p-1 sm:shadow-lg">
            {MOODS.map((m) => {
              const Icon = m.icon;
              const active = lightingMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLightingMood(m.id)}
                  aria-label={m.label}
                  title={m.label}
                  className={`flex items-center gap-1 rounded-lg p-1.5 text-xs font-semibold sm:px-2.5 sm:py-1.5 ${
                    active
                      ? 'bg-[#DFD5C2] text-[#101A14]'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Roof Cutaway & Doors Open */}
          <button
            type="button"
            onClick={toggleRoofCutaway}
            aria-label="Разрез"
            className={`flex items-center gap-1.5 rounded-xl border p-1.5 text-xs font-semibold shadow-md backdrop-blur-md sm:px-2.5 sm:py-2 sm:shadow-lg ${
              roofCutaway
                ? 'border-[#DFD5C2] bg-[#DFD5C2] text-[#101A14]'
                : 'border-white/15 bg-[#101A14]/72 text-white/90 hover:bg-[#1F3024] sm:bg-[#101A14]/86'
            }`}
            title="Поднять крышу и заглянуть внутрь"
          >
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Разрез</span>
          </button>

          <button
            type="button"
            onClick={toggleDoorsOpen}
            aria-label="Двери"
            className={`flex items-center gap-1.5 rounded-xl border p-1.5 text-xs font-semibold shadow-md backdrop-blur-md sm:px-2.5 sm:py-2 sm:shadow-lg ${
              doorsOpen
                ? 'border-[#DFD5C2] bg-[#DFD5C2] text-[#101A14]'
                : 'border-white/15 bg-[#101A14]/72 text-white/90 hover:bg-[#1F3024] sm:bg-[#101A14]/86'
            }`}
            title="Открыть входную и банную двери"
          >
            <DoorOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Двери</span>
          </button>

          {/* Mobile compact graphics toggle */}
          <button
            type="button"
            onClick={() => {
              const order: GraphicsPreset[] = ['eco', 'standard', 'ultra'];
              const next = order[(order.indexOf(graphicsPreset) + 1) % order.length];
              setGraphicsPreset(next);
            }}
            className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#101A14]/72 px-2 py-1.5 text-[10px] font-bold text-[#DFD5C2] shadow-md backdrop-blur-md md:hidden"
            title="Переключить качество графики"
          >
            <Sparkles className="h-3 w-3" />
            <span>
              {graphicsPreset === 'eco' ? 'Эко' : graphicsPreset === 'standard' ? 'Стд' : 'Улт'}
            </span>
          </button>

          {/* Desktop Graphics Preset + FPS */}
          <div className="hidden items-center gap-1 rounded-xl border border-white/15 bg-[#101A14]/86 p-1 text-white shadow-lg backdrop-blur-md md:flex">
            <Sparkles className="ml-1.5 h-3.5 w-3.5 text-[#DFD5C2]" />
            {GRAPHICS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGraphicsPreset(g.id)}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                  graphicsPreset === g.id
                    ? 'bg-white text-[#101A14]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {g.label}
              </button>
            ))}
            <span className="px-1.5 text-[11px] font-semibold tabular-nums text-[#DFD5C2]">
              {fps} fps
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Camera Angles + Reference Photo Modal Trigger — single slim row on mobile */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-1.5 p-2 sm:flex-wrap sm:items-end sm:gap-2 sm:p-4">
        <div className="pointer-events-auto flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-xl border border-white/15 bg-[#101A14]/70 p-0.5 shadow-md backdrop-blur-md [scrollbar-width:none] sm:gap-1 sm:bg-[#101A14]/86 sm:p-1 sm:shadow-lg [&::-webkit-scrollbar]:hidden">
          <Camera className="mx-1 hidden h-3.5 w-3.5 shrink-0 text-[#DFD5C2] sm:block" />
          {CAMERAS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCameraPreset(c.id)}
              aria-label={c.label}
              className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-semibold sm:px-2.5 sm:py-1.5 sm:text-xs ${
                cameraPreset === c.id
                  ? 'bg-[#DFD5C2] text-[#101A14]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="sm:hidden">{c.shortLabel}</span>
              <span className="hidden sm:inline">{c.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenReference}
          aria-label="Оригинал и планировка"
          className="pointer-events-auto flex shrink-0 items-center gap-1 rounded-xl border border-white/20 bg-white/92 px-2 py-1 text-[10px] font-bold text-[#101A14] shadow-md backdrop-blur-md hover:bg-[#DFD5C2] sm:gap-1.5 sm:bg-white/95 sm:px-3 sm:py-2 sm:text-xs sm:shadow-lg"
        >
          <ImageIcon className="h-3 w-3 text-[#1F3024] sm:h-3.5 sm:w-3.5" />
          <span className="sm:hidden">План</span>
          <span className="hidden sm:inline">Оригинал и планировка</span>
        </button>
      </div>
    </>
  );
}
