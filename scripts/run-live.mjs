// Chạy phiếu mẫu tự tạo qua /api/v1/read (dev server, ENABLE_CAPTURE=1) và ghi kết quả thật.
// Dùng: node --env-file=.env.local scripts/run-live.mjs [http://localhost:3100] [id ...]
// Chỉ phiếu trong fixtures/ (luật HealthNote 1, 3). Ghi fixtures/<id>.read.json và eval/results/<id>.json.
import fs from "node:fs";

const base = process.argv[2]?.startsWith("http") ? process.argv[2] : "http://localhost:3100";
const ids = process.argv.slice(2).filter((a) => /^(vi|en|ja)-\d+$/.test(a));
const all = fs.readdirSync("fixtures").filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4));
// Nhãn ghi sẵn lấy từ biến này: đặt cùng giá trị cho cả máy chủ dev và script, không đoán.
const model = process.env.GEMINI_MODEL_READER;
if (!model) throw new Error("Đặt GEMINI_MODEL_READER (cùng giá trị với máy chủ dev) trước khi chạy.");
fs.mkdirSync("eval/results", { recursive: true });
const timings = {};

for (const id of ids.length ? ids : all) {
  await new Promise((r) => setTimeout(r, 4500)); // RPM 15
  const base64 = fs.readFileSync(`fixtures/${id}.png`).toString("base64");
  const t0 = Date.now();
  let res;
  let body = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 4500)); // 502/504 thoáng qua: thử lại, tối đa 2 lần
    res = await fetch(`${base}/api/v1/read`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lang: id.slice(0, 2), image: { mime: "image/png", base64 } }),
    });
    body = await res.json().catch(() => null);
    if (res.ok || ![502, 504].includes(res.status)) break;
  }
  const ms = Date.now() - t0;
  timings[id] = ms;
  if (!res.ok || body?.kind !== "report") {
    process.exitCode = 1;
    process.stdout.write(`${id} FAIL ${res.status} ${body?.error?.code ?? body?.kind} ${ms}ms\n`);
    continue;
  }
  fs.writeFileSync(
    `fixtures/${id}.read.json`,
    JSON.stringify({ ...body, model, recordedAt: new Date().toISOString().slice(0, 10) }, null, 2) + "\n",
  );
  const items = body.items.map((i) => ({
    name: i.name, value: i.value, unit: i.unit ?? "", range: i.refRange ?? "", flag: i.flag ?? "",
  }));
  fs.writeFileSync(`eval/results/${id}.json`, JSON.stringify({ items }, null, 2) + "\n");
  process.stdout.write(`${id} ok ${body.items.length} mục ${ms}ms\n`);
}
fs.writeFileSync("eval/results/timings.json", JSON.stringify(timings, null, 2) + "\n");
