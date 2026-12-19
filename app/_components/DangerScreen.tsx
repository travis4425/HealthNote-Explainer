import { Icon } from "@/app/_components/Icon";
import { LevelBadge } from "@/app/_components/LevelBadge";
import { SpeakButton } from "@/app/_components/SpeakButton";
import { DANGER_SPOKEN } from "@/i18n/danger";
import type { Messages } from "@/i18n/types";
import { UI_DANGER } from "@/i18n/ui-danger";
import type { Item, Lang } from "@/lib/types";
import s from "./DangerScreen.module.css";

type Props = { t: Messages; lang: Lang; rows: Item[]; unknown: Item[]; quotes: string[]; onBack?: () => void };

export function DangerScreen({ t, lang, rows, unknown, quotes, onBack }: Props) {
  const u = UI_DANGER[lang];
  return (
    <main className={s.screen}>
      <header className={s.band}>
        <Icon name="warn" size={28} />
        <div>
          <h1>{t.dgH}</h1>
          <p>{u.stops}</p>
        </div>
      </header>
      <div className={s.body}>
        <a className={s.call} href="tel:115" aria-label={t.dgCall}>
          <Icon name="phone" size={24} />
          115
        </a>
        <p className={s.or}>{t.dgOr}</p>

        <h2 className={s.why}>{u.why}</h2>
        <p className={s.fixed}>{u.fixed}</p>
        <ul className={s.list}>
          {rows.map((it) => (
            <li key={it.id} className="card">
              <span className={s.name}>{it.name}</span>
              <span className={s.val}>
                {it.value} {it.unit}
              </span>
              {it.refRange && (
                <span className={s.range}>
                  {t.dgPrinted}: {it.refRange}
                </span>
              )}
              <LevelBadge level="danger">{t.dgStamp}</LevelBadge>
            </li>
          ))}
          {quotes.map((q) => (
            <li key={q} className="card">
              <span className={s.label}>{t.dgConcl}</span>
              <blockquote className={s.quote}>{q}</blockquote>
              <LevelBadge level="danger">{t.dgStamp}</LevelBadge>
            </li>
          ))}
          {unknown.map((it) => (
            <li key={it.id} className="card">
              <span className={s.name}>{it.name}</span>
              <span>{t.dgUnknown}</span>
              <LevelBadge level="unknown">?</LevelBadge>
            </li>
          ))}
        </ul>

        <p className={s.bring}>{t.dgBring}</p>
        <SpeakButton text={DANGER_SPOKEN[lang]} lang={lang} />
        <div>
          <button type="button" className={s.back} onClick={onBack}>
            {u.back}
          </button>
        </div>
        <p className={s.disc}>{t.dgDisc}</p>
      </div>
    </main>
  );
}