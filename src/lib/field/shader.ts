// The wave field, drawn in one full-screen pass.
//
// A wavefunction psi is the sum of a few circular waves (point sources) and
// one plane wave. The screen is a lattice of dots: each dot's size is the
// probability density |psi|^2 at its cell, its colour is the phase of psi, and
// it wobbles along the phase, so the whole lattice shimmers like a field that
// hasn't been measured yet. Near the pointer the field "collapses": the
// interference fades into one sharp, still, warm wave packet. Clicks and taps
// send out a measurement ripple.

export const vertexSource = /* glsl */ `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const fragmentSource = (haze: boolean) => /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2  uRes;       // drawing buffer size, px
uniform float uCell;      // lattice cell size, px
uniform float uTime;
uniform vec3  uSrc[4];    // point sources: x, y (world units), weight
uniform vec3  uPlane;     // plane wave: angle, wave number, weight
uniform float uK;         // wave number of the point sources
uniform float uNorm;      // 1 / (sum of weights)^2
uniform float uGain;      // overall brightness for this section
uniform float uReal;      // 0 shows |psi|^2, 1 shows (Re psi)^2: standing rings
uniform vec3  uMask;      // reading mask: direction xy, amount
uniform float uDrift;     // slow scroll drift, world units
uniform vec3  uPtr;       // pointer: x, y (world units), strength 0..1
uniform vec3  uRip[4];    // ripples: x, y, start time

const float TAU = 6.2831853;
const vec3 TEAL    = vec3(0.176, 0.831, 0.749);
const vec3 INDIGO  = vec3(0.506, 0.549, 0.973);
const vec3 FUCHSIA = vec3(0.910, 0.475, 0.976);
const vec3 GOLD    = vec3(0.992, 0.902, 0.620);

vec2 toWorld(vec2 px) {
  return (px - 0.5 * uRes) / uRes.y * 2.0 + vec2(0.0, uDrift);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

vec2 psi(vec2 p) {
  vec2 s = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 src = uSrc[i];
    float d = length(p - src.xy);
    float ph = d * uK - uTime * 1.6 + float(i) * 1.7;
    s += src.z / (1.0 + d * 0.9) * vec2(cos(ph), sin(ph));
  }
  vec2 dir = vec2(cos(uPlane.x), sin(uPlane.x));
  float ph = dot(p, dir) * uPlane.y - uTime * 1.2;
  s += uPlane.z * vec2(cos(ph), sin(ph));
  return s;
}

// A colour for each phase, cycling teal, indigo, fuchsia.
vec3 phaseColor(vec2 s) {
  float t = atan(s.y, s.x) / TAU + 0.5;
  vec3 w = 0.5 + 0.5 * cos(TAU * (t - vec3(0.0, 1.0, 2.0) / 3.0));
  w = w * w;
  return (TEAL * w.x + INDIGO * w.y + FUCHSIA * w.z) / (w.x + w.y + w.z);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 cellId = floor(frag / uCell);
  vec2 center = (cellId + 0.5) * uCell;
  vec2 pc = toWorld(center);

  vec2 s = psi(pc);
  float rho = clamp(mix(dot(s, s), 2.0 * s.x * s.x, uReal) * uNorm * 3.0, 0.0, 1.0);

  // Measurement near the pointer: a still Gaussian packet replaces the
  // interference.
  vec2 ps = pc - vec2(0.0, uDrift); // screen-anchored, for pointer and ripples
  float dp = length(ps - uPtr.xy);
  float m = uPtr.z * exp(-dp * dp / 0.075);
  float packet = exp(-dp * dp / 0.018);
  rho = mix(rho, packet, m);

  // Ripples from clicks and taps.
  float ring = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = uTime - uRip[i].z;
    if (age > 0.0 && age < 2.4) {
      float r = age * 0.95;
      float d = length(ps - uRip[i].xy);
      float x = (d - r) / 0.05;
      ring += exp(-x * x) * (1.0 - age / 2.4);
    }
  }
  rho = clamp(rho + ring * 0.85, 0.0, 1.0);

  // Unmeasured dots wobble along the phase; measured ones sit still.
  float h = hash(cellId);
  float ph = atan(s.y, s.x);
  vec2 wobble = vec2(sin(ph + h * TAU), cos(ph * 1.3 + h * 4.0)) * 0.11 * (1.0 - m);
  vec2 local = (frag - center) / uCell - wobble;
  float dist = length(local);
  float radius = mix(0.035, 0.36, sqrt(rho));
  float aa = 1.4 / uCell;
  float dotA = 1.0 - smoothstep(radius - aa, radius + aa, dist);

  vec3 col = mix(phaseColor(s), GOLD, max(m, ring * 0.6));
  float a = dotA * (0.18 + 0.82 * rho);

${
  haze
    ? `  // A soft continuous glow of the density under the lattice.
  vec2 pf = toWorld(frag);
  vec2 sf = psi(pf);
  float rf = clamp(mix(dot(sf, sf), 2.0 * sf.x * sf.x, uReal) * uNorm * 3.0, 0.0, 1.0);
  rf = mix(rf, exp(-length(pf - vec2(0.0, uDrift) - uPtr.xy) * 9.0), m);
  col = mix(col, phaseColor(sf), 1.0 - dotA);
  a = max(a, rf * rf * 0.085);`
    : ""
}

  // Keep reading areas calmer, and fade the edges.
  vec2 uv = frag / uRes;
  float f = smoothstep(0.0, 1.0, 0.5 + dot(uv - 0.5, uMask.xy) * 1.5);
  float mask = mix(1.0, 0.22 + 0.78 * f, uMask.z);
  vec2 e = uv * (1.0 - uv);
  float vignette = smoothstep(0.0, 0.06, e.x * e.y * 4.0);
  a *= uGain * mask * mix(0.55, 1.0, vignette);

  gl_FragColor = vec4(col * a, a);
}
`;
