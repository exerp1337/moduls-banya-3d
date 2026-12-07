import type {
  CladdingOrientation,
  FacadeFinishId,
  FoundationTypeId,
  RoofColorId,
  SteamWoodId,
  StoveTypeId,
} from './saunaModels';

export interface FacadeFinishOption {
  id: FacadeFinishId;
  name: string;
  subtitle: string;
  hex: string;
  accentHex?: string;
  roughness: number;
  priceByn: number;
  isComboMetal?: boolean;
}

export const FACADE_FINISHES: FacadeFinishOption[] = [
  {
    id: 'honey_pine',
    name: 'Медовая сосна',
    subtitle: 'Тёплая лессирующая пропитка',
    hex: '#C48342',
    roughness: 0.64,
    priceByn: 0,
  },
  {
    id: 'espresso',
    name: 'Тёмный орех',
    subtitle: 'Глубокий оттенок эспрессо',
    hex: '#4A3426',
    roughness: 0.68,
    priceByn: 0,
  },
  {
    id: 'chestnut',
    name: 'Тёплый каштан',
    subtitle: 'Насыщенный древесный тон',
    hex: '#7A5337',
    roughness: 0.65,
    priceByn: 0,
  },
  {
    id: 'graphite',
    name: 'Сканди-графит',
    subtitle: 'Укрывная краска RAL 7024',
    hex: '#31363B',
    roughness: 0.72,
    priceByn: 0,
  },
  {
    id: 'linen',
    name: 'Светлый лён',
    subtitle: 'Светлый скандинавский фасад',
    hex: '#CFC1A8',
    roughness: 0.66,
    priceByn: 0,
  },
  {
    id: 'combo_cedar_metal',
    name: 'Комби: Кедр + Металл',
    subtitle: 'Имитация бруса и RAL 7024',
    hex: '#C07C3E',
    accentHex: '#2A2E33',
    roughness: 0.62,
    priceByn: 1900,
    isComboMetal: true,
  },
];

export const CLADDING_ORIENTATIONS: { id: CladdingOrientation; name: string }[] = [
  { id: 'vertical', name: 'Вертикальная' },
  { id: 'horizontal', name: 'Горизонтальная' },
];

export interface RoofColorOption {
  id: RoofColorId;
  name: string;
  ral: string;
  hex: string;
}

export const ROOF_COLORS: RoofColorOption[] = [
  { id: 'ral7024', name: 'Антрацит', ral: 'RAL 7024', hex: '#2E3338' },
  { id: 'ral9005', name: 'Чёрный графит', ral: 'RAL 9005', hex: '#181A1D' },
  { id: 'ral8017', name: 'Шоколад', ral: 'RAL 8017', hex: '#3E2921' },
  { id: 'ral6005', name: 'Хвойный зелёный', ral: 'RAL 6005', hex: '#1E3828' },
];

export interface SteamWoodOption {
  id: SteamWoodId;
  name: string;
  description: string;
  hex: string;
  priceByn: number;
}

export const STEAM_WOODS: SteamWoodOption[] = [
  {
    id: 'alder',
    name: 'Ольха сорт АВ',
    description: 'Включена в базу, мягкий аромат и ровная фактура',
    hex: '#D49E6A',
    priceByn: 0,
  },
  {
    id: 'thermo_alder',
    name: 'Термоольха премиум',
    description: 'Глубокий карамельный оттенок и стойкость к влаге',
    hex: '#8C5832',
    priceByn: 2400,
  },
  {
    id: 'cedar',
    name: 'Канадский кедр',
    description: 'Контрастные оттенки и эфирный банный аромат',
    hex: '#B36E3D',
    priceByn: 4800,
  },
];

export interface StoveOption {
  id: StoveTypeId;
  name: string;
  description: string;
  priceByn: number;
  hasChimney: boolean;
}

export const STOVE_OPTIONS: StoveOption[] = [
  {
    id: 'wood_mesh',
    name: 'Дровяная печь-сетка',
    description: 'С камнями габбро-диабаз и сэндвич-дымоходом',
    priceByn: 0,
    hasChimney: true,
  },
  {
    id: 'wood_panoramic',
    name: 'С панорамной топкой в КО',
    description: 'Каминный портал со стеклом в комнату отдыха',
    priceByn: 1850,
    hasChimney: true,
  },
  {
    id: 'electric',
    name: 'Электрокаменка Harvia',
    description: 'Управление с пульта, без вывода трубы на крышу',
    priceByn: 1400,
    hasChimney: false,
  },
];

export interface FoundationOption {
  id: FoundationTypeId;
  name: string;
  description: string;
  priceByn: number;
}

export const FOUNDATION_OPTIONS: FoundationOption[] = [
  {
    id: 'screw_piles',
    name: 'Свайно-винтовой',
    description: 'Быстрый монтаж без мокрых работ за 1 день',
    priceByn: 0,
  },
  {
    id: 'concrete_piles',
    name: 'ЖБ сваи с обвязкой',
    description: 'Забивные сваи с усиленным брусовым ростверком',
    priceByn: 2600,
  },
  {
    id: 'firewood_skirt',
    name: 'Цоколь-дровница',
    description: 'Вентилируемый периметр с уложенными поленьями',
    priceByn: 1100,
  },
];

export const ADDON_PRICES = {
  plungeTub: 6900,
  archLighting: 1450,
  pergola: 1200,
} as const;
