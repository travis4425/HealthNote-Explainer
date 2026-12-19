import { describe, expect, it } from "vitest";
import { sourceName } from "@/app/_components/ExplainScreen";

describe("sourceName", () => {
  it("lấy tên nguồn từ câu ghi công", () => {
    expect(sourceName("Courtesy of MedlinePlus from the National Library of Medicine", "https://medlineplus.gov/x")).toBe("MedlinePlus");
  });
  it("không khớp thì dùng tên miền, bỏ www", () => {
    expect(sourceName("FAKE_Courtesy of Nobody", "https://www.example.org/FAKE")).toBe("example.org");
  });
  it("url hỏng thì trả lại nguyên chữ", () => {
    expect(sourceName("x", "not a url")).toBe("not a url");
  });
});
