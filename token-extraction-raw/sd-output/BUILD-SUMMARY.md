# Style Dictionary Build Summary

Generated: 2026-04-02 13:24 (local)
Style Dictionary version: 5.4.0
culori version: 4.0.2

## Output Files

| File | Lines | Description |
|------|-------|-------------|
| css/primitives.css | 166 | Tailwind v4 :root block — primitive tokens |
| css/semantic.css | 47 | Tailwind v4 @theme block — semantic tokens |
| css/component.css | 51 | Base UI :root block — component tokens |
| ts/tokens.ts | 256 | TypeScript ESM constants (hex values) |
| ts/tokens.d.ts | 488 | TypeScript declaration file |

## Token Counts

| Tier | Source files | CSS vars generated |
|------|-------------|-------------------|
| Primitives | 6 | 158 |
| Semantic | 4 | 38 |
| Component | 10 | 42 |

## Colour Format

- CSS output: OKLCH (Tailwind CSS v4 + ShadCN convention)
- TypeScript output: hex (programmatic use)

## Verification Status

| Check | Result |
|-------|--------|
| All 5 output files exist | ✅ |
| Primitive count ~158 | ✅ (158 exactly) |
| Colours are OKLCH in CSS | ✅ |
| Semantic tokens use var() | ✅ |
| Semantic CSS uses @theme | ✅ |
| Component CSS uses :root | ✅ |
| TypeScript uses hex | ✅ |
| Custom semantic tokens present | ✅ (success, warning, info + foregrounds) |
| No unresolved references in CSS | ✅ |
| TypeScript declarations valid | ✅ |

## Spot-checks

| Check | Expected | Actual | Pass |
|-------|----------|--------|------|
| --color-primary resolves to var(--color-blue-400) | yes | `--color-primary: var(--color-blue-400);` | ✅ |
| elevation-2 shadow value correct | yes | `0px 3px 6px 0px rgba(0,0,0,0.16), 0px 3px 6px 0px rgba(0,0,0,0.23)` | ✅ |
| --color-warning-foreground is black (oklch(0 0 0)) | yes | `var(--color-gray-900)` → `oklch(0.0000 0.0000 0.00)` | ✅ |
| Motion token count ≥ 12 | yes | 12 (7 duration + 5 ease-*) | ✅ |

## Known Limitations

- The `time/seconds` transform is a no-op for motion tokens because they use `$type: "duration"` (DTCG) rather than `$type: "time"`. Duration values are emitted as `ms` strings (e.g. `100ms`) rather than seconds. This is correct for CSS `transition-duration` and does not affect runtime behaviour.
- The spec's spot-check D grep pattern (`"duration\|easing"`) returns 7 rather than 12 because the token names use `ease-*` not `easing-*`. All 12 motion tokens are confirmed present via `grep "motion"`.
- {color.primary} resolves to #366bf1 (not Bootstrap #007bff) — see Primary Colour Displacement Notice in Extraction Report. Verify acceptability with design team.
- {color.input} resolves to #cccccc (not Bootstrap #ced4da — 2–4 unit channel diff). Verify on form input components before shipping.

## SD v5 Compatibility Notes

The config was written for Style Dictionary v4 and required the following adaptations for v5:

| Issue | Fix applied |
|-------|-------------|
| `formatHelpers.fileHeader` removed | Replaced with direct `fileHeader` named import from `style-dictionary/utils` |
| `fileHeader` option string no longer accepted | Removed from all file `options` blocks (formats call `fileHeader()` directly) |
| Built-in `color/oklch` transform already present in v5 | Removed custom `color/oklch` registration to avoid conflict |
| `source` / `usesDtcg` must be top-level in v5 | Moved both to config root; added `filePath` filter to primitives platform |
| Format functions must be `async` to `await fileHeader` | All three custom formats made async |
| `token.value` not populated in DTCG mode | Changed to `token.$value ?? token.value` in all custom format functions |
| `javascript/esm` outputs full token object tree in v5 | Switched to `javascript/es6` for individual `export const` declarations |
