import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { PrewrittenEntry, SourceEntry } from "./build";
import type { Direction } from "./direction";
import { LangSchema, type Lang } from "../types";

const SourceEntrySchema = z.object({
  sourceId: z.string().min(1),
  analyte: z.string().min(1),
  names: z.array(z.string().min(1)).min(1),
  url: z.string().url(),
  attribution: z.string().min(1),
});

const SourcesFileSchema = z.array(SourceEntrySchema).min(1);

const DirectionBlockSchema = z.object({
  whatIs: z.string().trim().min(1),
  questions: z.array(z.string().trim().min(1)).min(1),
});

const PrewrittenSourceSchema = z.object({
  phonetic: z.string().trim().min(1),
  high: DirectionBlockSchema,
  low: DirectionBlockSchema,
  in_range: DirectionBlockSchema,
});

const PrewrittenFileSchema = z.record(z.string().min(1), PrewrittenSourceSchema);

const DIRECTIONS: readonly Direction[] = ["high", "low", "in_range"];

let cachedSources: SourceEntry[] | null = null;
const cachedPrewritten = new Map<Lang, PrewrittenEntry[]>();

function readJsonFile(relativePath: string): unknown {
  const fullPath = join(process.cwd(), relativePath);
  return JSON.parse(readFileSync(fullPath, "utf8"));
}

/** Loads and validates `data/sources.json` once per process. Throws if missing or invalid. */
export function loadSources(): SourceEntry[] {
  if (cachedSources) return cachedSources;
  const parsed = SourcesFileSchema.parse(readJsonFile("data/sources.json"));
  cachedSources = parsed;
  return cachedSources;
}

/** Loads, validates, and flattens `data/prewritten/<lang>.json` once per process and language. Throws if missing or invalid. */
export function flattenPrewritten(lang: Lang = "vi"): PrewrittenEntry[] {
  LangSchema.parse(lang); // chỉ 5 giá trị, không để chuỗi lạ vào đường dẫn tệp
  const cached = cachedPrewritten.get(lang);
  if (cached) return cached;
  const parsed = PrewrittenFileSchema.parse(
    readJsonFile(`data/prewritten/${lang}.json`),
  );
  const entries: PrewrittenEntry[] = [];
  for (const [sourceId, block] of Object.entries(parsed)) {
    for (const direction of DIRECTIONS) {
      entries.push({
        sourceId,
        direction,
        whatIs: block[direction].whatIs,
        questions: block[direction].questions,
        phonetic: block.phonetic,
      });
    }
  }
  cachedPrewritten.set(lang, entries);
  return entries;
}
