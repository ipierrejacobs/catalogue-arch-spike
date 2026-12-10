/**
 * @tier 2
 * Labelled, filterable Combobox composition using Base UI.
 */

import { mergeProps } from "@base-ui/react/merge-props";
import type { useRender } from "@base-ui/react/use-render";
import * as React from "react";
import { BaseCombobox, BaseField } from "./combobox.behavior";
import {
	COMBOBOX_CLASSES,
	getComboboxInputClassName,
} from "./combobox.styles";
import type { TextFieldSize } from "../text-field/text-field.styles";

export interface ComboboxOption {
	readonly value: string;
	readonly label: string;
	readonly disabled?: boolean | undefined;
}

export type ComboboxInputRenderProp = useRender.RenderProp<
	BaseCombobox.Input.State
>;

export interface ComboboxProps
	extends Omit<
		React.ComponentPropsWithRef<"input">,
		| "className"
		| "defaultValue"
		| "ref"
		| "size"
		| "value"
		| "onValueChange"
		| "render"
		| "onChange"
	> {
	label: React.ReactNode;
	options: readonly ComboboxOption[];
	description?: React.ReactNode | undefined;
	error?: React.ReactNode | undefined;
	invalid?: boolean | undefined;
	size?: TextFieldSize | undefined;
	leadingAdornment?: React.ReactNode | undefined;
	trailingAdornment?: React.ReactNode | undefined;
	value?: string | null | undefined;
	defaultValue?: string | null | undefined;
	onValueChange?: ((value: string | null) => void) | undefined;
	inputValue?: string | undefined;
	defaultInputValue?: string | undefined;
	onInputValueChange?: ((value: string) => void) | undefined;
	filterOptions?: boolean | undefined;
	loading?: boolean | undefined;
	loadingText?: React.ReactNode | undefined;
	emptyText?: React.ReactNode | undefined;
	render?: ComboboxInputRenderProp | undefined;
	className?: string | undefined;
	inputClassName?: string | undefined;
	ref?: React.Ref<HTMLInputElement> | undefined;
}

function optionForValue(
	value: string | null | undefined,
	options: readonly ComboboxOption[],
): ComboboxOption | null {
	if (value == null) {
		return null;
	}
	return options.find((option) => option.value === value) ?? {
		value,
		label: value,
	};
}

export function Combobox({
	label,
	options,
	description,
	error,
	invalid,
	size = "md",
	leadingAdornment,
	trailingAdornment,
	value,
	defaultValue,
	onValueChange,
	inputValue,
	defaultInputValue,
	onInputValueChange,
	filterOptions = true,
	loading = false,
	loadingText = "Loading options…",
	emptyText = "No options found",
	render,
	className,
	inputClassName,
	ref,
	required = false,
	disabled = false,
	readOnly = false,
	name,
	placeholder,
	...inputProps
}: ComboboxProps): React.ReactElement {
	const filter = BaseCombobox.useFilter();
	const [uncontrolledInputValue, setUncontrolledInputValue] = React.useState(
		defaultInputValue ?? "",
	);
	const isInvalid = invalid ?? Boolean(error);
	const selectedValue = optionForValue(value, options);
	const initialValue = optionForValue(defaultValue, options);
	const resolvedInputValue =
		inputValue === undefined ? uncontrolledInputValue : inputValue;
	const filteredOptions = filterOptions
		? options.filter((option) =>
				filter.contains(option, resolvedInputValue, (item) => item.label),
			)
		: options;
	const mergedInputProps = mergeProps<"input">(inputProps, {
		className: getComboboxInputClassName(size, inputClassName),
	});

	return (
		<BaseField.Root
			className={className ?? "flex flex-col gap-1.5"}
			disabled={disabled}
			invalid={isInvalid}
			name={name}
		>
			<BaseCombobox.Root<ComboboxOption>
				items={options}
				value={value === undefined ? undefined : selectedValue}
				defaultValue={defaultValue === undefined ? undefined : initialValue}
				onValueChange={(nextValue) =>
					onValueChange?.(nextValue?.value ?? null)
				}
				onInputValueChange={(nextInputValue) => {
					if (inputValue === undefined) {
						setUncontrolledInputValue(nextInputValue);
					}
					onInputValueChange?.(nextInputValue);
				}}
				inputValue={inputValue}
				defaultInputValue={defaultInputValue}
				itemToStringLabel={(option) => option.label}
				itemToStringValue={(option) => option.value}
				isItemEqualToValue={(option, selected) =>
					option.value === selected.value
				}
				autoComplete="none"
				filteredItems={filteredOptions}
				disabled={disabled}
				readOnly={readOnly}
				required={required}
			>
				<BaseField.Label className={COMBOBOX_CLASSES.label}>
					{label}
					{required ? (
						<span aria-hidden="true" className="ml-1 text-destructive">
							*
						</span>
					) : null}
				</BaseField.Label>
				<BaseCombobox.InputGroup
					className={COMBOBOX_CLASSES.inputGroup}
					data-invalid={isInvalid || undefined}
					data-disabled={disabled || undefined}
				>
					{leadingAdornment ? (
						<span className={COMBOBOX_CLASSES.adornment}>
							{leadingAdornment}
						</span>
					) : null}
					<BaseCombobox.Input
						{...mergedInputProps}
						ref={ref}
						placeholder={placeholder}
						disabled={disabled}
						render={render}
					/>
					{trailingAdornment ? (
						<span className={COMBOBOX_CLASSES.adornment}>
							{trailingAdornment}
						</span>
					) : null}
					<BaseCombobox.Trigger
						type="button"
						aria-label="Show options"
						className={COMBOBOX_CLASSES.trigger}
						disabled={disabled}
					>
						<span aria-hidden="true">⌄</span>
					</BaseCombobox.Trigger>
				</BaseCombobox.InputGroup>
				{description ? (
					<BaseField.Description className={COMBOBOX_CLASSES.description}>
						{description}
					</BaseField.Description>
				) : null}
				{error ? (
					<BaseField.Error className={COMBOBOX_CLASSES.error} match={true}>
						{error}
					</BaseField.Error>
				) : null}
				<BaseCombobox.Portal>
					<BaseCombobox.Positioner>
						<BaseCombobox.Popup className={COMBOBOX_CLASSES.popup}>
							<BaseCombobox.List>
								{filteredOptions.map((option) => (
									<BaseCombobox.Item
										key={option.value}
										value={option}
										disabled={option.disabled}
										className={COMBOBOX_CLASSES.item}
									>
										{option.label}
									</BaseCombobox.Item>
								))}
								<BaseCombobox.Empty className={COMBOBOX_CLASSES.empty}>
									{loading ? loadingText : emptyText}
								</BaseCombobox.Empty>
							</BaseCombobox.List>
						</BaseCombobox.Popup>
					</BaseCombobox.Positioner>
				</BaseCombobox.Portal>
			</BaseCombobox.Root>
		</BaseField.Root>
	);
}
