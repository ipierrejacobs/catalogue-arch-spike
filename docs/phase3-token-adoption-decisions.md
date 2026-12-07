# Phase 3 · Token Adoption & Source-of-Truth Decisions

_Decision record + adoption plan for the existing Integration Catalogue token extraction (`token-extraction/`), and two decisions that shape Phase 3 Leg 1. Supersedes the relevant assumptions in `claude/phase3-pipeline-plan.md` where noted._

**Status:** ☑ Decisions recorded (07 Dec 2026) · adoption + Stage 1 rewrite pending.
**References:** `claude/phase3-pipeline-plan.md` (Leg 1; Stage 1 changes — see §5) · `claude/locked-decisions.md` (register) · `claude/unified-framework.md` §6 (token tiers) · Stage 0 output in `packages/tokens` (the equivalence-gated spike pipeline, stays banked).

---

## 1. What prompted this

A prior extraction from the existing Integration Catalogue was found on the team laptop (`token-extraction/`): primitives / semantic / component DTCG sources plus an `sd-output/` build. Reviewed four files (BUILD-SUMMARY, `primitives/color.json`, `semantic/sem-color.json`, `components/policy-table.json`). Findings:

- **Format-compatible, no conversion needed.** DTCG 2025.10 (`$type`/`$value`/`$extensions`), built with **Style Dictionary v5.4.0** — the same major Stage 0 pinned (≥5.3.0). Already emits semantic as Tailwind v4 `@theme`, component as Base UI `:root`, colors in **OKLCH** — our stack.
- **Three-tier structure is correct** (primitive raw → semantic aliases primitive → component aliases in).
- **The semantic layer is the valuable part** — a clean, role-based shadcn/Base-UI mapping with documented colour-displacement decisions.
- **But it encodes the old app's inconsistency** — 158 primitives including an alpha-variant sprawl and near-duplicate greys; a component tier organised **per-screen** (`policy-table`, `collaborations`, `lineage-tab`…) with raw one-offs (e.g. `policy-table.opacity: 1`) and some primitive-skipping refs; and it is **light-only** (no modes).

Conclusion: a strong starting point for the **real token content and the Figma mirror**, but it is a **token-set migration requiring rationalisation**, not a drop-in. Stage 0's equivalence win (against the minimal spike seed) stays banked; this migration is a separate, reviewed step.

---

## 2. Decision D1 — Semantic naming: **adopt shadcn var names**

**Decision:** the semantic tier uses **shadcn/Base-UI role names** — `--primary`, `--secondary`, `--background`, `--foreground`, `--card`, `--popover`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, plus the custom `--success` / `--warning` / `--info` (and their `-foreground` pairs) — emitted under Tailwind v4's `--color-*` namespace, exactly as the extraction already does.

**Rationale:**
- It is what **v0 / Stitch / shadcn-generated code expects**, so adopting it **narrows the Phase 3 Stage 3 conformance gap directly** — generated components consume our tokens with little-to-no renaming.
- It matches our locked **Base UI** primitive layer (shadcn-on-Base-UI convention).
- The extraction already uses it, so adoption is free rather than a re-map.

**Consequence / reconciliation:**
- Stage 0's build used our own `--sem-*` names (e.g. `--sem-color-accent-default`). Those are **renamed to the shadcn scheme** as part of the token-set migration. This does not retroactively break Stage 0 — the migration changes rendered output by design.
- **Unchanged:** the primitive layer (`--prim-*` / `--color-*` scale) and the component layer (`--cmp-*`) keep their naming. Only the **semantic** layer standardises on shadcn names.
- **Still holds:** Stage 0's tier-purity rule — component tokens resolve to **semantic only**, never to primitive (the 13-shortcut lift carries forward into the migrated set).

---

## 3. Decision D2 — Source of truth: **code-is-source, Figma-mirrors**

**Decision:** the **DTCG token files in the repo are the source of truth.** Figma Variables are a **generated, one-directional mirror** (code → Figma), not the upstream.

**Rationale:**
- Two-person team, a **technical PO drives ideation**, **no dedicated designer**, and **no Figma variables file exists** — while a **rich DTCG token set already exists in code** (the extraction + Stage 0). Authoring tokens in code is the team's actual workflow.
- It sidesteps the Figma **Variables REST API write path, which is Enterprise-gated** — removing a hard dependency.
- Keeps a single, version-controlled, reviewable source; the mirror is disposable and regenerable.

**Consequence — this reverses the plan's assumed direction:**
- `claude/phase3-pipeline-plan.md` (and the mission's landscape block) assumed **Figma Variables → DTCG** (Figma upstream). That is now **inverted**: **DTCG → Figma** (code upstream, Figma downstream).
- **Stage 1 changes** from "pull Figma → DTCG via `get_variable_defs`" to "**push DTCG → Figma** to keep the mirror in sync" (via a plugin import — TokensBrücke / Tokens Studio — since REST write is Enterprise-gated). See §5.
- The **Figma Dev Mode MCP (read)** stays useful for Stage 3 **design-context** (`get_code`, reading a frame), but it is **no longer the token source**.

**Guardrail:** generation is **one-directional** (code → Figma). Designers do not author variables in Figma expecting a round-trip back. If a designer-authoring need arises later, this decision is revisited explicitly — not drifted into.

---

## 4. Adoption plan for the extraction (keep / rationalise / cut)

| Tier | Disposition | Detail |
|---|---|---|
| **Primitive** | **Adopt + rationalise** | Keep the palette, but collapse the alpha-variant sprawl (`gray-900-alpha-0/3/5/8/10/…` — most should be *computed*, not tokens) and dedupe near-identical greys into a disciplined scale. Target a clean set, not all 158. |
| **Semantic** | **Adopt (the gem)** | Keep the role mapping; apply **D1 (shadcn names)**; **add dark + density modes** using Stage 0's per-mode-file mechanism (the extraction is light-only). Carry the displacement decisions but keep `primary` (#366bf1) and `input` (#cccccc) flagged as **open design items**. |
| **Component** | **Mostly cut / fold** | The per-screen files are **feature-level, not component-brick** tokens. Drop raw one-offs (`policy-table.opacity: 1`). Fold genuine feature tokens into feature containers. Keep **only reusable brick tokens** (button, table) resolving to semantic, per the Stage 0 contract. |
| **Modes** | **Re-add** | Light / dark / density via Stage 0's per-mode override files (maps 1:1 to the Figma mirror's collections/modes). |
| **Build** | **Converge on Stage 0's config** | Same SD v5 major; reuse Stage 0's `outputReferences` + the custom parity transforms. The extraction's own `sd-output/` is reference, not the pipeline. |

**This migration changes rendered output** (it's the real token set, not the minimal seed) — so it ships as its own reviewed step, **after** Stage 0, not folded into Stage 0's equivalence.

---

## 5. Impact on the Phase 3 plan

- **Stage 1 is rewritten** around D2: **code → Figma mirror** (push via plugin), replacing "Figma → DTCG pull." Its gate becomes "the Figma mirror regenerates from the DTCG source and matches," plus the rationalised token set landing in `packages/tokens`.
- **Stage 0 unaffected** — its equivalence against the spike seed stays banked; the token-set migration is downstream of it.
- **Stage 3 benefits** from D1 — shadcn-named semantics mean v0/Stitch output needs less conformance work.
- **Register (`locked-decisions.md`):** `Token standard + pipeline` stays ☑ Default until the full Phase 3 gate; at lock, record **D1 (shadcn naming)** and **D2 (code-is-source / Figma-mirror)** as part of the value. `AI prototyping tools in use` still ☐ TBD.

---

## 6. Open items (not decided here)

- **Primitive rationalisation** — which alphas/greys survive as tokens vs. become computed. Needs a dedicated pass.
- **Design sign-off** on the flagged displacements (`primary` #366bf1 vs Bootstrap #007bff; `input` #cccccc).
- **Mechanical rename** of Stage 0's `--sem-*` names → shadcn scheme (D1).
- **Dark/density values** — the extraction has none; dark + density mode values need authoring (Stage 0 has a starter set to extend).
