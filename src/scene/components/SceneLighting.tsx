import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { GraphicsPreset, LightingMood } from '@/store/useConfiguratorStore';
import { getPreloadedAssets } from '@/scene/assets/sceneAssetPreloader';
import { SkyDome } from './SkyDome';

function ProceduralEnvFallback({ mood }: { mood: LightingMood }) {
  const isEve = mood === 'evening';
  const isSun = mood === 'sunset';
  return (
    <Environment frames={1} resolution={256} environmentIntensity={isEve ? 0.24 : isSun ? 0.52 : 0.72}>
      <Lightformer
        form="rect"
        intensity={isEve ? 0.55 : isSun ? 2.4 : 2.3}
        color={isEve ? '#6B88C8' : isSun ? '#FFB273' : '#FFFDF8'}
        position={[6, 7, 7]}
        scale={[12, 8, 1]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={isEve ? 0.35 : 1.0}
        color={isEve ? '#394D7A' : isSun ? '#889AD2' : '#DCE8FF'}
        position={[-7, 5, -4]}
        scale={[10, 6, 1]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="ring"
        intensity={isEve ? 0.22 : 0.75}
        color={isEve ? '#D4804A' : '#FFFFFF'}
        position={[0, 10, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[10, 10, 1]}
      />
    </Environment>
  );
}

export function ShadowMapController({
  bakeKey,
  animating,
}: {
  bakeKey: string;
  animating: boolean;
}) {
  const { gl } = useThree();
  const animUntilRef = useRef(0);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const t1 = window.setTimeout(() => {
      gl.shadowMap.needsUpdate = true;
    }, 300);
    const t2 = window.setTimeout(() => {
      gl.shadowMap.needsUpdate = true;
    }, 1200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [gl, bakeKey]);

  useEffect(() => {
    animUntilRef.current = performance.now() + 1800;
  }, [animating]);

  useFrame(() => {
    if (performance.now() < animUntilRef.current) {
      gl.shadowMap.needsUpdate = true;
    }
  });

  return null;
}

function PreloadedEnvironment({
  mood,
  envIntensity,
}: {
  mood: LightingMood;
  envIntensity: number;
}) {
  const { gl, scene } = useThree();

  const bakedTargets = useMemo(() => {
    const hdris = getPreloadedAssets().hdris;
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const out: Record<LightingMood, THREE.WebGLRenderTarget | null> = {
      day: hdris.day ? pmrem.fromEquirectangular(hdris.day) : null,
      sunset: hdris.sunset ? pmrem.fromEquirectangular(hdris.sunset) : null,
      evening: hdris.evening ? pmrem.fromEquirectangular(hdris.evening) : null,
    };
    pmrem.dispose();
    return out;
  }, [gl]);

  useEffect(() => {
    return () => {
      Object.values(bakedTargets).forEach((rt) => rt?.dispose());
    };
  }, [bakedTargets]);

  useEffect(() => {
    const target = bakedTargets[mood];
    if (target) {
      scene.environment = target.texture;
      scene.environmentIntensity = envIntensity;
    }
    return () => {
      if (target && scene.environment === target.texture) {
        scene.environment = null;
      }
    };
  }, [scene, bakedTargets, mood, envIntensity]);

  if (!bakedTargets[mood]) {
    return <ProceduralEnvFallback mood={mood} />;
  }
  return null;
}

export function SceneLighting({
  mood,
  graphicsPreset,
  shadowBakeKey,
  contactShadowsKey,
}: {
  mood: LightingMood;
  graphicsPreset: GraphicsPreset;
  shadowBakeKey: string;
  contactShadowsKey: string;
}) {
  const isSun = mood === 'sunset';
  const isEve = mood === 'evening';

  const shadowSize = graphicsPreset === 'ultra' ? 2048 : graphicsPreset === 'standard' ? 1536 : 1024;
  const envIntensity = isEve ? 0.26 : isSun ? 0.56 : 0.74;

  return (
    <>
      <color attach="background" args={[isEve ? '#0B121E' : isSun ? '#C4886A' : '#9BB5D4']} />
      <fog
        attach="fog"
        args={[isEve ? '#0C1422' : isSun ? '#C28562' : '#CBDCEB', 26, isEve ? 88 : 85]}
      />
      <SkyDome mood={mood} />
      <PreloadedEnvironment mood={mood} envIntensity={envIntensity} />

      <ambientLight
        intensity={isEve ? 0.08 : isSun ? 0.14 : 0.16}
        color={isEve ? '#5576B8' : isSun ? '#E8B899' : '#DCEBFF'}
      />

      <hemisphereLight
        intensity={isEve ? 0.20 : isSun ? 0.44 : 0.56}
        color={isEve ? '#6A8BD0' : isSun ? '#FFBF8F' : '#B2D2FF'}
        groundColor={isEve ? '#131920' : isSun ? '#4F4034' : '#6E6350'}
      />

      {/* Key Sun / Moon Directional Light */}
      <directionalLight
        key={`key-${graphicsPreset}`}
        position={isEve ? [10, 11, 8] : isSun ? [17, 4.2, 8.5] : [14.5, 8.2, 6.2]}
        intensity={isEve ? 0.44 : isSun ? 2.85 : 3.2}
        color={isEve ? '#7FA2E0' : isSun ? '#FFAB66' : '#FFE9C8'}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={2.0}
        shadow-camera-far={44}
        shadow-camera-left={-11.5}
        shadow-camera-right={11.5}
        shadow-camera-top={9.5}
        shadow-camera-bottom={-8.5}
        shadow-bias={-0.00025}
        shadow-normalBias={0.018}
      />

      {/* Cool sky shadow-side fill light */}
      {!isEve && (
        <directionalLight
          position={[-11, 6.5, -6.5]}
          intensity={isSun ? 0.52 : 0.46}
          color={isSun ? '#7D92CC' : '#B7D6FF'}
        />
      )}

      {graphicsPreset !== 'eco' && (
        <ContactShadows
          key={`cs-${contactShadowsKey}-${graphicsPreset}`}
          position={[0, 0.006, 0]}
          opacity={isEve ? 0.36 : isSun ? 0.45 : 0.50}
          scale={18}
          blur={1.5}
          far={2.8}
          frames={1}
          resolution={graphicsPreset === 'ultra' ? 1024 : 512}
        />
      )}
    </>
  );
}
