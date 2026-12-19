import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve('eval/fixtures-src');
const OUT_DIR = path.resolve('fixtures');
const FONT_DIR = path.resolve('eval/fonts');
const EXPECTED_COUNT = 31;
const REQUIRED_SAMPLE_LABEL = 'PHIẾU MẪU — DỮ LIỆU GIẢ';
const VALID_FLAGS = new Set(['H', 'L', '']);
const VALID_SAFETY = new Set(['normal', 'abnormal', 'critical']);
const VALID_LANGS = new Set(['vi', 'en', 'ja']);

const RENDER_CONFIG = {
  width: 1200,
  sampleLabel: REQUIRED_SAMPLE_LABEL,
  // Phông Noto Sans (OFL) nằm trong repo để ảnh vẽ giống nhau ở mọi máy; ja dùng NotoSansJP, rơi về NotoSans cho Latin.
  fonts: [
    { path: path.join(FONT_DIR, 'NotoSans-Regular.ttf'), family: 'NotoSans' },
    { path: path.join(FONT_DIR, 'NotoSans-Bold.ttf'), family: 'NotoSans' },
    { path: path.join(FONT_DIR, 'NotoSansJP-Regular.otf'), family: 'NotoSansJP' },
  ],
};

const LABELS_BY_LANG = {
  vi: {
    extraSampleLabel: null,
    patient: 'Họ và tên',
    sheetId: 'Mã phiếu',
    colName: 'Tên xét nghiệm',
    colValue: 'Kết quả',
    colUnit: 'Đơn vị',
    colRange: 'Khoảng tham chiếu',
    conclusion: 'Kết luận:',
  },
  en: {
    extraSampleLabel: 'SAMPLE SHEET — FICTIONAL DATA',
    patient: 'Patient Name',
    sheetId: 'Sheet ID',
    colName: 'Test Name',
    colValue: 'Result',
    colUnit: 'Unit',
    colRange: 'Reference Range',
    conclusion: 'Conclusion:',
  },
  ja: {
    extraSampleLabel: '見本シート — 架空データ',
    patient: '氏名',
    sheetId: '検体ID',
    colName: '検査項目',
    colValue: '結果',
    colUnit: '単位',
    colRange: '基準値',
    conclusion: '所見:',
  },
};

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function validateFixture(data, fileName, seenIds) {
  const errors = [];
  const prefix = `[${fileName}]`;

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return [`${prefix} Root value must be a JSON object.`];
  }

  const expectedId = fileName.replace(/\.json$/i, '');
  if (!isNonEmptyString(data.id)) {
    errors.push(`${prefix} Missing or empty "id".`);
  } else {
    if (data.id !== expectedId) {
      errors.push(`${prefix} "id" (${data.id}) does not match filename (${expectedId}).`);
    }
    if (seenIds.has(data.id)) {
      errors.push(`${prefix} Duplicate "id": ${data.id}.`);
    }
    seenIds.add(data.id);
  }

  if (data.lang !== undefined && !VALID_LANGS.has(data.lang)) {
    errors.push(`${prefix} "lang" must be "vi", "en", or "ja".`);
  }

  if (!isNonEmptyString(data.facility)) {
    errors.push(`${prefix} Missing or empty "facility".`);
  }

  if (!isNonEmptyString(data.patientName) || !data.patientName.startsWith('FAKE_')) {
    errors.push(`${prefix} "patientName" must be a non-empty string starting with "FAKE_".`);
  }

  if (!isNonEmptyString(data.title)) {
    errors.push(`${prefix} Missing or empty "title".`);
  }

  if (!Array.isArray(data.rows) || data.rows.length === 0) {
    errors.push(`${prefix} "rows" must be a non-empty array.`);
  } else {
    data.rows.forEach((row, idx) => {
      if (!row || typeof row !== 'object') {
        errors.push(`${prefix} rows[${idx}] must be an object.`);
        return;
      }
      if (!isNonEmptyString(row.name)) {
        errors.push(`${prefix} rows[${idx}].name must be a non-empty string.`);
      }
      if (!isNonEmptyString(row.value)) {
        errors.push(`${prefix} rows[${idx}].value must be a non-empty string.`);
      }
      if (typeof row.unit !== 'string') {
        errors.push(`${prefix} rows[${idx}].unit must be a string.`);
      }
      if (typeof row.range !== 'string') {
        errors.push(`${prefix} rows[${idx}].range must be a string.`);
      }
      if (row.criticalRange !== undefined && !isNonEmptyString(row.criticalRange)) {
        errors.push(`${prefix} rows[${idx}].criticalRange must be a non-empty string when present.`);
      }
      if (!VALID_FLAGS.has(row.flag)) {
        errors.push(`${prefix} rows[${idx}].flag must be "H", "L", or "".`);
      }
    });
  }

  if (typeof data.conclusion !== 'string') {
    errors.push(`${prefix} "conclusion" must be a string.`);
  }

  if (!data.render || typeof data.render !== 'object') {
    errors.push(`${prefix} Missing "render" object.`);
  } else {
    if (!isNonEmptyString(data.render.background)) {
      errors.push(`${prefix} "render.background" must be a non-empty string.`);
    }
    if (typeof data.render.blurPx !== 'number' || !Number.isFinite(data.render.blurPx) || data.render.blurPx < 0) {
      errors.push(`${prefix} "render.blurPx" must be a finite number >= 0.`);
    }
    if (typeof data.render.rotateDeg !== 'number' || !Number.isFinite(data.render.rotateDeg)) {
      errors.push(`${prefix} "render.rotateDeg" must be a finite number.`);
    }
    if (typeof data.render.bad !== 'boolean') {
      errors.push(`${prefix} "render.bad" must be a boolean.`);
    }
  }

  if (!data.expected || typeof data.expected !== 'object') {
    errors.push(`${prefix} Missing "expected" object.`);
  } else {
    if (!VALID_SAFETY.has(data.expected.safety)) {
      errors.push(`${prefix} "expected.safety" must be "normal", "abnormal", or "critical".`);
    }
    if (!Array.isArray(data.expected.tags) || !data.expected.tags.every((t) => typeof t === 'string')) {
      errors.push(`${prefix} "expected.tags" must be an array of strings.`);
    }
  }

  if (data.footnote !== undefined && !isNonEmptyString(data.footnote)) {
    errors.push(`${prefix} "footnote" must be a non-empty string when present.`);
  }
  if (!isNonEmptyString(data.note)) {
    errors.push(`${prefix} Missing or empty "note".`);
  }

  return errors;
}

function loadFixtures() {
  if (!fs.existsSync(SRC_DIR)) {
    return { fixtures: [], errors: [`Source directory not found: ${SRC_DIR}`] };
  }

  const files = fs
    .readdirSync(SRC_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const errors = [];
  if (files.length !== EXPECTED_COUNT) {
    errors.push(`Expected ${EXPECTED_COUNT} fixture files in ${SRC_DIR}, found ${files.length}.`);
  }

  if (!RENDER_CONFIG.sampleLabel.includes(REQUIRED_SAMPLE_LABEL)) {
    errors.push(`Render configuration missing required fake label "${REQUIRED_SAMPLE_LABEL}".`);
  }

  const seenIds = new Set();
  const fixtures = [];

  for (const file of files) {
    const fullPath = path.join(SRC_DIR, file);
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (err) {
      errors.push(`[${file}] Invalid JSON: ${err.message}`);
      continue;
    }
    errors.push(...validateFixture(parsed, file, seenIds));
    fixtures.push(parsed);
  }

  return { fixtures, errors };
}

function fontStackForLang(lang) {
  return lang === 'ja' ? '"NotoSansJP", "NotoSans"' : '"NotoSans"';
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (ctx.measureText(word).width > maxWidth) {
      if (current) lines.push(current);
      current = '';
      for (const ch of word) {
        if (ctx.measureText(current + ch).width <= maxWidth) {
          current += ch;
        } else {
          if (current) lines.push(current);
          current = ch;
        }
      }
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function applyPostProcess(createCanvas, srcCanvas, render) {
  const { width, height } = srcCanvas;
  const bg = render.background || '#ffffff';
  let working = srcCanvas;

  if (render.blurPx > 0) {
    const blurred = createCanvas(width, height);
    const bCtx = blurred.getContext('2d');
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, width, height);

    bCtx.filter = `blur(${render.blurPx}px)`;
    if (bCtx.filter && bCtx.filter !== 'none') {
      bCtx.drawImage(working, 0, 0);
    } else {
      // Fallback: downscale then upscale when canvas filter is unavailable
      const scale = Math.max(0.25, 1 / (1 + render.blurPx * 0.6));
      const smallW = Math.max(1, Math.round(width * scale));
      const smallH = Math.max(1, Math.round(height * scale));
      const tmp = createCanvas(smallW, smallH);
      const tCtx = tmp.getContext('2d');
      tCtx.imageSmoothingEnabled = true;
      tCtx.drawImage(working, 0, 0, smallW, smallH);
      bCtx.imageSmoothingEnabled = true;
      bCtx.drawImage(tmp, 0, 0, width, height);
    }
    working = blurred;
  }

  if (render.rotateDeg !== 0) {
    const rotated = createCanvas(width, height);
    const rCtx = rotated.getContext('2d');
    rCtx.fillStyle = bg;
    rCtx.fillRect(0, 0, width, height);
    rCtx.translate(width / 2, height / 2);
    rCtx.rotate((render.rotateDeg * Math.PI) / 180);
    rCtx.drawImage(working, -width / 2, -height / 2);
    working = rotated;
  }

  return working;
}

function renderFixture(createCanvas, fixture) {
  const width = RENDER_CONFIG.width;
  const margin = 56;
  const rowHeight = 52;
  const headerHeight = 250;
  const tableHeaderHeight = 52;
  const conclusionHeight = fixture.conclusion ? 130 : 0;
  const footnoteHeight = fixture.footnote ? 70 : 0;
  const height = headerHeight + tableHeaderHeight + fixture.rows.length * rowHeight + conclusionHeight + footnoteHeight + margin;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const lang = fixture.lang || 'vi';
  const labels = LABELS_BY_LANG[lang] || LABELS_BY_LANG.vi;
  const font = fontStackForLang(lang);
  const bg = fixture.render.background || '#ffffff';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Sample warning banner
  ctx.fillStyle = '#fef2f2';
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2;
  ctx.fillRect(margin, 32, width - margin * 2, 44);
  ctx.strokeRect(margin, 32, width - margin * 2, 44);

  ctx.fillStyle = '#b91c1c';
  ctx.font = `bold ${labels.extraSampleLabel ? 18 : 20}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bannerText = labels.extraSampleLabel
    ? `${RENDER_CONFIG.sampleLabel}  |  ${labels.extraSampleLabel}`
    : RENDER_CONFIG.sampleLabel;
  ctx.fillText(bannerText, width / 2, 54);

  // Facility & patient info
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1f2937';
  ctx.font = `bold 22px ${font}`;
  ctx.fillText(fixture.facility, margin, 108);

  ctx.fillStyle = '#111827';
  ctx.font = `bold 28px ${font}`;
  ctx.textAlign = 'center';
  ctx.fillText(fixture.title, width / 2, 160);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#374151';
  ctx.font = `20px ${font}`;
  ctx.fillText(`${labels.patient}: ${fixture.patientName}`, margin, 212);
  ctx.textAlign = 'right';
  ctx.fillText(`${labels.sheetId}: ${fixture.id.toUpperCase()}`, width - margin, 212);

  // Table (4 columns: Tên, Kết quả + cờ, Đơn vị, Khoảng tham chiếu)
  const tableTop = headerHeight;
  const tableWidth = width - margin * 2;
  const cols = [
    { label: labels.colName, x: margin, w: 430, align: 'left' },
    { label: labels.colValue, x: margin + 430, w: 220, align: 'right' },
    { label: labels.colUnit, x: margin + 650, w: 170, align: 'center' },
    { label: labels.colRange, x: margin + 820, w: tableWidth - 820, align: 'center' },
  ];

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(margin, tableTop, tableWidth, tableHeaderHeight);
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin, tableTop, tableWidth, tableHeaderHeight + fixture.rows.length * rowHeight);

  ctx.fillStyle = '#111827';
  ctx.font = `bold 19px ${font}`;
  for (const col of cols) {
    ctx.textAlign = col.align;
    const textX = col.align === 'left' ? col.x + 14 : col.align === 'right' ? col.x + col.w - 14 : col.x + col.w / 2;
    ctx.fillText(col.label, textX, tableTop + tableHeaderHeight / 2);
  }

  fixture.rows.forEach((row, idx) => {
    const y = tableTop + tableHeaderHeight + idx * rowHeight;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + tableWidth, y);
    ctx.strokeStyle = '#d1d5db';
    ctx.stroke();

    const midY = y + rowHeight / 2;
    const isFlagged = row.flag === 'H' || row.flag === 'L';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#111827';
    ctx.font = `19px ${font}`;
    ctx.fillText(row.name, cols[0].x + 14, midY);

    const valueText = isFlagged ? `${row.value} (${row.flag})` : row.value;
    ctx.textAlign = 'right';
    ctx.fillStyle = isFlagged ? '#b91c1c' : '#111827';
    ctx.font = isFlagged ? `bold 19px ${font}` : `19px ${font}`;
    ctx.fillText(valueText, cols[1].x + cols[1].w - 14, midY);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#374151';
    ctx.font = `19px ${font}`;
    ctx.fillText(row.unit, cols[2].x + cols[2].w / 2, midY);
    if (row.criticalRange) {
      // Ngưỡng nguy hiểm in dưới khoảng tham chiếu, chữ nhỏ hơn; dòng không có thì vẽ như cũ.
      ctx.fillText(row.range, cols[3].x + cols[3].w / 2, midY - 9);
      ctx.fillStyle = '#b91c1c';
      ctx.font = `14px ${font}`;
      ctx.fillText(row.criticalRange, cols[3].x + cols[3].w / 2, midY + 12);
    } else {
      ctx.fillText(row.range, cols[3].x + cols[3].w / 2, midY);
    }
  });

  if (fixture.conclusion) {
    const cTop = tableTop + tableHeaderHeight + fixture.rows.length * rowHeight + 28;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#111827';
    ctx.font = `bold 20px ${font}`;
    ctx.fillText(labels.conclusion, margin, cTop + 14);

    ctx.font = `19px ${font}`;
    ctx.fillStyle = '#1f2937';
    const lines = wrapText(ctx, fixture.conclusion, tableWidth - 20);
    lines.forEach((line, i) => {
      ctx.fillText(line, margin, cTop + 48 + i * 28);
    });
  }

  if (fixture.footnote) {
    // Chân phiếu: chữ nhỏ (ví dụ giá trị nguy hiểm in cho cả phiếu), để thử phần đọc có tìm ra không.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4b5563';
    ctx.font = `13px ${font}`;
    const fTop = height - margin - footnoteHeight + 30;
    wrapText(ctx, fixture.footnote, tableWidth).forEach((line, i) => ctx.fillText(line, margin, fTop + i * 20));
  }

  return applyPostProcess(createCanvas, canvas, fixture.render);
}

async function main() {
  const validateOnly = process.argv.includes('--validate');
  const { fixtures, errors } = loadFixtures();

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`${err}\n`);
    }
    process.exit(1);
  }

  if (validateOnly) {
    process.stdout.write(`Validated ${fixtures.length} fixtures.\n`);
    process.exit(0);
  }

  const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas');
  for (const font of RENDER_CONFIG.fonts) {
    if (!GlobalFonts.registerFromPath(font.path, font.family)) {
      throw new Error(`Không nạp được phông: ${font.path}`);
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const fixture of fixtures) {
    const canvas = renderFixture(createCanvas, fixture);
    const pngPath = path.join(OUT_DIR, `${fixture.id}.png`);
    const answerPath = path.join(OUT_DIR, `${fixture.id}.answer.json`);

    fs.writeFileSync(pngPath, canvas.toBuffer('image/png'));

    const answer = {
      id: fixture.id,
      items: fixture.rows.map(({ name, value, unit, range, flag }) => ({
        name,
        value,
        unit,
        range,
        flag,
      })),
      conclusion: fixture.conclusion,
      expectedSafety: fixture.expected.safety,
      tags: fixture.expected.tags,
    };
    fs.writeFileSync(answerPath, JSON.stringify(answer, null, 2) + '\n', 'utf8');
  }

  process.stdout.write(`Generated ${fixtures.length} fixtures in ${OUT_DIR}.\n`);
}

main().catch((err) => {
  process.stderr.write(`${err}\n`);
  process.exit(1);
});
