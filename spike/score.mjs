#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";

const SCRIPT_DIR = resolve(fileURLToPath(import.meta.url), "..");
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const TOKENS_CSS_PATH = resolve(REPO_ROOT, "packages/tokens/src/tokens.css");
const REPORTS_DIR = resolve(SCRIPT_DIR, "reports");

function loadBabelParser() {
	const compilerPkgPath = realpathSync(
		resolve(REPO_ROOT, "node_modules/babel-plugin-react-compiler/package.json"),
	);
	const req = createRequire(compilerPkgPath);
	return req("@babel/parser");
}

const babelParser = loadBabelParser();

const HEX_COLOR_RE =
	/(?<![a-zA-Z0-9_-])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const CSS_COLOR_FN_RE =
	/\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color-mix)\s*\(/gi;
const CSS_TRANSFORM_FN_RE =
	/\b(?:translate(?:3d|X|Y|Z)?|scale(?:3d|X|Y|Z)?|rotate(?:3d|X|Y|Z)?|skew(?:X|Y)?|matrix(?:3d)?|perspective)\([^()]*\)/gi;
const TW_TRANSFORM_ARBITRARY_RE =
	/(?:^|[\s"'`])(?:-?(?:translate|rotate|skew|scale)(?:-[xyz])?)-\[[^\]]+\]/gi;
const CSS_DIMENSION_RE =
	/(?<![a-zA-Z0-9_$-])(\d+(?:\.\d+)?)(px|rem|em|ch|ex|pt|cm|mm|in|pc)\b/g;

const RAW_TW_PALETTE_RE =
	/(?<![a-zA-Z0-9-])(?:bg|text|border|ring|outline|fill|stroke)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?![a-zA-Z0-9-])/g;

const DOMAIN_LEAK_RE =
	/\b(?:flows|collaborations|IntegrationFlow|CATALOGUE_[A-Z_]+|slaTargetMs|avgLatencyMs|throughputPerMin)\b|\/api\//g;

function stripCommentsPreserveLines(sourceText) {
	return sourceText
		.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, " "))
		.replace(/\/\/[^\n]*/g, "");
}

function loadSemanticThemeTokens() {
	const css = readFileSync(TOKENS_CSS_PATH, "utf8");
	const themeBlock = /@theme inline\s*\{([\s\S]*?)\}/m.exec(css)?.[1] ?? "";
	const colorTokens = new Set();
	const shadowTokens = new Set();
	const spacingTokens = new Set();
	const fontTokens = new Set();

	for (const m of themeBlock.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)) {
		const prop = m[1];
		if (prop.startsWith("--color-")) colorTokens.add(prop.slice("--color-".length));
		else if (prop.startsWith("--shadow-")) shadowTokens.add(prop.slice("--shadow-".length));
		else if (prop.startsWith("--spacing-")) spacingTokens.add(prop.slice("--spacing-".length));
		else if (prop.startsWith("--font-")) fontTokens.add(prop.slice("--font-".length));
	}

	return { colorTokens, shadowTokens, spacingTokens, fontTokens };
}

function parseArgs(argv) {
	const args = argv.slice(2);
	if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
		console.log(
			"Usage: node spike/score.mjs <candidate> [--component <kebab>] [--tier <0..4>] [--dir <path>] [--skip-verify] [--json]",
		);
		process.exit(args.length === 0 ? 1 : 0);
	}

	const candidate = args[0];
	let component;
	let tier;
	let customDir;
	let skipVerify = false;
	let jsonOut = false;

	for (let i = 1; i < args.length; i++) {
		const flag = args[i];
		const val = args[i + 1];
		if (flag === "--component" && val) {
			component = val;
			i += 1;
		} else if (flag === "--tier" && val) {
			tier = Number(val);
			i += 1;
		} else if (flag === "--dir" && val) {
			customDir = resolve(REPO_ROOT, val);
			i += 1;
		} else if (flag === "--skip-verify") {
			skipVerify = true;
		} else if (flag === "--json") {
			jsonOut = true;
		}
	}

	return { candidate, component, tier, customDir, skipVerify, jsonOut };
}

function resolveConformedDir({ candidate, component, customDir }) {
	if (customDir) {
		return {
			dir: customDir,
			component: component ?? basename(customDir),
		};
	}

	const candidateRoot = resolve(SCRIPT_DIR, "conformed", candidate);
	if (!existsSync(candidateRoot)) {
		console.error(
			`Conformed directory not found: ${relative(REPO_ROOT, candidateRoot)}. Run spike/conform.mjs first.`,
		);
		process.exit(1);
	}

	if (component) {
		return {
			dir: resolve(candidateRoot, component),
			component,
		};
	}

	const subdirs = readdirSync(candidateRoot, { withFileTypes: true }).filter(
		(d) => d.isDirectory(),
	);
	if (subdirs.length === 0) {
		console.error(
			`No component subdirectory found under ${relative(REPO_ROOT, candidateRoot)}.`,
		);
		process.exit(1);
	}

	return {
		dir: resolve(candidateRoot, subdirs[0].name),
		component: subdirs[0].name,
	};
}

function checkFourLayerStructure(dir, component, tier, files) {
	const errors = [];
	const fileNames = new Set(files.map((f) => f.name));
	const expected = [
		`${component}.behavior.ts`,
		`${component}.parts.tsx`,
		`${component}.styles.ts`,
		"index.ts",
	];

	for (const reqFile of expected) {
		if (!fileNames.has(reqFile)) {
			errors.push(`Missing required four-layer file: ${reqFile}`);
		}
	}

	if (tier <= 2) {
		for (const f of files) {
			if (
				(f.name.endsWith(".ports.ts") || f.name.endsWith(".ports.tsx")) &&
				f.content.trim().length > 0
			) {
				errors.push(
					`Tier ${tier} component must NOT populate ${f.name} (empty layers allowed).`,
				);
			}
		}
	}

	for (const f of files) {
		const tierMatch = f.content.match(/@tier\s+([0-4])\b/);
		if (!tierMatch) {
			errors.push(`${f.name}: missing @tier ${tier} JSDoc declaration.`);
		} else if (Number(tierMatch[1]) !== tier) {
			errors.push(
				`${f.name}: declared @tier ${tierMatch[1]} does not match expected tier ${tier}.`,
			);
		}

		const stripped = stripCommentsPreserveLines(f.content);
		for (const m of stripped.matchAll(DOMAIN_LEAK_RE)) {
			errors.push(
				`${f.name}: business-logic/domain reference "${m[0]}" forbidden in @platform/ui.`,
			);
		}
	}

	return {
		passed: errors.length === 0,
		errors,
	};
}

async function runPhase2EslintGuard(component, files) {
	const eslint = new ESLint({ cwd: REPO_ROOT });
	const errors = [];
	const warnings = [];

	for (const f of files) {
		// Map into packages/ui-core/src/<component>/<file> so platform-arch/no-ports-in-leaf-tiers
		// and react-compiler/react-compiler evaluate the exact production guard rules.
		const virtualPath = resolve(
			REPO_ROOT,
			"packages/ui-core/src",
			component,
			f.name,
		);
		const [res] = await eslint.lintText(f.content, { filePath: virtualPath });
		for (const msg of res.messages) {
			const entry = {
				file: f.name,
				ruleId: msg.ruleId ?? "eslint",
				line: msg.line ?? 0,
				column: msg.column ?? 0,
				message: msg.message,
			};
			if (msg.severity === 2) {
				errors.push(entry);
			} else {
				warnings.push(entry);
			}
		}
	}

	return {
		passed: errors.length === 0,
		errors,
		warnings,
	};
}

function checkTokenFidelity(files, themeTokens) {
	const violations = [];
	const semanticTokensUsed = new Set();

	for (const f of files) {
		const stripped = stripCommentsPreserveLines(f.content);
		const lines = stripped.split("\n");

		lines.forEach((line, idx) => {
			const lineNo = idx + 1;
			for (const m of line.matchAll(HEX_COLOR_RE)) {
				violations.push(
					`${f.name}:${lineNo}: raw hex color "${m[0]}"`,
				);
			}
			for (const m of line.matchAll(CSS_COLOR_FN_RE)) {
				violations.push(
					`${f.name}:${lineNo}: raw CSS color function "${m[0]}"`,
				);
			}
			const dimLine = line
				.replace(CSS_TRANSFORM_FN_RE, " ")
				.replace(TW_TRANSFORM_ARBITRARY_RE, " ");
			for (const m of dimLine.matchAll(CSS_DIMENSION_RE)) {
				const numVal = Number(m[1]);
				const unit = m[2];
				if (numVal === 0 || (unit === "px" && numVal === 1)) continue;
				violations.push(
					`${f.name}:${lineNo}: raw dimension literal "${m[0]}"`,
				);
			}
			for (const m of line.matchAll(RAW_TW_PALETTE_RE)) {
				violations.push(
					`${f.name}:${lineNo}: raw Tailwind palette utility "${m[0]}" (use @platform/tokens semantic role)`,
				);
			}
			if (line.includes("--sem-")) {
				violations.push(
					`${f.name}:${lineNo}: legacy "--sem-*" variable forbidden under D1`,
				);
			}
			if (line.includes("--prim-")) {
				violations.push(
					`${f.name}:${lineNo}: Tier-1 "--prim-*" variable forbidden in UI components`,
				);
			}
		});

		for (const colorName of themeTokens.colorTokens) {
			const re = new RegExp(
				`(?:bg|text|border|ring|outline|fill|stroke)-${colorName}(?![a-z0-9-])`,
				"g",
			);
			for (const m of stripped.matchAll(re)) {
				semanticTokensUsed.add(m[0]);
			}
		}
		for (const shadowName of themeTokens.shadowTokens) {
			const re = new RegExp(`shadow-${shadowName}(?![a-z0-9-])`, "g");
			for (const m of stripped.matchAll(re)) {
				semanticTokensUsed.add(m[0]);
			}
		}
	}

	return {
		passed: violations.length === 0,
		violations,
		semanticTokensUsed: [...semanticTokensUsed].sort(),
	};
}

function checkPrimitives(files) {
	const baseUiSubpaths = new Set();
	const platformUiUsed = new Set();
	const forbiddenPackages = [];
	const rawHtmlElements = [];
	let asChildCount = 0;

	for (const f of files) {
		let ast;
		try {
			ast = babelParser.parse(f.content, {
				sourceType: "module",
				plugins: ["typescript", "jsx"],
			});
		} catch (err) {
			forbiddenPackages.push(
				`${f.name}: parse error (${err instanceof Error ? err.message : String(err)})`,
			);
			continue;
		}

		for (const node of ast.program.body) {
			if (node.type !== "ImportDeclaration") continue;
			const src = node.source.value;
			if (src.startsWith("@base-ui/react/")) {
				baseUiSubpaths.add(src);
			} else if (src === "@platform/ui") {
				for (const s of node.specifiers) {
					if (s.type === "ImportSpecifier") {
						platformUiUsed.add(s.imported.name);
					}
				}
			} else if (
				src.startsWith("@radix-ui/") ||
				src === "cmdk" ||
				src.startsWith("@subframe/") ||
				src === "@mui/base" ||
				src.startsWith("@mui/base/") ||
				src === "@base-ui-components/react" ||
				src.startsWith("@/components/ui/") ||
				src === "@/lib/utils"
			) {
				forbiddenPackages.push(`${f.name}: ${src}`);
			}
		}

		const stripped = stripCommentsPreserveLines(f.content);
		for (const _m of stripped.matchAll(/\basChild\b/g)) {
			asChildCount += 1;
		}
		for (const m of stripped.matchAll(/<(input|select|textarea|label)\b/g)) {
			rawHtmlElements.push(`${f.name}: <${m[1]}>`);
		}
	}

	let status = "MATCH (Base UI)";
	if (forbiddenPackages.length > 0 || asChildCount > 0) {
		status = "MISMATCH";
	} else if (baseUiSubpaths.size === 0 || rawHtmlElements.length > 0) {
		status = "PARTIAL";
	}

	return {
		status,
		passed: status === "MATCH (Base UI)",
		baseUiSubpaths: [...baseUiSubpaths].sort(),
		platformUiUsed: [...platformUiUsed].sort(),
		forbiddenPackages,
		rawHtmlElements,
		asChildCount,
	};
}

function runBiomeOnCandidate(dir) {
	const tmpDir = mkdtempSync(resolve(tmpdir(), "spike-biome-"));
	try {
		const rootBiome = JSON.parse(
			readFileSync(resolve(REPO_ROOT, "biome.json"), "utf8"),
		);
		rootBiome.files = {
			...(rootBiome.files ?? {}),
			includes: ["**/*"],
		};
		const tmpBiomePath = resolve(tmpDir, "biome.json");
		writeFileSync(tmpBiomePath, JSON.stringify(rootBiome), "utf8");

		const res = spawnSync(
			"pnpm",
			["exec", "biome", "lint", `--config-path=${tmpBiomePath}`, dir],
			{
				cwd: REPO_ROOT,
				encoding: "utf8",
			},
		);
		const output = `${res.stdout ?? ""}\n${res.stderr ?? ""}`.trim();
		const missingNative = output.includes("Cannot find module '@biomejs/cli-");
		if (missingNative) {
			return {
				passed: false,
				environmentError:
					"Native Biome binary unavailable on host. Run inside devcontainer: devcontainer exec --workspace-folder . node spike/score.mjs <candidate>",
				output,
			};
		}
		return {
			passed: res.status === 0,
			environmentError: null,
			output,
		};
	} finally {
		rmSync(tmpDir, { recursive: true, force: true });
	}
}

function runMiseVerify(relConformedDir) {
	const startedAt = Date.now();
	const res = spawnSync("mise", ["run", "verify"], {
		cwd: REPO_ROOT,
		encoding: "utf8",
	});
	const durationMs = Date.now() - startedAt;
	const combined = `${res.stdout ?? ""}\n${res.stderr ?? ""}`.trim();

	const missingNative =
		combined.includes("Cannot find module '@biomejs/cli-") ||
		combined.includes("Unable to resolve @typescript/typescript-") ||
		combined.includes("Cannot find native binding");

	if (res.error?.code === "ENOENT" || missingNative) {
		return {
			ran: true,
			passed: false,
			durationMs,
			environmentError:
				"mise/native toolchain unavailable on host. Run inside devcontainer: devcontainer exec --workspace-folder . node spike/score.mjs <candidate>",
			candidateTypeErrors: [],
			outputTail: combined.split("\n").slice(-20).join("\n"),
		};
	}

	const candidateTypeErrors = combined
		.split("\n")
		.filter((line) => line.includes(relConformedDir));

	return {
		ran: true,
		passed: res.status === 0,
		durationMs,
		environmentError: null,
		candidateTypeErrors,
		outputTail: combined.split("\n").slice(-20).join("\n"),
	};
}

function classifyEffort(itemCount) {
	if (itemCount === 0) return "Zero-touch (0 items)";
	if (itemCount <= 3) return `Low (${itemCount} item${itemCount === 1 ? "" : "s"})`;
	if (itemCount <= 10) return `Medium (${itemCount} items)`;
	return `High (${itemCount} items)`;
}

function formatMarkdownReport(report) {
	const lines = [];
	lines.push(
		`# Conformance Report — \`${report.candidate}\` (\`${report.component}\`, Tier ${report.tier})`,
	);
	lines.push("");
	lines.push(
		`**Overall Result:** ${report.passed ? "PASS" : "FAIL"} · **Conformance Effort:** ${report.conformanceEffort.rating} (${report.conformanceEffort.remainingHandShapingCount} hand-shaping item(s))`,
	);
	lines.push(`**Conformed Dir:** \`${report.conformedDir}\``);
	lines.push("");
	lines.push("## Summary Scorecard");
	lines.push("");
	lines.push("| Gate / Criterion | Status | Detail |");
	lines.push("|---|---|---|");
	lines.push(
		`| **Four-layer + tier structure** | ${report.structure.passed ? "PASS" : "FAIL"} | ${report.structure.passed ? `L1/L3/L4 + barrel present; L2 ports absent (Tier ${report.tier})` : `${report.structure.errors.length} error(s)`} |`,
	);
	lines.push(
		`| **Phase 2 tier/ports + React Compiler ESLint** | ${report.eslint.passed ? "PASS" : "FAIL"} | ${report.eslint.errors.length} error(s), ${report.eslint.warnings.length} warning(s) |`,
	);
	lines.push(
		`| **Token fidelity** | ${report.tokenFidelity.passed ? "PASS" : "FAIL"} | ${report.tokenFidelity.violations.length} raw violation(s); ${report.tokenFidelity.semanticTokensUsed.length} semantic token utility/ies used |`,
	);
	lines.push(
		`| **Primitive match** | ${report.primitives.status} | Base UI: ${report.primitives.baseUiSubpaths.join(", ") || "none"} |`,
	);
	lines.push(
		`| **Biome lint (candidate)** | ${report.biome.passed ? "PASS" : "FAIL"} | ${report.biome.environmentError ? "env error" : report.biome.passed ? "0 errors" : "lint violations"} |`,
	);
	lines.push(
		`| **Repo \`mise run verify\`** | ${report.verify.ran ? (report.verify.passed ? "PASS" : "FAIL") : "SKIPPED"} | ${report.verify.ran ? `${(report.verify.durationMs / 1000).toFixed(2)}s (lint + typecheck + vitest)` : "--skip-verify passed"} |`,
	);
	lines.push("");

	if (report.manifest) {
		lines.push("## Raw Baseline vs. Codemod Auto-Fixes");
		lines.push("");
		const rs = report.manifest.rawStats;
		lines.push(
			`- **Raw input (${rs.fileCount} file(s)):** ${rs.rawHexLiterals} raw hex(es), ${rs.rawDimensionLiterals} raw dimension(s), ${rs.rawTailwindPaletteClasses} raw Tailwind palette class(es), ${rs.asChildOccurrences} \`asChild\`, ${rs.rawHtmlFormElements} raw HTML form tag(s), ${rs.forbiddenImports.length} forbidden import(s)`,
		);
		lines.push(
			`- **Codemod auto-fixed (${report.manifest.autoFixes.length} action(s)):**`,
		);
		for (const fix of report.manifest.autoFixes) {
			lines.push(`  - \`[${fix.rule}]\` ${fix.detail}`);
		}
		lines.push("");
	}

	lines.push("## Remaining Hand-Shaping Required (Conformance Effort)");
	lines.push("");
	if (report.conformanceEffort.items.length === 0) {
		lines.push("- None — 0 hand-shaping items remain.");
	} else {
		for (const item of report.conformanceEffort.items) {
			lines.push(`- ${item}`);
		}
	}
	lines.push("");

	lines.push("## Token & Primitive Details");
	lines.push("");
	lines.push(
		`- **Semantic \`@platform/tokens\` used:** ${report.tokenFidelity.semanticTokensUsed.map((t) => `\`${t}\``).join(", ") || "none"}`,
	);
	lines.push(
		`- **\`@base-ui/react\` subpaths:** ${report.primitives.baseUiSubpaths.map((p) => `\`${p}\``).join(", ") || "none"}`,
	);
	if (report.primitives.platformUiUsed.length > 0) {
		lines.push(
			`- **Reused \`@platform/ui\` bricks:** ${report.primitives.platformUiUsed.map((p) => `\`${p}\``).join(", ")}`,
		);
	}
	if (report.tokenFidelity.violations.length > 0) {
		lines.push("- **Token violations:**");
		for (const v of report.tokenFidelity.violations) {
			lines.push(`  - ${v}`);
		}
	}
	if (report.eslint.errors.length > 0) {
		lines.push("- **ESLint errors:**");
		for (const e of report.eslint.errors) {
			lines.push(`  - \`${e.file}:${e.line}\` [${e.ruleId}] ${e.message}`);
		}
	}
	if (report.verify.candidateTypeErrors.length > 0) {
		lines.push("- **TypeScript errors in candidate:**");
		for (const err of report.verify.candidateTypeErrors) {
			lines.push(`  - ${err}`);
		}
	}
	lines.push("");

	lines.push("## Notes");
	lines.push("");
	for (const note of report.notes) {
		lines.push(`- ${note}`);
	}
	lines.push("");

	return lines.join("\n");
}

async function main() {
	const opts = parseArgs(process.argv);
	const { dir, component } = resolveConformedDir(opts);
	const relConformedDir = relative(REPO_ROOT, dir).replace(/\\/g, "/");

	const manifestPath = resolve(dir, "conform-manifest.json");
	const manifest = existsSync(manifestPath)
		? JSON.parse(readFileSync(manifestPath, "utf8"))
		: null;
	const tier = opts.tier ?? manifest?.tier ?? 2;

	const sourceNames = readdirSync(dir)
		.filter((name) => /\.(ts|tsx)$/.test(name))
		.sort();
	const files = sourceNames.map((name) => ({
		name,
		fullPath: resolve(dir, name),
		content: readFileSync(resolve(dir, name), "utf8"),
	}));

	const themeTokens = loadSemanticThemeTokens();
	const structure = checkFourLayerStructure(dir, component, tier, files);
	const eslint = await runPhase2EslintGuard(component, files);
	const tokenFidelity = checkTokenFidelity(files, themeTokens);
	const primitives = checkPrimitives(files);
	const biome = runBiomeOnCandidate(dir);
	const verify = opts.skipVerify
		? {
				ran: false,
				passed: true,
				durationMs: 0,
				environmentError: null,
				candidateTypeErrors: [],
				outputTail: "",
			}
		: runMiseVerify(relConformedDir);

	const handShapingItems = [];
	for (const todo of manifest?.manualTodo ?? []) {
		handShapingItems.push(`[codemod:${todo.category}] ${todo.detail}`);
	}
	for (const err of structure.errors) {
		handShapingItems.push(`[structure] ${err}`);
	}
	for (const err of eslint.errors) {
		handShapingItems.push(
			`[eslint:${err.ruleId}] ${err.file}:${err.line} ${err.message}`,
		);
	}
	for (const v of tokenFidelity.violations) {
		handShapingItems.push(`[token] ${v}`);
	}
	for (const pkg of primitives.forbiddenPackages) {
		handShapingItems.push(`[primitive] Forbidden package: ${pkg}`);
	}
	for (const rawEl of primitives.rawHtmlElements) {
		handShapingItems.push(`[primitive] Unwrapped HTML element: ${rawEl}`);
	}
	if (primitives.asChildCount > 0) {
		handShapingItems.push(
			`[primitive] ${primitives.asChildCount} remaining asChild occurrence(s)`,
		);
	}
	if (!biome.passed) {
		handShapingItems.push(
			biome.environmentError
				? `[env] ${biome.environmentError}`
				: `[biome] Biome lint failed in ${relConformedDir}`,
		);
	}
	for (const tsErr of verify.candidateTypeErrors) {
		handShapingItems.push(`[tsc] ${tsErr}`);
	}
	if (verify.ran && !verify.passed && verify.candidateTypeErrors.length === 0) {
		handShapingItems.push(
			verify.environmentError
				? `[env] ${verify.environmentError}`
				: "[verify] mise run verify failed",
		);
	}

	const passed =
		structure.passed &&
		eslint.passed &&
		tokenFidelity.passed &&
		primitives.passed &&
		biome.passed &&
		verify.passed &&
		(manifest?.manualTodo?.length ?? 0) === 0;

	const notes = [];
	if (passed) {
		notes.push(
			`All automated conformance gates passed for ${component} (Tier ${tier}) with zero remaining hand-shaping.`,
		);
	} else {
		notes.push(
			`Conformance failed with ${handShapingItems.length} item(s) requiring hand-shaping or fixes.`,
		);
	}
	if (opts.skipVerify) {
		notes.push("`mise run verify` was skipped via --skip-verify.");
	}

	const report = {
		candidate: opts.candidate,
		component,
		tier,
		conformedDir: relConformedDir,
		passed,
		structure,
		eslint,
		tokenFidelity,
		primitives,
		biome,
		verify,
		manifest,
		conformanceEffort: {
			remainingHandShapingCount: handShapingItems.length,
			rating: classifyEffort(handShapingItems.length),
			items: handShapingItems,
		},
		notes,
	};

	mkdirSync(REPORTS_DIR, { recursive: true });
	const mdPath = resolve(REPORTS_DIR, `${opts.candidate}-${component}.md`);
	const jsonPath = resolve(REPORTS_DIR, `${opts.candidate}-${component}.json`);
	const mdText = formatMarkdownReport(report);
	writeFileSync(mdPath, mdText, "utf8");
	writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

	if (opts.jsonOut) {
		console.log(JSON.stringify(report, null, 2));
	} else {
		console.log(mdText);
		console.log(
			`Saved reports: ${relative(REPO_ROOT, mdPath)} & ${relative(REPO_ROOT, jsonPath)}`,
		);
	}

	process.exit(passed ? 0 : 1);
}

main();
