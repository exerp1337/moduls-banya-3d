import { create } from 'zustand';
import type { SaunaConfigurationInput } from '@/config/pricing';
import {
  getSaunaModel,
  type CladdingOrientation,
  type FacadeFinishId,
  type FoundationTypeId,
  type RoofColorId,
  type SaunaModelId,
  type SteamWoodId,
  type StoveTypeId,
} from '@/config/saunaModels';

export type LightingMood = 'day' | 'sunset' | 'evening';
export type GraphicsPreset = 'eco' | 'standard' | 'ultra';
export type CameraPreset = 'hero' | 'terrace' | 'cutaway' | 'interior' | 'side';
export type ConfigTab = 'project' | 'finish' | 'options';

export interface ConfiguratorState extends SaunaConfigurationInput {
  lightingMood: LightingMood;
  graphicsPreset: GraphicsPreset;
  roofCutaway: boolean;
  doorsOpen: boolean;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  activeTab: ConfigTab;
  fps: number;
  captureFn: (() => string | null) | null;

  selectModel: (id: SaunaModelId) => void;
  setFacadeFinish: (id: FacadeFinishId) => void;
  setCladdingOrientation: (o: CladdingOrientation) => void;
  setRoofColor: (c: RoofColorId) => void;
  setSteamWood: (w: SteamWoodId) => void;
  setStoveType: (s: StoveTypeId) => void;
  setFoundationType: (f: FoundationTypeId) => void;
  togglePlungeTub: () => void;
  toggleArchLighting: () => void;
  togglePergola: () => void;

  setLightingMood: (m: LightingMood) => void;
  setGraphicsPreset: (g: GraphicsPreset) => void;
  toggleRoofCutaway: () => void;
  toggleDoorsOpen: () => void;
  setCameraPreset: (p: CameraPreset) => void;
  setActiveTab: (t: ConfigTab) => void;
  setFps: (fps: number) => void;
  registerCaptureFn: (fn: (() => string | null) | null) => void;
  captureScreenshot: () => string | null;
}

function detectInitialGraphicsPreset(): GraphicsPreset {
  if (typeof window === 'undefined') return 'standard';
  const isSmallOrTouch = window.innerWidth < 768 || (navigator.maxTouchPoints ?? 0) > 1;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  return isSmallOrTouch || lowCores ? 'eco' : 'standard';
}

const initialModel = getSaunaModel('7724257');

export const useConfiguratorStore = create<ConfiguratorState>((set, get) => ({
  modelId: initialModel.id,
  facadeFinish: initialModel.defaultFinish,
  claddingOrientation: initialModel.defaultOrientation,
  roofColor: initialModel.defaultRoofColor,
  steamWood: 'alder',
  stoveType: 'wood_mesh',
  foundationType: initialModel.defaultFoundation,
  hasPlungeTub: initialModel.defaultPlungeTub,
  hasArchLighting: true,
  hasPergola: initialModel.defaultPergola,

  lightingMood: 'day',
  graphicsPreset: detectInitialGraphicsPreset(),
  roofCutaway: false,
  doorsOpen: false,
  cameraPreset: 'hero',
  cameraTrigger: 0,
  activeTab: 'project',
  fps: 60,
  captureFn: null,

  selectModel: (id) => {
    const model = getSaunaModel(id);
    set((s) => ({
      modelId: model.id,
      facadeFinish: model.defaultFinish,
      claddingOrientation: model.defaultOrientation,
      roofColor: model.defaultRoofColor,
      foundationType: model.defaultFoundation,
      hasPlungeTub: model.defaultPlungeTub,
      hasPergola: model.defaultPergola,
      cameraPreset: s.roofCutaway ? 'cutaway' : 'hero',
      cameraTrigger: s.cameraTrigger + 1,
    }));
  },

  setFacadeFinish: (facadeFinish) => set({ facadeFinish }),
  setCladdingOrientation: (claddingOrientation) => set({ claddingOrientation }),
  setRoofColor: (roofColor) => set({ roofColor }),
  setSteamWood: (steamWood) => set({ steamWood }),
  setStoveType: (stoveType) => set({ stoveType }),
  setFoundationType: (foundationType) => set({ foundationType }),
  togglePlungeTub: () => set((s) => ({ hasPlungeTub: !s.hasPlungeTub })),
  toggleArchLighting: () => set((s) => ({ hasArchLighting: !s.hasArchLighting })),
  togglePergola: () => set((s) => ({ hasPergola: !s.hasPergola })),

  setLightingMood: (lightingMood) => set({ lightingMood }),
  setGraphicsPreset: (graphicsPreset) => set({ graphicsPreset }),
  toggleRoofCutaway: () =>
    set((s) => {
      const next = !s.roofCutaway;
      return {
        roofCutaway: next,
        cameraPreset: next ? 'cutaway' : 'hero',
        cameraTrigger: s.cameraTrigger + 1,
      };
    }),
  toggleDoorsOpen: () => set((s) => ({ doorsOpen: !s.doorsOpen })),
  setCameraPreset: (cameraPreset) =>
    set((s) => ({ cameraPreset, cameraTrigger: s.cameraTrigger + 1 })),
  setActiveTab: (activeTab) => set({ activeTab }),
  setFps: (fps) => set({ fps }),
  registerCaptureFn: (captureFn) => set({ captureFn }),
  captureScreenshot: () => {
    const fn = get().captureFn;
    return fn ? fn() : null;
  },
}));
