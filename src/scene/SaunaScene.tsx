import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { getSaunaModel, SAUNA_MODELS } from '@/config/saunaModels';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';
import { useSaunaMaterials, useSceneTextures } from '@/scene/materials/materialFactory';
import { SceneLighting, ShadowMapController } from './components/SceneLighting';
import { SceneDynamicLightRig } from './components/SceneDynamicLightRig';
import { EnvironmentSite } from './components/EnvironmentSite';
import { SaunaArchitecture } from './components/SaunaArchitecture';
import { CameraRig } from './components/CameraRig';

function FpsMonitor({ onFps }: { onFps: (fps: number) => void }) {
  const framesRef = useRef(0);
  const lastRef = useRef(performance.now());

  useFrame(() => {
    framesRef.current += 1;
    const now = performance.now();
    const elapsed = now - lastRef.current;
    if (elapsed >= 750) {
      const fps = Math.round((framesRef.current * 1000) / elapsed);
      onFps(Math.min(120, Math.max(1, fps)));
      framesRef.current = 0;
      lastRef.current = now;
    }
  });

  return null;
}

function ScreenshotController({
  composerRef,
}: {
  composerRef: MutableRefObject<{ render: (delta?: number) => void } | null>;
}) {
  const { gl, scene, camera } = useThree();
  const registerCaptureFn = useConfiguratorStore((s) => s.registerCaptureFn);

  useEffect(() => {
    const capture = (): string | null => {
      try {
        if (composerRef.current) {
          composerRef.current.render(0.016);
        } else {
          gl.render(scene, camera);
        }
        const dataUrl = gl.domElement.toDataURL('image/png');
        return dataUrl && dataUrl.length > 100 ? dataUrl : null;
      } catch {
        return null;
      }
    };
    registerCaptureFn(capture);
    return () => registerCaptureFn(null);
  }, [gl, scene, camera, composerRef, registerCaptureFn]);

  return null;
}

function SceneWarmupController({
  modelGroupRefs,
  activeModelId,
  onFirstFrame,
}: {
  modelGroupRefs: MutableRefObject<Record<string, THREE.Group | null>>;
  activeModelId: string;
  onFirstFrame?: () => void;
}) {
  const { gl, scene, camera } = useThree();
  const framesRef = useRef(0);
  const warmedRef = useRef(false);
  const readyRef = useRef(false);

  useFrame(() => {
    framesRef.current += 1;
    if (!warmedRef.current && framesRef.current >= 2) {
      warmedRef.current = true;
      for (const grp of Object.values(modelGroupRefs.current)) {
        if (grp) grp.visible = true;
      }
      gl.compile(scene, camera);
      for (const [id, grp] of Object.entries(modelGroupRefs.current)) {
        if (grp) grp.visible = id === activeModelId;
      }
      gl.shadowMap.needsUpdate = true;
    }
    if (!readyRef.current && framesRef.current >= 4) {
      readyRef.current = true;
      onFirstFrame?.();
    }
  });

  return null;
}

function SaunaStageContent({ onFirstFrame }: { onFirstFrame?: () => void }) {
  const modelId = useConfiguratorStore((s) => s.modelId);
  const facadeFinish = useConfiguratorStore((s) => s.facadeFinish);
  const claddingOrientation = useConfiguratorStore((s) => s.claddingOrientation);
  const roofColor = useConfiguratorStore((s) => s.roofColor);
  const steamWood = useConfiguratorStore((s) => s.steamWood);
  const stoveType = useConfiguratorStore((s) => s.stoveType);
  const foundationType = useConfiguratorStore((s) => s.foundationType);
  const hasPlungeTub = useConfiguratorStore((s) => s.hasPlungeTub);
  const hasArchLighting = useConfiguratorStore((s) => s.hasArchLighting);
  const hasPergola = useConfiguratorStore((s) => s.hasPergola);
  const lightingMood = useConfiguratorStore((s) => s.lightingMood);
  const graphicsPreset = useConfiguratorStore((s) => s.graphicsPreset);
  const roofCutaway = useConfiguratorStore((s) => s.roofCutaway);
  const doorsOpen = useConfiguratorStore((s) => s.doorsOpen);
  const cameraPreset = useConfiguratorStore((s) => s.cameraPreset);
  const cameraTrigger = useConfiguratorStore((s) => s.cameraTrigger);
  const setFps = useConfiguratorStore((s) => s.setFps);

  const { gl } = useThree();
  const modelGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const model = useMemo(() => getSaunaModel(modelId), [modelId]);
  const textures = useSceneTextures(graphicsPreset);

  useEffect(() => {
    gl.toneMappingExposure =
      lightingMood === 'evening' ? 1.02 : lightingMood === 'sunset' ? 1.04 : 1.06;
  }, [gl, lightingMood]);

  useEffect(() => {
    document.documentElement.dataset.texturesReady = textures.ready ? 'true' : 'false';
  }, [textures.ready]);
  const materials = useSaunaMaterials(
    textures,
    facadeFinish,
    claddingOrientation,
    roofColor,
    steamWood,
    hasArchLighting,
    lightingMood,
    graphicsPreset,
  );

  const shadowBakeKey = `${modelId}-${lightingMood}-${graphicsPreset}-${foundationType}-${hasPlungeTub}-${hasPergola}-${roofCutaway}-${doorsOpen}-${stoveType}`;

  return (
    <>
      <SceneLighting
        mood={lightingMood}
        graphicsPreset={graphicsPreset}
        shadowBakeKey={shadowBakeKey}
        modelWidth={model.widthM}
        modelDepth={model.depthM}
      />

      <SceneDynamicLightRig
        model={model}
        mood={lightingMood}
        hasArchLighting={hasArchLighting}
        hasPlungeTub={hasPlungeTub}
        stoveType={stoveType}
      />

      <EnvironmentSite
        model={model}
        materials={materials}
        mood={lightingMood}
        graphicsPreset={graphicsPreset}
        hasArchLighting={hasArchLighting}
      />

      {SAUNA_MODELS.map((m) => {
        const active = m.id === modelId;
        return (
          <group
            key={m.id}
            ref={(el) => {
              modelGroupRefs.current[m.id] = el;
            }}
            visible={active}
          >
            <SaunaArchitecture
              model={m}
              materials={materials}
              claddingOrientation={active ? claddingOrientation : m.defaultOrientation}
              facadeFinish={facadeFinish}
              stoveType={stoveType}
              foundationType={foundationType}
              hasPlungeTub={hasPlungeTub}
              hasArchLighting={hasArchLighting}
              hasPergola={hasPergola}
              roofCutaway={roofCutaway}
              doorsOpen={doorsOpen}
              mood={lightingMood}
              graphicsPreset={graphicsPreset}
              isActive={active}
            />
          </group>
        );
      })}

      <CameraRig model={model} cameraPreset={cameraPreset} cameraTrigger={cameraTrigger} />
      <ShadowMapController bakeKey={shadowBakeKey} animating={roofCutaway || doorsOpen} />
      <FpsMonitor onFps={setFps} />
      <SceneWarmupController
        modelGroupRefs={modelGroupRefs}
        activeModelId={modelId}
        onFirstFrame={onFirstFrame}
      />
    </>
  );
}

export function SaunaScene({ onFirstFrame }: { onFirstFrame?: () => void }) {
  const lightingMood = useConfiguratorStore((s) => s.lightingMood);
  const graphicsPreset = useConfiguratorStore((s) => s.graphicsPreset);
  const composerRef = useRef<{ render: (delta?: number) => void } | null>(null);

  const dpr: [number, number] =
    graphicsPreset === 'ultra' ? [1, 2] : graphicsPreset === 'standard' ? [1, 1.5] : [1, 1.0];

  const useBloom = graphicsPreset !== 'eco';

  const exposure = lightingMood === 'evening' ? 1.02 : lightingMood === 'sunset' ? 1.04 : 1.06;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#101A14]">
      <Canvas
        shadows={graphicsPreset === 'eco' ? 'soft' : 'percentage'}
        dpr={dpr}
        camera={{ position: [6.4, 2.8, 7.6], fov: 40, near: 0.2, far: 180 }}
        gl={{
          antialias: graphicsPreset !== 'eco',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: exposure,
          preserveDrawingBuffer: true,
        }}
        style={{ width: '100%', height: '100%', touchAction: 'none' }}
      >
        <Suspense fallback={null}>
          <SaunaStageContent onFirstFrame={onFirstFrame} />
        </Suspense>
        <ScreenshotController composerRef={composerRef} />

        {useBloom && (
          <EffectComposer ref={composerRef as never} multisampling={4}>
            <Bloom
              mipmapBlur
              resolutionScale={0.5}
              luminanceThreshold={lightingMood === 'day' ? 1.28 : 0.96}
              luminanceSmoothing={0.34}
              intensity={lightingMood === 'evening' ? 0.54 : lightingMood === 'sunset' ? 0.42 : 0.14}
              radius={0.62}
            />
          </EffectComposer>
        )}
      </Canvas>

      {/* Subtle photographic edge vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            lightingMood === 'evening'
              ? 'radial-gradient(ellipse at center, transparent 58%, rgba(4,8,16,0.42) 100%)'
              : 'radial-gradient(ellipse at center, transparent 66%, rgba(16,26,20,0.16) 100%)',
        }}
      />
    </div>
  );
}
