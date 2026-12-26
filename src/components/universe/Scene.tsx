import { useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import type { Quality } from "@/lib/universe-store";
import { universe } from "@/lib/universe-store";
import Starfield from "./Starfield";
import Nebula from "./Nebula";
import Star from "./Star";
import SkillSystem from "./SkillSystem";
import CameraRig from "./CameraRig";

/** With reduced motion the scene renders on demand: redraw on every change. */
function DemandInvalidator() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => universe.subscribe(() => invalidate(30)), [invalidate]);
  return null;
}

export default function Scene({
  quality,
  reducedMotion,
}: {
  quality: Quality;
  reducedMotion: boolean;
}) {
  const maxDpr = quality === "high" ? 1.75 : 1;
  const [dpr, setDpr] = useState(
    Math.min(window.devicePixelRatio || 1, maxDpr),
  );

  return (
    <Canvas
      dpr={dpr}
      frameloop={reducedMotion ? "demand" : "always"}
      camera={{ position: [0, 0.35, 7.4], fov: 55, near: 0.1, far: 600 }}
      gl={{
        antialias: quality === "high",
        alpha: true,
        powerPreference: "high-performance",
        stencil: false,
      }}
      style={{ touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color("#05070d"), 0);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          universe.getState().setWebgl(false);
        });
        requestAnimationFrame(() => universe.getState().setSceneReady(true));
      }}
      onPointerMissed={() => universe.getState().select(null)}
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr(Math.min(window.devicePixelRatio || 1, maxDpr))}
        onFallback={() => setDpr(1)}
      />
      {reducedMotion && <DemandInvalidator />}
      <ambientLight intensity={0.28} />
      <Starfield
        count={quality === "high" ? 4200 : 1600}
        animate={!reducedMotion}
      />
      {quality === "high" && <Nebula animate={!reducedMotion} />}
      <Star animate={!reducedMotion} segments={quality === "high" ? 64 : 32} />
      <SkillSystem quality={quality} reducedMotion={reducedMotion} />
      <CameraRig reducedMotion={reducedMotion} />
    </Canvas>
  );
}
