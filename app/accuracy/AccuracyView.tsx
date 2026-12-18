import Link from "next/link";
import { ACCURACY_TEXT } from "@/i18n/accuracy";
import { LANGS } from "@/i18n";
import { formatRatio, type Report } from "@/lib/accuracy/report";
import type { Lang } from "@/lib/types";
import s from "./accuracy.module.css";

export function AccuracyView({ report, lang }: { report: Report; lang: Lang }) {
  const t = ACCURACY_TEXT[lang];
  const ratio = (part: number, total: number) => formatRatio(part, total, lang);
  const rows: [string, string][] = [
    [t.runDate, report.runDate],
    [t.model, `${report.model} (${report.promptVersion})`],
    [t.fixtures, String(report.fixtureCount)],
    [t.read, ratio(report.read.correct, report.read.total)],
    [t.dangerMissed, ratio(report.dangerMissed.missed, report.dangerMissed.total)],
    ...(report.baseline
      ? ([[
          t.dangerMissedBefore,
          `${ratio(report.baseline.dangerMissed.missed, report.baseline.dangerMissed.total)} (${report.baseline.promptVersion}, ${report.baseline.fixtureCount}, ${report.baseline.runDate})`,
        ]] as [string, string][])
      : []),
    [t.falseCritical, ratio(report.falseCritical.count, report.falseCritical.total)],
    [t.betweenThresholds, String(report.betweenThresholds.count)],
    [t.prewritten, ratio(report.nonDiagnosis.prewritten.violations, report.nonDiagnosis.prewritten.total)],
    [
      t.questionSet,
      `${ratio(report.nonDiagnosis.questionSet.violations, report.nonDiagnosis.questionSet.total)} (${t.knownGaps}: ${report.nonDiagnosis.questionSet.knownGaps})`,
    ],
    [
      t.rewritten,
      report.nonDiagnosis.rewritten
        ? ratio(report.nonDiagnosis.rewritten.violations, report.nonDiagnosis.rewritten.total)
        : t.notRun,
    ],
    [
      t.speed,
      report.speed
        ? `${t.speedMedian} ${(report.speed.medianMs / 1000).toFixed(1)}s, ${t.speedMax} ${(report.speed.maxMs / 1000).toFixed(1)}s`
        : t.notRun,
    ],
    [
      t.cost,
      report.cost
        ? `${report.cost.centsPerSheet.toFixed(2)} ${t.centsPerSheet} (${report.cost.tokensIn}/${report.cost.tokensOut} ${t.tokens}; ${t.costNote})`
        : t.notRun,
    ],
  ];
  return (
    <div className="app">
      <main className="screen" lang={lang}>
        <nav className={s.links} aria-label="Language">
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
          <dl className={s.list}>
            {rows.map(([label, value]) => (
              <div className={s.row} key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <h2>{t.limitsTitle}</h2>
        <ul className={s.limits}>
          <li>{t.syntheticNote}</li>
          <li>{t.translationNote}</li>
          <li>{t.geminiNote}</li>
          <li>{t.scoreNote}</li>
          {report.knownLimits.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p>
          <Link className={s.links} href="/">
            {t.back}
          </Link>
        </p>
      </main>
    </div>
  );
}
