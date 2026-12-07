import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getBlueprint } from '@/config/floorplans';
import type { SaunaModelSpec, StoveTypeId } from '@/config/saunaModels';
import type { LightingMood } from '@/store/useConfiguratorStore';
import type { SaunaMaterialBundle } from '@/scene/materials/materialFactory';
import { MODEL_PATHS, withBase } from '@/scene/utils/assets';
import {
  CutawayRoomLabels,
  InteriorFixture,
  PartitionWallWithDoor,
  SaunaBenchSet,
} from './InteriorFurniture';

function StoveProp({
  position,
  rotationY,
  stoveType,
  mood,
}: {
  position: [number, number, number];
  rotationY: number;
  stoveType: StoveTypeId;
  mood: LightingMood;
}) {
  const gltf = useGLTF(withBase(MODEL_PATHS.saunaStove));
  const emberRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const scene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material && !Array.isArray(mesh.material)) {
          const m = mesh.material as THREE.MeshStandardMaterial;
          if (m.name === 'EmberGlow') {
            const c = m.clone();
            emberRef.current = c;
            mesh.material = c;
          }
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  useFrame(({ clock }) => {
    if (emberRef.current) {
      const pulse =
        3.2 + Math.sin(clock.elapsedTime * 3.1) * 0.8 + Math.sin(clock.elapsedTime * 7.3) * 0.35;
      emberRef.current.emissiveIntensity = mood === 'day' ? pulse * 0.75 : pulse * 1.15;
    }
  });

  if (stoveType === 'electric') {
    return (
      <group position={position} rotation={[0, rotationY, 0]}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 0.76, 16]} />
          <meshStandardMaterial color="#1D2024" metalness={0.85} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.08, 14]} />
          <meshStandardMaterial color="#25282C" roughness={0.9} />
        </mesh>
        <pointLight position={[0, 0.65, 0]} color="#FF8E47" intensity={0.9} distance={2.5} decay={2} />
      </group>
    );
  }

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={scene} />
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.068, 1.55, 16]} />
        <meshStandardMaterial color="#181A1C" metalness={0.78} roughness={0.38} />
      </mesh>
      <pointLight
        position={[0, 0.45, -0.22]}
        color="#FF7A2E"
        intensity={mood === 'evening' ? 2.2 : 1.3}
        distance={3.2}
        decay={2}
      />
    </group>
  );
}

function BucketProp({ position }: { position: [number, number, number] }) {
  const gltf = useGLTF(withBase(MODEL_PATHS.saunaBucket));
  const scene = useMemo(() => {
    const c = gltf.scene.clone(true);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).castShadow = true;
      }
    });
    return c;
  }, [gltf.scene]);
  return <primitive object={scene} position={position} rotation={[0, 0.5, 0]} />;
}

export function SaunaInterior({
  model,
  materials,
  stoveType,
  doorsOpen,
  hasArchLighting,
  roofCutaway,
  mood,
}: {
  model: SaunaModelSpec;
  materials: SaunaMaterialBundle;
  stoveType: StoveTypeId;
  doorsOpen: boolean;
  hasArchLighting: boolean;
  roofCutaway: boolean;
  mood: LightingMood;
}) {
  const bp = useMemo(() => getBlueprint(model.id), [model.id]);
  const floorY = 0.5;
  const wallH = model.wallHeightM - 0.1;
  const steam = bp.steamRoom;
  const sW = steam.xMax - steam.xMin;
  const sD = steam.zMax - steam.zMin;
  const sCX = (steam.xMin + steam.xMax) / 2;
  const sCZ = (steam.zMin + steam.zMax) / 2;

  const warmLightIntensity = mood === 'evening' ? 3.2 : mood === 'sunset' ? 2.4 : 1.1;

  return (
    <group>
      {/* CAD Floor Zones */}
      {bp.floorZones.map((fz) => {
        const w = fz.xMax - fz.xMin;
        const d = fz.zMax - fz.zMin;
        const cx = (fz.xMin + fz.xMax) / 2;
        const cz = (fz.zMin + fz.zMax) / 2;
        const mat =
          fz.material === 'tile'
            ? materials.floorTile
            : fz.material === 'deck'
              ? materials.deckWood
              : materials.floorVinyl;
        return (
          <mesh key={fz.id} position={[cx, floorY + 0.008, cz]} material={mat} receiveShadow>
            <boxGeometry args={[w, 0.016, d]} />
          </mesh>
        );
      })}

      {/* Interior Partitions with Doors */}
      {bp.partitions.map((p) => (
        <PartitionWallWithDoor
          key={p.id}
          spec={p}
          floorY={floorY}
          wallH={wallH}
          materials={materials}
          doorsOpen={doorsOpen}
        />
      ))}

      {/* Steam Room Alder/Cedar Wall Cladding (respects rightWindowSill so panoramic windows stay open!) */}
      <group>
        {/* Rear (-Z) lining */}
        <mesh position={[sCX, floorY + wallH / 2, steam.zMin + 0.015]} material={materials.steamRoomWood} receiveShadow>
          <boxGeometry args={[sW, wallH, 0.024]} />
        </mesh>
        {/* Front (+Z) lining */}
        <mesh position={[sCX, floorY + wallH / 2, steam.zMax - 0.015]} material={materials.steamRoomWood} receiveShadow>
          <boxGeometry args={[sW, wallH, 0.024]} />
        </mesh>
        {/* Left (-X) lining if on outer shell */}
        {Math.abs(steam.xMin - (bp.shellXMin + bp.wallThickness)) < 0.08 && (
          <mesh position={[steam.xMin + 0.015, floorY + wallH / 2, sCZ]} material={materials.steamRoomWood} receiveShadow>
            <boxGeometry args={[0.024, wallH, sD]} />
          </mesh>
        )}
        {/* Right (+X) lining if on outer shell, kept below sill if panoramic steam window exists */}
        {Math.abs(steam.xMax - (bp.shellXMax - bp.wallThickness)) < 0.08 && (
          <mesh
            position={[
              steam.xMax - 0.015,
              floorY + (steam.rightWindowSill ? (steam.rightWindowSill - 0.04) / 2 : wallH / 2),
              sCZ,
            ]}
            material={materials.steamRoomWood}
            receiveShadow
          >
            <boxGeometry
              args={[0.024, steam.rightWindowSill ? steam.rightWindowSill - 0.04 : wallH, sD]}
            />
          </mesh>
        )}
      </group>

      {/* Steam Room Benches & LED Strips */}
      <SaunaBenchSet
        steam={steam}
        floorY={floorY}
        materials={materials}
        hasArchLighting={hasArchLighting}
      />

      {/* Sauna Stove + Bucket */}
      <Suspense fallback={null}>
        <StoveProp
          position={[steam.stovePos[0], floorY, steam.stovePos[1]]}
          rotationY={steam.stoveRotY}
          stoveType={stoveType}
          mood={mood}
        />
        <BucketProp position={[steam.bucketPos[0], floorY + 0.47, steam.bucketPos[1]]} />
      </Suspense>

      {/* Room Fixtures (Showers, WC, Vanities, Kitchenette, Bed, Wardrobe, Tables, Sofas) */}
      {bp.fixtures.map((fx) => (
        <InteriorFixture
          key={fx.id}
          spec={fx}
          floorY={floorY}
          materials={materials}
          hasArchLighting={hasArchLighting}
        />
      ))}

      {/* Warm Interior Room Lights */}
      {bp.roomLights.map(([lx, lz], idx) => (
        <pointLight
          key={`rl-${idx}`}
          position={[lx, floorY + wallH - 0.32, lz]}
          color="#FFC88A"
          intensity={hasArchLighting ? warmLightIntensity : warmLightIntensity * 0.35}
          distance={6.2}
          decay={1.8}
        />
      ))}

      {/* Floating CAD Room & Area Labels in Cutaway Mode */}
      <CutawayRoomLabels labels={bp.roomLabels} floorY={floorY} visible={roofCutaway} />
    </group>
  );
}
