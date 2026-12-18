import { EXPLAIN_MESSAGES } from "@/i18n/explain";
import { filterOutput } from "@/lib/filter";
import type { Lang } from "@/lib/types";
import "../print.css";

export type QuestionGroup = { id: string; name: string; questions: string[] };

// Mọi câu hỏi qua Bộ lọc đầu ra trước khi hiện hoặc in; câu không qua bị bỏ (ADR 0005).
export function cleanQuestions(questions: string[], lang: Lang): string[] {
  return questions.filter((q) => filterOutput(q, lang).ok);
}

type Props = { lang: Lang; groups: QuestionGroup[]; onBack?: () => void };

export function QuestionsPrint({ lang, groups, onBack }: Props) {
  const x = EXPLAIN_MESSAGES[lang];
  const shown = groups
    .map((g) => ({ ...g, questions: cleanQuestions(g.questions, lang) }))
    .filter((g) => g.questions.length > 0);
  return (
    <main className="screen">
      <div className="print-area">
        <h1>{x.qH}</h1>
        <p className="label">{x.qDate}: ______________</p>
        <ol className="qlist">
          {shown.flatMap((g) =>
            g.questions.map((q, i) => (
              <li key={`${g.id}-${i}`}>
                <strong>{q}</strong>
                <div className="muted">{g.name}</div>
              </li>
            )),
          )}
        </ol>
        <p className="disclaimer">{x.disc}</p>
      </div>
      <p className="no-print">
        <button type="button" className="btn block" onClick={() => window.print()}>
          <span aria-hidden="true">⎙</span> {x.print}
        </button>
      </p>
      {onBack && (
        <p className="no-print">
          <button type="button" className="btn secondary block" onClick={onBack}>
            {x.back}
          </button>
        </p>
      )}
    </main>
  );
}
