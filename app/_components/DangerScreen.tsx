import { useEffect, useSyncExternalStore } from "react";
import type { Messages } from "@/i18n/types";
import type { Item, Lang } from "@/lib/types";

type Props = { t: Messages; lang: Lang; rows: Item[]; unknown: Item[]; quotes: string[] };

const noopSubscribe = () => () => {};

// Chữ đọc to đúng bằng chữ đang hiện; Web Speech API của trình duyệt, không dịch vụ ngoài.
function spokenText(t: Messages, rows: Item[], unknown: Item[], quotes: string[]): string {
  const line = (it: Item) => [it.name, it.value, it.unit, it.refRange && `${t.dgPrinted}: ${it.refRange}`].filter(Boolean).join(", ");
  return [
    t.dgH,
    `115 ${t.dgOr}`,
    ...rows.map((it) => `${line(it)}. ${t.dgStamp}`),
    ...unknown.map((it) => `${it.name}. ${t.dgUnknown}`),
    ...quotes.map((q) => `${t.dgConcl}: ${q}`),
    t.dgBring,
    t.dgDisc,
  ].join(". ");
}

export function DangerScreen({ t, lang, rows, unknown, quotes }: Props) {
  const canSpeak = useSyncExternalStore(noopSubscribe, () => "speechSynthesis" in window, () => false);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function listen() {
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(spokenText(t, rows, unknown, quotes));
    u.lang = lang;
    synth.cancel();
    synth.speak(u);
  }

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
      {canSpeak && (
        <p>
          <button type="button" className="btn secondary block" onClick={listen}>
            <span aria-hidden="true">🔊</span> {t.dgListen}
          </button>
        </p>
      )}
      <p className="disclaimer">{t.dgDisc}</p>
    </main>
  );
}
