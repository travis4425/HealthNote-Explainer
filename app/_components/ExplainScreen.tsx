"use client";

import { useState } from "react";
import { EXPLAIN_MESSAGES } from "@/i18n/explain";
import type { Conclusion, ExplainResult } from "@/lib/client/explain";
import type { Item, Lang } from "@/lib/types";
import { filterOutput } from "@/lib/filter";
import { cleanQuestions, QuestionsPrint } from "./QuestionsPrint";
import { SpeakButton, VoiceNotice, useVoiceSupported } from "./SpeakButton";
import { UI_EXPLAIN } from "@/i18n/ui-explain";
import { Icon } from "./Icon";
import { LevelBadge, type Level } from "./LevelBadge";
import { RangeBar } from "./RangeBar";
import s from "./ExplainScreen.module.css";

type Props = {
  lang: Lang;
  items: Item[]; // bảng người dùng đã dò
  result: Exclude<ExplainResult, { level: "critical" }> | null; // null: route lỗi
  conclusions: Conclusion[];
  error?: { title: string; desc: string } | null;
  busy?: boolean;
  onRetry?: () => void;
};

// Tên nguồn hiển thị: "Courtesy of X from …" → X; không khớp thì dùng tên miền của liên kết.
export function sourceName(attribution: string, url: string): string {
  const m = /^Courtesy of (.+?) from /i.exec(attribution);
  if (m) return m[1];
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function ExplainScreen({ lang, items, result, conclusions, error, busy, onRetry }: Props) {
  const x = EXPLAIN_MESSAGES[lang];
  const u = UI_EXPLAIN[lang];
  const voice = useVoiceSupported(lang);
  const [printing, setPrinting] = useState(false);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});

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

  // Lớp lọc thứ hai ở máy khách (INV-3): chữ do máy chủ gửi vẫn qua bộ lọc trước khi hiện hoặc đọc to.
  const view = rows.map(({ it, l }) => {
    const unsafe = l.explanation != null && !(filterOutput(l.explanation.whatIs, lang).ok && filterOutput(l.explanation.phonetic, lang).ok);
    const e = unsafe ? null : l.explanation;
    const reason = unsafe ? "filtered" : l.reason ?? "no_source";
    const deviant = !!e && l.level === "abnormal";
    const questions = e ? cleanQuestions(e.questions, lang) : [];
    return { it, l, e, reason, deviant, questions, inRange: !!e && l.level === "normal" };
  });
  const cards = view.filter((v) => v.e);
  const noSrc = view.filter((v) => !v.e);
  const qKey = (id: string, q: string) => `${id}\n${q}`;
  const isTicked = (id: string, q: string, deviant: boolean) => ticked[qKey(id, q)] ?? deviant;
  const picked = view.flatMap((v) => (v.e && (!v.inRange || open[v.it.id]) ? [{ id: v.it.id, name: v.it.name, questions: v.questions.filter((q) => isTicked(v.it.id, q, v.deviant)) }] : []));
  const count = picked.reduce((n, g) => n + g.questions.length, 0);
  const pill = (t: string, n: number) => t.replace("{n}", String(n));
  const listenAll = cards.map((v) => v.e!.whatIs).join(". ");

  if (printing) return <QuestionsPrint lang={lang} groups={picked} onBack={() => setPrinting(false)} />;

  return (
    <main className="screen">
      <h1>{x.h}</h1>
      {cards.length > 0 && <VoiceNotice lang={lang} />}
      <div className={s.pills}>
        <LevelBadge level="high">{pill(u.pillDev, view.filter((v) => v.deviant).length)}</LevelBadge>
        <LevelBadge level="normal">{pill(u.pillIn, view.filter((v) => v.inRange).length)}</LevelBadge>
        <LevelBadge level="unknown">{pill(u.pillNo, noSrc.length)}</LevelBadge>
      </div>
      {cards.map(({ it, l, e, deviant, inRange, questions }) => {
        const level: Level = !e ? "unknown" : l.level === "abnormal" ? (e.direction === "low" ? "low" : "high") : l.level === "normal" ? "normal" : "unknown";
        const stamp = l.level === "abnormal" ? x.stampAbn : l.level === "normal" ? x.stampIn : x.stampUnk;
        const valueUnit = [it.value, it.unit].filter(Boolean).join(" ");
        const expanded = !inRange || !!open[it.id];
        return (
          <article className={`card ${s.card}`} key={it.id}>
            <div className={s.head}>
              <div>
                <h2 className={s.name}>{it.name}</h2>
                {e!.phonetic && <p className={s.phon}>{e!.phonetic}</p>}
              </div>
              {voice && (
                <span className={s.speak}>
                  <SpeakButton text={[e!.whatIs, e!.phonetic].filter(Boolean).join(". ")} lang={lang} />
                </span>
              )}
            </div>
            <div className={s.valueRow}>
              <p className={s.value}>{it.value}{it.unit && <span className={s.unit}> {it.unit}</span>}</p>
              <LevelBadge level={level}>{stamp}</LevelBadge>
            </div>
            <RangeBar value={it.value} unit={it.unit ?? undefined} range={it.refRange} tone={deviant ? "warn" : level === "normal" ? "ok" : "unknown"} printedLabel={u.printed} yoursLabel={x.yours} />
            {inRange && (
              <button type="button" className="btn secondary" style={{ width: "100%" }} aria-expanded={expanded} onClick={() => setOpen((o) => ({ ...o, [it.id]: !o[it.id] }))}>
                {expanded ? u.hideExplain : u.seeExplain}
              </button>
            )}
            {expanded && (
              <>
                <div>
                  <p className={s.lead}>{x.what}</p>
                  <p className={s.text}>{e!.whatIs}</p>
                  <p className={s.text}>{x.compare(e!.direction, valueUnit, it.refRange ?? "")}</p>
                </div>
                {questions.length > 0 && (
                  <fieldset className={s.ask}>
                    <legend>{x.ask}</legend>
                    {questions.map((q) => (
                      <label className={s.check} key={q}>
                        <input type="checkbox" checked={isTicked(it.id, q, deviant)} onChange={(ev) => setTicked((t) => ({ ...t, [qKey(it.id, q)]: ev.target.checked }))} />
                        <span>{q}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
                <div className={s.src}>
                  <span>{x.src}:</span>
                  <a href={e!.source.url} target="_blank" rel="noopener noreferrer">
                    {sourceName(e!.source.attribution, e!.source.url)}
                    <Icon name="external" size={14} />
                  </a>
                  <span>{e!.source.attribution}</span>
                </div>
              </>
            )}
          </article>
        );
      })}
      {noSrc.length > 0 && (
        <ul className={s.nosrc}>
          {noSrc.map(({ it, reason }) => (
            <li key={it.id}>
              <strong>{it.name}</strong> <span>{[it.value, it.unit].filter(Boolean).join(" ")}</span>
              <p>{x[reason as "no_source"]}</p>
            </li>
          ))}
        </ul>
      )}
      {(quotes.length > 0 || (concl && concl.rest.kind !== "none")) && (
        <article className={`card ${s.card}`}>
          <h2 className={s.name}>{x.concl}</h2>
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
      {cards.length > 0 && (
        <div className={s.foot}>
          {groups.some((g) => g.questions.length > 0) && (
            <button type="button" className="btn block" disabled={count === 0} onClick={() => setPrinting(true)}>
              {x.save} ({count})
            </button>
          )}
          {voice && (
            <span className={s.speak}>
              <SpeakButton text={listenAll} lang={lang} />
            </span>
          )}
        </div>
      )}
    </main>
  );
}
