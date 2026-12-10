/**
 * @tier 2
 * Zero-provider Combobox behavior and accessibility tests.
 */

// @vitest-environment jsdom
import {
	cleanup,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Combobox } from "./index";

afterEach(cleanup);

const OPTIONS = [
	{ value: "amber", label: "Amber" },
	{ value: "blue", label: "Blue" },
	{ value: "green", label: "Green" },
];

describe("Combobox (Tier 2)", () => {
	it("filters options and supports keyboard selection", async () => {
		const onValueChange = vi.fn();
		const user = userEvent.setup();
		render(
			<Combobox
				label="Color"
				options={OPTIONS}
				onValueChange={onValueChange}
				placeholder="Choose a color"
			/>,
		);

		const input = screen.getByRole("combobox", { name: "Color" });
		await user.click(input);
		await user.type(input, "bl");

		await waitFor(() => {
			expect(
				document.body.contains(screen.getByRole("option", { name: "Blue" })),
			).toBe(true);
		});
		expect(screen.queryByRole("option", { name: "Amber" })).toBeNull();

		await user.keyboard("{ArrowDown}{Enter}");
		expect(onValueChange).toHaveBeenCalledWith("blue");
		await user.click(input);
		await user.keyboard("{Escape}");
		expect(input.getAttribute("aria-expanded")).toBe("false");
	});

	it("allows the caller to supply asynchronously filtered options", async () => {
		const onInputValueChange = vi.fn();
		const user = userEvent.setup();
		const { rerender } = render(
			<Combobox
				label="Remote color"
				options={[]}
				filterOptions={false}
				onInputValueChange={onInputValueChange}
				loading
			/>,
		);

		const input = screen.getByRole("combobox", { name: "Remote color" });
		await user.type(input, "violet");
		expect(onInputValueChange).toHaveBeenCalledWith("violet");
		expect(
			screen.getByRole("status").textContent?.includes("Loading options…"),
		).toBe(true);

		rerender(
			<Combobox
				label="Remote color"
				options={[{ value: "violet", label: "Violet" }]}
				filterOptions={false}
				onInputValueChange={onInputValueChange}
			/>,
		);
		await waitFor(() => {
			expect(
				document.body.contains(screen.getByRole("option", { name: "Violet" })),
			).toBe(true);
		});
	});

	it("forwards the Base UI render prop to the input", () => {
		render(
			<Combobox
				label="Custom options"
				options={OPTIONS}
				render={<input data-testid="custom-combobox-input" />}
			/>,
		);

		expect(
			screen.getByTestId("custom-combobox-input").getAttribute("id"),
		).not.toBeNull();
	});

	it("exposes invalid and disabled states without a provider", () => {
		render(
			<Combobox
				label="Disabled color"
				options={OPTIONS}
				error="Choose a valid color"
				disabled
			/>,
		);

		expect(
			(
				screen.getByRole("combobox", {
					name: "Disabled color",
				}) as HTMLInputElement
			).disabled,
		).toBe(true);
		expect(document.body.contains(screen.getByText("Choose a valid color"))).toBe(
			true,
		);
	});
});
