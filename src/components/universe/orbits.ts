import * as THREE from "three";
import { skillGroups } from "@/data/portfolio";

// Orbit layout for the skill planets. Shared by the planets and the camera,
// so the camera can fly to a planet's live position.
export const orbits = skillGroups.map((group, i) => ({
  radius: 4.4 + i * 1.5,
  speed: 0.24 / (1 + i * 0.42),
  phase: i * 2.399963, // golden angle, so planets start spread out
  size: 0.3 + Math.min(group.skills.length, 9) * 0.035,
  tilt: (i % 2 === 0 ? 1 : -1) * (0.04 + i * 0.012),
}));

export const planetPositions = orbits.map(() => new THREE.Vector3());

// Orbit time. It slows to a stop while a planet is selected.
export const orbitClock = { t: 0, speed: 1 };

export function orbitPosition(i: number, t: number, out: THREE.Vector3) {
  const o = orbits[i];
  const a = o.phase + t * o.speed;
  return out.set(
    Math.cos(a) * o.radius,
    Math.sin(a) * o.radius * o.tilt,
    Math.sin(a) * o.radius,
  );
}

// Pointer position over the whole window, -1..1, for gentle parallax.
// The canvas sits behind the page, so it can't track the pointer itself.
export const pointer = { x: 0, y: 0 };
if (typeof window !== "undefined") {
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );
}
