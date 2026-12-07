import { useState } from 'react';
import { Check, Copy, Download, Send, X } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brandConfig';
import { formatByn, type EstimateSummary } from '@/config/pricing';

export function TelegramEstimateModal({
  open,
  onClose,
  estimate,
  previewDataUrl,
}: {
  open: boolean;
  onClose: () => void;
  estimate: EstimateSummary;
  previewDataUrl: string | null;
}) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(estimate.telegramText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadPng = () => {
    if (!previewDataUrl) return;
    const a = document.createElement('a');
    a.href = previewDataUrl;
    a.download = `moduls-banya-3d.png`;
    a.click();
  };

  const tgShareUrl = `${BRAND_CONFIG.telegramUrl}?text=${encodeURIComponent(estimate.telegramText)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101A14]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="ms-scroll max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#1F3024]/10 pb-3.5">
          <div>
            <div className="text-xs font-semibold text-[#5C655E]">
              {BRAND_CONFIG.name} · {BRAND_CONFIG.address}
            </div>
            <h2 className="mt-0.5 text-lg font-extrabold text-[#161B17]">
              Готовая спецификация и расчёт в BYN
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#1F3024]/15 p-2 text-[#161B17] hover:bg-[#F3F0E8]"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {previewDataUrl && (
          <div className="mb-4 overflow-hidden rounded-xl border border-[#1F3024]/10 bg-[#101A14]">
            <img
              src={previewDataUrl}
              alt="3D-визуализация выбранной бани"
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        )}

        <div className="space-y-2 rounded-xl bg-[#F3F0E8] p-3.5">
          {estimate.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-3 border-b border-[#1F3024]/8 pb-2 text-xs last:border-b-0 last:pb-0"
            >
              <div>
                <div className="font-bold text-[#161B17]">{item.label}</div>
                <div className="text-[#5C655E]">{item.detail}</div>
              </div>
              <div className="shrink-0 font-extrabold tabular-nums text-[#161B17]">
                {item.amountByn === 0 ? 'В базе' : `+ ${formatByn(item.amountByn)}`}
              </div>
            </div>
          ))}

          <div className="mt-2 flex items-center justify-between border-t border-[#1F3024]/15 pt-2.5">
            <span className="text-sm font-bold text-[#161B17]">Итого ориентир «Под ключ»</span>
            <span className="text-lg font-extrabold tabular-nums text-[#1F3024]">
              {formatByn(estimate.totalByn)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <a
            href={tgShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1F3024] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2A4131]"
          >
            <Send className="h-4 w-4" />
            <span>Отправить смету в Telegram</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#1F3024]/20 bg-white px-4 py-3 text-xs font-bold text-[#161B17] transition-colors hover:bg-[#F3F0E8]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Скопировано' : 'Копировать текст'}</span>
          </button>

          {previewDataUrl && (
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#1F3024]/20 bg-white px-3.5 py-3 text-xs font-bold text-[#161B17] transition-colors hover:bg-[#F3F0E8]"
              title="Скачать картинку 3D-сцены"
            >
              <Download className="h-4 w-4" />
              <span>PNG</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
