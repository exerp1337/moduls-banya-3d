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

export type SaunaModelId =
  | '7068511'
  | '6909223'
  | '7724257'
  | '7541392'
  | '7353288'
  | '7291485';

export interface SaunaModelSpec {
  id: SaunaModelId;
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
    id: '7068511',
    projectNumber: '№ 7068511',
    name: 'Модульная баня 15,6 м²',
    shortLabel: '15,6 м² · 6×2,6 м',
    areaLabel: '15,6 м²',
    areaM2: 15.6,
    widthM: 6.0,
    depthM: 2.6,
    wallHeightM: 2.55,
    roofType: 'flat',
    gablePitchM: 0,
    basePriceByn: 31200,
    layoutSummary: 'Парная 3,8 м², душевая зона, комната отдыха 7,5 м² и крытая терраса с реечной ширмой',
    terraceLabel: 'Крытая терраса под общей кровлей',
    defaultFinish: 'espresso',
    defaultOrientation: 'vertical',
    defaultRoofColor: 'ral9005',
    defaultFoundation: 'screw_piles',
    defaultPlungeTub: false,
    includesTubInBase: false,
    defaultPergola: true,
    extImage: '/references/7068511-ext.webp',
    planImage: '/references/7068511-plan.webp',
    projectUrl: 'https://modulsdom-brest.by/projects/7068511',
  },
  {
    id: '6909223',
    projectNumber: '№ 6909223',
    name: 'Модульная баня 21 м²',
    shortLabel: '21 м² · 7×3 м',
    areaLabel: '21 м²',
    areaM2: 21,
    widthM: 7.0,
    depthM: 3.0,
    wallHeightM: 2.6,
    roofType: 'flat',
    gablePitchM: 0,
    basePriceByn: 42000,
    layoutSummary: 'Парная, душевая, комната отдыха и сквозная фасадная веранда с двумя шезлонгами',
    terraceLabel: 'Фасадная терраса с навесом',
    defaultFinish: 'honey_pine',
    defaultOrientation: 'horizontal',
    defaultRoofColor: 'ral9005',
    defaultFoundation: 'screw_piles',
    defaultPlungeTub: false,
    includesTubInBase: false,
    defaultPergola: false,
    extImage: '/references/6909223-ext.webp',
    planImage: '/references/6909223-plan.webp',
    projectUrl: 'https://modulsdom-brest.by/projects/6909223',
  },
  {
    id: '7724257',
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
    layoutSummary: 'Открытая пергола под купель Фурако, панорамный двойной вход, парная, душевая и комната отдыха',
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
    layoutSummary: 'Комбинированный фасад (кедр + профлист RAL 7024), панорамный портал, парная и просторная КО',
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
    projectNumber: '№ 7291485',
    name: 'Баня-дом 48 м² Флагман',
    shortLabel: '48 м² · 6×8 м',
    areaLabel: '48 м²',
    areaM2: 48,
    widthM: 8.0,
    depthM: 6.0,
    wallHeightM: 2.55,
    roofType: 'gable',
    gablePitchM: 0.85,
    basePriceByn: 88000,
    layoutSummary: 'Флагман для жизни и отдыха: кухня-гостиная 20,9 м², спальня, санузел, парная и трапециевидные окна',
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
