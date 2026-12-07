import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { useGLTF } from '@react-three/drei';
import { SAUNA_MODELS } from '@/config/saunaModels';
import { MODEL_PATHS, withBase } from '@/scene/utils/assets';
import type { LightingMood } from '@/store/useConfiguratorStore';
import type { PbrTextureSet, SceneTextures } from '@/scene/materials/materialFactory';

export interface PreloadedSceneAssets {
  loaded: boolean;
  loadedTextureCount: number;
  expectedTextureCount: number;
  failedTextures: string[];
  textures: SceneTextures;
  skyPanos: Record<LightingMood, THREE.Texture | null>;
  hdris: Record<LightingMood, THREE.DataTexture | null>;
}

const EXPECTED_TEXTURE_COUNT = 30;
const FETCH_TIMEOUT_MS = 90_000;

const EMPTY_PRELOAD: PreloadedSceneAssets = {
  loaded: false,
  loadedTextureCount: 0,
  expectedTextureCount: EXPECTED_TEXTURE_COUNT,
  failedTextures: [],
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runWithConcurrency(
  tasks: Array<() => Promise<void>>,
  concurrency = 8,
): Promise<void> {
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, async () => {
    while (idx < tasks.length) {
      const cur = idx++;
      await tasks[cur]();
    }
  });
  await Promise.all(workers);
}

async function fetchBitmapTexture(
  path: string,
  { colorSpace, repeatX = 1, repeatY = 1, linearNoMip = false }: BitmapTexOptions,
  maxAttempts = 3,
): Promise<THREE.Texture | undefined> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(withBase(path), { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
      if (attempt < maxAttempts) {
        await sleep(500 * attempt);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  return undefined;
}

async function fetchHdri(path: string, maxAttempts = 3): Promise<THREE.DataTexture | null> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const loader = new RGBELoader().setDataType(THREE.HalfFloatType);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const tex = await Promise.race([
        loader.loadAsync(withBase(path)),
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), FETCH_TIMEOUT_MS);
        }),
      ]);
      if (tex) return tex;
    } catch {
      // Retry below
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
    if (attempt < maxAttempts) {
      await sleep(500 * attempt);
    }
  }
  return null;
}

async function preloadGlb(path: string, maxAttempts = 2): Promise<void> {
  const url = withBase(path);
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await res.arrayBuffer();
      // Hydrate drei cache only after HTTP fetch completes so useGLTF never races fetch()
      useGLTF.preload(url);
      return;
    } catch {
      if (attempt < maxAttempts) {
        await sleep(500 * attempt);
      }
    } finally {
      clearTimeout(timer);
    }
  }
}

async function preloadImage(path: string): Promise<void> {
  if (typeof window === 'undefined') return;
  await new Promise<void>((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(), 25_000);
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

  // Ordered hero architectural materials first, then ground and boulders
  const pbrDefs: {
    key: keyof Omit<SceneTextures, 'ready'>;
    folder: string;
    useNeutral: boolean;
    rx: number;
    ry: number;
  }[] = [
    { key: 'claddingNeutral', folder: 'wood_cladding', useNeutral: true, rx: 1, ry: 1 },
    { key: 'deckWood', folder: 'wood_deck', useNeutral: false, rx: 1, ry: 1 },
    { key: 'interiorWoodNeutral', folder: 'wood_interior', useNeutral: true, rx: 1, ry: 1 },
    { key: 'metalRoofNeutral', folder: 'metal_roof', useNeutral: true, rx: 1, ry: 1 },
    { key: 'pavers', folder: 'pavers', useNeutral: false, rx: 1, ry: 1 },
    { key: 'tile', folder: 'tile', useNeutral: false, rx: 1, ry: 1 },
    { key: 'gravel', folder: 'gravel', useNeutral: false, rx: 1, ry: 1 },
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

  const expectedTextureCount = pbrDefs.length * 3 + moods.length;
  const totalItems =
    expectedTextureCount + moods.length + glbPaths.length + refImages.length;
  let completed = 0;
  let loadedTextureCount = 0;

  const track = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } finally {
      completed += 1;
      const pct = Math.min(100, Math.round((completed / totalItems) * 100));
      onProgress?.(pct, getStageLabel(pct));
    }
  };

  onProgress?.(0, getStageLabel(0));

  const nextTextures: SceneTextures = {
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

  interface TextureTarget {
    path: string;
    opts: BitmapTexOptions;
    isLoaded: () => boolean;
    apply: (tex: THREE.Texture) => void;
  }

  const textureTargets: TextureTarget[] = [];
  const orderedTasks: Array<() => Promise<void>> = [];

  // 1. 27 PBR textures (individual queued tasks so timeouts start only when active)
  for (const d of pbrDefs) {
    const base = `/textures/${d.folder}`;
    const set: PbrTextureSet = {};
    nextTextures[d.key] = set;

    const specs: Array<{
      slot: keyof PbrTextureSet;
      file: string;
      colorSpace: THREE.ColorSpace;
    }> = [
      {
        slot: 'albedo',
        file: d.useNeutral ? 'albedo_neutral.webp' : 'albedo.webp',
        colorSpace: THREE.SRGBColorSpace,
      },
      { slot: 'normal', file: 'normal.webp', colorSpace: THREE.NoColorSpace },
      { slot: 'roughness', file: 'roughness.webp', colorSpace: THREE.NoColorSpace },
    ];

    for (const spec of specs) {
      const target: TextureTarget = {
        path: `${base}/${spec.file}`,
        opts: { colorSpace: spec.colorSpace, repeatX: d.rx, repeatY: d.ry },
        isLoaded: () => Boolean(set[spec.slot]),
        apply: (tex) => {
          set[spec.slot] = tex;
        },
      };
      textureTargets.push(target);
      orderedTasks.push(() =>
        track(async () => {
          const tex = await fetchBitmapTexture(target.path, target.opts);
          if (tex && !target.isLoaded()) {
            target.apply(tex);
            loadedTextureCount += 1;
          }
        }),
      );
    }
  }

  // 2. 3 Sky Panos
  for (const m of moods) {
    const target: TextureTarget = {
      path: skyPaths[m],
      opts: { colorSpace: THREE.NoColorSpace, linearNoMip: true },
      isLoaded: () => Boolean(nextPanos[m]),
      apply: (tex) => {
        nextPanos[m] = tex;
      },
    };
    textureTargets.push(target);
    orderedTasks.push(() =>
      track(async () => {
        const tex = await fetchBitmapTexture(target.path, target.opts);
        if (tex && !target.isLoaded()) {
          target.apply(tex);
          loadedTextureCount += 1;
        }
      }),
    );
  }

  // 3. 3 HDRIs
  for (const m of moods) {
    orderedTasks.push(() =>
      track(async () => {
        nextHdris[m] = await fetchHdri(hdriPaths[m]);
      }),
    );
  }

  // 4. 9 GLBs
  for (const p of glbPaths) {
    orderedTasks.push(() => track(() => preloadGlb(p)));
  }

  // 5. 8 Reference images
  for (const p of refImages) {
    orderedTasks.push(() => track(() => preloadImage(p)));
  }

  preloadPromise = runWithConcurrency(orderedTasks, 8).then(async () => {
    // Final recovery sweep (low concurrency = 2, 90s timeout) for any slot still missing
    const missing = textureTargets.filter((t) => !t.isLoaded());
    if (missing.length > 0) {
      onProgress?.(98, 'Дозагружаем оставшиеся текстуры...');
      await runWithConcurrency(
        missing.map((target) => async () => {
          const tex = await fetchBitmapTexture(target.path, target.opts, 3);
          if (tex && !target.isLoaded()) {
            target.apply(tex);
            loadedTextureCount += 1;
          }
        }),
        2,
      );
    }

    const failedTextures = textureTargets.filter((t) => !t.isLoaded()).map((t) => t.path);
    nextTextures.ready = loadedTextureCount === expectedTextureCount;
    preloadedCache = {
      loaded: true,
      loadedTextureCount,
      expectedTextureCount,
      failedTextures,
      textures: nextTextures,
      skyPanos: nextPanos,
      hdris: nextHdris,
    };
    onProgress?.(100, getStageLabel(100));
    return preloadedCache;
  });

  return preloadPromise;
}
