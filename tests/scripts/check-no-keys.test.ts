import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scan } from "../../scripts/check-no-keys.mjs";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "check-no-keys-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("scan", () => {
  it("returns an empty array when all files are clean", () => {
    const dir = makeTempDir();
    const subDir = path.join(dir, "nested");
    fs.mkdirSync(subDir);
    fs.writeFileSync(path.join(dir, "clean.js"), "export const ok = true;\n");
    fs.writeFileSync(path.join(subDir, "also-clean.txt"), "hello world\n");

    expect(scan(dir)).toEqual([]);
  });

  it("returns matching file paths when a key prefix is found", () => {
    const dir = makeTempDir();
    const subDir = path.join(dir, "chunks");
    fs.mkdirSync(subDir);
    const badFile = path.join(subDir, "bundle.js");
    const fakeKey = ["AI", "za", "FA", "KE_", "0123"].join("");
    fs.writeFileSync(path.join(dir, "clean.js"), "const x = 1;\n");
    fs.writeFileSync(badFile, `const k = "${fakeKey}";\n`);

    expect(scan(dir)).toEqual([badFile]);
  });

  it("finds the new AQ. key format and ignores short AQ. text", () => {
    const dir = makeTempDir();
    const badFile = path.join(dir, "bundle.js");
    const fakeKey = ["AQ", ".", "FAKE_".padEnd(50, "x")].join("");
    expect(fakeKey).toHaveLength(53);
    fs.writeFileSync(badFile, `const k = "${fakeKey}";\n`);
    fs.writeFileSync(path.join(dir, "faq.txt"), "See the FAQ. Short AQ.x is fine.\n");

    expect(scan(dir)).toEqual([badFile]);
  });

  it("throws an error when the directory does not exist", () => {
    const missingDir = path.join(os.tmpdir(), `missing-${Date.now()}-${Math.random()}`);
    expect(() => scan(missingDir)).toThrow();
  });
});
