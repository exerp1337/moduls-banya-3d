import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type {
  CladdingOrientation,
  FoundationTypeId,
  SaunaModelSpec,
  StoveTypeId,
} from '@/config/saunaModels';
import { STOVE_OPTIONS } from '@/config/options';
import type { GraphicsPreset, LightingMood } from '@/store/useConfiguratorStore';
import { applyWorldBoxUVs, type SaunaMaterialBundle } from '@/scene/materials/materialFactory';
import { MODEL_PATHS, withBase } from '@/scene/utils/assets';
import { getInteriorLayout, SaunaInterior } from './SaunaInterior';

interface WallOpening {
  id: string;
  uCenter: number;
  width: number;
  vBottom: number;
  vTop: number;
  isDoor?: boolean;
  isMainDoor?: boolean;
  isAccentMetal?: boolean;
}

function applyPlanarShapeUVs(geo: THREE.BufferGeometry, metersPerTile = 1.6, verticalPlanks = true): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / metersPerTile;
    const y = pos.getY(i) / metersPerTile;
    if (verticalPlanks) {
      uv.setXY(i, y, x);
    } else {
      uv.setXY(i, x, y);
    }
  }
  uv.needsUpdate = true;
}

function WallSegmentBox({
  position,
  size,
  material,
  rotateUV,
  tileSize = 1.6,
}: {
  position: [number, number, number];
  size: [number, number, number];
  material: THREE.Material;
  rotateUV: boolean;
  tileSize?: number;
}) {
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(size[0], size[1], size[2]);
    applyWorldBoxUVs(g, tileSize, rotateUV);
    return g;
  }, [size[0], size[1], size[2], tileSize, rotateUV]);

  useEffect(() => () => geo.dispose(), [geo]);

  return <mesh position={position} geometry={geo} material={material} castShadow receiveShadow />;
}

function WallWithOpenings({
  position,
  rotationY = 0,
  length,
  height,
  thickness = 0.16,
  openings,
  wallMaterial,
  accentMaterial,
  trimMaterial,
  glassMaterial,
  rotateUV,
  doorsOpen,
  accentStartU,
}: {
  position: [number, number, number];
  rotationY?: number;
  length: number;
  height: number;
  thickness?: number;
  openings: WallOpening[];
  wallMaterial: THREE.Material;
  accentMaterial?: THREE.Material;
  trimMaterial: THREE.Material;
  glassMaterial: THREE.Material;
  rotateUV: boolean;
  doorsOpen: boolean;
  accentStartU?: number;
}) {
  const doorPivotRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (doorPivotRef.current) {
      const target = doorsOpen ? -Math.PI * 0.44 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        target,
        Math.min(1, delta * 6.5),
      );
    }
  });

  const uStart = -length / 2;
  const uEnd = length / 2;
  const sorted = useMemo(
    () => [...openings].sort((a, b) => a.uCenter - b.uCenter),
    [openings],
  );

  const pieces: { u0: number; u1: number; v0: number; v1: number; key: string }[] = [];
  let cursor = uStart;

  sorted.forEach((op) => {
    const oMin = Math.max(uStart, op.uCenter - op.width / 2);
    const oMax = Math.min(uEnd, op.uCenter + op.width / 2);
    if (oMin - cursor > 0.02) {
      pieces.push({ u0: cursor, u1: oMin, v0: 0, v1: height, key: `pier-${op.id}` });
    }
    if (op.vBottom > 0.02) {
      pieces.push({ u0: oMin, u1: oMax, v0: 0, v1: op.vBottom, key: `sill-${op.id}` });
    }
    if (height - op.vTop > 0.02) {
      pieces.push({ u0: oMin, u1: oMax, v0: op.vTop, v1: height, key: `lint-${op.id}` });
    }
    cursor = oMax;
  });
  if (uEnd - cursor > 0.02) {
    pieces.push({ u0: cursor, u1: uEnd, v0: 0, v1: height, key: 'pier-end' });
  }

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {pieces.map((p) => {
        const w = p.u1 - p.u0;
        const h = p.v1 - p.v0;
        const cu = (p.u0 + p.u1) / 2;
        const cv = (p.v0 + p.v1) / 2;
        const useAccent = accentMaterial && accentStartU !== undefined && cu >= accentStartU;
        return (
          <WallSegmentBox
            key={p.key}
            position={[cu, cv, 0]}
            size={[w, h, thickness]}
            material={useAccent ? accentMaterial : wallMaterial}
            rotateUV={useAccent ? false : rotateUV}
            tileSize={useAccent ? 1.2 : 1.6}
          />
        );
      })}

      {sorted.map((op) => {
        const ow = op.width;
        const oh = op.vTop - op.vBottom;
        const cv = (op.vBottom + op.vTop) / 2;
        const frameT = 0.055;
        const frameD = thickness + 0.035;

        return (
          <group key={`frame-${op.id}`} position={[op.uCenter, cv, 0]}>
            {/* Outer dark PVC frame */}
            <mesh position={[-ow / 2 + frameT / 2, 0, 0]} material={trimMaterial} castShadow>
              <boxGeometry args={[frameT, oh, frameD]} />
            </mesh>
            <mesh position={[ow / 2 - frameT / 2, 0, 0]} material={trimMaterial} castShadow>
              <boxGeometry args={[frameT, oh, frameD]} />
            </mesh>
            <mesh position={[0, oh / 2 - frameT / 2, 0]} material={trimMaterial} castShadow>
              <boxGeometry args={[ow, frameT, frameD]} />
            </mesh>
            <mesh position={[0, -oh / 2 + frameT / 2, 0]} material={trimMaterial} castShadow>
              <boxGeometry args={[ow, frameT, frameD + 0.03]} />
            </mesh>

            {op.isMainDoor ? (
              <group ref={doorPivotRef} position={[-ow / 2 + frameT, -oh / 2 + frameT, 0]}>
                {/* Glazed PVC door leaf */}
                <group position={[(ow - frameT * 2) / 2, (oh - frameT * 2) / 2, 0]}>
                  <mesh position={[0, 0, 0]} material={glassMaterial}>
                    <boxGeometry args={[ow - frameT * 3.2, oh - frameT * 3.2, 0.022]} />
                  </mesh>
                  {/* Door stiles & rails */}
                  <mesh position={[-(ow - frameT * 2) / 2 + 0.035, 0, 0]} material={trimMaterial} castShadow>
                    <boxGeometry args={[0.07, oh - frameT * 2, 0.055]} />
                  </mesh>
                  <mesh position={[(ow - frameT * 2) / 2 - 0.035, 0, 0]} material={trimMaterial} castShadow>
                    <boxGeometry args={[0.07, oh - frameT * 2, 0.055]} />
                  </mesh>
                  <mesh position={[0, (oh - frameT * 2) / 2 - 0.035, 0]} material={trimMaterial} castShadow>
                    <boxGeometry args={[ow - frameT * 2, 0.07, 0.055]} />
                  </mesh>
                  <mesh position={[0, -(oh - frameT * 2) / 2 + 0.08, 0]} material={trimMaterial} castShadow>
                    <boxGeometry args={[ow - frameT * 2, 0.16, 0.055]} />
                  </mesh>
                  {/* Door handle */}
                  <mesh position={[(ow - frameT * 2) / 2 - 0.08, -0.05, 0.045]} material={trimMaterial}>
                    <boxGeometry args={[0.022, 0.18, 0.035]} />
                  </mesh>
                </group>
              </group>
            ) : (
              <mesh material={glassMaterial}>
                <boxGeometry args={[ow - frameT * 1.8, oh - frameT * 1.8, 0.024]} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

function SconceInstanceInner({
  position,
  rotationY,
  mood,
  hasArchLighting,
}: {
  position: [number, number, number];
  rotationY: number;
  mood: LightingMood;
  hasArchLighting: boolean;
}) {
  const gltf = useGLTF(withBase(MODEL_PATHS.wallSconce));
  const scene = useMemo(() => {
    const c = gltf.scene.clone(true);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        if (mesh.material && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat.name === 'LampGlow') {
            const m = mat.clone();
            const lit = hasArchLighting && mood !== 'day';
            m.emissiveIntensity = lit ? (mood === 'evening' ? 4.2 : 2.6) : 0.15;
            mesh.material = m;
          }
        }
      }
    });
    return c;
  }, [gltf.scene, mood, hasArchLighting]);

  const showLight = hasArchLighting && mood !== 'day';
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={scene} />
      {showLight && (
        <pointLight
          position={[0, 0, 0.14]}
          color="#FFB463"
          intensity={mood === 'evening' ? 1.85 : 0.9}
          distance={3.6}
          decay={2}
        />
      )}
    </group>
  );
}

function SconceInstance(props: Parameters<typeof SconceInstanceInner>[0]) {
  return (
    <Suspense fallback={null}>
      <SconceInstanceInner {...props} />
    </Suspense>
  );
}

function DeckChairProp({
  position,
  rotationY,
}: {
  position: [number, number, number];
  rotationY: number;
}) {
  const gltf = useGLTF(withBase(MODEL_PATHS.deckChair));
  const scene = useMemo(() => {
    const c = gltf.scene.clone(true);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).castShadow = true;
        (o as THREE.Mesh).receiveShadow = true;
      }
    });
    return c;
  }, [gltf.scene]);
  return <primitive object={scene} position={position} rotation={[0, rotationY, 0]} />;
}

function PlungeTubProp({
  position,
  mood,
  hasArchLighting,
}: {
  position: [number, number, number];
  mood: LightingMood;
  hasArchLighting: boolean;
}) {
  const gltf = useGLTF(withBase(MODEL_PATHS.plungeTub));
  const scene = useMemo(() => {
    const c = gltf.scene.clone(true);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat.name === 'TubWater') {
            const w = mat.clone();
            if (hasArchLighting && mood !== 'day') {
              w.emissive = new THREE.Color('#2E8BA6');
              w.emissiveIntensity = mood === 'evening' ? 0.65 : 0.3;
            }
            mesh.material = w;
          }
        }
      }
    });
    return c;
  }, [gltf.scene, mood, hasArchLighting]);

  const showWarm = hasArchLighting && mood !== 'day';
  return (
    <group position={position} rotation={[0, 0.18, 0]}>
      <primitive object={scene} />
      {showWarm && (
        <pointLight
          position={[0, 1.35, 0.2]}
          color="#7CD3EE"
          intensity={mood === 'evening' ? 1.4 : 0.7}
          distance={3.6}
          decay={2}
        />
      )}
    </group>
  );
}

function FoundationAndFirewood({
  model,
  foundationType,
  materials,
}: {
  model: SaunaModelSpec;
  foundationType: FoundationTypeId;
  materials: SaunaMaterialBundle;
}) {
  const pierCols = model.widthM >= 7.5 ? 4 : 3;
  const pierRows = model.depthM >= 5.0 ? 3 : 2;
  const hw = model.widthM / 2 - 0.22;
  const hd = model.depthM / 2 - 0.22;

  const piers = useMemo(() => {
    const list: [number, number][] = [];
    for (let ix = 0; ix < pierCols; ix++) {
      const tx = -hw + (ix / (pierCols - 1)) * (hw * 2);
      for (let iz = 0; iz < pierRows; iz++) {
        const tz = -hd + (iz / (pierRows - 1)) * (hd * 2);
        list.push([tx, tz]);
      }
    }
    return list;
  }, [pierCols, pierRows, hw, hd]);

  // Instanced stacked firewood logs when firewood_skirt is active
  const logMeshRef = useRef<THREE.InstancedMesh>(null);
  const logCapMeshRef = useRef<THREE.InstancedMesh>(null);
  const logGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.055, 0.058, 0.30, 7);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const capGeo = useMemo(() => {
    const g = new THREE.CircleGeometry(0.053, 7);
    return g;
  }, []);

  const logPlacements = useMemo(() => {
    if (foundationType !== 'firewood_skirt') return [];
    const items: { x: number; y: number; z: number; ry: number; s: number }[] = [];
    const frontZ = model.depthM / 2 - 0.11;
    const rightX = model.widthM / 2 - 0.11;
    let seed = 404;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    // Front edge logs (+Z)
    for (let row = 0; row < 3; row++) {
      const y = 0.095 + row * 0.095;
      for (let x = -model.widthM / 2 + 0.36; x <= model.widthM / 2 - 0.36; x += 0.125) {
        if (model.id === '7291485' && x > -2.85 && x < -1.15) continue;
        items.push({
          x: x + (rand() - 0.5) * 0.015,
          y,
          z: frontZ + (rand() - 0.5) * 0.018,
          ry: 0,
          s: 0.86 + rand() * 0.28,
        });
      }
    }
    // Right gable edge logs (+X)
    for (let row = 0; row < 3; row++) {
      const y = 0.095 + row * 0.095;
      for (let z = -model.depthM / 2 + 0.36; z <= model.depthM / 2 - 0.36; z += 0.125) {
        items.push({
          x: rightX + (rand() - 0.5) * 0.018,
          y,
          z: z + (rand() - 0.5) * 0.015,
          ry: Math.PI / 2,
          s: 0.86 + rand() * 0.28,
        });
      }
    }
    return items;
  }, [foundationType, model.widthM, model.depthM, model.id]);

  useLayoutEffect(() => {
    const inst = logMeshRef.current;
    const caps = logCapMeshRef.current;
    if (!inst || !caps || logPlacements.length === 0) return;
    const dummy = new THREE.Object3D();
    const dummyCap = new THREE.Object3D();
    logPlacements.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ry, 0);
      dummy.scale.set(p.s, p.s, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);

      const off = 0.152;
      dummyCap.position.set(
        p.x + (p.ry === 0 ? 0 : off),
        p.y,
        p.z + (p.ry === 0 ? off : 0),
      );
      dummyCap.rotation.set(0, p.ry, 0);
      dummyCap.scale.set(p.s, p.s, 1);
      dummyCap.updateMatrix();
      caps.setMatrixAt(idx, dummyCap.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    caps.computeBoundingSphere();
  }, [logPlacements, foundationType]);

  useEffect(() => {
    return () => {
      logGeo.dispose();
      capGeo.dispose();
    };
  }, [logGeo, capGeo]);

  return (
    <group>
      {/* Base foundation piers */}
      {piers.map(([px, pz], idx) => (
        <mesh
          key={`pier-${idx}`}
          position={[px, 0.19, pz]}
          material={foundationType === 'screw_piles' ? materials.trimMetal : materials.concrete}
          castShadow
          receiveShadow
        >
          {foundationType === 'screw_piles' ? (
            <cylinderGeometry args={[0.075, 0.075, 0.32, 10]} />
          ) : (
            <boxGeometry args={[0.24, 0.32, 0.24]} />
          )}
        </mesh>
      ))}

      {/* Heavy timber chassis rim */}
      <mesh position={[0, 0.42, 0]} material={materials.darkWood} castShadow receiveShadow>
        <boxGeometry args={[model.widthM - 0.06, 0.16, model.depthM - 0.06]} />
      </mesh>

      {/* Optional stacked firewood skirting */}
      {foundationType === 'firewood_skirt' && logPlacements.length > 0 && (
        <>
          <instancedMesh
            key={`logs-bark-${logPlacements.length}`}
            ref={logMeshRef}
            args={[logGeo, undefined, logPlacements.length]}
            material={materials.firewoodBark}
            frustumCulled={false}
            castShadow
            receiveShadow
          />
          <instancedMesh
            key={`logs-caps-${logPlacements.length}`}
            ref={logCapMeshRef}
            args={[capGeo, undefined, logPlacements.length]}
            material={materials.firewoodCut}
            frustumCulled={false}
            receiveShadow
          />
        </>
      )}
    </group>
  );
}

function SmokeAndSteam({
  showChimneySmoke,
  chimneyPos,
  showTubSteam,
  tubPos,
  enabled,
}: {
  showChimneySmoke: boolean;
  chimneyPos: [number, number, number];
  showTubSteam: boolean;
  tubPos: [number, number, number];
  enabled: boolean;
}) {
  const spriteTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(245,248,252,0.52)');
      grad.addColorStop(0.5, 'rgba(230,236,244,0.22)');
      grad.addColorStop(1, 'rgba(230,236,244,0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }, []);

  useEffect(() => () => spriteTex?.dispose(), [spriteTex]);

  const smokeRefs = useRef<(THREE.Sprite | null)[]>([]);
  const steamRefs = useRef<(THREE.Sprite | null)[]>([]);

  useFrame(({ clock }) => {
    if (!enabled) return;
    const t = clock.elapsedTime;
    if (showChimneySmoke) {
      for (let i = 0; i < 6; i++) {
        const sp = smokeRefs.current[i];
        if (!sp) continue;
        const phase = (t * 0.28 + i / 6) % 1;
        sp.position.set(
          chimneyPos[0] + phase * 0.45 + Math.sin(t * 1.4 + i) * 0.08,
          chimneyPos[1] + 0.15 + phase * 1.9,
          chimneyPos[2] - phase * 0.25,
        );
        const s = 0.28 + phase * 0.85;
        sp.scale.set(s, s, 1);
        (sp.material as THREE.SpriteMaterial).opacity = Math.sin(phase * Math.PI) * 0.36;
      }
    }
    if (showTubSteam) {
      for (let i = 0; i < 5; i++) {
        const sp = steamRefs.current[i];
        if (!sp) continue;
        const phase = (t * 0.22 + i / 5) % 1;
        sp.position.set(
          tubPos[0] + Math.sin(t * 0.9 + i * 1.7) * 0.35,
          tubPos[1] + 0.92 + phase * 0.85,
          tubPos[2] + Math.cos(t * 0.8 + i * 1.3) * 0.35,
        );
        const s = 0.55 + phase * 0.75;
        sp.scale.set(s, s, 1);
        (sp.material as THREE.SpriteMaterial).opacity = Math.sin(phase * Math.PI) * 0.28;
      }
    }
  });

  if (!enabled || !spriteTex) return null;

  return (
    <group>
      {showChimneySmoke &&
        Array.from({ length: 6 }).map((_, i) => (
          <sprite
            key={`smoke-${i}`}
            ref={(el) => {
              smokeRefs.current[i] = el;
            }}
          >
            <spriteMaterial map={spriteTex} transparent depthWrite={false} opacity={0.25} />
          </sprite>
        ))}
      {showTubSteam &&
        Array.from({ length: 5 }).map((_, i) => (
          <sprite
            key={`steam-${i}`}
            ref={(el) => {
              steamRefs.current[i] = el;
            }}
          >
            <spriteMaterial map={spriteTex} transparent depthWrite={false} opacity={0.22} />
          </sprite>
        ))}
    </group>
  );
}

export function SaunaArchitecture({
  model,
  materials,
  claddingOrientation,
  facadeFinish,
  stoveType,
  foundationType,
  hasPlungeTub,
  hasArchLighting,
  hasPergola,
  roofCutaway,
  doorsOpen,
  mood,
  graphicsPreset,
}: {
  model: SaunaModelSpec;
  materials: SaunaMaterialBundle;
  claddingOrientation: CladdingOrientation;
  facadeFinish: string;
  stoveType: StoveTypeId;
  foundationType: FoundationTypeId;
  hasPlungeTub: boolean;
  hasArchLighting: boolean;
  hasPergola: boolean;
  roofCutaway: boolean;
  doorsOpen: boolean;
  mood: LightingMood;
  graphicsPreset: GraphicsPreset;
}) {
  const layout = useMemo(() => getInteriorLayout(model), [model]);
  const rotateUV = claddingOrientation === 'vertical';
  const isCombo = facadeFinish === 'combo_cedar_metal';
  const floorY = 0.50;
  const wallH = model.wallHeightM;
  const hw = model.widthM / 2;
  const hd = model.depthM / 2;

  const roofGroupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (roofGroupRef.current) {
      const targetY = roofCutaway ? 2.55 : 0;
      roofGroupRef.current.position.y = THREE.MathUtils.lerp(
        roofGroupRef.current.position.y,
        targetY,
        Math.min(1, delta * 5.5),
      );
      roofGroupRef.current.visible = roofGroupRef.current.position.y < 2.42;
    }
  });

  // Determine where plunge tub sits cleanly on the plot/terrace
  const tubPosition: [number, number, number] =
    model.id === '7724257'
      ? [-2.68, 0.50, 0.02] // inside left pergola deck!
      : [-hw - 1.35, 0.04, 0.25]; // beside terrace on gravel/deck pad

  const stoveSpec = STOVE_OPTIONS.find((s) => s.id === stoveType) ?? STOVE_OPTIONS[0];
  const chimneyX = layout.steamZone.stovePos[0];
  const chimneyZ = layout.steamZone.stovePos[2];
  const chimneyTopY =
    model.roofType === 'gable'
      ? floorY + wallH + model.gablePitchM + 0.65
      : floorY + wallH + 0.72;

  // Gable axis: 7353288 has gable facing +Z (ridge along Z); 7291485 has gable facing +X (ridge along X)
  const gableAxis: 'z' | 'x' = model.id === '7353288' ? 'z' : 'x';

  // Build triangular gable pediment geometries
  const gableTriGeo = useMemo(() => {
    if (model.roofType !== 'gable') return null;
    const span = gableAxis === 'z' ? model.widthM : model.depthM;
    const hs = span / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hs, 0);
    shape.lineTo(hs, 0);
    shape.lineTo(0, model.gablePitchM);
    shape.closePath();

    // If 7291485 (+X gable), we make clean wall above rectangular window OR full triangle;
    // angled windows sit inside lower wall + gable cutout!
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
    geo.translate(0, 0, -0.08);
    applyPlanarShapeUVs(geo, 1.6, rotateUV);
    return geo;
  }, [model.roofType, model.widthM, model.depthM, model.gablePitchM, gableAxis, rotateUV]);

  useEffect(() => () => gableTriGeo?.dispose(), [gableTriGeo]);

  // Gable roof slope dimensions
  const gableSlopeGeometry = useMemo(() => {
    if (model.roofType !== 'gable') return null;
    const ridgeLen = (gableAxis === 'z' ? model.depthM : model.widthM) + 0.65;
    const run = (gableAxis === 'z' ? model.widthM : model.depthM) / 2 + 0.28;
    const rise = model.gablePitchM * (run / ((gableAxis === 'z' ? model.widthM : model.depthM) / 2));
    const slopeLen = Math.hypot(run, rise);
    const angle = Math.atan2(model.gablePitchM, (gableAxis === 'z' ? model.widthM : model.depthM) / 2);

    const g =
      gableAxis === 'z'
        ? new THREE.BoxGeometry(slopeLen, 0.07, ridgeLen)
        : new THREE.BoxGeometry(ridgeLen, 0.07, slopeLen);
    applyWorldBoxUVs(g, 1.4, false);
    return { g, ridgeLen, run, rise, slopeLen, angle };
  }, [model.roofType, model.widthM, model.depthM, model.gablePitchM, gableAxis]);

  useEffect(() => () => gableSlopeGeometry?.g.dispose(), [gableSlopeGeometry]);

  // Exterior wall configurations per model
  const cabinW = layout.cabinXMax - layout.cabinXMin;
  const cabinCenterX = (layout.cabinXMin + layout.cabinXMax) / 2;
  const cabinD = layout.cabinZMax - layout.cabinZMin;
  const cabinCenterZ = (layout.cabinZMin + layout.cabinZMax) / 2;

  const frontOpenings: WallOpening[] = useMemo(() => {
    switch (model.id) {
      case '7068511':
        // Front wall of enclosed cabin x ∈ [-0.75, +3.0] -> width 3.75m
        return [
          { id: 'f-win', uCenter: 0.72, width: 1.55, vBottom: 0.35, vTop: 2.15 },
        ];
      case '6909223':
        // Front wall facing veranda (z = +0.65)
        return [
          { id: 'f-door', uCenter: 1.05, width: 0.92, vBottom: 0.02, vTop: 2.15, isMainDoor: true },
          { id: 'f-win', uCenter: 2.38, width: 1.15, vBottom: 0.75, vTop: 2.15 },
        ];
      case '7724257':
        // Cabin width 5.25m (x ∈ [-1.25, +4.0], center 1.375)
        return [
          { id: 'f-door', uCenter: -1.42, width: 0.96, vBottom: 0.02, vTop: 2.20, isMainDoor: true },
          { id: 'f-win', uCenter: -0.25, width: 1.05, vBottom: 0.18, vTop: 2.20 },
        ];
      case '7541392':
        // Full 8m front wall: big portal + door in cedar bay, accent metal on right
        return [
          { id: 'f-win1', uCenter: -1.65, width: 1.95, vBottom: 0.16, vTop: 2.20 },
          { id: 'f-door', uCenter: -0.05, width: 0.96, vBottom: 0.02, vTop: 2.20, isMainDoor: true },
        ];
      case '7353288':
        // 6m wide front wall with 2 glazed doors on left + huge 2.1m panoramic window on right
        return [
          { id: 'f-door1', uCenter: -2.05, width: 0.88, vBottom: 0.02, vTop: 2.15, isMainDoor: true },
          { id: 'f-door2', uCenter: -1.00, width: 0.88, vBottom: 0.02, vTop: 2.15 },
          { id: 'f-win', uCenter: 1.32, width: 2.20, vBottom: 0.16, vTop: 2.15 },
        ];
      case '7291485':
      default:
        // 8m front wall: left porch door + adjacent big window
        return [
          { id: 'f-door', uCenter: -2.35, width: 0.94, vBottom: 0.02, vTop: 2.18, isMainDoor: true },
          { id: 'f-win', uCenter: -0.85, width: 1.55, vBottom: 0.22, vTop: 2.18 },
        ];
    }
  }, [model.id]);

  const rightOpenings: WallOpening[] = useMemo(() => {
    switch (model.id) {
      case '7068511':
        return [{ id: 'r-pano', uCenter: 0, width: 1.95, vBottom: 0.18, vTop: 2.18 }];
      case '7353288':
        return [
          { id: 'r-tall1', uCenter: -1.45, width: 0.65, vBottom: 0.25, vTop: 2.10 },
          { id: 'r-tall2', uCenter: 0.0, width: 0.65, vBottom: 0.25, vTop: 2.10 },
          { id: 'r-tall3', uCenter: 1.45, width: 0.65, vBottom: 0.25, vTop: 2.10 },
        ];
      case '7291485':
        // Twin tall panoramic windows on +X gable end
        return [
          { id: 'r-pano1', uCenter: -1.35, width: 2.15, vBottom: 0.18, vTop: 2.26 },
          { id: 'r-pano2', uCenter: 1.35, width: 2.15, vBottom: 0.18, vTop: 2.26 },
        ];
      default:
        return [];
    }
  }, [model.id]);

  const leftCabinOpenings: WallOpening[] = useMemo(() => {
    if (model.id === '7068511') {
      // Main glazed door facing left onto the recessed covered terrace
      return [{ id: 'l-door', uCenter: 0.25, width: 0.94, vBottom: 0.02, vTop: 2.18, isMainDoor: true }];
    }
    return [];
  }, [model.id]);

  const rearOpenings: WallOpening[] = useMemo(() => {
    if (model.id === '7068511' || model.id === '7724257' || model.id === '7541392') {
      return [{ id: 'b-vent', uCenter: 0.2, width: 0.62, vBottom: 1.35, vTop: 1.90 }];
    }
    return [{ id: 'b-win', uCenter: -1.4, width: 1.45, vBottom: 0.35, vTop: 2.05 }];
  }, [model.id]);

  // Wall sconce placements per model
  const sconces: { pos: [number, number, number]; rotY: number }[] = useMemo(() => {
    switch (model.id) {
      case '7068511':
        return [{ pos: [-0.84, floorY + 1.65, 0.92], rotY: -Math.PI / 2 }];
      case '6909223':
        return [{ pos: [0.35, floorY + 1.68, 0.74], rotY: 0 }];
      case '7724257':
        return [
          { pos: [-0.72, floorY + 1.65, hd + 0.08], rotY: 0 },
          { pos: [0.55, floorY + 1.65, hd + 0.08], rotY: 0 },
          { pos: [1.95, floorY + 1.65, hd + 0.08], rotY: 0 },
        ];
      case '7541392':
        return [
          { pos: [-2.95, floorY + 1.65, hd + 0.08], rotY: 0 },
          { pos: [2.75, floorY + 1.65, hd + 0.08], rotY: 0 },
        ];
      case '7353288':
        return [
          { pos: [-2.68, floorY + 1.55, hd + 0.08], rotY: 0 },
          { pos: [-1.52, floorY + 1.55, hd + 0.08], rotY: 0 },
          { pos: [-0.35, floorY + 1.55, hd + 0.08], rotY: 0 },
          { pos: [hw + 0.08, floorY + 1.55, 0.72], rotY: Math.PI / 2 },
          { pos: [hw + 0.08, floorY + 1.55, -0.72], rotY: Math.PI / 2 },
        ];
      case '7291485':
      default:
        return [
          { pos: [-3.15, floorY + 1.68, hd + 0.08], rotY: 0 },
          { pos: [hw + 0.08, floorY + 1.68, 2.68], rotY: Math.PI / 2 },
          { pos: [hw + 0.08, floorY + 1.68, -2.68], rotY: Math.PI / 2 },
        ];
    }
  }, [model.id, floorY, hd, hw]);

  // Recessed porch/veranda deck spans
  const deckLength = model.widthM + (model.id === '7068511' ? 0.04 : 0.08);

  return (
    <group>
      {/* Foundation piers + optional firewood skirting */}
      <FoundationAndFirewood model={model} foundationType={foundationType} materials={materials} />

      {/* Main Sauna Floor Deck Platform */}
      <mesh position={[0, 0.485, 0]} material={materials.deckWood} castShadow receiveShadow>
        <boxGeometry args={[deckLength, 0.035, model.depthM + 0.04]} />
      </mesh>

      {/* Entrance Timber Steps matching each model */}
      {model.id === '7068511' && (
        <group position={[-1.88, 0, hd + 0.34]}>
          <mesh position={[0, 0.30, -0.14]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[2.15, 0.05, 0.34]} />
          </mesh>
          <mesh position={[0, 0.14, 0.16]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[2.15, 0.05, 0.34]} />
          </mesh>
        </group>
      )}
      {model.id === '6909223' && (
        <group position={[1.05, 0, hd + 0.34]}>
          <mesh position={[0, 0.30, -0.14]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[1.65, 0.05, 0.34]} />
          </mesh>
          <mesh position={[0, 0.14, 0.16]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[1.65, 0.05, 0.34]} />
          </mesh>
        </group>
      )}
      {(model.id === '7724257' || model.id === '7541392' || model.id === '7353288') && (
        <group position={[model.id === '7724257' ? -0.15 : model.id === '7353288' ? -1.55 : -0.1, 0, hd + 0.34]}>
          <mesh position={[0, 0.30, -0.14]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[2.25, 0.05, 0.36]} />
          </mesh>
          <mesh position={[0, 0.14, 0.18]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[2.25, 0.05, 0.36]} />
          </mesh>
        </group>
      )}
      {model.id === '7291485' && (
        <group position={[-2.05, 0, hd + 0.58]}>
          {/* Raised landing porch + 2 wide steps + dark railings */}
          <mesh position={[0, 0.46, -0.22]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.06, 0.78]} />
          </mesh>
          <mesh position={[0, 0.28, 0.28]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.05, 0.34]} />
          </mesh>
          <mesh position={[0, 0.12, 0.58]} material={materials.deckWood} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.05, 0.34]} />
          </mesh>
          {[-0.88, 0.88].map((rx, idx) => (
            <group key={`rail-${idx}`} position={[rx, 0.46, -0.22]}>
              <mesh position={[0, 0.45, -0.32]} material={materials.trimMetal} castShadow>
                <boxGeometry args={[0.045, 0.9, 0.045]} />
              </mesh>
              <mesh position={[0, 0.45, 0.32]} material={materials.trimMetal} castShadow>
                <boxGeometry args={[0.045, 0.9, 0.045]} />
              </mesh>
              <mesh position={[0, 0.90, 0]} material={materials.deckWood} castShadow>
                <boxGeometry args={[0.075, 0.045, 0.72]} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Main Exterior Cabin Walls with Parametric Openings */}
      <group position={[0, floorY, 0]}>
        {/* Front (+Z) wall */}
        <WallWithOpenings
          position={[cabinCenterX, 0, layout.cabinZMax - 0.08]}
          length={cabinW}
          height={wallH}
          openings={frontOpenings}
          wallMaterial={materials.exteriorCladding}
          accentMaterial={isCombo ? materials.comboMetalCladding : undefined}
          accentStartU={isCombo ? cabinW / 2 - 2.35 : undefined}
          trimMaterial={materials.trimMetal}
          glassMaterial={materials.glass}
          rotateUV={rotateUV}
          doorsOpen={doorsOpen}
        />

        {/* Rear (-Z) wall */}
        <WallWithOpenings
          position={[cabinCenterX, 0, layout.cabinZMin + 0.08]}
          length={cabinW}
          height={wallH}
          openings={rearOpenings}
          wallMaterial={materials.exteriorCladding}
          accentMaterial={isCombo ? materials.comboMetalCladding : undefined}
          accentStartU={isCombo ? cabinW / 2 - 2.35 : undefined}
          trimMaterial={materials.trimMetal}
          glassMaterial={materials.glass}
          rotateUV={rotateUV}
          doorsOpen={false}
        />

        {/* Right (+X) wall */}
        <WallWithOpenings
          position={[layout.cabinXMax - 0.08, 0, cabinCenterZ]}
          rotationY={Math.PI / 2}
          length={cabinD}
          height={wallH}
          openings={rightOpenings}
          wallMaterial={isCombo ? materials.comboMetalCladding : materials.exteriorCladding}
          trimMaterial={materials.trimMetal}
          glassMaterial={materials.glass}
          rotateUV={isCombo ? false : rotateUV}
          doorsOpen={false}
        />

        {/* Left (-X) wall */}
        <WallWithOpenings
          position={[layout.cabinXMin + 0.08, 0, cabinCenterZ]}
          rotationY={Math.PI / 2}
          length={cabinD}
          height={wallH}
          openings={leftCabinOpenings}
          wallMaterial={materials.exteriorCladding}
          trimMaterial={materials.trimMetal}
          glassMaterial={materials.glass}
          rotateUV={rotateUV}
          doorsOpen={doorsOpen}
        />

        {/* 7068511 recessed terrace back wall & corner post */}
        {model.id === '7068511' && (
          <>
            <WallSegmentBox
              position={[-1.875, wallH / 2, -hd + 0.08]}
              size={[2.25, wallH, 0.16]}
              material={materials.exteriorCladding}
              rotateUV={rotateUV}
            />
            <mesh position={[-hw + 0.08, wallH / 2, hd - 0.08]} material={materials.exteriorCladding} castShadow>
              <boxGeometry args={[0.16, wallH, 0.16]} />
            </mesh>
          </>
        )}

        {/* 6909223 full front veranda steel posts + 2 deck chairs */}
        {model.id === '6909223' && (
          <>
            {[-hw + 0.08, 0.1, hw - 0.08].map((px, i) => (
              <mesh key={`vpost-${i}`} position={[px, wallH / 2, hd - 0.08]} material={materials.trimMetal} castShadow>
                <boxGeometry args={[0.09, wallH, 0.09]} />
              </mesh>
            ))}
            <Suspense fallback={null}>
              <DeckChairProp position={[-2.25, 0, 1.05]} rotationY={0.12} />
              <DeckChairProp position={[-1.25, 0, 1.05]} rotationY={-0.06} />
            </Suspense>
          </>
        )}

        {/* 7068511 terrace deck chairs */}
        {model.id === '7068511' && (
          <Suspense fallback={null}>
            <DeckChairProp position={[-2.25, 0, 0.15]} rotationY={0.25} />
            <DeckChairProp position={[-1.55, 0, -0.15]} rotationY={-0.18} />
          </Suspense>
        )}

        {/* Dark vertical corner trim pilasters (authentic Modul S look) */}
        {[
          [hw - 0.02, hd - 0.02],
          [-hw + 0.02, hd - 0.02],
          [hw - 0.02, -hd + 0.02],
          [-hw + 0.02, -hd + 0.02],
        ].map(([cx, cz], i) => (
          <mesh key={`pil-${i}`} position={[cx, wallH / 2, cz]} material={materials.trimMetal} castShadow>
            <boxGeometry args={[0.08, wallH, 0.08]} />
          </mesh>
        ))}

        {/* Gable Triangular Wall Pediments when gable roof */}
        {model.roofType === 'gable' && gableTriGeo && (
          <>
            {gableAxis === 'z' ? (
              <>
                <mesh position={[0, wallH, hd - 0.08]} geometry={gableTriGeo} material={materials.exteriorCladding} castShadow receiveShadow />
                <mesh position={[0, wallH, -hd + 0.08]} geometry={gableTriGeo} material={materials.exteriorCladding} castShadow receiveShadow />
                {/* Signature central dark pillar on 7353288 front facade */}
                <mesh position={[-0.25, wallH / 2 + model.gablePitchM * 0.45, hd + 0.02]} material={materials.trimMetal} castShadow>
                  <boxGeometry args={[0.14, wallH + model.gablePitchM * 0.9, 0.14]} />
                </mesh>
              </>
            ) : (
              <>
                <mesh
                  position={[hw - 0.08, wallH, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                  geometry={gableTriGeo}
                  material={isCombo ? materials.comboMetalCladding : materials.exteriorCladding}
                  castShadow
                  receiveShadow
                />
                <mesh
                  position={[-hw + 0.08, wallH, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                  geometry={gableTriGeo}
                  material={materials.exteriorCladding}
                  castShadow
                  receiveShadow
                />
              </>
            )}
          </>
        )}

        {/* Optional Horizontal Slatted Privacy Screen & Open Pergola (7068511, 7724257, or toggled) */}
        {hasPergola && (
          <group>
            {/* Left privacy slatted screen */}
            {Array.from({ length: 13 }).map((_, idx) => (
              <mesh
                key={`slat-l-${idx}`}
                position={[-hw + 0.05, 0.35 + idx * 0.165, 0]}
                material={materials.trimMetal}
                castShadow
              >
                <boxGeometry args={[0.04, 0.065, model.depthM - 0.2]} />
              </mesh>
            ))}
            {/* Open pergola overhead rafters for 7724257 left tub bay */}
            {model.id === '7724257' && (
              <group position={[-2.62, wallH + 0.06, 0]}>
                {/* Pergola perimeter beams */}
                <mesh position={[0, 0, hd - 0.06]} material={materials.trimMetal} castShadow>
                  <boxGeometry args={[2.75, 0.14, 0.10]} />
                </mesh>
                <mesh position={[0, 0, -hd + 0.06]} material={materials.trimMetal} castShadow>
                  <boxGeometry args={[2.75, 0.14, 0.10]} />
                </mesh>
                <mesh position={[-1.35, 0, 0]} material={materials.trimMetal} castShadow>
                  <boxGeometry args={[0.10, 0.14, model.depthM]} />
                </mesh>
                <mesh position={[-1.35, -wallH / 2, hd - 0.06]} material={materials.trimMetal} castShadow>
                  <boxGeometry args={[0.10, wallH, 0.10]} />
                </mesh>
                {/* Open slats across pergola roof */}
                {Array.from({ length: 9 }).map((_, ri) => (
                  <mesh key={`perg-${ri}`} position={[-1.2 + ri * 0.31, 0.02, 0]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[0.05, 0.10, model.depthM - 0.12]} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        )}
      </group>

      {/* Architectural Up-Down Wall Sconces */}
      {sconces.map((sc, idx) => (
        <SconceInstance
          key={`sc-${idx}`}
          position={sc.pos}
          rotationY={sc.rotY}
          mood={mood}
          hasArchLighting={hasArchLighting}
        />
      ))}

      {/* Furako Plunge Tub */}
      {hasPlungeTub && (
        <Suspense fallback={null}>
          <PlungeTubProp position={tubPosition} mood={mood} hasArchLighting={hasArchLighting} />
        </Suspense>
      )}

      {/* Sauna Interior (Rooms, Alder Benches, Stove, Bucket, Shower, Lounge Sofa) */}
      <SaunaInterior
        model={model}
        materials={materials}
        stoveType={stoveType}
        doorsOpen={doorsOpen}
        hasArchLighting={hasArchLighting}
        mood={mood}
      />

      {/* Animated Roof Assembly (slides up & fades cleanly when roofCutaway is toggled!) */}
      <group ref={roofGroupRef}>
        {model.roofType === 'flat' ? (
          <group position={[0, floorY + wallH, 0]}>
            {/* Flat roof fascia frame */}
            {(() => {
              const rW = model.id === '7724257' ? model.widthM - 2.75 : model.widthM + 0.12;
              const rX = model.id === '7724257' ? 1.375 : 0;
              const rD = model.depthM + 0.14;
              return (
                <group position={[rX, 0, 0]}>
                  {/* Soffit timber underside */}
                  <mesh position={[0, 0.01, 0]} material={materials.interiorLoungeWood} receiveShadow>
                    <boxGeometry args={[rW - 0.08, 0.03, rD - 0.08]} />
                  </mesh>
                  {/* Profiled metal roof pan */}
                  <mesh position={[0, 0.12, 0]} material={materials.roofMetal} castShadow receiveShadow>
                    <boxGeometry args={[rW - 0.08, 0.05, rD - 0.08]} />
                  </mesh>
                  {/* Dark parapet fascia trim */}
                  <mesh position={[0, 0.11, rD / 2 - 0.03]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[rW, 0.22, 0.06]} />
                  </mesh>
                  <mesh position={[0, 0.11, -rD / 2 + 0.03]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[rW, 0.22, 0.06]} />
                  </mesh>
                  <mesh position={[-rW / 2 + 0.03, 0.11, 0]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[0.06, 0.22, rD]} />
                  </mesh>
                  <mesh position={[rW / 2 - 0.03, 0.11, 0]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[0.06, 0.22, rD]} />
                  </mesh>
                  {/* Soffit LED downlights on terrace overhang */}
                  {hasArchLighting && (
                    <>
                      <mesh position={[-rW * 0.28, -0.008, rD * 0.34]} material={materials.ledEmissive}>
                        <cylinderGeometry args={[0.045, 0.045, 0.01, 12]} />
                      </mesh>
                      <mesh position={[rW * 0.22, -0.008, rD * 0.34]} material={materials.ledEmissive}>
                        <cylinderGeometry args={[0.045, 0.045, 0.01, 12]} />
                      </mesh>
                    </>
                  )}
                </group>
              );
            })()}
          </group>
        ) : (
          gableSlopeGeometry && (
            <group position={[0, floorY + wallH, 0]}>
              {gableAxis === 'z' ? (
                <>
                  {/* Left & Right pitched roof slopes (ridge along Z) */}
                  <mesh
                    position={[-gableSlopeGeometry.run / 2, model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04, 0]}
                    rotation={[0, 0, gableSlopeGeometry.angle]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  <mesh
                    position={[gableSlopeGeometry.run / 2, model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04, 0]}
                    rotation={[0, 0, -gableSlopeGeometry.angle]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  {/* Ridge cap */}
                  <mesh position={[0, model.gablePitchM + 0.075, 0]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[0.16, 0.06, gableSlopeGeometry.ridgeLen + 0.02]} />
                  </mesh>
                  {/* Side eave gutters & downspouts */}
                  {[-hw - 0.22, hw + 0.22].map((gx, gi) => (
                    <group key={`gutter-z-${gi}`}>
                      <mesh position={[gx, model.gablePitchM - gableSlopeGeometry.rise + 0.01, 0]} material={materials.trimMetal} castShadow>
                        <boxGeometry args={[0.08, 0.065, gableSlopeGeometry.ridgeLen]} />
                      </mesh>
                      <mesh position={[gx * 0.94, -wallH / 2, hd - 0.16]} material={materials.trimMetal} castShadow>
                        <cylinderGeometry args={[0.036, 0.036, wallH, 10]} />
                      </mesh>
                    </group>
                  ))}
                </>
              ) : (
                <>
                  {/* Front & Rear pitched roof slopes (ridge along X, matching 7291485) */}
                  <mesh
                    position={[0, model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04, gableSlopeGeometry.run / 2]}
                    rotation={[gableSlopeGeometry.angle, 0, 0]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  <mesh
                    position={[0, model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04, -gableSlopeGeometry.run / 2]}
                    rotation={[-gableSlopeGeometry.angle, 0, 0]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  {/* Ridge cap */}
                  <mesh position={[0, model.gablePitchM + 0.075, 0]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[gableSlopeGeometry.ridgeLen + 0.02, 0.06, 0.16]} />
                  </mesh>
                  {/* Eave gutters & front corner downspout */}
                  {[-hd - 0.22, hd + 0.22].map((gz, gi) => (
                    <mesh key={`gutter-x-${gi}`} position={[0, model.gablePitchM - gableSlopeGeometry.rise + 0.01, gz]} material={materials.trimMetal} castShadow>
                      <boxGeometry args={[gableSlopeGeometry.ridgeLen, 0.065, 0.08]} />
                    </mesh>
                  ))}
                  <mesh position={[hw - 0.14, -wallH / 2, hd + 0.12]} material={materials.trimMetal} castShadow>
                    <cylinderGeometry args={[0.038, 0.038, wallH, 10]} />
                  </mesh>
                </>
              )}
            </group>
          )
        )}

        {/* Exterior Insulated Black Chimney + Rain Cap */}
        {stoveSpec.hasChimney && (
          <group position={[chimneyX, chimneyTopY, chimneyZ]}>
            <mesh position={[0, -0.35, 0]} material={materials.trimMetal} castShadow>
              <cylinderGeometry args={[0.095, 0.095, 0.95, 16]} />
            </mesh>
            {/* Conical rain cap */}
            <mesh position={[0, 0.18, 0]} material={materials.trimMetal} castShadow>
              <coneGeometry args={[0.17, 0.09, 16]} />
            </mesh>
          </group>
        )}
      </group>

      {/* Subtle atmospheric chimney smoke & hot tub steam */}
      <SmokeAndSteam
        showChimneySmoke={stoveSpec.hasChimney && !roofCutaway}
        chimneyPos={[chimneyX, chimneyTopY + 0.25, chimneyZ]}
        showTubSteam={hasPlungeTub}
        tubPos={tubPosition}
        enabled={graphicsPreset !== 'eco'}
      />
    </group>
  );
}
