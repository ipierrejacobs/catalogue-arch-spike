# `@platform/ui` System Rules — AI Component Generation Contract

> **Purpose:** Feed this file as system/design-system instructions to component-prototype tools (**v0**, **pen.dev**, **Subframe**, **Stage 3 IDE agents**) so generated components target **our locked Graduated-Capability Architecture and `@platform/tokens`**, never generic shadcn/Radix.
>
> **Authoritative sources:** `PATTERNS.md`, `packages/tokens/src/tokens.css`, `packages/ui-core/src/index.ts`, `packages/ui-core/eslint-graduated-guard.mjs`.

---

## 1. Non-Negotiable Contract Rules

1. **Four-layer folder template (`packages/ui-core/src/<kebab-name>/`).** Every component — regardless of size — uses the exact same four-layer structure:
   ```text
   <name>/
   ├── <name>.behavior.ts    # L1: Headless behavior, a11y, @base-ui/react wrapper, state machines
   ├── <name>.ports.ts       # L2: Capability ports (OMITTED/ABSENT for Tiers 0–2!)
   ├── <name>.parts.tsx      # L3: Compound/leaf React parts + Base UI render/useRender/mergeProps
   ├── <name>.styles.ts      # L4: Token-backed Tailwind v4 @theme inline class recipes (zero raw values)
   ├── <name>.stories.tsx    # Optional: GraduatedComponentMeta + isolated stories
   ├── <name>.test.tsx       # Optional: Unit & contract tests (zero-provider for Tiers 0–2)
   └── index.ts              # Public barrel exports
   ```
2. **Empty layers are allowed — and enforced.**
   - **Tiers 0–2 MUST OMIT `<name>.ports.ts`** and **MUST NOT import `@platform/ports`**.
   - Every `.ts`/`.tsx` file MUST carry a JSDoc tier header (`/** @tier 2 ... */`).
   - Enforced by ESLint rule `platform-arch/no-ports-in-leaf-tiers` (fails closed to Tier 1 if `@tier` is missing).
3. **Zero business logic in `@platform/ui`.** Never reference domain entities (`IntegrationFlow`, `Collaboration`), API paths (`/api/*`), permission role names (`CATALOGUE_EDITOR`), or app router paths inside component code.
4. **No `asChild` / no Radix.**
   - **NEVER** use `asChild`, `@radix-ui/react-slot` (`Slot`), or `@radix-ui/*`.
   - **NEVER** use deprecated `@mui/base` or `@base-ui-components/react`.
   - **NEVER** use `React.forwardRef` — React 19 passes `ref` as a regular prop.
   - Standardize on `@base-ui/react` (`1.9.0`) `render` prop + `useRender` + `mergeProps`.
5. **Zero raw values.**
   - **NEVER** write `#hex` literals, `rgb()`/`rgba()`/`hsl()`/`oklch()`, raw Tailwind palette classes (`bg-white`, `text-gray-500`, `border-red-500`), or arbitrary pixel/rem brackets (`h-[36px]`, `px-[12px]`, `rounded-[6px]`, `text-[#202020]`).
   - **NEVER** reference Tier-1 `--prim-*` variables or legacy `--sem-*` variables directly in components.
   - Consume **only** D1 shadcn semantic `@theme inline` utilities (`bg-*`, `text-*`, `border-*`, `ring-*`, `shadow-*`) or standard Tailwind scale utilities (`h-9`, `px-3`, `gap-2`, `rounded-md`, `text-sm`).
6. **TypeScript 7 & React Compiler discipline.**
   - `strict: true`, `verbatimModuleSyntax: true` (`import type` for all type-only imports), `noUnusedLocals: true`, `noUnusedParameters: true`.
   - Components must pass `eslint-plugin-react-compiler` (pure render, no ref reads/writes during render).

---

## 2. Graduated-Capability Tier Matrix

Classify every component by required capabilities (`●` required · `◐` optional · `—` forbidden):

| Capability | Tier 0: Token Utility | Tier 1: Interactive Leaf (`Button`) | Tier 2: Composite Control (`TextField` / `Combobox`) | Tier 3: Connected Widget | Tier 4: Macro Brick (`DataTable`) |
|---|:---:|:---:|:---:|:---:|:---:|
| **L4 Presentation + tokens** (`@platform/tokens`) | ● | ● | ● | ● | ● |
| **L1 A11y + behavior** (`@base-ui/react`) | — | ● | ● | ● | ● |
| **L1 Internal UI state** (focus, filter query, open/closed, draft) | — | ◐ | ● | ● | ● |
| **L2 Routing port** (`NavigationPort`) | — | — | — | ◐ | ● |
| **L2 Server data port** (`RowSourcePort` / `RowMutationPort`) | — | — | — | ● | ● |
| **L2 App-state port** (`ViewStatePort`) | — | — | — | — | ◐ |
| **L2 Session/permission port** (`PermissionPort`) | — | — | — | ◐ | ● |

> **Target for this spike (`TextField` / `Combobox`):** **Tier 2 Composite Control**.
> - Populated layers: **L1 (`behavior.ts`) + L3 (`parts.tsx`) + L4 (`styles.ts`) + `index.ts`**.
> - Forbidden layer: **L2 (`ports.ts`) MUST NOT EXIST**.
> - Authorization / disabled / validation errors arrive as plain props (`disabled`, `readOnly`, `invalid`, `error`, `onValueChange`), never via ports or contexts.

---

## 3. Composition Recipe: `render` / `useRender` / `mergeProps` (No `asChild`)

### Option A — Wrapping a Base UI primitive (`Input`, `Field`, `Combobox`, `Button`)
Forward `render` directly to the Base UI primitive, adapting `(htmlProps, state)` if extending render state:

```tsx
/**
 * @tier 2
 */
import { mergeProps } from "@base-ui/react/merge-props";
import type { useRender } from "@base-ui/react/use-render";
import type * as React from "react";
import { BaseField, BaseInput } from "./text-field.behavior";

export type TextFieldInputRenderProp = useRender.RenderProp<BaseInput.State>;

export function TextFieldControl({
	render,
	className,
	ref,
	...inputProps
}: {
	render?: TextFieldInputRenderProp | undefined;
	className?: string | undefined;
	ref?: React.Ref<HTMLInputElement> | undefined;
} & Omit<React.ComponentPropsWithRef<"input">, "className" | "ref">) {
	const merged = mergeProps<"input">(inputProps, { className });
	return <BaseInput {...merged} ref={ref} render={render} />;
}
```

### Option B — Custom root or sub-part wrapper with `useRender`
When rendering a wrapper element (e.g. a `div`, `label`, or `span`) that allows element substitution without a Base UI root:

```tsx
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";

export interface CustomPartState extends Record<string, unknown> {
	readonly invalid: boolean;
	readonly disabled: boolean;
}

export function CustomPart({
	invalid = false,
	disabled = false,
	render,
	className,
	ref,
	...elementProps
}: {
	invalid?: boolean | undefined;
	disabled?: boolean | undefined;
	render?: useRender.RenderProp<CustomPartState> | undefined;
	className?: string | undefined;
	ref?: React.Ref<HTMLDivElement> | undefined;
} & Omit<useRender.ComponentProps<"div", CustomPartState>, "className" | "render" | "ref">) {
	const state: CustomPartState = { invalid, disabled };
	const mergedProps = mergeProps<"div">(elementProps, { className });
	return useRender({
		defaultTagName: "div",
		render,
		ref,
		state,
		props: mergedProps,
	});
}
```

> **Handler order rule:** `@base-ui/react/merge-props` runs merged event handlers **right-to-left** (`b` before `a`). Place caller props (`elementProps`) left and internal behavior props right when internal guards must run first.

---

## 4. Available `@platform/tokens` Semantic Token Catalog (D1 shadcn Naming)

All semantic roles below are mapped in `packages/tokens/src/tokens.css` (`@theme inline`) and automatically switch across `[data-theme="light"]`, `[data-theme="dark"]`, `[data-density="compact"]`, and `[data-density="comfortable"]` via CSS custom properties (**zero React re-renders**).

### 4.1 Semantic Color Roles (`--color-*` -> `bg-*`, `text-*`, `border-*`, `ring-*`, `outline-*`, `placeholder:text-*`)

| Category | Tailwind v4 Token Name | Semantic Role / When to Use |
|---|---|---|
| **Canvas & Surface** | `background` | Page canvas background (`bg-background`) |
| | `foreground` | Primary body/input text (`text-foreground`) |
| | `card` / `card-foreground` | Card/control surface background & text (`bg-card text-card-foreground`) |
| | `popover` / `popover-foreground` | Floating dropdown/listbox popup surface & text (`bg-popover text-popover-foreground`) |
| | `muted` / `muted-foreground` | Subdued surface & secondary/helper/placeholder text (`bg-muted text-muted-foreground`) |
| | `surface-hover` | Interactive hover background on listbox items, triggers, rows (`hover:bg-surface-hover`) |
| | `surface-selected` | Highlighted/selected option background (`data-[selected]:bg-surface-selected`) |
| | `surface-transparent` | Transparent reset surface for ghost/clear triggers (`bg-surface-transparent`) |
| | `overlay` | Backdrop scrim base (pair with opacity, e.g. `bg-overlay/50`) |
| **Interactive** | `primary` / `primary-foreground` | Primary action fill & contrast text (`bg-primary text-primary-foreground`) |
| | `primary-hover` / `primary-active` | Primary hover & pressed fills |
| | `primary-subtle` | Subtle selected/active tint (`bg-primary-subtle`) |
| | `secondary` / `secondary-foreground` | Secondary control surface & text |
| | `accent` / `accent-foreground` | Highlight/accent badge or indicator |
| **Borders & Focus** | `border` | Default hairline container/divider border (`border-border`) |
| | `border-strong` | High-contrast interactive border (`border-border-strong`) |
| | `input` | Form input / combobox control border (`border-input`) |
| | `ring` | Focus ring color (`focus-visible:ring-2 focus-visible:ring-ring` or `outline-ring`) |
| **Status / Validation** | `destructive` / `destructive-foreground` | Invalid/error border, error text, destructive action (`border-destructive text-destructive`) |
| | `destructive-hover` | Destructive hover fill |
| | `destructive-subtle` | Subtle invalid/error surface fill (`bg-destructive-subtle`) |
| | `success` / `success-foreground` / `success-subtle` | Valid/success feedback |
| | `warning` / `warning-foreground` / `warning-subtle` | Warning feedback |
| | `info` / `info-foreground` / `info-subtle` | Informational feedback |

> **Convenience aliases also in `@theme inline`:** `canvas` (`background`), `surface` (`card`), `subtle` (`muted`), `fg-primary` (`foreground`), `fg-secondary` / `fg-muted` (`muted-foreground`), `border-default` (`border`), `border-focus` (`ring`), `danger` (`destructive`). Prefer the canonical shadcn names (`background`, `foreground`, `card`, `popover`, `muted`, `muted-foreground`, `input`, `border`, `ring`, `destructive`, `surface-hover`, `surface-selected`) in new Tier-2 components.

### 4.2 Tier-2 TextField / Combobox Token Cheat-Sheet

- **Field root stack:** `flex flex-col gap-1.5`
- **Label:** `text-sm font-medium text-foreground data-[disabled]:opacity-50`
- **Input / InputGroup box:** `flex w-full items-center rounded-md border border-input bg-card text-sm text-foreground placeholder:text-muted-foreground transition-colors`
- **Focus state:** `focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25 focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25`
- **Hover state:** `hover:border-border-strong`
- **Invalid / Error state:** `border-destructive bg-destructive-subtle/30 focus-within:border-destructive focus-within:ring-destructive/25` (or `data-[invalid]:border-destructive`)
- **Disabled / ReadOnly state:** `data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed disabled:opacity-50 disabled:cursor-not-allowed bg-muted/40`
- **Helper / Description text:** `text-xs text-muted-foreground`
- **Error message:** `text-xs text-destructive font-medium`
- **Combobox Popup / Listbox:** `rounded-md border border-border bg-popover text-popover-foreground shadow-floating p-1`
- **Combobox Option / Item:** `rounded-sm px-2 py-1.5 text-sm text-popover-foreground data-[highlighted]:bg-surface-hover data-[selected]:bg-surface-selected data-[disabled]:opacity-50`
- **Trigger / Clear icon button:** `text-muted-foreground hover:text-foreground hover:bg-surface-hover rounded-sm`

### 4.3 Non-Color Semantic Tokens

- **Elevation shadows (`@theme inline`):** `shadow-flat`, `shadow-subtle`, `shadow-raised`, `shadow-floating`, `shadow-overlay`
- **Spacing tokens (`@theme inline`):** `inset-sm`, `inset-md`, `inset-lg`, `stack-sm`, `stack-md`, `stack-lg`, `inline-sm`, `inline-md`, `inline-lg` (or standard Tailwind spacing scale `gap-1.5`, `px-3`, `py-2`, `h-9`, etc.)
- **Typography (`@theme inline`):** `font-sans`, `font-mono`
- **CSS Custom Properties (for `style` or arbitrary Tailwind var syntax if needed):**
  - Control heights: `var(--control-height-sm)` (1.75rem), `var(--control-height-md)` (2.25rem), `var(--control-height-lg)` (2.75rem)
  - Control horizontal padding: `var(--control-px-sm)`, `var(--control-px-md)`, `var(--control-px-lg)`
  - Radii: `var(--radius-sm)`, `var(--radius-control)`, `var(--radius-surface)`, `var(--radius-full)`
  - Text sizes: `var(--text-size-sm)`, `var(--text-size-md)`, `var(--text-size-lg)`
  - Motion: `var(--motion-duration-fast)`, `var(--motion-duration-normal)`, `var(--motion-duration-slow)`, `var(--motion-ease-standard)`, `var(--motion-ease-enter)`, `var(--motion-ease-exit)`

---

## 5. Base UI (`@base-ui/react@1.9.0`) Primitive Inventory & Existing Bricks

### 5.1 Primary Primitives for Tier-2 TextField / Combobox

| Need | Import Path | Exported Parts / APIs |
|---|---|---|
| **Field wrapper, label, helper, error** | `@base-ui/react/field` | `Field.Root`, `Field.Label`, `Field.Control`, `Field.Description`, `Field.Error`, `Field.Validity` |
| **Text input** | `@base-ui/react/input` | `Input` (native `<input>` integrated with `Field`, supports `onValueChange` and `render`) |
| **Combobox (filterable select / input + popup)** | `@base-ui/react/combobox` | `Combobox.Root`, `Combobox.Input`, `Combobox.InputGroup`, `Combobox.Trigger`, `Combobox.Clear`, `Combobox.Value`, `Combobox.Icon`, `Combobox.Portal`, `Combobox.Positioner`, `Combobox.Popup`, `Combobox.List`, `Combobox.Item`, `Combobox.ItemIndicator`, `Combobox.Empty`, `Combobox.Group`, `Combobox.GroupLabel`, `Combobox.Separator`, `Combobox.Chips`, `Combobox.Chip`, `Combobox.ChipRemove`, `Combobox.useFilter`, `Combobox.useFilteredItems` |
| **Autocomplete (freeform text + suggestions)** | `@base-ui/react/autocomplete` | `Autocomplete.Root`, `Input`, `Trigger`, `Clear`, `Portal`, `Positioner`, `Popup`, `List`, `Item`, `Empty`, `useFilter` |
| **Select (non-editable picker)** | `@base-ui/react/select` | `Select.Root`, `Trigger`, `Value`, `Icon`, `Portal`, `Positioner`, `Popup`, `List`, `Item`, `ItemText`, `ItemIndicator` |
| **Popover** | `@base-ui/react/popover` | `Popover.Root`, `Trigger`, `Portal`, `Positioner`, `Popup`, `Close`, `Title`, `Description` |
| **Polymorphism & Prop Merging** | `@base-ui/react/use-render`, `@base-ui/react/merge-props` | `useRender`, `useRender.RenderProp`, `useRender.ComponentProps`, `mergeProps` |

### 5.2 Other Installed `@base-ui/react@1.9.0` Subpaths

`accordion`, `alert-dialog`, `avatar`, `button`, `checkbox`, `checkbox-group`, `collapsible`, `context-menu`, `dialog`, `direction-provider`, `drawer`, `fieldset`, `form`, `menu`, `menubar`, `meter`, `navigation-menu`, `number-field`, `otp-field`, `preview-card`, `progress`, `radio`, `radio-group`, `scroll-area`, `separator`, `slider`, `switch`, `tabs`, `toast`, `toggle`, `toggle-group`, `toolbar`, `tooltip`.

### 5.3 Existing `@platform/ui` Bricks to Reuse

Import from `@platform/ui` (never rebuild what already exists):
- **`Button`** (Tier 1, `packages/ui-core/src/button/`): `variant="solid" | "soft" | "ghost" | "danger"`, `size="sm" | "md" | "lg"`, `disabled`, `focusableWhenDisabled`, `render` prop.
- **`DataTable`** (Tier 4, `packages/ui-core/src/datatable/`): compound table brick (ports-backed; do not import into Tier 0–2 components).

### 5.4 Forbidden Packages / APIs

- `@radix-ui/*` (including `@radix-ui/react-slot`, `@radix-ui/react-label`, `@radix-ui/react-popover`, `@radix-ui/react-select`)
- `cmdk` (use `@base-ui/react/combobox` or `@base-ui/react/autocomplete`)
- `@mui/base` and `@base-ui-components/react` (deprecated package names — use `@base-ui/react`)
- `@subframe/core` or proprietary UI runtime wrappers
- `@/components/ui/*` or `@/lib/utils` (`cn`) — define `cx` in `<name>.styles.ts`
- `asChild` prop anywhere in JSX or TypeScript props

---

## 6. Spike Reference Brief (Fixed Input for Tier-2 TextField / Combobox)

Use this exact brief across all evaluated prototype tools:

> Build a **Tier-2 `TextField` / `Combobox`** composite control for `@platform/ui` following the four-layer template (`behavior.ts`, `parts.tsx`, `styles.ts`, `index.ts` — NO `ports.ts`):
> 1. **Anatomy:** Label (with optional `required` indicator), text input (with optional leading/trailing adornments and clear/dropdown trigger), helper/description text, validation error message, and (for Combobox) a filterable popup listbox with empty state and keyboard navigation (`ArrowDown`/`ArrowUp`/`Enter`/`Escape`).
> 2. **Props & States:** Controlled (`value`, `onValueChange`) and uncontrolled (`defaultValue`), `size` (`sm` | `md` | `lg`), `disabled`, `readOnly`, `invalid`, `error` message, `description`, `placeholder`, and Base UI `render` polymorphism (NO `asChild`).
> 3. **Primitives & Tokens:** Compose `@base-ui/react/field` + `@base-ui/react/input` + `@base-ui/react/combobox` (plus `@platform/ui` `Button` if a trigger/clear button is used). Style strictly with semantic `@platform/tokens` Tailwind v4 classes (`bg-card`, `bg-popover`, `text-foreground`, `text-muted-foreground`, `border-input`, `ring-ring`, `border-destructive`, `text-destructive`, `bg-surface-hover`, `bg-surface-selected`, `shadow-floating`) so light, dark, and density modes work via CSS variables alone.
