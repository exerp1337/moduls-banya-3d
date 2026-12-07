import { useEffect, useState } from 'react';

export function PreloaderOverlay({
  visible,
  progress,
  stage,
}: {
  visible: boolean;
  progress: number;
  stage: string;
}) {
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    if (!visible) {
      const t = setTimeout(() => setUnmounted(true), 520);
      return () => clearTimeout(t);
    }
    setUnmounted(false);
    return undefined;
  }, [visible]);

  if (unmounted) return null;

  return (
    <div
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#101A14] px-6 text-white transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DFD5C2]/30 bg-[#1F3024] text-xl font-extrabold tracking-tight text-[#DFD5C2] shadow-lg">
        MS
      </div>

      <h1 className="mt-4 text-lg font-extrabold tracking-tight text-white">
        Modul S · 3D-конфигуратор
      </h1>
      <p className="mt-1 text-xs font-medium text-white/65">
        4 точные модели модульных бань · Брест
      </p>

      <div className="mt-6 w-full max-w-xs">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
          <div
            className="h-full rounded-full bg-[#DFD5C2] transition-[width] duration-200 ease-out"
            style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <span className="truncate text-xs font-medium text-white/70">{stage}</span>
          <span className="shrink-0 text-xs font-extrabold tabular-nums text-[#DFD5C2]">
            {progress}%
          </span>
        </div>
      </div>

      <p className="mt-6 max-w-xs text-center text-[11px] leading-relaxed text-white/45">
        Подгружаем все материалы и режимы День / Закат / Вечер заранее, чтобы переключение было
        мгновенным
      </p>
    </div>
  );
}
