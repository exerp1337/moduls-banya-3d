import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getBlueprint, type ExteriorOpeningSpec, type WallSide } from '@/config/floorplans';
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
import { SaunaInterior } from './SaunaInterior';

interface WallOpening {
  id: string;
  uCenter: number;
  width: number;
  vBottom: number;
  vTop: number;
  isMainDoor?: boolean;
  isAuxDoor?: boolean;
}

function applyPlanarShapeUVs(
  geo: THREE.BufferGeometry,
  metersPerTile = 1.6,
  verticalPlanks = true,
): void {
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
  thickness = 0.25,
  openings,
  wallMaterial,
  accentMaterial,
  trimMaterial,
  glassMaterial,
  rotateUV,
  doorsOpen,
  accentSpanU,
  exteriorZSign = 1,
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
  accentSpanU?: [number, number];
  exteriorZSign?: 1 | -1;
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

        // Render full wall body in wood so interior rooms never turn into dark metal;
        // render RAL 7024 corrugated metal only as an exterior facade veneer sheet.
        const a0 = accentMaterial && accentSpanU ? Math.max(p.u0, accentSpanU[0]) : 0;
        const a1 = accentMaterial && accentSpanU ? Math.min(p.u1, accentSpanU[1]) : 0;
        const hasVeneer = Boolean(accentMaterial && accentSpanU && a1 - a0 > 0.02);

        return (
          <group key={p.key}>
            <WallSegmentBox
              position={[cu, cv, 0]}
              size={[w, h, thickness]}
              material={wallMaterial}
              rotateUV={rotateUV}
            />
            {hasVeneer && accentMaterial && (
              <WallSegmentBox
                position={[(a0 + a1) / 2, cv, exteriorZSign * (thickness / 2 + 0.007)]}
                size={[a1 - a0, h, 0.018]}
                material={accentMaterial}
                rotateUV={false}
                tileSize={1.2}
              />
            )}
          </group>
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
                <group position={[(ow - frameT * 2) / 2, (oh - frameT * 2) / 2, 0]}>
                  <mesh position={[0, 0, 0]} material={glassMaterial}>
                    <boxGeometry args={[ow - frameT * 3.2, oh - frameT * 3.2, 0.022]} />
                  </mesh>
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

function boostPropAnisotropy(mesh: THREE.Mesh): THREE.MeshStandardMaterial | null {
  if (!mesh.material || Array.isArray(mesh.material)) return null;
  const mat = mesh.material as THREE.MeshStandardMaterial;
  if (mat.map && mat.map.anisotropy < 8) {
    mat.map.anisotropy = 8;
    mat.map.needsUpdate = true;
  }
  return mat;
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
  const lampGlowsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  const scene = useMemo(() => {
    const glows: THREE.MeshStandardMaterial[] = [];
    const c = gltf.scene.clone(true);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        const mat = boostPropAnisotropy(mesh);
        if (mat && mat.name === 'LampGlow') {
          const m = mat.clone();
          glows.push(m);
          mesh.material = m;
        }
      }
    });
    lampGlowsRef.current = glows;
    return c;
  }, [gltf.scene]);

  useEffect(() => {
    const lit = hasArchLighting && mood !== 'day';
    const intensity = lit ? (mood === 'evening' ? 4.2 : 2.6) : 0.15;
    lampGlowsRef.current.forEach((m) => {
      m.emissiveIntensity = intensity;
    });
  }, [mood, hasArchLighting]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={scene} />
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
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        boostPropAnisotropy(mesh);
      }
    });
    return c;
  }, [gltf.scene]);
  return <primitive object={scene} position={position} rotation={[0, rotationY, 0]} />;
}

function PlungeTubProp({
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
  const gltf = useGLTF(withBase(MODEL_PATHS.plungeTub));
  const waterMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  const scene = useMemo(() => {
    const waters: THREE.MeshStandardMaterial[] = [];
    const c = gltf.scene.clone(true);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = boostPropAnisotropy(mesh);
        if (mat && mat.name === 'TubWater') {
          const w = mat.clone();
          waters.push(w);
          mesh.material = w;
        }
      }
    });
    waterMatsRef.current = waters;
    return c;
  }, [gltf.scene]);

  useEffect(() => {
    const lit = hasArchLighting && mood !== 'day';
    waterMatsRef.current.forEach((w) => {
      if (lit) {
        w.emissive.set('#2E8BA6');
        w.emissiveIntensity = mood === 'evening' ? 0.65 : 0.3;
      } else {
        w.emissive.set('#000000');
        w.emissiveIntensity = 0;
      }
    });
  }, [mood, hasArchLighting]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={scene} />
    </group>
  );
}

function FoundationAndFirewood({
  model,
  foundationType,
  materials,
  totalDepthZ,
  totalCenterZ,
}: {
  model: SaunaModelSpec;
  foundationType: FoundationTypeId;
  materials: SaunaMaterialBundle;
  totalDepthZ: number;
  totalCenterZ: number;
}) {
  const pierCols = model.widthM >= 7.5 ? 4 : 3;
  const pierRows = totalDepthZ >= 4.5 ? 3 : 2;
  const hw = model.widthM / 2 - 0.22;
  const hd = totalDepthZ / 2 - 0.22;

  const piers = useMemo(() => {
    const list: [number, number][] = [];
    for (let ix = 0; ix < pierCols; ix++) {
      const tx = -hw + (ix / (pierCols - 1)) * (hw * 2);
      for (let iz = 0; iz < pierRows; iz++) {
        const tz = totalCenterZ - hd + (iz / (pierRows - 1)) * (hd * 2);
        list.push([tx, tz]);
      }
    }
    return list;
  }, [pierCols, pierRows, hw, hd, totalCenterZ]);

  const logMeshRef = useRef<THREE.InstancedMesh>(null);
  const logCapMeshRef = useRef<THREE.InstancedMesh>(null);
  const logGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.055, 0.058, 0.3, 7);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const capGeo = useMemo(() => new THREE.CircleGeometry(0.053, 7), []);

  const logPlacements = useMemo(() => {
    if (foundationType !== 'firewood_skirt') return [];
    const items: { x: number; y: number; z: number; ry: number; s: number }[] = [];
    const frontZ = totalCenterZ + totalDepthZ / 2 - 0.11;
    const rightX = model.widthM / 2 - 0.11;
    let seed = 404;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let row = 0; row < 3; row++) {
      const y = 0.095 + row * 0.095;
      for (let x = -model.widthM / 2 + 0.36; x <= model.widthM / 2 - 0.36; x += 0.125) {
        if (model.id === '7291485' && x > -3.1 && x < -1.35) continue;
        items.push({
          x: x + (rand() - 0.5) * 0.015,
          y,
          z: frontZ + (rand() - 0.5) * 0.018,
          ry: 0,
          s: 0.86 + rand() * 0.28,
        });
      }
    }
    for (let row = 0; row < 3; row++) {
      const y = 0.095 + row * 0.095;
      for (
        let z = totalCenterZ - totalDepthZ / 2 + 0.36;
        z <= totalCenterZ + totalDepthZ / 2 - 0.36;
        z += 0.125
      ) {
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
  }, [foundationType, model.widthM, model.id, totalDepthZ, totalCenterZ]);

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
      dummyCap.position.set(p.x + (p.ry === 0 ? 0 : off), p.y, p.z + (p.ry === 0 ? off : 0));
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

      <mesh position={[0, 0.42, totalCenterZ]} material={materials.darkWood} castShadow receiveShadow>
        <boxGeometry args={[model.widthM - 0.06, 0.16, totalDepthZ - 0.06]} />
      </mesh>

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
    return new THREE.CanvasTexture(canvas);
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

function mapOpeningsToWall(
  specs: ExteriorOpeningSpec[],
  side: WallSide,
  wallCenterCoord: number,
  invertCoord: boolean,
): WallOpening[] {
  return specs
    .filter((o) => o.side === side)
    .map((o) => ({
      id: o.id,
      uCenter: invertCoord ? wallCenterCoord - o.pos : o.pos - wallCenterCoord,
      width: o.width,
      vBottom: o.vBottom,
      vTop: o.vTop,
      isMainDoor: o.kind === 'mainDoor',
      isAuxDoor: o.kind === 'auxDoor',
    }));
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
  isActive = true,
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
  isActive?: boolean;
}) {
  const bp = useMemo(() => getBlueprint(model.id), [model.id]);
  const rotateUV = claddingOrientation === 'vertical';
  const isCombo = facadeFinish === 'combo_cedar_metal';
  const floorY = 0.5;
  const wallH = model.wallHeightM;
  const wallT = bp.wallThickness;

  const shellW = bp.shellXMax - bp.shellXMin;
  const shellD = bp.shellZMax - bp.shellZMin;
  const shellCX = (bp.shellXMin + bp.shellXMax) / 2;
  const shellCZ = (bp.shellZMin + bp.shellZMax) / 2;

  const totalZMin = -model.depthM / 2;
  const totalZMax = bp.attachedTerrace ? bp.attachedTerrace.zMax : model.depthM / 2;
  const totalDepthZ = totalZMax - totalZMin;
  const totalCenterZ = (totalZMin + totalZMax) / 2;

  const roofGroupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (roofGroupRef.current) {
      const targetY = roofCutaway ? 2.55 : 0;
      if (!isActive) {
        roofGroupRef.current.position.y = targetY;
        roofGroupRef.current.visible = !roofCutaway;
        return;
      }
      roofGroupRef.current.position.y = THREE.MathUtils.lerp(
        roofGroupRef.current.position.y,
        targetY,
        Math.min(1, delta * 5.5),
      );
      roofGroupRef.current.visible = roofGroupRef.current.position.y < 2.42;
    }
  });

  const stoveSpec = STOVE_OPTIONS.find((s) => s.id === stoveType) ?? STOVE_OPTIONS[0];
  const chimneyX = bp.steamRoom.stovePos[0];
  const chimneyZ = bp.steamRoom.stovePos[1];
  const chimneyTopY =
    model.roofType === 'gable'
      ? floorY + wallH + model.gablePitchM + 0.62
      : floorY + wallH + 0.72;

  const gableAxis: 'z' | 'x' = model.id === '7353288' ? 'z' : 'x';

  const gableTriGeo = useMemo(() => {
    if (model.roofType !== 'gable') return null;
    const span = gableAxis === 'z' ? model.widthM : model.depthM;
    const hs = span / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hs, 0);
    shape.lineTo(hs, 0);
    shape.lineTo(0, model.gablePitchM);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: wallT, bevelEnabled: false });
    geo.translate(0, 0, -wallT / 2);
    applyPlanarShapeUVs(geo, 1.6, rotateUV);
    return geo;
  }, [model.roofType, model.widthM, model.depthM, model.gablePitchM, gableAxis, rotateUV, wallT]);

  useEffect(() => () => gableTriGeo?.dispose(), [gableTriGeo]);

  const gableSlopeGeometry = useMemo(() => {
    if (model.roofType !== 'gable') return null;
    const ridgeLen = (gableAxis === 'z' ? model.depthM : model.widthM) + 0.65;
    const run = (gableAxis === 'z' ? model.widthM : model.depthM) / 2 + 0.28;
    const rise =
      model.gablePitchM * (run / ((gableAxis === 'z' ? model.widthM : model.depthM) / 2));
    const slopeLen = Math.hypot(run, rise);
    const angle = Math.atan2(
      model.gablePitchM,
      (gableAxis === 'z' ? model.widthM : model.depthM) / 2,
    );

    const g =
      gableAxis === 'z'
        ? new THREE.BoxGeometry(slopeLen, 0.07, ridgeLen)
        : new THREE.BoxGeometry(ridgeLen, 0.07, slopeLen);
    applyWorldBoxUVs(g, 1.4, false);
    return { g, ridgeLen, run, rise, slopeLen, angle };
  }, [model.roofType, model.widthM, model.depthM, model.gablePitchM, gableAxis]);

  useEffect(() => () => gableSlopeGeometry?.g.dispose(), [gableSlopeGeometry]);

  const frontOpenings = useMemo(
    () => mapOpeningsToWall(bp.exteriorOpenings, 'front', shellCX, false),
    [bp.exteriorOpenings, shellCX],
  );
  const rearOpenings = useMemo(
    () => mapOpeningsToWall(bp.exteriorOpenings, 'rear', shellCX, false),
    [bp.exteriorOpenings, shellCX],
  );
  const rightOpenings = useMemo(
    () => mapOpeningsToWall(bp.exteriorOpenings, 'right', shellCZ, true),
    [bp.exteriorOpenings, shellCZ],
  );
  const leftOpenings = useMemo(
    () => mapOpeningsToWall(bp.exteriorOpenings, 'left', shellCZ, true),
    [bp.exteriorOpenings, shellCZ],
  );

  // Combo metal accent spans in front wall local U coords
  const frontAccentSpan: [number, number] | undefined = isCombo
    ? bp.comboFrontSpan
      ? [bp.comboFrontSpan[0] - shellCX, bp.comboFrontSpan[1] - shellCX]
      : [shellW / 2 - 2.35, shellW / 2]
    : undefined;

  const hw = model.widthM / 2;
  const hd = model.depthM / 2;

  return (
    <group>
      {/* Foundation piers + optional firewood skirting */}
      <FoundationAndFirewood
        model={model}
        foundationType={foundationType}
        materials={materials}
        totalDepthZ={totalDepthZ}
        totalCenterZ={totalCenterZ}
      />

      {/* Base timber deck under whole footprint (including attached front terrace) */}
      <mesh position={[0, 0.485, totalCenterZ]} material={materials.deckWood} castShadow receiveShadow>
        <boxGeometry args={[model.widthM + 0.04, 0.035, totalDepthZ + 0.04]} />
      </mesh>

      {/* Entrance Timber Steps aligned exactly to CAD front entry door */}
      <group position={[bp.steps.x, 0, bp.steps.zStart + 0.34]}>
        {bp.steps.hasRailings ? (
          <group position={[0, 0, 0.22]}>
            <mesh position={[0, 0.46, -0.22]} material={materials.deckWood} castShadow receiveShadow>
              <boxGeometry args={[bp.steps.width, 0.06, 0.78]} />
            </mesh>
            <mesh position={[0, 0.28, 0.28]} material={materials.deckWood} castShadow receiveShadow>
              <boxGeometry args={[bp.steps.width, 0.05, 0.34]} />
            </mesh>
            <mesh position={[0, 0.12, 0.58]} material={materials.deckWood} castShadow receiveShadow>
              <boxGeometry args={[bp.steps.width, 0.05, 0.34]} />
            </mesh>
            {[-bp.steps.width / 2 + 0.06, bp.steps.width / 2 - 0.06].map((rx, idx) => (
              <group key={`rail-${idx}`} position={[rx, 0.46, -0.22]}>
                <mesh position={[0, 0.45, -0.32]} material={materials.trimMetal} castShadow>
                  <boxGeometry args={[0.045, 0.9, 0.045]} />
                </mesh>
                <mesh position={[0, 0.45, 0.32]} material={materials.trimMetal} castShadow>
                  <boxGeometry args={[0.045, 0.9, 0.045]} />
                </mesh>
                <mesh position={[0, 0.9, 0]} material={materials.deckWood} castShadow>
                  <boxGeometry args={[0.075, 0.045, 0.72]} />
                </mesh>
              </group>
            ))}
          </group>
        ) : (
          <>
            <mesh position={[0, 0.3, -0.14]} material={materials.deckWood} castShadow receiveShadow>
              <boxGeometry args={[bp.steps.width, 0.05, 0.34]} />
            </mesh>
            <mesh position={[0, 0.14, 0.16]} material={materials.deckWood} castShadow receiveShadow>
              <boxGeometry args={[bp.steps.width, 0.05, 0.34]} />
            </mesh>
          </>
        )}
      </group>

      {/* Main Enclosed Thermal Cabin Exterior Walls */}
      <group position={[0, floorY, 0]}>
        {/* Front (+Z) shell wall */}
        <WallWithOpenings
          position={[shellCX, 0, bp.shellZMax - wallT / 2]}
          length={shellW}
          height={wallH}
          thickness={wallT}
          openings={frontOpenings}
          wallMaterial={materials.exteriorCladding}
          accentMaterial={isCombo ? materials.comboMetalCladding : undefined}
          accentSpanU={frontAccentSpan}
          exteriorZSign={1}
          trimMaterial={materials.trimMetal}
          glassMaterial={materials.glass}
          rotateUV={rotateUV}
          doorsOpen={doorsOpen}
        />

        {/* Rear (-Z) shell wall */}
        <WallWithOpenings
          position={[shellCX, 0, bp.shellZMin + wallT / 2]}
          length={shellW}
          height={wallH}
          thickness={wallT}
          openings={rearOpenings}
          wallMaterial={materials.exteriorCladding}
          accentMaterial={isCombo ? materials.comboMetalCladding : undefined}
          accentSpanU={frontAccentSpan}
          exteriorZSign={-1}
          trimMaterial={materials.trimMetal}
          glassMaterial={materials.glass}
          rotateUV={rotateUV}
          doorsOpen={false}
        />

        {/* Right (+X) shell wall */}
        <WallWithOpenings
          position={[bp.shellXMax - wallT / 2, 0, shellCZ]}
          rotationY={Math.PI / 2}
          length={shellD}
          height={wallH}
          thickness={wallT}
          openings={rightOpenings}
          wallMaterial={materials.exteriorCladding}
          accentMaterial={isCombo ? materials.comboMetalCladding : undefined}
          accentSpanU={isCombo ? [-shellD / 2, shellD / 2] : undefined}
          exteriorZSign={1}
          trimMaterial={materials.trimMetal}
          glassMaterial={materials.glass}
          rotateUV={rotateUV}
          doorsOpen={false}
        />

        {/* Left (-X) shell wall (omitted on 7724257 because x = -0.25 is rendered by interior partition with tub door!) */}
        {model.id !== '7724257' && (
          <WallWithOpenings
            position={[bp.shellXMin + wallT / 2, 0, shellCZ]}
            rotationY={Math.PI / 2}
            length={shellD}
            height={wallH}
            thickness={wallT}
            openings={leftOpenings}
            wallMaterial={materials.exteriorCladding}
            trimMaterial={materials.trimMetal}
            glassMaterial={materials.glass}
            rotateUV={rotateUV}
            doorsOpen={false}
          />
        )}

        {/* Attached Front Covered Terrace (7068511 & 6909223) */}
        {bp.attachedTerrace && (
          <group>
            {bp.attachedTerrace.frontPosts?.map((px, i) => (
              <mesh
                key={`tp-${i}`}
                position={[px, wallH / 2, bp.attachedTerrace!.zMax - 0.06]}
                material={materials.trimMetal}
                castShadow
              >
                <boxGeometry args={[0.1, wallH, 0.1]} />
              </mesh>
            ))}
            {bp.attachedTerrace.slattedLeftWall && hasPergola && (
              <group>
                {Array.from({ length: 13 }).map((_, idx) => (
                  <mesh
                    key={`tslat-${idx}`}
                    position={[
                      bp.attachedTerrace!.xMin + 0.06,
                      0.35 + idx * 0.165,
                      (bp.attachedTerrace!.zMin + bp.attachedTerrace!.zMax) / 2,
                    ]}
                    material={materials.trimMetal}
                    castShadow
                  >
                    <boxGeometry
                      args={[0.04, 0.065, bp.attachedTerrace!.zMax - bp.attachedTerrace!.zMin - 0.14]}
                    />
                  </mesh>
                ))}
              </group>
            )}
            <Suspense fallback={null}>
              {bp.attachedTerrace.deckChairs?.map((dc, i) => (
                <DeckChairProp key={`dc-${i}`} position={[dc.pos[0], 0, dc.pos[1]]} rotationY={dc.rotY} />
              ))}
            </Suspense>
          </group>
        )}

        {/* 7724257 Integrated Left Open Pergola Zone (3.75 x 3.00 m, matching 7724257-plan.webp!) */}
        {model.id === '7724257' && (
          <group>
            {/* Rear pergola solid wall (-Z) */}
            <WallSegmentBox
              position={[-2.125, wallH / 2, -hd + wallT / 2]}
              size={[3.75, wallH, wallT]}
              material={materials.exteriorCladding}
              rotateUV={rotateUV}
            />
            {/* Left pergola wall (-X) */}
            <WallSegmentBox
              position={[-hw + wallT / 2, wallH / 2, 0]}
              size={[wallT, wallH, model.depthM]}
              material={materials.exteriorCladding}
              rotateUV={rotateUV}
            />
            {/* Front-left 32 cm corner pillar & slatted side privacy */}
            <mesh position={[-hw + 0.16, wallH / 2, hd - 0.12]} material={materials.trimMetal} castShadow>
              <boxGeometry args={[0.32, wallH, 0.24]} />
            </mesh>
            <group visible={hasPergola}>
              {/* Rear interior slatted privacy screen */}
              {Array.from({ length: 12 }).map((_, idx) => (
                <mesh
                  key={`p77-slat-${idx}`}
                  position={[-2.12, 0.35 + idx * 0.17, -hd + wallT + 0.04]}
                  material={materials.trimMetal}
                  castShadow
                >
                  <boxGeometry args={[3.4, 0.065, 0.04]} />
                </mesh>
              ))}
              {/* Open overhead pergola beams + rafters */}
              <mesh position={[-2.12, wallH + 0.06, hd - 0.06]} material={materials.trimMetal} castShadow>
                <boxGeometry args={[3.75, 0.14, 0.1]} />
              </mesh>
              <mesh position={[-2.12, wallH + 0.06, -hd + 0.06]} material={materials.trimMetal} castShadow>
                <boxGeometry args={[3.75, 0.14, 0.1]} />
              </mesh>
              <mesh position={[-hw + 0.06, wallH + 0.06, 0]} material={materials.trimMetal} castShadow>
                <boxGeometry args={[0.1, 0.14, model.depthM]} />
              </mesh>
              {Array.from({ length: 12 }).map((_, ri) => (
                <mesh
                  key={`p77-raf-${ri}`}
                  position={[-3.75 + ri * 0.31, wallH + 0.08, 0]}
                  material={materials.trimMetal}
                  castShadow
                >
                  <boxGeometry args={[0.05, 0.1, model.depthM - 0.12]} />
                </mesh>
              ))}
            </group>
          </group>
        )}

        {/* Dark vertical corner trim pilasters */}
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

        {/* Gable Triangular Wall Pediments */}
        {model.roofType === 'gable' && gableTriGeo && (
          <>
            {gableAxis === 'z' ? (
              <>
                <mesh
                  position={[0, wallH, hd - wallT / 2]}
                  geometry={gableTriGeo}
                  material={materials.exteriorCladding}
                  castShadow
                  receiveShadow
                />
                <mesh
                  position={[0, wallH, -hd + wallT / 2]}
                  geometry={gableTriGeo}
                  material={materials.exteriorCladding}
                  castShadow
                  receiveShadow
                />
                {/* Signature central dark post on 7353288 front facade */}
                <mesh
                  position={[-1.1, wallH / 2 + model.gablePitchM * 0.35, hd + 0.02]}
                  material={materials.trimMetal}
                  castShadow
                >
                  <boxGeometry args={[0.12, wallH + model.gablePitchM * 0.7, 0.12]} />
                </mesh>
              </>
            ) : (
              <>
                <mesh
                  position={[hw - wallT / 2, wallH, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                  geometry={gableTriGeo}
                  material={isCombo ? materials.comboMetalCladding : materials.exteriorCladding}
                  castShadow
                  receiveShadow
                />
                <mesh
                  position={[-hw + wallT / 2, wallH, 0]}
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
      </group>

      {/* Architectural Up-Down Wall Sconces */}
      {bp.sconces.map((sc, idx) => (
        <SconceInstance
          key={`sc-${idx}`}
          position={sc.pos}
          rotationY={sc.rotY}
          mood={mood}
          hasArchLighting={hasArchLighting}
        />
      ))}

      {/* Furako Plunge Tub (always mounted; toggled via visibility for zero suspension) */}
      <group visible={hasPlungeTub}>
        <Suspense fallback={null}>
          <PlungeTubProp
            position={bp.tubDefaultPos}
            rotationY={model.id === '7724257' ? 0 : 0.18}
            mood={mood}
            hasArchLighting={hasArchLighting}
          />
        </Suspense>
      </group>

      {/* CAD-Accurate Sauna Interior & Cutaway Labels */}
      <SaunaInterior
        model={model}
        materials={materials}
        stoveType={stoveType}
        doorsOpen={doorsOpen}
        hasArchLighting={hasArchLighting}
        roofCutaway={roofCutaway}
        mood={mood}
        isActive={isActive}
      />

      {/* Animated Roof Assembly (slides up & hides cleanly when roofCutaway is toggled!) */}
      <group ref={roofGroupRef}>
        {model.roofType === 'flat' ? (
          <group position={[0, floorY + wallH, 0]}>
            {(() => {
              const rXMin = model.id === '7724257' ? -0.32 : -hw - 0.06;
              const rXMax = hw + 0.06;
              const rZMin = -hd - 0.06;
              const rZMax = bp.attachedTerrace ? bp.attachedTerrace.zMax + 0.06 : hd + 0.06;
              const rW = rXMax - rXMin;
              const rD = rZMax - rZMin;
              const rCX = (rXMin + rXMax) / 2;
              const rCZ = (rZMin + rZMax) / 2;
              return (
                <group position={[rCX, 0, rCZ]}>
                  <mesh position={[0, 0.01, 0]} material={materials.interiorLoungeWood} receiveShadow>
                    <boxGeometry args={[rW - 0.08, 0.03, rD - 0.08]} />
                  </mesh>
                  <mesh position={[0, 0.12, 0]} material={materials.roofMetal} castShadow receiveShadow>
                    <boxGeometry args={[rW - 0.08, 0.05, rD - 0.08]} />
                  </mesh>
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
                  <mesh
                    position={[
                      -gableSlopeGeometry.run / 2,
                      model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04,
                      0,
                    ]}
                    rotation={[0, 0, gableSlopeGeometry.angle]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  <mesh
                    position={[
                      gableSlopeGeometry.run / 2,
                      model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04,
                      0,
                    ]}
                    rotation={[0, 0, -gableSlopeGeometry.angle]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  <mesh position={[0, model.gablePitchM + 0.075, 0]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[0.16, 0.06, gableSlopeGeometry.ridgeLen + 0.02]} />
                  </mesh>
                  {[-hw - 0.22, hw + 0.22].map((gx, gi) => (
                    <group key={`gutter-z-${gi}`}>
                      <mesh
                        position={[gx, model.gablePitchM - gableSlopeGeometry.rise + 0.01, 0]}
                        material={materials.trimMetal}
                        castShadow
                      >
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
                  <mesh
                    position={[
                      0,
                      model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04,
                      gableSlopeGeometry.run / 2,
                    ]}
                    rotation={[gableSlopeGeometry.angle, 0, 0]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  <mesh
                    position={[
                      0,
                      model.gablePitchM - gableSlopeGeometry.rise / 2 + 0.04,
                      -gableSlopeGeometry.run / 2,
                    ]}
                    rotation={[-gableSlopeGeometry.angle, 0, 0]}
                    geometry={gableSlopeGeometry.g}
                    material={materials.roofMetal}
                    castShadow
                    receiveShadow
                  />
                  <mesh position={[0, model.gablePitchM + 0.075, 0]} material={materials.trimMetal} castShadow>
                    <boxGeometry args={[gableSlopeGeometry.ridgeLen + 0.02, 0.06, 0.16]} />
                  </mesh>
                  {[-hd - 0.22, hd + 0.22].map((gz, gi) => (
                    <mesh
                      key={`gutter-x-${gi}`}
                      position={[0, model.gablePitchM - gableSlopeGeometry.rise + 0.01, gz]}
                      material={materials.trimMetal}
                      castShadow
                    >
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

        {/* Exterior Insulated Black Chimney directly above CAD stove! */}
        {stoveSpec.hasChimney && (
          <group position={[chimneyX, chimneyTopY, chimneyZ]}>
            <mesh position={[0, -0.35, 0]} material={materials.trimMetal} castShadow>
              <cylinderGeometry args={[0.095, 0.095, 0.95, 16]} />
            </mesh>
            <mesh position={[0, 0.18, 0]} material={materials.trimMetal} castShadow>
              <coneGeometry args={[0.17, 0.09, 16]} />
            </mesh>
          </group>
        )}
      </group>

      {/* Atmospheric chimney smoke & hot tub steam */}
      <SmokeAndSteam
        showChimneySmoke={stoveSpec.hasChimney && !roofCutaway}
        chimneyPos={[chimneyX, chimneyTopY + 0.25, chimneyZ]}
        showTubSteam={hasPlungeTub}
        tubPos={bp.tubDefaultPos}
        enabled={isActive && graphicsPreset !== 'eco'}
      />
    </group>
  );
}
