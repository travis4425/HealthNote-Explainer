// Chỉ đọc tệp mẫu tĩnh trong fixtures/, không ghi đĩa và không nhận đường dẫn từ người dùng.
// eslint-disable-next-line no-restricted-imports
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  ReadModelOutputSchema,
  SAMPLE_IDS,
  type ReadItem,
  type ReadModelOutput,
  type SampleId,
} from "@/lib/types";

interface SamplePaths {
  png: string;
  answer: string;
  read: string;
}

const SAMPLE_TABLE: Record<SampleId, SamplePaths> = Object.fromEntries(
  SAMPLE_IDS.map((id) => [
    id,
    {
      png: `fixtures/${id}.png`,
      answer: `fixtures/${id}.answer.json`,
      read: `fixtures/${id}.read.json`,
    },
  ]),
) as Record<SampleId, SamplePaths>;

interface RawAnswerItem {
  name: string;
  value: string;
  unit?: string;
  range?: string;
  flag?: string;
}

interface RawAnswerFile {
  items: RawAnswerItem[];
  conclusion?: string;
}

interface RawReadFile {
  kind: "report";
  items: ReadItem[];
  conclusion: string;
  model?: string;
  recordedAt?: string;
}

export interface PrerecordedRead {
  data: ReadModelOutput;
  model: string;
  recordedAt: string;
}

export interface LoadedSample {
  id: SampleId;
  mime: "image/png";
  pngBase64: string;
  prerecorded: PrerecordedRead;
}

export function isSampleId(value: string): value is SampleId {
  return Object.hasOwn(SAMPLE_TABLE, value);
}

// shortcut: suy từ answer.json cho đến khi có tệp <id>.read.json ghi sẵn thật.
function deriveFromAnswer(answer: RawAnswerFile): PrerecordedRead {
  const items: ReadItem[] = answer.items.map((item) => ({
    name: item.name,
    value: item.value,
    unit: item.unit ? item.unit : null,
    refRange: item.range ? item.range : null,
    flag: item.flag ? item.flag : null,
    criticalRange: null,
    specimen: "blood",
    confidence: 1,
  }));

  return {
    data: {
      kind: "report",
      items,
      conclusion: answer.conclusion ?? "",
    },
    model: "fixture-answer",
    recordedAt: "2026-12-11",
  };
}

/** Load a bundled sample fixture image and its prerecorded read result by fixed ID. */
export async function loadSample(sampleId: SampleId): Promise<LoadedSample> {
  if (!isSampleId(sampleId)) {
    throw new Error("INVALID_SAMPLE_ID");
  }
  const paths = SAMPLE_TABLE[sampleId];
  const root = process.cwd();

  const pngBuffer = await readFile(path.join(root, paths.png));
  const pngBase64 = pngBuffer.toString("base64");

  let prerecorded: PrerecordedRead;
  try {
    const rawRead = await readFile(path.join(root, paths.read), "utf8");
    const parsed = JSON.parse(rawRead) as RawReadFile;
    prerecorded = {
      data: ReadModelOutputSchema.parse({
        kind: parsed.kind,
        items: parsed.items,
        conclusion: parsed.conclusion ?? "",
      }),
      model: parsed.model ?? "prerecorded",
      recordedAt: parsed.recordedAt ?? "2026-12-11",
    };
  } catch {
    const rawAnswer = await readFile(path.join(root, paths.answer), "utf8");
    const parsed = JSON.parse(rawAnswer) as RawAnswerFile;
    prerecorded = deriveFromAnswer(parsed);
  }

  return {
    id: sampleId,
    mime: "image/png",
    pngBase64,
    prerecorded,
  };
}
