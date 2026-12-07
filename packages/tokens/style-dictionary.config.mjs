import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import StyleDictionary from "style-dictionary";

const PACKAGE_DIR = dirname(fileURLToPath(import.meta.url));
const OUTPUT_CSS_PATH = resolve(PACKAGE_DIR, "src/tokens.css");

const GENERIC_FONT_FAMILIES = new Set([
	"serif",
	"sans-serif",
	"monospace",
	"cursive",
	"fantasy",
	"system-ui",
	"ui-serif",
	"ui-sans-serif",
	"ui-monospace",
	"ui-rounded",
	"-apple-system",
	"BlinkMacSystemFont",
	"SFMono-Regular",
	"emoji",
	"math",
	"fangsong",
]);

/**
 * Exact Tailwind v4 `@theme inline` utility-to-token mapping matching the
 * Phase 2 seed contract (`packages/tokens/src/tokens.css`).
 */
export const TAILWIND_THEME_MAP = [
	["--font-sans", "prim.font.sans"],
	["--font-mono", "prim.font.mono"],

	["--color-canvas", "sem.color.bg.canvas"],
	["--color-surface", "sem.color.bg.surface"],
	["--color-subtle", "sem.color.bg.subtle"],
	["--color-surface-hover", "sem.color.bg.hover"],
	["--color-surface-selected", "sem.color.bg.selected"],

	["--color-fg-primary", "sem.color.fg.primary"],
	["--color-fg-secondary", "sem.color.fg.secondary"],
	["--color-fg-muted", "sem.color.fg.muted"],
	["--color-fg-on-accent", "sem.color.fg.on-accent"],

	["--color-accent", "sem.color.accent.default"],
	["--color-accent-hover", "sem.color.accent.hover"],
	["--color-accent-active", "sem.color.accent.active"],
	["--color-accent-subtle", "sem.color.accent.subtle"],

	["--color-danger", "sem.color.danger.default"],
	["--color-danger-hover", "sem.color.danger.hover"],
	["--color-danger-subtle", "sem.color.danger.subtle"],

	["--color-border-default", "sem.color.border.default"],
	["--color-border-strong", "sem.color.border.strong"],
	["--color-border-focus", "sem.color.border.focus"],

	["--color-btn-primary", "cmp.button.primary.bg"],
	["--color-btn-primary-hover", "cmp.button.primary.bg-hover"],
	["--color-btn-primary-active", "cmp.button.primary.bg-active"],
	["--color-btn-primary-fg", "cmp.button.primary.fg"],

	["--color-btn-secondary", "cmp.button.secondary.bg"],
	["--color-btn-secondary-hover", "cmp.button.secondary.bg-hover"],
	["--color-btn-secondary-fg", "cmp.button.secondary.fg"],
	["--color-btn-secondary-border", "cmp.button.secondary.border"],

	["--color-btn-soft", "cmp.button.soft.bg"],
	["--color-btn-soft-hover", "cmp.button.soft.bg-hover"],
	["--color-btn-soft-fg", "cmp.button.soft.fg"],
	["--color-btn-soft-border", "cmp.button.soft.border"],

	["--color-btn-ghost", "cmp.button.ghost.bg"],
	["--color-btn-ghost-hover", "cmp.button.ghost.bg-hover"],
	["--color-btn-ghost-fg", "cmp.button.ghost.fg"],

	["--color-btn-danger", "cmp.button.danger.bg"],
	["--color-btn-danger-hover", "cmp.button.danger.bg-hover"],
	["--color-btn-danger-fg", "cmp.button.danger.fg"],

	["--spacing-btn-h-sm", "cmp.button.h.sm"],
	["--spacing-btn-h-md", "cmp.button.h.md"],
	["--spacing-btn-h-lg", "cmp.button.h.lg"],
	["--spacing-btn-px-sm", "cmp.button.px.sm"],
	["--spacing-btn-px-md", "cmp.button.px.md"],
	["--spacing-btn-px-lg", "cmp.button.px.lg"],

	["--text-btn-sm", "cmp.button.text.sm"],
	["--text-btn-md", "cmp.button.text.md"],
	["--text-btn-lg", "cmp.button.text.lg"],
	["--font-weight-btn", "cmp.button.font-weight"],

	["--color-table-bg", "cmp.table.bg"],
	["--color-table-header-bg", "cmp.table.header.bg"],
	["--color-table-header-fg", "cmp.table.header.fg"],
	["--color-table-row-bg", "cmp.table.row.bg"],
	["--color-table-row-hover", "cmp.table.row.hover-bg"],
	["--color-table-row-selected", "cmp.table.row.selected-bg"],
	["--color-table-border", "cmp.table.border"],
	["--color-table-edit-ring", "cmp.table.cell.edit-ring"],
	["--color-table-saving-bg", "cmp.table.cell.saving-bg"],
	["--color-table-error-bg", "cmp.table.cell.error-bg"],
	["--color-table-error-ring", "cmp.table.cell.error-ring"],

	["--spacing-table-row-h", "cmp.table.row-height"],
	["--spacing-table-cell-px", "cmp.table.cell-px"],
	["--spacing-table-cell-py", "cmp.table.cell-py"],

	["--radius-btn", "cmp.button.radius"],
	["--radius-table", "cmp.table.radius"],
];

let registered = false;

function registerHooks() {
	if (registered) return;
	registered = true;

	// Preserve CSS `transparent` keyword verbatim instead of coercing to `rgba(0, 0, 0, 0)`.
	StyleDictionary.registerTransform({
		name: "color/css-preserve-transparent",
		type: "value",
		transitive: true,
		filter: (token) =>
			(token.$type ?? token.type) === "color" &&
			token.original?.$value === "transparent",
		transform: () => "transparent",
	});

	// Preserve double-quoted custom font family names (e.g. "Inter", "JetBrains Mono")
	// to match the Phase 2 CSS seed formatting exactly.
	StyleDictionary.registerTransform({
		name: "fontFamily/css-double-quoted",
		type: "value",
		transitive: false,
		filter: (token) => (token.$type ?? token.type) === "fontFamily",
		transform: (token) => {
			const val = token.$value ?? token.value;
			if (!Array.isArray(val)) return String(val);
			return val
				.map((family) =>
					GENERIC_FONT_FAMILIES.has(family) ? family : `"${family}"`,
				)
				.join(", ");
		},
	});

	StyleDictionary.registerFormat({
		name: "tailwind/theme-inline",
		format: ({ dictionary }) => {
			const byPath = new Map(
				dictionary.allTokens.map((token) => [token.path.join("."), token]),
			);
			const lines = TAILWIND_THEME_MAP.map(([tailwindVar, tokenPath]) => {
				const token = byPath.get(tokenPath);
				if (!token) {
					throw new Error(
						`Missing token "${tokenPath}" required for Tailwind @theme inline entry "${tailwindVar}"`,
					);
				}
				return `\t${tailwindVar}: var(--${token.name});`;
			});
			return `@theme inline {\n${lines.join("\n")}\n}\n`;
		},
	});
}

const CSS_TRANSFORMS = [
	...StyleDictionary.hooks.transformGroups.css.map((name) =>
		name === "fontFamily/css" ? "fontFamily/css-double-quoted" : name,
	),
	"color/css-preserve-transparent",
];

function abs(relPath) {
	return resolve(PACKAGE_DIR, relPath);
}

async function formatCssBlock({ include = [], source, selector, filter }) {
	const sd = new StyleDictionary({
		log: { warnings: "disabled" },
		include: include.map(abs),
		source: source.map(abs),
		platforms: {
			css: {
				transforms: CSS_TRANSFORMS,
				files: [
					{
						destination: "tokens.css",
						format: "css/variables",
						filter,
						options: {
							selector,
							outputReferences: true,
							showFileHeader: false,
							formatting: { indentation: "\t" },
						},
					},
				],
			},
		},
	});
	const [{ output }] = await sd.formatPlatform("css");
	return output.trimEnd();
}

async function formatTailwindThemeBlock() {
	const sd = new StyleDictionary({
		log: { warnings: "disabled" },
		source: [
			"tokens/primitive/*.tokens.json",
			"tokens/semantic/color.light.tokens.json",
			"tokens/semantic/density.default.tokens.json",
			"tokens/semantic/layout.tokens.json",
			"tokens/semantic/typography.tokens.json",
			"tokens/component/*.tokens.json",
		].map(abs),
		platforms: {
			css: {
				transforms: CSS_TRANSFORMS,
				files: [
					{
						destination: "tailwind-theme.css",
						format: "tailwind/theme-inline",
					},
				],
			},
		},
	});
	const [{ output }] = await sd.formatPlatform("css");
	return output.trimEnd();
}

export async function buildTokens({ write = true } = {}) {
	registerHooks();

	const primitiveFiles = ["tokens/primitive/*.tokens.json"];
	const semanticDefaultFiles = [
		"tokens/semantic/color.light.tokens.json",
		"tokens/semantic/density.default.tokens.json",
		"tokens/semantic/layout.tokens.json",
		"tokens/semantic/typography.tokens.json",
	];
	const componentFiles = ["tokens/component/*.tokens.json"];

	const [
		primitiveCss,
		semanticLightCss,
		semanticDarkCss,
		densityCompactCss,
		densityComfortableCss,
		componentCss,
		tailwindThemeCss,
	] = await Promise.all([
		formatCssBlock({
			source: primitiveFiles,
			selector: ":root",
		}),
		formatCssBlock({
			include: primitiveFiles,
			source: semanticDefaultFiles,
			selector: ':root,\n[data-theme="light"]',
			filter: (token) => token.path[0] === "sem",
		}),
		formatCssBlock({
			include: primitiveFiles,
			source: ["tokens/semantic/color.dark.tokens.json"],
			selector: '[data-theme="dark"]',
			filter: (token) => token.path[0] === "sem",
		}),
		formatCssBlock({
			include: primitiveFiles,
			source: ["tokens/semantic/density.compact.tokens.json"],
			selector: '[data-density="compact"]',
			filter: (token) => token.path[0] === "sem",
		}),
		formatCssBlock({
			include: primitiveFiles,
			source: ["tokens/semantic/density.comfortable.tokens.json"],
			selector: '[data-density="comfortable"]',
			filter: (token) => token.path[0] === "sem",
		}),
		formatCssBlock({
			include: [...primitiveFiles, ...semanticDefaultFiles],
			source: componentFiles,
			selector: ":root",
			filter: (token) => token.path[0] === "cmp",
		}),
		formatTailwindThemeBlock(),
	]);

	const header = [
		"/* Do not edit directly — generated by Style Dictionary v5 from packages/tokens/tokens/ (DTCG 2025.10). */",
		"/* SEAM (Phase 3): fulfilled — Style Dictionary v5 css/variables (outputReferences: true) + Tailwind v4 @theme inline. */",
	].join("\n");

	const fullCss = `${[
		header,
		"/* TIER 1 — PRIMITIVE TOKENS (raw scales) */",
		primitiveCss,
		"/* TIER 2 — SEMANTIC TOKENS (role aliases -> var(--prim-*)) */",
		semanticLightCss,
		semanticDarkCss,
		densityCompactCss,
		densityComfortableCss,
		"/* TIER 3 — COMPONENT TOKENS (alias-only -> var(--sem-*)) */",
		componentCss,
		"/* TAILWIND V4 @theme inline MAPPING */",
		tailwindThemeCss,
	].join("\n\n")}\n`;

	if (write) {
		writeFileSync(OUTPUT_CSS_PATH, fullCss, "utf8");
	}

	return { outputPath: OUTPUT_CSS_PATH, css: fullCss };
}

const isEntrypoint =
	process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
	const result = await buildTokens({ write: true });
	console.log(`Built tokens -> ${result.outputPath}`);
}
