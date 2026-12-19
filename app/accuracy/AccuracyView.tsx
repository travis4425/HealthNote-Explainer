import Link from "next/link";
import { ACCURACY_TEXT } from "@/i18n/accuracy";
import { UI_ACCURACY } from "@/i18n/ui-accuracy";
import { LANGS } from "@/i18n";
import { formatRatio, type Report } from "@/lib/accuracy/report";
import type { Lang } from "@/lib/types";
import { AppHeader } from "../_components/AppHeader";
import { Icon } from "../_components/Icon";
import { LimitsList } from "./LimitsList";
import s from "./accuracy.module.css";

// Targets = "Passable" column of the OKR table in docs/design/01-architecture.md (also ADR 0001 CI gate):
// OKR-1 read >= 90%, OKR-2 danger missed 0, OKR-3 non-diagnosis violations 0, OKR-4 speed <= 30 s,
// OKR-5 cost <= 5 cent/sheet. False critical = 0 per ADR 0001. Between-thresholds has no target: shown as em dash.
const TARGET = { readPct: 90, speedSec: 30, centsPerSheet: 5 };
const NO_TARGET = "—";

type Row = { label: string; result: string; target: string; met: boolean };

export function AccuracyView({ report, lang }: { report: Report; lang: Lang }) {
  const t = ACCURACY_TEXT[lang];
  const u = UI_ACCURACY[lang];
  const ratio = (part: number, total: number) => formatRatio(part, total, lang);
  const zero = (n: number, total: number) => total > 0 && n === 0;
  const nd = report.nonDiagnosis;
  const rows: Row[] = [
    {
      label: t.read,
      result: ratio(report.read.correct, report.read.total),
      target: `≥ ${TARGET.readPct}%`,
      met: report.read.total > 0 && report.read.correct * 100 >= TARGET.readPct * report.read.total,
    },
    {
      label: t.dangerMissed,
      result: ratio(report.dangerMissed.missed, report.dangerMissed.total),
      target: "0",
      met: zero(report.dangerMissed.missed, report.dangerMissed.total),
    },
    {
      label: t.falseCritical,
      result: ratio(report.falseCritical.count, report.falseCritical.total),
      target: "0",
      met: zero(report.falseCritical.count, report.falseCritical.total),
    },
    { label: t.betweenThresholds, result: String(report.betweenThresholds.count), target: NO_TARGET, met: false },
    {
      label: t.prewritten,
      result: ratio(nd.prewritten.violations, nd.prewritten.total),
      target: "0",
      met: zero(nd.prewritten.violations, nd.prewritten.total),
    },
    {
      label: t.questionSet,
      result: `${ratio(nd.questionSet.violations, nd.questionSet.total)} (${t.knownGaps}: ${nd.questionSet.knownGaps})`,
      target: "0",
      met: zero(nd.questionSet.violations, nd.questionSet.total),
    },
    {
      label: t.rewritten,
      result: nd.rewritten ? ratio(nd.rewritten.violations, nd.rewritten.total) : t.notRun,
      target: "0",
      met: nd.rewritten ? zero(nd.rewritten.violations, nd.rewritten.total) : false,
    },
    {
      label: t.speed,
      result: report.speed
        ? `${t.speedMedian} ${(report.speed.medianMs / 1000).toFixed(1)}s, ${t.speedMax} ${(report.speed.maxMs / 1000).toFixed(1)}s`
        : t.notRun,
      target: `≤ ${TARGET.speedSec}s`,
      met: report.speed ? report.speed.medianMs <= TARGET.speedSec * 1000 : false,
    },
    {
      label: t.cost,
      result: report.cost
        ? `${report.cost.centsPerSheet.toFixed(2)} ${t.centsPerSheet} (${report.cost.tokensIn}/${report.cost.tokensOut} ${t.tokens}; ${t.costNote})`
        : t.notRun,
      target: `≤ ${TARGET.centsPerSheet} ${t.centsPerSheet}`,
      met: report.cost ? report.cost.centsPerSheet <= TARGET.centsPerSheet : false,
    },
  ];
  const limits = [t.syntheticNote, t.translationNote, t.geminiNote, t.scoreNote, ...report.knownLimits];
  const b = report.baseline;
  return (
    <div className="app">
      <AppHeader lang={lang} />
      <main className="screen" lang={lang}>
        <nav className={s.links} aria-label={u.langNav}>
          {LANGS.map((l) => (
            <a key={l} href={`/accuracy?lang=${l}`} hrefLang={l} aria-current={l === lang ? "true" : undefined}>
              {l}
            </a>
          ))}
        </nav>
        <h1>{t.title}</h1>
        {report.placeholder ? (
          <p>{t.placeholder}</p>
        ) : (
          <>
            <p className={s.meta}>
              {t.runDate}: {report.runDate} · {t.model}: {report.model} ({report.promptVersion}) · {t.fixtures}:{" "}
              {report.fixtureCount}
            </p>
            <table className={s.table}>
              <caption>{u.tableCaption}</caption>
              <thead>
                <tr>
                  <th scope="col">{u.colMeasure}</th>
                  <th scope="col">{u.colResult}</th>
                  <th scope="col">{u.colTarget}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    <td className={s.num}>{r.result}</td>
                    <td className={s.num}>
                      {r.target}
                      {r.met && (
                        <span className={s.met}>
                          <Icon name="check" />
                          <span className={s.sr}>{u.targetMet}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {b && (
              <>
                <h2>{u.timelineTitle}</h2>
                <ol className={s.timeline}>
                  <li>
                    <strong>{u.stepBefore}</strong>
                    <span>{t.dangerMissedBefore}</span>
                    <span className={s.num}>
                      {`${ratio(b.dangerMissed.missed, b.dangerMissed.total)} (${b.promptVersion}, ${b.fixtureCount}, ${b.runDate})`}
                    </span>
                  </li>
                  <li>
                    <strong>{u.stepNow}</strong>
                    <span>{t.dangerMissed}</span>
                    <span className={s.num}>
                      {`${ratio(report.dangerMissed.missed, report.dangerMissed.total)} (${report.promptVersion}, ${report.fixtureCount}, ${report.runDate})`}
                    </span>
                  </li>
                </ol>
              </>
            )}
          </>
        )}
        <h2>{t.limitsTitle}</h2>
        <LimitsList limits={limits} showMore={u.showMore} showLess={u.showLess} />
        <p>
          <Link className={s.links} href="/">
            {t.back}
          </Link>
        </p>
      </main>
    </div>
  );
}
