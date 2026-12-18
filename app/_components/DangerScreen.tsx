import { SpeakButton } from "@/app/_components/SpeakButton";
import { DANGER_SPOKEN } from "@/i18n/danger";
import type { Messages } from "@/i18n/types";
import type { Item, Lang } from "@/lib/types";

type Props = { t: Messages; lang: Lang; rows: Item[]; unknown: Item[]; quotes: string[] };

export function DangerScreen({ t, lang, rows, unknown, quotes }: Props) {
  return (
    <main className="screen">
      <h1>{t.dgH}</h1>
      <div className="danger-call">
        <a className="num" href="tel:115" aria-label={t.dgCall}>
          115
        </a>
        <span>{t.dgOr}</span>
      </div>

      <ul className="danger-list">
        {rows.map((it) => (
          <li key={it.id}>
            <div>
              <strong>{it.name}</strong>
              <br />
              <span className="box danger-val">
                {it.value} {it.unit}
              </span>
              {it.refRange && (
                <span className="muted">
                  {" "}
                  {t.dgPrinted}: {it.refRange}
                </span>
              )}
            </div>
            <span className="stamp danger">{t.dgStamp}</span>
          </li>
        ))}
        {quotes.map((q) => (
          <li key={q}>
            <div>
              <span className="label">{t.dgConcl}</span>
              <blockquote className="quote">{q}</blockquote>
            </div>
            <span className="stamp danger">{t.dgStamp}</span>
          </li>
        ))}
        {unknown.map((it) => (
          <li key={it.id}>
            <div>
              <strong>{it.name}</strong>
              <br />
              <span>{t.dgUnknown}</span>
            </div>
            <span className="stamp unknown">?</span>
          </li>
        ))}
      </ul>

      <p>
        <strong>{t.dgBring}</strong>
      </p>
      <SpeakButton text={DANGER_SPOKEN[lang]} lang={lang} />
      <p className="disclaimer">{t.dgDisc}</p>
    </main>
  );
}
