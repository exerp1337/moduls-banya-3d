import { Camera, Send } from 'lucide-react';
import { formatByn, type EstimateSummary } from '@/config/pricing';

export function PriceSummaryBar({
  estimate,
  onOpenTelegram,
  onDownloadPng,
}: {
  estimate: EstimateSummary;
  onOpenTelegram: () => void;
  onDownloadPng: () => void;
}) {
  return (
    <div className="border-t border-[#1F3024]/12 bg-white px-3 py-2.5 shadow-[0_-6px_24px_rgba(16,26,20,0.06)] sm:px-4 sm:py-3.5">
      <div className="mb-2 flex items-baseline justify-between gap-2 sm:mb-2.5">
        <div>
          <div className="text-[10px] font-semibold text-[#5C655E] sm:text-[11px]">
            Ориентир комплектации «Под ключ»
          </div>
          <div className="text-xl font-extrabold tracking-tight tabular-nums text-[#161B17] sm:text-2xl">
            {formatByn(estimate.totalByn)}
          </div>
        </div>
        {estimate.optionsByn > 0 && (
          <div className="rounded-lg bg-[#F3F0E8] px-2 py-1 text-[11px] font-bold tabular-nums text-[#1F3024]">
            опции +{formatByn(estimate.optionsByn)}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDownloadPng}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#1F3024]/20 bg-[#F3F0E8] px-3 py-2.5 text-xs font-bold text-[#161B17] transition-colors hover:bg-[#DFD5C2] sm:py-3"
          title="Сохранить снимок 3D-сцены в PNG"
        >
          <Camera className="h-4 w-4 text-[#1F3024]" />
          <span>Фото</span>
        </button>

        <button
          type="button"
          onClick={onOpenTelegram}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1F3024] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#2A4131] sm:py-3"
        >
          <Send className="h-4 w-4" />
          <span>Смета в Telegram</span>
        </button>
      </div>
    </div>
  );
}
