import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { detectQuality, prefersReducedMotion } from "@/lib/device";
import type { Quality } from "@/lib/universe-store";
import { universe, useUniverse } from "@/lib/universe-store";

// three.js and the scene load in their own chunk, after the page is idle.
const Scene = lazy(() => import("./Scene"));

class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    universe.getState().setWebgl(false);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function whenIdle(cb: () => void) {
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
  };
  if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 1200 });
  else setTimeout(cb, 200);
}

export default function UniverseIsland() {
  const [config, setConfig] = useState<{
    quality: Quality;
    reducedMotion: boolean;
  } | null>(null);
  const webgl = useUniverse((s) => s.webgl);
  const ready = useUniverse((s) => s.sceneReady);

  useEffect(() => {
    const quality = detectQuality();
    if (!quality) {
      universe.getState().setWebgl(false);
      return;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    whenIdle(() =>
      setConfig({ quality, reducedMotion: prefersReducedMotion() }),
    );
    const onChange = () =>
      setConfig((c) => (c ? { ...c, reducedMotion: motion.matches } : c));
    motion.addEventListener("change", onChange);
    return () => motion.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("no-webgl", !webgl);
    document.documentElement.classList.toggle("scene-ready", webgl && ready);
  }, [webgl, ready]);

  if (!config || !webgl) return null;

  return (
    <div className="universe-canvas" aria-hidden="true">
      <SceneBoundary>
        <Suspense fallback={null}>
          <Scene
            quality={config.quality}
            reducedMotion={config.reducedMotion}
          />
        </Suspense>
      </SceneBoundary>
    </div>
  );
}
