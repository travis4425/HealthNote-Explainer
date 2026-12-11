import { LANGS, LANG_NAMES } from "@/i18n";
import type { Messages } from "@/i18n/types";
import type { Lang } from "@/lib/types";

type Props = {
  t: Messages;
  lang: Lang;
  ageOk: boolean;
  onLang: (lang: Lang) => void;
  onAge: (ok: boolean) => void;
  onStart: () => void;
};

export function StartScreen({ t, lang, ageOk, onLang, onAge, onStart }: Props) {
  return (
    <>
      <main className="screen">
        <h1>{t.appName}</h1>
        <p className="disclaimer">{t.discTop}</p>

        <h2 id="lang-h">{t.langH}</h2>
        <ul className="langs" aria-labelledby="lang-h">
          {LANGS.map((code) => (
            <li key={code}>
              <button
                type="button"
                className="btn"
                lang={code}
                aria-pressed={code === lang}
                onClick={() => onLang(code)}
              >
                {LANG_NAMES[code]}
              </button>
            </li>
          ))}
        </ul>

        <div className="check">
          <input id="age" type="checkbox" checked={ageOk} onChange={(e) => onAge(e.target.checked)} />
          <label htmlFor="age">
            <strong>{t.ageLabel}</strong>
            <br />
            <span className="muted">{t.ageNote}</span>
          </label>
        </div>

        <section className="notice info" aria-labelledby="priv-h">
          <h2 id="priv-h">{t.privH}</h2>
          <p>{t.priv1}</p>
          <p>{t.priv2}</p>
          <p>{t.priv3}</p>
        </section>
      </main>
      <div className="actionbar">
        <button type="button" className="btn block" disabled={!ageOk} aria-describedby="start-reason" onClick={onStart}>
          {t.startBtn}
        </button>
        <p id="start-reason" className="reason" hidden={ageOk}>
          {t.startReason}
        </p>
      </div>
    </>
  );
}
