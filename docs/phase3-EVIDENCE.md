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
DTCG validator	`packages/tokens/scripts/validate-tokens.mjs` (Node 24 ESM)	Zero-dep DTCG 2025.10 + alias/cycle + tier-purity + `outputReferences` + D1 shadcn naming validator (`mise run tokens:validate`)
Figma Dev Mode MCP	local 127.0.0.1:3845 / remote mcp.figma.com (circle one)	Dev/Full seat present? ☐ · open beta
Tailwind	`4.1.18`	v4 `@theme inline` (matches existing `package.json` pin)

SD feature-verification result (§0.4 honesty item): Verified directly on `style-dictionary@5.8.0` inside the devcontainer: (1) native DTCG 2025.10 `$value`/`$type` parsing across all 14 `.tokens.json` files works out of the box; (2) `css/variables` with `outputReferences: true` preserves **both** alias hops as `var()` (`--cmp-* -> var(--sem-*)` and `--sem-* -> var(--prim-*)`) across `:root`, `:root,\n[data-theme="light"]`, `[data-theme="dark"]`, `[data-density="compact"]`, and `[data-density="comfortable"]`; (3) custom `tailwind/theme-inline` format generates all 65 `@theme inline` entries mapping to `var(--*)`. Two built-in transform nuances caught in probe and handled cleanly in `packages/tokens/style-dictionary.config.mjs`: `color/css` converts `"transparent"` to `rgba(0, 0, 0, 0)` (overridden with `color/css-preserve-transparent` to preserve `transparent`), and `fontFamily/css` drops quotes on `"Inter"` and uses single quotes on `'JetBrains Mono'` (overridden with `fontFamily/css-double-quoted` to preserve exact CSS parity with the Phase 2 seed). Explicitly avoided in-progress v5 features (resolver module, object-value color/dimension spaces).

§2 — Gate checklist (the two legs)
#	Proof	How shown	Result
1	Seed replaced, output equivalent	generated CSS/Tailwind diffed against the Phase 2 hand-authored seed → empty/explained; Button + DataTable render byte-identically	☑ (`§3.1 Proof (a)` + `packages/tokens/src/__tests__/stage0-tokens.test.ts`)
2	Alias chain + zero-re-render theming	emitted CSS keeps semantic refs as var() (outputReferences held); one-line semantic swap re-themes both components, zero component edits	☑ (`§3.1 Proofs (b) & (c)` + `packages/tokens/src/__tests__/stage0-tokens.test.ts`)
3	Figma is the source	tokens extracted via get_variable_defs → DTCG; round-trip reproduces Stage 0 build; labeled offline fixture exists	☐
4	Pipeline in CI (Leg 1 sub-gate)	tokens:build/drift/validate + verify in CI (D2: code-is-source); drift guard bites (hand-edit generated → red → green); broken-alias + tier/naming bite	☑ (`§3.3` + `.github/workflows/tokens-ci.yml` + `mise run ci:tokens`)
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

§3.2 — Phase 3 Token Rationalisation Report (Migration Gate)

Migration from `token-extraction-raw/` into `packages/tokens/` on branch `p3-token-rationalisation`, built via Stage 0's Style Dictionary `5.8.0` pipeline (`outputReferences: true`, per-mode override files, Tailwind v4 `@theme inline`). Output intentionally differs from the Stage 0 spike seed (this is the real rationalised token set, not an equivalence swap).

#### 1. Before → After Counts Per Tier

| Tier | Raw Extraction (DTCG) | Stale `sd-output` | Stage 0 Seed | Rationalised After | Notes |
|---|---:|---:|---:|---:|---|
| **Primitive** (`--prim-*`) | 131 | 158 | 52 | **96** | 43 colour + 5 elevation + 9 motion + 5 radius + 10 space + 6 size + 18 font/typography (`82` extraction kept + `14` Stage 0/dark carry-overs) |
| **Semantic** (`light/default`) | 38 | 38 | 39 | **79** | 38 colour (25 shadcn + 13 state/surface/scrim) + 3 density + 19 layout + 5 elevation + 8 typography + 6 motion |
| **Semantic** (`[data-theme="dark"]`) | 0 | 0 | 16 | **33** | Authored dark overrides (5 inherited unchanged from light); 100% `var(--prim-*)` |
| **Semantic** (`compact` / `comfortable`) | 0 | 0 | 3 + 3 | **3 + 3** | Carried from Stage 0 starter set (`row-height`, `cell-px`, `cell-py`) |
| **Component** (`--cmp-*`) | 38 *(10 files)* | 42 | 44 | **44** *(2 files)* | 100% per-screen files culled; reconciled `29` button + `15` table brick tokens, `--cmp-*` names unchanged |
| **Tailwind `@theme inline`** | 0 | 0 | 65 | **113** | 2 fonts + 38 shadcn `--color-*` + 15 preserved utility aliases + 5 `--shadow-*` + 9 `--spacing-*` + 44 `--*-btn/table-*` |

#### 2. Primitive Colour Counts Per Hue (Corrected Gray Raw-Alpha Count = 30)

| Hue | Raw Base | Raw Alpha | Raw Total | Kept After | Disposition Summary |
|---|---:|---:|---:|---:|---|
| `white` / `black` / `transparent` | — | — | — | **3** | `gray-50` (`#ffffff`, usage 328) → `white`; `gray-900` (`#000000`, usage 20) → `black`; `transparent` carried from Stage 0 (absorbs 2 zero-alphas) |
| `gray` | 10 | **30** | 40 | **11** | 2 relabelled (`white`, `black`); **30** alphas dropped (`gray-900-alpha-*` ×17, `gray-800-alpha-*` ×4, `gray-50-alpha-*` ×3, `gray-500-alpha-*` ×2, `gray-200-alpha-*` ×2, `gray-600-alpha-50` ×1, `gray-700-alpha-50` ×1); **+3** invented dark neutrals (`gray-725` `#363636`, `gray-750` `#2c2c2c`, `gray-950` `#121212`) |
| `blue` | 9 | 4 | 13 | **9** | All 9 base kept (`blue-400` `#366bf1` = OPEN primary); 4 alphas dropped |
| `teal` | 5 | 2 | 7 | **5** | All 5 base kept; 2 alphas dropped |
| `green` | 6 | 3 | 9 | **5** | `green-50` (`#f3f9ed`, usage=2) cut; 3 alphas dropped |
| `red` | 6 | 3 | 9 | **5** | `red-400` (`#f87171`, usage=2) cut; `red-100` (`#fae6e9`, usage=2) **kept** for `--destructive-subtle`; 3 alphas dropped |
| `purple` | 2 | 0 | 2 | **0** | `purple-500` (`#b538b2`, usage=7) & `purple-600` (`#7b1fa2`, usage=45) **parked OPEN** (no semantic/component role) |
| `orange` | 6 | 1 | 7 | **5** | `orange-50` (`#fff6e9`, usage=2) cut; 1 alpha dropped |
| **Total** | **44** | **43** | **87** | **43** | **43/43** `*-alpha-*` dropped; 3 low-usage cuts; 2 parked; 1 Stage 0 carry-over; 3 invented dark neutrals |

#### 3. Dropped, Folded, Recomputed, and Culled Lists
- **All 43 `*-alpha-*` colour primitives dropped** (12/43 had stale Bootstrap RGB mismatches against their own base primitive):
  - *Transparent / zero-alpha (2 → `prim.color.transparent`):* `gray-900-alpha-0`, `gray-500-alpha-0` *(stale mismatch: was `rgba(0,0,255,0)`)*.
  - *Shadow black-alphas (11 → `prim.elevation.*` / computed black opacity):* `gray-900-alpha-{16,23}` → `elevation.2`; `gray-900-alpha-25` → `elevation.3`; `gray-900-alpha-{19,20}` → `elevation.4`; `gray-900-alpha-{40,50}` → `elevation.1`; `gray-900-alpha-{3,5,8,10}` → computed `black` opacity at point of use.
  - *Overlay / scrim (4 → semantic `overlay` + opacity):* `gray-900-alpha-{80,90}`, `gray-800-alpha-75`, `gray-50-alpha-85`.
  - *Focus-ring alphas (15 → semantic `ring` / status role + computed opacity, recomputed from kept base):* `blue-500-alpha-{25,50}` *(stale `0,123,255`)*, `blue-400-alpha-50` *(stale `38,143,255`)*, `teal-500-alpha-50` *(stale `58,176,195`)*, `teal-600-alpha-50`, `green-500-alpha-50` *(stale `72,180,97`)*, `green-600-alpha-{25,50}`, `red-500-alpha-{25,50}`, `red-400-alpha-50` *(stale `225,83,97`)*, `orange-500-alpha-50`, `gray-500-alpha-50`, `gray-600-alpha-50` *(stale `82,88,93`)*, `gray-700-alpha-50` *(stale `52,58,64`)*.
  - *Surface / tint / border alphas (11 → computed opacity at point of use):* `blue-50-alpha-50` *(stale `248,249,250`)*, `gray-200-alpha-50` *(stale `216,217,219`)*, `gray-200-alpha-40`, `gray-800-alpha-{6,14,25}`, `gray-900-alpha-{12,15,22}`, `gray-50-alpha-{15,50}`.
- **Usage `<= 2` & legacy cuts:** `green-50` (`#f3f9ed`, u=2), `red-400` (`#F87171`, u=2), `orange-50` (`#fff6e9`, u=2), `typography.font-icon` (`["Font Awesome 5 Free"]`, u=4). `red-100` (`#fae6e9`, u=2) was restored specifically for `--destructive-subtle`.
- **Relabels & duplicates:** `gray-50` → `prim.color.white`; `gray-900` → `prim.color.black`. Exact base-colour hex duplicates: **0** (near-duplicates `gray-700`/`gray-600` and non-monotonic `blue-400`/`blue-500` noted).
- **Culled component extraction files (10 of 10 files / 38 DTCG tokens cut from `@platform/tokens`):** `collaborations.json` (4), `edit-add-prompt.json` (0B; stale `sd-output` had 4 incl. raw `#39c900`), `edit-service-data-elements.json` (3, incl. raw no-op `opacity: 1`), `edit-service-endpoints.json` (4), `lineage-tab.json` (3), `new-application-rd-search.json` (4), `policy-table.json` (4, incl. raw no-op `opacity: 1`), `search-result-list.json` (4), `search-result.json` (8), `view-project-modal.json` (4). Screen-container values belong in `src/features/`, leaving only reconciled `button` (29) + `table` (15) = **44** `--cmp-*` brick tokens.

#### 4. Old (`--sem-*`) → New Shadcn Semantic Rename Map (All 39 Stage 0 Vars)

- `--sem-color-bg-canvas` → `--background` · `--sem-color-bg-surface` → `--card` (`--popover`) · `--sem-color-bg-subtle` → `--muted`
- `--sem-color-bg-hover` → `--surface-hover` · `--sem-color-bg-selected` → `--surface-selected` · `--sem-color-bg-transparent` → `--surface-transparent`
- `--sem-color-fg-primary` → `--foreground` · `--sem-color-fg-secondary` → `--muted-foreground` · `--sem-color-fg-muted` → `--muted-foreground` · `--sem-color-fg-on-accent` → `--primary-foreground` (`--destructive-foreground` for danger)
- `--sem-color-accent-default` → `--primary` · `--sem-color-accent-hover` → `--primary-hover` · `--sem-color-accent-active` → `--primary-active` · `--sem-color-accent-subtle` → `--primary-subtle`
- `--sem-color-danger-default` → `--destructive` · `--sem-color-danger-hover` → `--destructive-hover` · `--sem-color-danger-subtle` → `--destructive-subtle`
- `--sem-color-success-fg` → `--success` · `--sem-color-success-subtle` → `--success-subtle` · `--sem-color-warning-fg` → `--warning` · `--sem-color-warning-subtle` → `--warning-subtle`
- `--sem-color-border-default` → `--border` · `--sem-color-border-strong` → `--border-strong` · `--sem-color-border-focus` → `--ring`
- `--sem-density-{row-height,cell-px,cell-py}` → `--density-{row-height,cell-px,cell-py}`
- `--sem-control-height-{sm,md,lg}` → `--control-height-{sm,md,lg}` · `--sem-space-inset-{sm,md,lg}` → `--control-px-{sm,md,lg}` *(container insets: `--space-inset-{sm,md,lg}`)*
- `--sem-radius-{control,surface}` → `--radius-{control,surface}` · `--sem-text-size-{sm,md,lg}` → `--text-size-{sm,md,lg}` · `--sem-font-weight-strong` → `--font-weight-strong`

#### 5. Open Design & Review Items
1. **OPEN displacement — `--primary`:** `#366bf1` (`prim.color.blue.400`) vs Bootstrap `#007bff` — awaiting design sign-off.
2. **OPEN displacement — `--input`:** `#cccccc` (`prim.color.gray.200`) vs Bootstrap `#ced4da` — awaiting design sign-off.
3. **Parked primitives:** `purple-500` (`#b538b2`, u=7) and `purple-600` (`#7b1fa2`, u=45) removed until assigned a concrete semantic role.
4. **Invented dark-mode values (3 primitives + 33 semantic overrides):** `prim.color.gray.950` (`#121212`, canvas), `prim.color.gray.750` (`#2c2c2c`, elevated surface/muted/secondary/border), and `prim.color.gray.725` (`#363636`, `--surface-hover` — one step lighter than `#2c2c2c` so soft-button & row hover are perceptible; `9.86:1` AAA with `#e8e8e8` soft/secondary/row text, `3.98:1` with `#949494` ghost text — flag `3.98:1` if ghost hover text needs `>= 4.5:1`).
5. **Invented density-mode values (9 tokens):** `density.{default,compact,comfortable}` carried from Stage 0 starter set (`row-height`, `cell-px`, `cell-py`).
6. **SD v5.8.0 duration transform:** Built-in `time/seconds` converts `$type: "duration"` `"100ms"` → `"0.1s"` (unlike the older SD 5.4.0 snapshot); valid CSS `transition-duration`, noted for Stage 1 Figma mirror awareness.

#### 6. Migration Gate Verification
- `mise run tokens:build` (in devcontainer): generated `packages/tokens/src/tokens.css` (`96` prim, `79` light/default, `33` dark, `3` compact, `3` comfortable, `44` `--cmp-*`, `113` `@theme inline`), **0** `--sem-*` vars remaining, **100%** 2-hop `outputReferences` chains intact.
- `mise run verify` (in devcontainer): Biome (`0` errors, `2` pre-existing warnings in `handlers.ts`), ESLint (`0` errors), `tsc --noEmit` (`0` errors), Vitest (**8 test files, 44 tests passed**).
- `packages/ui-core` component code (`src/button`, `src/datatable`, `src/index.ts`) untouched vs `p3-stage0-token-build` (only `packages/ui-core/src/__tests__/stage0-scaffold.test.ts` updated for shadcn assertions); **0** raw values in `@platform/ui`.

Stage 1 — Figma Variables as the source (extraction via Dev Mode MCP).

get_variable_defs shape; collections→tiers and modes→themes mapping — anything awkward: ___
Did aliases survive the transform as aliases (not flattened to hex)? ___
Round-trip to Stage 0 output — empty diff? Fixture real or seat-less stand-in? ___

Stage 2 — The pipeline in CI (Leg 1 sub-gate).

- **The `tokens:validate` guards (`dtcg-schema`, `no-unresolved-aliases`, `tier-purity`, `alias-chain-intact`, `naming-d1-shadcn`):** Implemented in `packages/tokens/scripts/validate-tokens.mjs` and wired as `mise run tokens:validate`. Validates all 258 DTCG 2025.10 entries across 16 `.tokens.json` files (`$value`/`$type`, allowed `$`-keys, literal shapes), resolves all `{alias}` references + cycles + `TAILWIND_THEME_MAP` + mode overrides, enforces strict 3-tier purity (`semantic -> primitive` only, `component -> semantic` only, 0 `component->primitive` shortcuts) and 0 raw hex/colour-function/design-scale dimension literals in `packages/ui-core/src` (exempting `0`, `1px` hairlines, `%`, `vw`/`vh`, and CSS/Tailwind transform values), verifies `outputReferences` `var()` chains in `packages/tokens/src/tokens.css` across all 4 modes (`light`, `dark`, `compact`, `comfortable`), and enforces D1 shadcn semantic names with 0 legacy `--sem-*` vars outside docs/tests.
- **The drift guard — did it bite cleanly (red-then-green)?** Yes — `mise run tokens:drift` (`packages/tokens/scripts/check-drift.mjs`) rebuilds via `mise run tokens:build` and checks pre/post snapshots, `git diff --exit-code -- packages/tokens/src/tokens.css`, and unstaged/untracked `git status --porcelain`. Hand-editing `packages/tokens/src/tokens.css` failed red at `tokens:drift` (naming `packages/tokens/src/tokens.css` and printing the diff) and returned green on revert (`§3.3` Bite-Demo 2).
- **Pull-from-Figma PR job (if built):** Not built per **Decision D2** (`docs/phase3-token-adoption-decisions.md` §3 — code-is-source, no Figma pull/extract/fixture in CI). CI runs `mise run tokens:build && mise run tokens:drift && mise run tokens:validate && mise run verify` inside `.devcontainer/devcontainer.json` via `.github/workflows/tokens-ci.yml` (`mise run ci:tokens`).

§3.3 — Stage 2 / Leg 1 Sub-Gate: CI Pipeline & Four Bite-Demo Proofs

- **Pre-step confirmation:** `packages/tokens/style-dictionary.config.mjs` writes only `packages/tokens/src/tokens.css` (`OUTPUT_CSS_PATH`, which embeds the Tailwind v4 `@theme inline` block), matching `GENERATED_TOKEN_PATHS = ["packages/tokens/src/tokens.css"]` in `packages/tokens/scripts/check-drift.mjs`. Refined `check-drift.mjs` `git status --porcelain` check to allow cleanly staged regenerated pairs while catching unstaged edits, untracked outputs, and `git diff` against staged/committed `tokens.css`.
- **Bite-Demo 1 — Passing Token-Change (Happy Path):**
  - Temporarily edited `packages/tokens/tokens/semantic/color.light.tokens.json` (`info.$value`: `"{prim.color.teal.600}"` → `"{prim.color.teal.700}"`), ran `mise run tokens:build` (1-line CSS diff `--info: var(--prim-color-teal-600)` → `var(--prim-color-teal-700)`), staged both source + `packages/tokens/src/tokens.css`, and ran `mise run ci:tokens` inside the devcontainer → **GREEN** (exit `0`: `tokens:build`, `tokens:drift`, `tokens:validate` [258 tokens], `verify` [85 files linted, `tsc`, 8 Vitest files / 44 tests]). Reverted both files cleanly.
- **Bite-Demo 2 — Drift Guard Bites (RED → GREEN):**
  - **RED:** Hand-edited `packages/tokens/src/tokens.css` directly (`--prim-color-blue-400: #366bf1;` → `#ff00ff;`) and staged it without touching DTCG source; ran `mise run ci:tokens` → exited `1` at `tokens:drift`:
    - `[FAIL] tokens:drift: committed generated token output does not match a fresh build from DTCG source.`
    - `Drifted file(s): packages/tokens/src/tokens.css` (+ unified diff `- --prim-color-blue-400: #ff00ff;` / `+ --prim-color-blue-400: #366bf1;`, instructing `Run "mise run tokens:build" and commit the updated generated file(s).`).
  - **GREEN:** Reverted `packages/tokens/src/tokens.css`; `mise run ci:tokens` → exited `0`.
- **Bite-Demo 3 — Broken-Alias Bites (RED → GREEN):**
  - **RED:** Pointed `info.$value` in `packages/tokens/tokens/semantic/color.light.tokens.json` at `"{prim.color.does-not-exist}"`.
    - `mise run ci:tokens` → exited `1` at `tokens:build` (`Error: Reference Errors: Some token references (1) could not be found.`).
    - Direct `mise run tokens:validate` → exited `1` at `[FAIL] no-unresolved-aliases: No unresolved aliases or cycles (1 error(s))` — `packages/tokens/tokens/semantic/color.light.tokens.json (info): unresolved alias "{prim.color.does-not-exist}"`.
  - **GREEN:** Reverted `color.light.tokens.json`; `mise run ci:tokens` → exited `0`.
- **Bite-Demo 4 — Tier Purity + D1 Naming Bites (RED → GREEN each):**
  - **4a Tier Purity (RED):** Changed `cmp.button.primary.bg` in `packages/tokens/tokens/component/button.tokens.json` from `"{primary}"` to `"{prim.color.blue.400}"`, ran `mise run tokens:build`, staged both; `mise run ci:tokens` passed `tokens:build` + `tokens:drift` and exited `1` at `tokens:validate`:
    - `[FAIL] tier-purity: Tier purity (no shortcuts, no raw literals in ui-core) (1 error(s))` — `packages/tokens/tokens/component/button.tokens.json (cmp.button.primary.bg): component->primitive shortcut "{prim.color.blue.400}" is forbidden; component tokens must resolve to semantic only`
    - `[FAIL] alias-chain-intact: ...` — `tokens.css component "--cmp-button-primary-bg: var(--prim-color-blue-400)" must reference a shadcn semantic var, not "--prim-color-blue-400"`
  - **4a GREEN:** Reverted both files; `mise run ci:tokens` → exited `0`.
  - **4b Naming (RED):** Added stray `--sem-legacy-accent` inside `packages/ui-core/src/button/button.styles.ts`; `mise run ci:tokens` passed `tokens:build` + `tokens:drift` and exited `1` at `tokens:validate`:
    - `[FAIL] naming-d1-shadcn: D1 shadcn naming & zero legacy --sem-* vars (1 error(s))` — `packages/ui-core/src/button/button.styles.ts: contains legacy "--sem-*" variable outside docs/tests`
  - **4b GREEN:** Reverted `button.styles.ts`; `mise run ci:tokens` → exited `0`.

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
Phase 3 · Stage 2	Invented dark + density mode values: `prim.color.gray.950` (`#121212`), `prim.color.gray.750` (`#2c2c2c`), `prim.color.gray.725` (`#363636`), 33 dark-mode overrides, and 9 density-mode tokens	Extraction is light-only (`color.light`) with no dark or density modes; Stage 0 starter density tokens preserved across modes; `gray.725` added in Stage 4 so dark hover differs from `#2c2c2c` muted	Flagged in `$extensions.invented-for-mode` for human review at Checkpoint 2 / Stage 4 gate
Phase 3 · Stage 4	SD `5.8.0` built-in `time/seconds` transform converts `$type: "duration"` `"100ms"` → `"0.1s"` in CSS output	DTCG `duration` uses `time/seconds` in SD `5.8.0` (differing from extraction's SD `5.4.0` snapshot)	Valid CSS `transition-duration`; recorded in `§3.2` for Stage 1 Figma mirror awareness
§6 — Gate artifact checklist (Stage 3 close)
[x] Token pipeline live in CI (Stage 2) — build/drift/validate + biting drift guard (D2: code-is-source)
[ ] Seed replaced; output byte-equivalent to the Phase 2 hand-authored tokens
[ ] Alias chain + zero-re-render theming demonstrated
[ ] Figma is the upstream source (fixture + round-trip)
[ ] One frame → system-compliant Tier-2 component, passing tier/ports lint + verify
[ ] PIPELINE.md (the repeatable path) + the system-rules artifact
[ ] Honest conformance-gap note recorded (§3 Stage 3 / §5)
[ ] mise run verify + the token build green
[ ] Register closure is REAL (non-contingent) — both dependencies (stack, components) are locked. At the gate, the human promotes Token standard + pipeline → Locked and closes AI prototyping tools in use in locked-decisions.md.