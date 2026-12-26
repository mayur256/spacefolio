// Runs the wave field behind the page: plain WebGL, no framework, a few KB.
import type { SectionId } from "@/data/portfolio";
import { detectQuality, type Quality } from "@/lib/device";
import { fragmentSource, vertexSource } from "./shader";

/** A point source: x as a fraction of the half-width, y in world units, weight. */
type Src = readonly [number, number, number];
type FieldState = {
  src: readonly [Src, Src, Src, Src];
  /** Wave number of the point sources. Higher means tighter fringes. */
  k: number;
  /** Plane wave: angle, wave number, weight. */
  plane: readonly [number, number, number];
  gain: number;
  /** How much to calm the reading side of the screen, 0 to 1. */
  mask: number;
  /** 1 draws the real part as standing rings instead of the density. */
  real?: number;
};

const OFF: Src = [0, 0, 0];

// One state per section. The page starts in a rich superposition and, as you
// scroll, the field simplifies until the contact section holds a single
// definite state: concentric rings around one source.
export const fieldStates: Record<SectionId, FieldState> = {
  hero: {
    src: [
      [0.5, 0.35, 1],
      [0.86, -0.32, 0.9],
      [0.22, -0.62, 0.75],
      [0.95, 0.72, 0.7],
    ],
    k: 16,
    plane: [0.6, 10, 0.3],
    gain: 1,
    mask: 1,
  },
  about: {
    src: [[-0.7, 0.5, 1], [0.62, -0.42, 1], [0.1, 0.92, 0.55], OFF],
    k: 13,
    plane: [2.1, 8, 0.2],
    gain: 0.62,
    mask: 0,
  },
  skills: {
    // Four sources on a ring: a standing, orbital-like pattern.
    src: [
      [0.05, 0, 1],
      [0.85, 0, 1],
      [0.45, 0.55, 1],
      [0.45, -0.55, 1],
    ],
    k: 19,
    plane: [0, 0, 0],
    gain: 0.78,
    mask: 0,
  },
  work: {
    // Two coherent sources close together: double-slit fringes.
    src: [[-1.04, 0.17, 1], [-1.04, -0.17, 1], OFF, OFF],
    k: 26,
    plane: [0, 0, 0],
    gain: 0.72,
    mask: 0,
  },
  experience: {
    // Calm, long waves while there's a lot to read.
    src: [[0.95, 0.85, 0.7], [-0.9, -0.95, 0.5], OFF, OFF],
    k: 10,
    plane: [1.15, 7, 0.6],
    gain: 0.45,
    mask: 0,
  },
  approach: {
    src: [[-0.55, -0.5, 1], [0.55, -0.5, 1], [0, 0.6, 1], OFF],
    k: 18,
    plane: [0, 0, 0],
    gain: 0.62,
    mask: 0,
  },
  contact: {
    src: [[0, 0, 1], OFF, OFF, OFF],
    k: 15,
    plane: [0, 0, 0],
    gain: 0.6,
    mask: 0,
    real: 0.85,
  },
};

const LEN = 12 + 3 + 4; // src (4 x 3), plane (3), k, gain, mask, real

function pack(s: FieldState): Float32Array<ArrayBuffer> {
  const out = new Float32Array(LEN);
  s.src.forEach((v, i) => out.set(v, i * 3));
  out.set(s.plane, 12);
  out[15] = s.k;
  out[16] = s.gain;
  out[17] = s.mask;
  out[18] = s.real ?? 0;
  return out;
}

export type Field = {
  setSection(id: SectionId): void;
  /** A measurement ripple at a point on the screen, in CSS pixels. */
  ripple(clientX: number, clientY: number): void;
  readonly quality: Quality;
};

type Options = {
  reducedMotion: boolean;
  /** Called if WebGL stops working after start-up, so the page can fall back. */
  onFail: () => void;
};

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn("[field]", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/** Starts the field on a canvas. Returns null when WebGL can't run here. */
export function startField(
  canvas: HTMLCanvasElement,
  { reducedMotion, onFail }: Options,
): Field | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: "low-power",
    });
  } catch {
    gl = null;
  }
  if (!gl) return null;

  const quality = detectQuality(gl);
  const low = quality === "low";

  const vs = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource(!low));
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  // One triangle that covers the screen.
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl!.getUniformLocation(prog, name);
  const U = {
    res: u("uRes"),
    cell: u("uCell"),
    time: u("uTime"),
    src: u("uSrc[0]"),
    plane: u("uPlane"),
    k: u("uK"),
    norm: u("uNorm"),
    gain: u("uGain"),
    real: u("uReal"),
    mask: u("uMask"),
    drift: u("uDrift"),
    ptr: u("uPtr"),
    rip: u("uRip[0]"),
  };

  // ---- state ----
  let current: Float32Array<ArrayBuffer> = pack(fieldStates.hero);
  let target: Float32Array<ArrayBuffer> = current.slice();
  const ripples = new Float32Array([
    0, 0, -99, 0, 0, -99, 0, 0, -99, 0, 0, -99,
  ]);
  let nextRipple = 0;
  let time = reducedMotion ? 4.2 : 0;
  let scale = 1;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let raf = 0;
  let running = false;
  let dead = false;

  const ptr = { x: 0, y: 0, strength: 0, target: 0, lastMove: -1e9 };
  const portrait = () => width < height;

  function resize() {
    const cssW = canvas.clientWidth || window.innerWidth;
    const cssH = canvas.clientHeight || window.innerHeight;
    const cap = low ? 1 : 1.75;
    pixelRatio = Math.min(window.devicePixelRatio || 1, cap) * scale;
    width = Math.max(1, Math.round(cssW * pixelRatio));
    height = Math.max(1, Math.round(cssH * pixelRatio));
    canvas.width = width;
    canvas.height = height;
    gl!.viewport(0, 0, width, height);
    if (reducedMotion) draw();
  }

  function toWorld(clientX: number, clientY: number): [number, number] {
    const x = clientX * pixelRatio;
    const y = height - clientY * pixelRatio;
    return [((x - width / 2) / height) * 2, ((y - height / 2) / height) * 2];
  }

  function draw() {
    if (dead) return;
    const g = gl!;
    const aspect = width / height;
    const srcs = new Float32Array(12);
    let weight = 0;
    for (let i = 0; i < 4; i++) {
      srcs[i * 3] = current[i * 3] * aspect;
      srcs[i * 3 + 1] = current[i * 3 + 1];
      srcs[i * 3 + 2] = current[i * 3 + 2];
      weight += current[i * 3 + 2];
    }
    weight += current[14];

    const cellCss = window.innerWidth >= 768 ? 13 : 15;
    g.uniform2f(U.res, width, height);
    g.uniform1f(U.cell, cellCss * pixelRatio);
    g.uniform1f(U.time, time);
    g.uniform3fv(U.src, srcs);
    g.uniform3f(U.plane, current[12], current[13], current[14]);
    g.uniform1f(U.k, current[15]);
    g.uniform1f(U.norm, 1 / Math.max(0.2, weight * weight));
    g.uniform1f(U.gain, current[16]);
    g.uniform1f(U.real, current[18]);
    g.uniform3f(U.mask, portrait() ? 0 : 1, portrait() ? 1 : 0, current[17]);
    g.uniform1f(
      U.drift,
      reducedMotion
        ? 0
        : (window.scrollY / Math.max(1, window.innerHeight)) * 0.1,
    );
    g.uniform3f(U.ptr, ptr.x, ptr.y, ptr.strength);
    g.uniform3fv(U.rip, ripples);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }

  // ---- loop ----
  let last = performance.now();
  let lastDraw = 0;
  let slowFrames = 0;
  let frames = 0;
  const minInterval = low ? 1000 / 30 : 0;
  const slowAt = low ? 50 : 26;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (now - lastDraw < minInterval - 1) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    const interval = now - lastDraw;
    last = now;
    lastDraw = now;
    time += dt;

    // Ease toward the section's state.
    const ease = 1 - Math.exp(-dt * 1.8);
    for (let i = 0; i < LEN; i++) current[i] += (target[i] - current[i]) * ease;

    // The pointer's measurement fades a moment after it stops moving.
    if (now - ptr.lastMove > 1600) ptr.target = 0;
    ptr.strength += (ptr.target - ptr.strength) * (1 - Math.exp(-dt * 5));

    draw();

    // Drop the resolution if frames run slow for a while.
    frames++;
    if (frames > 30) {
      slowFrames =
        interval > slowAt ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 45 && scale > 0.5) {
        scale = Math.max(0.5, scale * 0.8);
        slowFrames = 0;
        resize();
      }
    }
  }

  function start() {
    if (running || dead || reducedMotion) return;
    running = true;
    last = lastDraw = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // ---- events ----
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () =>
    document.hidden ? stop() : start(),
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      [ptr.x, ptr.y] = toWorld(e.clientX, e.clientY);
      ptr.target = 1;
      ptr.lastMove = performance.now();
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => (ptr.target = 0));
  window.addEventListener(
    "pointerdown",
    (e) => {
      [ptr.x, ptr.y] = toWorld(e.clientX, e.clientY);
      if (e.pointerType === "touch") {
        ptr.target = 1;
        ptr.lastMove = performance.now();
      }
    },
    { passive: true },
  );
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    dead = true;
    stop();
    onFail();
  });

  resize();
  if (reducedMotion) draw();
  else start();

  return {
    quality,
    setSection(id) {
      const s = fieldStates[id];
      if (!s) return;
      target = pack(s);
      if (reducedMotion) {
        current = target.slice();
        draw();
      }
    },
    ripple(clientX, clientY) {
      if (reducedMotion) return;
      const [x, y] = toWorld(clientX, clientY);
      ripples.set([x, y, time], nextRipple * 3);
      nextRipple = (nextRipple + 1) % 4;
    },
  };
}
