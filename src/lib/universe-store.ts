import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";
import type { SectionId } from "@/data/portfolio";

export type Quality = "high" | "low";

export interface UniverseState {
  /** The page section nearest the middle of the screen. */
  section: SectionId;
  /** Index of the skill group (planet) the visitor picked, if any. */
  selected: number | null;
  /** Index of the planet or list item under the pointer or focus. */
  hovered: number | null;
  /** True once the 3D scene has drawn its first frame. */
  sceneReady: boolean;
  /** False when WebGL is missing or the scene failed. */
  webgl: boolean;
  setSection: (section: SectionId) => void;
  select: (index: number | null) => void;
  hover: (index: number | null) => void;
  setSceneReady: (ready: boolean) => void;
  setWebgl: (ok: boolean) => void;
}

// A vanilla store so plain <script> tags and every React island share one
// instance (Vite puts this module in a shared chunk).
export const universe = createStore<UniverseState>()((set) => ({
  section: "hero",
  selected: null,
  hovered: null,
  sceneReady: false,
  webgl: true,
  setSection: (section) => set({ section }),
  select: (selected) => set({ selected }),
  hover: (hovered) => set({ hovered }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  setWebgl: (webgl) => set({ webgl }),
}));

export function useUniverse<T>(selector: (state: UniverseState) => T): T {
  return useStore(universe, selector);
}
