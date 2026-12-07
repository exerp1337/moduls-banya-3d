import {
  ADDON_PRICES,
  FACADE_FINISHES,
  FOUNDATION_OPTIONS,
  ROOF_COLORS,
  STEAM_WOODS,
  STOVE_OPTIONS,
} from './options';
import {
  getSaunaModel,
  type CladdingOrientation,
  type FacadeFinishId,
  type FoundationTypeId,
  type RoofColorId,
  type SaunaModelId,
  type SteamWoodId,
  type StoveTypeId,
} from './saunaModels';

export interface SaunaConfigurationInput {
  modelId: SaunaModelId;
  facadeFinish: FacadeFinishId;
  claddingOrientation: CladdingOrientation;
  roofColor: RoofColorId;
  steamWood: SteamWoodId;
  stoveType: StoveTypeId;
  foundationType: FoundationTypeId;
  hasPlungeTub: boolean;
  hasArchLighting: boolean;
  hasPergola: boolean;
}

export interface EstimateLineItem {
  label: string;
  detail: string;
  amountByn: number;
}

export interface EstimateSummary {
  baseByn: number;
  optionsByn: number;
  totalByn: number;
  items: EstimateLineItem[];
  telegramText: string;
}

export function formatByn(value: number): string {
  return `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} BYN`;
}

export function calculateEstimate(cfg: SaunaConfigurationInput): EstimateSummary {
  const model = getSaunaModel(cfg.modelId);
  const finish = FACADE_FINISHES.find((f) => f.id === cfg.facadeFinish) ?? FACADE_FINISHES[0];
  const roof = ROOF_COLORS.find((r) => r.id === cfg.roofColor) ?? ROOF_COLORS[0];
  const steam = STEAM_WOODS.find((w) => w.id === cfg.steamWood) ?? STEAM_WOODS[0];
  const stove = STOVE_OPTIONS.find((s) => s.id === cfg.stoveType) ?? STOVE_OPTIONS[0];
  const foundation = FOUNDATION_OPTIONS.find((f) => f.id === cfg.foundationType) ?? FOUNDATION_OPTIONS[0];

  const items: EstimateLineItem[] = [
    {
      label: `База «Под ключ» (${model.projectNumber})`,
      detail: `${model.name}, ${model.widthM}×${model.depthM} м`,
      amountByn: model.basePriceByn,
    },
  ];

  if (finish.priceByn > 0) {
    items.push({
      label: 'Отделка фасада',
      detail: finish.name,
      amountByn: finish.priceByn,
    });
  }

  if (steam.priceByn > 0) {
    items.push({
      label: 'Отделка парной',
      detail: steam.name,
      amountByn: steam.priceByn,
    });
  }

  if (stove.priceByn > 0) {
    items.push({
      label: 'Печное оборудование',
      detail: stove.name,
      amountByn: stove.priceByn,
    });
  }

  if (foundation.priceByn > 0) {
    items.push({
      label: 'Основание и цоколь',
      detail: foundation.name,
      amountByn: foundation.priceByn,
    });
  }

  if (cfg.hasPlungeTub && !model.includesTubInBase) {
    items.push({
      label: 'Купель Фурако с подогревом',
      detail: 'Кедр + внешняя печь из нержавейки',
      amountByn: ADDON_PRICES.plungeTub,
    });
  } else if (cfg.hasPlungeTub && model.includesTubInBase) {
    items.push({
      label: 'Купель Фурако с подогревом',
      detail: 'Включена в базу проекта',
      amountByn: 0,
    });
  }

  if (cfg.hasArchLighting) {
    items.push({
      label: 'Архитектурная LED-подсветка',
      detail: 'Фасадные бра, софиты и полки парной',
      amountByn: ADDON_PRICES.archLighting,
    });
  }

  if (cfg.hasPergola && !model.defaultPergola) {
    items.push({
      label: 'Реечная пергола / ширма',
      detail: 'Декоративная приватная решётка террасы',
      amountByn: ADDON_PRICES.pergola,
    });
  }

  const totalByn = items.reduce((acc, item) => acc + item.amountByn, 0);
  const optionsByn = totalByn - model.basePriceByn;

  const orientLabel = cfg.claddingOrientation === 'vertical' ? 'вертикальная' : 'горизонтальная';
  const telegramLines = [
    `Здравствуйте! Собрал в 3D-конфигураторе Modul S комплектацию бани:`,
    `• Проект: ${model.projectNumber} — ${model.name} (${model.widthM}×${model.depthM} м)`,
    `• Фасад: ${finish.name} (${orientLabel} раскладка)`,
    `• Кровля и доборы: ${roof.name} (${roof.ral})`,
    `• Парная: ${steam.name}`,
    `• Печь: ${stove.name}`,
    `• Основание: ${foundation.name}`,
    `• Допы: ${
      [
        cfg.hasPlungeTub ? 'Купель Фурако' : null,
        cfg.hasArchLighting ? 'LED-подсветка' : null,
        cfg.hasPergola ? 'Реечная пергола' : null,
      ]
        .filter(Boolean)
        .join(', ') || 'без допов'
    }`,
    `• Ориентир итого: ${formatByn(totalByn)}`,
  ];

  return {
    baseByn: model.basePriceByn,
    optionsByn,
    totalByn,
    items,
    telegramText: telegramLines.join('\n'),
  };
}
