import { ExternalLink, X } from 'lucide-react';
import { getSaunaModel } from '@/config/saunaModels';
import { formatByn } from '@/config/pricing';
import { withBase } from '@/scene/utils/assets';

export function ReferenceModal({
  modelId,
  open,
  onClose,
}: {
  modelId: Parameters<typeof getSaunaModel>[0];
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  const model = getSaunaModel(modelId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101A14]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="ms-scroll max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#1F3024]/10 pb-4">
          <div>
            <div className="text-xs font-semibold text-[#5C655E]">
              Каталог Modul S · {model.projectNumber}
            </div>
            <h2 className="mt-0.5 text-xl font-extrabold text-[#161B17]">
              {model.name} ({model.widthM} × {model.depthM} м)
            </h2>
            <p className="mt-1 text-sm text-[#5C655E]">{model.layoutSummary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#1F3024]/15 p-2 text-[#161B17] transition-colors hover:bg-[#F3F0E8]"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-[#1F3024]/10 bg-[#F3F0E8]">
            <div className="px-3 py-2 text-xs font-bold text-[#1F3024]">
              Фото / рендер готовой бани с сайта Modul S
            </div>
            <img
              src={withBase(model.extImage)}
              alt={`${model.name} — внешний вид`}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-[#1F3024]/10 bg-[#F3F0E8]">
            <div className="px-3 py-2 text-xs font-bold text-[#1F3024]">
              Чертёж планировки ({model.areaLabel})
            </div>
            <img
              src={withBase(model.planImage)}
              alt={`${model.name} — планировка`}
              className="aspect-[4/3] w-full bg-white object-contain p-2"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F3F0E8] px-4 py-3">
          <div className="text-sm font-semibold text-[#161B17]">
            Базовая стоимость «Под ключ»: <span className="font-extrabold">{formatByn(model.basePriceByn)}</span>
          </div>
          <a
            href={model.projectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3024] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#2A4131]"
          >
            <span>Открыть карточку на modulsdom-brest.by</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
