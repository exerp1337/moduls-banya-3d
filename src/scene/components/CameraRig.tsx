import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { SaunaModelSpec } from '@/config/saunaModels';
import type { CameraPreset } from '@/store/useConfiguratorStore';

interface CameraGoal {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

function getCameraGoal(model: SaunaModelSpec, preset: CameraPreset): CameraGoal {
  const span = Math.max(model.widthM, model.depthM);
  const scale = span / 6.5;

  switch (preset) {
    case 'terrace':
      return {
        position: new THREE.Vector3(-4.2 * scale, 2.05, 5.8 * scale),
        target: new THREE.Vector3(-0.9, 1.35, 0.3),
      };
    case 'cutaway':
      // High front-top overview matching CAD blueprint orientation (-Z top, +Z bottom, -X left, +X right)
      return {
        position: new THREE.Vector3(0.0, 9.2 * scale, 4.6 * scale),
        target: new THREE.Vector3(0, 0.85, 0.25),
      };
    case 'interior':
      return {
        position: new THREE.Vector3(2.4 * scale, 1.85, 4.2 * scale),
        target: new THREE.Vector3(0.4, 1.25, -0.2),
      };
    case 'side':
      return {
        position: new THREE.Vector3(8.2 * scale, 2.4, 2.4 * scale),
        target: new THREE.Vector3(0, 1.45, 0),
      };
    case 'hero':
    default:
      // 3/4 architectural hero view showing both main front facade and right gable/window wall
      return {
        position: new THREE.Vector3(6.6 * scale, 2.85 * Math.max(1, scale * 0.9), 7.8 * scale),
        target: new THREE.Vector3(0, 1.45, 0.1),
      };
  }
}

export function CameraRig({
  model,
  cameraPreset,
  cameraTrigger,
}: {
  model: SaunaModelSpec;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const animatingRef = useRef(false);
  const goalRef = useRef<CameraGoal>(getCameraGoal(model, cameraPreset));

  useEffect(() => {
    goalRef.current = getCameraGoal(model, cameraPreset);
    animatingRef.current = true;
  }, [model.id, cameraPreset, cameraTrigger]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (animatingRef.current) {
      const alpha = Math.min(1, delta * 5.2);
      camera.position.lerp(goalRef.current.position, alpha);
      controls.target.lerp(goalRef.current.target, alpha);
      controls.update();

      if (
        camera.position.distanceTo(goalRef.current.position) < 0.04 &&
        controls.target.distanceTo(goalRef.current.target) < 0.04
      ) {
        animatingRef.current = false;
      }
    }
  });

  const maxDist = Math.max(18, model.widthM * 2.6);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={3.6}
      maxDistance={maxDist}
      minPolarAngle={0.18}
      maxPolarAngle={Math.PI / 2 - 0.045}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}
