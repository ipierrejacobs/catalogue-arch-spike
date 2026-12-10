/**
 * @tier 2
 * TextField Public API (`@platform/ui`)
 *
 * Four-layer folder template:
 * - L1: `./text-field.behavior.ts`
 * - L2: (intentionally ABSENT — Tier 2 component carries zero capability ports)
 * - L3: `./text-field.parts.tsx`
 * - L4: `./text-field.styles.ts`
 */

export {
	BaseField,
	BaseInput,
	resolveTextFieldBehaviorProps,
	type BaseInputProps,
	type BaseInputState,
	type TextFieldBehaviorOptions,
} from "./text-field.behavior";
export {
	TextField,
	type TextFieldProps,
} from "./text-field.parts";
export {
	TEXT_FIELD_ERROR_INPUT_CLASSES,
	TEXT_FIELD_INPUT_CLASSES,
	TEXT_FIELD_LABEL_CLASSES,
	TEXT_FIELD_WRAPPER_CLASSES,
	cx,
	getTextFieldClassName,
	type TextFieldStyleOptions,
} from "./text-field.styles";
