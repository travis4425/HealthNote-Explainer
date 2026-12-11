export const MAX_EDGE = 1600;
export const MAX_BASE64_CHARS = 3_000_000;

export type CanvasLike = {
  getContext(type: "2d"): { drawImage(image: never, dx: number, dy: number, dw: number, dh: number): void } | null;
};

export type ImageDeps = {
  // Giải mã ảnh (đã xoay đúng chiều theo EXIF nếu nền tảng hỗ trợ).
  decode(blob: Blob): Promise<{ width: number; height: number; source: unknown }>;
  createCanvas(width: number, height: number): CanvasLike;
  // Trả base64 thuần (không có tiền tố data:), JPEG, quality 0..1.
  encodeJpegBase64(canvas: CanvasLike, quality: number): string;
};

export function fitSize(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export const browserDeps: ImageDeps = {
  async decode(blob) {
    const bitmap = await createImageBitmap(blob);
    return { width: bitmap.width, height: bitmap.height, source: bitmap };
  },
  createCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas as unknown as CanvasLike;
  },
  encodeJpegBase64(canvas, quality) {
    return (canvas as unknown as HTMLCanvasElement).toDataURL("image/jpeg", quality).split(",")[1] ?? "";
  },
};

// Vẽ lại qua canvas nên EXIF mất; thu nhỏ tới khi base64 ≤ 3.000.000 ký tự.
export async function resizeToJpegBase64(blob: Blob, deps: ImageDeps = browserDeps): Promise<string> {
  const img = await deps.decode(blob);
  let edge = MAX_EDGE;
  for (let attempt = 0; attempt < 6; attempt++) {
    const size = fitSize(img.width, img.height, edge);
    const canvas = deps.createCanvas(size.width, size.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img.source as never, 0, 0, size.width, size.height);
    for (const quality of [0.85, 0.7, 0.55]) {
      const base64 = deps.encodeJpegBase64(canvas, quality);
      if (base64.length > 0 && base64.length <= MAX_BASE64_CHARS) return base64;
    }
    edge = Math.round(edge * 0.75);
  }
  throw new Error("too large");
}
