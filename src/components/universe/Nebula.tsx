import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { nebulaTexture } from "./textures";

const LAYERS = [
  {
    seed: 7,
    colors: ["#6d28d9", "#4338ca", "#1e3a8a"],
    position: [-30, 12, -80],
    scale: 150,
    opacity: 0.55,
  },
  {
    seed: 21,
    colors: ["#0e7490", "#1d4ed8", "#7c3aed"],
    position: [40, -18, -95],
    scale: 170,
    opacity: 0.4,
  },
  {
    seed: 42,
    colors: ["#be185d", "#7c3aed", "#312e81"],
    position: [10, 30, -110],
    scale: 190,
    opacity: 0.3,
  },
] as const;

export default function Nebula({ animate }: { animate: boolean }) {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  const textures = useMemo(
    () => LAYERS.map((l) => nebulaTexture(l.seed, [...l.colors])),
    [],
  );

  // The clouds ride along with the camera like a sky dome, turning slowly,
  // so they stay behind the scene from every camera angle.
  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.position.copy(camera.position);
    group.current.quaternion.copy(camera.quaternion);
    if (!animate) return;
    group.current.children.forEach((child, i) => {
      child.rotation.z += delta * 0.006 * (i % 2 === 0 ? 1 : -1);
    });
  });

  return (
    <group ref={group}>
      {LAYERS.map((l, i) => (
        <mesh
          key={l.seed}
          renderOrder={-1}
          position={l.position as unknown as [number, number, number]}
        >
          <planeGeometry args={[l.scale, l.scale]} />
          <meshBasicMaterial
            map={textures[i]}
            transparent
            opacity={l.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
