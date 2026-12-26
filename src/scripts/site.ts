// Page behaviour: the wave field, observation (collapse on scroll and
// hover), the roles in superposition, energy levels, counters, the header,
// dialogs and pointer effects.
import type { SectionId } from "@/data/portfolio";
import type { Field } from "@/lib/field";

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

let field: Field | null = null;
let section: SectionId = "hero";

/* ---- the wave field: loads in its own chunk once the page is idle ---- */
function startField() {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-field]");
  if (!canvas) return;
  const go = async () => {
    try {
      const { startField } = await import("@/lib/field");
      field = startField(canvas, {
        reducedMotion: reduceMotion.matches,
        onFail: () => {
          root.classList.remove("field-ready");
          root.classList.add("no-webgl");
          field = null;
        },
      });
    } catch {
      field = null;
    }
    if (!field) {
      root.classList.add("no-webgl");
      return;
    }
    field.setSection(section);
    requestAnimationFrame(() => root.classList.add("field-ready"));
  };
  if ("requestIdleCallback" in window)
    window.requestIdleCallback(() => void go(), { timeout: 1200 });
  else setTimeout(() => void go(), 300);
}

/* ---- which section is in view: drives the field and the nav ---- */
function trackSections() {
  const sections = [
    ...document.querySelectorAll<HTMLElement>("[data-section]"),
  ];
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav]")];
  const visible = new Map<Element, number>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        visible.set(e.target, e.isIntersecting ? e.intersectionRect.height : 0);
      let best: HTMLElement | null = null;
      let bestH = 0;
      for (const s of sections) {
        const h = visible.get(s) ?? 0;
        if (h > bestH) {
          best = s;
          bestH = h;
        }
      }
      if (!best) return;
      const id = best.dataset.section as SectionId;
      if (id !== section) {
        section = id;
        field?.setSection(id);
      }
      for (const l of links)
        l.setAttribute("aria-current", String(l.dataset.nav === id));
    },
    // A band across the middle of the screen decides the current section.
    {
      rootMargin: "-35% 0px -35% 0px",
      threshold: [0, 0.01, 0.25, 0.5, 0.75, 1],
    },
  );
  sections.forEach((s) => io.observe(s));
}

/* ---- observation: superposed things collapse as they scroll into view ---- */
function observe() {
  const items = document.querySelectorAll<HTMLElement>(
    "[data-observe], [data-qs]",
  );
  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    document
      .querySelectorAll("[data-observe], [data-qs], .state")
      .forEach((el) => el.classList.add("is-observed"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-observed");
        // Cards inside an observed block collapse with it.
        e.target
          .querySelectorAll(".state")
          .forEach((c) => c.classList.add("is-observed"));
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.15 },
  );
  items.forEach((el) => io.observe(el));

  // Hovering an observed heading disturbs it for a moment.
  if (!finePointer.matches) return;
  document.querySelectorAll<HTMLElement>("[data-qs]").forEach((el) => {
    let timer = 0;
    el.addEventListener("pointerenter", () => {
      if (!el.classList.contains("is-observed")) return;
      el.classList.add("is-excited");
      clearTimeout(timer);
      timer = window.setTimeout(() => el.classList.remove("is-excited"), 220);
    });
  });
}

/* ---- the hero name: letters collapse in, then react to the pointer ---- */
function heroName() {
  const name = document.querySelector<HTMLElement>("[data-hero-name]");
  if (!name) return;
  const chars = [...name.querySelectorAll<HTMLElement>(".char")];
  // Once the entrance has played, drop the animation so hover transitions
  // can take over.
  chars.forEach((c) =>
    c.addEventListener("animationend", () => c.classList.add("is-settled"), {
      once: true,
    }),
  );
  if (reduceMotion.matches) {
    chars.forEach((c) => c.classList.add("is-settled"));
    return;
  }
  if (!finePointer.matches) return;
  chars.forEach((c) => {
    c.addEventListener("pointerenter", () => {
      if (!c.classList.contains("is-settled")) return;
      c.classList.add("is-excited");
      window.setTimeout(() => c.classList.remove("is-excited"), 160);
    });
  });
}

/* ---- the roles: superposition, then a measurement, over and over ---- */
function roles() {
  const box = document.querySelector<HTMLElement>("[data-roles]");
  const meter = document.querySelector<HTMLElement>("[data-role-meter]");
  const status = document.querySelector<HTMLElement>("[data-role-status]");
  if (!box || reduceMotion.matches) return;
  const items = [...box.children] as HTMLElement[];
  let i = 0;
  let phase: "measured" | "superposed" = "measured";
  let since = performance.now();
  const HOLD = 2600;
  const BLUR = 1300;

  const tick = (now: number) => {
    requestAnimationFrame(tick);
    if (document.hidden) {
      since = now;
      return;
    }
    const t = now - since;
    if (phase === "measured") {
      meter?.style.setProperty("--p", `${Math.min(100, (t / HOLD) * 100)}%`);
      if (t > HOLD) {
        phase = "superposed";
        since = now;
        box.classList.add("is-superposed");
        if (status) status.textContent = "superposed";
      }
    } else {
      meter?.style.setProperty("--p", "0%");
      if (t > BLUR) {
        items[i].classList.remove("is-active");
        i = (i + 1) % items.length;
        items[i].classList.add("is-active");
        box.classList.remove("is-superposed");
        phase = "measured";
        since = now;
        if (status) status.textContent = "measured";
      }
    }
  };
  requestAnimationFrame(tick);
}

/* ---- energy levels: one level open at a time ---- */
function levels() {
  const list = document.querySelector<HTMLElement>("[data-levels]");
  if (!list) return;
  const all = [...list.querySelectorAll<HTMLElement>(".level")];
  const set = (open: HTMLElement | null) => {
    for (const lv of all) {
      const on = lv === open;
      lv.classList.toggle("is-open", on);
      lv.querySelector("button")?.setAttribute("aria-expanded", String(on));
      const panel = lv.querySelector<HTMLElement>(".level-panel");
      if (panel) panel.inert = !on;
    }
  };
  set(all.find((l) => l.classList.contains("is-open")) ?? null);
  for (const lv of all) {
    lv.querySelector("button")?.addEventListener("click", () =>
      set(lv.classList.contains("is-open") ? null : lv),
    );
  }
}

/* ---- count-up numbers ---- */
function counters() {
  const els = document.querySelectorAll<HTMLElement>("[data-count]");
  if (reduceMotion.matches) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const el = e.target as HTMLElement;
        const end = Number(el.dataset.count);
        const start = performance.now();
        const dur = 1500;
        const tick = (now: number) => {
          const t = Math.min((now - start) / dur, 1);
          el.textContent = String(Math.round(end * (1 - Math.pow(1 - t, 3))));
          if (t < 1) requestAnimationFrame(tick);
        };
        el.textContent = "0";
        requestAnimationFrame(tick);
      }
    },
    { threshold: 0.6 },
  );
  els.forEach((el) => io.observe(el));
}

/* ---- header: shadow once scrolled, hide on the way down, progress ---- */
function header() {
  const bar = document.querySelector<HTMLElement>(".scroll-progress");
  const head = document.querySelector<HTMLElement>("[data-header]");
  const worldline = document.querySelector<HTMLElement>("[data-worldline]");
  const menu = document.querySelector<HTMLElement>("[data-menu]");
  const button =
    document.querySelector<HTMLButtonElement>("[data-menu-button]");
  let last = window.scrollY;
  let queued = false;

  const update = () => {
    queued = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar?.style.setProperty("--progress", String(max > 0 ? y / max : 0));
    head?.classList.toggle("is-scrolled", y > 24);
    const menuOpen = menu?.classList.contains("is-open");
    head?.classList.toggle("is-hidden", !menuOpen && y > last && y > 400);
    last = y;
    if (worldline) {
      const r = worldline.getBoundingClientRect();
      const p = (window.innerHeight * 0.6 - r.top) / r.height;
      worldline.style.setProperty(
        "--progress",
        String(Math.max(0, Math.min(1, p))),
      );
    }
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  update();

  const setMenu = (open: boolean) => {
    menu?.classList.toggle("is-open", open);
    button?.setAttribute("aria-expanded", String(open));
  };
  button?.addEventListener("click", () =>
    setMenu(!menu?.classList.contains("is-open")),
  );
  menu
    ?.querySelectorAll("a")
    .forEach((a) => a.addEventListener("click", () => setMenu(false)));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu?.classList.contains("is-open")) {
      setMenu(false);
      button?.focus();
    }
  });
}

/* ---- project dialogs ---- */
function dialogs() {
  document
    .querySelectorAll<HTMLButtonElement>("[data-open-dialog]")
    .forEach((btn) => {
      const dialog = document.getElementById(
        btn.dataset.openDialog!,
      ) as HTMLDialogElement | null;
      if (!dialog) return;
      btn.addEventListener("click", () => dialog.showModal());
      dialog
        .querySelector("[data-close-dialog]")
        ?.addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
      dialog.addEventListener("close", () => btn.focus());
    });
}

/* ---- contact form, if one is configured ---- */
function contactForm() {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  if (!form) return;
  const status = form.querySelector<HTMLElement>("[data-form-status]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
    if (button) button.disabled = true;
    if (status) status.textContent = "Sending…";
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      if (status) status.textContent = "Thanks, your message is on its way.";
    } catch {
      if (status)
        status.textContent =
          "That didn't send. Please try again, or reach me on LinkedIn.";
    } finally {
      if (button) button.disabled = false;
    }
  });
}

/* ---- pointer: ripples, magnetic buttons, card spotlights, reticle ---- */
function pointer() {
  // A click or tap anywhere sends a measurement ripple through the field.
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.isPrimary) field?.ripple(e.clientX, e.clientY);
    },
    { passive: true },
  );

  if (!finePointer.matches || reduceMotion.matches) return;

  document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22;
      const y = (e.clientY - r.top - r.height / 2) * 0.3;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.transform = "";
    });
  });

  document.querySelectorAll<HTMLElement>("[data-spot]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  const reticle = document.createElement("div");
  reticle.className = "reticle";
  reticle.setAttribute("aria-hidden", "true");
  document.body.append(reticle);
  let x = -100;
  let y = -100;
  let cx = x;
  let cy = y;
  let moving = false;
  const loop = () => {
    cx += (x - cx) * 0.22;
    cy += (y - cy) * 0.22;
    reticle.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    if (Math.abs(x - cx) + Math.abs(y - cy) > 0.3) requestAnimationFrame(loop);
    else moving = false;
  };
  window.addEventListener(
    "pointermove",
    (e) => {
      x = e.clientX;
      y = e.clientY;
      reticle.classList.add("is-active");
      const target = e.target as Element | null;
      reticle.classList.toggle(
        "is-hovering",
        !!target?.closest("a, button, [data-spot]"),
      );
      if (!moving) {
        moving = true;
        requestAnimationFrame(loop);
      }
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () =>
    reticle.classList.remove("is-active"),
  );
}

trackSections();
observe();
heroName();
roles();
levels();
counters();
header();
dialogs();
contactForm();
pointer();
startField();
