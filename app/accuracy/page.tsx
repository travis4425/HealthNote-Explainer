import { LangSchema } from "@/lib/types";
import { loadReport } from "@/lib/accuracy/report";
import { AccuracyView } from "./AccuracyView";

export default async function AccuracyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const parsed = LangSchema.safeParse(lang);
  return <AccuracyView report={loadReport()} lang={parsed.success ? parsed.data : "vi"} />;
}
