// Page interactions outside the map: the nav's current section, reveal on
// scroll, count-up figures, the header, the role line and the contact form.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---- which section is in view: drives the nav ---- */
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
      let most = 0;
      for (const s of sections) {
        const h = visible.get(s) ?? 0;
        if (h > most) {
          best = s;
          most = h;
        }
      }
      const id = best?.dataset.section;
      if (!id) return;
      for (const l of links)
        l.setAttribute("aria-current", String(l.dataset.nav === id));
    },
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
  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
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
  if (reduceMotion.matches) return;
  const els = document.querySelectorAll<HTMLElement>("[data-count]");
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const el = e.target as HTMLElement;
        const end = Number(el.dataset.count);
        const start = performance.now();
        const dur = 1300;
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

/* ---- header: background once scrolled, hide on the way down, progress ---- */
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
    if (timeline && !reduceMotion.matches) {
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

/* ---- light and dark theme toggle ---- */
function themeToggle() {
  const root = document.documentElement;
  const button = document.querySelector<HTMLButtonElement>(
    "[data-theme-toggle]",
  );
  const systemLight = window.matchMedia("(prefers-color-scheme: light)");
  const current = () =>
    (root.dataset.theme as "light" | "dark" | undefined) ??
    (systemLight.matches ? "light" : "dark");
  const sync = () => {
    const theme = current();
    button?.setAttribute(
      "aria-label",
      theme === "light" ? "Switch to dark theme" : "Switch to light theme",
    );
    const bg = theme === "light" ? "#f5f7fb" : "#070a12";
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((m) => (m.content = bg));
  };
  button?.addEventListener("click", () => {
    const next = current() === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage can be blocked; the choice lasts for this page only */
    }
    sync();
  });
  systemLight.addEventListener("change", sync);
  if (root.dataset.theme) sync();
  else
    button?.setAttribute(
      "aria-label",
      current() === "light" ? "Switch to dark theme" : "Switch to light theme",
    );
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

trackSections();
reveal();
counters();
header();
rotator();
themeToggle();
contactForm();
