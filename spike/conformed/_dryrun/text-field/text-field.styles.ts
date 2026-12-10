/**
 * @tier 2
 * L4 — TextField Presentation & Token Styles (`@platform/ui`)
 *
 * Strict D1 shadcn semantic `@theme inline` classes only — zero raw values.
 */

export function cx(...parts: Array<string | false | null | undefined>): string {
	return parts.filter(Boolean).join(" ");
}

export const TEXT_FIELD_WRAPPER_CLASSES = "flex flex-col gap-1.5 w-full";

export const TEXT_FIELD_LABEL_CLASSES = "text-sm font-medium text-foreground";

export const TEXT_FIELD_INPUT_CLASSES =
	"flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export const TEXT_FIELD_ERROR_INPUT_CLASSES =
	"border-destructive bg-destructive-subtle focus-visible:ring-destructive";

export interface TextFieldStyleOptions {
	readonly className?: string | undefined;
}

export function getTextFieldClassName(options: TextFieldStyleOptions = {}): string {
	return cx("flex flex-col gap-1.5 font-sans text-foreground", options.className);
}
