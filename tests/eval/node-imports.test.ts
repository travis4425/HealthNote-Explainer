import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// scripts/eval.mjs chạy bằng Node thuần (không có alias @/ của vitest): mọi module nó nạp phải nạp được ở đó.
describe("module của eval nạp được bằng Node thuần", () => {
  it.each(["cost", "no-diagnosis", "report", "safety", "score"])("eval/%s.ts", (name) => {
    const res = spawnSync(
      process.execPath,
      ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "-e", `import("./eval/${name}.ts").then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); })`],
      { encoding: "utf8" },
    );
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
  });
});
