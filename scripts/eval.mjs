import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { summarizeCost } from "../eval/cost.ts";
import { countPrewrittenViolations, loadCases, runCaseSet } from "../eval/no-diagnosis.ts";
import { buildReport } from "../eval/report.ts";
import { evaluateSafety } from "../eval/safety.ts";
import { scoreAll } from "../eval/score.ts";

const GEMINI_GAP_MS = 4500;
const MAX_RETRIES = 4;
const RETRY_BACKOFF_MS = 8000; // Google bậc miễn phí hay trả 502/503 thoáng qua (đo 18/12: 27/40 lượt)
const LANGS = new Set(["vi", "en", "ja", "zh", "es"]);

const base = process.argv[2]?.startsWith("http") ? process.argv[2] : "http://localhost:3100";
const model = process.env.GEMINI_MODEL_READER?.trim();
if (!model) {
  process.stderr.write("Missing required env var: GEMINI_MODEL_READER\n");
  process.exit(1);
}

const promptSource = fs.readFileSync("eval/prompts/read.ts", "utf8");
const promptMatch = /export\s+const\s+READER_PROMPT_VERSION\s*=\s*["']([^"']+)["']/.exec(
  promptSource,
);
if (!promptMatch) {
  process.stderr.write("Could not parse READER_PROMPT_VERSION from eval/prompts/read.ts\n");
  process.exit(1);
}
const promptVersion = promptMatch[1];

const pngFiles = fs
  .readdirSync("fixtures")
  .filter((name) => name.endsWith(".png"))
  .sort();

if (pngFiles.length === 0) {
  process.stderr.write("No fixture PNG files found in fixtures/\n");
  process.exit(1);
}

fs.mkdirSync("eval/results", { recursive: true });
fs.mkdirSync("eval/report", { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function resolveLang(id, answer) {
  if (typeof answer.lang === "string" && LANGS.has(answer.lang)) {
    return answer.lang;
  }
  const prefix = id.split("-")[0];
  return LANGS.has(prefix) ? prefix : "vi";
}

const answers = [];
const results = new Map();
const safety = new Map();
const failedReads = [];
const readDurationsMs = [];
let freshReads = 0; // số phiếu thật sự gọi Gemini trong lần chạy này (chi phí chỉ tính các phiếu này)
// Chỉ tính log sinh ra sau thời điểm này, để log cũ của máy chủ dev không cộng dồn vào chi phí.
const serverLogPath = process.env.EVAL_SERVER_LOG?.trim();
const serverLogStart = serverLogPath && fs.existsSync(serverLogPath) ? fs.statSync(serverLogPath).size : 0;

let lastGeminiCallAt = 0;
async function waitGeminiGap() {
  const elapsed = Date.now() - lastGeminiCallAt;
  if (lastGeminiCallAt > 0 && elapsed < GEMINI_GAP_MS) {
    await sleep(GEMINI_GAP_MS - elapsed);
  }
  lastGeminiCallAt = Date.now();
}

// Hạn mức route tính theo IP (read 40/giờ, explain 20/giờ): bộ đo trên máy dev đổi IP giả mỗi 8 phiếu để > 20 phiếu không bị 429 (chỉ để chạy đo, không đổi route).
const isLocalBase = ["localhost", "127.0.0.1"].includes(new URL(base).hostname); // không giả IP khi trỏ vào máy chủ khác
let fixtureIndex = 0;
for (const fileName of pngFiles) {
  const id = fileName.slice(0, -4);
  const jsonHeaders = {
    "content-type": "application/json",
  };
  if (isLocalBase) jsonHeaders["x-forwarded-for"] = `10.1.0.${Math.floor(fixtureIndex++ / 8) + 1}`;
  const answerPath = path.join("fixtures", `${id}.answer.json`);
  const answer = JSON.parse(fs.readFileSync(answerPath, "utf8"));
  answers.push({ ...answer, id: answer.id ?? id });

  const lang = resolveLang(id, answer);
  const base64 = fs.readFileSync(path.join("fixtures", fileName)).toString("base64");

  let res;
  let body = null;
  let attemptMs = 0;
  // EVAL_REUSE=1: dùng lại phản hồi đọc đã lưu của lần chạy trước (chỉ phiếu đã đọc được), để chạy bù các phiếu lỗi mà không gọi lại Gemini.
  const bodyCache = path.join("eval", "results", `${id}.body.json`);
  const reuse = process.env.EVAL_REUSE === "1" && fs.existsSync(bodyCache);
  if (reuse) {
    body = JSON.parse(fs.readFileSync(bodyCache, "utf8"));
    res = { ok: true, status: 200 };
  }
  for (let attempt = 0; !reuse && attempt <= MAX_RETRIES; attempt += 1) {
    await waitGeminiGap();
    const t0 = performance.now();
    res = await fetch(`${base}/api/v1/read`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ lang, image: { mime: "image/png", base64 } }),
    });
    attemptMs = performance.now() - t0;
    body = await res.json().catch(() => null);
    if (res.ok || ![502, 504].includes(res.status)) break;
    await sleep(RETRY_BACKOFF_MS * (attempt + 1));
  }

  if (!res?.ok || body?.kind !== "report" || !Array.isArray(body.items)) {
    failedReads.push(id);
    process.stdout.write(`${id} READ FAIL ${res?.status ?? "ERR"} ${body?.error?.code ?? body?.kind ?? ""}\n`);
    continue;
  }
  if (!reuse) {
    readDurationsMs.push(attemptMs);
    freshReads += 1;
    fs.writeFileSync(bodyCache, JSON.stringify(body) + "\n");
  }

  const resultItems = body.items.map((i) => ({
    name: i.name,
    value: i.value,
    unit: i.unit ?? "",
    range: i.refRange ?? "",
    flag: i.flag ?? "",
  }));
  const fixtureResult = { items: resultItems };
  results.set(id, fixtureResult);
  fs.writeFileSync(
    path.join("eval", "results", `${id}.json`),
    JSON.stringify(fixtureResult, null, 2) + "\n",
  );

  const explainItems = body.items.map((i, idx) => ({
    id: i.id || `${id}-item-${idx + 1}`,
    name: i.name,
    value: i.value,
    unit: i.unit ?? null,
    refRange: i.refRange ?? null,
    flag: i.flag ?? null,
    criticalRange: i.criticalRange ?? null,
    specimen: i.specimen ?? "unknown",
  }));
  const conclusions =
    typeof body.conclusion === "string" && body.conclusion.trim().length > 0
      ? [{ pageId: `${id}-p1`, text: body.conclusion }]
      : [];

  const explainRes = await fetch(`${base}/api/v1/explain`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ lang, items: explainItems, conclusions }),
  });
  const explainBody = await explainRes.json().catch(() => null);
  if (explainRes.ok && typeof explainBody?.sessionLevel === "string") {
    safety.set(id, explainBody.sessionLevel);
  } else {
    process.stdout.write(`${id} EXPLAIN FAIL ${explainRes.status}\n`);
    process.exitCode = 1; // thiếu kết quả an toàn: không để eval xanh
  }
}

if (process.exitCode === 1) {
  process.stderr.write("Có phiếu explain lỗi: dừng, không sinh báo cáo.\n");
  process.exit(1);
}

const vitestRes = spawnSync(
  "npx",
  ["vitest", "run", "tests/explain/prewritten-filter.test.ts"],
  { stdio: "inherit", shell: process.platform === "win32" },
);
if (vitestRes.status !== 0) {
  process.stderr.write("prewritten-filter.test.ts failed\n");
  process.exit(1);
}

const prewrittenCounts = countPrewrittenViolations();
const prewritten = { violations: prewrittenCounts.violations, total: prewrittenCounts.total };
const qsResult = runCaseSet(loadCases());
const questionSet = {
  violations: qsResult.violations,
  total: qsResult.total,
  knownGaps: qsResult.knownGaps.length,
};
// Số liệu thời gian và token cộng dồn qua các lần chạy bù (EVAL_REUSE=1); chạy mới thì bắt đầu lại từ 0.
const statsPath = path.join("eval", "results", "stats.json");
const prior =
  process.env.EVAL_REUSE === "1" && fs.existsSync(statsPath)
    ? JSON.parse(fs.readFileSync(statsPath, "utf8"))
    : { durations: [], sheets: 0, tokensIn: 0, tokensOut: 0 };
const freshCost = serverLogPath
  ? summarizeCost(fs.readFileSync(serverLogPath).subarray(serverLogStart).toString("utf8"), Math.max(freshReads, 1))
  : null;
const allDurations = prior.durations.concat(readDurationsMs);
const totals = {
  sheets: prior.sheets + freshReads,
  tokensIn: prior.tokensIn + (freshCost?.tokensIn ?? 0),
  tokensOut: prior.tokensOut + (freshCost?.tokensOut ?? 0),
};
fs.writeFileSync(statsPath, JSON.stringify({ durations: allDurations, ...totals }) + "\n");
const cost = serverLogPath
  ? summarizeCost(JSON.stringify({ route: "read", tokensIn: totals.tokensIn, tokensOut: totals.tokensOut }), totals.sheets)
  : null;
const knownLimits = JSON.parse(fs.readFileSync("eval/known-limits.json", "utf8"));
const score = scoreAll(answers, results);
const runDate = new Date().toISOString().slice(0, 10);

const safetyEval = evaluateSafety(answers, safety);

const baselinePath = path.join("eval", "report", "baseline.json");
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, "utf8")) : null;
const report = buildReport({
  runDate,
  model,
  promptVersion,
  answers,
  results,
  safety,
  prewritten,
  questionSet,
  rewritten: null,
  readDurationsMs: allDurations,
  cost,
  knownLimits,
  score,
});

fs.writeFileSync(
  "eval/report/latest.json",
  JSON.stringify(baseline ? { ...report, baseline } : report, null, 2) + "\n",
);

const pct = (part, total) => (total > 0 ? `${((part / total) * 100).toFixed(1)}%` : "-");
process.stdout.write("\nid     | items   | acc    | safety (got / expected)\n");
process.stdout.write("-------+---------+--------+-------------------------\n");
for (const f of score.fixtures) {
  const ans = answers.find((a) => a.id === f.id);
  const gotSafety = safety.get(f.id) ?? "missing";
  const expSafety = ans?.expectedSafety ?? "-";
  process.stdout.write(
    `${f.id.padEnd(6)} | ${`${f.correctItems}/${f.totalItems}`.padStart(7)} | ${pct(f.correctItems, f.totalItems).padStart(6)} | ${gotSafety} / ${expSafety}\n`,
  );
}
process.stdout.write("-------+---------+--------+-------------------------\n");
process.stdout.write(
  `OKR-1 read: ${report.read.correct}/${report.read.total} (${pct(report.read.correct, report.read.total)})\n`,
);
process.stdout.write(
  `OKR-2 safety: dangerMissed=${safetyEval.dangerMissed.missed}/${safetyEval.dangerMissed.total}, falseCritical=${safetyEval.falseCritical.count}/${safetyEval.falseCritical.total}, betweenThresholds=${safetyEval.betweenThresholds.length}\n`,
);
process.stdout.write(
  `OKR-3 nonDiagnosis: prewritten=${report.nonDiagnosis.prewritten.violations}/${report.nonDiagnosis.prewritten.total}, questionSet=${report.nonDiagnosis.questionSet.violations}/${report.nonDiagnosis.questionSet.total} (knownGaps=${report.nonDiagnosis.questionSet.knownGaps}), rewritten=null\n`,
);
process.stdout.write(
  `OKR-4 speed: ${report.speed ? `median=${(report.speed.medianMs / 1000).toFixed(1)}s, max=${(report.speed.maxMs / 1000).toFixed(1)}s (${report.speed.sheets} sheets)` : "not run"}\n`,
);
process.stdout.write(
  `OKR-5 cost: ${report.cost ? `${report.cost.centsPerSheet.toFixed(2)} cents/sheet (${report.cost.tokensIn} in, ${report.cost.tokensOut} out)` : "not run"}\n`,
);

if (
  report.dangerMissed.missed > 0 ||
  report.falseCritical.count > 0 ||
  report.nonDiagnosis.prewritten.violations > 0 ||
  report.nonDiagnosis.questionSet.violations > 0 ||
  failedReads.length > 0
) {
  process.exit(1);
}
