# Phase 3 · Token Rationalisation Spec (pre-Stage-1 migration pass)

_Turns the raw Integration Catalogue extraction (`token-extraction/`) into the clean, disciplined token set that becomes `packages/tokens` and (per D2) the Figma mirror. Judgment-heavy: this doc sets the **rules and decisions**; Antigravity applies them to the full file set and surfaces the specifics at checkpoints for human approval. Runs **after Stage 0** (whose equivalence stays banked) and **before the rewritten Stage 1**._

**Status:** ☐ DRAFT — rules await confirmation on the 3 flagged calls (§7), then the agent command follows.
**References:** `claude/phase3-token-adoption-decisions.md` (D1 shadcn names, D2 code-is-source) · `packages/tokens` (Stage 0 clean pipeline: SD v5, `outputReferences`, modes, tier purity — the structural target) · `claude/phase3-pipeline-plan.md` · `claude/unified-framework.md` §6.

---

## 1. Purpose & prerequisite

The extraction is real content but encodes the old app's inconsistency (158 primitives, ~half of them one-off alphas; per-screen component tokens; light-only). This pass produces the **rationalised** set: a disciplined palette, the adopted shadcn semantic layer with modes, and only genuine brick-level component tokens — all built through Stage 0's pipeline.

**Prerequisite:** copy `token-extraction/` into the repo as a read-only reference input (e.g. `tokens-extraction-raw/`) so the agent can work from it. The output is the new `packages/tokens` sources.

---

## 2. Global rules

- **DTCG 2025.10, Style Dictionary v5** — same config/transforms Stage 0 built (`outputReferences`, the parity transforms). Reuse, don't re-invent.
- **Tier purity (from Stage 0):** component → semantic → primitive only. No component→primitive shortcuts; no raw values in component/semantic unless a primitive genuinely doesn't exist (then add the primitive).
- **`usage-count` ($extensions) is the primary signal.** Every kept token needs a reason: real usage or a required role. One-offs get **cut, computed, or folded** — not carried.
- **This is a migration, not an equivalence swap.** Output values differ from the Stage 0 spike seed by design; the two reference components (Button/Table) must still render, but their exact values may change — reviewed on its own merits.

---

## 3. Per-tier rules

### 3.1 Primitives
**Colour (I have this file — rules are concrete):**
- **Keep the base hue scales** (gray, blue, teal, green, red, orange; purple only if used), **deduped**. Collapse exact-duplicate values; `gray-50` is `#ffffff` and `gray-900` is `#000000` — relabel as `white`/`black` (or keep, but note they're not really "gray").
- **Drop ALL `*-alpha-*` as primitives** (~44 of them — roughly half the colour tokens). Alpha is a *modifier*, not a base colour. Reassign by purpose:
  - **Black-alpha used in shadows** (`gray-900-alpha-16/23/…`) → **fold into elevation/shadow tokens** (the BUILD-SUMMARY confirms `elevation-2` *is* `rgba(0,0,0,0.16)…0.23`).
  - **Overlay/scrim alphas** → a **semantic `overlay`/`scrim`** token (opacity applied), or computed at point-of-use.
  - **Focus-ring alphas** (`blue-*-alpha-*`) → the semantic **`ring`** role with opacity.
  - **Recompute, don't preserve the literal:** many alpha values are stale Bootstrap colours that don't even match their own base primitive (e.g. `blue-500-alpha-25` = `rgba(0,123,255,.25)` while `blue-500` = `#3B82F6`; `gray-500-alpha-0` is actually *blue*). Derive from the kept base colour + opacity.
- **Cut low-signal one-offs:** base colours with `usage-count ≤ 2` that fill no semantic role.

**Spacing / radius / typography (need the files — rules, agent reports the set):** keep the scale, dedupe exact duplicates, produce a clean step ladder; ensure each has a semantic alias where a role exists.

**Elevation:** absorb the black-alpha shadow colours; express as proper shadow tokens.

**Motion:** keep durations (ms strings) + eases; dedupe. (Per BUILD-SUMMARY, 12 motion tokens: 7 duration + 5 ease.)

### 3.2 Semantic
- **Adopt** the extraction's role mapping (background/foreground/card/popover/primary/secondary/muted/accent/destructive/border/input/ring + success/warning/info and `-foreground` pairs).
- **Rename to shadcn scheme (D1)** under Tailwind v4's `--color-*` namespace — the extraction already does this.
- **Add dark + density modes** (extraction is light-only) via Stage 0's per-mode override files. Dark/density values need authoring — Stage 0 has a starter set to extend.
- Semantic **aliases primitives only** (tier purity). Keep the `displacement-decisions`; `primary` (#366bf1) and `input` (#cccccc) stay **flagged OPEN** for design sign-off (§7).

### 3.3 Component
- **Cut the per-screen files** as component tokens (`policy-table`, `collaborations`, `lineage-tab`, `search-result*`, `view-project-modal`, …). They're feature/page-level, not brick-level.
- **Drop raw one-offs** (e.g. `policy-table.opacity: 1` — a no-op).
- **Keep only reusable brick tokens** (button, table) resolving to semantic — **reconcile with Stage 0's existing `--cmp-*`** set (union, deduped, tier-pure).
- Feature-level values that are genuinely needed move to **feature containers in the app layer**, not `@platform/tokens`.

---

## 4. Naming reconciliation (D1)

| Layer | Naming | Change? |
|---|---|---|
| Primitive | `--color-*` / `--prim-*` scale | unchanged |
| **Semantic** | **shadcn roles** (`--primary`, `--background`, `--destructive`, `--border`, `--input`, `--ring`, …) under `--color-*` | **Stage 0's `--sem-*` names are renamed to this** |
| Component | `--cmp-*` | unchanged |

Produce an explicit **old→new rename map** so every reference updated from Stage 0's `--sem-*` scheme is traceable.

---

## 5. Modes (D2 + Stage 0)

Light / dark / density via Stage 0's **per-mode override files**, feeding both the CSS output and the Figma mirror's collections/modes (one-directional, code → Figma, per D2).

---

## 6. Acceptance & checkpoints

**Output:** rationalised `packages/tokens` DTCG sources, built via Stage 0's SD config; a **rationalisation report** (counts before→after per tier; the dropped/folded/renamed lists; open design items); `mise run verify` green; Button + Table still render.

**Checkpoints (STOP for human review at each — same discipline as Stage 0):**
1. **Primitive proposal** — the kept palette + the full drop/fold/recompute list (alphas, dups, low-usage). → STOP.
2. **Semantic** — adopted roles, shadcn rename map, dark/density mode values. → STOP.
3. **Component** — the cull + the reconciled brick tokens. → STOP.
4. **Full build + report** — the migration gate. → STOP.

---

## 7. Three calls to confirm before the agent runs (your decisions)

1. **Drop all `*-alpha-*` primitives** and re-express alpha as shadow tokens / semantic overlay+ring / computed opacity? _(Recommended — alpha isn't a base colour, and the extracted values are stale.)_
2. **Cut base colours with `usage-count ≤ 2`** that fill no semantic role, rather than carry them? _(Recommended — removes long-tail cruft; the agent lists each before cutting at checkpoint 1.)_
3. **Who signs off the open displacements** (`primary` #366bf1, `input` #cccccc)? Keep flagged and proceed, or hold the semantic checkpoint until a decision?

Confirm these (or adjust) and I'll write the rationalisation agent command against this spec, in the same paste-to-Antigravity format as the stage commands.
