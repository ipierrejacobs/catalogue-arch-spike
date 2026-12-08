# Conformance Report — `_dryrun` (`text-field`, Tier 2)

**Overall Result:** PASS · **Conformance Effort:** Zero-touch (0 items) (0 hand-shaping item(s))
**Conformed Dir:** `spike/conformed/_dryrun/text-field`

## Summary Scorecard

| Gate / Criterion | Status | Detail |
|---|---|---|
| **Four-layer + tier structure** | PASS | L1/L3/L4 + barrel present; L2 ports absent (Tier 2) |
| **Phase 2 tier/ports + React Compiler ESLint** | PASS | 0 error(s), 0 warning(s) |
| **Token fidelity** | PASS | 0 raw violation(s); 9 semantic token utility/ies used |
| **Primitive match** | MATCH (Base UI) | Base UI: @base-ui/react/field, @base-ui/react/input |
| **Biome lint (candidate)** | PASS | 0 errors |
| **Repo `mise run verify`** | PASS | 4.93s (lint + typecheck + vitest) |

## Raw Baseline vs. Codemod Auto-Fixes

- **Raw input (1 file(s)):** 11 raw hex(es), 9 raw dimension(s), 0 raw Tailwind palette class(es), 3 `asChild`, 1 raw HTML form tag(s), 2 forbidden import(s)
- **Codemod auto-fixed (34 action(s)):**
  - `[empty-layer-enforced]` Enforced Tier 2 four-layer layout with text-field.ports.ts ABSENT
  - `[token-hex-to-semantic]` text-[#202020] -> text-foreground
  - `[token-hex-to-semantic]` border-[#cccccc] -> border-input
  - `[token-hex-to-semantic]` bg-[#ffffff] -> bg-background
  - `[token-hex-to-semantic]` text-[#202020] -> text-foreground
  - `[token-hex-to-semantic]` placeholder:text-[#6c757d] -> placeholder:text-muted-foreground
  - `[token-hex-to-semantic]` focus-visible:ring-[#366bf1] -> focus-visible:ring-ring
  - `[token-hex-to-semantic]` border-[#dc3545] -> border-destructive
  - `[token-hex-to-semantic]` bg-[#fae6e9] -> bg-destructive-subtle
  - `[token-hex-to-semantic]` focus-visible:ring-[#dc3545] -> focus-visible:ring-destructive
  - `[token-hex-to-semantic]` text-[#6c757d] -> text-muted-foreground
  - `[token-hex-to-semantic]` text-[#dc3545] -> text-destructive
  - `[token-dimension-to-scale]` gap-[6px] -> gap-1.5
  - `[token-dimension-to-scale]` h-[36px] -> h-9
  - `[token-dimension-to-scale]` px-[12px] -> px-3
  - `[token-dimension-to-scale]` py-[8px] -> py-2
  - `[token-dimension-to-scale]` rounded-[6px] -> rounded-md
  - `[token-dimension-to-scale]` text-[14px] -> text-sm
  - `[token-dimension-to-scale]` text-[14px] -> text-sm
  - `[token-dimension-to-scale]` text-[12px] -> text-xs
  - `[token-dimension-to-scale]` text-[12px] -> text-xs
  - `[primitive-import-swap]` Replaced @/lib/utils (cn) -> local cx helper in ./text-field.styles
  - `[primitive-import-swap]` Removed @radix-ui/react-slot (Slot replaced by Base UI render/useRender)
  - `[utility-cn-to-cx]` Rewrote cn(...) calls to cx(...)
  - `[strip-as-child]` Replaced "asChild?: boolean" prop with Base UI "render" prop
  - `[strip-as-child]` Replaced "asChild = false" destructuring with "render"
  - `[strip-as-child]` Replaced "<Comp>" Slot polymorphism with "<BaseInput render={render}>"
  - `[primitive-swap-label]` Swapped native <label> -> <BaseField.Label> (@base-ui/react/field)
  - `[primitive-wrap-field-root]` Promoted outer field wrapper <div> -> <BaseField.Root> (@base-ui/react/field)
  - `[layer-split-styles]` Moved TEXT_FIELD_WRAPPER_CLASSES to L4 (TextField styles)
  - `[layer-split-styles]` Moved TEXT_FIELD_LABEL_CLASSES to L4 (TextField styles)
  - `[layer-split-styles]` Moved TEXT_FIELD_INPUT_CLASSES to L4 (TextField styles)
  - `[layer-split-styles]` Moved TEXT_FIELD_ERROR_INPUT_CLASSES to L4 (TextField styles)
  - `[four-layer-scaffold]` Split flat TextField.tsx -> text-field.{behavior.ts,parts.tsx,styles.ts} + index.ts (@tier 2)

## Remaining Hand-Shaping Required (Conformance Effort)

- None — 0 hand-shaping items remain.

## Token & Primitive Details

- **Semantic `@platform/tokens` used:** `bg-background`, `bg-destructive-subtle`, `border-destructive`, `border-input`, `ring-destructive`, `ring-ring`, `text-destructive`, `text-foreground`, `text-muted-foreground`
- **`@base-ui/react` subpaths:** `@base-ui/react/field`, `@base-ui/react/input`

## Notes

- All automated conformance gates passed for text-field (Tier 2) with zero remaining hand-shaping.
