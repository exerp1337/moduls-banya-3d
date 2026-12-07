import { useMemo, useState } from 'react';
import { calculateEstimate } from '@/config/pricing';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';
import { SaunaScene } from '@/scene/SaunaScene';
import { ViewportControls } from './ViewportControls';
import { ConfiguratorControls } from './ConfiguratorControls';
import { PriceSummaryBar } from './PriceSummaryBar';
import { ReferenceModal } from './ReferenceModal';
import { TelegramEstimateModal } from './TelegramEstimateModal';

export function ConfiguratorApp() {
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
  const captureScreenshot = useConfiguratorStore((s) => s.captureScreenshot);

  const [refModalOpen, setRefModalOpen] = useState(false);
  const [tgModalOpen, setTgModalOpen] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  const estimate = useMemo(
    () =>
      calculateEstimate({
        modelId,
        facadeFinish,
        claddingOrientation,
        roofColor,
        steamWood,
        stoveType,
        foundationType,
        hasPlungeTub,
        hasArchLighting,
        hasPergola,
      }),
    [
      modelId,
      facadeFinish,
      claddingOrientation,
      roofColor,
      steamWood,
      stoveType,
      foundationType,
      hasPlungeTub,
      hasArchLighting,
      hasPergola,
    ],
  );

  const handleOpenTelegram = () => {
    const snap = captureScreenshot();
    setPreviewDataUrl(snap);
    setTgModalOpen(true);
  };

  const handleDownloadPng = () => {
    const snap = captureScreenshot();
    if (!snap) return;
    const a = document.createElement('a');
    a.href = snap;
    a.download = `moduls-${modelId}-3d.png`;
    a.click();
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F3F0E8] lg:grid lg:grid-cols-[1fr_400px]">
      {/* 3D Viewport */}
      <div className="relative h-[46dvh] w-full shrink-0 lg:h-full">
        <SaunaScene />
        <ViewportControls onOpenReference={() => setRefModalOpen(true)} />
      </div>

      {/* Right / Bottom Configurator Panel */}
      <aside className="flex min-h-0 flex-1 flex-col border-t border-[#1F3024]/12 bg-[#F3F0E8] lg:border-t-0 lg:border-l">
        <ConfiguratorControls />
        <PriceSummaryBar
          estimate={estimate}
          onOpenTelegram={handleOpenTelegram}
          onDownloadPng={handleDownloadPng}
        />
      </aside>

      <ReferenceModal
        modelId={modelId}
        open={refModalOpen}
        onClose={() => setRefModalOpen(false)}
      />

      <TelegramEstimateModal
        open={tgModalOpen}
        onClose={() => setTgModalOpen(false)}
        estimate={estimate}
        previewDataUrl={previewDataUrl}
      />
    </div>
  );
}
