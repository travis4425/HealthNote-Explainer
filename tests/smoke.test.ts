import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

describe("Home page", () => {
  it("renders HealthNote", () => {
    const html = renderToStaticMarkup(Home());
    expect(html).toContain("HealthNote");
  });
});
