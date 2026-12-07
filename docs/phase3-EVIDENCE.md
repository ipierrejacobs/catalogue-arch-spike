Phase 3 — Token + Design-to-Code Pipeline · EVIDENCE

Copy this to docs/EVIDENCE.md in the repo. The agent fills it as it goes, not at the end (per AGENTS.md §12). Phase 3's evidence is the pipeline running + the demoable path, plus three honesty items the landscape forces: the installed Style Dictionary feature-verification, the Figma MCP entitlement/offline reality, and the size of the AI conformance gap.

Phase: Token pipeline in CI (Leg 1) + AI design-to-code flow (Leg 2).
Authority for what to build: docs/phase3-pipeline-plan.md + docs/PATTERNS.md.
Status: ☐ in progress.

§0 — Standing rules for this capture
§0.1 Release notes are the arbiter. DTCG 2025.10, Style Dictionary v5, and the Figma Dev Mode MCP all post-date the training cutoff and all trip prior memory. When behavior disagrees with recollection, the tool's own docs/release notes win. Record exact installed versions in §1.
§0.2 No fabricated responses. Every Figma MCP response and every v0/Stitch prototype is a real capture, labeled (file key + date), or a loudly-flagged stand-in used only to unblock a transform's shape — never passed off as real.
§0.3 The evidence is the pipeline + the path. Phase 3 closes on: (1) seed replaced, output equivalent; (2) alias chain + zero-re-render theming survive; (3) Figma is the source; (4) pipeline in CI with a biting drift guard; (5) the AI flow yields a system-compliant component; (6) the path is repeatable.
§0.4 Honesty items. Three things the landscape makes it tempting to gloss: the installed SD patch's actual DTCG feature support (§1), the Figma MCP seat/offline situation (§4), and how much hand-shaping the AI output still needed (§3 Stage 3, §5). Record them straight.
§0.5 Log every deviation in §5.
§1 — Installed pipeline (fill at Stage 0/1)
Dep / tool	Pinned version (exact)	Notes
style-dictionary	`5.8.0` (exact pin in `packages/tokens/package.json`)	v5, ≥ 5.3.0. Verified on installed `5.8.0`: `outputReferences: true` + `css/variables` + custom `tailwind/theme-inline` format ☑
DTCG revision authored to	2025.10 (stable)	NOT the newer non-production Format Module draft
DTCG validator	___	schema conformance in tokens:validate
Figma Dev Mode MCP	local 127.0.0.1:3845 / remote mcp.figma.com (circle one)	Dev/Full seat present? ☐ · open beta
Tailwind	`4.1.18`	v4 `@theme inline` (matches existing `package.json` pin)

SD feature-verification result (§0.4 honesty item): Verified directly on `style-dictionary@5.8.0` inside the devcontainer: (1) native DTCG 2025.10 `$value`/`$type` parsing across all 14 `.tokens.json` files works out of the box; (2) `css/variables` with `outputReferences: true` preserves **both** alias hops as `var()` (`--cmp-* -> var(--sem-*)` and `--sem-* -> var(--prim-*)`) across `:root`, `:root,\n[data-theme="light"]`, `[data-theme="dark"]`, `[data-density="compact"]`, and `[data-density="comfortable"]`; (3) custom `tailwind/theme-inline` format generates all 65 `@theme inline` entries mapping to `var(--*)`. Two built-in transform nuances caught in probe and handled cleanly in `packages/tokens/style-dictionary.config.mjs`: `color/css` converts `"transparent"` to `rgba(0, 0, 0, 0)` (overridden with `color/css-preserve-transparent` to preserve `transparent`), and `fontFamily/css` drops quotes on `"Inter"` and uses single quotes on `'JetBrains Mono'` (overridden with `fontFamily/css-double-quoted` to preserve exact CSS parity with the Phase 2 seed). Explicitly avoided in-progress v5 features (resolver module, object-value color/dimension spaces).

§2 — Gate checklist (the two legs)
#	Proof	How shown	Result
1	Seed replaced, output equivalent	generated CSS/Tailwind diffed against the Phase 2 hand-authored seed → empty/explained; Button + DataTable render byte-identically	☑ (`§3.1 Proof (a)` + `packages/tokens/src/__tests__/stage0-tokens.test.ts`)
2	Alias chain + zero-re-render theming	emitted CSS keeps semantic refs as var() (outputReferences held); one-line semantic swap re-themes both components, zero component edits	☑ (`§3.1 Proofs (b) & (c)` + `packages/tokens/src/__tests__/stage0-tokens.test.ts`)
3	Figma is the source	tokens extracted via get_variable_defs → DTCG; round-trip reproduces Stage 0 build; labeled offline fixture exists	☐
4	Pipeline in CI (Leg 1 sub-gate)	tokens:extract/build/validate in CI on the fixture; drift guard bites (hand-edit generated → red → green); broken-alias bites	☐
5	AI flow → system-compliant component	one frame → prototype → conformed Tier-2 component passes tier/ports lint + verify; no raw values; our primitive + render/useRender	☐
6	Path is repeatable	PIPELINE.md + system-rules artifact + scaffold/codemod; a second person can run it on a different frame	☐
§3 — DX / architecture notes (narrative, per stage)

Stage 0 — DTCG source + Style Dictionary build (replace the seed, local).

Transcribing the hand-authored seed to DTCG 3 tiers — any friction, any value that didn't map cleanly: Transcribed all seed values into 14 DTCG 2025.10 `.tokens.json` files (`$value`/`$type`) under `packages/tokens/tokens/{primitive,semantic,component}/` preserving `--prim-*`, `--sem-*`, `--cmp-*` namespaces. Mode mechanism: per-mode semantic override files (`color.light`, `color.dark` [16 overrides], `density.default`, `density.compact` [3 overrides], `density.comfortable` [3 overrides]), avoiding SD v5's in-progress resolver module and mapping 1:1 to Figma Variable modes in Stage 1. The Phase 2 seed had 13 direct-to-primitive/raw shortcuts in component tokens (12 `--cmp-*` scale refs to `--prim-*`, plus `--cmp-button-ghost-bg: transparent`); these were lifted into additive-only reusable semantic roles (`sem.control.height.{sm,md,lg}`, `sem.space.inset.{sm,md,lg}`, `sem.text.size.{sm,md,lg}`, `sem.font.weight.strong`, `sem.radius.control`, `sem.radius.surface`, `sem.color.bg.transparent` backed by `prim.color.transparent`), keeping `sem.radius.control` (`0.375rem`) and `sem.radius.surface` (`0.5rem`) distinct so all computed values remain identical.
SD v5 config + outputReferences; did the Tailwind @theme inline emit match the seed's? Yes. `packages/tokens/style-dictionary.config.mjs` (wired as `mise run tokens:build`) emits all 7 selector blocks in exact parity (`:root`, `:root,\n[data-theme="light"]`, `[data-theme="dark"]`, `[data-density="compact"]`, `[data-density="comfortable"]`, `:root`, `@theme inline`). `outputReferences: true` preserves both hops (`--cmp-*` → `var(--sem-*)` → `var(--prim-*)` → literal), with 0 flattened semantic or component literals. Custom `tailwind/theme-inline` emits all 65/65 `@theme inline` utilities identically to `HEAD:packages/tokens/src/tokens.css`, with 0 removed vars, 14 additive vars (`--prim-color-transparent` + 13 `--sem-*` roles), and 0 changed computed values across all modes.
The equivalence diff + the zero-re-render re-theme demo — clean? Yes — completely clean. Diff vs `HEAD:packages/tokens/src/tokens.css` has 0 removed vars, 14 additive vars (`--prim-color-transparent` + 13 `--sem-*` roles), 13 expected component-hop updates (`--cmp-* -> var(--sem-*)`), and 0 changed computed values across all 4 modes and 65 `@theme inline` entries. Swapping `sem.color.bg.subtle` from `{prim.color.slate.100}` to `{prim.color.emerald.50}` produced a 1-line diff in `packages/tokens/src/tokens.css`, flipped both `Button` (`bg-btn-soft`) and `DataTable` (`bg-table-header-bg`) from `#f1f5f9` to `#ecfdf5` with zero component edits and all 38 tests green, and reverted byte-identically (`sha256: 53d4ed843834139bca23e978f53437619e0b5e6a3a7e9b9aa4f4aeef2617e347`).

§3.1 — Stage 0 Proof Artifacts

#### Proof (a) — Drop-in Equivalence Diff (`HEAD:packages/tokens/src/tokens.css` vs generated `packages/tokens/src/tokens.css`)
- **Single generated file (no duplicate seed):** `find . -name "*tokens.css*" -not -path "./node_modules/*" -not -path "./dist/*"` → `./packages/tokens/src/tokens.css` only (original preserved in git `HEAD`).
- **Component & app code untouched:** `git diff HEAD -- packages/ui-core` → empty.
- **Exact selector parity (7/7 blocks in identical order):** `:root`, `:root,\n[data-theme="light"]`, `[data-theme="dark"]`, `[data-density="compact"]`, `[data-density="comfortable"]`, `:root` (component), `@theme inline`.
- **Variable counts & diff summary:**
  - Removed variables: **0**
  - Changed computed values across `light/default`, `dark`, `compact`, `comfortable`, and all `65` `@theme inline` entries: **0**
  - Added variables (**14**, additive-only):
    - `:root`: `--prim-color-transparent: transparent`
    - `:root, [data-theme="light"]`: `--sem-color-bg-transparent: var(--prim-color-transparent)`, `--sem-control-height-{sm,md,lg}: var(--prim-size-control-{sm,md,lg})`, `--sem-space-inset-{sm,md,lg}: var(--prim-space-{2-5,3,4})`, `--sem-radius-control: var(--prim-radius-md)`, `--sem-radius-surface: var(--prim-radius-lg)`, `--sem-text-size-{sm,md,lg}: var(--prim-text-{xs,sm,base})`, `--sem-font-weight-strong: var(--prim-font-weight-medium)`
  - Changed raw declarations (**13**, each resolving to the identical computed value as `HEAD`):
    - `--cmp-button-radius`: `var(--prim-radius-md)` → `var(--sem-radius-control)` (`0.375rem`)
    - `--cmp-button-font-weight`: `var(--prim-font-weight-medium)` → `var(--sem-font-weight-strong)` (`500`)
    - `--cmp-button-h-{sm,md,lg}`: `var(--prim-size-control-{sm,md,lg})` → `var(--sem-control-height-{sm,md,lg})` (`1.75rem` / `2.25rem` / `2.75rem`)
    - `--cmp-button-px-{sm,md,lg}`: `var(--prim-space-{2-5,3,4})` → `var(--sem-space-inset-{sm,md,lg})` (`0.625rem` / `0.75rem` / `1rem`)
    - `--cmp-button-text-{sm,md,lg}`: `var(--prim-text-{xs,sm,base})` → `var(--sem-text-size-{sm,md,lg})` (`0.75rem` / `0.875rem` / `1rem`)
    - `--cmp-button-ghost-bg`: `transparent` → `var(--sem-color-bg-transparent)` (`transparent`)
    - `--cmp-table-radius`: `var(--prim-radius-lg)` → `var(--sem-radius-surface)` (`0.5rem`)

#### Proof (b) — Alias Chain Survives (`outputReferences: true`)
- **Zero flattened literals:**
  - All `61` semantic declarations (`39` light/default + `16` dark + `3` compact + `3` comfortable) emit `var(--prim-*)` (`Non-prim semantic refs: 0`).
  - All `44` component declarations (`29` button + `15` table) emit `var(--sem-*)` (`Non-sem component refs: 0`).
  - All `65` `@theme inline` entries emit `var(--prim-*)`, `var(--sem-*)`, or `var(--cmp-*)`.
- **Full chains (`@theme inline` → `--cmp-*` → `--sem-*` → `--prim-*` → literal):**
  - `--color-btn-primary: var(--cmp-button-primary-bg) -> --cmp-button-primary-bg: var(--sem-color-accent-default) -> --sem-color-accent-default: var(--prim-color-blue-600) -> --prim-color-blue-600: #2563eb`
  - `--color-btn-ghost: var(--cmp-button-ghost-bg) -> --cmp-button-ghost-bg: var(--sem-color-bg-transparent) -> --sem-color-bg-transparent: var(--prim-color-transparent) -> --prim-color-transparent: transparent`
  - `--radius-btn: var(--cmp-button-radius) -> --cmp-button-radius: var(--sem-radius-control) -> --sem-radius-control: var(--prim-radius-md) -> --prim-radius-md: 0.375rem`
  - `--radius-table: var(--cmp-table-radius) -> --cmp-table-radius: var(--sem-radius-surface) -> --sem-radius-surface: var(--prim-radius-lg) -> --prim-radius-lg: 0.5rem`
  - `--spacing-btn-h-md: var(--cmp-button-h-md) -> --cmp-button-h-md: var(--sem-control-height-md) -> --sem-control-height-md: var(--prim-size-control-md) -> --prim-size-control-md: 2.25rem`
  - `--spacing-table-row-h: var(--cmp-table-row-height) -> --cmp-table-row-height: var(--sem-density-row-height) -> --sem-density-row-height: var(--prim-size-row-default) -> --prim-size-row-default: 2.75rem`
  - `[data-theme="dark"]`: `--cmp-button-primary-bg -> var(--sem-color-accent-default) -> var(--prim-color-blue-500) -> #3b82f6`
  - `[data-density="compact"]`: `--cmp-table-row-height -> var(--sem-density-row-height) -> var(--prim-size-row-compact) -> 2.25rem`

#### Proof (c) — Zero-Re-Render Semantic Re-Theme Demo (Before / After + Revert)
- **Source swap (1 line in `packages/tokens/tokens/semantic/color.light.tokens.json`):**
  ```diff
  -				"subtle": { "$value": "{prim.color.slate.100}" },
  +				"subtle": { "$value": "{prim.color.emerald.50}" },
  ```
- **Generated CSS diff (`diff -u` on `packages/tokens/src/tokens.css`, rebuilt via `mise run tokens:build`):**
  ```diff
   [data-theme="light"] {
   	--sem-color-bg-canvas: var(--prim-color-slate-50);
   	--sem-color-bg-surface: var(--prim-color-slate-0);
  -	--sem-color-bg-subtle: var(--prim-color-slate-100);
  +	--sem-color-bg-subtle: var(--prim-color-emerald-50);
   	--sem-color-bg-hover: var(--prim-color-slate-100);
  ```
- **Component cascade impact (0 edits to primitives, component tokens, `@theme inline`, or `packages/ui-core`; 0 React re-renders):**
  - `Button` (`variant="soft"`, class `bg-btn-soft` → `--color-btn-soft` → `--cmp-button-soft-bg` → `--sem-color-bg-subtle`): **`#f1f5f9`** → **`#ecfdf5`**
  - `DataTable` (`Toolbar` / `Header` / `Pagination`, class `bg-table-header-bg` → `--color-table-header-bg` → `--cmp-table-header-bg` → `--sem-color-bg-subtle`): **`#f1f5f9`** → **`#ecfdf5`**
  - `mise run test` on the re-themed build: **6 test files, 38 tests passed**.
- **Revert verification:** Restored `"subtle": { "$value": "{prim.color.slate.100}" }`, re-ran `mise run tokens:build`, confirmed empty `diff -u` against pre-demo snapshot (`sha256: 53d4ed843834139bca23e978f53437619e0b5e6a3a7e9b9aa4f4aeef2617e347`), and removed temporary snapshot.

Stage 1 — Figma Variables as the source (extraction via Dev Mode MCP).

get_variable_defs shape; collections→tiers and modes→themes mapping — anything awkward: ___
Did aliases survive the transform as aliases (not flattened to hex)? ___
Round-trip to Stage 0 output — empty diff? Fixture real or seat-less stand-in? ___

Stage 2 — The pipeline in CI (Leg 1 sub-gate).

The four tokens:validate guards (schema / no unresolved aliases / no raw values in @platform/ui / alias chain intact): ___
The drift guard — did it bite cleanly (red-then-green)? ___
Pull-from-Figma PR job (if built): ___

Stage 3 — Design frame → system-compliant component (the gate).

The system-rules artifact — what went into it (PATTERNS.md + token names + brick inventory); did v0/Stitch respect it? ___
The scaffold/codemod — what it had to rewrite (raw values → tokens, generic primitive → Base UI, asChild → render): ___
The conformance gap (§0.4 honesty item): how much hand-shaping remained after the harness ran? ___
Tier-2 molecule came out port-clean? Passed lint + verify? ___
§4 — Figma Dev Mode MCP: entitlement + offline reality (§0.4 honesty item)
Seat available (Dev/Full, paid plan)? Local or remote server used? ___
What runs live vs. against a labeled fixture: ___
Where the live-pull seam is marked (so a seated engineer can swap the fixture for a live pull): ___
§5 — Deviations / findings log
Stage	Deviation or finding	Why	Resolution
Stage 0	Component tokens resolve to semantic only; the Phase 2 seed's 13 direct-to-primitive/raw shortcuts were lifted into reusable semantic roles	Enforces strict 3-tier alias discipline without changing any existing var name or computed value	Additive-only `--sem-*` roles (+ `--prim-color-transparent`); flag for `locked-decisions.md` at Phase 3 gate close
Phase 3 · Stage 2	OPEN displacement: `--primary` resolves to `#366bf1` (`prim.color.blue.400`) instead of Bootstrap `#007bff`	Carried from `token-extraction-raw/semantic/sem-color.json` (`$extensions.displacement-decisions.primary`)	Kept per confirmed decision; flagged OPEN for design sign-off
Phase 3 · Stage 2	OPEN displacement: `--input` resolves to `#cccccc` (`prim.color.gray.200`) instead of Bootstrap `#ced4da`	Carried from `token-extraction-raw/semantic/sem-color.json` (`$extensions.displacement-decisions.input`)	Kept per confirmed decision; flagged OPEN for design sign-off
Phase 3 · Stage 2	Parked primitives: `purple-500` (`#b538b2`, usage=7) and `purple-600` (`#7b1fa2`, usage=45) removed from `prim.color`	No semantic or component usage exists in `token-extraction-raw/` or `packages/ui-core`; Checkpoint 1 rule forbids leaving role-less primitives	Parked as OPEN; restore only when a concrete domain role (e.g. lineage category/badge) is assigned
Phase 3 · Stage 2	Invented dark + density mode values: `prim.color.gray.950` (`#121212`), `prim.color.gray.750` (`#2c2c2c`), 33 dark-mode overrides, and 9 density-mode tokens	Extraction is light-only (`color.light`) with no dark or density modes; Stage 0 starter density tokens preserved across modes	Flagged in `$extensions.invented-for-mode` for human review at Checkpoint 2
§6 — Gate artifact checklist (Stage 3 close)
[ ] Token pipeline live in CI (Stage 2) — extract/build/validate + biting drift guard
[ ] Seed replaced; output byte-equivalent to the Phase 2 hand-authored tokens
[ ] Alias chain + zero-re-render theming demonstrated
[ ] Figma is the upstream source (fixture + round-trip)
[ ] One frame → system-compliant Tier-2 component, passing tier/ports lint + verify
[ ] PIPELINE.md (the repeatable path) + the system-rules artifact
[ ] Honest conformance-gap note recorded (§3 Stage 3 / §5)
[ ] mise run verify + the token build green
[ ] Register closure is REAL (non-contingent) — both dependencies (stack, components) are locked. At the gate, the human promotes Token standard + pipeline → Locked and closes AI prototyping tools in use in locked-decisions.md.