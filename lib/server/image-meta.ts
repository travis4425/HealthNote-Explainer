import type { ImageMime } from "@/lib/types";

export const MIN_LONG_SIDE_PX = 400;
export const MAX_LONG_SIDE_PX = 4096;
export const MIN_SHORT_SIDE_PX = 200;

export type ImageMetaResult =
  | { ok: true; width: number; height: number }
  | { ok: false; code: "IMAGE_TYPE" | "IMAGE_DIMENSIONS" };

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

function startsWithBytes(buf: Buffer, expected: readonly number[]): boolean {
  if (buf.length < expected.length) {
    return false;
  }
  for (let i = 0; i < expected.length; i += 1) {
    if (buf[i] !== expected[i]) {
      return false;
    }
  }
  return true;
}

function readPngDimensions(
  buf: Buffer,
): { width: number; height: number } | null {
  if (buf.length < 24) {
    return null;
  }
  // IHDR chunk starts at byte 8 (4-byte length, 4-byte "IHDR" type, then width/height).
  if (
    buf[12] !== 0x49 ||
    buf[13] !== 0x48 ||
    buf[14] !== 0x44 ||
    buf[15] !== 0x52
  ) {
    return null;
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width === 0 || height === 0) {
    return null;
  }
  return { width, height };
}

function isSofMarker(marker: number): boolean {
  return (
    marker >= 0xc0 &&
    marker <= 0xcf &&
    marker !== 0xc4 &&
    marker !== 0xc8 &&
    marker !== 0xcc
  );
}

function readJpegDimensions(
  buf: Buffer,
): { width: number; height: number } | null {
  let offset = 2;
  while (offset < buf.length) {
    if (buf[offset] !== 0xff) {
      return null;
    }
    while (offset < buf.length && buf[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buf.length) {
      return null;
    }

    const marker = buf[offset];
    offset += 1;

    if (
      marker === 0xd8 ||
      marker === 0x01 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      continue;
    }
    if (marker === 0xd9 || marker === 0xda || marker === 0x00) {
      return null;
    }

    if (offset + 2 > buf.length) {
      return null;
    }
    const segmentLength = buf.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buf.length) {
      return null;
    }

    if (isSofMarker(marker)) {
      if (segmentLength < 7) {
        return null;
      }
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      if (width === 0 || height === 0) {
        return null;
      }
      return { width, height };
    }

    offset += segmentLength;
  }
  return null;
}

/**
 * Verify image magic bytes match the declared MIME type and validate pixel
 * dimensions from the image header without decoding the full pixel buffer.
 */
export function parseImageMeta(
  mime: ImageMime,
  base64: string,
): ImageMetaResult {
  const buf = Buffer.from(base64, "base64");

  let dims: { width: number; height: number } | null = null;
  if (mime === "image/png") {
    if (!startsWithBytes(buf, PNG_MAGIC)) {
      return { ok: false, code: "IMAGE_TYPE" };
    }
    dims = readPngDimensions(buf);
  } else {
    if (!startsWithBytes(buf, JPEG_MAGIC)) {
      return { ok: false, code: "IMAGE_TYPE" };
    }
    dims = readJpegDimensions(buf);
  }

  if (!dims) {
    return { ok: false, code: "IMAGE_TYPE" };
  }

  const longSide = Math.max(dims.width, dims.height);
  const shortSide = Math.min(dims.width, dims.height);
  if (
    longSide < MIN_LONG_SIDE_PX ||
    longSide > MAX_LONG_SIDE_PX ||
    shortSide < MIN_SHORT_SIDE_PX
  ) {
    return { ok: false, code: "IMAGE_DIMENSIONS" };
  }

  return { ok: true, width: dims.width, height: dims.height };
}
