// All of the site's words live here. Edit this file to change the copy.
//
// Company and client names are left out on purpose. Each role has an
// optional `org` field: fill it in and the timeline shows it.

export const person = {
  name: "Mayur Upadhayay",
  shortName: "Mayur",
  title: "Technical Architect",
  roles: [
    "Technical Architect",
    "Full-stack lead",
    "Distributed systems engineer",
    "Mentor to engineering teams",
  ],
  tagline:
    "I design distributed systems that stay calm in production, and help the teams who build them do their best work.",
  github: "mayur256",
  links: [
    { label: "GitHub", href: "https://github.com/mayur256", icon: "github" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/mayur-upadhayay-4278a2176/",
      icon: "linkedin",
    },
    {
      label: "Stack Overflow",
      href: "https://stackoverflow.com/users/14194205/mayur-upadhyay",
      icon: "stackoverflow",
    },
  ],
} as const;

export const site = {
  title: "Mayur Upadhayay · Technical Architect",
  description:
    "Mayur Upadhayay is a Technical Architect with 6+ years designing microservice platforms on AWS, secure APIs and fast React front ends, and leading the teams who build them.",
  keywords: [
    "Technical Architect",
    "Senior Full Stack Engineer",
    "TypeScript",
    "Node.js",
    "NestJS",
    "React",
    "AWS",
    "Microservices",
    "Distributed systems",
  ],
};

export const about = {
  lead: "Six years of taking systems from the first whiteboard sketch to the pager rotation, and owning what happens after launch.",
  paragraphs: [
    "I work across the stack: NestJS and Fastify services, React and Next.js front ends, and the AWS infrastructure underneath. Lately that means leading architecture for a high-availability video delivery platform and mentoring the engineers who run it.",
    "I care about the parts of software that users never see but always feel: clear failure modes, honest monitoring, security designed in from the first sprint, and code that the next person can change without fear.",
    "Outside work I build things that make hard ideas visible, like a real-time black hole renderer, and I'm studying where AI fits across the whole software lifecycle.",
  ],
  stats: [
    { value: 6, suffix: "+", label: "years shipping production software" },
    {
      value: 95,
      prefix: "~",
      suffix: "%",
      label: "platform uptime, up from about 85%",
    },
    { value: 5, prefix: "3–", label: "engineers mentored on my current team" },
    {
      value: 25,
      prefix: "~",
      suffix: "%",
      label: "lower operating cost with an AI-assisted workflow",
    },
  ],
} as const;

export type SkillGroup = {
  id: string;
  name: string;
  color: string;
  blurb: string;
  skills: string[];
};

export const skillGroups: SkillGroup[] = [
  {
    id: "languages",
    name: "Languages",
    color: "#a78bfa",
    blurb:
      "TypeScript every day, Go for systems work, and Java with Spring Boot where the platform calls for it.",
    skills: ["TypeScript", "JavaScript", "Go", "Java"],
  },
  {
    id: "backend",
    name: "Backend & APIs",
    color: "#38bdf8",
    blurb:
      "Services with clear contracts. REST and GraphQL designed on paper first, gRPC and WebSockets where latency matters.",
    skills: [
      "Node.js",
      "NestJS",
      "Fastify",
      "Express",
      "Spring Boot",
      "GraphQL",
      "gRPC",
      "WebSocket",
    ],
  },
  {
    id: "frontend",
    name: "Frontend",
    color: "#f472b6",
    blurb:
      "Fast, accessible interfaces, microfrontends with shared standards, and 3D on the web when it earns its place.",
    skills: [
      "React",
      "Next.js",
      "Astro",
      "Three.js",
      "Microfrontends",
      "Accessible UI",
    ],
  },
  {
    id: "data",
    name: "Data & messaging",
    color: "#34d399",
    blurb:
      "Relational and document stores, and event streams that keep services loosely coupled.",
    skills: [
      "PostgreSQL",
      "MySQL",
      "MongoDB",
      "Kafka",
      "RabbitMQ",
      "SQS / SNS",
    ],
  },
  {
    id: "platform",
    name: "Cloud & platform",
    color: "#fbbf24",
    blurb:
      "Architecture and deployment on AWS, containers, gateways, CI/CD, and monitoring that tells the truth.",
    skills: [
      "AWS",
      "Docker",
      "Kubernetes",
      "Kong",
      "NGINX",
      "GitHub Actions",
      "Jenkins",
      "Prometheus",
      "Grafana",
    ],
  },
  {
    id: "security",
    name: "Security & quality",
    color: "#fb7185",
    blurb:
      "Secure by design, tested by habit: authorization models and OWASP practice from the first sprint.",
    skills: ["JWT / OAuth", "RBAC / ABAC", "OWASP", "TDD", "System design"],
  },
  {
    id: "ai",
    name: "AI tooling",
    color: "#22d3ee",
    blurb:
      "LLM workflows built as graphs, and AI-assisted engineering across the whole lifecycle.",
    skills: ["LangGraph", "LangChain", "Claude Code", "GitHub Copilot"],
  },
];

export type Project = {
  slug: string;
  repo: string;
  name: string;
  kicker: string;
  summary: string;
  highlights: string[];
  stack: string[];
  accent: string;
  featured?: boolean;
  live?: string;
};

export const projects: Project[] = [
  {
    slug: "gargantua",
    repo: "gargantua",
    name: "gargantua",
    kicker: "Real-time graphics",
    summary:
      "A real-time black hole renderer. Gravitational lensing is ray-marched in a custom GLSL shader, with a free orbit camera and tap-to-explain physics.",
    highlights: [
      "Light bending, the photon ring and a temperature-graded accretion disk, all ray-marched per pixel in GLSL.",
      "Renders on demand and drops to half resolution on software WebGL, so it stays smooth on modest hardware.",
      "Free 3D orbit camera with glide-to presets: classic, edge-on, top, close-up and far.",
      "Tap any part of the image to learn what it is, with a live number for that spot.",
    ],
    stack: ["React", "Three.js", "GLSL", "TypeScript", "Vite"],
    accent: "#f59e0b",
    featured: true,
  },
  {
    slug: "form-pilot",
    repo: "form-pilot",
    name: "form-pilot",
    kicker: "Browser extension · LLM",
    summary:
      "Reads any job application form, maps it to a structured profile with an LLM, and leaves every submit to you.",
    highlights: [
      "A generic engine: scans every field, including iframes and shadow DOM, and reasons from names, labels and ARIA hints.",
      "Returns a fill plan with confidence scores and highlights anything it isn't sure about.",
      "Local-first: the resume and answer bank stay in SQLite on your machine.",
      "349 unit tests and 66 end-to-end tests, with 100% label accuracy on its form fixtures.",
    ],
    stack: ["TypeScript", "WXT", "Fastify", "SQLite", "Playwright"],
    accent: "#38bdf8",
  },
  {
    slug: "medassist-ai",
    repo: "medassist-ai",
    name: "medassist-ai",
    kicker: "Clinical AI · prototype",
    summary:
      "A clinical decision-support prototype: symptom extraction, retrieval with citations, drug-interaction checks and confidence routing as a LangGraph flow.",
    highlights: [
      "Each step is a node in a LangGraph flow, so the reasoning path is visible and testable.",
      "Answers cite their sources, and low-confidence cases are routed for human review.",
      "FastAPI backend on PostgreSQL with a separate web front end.",
    ],
    stack: ["Python", "FastAPI", "LangGraph", "PostgreSQL"],
    accent: "#34d399",
  },
];

export type Role = {
  period: string;
  title: string;
  org?: string;
  focus: string;
  points: string[];
};

export const experience: Role[] = [
  {
    period: "2024 — now",
    title: "Senior Software Engineer · Lead Developer",
    focus: "Video delivery platform on AWS · Hospitality systems",
    points: [
      "Own the cloud architecture of core microservices on a global video management and delivery platform, raising uptime from about 85% to 95%.",
      "Lead architecture decisions and mentor a team of 3–5 engineers through platform migrations without slowing delivery.",
      "Led the team behind a multi-property hotel management system: reservations with automatic room and table allocation, housekeeping and staff time tracking.",
      "Brought in an AI-assisted engineering workflow that cut operating cost by about 25%.",
    ],
  },
  {
    period: "2022 — 2024",
    title: "Senior Software Engineer",
    focus: "Microfrontends · Commerce · Security",
    points: [
      "Led architecture consulting for a microfrontend product suite, and set the TypeScript standards its teams shared.",
      "Directed MERN commerce builds end to end: requirements, API design, infrastructure and AWS deployment, with payments and shipping built in.",
      "Built authentication and authorization with JWT, RBAC and ABAC to OWASP guidelines, and accessible React interfaces.",
    ],
  },
  {
    period: "2021 — 2022",
    title: "Software Developer",
    focus: "Insurance and health claims",
    points: [
      "Led front-end development of a React claims platform, and ran the requirement sessions and user stories with stakeholders.",
    ],
  },
  {
    period: "2020 — 2021",
    title: "Web Developer",
    focus: "Digital health",
    points: [
      "Built core modules of a remote patient monitoring system, and an accessible mail interface for senior and specially-abled users.",
    ],
  },
];

export const education = [
  { period: "2018 — 2020", title: "Master's degree, Computer Science" },
  { period: "2015 — 2018", title: "BSc, Computer Science" },
];

export const certifications = [
  "AWS Technical Essentials",
  "Docker Essentials",
  "Introduction to Generative AI",
  "Spring Boot",
];

export const principles = [
  {
    title: "Boring in production",
    body: "Clear failure modes, honest monitoring, and fixes that reach the root cause.",
  },
  {
    title: "Contracts before code",
    body: "REST and GraphQL APIs agreed on paper before anyone opens an editor.",
  },
  {
    title: "Security by design",
    body: "JWT, RBAC and ABAC, and OWASP practice built in from the first sprint.",
  },
  {
    title: "Easy to change",
    body: "Typed boundaries, shared standards, and code reviews that teach.",
  },
];

export const exploring = [
  {
    title: "AI across the SDLC",
    body: "Playbooks, checklists and prompt kits for bringing AI into every stage, from requirements to support.",
  },
  {
    title: "Cloud architecture",
    body: "Designing on AWS for resilience, security and cost, on the Solutions Architect path.",
  },
  {
    title: "Container platforms",
    body: "Kubernetes, Docker Swarm, and CI/CD pipelines with Jenkins and GitHub Actions.",
  },
  {
    title: "Systems in Go",
    body: "A minimal NFS-style distributed file system, designed from the protocol up.",
  },
];

export const nav = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "approach", label: "Approach" },
  { id: "contact", label: "Contact" },
] as const;

export type SectionId = "hero" | (typeof nav)[number]["id"];
