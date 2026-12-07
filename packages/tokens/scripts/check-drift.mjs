import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_DIR = resolve(SCRIPT_DIR, "..");
const REPO_ROOT = resolve(PACKAGE_DIR, "../..");

export const GENERATED_TOKEN_PATHS = ["packages/tokens/src/tokens.css"];

function readSnapshot(paths) {
	const snapshot = new Map();
	for (const relPath of paths) {
		const absPath = resolve(REPO_ROOT, relPath);
		snapshot.set(
			relPath,
			existsSync(absPath) ? readFileSync(absPath, "utf8") : null,
		);
	}
	return snapshot;
}

export function checkTokenDrift(paths = GENERATED_TOKEN_PATHS) {
	const beforeSnapshot = readSnapshot(paths);

	const buildResult = spawnSync("mise", ["run", "tokens:build"], {
		cwd: REPO_ROOT,
		stdio: "inherit",
		encoding: "utf8",
	});
	if (buildResult.error) {
		console.error(
			`[FAIL] tokens:drift: failed to execute "mise run tokens:build": ${buildResult.error.message}`,
		);
		return { ok: false, exitCode: 1 };
	}
	if (buildResult.status !== 0) {
		console.error(
			`[FAIL] tokens:drift: "mise run tokens:build" exited with status ${String(buildResult.status)}.`,
		);
		return { ok: false, exitCode: buildResult.status ?? 1 };
	}

	const afterSnapshot = readSnapshot(paths);
	const prePostDrifted = [];
	for (const relPath of paths) {
		if (beforeSnapshot.get(relPath) !== afterSnapshot.get(relPath)) {
			prePostDrifted.push(relPath);
		}
	}

	const diffResult = spawnSync("git", ["diff", "--exit-code", "--", ...paths], {
		cwd: REPO_ROOT,
		encoding: "utf8",
	});
	if (diffResult.error) {
		console.error(
			`[FAIL] tokens:drift: failed to run "git diff": ${diffResult.error.message}`,
		);
		return { ok: false, exitCode: 1 };
	}

	const statusResult = spawnSync(
		"git",
		["status", "--porcelain", "--", ...paths],
		{
			cwd: REPO_ROOT,
			encoding: "utf8",
		},
	);
	if (statusResult.error) {
		console.error(
			`[FAIL] tokens:drift: failed to run "git status": ${statusResult.error.message}`,
		);
		return { ok: false, exitCode: 1 };
	}

	const porcelainLines = (statusResult.stdout ?? "")
		.split("\n")
		.filter((line) => line.length > 0)
		.filter((line) => line.startsWith("??") || line[1] !== " ");
	const porcelainOutput = porcelainLines.join("\n");
	const hasGitDiff = diffResult.status !== 0;
	const hasPorcelain = porcelainLines.length > 0;
	const hasPrePostDrift = prePostDrifted.length > 0;

	if (hasGitDiff || hasPorcelain || hasPrePostDrift) {
		const driftedFiles = new Set(prePostDrifted);
		for (const line of porcelainLines) {
			const filePart = line.slice(3).trim();
			if (filePart) driftedFiles.add(filePart);
		}
		if (driftedFiles.size === 0) {
			for (const relPath of paths) {
				driftedFiles.add(relPath);
			}
		}

		console.error(
			"[FAIL] tokens:drift: committed generated token output does not match a fresh build from DTCG source.",
		);
		console.error(`Drifted file(s): ${[...driftedFiles].join(", ")}`);
		if (porcelainOutput) {
			console.error(`git status --porcelain:\n${porcelainOutput}`);
		}
		if (diffResult.stdout?.trim()) {
			console.error(`git diff:\n${diffResult.stdout.trimEnd()}`);
		}
		if (diffResult.stderr?.trim()) {
			console.error(diffResult.stderr.trimEnd());
		}
		console.error(
			'Run "mise run tokens:build" and commit the updated generated file(s).',
		);
		return { ok: false, exitCode: 1 };
	}

	console.log(
		`[PASS] tokens:drift: committed generated outputs match fresh DTCG build (${paths.join(", ")}).`,
	);
	return { ok: true, exitCode: 0 };
}

const isEntrypoint =
	process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
	const result = checkTokenDrift();
	process.exit(result.exitCode);
}
