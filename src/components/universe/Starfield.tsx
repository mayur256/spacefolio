import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlpha = 0.55 + 0.45 * sin(uTime * (0.4 + aSeed * 1.8) + aSeed * 40.0);
    vColor = color;
    gl_PointSize = min(aSize * uPixelRatio * (260.0 / -mv.z), 7.0 * uPixelRatio);
  }
`;

const fragment = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, d), 1.7);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

export default function Starfield({
  count,
  animate,
}: {
  count: number;
  animate: boolean;
}) {
  const ref = useRef<THREE.Points>(null);
  const dpr = useThree((s) => s.viewport.dpr);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const tints = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#c7d2fe"),
      new THREE.Color("#a5f3fc"),
      new THREE.Color("#fde68a"),
    ];
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      v.randomDirection().multiplyScalar(45 + Math.random() * 110);
      positions.set([v.x, v.y, v.z], i * 3);
      const c =
        tints[Math.random() < 0.7 ? 0 : 1 + Math.floor(Math.random() * 3)];
      colors.set([c.r, c.g, c.b], i * 3);
      sizes[i] = 0.5 + Math.pow(Math.random(), 3) * 2.4;
      seeds[i] = Math.random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry, material };
  }, [count]);

  material.uniforms.uPixelRatio.value = dpr;

  useFrame((_, delta) => {
    if (!animate || !ref.current) return;
    material.uniforms.uTime.value += delta;
    ref.current.rotation.y += delta * 0.006;
    ref.current.rotation.x += delta * 0.002;
  });

  return (
    <points
      ref={ref}
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
}
