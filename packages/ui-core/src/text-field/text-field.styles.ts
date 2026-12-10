/**
 * @tier 2
 * Token-backed Tailwind recipes for TextField & Combobox.
 *
 * RULE: Zero raw hex, rgb, or pixel values. All dimensions, radii, colours,
 * and typography bind strictly to semantic CSS variables in `@platform/tokens/tokens.css`.
 */

export const TEXT_FIELD_SIZES = ["sm", "md", "lg"] as const;
export type TextFieldSize = (typeof TEXT_FIELD_SIZES)[number];

const CONTROL_HEIGHT_CLASSES: Record<TextFieldSize, string> = {
	sm: "h-[var(--control-height-sm)]",
	md: "h-[var(--control-height-md)]",
	lg: "h-[var(--control-height-lg)]",
};

const CONTROL_PADDING_CLASSES: Record<TextFieldSize, string> = {
	sm: "px-[var(--control-px-sm)]",
	md: "px-[var(--control-px-md)]",
	lg: "px-[var(--control-px-lg)]",
};

const CONTROL_TEXT_CLASSES: Record<TextFieldSize, string> = {
	sm: "text-[length:var(--text-size-sm)]",
	md: "text-[length:var(--text-size-md)]",
	lg: "text-[length:var(--text-size-lg)]",
};

export const TEXT_FIELD_CLASSES = {
	root: "flex flex-col gap-[var(--space-stack-sm)] font-sans",
	label:
		"inline-flex items-center gap-[var(--prim-space-1)] text-[length:var(--text-size-md)] font-[number:var(--font-weight-strong)] leading-[var(--text-leading-tight)] text-foreground data-[disabled]:opacity-50",
	requiredIndicator: "text-destructive",
	control: [
		"flex w-full items-center gap-[var(--space-inline-sm)] rounded-[var(--radius-control)] border border-input bg-card text-foreground transition-colors",
		"hover:border-border-strong",
		"focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
		"data-[open]:border-ring data-[open]:ring-2 data-[open]:ring-ring/25",
		"data-[invalid]:border-destructive data-[invalid]:bg-destructive-subtle data-[invalid]:hover:border-destructive data-[invalid]:focus-within:border-destructive data-[invalid]:focus-within:ring-destructive/25",
		"data-[disabled]:cursor-not-allowed data-[disabled]:border-border data-[disabled]:bg-muted data-[disabled]:opacity-60",
		"data-[readonly]:border-border data-[readonly]:bg-muted",
	].join(" "),
	input: [
		"min-w-0 flex-1 bg-surface-transparent font-sans text-foreground placeholder:text-muted-foreground",
		"outline-none focus-visible:outline-none disabled:cursor-not-allowed read-only:cursor-default",
	].join(" "),
	description:
		"text-[length:var(--text-size-sm)] leading-[var(--text-leading-normal)] text-muted-foreground",
	error:
		"inline-flex items-center gap-[var(--prim-space-1)] text-[length:var(--text-size-sm)] font-[number:var(--font-weight-strong)] leading-[var(--text-leading-normal)] text-destructive",
	adornment: "inline-flex shrink-0 items-center text-muted-foreground",
	actionButton: [
		"inline-flex shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-surface-transparent p-[var(--prim-space-1)] text-muted-foreground transition-colors",
		"hover:bg-surface-hover hover:text-foreground",
		"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
		"disabled:pointer-events-none disabled:opacity-50",
	].join(" "),
	popup: [
		"z-50 max-h-60 w-[var(--anchor-width)] overflow-y-auto rounded-[var(--radius-control)] border border-border bg-popover p-[var(--prim-space-1)] text-popover-foreground shadow-floating",
	].join(" "),
	list: "flex flex-col gap-[var(--prim-space-1)] outline-none",
	item: [
		"flex cursor-default select-none items-center justify-between gap-[var(--space-inline-sm)] rounded-[var(--radius-sm)] px-[var(--space-inset-sm)] py-[var(--prim-space-1)]",
		"text-[length:var(--text-size-md)] leading-[var(--text-leading-normal)] text-popover-foreground outline-none transition-colors",
		"data-[highlighted]:bg-surface-hover",
		"data-[selected]:bg-surface-selected data-[selected]:font-[number:var(--font-weight-strong)] data-[selected]:text-primary",
		"data-[disabled]:pointer-events-none data-[disabled]:text-muted-foreground data-[disabled]:opacity-60",
	].join(" "),
	itemIndicator: "inline-flex shrink-0 items-center text-primary",
	status:
		"flex items-center gap-[var(--space-inline-sm)] px-[var(--space-inset-sm)] py-[var(--space-inset-sm)] text-[length:var(--text-size-sm)] text-muted-foreground",
	empty:
		"flex flex-col items-center justify-center gap-[var(--prim-space-1)] px-[var(--space-inset-sm)] py-[var(--space-inset-md)] text-center text-[length:var(--text-size-sm)] text-muted-foreground",
	emptyTitle:
		"text-[length:var(--text-size-md)] font-[number:var(--font-weight-strong)] text-foreground",
	popupFooter:
		"mt-[var(--prim-space-1)] border-t border-border px-[var(--space-inset-sm)] pt-[var(--prim-space-1)] text-[length:var(--text-size-sm)] text-muted-foreground",
} as const;

export function getTextFieldControlClassName(
	size: TextFieldSize = "md",
	className?: string,
): string {
	return [
		TEXT_FIELD_CLASSES.control,
		CONTROL_HEIGHT_CLASSES[size],
		CONTROL_PADDING_CLASSES[size],
		CONTROL_TEXT_CLASSES[size],
		className,
	]
		.filter(Boolean)
		.join(" ");
}

export function getTextFieldInputClassName(
	size: TextFieldSize = "md",
	className?: string,
): string {
	return [
		TEXT_FIELD_CLASSES.input,
		CONTROL_HEIGHT_CLASSES[size],
		CONTROL_TEXT_CLASSES[size],
		className,
	]
		.filter(Boolean)
		.join(" ");
}
