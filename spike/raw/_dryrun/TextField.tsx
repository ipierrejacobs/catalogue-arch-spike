import { Slot } from "@radix-ui/react-slot";
import type * as React from "react";
import { cn } from "@/lib/utils";

const TEXT_FIELD_WRAPPER_CLASSES = "flex flex-col gap-[6px] w-full";
const TEXT_FIELD_LABEL_CLASSES = "text-[14px] font-medium text-[#202020]";
const TEXT_FIELD_INPUT_CLASSES =
	"flex h-[36px] w-full rounded-[6px] border border-[#cccccc] bg-[#ffffff] px-[12px] py-[8px] text-[14px] text-[#202020] placeholder:text-[#6c757d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#366bf1] disabled:cursor-not-allowed disabled:opacity-50";
const TEXT_FIELD_ERROR_INPUT_CLASSES =
	"border-[#dc3545] bg-[#fae6e9] focus-visible:ring-[#dc3545]";

export interface TextFieldProps
	extends Omit<React.ComponentPropsWithRef<"input">, "className"> {
	label?: string | undefined;
	description?: string | undefined;
	error?: string | undefined;
	asChild?: boolean | undefined;
	className?: string | undefined;
}

export function TextField({
	id,
	label,
	description,
	error,
	disabled = false,
	asChild = false,
	className,
	...props
}: TextFieldProps): React.ReactElement {
	const Comp = asChild ? Slot : "input";

	return (
		<div className={TEXT_FIELD_WRAPPER_CLASSES}>
			{label ? (
				<label htmlFor={id} className={TEXT_FIELD_LABEL_CLASSES}>
					{label}
				</label>
			) : null}
			<Comp
				id={id}
				disabled={disabled}
				aria-invalid={error ? true : undefined}
				className={cn(
					TEXT_FIELD_INPUT_CLASSES,
					error && TEXT_FIELD_ERROR_INPUT_CLASSES,
					className,
				)}
				{...props}
			/>
			{description && !error ? (
				<p className="text-[12px] text-[#6c757d]">{description}</p>
			) : null}
			{error ? <p className="text-[12px] text-[#dc3545]">{error}</p> : null}
		</div>
	);
}
