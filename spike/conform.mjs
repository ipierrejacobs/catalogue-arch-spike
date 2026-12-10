#!/usr/bin/env node
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirnameSafe(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const TOKENS_CSS_PATH = resolve(REPO_ROOT, "packages/tokens/src/tokens.css");

function dirnameSafe(p) {
	return resolve(p, "..");
}

function loadBabelParser() {
	const compilerPkgPath = realpathSync(
		resolve(REPO_ROOT, "node_modules/babel-plugin-react-compiler/package.json"),
	);
	const req = createRequire(compilerPkgPath);
	return req("@babel/parser");
}

const babelParser = loadBabelParser();

function toKebabCase(str) {
	return str
		.replace(/\.[^.]+$/, "")
		.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
		.replace(/[_\s]+/g, "-")
		.toLowerCase();
}

function toPascalCase(kebab) {
	return kebab
		.split("-")
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join("");
}

function collectSourceFiles(dirPath) {
	const results = [];
	if (!statSync(dirPath, { throwIfNoEntry: false })?.isDirectory()) {
		return results;
	}
	const entries = readdirSync(dirPath, { withFileTypes: true }).sort((a, b) =>
		a.name.localeCompare(b.name),
	);
	for (const entry of entries) {
		const fullPath = resolve(dirPath, entry.name);
		if (entry.isDirectory()) {
			results.push(...collectSourceFiles(fullPath));
		} else if (entry.isFile() && /\.(ts|tsx|js|jsx|css)$/.test(entry.name)) {
			results.push(fullPath);
		}
	}
	return results;
}

/**
 * Dynamically extracts valid `@theme inline` utility names and light-mode hex -> semantic role
 * mappings from `packages/tokens/src/tokens.css` (read-only).
 */
function loadTokenRegistry() {
	const css = readFileSync(TOKENS_CSS_PATH, "utf8");
	const primHexByVar = new Map();
	const semanticLightRoleByPrimVar = new Map();
	const semanticColorNames = new Set();
	const shadowNames = new Set();
	const spacingNames = new Set();

	const blockRe = /([^{}]+)\{([^{}]+)\}/g;
	for (const match of css.matchAll(blockRe)) {
		const selector = match[1]?.trim() ?? "";
		const body = match[2] ?? "";
		const decls = [...body.matchAll(/^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/gm)];

		if (selector === ":root") {
			for (const [, prop, val] of decls) {
				if (prop.startsWith("--prim-color-")) {
					primHexByVar.set(prop, val.trim().toLowerCase());
				}
			}
		} else if (selector === ':root,\n[data-theme="light"]') {
			for (const [, prop, val] of decls) {
				const ref = /^var\((--prim-[a-z0-9-]+)\)$/.exec(val.trim())?.[1];
				if (ref) {
					const role = prop.replace(/^--/, "");
					if (!semanticLightRoleByPrimVar.has(ref)) {
						semanticLightRoleByPrimVar.set(ref, []);
					}
					semanticLightRoleByPrimVar.get(ref).push(role);
				}
			}
		} else if (selector === "@theme inline") {
			for (const [, prop] of decls) {
				if (prop.startsWith("--color-")) {
					semanticColorNames.add(prop.slice("--color-".length));
				} else if (prop.startsWith("--shadow-")) {
					shadowNames.add(prop.slice("--shadow-".length));
				} else if (prop.startsWith("--spacing-")) {
					spacingNames.add(prop.slice("--spacing-".length));
				}
			}
		}
	}

	const hexToRoles = new Map();
	for (const [primVar, hex] of primHexByVar) {
		const roles = semanticLightRoleByPrimVar.get(primVar) ?? [];
		if (roles.length > 0) {
			hexToRoles.set(hex, roles);
		}
	}

	return { hexToRoles, semanticColorNames, shadowNames, spacingNames };
}

const CONTEXT_HEX_FALLBACK = {
	bg: {
		"#ffffff": "background",
		"#fff": "background",
		"#f8f9fa": "muted",
		"#f8fafc": "muted",
		"#f1f5f9": "muted",
		"#eff6ff": "muted",
		"#f3f4f6": "surface-hover",
		"#e8e8e8": "surface-hover",
		"#fae6e9": "destructive-subtle",
		"#fef2f2": "destructive-subtle",
		"#366bf1": "primary",
		"#2563eb": "primary-hover",
		"#3b82f6": "primary",
		"#dc3545": "destructive",
		"#ef4444": "destructive",
		"#121212": "background",
		"#202020": "card",
	},
	text: {
		"#202020": "foreground",
		"#111827": "foreground",
		"#0f172a": "foreground",
		"#000000": "foreground",
		"#000": "foreground",
		"#6c757d": "muted-foreground",
		"#6b7280": "muted-foreground",
		"#64748b": "muted-foreground",
		"#949494": "muted-foreground",
		"#adb5bd": "muted-foreground",
		"#ffffff": "primary-foreground",
		"#fff": "primary-foreground",
		"#dc3545": "destructive",
		"#ef4444": "destructive",
		"#b91c1c": "destructive",
		"#366bf1": "primary",
		"#2563eb": "primary",
		"#28a745": "success",
		"#16a34a": "success",
	},
	border: {
		"#cccccc": "input",
		"#ccc": "input",
		"#d1d5db": "input",
		"#cbd5e1": "input",
		"#ced4da": "input",
		"#e2e8f0": "border",
		"#e5e7eb": "border",
		"#dbeafe": "border",
		"#adb5bd": "border-strong",
		"#94a3b8": "border-strong",
		"#dc3545": "destructive",
		"#ef4444": "destructive",
		"#366bf1": "ring",
		"#3b82f6": "ring",
		"#2563eb": "ring",
	},
	ring: {
		"#366bf1": "ring",
		"#3b82f6": "ring",
		"#2563eb": "ring",
		"#dc3545": "destructive",
		"#ef4444": "destructive",
	},
};

function expandShortHex(hex) {
	const lower = hex.toLowerCase();
	if (/^#[0-9a-f]{3}$/.test(lower)) {
		return `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}`;
	}
	return lower;
}

function resolveHexToSemanticRole(propPrefix, rawHex, registry) {
	const hex = expandShortHex(rawHex);
	const ctxKey =
		propPrefix === "placeholder"
			? "text"
			: propPrefix === "outline"
				? "ring"
				: propPrefix;

	const ctxMap = CONTEXT_HEX_FALLBACK[ctxKey];
	if (ctxMap && ctxMap[hex]) {
		return ctxMap[hex];
	}

	const roles = registry.hexToRoles.get(hex);
	if (!roles || roles.length === 0) return null;

	const preferenceOrder =
		ctxKey === "bg"
			? [
					"card",
					"background",
					"popover",
					"surface-hover",
					"muted",
					"primary",
					"destructive-subtle",
					"destructive",
				]
			: ctxKey === "text"
				? [
						"foreground",
						"muted-foreground",
						"destructive",
						"primary",
						"card-foreground",
						"primary-foreground",
					]
				: ctxKey === "border"
					? ["input", "border", "border-strong", "destructive", "ring"]
					: ["ring", "destructive", "primary"];

	for (const candidate of preferenceOrder) {
		if (roles.includes(candidate)) return candidate;
	}
	return roles[0];
}

const TAILWIND_PALETTE_TO_SEMANTIC = {
	"bg-white": "bg-card",
	"bg-black": "bg-overlay",
	"bg-transparent": "bg-surface-transparent",
	"bg-slate-50": "bg-muted",
	"bg-gray-50": "bg-muted",
	"bg-zinc-50": "bg-muted",
	"bg-neutral-50": "bg-muted",
	"bg-slate-100": "bg-surface-hover",
	"bg-gray-100": "bg-surface-hover",
	"bg-zinc-100": "bg-surface-hover",
	"bg-neutral-100": "bg-surface-hover",
	"bg-blue-50": "bg-surface-selected",
	"bg-blue-600": "bg-primary",
	"bg-blue-500": "bg-primary",
	"bg-blue-700": "bg-primary-hover",
	"bg-red-50": "bg-destructive-subtle",
	"bg-red-500": "bg-destructive",
	"bg-red-600": "bg-destructive",
	"text-white": "text-primary-foreground",
	"text-black": "text-foreground",
	"text-slate-950": "text-foreground",
	"text-slate-900": "text-foreground",
	"text-gray-900": "text-foreground",
	"text-zinc-900": "text-foreground",
	"text-neutral-900": "text-foreground",
	"text-slate-700": "text-foreground",
	"text-gray-700": "text-foreground",
	"text-slate-500": "text-muted-foreground",
	"text-gray-500": "text-muted-foreground",
	"text-zinc-500": "text-muted-foreground",
	"text-neutral-500": "text-muted-foreground",
	"text-slate-400": "text-muted-foreground",
	"text-gray-400": "text-muted-foreground",
	"text-red-500": "text-destructive",
	"text-red-600": "text-destructive",
	"text-blue-600": "text-primary",
	"text-green-600": "text-success",
	"border-slate-200": "border-border",
	"border-gray-200": "border-border",
	"border-zinc-200": "border-border",
	"border-slate-300": "border-input",
	"border-gray-300": "border-input",
	"border-zinc-300": "border-input",
	"border-neutral-300": "border-input",
	"border-slate-400": "border-border-strong",
	"border-gray-400": "border-border-strong",
	"border-red-500": "border-destructive",
	"border-red-600": "border-destructive",
	"border-blue-500": "border-ring",
	"border-blue-600": "border-ring",
	"ring-blue-500": "ring-ring",
	"ring-blue-600": "ring-ring",
	"ring-red-500": "ring-destructive",
	"outline-blue-500": "outline-ring",
	"outline-blue-600": "outline-ring",
};

const PX_TO_TW_SPACE_STEP = {
	"0px": "0",
	"2px": "0.5",
	"4px": "1",
	"6px": "1.5",
	"8px": "2",
	"10px": "2.5",
	"12px": "3",
	"14px": "3.5",
	"16px": "4",
	"20px": "5",
	"24px": "6",
	"28px": "7",
	"32px": "8",
	"36px": "9",
	"40px": "10",
	"44px": "11",
	"48px": "12",
};

const PX_TO_TW_RADIUS = {
	"0px": "rounded-none",
	"2px": "rounded-xs",
	"4px": "rounded-sm",
	"6px": "rounded-md",
	"8px": "rounded-lg",
	"12px": "rounded-xl",
	"9999px": "rounded-full",
};

const PX_TO_TW_TEXT = {
	"12px": "text-xs",
	"0.75rem": "text-xs",
	"13px": "text-sm",
	"0.8125rem": "text-sm",
	"14px": "text-sm",
	"0.875rem": "text-sm",
	"16px": "text-base",
	"1rem": "text-base",
	"18px": "text-lg",
	"1.125rem": "text-lg",
};

function recordFix(autoFixes, rule, detail) {
	autoFixes.push({ rule, detail });
}

function recordManualTodo(manualTodo, category, detail) {
	if (!manualTodo.some((t) => t.category === category && t.detail === detail)) {
		manualTodo.push({ category, detail });
	}
}

function collectRawStats(files) {
	const stats = {
		fileCount: files.length,
		rawHexLiterals: 0,
		rawColorFunctions: 0,
		rawDimensionLiterals: 0,
		rawTailwindPaletteClasses: 0,
		asChildOccurrences: 0,
		forbiddenImports: [],
		forwardRefCount: 0,
		rawHtmlFormElements: 0,
	};

	const hexRe =
		/(?<![a-zA-Z0-9_-])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
	const fnRe =
		/\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color-mix)\s*\(/gi;
	const dimRe =
		/(?<![a-zA-Z0-9_$-])(\d+(?:\.\d+)?)(px|rem|em|ch|ex|pt|cm|mm|in|pc)\b/g;

	for (const { relPath, content } of files) {
		const stripped = content
			.replace(/\/\*[\s\S]*?\*\//g, "")
			.replace(/\/\/[^\n]*/g, "");
		stats.rawHexLiterals += [...stripped.matchAll(hexRe)].length;
		stats.rawColorFunctions += [...stripped.matchAll(fnRe)].length;
		for (const m of stripped.matchAll(dimRe)) {
			const val = Number(m[1]);
			const unit = m[2];
			if (val === 0 || (unit === "px" && val === 1)) continue;
			stats.rawDimensionLiterals += 1;
		}
		for (const paletteClass of Object.keys(TAILWIND_PALETTE_TO_SEMANTIC)) {
			const re = new RegExp(`(?<![a-zA-Z0-9-])${paletteClass}(?![a-zA-Z0-9-])`, "g");
			stats.rawTailwindPaletteClasses += [...stripped.matchAll(re)].length;
		}
		stats.asChildOccurrences += [...stripped.matchAll(/\basChild\b/g)].length;
		stats.forwardRefCount += [
			...stripped.matchAll(/\bforwardRef\b/g),
		].length;
		stats.rawHtmlFormElements += [
			...stripped.matchAll(/<(?:input|label|select|textarea)\b/g),
		].length;

		for (const imp of stripped.matchAll(/from\s+["']([^"']+)["']/g)) {
			const src = imp[1];
			if (
				src.startsWith("@radix-ui/") ||
				src === "cmdk" ||
				src.startsWith("@/components/") ||
				src === "@/lib/utils" ||
				src.startsWith("@subframe/") ||
				src === "@mui/base" ||
				src.startsWith("@mui/base/") ||
				src === "@base-ui-components/react"
			) {
				stats.forbiddenImports.push(`${relPath}: ${src}`);
			}
		}
	}

	return stats;
}

function rewriteTokensInSource(source, registry, autoFixes, manualTodo) {
	let out = source;

	// 1. Tailwind arbitrary hex utility: (variants:)?(bg|text|border|ring|outline|fill|stroke)-[#hex](/opacity)?
	const twHexRe =
		/((?:[a-z0-9-]+(?:\[[^\]]+\])?:)*)(bg|text|border|ring|outline|fill|stroke)-\[(#[0-9a-fA-F]{3,8})\](?:\/(\d+))?/g;
	out = out.replace(twHexRe, (full, variants, prop, hex, opacity) => {
		const role = resolveHexToSemanticRole(prop, hex, registry);
		if (!role) {
			recordManualTodo(
				manualTodo,
				"token-fidelity",
				`Unmapped arbitrary hex class "${full}" — map manually to a @platform/tokens semantic role.`,
			);
			return full;
		}
		const replacement = `${variants}${prop}-${role}${opacity ? `/${opacity}` : ""}`;
		recordFix(autoFixes, "token-hex-to-semantic", `${full} -> ${replacement}`);
		return replacement;
	});

	// 2. Tailwind placeholder:[#hex] or placeholder:text-[#hex]
	const twPlaceholderHexRe = /placeholder:text-\[(#[0-9a-fA-F]{3,8})\]/g;
	out = out.replace(twPlaceholderHexRe, (full, hex) => {
		const role = resolveHexToSemanticRole("text", hex, registry);
		if (!role) return full;
		const replacement = `placeholder:text-${role}`;
		recordFix(autoFixes, "token-hex-to-semantic", `${full} -> ${replacement}`);
		return replacement;
	});

	// 3. Raw Tailwind palette utilities -> @platform/tokens semantic utilities
	for (const [paletteClass, semanticClass] of Object.entries(
		TAILWIND_PALETTE_TO_SEMANTIC,
	)) {
		const re = new RegExp(
			`((?:[a-z0-9-]+(?:\\[[^\\]]+\\])?:)*)(?<![a-zA-Z0-9-])${paletteClass}(?![a-zA-Z0-9-])`,
			"g",
		);
		out = out.replace(re, (full, variants) => {
			const replacement = `${variants}${semanticClass}`;
			recordFix(
				autoFixes,
				"token-palette-to-semantic",
				`${full} -> ${replacement}`,
			);
			return replacement;
		});
	}

	// 4. Arbitrary dimension utilities -> standard Tailwind scale
	const twSpacingDimRe =
		/((?:[a-z0-9-]+:)*)(h|w|min-h|min-w|max-h|max-w|p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y)-\[(\d+(?:\.\d+)?px)\]/g;
	out = out.replace(twSpacingDimRe, (full, variants, prop, pxVal) => {
		const step = PX_TO_TW_SPACE_STEP[pxVal];
		if (!step) {
			recordManualTodo(
				manualTodo,
				"token-fidelity",
				`Unmapped arbitrary spacing class "${full}" — replace with Tailwind scale or semantic spacing token.`,
			);
			return full;
		}
		const replacement = `${variants}${prop}-${step}`;
		recordFix(
			autoFixes,
			"token-dimension-to-scale",
			`${full} -> ${replacement}`,
		);
		return replacement;
	});

	const twRadiusRe = /((?:[a-z0-9-]+:)*)rounded-\[(\d+px)\]/g;
	out = out.replace(twRadiusRe, (full, variants, pxVal) => {
		const mapped = PX_TO_TW_RADIUS[pxVal];
		if (!mapped) {
			recordManualTodo(
				manualTodo,
				"token-fidelity",
				`Unmapped arbitrary radius "${full}" — replace with rounded-sm/md/lg or var(--radius-control).`,
			);
			return full;
		}
		const replacement = `${variants}${mapped}`;
		recordFix(
			autoFixes,
			"token-dimension-to-scale",
			`${full} -> ${replacement}`,
		);
		return replacement;
	});

	const twTextDimRe =
		/((?:[a-z0-9-]+:)*)text-\[(\d+(?:\.\d+)?(?:px|rem))\]/g;
	out = out.replace(twTextDimRe, (full, variants, dimVal) => {
		const mapped = PX_TO_TW_TEXT[dimVal];
		if (!mapped) {
			recordManualTodo(
				manualTodo,
				"token-fidelity",
				`Unmapped arbitrary text size "${full}" — replace with text-xs/sm/base/lg.`,
			);
			return full;
		}
		const replacement = `${variants}${mapped}`;
		recordFix(
			autoFixes,
			"token-dimension-to-scale",
			`${full} -> ${replacement}`,
		);
		return replacement;
	});

	// 5. Inline CSS hex literals in string values (e.g. style={{ color: "#202020" }})
	const inlineHexRe = /(["'])(#[0-9a-fA-F]{3,8})\1/g;
	out = out.replace(inlineHexRe, (full, quote, hex) => {
		const role =
			resolveHexToSemanticRole("bg", hex, registry) ??
			resolveHexToSemanticRole("text", hex, registry);
		if (!role) return full;
		const replacement = `${quote}var(--${role})${quote}`;
		recordFix(
			autoFixes,
			"token-inline-hex-to-var",
			`${full} -> ${replacement}`,
		);
		return replacement;
	});

	// 6. Legacy --sem-* var names -> D1 shadcn names
	const legacySemMap = {
		"--sem-color-canvas": "--background",
		"--sem-color-surface": "--card",
		"--sem-color-subtle": "--muted",
		"--sem-color-fg-primary": "--foreground",
		"--sem-color-fg-secondary": "--muted-foreground",
		"--sem-color-accent-default": "--primary",
		"--sem-color-accent-hover": "--primary-hover",
		"--sem-color-border-default": "--border",
		"--sem-color-border-focus": "--ring",
		"--sem-color-danger-default": "--destructive",
		"--sem-color-danger-subtle": "--destructive-subtle",
	};
	for (const [legacyVar, d1Var] of Object.entries(legacySemMap)) {
		if (out.includes(legacyVar)) {
			out = out.replaceAll(legacyVar, d1Var);
			recordFix(
				autoFixes,
				"token-legacy-sem-to-d1",
				`${legacyVar} -> ${d1Var}`,
			);
		}
	}

	return out;
}

function transformImportsAndPrimitives(source, componentKebab, autoFixes, manualTodo) {
	let out = source;
	const usedBasePrimitives = new Set();
	let usesCx = false;
	let usesButtonBrick = false;

	let ast;
	try {
		ast = babelParser.parse(out, {
			sourceType: "module",
			plugins: ["typescript", "jsx"],
		});
	} catch (err) {
		recordManualTodo(
			manualTodo,
			"parse-error",
			`Babel parser could not parse source cleanly: ${err instanceof Error ? err.message : String(err)}`,
		);
		return {
			code: out,
			usedBasePrimitives: [...usedBasePrimitives],
			usesCx,
			usesButtonBrick,
		};
	}

	const importReplacements = [];
	for (const node of ast.program.body) {
		if (node.type !== "ImportDeclaration") continue;
		const src = node.source.value;
		const specNames = node.specifiers.map((s) =>
			s.type === "ImportSpecifier"
				? s.imported.name
				: s.type === "ImportDefaultSpecifier"
					? s.local.name
					: s.local.name,
		);

		if (src === "@radix-ui/react-slot") {
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: "",
				fix: `Removed ${src} (Slot replaced by Base UI render/useRender)`,
			});
		} else if (src === "@radix-ui/react-label") {
			usedBasePrimitives.add("Field");
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: "",
				fix: `Swapped ${src} -> @base-ui/react/field (BaseField.Label)`,
			});
		} else if (src === "@radix-ui/react-popover") {
			usedBasePrimitives.add("Popover");
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: "",
				fix: `Swapped ${src} -> @base-ui/react/popover (BasePopover)`,
			});
		} else if (src === "@radix-ui/react-select") {
			usedBasePrimitives.add("Select");
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: "",
				fix: `Swapped ${src} -> @base-ui/react/select (BaseSelect)`,
			});
		} else if (src.startsWith("@radix-ui/")) {
			recordManualTodo(
				manualTodo,
				"primitive-mismatch",
				`Radix import "${src}" (${specNames.join(", ")}) requires manual mapping to @base-ui/react.`,
			);
		} else if (src === "@/lib/utils") {
			usesCx = true;
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: "",
				fix: `Replaced ${src} (cn) -> local cx helper in ./${componentKebab}.styles`,
			});
		} else if (src === "@/components/ui/input") {
			usedBasePrimitives.add("Input");
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: "",
				fix: `Swapped ${src} -> @base-ui/react/input (BaseInput)`,
			});
		} else if (src === "@/components/ui/label") {
			usedBasePrimitives.add("Field");
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: "",
				fix: `Swapped ${src} -> @base-ui/react/field (BaseField.Label)`,
			});
		} else if (src === "@/components/ui/button") {
			usesButtonBrick = true;
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: `import { Button } from "@platform/ui";`,
				fix: `Swapped ${src} -> @platform/ui (Button)`,
			});
		} else if (src.startsWith("@/components/ui/")) {
			recordManualTodo(
				manualTodo,
				"primitive-mismatch",
				`Generic shadcn import "${src}" requires manual mapping to @base-ui/react or @platform/ui.`,
			);
		} else if (src === "cmdk") {
			usedBasePrimitives.add("Combobox");
			recordManualTodo(
				manualTodo,
				"primitive-mismatch",
				`cmdk import ("${specNames.join(", ")}") requires manual JSX migration to @base-ui/react/combobox parts.`,
			);
		} else if (src === "@mui/base" || src.startsWith("@mui/base/")) {
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: node.loc ? out.slice(node.start, node.end).replace("@mui/base", "@base-ui/react") : "",
				fix: `Upgraded deprecated ${src} -> @base-ui/react`,
			});
		} else if (src === "@base-ui-components/react" || src.startsWith("@base-ui-components/react/")) {
			importReplacements.push({
				start: node.start,
				end: node.end,
				text: out.slice(node.start, node.end).replace("@base-ui-components/react", "@base-ui/react"),
				fix: `Upgraded deprecated ${src} -> @base-ui/react`,
			});
		} else if (src.startsWith("@subframe/")) {
			recordManualTodo(
				manualTodo,
				"primitive-mismatch",
				`Proprietary Subframe import "${src}" must be replaced with @base-ui/react primitives.`,
			);
		} else if (src === "lucide-react") {
			recordManualTodo(
				manualTodo,
				"dependency",
				`External icon dependency "lucide-react" (${specNames.join(", ")}) — replace with inline SVG or installed icon utility.`,
			);
		}
	}

	// Apply import replacements bottom-up
	for (const rep of importReplacements.sort((a, b) => b.start - a.start)) {
		out = out.slice(0, rep.start) + rep.text + out.slice(rep.end);
		recordFix(autoFixes, "primitive-import-swap", rep.fix);
	}

	// Replace cn(...) calls with cx(...)
	if (usesCx && /\bcn\s*\(/.test(out)) {
		out = out.replace(/\bcn\s*\(/g, "cx(");
		recordFix(autoFixes, "utility-cn-to-cx", "Rewrote cn(...) calls to cx(...)");
	}

	// Unwrap React.forwardRef<TRef, TProps>((props, ref) => ...) if present
	const forwardRefRe =
		/React\.forwardRef<\s*([^,>]+)\s*,\s*([^>]+)\s*>\s*\(\s*\(\s*([^,)]+)\s*,\s*ref\s*\)\s*=>\s*\{/g;
	if (forwardRefRe.test(out)) {
		out = out.replace(
			forwardRefRe,
			(_m, _refType, propsType, propsParam) =>
				`(${propsParam}: ${propsType}): React.ReactElement {`,
		);
		// Also handle matching closing `});` if forwardRef wrapped a function body — warn if unbalanced
		recordFix(
			autoFixes,
			"react19-ref-prop",
			"Converted React.forwardRef signature toward React 19 ref-as-prop (verify closing parens if multiline)",
		);
	}

	// Strip asChild in TypeScript interfaces/types
	if (/\basChild\s*\??\s*:\s*boolean\b/.test(out)) {
		out = out.replace(
			/\basChild\s*\??\s*:\s*boolean(?:\s*\|\s*undefined)?\s*;?/g,
			'render?: BaseInputProps["render"] | undefined;',
		);
		recordFix(
			autoFixes,
			"strip-as-child",
			'Replaced "asChild?: boolean" prop with Base UI "render" prop',
		);
	}

	// Replace destructuring of asChild
	if (/\basChild\s*=\s*false\b/.test(out)) {
		out = out.replace(/\basChild\s*=\s*false\b/g, "render");
		recordFix(
			autoFixes,
			"strip-as-child",
			'Replaced "asChild = false" destructuring with "render"',
		);
	} else if (/\{[^}]*\basChild\b[^}]*\}/.test(out)) {
		out = out.replace(/(\{[^}]*)\basChild\b([^}]*\})/g, "$1render$2");
		recordFix(
			autoFixes,
			"strip-as-child",
			'Replaced "asChild" destructuring with "render"',
		);
	}

	// Remove `const Comp = asChild ? Slot : "input";` or `render ? Slot : "input"`
	const compAssignRe =
		/^\s*const\s+([A-Za-z0-9_]+)\s*=\s*(?:asChild|render)\s*\?\s*Slot\s*:\s*["']([a-z]+)["']\s*;?\s*$/gm;
	for (const m of [...out.matchAll(compAssignRe)]) {
		const compVar = m[1];
		const defaultTag = m[2];
		out = out.replace(m[0], "");
		if (defaultTag === "input") {
			usedBasePrimitives.add("Input");
			const openTagRe = new RegExp(`<${compVar}\\b`, "g");
			out = out.replace(openTagRe, `<BaseInput render={render}`);
			const closeTagRe = new RegExp(`</${compVar}>`, "g");
			out = out.replace(closeTagRe, `</BaseInput>`);
			recordFix(
				autoFixes,
				"strip-as-child",
				`Replaced "<${compVar}>" Slot polymorphism with "<BaseInput render={render}>"`,
			);
		} else {
			recordManualTodo(
				manualTodo,
				"strip-as-child",
				`Replaced Slot assignment for "<${defaultTag}>" — verify useRender wrapping for <${compVar}>.`,
			);
		}
	}

	// Replace inline JSX `<Tag asChild><Child ... /></Tag>` -> `<Tag render={<Child ... />} />`
	const inlineAsChildRe =
		/<([A-Za-z0-9_.]+)\b([^>]*?)\s+asChild(?:=\{true\})?\s*>\s*(<[A-Za-z0-9_.]+[^>]*\/>)\s*<\/\1>/g;
	out = out.replace(inlineAsChildRe, (full, tag, attrs, childEl) => {
		const replacement = `<${tag}${attrs} render={${childEl}} />`;
		recordFix(
			autoFixes,
			"strip-as-child",
			`Rewrote "${full.slice(0, 48)}..." -> render={...}`,
		);
		return replacement;
	});

	// Swap raw <input ... /> -> <BaseInput ... />
	if (/<input\b/.test(out)) {
		usedBasePrimitives.add("Input");
		out = out.replace(/<input\b/g, "<BaseInput");
		out = out.replace(/<\/input>/g, "</BaseInput>");
		recordFix(
			autoFixes,
			"primitive-swap-input",
			"Swapped native <input> -> <BaseInput> (@base-ui/react/input)",
		);
	}

	// Swap raw <label ...> -> <BaseField.Label ...> and wrap field anatomy if Field.Root is absent
	if (/<label\b/.test(out)) {
		usedBasePrimitives.add("Field");
		out = out.replace(/<label\b/g, "<BaseField.Label");
		out = out.replace(/<\/label>/g, "</BaseField.Label>");
		recordFix(
			autoFixes,
			"primitive-swap-label",
			"Swapped native <label> -> <BaseField.Label> (@base-ui/react/field)",
		);
	}

	// Clean any leftover htmlFor on BaseField.Label if Field.Root manages association, or keep valid
	// Note: BaseField.Label accepts htmlFor, so keeping htmlFor is valid if present.

	// If BaseField.Label is used without BaseField.Root, promote the outer field wrapper <div> to <BaseField.Root>
	if (
		usedBasePrimitives.has("Field") &&
		/<BaseField\.Label\b/.test(out) &&
		!/<BaseField\.Root\b/.test(out)
	) {
		const outerDivRe = /(return\s*\(\s*)<div\b([^>]*)>([\s\S]*)<\/div>(\s*\)\s*;)/;
		if (outerDivRe.test(out)) {
			out = out.replace(
				outerDivRe,
				"$1<BaseField.Root$2>$3</BaseField.Root>$4",
			);
			recordFix(
				autoFixes,
				"primitive-wrap-field-root",
				"Promoted outer field wrapper <div> -> <BaseField.Root> (@base-ui/react/field)",
			);
		}
	}

	// Any remaining `asChild` occurrence must be flagged
	if (/\basChild\b/.test(out)) {
		recordManualTodo(
			manualTodo,
			"strip-as-child",
			'Remaining "asChild" reference could not be automatically rewritten — convert manually to Base UI render/useRender.',
		);
	}

	// Clean up leading blank lines caused by removed imports
	out = out.replace(/^\s*\n+/g, "");

	return {
		code: out,
		usedBasePrimitives: [...usedBasePrimitives],
		usesCx,
		usesButtonBrick,
	};
}

/**
 * Extracts multi-line or single-line string-literal class recipes from `parts` into `styles.ts`
 * when simple `const FOO_CLASSES = "..."` or `Record<..., string>` constants are present,
 * and always provides `cx` + `get<Pascal>ClassName` in `<component>.styles.ts`.
 */
function extractStyleRecipes(code, pascalName, autoFixes) {
	const extractedConstants = [];
	let updatedCode = code;

	const styleConstRe =
		/(?:export\s+)?const\s+([A-Z][A-Z0-9_]*(?:CLASSES|STYLES|VARIANTS|SIZES))\s*(?::\s*[^=]+)?=\s*(`[^`]*`|"[^"]*"|\{[\s\S]*?\n\});/g;

	const matches = [...updatedCode.matchAll(styleConstRe)];
	for (const m of matches) {
		const fullStmt = m[0];
		const constName = m[1];
		// Skip if it references dynamic identifiers other than plain strings/arrays
		if (/\b(?:props|state|React|Base)\b/.test(fullStmt)) continue;
		const exportedStmt = fullStmt.startsWith("export ")
			? fullStmt
			: `export ${fullStmt}`;
		extractedConstants.push({ constName, stmt: exportedStmt });
		updatedCode = updatedCode.replace(fullStmt, "");
		recordFix(
			autoFixes,
			"layer-split-styles",
			`Moved ${constName} to L4 (${pascalName} styles)`,
		);
	}

	return {
		updatedCode: updatedCode.replace(/\n{3,}/g, "\n\n").trim(),
		extractedConstants,
	};
}

function buildBehaviorFile({ componentKebab, pascalName, tier, usedBasePrimitives }) {
	const lines = [
		"/**",
		` * @tier ${tier}`,
		` * L1 — ${pascalName} Behavior (\`@platform/ui\`)`,
		" *",
		" * Conformed headless behavior layer wrapping `@base-ui/react` primitives.",
		tier <= 2
			? ` * Tier ${tier} composite control: L2 (\`${componentKebab}.ports.ts\`) is intentionally ABSENT.`
			: ` * Tier ${tier} brick.`,
		" */",
		"",
	];

	const reExports = [];

	if (usedBasePrimitives.includes("Field")) {
		lines.push('import { Field as BaseField } from "@base-ui/react/field";');
		reExports.push("BaseField");
	}
	if (usedBasePrimitives.includes("Input")) {
		lines.push(
			'import { Input as BaseInput } from "@base-ui/react/input";',
		);
		lines.push(
			'import type { InputProps as BaseInputProps, InputState as BaseInputState } from "@base-ui/react/input";',
		);
		reExports.push("BaseInput");
	}
	if (usedBasePrimitives.includes("Combobox")) {
		lines.push(
			'import { Combobox as BaseCombobox } from "@base-ui/react/combobox";',
		);
		reExports.push("BaseCombobox");
	}
	if (usedBasePrimitives.includes("Popover")) {
		lines.push(
			'import { Popover as BasePopover } from "@base-ui/react/popover";',
		);
		reExports.push("BasePopover");
	}
	if (usedBasePrimitives.includes("Select")) {
		lines.push('import { Select as BaseSelect } from "@base-ui/react/select";');
		reExports.push("BaseSelect");
	}

	if (reExports.length > 0) {
		lines.push("");
		lines.push(`export { ${reExports.join(", ")} };`);
	}
	if (usedBasePrimitives.includes("Input")) {
		lines.push("export type { BaseInputProps, BaseInputState };");
	}

	lines.push("");
	lines.push(`export interface ${pascalName}BehaviorOptions {`);
	lines.push("\treadonly disabled?: boolean | undefined;");
	lines.push("\treadonly readOnly?: boolean | undefined;");
	lines.push("\treadonly required?: boolean | undefined;");
	lines.push("\treadonly invalid?: boolean | undefined;");
	lines.push("}");
	lines.push("");
	lines.push(`export function resolve${pascalName}BehaviorProps(`);
	lines.push(`\toptions: ${pascalName}BehaviorOptions = {},`);
	lines.push(") {");
	lines.push("\treturn {");
	lines.push("\t\tdisabled: Boolean(options.disabled),");
	lines.push("\t\treadOnly: Boolean(options.readOnly),");
	lines.push("\t\trequired: Boolean(options.required),");
	lines.push("\t\tinvalid: Boolean(options.invalid),");
	lines.push("\t};");
	lines.push("}");
	lines.push("");

	return lines.join("\n");
}

function buildStylesFile({ componentKebab, pascalName, tier, extractedConstants }) {
	const lines = [
		"/**",
		` * @tier ${tier}`,
		` * L4 — ${pascalName} Presentation & Token Styles (\`@platform/ui\`)`,
		" *",
		" * Strict D1 shadcn semantic `@theme inline` classes only — zero raw values.",
		" */",
		"",
		"export function cx(...parts: Array<string | false | null | undefined>): string {",
		'\treturn parts.filter(Boolean).join(" ");',
		"}",
		"",
	];

	for (const { stmt } of extractedConstants) {
		lines.push(stmt);
		lines.push("");
	}

	lines.push(`export interface ${pascalName}StyleOptions {`);
	lines.push("\treadonly className?: string | undefined;");
	lines.push("}");
	lines.push("");
	lines.push(
		`export function get${pascalName}ClassName(options: ${pascalName}StyleOptions = {}): string {`,
	);
	lines.push(
		`\treturn cx("flex flex-col gap-1.5 font-sans text-foreground", options.className);`,
	);
	lines.push("}");
	lines.push("");

	// Ensure unused var notice won't happen if componentKebab isn't referenced in file body
	void componentKebab;
	return lines.join("\n");
}

function buildPartsFile({
	componentKebab,
	pascalName,
	tier,
	bodyCode,
	usedBasePrimitives,
	usesCx,
	extractedConstants,
}) {
	const lines = [
		"/**",
		` * @tier ${tier}`,
		` * L3 — ${pascalName} Parts & Composition (\`@platform/ui\`)`,
		" *",
		" * Conformed to the four-layer contract: Base UI primitives + `render` polymorphism (no `asChild`).",
		" */",
		"",
	];

	// Collect existing import declarations from bodyCode and separate them cleanly
	let ast;
	const existingImports = [];
	let strippedBody = bodyCode;
	try {
		ast = babelParser.parse(bodyCode, {
			sourceType: "module",
			plugins: ["typescript", "jsx"],
		});
		const importNodes = ast.program.body.filter(
			(n) => n.type === "ImportDeclaration",
		);
		for (const node of importNodes.sort((a, b) => b.start - a.start)) {
			existingImports.unshift(bodyCode.slice(node.start, node.end));
			strippedBody =
				strippedBody.slice(0, node.start) + strippedBody.slice(node.end);
		}
	} catch {
		// Keep body as-is if parse fails
	}

	strippedBody = strippedBody.trim();

	// Keep non-duplicate existing imports
	const hasReactImport = existingImports.some((imp) =>
		/from\s+["']react["']/.test(imp),
	);
	const needsReactTypeImport =
		!hasReactImport && /\bReact\./.test(strippedBody);

	const behaviorImports = [];
	const behaviorTypeImports = [];
	if (usedBasePrimitives.includes("Field") && /\bBaseField\b/.test(strippedBody)) {
		behaviorImports.push("BaseField");
	}
	if (usedBasePrimitives.includes("Input") && /\bBaseInput\b/.test(strippedBody)) {
		behaviorImports.push("BaseInput");
	}
	if (/\bBaseInputProps\b/.test(strippedBody)) {
		behaviorTypeImports.push("type BaseInputProps");
	}
	if (usedBasePrimitives.includes("Combobox") && /\bBaseCombobox\b/.test(strippedBody)) {
		behaviorImports.push("BaseCombobox");
	}
	if (usedBasePrimitives.includes("Popover") && /\bBasePopover\b/.test(strippedBody)) {
		behaviorImports.push("BasePopover");
	}
	if (usedBasePrimitives.includes("Select") && /\bBaseSelect\b/.test(strippedBody)) {
		behaviorImports.push("BaseSelect");
	}

	const stylesImports = [];
	if (usesCx || /\bcx\s*\(/.test(strippedBody)) {
		stylesImports.push("cx");
	}
	for (const { constName } of extractedConstants) {
		if (new RegExp(`\\b${constName}\\b`).test(strippedBody)) {
			stylesImports.push(constName);
		}
	}

	// Build sorted import block
	const importBlock = [...existingImports];
	if (needsReactTypeImport) {
		importBlock.push('import type * as React from "react";');
	}
	if (behaviorImports.length > 0 || behaviorTypeImports.length > 0) {
		const allBehavior = [...behaviorImports, ...behaviorTypeImports].sort();
		importBlock.push(
			`import { ${allBehavior.join(", ")} } from "./${componentKebab}.behavior";`,
		);
	}
	if (stylesImports.length > 0) {
		const allStyles = [...new Set(stylesImports)].sort();
		importBlock.push(
			`import { ${allStyles.join(", ")} } from "./${componentKebab}.styles";`,
		);
	}

	lines.push(...importBlock);
	lines.push("");
	lines.push(strippedBody);
	lines.push("");

	return lines.join("\n");
}

function buildBarrelIndex({ componentKebab, pascalName, tier, partsCode, behaviorCode, stylesCode }) {
	const exportedFromParts = [];
	for (const m of partsCode.matchAll(
		/^export\s+(?:function|const)\s+([A-Za-z0-9_]+)/gm,
	)) {
		exportedFromParts.push(m[1]);
	}
	for (const m of partsCode.matchAll(
		/^export\s+(?:interface|type)\s+([A-Za-z0-9_]+)/gm,
	)) {
		exportedFromParts.push(`type ${m[1]}`);
	}

	const exportedFromBehavior = [];
	for (const m of behaviorCode.matchAll(
		/^export\s+\{\s*([^}]+)\s*\}/gm,
	)) {
		for (const item of m[1].split(",")) {
			const clean = item.trim();
			if (clean) exportedFromBehavior.push(clean);
		}
	}
	for (const m of behaviorCode.matchAll(
		/^export\s+type\s+\{\s*([^}]+)\s*\}/gm,
	)) {
		for (const item of m[1].split(",")) {
			const clean = item.trim();
			if (clean) exportedFromBehavior.push(`type ${clean}`);
		}
	}
	for (const m of behaviorCode.matchAll(
		/^export\s+function\s+([A-Za-z0-9_]+)/gm,
	)) {
		exportedFromBehavior.push(m[1]);
	}
	for (const m of behaviorCode.matchAll(
		/^export\s+interface\s+([A-Za-z0-9_]+)/gm,
	)) {
		exportedFromBehavior.push(`type ${m[1]}`);
	}

	const exportedFromStyles = [];
	for (const m of stylesCode.matchAll(
		/^export\s+(?:function|const)\s+([A-Za-z0-9_]+)/gm,
	)) {
		exportedFromStyles.push(m[1]);
	}
	for (const m of stylesCode.matchAll(
		/^export\s+interface\s+([A-Za-z0-9_]+)/gm,
	)) {
		exportedFromStyles.push(`type ${m[1]}`);
	}

	const lines = [
		"/**",
		` * @tier ${tier}`,
		` * ${pascalName} Public API (\`@platform/ui\`)`,
		" *",
		" * Four-layer folder template:",
		` * - L1: \`./${componentKebab}.behavior.ts\``,
		tier <= 2
			? ` * - L2: (intentionally ABSENT — Tier ${tier} component carries zero capability ports)`
			: ` * - L2: \`./${componentKebab}.ports.ts\``,
		` * - L3: \`./${componentKebab}.parts.tsx\``,
		` * - L4: \`./${componentKebab}.styles.ts\``,
		" */",
		"",
	];

	if (exportedFromBehavior.length > 0) {
		lines.push(
			`export {\n\t${[...new Set(exportedFromBehavior)].sort().join(",\n\t")},\n} from "./${componentKebab}.behavior";`,
		);
	}
	if (exportedFromParts.length > 0) {
		lines.push(
			`export {\n\t${[...new Set(exportedFromParts)].sort().join(",\n\t")},\n} from "./${componentKebab}.parts";`,
		);
	}
	if (exportedFromStyles.length > 0) {
		lines.push(
			`export {\n\t${[...new Set(exportedFromStyles)].sort().join(",\n\t")},\n} from "./${componentKebab}.styles";`,
		);
	}
	lines.push("");

	return lines.join("\n");
}

function parseArgs(argv) {
	const args = argv.slice(2);
	if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
		console.log(
			"Usage: node spike/conform.mjs <candidate> [--component <kebab>] [--tier <0..4>] [--input <dir>] [--output <dir>]",
		);
		process.exit(args.length === 0 ? 1 : 0);
	}

	const candidate = args[0];
	let component;
	let tier = 2;
	let inputDir;
	let outputDir;

	for (let i = 1; i < args.length; i++) {
		const flag = args[i];
		const val = args[i + 1];
		if (flag === "--component" && val) {
			component = toKebabCase(val);
			i += 1;
		} else if (flag === "--tier" && val) {
			tier = Number(val);
			i += 1;
		} else if (flag === "--input" && val) {
			inputDir = resolve(REPO_ROOT, val);
			i += 1;
		} else if (flag === "--output" && val) {
			outputDir = resolve(REPO_ROOT, val);
			i += 1;
		}
	}

	return { candidate, component, tier, inputDir, outputDir };
}

function main() {
	const opts = parseArgs(process.argv);
	const inputDir =
		opts.inputDir ?? resolve(REPO_ROOT, "spike/raw", opts.candidate);

	// Component scoping: if --input holds several component dirs, narrow to the one named.
	const scopedInput =
		opts.component &&
		statSync(resolve(inputDir, opts.component), { throwIfNoEntry: false })?.isDirectory()
			? resolve(inputDir, opts.component)
			: inputDir;

	const rawPaths = collectSourceFiles(scopedInput);
	if (rawPaths.length === 0) {
		console.error(`No source files found under ${relative(REPO_ROOT, scopedInput)}`);
		process.exit(1);
	}

	const files = rawPaths.map((fullPath) => ({
		fullPath,
		relPath: relative(REPO_ROOT, fullPath).replace(/\\/g, "/"),
		name: basename(fullPath),
		content: readFileSync(fullPath, "utf8"),
	}));

	// Fail fast if the input still spans more than one component directory.
	const componentDirs = new Set(
		files
			.map((f) => relative(scopedInput, f.fullPath).split(/[/\\]/))
			.filter((parts) => parts.length > 1)
			.map((parts) => parts[0]),
	);
	if (componentDirs.size > 1) {
		console.error(
			`conform: --input spans multiple components (${[...componentDirs].join(", ")}). ` +
				`Pass --component <kebab> or point --input at a single-component dir.`,
		);
		process.exit(1);
	}

	const primaryFile =
		files.find(
			(f) =>
				f.name.endsWith(".parts.tsx") ||
				(f.name.endsWith(".tsx") && !f.name.includes(".stories.") && !f.name.includes(".test.")),
		) ?? files[0];

	const componentKebab =
		opts.component ??
		toKebabCase(primaryFile.name.replace(/\.(parts|behavior|styles|ports)/, ""));
	const pascalName = toPascalCase(componentKebab);
	const outputDir =
		opts.outputDir ??
		resolve(REPO_ROOT, "spike/conformed", opts.candidate, componentKebab);

	const registry = loadTokenRegistry();
	const rawStats = collectRawStats(files);
	const autoFixes = [];
	const manualTodo = [];

	// Check if raw input already provides layered files or a single flat component
	const rawBehavior = files.find((f) => f.name.endsWith(".behavior.ts"));
	const rawStyles = files.find((f) => f.name.endsWith(".styles.ts"));
	const rawPorts = files.find(
		(f) => f.name.endsWith(".ports.ts") || f.name.endsWith(".ports.tsx"),
	);

	if (rawPorts && opts.tier <= 2) {
		recordFix(
			autoFixes,
			"empty-layer-enforced",
			`Omitted ${rawPorts.name} for Tier ${opts.tier} component (ports forbidden in Tiers 0–2)`,
		);
	} else if (!rawPorts && opts.tier <= 2) {
		recordFix(
			autoFixes,
			"empty-layer-enforced",
			`Enforced Tier ${opts.tier} four-layer layout with ${componentKebab}.ports.ts ABSENT`,
		);
	}

	let transformedPrimary = rewriteTokensInSource(
		primaryFile.content,
		registry,
		autoFixes,
		manualTodo,
	);
	const {
		code: primSwappedCode,
		usedBasePrimitives,
		usesCx,
		usesButtonBrick,
	} = transformImportsAndPrimitives(
		transformedPrimary,
		componentKebab,
		autoFixes,
		manualTodo,
	);
	void usesButtonBrick;

	const { updatedCode: partsBodyCode, extractedConstants } =
		extractStyleRecipes(primSwappedCode, pascalName, autoFixes);

	// Check any extra raw files for unmapped imports/ports
	for (const f of files) {
		if (f === primaryFile || f === rawPorts) continue;
		if (f.content.includes("@platform/ports") && opts.tier <= 2) {
			recordManualTodo(
				manualTodo,
				"tier-violation",
				`${f.relPath} imports @platform/ports which is forbidden in Tier ${opts.tier}.`,
			);
		}
	}

	// Also check if primary file itself retained @platform/ports in Tier <= 2
	if (partsBodyCode.includes("@platform/ports") && opts.tier <= 2) {
		recordManualTodo(
			manualTodo,
			"tier-violation",
			`Conformed ${componentKebab}.parts.tsx still imports @platform/ports (forbidden in Tier ${opts.tier}).`,
		);
	}

	// Build conformed files
	const behaviorCode = rawBehavior
		? `/**\n * @tier ${opts.tier}\n */\n${rewriteTokensInSource(rawBehavior.content, registry, autoFixes, manualTodo)}`
		: buildBehaviorFile({
				componentKebab,
				pascalName,
				tier: opts.tier,
				usedBasePrimitives,
			});

	const stylesCode = rawStyles
		? `/**\n * @tier ${opts.tier}\n */\n${rewriteTokensInSource(rawStyles.content, registry, autoFixes, manualTodo)}`
		: buildStylesFile({
				componentKebab,
				pascalName,
				tier: opts.tier,
				extractedConstants,
			});

	const partsCode = buildPartsFile({
		componentKebab,
		pascalName,
		tier: opts.tier,
		bodyCode: partsBodyCode,
		usedBasePrimitives,
		usesCx,
		extractedConstants,
	});

	const indexCode = buildBarrelIndex({
		componentKebab,
		pascalName,
		tier: opts.tier,
		partsCode,
		behaviorCode,
		stylesCode,
	});

	if (files.length === 1 && extname(primaryFile.name) !== "") {
		recordFix(
			autoFixes,
			"four-layer-scaffold",
			`Split flat ${primaryFile.name} -> ${componentKebab}.{behavior.ts,parts.tsx,styles.ts} + index.ts (@tier ${opts.tier})`,
		);
	}

	// Clean output dir and write conformed files
	if (existsSync(outputDir)) {
		rmSync(outputDir, { recursive: true, force: true });
	}
	mkdirSync(outputDir, { recursive: true });

	writeFileSync(resolve(outputDir, `${componentKebab}.behavior.ts`), behaviorCode, "utf8");
	writeFileSync(resolve(outputDir, `${componentKebab}.styles.ts`), stylesCode, "utf8");
	writeFileSync(resolve(outputDir, `${componentKebab}.parts.tsx`), partsCode, "utf8");
	writeFileSync(resolve(outputDir, "index.ts"), indexCode, "utf8");

	const manifest = {
		candidate: opts.candidate,
		component: componentKebab,
		tier: opts.tier,
		inputDir: relative(REPO_ROOT, inputDir).replace(/\\/g, "/"),
		outputDir: relative(REPO_ROOT, outputDir).replace(/\\/g, "/"),
		inputFiles: files.map((f) => f.relPath),
		rawStats,
		autoFixes,
		manualTodo,
	};

	writeFileSync(
		resolve(outputDir, "conform-manifest.json"),
		`${JSON.stringify(manifest, null, 2)}\n`,
		"utf8",
	);

	console.log(
		`Conformed "${opts.candidate}" -> ${manifest.outputDir} (Tier ${opts.tier})`,
	);
	console.log(`  Auto-fixes applied: ${autoFixes.length}`);
	console.log(`  Manual hand-shaping items flagged: ${manualTodo.length}`);
}

main();
