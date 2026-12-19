import { format } from "@/i18n";

type Props = { labels: string[]; current: number; stepOf: string };

// Thanh 4 đoạn + dòng "Bước n / 4 · tên"; thay cho 4 tab.
export function StepProgress({ labels, current, stepOf }: Props) {
  return (
    <nav className="steps" aria-label={format(stepOf, { n: current + 1, label: labels[current] })}>
      <ol className="steps-bar">
        {labels.map((label, i) => (
          <li key={label} className={i <= current ? "on" : undefined} aria-current={i === current ? "step" : undefined}>
            <span className="sr-only">{label}</span>
          </li>
        ))}
      </ol>
      <p className="steps-text" aria-hidden="true">
        {format(stepOf, { n: current + 1, label: labels[current] })}
      </p>
    </nav>
  );
}
