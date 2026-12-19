import { LANG_NAMES } from "@/i18n";
import type { Lang } from "@/lib/types";

export function AppHeader({ lang }: { lang: Lang }) {
  return (
    <header className="app-header">
      <span className="logo" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v4h4M12 11v5M9.5 13.5h5" />
        </svg>
      </span>
      <span className="brand">HealthNote</span>
      <span className="lang-chip" lang={lang}>
        {LANG_NAMES[lang]}
      </span>
    </header>
  );
}
