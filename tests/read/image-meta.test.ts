import { describe, expect, it } from "vitest";
import { parseImageMeta } from "@/lib/server/image-meta";

function makePngBase64(width: number, height: number): string {
  const buf = Buffer.alloc(29);
  // PNG signature
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  // IHDR chunk length = 13
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf.toString("base64");
}

function makeJpegBase64(width: number, height: number): string {
  const buf = Buffer.alloc(15);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xc0; // SOF0
  buf.writeUInt16BE(11, 4);
  buf[6] = 8; // precision
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  return buf.toString("base64");
}

describe("parseImageMeta", () => {
  it("accepts valid PNG and JPEG headers within dimension bounds", () => {
    expect(parseImageMeta("image/png", makePngBase64(800, 600))).toEqual({
      ok: true,
      width: 800,
      height: 600,
    });
    expect(parseImageMeta("image/jpeg", makeJpegBase64(1200, 900))).toEqual({
      ok: true,
      width: 1200,
      height: 900,
    });
    expect(parseImageMeta("image/png", makePngBase64(400, 200))).toEqual({
      ok: true,
      width: 400,
      height: 200,
    });
    expect(parseImageMeta("image/jpeg", makeJpegBase64(4096, 200))).toEqual({
      ok: true,
      width: 4096,
      height: 200,
    });
  });

  it("rejects mismatched magic bytes or corrupt headers with IMAGE_TYPE", () => {
    expect(parseImageMeta("image/jpeg", makePngBase64(800, 600))).toEqual({
      ok: false,
      code: "IMAGE_TYPE",
    });
    expect(parseImageMeta("image/png", makeJpegBase64(800, 600))).toEqual({
      ok: false,
      code: "IMAGE_TYPE",
    });
    expect(
      parseImageMeta("image/png", Buffer.from("FAKE_NOT_IMAGE").toString("base64")),
    ).toEqual({
      ok: false,
      code: "IMAGE_TYPE",
    });
  });

  it("rejects out-of-range dimensions with IMAGE_DIMENSIONS", () => {
    expect(parseImageMeta("image/png", makePngBase64(399, 300))).toEqual({
      ok: false,
      code: "IMAGE_DIMENSIONS",
    });
    expect(parseImageMeta("image/png", makePngBase64(4097, 1000))).toEqual({
      ok: false,
      code: "IMAGE_DIMENSIONS",
    });
    expect(parseImageMeta("image/jpeg", makeJpegBase64(800, 199))).toEqual({
      ok: false,
      code: "IMAGE_DIMENSIONS",
    });
  });
});
