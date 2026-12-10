/**
 * @tier 2
 * Zero-provider TextField & TextField.Combobox behavior, validation,
 * async-filtering, keyboard navigation, and accessibility tests.
 */

// @vitest-environment jsdom
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	getTextFieldControlClassName,
	getTextFieldInputClassName,
	TextField,
} from "./index";

afterEach(cleanup);

const ITEMS = [
	{ value: "alpha", label: "Alpha" },
	{ value: "beta", label: "Beta" },
	{ value: "gamma", label: "Gamma", disabled: true },
] as const;

describe("TextField (Tier 2)", () => {
	it("associates the label and description with the input and marks required fields", () => {
		render(
			<TextField
				label="Display name"
				description="Shown to other users"
				required
				placeholder="Name"
			/>,
		);

		const input = screen.getByRole("textbox", { name: /display name/i });
		expect(input.hasAttribute("required")).toBe(true);
		expect(input.getAttribute("placeholder")).toBe("Name");
		const descriptionId = input.getAttribute("aria-describedby");
		expect(descriptionId).not.toBeNull();
		expect(document.getElementById(descriptionId ?? "")?.textContent).toBe(
			"Shown to other users",
		);
	});

	it("supports controlled changes, error state, and clearing", () => {
		const onValueChange = vi.fn();
		render(
			<TextField
				label="Search"
				value="query"
				onValueChange={onValueChange}
				error="Enter a valid query"
				clearable
			/>,
		);

		const input = screen.getByRole("textbox", { name: "Search" });
		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(screen.getByRole("alert").textContent).toBe("Enter a valid query");

		fireEvent.click(screen.getByRole("button", { name: "Clear" }));
		expect(onValueChange).toHaveBeenCalledWith("");
	});

	it("runs validation on blur and clears error once valid", async () => {
		const user = userEvent.setup();
		render(
			<TextField
				label="Code"
				validate={(val) => (val.length < 3 ? "Minimum 3 characters" : null)}
			/>,
		);

		const input = screen.getByRole("textbox", { name: "Code" });
		await user.click(input);
		await user.type(input, "ab");
		await user.tab();

		expect(screen.getByRole("alert").textContent).toBe("Minimum 3 characters");
		expect(input.getAttribute("aria-invalid")).toBe("true");

		await user.click(input);
		await user.type(input, "c");
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("supports uncontrolled values and disabled/read-only states", () => {
		render(
			<>
				<TextField label="Disabled" defaultValue="locked" disabled />
				<TextField label="Read only" defaultValue="fixed" readOnly />
			</>,
		);

		expect(
			screen.getByRole("textbox", { name: "Disabled" }).hasAttribute("disabled"),
		).toBe(true);
		expect(
			screen
				.getByRole("textbox", { name: "Read only" })
				.hasAttribute("readonly"),
		).toBe(true);
	});

	it("binds control and input heights to --control-height-* tokens", () => {
		expect(getTextFieldControlClassName("sm")).toContain(
			"h-[var(--control-height-sm)]",
		);
		expect(getTextFieldControlClassName("md")).toContain(
			"h-[var(--control-height-md)]",
		);
		expect(getTextFieldControlClassName("lg")).toContain(
			"h-[var(--control-height-lg)]",
		);
		expect(getTextFieldInputClassName("lg")).toContain(
			"h-[var(--control-height-lg)]",
		);
	});

	it("forwards the Base UI render prop to the input", () => {
		render(
			<TextField
				label="Custom input"
				render={<input data-testid="custom-text-field-input" />}
			/>,
		);

		expect(
			screen.getByTestId("custom-text-field-input").getAttribute("id"),
		).not.toBeNull();
	});

	it("supports compound composition via TextField.Root / Label / Control / Input / Description / Error", () => {
		render(
			<TextField.Root size="lg" invalid required>
				<TextField.Label>Workspace key</TextField.Label>
				<TextField.Control>
					<TextField.Input placeholder="key" />
				</TextField.Control>
				<TextField.Description>Lowercase identifier</TextField.Description>
				<TextField.Error>Key is required</TextField.Error>
			</TextField.Root>,
		);

		expect(
			screen.getByRole("textbox", { name: /workspace key/i }),
		).not.toBeNull();
		expect(screen.getByRole("alert").textContent).toBe("Key is required");
	});
});

describe("TextField.Combobox (Tier 2)", () => {
	it("filters options with type-ahead and supports keyboard selection & Escape close", async () => {
		const onValueChange = vi.fn();
		const user = userEvent.setup();
		render(
			<TextField.Combobox
				label="Category"
				options={ITEMS}
				onValueChange={onValueChange}
				placeholder="Select a category"
				clearable
			/>,
		);

		const input = screen.getByRole("combobox", { name: "Category" });
		await user.click(input);
		await user.type(input, "be");

		await waitFor(() => {
			expect(
				document.body.contains(screen.getByRole("option", { name: "Beta" })),
			).toBe(true);
		});
		expect(screen.queryByRole("option", { name: "Alpha" })).toBeNull();

		await user.keyboard("{ArrowDown}{Enter}");
		expect(onValueChange).toHaveBeenCalledWith("beta");

		await user.click(input);
		await user.keyboard("{Escape}");
		expect(input.getAttribute("aria-expanded")).toBe("false");
	});

	it("supports async loadOptions with loading, empty, and error states", async () => {
		const user = userEvent.setup();
		let resolveRequest: (
			items: readonly { value: string; label: string }[],
		) => void = () => {};
		const loadOptions = vi.fn(
			(_query: string, _signal: AbortSignal) =>
				new Promise<readonly { value: string; label: string }[]>((resolve) => {
					resolveRequest = resolve;
				}),
		);

		render(
			<TextField.Combobox
				label="Remote item"
				loadOptions={loadOptions}
				debounceMs={0}
				loadingText="Searching remote items…"
				emptyText="Nothing matched"
			/>,
		);

		const input = screen.getByRole("combobox", { name: "Remote item" });
		await user.click(input);
		await user.type(input, "del");

		await waitFor(() => {
			expect(loadOptions).toHaveBeenCalled();
		});
		expect(screen.getByRole("status").textContent).toContain(
			"Searching remote items…",
		);

		resolveRequest([{ value: "delta", label: "Delta" }]);
		await waitFor(() => {
			expect(
				document.body.contains(screen.getByRole("option", { name: "Delta" })),
			).toBe(true);
		});

		await user.clear(input);
		await user.type(input, "zzz");
		resolveRequest([]);
		await waitFor(() => {
			expect(screen.getByText("Nothing matched")).not.toBeNull();
		});
	});

	it("surfaces async fetch errors in Field.Error with aria-invalid", async () => {
		const user = userEvent.setup();
		const loadOptions = vi.fn(async () => {
			throw new Error("Unable to load options");
		});

		render(
			<TextField.Combobox
				label="Remote failing"
				loadOptions={loadOptions}
				debounceMs={0}
			/>,
		);

		const input = screen.getByRole("combobox", { name: "Remote failing" });
		await user.click(input);
		await user.keyboard("{Escape}");

		await waitFor(() => {
			expect(screen.getByRole("alert").textContent).toBe(
				"Unable to load options",
			);
		});
		expect(input.getAttribute("aria-invalid")).toBe("true");
	});
});
