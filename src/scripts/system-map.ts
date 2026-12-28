// The live system map. Three jobs:
//  1. Trace: hovering or focusing a node lights its edges and neighbours.
//  2. Inspect: selecting a node opens the inspector dialog on its panel.
//  3. Traffic: simulated requests travel the edges as small packets.
//
// The node links work without this script: each one jumps to its section.
// The traffic never runs with prefers-reduced-motion unless the visitor
// presses Play, stops when the map is off screen or the tab is hidden, and
// can be paused at any time with the button above the map.

type Curve = [number, number, number, number, number, number, number, number];
type Graph = {
  nodes: Record<string, { c: string; k: string; l: string }>;
  edges: { from: string; to: string; d: Curve; m: Curve }[];
};
type Layout = "d" | "m";

type Packet = {
  g: SVGGElement;
  edge: number;
  t: number;
  dur: number;
  rest: number[];
  line?: HTMLLIElement;
};

const SVG = "http://www.w3.org/2000/svg";
const STORE_KEY = "system-map:traffic";

const root = document.querySelector<HTMLElement>("[data-map]");
if (root?.dataset.graph) init(root, JSON.parse(root.dataset.graph) as Graph);

function init(root: HTMLElement, graph: Graph) {
  const stage = root.querySelector<HTMLElement>("[data-map-stage]")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 719px)");
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const lowPower =
    nav.connection?.saveData === true ||
    (navigator.hardwareConcurrency ?? 8) <= 4;

  const nodeEls = new Map<string, HTMLAnchorElement>();
  stage
    .querySelectorAll<HTMLAnchorElement>("[data-node]")
    .forEach((a) => nodeEls.set(a.dataset.node!, a));

  const svgs = {
    d: stage.querySelector<SVGSVGElement>('svg[data-layout="d"]')!,
    m: stage.querySelector<SVGSVGElement>('svg[data-layout="m"]')!,
  };
  const edgeEls = {
    d: [...svgs.d.querySelectorAll<SVGPathElement>(".edge")],
    m: [...svgs.m.querySelectorAll<SVGPathElement>(".edge")],
  };

  const outgoing = new Map<string, number[]>();
  const incoming = new Map<string, number[]>();
  graph.edges.forEach((e, i) => {
    outgoing.set(e.from, [...(outgoing.get(e.from) ?? []), i]);
    incoming.set(e.to, [...(incoming.get(e.to) ?? []), i]);
  });

  /* ---------- trace ---------- */

  let hovered: string | null = null;
  let selected: string | null = null;
  let litEdges = new Set<number>();

  const applyTrace = () => {
    const id = hovered ?? selected;
    stage.classList.toggle("is-tracing", !!id);
    litEdges = new Set(
      id ? [...(outgoing.get(id) ?? []), ...(incoming.get(id) ?? [])] : [],
    );
    const litNodes = new Set<string>(id ? [id] : []);
    for (const i of litEdges) {
      litNodes.add(graph.edges[i].from);
      litNodes.add(graph.edges[i].to);
    }
    for (const k of ["d", "m"] as const)
      edgeEls[k].forEach((p, i) =>
        p.classList.toggle("is-lit", litEdges.has(i)),
      );
    nodeEls.forEach((el, nid) =>
      el.classList.toggle("is-lit", litNodes.has(nid)),
    );
    for (const p of packets)
      p.g.classList.toggle("is-lit", litEdges.has(p.edge));
  };

  nodeEls.forEach((el, id) => {
    el.addEventListener("pointerenter", () => {
      hovered = id;
      applyTrace();
    });
    el.addEventListener("pointerleave", () => {
      hovered = null;
      applyTrace();
    });
    el.addEventListener("focus", () => {
      hovered = id;
      applyTrace();
    });
    el.addEventListener("blur", () => {
      hovered = null;
      applyTrace();
    });
  });

  /* ---------- inspector ---------- */

  const dialog = document.querySelector<HTMLDialogElement>("[data-inspector]");
  const panels = new Map<string, HTMLElement>();
  dialog
    ?.querySelectorAll<HTMLElement>("[data-panel]")
    .forEach((p) => panels.set(p.dataset.panel!, p));
  let opener: HTMLElement | null = null;
  let jumpTarget: HTMLElement | null = null;

  const showPanel = (id: string) => {
    if (!dialog) return;
    panels.forEach((p, pid) => (p.hidden = pid !== id));
    dialog.setAttribute("aria-labelledby", `inspector-${id}-title`);
    dialog.querySelector<HTMLElement>(".inspector-scroll")?.scrollTo(0, 0);
    nodeEls.forEach((el, nid) =>
      el.classList.toggle("is-selected", nid === id),
    );
    selected = id;
    applyTrace();
    burst(id);
  };

  const openInspector = (id: string, from: HTMLElement) => {
    if (!dialog || typeof dialog.showModal !== "function") return false;
    opener = from;
    showPanel(id);
    if (!dialog.open) {
      dialog.showModal();
      document.documentElement.classList.add("has-dialog");
    }
    dialog.querySelector<HTMLElement>(`#inspector-${id}-title`)?.focus();
    return true;
  };

  nodeEls.forEach((el, id) => {
    el.setAttribute("aria-haspopup", "dialog");
    el.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      if (openInspector(id, el)) e.preventDefault();
    });
  });

  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) return dialog.close();
    const target = e.target as Element;
    if (target.closest("[data-inspector-close]")) return dialog.close();
    const goto = target.closest<HTMLAnchorElement>("[data-goto]");
    if (goto) {
      e.preventDefault();
      showPanel(goto.dataset.goto!);
      dialog
        .querySelector<HTMLElement>(`#inspector-${goto.dataset.goto}-title`)
        ?.focus();
      return;
    }
    const jump = target.closest<HTMLAnchorElement>("[data-inspector-jump]");
    if (jump) {
      e.preventDefault();
      const hash = jump.hash;
      jumpTarget = hash ? document.querySelector<HTMLElement>(hash) : null;
      dialog.close();
    }
  });

  dialog?.addEventListener("close", () => {
    document.documentElement.classList.remove("has-dialog");
    nodeEls.forEach((el) => el.classList.remove("is-selected"));
    selected = null;
    applyTrace();
    if (jumpTarget) {
      const t = jumpTarget;
      jumpTarget = null;
      history.replaceState(null, "", `#${t.id}`);
      t.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth" });
      if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
      t.focus({ preventScroll: true });
    } else {
      opener?.focus({ preventScroll: true });
    }
  });

  /* ---------- traffic ---------- */

  const toggle = root.querySelector<HTMLButtonElement>("[data-traffic-toggle]");
  const toggleLabel = root.querySelector<HTMLElement>("[data-traffic-label]");
  const traceList = root.querySelector<HTMLOListElement>("[data-trace]");

  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORE_KEY);
  } catch {
    /* storage can be blocked; the default is fine */
  }
  let paused = stored ? stored === "paused" : reduce.matches;
  let onScreen = false;
  let layout: Layout = narrow.matches ? "m" : "d";
  let packets: Packet[] = [];
  let raf = 0;
  let last = 0;
  let sinceSpawn = 0;
  const spawnEvery = lowPower ? 1100 : narrow.matches ? 850 : 620;
  const maxPackets = lowPower ? 8 : 18;
  const lastPing = new Map<string, number>();

  // Traffic waits until the page has loaded and the browser is idle, so it
  // never competes with the first paint.
  let ready = false;
  const running = () => ready && !paused && onScreen && !document.hidden;

  const syncToggle = () => {
    toggle?.setAttribute("aria-pressed", String(paused));
    if (toggleLabel)
      toggleLabel.textContent = paused ? "Play traffic" : "Pause traffic";
  };

  const bezier = (c: Curve, t: number): [number, number] => {
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const d = 3 * u * t * t;
    const e = t * t * t;
    return [
      a * c[0] + b * c[2] + d * c[4] + e * c[6],
      a * c[1] + b * c[3] + d * c[5] + e * c[7],
    ];
  };
  const approxLength = (c: Curve) => {
    const chord = Math.hypot(c[6] - c[0], c[7] - c[1]);
    const poly =
      Math.hypot(c[2] - c[0], c[3] - c[1]) +
      Math.hypot(c[4] - c[2], c[5] - c[3]) +
      Math.hypot(c[6] - c[4], c[7] - c[5]);
    return (chord + poly) / 2;
  };
  const durationFor = (edge: number) =>
    Math.min(
      1200,
      Math.max(420, approxLength(graph.edges[edge][layout]) / 0.42),
    );

  const pick = <T>(list: T[]): T =>
    list[Math.floor(Math.random() * list.length)];
  const edgeBetween = (from: string, to: string) =>
    graph.edges.findIndex((e) => e.from === from && e.to === to);

  // A request path: a list of edges, each starting where the last one ended.
  const routeThrough = (focus: string | null): number[] => {
    const kind = focus ? graph.nodes[focus]?.k : null;
    const fromClient = [edgeBetween("client", "gateway")];
    if (kind === "platform" && focus) {
      const callers = (incoming.get(focus) ?? []).map(
        (i) => graph.edges[i].from,
      );
      const caller = pick(callers);
      if (caller === "gateway")
        return [...fromClient, edgeBetween("gateway", focus)];
      return [
        ...fromClient,
        edgeBetween("gateway", caller),
        edgeBetween(caller, focus),
      ];
    }
    if (kind === "service" && focus) {
      const next = outgoing.get(focus) ?? [];
      return [
        ...fromClient,
        edgeBetween("gateway", focus),
        ...(next.length ? [pick(next)] : []),
      ];
    }
    // Some traffic is service-to-service, without a request from outside.
    if (!focus && Math.random() < 0.3) {
      const svc = pick(
        Object.keys(graph.nodes).filter((n) => graph.nodes[n].k === "service"),
      );
      return [pick(outgoing.get(svc) ?? [])].filter((i) => i >= 0);
    }
    const first = pick(outgoing.get("gateway") ?? []);
    const svc = graph.edges[first].to;
    const next = outgoing.get(svc) ?? [];
    return [...fromClient, first, ...(next.length ? [pick(next)] : [])];
  };

  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  const routeName = (path: number[]) => {
    const target = graph.edges[path[path.length > 1 ? 1 : 0]].to;
    if (graph.edges[path[0]].from !== "client")
      return { method: "RPC", url: `${graph.edges[path[0]].from}.call` };
    if (target === "career") return { method: "GET", url: "/experience" };
    if (target === "security") return { method: "POST", url: "/auth/verify" };
    if (target === "gateway") return { method: "GET", url: "/" };
    return { method: "GET", url: `/work/${target}` };
  };

  const logTrace = (path: number[]) => {
    if (!traceList) return undefined;
    const now = new Date();
    const hops = [
      graph.edges[path[0]].from,
      ...path.map((i) => graph.edges[i].to),
    ];
    const { method, url } = routeName(path);
    const li = document.createElement("li");
    const time = document.createElement("span");
    time.className = "t-time";
    time.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${pad(now.getMilliseconds(), 3)}`;
    const req = document.createElement("span");
    req.textContent = `${method} ${url}`;
    const route = document.createElement("span");
    route.className = "t-path";
    hops.forEach((h, k) => {
      if (k) route.append(" → ");
      const b = document.createElement("b");
      b.style.setProperty("--c", graph.nodes[h].c);
      b.textContent = graph.nodes[h].l;
      route.append(b);
    });
    const status = document.createElement("span");
    status.className = "t-status";
    status.textContent = "…";
    li.append(time, req, route, status);
    traceList.append(li);
    while (traceList.children.length > 4) traceList.firstElementChild?.remove();
    return li;
  };

  const ping = (id: string) => {
    const now = performance.now();
    if (now - (lastPing.get(id) ?? 0) < 180) return;
    lastPing.set(id, now);
    const el = nodeEls.get(id)?.querySelector<HTMLElement>(".node-ping");
    el?.animate(
      [
        { opacity: 0.9, transform: "scale(1)" },
        { opacity: 0, transform: "scale(1.14)" },
      ],
      { duration: 650, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  };

  const makePacket = (edge: number, rest: number[], line?: HTMLLIElement) => {
    const g = document.createElementNS(SVG, "g");
    g.setAttribute("class", "packet-g");
    g.style.setProperty("--c", graph.nodes[graph.edges[edge].to].c);
    const halo = document.createElementNS(SVG, "circle");
    halo.setAttribute("class", "packet-halo");
    halo.setAttribute("r", "8");
    const core = document.createElementNS(SVG, "circle");
    core.setAttribute("class", "packet");
    core.setAttribute("r", "3.4");
    g.append(halo, core);
    g.classList.toggle("is-lit", litEdges.has(edge));
    svgs[layout].querySelector("[data-packets]")!.append(g);
    const p: Packet = { g, edge, t: 0, dur: durationFor(edge), rest, line };
    place(p);
    packets.push(p);
    return p;
  };

  const place = (p: Packet) => {
    const [x, y] = bezier(graph.edges[p.edge][layout], p.t);
    p.g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  };

  const spawn = (focus: string | null) => {
    if (packets.length >= maxPackets) return;
    const path = routeThrough(focus).filter((i) => i >= 0);
    if (!path.length) return;
    const line = logTrace(path);
    ping(graph.edges[path[0]].from);
    makePacket(path[0], path.slice(1), line);
  };

  // A few requests at once toward a node, when it's selected.
  const burst = (id: string) => {
    if (!running()) return;
    for (let k = 0; k < 2; k++) spawn(id);
  };

  const step = (now: number) => {
    raf = 0;
    if (!running()) return;
    const dt = Math.min(50, now - (last || now));
    last = now;
    sinceSpawn += dt;
    if (sinceSpawn >= spawnEvery) {
      sinceSpawn = 0;
      const focus = hovered ?? selected;
      spawn(focus && Math.random() < 0.75 ? focus : null);
    }
    const done: Packet[] = [];
    for (const p of packets) {
      p.t = Math.min(1, p.t + dt / p.dur);
      place(p);
      if (p.t < 1) continue;
      const to = graph.edges[p.edge].to;
      ping(to);
      const next = p.rest.shift();
      if (next !== undefined) {
        p.edge = next;
        p.t = 0;
        p.dur = durationFor(next);
        p.g.style.setProperty("--c", graph.nodes[graph.edges[next].to].c);
        p.g.classList.toggle("is-lit", litEdges.has(next));
      } else {
        done.push(p);
        const status = p.line?.querySelector(".t-status");
        if (status) {
          status.textContent = `200 · ${8 + Math.round(Math.random() * 40)}ms`;
          status.classList.add("t-ok");
        }
      }
    }
    if (done.length) {
      for (const p of done) p.g.remove();
      packets = packets.filter((p) => !done.includes(p));
    }
    raf = requestAnimationFrame(step);
  };

  const start = () => {
    if (raf || !running()) return;
    last = 0;
    raf = requestAnimationFrame(step);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  const clear = () => {
    for (const p of packets) p.g.remove();
    packets = [];
  };

  toggle?.addEventListener("click", () => {
    paused = !paused;
    try {
      localStorage.setItem(STORE_KEY, paused ? "paused" : "playing");
    } catch {
      /* ignore */
    }
    syncToggle();
    if (paused) stop();
    else {
      if (!packets.length) spawn(null);
      start();
    }
  });

  new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    },
    { threshold: 0.05 },
  ).observe(stage);

  document.addEventListener("visibilitychange", () =>
    document.hidden ? stop() : start(),
  );

  narrow.addEventListener("change", () => {
    clear();
    layout = narrow.matches ? "m" : "d";
  });

  reduce.addEventListener("change", () => {
    if (reduce.matches && !stored) {
      paused = true;
      stop();
      syncToggle();
    }
  });

  const begin = () => {
    ready = true;
    start();
  };
  const whenIdle = () => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void;
    };
    if (w.requestIdleCallback) w.requestIdleCallback(begin, { timeout: 2500 });
    else setTimeout(begin, 1200);
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });

  syncToggle();
  applyTrace();
}
