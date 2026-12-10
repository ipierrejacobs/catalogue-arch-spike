/**
 * @tier 2
 * Token-backed Tailwind recipes for Combobox.
 */

import {
	TEXT_FIELD_CLASSES,
	type TextFieldSize,
} from "../text-field/text-field.styles";

export const COMBOBOX_CLASSES = {
	inputGroup: [
		TEXT_FIELD_CLASSES.control,
		"data-[open]:border-ring data-[open]:ring-2 data-[open]:ring-ring/25",
	].join(" "),
	input: TEXT_FIELD_CLASSES.input,
	label: TEXT_FIELD_CLASSES.label,
	description: TEXT_FIELD_CLASSES.description,
	error: TEXT_FIELD_CLASSES.error,
	adornment: TEXT_FIELD_CLASSES.adornment,
	trigger:
		"shrink-0 rounded-sm bg-surface-transparent px-2 text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
	popup:
		"max-h-60 overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-floating",
	item:
		"flex cursor-default items-center rounded-sm px-2 py-1.5 text-sm text-popover-foreground outline-none data-[highlighted]:bg-surface-hover data-[selected]:bg-surface-selected data-[disabled]:opacity-50",
	empty: "px-2 py-1.5 text-sm text-muted-foreground",
} as const;

const SIZE_CLASSES: Record<TextFieldSize, string> = {
	sm: "h-7",
	md: "h-9",
	lg: "h-11",
};

export function getComboboxInputClassName(
	size: TextFieldSize = "md",
	className?: string,
): string {
	return [COMBOBOX_CLASSES.input, SIZE_CLASSES[size], className]
		.filter(Boolean)
		.join(" ");
}
