// The system map: the portfolio drawn as an architecture diagram.
//
// Every node is a part of the "system": you (the client), the gateway (me),
// four services (three open-source projects and my career), and the shared
// platform underneath, which is one node per skill group in portfolio.ts.
// Edges are the calls between them, and the map animates simulated requests
// along them.
//
// Each node has two positions, one per layout, in the units of that layout's
// viewBox. `d` is the wide layout (left to right), `m` the narrow one (top to
// bottom).

import { experience, person, projects, skillGroups } from "./portfolio";

export type NodeKind = "client" | "gateway" | "service" | "platform";
export type Point = readonly [number, number];

export type MapNode = {
  id: string;
  kind: NodeKind;
  /** The name on the node, in a monospace face. */
  label: string;
  /** One short line under the name. */
  meta: string;
  color: string;
  /** Where the node links when JavaScript is off: a section on the page. */
  href: string;
  d: Point;
  m: Point;
};

export type MapEdge = {
  from: string;
  to: string;
  /** What travels along the edge, shown in the inspector. */
  note: string;
};

export const layouts = {
  d: { width: 1200, height: 640 },
  m: { width: 400, height: 1000 },
} as const;
export type LayoutKey = keyof typeof layouts;

const group = (id: string) => {
  const g = skillGroups.find((s) => s.id === id);
  if (!g) throw new Error(`Unknown skill group: ${id}`);
  return g;
};
const project = (slug: string) => {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project: ${slug}`);
  return p;
};

// Short names for the platform nodes, written like service names.
const platformLabels: Record<string, string> = {
  frontend: "web-ui",
  languages: "runtime",
  ai: "ai-tooling",
  backend: "api-layer",
  data: "data-bus",
  security: "auth",
  platform: "cloud",
};

const platformPositions: Record<string, { d: Point; m: Point }> = {
  frontend: { d: [1030, 50], m: [105, 610] },
  languages: { d: [1030, 140], m: [295, 610] },
  ai: { d: [1030, 230], m: [105, 715] },
  backend: { d: [1030, 320], m: [295, 715] },
  data: { d: [1030, 410], m: [105, 820] },
  security: { d: [1030, 500], m: [295, 820] },
  platform: { d: [1030, 590], m: [200, 925] },
};

const servicePositions: Record<string, { d: Point; m: Point }> = {
  gargantua: { d: [640, 110], m: [105, 315] },
  "form-pilot": { d: [640, 245], m: [295, 315] },
  "medassist-ai": { d: [640, 380], m: [105, 440] },
};

export const nodes: MapNode[] = [
  {
    id: "client",
    kind: "client",
    label: "you",
    meta: "browser client",
    color: "#94a3b8",
    href: "#contact",
    d: [95, 320],
    m: [200, 45],
  },
  {
    id: "gateway",
    kind: "gateway",
    label: "mayur",
    meta: person.title,
    color: "#22d3ee",
    href: "#about",
    d: [340, 320],
    m: [200, 168],
  },
  ...["gargantua", "form-pilot", "medassist-ai"].map((slug): MapNode => {
    const p = project(slug);
    return {
      id: slug,
      kind: "service",
      label: p.name,
      meta: p.stack.slice(0, 3).join(" · "),
      color: p.accent,
      href: `#svc-${slug}`,
      ...servicePositions[slug],
    };
  }),
  {
    id: "career",
    kind: "service",
    label: "career",
    meta: `${experience.length} releases · 6+ years`,
    color: "#a78bfa",
    href: "#experience",
    d: [640, 515],
    m: [295, 440],
  },
  ...Object.keys(platformLabels).map((id): MapNode => {
    const g = group(id);
    return {
      id,
      kind: "platform",
      label: platformLabels[id],
      meta: g.name,
      color: g.color,
      href: `#platform-${id}`,
      ...platformPositions[id],
    };
  }),
];

export const edges: MapEdge[] = [
  { from: "client", to: "gateway", note: "HTTPS, the page you're reading" },
  { from: "gateway", to: "gargantua", note: "Routes /work/gargantua" },
  { from: "gateway", to: "form-pilot", note: "Routes /work/form-pilot" },
  { from: "gateway", to: "medassist-ai", note: "Routes /work/medassist-ai" },
  { from: "gateway", to: "career", note: "Routes /experience" },
  {
    from: "gateway",
    to: "security",
    note: "Secure by design, from the first sprint",
  },
  { from: "gargantua", to: "frontend", note: "React and Three.js interface" },
  { from: "gargantua", to: "languages", note: "GLSL shaders and TypeScript" },
  { from: "form-pilot", to: "frontend", note: "WXT browser extension" },
  { from: "form-pilot", to: "backend", note: "Fastify service" },
  { from: "form-pilot", to: "data", note: "SQLite, local-first" },
  {
    from: "form-pilot",
    to: "ai",
    note: "LLM fill plans with confidence scores",
  },
  { from: "medassist-ai", to: "ai", note: "LangGraph flow" },
  { from: "medassist-ai", to: "backend", note: "FastAPI backend" },
  { from: "medassist-ai", to: "data", note: "PostgreSQL" },
  { from: "career", to: "backend", note: "NestJS and Fastify microservices" },
  { from: "career", to: "platform", note: "AWS architecture and delivery" },
  {
    from: "career",
    to: "security",
    note: "JWT, RBAC and ABAC to OWASP guidelines",
  },
];

export const nodeById = new Map(nodes.map((n) => [n.id, n]));

export const dependsOn = (id: string) => edges.filter((e) => e.from === id);
export const calledBy = (id: string) => edges.filter((e) => e.to === id);

export const kindLabel: Record<NodeKind, string> = {
  client: "client",
  gateway: "gateway",
  service: "service",
  platform: "platform",
};

/**
 * The control points of an edge's curve in one layout. The wide layout flows
 * left to right and the narrow one top to bottom, so the curve leaves and
 * enters along that direction. The page draws the curve as an SVG path, and
 * the traffic script walks the same curve, so packets stay on the line.
 */
export function edgeCurve(
  edge: Pick<MapEdge, "from" | "to">,
  layout: LayoutKey,
): [Point, Point, Point, Point] {
  const a = nodeById.get(edge.from)![layout];
  const b = nodeById.get(edge.to)![layout];
  if (layout === "d") {
    const k = Math.max(60, (b[0] - a[0]) * 0.5);
    return [a, [a[0] + k, a[1]], [b[0] - k, b[1]], b];
  }
  const k = Math.max(40, (b[1] - a[1]) * 0.5);
  return [a, [a[0], a[1] + k], [b[0], b[1] - k], b];
}

export function curvePath(c: [Point, Point, Point, Point]): string {
  const f = (p: Point) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  return `M${f(c[0])} C${f(c[1])} ${f(c[2])} ${f(c[3])}`;
}
