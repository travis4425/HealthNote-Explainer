import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const KEY_PREFIX = "AI" + "za";
// Khoá định dạng mới "AQ." (53 ký tự). Cần đuôi dài để "FAQ." trong chữ thường không báo nhầm.
const NEW_KEY = /AQ\.[A-Za-z0-9_-]{30,}/;

/**
 * Recursively scans a directory for files containing the Google API key prefix.
 * @param {string} dir
 * @returns {string[]}
 */
export function scan(dir) {
  if (!dir || !fs.existsSync(dir)) {
    throw new Error(`Directory does not exist: ${dir}`);
  }
  const stat = fs.statSync(dir);
  if (!stat.isDirectory()) {
    throw new Error(`Path is not a directory: ${dir}`);
  }

  /** @type {string[]} */
  const matches = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      matches.push(...scan(fullPath));
    } else if (entry.isFile()) {
      const content = fs.readFileSync(fullPath);
      if (content.includes(KEY_PREFIX) || NEW_KEY.test(content.toString("latin1"))) {
        matches.push(fullPath);
      }
    }
  }
  return matches;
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
  const targetDir = process.argv[2];
  if (!targetDir) {
    process.stderr.write("Usage: node scripts/check-no-keys.mjs <directory>\n");
    process.exit(2);
  }

  try {
    const matches = scan(targetDir);
    if (matches.length > 0) {
      for (const filePath of matches) {
        process.stdout.write(`${filePath}\n`);
      }
      process.exit(1);
    }
    process.exit(0);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`${message}\n`);
    process.exit(2);
  }
}
