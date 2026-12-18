"use client";

import { useState } from "react";
import { EXPLAIN_MESSAGES } from "@/i18n/explain";
import type { Conclusion, ExplainResult } from "@/lib/client/explain";
import type { Item, Lang } from "@/lib/types";
import { filterOutput } from "@/lib/filter";
import { cleanQuestions, QuestionsPrint } from "./QuestionsPrint";
import { SpeakButton } from "./SpeakButton";

type Props = {
  lang: Lang;
  items: Item[]; // bảng người dùng đã dò
  result: Exclude<ExplainResult, { level: "critical" }> | null; // null: route lỗi
  conclusions: Conclusion[];
  error?: { title: string; desc: string } | null;
  busy?: boolean;
  onRetry?: () => void;
};

const STAMP = { normal: "stampIn", abnormal: "stampAbn", unknown: "stampUnk" } as const;

export function ExplainScreen({ lang, items, result, conclusions, error, busy, onRetry }: Props) {
  const x = EXPLAIN_MESSAGES[lang];
  const [printing, setPrinting] = useState(false);

  if (!result) {
    return (
      <main className="screen">
        <h1>{x.failH}</h1>
        {error && (
          <div className="notice warn" role="alert">
            <strong>{error.title}</strong>
            <p>{error.desc}</p>
          </div>
        )}
        <p>{x.failLevel}</p>
        <h2>{x.failTable}</h2>
        <ul className="danger-list">
          {items.map((it) => (
            <li key={it.id}>
              <div>
                <strong>{it.name}</strong>
                <br />
                <span>{[it.value, it.unit].filter(Boolean).join(" ")}</span>
                {it.refRange && <span className="muted"> ({it.refRange})</span>}
              </div>
            </li>
          ))}
        </ul>
        <p>
          <button type="button" className="btn block" disabled={busy} onClick={onRetry}>
            {x.retry}
          </button>
        </p>
        <p className="disclaimer">{x.disc}</p>
      </main>
    );
  }

  const byId = new Map(items.map((it) => [it.id, it]));
  const rows = result.items.flatMap((l) => {
    const it = byId.get(l.id);
    return it ? [{ it, l }] : [];
  });
  const groups = rows.flatMap(({ it, l }) =>
    l.explanation ? [{ id: it.id, name: it.name, questions: cleanQuestions(l.explanation.questions, lang) }] : [],
  );
  const concl = result.conclusion;
  const quotes = (concl?.verbatim ?? []).flatMap((v) => {
    const text = conclusions.find((c) => c.pageId === v.pageId)?.text.slice(v.start, v.end).trim();
    return text ? [text] : [];
  });

  if (printing) return <QuestionsPrint lang={lang} groups={groups} onBack={() => setPrinting(false)} />;

  return (
    <main className="screen">
      <h1>{x.h}</h1>
      {rows.map(({ it, l }) => {
        // Lớp lọc thứ hai ở máy khách (INV-3): chữ do máy chủ gửi vẫn qua bộ lọc trước khi hiện hoặc đọc to.
        const unsafe = l.explanation != null && !(filterOutput(l.explanation.whatIs, lang).ok && filterOutput(l.explanation.phonetic, lang).ok);
        const e = unsafe ? null : l.explanation;
        const stamp = e ? STAMP[l.level === "critical" ? "unknown" : l.level] : l.reason === "unknown_level" ? "stampUnk" : "stampNoSrc";
        const reason = unsafe ? "filtered" : l.reason ?? "no_source";
        const questions = e ? cleanQuestions(e.questions, lang) : [];
        return (
          <article className="item" key={it.id}>
            <header>
              <h2>{it.name}</h2>
              <span className={e && l.level === "abnormal" ? "stamp warn" : "stamp unknown"}>{x[stamp]}</span>
            </header>
            <p className="value">{[it.value, it.unit].filter(Boolean).join(" ")}</p>
            {e ? (
              <>
                {e.phonetic && <p className="phonetic">{e.phonetic}</p>}
                <dl>
                  <dt>{x.what}</dt>
                  <dd>{e.whatIs}</dd>
                  <dt>{x.yours}</dt>
                  <dd>{x.compare(e.direction, [it.value, it.unit].filter(Boolean).join(" "), it.refRange ?? "")}</dd>
                  {questions.length > 0 && (
                    <>
                      <dt>{x.ask}</dt>
                      <dd>
                        <ul>
                          {questions.map((q) => (
                            <li key={q}>{q}</li>
                          ))}
                        </ul>
                      </dd>
                    </>
                  )}
                </dl>
                <footer>
                  <span className="muted">
                    {x.src}:{" "}
                    <a href={e.source.url} target="_blank" rel="noopener noreferrer">
                      {x.srcLink}
                    </a>
                    <br />
                    {e.source.attribution}
                  </span>
                  <SpeakButton text={[e.whatIs, e.phonetic].filter(Boolean).join(". ")} lang={lang} />
                </footer>
              </>
            ) : (
              <p>{x[reason]}</p>
            )}
          </article>
        );
      })}
      {(quotes.length > 0 || (concl && concl.rest.kind !== "none")) && (
        <article className="item">
          <header>
            <h2>{x.concl}</h2>
          </header>
          {quotes.map((q) => (
            <div key={q}>
              <blockquote className="quote">{q}</blockquote>
              <p>{x.conclAsk}</p>
            </div>
          ))}
          {(concl?.rest.kind === "fallback" || (concl?.rest.kind === "rewritten" && !filterOutput(concl.rest.text, lang).ok)) && <p>{x.restFallback}</p>}
          {concl?.rest.kind === "rewritten" && filterOutput(concl.rest.text, lang).ok && <p>{concl.rest.text}</p>}
        </article>
      )}
      <p className="disclaimer">{x.disc}</p>
      {groups.some((g) => g.questions.length > 0) && (
        <p>
          <button type="button" className="btn block" onClick={() => setPrinting(true)}>
            {x.save}
          </button>
        </p>
      )}
    </main>
  );
}
