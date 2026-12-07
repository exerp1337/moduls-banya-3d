import { useGLTF } from '@react-three/drei';

export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL ?? '/';
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export const MODEL_PATHS = {
  saunaStove: '/models/sauna_stove.glb',
  plungeTub: '/models/plunge_tub.glb',
  deckChair: '/models/deck_chair.glb',
  saunaBucket: '/models/sauna_bucket.glb',
  wallSconce: '/models/wall_sconce.glb',
  bollardLamp: '/models/bollard_lamp.glb',
  boulder: '/models/boulder.glb',
  spruceTree: '/models/spruce_tree.glb',
  birchTree: '/models/birch_tree.glb',
  ornamentalBush: '/models/ornamental_bush.glb',
} as const;

let preloaded = false;
export function preloadAllModels(): void {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  Object.values(MODEL_PATHS).forEach((p) => {
    useGLTF.preload(withBase(p));
  });
}
