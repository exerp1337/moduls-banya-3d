import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type {
  FixtureSpec,
  PartitionSpec,
  RoomLabelSpec,
  SteamRoomSpec,
} from '@/config/floorplans';
import type { SaunaMaterialBundle } from '@/scene/materials/materialFactory';

export function PartitionWallWithDoor({
  spec,
  floorY,
  wallH,
  materials,
  doorsOpen,
}: {
  spec: PartitionSpec;
  floorY: number;
  wallH: number;
  materials: SaunaMaterialBundle;
  doorsOpen: boolean;
}) {
  const dx = spec.x2 - spec.x1;
  const dz = spec.z2 - spec.z1;
  const length = Math.hypot(dx, dz);
  const rotY = -Math.atan2(dz, dx);
  const cx = (spec.x1 + spec.x2) / 2;
  const cz = (spec.z1 + spec.z2) / 2;

  const doorPivotRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (doorPivotRef.current && spec.door) {
      const sign = spec.door.swingSide ?? 1;
      const target = doorsOpen ? sign * Math.PI * 0.44 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        target,
        Math.min(1, delta * 6.5),
      );
    }
  });

  if (!spec.door) {
    return (
      <mesh
        position={[cx, floorY + wallH / 2, cz]}
        rotation={[0, rotY, 0]}
        material={materials.interiorLoungeWood}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, wallH, spec.thickness]} />
      </mesh>
    );
  }

  const dStart = Math.max(0.02, spec.door.offsetFromStart);
  const dEnd = Math.min(length - 0.02, dStart + spec.door.width);
  const dCenter = (dStart + dEnd) / 2 - length / 2;
  const dW = dEnd - dStart;
  const dH = Math.min(wallH - 0.05, spec.door.height);

  const leftLen = dStart;
  const rightLen = Math.max(0, length - dEnd);
  const lintelH = Math.max(0.05, wallH - dH);

  return (
    <group position={[cx, floorY, cz]} rotation={[0, rotY, 0]}>
      {/* Left pier */}
      {leftLen > 0.02 && (
        <mesh
          position={[-length / 2 + leftLen / 2, wallH / 2, 0]}
          material={materials.interiorLoungeWood}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[leftLen, wallH, spec.thickness]} />
        </mesh>
      )}
      {/* Right pier */}
      {rightLen > 0.02 && (
        <mesh
          position={[length / 2 - rightLen / 2, wallH / 2, 0]}
          material={materials.interiorLoungeWood}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[rightLen, wallH, spec.thickness]} />
        </mesh>
      )}
      {/* Lintel above door */}
      <mesh
        position={[dCenter, dH + lintelH / 2, 0]}
        material={materials.interiorLoungeWood}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[dW + 0.02, lintelH, spec.thickness]} />
      </mesh>

      {/* Door Frame + Animated Leaf */}
      <group position={[dCenter, 0, 0]}>
        <mesh position={[-dW / 2 + 0.02, dH / 2, 0]} material={materials.trimMetal}>
          <boxGeometry args={[0.04, dH, spec.thickness + 0.02]} />
        </mesh>
        <mesh position={[dW / 2 - 0.02, dH / 2, 0]} material={materials.trimMetal}>
          <boxGeometry args={[0.04, dH, spec.thickness + 0.02]} />
        </mesh>
        <mesh position={[0, dH - 0.02, 0]} material={materials.trimMetal}>
          <boxGeometry args={[dW, 0.04, spec.thickness + 0.02]} />
        </mesh>

        <group ref={doorPivotRef} position={[-dW / 2 + 0.04, 0, 0]}>
          {spec.door.kind === 'glass' ? (
            <group position={[(dW - 0.08) / 2, (dH - 0.04) / 2, 0]}>
              <mesh material={materials.glass}>
                <boxGeometry args={[dW - 0.08, dH - 0.05, 0.016]} />
              </mesh>
              <mesh position={[(dW - 0.08) / 2 - 0.08, 0.05, 0.025]} material={materials.steamRoomWood}>
                <boxGeometry args={[0.03, 0.34, 0.026]} />
              </mesh>
            </group>
          ) : (
            <group position={[(dW - 0.08) / 2, (dH - 0.04) / 2, 0]}>
              <mesh material={materials.interiorLoungeWood} castShadow>
                <boxGeometry args={[dW - 0.08, dH - 0.05, 0.04]} />
              </mesh>
              <mesh position={[(dW - 0.08) / 2 - 0.08, -0.04, 0.035]} material={materials.trimMetal}>
                <boxGeometry args={[0.022, 0.14, 0.03]} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

export function SaunaBenchSet({
  steam,
  floorY,
  materials,
  hasArchLighting,
}: {
  steam: SteamRoomSpec;
  floorY: number;
  materials: SaunaMaterialBundle;
  hasArchLighting: boolean;
}) {
  const w = steam.xMax - steam.xMin;
  const d = steam.zMax - steam.zMin;
  const cx = (steam.xMin + steam.xMax) / 2;
  const cz = (steam.zMin + steam.zMax) / 2;

  const benchDepth = 0.56;
  const lowDepth = 0.42;

  // Render exact CAD bench arrangement per benchPattern
  const renderBenchRun = (
    bx: number,
    bz: number,
    bw: number,
    bd: number,
    ledOffset: [number, number],
    key: string,
    isLower = false,
  ) => (
    <group key={key}>
      <mesh
        position={[bx, floorY + (isLower ? 0.44 : 0.86), bz]}
        material={materials.steamRoomWood}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[bw, 0.06, bd]} />
      </mesh>
      {hasArchLighting && (
        <mesh
          position={[bx + ledOffset[0], floorY + (isLower ? 0.395 : 0.815), bz + ledOffset[1]]}
          material={materials.ledEmissive}
        >
          <boxGeometry
            args={[
              bw > bd ? Math.max(0.4, bw - 0.12) : 0.024,
              0.018,
              bd > bw ? Math.max(0.4, bd - 0.12) : 0.024,
            ]}
          />
        </mesh>
      )}
    </group>
  );

  if (steam.benchPattern === 'straight-right') {
    const bx = steam.xMax - benchDepth / 2 - 0.03;
    const lx = bx - benchDepth / 2 - lowDepth / 2 + 0.04;
    const len = Math.max(1.2, d - 0.14);
    return (
      <group>
        {renderBenchRun(bx, cz, benchDepth, len, [-benchDepth * 0.42, 0], 'sr-top')}
        {renderBenchRun(lx, cz, lowDepth, len, [-lowDepth * 0.42, 0], 'sr-low', true)}
      </group>
    );
  }

  if (steam.benchPattern === 'L-left-front') {
    // Upper along left (-X) and front (+Z)
    const lx = steam.xMin + benchDepth / 2 + 0.03;
    const fz = steam.zMax - benchDepth / 2 - 0.03;
    return (
      <group>
        {renderBenchRun(lx, cz, benchDepth, Math.max(1.0, d - 0.1), [benchDepth * 0.42, 0], 'llf-l-top')}
        {renderBenchRun(
          lx + benchDepth / 2 + lowDepth / 2 - 0.04,
          cz - 0.25,
          lowDepth,
          Math.max(0.8, d - 0.72),
          [lowDepth * 0.42, 0],
          'llf-l-low',
          true,
        )}
        {renderBenchRun(cx + 0.24, fz, Math.max(0.8, w - 0.58), benchDepth, [0, -benchDepth * 0.42], 'llf-f-top')}
      </group>
    );
  }

  if (steam.benchPattern === 'L-left-rear') {
    // Upper along left (-X) and rear (-Z)
    const lx = steam.xMin + benchDepth / 2 + 0.03;
    const rz = steam.zMin + benchDepth / 2 + 0.03;
    return (
      <group>
        {renderBenchRun(lx, cz, benchDepth, Math.max(1.0, d - 0.1), [benchDepth * 0.42, 0], 'llr-l-top')}
        {renderBenchRun(
          lx + benchDepth / 2 + lowDepth / 2 - 0.04,
          cz + 0.24,
          lowDepth,
          Math.max(0.9, d - 0.7),
          [lowDepth * 0.42, 0],
          'llr-l-low',
          true,
        )}
        {renderBenchRun(cx + 0.24, rz, Math.max(0.8, w - 0.58), benchDepth, [0, benchDepth * 0.42], 'llr-r-top')}
      </group>
    );
  }

  // 'L-right-rear': Upper along right (+X) and rear (-Z)
  const rx = steam.xMax - benchDepth / 2 - 0.03;
  const rz = steam.zMin + benchDepth / 2 + 0.03;
  return (
    <group>
      {renderBenchRun(rx, cz, benchDepth, Math.max(1.0, d - 0.1), [-benchDepth * 0.42, 0], 'lrr-r-top')}
      {renderBenchRun(
        rx - benchDepth / 2 - lowDepth / 2 + 0.04,
        cz + 0.24,
        lowDepth,
        Math.max(0.9, d - 0.7),
        [-lowDepth * 0.42, 0],
        'lrr-r-low',
        true,
      )}
      {renderBenchRun(cx - 0.22, rz, Math.max(0.8, w - 0.56), benchDepth, [0, benchDepth * 0.42], 'lrr-b-top')}
    </group>
  );
}

export function InteriorFixture({
  spec,
  floorY,
  materials,
  hasArchLighting,
}: {
  spec: FixtureSpec;
  floorY: number;
  materials: SaunaMaterialBundle;
  hasArchLighting: boolean;
}) {
  switch (spec.kind) {
    case 'shower': {
      const [x, z] = spec.pos;
      return (
        <group position={[x, floorY, z]} rotation={[0, spec.rotY ?? 0, 0]}>
          {/* Porcelain shower base tray */}
          <mesh position={[0, 0.03, 0]} receiveShadow>
            <boxGeometry args={[spec.width, 0.05, spec.depth]} />
            <meshStandardMaterial color="#E6E8EA" roughness={0.35} />
          </mesh>
          {/* Wooden duckboard */}
          <mesh position={[0, 0.068, 0]} material={materials.deckWood} receiveShadow>
            <boxGeometry args={[spec.width * 0.74, 0.025, spec.depth * 0.74]} />
          </mesh>
          {/* Black rain shower column */}
          <mesh position={[0, 1.05, -spec.depth / 2 + 0.09]} material={materials.trimMetal} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 1.95, 10]} />
          </mesh>
          <mesh position={[0, 2.0, -spec.depth / 2 + 0.25]} material={materials.trimMetal}>
            <cylinderGeometry args={[0.13, 0.13, 0.02, 16]} />
          </mesh>
          {/* Tempered glass side divider */}
          <mesh position={[spec.width / 2 - 0.01, 1.02, 0]} material={materials.showerGlass}>
            <boxGeometry args={[0.014, 1.98, spec.depth * 0.92]} />
          </mesh>
        </group>
      );
    }

    case 'toilet': {
      const [x, z] = spec.pos;
      return (
        <group position={[x, floorY, z]} rotation={[0, spec.rotY, 0]}>
          {/* Bowl & tank */}
          <mesh position={[0, 0.21, 0.08]} castShadow>
            <cylinderGeometry args={[0.17, 0.14, 0.4, 14]} />
            <meshStandardMaterial color="#F2F3F4" roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.43, 0.08]}>
            <cylinderGeometry args={[0.18, 0.18, 0.04, 14]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.56, -0.14]} castShadow>
            <boxGeometry args={[0.36, 0.44, 0.16]} />
            <meshStandardMaterial color="#F2F3F4" roughness={0.22} />
          </mesh>
        </group>
      );
    }

    case 'vanity': {
      const [x, z] = spec.pos;
      const w = spec.width ?? 0.65;
      return (
        <group position={[x, floorY, z]} rotation={[0, spec.rotY, 0]}>
          <mesh position={[0, 0.42, 0]} material={materials.interiorLoungeWood} castShadow>
            <boxGeometry args={[w, 0.78, 0.44]} />
          </mesh>
          <mesh position={[0, 0.84, 0]}>
            <boxGeometry args={[w * 0.72, 0.08, 0.34]} />
            <meshStandardMaterial color="#F4F5F6" roughness={0.2} />
          </mesh>
          <mesh position={[0, 1.48, -0.19]}>
            <cylinderGeometry args={[0.26, 0.26, 0.02, 20]} />
            <meshStandardMaterial color="#DCE6EC" metalness={0.85} roughness={0.12} />
          </mesh>
          {hasArchLighting && (
            <mesh position={[0, 1.48, -0.205]} material={materials.ledEmissive}>
              <cylinderGeometry args={[0.28, 0.28, 0.01, 20]} />
            </mesh>
          )}
        </group>
      );
    }

    case 'tableAndBenches': {
      return (
        <group>
          <mesh
            position={[spec.tablePos[0], floorY + 0.72, spec.tablePos[1]]}
            material={materials.interiorLoungeWood}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[spec.tableSize[0], 0.045, spec.tableSize[1]]} />
          </mesh>
          <mesh
            position={[spec.tablePos[0], floorY + 0.36, spec.tablePos[1]]}
            material={materials.darkWood}
            castShadow
          >
            <boxGeometry args={[spec.tableSize[0] * 0.65, 0.7, spec.tableSize[1] * 0.45]} />
          </mesh>
          {spec.benches.map((b, i) => (
            <mesh
              key={`b-${i}`}
              position={[b.pos[0], floorY + 0.44, b.pos[1]]}
              material={materials.interiorLoungeWood}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[b.size[0], 0.055, b.size[1]]} />
            </mesh>
          ))}
        </group>
      );
    }

    case 'sofaSet': {
      const w = spec.sofaWidth ?? 1.85;
      return (
        <group>
          <group position={[spec.sofaPos[0], floorY, spec.sofaPos[1]]} rotation={[0, spec.sofaRotY, 0]}>
            <mesh position={[0, 0.22, 0]} material={materials.fabricSofa} castShadow receiveShadow>
              <boxGeometry args={[w, 0.28, 0.8]} />
            </mesh>
            <mesh position={[0, 0.52, -0.3]} material={materials.fabricSofa} castShadow>
              <boxGeometry args={[w, 0.4, 0.18]} />
            </mesh>
            <mesh position={[-w / 2 + 0.07, 0.36, 0]} material={materials.fabricSofa} castShadow>
              <boxGeometry args={[0.14, 0.34, 0.8]} />
            </mesh>
            <mesh position={[w / 2 - 0.07, 0.36, 0]} material={materials.fabricSofa} castShadow>
              <boxGeometry args={[0.14, 0.34, 0.8]} />
            </mesh>
          </group>
          {spec.tablePos && (
            <mesh
              position={[spec.tablePos[0], floorY + 0.36, spec.tablePos[1]]}
              material={materials.interiorLoungeWood}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.85, 0.04, 0.52]} />
            </mesh>
          )}
          {spec.tvPos && (
            <mesh
              position={[spec.tvPos[0], floorY + 1.38, spec.tvPos[1]]}
              rotation={[0, spec.tvRotY ?? 0, 0]}
            >
              <boxGeometry args={[1.1, 0.64, 0.04]} />
              <meshStandardMaterial color="#121417" roughness={0.22} metalness={0.35} />
            </mesh>
          )}
        </group>
      );
    }

    case 'kitchenette': {
      const fridgeAtEnd = spec.fridgeEnd === 'end';
      const fridgeX = fridgeAtEnd ? spec.length / 2 - 0.31 : -spec.length / 2 + 0.31;
      const cStart = spec.hasFridge && !fridgeAtEnd ? -spec.length / 2 + 0.64 : -spec.length / 2;
      const cEnd = spec.hasFridge && fridgeAtEnd ? spec.length / 2 - 0.64 : spec.length / 2;
      const cLen = Math.max(0.5, cEnd - cStart);
      const cCenter = (cStart + cEnd) / 2;
      return (
        <group position={[spec.pos[0], floorY, spec.pos[1]]} rotation={[0, spec.rotY, 0]}>
          {/* Lower cabinets */}
          <mesh position={[cCenter, 0.44, 0]} material={materials.trimMetal} castShadow receiveShadow>
            <boxGeometry args={[cLen, 0.86, 0.6]} />
          </mesh>
          {/* Oak countertop */}
          <mesh position={[cCenter, 0.88, 0]} material={materials.interiorLoungeWood} castShadow>
            <boxGeometry args={[cLen + 0.02, 0.04, 0.62]} />
          </mesh>
          {/* Stainless sink */}
          <mesh position={[cCenter - cLen * 0.24, 0.905, 0]}>
            <boxGeometry args={[Math.min(0.44, cLen * 0.42), 0.014, 0.42]} />
            <meshStandardMaterial color="#AEB4B8" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Induction hob */}
          <mesh position={[cCenter + cLen * 0.24, 0.905, 0]}>
            <boxGeometry args={[Math.min(0.52, cLen * 0.42), 0.012, 0.46]} />
            <meshStandardMaterial color="#141619" roughness={0.18} />
          </mesh>
          {/* Tall fridge */}
          {spec.hasFridge && (
            <mesh position={[fridgeX, 0.98, 0]} castShadow>
              <boxGeometry args={[0.6, 1.92, 0.62]} />
              <meshStandardMaterial color="#D8DCDE" roughness={0.35} metalness={0.2} />
            </mesh>
          )}
        </group>
      );
    }

    case 'roundDining': {
      const [x, z] = spec.pos;
      return (
        <group position={[x, floorY, z]}>
          <mesh position={[0, 0.74, 0]} material={materials.interiorLoungeWood} castShadow receiveShadow>
            <cylinderGeometry args={[0.52, 0.52, 0.04, 24]} />
          </mesh>
          <mesh position={[0, 0.37, 0]} material={materials.darkWood} castShadow>
            <cylinderGeometry args={[0.06, 0.18, 0.72, 12]} />
          </mesh>
          {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang, i) => (
            <group
              key={`dc-${i}`}
              position={[Math.cos(ang) * 0.68, 0, Math.sin(ang) * 0.68]}
              rotation={[0, -ang + Math.PI / 2, 0]}
            >
              <mesh position={[0, 0.44, 0]} material={materials.fabricSofa} castShadow>
                <boxGeometry args={[0.4, 0.05, 0.4]} />
              </mesh>
              <mesh position={[0, 0.66, 0.18]} material={materials.fabricSofa} castShadow>
                <boxGeometry args={[0.4, 0.4, 0.05]} />
              </mesh>
            </group>
          ))}
        </group>
      );
    }

    case 'doubleBed': {
      const [x, z] = spec.pos;
      return (
        <group position={[x, floorY, z]} rotation={[0, spec.rotY, 0]}>
          <mesh position={[0, 0.22, 0]} material={materials.interiorLoungeWood} castShadow receiveShadow>
            <boxGeometry args={[1.68, 0.32, 2.04]} />
          </mesh>
          <mesh position={[0, 0.65, -0.96]} material={materials.interiorLoungeWood} castShadow>
            <boxGeometry args={[1.68, 0.88, 0.08]} />
          </mesh>
          <mesh position={[0, 0.42, 0.04]} material={materials.fabricSofa} castShadow>
            <boxGeometry args={[1.56, 0.18, 1.9]} />
          </mesh>
          {/* Twin pillows */}
          {[-0.38, 0.38].map((px, i) => (
            <mesh key={`pil-${i}`} position={[px, 0.54, -0.68]} castShadow>
              <boxGeometry args={[0.62, 0.1, 0.38]} />
              <meshStandardMaterial color="#F5F3EE" roughness={0.9} />
            </mesh>
          ))}
          {/* Nightstands */}
          {[-1.08, 1.08].map((nx, i) => (
            <mesh key={`ns-${i}`} position={[nx, 0.24, -0.78]} material={materials.interiorLoungeWood} castShadow>
              <boxGeometry args={[0.42, 0.44, 0.42]} />
            </mesh>
          ))}
        </group>
      );
    }

    case 'wardrobe': {
      const [x, z] = spec.pos;
      return (
        <mesh
          position={[x, floorY + 1.04, z]}
          rotation={[0, spec.rotY, 0]}
          material={materials.interiorLoungeWood}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[spec.width, 2.08, 0.58]} />
        </mesh>
      );
    }

    case 'utilityRack': {
      const [x, z] = spec.pos;
      return (
        <group position={[x, floorY, z]} rotation={[0, spec.rotY, 0]}>
          {/* Electric water heater boiler cylinder */}
          <mesh position={[-0.38, 1.45, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.72, 14]} />
            <meshStandardMaterial color="#ECEEEF" roughness={0.3} />
          </mesh>
          {/* Shelving rack */}
          <mesh position={[0.25, 0.9, 0]} material={materials.trimMetal} castShadow>
            <boxGeometry args={[0.8, 1.75, 0.42]} />
          </mesh>
        </group>
      );
    }
  }
}

export function CutawayRoomLabels({
  labels,
  floorY,
  visible,
}: {
  labels: RoomLabelSpec[];
  floorY: number;
  visible: boolean;
}) {
  if (!visible) return null;
  return (
    <group>
      {labels.map((lbl) => (
        <Html
          key={lbl.id}
          position={[lbl.pos[0], floorY + 1.65, lbl.pos[1]]}
          center
          distanceFactor={14}
          zIndexRange={[10, 0]}
        >
          <div className="pointer-events-none hidden select-none whitespace-nowrap rounded-lg border border-white/25 bg-[#101A14]/90 px-2 py-1 text-center shadow-md backdrop-blur-sm sm:block">
            <div className="text-[10px] font-bold leading-tight text-white">{lbl.name}</div>
            <div className="text-[9px] font-extrabold leading-tight text-[#DFD5C2]">
              {lbl.areaText}
            </div>
          </div>
        </Html>
      ))}
    </group>
  );
}
