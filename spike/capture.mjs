#!/usr/bin/env node
// spike/capture.mjs
//
// Snapshot a tool's component source into spike/raw/<candidate>/<component>/ so the
// SCORED copy can never drift from the source. Cleans the destination first (kills the
// "stale capture" bug) and skips tests/stories by default.
//
// Usage:
//   node spike/capture.mjs <candidate> [--component <kebab>]... [--src <dir>] [--with-tests]
//
// Examples:
//   node spike/capture.mjs pendev                              # default components, from packages/ui-core/src
//   node spike/capture.mjs pendev -c text-field -c combobox
//   node spike/capture.mjs v0 --src spike/incoming/v0 -c text-field   # capture another tool's raw output
//
// Then conform each component in ISOLATION (one component per --input):
//   node spike/conform.mjs <candidate> --component <kebab> --tier <n> \
//     --input spike/raw/<candidate>/<kebab>

import { cpSync, existsSync, mkdirSync, rmSync, readdirSync, statSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..");

// --- defaults (edit to taste) ------------------------------------------------
const DEFAULT_SRC = "packages/ui-core/src"; // where a component dir lives
const DEFAULT_COMPONENTS = ["text-field", "combobox"];
// -----------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { candidate: null, components: [], src: DEFAULT_SRC, withTests: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--component" || a === "-c") opts.components.push(argv[++i]);
    else if (a === "--src") opts.src = argv[++i];
    else if (a === "--with-tests") opts.withTests = true;
    else if (!a.startsWith("-") && !opts.candidate) opts.candidate = a;
    else {
      console.error(`Unknown argument: ${a}`);
      process.exit(2);
    }
  }
  if (!opts.candidate) {
    console.error(
      "Usage: node spike/capture.mjs <candidate> [--component <kebab>]... [--src <dir>] [--with-tests]",
    );
    process.exit(2);
  }
  if (opts.components.length === 0) opts.components = DEFAULT_COMPONENTS;
  return opts;
}

const TEST_RE = /\.(test|spec|stories)\.[tj]sx?$/;
const isTestPath = (p) =>
  TEST_RE.test(p) || /(^|[\\/])__(tests|mocks|stories)__([\\/]|$)/.test(p);

function countFiles(dir) {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) n += countFiles(resolve(dir, entry.name));
    else n += 1;
  }
  return n;
}

const opts = parseArgs(process.argv.slice(2));

let captured = 0;
for (const component of opts.components) {
  const srcDir = resolve(REPO_ROOT, opts.src, component);
  const destDir = resolve(REPO_ROOT, "spike/raw", opts.candidate, component);

  if (!existsSync(srcDir) || !statSync(srcDir).isDirectory()) {
    console.error(`! Source not found: ${relative(REPO_ROOT, srcDir)} — skipping "${component}"`);
    process.exitCode = 1;
    continue;
  }

  // Clean first so stale files from a previous capture can't linger.
  rmSync(destDir, { recursive: true, force: true });
  mkdirSync(destDir, { recursive: true });

  cpSync(srcDir, destDir, {
    recursive: true,
    filter: (src) => {
      if (resolve(src) === resolve(srcDir)) return true; // the dir itself
      return opts.withTests ? true : !isTestPath(src);
    },
  });

  console.log(
    `✓ ${component}: ${relative(REPO_ROOT, srcDir)} -> ${relative(REPO_ROOT, destDir)} (${countFiles(destDir)} files)`,
  );
  captured++;
}

console.log(`\nCaptured ${captured}/${opts.components.length} component(s) for candidate "${opts.candidate}".`);
if (captured > 0) {
  console.log("Conform each in isolation:");
  for (const c of opts.components) {
    console.log(
      `  node spike/conform.mjs ${opts.candidate} --component ${c} --tier 2 --input spike/raw/${opts.candidate}/${c}`,
    );
  }
}
