import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LightingMood } from '@/store/useConfiguratorStore';
import { withBase } from '@/scene/utils/assets';

const VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uDayPano;
  uniform sampler2D uSunPano;
  uniform sampler2D uEvePano;
  uniform float uHasDayTex;
  uniform float uHasSunTex;
  uniform float uHasEveTex;
  uniform float uDayW;
  uniform float uSunW;
  uniform float uEveW;
  uniform float uAzimuthOffset;
  varying vec3 vDir;

  const float PI = 3.14159265359;

  vec2 dirToEquirect(vec3 d) {
    float phi = atan(d.z, d.x) + uAzimuthOffset;
    float u = fract(phi / (2.0 * PI) + 0.5);
    float v = clamp(asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5, 0.002, 0.998);
    return vec2(u, v);
  }

  vec3 samplePano(sampler2D tex, float hasTex, vec3 fb, vec2 uv, float gain) {
    vec3 c = hasTex > 0.5 ? texture2D(tex, uv).rgb : fb;
    return (c * c) * gain;
  }

  void main() {
    vec3 dir = normalize(vDir);
    vec2 uv = dirToEquirect(dir);

    float y = clamp(dir.y, 0.0, 1.0);
    vec3 fbDay = mix(vec3(0.78, 0.85, 0.93), vec3(0.24, 0.49, 0.82), pow(y, 0.55));
    vec3 fbSun = mix(vec3(0.95, 0.64, 0.44), vec3(0.26, 0.34, 0.58), pow(y, 0.65));
    vec3 fbEve = mix(vec3(0.14, 0.16, 0.24), vec3(0.03, 0.05, 0.12), pow(y, 0.5));

    vec3 col = vec3(0.0);
    if (uDayW > 0.001) {
      col += samplePano(uDayPano, uHasDayTex, fbDay, uv, 1.18) * uDayW;
    }
    if (uSunW > 0.001) {
      col += samplePano(uSunPano, uHasSunTex, fbSun, uv, 1.16) * uSunW;
    }
    if (uEveW > 0.001) {
      col += samplePano(uEvePano, uHasEveTex, fbEve, uv, 1.15) * uEveW;
    }

    // Mie sun-scatter halo aligned with daytime & sunset key sun azimuth
    vec3 sunDir = normalize(mix(vec3(14.5, 7.2, 5.2), vec3(16.0, 3.0, 7.0), uSunW));
    float sunAlign = clamp(dot(dir, sunDir), 0.0, 1.0);
    float sa2 = sunAlign * sunAlign;
    float sa8 = (sa2 * sa2) * (sa2 * sa2);
    float mieDay = (sa2 * 0.14 + sa8 * 0.46) * uDayW;
    float mieSun = (sa2 * 0.24 + sa8 * 0.68) * uSunW;
    col += vec3(1.0, 0.88, 0.68) * mieDay + vec3(1.0, 0.62, 0.34) * mieSun;

    // Seamless horizon atmospheric blend matching scene fog
    vec3 hazeDay = vec3(0.60, 0.71, 0.82);
    vec3 hazeSun = vec3(0.76, 0.52, 0.38);
    vec3 hazeEve = vec3(0.05, 0.07, 0.12);
    vec3 horizonHaze = hazeDay * uDayW + hazeSun * uSunW + hazeEve * uEveW;
    float hazeBand = exp(-abs(dir.y + 0.01) * 16.0) * 0.32;
    col = mix(col, horizonHaze, hazeBand);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const SKY_PANO_MAP: Record<
  LightingMood,
  { path: string; texKey: 'uDayPano' | 'uSunPano' | 'uEvePano'; flagKey: 'uHasDayTex' | 'uHasSunTex' | 'uHasEveTex' }
> = {
  day: { path: '/textures/backdrop/day_sky_pano.webp', texKey: 'uDayPano', flagKey: 'uHasDayTex' },
  sunset: { path: '/textures/backdrop/sunset_sky_pano.webp', texKey: 'uSunPano', flagKey: 'uHasSunTex' },
  evening: { path: '/textures/backdrop/evening_sky_pano.webp', texKey: 'uEvePano', flagKey: 'uHasEveTex' },
};

export function SkyDome({ mood }: { mood: LightingMood }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const loadedRef = useRef<Record<LightingMood, boolean>>({ day: false, sunset: false, evening: false });

  const uniforms = useMemo(
    () => ({
      uDayPano: { value: new THREE.Texture() },
      uSunPano: { value: new THREE.Texture() },
      uEvePano: { value: new THREE.Texture() },
      uHasDayTex: { value: 0.0 },
      uHasSunTex: { value: 0.0 },
      uHasEveTex: { value: 0.0 },
      uDayW: { value: mood === 'day' ? 1.0 : 0.0 },
      uSunW: { value: mood === 'sunset' ? 1.0 : 0.0 },
      uEveW: { value: mood === 'evening' ? 1.0 : 0.0 },
      uAzimuthOffset: { value: 0.95 },
    }),
    [],
  );

  useEffect(() => {
    if (loadedRef.current[mood]) return;
    loadedRef.current[mood] = true;
    const { path, texKey, flagKey } = SKY_PANO_MAP[mood];
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(withBase(path), (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      if (matRef.current) {
        matRef.current.uniforms[texKey].value = tex;
        matRef.current.uniforms[flagKey].value = 1.0;
      }
    });
  }, [mood]);

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    const step = Math.min(1, delta * 4.5);
    const tDay = mood === 'day' ? 1 : 0;
    const tSun = mood === 'sunset' ? 1 : 0;
    const tEve = mood === 'evening' ? 1 : 0;
    mat.uniforms.uDayW.value = THREE.MathUtils.lerp(mat.uniforms.uDayW.value, tDay, step);
    mat.uniforms.uSunW.value = THREE.MathUtils.lerp(mat.uniforms.uSunW.value, tSun, step);
    mat.uniforms.uEveW.value = THREE.MathUtils.lerp(mat.uniforms.uEveW.value, tEve, step);
  });

  return (
    <mesh scale={[120, 120, 120]} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
