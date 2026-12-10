/**
 * @tier 2
 * L1 — TextField Behavior (`@platform/ui`)
 *
 * Conformed headless behavior layer wrapping `@base-ui/react` primitives.
 * Tier 2 composite control: L2 (`text-field.ports.ts`) is intentionally ABSENT.
 */

import { Field as BaseField } from "@base-ui/react/field";
import { Input as BaseInput } from "@base-ui/react/input";
import type { InputProps as BaseInputProps, InputState as BaseInputState } from "@base-ui/react/input";

export { BaseField, BaseInput };
export type { BaseInputProps, BaseInputState };

export interface TextFieldBehaviorOptions {
	readonly disabled?: boolean | undefined;
	readonly readOnly?: boolean | undefined;
	readonly required?: boolean | undefined;
	readonly invalid?: boolean | undefined;
}

export function resolveTextFieldBehaviorProps(
	options: TextFieldBehaviorOptions = {},
) {
	return {
		disabled: Boolean(options.disabled),
		readOnly: Boolean(options.readOnly),
		required: Boolean(options.required),
		invalid: Boolean(options.invalid),
	};
}
