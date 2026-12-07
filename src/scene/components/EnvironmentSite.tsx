import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getBlueprint } from '@/config/floorplans';
import type { SaunaModelSpec } from '@/config/saunaModels';
import type { GraphicsPreset, LightingMood } from '@/store/useConfiguratorStore';
import type { SaunaMaterialBundle } from '@/scene/materials/materialFactory';
import { applyWorldBoxUVs } from '@/scene/materials/materialFactory';
import { MODEL_PATHS, withBase } from '@/scene/utils/assets';

function GlbPropInner({
  path,
  position,
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  castShadow = true,
  receiveShadow = true,
  overrideMaterial,
  mood,
  hasArchLighting = true,
}: {
  path: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  overrideMaterial?: THREE.Material;
  mood?: LightingMood;
  hasArchLighting?: boolean;
}) {
  const gltf = useGLTF(withBase(path));
  const lampGlowsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  const scene = useMemo(() => {
    const glows: THREE.MeshStandardMaterial[] = [];
    const cloned = gltf.scene.clone(true);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        if (overrideMaterial) {
          mesh.material = overrideMaterial;
        } else if (mesh.material && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat.map && mat.map.anisotropy < 8) {
            mat.map.anisotropy = 8;
            mat.map.needsUpdate = true;
          }
          if (mat.name === 'LampGlow') {
            const c = mat.clone();
            glows.push(c);
            mesh.material = c;
          } else if (
            mat.name === 'SpruceBoughs' ||
            mat.name === 'BirchLeaves' ||
            mat.name === 'BushFoliage'
          ) {
            const c = mat.clone();
            c.side = THREE.DoubleSide;
            c.alphaTest = 0.42;
            c.transparent = false;
            c.needsUpdate = true;
            mesh.material = c;
          }
        }
      }
    });
    lampGlowsRef.current = glows;
    return cloned;
  }, [gltf.scene, castShadow, receiveShadow, overrideMaterial]);

  useEffect(() => {
    const isActive = hasArchLighting && Boolean(mood) && mood !== 'day';
    const intensity = isActive ? (mood === 'evening' ? 3.8 : 2.5) : 0.15;
    lampGlowsRef.current.forEach((m) => {
      m.emissiveIntensity = intensity;
    });
  }, [mood, hasArchLighting]);

  const s: [number, number, number] = typeof scale === 'number' ? [scale, scale, scale] : scale;
  return <primitive object={scene} position={position} rotation={rotation} scale={s} />;
}

function GlbProp(props: Parameters<typeof GlbPropInner>[0]) {
  return (
    <Suspense fallback={null}>
      <GlbPropInner {...props} />
    </Suspense>
  );
}

function GrassTufts({
  count,
  padW,
  padD,
  padCZ,
  frontZ,
}: {
  count: number;
  padW: number;
  padD: number;
  padCZ: number;
  frontZ: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geom = useMemo(() => {
    const g = new THREE.ConeGeometry(0.028, 0.13, 3);
    g.translate(0, 0.065, 0);
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#5B773B',
        roughness: 0.90,
        metalness: 0.0,
      }),
    [],
  );

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst || count <= 0) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;
    let attempts = 0;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const isInsidePavers = (x: number, z: number) => {
      // Main patio slab: [0.3, frontZ + 2.25], size [3.6, 1.85]
      if (Math.abs(x - 0.3) <= 1.92 && Math.abs(z - (frontZ + 2.25)) <= 1.04) return true;
      // Stepping slabs: [-0.4 + idx*0.28, frontZ + 3.65 + idx*0.92], size [1.15, 0.72]
      for (let idx = 0; idx < 3; idx++) {
        if (
          Math.abs(x - (-0.4 + idx * 0.28)) <= 0.68 &&
          Math.abs(z - (frontZ + 3.65 + idx * 0.92)) <= 0.46
        ) {
          return true;
        }
      }
      return false;
    };

    const halfW = padW / 2;
    const halfD = padD / 2;
    while (placed < count && attempts < count * 5) {
      attempts++;
      const side = Math.floor(rand() * 4);
      let x = 0;
      let z = 0;
      const spread = 0.04 + rand() * 0.36;
      if (side === 0) {
        x = (rand() - 0.5) * (padW + 0.8);
        z = padCZ + halfD + spread;
      } else if (side === 1) {
        x = (rand() - 0.5) * (padW + 0.8);
        z = padCZ - halfD - spread;
      } else if (side === 2) {
        x = -halfW - spread;
        z = padCZ + (rand() - 0.5) * (padD + 0.6);
      } else {
        x = halfW + spread;
        z = padCZ + (rand() - 0.5) * (padD + 0.6);
      }
      if (isInsidePavers(x, z)) continue;

      dummy.position.set(x, 0, z);
      dummy.rotation.set((rand() - 0.5) * 0.28, rand() * Math.PI * 2, (rand() - 0.5) * 0.28);
      dummy.scale.set(0.75 + rand() * 0.55, 0.55 + rand() * 0.65, 0.75 + rand() * 0.55);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);

      color.setHSL(0.24 + (rand() - 0.5) * 0.04, 0.32 + rand() * 0.12, 0.28 + rand() * 0.10);
      inst.setColorAt(placed, color);
      placed++;
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
  }, [count, padW, padD, padCZ, frontZ]);

  useEffect(() => {
    return () => {
      geom.dispose();
      mat.dispose();
    };
  }, [geom, mat]);

  if (count <= 0) return null;
  return (
    <instancedMesh
      key={`grass-${count}`}
      ref={meshRef}
      args={[geom, undefined, count]}
      material={mat}
      frustumCulled={false}
      receiveShadow
    />
  );
}

export function EnvironmentSite({
  model,
  materials,
  mood,
  graphicsPreset,
  hasArchLighting,
}: {
  model: SaunaModelSpec;
  materials: SaunaMaterialBundle;
  mood: LightingMood;
  graphicsPreset: GraphicsPreset;
  hasArchLighting: boolean;
}) {
  const bp = useMemo(() => getBlueprint(model.id), [model.id]);
  const extraFront = bp.attachedTerrace ? bp.attachedTerrace.zMax - model.depthM / 2 : 0;
  const padW = model.widthM + 2.4;
  const padD = model.depthM + extraFront + 2.8;
  const padCZ = extraFront / 2 + 0.15;
  const frontZ = model.depthM / 2 + extraFront;

  const gravelGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(padW, 0.045, padD);
    applyWorldBoxUVs(g, 1.5);
    return g;
  }, [padW, padD]);

  const paverMainGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(3.6, 0.05, 1.85);
    applyWorldBoxUVs(g, 1.4);
    return g;
  }, []);

  const paverStepGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(1.15, 0.048, 0.72);
    applyWorldBoxUVs(g, 1.1);
    return g;
  }, []);

  useEffect(() => {
    return () => {
      gravelGeo.dispose();
      paverMainGeo.dispose();
      paverStepGeo.dispose();
    };
  }, [gravelGeo, paverMainGeo, paverStepGeo]);

  const grassCount = graphicsPreset === 'ultra' ? 750 : graphicsPreset === 'standard' ? 320 : 0;

  return (
    <group>
      {/* Expansive Belarusian meadow ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={materials.lawn} receiveShadow>
        <planeGeometry args={[95, 95]} />
      </mesh>

      {/* Crushed granite gravel pad under sauna */}
      <mesh position={[0, 0.022, padCZ]} geometry={gravelGeo} material={materials.gravel} receiveShadow />

      {/* Sleek dark steel border curbing around gravel pad */}
      <mesh position={[0, 0.026, padCZ + padD / 2]} material={materials.trimMetal} receiveShadow>
        <boxGeometry args={[padW + 0.06, 0.052, 0.04]} />
      </mesh>
      <mesh position={[0, 0.026, padCZ - padD / 2]} material={materials.trimMetal} receiveShadow>
        <boxGeometry args={[padW + 0.06, 0.052, 0.04]} />
      </mesh>
      <mesh position={[-padW / 2, 0.026, padCZ]} material={materials.trimMetal} receiveShadow>
        <boxGeometry args={[0.04, 0.052, padD]} />
      </mesh>
      <mesh position={[padW / 2, 0.026, padCZ]} material={materials.trimMetal} receiveShadow>
        <boxGeometry args={[0.04, 0.052, padD]} />
      </mesh>

      {/* Architectural stone paver patio & stepping path in front */}
      <mesh
        position={[0.3, 0.026, frontZ + 2.25]}
        geometry={paverMainGeo}
        material={materials.pavers}
        receiveShadow
      />
      {[0, 1, 2].map((idx) => (
        <mesh
          key={`step-slab-${idx}`}
          position={[-0.4 + idx * 0.28, 0.025, frontZ + 3.65 + idx * 0.92]}
          geometry={paverStepGeo}
          material={materials.pavers}
          receiveShadow
        />
      ))}

      {/* Path bollard lamps (pointLights handled by fixed-slot SceneDynamicLightRig) */}
      {[
        [-1.75, 0.04, frontZ + 1.45],
        [2.25, 0.04, frontZ + 2.15],
        [-0.95, 0.04, frontZ + 4.35],
      ].map((pos, idx) => (
        <group key={`bollard-${idx}`} position={pos as [number, number, number]}>
          <GlbProp
            path={MODEL_PATHS.bollardLamp}
            position={[0, 0, 0]}
            mood={mood}
            hasArchLighting={hasArchLighting}
          />
        </group>
      ))}

      {/* Granite boulders framing pad corners (matching Modul S 7291485) */}
      <GlbProp
        path={MODEL_PATHS.boulder}
        position={[padW / 2 + 0.15, 0.0, frontZ + 0.55]}
        rotation={[0, 0.6, 0]}
        scale={0.85}
        overrideMaterial={materials.rock}
      />
      <GlbProp
        path={MODEL_PATHS.boulder}
        position={[-padW / 2 - 0.2, 0.0, -model.depthM / 2 + 0.35]}
        rotation={[0, 2.1, 0]}
        scale={0.72}
        overrideMaterial={materials.rock}
      />

      {/* Ornamental garden bushes around front/side pad */}
      <GlbProp
        path={MODEL_PATHS.ornamentalBush}
        position={[-padW / 2 - 0.55, 0.0, frontZ + 0.7]}
        rotation={[0, 0.4, 0]}
        scale={0.95}
      />
      <GlbProp
        path={MODEL_PATHS.ornamentalBush}
        position={[padW / 2 + 0.65, 0.0, frontZ - 0.4]}
        rotation={[0, 1.9, 0]}
        scale={0.85}
      />
      <GlbProp
        path={MODEL_PATHS.ornamentalBush}
        position={[padW / 2 + 0.45, 0.0, frontZ + 1.4]}
        rotation={[0, -0.7, 0]}
        scale={0.75}
      />

      {/* Perimeter Belarusian spruce & birch treeline (never blocking front/side hero camera!) */}
      <GlbProp
        path={MODEL_PATHS.spruceTree}
        position={[-padW / 2 - 3.8, 0, -model.depthM / 2 - 3.2]}
        rotation={[0, 0.5, 0]}
        scale={1.15}
      />
      <GlbProp
        path={MODEL_PATHS.spruceTree}
        position={[0.5, 0, -model.depthM / 2 - 5.2]}
        rotation={[0, 1.4, 0]}
        scale={1.28}
      />
      <GlbProp
        path={MODEL_PATHS.spruceTree}
        position={[padW / 2 + 3.6, 0, -model.depthM / 2 - 2.8]}
        rotation={[0, 2.3, 0]}
        scale={1.08}
      />
      <GlbProp
        path={MODEL_PATHS.birchTree}
        position={[-padW / 2 - 4.4, 0, 0.4]}
        rotation={[0, 0.9, 0]}
        scale={1.05}
      />
      <GlbProp
        path={MODEL_PATHS.birchTree}
        position={[padW / 2 + 4.8, 0, -0.8]}
        rotation={[0, -0.8, 0]}
        scale={1.12}
      />
      <GlbProp
        path={MODEL_PATHS.spruceTree}
        position={[-padW / 2 - 7.5, 0, -4.5]}
        rotation={[0, 2.9, 0]}
        scale={1.32}
      />
      <GlbProp
        path={MODEL_PATHS.birchTree}
        position={[-3.2, 0, -model.depthM / 2 - 6.8]}
        rotation={[0, 1.7, 0]}
        scale={1.18}
      />

      {/* Instanced lawn edge grass tufts */}
      <GrassTufts count={grassCount} padW={padW} padD={padD} padCZ={padCZ} frontZ={frontZ} />
    </group>
  );
}
