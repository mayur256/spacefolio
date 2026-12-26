import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { glowTexture } from "./textures";

const vertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vPos = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// Turbulent surface from a few octaves of value noise, plus a rim glow.
const fragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uHot;
  uniform vec3 uRim;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.07; a *= 0.5; }
    return v;
  }
  void main() {
    vec3 p = normalize(vPos) * 2.4;
    float n = fbm(p + vec3(uTime * 0.07, uTime * 0.04, -uTime * 0.05));
    float n2 = fbm(p * 2.3 - vec3(uTime * 0.11));
    float m = smoothstep(0.28, 0.82, n * 0.75 + n2 * 0.45);
    vec3 col = mix(uDeep, uHot, m);
    float facing = max(dot(normalize(vNormal), normalize(vView)), 0.0);
    col += uRim * pow(1.0 - facing, 2.2) * 1.4;
    col *= 0.85 + 0.3 * facing;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function Star({
  animate,
  segments,
}: {
  animate: boolean;
  segments: number;
}) {
  const surface = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const glow = useMemo(() => glowTexture(), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 3 },
          uDeep: { value: new THREE.Color("#2b1d8f") },
          uHot: { value: new THREE.Color("#8fe9ff") },
          uRim: { value: new THREE.Color("#b49cff") },
        },
      }),
    [],
  );

  useFrame(({ clock }, delta) => {
    if (!animate) return;
    material.uniforms.uTime.value += delta;
    if (surface.current) surface.current.rotation.y += delta * 0.05;
    if (halo.current) {
      const s = 7.2 + Math.sin(clock.elapsedTime * 0.9) * 0.25;
      halo.current.scale.set(s, s, 1);
    }
  });

  return (
    <group>
      <mesh ref={surface} material={material}>
        <sphereGeometry args={[1.15, segments, segments]} />
      </mesh>
      <sprite ref={halo} scale={[7.2, 7.2, 1]}>
        <spriteMaterial
          map={glow}
          color="#7c6cff"
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[18, 18, 1]}>
        <spriteMaterial
          map={glow}
          color="#22d3ee"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight color="#d6dcff" intensity={2.6} decay={0} />
    </group>
  );
}
