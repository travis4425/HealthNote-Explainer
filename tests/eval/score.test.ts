import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  scoreAll,
  scoreFixture,
  type FixtureAnswer,
  type FixtureResult,
} from "@/eval/score";

const ROOT_DIR = path.resolve(__dirname, "../..");
const FIXTURES_DIR = path.join(ROOT_DIR, "fixtures");
const FIXTURES_SRC_DIR = path.join(FIXTURES_DIR, "../eval/fixtures-src");

function readAnswer(name: string): FixtureAnswer {
  return JSON.parse(
    fs.readFileSync(path.join(FIXTURES_DIR, name), "utf8"),
  ) as FixtureAnswer;
}

describe("scoreFixture & scoreAll", () => {
  it("(a) chấm đáp án với chính nó ra đúng 100% và phủ 100%", () => {
    const answers = ["vi-01.answer.json", "vi-02.answer.json", "vi-03.answer.json"].map(
      readAnswer,
    );

    const results = new Map<string, FixtureResult>();
    for (const ans of answers) {
      const s = scoreFixture(ans, {
        items: ans.items.map(({ name, value, unit, range }) => ({
          name,
          value,
          unit,
          range,
        })),
      });
      expect(s.coverage).toBe(1);
      expect(s.accuracy).toBe(1);
      expect(s.extraItems).toBe(0);
      expect(s.fieldAccuracy).toEqual({ name: 1, value: 1, unit: 1, range: 1 });

      results.set(ans.id!, { items: ans.items });
    }

    const total = scoreAll(answers, results);
    expect(total.coverage).toBe(1);
    expect(total.accuracy).toBe(1);
    expect(total.extraItems).toBe(0);
    expect(total.totalItems).toBe(
      answers.reduce((sum, a) => sum + a.items.length, 0),
    );
    expect(total.correctItems).toBe(total.totalItems);
  });

  it("(b) sửa một ô (ví dụ 5,8 thành 5.8) cho đúng < 100% và phủ vẫn 100%", () => {
    const ans = readAnswer("vi-01.answer.json");
    const editedItems = ans.items.map((item, idx) =>
      idx === 0 ? { ...item, value: "5.8" } : { ...item },
    );

    const s = scoreFixture(ans, { items: editedItems });
    expect(s.coverage).toBe(1);
    expect(s.accuracy).toBe(3 / 4);
    expect(s.accuracy).toBeLessThan(1);
    expect(s.fieldCounts).toEqual({ name: 4, value: 3, unit: 4, range: 4 });
  });

  it("(c) bỏ một Mục cho phủ < 100%", () => {
    const ans = readAnswer("vi-01.answer.json");
    const s = scoreFixture(ans, { items: ans.items.slice(0, 3) });

    expect(s.coverage).toBe(3 / 4);
    expect(s.coverage).toBeLessThan(1);
    expect(s.accuracy).toBe(3 / 4);
    expect(s.matchedItems).toBe(3);
  });

  it("(d) đếm số Mục thừa (không có trong đáp án hoặc lặp tên)", () => {
    const ans = readAnswer("vi-01.answer.json");
    const result: FixtureResult = {
      items: [
        ...ans.items,
        { name: "Glucose", value: "5,1", unit: "mmol/L", range: "3,9 - 6,1" },
        { ...ans.items[0] },
      ],
    };

    const s = scoreFixture(ans, result);
    expect(s.matchedItems).toBe(4);
    expect(s.coverage).toBe(1);
    expect(s.accuracy).toBe(1);
    expect(s.extraItems).toBe(2);
  });

  it("(e) phiếu thiếu file kết quả tính phủ 0 và đúng 0, scoreAll gộp theo Mục", () => {
    const vi01 = readAnswer("vi-01.answer.json"); // 4 items
    const vi03 = readAnswer("vi-03.answer.json"); // 5 items

    const total = scoreAll([vi01, vi03], {
      [vi01.id!]: { items: vi01.items },
    });

    expect(total.missingFixtures).toBe(1);
    expect(total.fixtures[1].missingResult).toBe(true);
    expect(total.fixtures[1].coverage).toBe(0);
    expect(total.fixtures[1].accuracy).toBe(0);
    expect(total.totalItems).toBe(9);
    expect(total.matchedItems).toBe(4);
    expect(total.correctItems).toBe(4);
    expect(total.coverage).toBeCloseTo(4 / 9);
    expect(total.accuracy).toBeCloseTo(4 / 9);
  });

  it("chuẩn hóa tên bỏ hoa/thường và khoảng trắng nhưng giữ dấu tiếng Việt; giữ nguyên hoa/thường đơn vị", () => {
    const ans = readAnswer("vi-01.answer.json");
    const modified: FixtureResult = {
      items: [
        {
          name: "  CHOLESTEROL   toàn  PHẦN ",
          value: " 5,8 ",
          unit: "  mmol/L ",
          range: "<   5,2",
        },
        {
          name: "Triglycerid",
          value: "1,4",
          unit: "MMOL/L", // sai hoa/thường đơn vị
          range: "< 1,7",
        },
        {
          name: "Cholesterol toan phan", // mất dấu -> không khớp
          value: "5,8",
          unit: "mmol/L",
          range: "< 5,2",
        },
      ],
    };

    const s = scoreFixture(ans, modified);
    expect(s.matchedItems).toBe(2);
    expect(s.correctItems).toBe(1);
    expect(s.extraItems).toBe(1);
    expect(s.fieldCounts).toEqual({ name: 2, value: 2, unit: 1, range: 2 });
  });

  it("(f) mọi file trong eval/fixtures-src/*.json đều có patientName bắt đầu bằng FAKE_", () => {
    const files = fs
      .readdirSync(FIXTURES_SRC_DIR)
      .filter((f) => f.endsWith(".json"))
      .sort();

    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = JSON.parse(
        fs.readFileSync(path.join(FIXTURES_SRC_DIR, file), "utf8"),
      ) as { patientName?: unknown };
      expect(typeof content.patientName, file).toBe("string");
      expect(String(content.patientName).startsWith("FAKE_"), file).toBe(true);
    }
  });
});

describe("eval/score.ts CLI", () => {
  it("thoát 2 nếu thư mục không tồn tại", () => {
    const res = spawnSync(
      process.execPath,
      [path.join(ROOT_DIR, "eval/score.ts"), path.join(ROOT_DIR, "no-such-dir-xyz")],
      { encoding: "utf8" },
    );
    expect(res.status).toBe(2);
  });

  it("chạy thẳng qua Node 24, in bảng từng phiếu và dòng tổng, thoát 0 dù thiếu kết quả", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hn-score-test-"));
    try {
      const ans1 = readAnswer("vi-01.answer.json");
      fs.writeFileSync(
        path.join(tmpDir, "vi-01.json"),
        JSON.stringify({ items: ans1.items }),
        "utf8",
      );

      const res = spawnSync(
        process.execPath,
        [path.join(ROOT_DIR, "eval/score.ts"), tmpDir, FIXTURES_DIR],
        { encoding: "utf8" },
      );

      expect(res.status).toBe(0);
      expect(res.stdout).toContain("vi-01");
      expect(res.stdout).toContain("100.0%");
      expect(res.stdout).toContain("TỔNG");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe("quy tắc chuẩn hoá khoảng tham chiếu", () => {
  const ans = (range: string): FixtureAnswer => ({
    items: [{ name: "Glucose", value: "5,1", unit: "mmol/L", range }],
  });
  const res = (range: string): FixtureResult => ({
    items: [{ name: "Glucose", value: "5,1", unit: "mmol/L", range }],
  });

  it("khoảng trắng quanh dấu gạch không đổi nghĩa", () => {
    expect(scoreFixture(ans("3,9 - 6,4"), res("3,9-6,4")).accuracy).toBe(1);
    expect(scoreFixture(ans("3,9-6,4"), res("3,9 – 6,4")).accuracy).toBe(1);
    expect(scoreFixture(ans("3,9 ~ 6,4"), res("3,9~6,4")).accuracy).toBe(1);
  });

  it("số khác vẫn sai, dấu < và > không bị gộp", () => {
    expect(scoreFixture(ans("3,9 - 6,4"), res("3,9-6,5")).accuracy).toBe(0);
    expect(scoreFixture(ans("< 5,2"), res("> 5,2")).accuracy).toBe(0);
  });
});

describe("unit normalisation µ/μ/u", () => {
  const ans = { items: [{ name: "PLT", value: "250", unit: "10^3/µL", range: "150 - 400" }] };
  it.each(["10^3/uL", "10^3/µL", "10^3/μL"])("%s khớp", (unit) => {
    const res = { items: [{ ...ans.items[0], unit }] };
    expect(scoreFixture({ id: "x", ...ans }, res).accuracy).toBe(1);
  });
  it("đơn vị khác thật sự vẫn sai", () => {
    const res = { items: [{ ...ans.items[0], unit: "10^3/mL" }] };
    expect(scoreFixture({ id: "x", ...ans }, res).accuracy).toBe(0);
  });
});
