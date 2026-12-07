import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { SaunaModelSpec, StoveTypeId } from '@/config/saunaModels';
import type { LightingMood } from '@/store/useConfiguratorStore';
import { applyWorldBoxUVs, type SaunaMaterialBundle } from '@/scene/materials/materialFactory';
import { MODEL_PATHS, withBase } from '@/scene/utils/assets';

export interface InteriorLayoutSpec {
  cabinXMin: number;
  cabinXMax: number;
  cabinZMin: number;
  cabinZMax: number;
  steamZone: { xMin: number; xMax: number; zMin: number; zMax: number; stovePos: [number, number, number]; stoveRotY: number };
  showerZone: { xMin: number; xMax: number; zMin: number; zMax: number };
  loungeZone: { xMin: number; xMax: number; zMin: number; zMax: number };
  steamDoorPos: [number, number, number];
  steamDoorRotY: number;
}

export function getInteriorLayout(model: SaunaModelSpec): InteriorLayoutSpec {
  const hw = model.widthM / 2;
  const hd = model.depthM / 2;

  switch (model.id) {
    case '7068511':
      // Left recessed terrace x ∈ [-3.0, -0.75]; enclosed cabin x ∈ [-0.75, +3.0], z ∈ [-1.3, +1.3]
      return {
        cabinXMin: -0.75,
        cabinXMax: hw,
        cabinZMin: -hd,
        cabinZMax: hd,
        steamZone: {
          xMin: -0.63,
          xMax: 0.72,
          zMin: -hd + 0.12,
          zMax: 0.10,
          stovePos: [-0.28, 0.50, -hd + 0.48],
          stoveRotY: 0,
        },
        showerZone: {
          xMin: 0.72,
          xMax: 1.55,
          zMin: -hd + 0.12,
          zMax: -0.05,
        },
        loungeZone: {
          xMin: 1.55,
          xMax: hw - 0.12,
          zMin: -hd + 0.12,
          zMax: hd - 0.12,
        },
        steamDoorPos: [0.72, 0.50, -0.45],
        steamDoorRotY: Math.PI / 2,
      };

    case '6909223':
      // Full front veranda z ∈ [+0.65, +1.5]; enclosed cabin x ∈ [-3.5, +3.5], z ∈ [-1.5, +0.65]
      return {
        cabinXMin: -hw,
        cabinXMax: hw,
        cabinZMin: -hd,
        cabinZMax: 0.65,
        steamZone: {
          xMin: -hw + 0.12,
          xMax: -1.45,
          zMin: -hd + 0.12,
          zMax: 0.53,
          stovePos: [-1.85, 0.50, -hd + 0.52],
          stoveRotY: -Math.PI / 4,
        },
        showerZone: {
          xMin: -1.45,
          xMax: -0.15,
          zMin: -hd + 0.12,
          zMax: 0.53,
        },
        loungeZone: {
          xMin: -0.15,
          xMax: hw - 0.12,
          zMin: -hd + 0.12,
          zMax: 0.53,
        },
        steamDoorPos: [-1.45, 0.50, -0.35],
        steamDoorRotY: Math.PI / 2,
      };

    case '7724257':
      // Left open pergola + plunge tub x ∈ [-4.0, -1.25]; enclosed cabin x ∈ [-1.25, +4.0]
      return {
        cabinXMin: -1.25,
        cabinXMax: hw,
        cabinZMin: -hd,
        cabinZMax: hd,
        steamZone: {
          xMin: 2.15,
          xMax: hw - 0.12,
          zMin: -hd + 0.12,
          zMax: hd - 0.12,
          stovePos: [2.52, 0.50, -hd + 0.55],
          stoveRotY: -Math.PI / 4,
        },
        showerZone: {
          xMin: 1.05,
          xMax: 2.15,
          zMin: -hd + 0.12,
          zMax: hd - 0.12,
        },
        loungeZone: {
          xMin: -1.13,
          xMax: 1.05,
          zMin: -hd + 0.12,
          zMax: hd - 0.12,
        },
        steamDoorPos: [2.15, 0.50, 0.25],
        steamDoorRotY: -Math.PI / 2,
      };

    case '7541392':
      // Full 8x3m cabin: steam room on right (+X), shower middle-right, lounge left
      return {
        cabinXMin: -hw,
        cabinXMax: hw,
        cabinZMin: -hd,
        cabinZMax: hd,
        steamZone: {
          xMin: 1.95,
          xMax: hw - 0.12,
          zMin: -hd + 0.12,
          zMax: hd - 0.12,
          stovePos: [2.42, 0.50, -hd + 0.55],
          stoveRotY: -Math.PI / 6,
        },
        showerZone: {
          xMin: 0.55,
          xMax: 1.95,
          zMin: -hd + 0.12,
          zMax: hd - 0.12,
        },
        loungeZone: {
          xMin: -hw + 0.12,
          xMax: 0.55,
          zMin: -hd + 0.12,
          zMax: hd - 0.12,
        },
        steamDoorPos: [1.95, 0.50, 0.20],
        steamDoorRotY: -Math.PI / 2,
      };

    case '7353288':
      // 6.0 x 5.2m two-module gable: rear-right steam, rear-left shower+WC, front-right lounge, front-left utility
      return {
        cabinXMin: -hw,
        cabinXMax: hw,
        cabinZMin: -hd,
        cabinZMax: hd,
        steamZone: {
          xMin: 0.55,
          xMax: hw - 0.12,
          zMin: -hd + 0.12,
          zMax: -0.25,
          stovePos: [1.05, 0.50, -hd + 0.62],
          stoveRotY: 0,
        },
        showerZone: {
          xMin: -hw + 0.12,
          xMax: 0.55,
          zMin: -hd + 0.12,
          zMax: -0.25,
        },
        loungeZone: {
          xMin: -0.65,
          xMax: hw - 0.12,
          zMin: -0.25,
          zMax: hd - 0.65,
        },
        steamDoorPos: [0.55, 0.50, -1.25],
        steamDoorRotY: Math.PI / 2,
      };

    case '7291485':
    default:
      // 8.0 x 6.0m flagship gable: rear-center steam & bath so both +X gable windows look into open warm lounge/rest rooms!
      return {
        cabinXMin: -hw,
        cabinXMax: hw,
        cabinZMin: -hd,
        cabinZMax: hd,
        steamZone: {
          xMin: 0.15,
          xMax: 2.05,
          zMin: -hd + 0.15,
          zMax: -0.35,
          stovePos: [0.68, 0.50, -hd + 0.62],
          stoveRotY: 0,
        },
        showerZone: {
          xMin: -1.45,
          xMax: 0.15,
          zMin: -hd + 0.15,
          zMax: -0.35,
        },
        loungeZone: {
          xMin: 1.95,
          xMax: hw - 0.15,
          zMin: -hd + 0.15,
          zMax: hd - 0.15,
        },
        steamDoorPos: [0.15, 0.50, -1.55],
        steamDoorRotY: Math.PI / 2,
      };
  }
}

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
      const pulse = 3.2 + Math.sin(clock.elapsedTime * 3.1) * 0.8 + Math.sin(clock.elapsedTime * 7.3) * 0.35;
      emberRef.current.emissiveIntensity = mood === 'day' ? pulse * 0.75 : pulse * 1.15;
    }
  });

  if (stoveType === 'electric') {
    return (
      <group position={position} rotation={[0, rotationY, 0]}>
        {/* Wall/floor-mounted Harvia electric heater cylinder */}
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
      {/* Full stainless/black insulated interior flue pipe going up to ceiling */}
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
  mood,
}: {
  model: SaunaModelSpec;
  materials: SaunaMaterialBundle;
  stoveType: StoveTypeId;
  doorsOpen: boolean;
  hasArchLighting: boolean;
  mood: LightingMood;
}) {
  const layout = useMemo(() => getInteriorLayout(model), [model]);
  const floorY = 0.50;
  const wallH = model.wallHeightM - 0.12;
  const steamDoorRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (steamDoorRef.current) {
      const targetAngle = doorsOpen ? -Math.PI * 0.46 : 0;
      steamDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        steamDoorRef.current.rotation.y,
        targetAngle,
        Math.min(1, delta * 6.5),
      );
    }
  });

  const sW = layout.steamZone.xMax - layout.steamZone.xMin;
  const sD = layout.steamZone.zMax - layout.steamZone.zMin;
  const sCX = (layout.steamZone.xMin + layout.steamZone.xMax) / 2;
  const sCZ = (layout.steamZone.zMin + layout.steamZone.zMax) / 2;

  const shW = layout.showerZone.xMax - layout.showerZone.xMin;
  const shD = layout.showerZone.zMax - layout.showerZone.zMin;
  const shCX = (layout.showerZone.xMin + layout.showerZone.xMax) / 2;
  const shCZ = (layout.showerZone.zMin + layout.showerZone.zMax) / 2;

  const lW = layout.loungeZone.xMax - layout.loungeZone.xMin;
  const lD = layout.loungeZone.zMax - layout.loungeZone.zMin;
  const lCX = (layout.loungeZone.xMin + layout.loungeZone.xMax) / 2;
  const lCZ = (layout.loungeZone.zMin + layout.loungeZone.zMax) / 2;

  const benchGeoMain = useMemo(() => {
    const g = new THREE.BoxGeometry(Math.max(0.9, sW - 0.2), 0.06, 0.58);
    applyWorldBoxUVs(g, 1.2);
    return g;
  }, [sW]);

  const benchGeoLow = useMemo(() => {
    const g = new THREE.BoxGeometry(Math.max(0.8, sW - 0.25), 0.055, 0.44);
    applyWorldBoxUVs(g, 1.2);
    return g;
  }, [sW]);

  useEffect(() => {
    return () => {
      benchGeoMain.dispose();
      benchGeoLow.dispose();
    };
  }, [benchGeoMain, benchGeoLow]);

  const warmLightIntensity = mood === 'evening' ? 3.2 : mood === 'sunset' ? 2.4 : 1.1;
  const benchBackZ = layout.steamZone.zMax - 0.34;
  const benchLowZ = layout.steamZone.zMax - 0.80;

  return (
    <group>
      {/* Zone Floors */}
      <mesh position={[sCX, floorY + 0.008, sCZ]} material={materials.floorTile} receiveShadow>
        <boxGeometry args={[sW, 0.016, sD]} />
      </mesh>
      <mesh position={[shCX, floorY + 0.008, shCZ]} material={materials.floorTile} receiveShadow>
        <boxGeometry args={[shW, 0.016, shD]} />
      </mesh>
      <mesh position={[lCX, floorY + 0.008, lCZ]} material={materials.floorVinyl} receiveShadow>
        <boxGeometry args={[lW, 0.016, lD]} />
      </mesh>

      {/* Steam Room Interior Lining Panels (Alder / Thermo-Alder / Cedar) */}
      <mesh position={[sCX, floorY + wallH / 2, layout.steamZone.zMin + 0.02]} material={materials.steamRoomWood} receiveShadow>
        <boxGeometry args={[sW, wallH, 0.03]} />
      </mesh>
      <mesh position={[sCX, floorY + wallH / 2, layout.steamZone.zMax - 0.02]} material={materials.steamRoomWood} receiveShadow>
        <boxGeometry args={[sW, wallH, 0.03]} />
      </mesh>
      <mesh position={[layout.steamZone.xMin + 0.02, floorY + wallH / 2, sCZ]} material={materials.steamRoomWood} receiveShadow>
        <boxGeometry args={[0.03, wallH, sD]} />
      </mesh>
      <mesh position={[layout.steamZone.xMax - 0.02, floorY + wallH / 2, sCZ]} material={materials.steamRoomWood} receiveShadow>
        <boxGeometry args={[0.03, wallH, sD]} />
      </mesh>

      {/* 2-Tier Steam Room Benches (Полок) + Recessed LED Strips */}
      <group>
        {/* Upper tier */}
        <mesh position={[sCX, floorY + 0.86, benchBackZ]} geometry={benchGeoMain} material={materials.steamRoomWood} castShadow receiveShadow />
        {/* Lower tier */}
        <mesh position={[sCX, floorY + 0.44, benchLowZ]} geometry={benchGeoLow} material={materials.steamRoomWood} castShadow receiveShadow />
        {/* Bench support legs */}
        {[-sW * 0.35, sW * 0.35].map((dx, i) => (
          <mesh key={`leg-${i}`} position={[sCX + dx, floorY + 0.42, benchBackZ]} material={materials.steamRoomWood} castShadow>
            <boxGeometry args={[0.06, 0.84, 0.06]} />
          </mesh>
        ))}
        {/* Under-bench LED glow strips */}
        {hasArchLighting && (
          <>
            <mesh position={[sCX, floorY + 0.815, benchBackZ - 0.24]} material={materials.ledEmissive}>
              <boxGeometry args={[Math.max(0.7, sW - 0.35), 0.018, 0.024]} />
            </mesh>
            <mesh position={[sCX, floorY + 0.395, benchLowZ - 0.18]} material={materials.ledEmissive}>
              <boxGeometry args={[Math.max(0.6, sW - 0.4), 0.018, 0.024]} />
            </mesh>
          </>
        )}
      </group>

      {/* Sauna Stove + Bucket */}
      <Suspense fallback={null}>
        <StoveProp
          position={layout.steamZone.stovePos}
          rotationY={layout.steamZone.stoveRotY}
          stoveType={stoveType}
          mood={mood}
        />
        <BucketProp position={[sCX + (sW > 1.8 ? 0.32 : 0.15), floorY + 0.47, benchLowZ]} />
      </Suspense>

      {/* Steam Room Partition Wall + Hinged Glass Door */}
      <group position={layout.steamDoorPos} rotation={[0, layout.steamDoorRotY, 0]}>
        <group ref={steamDoorRef} position={[-0.36, 0, 0]}>
          <mesh position={[0.36, 1.0, 0]} material={materials.glass}>
            <boxGeometry args={[0.72, 1.98, 0.014]} />
          </mesh>
          {/* Wooden vertical sauna handle */}
          <mesh position={[0.64, 1.0, 0.025]} material={materials.steamRoomWood}>
            <boxGeometry args={[0.032, 0.36, 0.028]} />
          </mesh>
        </group>
        {/* Door frame posts */}
        <mesh position={[-0.38, 1.01, 0]} material={materials.trimMetal}>
          <boxGeometry args={[0.04, 2.02, 0.06]} />
        </mesh>
        <mesh position={[0.38, 1.01, 0]} material={materials.trimMetal}>
          <boxGeometry args={[0.04, 2.02, 0.06]} />
        </mesh>
        <mesh position={[0, 2.03, 0]} material={materials.trimMetal}>
          <boxGeometry args={[0.80, 0.04, 0.06]} />
        </mesh>
      </group>

      {/* Shower Zone: Slatted Duckboard, Black Rain Shower Column, Tempered Glass Screen */}
      <group position={[shCX, floorY, shCZ]}>
        <mesh position={[0, 0.025, 0]} material={materials.deckWood} receiveShadow>
          <boxGeometry args={[Math.min(0.85, shW * 0.72), 0.028, Math.min(0.85, shD * 0.55)]} />
        </mesh>
        {/* Shower column */}
        <mesh position={[0, 1.05, -shD / 2 + 0.12]} material={materials.trimMetal} castShadow>
          <cylinderGeometry args={[0.016, 0.016, 1.95, 10]} />
        </mesh>
        <mesh position={[0, 2.02, -shD / 2 + 0.28]} material={materials.trimMetal}>
          <cylinderGeometry args={[0.14, 0.14, 0.02, 16]} />
        </mesh>
        {/* Tempered shower screen */}
        <mesh position={[shW * 0.36, 1.02, -shD * 0.08]} material={materials.showerGlass}>
          <boxGeometry args={[0.014, 2.0, Math.min(0.95, shD * 0.65)]} />
        </mesh>
      </group>

      {/* Lounge / Rest Room: Scandinavian Sofa, Coffee Table, Timber Wall Accent */}
      <group position={[lCX, floorY, lCZ]}>
        {/* Sofa positioned along back wall */}
        <group position={[0, 0, -lD * 0.22]}>
          <mesh position={[0, 0.21, 0]} material={materials.fabricSofa} castShadow receiveShadow>
            <boxGeometry args={[Math.min(1.65, lW * 0.75), 0.28, 0.74]} />
          </mesh>
          <mesh position={[0, 0.50, -0.28]} material={materials.fabricSofa} castShadow>
            <boxGeometry args={[Math.min(1.65, lW * 0.75), 0.38, 0.18]} />
          </mesh>
          <mesh position={[-Math.min(0.75, lW * 0.34), 0.36, 0]} material={materials.fabricSofa} castShadow>
            <boxGeometry args={[0.14, 0.34, 0.74]} />
          </mesh>
          <mesh position={[Math.min(0.75, lW * 0.34), 0.36, 0]} material={materials.fabricSofa} castShadow>
            <boxGeometry args={[0.14, 0.34, 0.74]} />
          </mesh>
        </group>

        {/* Low Solid Oak Coffee Table */}
        <group position={[0, 0, lD * 0.18]}>
          <mesh position={[0, 0.38, 0]} material={materials.interiorLoungeWood} castShadow receiveShadow>
            <boxGeometry args={[Math.min(0.88, lW * 0.45), 0.038, 0.52]} />
          </mesh>
          {[
            [-0.32, -0.18],
            [0.32, -0.18],
            [-0.32, 0.18],
            [0.32, 0.18],
          ].map(([lx, lz], i) => (
            <mesh key={`tl-${i}`} position={[lx * Math.min(1, lW / 2), 0.19, lz]} material={materials.darkWood} castShadow>
              <boxGeometry args={[0.035, 0.36, 0.035]} />
            </mesh>
          ))}
        </group>

        {/* Warm interior lounge ceiling glow */}
        <pointLight
          position={[0, wallH - 0.35, 0]}
          color="#FFC88A"
          intensity={hasArchLighting ? warmLightIntensity : warmLightIntensity * 0.35}
          distance={6.5}
          decay={1.8}
        />
      </group>

      {/* Warm steam room ceiling glow */}
      <pointLight
        position={[sCX, floorY + wallH - 0.35, sCZ]}
        color="#FFAE5C"
        intensity={hasArchLighting ? warmLightIntensity * 0.95 : 0.45}
        distance={4.8}
        decay={1.8}
      />
    </group>
  );
}
