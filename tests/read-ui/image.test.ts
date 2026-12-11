import { readFileSync } from "node:fs";
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";
import { fitSize, MAX_BASE64_CHARS, resizeToJpegBase64 } from "@/lib/client/image";
import type { ImageDeps } from "@/lib/client/image";

const deps: ImageDeps = {
  async decode(blob) {
    const img = await loadImage(Buffer.from(await blob.arrayBuffer()));
    return { width: img.width, height: img.height, source: img };
  },
  createCanvas: (w, h) => createCanvas(w, h) as never,
  encodeJpegBase64: (canvas, quality) => (canvas as unknown as { toBuffer(mime: "image/jpeg", quality: number): Buffer }).toBuffer("image/jpeg", Math.round(quality * 100)).toString("base64"),
};

// Chèn đoạn APP1 "Exif" giả ngay sau SOI để mô phỏng ảnh điện thoại.
function withExif(jpeg: Buffer): Buffer {
  const payload = Buffer.concat([Buffer.from("Exif\0\0"), Buffer.from("FAKE_GPS_21.0278N_105.8342E")]);
  const seg = Buffer.concat([Buffer.from([0xff, 0xe1, (payload.length + 2) >> 8, (payload.length + 2) & 0xff]), payload]);
  return Buffer.concat([jpeg.subarray(0, 2), seg, jpeg.subarray(2)]);
}

async function jpegOf(width: number, height: number, draw: (ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>) => void) {
  const canvas = createCanvas(width, height);
  draw(canvas.getContext("2d"));
  return canvas.toBuffer("image/jpeg", 90);
}

describe("resizeToJpegBase64", () => {
  it("fitSize không phóng to và giữ tỉ lệ", () => {
    expect(fitSize(3200, 2400)).toEqual({ width: 1600, height: 1200 });
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("ảnh fixture có EXIF: đầu ra mất EXIF, ≤ 3.000.000 ký tự, cạnh dài ≤ 1600", async () => {
    const png = await loadImage(readFileSync(path.join(process.cwd(), "fixtures", "vi-01.png")));
    const base = await jpegOf(png.width * 2, png.height * 2, (ctx) => ctx.drawImage(png, 0, 0, png.width * 2, png.height * 2));
    const input = withExif(base);
    expect(input.includes("Exif")).toBe(true);
    expect(input.includes("FAKE_GPS")).toBe(true);

    const b64 = await resizeToJpegBase64(new Blob([new Uint8Array(input)], { type: "image/jpeg" }), deps);
    const out = Buffer.from(b64, "base64");
    expect(out.subarray(0, 2).equals(Buffer.from([0xff, 0xd8]))).toBe(true);
    expect(out.includes("Exif")).toBe(false);
    expect(out.includes("FAKE_GPS")).toBe(false);
    expect(b64.length).toBeLessThanOrEqual(MAX_BASE64_CHARS);
    const decoded = await loadImage(out);
    expect(Math.max(decoded.width, decoded.height)).toBeLessThanOrEqual(1600);
  });

  it("ảnh nhiễu lớn vẫn ≤ 3.000.000 ký tự", async () => {
    const noisy = await jpegOf(3200, 2400, (ctx) => {
      for (let i = 0; i < 4000; i++) {
        ctx.fillStyle = `rgb(${(i * 53) % 256},${(i * 97) % 256},${(i * 193) % 256})`;
        ctx.fillRect((i * 37) % 3200, (i * 71) % 2400, 40, 40);
      }
    });
    const b64 = await resizeToJpegBase64(new Blob([new Uint8Array(withExif(noisy))]), deps);
    expect(b64.length).toBeLessThanOrEqual(MAX_BASE64_CHARS);
    expect(Buffer.from(b64, "base64").includes("Exif")).toBe(false);
  });
});
