/**
 * @tier 2
 * L3 — TextField Parts & Composition (`@platform/ui`)
 *
 * Conformed to the four-layer contract: Base UI primitives + `render` polymorphism (no `asChild`).
 */

import type * as React from "react";
import { BaseField, BaseInput, type BaseInputProps } from "./text-field.behavior";
import { TEXT_FIELD_ERROR_INPUT_CLASSES, TEXT_FIELD_INPUT_CLASSES, TEXT_FIELD_LABEL_CLASSES, TEXT_FIELD_WRAPPER_CLASSES, cx } from "./text-field.styles";

export interface TextFieldProps
	extends Omit<React.ComponentPropsWithRef<"input">, "className"> {
	label?: string | undefined;
	description?: string | undefined;
	error?: string | undefined;
	render?: BaseInputProps["render"] | undefined;
	className?: string | undefined;
}

export function TextField({
	id,
	label,
	description,
	error,
	disabled = false,
	render,
	className,
	...props
}: TextFieldProps): React.ReactElement {

	return (
		<BaseField.Root className={TEXT_FIELD_WRAPPER_CLASSES}>
			{label ? (
				<BaseField.Label htmlFor={id} className={TEXT_FIELD_LABEL_CLASSES}>
					{label}
				</BaseField.Label>
			) : null}
			<BaseInput render={render}
				id={id}
				disabled={disabled}
				aria-invalid={error ? true : undefined}
				className={cx(
					TEXT_FIELD_INPUT_CLASSES,
					error && TEXT_FIELD_ERROR_INPUT_CLASSES,
					className,
				)}
				{...props}
			/>
			{description && !error ? (
				<p className="text-xs text-muted-foreground">{description}</p>
			) : null}
			{error ? <p className="text-xs text-destructive">{error}</p> : null}
		</BaseField.Root>
	);
}
