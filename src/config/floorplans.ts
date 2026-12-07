import type { SaunaModelId } from './saunaModels';

export type WallSide = 'front' | 'rear' | 'left' | 'right';

export interface ExteriorOpeningSpec {
  id: string;
  side: WallSide;
  /** Center position along world X (for front/rear) or world Z (for left/right) */
  pos: number;
  width: number;
  vBottom: number;
  vTop: number;
  kind: 'mainDoor' | 'auxDoor' | 'window' | 'openBay';
}

export interface PartitionSpec {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  thickness: number;
  door?: {
    offsetFromStart: number;
    width: number;
    height: number;
    kind: 'glass' | 'wood';
    swingSide?: 1 | -1;
  };
}

export interface FloorZoneSpec {
  id: string;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  material: 'tile' | 'vinyl' | 'deck';
}

export type BenchPattern = 'L-left-front' | 'L-left-rear' | 'L-right-rear' | 'straight-right';

export interface SteamRoomSpec {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  benchPattern: BenchPattern;
  stovePos: [number, number];
  stoveRotY: number;
  bucketPos: [number, number];
  /** Optional window cut on +X right wall so alder lining stays below sill */
  rightWindowSill?: number;
}

export type FixtureSpec =
  | {
      id: string;
      kind: 'shower';
      pos: [number, number];
      width: number;
      depth: number;
      rotY?: number;
      cornerRounded?: boolean;
    }
  | {
      id: string;
      kind: 'toilet';
      pos: [number, number];
      rotY: number;
    }
  | {
      id: string;
      kind: 'vanity';
      pos: [number, number];
      width?: number;
      rotY: number;
    }
  | {
      id: string;
      kind: 'tableAndBenches';
      tablePos: [number, number];
      tableSize: [number, number];
      benches: { pos: [number, number]; size: [number, number] }[];
    }
  | {
      id: string;
      kind: 'sofaSet';
      sofaPos: [number, number];
      sofaRotY: number;
      sofaWidth?: number;
      tablePos?: [number, number];
      tvPos?: [number, number];
      tvRotY?: number;
    }
  | {
      id: string;
      kind: 'kitchenette';
      pos: [number, number];
      length: number;
      rotY: number;
      hasFridge?: boolean;
      fridgeEnd?: 'start' | 'end';
    }
  | {
      id: string;
      kind: 'roundDining';
      pos: [number, number];
    }
  | {
      id: string;
      kind: 'doubleBed';
      pos: [number, number];
      rotY: number;
    }
  | {
      id: string;
      kind: 'wardrobe';
      pos: [number, number];
      width: number;
      rotY: number;
    }
  | {
      id: string;
      kind: 'utilityRack';
      pos: [number, number];
      rotY: number;
    };

export interface RoomLabelSpec {
  id: string;
  name: string;
  areaText: string;
  pos: [number, number];
}

export interface AttachedTerraceSpec {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  hasRoofCanopy: boolean;
  slattedLeftWall?: boolean;
  frontPosts?: number[];
  deckChairs?: { pos: [number, number]; rotY: number }[];
}

export interface BlueprintSpec {
  modelId: SaunaModelId;
  wallThickness: number;
  /** X bounds of the enclosed thermal shell */
  shellXMin: number;
  shellXMax: number;
  shellZMin: number;
  shellZMax: number;
  /** Front attached terrace (outside shellZMax) if any */
  attachedTerrace?: AttachedTerraceSpec;
  /** Steps position along X and front Z edge */
  steps: { x: number; zStart: number; width: number; hasRailings?: boolean };
  /** Combo metal facade bay on front wall */
  comboFrontSpan?: [number, number];
  /** Sconce wall placements */
  sconces: { pos: [number, number, number]; rotY: number }[];
  exteriorOpenings: ExteriorOpeningSpec[];
  partitions: PartitionSpec[];
  floorZones: FloorZoneSpec[];
  steamRoom: SteamRoomSpec;
  fixtures: FixtureSpec[];
  roomLabels: RoomLabelSpec[];
  roomLights: [number, number][];
  tubDefaultPos: [number, number, number];
}

export const BLUEPRINTS: Record<SaunaModelId, BlueprintSpec> = {
  // 1. Project 7724257: 8.0 x 3.0 m (24 m2) with integrated pergola + Furako tub zone on left
  '7724257': {
    modelId: '7724257',
    wallThickness: 0.25,
    shellXMin: -0.25,
    shellXMax: 4.0,
    shellZMin: -1.5,
    shellZMax: 1.5,
    steps: { x: 0.71, zStart: 1.5, width: 1.55 },
    sconces: [
      { pos: [0.05, 2.15, 1.56], rotY: 0 },
      { pos: [1.45, 2.15, 1.56], rotY: 0 },
      { pos: [2.85, 2.15, 1.56], rotY: 0 },
    ],
    exteriorOpenings: [
      { id: 'f-door', side: 'front', pos: 0.71, width: 0.9, vBottom: 0.02, vTop: 2.12, kind: 'mainDoor' },
    ],
    partitions: [
      {
        id: 'tub-door-wall',
        x1: -0.25,
        z1: -1.25,
        x2: -0.25,
        z2: 1.25,
        thickness: 0.16,
        door: { offsetFromStart: 1.7, width: 0.7, height: 2.1, kind: 'glass', swingSide: -1 },
      },
      {
        id: 'steam-div',
        x1: 1.92,
        z1: -1.25,
        x2: 1.92,
        z2: 1.25,
        thickness: 0.12,
        door: { offsetFromStart: 1.7, width: 0.7, height: 2.1, kind: 'glass', swingSide: 1 },
      },
    ],
    floorZones: [
      { id: 'f-tub-deck', xMin: -3.95, xMax: -0.32, zMin: -1.45, zMax: 1.45, material: 'deck' },
      { id: 'f-lounge', xMin: -0.17, xMax: 1.86, zMin: -1.25, zMax: 1.25, material: 'vinyl' },
      { id: 'f-steam', xMin: 1.98, xMax: 3.75, zMin: -1.25, zMax: 1.25, material: 'tile' },
    ],
    steamRoom: {
      xMin: 1.98,
      xMax: 3.75,
      zMin: -1.25,
      zMax: 1.25,
      benchPattern: 'straight-right',
      stovePos: [2.36, -0.82],
      stoveRotY: 0,
      bucketPos: [3.15, 0.35],
    },
    fixtures: [
      {
        id: 'tb-1',
        kind: 'tableAndBenches',
        tablePos: [1.05, 0.08],
        tableSize: [0.85, 1.25],
        benches: [
          { pos: [0.08, -0.05], size: [0.44, 1.65] },
          { pos: [1.15, -0.98], size: [1.15, 0.44] },
        ],
      },
    ],
    roomLabels: [
      { id: 'lbl-tub', name: 'Пергола с купелью', areaText: '8,63 м²', pos: [-2.15, 0.0] },
      { id: 'lbl-rest', name: 'Комната отдыха', areaText: '5,00 м²', pos: [0.88, 0.0] },
      { id: 'lbl-steam', name: 'Парная', areaText: '4,74 м²', pos: [2.86, 0.0] },
    ],
    roomLights: [
      [0.88, 0.0],
      [2.86, 0.0],
    ],
    tubDefaultPos: [-2.22, 0.5, -0.05],
  },

  // 4. Project 7541392: 8.0 x 3.0 m (24 m2) Combo Cedar + RAL 7024 Metal
  '7541392': {
    modelId: '7541392',
    wallThickness: 0.25,
    shellXMin: -4.0,
    shellXMax: 4.0,
    shellZMin: -1.5,
    shellZMax: 1.5,
    steps: { x: -0.98, zStart: 1.5, width: 2.55 },
    comboFrontSpan: [0.35, 1.75],
    sconces: [
      { pos: [-3.15, 2.15, 1.56], rotY: 0 },
      { pos: [2.55, 2.15, 1.56], rotY: 0 },
    ],
    exteriorOpenings: [
      { id: 'f-win', side: 'front', pos: -1.55, width: 1.4, vBottom: 0.1, vTop: 2.2, kind: 'window' },
      { id: 'f-door', side: 'front', pos: -0.4, width: 0.9, vBottom: 0.02, vTop: 2.12, kind: 'mainDoor' },
      { id: 'l-win', side: 'left', pos: 0.0, width: 1.6, vBottom: 0.9, vTop: 1.8, kind: 'window' },
      { id: 'b-win', side: 'rear', pos: 0.62, width: 0.6, vBottom: 1.3, vTop: 1.9, kind: 'window' },
    ],
    partitions: [
      {
        id: 'bath-left',
        x1: 0.1,
        z1: -1.25,
        x2: 0.1,
        z2: 0.3,
        thickness: 0.1,
      },
      {
        id: 'bath-front',
        x1: 0.05,
        z1: 0.3,
        x2: 1.8,
        z2: 0.3,
        thickness: 0.1,
        door: { offsetFromStart: 0.28, width: 0.7, height: 2.1, kind: 'wood', swingSide: -1 },
      },
      {
        id: 'steam-div',
        x1: 1.8,
        z1: -1.25,
        x2: 1.8,
        z2: 1.25,
        thickness: 0.1,
        door: { offsetFromStart: 1.71, width: 0.7, height: 2.1, kind: 'glass', swingSide: 1 },
      },
    ],
    floorZones: [
      { id: 'f-lounge', xMin: -3.75, xMax: 0.05, zMin: -1.25, zMax: 1.25, material: 'vinyl' },
      { id: 'f-corr', xMin: 0.05, xMax: 1.75, zMin: 0.35, zMax: 1.25, material: 'vinyl' },
      { id: 'f-bath', xMin: 0.15, xMax: 1.75, zMin: -1.25, zMax: 0.25, material: 'tile' },
      { id: 'f-steam', xMin: 1.85, xMax: 3.75, zMin: -1.25, zMax: 1.25, material: 'tile' },
    ],
    steamRoom: {
      xMin: 1.85,
      xMax: 3.75,
      zMin: -1.25,
      zMax: 1.25,
      benchPattern: 'L-right-rear',
      stovePos: [2.2, 0.02],
      stoveRotY: 0,
      bucketPos: [3.2, 0.6],
    },
    fixtures: [
      {
        id: 'sf-1',
        kind: 'sofaSet',
        sofaPos: [-3.25, 0.0],
        sofaRotY: Math.PI / 2,
        sofaWidth: 1.85,
        tablePos: [-1.85, 0.0],
      },
      { id: 'kt-1', kind: 'kitchenette', pos: [-0.25, -0.45], length: 1.45, rotY: -Math.PI / 2, hasFridge: true },
      { id: 'tl-1', kind: 'toilet', pos: [0.46, -0.92], rotY: 0 },
      { id: 'sh-1', kind: 'shower', pos: [1.3, -0.82], width: 0.83, depth: 0.83, rotY: 0, cornerRounded: true },
      { id: 'vn-1', kind: 'vanity', pos: [1.46, 0.0], width: 0.5, rotY: -Math.PI / 2 },
    ],
    roomLabels: [
      { id: 'lbl-rest', name: 'Комната отдыха', areaText: '11,04 м²', pos: [-1.85, 0.0] },
      { id: 'lbl-bath', name: 'Санузел', areaText: '2,39 м²', pos: [0.95, -0.45] },
      { id: 'lbl-steam', name: 'Парная', areaText: '4,75 м²', pos: [2.8, 0.0] },
    ],
    roomLights: [
      [-1.85, 0.0],
      [0.95, -0.4],
      [2.8, 0.0],
    ],
    tubDefaultPos: [-5.35, 0.04, 0.25],
  },

  // 5. Project 7353288: 6.0 x 5.2 m (31.2 m2) Two-module gable
  '7353288': {
    modelId: '7353288',
    wallThickness: 0.25,
    shellXMin: -3.0,
    shellXMax: 3.0,
    shellZMin: -2.6,
    shellZMax: 2.6,
    steps: { x: -1.25, zStart: 2.6, width: 2.65 },
    sconces: [
      { pos: [-2.68, 2.05, 2.66], rotY: 0 },
      { pos: [-1.3, 2.05, 2.66], rotY: 0 },
      { pos: [0.05, 2.05, 2.66], rotY: 0 },
      { pos: [3.06, 2.05, 1.2], rotY: Math.PI / 2 },
    ],
    exteriorOpenings: [
      { id: 'f-util-door', side: 'front', pos: -2.0, width: 0.8, vBottom: 0.02, vTop: 2.12, kind: 'auxDoor' },
      { id: 'f-main-door', side: 'front', pos: -0.5, width: 0.8, vBottom: 0.02, vTop: 2.12, kind: 'mainDoor' },
      { id: 'f-pano', side: 'front', pos: 0.82, width: 1.8, vBottom: 0.15, vTop: 2.15, kind: 'window' },
      { id: 'r-tall1', side: 'right', pos: 0.72, width: 0.65, vBottom: 0.25, vTop: 2.1, kind: 'window' },
      { id: 'r-tall2', side: 'right', pos: 1.65, width: 0.65, vBottom: 0.25, vTop: 2.1, kind: 'window' },
    ],
    partitions: [
      {
        id: 'center-module-wall',
        x1: -2.75,
        z1: 0.0,
        x2: 2.75,
        z2: 0.0,
        thickness: 0.25,
        door: { offsetFromStart: 1.8, width: 0.8, height: 2.1, kind: 'wood', swingSide: -1 },
      },
      {
        id: 'util-div',
        x1: -1.1,
        z1: 0.125,
        x2: -1.1,
        z2: 2.35,
        thickness: 0.1,
      },
      {
        id: 'steam-div',
        x1: 0.01,
        z1: -2.35,
        x2: 0.01,
        z2: -0.125,
        thickness: 0.1,
        door: { offsetFromStart: 0.7, width: 0.7, height: 2.1, kind: 'glass', swingSide: 1 },
      },
      {
        id: 'wc-rear',
        x1: -2.75,
        z1: -1.2,
        x2: -1.55,
        z2: -1.2,
        thickness: 0.1,
      },
      {
        id: 'wc-right',
        x1: -1.6,
        z1: -1.2,
        x2: -1.6,
        z2: -0.125,
        thickness: 0.1,
        door: { offsetFromStart: 0.15, width: 0.8, height: 2.1, kind: 'wood', swingSide: 1 },
      },
    ],
    floorZones: [
      { id: 'f-steam', xMin: 0.06, xMax: 2.75, zMin: -2.35, zMax: -0.125, material: 'tile' },
      { id: 'f-shower', xMin: -2.75, xMax: -0.04, zMin: -2.35, zMax: -0.125, material: 'tile' },
      { id: 'f-util', xMin: -2.75, xMax: -1.15, zMin: 0.125, zMax: 2.35, material: 'tile' },
      { id: 'f-lounge', xMin: -1.05, xMax: 2.75, zMin: 0.125, zMax: 2.35, material: 'vinyl' },
    ],
    steamRoom: {
      xMin: 0.06,
      xMax: 2.75,
      zMin: -2.35,
      zMax: -0.125,
      benchPattern: 'L-right-rear',
      stovePos: [0.42, -0.52],
      stoveRotY: 0,
      bucketPos: [2.15, -0.55],
    },
    fixtures: [
      { id: 'sh-1', kind: 'shower', pos: [-2.15, -1.78], width: 1.2, depth: 1.11, rotY: 0 },
      { id: 'vn-1', kind: 'vanity', pos: [-0.6, -2.08], width: 0.72, rotY: 0 },
      { id: 'tl-1', kind: 'toilet', pos: [-2.35, -0.65], rotY: Math.PI / 2 },
      { id: 'ut-1', kind: 'utilityRack', pos: [-1.95, 0.48], rotY: 0 },
      {
        id: 'sf-1',
        kind: 'sofaSet',
        sofaPos: [1.35, 0.58],
        sofaRotY: 0,
        sofaWidth: 1.95,
        tablePos: [1.35, 1.42],
      },
    ],
    roomLabels: [
      { id: 'lbl-shower', name: 'Душевая', areaText: '4,66 м²', pos: [-1.1, -1.78] },
      { id: 'lbl-wc', name: 'С/У', areaText: '1,09 м²', pos: [-2.2, -0.65] },
      { id: 'lbl-steam', name: 'Парная', areaText: '5,92 м²', pos: [1.45, -1.25] },
      { id: 'lbl-util', name: 'Хозблок', areaText: '3,52 м²', pos: [-1.95, 1.25] },
      { id: 'lbl-lounge', name: 'Гостиная', areaText: '8,33 м²', pos: [0.85, 1.25] },
    ],
    roomLights: [
      [1.45, -1.25],
      [-1.1, -1.4],
      [0.85, 1.25],
      [-1.95, 1.25],
    ],
    tubDefaultPos: [-4.45, 0.04, 0.2],
  },

  // 6. Project 7291485: 8.0 x 6.0 m (48 m2) Flagship Two-Module House-Sauna
  '7291485': {
    modelId: '7291485',
    wallThickness: 0.25,
    shellXMin: -4.0,
    shellXMax: 4.0,
    shellZMin: -3.0,
    shellZMax: 3.0,
    steps: { x: -2.25, zStart: 3.0, width: 1.85, hasRailings: true },
    sconces: [
      { pos: [-3.15, 2.2, 3.06], rotY: 0 },
      { pos: [4.06, 2.2, 2.68], rotY: Math.PI / 2 },
      { pos: [4.06, 2.2, -2.68], rotY: Math.PI / 2 },
    ],
    exteriorOpenings: [
      { id: 'f-door', side: 'front', pos: -2.25, width: 0.8, vBottom: 0.02, vTop: 2.25, kind: 'mainDoor' },
      { id: 'f-win-din', side: 'front', pos: -1.35, width: 1.0, vBottom: 0.85, vTop: 2.35, kind: 'window' },
      { id: 'f-win-bath', side: 'front', pos: 0.25, width: 0.6, vBottom: 1.0, vTop: 2.0, kind: 'window' },
      { id: 'l-win-kit', side: 'left', pos: 1.46, width: 1.2, vBottom: 1.0, vTop: 2.0, kind: 'window' },
      { id: 'b-pano-liv', side: 'rear', pos: -1.7, width: 2.0, vBottom: 0.2, vTop: 2.2, kind: 'window' },
      { id: 'r-pano-bed', side: 'right', pos: -1.48, width: 2.0, vBottom: 0.2, vTop: 2.2, kind: 'window' },
      { id: 'r-pano-steam', side: 'right', pos: 1.38, width: 2.0, vBottom: 0.95, vTop: 2.55, kind: 'window' },
    ],
    partitions: [
      {
        id: 'center-seam',
        x1: -0.15,
        z1: 0.0,
        x2: 3.75,
        z2: 0.0,
        thickness: 0.25,
      },
      {
        id: 'kitchen-stub',
        x1: -3.75,
        z1: 0.0,
        x2: -3.15,
        z2: 0.0,
        thickness: 0.25,
      },
      {
        id: 'bedroom-left',
        x1: 0.5,
        z1: -2.75,
        x2: 0.5,
        z2: -0.125,
        thickness: 0.1,
        door: { offsetFromStart: 1.73, width: 0.8, height: 2.1, kind: 'wood', swingSide: 1 },
      },
      {
        id: 'bath-left',
        x1: -0.2,
        z1: 0.125,
        x2: -0.2,
        z2: 2.75,
        thickness: 0.1,
        door: { offsetFromStart: 0.25, width: 0.8, height: 2.1, kind: 'wood', swingSide: 1 },
      },
      {
        id: 'steam-left',
        x1: 1.9,
        z1: 0.125,
        x2: 1.9,
        z2: 2.75,
        thickness: 0.1,
        door: { offsetFromStart: 0.25, width: 0.7, height: 2.1, kind: 'glass', swingSide: -1 },
      },
    ],
    floorZones: [
      { id: 'f-liv', xMin: -3.75, xMax: 0.45, zMin: -2.75, zMax: 0.0, material: 'vinyl' },
      { id: 'f-kit', xMin: -3.75, xMax: -0.25, zMin: 0.0, zMax: 2.75, material: 'vinyl' },
      { id: 'f-bed', xMin: 0.55, xMax: 3.75, zMin: -2.75, zMax: -0.125, material: 'vinyl' },
      { id: 'f-bath', xMin: -0.15, xMax: 1.85, zMin: 0.125, zMax: 2.75, material: 'tile' },
      { id: 'f-steam', xMin: 1.95, xMax: 3.75, zMin: 0.125, zMax: 2.75, material: 'tile' },
    ],
    steamRoom: {
      xMin: 1.95,
      xMax: 3.75,
      zMin: 0.125,
      zMax: 2.75,
      benchPattern: 'straight-right',
      stovePos: [2.32, 2.32],
      stoveRotY: Math.PI,
      bucketPos: [3.2, 1.45],
      rightWindowSill: 0.95,
    },
    fixtures: [
      {
        id: 'sf-1',
        kind: 'sofaSet',
        sofaPos: [-3.22, -1.45],
        sofaRotY: Math.PI / 2,
        sofaWidth: 2.35,
        tablePos: [-1.85, -1.45],
        tvPos: [0.42, -1.65],
        tvRotY: -Math.PI / 2,
      },
      { id: 'kt-1', kind: 'kitchenette', pos: [-3.42, 1.42], length: 2.55, rotY: Math.PI / 2, hasFridge: true, fridgeEnd: 'end' },
      { id: 'dn-1', kind: 'roundDining', pos: [-1.25, 1.7] },
      { id: 'bd-1', kind: 'doubleBed', pos: [2.52, -1.65], rotY: -Math.PI / 2 },
      { id: 'wd-1', kind: 'wardrobe', pos: [0.88, -1.85], width: 1.55, rotY: Math.PI / 2 },
      { id: 'tl-1', kind: 'toilet', pos: [0.18, 1.38], rotY: Math.PI / 2 },
      { id: 'sh-1', kind: 'shower', pos: [0.35, 2.22], width: 1.0, depth: 1.0, rotY: Math.PI },
      { id: 'vn-1', kind: 'vanity', pos: [1.35, 2.46], width: 0.85, rotY: Math.PI },
    ],
    roomLabels: [
      { id: 'lbl-liv', name: 'Кухня-гостиная', areaText: '20,93 м²', pos: [-1.75, 0.1] },
      { id: 'lbl-bed', name: 'Спальня', areaText: '8,40 м²', pos: [2.15, -1.45] },
      { id: 'lbl-bath', name: 'Санузел', areaText: '5,24 м²', pos: [0.85, 1.45] },
      { id: 'lbl-steam', name: 'Парная', areaText: '4,71 м²', pos: [2.85, 1.45] },
    ],
    roomLights: [
      [-1.75, -1.35],
      [-1.75, 1.45],
      [2.15, -1.45],
      [0.85, 1.45],
      [2.85, 1.45],
    ],
    tubDefaultPos: [-5.4, 0.04, 0.3],
  },
};

export function getBlueprint(id: SaunaModelId): BlueprintSpec {
  return BLUEPRINTS[id] ?? BLUEPRINTS['7724257'];
}
