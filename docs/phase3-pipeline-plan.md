Phase 3 · Token + Design-to-Code Pipeline — Build Plan

Phase 3 of the dependency stack (Concern 2, the mock → prototype → scaffold pipeline), productized last, now that both layers beneath it are settled. This stands up the token pipeline in CI (Figma Variables → W3C DTCG → Style Dictionary → CSS/Tailwind) in place of the Phase 2 hand-authored token seed, then wires the AI design-to-code flow (Figma frame → v0/Stitch prototype → a scaffolded component that consumes our tokens and our component contract, via the Figma Dev Mode MCP). Same working method as the bake-off and the architecture spike: a brief the agent treats as binding, a kickoff command, per-stage agent prompts, and an EVIDENCE doc filled as it goes.

Status: ☐ DRAFT — awaiting sign-off. On approval this becomes the agent's Phase 3 brief (dropped into the repo as docs/phase3-pipeline-plan.md).
References: claude/locked-decisions.md (canonical status — read first) · claude/constraints.md (Phase 0 non-negotiables) · claude/unified-framework.md §6 (the three token tiers + the alias-chain/zero-re-render property Phase 3 must preserve) · claude/phase2-architecture-plan.md + docs/PATTERNS.md (the four-layer template + five ports the AI flow must produce against) · claude/phase3-tool-eval-subframe-vs-pencil.md (the AI-tool spike that gates Stage 3) · AGENTS.md §2/§5 (env + state-placement law) · the Phase 2 @platform/tokens seam comment (where this plugs in).

✅ Dependency-stack check (read before approving)

Per the project's core mental model, Concern 2 (the pipeline) sits on BOTH Concern 1 (stack) and Concern 3 (components) — it is built last, on purpose. This is the first phase where that is satisfied cleanly:

Concern 1 — stack: ☑ Locked (09 Nov 2026) — React + TanStack Start.
Concern 3 — components: ☑ Locked (09 Nov 2026) — the four-layer template + five ports, Base UI primitive layer.

So, unlike Phase 2 (which ran as a deliberately contingent spike ahead of an unclosed stack gate), Phase 3 runs non-contingent: both dependencies are real, and Phase 3 can close and lock its two open register rows — Token standard + pipeline (currently ☑ Default → promote to ☑ Locked on the CI artifact) and AI prototyping tools in use (currently ☐ TBD → close).

Forward fence (the dependency to protect now): Phase 3 productizes the path; it does not build the real feature. Building one real feature end-to-end under production conditions is Phase 4 (vertical-slice pilot), and migration/codemods are Phase 5. If a step reaches past "a demoable path from a frame to one system-compliant component" into shipping a product feature or migrating a legacy screen, flag it and defer — that is the next skipped-dependency trap, pointed forward instead of back.

What Phase 3 is (and is not)

Is: two legs that together close the Phase 3 gate.

The token pipeline, in CI. Replace the Phase 2 hand-authored token file (3 tiers, CSS vars + Tailwind @theme inline) at its marked seam with a real pipeline: DTCG .tokens.json source → Style Dictionary build → CSS custom properties + Tailwind v4 @theme inline, with Figma Variables as the upstream source of truth, and the whole thing running in CI with drift guards. The alias chain and the zero-re-render theming property from unified-framework.md §6 must survive — re-theme is still a semantic-tier swap = CSS-var swap.
The AI design-to-code flow. A demoable path: a Figma frame → a prototype (the tool is chosen by the Stage-3 gating spike — v0/Stitch/pen.dev/Subframe) → a conformed component scaffolded in the IDE that reads our tokens and obeys our component contract (four-layer folder, tier/ports lint, render/useRender, Base UI primitives), via the Figma Dev Mode MCP. The hard part — and the thing the gate actually tests — is the conformance step that turns generic prototype output into a system brick, not generic shadcn. The mission's words: "wire the pipeline so AI tools generate against our system, not generic shadcn."

The gate (from the mission): a demoable path from a design frame to a system-compliant component in the IDE. Leg 1's own sub-gate is the token pipeline running in CI.

Is not:

Not a product feature. No real screen shipped end-to-end — that's Phase 4. The AI flow's output is one reference component that proves the path, not a feature.
Not migration. No strangler-fig codemods, no legacy-screen porting — Phase 5.
Not a re-opening of the stack or the component contract. Both are locked; Phase 3 consumes them, it does not relitigate them (no new primitive family, no new port shapes "to suit the generator"). Note: choosing a tool like Subframe that wants to own the design system would re-open Concern 3 — the spike picks a tool for the prototype step only, not a new system owner.
Not a design-system rebuild. The token values and the component contract already exist from Phase 2; Phase 3 changes how they are produced and fed, not what they are. Byte-equivalent output to the Phase 2 seed is the Stage 0 acceptance precisely so nothing visual changes.
Landscape re-grounding (verified 09 Nov 2026 — the mission's assumptions have moved)

Per the project rule "ground any claim about current tooling/versions in a search." Three of the mission's Phase 3 assumptions need updating; release notes/official docs are the arbiter, not prior memory or this doc:

Mission assumption (2026 landscape block)	Verified state (Nov 2026)	Consequence for Phase 3
"Style Dictionary 4.x"	Style Dictionary v5 is current (pin ≥ 5.3.0); it adopts DTCG 2025.10 as its base format. BUT v5's complete 2025.10 support (resolver module, object-value color/dimension spaces) is still in progress per multiple sources.	Pin v5, exact. Use only the features we need and that are stable — css/variables, Tailwind output, and outputReferences: true (the alias chain). Verify the installed patch supports them; do not depend on the bleeding-edge object-color-space handling.
"W3C DTCG .tokens.json"	DTCG 2025.10 is the first stable revision (Oct 2025), widely adopted (Figma, Tokens Studio, Style Dictionary, Terrazzo). A newer draft "Format Module" preview (May 2026) is explicitly NOT production-ready.	Author sources to 2025.10 stable ($value/$type, .tokens.json). Do not adopt the newer non-production draft.
"Figma Dev Mode MCP for extraction"	Now two servers: local desktop (http://127.0.0.1:3845/mcp) and a remote server (https://mcp.figma.com/mcp, OAuth, can write back to canvas). Still open beta; requires a Dev/Full seat on a paid Figma plan (Professional/Org/Enterprise). Tools incl. get_variable_defs, get_code, get_image, get_selection. Works with VS Code, Cursor, Claude Code, Windsurf.	Entitlement is a real gate — confirm a Dev/Full seat exists, or the live pull is blocked. Use get_variable_defs for Leg 1, get_code+get_variable_defs for Leg 2. Provide an offline fixture of each MCP response so the transforms are testable without live Figma, and mark the live-pull seam.

Secondary, for Leg 2 (verified): v0 emits React + Tailwind + shadcn/ui, and shadcn now defaults to the Base UI primitive layer — so v0 output already sits on the same primitive family we locked, which narrows the conformance gap. Google Stitch is design-first (HTML/CSS + Figma export) and ships DESIGN.md, an agent-friendly rules file importable via MCP — a useful precedent for our own "system rules" file. Figma Make stays inside Figma. pen.dev (formerly pencil.dev) and Subframe are IDE/code-native candidates evaluated in claude/phase3-tool-eval-subframe-vs-pencil.md. None of them emits our bricks/ports/tokens out of the box; that gap is the work.

The pipeline target (pinned, exact)
Layer	Choice	Pin discipline	Notes
Token source format	DTCG 2025.10 .tokens.json ($value/$type)	—	stable revision only; three tiers (primitive → semantic → component)
Build tool	Style Dictionary v5 (≥ 5.3.0)	exact, no caret	outputReferences: true; css/variables + Tailwind @theme inline emit; verify installed patch's DTCG support
Design source	Figma Variables via Figma Dev Mode MCP (get_variable_defs)	—	local 127.0.0.1:3845 or remote mcp.figma.com; Dev/Full seat required; offline fixture for CI
Output targets	CSS custom properties (:root + theme/density modes) · Tailwind v4 @theme inline	—	drop-in replacement for the Phase 2 hand-authored seed; no raw values downstream
CI	the existing CI surface (via mise tasks, per AGENTS.md §2)	—	token build + validation + drift guard on every token-source change
AI design tools	the spike's chosen prototype tool — candidates: v0 (React/Base-UI), Google Stitch (design-phase + export), Figma Make (in-Figma), pen.dev / Subframe (IDE/code-native)	—	decided by the Stage-3 gating spike; output is conformed to our contract, never shipped raw
MCP (design context)	Figma Dev Mode MCP (get_code, get_variable_defs, get_image)	—	the bridge frame → IDE; same entitlement caveat

Non-negotiable carried from Phase 2: no raw values anywhere in @platform/ui. Components read tokens only. The pipeline changes where the token values come from; it does not loosen that rule. The Stage 0 output must be close enough to the hand-authored seed that Button + DataTable render identically.

The two legs, mapped to the token tiers

From unified-framework.md §6 — three token tiers, and which the pipeline owns vs. the repo owns:

Token tier	Source of truth in Phase 3	Why
1 · Primitive (color.blue.600, space.4)	Figma Variables → DTCG → Style Dictionary	raw values are a design decision; designers own them in Figma
2 · Semantic (color.action.bg → {color.blue.600})	Figma Variables (modes = themes) → DTCG	the themeable layer; modes (light/dark/density) map to Figma variable modes
3 · Component (button.primary.bg → {color.action.bg})	in-repo .tokens.json, alias-only	component tokens are code-owned and resolve to semantic; they travel with the brick, not the design file

The property to preserve (the whole point of the tier model): re-theme/re-brand by swapping semantic values only; primitives, component tokens, and all component code stay untouched, and the swap is a CSS-variable change = zero React re-renders. Style Dictionary's outputReferences: true is what keeps the alias chain intact in the emitted CSS (so --button-primary-bg: var(--color-action-bg) rather than a flattened hex). If the build flattens the aliases, the theming lever is gone and the stage has failed its point.

Phase 3 definition of done

The pipeline is finished when all of these hold:

Seed replaced, output equivalent. The Phase 2 hand-authored token file is gone; @platform/tokens is now generated by Style Dictionary from DTCG sources. The emitted CSS vars + Tailwind theme are a drop-in replacement — Button + DataTable render byte-identically (an empty/explained visual diff; the generated token values resolve to the Phase 2 values).
Alias chain + zero-re-render theming survive. outputReferences keeps semantic aliases as CSS var() references; a one-line semantic-value change re-themes both reference components with zero component-code edits and zero React re-renders (CSS-var swap).
Figma is the upstream source of truth for primitive + semantic tiers. Tokens are extracted from Figma Variables via the Dev Mode MCP (get_variable_defs) and transformed to DTCG; a round-trip reproduces Stage 0's build. An offline fixture makes this reproducible without live Figma.
The pipeline runs in CI (Leg 1 sub-gate). A token-source change → CI rebuild → regenerated CSS/Tailwind, with validation (DTCG schema conformance, no unresolved aliases, no raw values leaked into @platform/ui). The drift guard bites: a hand-edited generated file (bypassing the pipeline) fails CI — demonstrated failing-then-green, exactly like the Phase 2 lint guard.
The AI flow produces a system-compliant component (the headline gate). One real Figma frame → a prototype from the spike's chosen tool → a component scaffolded in the IDE that is: the four-layer folder shape; reads our tokens (no raw values); uses our Base UI primitives (or reuses an existing brick where one fits); declares ports only if its tier warrants; and passes the Phase 2 tier/ports lint + mise run verify (lint + typecheck + test). Generic shadcn output that doesn't meet the contract is not a pass.
The flow is repeatable, not a one-off. A conformance harness does the work: a scaffold/codemod plus a "system rules" artifact (our PATTERNS.md + token names + primitive/brick inventory, in the shape the chosen tool consumes — cf. Stitch's DESIGN.md) fed to the AI tool so it generates toward the contract. The path is written up in PIPELINE.md so a second person can repeat it on a different frame.
Entitlement + offline honesty. The Figma Dev Mode MCP's paid-seat/open-beta constraint is recorded; every MCP-dependent step has an offline fixture so CI and a seat-less engineer can still run it. No fabricated MCP responses — fixtures are real captures, labeled.
mise run verify green across the repo; the token build is a mise task; nothing installed outside mise.
Register closed. On the gate, promote Token standard + pipeline to ☑ Locked (evidence: the CI pipeline + PIPELINE.md) and close AI prototyping tools in use with the actual tool the spike chose. (Offer the update; the human confirms — per the operating principles.)

Explicitly NOT in Phase 3 (scope fence): a shipped product feature end-to-end (Phase 4); migration/codemods/strangler porting (Phase 5); any change to the locked stack or component contract; native iOS/Android token targets (the pipeline can emit them later, but this phase targets CSS/Tailwind only — note the seam, don't build them); a full multi-brand rollout (prove the semantic-swap mechanism on one alternate theme, don't productize N brands).

Build order (four stages + one gating spike, stop for human review at each)

Mirrors the bake-off / spike staged loop (AGENTS.md §12 — no unattended run-through). Per-stage agent prompts are in the companion files (phase3-stageN-agent-command.md); the kickoff command (phase3-agent-command.md) sequences them. Evidence goes into docs/EVIDENCE.md as each stage runs.

Sequencing of the two legs: Stages 0–2 (the token pipeline) do not depend on the AI-tool choice. The AI-tool spike does not depend on the token pipeline beyond Stage 0. So the spike runs in parallel with Stages 1–2, off the critical path — and Stage 3 is gated on it (decided: build the conformance harness once, against the spike's winner, never twice).

Stage 0 — DTCG source + Style Dictionary build (replace the seed, local)

Author the 3-tier token set as DTCG 2025.10 .tokens.json (primitive → semantic → component). Stand up the Style Dictionary v5 build (outputReferences: true) emitting the same CSS custom properties (:root + dark/density modes) and Tailwind v4 @theme inline the Phase 2 seed produced. Not in CI, not from Figma yet. → STOP: present the DTCG sources, the SD config, the generated output diffed against the hand-authored seed (equivalent), and the re-theme demo (swap one semantic value → both reference components flip, zero component edits).

Stage 1 — Figma Variables as the source (extraction via Dev Mode MCP)

Make Figma the upstream for primitive + semantic tiers. Use the Figma Dev Mode MCP get_variable_defs to pull Figma Variables/collections/modes and transform them into the Stage 0 DTCG sources (Figma collections → tiers; Figma modes → themes light/dark/density). Component tier stays code-owned. Capture an offline fixture of the MCP response. → STOP: present the extraction + transform, the Figma→DTCG mapping table, and the round-trip equivalence to Stage 0's build.

Stage 2 — The pipeline in CI (Leg 1 sub-gate)

Put token build + validation in CI as a mise task: on a token-source change, rebuild via Style Dictionary, validate (DTCG schema conformance, no unresolved aliases, no raw values in @platform/ui), regenerate, and fail on drift. A token PR shows the regenerated CSS/Tailwind diff. (Optional: a manual "pull from Figma" job that opens a token-update PR.) → STOP: present the CI workflow, a passing token-change PR, and the drift guard biting (hand-edit a generated file → CI red → revert → green).

Gate — AI-tool spike (parallel with Stages 1–2; MUST close before Stage 3)

Decided (10 Nov 2026): Stage 3 is gated on this spike so the conformance harness is built once, against the chosen tool, not rebuilt per tool. Run the built comparison in claude/phase3-tool-eval-subframe-vs-pencil.md §7 — the same Tier-2 molecule (TextField/Combobox) built in each candidate (pen.dev vs. Subframe, with v0/Stitch as the baseline), scored on conformance effort (hand-shaping to pass the tier/ports lint + verify), non-designer usability, and VS Code/Cursor fit. Pick the tool that most cheaply feeds the conformance harness — not the prettiest canvas. Dependencies: the locked component contract (done) + Stage 0 tokens, so it can start as soon as Stage 0 lands and should run alongside Stages 1–2 (different people, ~1 day). → STOP / GATE: present the filled scorecard + chosen tool. Record the winner in locked-decisions.md under AI prototyping tools in use as the Stage-3 input (a Leg-2 tool choice, not a new locked contract or system owner). Do not start Stage 3 until this closes.

Stage 3 — Design frame → system-compliant component in the IDE (the headline gate)

The AI design-to-code flow, end to end, on one real frame, using the tool the spike chose. Build the conformance harness: the "system rules" artifact (PATTERNS.md + token names + primitive/brick inventory) fed to the chosen prototype tool, plus the scaffold/codemod that lands generic output into the four-layer folder reading our tokens. Pull design context via the Figma Dev Mode MCP (get_code + get_variable_defs). Pick a frame that maps to a NEW component the contract hasn't yet exercised — the Tier-2 molecule Phase 2 deferred (a TextField/Combobox) — so the flow proves itself on fresh ground, not a re-derivation of Button/DataTable. (This is the same molecule the spike built, which is deliberate: the spike produces a throwaway comparison, Stage 3 produces the productized, harness-driven version.) Verify the output passes the tier/ports lint + mise run verify. → STOP: present the end-to-end demo (frame → prototype → conformed component in the IDE), the conformance harness + rules file, PIPELINE.md, and verify green. This is the gate artifact.

Checkpoint protocol (per AGENTS.md §12)

Run each stage, then stop and present before the next — no unattended run-through. At the Stage 2 checkpoint, present the Leg 1 sub-gate (pipeline in CI + drift guard). Before Stage 3, the AI-tool spike must have closed (see Build order) and its winner recorded — the harness is built once, against that tool. At the Stage 3 checkpoint, present the full gate artifact: the demoable frame → component path + PIPELINE.md, on top of the CI token pipeline. I'll then offer to update locked-decisions.md — promote Token standard + pipeline to Locked and close AI prototyping tools in use (with the spike's winner) — and, since Phase 3's dependencies are closed, this is a real gate closure, not a contingent one. You confirm.

Risks / watch-items specific to Phase 3
The conformance gap is the whole game. The chosen prototype tool emits generic output (shadcn/Tailwind, or its own system), not our bricks/ports/tokens. shadcn-on-Base-UI narrows it (same primitive family), but the folder shape, token wiring, tier/ports discipline, and render-not-asChild rule all have to be imposed on the output. If the "demo" is generic output with our colors painted on, the gate has not been met — the lint + verify are the objective test, same role the Phase 2 bite-demo played.
Building the harness twice. Mitigated by the decision above: the AI-tool spike gates Stage 3, so the harness is built once against the winner. Don't start Stage 3 on a placeholder tool "to save time" — that is exactly the rework the gate exists to prevent.
Tool choice creeping into a system re-open. A code-native tool (e.g. Subframe) that wants to own the design system is a Concern 3 decision, which is locked. The spike chooses a tool for the prototype step only; if a candidate can only be adopted by replacing our contract, it's out of scope here — flag and defer.
Style Dictionary v5 feature-completeness. v5 adopts DTCG 2025.10 but some pieces (resolver module, object-value color spaces) are in progress. Stay on the stable features we need (outputReferences, css/variables, Tailwind). Verify at the installed patch; if a needed feature isn't ready, record it and use the supported path — don't assume from memory.
Alias-chain flattening. If outputReferences is off (or a transform flattens references to hex), the zero-re-render theming lever dies silently — the output still looks right but re-theming now needs a rebuild. Prove the lever with the semantic-swap demo every stage that touches the build.
Figma MCP entitlement + beta drift. Paid Dev/Full seat required; open beta means the tool surface can change. Confirm the seat; pin behavior to what the installed server returns (capture fixtures), not to memory; keep the offline path so CI and seat-less engineers aren't blocked.
Scope creep forward into Phase 4/5. "Make the generated component real" (wire it into a live feature) is Phase 4; "port a legacy screen" is Phase 5. Flag and defer — this is the same skipped-dependency discipline the mission asks for, pointed forward.
Raw-value leakage through generated code. AI tools love inline hex/px. The CI "no raw values in @platform/ui" check (Stage 2) must cover generated components too, or the pipeline becomes a backdoor around the token discipline.
Multi-brand over-reach. Proving the semantic-swap on one alternate theme is the deliverable; standing up a full N-brand system is not Phase 3 — note the seam.