import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import {
  FACADE_FINISHES,
  ROOF_COLORS,
  STEAM_WOODS,
} from '@/config/options';
import type {
  CladdingOrientation,
  FacadeFinishId,
  RoofColorId,
  SteamWoodId,
} from '@/config/saunaModels';
import type { GraphicsPreset, LightingMood } from '@/store/useConfiguratorStore';
import { withBase } from '@/scene/utils/assets';

export interface PbrTextureSet {
  albedo?: THREE.Texture;
  normal?: THREE.Texture;
  roughness?: THREE.Texture;
}

export interface SceneTextures {
  ready?: boolean;
  claddingNeutral: PbrTextureSet;
  interiorWoodNeutral: PbrTextureSet;
  deckWood: PbrTextureSet;
  metalRoofNeutral: PbrTextureSet;
  gravel: PbrTextureSet;
  pavers: PbrTextureSet;
  lawn: PbrTextureSet;
  tile: PbrTextureSet;
  rock: PbrTextureSet;
}

function loadTexAsync(
  loader: THREE.TextureLoader,
  path: string,
  colorSpace: THREE.ColorSpace,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): Promise<THREE.Texture | undefined> {
  return new Promise((resolve) => {
    loader.load(
      withBase(path),
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(undefined),
    );
  });
}

async function loadPbrSetAsync(
  loader: THREE.TextureLoader,
  folder: string,
  anisotropy: number,
  useNeutralAlbedo = false,
  repeatX = 1,
  repeatY = 1,
): Promise<PbrTextureSet> {
  const base = `/textures/${folder}`;
  const [albedo, normal, roughness] = await Promise.all([
    loadTexAsync(
      loader,
      `${base}/${useNeutralAlbedo ? 'albedo_neutral.webp' : 'albedo.webp'}`,
      THREE.SRGBColorSpace,
      anisotropy,
      repeatX,
      repeatY,
    ),
    loadTexAsync(loader, `${base}/normal.webp`, THREE.NoColorSpace, anisotropy, repeatX, repeatY),
    loadTexAsync(loader, `${base}/roughness.webp`, THREE.NoColorSpace, anisotropy, repeatX, repeatY),
  ]);
  return { albedo, normal, roughness };
}

/**
 * Generates clean world-scale planar box UVs (in meters) so wood planks, metal sheets,
 * tiles, and pavers maintain exact physical scale regardless of wall/slab dimensions.
 */
export function createWorldBoxGeometry(
  width: number,
  height: number,
  depth: number,
  metersPerTile = 1.6,
  rotateFaceUV = false,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  applyWorldBoxUVs(geo, metersPerTile, rotateFaceUV);
  return geo;
}

export function applyWorldBoxUVs(
  geo: THREE.BufferGeometry,
  metersPerTile = 1.6,
  rotateFaceUV = false,
): void {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny > nx && ny > nz) {
      u = x / metersPerTile;
      v = z / metersPerTile;
    } else if (nx > nz) {
      u = z / metersPerTile;
      v = y / metersPerTile;
    } else {
      u = x / metersPerTile;
      v = y / metersPerTile;
    }

    if (rotateFaceUV) {
      uv.setXY(i, v, u);
    } else {
      uv.setXY(i, u, v);
    }
  }
  uv.needsUpdate = true;
}

const EMPTY_TEXTURES: SceneTextures = {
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

export function useSceneTextures(graphicsPreset: GraphicsPreset): SceneTextures {
  const anisotropy = graphicsPreset === 'ultra' ? 16 : graphicsPreset === 'standard' ? 8 : 2;
  const [textures, setTextures] = useState<SceneTextures>(EMPTY_TEXTURES);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    // Wave 1: prioritize sauna hero textures (wood + metal + tiles) so the cabin renders sharp first
    Promise.all([
      loadPbrSetAsync(loader, 'wood_cladding', anisotropy, true, 1, 1),
      loadPbrSetAsync(loader, 'wood_interior', anisotropy, true, 1, 1),
      loadPbrSetAsync(loader, 'wood_deck', anisotropy, false, 1, 1),
      loadPbrSetAsync(loader, 'metal_roof', anisotropy, true, 1, 1),
      loadPbrSetAsync(loader, 'tile', anisotropy, false, 1, 1),
    ]).then(([claddingNeutral, interiorWoodNeutral, deckWood, metalRoofNeutral, tile]) => {
      if (cancelled) return;
      setTextures((prev) => ({
        ...prev,
        claddingNeutral,
        interiorWoodNeutral,
        deckWood,
        metalRoofNeutral,
        tile,
      }));

      // Wave 2: ground site textures load right after Wave 1 without starving cabin textures
      Promise.all([
        loadPbrSetAsync(loader, 'gravel', anisotropy, false, 1, 1),
        loadPbrSetAsync(loader, 'pavers', anisotropy, false, 1, 1),
        loadPbrSetAsync(loader, 'lawn', anisotropy, false, 28, 28),
        loadPbrSetAsync(loader, 'rock', anisotropy, false, 1, 1),
      ]).then(([gravel, pavers, lawn, rock]) => {
        if (cancelled) return;
        setTextures((prev) => ({
          ...prev,
          ready: true,
          gravel,
          pavers,
          lawn,
          rock,
        }));
      });
    });

    return () => {
      cancelled = true;
    };
  }, [anisotropy]);

  return textures;
}

export interface SaunaMaterialBundle {
  exteriorCladding: THREE.MeshStandardMaterial;
  comboMetalCladding: THREE.MeshStandardMaterial;
  roofMetal: THREE.MeshStandardMaterial;
  trimMetal: THREE.MeshStandardMaterial;
  interiorLoungeWood: THREE.MeshStandardMaterial;
  steamRoomWood: THREE.MeshStandardMaterial;
  deckWood: THREE.MeshStandardMaterial;
  floorVinyl: THREE.MeshStandardMaterial;
  floorTile: THREE.MeshStandardMaterial;
  glass: THREE.Material;
  darkWood: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  gravel: THREE.MeshStandardMaterial;
  pavers: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  fabricSofa: THREE.MeshStandardMaterial;
  showerGlass: THREE.Material;
  ledEmissive: THREE.MeshStandardMaterial;
  firewoodBark: THREE.MeshStandardMaterial;
  firewoodCut: THREE.MeshStandardMaterial;
}

export function useSaunaMaterials(
  textures: SceneTextures,
  facadeFinishId: FacadeFinishId,
  claddingOrientation: CladdingOrientation,
  roofColorId: RoofColorId,
  steamWoodId: SteamWoodId,
  hasArchLighting: boolean,
  mood: LightingMood,
  graphicsPreset: GraphicsPreset,
): SaunaMaterialBundle {
  const finish = FACADE_FINISHES.find((f) => f.id === facadeFinishId) ?? FACADE_FINISHES[0];
  const roofOpt = ROOF_COLORS.find((r) => r.id === roofColorId) ?? ROOF_COLORS[0];
  const steamOpt = STEAM_WOODS.find((w) => w.id === steamWoodId) ?? STEAM_WOODS[0];

  const bundle = useMemo<SaunaMaterialBundle>(() => {
    const exteriorCladding = new THREE.MeshStandardMaterial({
      color: new THREE.Color(finish.hex),
      map: textures.claddingNeutral.albedo ?? null,
      normalMap: textures.claddingNeutral.normal ?? null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.claddingNeutral.roughness ?? null,
      roughness: finish.roughness,
      metalness: 0.04,
      envMapIntensity: 0.72,
    });

    const comboMetalCladding = new THREE.MeshStandardMaterial({
      color: new THREE.Color(finish.accentHex ?? roofOpt.hex),
      map: textures.metalRoofNeutral.albedo ?? null,
      normalMap: textures.metalRoofNeutral.normal ?? null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.metalRoofNeutral.roughness ?? null,
      roughness: 0.42,
      metalness: 0.78,
      envMapIntensity: 1.05,
    });

    const roofMetal = new THREE.MeshStandardMaterial({
      color: new THREE.Color(roofOpt.hex),
      map: textures.metalRoofNeutral.albedo ?? null,
      normalMap: textures.metalRoofNeutral.normal ?? null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.metalRoofNeutral.roughness ?? null,
      roughness: 0.40,
      metalness: 0.76,
      envMapIntensity: 1.05,
    });

    const trimMetal = new THREE.MeshStandardMaterial({
      color: new THREE.Color(roofOpt.hex).multiplyScalar(0.82),
      roughness: 0.38,
      metalness: 0.72,
      envMapIntensity: 0.95,
    });

    const interiorLoungeWood = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D4A676'),
      map: textures.interiorWoodNeutral.albedo ?? null,
      normalMap: textures.interiorWoodNeutral.normal ?? null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.interiorWoodNeutral.roughness ?? null,
      roughness: 0.62,
      metalness: 0.02,
      envMapIntensity: 0.55,
    });

    const steamRoomWood = new THREE.MeshStandardMaterial({
      color: new THREE.Color(steamOpt.hex),
      map: textures.interiorWoodNeutral.albedo ?? null,
      normalMap: textures.interiorWoodNeutral.normal ?? null,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.interiorWoodNeutral.roughness ?? null,
      roughness: 0.66,
      metalness: 0.02,
      envMapIntensity: 0.52,
    });

    const deckWood = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#B98856'),
      map: textures.deckWood.albedo ?? null,
      normalMap: textures.deckWood.normal ?? null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.deckWood.roughness ?? null,
      roughness: 0.76,
      metalness: 0.02,
      envMapIntensity: 0.65,
    });

    const floorVinyl = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C8A984'),
      map: textures.deckWood.albedo ?? null,
      normalMap: textures.deckWood.normal ?? null,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.46,
      metalness: 0.03,
      envMapIntensity: 0.65,
    });

    const floorTile = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#9FA4A8'),
      map: textures.tile.albedo ?? null,
      normalMap: textures.tile.normal ?? null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.tile.roughness ?? null,
      roughness: 0.48,
      metalness: 0.05,
      envMapIntensity: 0.8,
    });

    const isDay = mood === 'day';
    const glass: THREE.Material =
      graphicsPreset === 'eco'
        ? new THREE.MeshStandardMaterial({
            color: '#1b262c',
            roughness: 0.08,
            metalness: 0.18,
            transparent: true,
            opacity: isDay ? 0.36 : 0.22,
            depthWrite: false,
            envMapIntensity: 1.5,
          })
        : new THREE.MeshPhysicalMaterial({
            color: '#18242b',
            roughness: 0.05,
            metalness: 0.08,
            ior: 1.52,
            reflectivity: 0.92,
            clearcoat: graphicsPreset === 'ultra' ? 0.65 : 0.25,
            clearcoatRoughness: 0.06,
            envMapIntensity: isDay ? 1.85 : 1.35,
            transparent: true,
            opacity: isDay ? 0.34 : 0.20,
            depthWrite: false,
          });

    const showerGlass = new THREE.MeshStandardMaterial({
      color: '#cfe3ea',
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      envMapIntensity: 1.2,
    });

    const darkWood = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1B1D1E'),
      roughness: 0.72,
      metalness: 0.05,
    });

    const concrete = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#7C8084'),
      roughness: 0.88,
      metalness: 0.04,
    });

    const gravel = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#B5B2AC'),
      map: textures.gravel.albedo ?? null,
      normalMap: textures.gravel.normal ?? null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: textures.gravel.roughness ?? null,
      roughness: 0.92,
      metalness: 0.02,
    });

    const pavers = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C4C2BC'),
      map: textures.pavers.albedo ?? null,
      normalMap: textures.pavers.normal ?? null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.pavers.roughness ?? null,
      roughness: 0.84,
      metalness: 0.02,
    });

    const lawn = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6F8F4A'),
      map: textures.lawn.albedo ?? null,
      normalMap: textures.lawn.normal ?? null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.lawn.roughness ?? null,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.45,
    });
    lawn.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vWorldPosLawn;',
        )
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvWorldPosLawn = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vWorldPosLawn;
           float lawnHash(vec2 p) {
             return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
           }
           float lawnNoise(vec2 p) {
             vec2 i = floor(p);
             vec2 f = fract(p);
             f = f * f * (3.0 - 2.0 * f);
             return mix(
               mix(lawnHash(i), lawnHash(i + vec2(1.0, 0.0)), f.x),
               mix(lawnHash(i + vec2(0.0, 1.0)), lawnHash(i + vec2(1.0, 1.0)), f.x),
               f.y
             );
           }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float macro1 = lawnNoise(vWorldPosLawn.xz * 0.12);
           float macro2 = lawnNoise(vWorldPosLawn.xz * 0.42);
           float tint = 0.86 + 0.28 * (macro1 * 0.65 + macro2 * 0.35);
           diffuseColor.rgb *= vec3(tint * 0.96, tint * 1.04, tint * 0.90);`,
        );
    };

    const rock = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#9A9C9F'),
      map: textures.rock.albedo ?? null,
      normalMap: textures.rock.normal ?? null,
      roughnessMap: textures.rock.roughness ?? null,
      roughness: 0.88,
      metalness: 0.02,
    });

    const fabricSofa = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C9C2B6'),
      roughness: 0.92,
      metalness: 0.0,
    });

    const litOn = hasArchLighting;
    const ledIntensity = mood === 'evening' ? 3.2 : mood === 'sunset' ? 2.4 : 0.9;
    const ledEmissive = new THREE.MeshStandardMaterial({
      color: new THREE.Color(litOn ? '#FFE6BA' : '#4A473E'),
      emissive: new THREE.Color(litOn ? '#FFBA66' : '#000000'),
      emissiveIntensity: litOn ? ledIntensity : 0,
      roughness: 0.35,
    });

    const firewoodBark = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5A4331'),
      roughness: 0.92,
    });

    const firewoodCut = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D5B184'),
      roughness: 0.84,
    });

    return {
      exteriorCladding,
      comboMetalCladding,
      roofMetal,
      trimMetal,
      interiorLoungeWood,
      steamRoomWood,
      deckWood,
      floorVinyl,
      floorTile,
      glass,
      darkWood,
      concrete,
      gravel,
      pavers,
      lawn,
      rock,
      fabricSofa,
      showerGlass,
      ledEmissive,
      firewoodBark,
      firewoodCut,
    };
  }, [
    textures,
    finish.hex,
    finish.accentHex,
    finish.roughness,
    claddingOrientation,
    roofOpt.hex,
    steamOpt.hex,
    hasArchLighting,
    mood,
    graphicsPreset,
  ]);

  useEffect(() => {
    return () => {
      Object.values(bundle).forEach((mat) => mat.dispose());
    };
  }, [bundle]);

  return bundle;
}
