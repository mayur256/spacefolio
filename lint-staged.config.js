// lint-staged.config.js
export default {
  // Type check the project (Astro and TypeScript files)
  "**/*.(ts|tsx|astro)": () => "pnpm astro check",

  // Format source, Markdown and JSON
  "**/*.(ts|tsx|js|mjs|astro|md|json)": (filenames) =>
    `pnpm prettier --write ${filenames.join(" ")}`,
};
