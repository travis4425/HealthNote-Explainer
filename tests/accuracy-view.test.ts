import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccuracyView } from "@/app/accuracy/AccuracyView";
import { UI_ACCURACY } from "@/i18n/ui-accuracy";
import { LANGS } from "@/i18n";
import { loadReport, type Report } from "@/lib/accuracy/report";

const base: Report = { ...loadReport(), placeholder: false, baseline: undefined, knownLimits: [] };
const baseline = { runDate: "2026-12-18", promptVersion: "1.0", fixtureCount: 27, dangerMissed: { missed: 2, total: 8 } };
const render = (r: Report, lang: (typeof LANGS)[number] = "en") =>
  renderToStaticMarkup(createElement(AccuracyView, { report: r, lang }));

describe("accuracy view", () => {
  it("renders a table and a 2-step timeline with baseline; ticks have text", () => {
    const html = render({ ...base, baseline });
    expect(html).toContain("<table");
    expect(html).toContain("<caption>");
    expect(html).toContain(UI_ACCURACY.en.targetMet);
    expect(html.match(/<ol[^>]*>[\s\S]*<\/ol>/)![0].match(/<li>/g)).toHaveLength(2);
  });
  it("no baseline -> no timeline", () => {
    expect(render(base)).not.toContain(UI_ACCURACY.en.timelineTitle);
  });
  it("collapses limits beyond 3 behind an aria-expanded button", () => {
    const html = render({ ...base, knownLimits: ["L1", "L2"] });
    expect(html).toContain('aria-expanded="false"');
    expect(html.match(/<li hidden="">/g)).toHaveLength(3);
  });
  it("placeholder -> no table", () => {
    const html = render({ ...base, placeholder: true });
    expect(html).not.toContain("<table");
  });
  it("has every key in every language, none empty", () => {
    const keys = Object.keys(UI_ACCURACY.vi).sort();
    for (const l of LANGS) {
      expect(Object.keys(UI_ACCURACY[l]).sort()).toEqual(keys);
      for (const v of Object.values(UI_ACCURACY[l])) expect(v.trim()).not.toBe("");
    }
  });
});
