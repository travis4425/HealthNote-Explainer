import { LANGS, LANG_NAMES } from "@/i18n";
import type { Messages } from "@/i18n/types";
import type { Lang } from "@/lib/types";
import { UI_START } from "@/i18n/ui-start";
import s from "./StartScreen.module.css";

type Props = {
  t: Messages;
  lang: Lang;
  ageOk: boolean;
  onLang: (lang: Lang) => void;
  onAge: (ok: boolean) => void;
  onStart: () => void;
  captureEnabled?: boolean; // mặc định tắt: bản demo
};

export function StartScreen({ t, lang, ageOk, onLang, onAge, onStart, captureEnabled = false }: Props) {
  const u = UI_START[lang];
  return (
    <>
      <main className="screen">
        <h1>{t.appName}</h1>
        <p>{u.purpose}</p>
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

        <section className={s.priv} aria-labelledby="priv-h">
          <h2 id="priv-h">{t.privH}</h2>
          {/* Ảnh chỉ đi đâu đó khi bật chụp; bản demo (ENABLE_CAPTURE=0) không có đường nào gửi ảnh. */}
          <p>{captureEnabled ? u.privLine1 : u.privDemo}</p>
        </section>
        <a className={s.link} href={`/accuracy?lang=${lang}`}>
          {u.accuracyLink}
        </a>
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
