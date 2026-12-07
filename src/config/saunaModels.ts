export type FacadeFinishId =
  | 'honey_pine'
  | 'espresso'
  | 'chestnut'
  | 'graphite'
  | 'linen'
  | 'combo_cedar_metal';

export type CladdingOrientation = 'vertical' | 'horizontal';
export type RoofColorId = 'ral7024' | 'ral9005' | 'ral8017' | 'ral6005';
export type SteamWoodId = 'alder' | 'thermo_alder' | 'cedar';
export type StoveTypeId = 'wood_mesh' | 'wood_panoramic' | 'electric';
export type FoundationTypeId = 'screw_piles' | 'concrete_piles' | 'firewood_skirt';

export type SaunaCategory = 'single' | 'double';

export type SaunaModelId = '7724257' | '7541392' | '7353288' | '7291485';

export interface SaunaModelSpec {
  id: SaunaModelId;
  category: SaunaCategory;
  projectNumber: string;
  name: string;
  shortLabel: string;
  areaLabel: string;
  areaM2: number;
  widthM: number;
  depthM: number;
  wallHeightM: number;
  roofType: 'flat' | 'gable';
  gablePitchM: number;
  basePriceByn: number;
  layoutSummary: string;
  terraceLabel: string;
  defaultFinish: FacadeFinishId;
  defaultOrientation: CladdingOrientation;
  defaultRoofColor: RoofColorId;
  defaultFoundation: FoundationTypeId;
  defaultPlungeTub: boolean;
  includesTubInBase: boolean;
  defaultPergola: boolean;
  extImage: string;
  planImage: string;
  projectUrl: string;
}

export const SAUNA_MODELS: SaunaModelSpec[] = [
  {
    id: '7724257',
    category: 'single',
    projectNumber: '№ 7724257',
    name: 'Модульная баня 24 м² с купелью',
    shortLabel: '24 м² · 8×3 м',
    areaLabel: '24 м²',
    areaM2: 24,
    widthM: 8.0,
    depthM: 3.0,
    wallHeightM: 2.65,
    roofType: 'flat',
    gablePitchM: 0,
    basePriceByn: 38500,
    layoutSummary: 'Пергола с купелью Фурако 8,63 м², комната отдыха 5,00 м² и парная 4,74 м²',
    terraceLabel: 'Терраса-пергола с зоной купели',
    defaultFinish: 'graphite',
    defaultOrientation: 'horizontal',
    defaultRoofColor: 'ral9005',
    defaultFoundation: 'concrete_piles',
    defaultPlungeTub: true,
    includesTubInBase: true,
    defaultPergola: true,
    extImage: '/references/7724257-ext.webp',
    planImage: '/references/7724257-plan.webp',
    projectUrl: 'https://modulsdom-brest.by/projects/7724257',
  },
  {
    id: '7541392',
    category: 'single',
    projectNumber: '№ 7541392',
    name: 'Модульная баня 24 м² Комби',
    shortLabel: '24 м² · 8×3 м Комби',
    areaLabel: '24 м²',
    areaM2: 24,
    widthM: 8.0,
    depthM: 3.0,
    wallHeightM: 2.65,
    roofType: 'flat',
    gablePitchM: 0,
    basePriceByn: 48000,
    layoutSummary: 'Комната отдыха 11,04 м² с диваном и кухней, санузел 2,39 м² и парная 4,75 м² (комби кедр + RAL 7024)',
    terraceLabel: 'Входной подиум из террасной доски',
    defaultFinish: 'combo_cedar_metal',
    defaultOrientation: 'vertical',
    defaultRoofColor: 'ral7024',
    defaultFoundation: 'concrete_piles',
    defaultPlungeTub: false,
    includesTubInBase: false,
    defaultPergola: false,
    extImage: '/references/7541392-ext.webp',
    planImage: '/references/7541392-plan.webp',
    projectUrl: 'https://modulsdom-brest.by/projects/7541392',
  },
  {
    id: '7353288',
    category: 'double',
    projectNumber: '№ 7353288',
    name: 'Баня 31,2 м² Двускатная',
    shortLabel: '31,2 м² · 5,2×6 м',
    areaLabel: '31,2 м²',
    areaM2: 31.2,
    widthM: 6.0,
    depthM: 5.2,
    wallHeightM: 2.45,
    roofType: 'gable',
    gablePitchM: 0.72,
    basePriceByn: 58600,
    layoutSummary: 'Двухмодульная: парная 5,9 м², душевая, отдельный с/у, хозблок и гостиная с витринным окном',
    terraceLabel: 'Крыльцо под двускатным свесом',
    defaultFinish: 'chestnut',
    defaultOrientation: 'vertical',
    defaultRoofColor: 'ral7024',
    defaultFoundation: 'concrete_piles',
    defaultPlungeTub: false,
    includesTubInBase: false,
    defaultPergola: false,
    extImage: '/references/7353288-ext.webp',
    planImage: '/references/7353288-plan.webp',
    projectUrl: 'https://modulsdom-brest.by/projects/7353288',
  },
  {
    id: '7291485',
    category: 'double',
    projectNumber: '№ 7291485',
    name: 'Баня-дом 48 м² Флагман',
    shortLabel: '48 м² · 6×8 м',
    areaLabel: '48 м²',
    areaM2: 48,
    widthM: 8.0,
    depthM: 6.0,
    wallHeightM: 2.65,
    roofType: 'gable',
    gablePitchM: 0.85,
    basePriceByn: 88000,
    layoutSummary: 'Кухня-гостиная 20,93 м², спальня 8,40 м², санузел 5,24 м², парная 4,71 м² и панорамный торец',
    terraceLabel: 'Боковое крыльцо с перилами + дровница',
    defaultFinish: 'honey_pine',
    defaultOrientation: 'vertical',
    defaultRoofColor: 'ral7024',
    defaultFoundation: 'firewood_skirt',
    defaultPlungeTub: false,
    includesTubInBase: false,
    defaultPergola: false,
    extImage: '/references/7291485-ext.webp',
    planImage: '/references/7291485-plan.webp',
    projectUrl: 'https://modulsdom-brest.by/projects/7291485',
  },
];

export function getSaunaModel(id: SaunaModelId): SaunaModelSpec {
  return SAUNA_MODELS.find((m) => m.id === id) ?? SAUNA_MODELS[0];
}
