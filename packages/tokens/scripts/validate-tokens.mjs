import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { TAILWIND_THEME_MAP } from "../style-dictionary.config.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_DIR = resolve(SCRIPT_DIR, "..");
const REPO_ROOT = resolve(PACKAGE_DIR, "../..");
const TOKENS_DIR = resolve(PACKAGE_DIR, "tokens");
const TOKENS_CSS_PATH = resolve(PACKAGE_DIR, "src/tokens.css");
const UI_CORE_SRC_DIR = resolve(REPO_ROOT, "packages/ui-core/src");

const DTCG_RESERVED_KEYS = new Set([
	"$value",
	"$type",
	"$description",
	"$extensions",
	"$deprecated",
	"$schema",
	"$root",
]);

const DTCG_VALID_TYPES = new Set([
	"color",
	"dimension",
	"fontFamily",
	"fontWeight",
	"duration",
	"cubicBezier",
	"number",
	"strokeStyle",
	"border",
	"transition",
	"shadow",
	"gradient",
	"typography",
]);

const FONT_WEIGHT_KEYWORDS = new Set([
	"thin",
	"hairline",
	"extra-light",
	"ultra-light",
	"light",
	"normal",
	"regular",
	"book",
	"medium",
	"semi-bold",
	"demi-bold",
	"bold",
	"extra-bold",
	"ultra-bold",
	"black",
	"heavy",
	"extra-black",
	"ultra-black",
]);

const MODE_SEMANTIC_FILES = new Map([
	["semantic/color.dark.tokens.json", "dark"],
	["semantic/density.compact.tokens.json", "compact"],
	["semantic/density.comfortable.tokens.json", "comfortable"],
]);

const REQUIRED_D1_SHADCN_ROLES = [
	"background",
	"foreground",
	"card",
	"card-foreground",
	"popover",
	"popover-foreground",
	"primary",
	"primary-foreground",
	"secondary",
	"secondary-foreground",
	"muted",
	"muted-foreground",
	"accent",
	"accent-foreground",
	"destructive",
	"destructive-foreground",
	"border",
	"input",
	"ring",
	"success",
	"success-foreground",
	"warning",
	"warning-foreground",
	"info",
	"info-foreground",
];

const HEX_COLOR_RE =
	/(?<![a-zA-Z0-9_-])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const CSS_COLOR_FN_RE =
	/\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color-mix)\s*\(/gi;
const CSS_TRANSFORM_FN_RE =
	/\b(?:translate(?:3d|X|Y|Z)?|scale(?:3d|X|Y|Z)?|rotate(?:3d|X|Y|Z)?|skew(?:X|Y)?|matrix(?:3d)?|perspective)\([^()]*\)/gi;
const TW_TRANSFORM_ARBITRARY_RE =
	/(?:^|[\s"'`])(?:-?(?:translate|rotate|skew|scale)(?:-[xyz])?)-\[[^\]]+\]/gi;
// Design-scale units only (viewport vw/vh/etc. and % are exempt)
const CSS_DIMENSION_RE =
	/(?<![a-zA-Z0-9_$-])(\d+(?:\.\d+)?)(px|rem|em|ch|ex|pt|cm|mm|in|pc)\b/g;

function isPlainObject(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function collectFilesRecursive(dirPath, predicate) {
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
			results.push(...collectFilesRecursive(fullPath, predicate));
		} else if (entry.isFile() && predicate(fullPath, entry.name)) {
			results.push(fullPath);
		}
	}
	return results;
}

function stripCommentsPreserveLines(sourceText) {
	return sourceText
		.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, " "))
		.replace(/\/\/[^\n]*/g, "");
}

function extractExactAliasTarget(value) {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	const match = /^\{([^{}]+)\}$/.exec(trimmed);
	return match?.[1] ?? null;
}

function findAliasReferences(value) {
	const refs = [];
	if (typeof value === "string") {
		for (const match of value.matchAll(/\{([^{}]+)\}/g)) {
			if (match[1]) {
				refs.push(match[1]);
			}
		}
		return refs;
	}
	if (Array.isArray(value)) {
		for (const item of value) {
			refs.push(...findAliasReferences(item));
		}
		return refs;
	}
	if (isPlainObject(value)) {
		for (const entryVal of Object.values(value)) {
			refs.push(...findAliasReferences(entryVal));
		}
	}
	return refs;
}

function hasMalformedBraces(str) {
	let depth = 0;
	for (let i = 0; i < str.length; i++) {
		const ch = str[i];
		if (ch === "{") {
			depth += 1;
			if (depth > 1) return true;
		} else if (ch === "}") {
			depth -= 1;
			if (depth < 0) return true;
		}
	}
	if (depth !== 0) return true;

	for (const match of str.matchAll(/\{([^{}]*)\}/g)) {
		const inner = match[1] ?? "";
		if (
			inner.length === 0 ||
			inner.startsWith(".") ||
			inner.endsWith(".") ||
			inner.includes("..") ||
			/\s/.test(inner)
		) {
			return true;
		}
	}
	return false;
}

function validateLiteralValueByType(type, value) {
	switch (type) {
		case "color": {
			if (typeof value === "string") {
				const trimmed = value.trim();
				if (trimmed === "transparent") return null;
				if (/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
					return null;
				}
				if (
					/^(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color)\([^()]+\)$/i.test(
						trimmed,
					)
				) {
					return null;
				}
				return `invalid color literal "${value}"`;
			}
			if (
				isPlainObject(value) &&
				typeof value.colorSpace === "string" &&
				Array.isArray(value.components)
			) {
				return null;
			}
			return `invalid color $value (${typeof value})`;
		}
		case "dimension": {
			if (typeof value === "string") {
				const trimmed = value.trim();
				if (
					trimmed === "0" ||
					/^-?\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc)$/.test(
						trimmed,
					)
				) {
					return null;
				}
				return `invalid dimension literal "${value}"`;
			}
			if (
				isPlainObject(value) &&
				typeof value.value === "number" &&
				Number.isFinite(value.value) &&
				(value.unit === "px" || value.unit === "rem")
			) {
				return null;
			}
			return `invalid dimension $value (${typeof value})`;
		}
		case "fontFamily": {
			if (typeof value === "string" && value.trim().length > 0) {
				return null;
			}
			if (
				Array.isArray(value) &&
				value.length > 0 &&
				value.every((v) => typeof v === "string" && v.trim().length > 0)
			) {
				return null;
			}
			return "fontFamily $value must be a non-empty string or string[]";
		}
		case "fontWeight": {
			if (
				typeof value === "number" &&
				Number.isFinite(value) &&
				value >= 1 &&
				value <= 1000
			) {
				return null;
			}
			if (
				typeof value === "string" &&
				FONT_WEIGHT_KEYWORDS.has(value.trim().toLowerCase())
			) {
				return null;
			}
			return `invalid fontWeight $value "${String(value)}"`;
		}
		case "number": {
			if (typeof value === "number" && Number.isFinite(value)) {
				return null;
			}
			return `invalid number $value "${String(value)}"`;
		}
		case "duration": {
			if (
				typeof value === "string" &&
				/^\d+(?:\.\d+)?(?:ms|s)$/.test(value.trim())
			) {
				return null;
			}
			if (
				isPlainObject(value) &&
				typeof value.value === "number" &&
				Number.isFinite(value.value) &&
				value.value >= 0 &&
				(value.unit === "ms" || value.unit === "s")
			) {
				return null;
			}
			return `invalid duration $value "${String(value)}"`;
		}
		case "cubicBezier": {
			if (
				Array.isArray(value) &&
				value.length === 4 &&
				value.every((n) => typeof n === "number" && Number.isFinite(n)) &&
				value[0] >= 0 &&
				value[0] <= 1 &&
				value[2] >= 0 &&
				value[2] <= 1
			) {
				return null;
			}
			if (
				typeof value === "string" &&
				/^cubic-bezier\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)$/i.test(
					value.trim(),
				)
			) {
				return null;
			}
			return `invalid cubicBezier $value "${String(value)}"`;
		}
		case "shadow": {
			if (typeof value === "string" && value.trim().length > 0) {
				return null;
			}
			const items = Array.isArray(value) ? value : [value];
			if (
				items.length > 0 &&
				items.every(
					(item) =>
						isPlainObject(item) &&
						item.color !== undefined &&
						item.offsetX !== undefined &&
						item.offsetY !== undefined,
				)
			) {
				return null;
			}
			return "invalid shadow $value";
		}
		default: {
			if (value !== undefined && value !== null) {
				return null;
			}
			return `missing value for type "${type}"`;
		}
	}
}

function classifyTokenFile(relToTokensDir) {
	if (relToTokensDir.startsWith("primitive/")) {
		return { tier: "primitive", mode: "default" };
	}
	if (relToTokensDir.startsWith("semantic/")) {
		const mode = MODE_SEMANTIC_FILES.get(relToTokensDir) ?? "default";
		return { tier: "semantic", mode };
	}
	if (relToTokensDir.startsWith("component/")) {
		return { tier: "component", mode: "default" };
	}
	return null;
}

function parseCssBlocks(css) {
	const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const blocks = [];
	const blockRegex = /([^{}]+)\{([^{}]+)\}/g;
	for (const match of stripped.matchAll(blockRegex)) {
		const selector = match[1]?.trim() ?? "";
		const body = match[2] ?? "";
		const decls = new Map();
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

function resolveCascadeVar(varName, scopes) {
	const seen = new Set();
	let current = varName;
	const chain = [];

	while (true) {
		if (seen.has(current)) {
			throw new Error(`Circular CSS variable reference at ${current}`);
		}
		seen.add(current);

		let rawValue;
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

function validateDtcgAndCollectTokens(tokensDir) {
	const schemaErrors = [];
	const parsedFiles = [];
	const allTokens = [];

	const tokenFiles = collectFilesRecursive(tokensDir, (_p, name) =>
		name.endsWith(".tokens.json"),
	);

	if (tokenFiles.length === 0) {
		schemaErrors.push(
			`No .tokens.json files found under ${relative(REPO_ROOT, tokensDir)}`,
		);
		return { schemaErrors, parsedFiles, allTokens };
	}

	for (const filePath of tokenFiles) {
		const relToTokens = relative(tokensDir, filePath).replace(/\\/g, "/");
		const relToRepo = relative(REPO_ROOT, filePath).replace(/\\/g, "/");
		const classification = classifyTokenFile(relToTokens);
		if (!classification) {
			schemaErrors.push(
				`${relToRepo}: token file must live under primitive/, semantic/, or component/`,
			);
			continue;
		}

		let json;
		try {
			json = JSON.parse(readFileSync(filePath, "utf8"));
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			schemaErrors.push(`${relToRepo}: invalid JSON (${message})`);
			continue;
		}

		if (!isPlainObject(json)) {
			schemaErrors.push(`${relToRepo}: root must be a JSON object`);
			continue;
		}

		parsedFiles.push({ filePath, relToTokens, relToRepo, ...classification });

		function walk(node, pathSegments, inheritedType) {
			if (!isPlainObject(node)) {
				schemaErrors.push(
					`${relToRepo} (${pathSegments.join(".") || "<root>"}): expected object node`,
				);
				return;
			}

			for (const key of Object.keys(node)) {
				if (key.startsWith("$") && !DTCG_RESERVED_KEYS.has(key)) {
					schemaErrors.push(
						`${relToRepo} (${[...pathSegments, key].join(".")}): unknown DTCG $-key "${key}"`,
					);
				}
			}

			let effectiveType = inheritedType;
			if ("$type" in node) {
				if (
					typeof node.$type !== "string" ||
					!DTCG_VALID_TYPES.has(node.$type)
				) {
					schemaErrors.push(
						`${relToRepo} (${pathSegments.join(".") || "<root>"}): invalid $type "${String(node.$type)}"`,
					);
				} else {
					effectiveType = node.$type;
				}
			}

			if ("$description" in node && typeof node.$description !== "string") {
				schemaErrors.push(
					`${relToRepo} (${pathSegments.join(".") || "<root>"}): $description must be a string`,
				);
			}
			if ("$extensions" in node && !isPlainObject(node.$extensions)) {
				schemaErrors.push(
					`${relToRepo} (${pathSegments.join(".") || "<root>"}): $extensions must be a JSON object`,
				);
			}
			if (
				"$deprecated" in node &&
				typeof node.$deprecated !== "boolean" &&
				typeof node.$deprecated !== "string"
			) {
				schemaErrors.push(
					`${relToRepo} (${pathSegments.join(".") || "<root>"}): $deprecated must be boolean or string`,
				);
			}

			if ("$value" in node) {
				const tokenPath = pathSegments.join(".");
				if (pathSegments.length === 0) {
					schemaErrors.push(
						`${relToRepo}: root object cannot itself be a token with $value`,
					);
					return;
				}

				for (const key of Object.keys(node)) {
					if (!key.startsWith("$")) {
						schemaErrors.push(
							`${relToRepo} (${tokenPath}): token leaf cannot contain non-$ child key "${key}"`,
						);
					}
				}

				const val = node.$value;
				if (
					val === null ||
					val === undefined ||
					(typeof val === "string" && val.trim() === "")
				) {
					schemaErrors.push(
						`${relToRepo} (${tokenPath}): $value must be non-empty`,
					);
					return;
				}

				if (!effectiveType) {
					schemaErrors.push(
						`${relToRepo} (${tokenPath}): missing $type (neither local nor inherited from group)`,
					);
					return;
				}

				if (typeof val === "string" && (val.includes("{") || val.includes("}"))) {
					if (hasMalformedBraces(val)) {
						schemaErrors.push(
							`${relToRepo} (${tokenPath}): malformed alias syntax in $value "${val}"`,
						);
					}
				} else {
					const typeErr = validateLiteralValueByType(effectiveType, val);
					if (typeErr) {
						schemaErrors.push(`${relToRepo} (${tokenPath}): ${typeErr}`);
					}
				}

				allTokens.push({
					path: tokenPath,
					segments: pathSegments,
					type: effectiveType,
					value: val,
					refs: findAliasReferences(val),
					exactAlias: extractExactAliasTarget(val),
					relToRepo,
					relToTokens,
					...classification,
				});
				return;
			}

			if ("value" in node && !isPlainObject(node.value)) {
				schemaErrors.push(
					`${relToRepo} (${pathSegments.join(".")}): legacy unprefixed "value" found; DTCG 2025.10 requires "$value"`,
				);
			}
			if ("type" in node && !isPlainObject(node.type)) {
				schemaErrors.push(
					`${relToRepo} (${pathSegments.join(".")}): legacy unprefixed "type" found; DTCG 2025.10 requires "$type"`,
				);
			}

			for (const [key, child] of Object.entries(node)) {
				if (key.startsWith("$")) continue;
				if (key.length === 0 || /[.{}\s]/.test(key)) {
					schemaErrors.push(
						`${relToRepo} (${[...pathSegments, key].join(".")}): invalid DTCG name "${key}" (cannot contain '.', '{', '}', or whitespace)`,
					);
				}
				if (!isPlainObject(child)) {
					schemaErrors.push(
						`${relToRepo} (${[...pathSegments, key].join(".")}): expected group or token object, got ${typeof child}`,
					);
					continue;
				}
				walk(child, [...pathSegments, key], effectiveType);
			}
		}

		walk(json, [], undefined);
	}

	return { schemaErrors, parsedFiles, allTokens };
}

function validateAliases({ allTokens }) {
	const errors = [];
	const defaultTokensByPath = new Map();
	const modeTokensByMode = new Map();

	for (const token of allTokens) {
		if (token.mode === "default") {
			const existing = defaultTokensByPath.get(token.path);
			if (existing) {
				errors.push(
					`Duplicate token path "${token.path}" in ${existing.relToRepo} and ${token.relToRepo}`,
				);
			} else {
				defaultTokensByPath.set(token.path, token);
			}
		} else {
			let modeMap = modeTokensByMode.get(token.mode);
			if (!modeMap) {
				modeMap = new Map();
				modeTokensByMode.set(token.mode, modeMap);
			}
			const existing = modeMap.get(token.path);
			if (existing) {
				errors.push(
					`Duplicate mode="${token.mode}" token path "${token.path}" in ${existing.relToRepo} and ${token.relToRepo}`,
				);
			} else {
				modeMap.set(token.path, token);
			}
		}
	}

	for (const [mode, modeMap] of modeTokensByMode) {
		for (const token of modeMap.values()) {
			const baseToken = defaultTokensByPath.get(token.path);
			if (!baseToken || baseToken.tier !== "semantic") {
				errors.push(
					`${token.relToRepo} (${token.path}): mode="${mode}" override must target an existing default semantic token`,
				);
			}
		}
	}

	for (const token of allTokens) {
		for (const refPath of token.refs) {
			const target =
				token.mode !== "default"
					? (modeTokensByMode.get(token.mode)?.get(refPath) ??
						defaultTokensByPath.get(refPath))
					: defaultTokensByPath.get(refPath);
			if (!target) {
				errors.push(
					`${token.relToRepo} (${token.path}): unresolved alias "{${refPath}}"`,
				);
			}
		}
	}

	// Cycle detection on default token graph
	const visiting = new Set();
	const visited = new Set();

	function detectCycle(tokenPath, trail) {
		if (visiting.has(tokenPath)) {
			const cycleStart = trail.indexOf(tokenPath);
			const cycle = [...trail.slice(cycleStart), tokenPath].join(" -> ");
			errors.push(`Circular alias reference detected: ${cycle}`);
			return;
		}
		if (visited.has(tokenPath)) return;

		const token = defaultTokensByPath.get(tokenPath);
		if (!token) return;

		visiting.add(tokenPath);
		for (const refPath of token.refs) {
			if (defaultTokensByPath.has(refPath)) {
				detectCycle(refPath, [...trail, tokenPath]);
			}
		}
		visiting.delete(tokenPath);
		visited.add(tokenPath);
	}

	for (const tokenPath of defaultTokensByPath.keys()) {
		detectCycle(tokenPath, []);
	}

	for (const [tailwindVar, tokenPath] of TAILWIND_THEME_MAP) {
		if (!defaultTokensByPath.has(tokenPath)) {
			errors.push(
				`TAILWIND_THEME_MAP entry "${tailwindVar}" references missing token "${tokenPath}"`,
			);
		}
	}

	return { errors, defaultTokensByPath };
}

function validateTierPurity({ allTokens, defaultTokensByPath, uiCoreSrcDir }) {
	const errors = [];

	for (const token of allTokens) {
		if (token.tier === "primitive") {
			if (token.segments[0] !== "prim") {
				errors.push(
					`${token.relToRepo} (${token.path}): primitive token must live under top-level "prim"`,
				);
			}
			for (const refPath of token.refs) {
				const target = defaultTokensByPath.get(refPath);
				if (target && target.tier !== "primitive") {
					errors.push(
						`${token.relToRepo} (${token.path}): primitive token cannot reference ${target.tier} token "{${refPath}}"`,
					);
				}
			}
		} else if (token.tier === "semantic") {
			const rootKey = token.segments[0];
			if (rootKey === "prim" || rootKey === "cmp" || rootKey === "sem") {
				errors.push(
					`${token.relToRepo} (${token.path}): semantic token cannot use reserved prefix "${rootKey}"`,
				);
			}
			if (!token.exactAlias) {
				errors.push(
					`${token.relToRepo} (${token.path}): semantic token must be an alias to a primitive token (got raw ${JSON.stringify(token.value)})`,
				);
			} else {
				const target = defaultTokensByPath.get(token.exactAlias);
				if (target && target.tier !== "primitive") {
					errors.push(
						`${token.relToRepo} (${token.path}): semantic token must reference a primitive token, got ${target.tier} "{${token.exactAlias}}"`,
					);
				}
			}
		} else if (token.tier === "component") {
			if (token.segments[0] !== "cmp") {
				errors.push(
					`${token.relToRepo} (${token.path}): component token must live under top-level "cmp"`,
				);
			}
			if (!token.exactAlias) {
				errors.push(
					`${token.relToRepo} (${token.path}): component token must be an alias to a semantic token (got raw ${JSON.stringify(token.value)})`,
				);
			} else {
				const target = defaultTokensByPath.get(token.exactAlias);
				if (target && target.tier !== "semantic") {
					errors.push(
						`${token.relToRepo} (${token.path}): component->${target.tier} shortcut "{${token.exactAlias}}" is forbidden; component tokens must resolve to semantic only`,
					);
				}
			}
		}
	}

	const uiFiles = collectFilesRecursive(uiCoreSrcDir, (fullPath, name) => {
		const rel = relative(uiCoreSrcDir, fullPath).replace(/\\/g, "/");
		if (rel.startsWith("__tests__/") || rel.includes("/__tests__/")) {
			return false;
		}
		if (/\.(test|spec)\.(ts|tsx|js|jsx)$/.test(name)) {
			return false;
		}
		return /\.(ts|tsx|css)$/.test(name);
	});

	for (const filePath of uiFiles) {
		const relToRepo = relative(REPO_ROOT, filePath).replace(/\\/g, "/");
		const raw = readFileSync(filePath, "utf8");
		const stripped = stripCommentsPreserveLines(raw);
		const lines = stripped.split("\n");

		lines.forEach((line, idx) => {
			const lineNo = idx + 1;
			for (const hexMatch of line.matchAll(HEX_COLOR_RE)) {
				errors.push(
					`${relToRepo}:${lineNo}: raw hex colour literal "${hexMatch[0]}" forbidden in packages/ui-core/src`,
				);
			}
			for (const colorFnMatch of line.matchAll(CSS_COLOR_FN_RE)) {
				errors.push(
					`${relToRepo}:${lineNo}: raw CSS colour function "${colorFnMatch[0]}" forbidden in packages/ui-core/src`,
				);
			}
			const dimensionLine = line
				.replace(CSS_TRANSFORM_FN_RE, " ")
				.replace(TW_TRANSFORM_ARBITRARY_RE, " ");
			for (const dimMatch of dimensionLine.matchAll(CSS_DIMENSION_RE)) {
				const numVal = Number(dimMatch[1]);
				const unit = dimMatch[2];
				if (numVal === 0 || (unit === "px" && numVal === 1)) {
					continue;
				}
				errors.push(
					`${relToRepo}:${lineNo}: raw dimension literal "${dimMatch[0]}" forbidden in packages/ui-core/src`,
				);
			}
		});
	}

	return errors;
}

function validateCssAliasChainAndNaming({ allTokens, tokensCssPath }) {
	const aliasErrors = [];
	const namingErrors = [];

	let css;
	try {
		css = readFileSync(tokensCssPath, "utf8");
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		const err = `Failed to read ${relative(REPO_ROOT, tokensCssPath)}: ${message}`;
		return { aliasErrors: [err], namingErrors: [err] };
	}

	const blocks = parseCssBlocks(css);
	const expectedSelectors = [
		":root",
		':root,\n[data-theme="light"]',
		'[data-theme="dark"]',
		'[data-density="compact"]',
		'[data-density="comfortable"]',
		":root",
		"@theme inline",
	];

	const actualSelectors = blocks.map((b) => b.selector);
	if (
		actualSelectors.length !== expectedSelectors.length ||
		actualSelectors.some((sel, idx) => sel !== expectedSelectors[idx])
	) {
		aliasErrors.push(
			`tokens.css selector blocks mismatch: expected ${JSON.stringify(expectedSelectors)}, got ${JSON.stringify(actualSelectors)}`,
		);
		return { aliasErrors, namingErrors };
	}

	const [
		primBlock,
		lightBlock,
		darkBlock,
		compactBlock,
		comfortableBlock,
		cmpBlock,
		themeBlock,
	] = blocks;

	for (const [prop] of primBlock.decls) {
		if (!prop.startsWith("--prim-")) {
			aliasErrors.push(
				`tokens.css primitive :root contains non-primitive variable "${prop}"`,
			);
		}
	}

	for (const [label, block] of [
		["light", lightBlock],
		["dark", darkBlock],
		["compact", compactBlock],
		["comfortable", comfortableBlock],
	]) {
		if (block.decls.size === 0) {
			aliasErrors.push(`tokens.css semantic mode "${label}" block is empty`);
		}
		for (const [prop, val] of block.decls) {
			if (prop.startsWith("--sem-")) {
				namingErrors.push(
					`tokens.css (${label}) contains legacy "--sem-*" variable "${prop}"`,
				);
			}
			if (prop.startsWith("--prim-") || prop.startsWith("--cmp-")) {
				aliasErrors.push(
					`tokens.css (${label}) contains non-semantic variable "${prop}"`,
				);
			}
			const refMatch = /^var\((--prim-[a-z0-9-]+)\)$/.exec(val);
			if (!refMatch?.[1]) {
				aliasErrors.push(
					`tokens.css (${label}) "${prop}: ${val}" flattened or violates semantic->primitive var(--prim-*) chain`,
				);
			} else if (!primBlock.decls.has(refMatch[1])) {
				aliasErrors.push(
					`tokens.css (${label}) "${prop}" references missing primitive "${refMatch[1]}"`,
				);
			}
		}
	}

	for (const [prop, val] of cmpBlock.decls) {
		if (!prop.startsWith("--cmp-")) {
			aliasErrors.push(
				`tokens.css component :root contains non-component variable "${prop}"`,
			);
		}
		const refMatch = /^var\((--[a-z0-9-]+)\)$/.exec(val);
		if (!refMatch?.[1]) {
			aliasErrors.push(
				`tokens.css component "${prop}: ${val}" flattened; outputReferences must hold`,
			);
			continue;
		}
		const targetVar = refMatch[1];
		if (
			targetVar.startsWith("--prim-") ||
			targetVar.startsWith("--cmp-") ||
			targetVar.startsWith("--sem-")
		) {
			aliasErrors.push(
				`tokens.css component "${prop}: ${val}" must reference a shadcn semantic var, not "${targetVar}"`,
			);
		} else if (!lightBlock.decls.has(targetVar)) {
			aliasErrors.push(
				`tokens.css component "${prop}" references missing semantic var "${targetVar}"`,
			);
		}
	}

	const lightScopes = [primBlock.decls, lightBlock.decls, cmpBlock.decls];
	const darkScopes = [...lightScopes, darkBlock.decls];
	const compactScopes = [...lightScopes, compactBlock.decls];
	const comfortableScopes = [...lightScopes, comfortableBlock.decls];

	for (const [themeVar, val] of themeBlock.decls) {
		const refMatch = /^var\((--[a-z0-9-]+)\)$/.exec(val);
		if (!refMatch?.[1]) {
			aliasErrors.push(
				`tokens.css @theme inline "${themeVar}: ${val}" must reference var(--*)`,
			);
			continue;
		}
		const targetVar = refMatch[1];
		if (targetVar === themeVar) {
			aliasErrors.push(
				`tokens.css @theme inline "${themeVar}" self-references itself`,
			);
			continue;
		}
		if (targetVar.startsWith("--prim-") || targetVar.startsWith("--sem-")) {
			aliasErrors.push(
				`tokens.css @theme inline "${themeVar}: ${val}" must reference semantic or component var, not "${targetVar}"`,
			);
		}
		for (const [modeLabel, scopes] of [
			["light", lightScopes],
			["dark", darkScopes],
			["compact", compactScopes],
			["comfortable", comfortableScopes],
		]) {
			try {
				resolveCascadeVar(targetVar, scopes);
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				aliasErrors.push(
					`tokens.css @theme inline "${themeVar}" failed cascade in mode "${modeLabel}": ${message}`,
				);
			}
		}
	}

	// D1 shadcn semantic naming checks
	for (const role of REQUIRED_D1_SHADCN_ROLES) {
		const cssVar = `--${role}`;
		const twVar = `--color-${role}`;
		if (!lightBlock.decls.has(cssVar)) {
			namingErrors.push(
				`tokens.css light semantic block is missing required D1 shadcn var "${cssVar}"`,
			);
		}
		if (!themeBlock.decls.has(twVar)) {
			namingErrors.push(
				`tokens.css @theme inline block is missing required D1 shadcn entry "${twVar}"`,
			);
		}
	}

	for (const token of allTokens) {
		if (token.segments[0] === "sem") {
			namingErrors.push(
				`${token.relToRepo} (${token.path}): legacy "sem.*" token namespace is forbidden under D1`,
			);
		}
	}

	if (css.includes("--sem-")) {
		namingErrors.push(
			"packages/tokens/src/tokens.css contains legacy --sem-* references",
		);
	}

	const scanRoots = [resolve(REPO_ROOT, "packages"), resolve(REPO_ROOT, "src")];
	const selfRel = relative(REPO_ROOT, fileURLToPath(import.meta.url)).replace(
		/\\/g,
		"/",
	);
	for (const rootDir of scanRoots) {
		const files = collectFilesRecursive(rootDir, (fullPath, name) => {
			const rel = relative(REPO_ROOT, fullPath).replace(/\\/g, "/");
			if (
				rel.includes("node_modules/") ||
				rel.includes("dist/") ||
				rel.includes(".output/") ||
				rel.includes("/__tests__/") ||
				rel.startsWith("src/__tests__/") ||
				rel.startsWith("packages/tokens/src/__tests__/") ||
				rel === selfRel ||
				/\.(test|spec)\.(ts|tsx|js|jsx)$/.test(name)
			) {
				return false;
			}
			return /\.(ts|tsx|js|jsx|mjs|cjs|css|json)$/.test(name);
		});

		for (const filePath of files) {
			const content = readFileSync(filePath, "utf8");
			if (content.includes("--sem-")) {
				const rel = relative(REPO_ROOT, filePath).replace(/\\/g, "/");
				namingErrors.push(
					`${rel}: contains legacy "--sem-*" variable outside docs/tests`,
				);
			}
		}
	}

	return { aliasErrors, namingErrors };
}

export function validateTokens(options = {}) {
	const tokensDir = options.tokensDir ?? TOKENS_DIR;
	const tokensCssPath = options.tokensCssPath ?? TOKENS_CSS_PATH;
	const uiCoreSrcDir = options.uiCoreSrcDir ?? UI_CORE_SRC_DIR;

	const { schemaErrors, allTokens } = validateDtcgAndCollectTokens(tokensDir);
	const { errors: aliasErrorsFromGraph, defaultTokensByPath } = validateAliases({
		allTokens,
	});
	const tierErrors = validateTierPurity({
		allTokens,
		defaultTokensByPath,
		uiCoreSrcDir,
	});
	const { aliasErrors: cssAliasErrors, namingErrors } =
		validateCssAliasChainAndNaming({
			allTokens,
			tokensCssPath,
		});

	const guards = [
		{
			id: "dtcg-schema",
			label: "DTCG 2025.10 schema conformance",
			errors: schemaErrors,
		},
		{
			id: "no-unresolved-aliases",
			label: "No unresolved aliases or cycles",
			errors: aliasErrorsFromGraph,
		},
		{
			id: "tier-purity",
			label: "Tier purity (no shortcuts, no raw literals in ui-core)",
			errors: tierErrors,
		},
		{
			id: "alias-chain-intact",
			label: "Alias chain intact across modes (outputReferences)",
			errors: cssAliasErrors,
		},
		{
			id: "naming-d1-shadcn",
			label: "D1 shadcn naming & zero legacy --sem-* vars",
			errors: namingErrors,
		},
	];

	const ok = guards.every((g) => g.errors.length === 0);
	return { ok, tokenCount: allTokens.length, guards };
}

const isEntrypoint =
	process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
	const result = validateTokens();
	for (const guard of result.guards) {
		if (guard.errors.length === 0) {
			console.log(`[PASS] ${guard.id}: ${guard.label}`);
		} else {
			console.error(
				`[FAIL] ${guard.id}: ${guard.label} (${guard.errors.length} error(s))`,
			);
			for (const err of guard.errors) {
				console.error(`  - ${err}`);
			}
		}
	}

	if (!result.ok) {
		process.exit(1);
	}
	console.log(
		`All 5 token guards passed (${result.tokenCount} DTCG token entries checked).`,
	);
}
