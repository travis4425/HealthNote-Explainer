import type { Lang } from "@/lib/types";
import { en } from "./en";
import { es } from "./es";
import { ja } from "./ja";
import type { Messages } from "./types";
import { vi } from "./vi";
import { zh } from "./zh";

export const LANGS: readonly Lang[] = ["vi", "en", "zh", "ja", "es"];

// Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó, không dịch.
export const LANG_NAMES: Record<Lang, string> = {
  vi: "Tiếng Việt",
  en: "English",
  zh: "中文",
  ja: "日本語",
  es: "Español",
};

export const MESSAGES: Record<Lang, Messages> = { vi, en, zh, ja, es };

export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));
}
