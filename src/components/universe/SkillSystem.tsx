import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { skillGroups } from "@/data/portfolio";
import { universe, useUniverse } from "@/lib/universe-store";
import { orbitClock, orbitPosition, orbits, planetPositions } from "./orbits";

function OrbitRing({ index, active }: { index: number; active: boolean }) {
  const material = useRef<THREE.LineBasicMaterial>(null);
  const geometry = useMemo(() => {
    const o = orbits[index];
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 160; k++) {
      const a = (k / 160) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * o.radius,
          Math.sin(a) * o.radius * o.tilt,
          Math.sin(a) * o.radius,
        ),
      );
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [index]);

  useFrame((_, delta) => {
    if (material.current)
      easing.damp(
        material.current,
        "opacity",
        active ? 0.55 : 0.12,
        0.25,
        delta,
      );
  });

  return (
    <lineLoop geometry={geometry}>
      <lineBasicMaterial
        ref={material}
        color={skillGroups[index].color}
        transparent
        opacity={0.12}
        depthWrite={false}
      />
    </lineLoop>
  );
}

function Moons({
  index,
  count,
  animate,
}: {
  index: number;
  count: number;
  animate: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const size = orbits[index].size;
  useFrame((_, delta) => {
    if (animate && group.current)
      group.current.rotation.y += delta * (0.5 + index * 0.05);
  });
  return (
    <group ref={group} rotation={[0.35 * (index % 2 ? 1 : -1), 0, 0.2]}>
      {Array.from({ length: count }, (_, k) => {
        const a = (k / count) * Math.PI * 2;
        const r = size * 1.9 + (k % 3) * 0.14;
        return (
          <mesh
            key={k}
            position={[
              Math.cos(a) * r,
              Math.sin(a * 2) * 0.08,
              Math.sin(a) * r,
            ]}
          >
            <sphereGeometry args={[0.045 + (k % 2) * 0.02, 8, 8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

function Planet({
  index,
  showLabels,
  moons,
  animate,
  segments,
}: {
  index: number;
  showLabels: boolean;
  moons: boolean;
  animate: boolean;
  segments: number;
}) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const atmosphere = useRef<THREE.MeshBasicMaterial>(null);
  const selected = useUniverse((s) => s.selected === index);
  const hovered = useUniverse((s) => s.hovered === index);
  const anySelected = useUniverse((s) => s.selected !== null);
  const g = skillGroups[index];
  const o = orbits[index];
  const color = useMemo(() => new THREE.Color(g.color), [g.color]);

  useFrame((_, delta) => {
    if (!group.current || !body.current) return;
    orbitPosition(index, orbitClock.t, group.current.position);
    planetPositions[index].copy(group.current.position);
    if (animate) body.current.rotation.y += delta * 0.4;
    const target = selected ? 1.35 : hovered ? 1.22 : anySelected ? 0.85 : 1;
    easing.damp3(body.current.scale, [target, target, target], 0.2, delta);
    if (atmosphere.current) {
      easing.damp(
        atmosphere.current,
        "opacity",
        selected || hovered ? 0.32 : 0.14,
        0.2,
        delta,
      );
    }
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    universe.getState().hover(index);
    document.body.style.cursor = "pointer";
  };
  const onOut = () => {
    if (universe.getState().hovered === index) universe.getState().hover(null);
    document.body.style.cursor = "";
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const { selected: current, select } = universe.getState();
    select(current === index ? null : index);
  };

  return (
    <group ref={group}>
      <mesh ref={body}>
        <sphereGeometry args={[o.size, segments, segments]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.18}
          roughness={0.55}
          metalness={0.1}
        />
        <mesh scale={1.22}>
          <sphereGeometry args={[o.size, segments, segments]} />
          <meshBasicMaterial
            ref={atmosphere}
            color={color}
            transparent
            opacity={0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.BackSide}
          />
        </mesh>
      </mesh>
      {moons && (
        <Moons index={index} count={g.skills.length} animate={animate} />
      )}
      {/* A bigger invisible target, so planets are easy to tap on a phone. */}
      <mesh onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <sphereGeometry args={[Math.max(o.size * 2.4, 1), 12, 12]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      {showLabels && (
        <Html
          position={[0, o.size + 0.55, 0]}
          center
          zIndexRange={[20, 0]}
          style={{ pointerEvents: "none" }}
        >
          <span
            aria-hidden="true"
            className={`planet-label${selected ? " is-selected" : ""}${hovered ? " is-hovered" : ""}`}
            style={{ "--planet": g.color } as React.CSSProperties}
          >
            {g.name}
          </span>
        </Html>
      )}
    </group>
  );
}

export default function SkillSystem({
  quality,
  reducedMotion,
}: {
  quality: "high" | "low";
  reducedMotion: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const section = useUniverse((s) => s.section);
  const selected = useUniverse((s) => s.selected);
  const hovered = useUniverse((s) => s.hovered);
  const visible = section !== "hero";
  const showLabels = section === "skills";
  const animate = !reducedMotion;
  const segments = quality === "high" ? 40 : 20;

  useEffect(() => {
    if (reducedMotion) orbitClock.t = 6;
  }, [reducedMotion]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (animate) {
      easing.damp(orbitClock, "speed", selected !== null ? 0 : 1, 0.5, dt);
      orbitClock.t += dt * orbitClock.speed;
    }
    if (!root.current) return;
    const s = visible ? 1 : 0.001;
    if (reducedMotion) root.current.scale.setScalar(s);
    else easing.damp3(root.current.scale, [s, s, s], 0.45, dt);
    root.current.visible = root.current.scale.x > 0.01;
  });

  return (
    <group ref={root} scale={0.001}>
      {skillGroups.map((g, i) => (
        <OrbitRing
          key={`ring-${g.id}`}
          index={i}
          active={selected === i || hovered === i}
        />
      ))}
      {skillGroups.map((g, i) => (
        <Planet
          key={g.id}
          index={i}
          showLabels={showLabels}
          moons={quality === "high"}
          animate={animate}
          segments={segments}
        />
      ))}
    </group>
  );
}
