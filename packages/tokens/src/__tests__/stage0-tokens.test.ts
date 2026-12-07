import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

interface CssBlock {
	readonly selector: string;
	readonly decls: ReadonlyMap<string, string>;
}

function parseCssBlocks(css: string): CssBlock[] {
	const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const blocks: CssBlock[] = [];
	const blockRegex = /([^{}]+)\{([^{}]+)\}/g;
	for (const match of stripped.matchAll(blockRegex)) {
		const selector = match[1]?.trim() ?? "";
		const body = match[2] ?? "";
		const decls = new Map<string, string>();
		for (const decl of body.matchAll(/^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/gm)) {
			const prop = decl[1];
			const value = decl[2];
			if (prop && value) {
				decls.set(prop, value.trim());
			}
		}
		blocks.push({ selector, decls });
	}
	return blocks;
}

function resolveCascadeVar(
	varName: string,
	scopes: readonly ReadonlyMap<string, string>[],
): { computed: string; chain: string[] } {
	const seen = new Set<string>();
	let current = varName;
	const chain: string[] = [];

	while (true) {
		if (seen.has(current)) {
			throw new Error(`Circular CSS variable reference at ${current}`);
		}
		seen.add(current);

		let rawValue: string | undefined;
		for (let i = scopes.length - 1; i >= 0; i--) {
			const candidate = scopes[i]?.get(current);
			if (candidate !== undefined) {
				rawValue = candidate;
				break;
			}
		}
		if (rawValue === undefined) {
			throw new Error(`Unresolved CSS variable: ${current}`);
		}

		chain.push(`${current}: ${rawValue}`);
		const refMatch = /^var\((--[a-z0-9-]+)\)$/.exec(rawValue);
		if (!refMatch?.[1]) {
			return { computed: rawValue, chain };
		}
		current = refMatch[1];
	}
}

const TOKENS_CSS_PATH = resolve(process.cwd(), "packages/tokens/src/tokens.css");

describe("Phase 3 — Rationalised DTCG 2025.10 + Style Dictionary v5 token build proofs", () => {
	it("Proof (a): preserves exact mode selectors, counts, and resolved values across light, dark, compact, comfortable, and @theme inline", () => {
		const css = readFileSync(TOKENS_CSS_PATH, "utf8");
		const blocks = parseCssBlocks(css);

		expect(blocks.map((b) => b.selector)).toEqual([
			":root",
			':root,\n[data-theme="light"]',
			'[data-theme="dark"]',
			'[data-density="compact"]',
			'[data-density="comfortable"]',
			":root",
			"@theme inline",
		]);

		const [
			primBlock,
			lightBlock,
			darkBlock,
			compactBlock,
			comfortableBlock,
			cmpBlock,
			themeBlock,
		] = blocks;

		expect(primBlock.decls.size).toBe(96);
		expect(lightBlock.decls.size).toBe(79);
		expect(darkBlock.decls.size).toBe(33);
		expect(compactBlock.decls.size).toBe(3);
		expect(comfortableBlock.decls.size).toBe(3);
		expect(cmpBlock.decls.size).toBe(44);
		expect(themeBlock.decls.size).toBe(113);

		const lightScopes = [primBlock.decls, lightBlock.decls, cmpBlock.decls];
		const darkScopes = [...lightScopes, darkBlock.decls];
		const compactScopes = [...lightScopes, compactBlock.decls];
		const comfortableScopes = [...lightScopes, comfortableBlock.decls];

		// Ensure every @theme inline entry resolves cleanly without circularity across all modes
		for (const scopes of [
			lightScopes,
			darkScopes,
			compactScopes,
			comfortableScopes,
		]) {
			for (const [themeVar, targetRef] of themeBlock.decls) {
				const targetVar = /^var\((--[a-z0-9-]+)\)$/.exec(targetRef)?.[1];
				expect(targetVar, `${themeVar} must reference a CSS var`).toBeTruthy();
				expect(targetVar).not.toBe(themeVar);
				expect(resolveCascadeVar(targetVar ?? "", scopes).computed).toBeTruthy();
			}
		}

		expect(resolveCascadeVar("--cmp-button-primary-bg", lightScopes).computed).toBe(
			"#366bf1",
		);
		expect(resolveCascadeVar("--cmp-button-primary-bg", darkScopes).computed).toBe(
			"#638efe",
		);
		expect(resolveCascadeVar("--cmp-button-danger-fg", lightScopes).computed).toBe(
			"#ffffff",
		);
		expect(resolveCascadeVar("--cmp-button-danger-fg", darkScopes).computed).toBe(
			"#ffffff",
		);
		// Dark soft button hover is perceptibly lighter than its resting muted bg
		expect(resolveCascadeVar("--cmp-button-soft-bg", darkScopes).computed).toBe(
			"#2c2c2c",
		);
		expect(
			resolveCascadeVar("--cmp-button-soft-bg-hover", darkScopes).computed,
		).toBe("#363636");

		expect(
			resolveCascadeVar("--cmp-table-cell-error-bg", lightScopes).computed,
		).toBe("#fae6e9");
		expect(
			resolveCascadeVar("--cmp-table-cell-error-bg", darkScopes).computed,
		).toBe("#721c24");
		expect(resolveCascadeVar("--cmp-button-ghost-bg", lightScopes).computed).toBe(
			"transparent",
		);
		expect(resolveCascadeVar("--cmp-button-radius", lightScopes).computed).toBe(
			"0.375rem",
		);
		expect(resolveCascadeVar("--cmp-table-radius", lightScopes).computed).toBe(
			"0.5rem",
		);
		expect(
			resolveCascadeVar("--cmp-table-row-height", lightScopes).computed,
		).toBe("2.75rem");
		expect(
			resolveCascadeVar("--cmp-table-row-height", compactScopes).computed,
		).toBe("2.25rem");
		expect(
			resolveCascadeVar("--cmp-table-row-height", comfortableScopes).computed,
		).toBe("3.25rem");
		expect(
			resolveCascadeVar("--prim-font-sans", lightScopes).computed,
		).toBe('"Roboto", sans-serif');
		expect(
			resolveCascadeVar("--prim-font-mono", lightScopes).computed,
		).toBe(
			'SFMono-Regular, "Menlo", "Monaco", "Consolas", "Liberation Mono", "Courier New", monospace',
		);
	});

	it("Proof (b): tier purity + outputReferences preserves all alias hops (--cmp-* -> --<shadcn-semantic> -> --prim-*)", () => {
		const css = readFileSync(TOKENS_CSS_PATH, "utf8");
		expect(css).not.toContain("--sem-");

		const blocks = parseCssBlocks(css);
		const [
			primBlock,
			lightBlock,
			darkBlock,
			compactBlock,
			comfortableBlock,
			cmpBlock,
			themeBlock,
		] = blocks;

		for (const semanticBlock of [
			lightBlock,
			darkBlock,
			compactBlock,
			comfortableBlock,
		]) {
			for (const [prop, val] of semanticBlock.decls) {
				expect(prop.startsWith("--prim-")).toBe(false);
				expect(prop.startsWith("--cmp-")).toBe(false);
				expect(prop.startsWith("--sem-")).toBe(false);
				expect(val).toMatch(/^var\(--prim-[a-z0-9-]+\)$/);
			}
		}

		for (const [prop, val] of cmpBlock.decls) {
			expect(prop.startsWith("--cmp-")).toBe(true);
			expect(val).toMatch(/^var\(--(?!prim-|cmp-|sem-)[a-z0-9-]+\)$/);
		}

		for (const [, val] of themeBlock.decls) {
			expect(val).toMatch(/^var\(--(?!prim-|sem-)[a-z0-9-]+\)$/);
		}

		const lightScopes = [primBlock.decls, lightBlock.decls, cmpBlock.decls];
		expect(
			resolveCascadeVar(
				themeBlock.decls.get("--color-btn-primary")?.slice(4, -1) ?? "",
				lightScopes,
			).chain,
		).toEqual([
			"--cmp-button-primary-bg: var(--primary)",
			"--primary: var(--prim-color-blue-400)",
			"--prim-color-blue-400: #366bf1",
		]);
		expect(
			resolveCascadeVar(
				themeBlock.decls.get("--color-table-header-bg")?.slice(4, -1) ?? "",
				lightScopes,
			).chain,
		).toEqual([
			"--cmp-table-header-bg: var(--muted)",
			"--muted: var(--prim-color-blue-50)",
			"--prim-color-blue-50: #eff6ff",
		]);
		expect(
			resolveCascadeVar(
				themeBlock.decls.get("--color-table-error-bg")?.slice(4, -1) ?? "",
				lightScopes,
			).chain,
		).toEqual([
			"--cmp-table-cell-error-bg: var(--destructive-subtle)",
			"--destructive-subtle: var(--prim-color-red-100)",
			"--prim-color-red-100: #fae6e9",
		]);
	});

	it("Proof (c): swapping one shadcn semantic CSS var flips both Button and DataTable with zero component-tier changes", () => {
		const css = readFileSync(TOKENS_CSS_PATH, "utf8");
		const [primBlock, lightBlock, , , , cmpBlock, themeBlock] =
			parseCssBlocks(css);

		const beforeScopes = [primBlock.decls, lightBlock.decls, cmpBlock.decls];
		const swappedSemantic = new Map<string, string>([
			["--muted", "var(--prim-color-green-200)"],
		]);
		const afterScopes = [...beforeScopes, swappedSemantic];

		const btnSoftCmp =
			themeBlock.decls.get("--color-btn-soft")?.slice(4, -1) ?? "";
		const tableHeaderCmp =
			themeBlock.decls.get("--color-table-header-bg")?.slice(4, -1) ?? "";

		expect(resolveCascadeVar(btnSoftCmp, beforeScopes).computed).toBe(
			"#eff6ff",
		);
		expect(resolveCascadeVar(tableHeaderCmp, beforeScopes).computed).toBe(
			"#eff6ff",
		);

		expect(resolveCascadeVar(btnSoftCmp, afterScopes).computed).toBe("#b1dfbb");
		expect(resolveCascadeVar(tableHeaderCmp, afterScopes).computed).toBe(
			"#b1dfbb",
		);
	});
});
