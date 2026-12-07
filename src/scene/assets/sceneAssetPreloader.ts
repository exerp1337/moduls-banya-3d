import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { useGLTF } from '@react-three/drei';
import { SAUNA_MODELS } from '@/config/saunaModels';
import { MODEL_PATHS, withBase } from '@/scene/utils/assets';
import type { LightingMood } from '@/store/useConfiguratorStore';
import type { PbrTextureSet, SceneTextures } from '@/scene/materials/materialFactory';

export interface PreloadedSceneAssets {
  loaded: boolean;
  textures: SceneTextures;
  skyPanos: Record<LightingMood, THREE.Texture | null>;
  hdris: Record<LightingMood, THREE.DataTexture | null>;
}

const EMPTY_PRELOAD: PreloadedSceneAssets = {
  loaded: false,
  textures: {
    ready: false,
    claddingNeutral: {},
    interiorWoodNeutral: {},
    deckWood: {},
    metalRoofNeutral: {},
    gravel: {},
    pavers: {},
    lawn: {},
    tile: {},
    rock: {},
  },
  skyPanos: { day: null, sunset: null, evening: null },
  hdris: { day: null, sunset: null, evening: null },
};

let preloadedCache: PreloadedSceneAssets = EMPTY_PRELOAD;
let preloadPromise: Promise<PreloadedSceneAssets> | null = null;

export function getPreloadedAssets(): PreloadedSceneAssets {
  return preloadedCache;
}

interface BitmapTexOptions {
  colorSpace: THREE.ColorSpace;
  repeatX?: number;
  repeatY?: number;
  linearNoMip?: boolean;
}

async function fetchBitmapTexture(
  path: string,
  { colorSpace, repeatX = 1, repeatY = 1, linearNoMip = false }: BitmapTexOptions,
): Promise<THREE.Texture | undefined> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(withBase(path), { signal: ctrl.signal });
    if (!res.ok) return undefined;
    const blob = await res.blob();
    const bitmap = await createImageBitmap(blob, {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    });
    const tex = new THREE.Texture(bitmap);
    tex.flipY = false;
    tex.colorSpace = colorSpace;
    if (linearNoMip) {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
    } else {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = 8;
    }
    tex.needsUpdate = true;
    return tex;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchHdri(path: string): Promise<THREE.DataTexture | null> {
  const loader = new RGBELoader().setDataType(THREE.HalfFloatType);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const tex = await Promise.race([
      loader.loadAsync(withBase(path)),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 20_000);
      }),
    ]);
    return tex ?? null;
  } catch {
    return null;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function preloadGlb(path: string): Promise<void> {
  const url = withBase(path);
  useGLTF.preload(url);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (res.ok) {
      await res.arrayBuffer();
    }
  } catch {
    // Ignore failure; individual <Suspense> wrappers handle runtime fallbacks
  } finally {
    clearTimeout(timer);
  }
}

async function preloadImage(path: string): Promise<void> {
  if (typeof window === 'undefined') return;
  await new Promise<void>((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(), 10_000);
    const finish = () => {
      clearTimeout(timer);
      resolve();
    };
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = withBase(path);
  });
}

function getStageLabel(pct: number): string {
  if (pct < 45) return 'Загружаем PBR-текстуры дерева и металла...';
  if (pct < 75) return 'Загружаем 3D-модели и элементы участка...';
  if (pct < 95) return 'Подготавливаем свет: День, Закат и Вечер...';
  return 'Запускаем 3D-сцену Modul S...';
}

export function preloadAllSceneAssets(
  onProgress?: (pct: number, stage: string) => void,
): Promise<PreloadedSceneAssets> {
  if (preloadedCache.loaded) {
    onProgress?.(100, 'Запускаем 3D-сцену Modul S...');
    return Promise.resolve(preloadedCache);
  }
  if (preloadPromise) return preloadPromise;

  const pbrDefs: {
    key: keyof Omit<SceneTextures, 'ready'>;
    folder: string;
    useNeutral: boolean;
    rx: number;
    ry: number;
  }[] = [
    { key: 'claddingNeutral', folder: 'wood_cladding', useNeutral: true, rx: 1, ry: 1 },
    { key: 'interiorWoodNeutral', folder: 'wood_interior', useNeutral: true, rx: 1, ry: 1 },
    { key: 'deckWood', folder: 'wood_deck', useNeutral: false, rx: 1, ry: 1 },
    { key: 'metalRoofNeutral', folder: 'metal_roof', useNeutral: true, rx: 1, ry: 1 },
    { key: 'tile', folder: 'tile', useNeutral: false, rx: 1, ry: 1 },
    { key: 'gravel', folder: 'gravel', useNeutral: false, rx: 1, ry: 1 },
    { key: 'pavers', folder: 'pavers', useNeutral: false, rx: 1, ry: 1 },
    { key: 'lawn', folder: 'lawn', useNeutral: false, rx: 28, ry: 28 },
    { key: 'rock', folder: 'rock', useNeutral: false, rx: 1, ry: 1 },
  ];

  const moods: LightingMood[] = ['day', 'sunset', 'evening'];
  const skyPaths: Record<LightingMood, string> = {
    day: '/textures/backdrop/day_sky_pano.webp',
    sunset: '/textures/backdrop/sunset_sky_pano.webp',
    evening: '/textures/backdrop/evening_sky_pano.webp',
  };
  const hdriPaths: Record<LightingMood, string> = {
    day: '/hdri/day.hdr',
    sunset: '/hdri/sunset.hdr',
    evening: '/hdri/evening.hdr',
  };
  const glbPaths = (Object.entries(MODEL_PATHS) as [keyof typeof MODEL_PATHS, string][])
    .filter(([k]) => k !== 'deckChair')
    .map(([, p]) => p);
  const refImages = SAUNA_MODELS.flatMap((m) => [m.extImage, m.planImage]);

  const totalItems =
    pbrDefs.length * 3 + moods.length + moods.length + glbPaths.length + refImages.length;
  let completed = 0;

  const track = <T>(p: Promise<T>): Promise<T> =>
    p.finally(() => {
      completed += 1;
      const pct = Math.min(100, Math.round((completed / totalItems) * 100));
      onProgress?.(pct, getStageLabel(pct));
    });

  onProgress?.(0, getStageLabel(0));

  const nextTextures: SceneTextures = {
    ready: true,
    claddingNeutral: {},
    interiorWoodNeutral: {},
    deckWood: {},
    metalRoofNeutral: {},
    gravel: {},
    pavers: {},
    lawn: {},
    tile: {},
    rock: {},
  };
  const nextPanos: Record<LightingMood, THREE.Texture | null> = {
    day: null,
    sunset: null,
    evening: null,
  };
  const nextHdris: Record<LightingMood, THREE.DataTexture | null> = {
    day: null,
    sunset: null,
    evening: null,
  };

  const pbrTasks = pbrDefs.map(async (d) => {
    const base = `/textures/${d.folder}`;
    const [albedo, normal, roughness] = await Promise.all([
      track(
        fetchBitmapTexture(`${base}/${d.useNeutral ? 'albedo_neutral.webp' : 'albedo.webp'}`, {
          colorSpace: THREE.SRGBColorSpace,
          repeatX: d.rx,
          repeatY: d.ry,
        }),
      ),
      track(
        fetchBitmapTexture(`${base}/normal.webp`, {
          colorSpace: THREE.NoColorSpace,
          repeatX: d.rx,
          repeatY: d.ry,
        }),
      ),
      track(
        fetchBitmapTexture(`${base}/roughness.webp`, {
          colorSpace: THREE.NoColorSpace,
          repeatX: d.rx,
          repeatY: d.ry,
        }),
      ),
    ]);
    const set: PbrTextureSet = { albedo, normal, roughness };
    nextTextures[d.key] = set;
  });

  const panoTasks = moods.map(async (m) => {
    const tex = await track(
      fetchBitmapTexture(skyPaths[m], {
        colorSpace: THREE.NoColorSpace,
        linearNoMip: true,
      }),
    );
    nextPanos[m] = tex ?? null;
  });

  const hdriTasks = moods.map(async (m) => {
    const hdr = await track(fetchHdri(hdriPaths[m]));
    nextHdris[m] = hdr;
  });

  const glbTasks = glbPaths.map((p) => track(preloadGlb(p)));
  const imgTasks = refImages.map((p) => track(preloadImage(p)));

  preloadPromise = Promise.allSettled([
    ...pbrTasks,
    ...panoTasks,
    ...hdriTasks,
    ...glbTasks,
    ...imgTasks,
  ]).then(() => {
    preloadedCache = {
      loaded: true,
      textures: nextTextures,
      skyPanos: nextPanos,
      hdris: nextHdris,
    };
    onProgress?.(100, getStageLabel(100));
    return preloadedCache;
  });

  return preloadPromise;
}
