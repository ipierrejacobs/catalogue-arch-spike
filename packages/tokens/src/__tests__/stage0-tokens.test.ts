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

describe("Phase 3 Stage 0 — DTCG 2025.10 + Style Dictionary v5 token build proofs", () => {
	it("Proof (a): preserves exact selectors and drop-in computed equivalence across all modes and @theme inline", () => {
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

		expect(primBlock.decls.size).toBe(52);
		expect(lightBlock.decls.size).toBe(39);
		expect(darkBlock.decls.size).toBe(16);
		expect(compactBlock.decls.size).toBe(3);
		expect(comfortableBlock.decls.size).toBe(3);
		expect(cmpBlock.decls.size).toBe(44);
		expect(themeBlock.decls.size).toBe(65);

		const lightScopes = [primBlock.decls, lightBlock.decls, cmpBlock.decls];
		const darkScopes = [...lightScopes, darkBlock.decls];
		const compactScopes = [...lightScopes, compactBlock.decls];
		const comfortableScopes = [...lightScopes, comfortableBlock.decls];

		expect(resolveCascadeVar("--cmp-button-primary-bg", lightScopes).computed).toBe(
			"#2563eb",
		);
		expect(resolveCascadeVar("--cmp-button-primary-bg", darkScopes).computed).toBe(
			"#3b82f6",
		);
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
		).toBe('"Inter", ui-sans-serif, system-ui, -apple-system, sans-serif');
		expect(
			resolveCascadeVar("--prim-font-mono", lightScopes).computed,
		).toBe('"JetBrains Mono", ui-monospace, SFMono-Regular, monospace');
	});

	it("Proof (b): outputReferences preserves both alias hops as var() (--cmp-* -> --sem-* -> --prim-*)", () => {
		const css = readFileSync(TOKENS_CSS_PATH, "utf8");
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
				expect(prop.startsWith("--sem-")).toBe(true);
				expect(val).toMatch(/^var\(--prim-[a-z0-9-]+\)$/);
			}
		}

		for (const [prop, val] of cmpBlock.decls) {
			expect(prop.startsWith("--cmp-")).toBe(true);
			expect(val).toMatch(/^var\(--sem-[a-z0-9-]+\)$/);
		}

		for (const [, val] of themeBlock.decls) {
			expect(val).toMatch(/^var\(--(prim|sem|cmp)-[a-z0-9-]+\)$/);
		}

		const lightScopes = [primBlock.decls, lightBlock.decls, cmpBlock.decls];
		expect(
			resolveCascadeVar(
				themeBlock.decls.get("--color-btn-primary")?.slice(4, -1) ?? "",
				lightScopes,
			).chain,
		).toEqual([
			"--cmp-button-primary-bg: var(--sem-color-accent-default)",
			"--sem-color-accent-default: var(--prim-color-blue-600)",
			"--prim-color-blue-600: #2563eb",
		]);
		expect(
			resolveCascadeVar(
				themeBlock.decls.get("--color-table-header-bg")?.slice(4, -1) ?? "",
				lightScopes,
			).chain,
		).toEqual([
			"--cmp-table-header-bg: var(--sem-color-bg-subtle)",
			"--sem-color-bg-subtle: var(--prim-color-slate-100)",
			"--prim-color-slate-100: #f1f5f9",
		]);
	});

	it("Proof (c): swapping one semantic CSS var flips both Button and DataTable with zero component-tier changes", () => {
		const css = readFileSync(TOKENS_CSS_PATH, "utf8");
		const [primBlock, lightBlock, , , , cmpBlock, themeBlock] =
			parseCssBlocks(css);

		const beforeScopes = [primBlock.decls, lightBlock.decls, cmpBlock.decls];
		const swappedSemantic = new Map<string, string>([
			["--sem-color-bg-subtle", "var(--prim-color-emerald-50)"],
		]);
		const afterScopes = [...beforeScopes, swappedSemantic];

		const btnSoftCmp =
			themeBlock.decls.get("--color-btn-soft")?.slice(4, -1) ?? "";
		const tableHeaderCmp =
			themeBlock.decls.get("--color-table-header-bg")?.slice(4, -1) ?? "";

		expect(resolveCascadeVar(btnSoftCmp, beforeScopes).computed).toBe(
			"#f1f5f9",
		);
		expect(resolveCascadeVar(tableHeaderCmp, beforeScopes).computed).toBe(
			"#f1f5f9",
		);

		expect(resolveCascadeVar(btnSoftCmp, afterScopes).computed).toBe("#ecfdf5");
		expect(resolveCascadeVar(tableHeaderCmp, afterScopes).computed).toBe(
			"#ecfdf5",
		);
	});
});
