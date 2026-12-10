/**
 * @tier 2
 * Labelled TextField and generic async-capable Combobox compound compositions
 * built on Base UI `Field`, `Input`, and `Combobox` primitives.
 */

import { mergeProps } from "@base-ui/react/merge-props";
import type { useRender } from "@base-ui/react/use-render";
import * as React from "react";
import { Button } from "../button";
import { BaseCombobox, BaseField, BaseInput } from "./text-field.behavior";
import {
	getTextFieldControlClassName,
	getTextFieldInputClassName,
	TEXT_FIELD_CLASSES,
	type TextFieldSize,
} from "./text-field.styles";

export type TextFieldInputRenderProp = useRender.RenderProp<BaseInput.State>;

export type TextFieldComboboxInputRenderProp = useRender.RenderProp<
	BaseCombobox.Input.State
>;

export type TextFieldValidator<TValue = string> = (
	value: TValue,
) => React.ReactNode | null | undefined;

export interface TextFieldComboboxOption<TValue = string> {
	readonly value: TValue;
	readonly label: string;
	readonly disabled?: boolean | undefined;
}

interface TextFieldContextValue {
	readonly size: TextFieldSize;
	readonly invalid: boolean;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly required: boolean;
}

const TextFieldContext = React.createContext<TextFieldContextValue>({
	size: "md",
	invalid: false,
	disabled: false,
	readOnly: false,
	required: false,
});

function useTextFieldContext(): TextFieldContextValue {
	return React.useContext(TextFieldContext);
}

function joinClasses(...values: Array<string | undefined | false>): string {
	return values.filter(Boolean).join(" ");
}

/* -------------------------------------------------------------------------- */
/* Compound sub-parts (Field + Input + Combobox primitives)                   */
/* -------------------------------------------------------------------------- */

export interface TextFieldRootProps
	extends Omit<React.ComponentPropsWithRef<typeof BaseField.Root>, "className"> {
	size?: TextFieldSize | undefined;
	readOnly?: boolean | undefined;
	required?: boolean | undefined;
	className?: string | undefined;
}

export function TextFieldRoot({
	size = "md",
	invalid = false,
	disabled = false,
	readOnly = false,
	required = false,
	className,
	children,
	...rootProps
}: TextFieldRootProps): React.ReactElement {
	const contextValue = React.useMemo<TextFieldContextValue>(
		() => ({ size, invalid, disabled, readOnly, required }),
		[size, invalid, disabled, readOnly, required],
	);

	return (
		<TextFieldContext.Provider value={contextValue}>
			<BaseField.Root
				{...rootProps}
				className={joinClasses(TEXT_FIELD_CLASSES.root, className)}
				disabled={disabled}
				invalid={invalid}
			>
				{children}
			</BaseField.Root>
		</TextFieldContext.Provider>
	);
}

export interface TextFieldLabelProps
	extends Omit<React.ComponentPropsWithRef<typeof BaseField.Label>, "className"> {
	required?: boolean | undefined;
	className?: string | undefined;
}

export function TextFieldLabel({
	required,
	className,
	children,
	...labelProps
}: TextFieldLabelProps): React.ReactElement {
	const ctx = useTextFieldContext();
	const isRequired = required ?? ctx.required;

	return (
		<BaseField.Label
			{...labelProps}
			className={joinClasses(TEXT_FIELD_CLASSES.label, className)}
		>
			{children}
			{isRequired ? (
				<span
					aria-hidden="true"
					className={TEXT_FIELD_CLASSES.requiredIndicator}
				>
					*
				</span>
			) : null}
		</BaseField.Label>
	);
}

export interface TextFieldControlProps
	extends Omit<React.ComponentPropsWithRef<"div">, "className"> {
	size?: TextFieldSize | undefined;
	invalid?: boolean | undefined;
	disabled?: boolean | undefined;
	readOnly?: boolean | undefined;
	className?: string | undefined;
}

export function TextFieldControl({
	size,
	invalid,
	disabled,
	readOnly,
	className,
	children,
	...divProps
}: TextFieldControlProps): React.ReactElement {
	const ctx = useTextFieldContext();
	const resolvedSize = size ?? ctx.size;
	const isInvalid = invalid ?? ctx.invalid;
	const isDisabled = disabled ?? ctx.disabled;
	const isReadOnly = readOnly ?? ctx.readOnly;

	return (
		<div
			{...divProps}
			className={getTextFieldControlClassName(resolvedSize, className)}
			data-invalid={isInvalid || undefined}
			data-disabled={isDisabled || undefined}
			data-readonly={isReadOnly || undefined}
		>
			{children}
		</div>
	);
}

export interface TextFieldInputProps
	extends Omit<React.ComponentPropsWithRef<typeof BaseInput>, "className" | "size"> {
	size?: TextFieldSize | undefined;
	className?: string | undefined;
}

export function TextFieldInput({
	size,
	className,
	...inputProps
}: TextFieldInputProps): React.ReactElement {
	const ctx = useTextFieldContext();
	const resolvedSize = size ?? ctx.size;

	return (
		<BaseInput
			{...inputProps}
			className={getTextFieldInputClassName(resolvedSize, className)}
		/>
	);
}

export interface TextFieldDescriptionProps
	extends Omit<
		React.ComponentPropsWithRef<typeof BaseField.Description>,
		"className"
	> {
	className?: string | undefined;
}

export function TextFieldDescription({
	className,
	...props
}: TextFieldDescriptionProps): React.ReactElement {
	return (
		<BaseField.Description
			{...props}
			className={joinClasses(TEXT_FIELD_CLASSES.description, className)}
		/>
	);
}

export interface TextFieldErrorProps
	extends Omit<React.ComponentPropsWithRef<typeof BaseField.Error>, "className"> {
	className?: string | undefined;
}

export function TextFieldError({
	className,
	match = true,
	...props
}: TextFieldErrorProps): React.ReactElement {
	return (
		<BaseField.Error
			{...props}
			match={match}
			role="alert"
			className={joinClasses(TEXT_FIELD_CLASSES.error, className)}
		/>
	);
}

export interface TextFieldAdornmentProps
	extends Omit<React.ComponentPropsWithRef<"span">, "className"> {
	className?: string | undefined;
}

export function TextFieldAdornment({
	className,
	...props
}: TextFieldAdornmentProps): React.ReactElement {
	return (
		<span
			{...props}
			className={joinClasses(TEXT_FIELD_CLASSES.adornment, className)}
		/>
	);
}

/* -------------------------------------------------------------------------- */
/* TextField (high-level convenience component + compound parts)              */
/* -------------------------------------------------------------------------- */

export interface TextFieldProps
	extends Omit<
		React.ComponentPropsWithRef<"input">,
		| "className"
		| "defaultValue"
		| "ref"
		| "size"
		| "value"
		| "onValueChange"
		| "render"
	> {
	label: React.ReactNode;
	description?: React.ReactNode | undefined;
	error?: React.ReactNode | undefined;
	invalid?: boolean | undefined;
	validate?: TextFieldValidator<string> | undefined;
	validateOn?: "change" | "blur" | undefined;
	size?: TextFieldSize | undefined;
	leadingAdornment?: React.ReactNode | undefined;
	trailingAdornment?: React.ReactNode | undefined;
	clearable?: boolean | undefined;
	clearLabel?: string | undefined;
	value?: string | undefined;
	defaultValue?: string | undefined;
	onValueChange?: ((value: string) => void) | undefined;
	render?: TextFieldInputRenderProp | undefined;
	className?: string | undefined;
	ref?: React.Ref<HTMLInputElement> | undefined;
}

function TextFieldComponent({
	label,
	description,
	error,
	invalid,
	validate,
	validateOn = "blur",
	size = "md",
	leadingAdornment,
	trailingAdornment,
	clearable = false,
	clearLabel = "Clear",
	value,
	defaultValue = "",
	onValueChange,
	onBlur,
	render,
	className,
	ref,
	name,
	required = false,
	disabled = false,
	readOnly = false,
	...inputProps
}: TextFieldProps): React.ReactElement {
	const [uncontrolledValue, setUncontrolledValue] =
		React.useState(defaultValue);
	const [validationError, setValidationError] =
		React.useState<React.ReactNode>(null);
	const [touched, setTouched] = React.useState(false);

	const resolvedValue = value === undefined ? uncontrolledValue : value;
	const resolvedError = error ?? validationError;
	const isInvalid = invalid ?? Boolean(resolvedError);

	const runValidation = React.useCallback(
		(nextValue: string) => {
			if (!validate) {
				setValidationError(null);
				return;
			}
			setValidationError(validate(nextValue) ?? null);
		},
		[validate],
	);

	const handleValueChange = (nextValue: string) => {
		if (value === undefined) {
			setUncontrolledValue(nextValue);
		}
		if (validateOn === "change" || touched) {
			runValidation(nextValue);
		}
		onValueChange?.(nextValue);
	};

	const handleBlur: React.FocusEventHandler<HTMLInputElement> = (event) => {
		setTouched(true);
		runValidation(event.currentTarget.value);
		onBlur?.(event);
	};

	const mergedInputProps = mergeProps<"input">(inputProps, {
		className: getTextFieldInputClassName(size),
		onBlur: handleBlur,
	});

	return (
		<TextFieldRoot
			className={className}
			size={size}
			disabled={disabled}
			invalid={isInvalid}
			readOnly={readOnly}
			required={required}
			name={name}
		>
			<TextFieldLabel required={required}>{label}</TextFieldLabel>
			<TextFieldControl
				size={size}
				invalid={isInvalid}
				disabled={disabled}
				readOnly={readOnly}
			>
				{leadingAdornment ? (
					<TextFieldAdornment>{leadingAdornment}</TextFieldAdornment>
				) : null}
				<BaseInput
					{...mergedInputProps}
					ref={ref}
					value={resolvedValue}
					onValueChange={handleValueChange}
					render={render}
					required={required}
					disabled={disabled}
					readOnly={readOnly}
					aria-invalid={isInvalid || undefined}
				/>
				{clearable && resolvedValue.length > 0 && !disabled && !readOnly ? (
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className={TEXT_FIELD_CLASSES.actionButton}
						aria-label={clearLabel}
						onClick={() => handleValueChange("")}
					>
						×
					</Button>
				) : null}
				{trailingAdornment ? (
					<TextFieldAdornment>{trailingAdornment}</TextFieldAdornment>
				) : null}
			</TextFieldControl>
			{description ? (
				<TextFieldDescription>{description}</TextFieldDescription>
			) : null}
			{resolvedError ? (
				<TextFieldError>{resolvedError}</TextFieldError>
			) : null}
		</TextFieldRoot>
	);
}

/* -------------------------------------------------------------------------- */
/* TextFieldCombobox (generic, async-filterable Base UI Combobox + Field)     */
/* -------------------------------------------------------------------------- */

export interface TextFieldComboboxProps<TValue = string>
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
	options?: readonly TextFieldComboboxOption<TValue>[] | undefined;
	loadOptions?:
		| ((
				query: string,
				signal: AbortSignal,
		  ) => Promise<readonly TextFieldComboboxOption<TValue>[]>)
		| undefined;
	debounceMs?: number | undefined;
	description?: React.ReactNode | undefined;
	error?: React.ReactNode | undefined;
	invalid?: boolean | undefined;
	validate?: TextFieldValidator<TValue | null> | undefined;
	size?: TextFieldSize | undefined;
	leadingAdornment?: React.ReactNode | undefined;
	trailingAdornment?: React.ReactNode | undefined;
	clearable?: boolean | undefined;
	clearLabel?: string | undefined;
	triggerLabel?: string | undefined;
	value?: TValue | null | undefined;
	defaultValue?: TValue | null | undefined;
	onValueChange?: ((value: TValue | null) => void) | undefined;
	inputValue?: string | undefined;
	defaultInputValue?: string | undefined;
	onInputValueChange?: ((value: string) => void) | undefined;
	filterOptions?: boolean | undefined;
	loading?: boolean | undefined;
	loadingText?: React.ReactNode | undefined;
	emptyText?: React.ReactNode | undefined;
	emptyDescription?: React.ReactNode | undefined;
	asyncErrorMessage?: ((error: unknown) => React.ReactNode) | undefined;
	footerHint?: React.ReactNode | undefined;
	isOptionEqual?: ((a: TValue, b: TValue) => boolean) | undefined;
	renderOption?:
		| ((
				option: TextFieldComboboxOption<TValue>,
				state: { selected: boolean },
		  ) => React.ReactNode)
		| undefined;
	render?: TextFieldComboboxInputRenderProp | undefined;
	className?: string | undefined;
	inputClassName?: string | undefined;
	ref?: React.Ref<HTMLInputElement> | undefined;
}

function defaultIsOptionEqual<TValue>(a: TValue, b: TValue): boolean {
	return Object.is(a, b);
}

function resolveOptionForValue<TValue>(
	value: TValue | null | undefined,
	options: readonly TextFieldComboboxOption<TValue>[],
	isEqual: (a: TValue, b: TValue) => boolean,
): TextFieldComboboxOption<TValue> | null {
	if (value == null) {
		return null;
	}
	return (
		options.find((option) => isEqual(option.value, value)) ?? {
			value,
			label: String(value),
		}
	);
}

export function TextFieldCombobox<TValue = string>({
	label,
	options = [],
	loadOptions,
	debounceMs = 150,
	description,
	error,
	invalid,
	validate,
	size = "md",
	leadingAdornment,
	trailingAdornment,
	clearable = false,
	clearLabel = "Clear selection",
	triggerLabel = "Show options",
	value,
	defaultValue,
	onValueChange,
	inputValue,
	defaultInputValue,
	onInputValueChange,
	filterOptions,
	loading = false,
	loadingText = "Filtering options…",
	emptyText = "No matching options",
	emptyDescription,
	asyncErrorMessage,
	footerHint,
	isOptionEqual = defaultIsOptionEqual,
	renderOption,
	render,
	className,
	inputClassName,
	ref,
	required = false,
	disabled = false,
	readOnly = false,
	name,
	placeholder,
	onBlur,
	...inputProps
}: TextFieldComboboxProps<TValue>): React.ReactElement {
	const filter = BaseCombobox.useFilter();
	const [uncontrolledValue, setUncontrolledValue] =
		React.useState<TValue | null>(defaultValue ?? null);
	const [uncontrolledInputValue, setUncontrolledInputValue] = React.useState(
		defaultInputValue ?? "",
	);
	const [asyncOptions, setAsyncOptions] = React.useState<
		readonly TextFieldComboboxOption<TValue>[]
	>(options);
	const [asyncLoading, setAsyncLoading] = React.useState(false);
	const [asyncError, setAsyncError] = React.useState<React.ReactNode>(null);
	const [validationError, setValidationError] =
		React.useState<React.ReactNode>(null);

	const resolvedInputValue =
		inputValue === undefined ? uncontrolledInputValue : inputValue;
	const currentValue = value === undefined ? uncontrolledValue : value;
	const isAsync = typeof loadOptions === "function";
	const shouldFilterClientSide = filterOptions ?? !isAsync;

	React.useEffect(() => {
		if (!loadOptions || disabled || readOnly) {
			return;
		}
		const controller = new AbortController();
		let active = true;

		const run = async () => {
			setAsyncLoading(true);
			setAsyncError(null);
			try {
				const next = await loadOptions(resolvedInputValue, controller.signal);
				if (!active || controller.signal.aborted) {
					return;
				}
				setAsyncOptions(next);
			} catch (err) {
				if (!active || controller.signal.aborted) {
					return;
				}
				const message = asyncErrorMessage
					? asyncErrorMessage(err)
					: err instanceof Error
						? err.message
						: "Failed to load options";
				setAsyncError(message);
				setAsyncOptions([]);
			} finally {
				if (active && !controller.signal.aborted) {
					setAsyncLoading(false);
				}
			}
		};

		if (debounceMs <= 0) {
			void run();
			return () => {
				active = false;
				controller.abort();
			};
		}

		const timer = setTimeout(() => {
			void run();
		}, debounceMs);

		return () => {
			active = false;
			clearTimeout(timer);
			controller.abort();
		};
	}, [
		loadOptions,
		resolvedInputValue,
		debounceMs,
		disabled,
		readOnly,
		asyncErrorMessage,
	]);

	const activeOptions = isAsync ? asyncOptions : options;
	const isLoading = loading || asyncLoading;
	const resolvedError = error ?? asyncError ?? validationError;
	const isInvalid = invalid ?? Boolean(resolvedError);

	const selectedOption = resolveOptionForValue(
		value,
		activeOptions,
		isOptionEqual,
	);
	const initialOption = resolveOptionForValue(
		defaultValue,
		activeOptions,
		isOptionEqual,
	);

	const filteredOptions = shouldFilterClientSide
		? activeOptions.filter((option) =>
				filter.contains(option, resolvedInputValue, (item) => item.label),
			)
		: activeOptions;

	const runValidation = React.useCallback(
		(nextValue: TValue | null) => {
			if (!validate) {
				setValidationError(null);
				return;
			}
			setValidationError(validate(nextValue) ?? null);
		},
		[validate],
	);

	const handleBlur: React.FocusEventHandler<HTMLInputElement> = (event) => {
		runValidation(currentValue);
		onBlur?.(event);
	};

	const mergedInputProps = mergeProps<"input">(inputProps, {
		className: getTextFieldInputClassName(size, inputClassName),
		onBlur: handleBlur,
	});

	const showClear =
		clearable &&
		!disabled &&
		!readOnly &&
		(resolvedInputValue.length > 0 || currentValue != null);

	return (
		<TextFieldRoot
			className={className}
			size={size}
			disabled={disabled}
			invalid={isInvalid}
			readOnly={readOnly}
			required={required}
			name={name}
		>
			<BaseCombobox.Root<TextFieldComboboxOption<TValue>>
				items={activeOptions}
				value={value === undefined ? undefined : selectedOption}
				defaultValue={defaultValue === undefined ? undefined : initialOption}
				onValueChange={(nextOption) => {
					const nextValue = nextOption ? nextOption.value : null;
					if (value === undefined) {
						setUncontrolledValue(nextValue);
					}
					runValidation(nextValue);
					onValueChange?.(nextValue);
				}}
				onInputValueChange={(nextInputValue) => {
					if (inputValue === undefined) {
						setUncontrolledInputValue(nextInputValue);
					}
					onInputValueChange?.(nextInputValue);
				}}
				inputValue={inputValue}
				defaultInputValue={defaultInputValue}
				itemToStringLabel={(option) => option.label}
				itemToStringValue={(option) => String(option.value)}
				isItemEqualToValue={(option, selected) =>
					isOptionEqual(option.value, selected.value)
				}
				autoComplete="none"
				filteredItems={isLoading ? [] : filteredOptions}
				disabled={disabled}
				readOnly={readOnly}
				required={required}
			>
				<TextFieldLabel required={required}>{label}</TextFieldLabel>
				<BaseCombobox.InputGroup
					className={getTextFieldControlClassName(size)}
					data-invalid={isInvalid || undefined}
					data-disabled={disabled || undefined}
					data-readonly={readOnly || undefined}
				>
					{leadingAdornment ? (
						<TextFieldAdornment>{leadingAdornment}</TextFieldAdornment>
					) : null}
					<BaseCombobox.Input
						{...mergedInputProps}
						ref={ref}
						placeholder={placeholder}
						disabled={disabled}
						readOnly={readOnly}
						aria-invalid={isInvalid || undefined}
						aria-busy={isLoading || undefined}
						render={render}
					/>
					{showClear ? (
						<BaseCombobox.Clear
							type="button"
							aria-label={clearLabel}
							className={TEXT_FIELD_CLASSES.actionButton}
						>
							<span aria-hidden="true">×</span>
						</BaseCombobox.Clear>
					) : null}
					{trailingAdornment ? (
						<TextFieldAdornment>{trailingAdornment}</TextFieldAdornment>
					) : null}
					<BaseCombobox.Trigger
						type="button"
						aria-label={triggerLabel}
						className={TEXT_FIELD_CLASSES.actionButton}
						disabled={disabled}
					>
						<span aria-hidden="true">⌄</span>
					</BaseCombobox.Trigger>
				</BaseCombobox.InputGroup>
				{description ? (
					<TextFieldDescription>{description}</TextFieldDescription>
				) : null}
				{resolvedError ? (
					<TextFieldError>{resolvedError}</TextFieldError>
				) : null}
				<BaseCombobox.Portal>
					<BaseCombobox.Positioner sideOffset={4}>
						<BaseCombobox.Popup
							className={TEXT_FIELD_CLASSES.popup}
							aria-busy={isLoading || undefined}
						>
							{isLoading ? (
								<BaseCombobox.Status className={TEXT_FIELD_CLASSES.status}>
									{loadingText}
								</BaseCombobox.Status>
							) : (
								<BaseCombobox.List className={TEXT_FIELD_CLASSES.list}>
									{filteredOptions.map((option) => {
										const isSelected =
											currentValue != null &&
											isOptionEqual(option.value, currentValue);
										return (
											<BaseCombobox.Item
												key={String(option.value)}
												value={option}
												disabled={option.disabled}
												className={TEXT_FIELD_CLASSES.item}
											>
												<span>
													{renderOption
														? renderOption(option, { selected: isSelected })
														: option.label}
												</span>
												<BaseCombobox.ItemIndicator
													className={TEXT_FIELD_CLASSES.itemIndicator}
												>
													<span aria-hidden="true">✓</span>
												</BaseCombobox.ItemIndicator>
											</BaseCombobox.Item>
										);
									})}
									<BaseCombobox.Empty className={TEXT_FIELD_CLASSES.empty}>
										<span className={TEXT_FIELD_CLASSES.emptyTitle}>
											{emptyText}
										</span>
										{emptyDescription ? <span>{emptyDescription}</span> : null}
									</BaseCombobox.Empty>
								</BaseCombobox.List>
							)}
							{footerHint ? (
								<div className={TEXT_FIELD_CLASSES.popupFooter}>
									{footerHint}
								</div>
							) : null}
						</BaseCombobox.Popup>
					</BaseCombobox.Positioner>
				</BaseCombobox.Portal>
			</BaseCombobox.Root>
		</TextFieldRoot>
	);
}

export const TextField = Object.assign(TextFieldComponent, {
	Root: TextFieldRoot,
	Label: TextFieldLabel,
	Control: TextFieldControl,
	Input: TextFieldInput,
	Description: TextFieldDescription,
	Error: TextFieldError,
	Adornment: TextFieldAdornment,
	Combobox: TextFieldCombobox,
});
