import { Icon, type IconName } from "./Icon";

// Mức an toàn luôn là màu + icon + chữ; bỏ màu đi vẫn đọc được.
export type Level = "normal" | "high" | "low" | "danger" | "unknown";

const ICON: Record<Level, IconName> = { normal: "check", high: "up", low: "down", danger: "warn", unknown: "help" };

export function LevelBadge({ level, children }: { level: Level; children: React.ReactNode }) {
  return (
    <span className={`level level-${level}`}>
      <Icon name={ICON[level]} size={14} />
      {children}
    </span>
  );
}
