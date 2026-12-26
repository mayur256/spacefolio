// Page interactions that don't need React: section tracking, reveal on
// scroll, counters, the header, dialogs, and pointer effects.
import { universe } from "@/lib/universe-store";
import type { SectionId } from "@/data/portfolio";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

/* ---- which section is in view: drives the 3D camera and the nav ---- */
function trackSections() {
  const sections = [
    ...document.querySelectorAll<HTMLElement>("[data-section]"),
  ];
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav]")];
  const visible = new Map<Element, number>();
  const io = new IntersectionObserver(
    (entries) => {
      // Compare how much of the middle band each section covers, in pixels.
      for (const e of entries)
        visible.set(e.target, e.isIntersecting ? e.intersectionRect.height : 0);
      let best: HTMLElement | null = null;
      let bestRatio = 0;
      for (const s of sections) {
        const r = visible.get(s) ?? 0;
        if (r > bestRatio) {
          best = s;
          bestRatio = r;
        }
      }
      if (!best) return;
      const id = best.dataset.section as SectionId;
      if (universe.getState().section !== id) {
        universe.getState().setSection(id);
        if (id !== "skills") universe.getState().select(null);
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

/* ---- reveal on scroll ---- */
function reveal() {
  const items = document.querySelectorAll<HTMLElement>("[data-reveal]");
  if (reduceMotion.matches) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  items.forEach((el) => io.observe(el));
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
        const dur = 1400;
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

/* ---- header: shadow once scrolled, hide on the way down, progress bar ---- */
function header() {
  const bar = document.querySelector<HTMLElement>(".scroll-progress");
  const head = document.querySelector<HTMLElement>("[data-header]");
  const timeline = document.querySelector<HTMLElement>("[data-timeline]");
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
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const p = (window.innerHeight * 0.6 - r.top) / r.height;
      timeline.style.setProperty(
        "--timeline",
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

/* ---- rotating role line in the hero ---- */
function rotator() {
  const root = document.querySelector<HTMLElement>("[data-rotator]");
  if (!root || reduceMotion.matches) return;
  const items = [...root.children] as HTMLElement[];
  let i = 0;
  setInterval(() => {
    if (document.hidden) return;
    items[i].classList.remove("is-active");
    i = (i + 1) % items.length;
    items[i].classList.add("is-active");
  }, 2800);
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

/* ---- pointer effects: magnetic buttons, card tilt and spotlight, cursor ---- */
function pointerEffects() {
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

  document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", `${px * 100}%`);
      card.style.setProperty("--my", `${py * 100}%`);
      card.style.setProperty("--ry", `${(px - 0.5) * 5}deg`);
      card.style.setProperty("--rx", `${(0.5 - py) * 5}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });

  const cursor = document.createElement("div");
  cursor.className = "cursor-glow";
  cursor.setAttribute("aria-hidden", "true");
  document.body.append(cursor);
  let x = -100;
  let y = -100;
  let cx = x;
  let cy = y;
  window.addEventListener(
    "pointermove",
    (e) => {
      x = e.clientX;
      y = e.clientY;
      cursor.classList.add("is-active");
      const target = e.target as Element | null;
      cursor.classList.toggle(
        "is-hovering",
        !!target?.closest("a, button, [data-tilt]") ||
          document.body.style.cursor === "pointer",
      );
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () =>
    cursor.classList.remove("is-active"),
  );
  const loop = () => {
    cx += (x - cx) * 0.2;
    cy += (y - cy) * 0.2;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

trackSections();
reveal();
counters();
header();
rotator();
dialogs();
contactForm();
pointerEffects();
