import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { easing } from "maath";
import type { SectionId } from "@/data/portfolio";
import { universe } from "@/lib/universe-store";
import { orbits, planetPositions, pointer } from "./orbits";

type Shot = {
  position: [number, number, number];
  target: [number, number, number];
  /** Shift the picture right (x) or up (y), as a share of the screen, so the
   *  subject sits beside the text rather than under it. */
  shift: (wide: boolean) => [number, number];
};

const SHOTS: Record<SectionId, Shot> = {
  hero: {
    position: [0, 0.35, 7.4],
    target: [0, 0, 0],
    shift: (w) => (w ? [0.24, 0] : [0, 0.2]),
  },
  about: {
    position: [9, 3.5, 17],
    target: [0, 0, 0],
    shift: (w) => (w ? [-0.22, 0] : [0, 0.25]),
  },
  skills: {
    position: [0, 11, 25],
    target: [0, -0.5, 0],
    shift: (w) => (w ? [0.2, 0] : [0, 0.22]),
  },
  work: { position: [-17, 7, 25], target: [0, 0, 0], shift: () => [0, 0] },
  experience: {
    position: [2, 26, 12],
    target: [0, 0, 0],
    shift: (w) => (w ? [0.25, 0] : [0, 0]),
  },
  approach: { position: [19, -4, 21], target: [0, 0, 0], shift: () => [0, 0] },
  contact: {
    position: [0, 1.2, 9.5],
    target: [0, 0, 0],
    shift: (w) => (w ? [0, 0.12] : [0, 0.22]),
  },
};

const desiredPos = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
const outward = new THREE.Vector3();

export default function CameraRig({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const look = useRef(new THREE.Vector3());
  const shift = useRef({ x: 0, y: 0 });
  const applied = useRef({ x: NaN, y: NaN, w: 0, h: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const { section, selected } = universe.getState();
    const { width, height } = state.size;
    const wide = width / height > 1.05;
    const shot = SHOTS[section];
    let [sx, sy] = shot.shift(wide);

    if (section === "skills" && selected !== null) {
      // Fly in to the chosen planet from outside its orbit.
      const p = planetPositions[selected];
      const size = orbits[selected].size;
      outward.set(p.x, 0, p.z).normalize();
      desiredPos.copy(p).addScaledVector(outward, size * 6 + 2.4);
      desiredPos.y += size * 2.6 + 0.9;
      desiredTarget.copy(p);
    } else {
      desiredPos.set(...shot.position);
      desiredTarget.set(...shot.target);
      // On a narrow portrait screen, step back so the outer orbits still fit.
      if (section === "skills" && !wide) {
        const k = Math.min(2.2, Math.max(1, 1.15 / (width / height)));
        desiredPos.sub(desiredTarget).multiplyScalar(k).add(desiredTarget);
      }
    }

    if (!reducedMotion) {
      desiredPos.x += pointer.x * 0.6;
      desiredPos.y -= pointer.y * 0.35;
    }

    if (reducedMotion) {
      camera.position.copy(desiredPos);
      look.current.copy(desiredTarget);
      shift.current.x = sx;
      shift.current.y = sy;
    } else {
      easing.damp3(camera.position, desiredPos, 0.65, dt);
      easing.damp3(look.current, desiredTarget, 0.55, dt);
      easing.damp(shift.current, "x", sx, 0.6, dt);
      easing.damp(shift.current, "y", sy, 0.6, dt);
    }
    camera.lookAt(look.current);

    // Move the projection centre instead of the camera, so the framing
    // works at any screen size.
    const a = applied.current;
    const x = shift.current.x;
    const y = shift.current.y;
    if (
      Math.abs(a.x - x) > 1e-4 ||
      Math.abs(a.y - y) > 1e-4 ||
      a.w !== width ||
      a.h !== height
    ) {
      camera.setViewOffset(
        width,
        height,
        -x * width,
        y * height,
        width,
        height,
      );
      a.x = x;
      a.y = y;
      a.w = width;
      a.h = height;
    }
  });

  return null;
}
