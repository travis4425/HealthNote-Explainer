import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const PROTECTED_FILES = new Set([
  "data/thresholds.json",
  "data/severe-keywords.json",
  "data/cues.json",
]);

function normalizePath(filePath) {
  return String(filePath ?? "")
    .trim()
    .replace(/\\/g, "/");
}

function isProtectedPath(filePath) {
  return PROTECTED_FILES.has(filePath) || filePath.startsWith("lib/safety/");
}

/**
 * Checks whether safety tables/logic changed without corresponding tests/safety/ updates.
 * @param {string[]} changedFiles
 * @returns {{ ok: boolean; message: string }}
 */
export function checkSafetyChange(changedFiles) {
  if (!Array.isArray(changedFiles)) {
    throw new TypeError("changedFiles must be an array of strings");
  }

  const normalized = changedFiles.map(normalizePath).filter(Boolean);
  const protectedChanged = normalized.filter(isProtectedPath);

  if (protectedChanged.length === 0) {
    return {
      ok: true,
      message: "OK: no safety table or lib/safety changes detected.",
    };
  }

  const hasSafetyTestChange = normalized.some((filePath) =>
    filePath.startsWith("tests/safety/"),
  );

  if (!hasSafetyTestChange) {
    return {
      ok: false,
      message:
        `Safety files changed without any test under tests/safety/: ${protectedChanged.join(", ")}. ` +
        "Add or update tests under tests/safety/ before merging.",
    };
  }

  return {
    ok: true,
    message: "OK: safety changes are accompanied by tests under tests/safety/.",
  };
}

function isMainModule() {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return pathToFileURL(fs.realpathSync(entry)).href === import.meta.url;
  } catch {
    return pathToFileURL(path.resolve(entry)).href === import.meta.url;
  }
}

if (isMainModule()) {
  const baseRef = process.argv[2];
  if (!baseRef) {
    process.stderr.write("Usage: node scripts/check-safety-change.mjs <base-ref>\n");
    process.exit(2);
  }

  try {
    const diffOutput = execFileSync(
      "git",
      ["diff", "--name-only", "--no-renames", `${baseRef}...HEAD`],
      { encoding: "utf8" },
    );
    const changedFiles = diffOutput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const result = checkSafetyChange(changedFiles);
    if (!result.ok) {
      process.stderr.write(`${result.message}\n`);
      process.exit(1);
    }
    process.stdout.write(`${result.message}\n`);
    process.exit(0);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`${message}\n`);
    process.exit(2);
  }
}
