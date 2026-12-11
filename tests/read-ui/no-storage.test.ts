import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const roots = ["app/_components", "lib/client", "i18n"];
const FORBIDDEN = new RegExp(["local" + "Storage", "session" + "Storage", "document\\.cookie", "indexed" + "DB"].join("|"));

function files(dir: string): string[] {
  return readdirSync(path.join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(path.join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(dir, e.name)] : [],
  );
}

describe("không lưu gì xuống máy", () => {
  it("mã giao diện không ghi localStorage, sessionStorage, cookie", () => {
    const all = [...roots.flatMap(files), "app/page.tsx"];
    expect(all.length).toBeGreaterThan(5);
    for (const f of all) {
      const src = readFileSync(path.join(process.cwd(), f), "utf8");
      expect(FORBIDDEN.test(src), f).toBe(false);
      expect(src.includes("dangerouslySetInnerHTML"), f).toBe(false);
    }
  });
});
