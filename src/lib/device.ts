import type { Quality } from "@/lib/universe-store";

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Returns null when WebGL can't run here at all. */
export function detectQuality(): Quality | null {
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const canvas = document.createElement("canvas");
    gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
  } catch {
    gl = null;
  }
  if (!gl) return null;

  let renderer = "";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  if (info)
    renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? "");
  gl.getExtension("WEBGL_lose_context")?.loseContext();

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(
    renderer,
  );
  const weak =
    software ||
    nav.connection?.saveData === true ||
    (nav.deviceMemory ?? 8) <= 4 ||
    (navigator.hardwareConcurrency ?? 8) <= 4;
  return weak ? "low" : "high";
}
