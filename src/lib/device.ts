export type Quality = "high" | "low";

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Picks a quality tier for the wave field. Weak or software GPUs, low-memory
 * devices, few cores and Save-Data all get the lighter tier.
 */
export function detectQuality(gl: WebGLRenderingContext): Quality {
  let renderer = "";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  if (info)
    renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? "");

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
