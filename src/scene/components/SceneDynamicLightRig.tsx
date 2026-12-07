import { useMemo } from 'react';
import { getBlueprint } from '@/config/floorplans';
import type { SaunaModelSpec, StoveTypeId } from '@/config/saunaModels';
import type { LightingMood } from '@/store/useConfiguratorStore';

interface LightSlot {
  key: string;
  position: [number, number, number];
  color: string;
  intensity: number;
  distance: number;
  decay: number;
}

const OFF_POS: [number, number, number] = [0, -50, 0];

/**
 * Fixed-slot point-light rig (always renders exactly 14 pointLights so Three.js
 * NUM_POINT_LIGHTS never changes at runtime and shaders never recompile).
 */
export function SceneDynamicLightRig({
  model,
  mood,
  hasArchLighting,
  hasPlungeTub,
  stoveType,
}: {
  model: SaunaModelSpec;
  mood: LightingMood;
  hasArchLighting: boolean;
  hasPlungeTub: boolean;
  stoveType: StoveTypeId;
}) {
  const bp = useMemo(() => getBlueprint(model.id), [model.id]);
  const showOutdoorGlow = hasArchLighting && mood !== 'day';
  const warmRoomIntensity = mood === 'evening' ? 3.2 : mood === 'sunset' ? 2.4 : 1.1;
  const frontZ = model.depthM / 2;

  const slots: LightSlot[] = [];

  // 1. 3 Bollard path lights
  const bollardCoords: [number, number, number][] = [
    [-1.75, 0.66, frontZ + 1.45],
    [2.25, 0.66, frontZ + 2.15],
    [-0.95, 0.66, frontZ + 4.35],
  ];
  for (let i = 0; i < 3; i++) {
    slots.push({
      key: `bollard-${i}`,
      position: bollardCoords[i],
      color: '#FFB668',
      intensity: showOutdoorGlow ? (mood === 'evening' ? 1.5 : 0.75) : 0,
      distance: 4.2,
      decay: 2,
    });
  }

  // 2. 4 Facade sconce lights
  for (let i = 0; i < 4; i++) {
    const sc = bp.sconces[i];
    slots.push({
      key: `sconce-${i}`,
      position: sc
        ? [sc.pos[0] + Math.sin(sc.rotY) * 0.14, sc.pos[1], sc.pos[2] + Math.cos(sc.rotY) * 0.14]
        : OFF_POS,
      color: '#FFB463',
      intensity: sc && showOutdoorGlow ? (mood === 'evening' ? 1.85 : 0.9) : 0,
      distance: 3.6,
      decay: 2,
    });
  }

  // 3. 5 Interior room lights
  const roomY = 0.5 + model.wallHeightM - 0.32;
  for (let i = 0; i < 5; i++) {
    const rl = bp.roomLights[i];
    slots.push({
      key: `room-${i}`,
      position: rl ? [rl[0], roomY, rl[1]] : OFF_POS,
      color: '#FFC88A',
      intensity: rl ? (hasArchLighting ? warmRoomIntensity : warmRoomIntensity * 0.35) : 0,
      distance: 6.2,
      decay: 1.8,
    });
  }

  // 4. 1 Stove ember light
  const [sx, sz] = bp.steamRoom.stovePos;
  const isElec = stoveType === 'electric';
  slots.push({
    key: 'stove-ember',
    position: [sx, 0.5 + (isElec ? 0.65 : 0.45), sz + (isElec ? 0 : -0.22)],
    color: isElec ? '#FF8E47' : '#FF7A2E',
    intensity: isElec ? 0.9 : mood === 'evening' ? 2.2 : 1.3,
    distance: isElec ? 2.5 : 3.2,
    decay: 2,
  });

  // 5. 1 Furako plunge tub water glow light
  slots.push({
    key: 'tub-glow',
    position: [bp.tubDefaultPos[0], bp.tubDefaultPos[1] + 1.35, bp.tubDefaultPos[2] + 0.2],
    color: '#7CD3EE',
    intensity: hasPlungeTub && showOutdoorGlow ? (mood === 'evening' ? 1.4 : 0.7) : 0,
    distance: 3.6,
    decay: 2,
  });

  return (
    <group>
      {slots.map((s) => (
        <pointLight
          key={s.key}
          position={s.position}
          color={s.color}
          intensity={s.intensity}
          distance={s.distance}
          decay={s.decay}
        />
      ))}
    </group>
  );
}
