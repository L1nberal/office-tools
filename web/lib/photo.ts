/**
 * The background model looks at 1024 × 1024 pixels whatever we send, so a small copy finds the
 * same outline. The full-size photo stays here and gets that outline applied to it.
 */
import { ConversionError } from "./convert-client";

const UPLOAD_SIDE = 1600;
const MAX_PIXELS = 25_000_000;

export function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

export const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no blob"))), type, quality),
  );

export async function shrinkForUpload(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ConversionError("unsupported_type", "This image is damaged or isn't a JPG, PNG or WebP.");
  });
  const scale = Math.min(1, UPLOAD_SIDE / Math.max(bitmap.width, bitmap.height));
  const { canvas, context } = canvasOf(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale)),
  );
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return toBlob(canvas, "image/jpeg", 0.92);
}

/** Cuts the full-size photo along the outline of the small cutout. */
export async function applyCutout(file: File, cutout: Blob) {
  const [photo, outline] = await Promise.all([createImageBitmap(file), createImageBitmap(cutout)]);
  try {
    // Phones cap how large a canvas can be, and return blank or no pictures above it.
    for (const limit of [MAX_PIXELS, 12_000_000, 4_000_000]) {
      const scale = Math.min(1, Math.sqrt(limit / (photo.width * photo.height)));
      try {
        const { canvas, context } = canvasOf(Math.floor(photo.width * scale) || 1, Math.floor(photo.height * scale) || 1);
        context.fillRect(0, 0, 1, 1);
        if (context.getImageData(0, 0, 1, 1).data[3] !== 255) continue;
        context.clearRect(0, 0, 1, 1);
        context.drawImage(photo, 0, 0, canvas.width, canvas.height);
        context.globalCompositeOperation = "destination-in";
        context.drawImage(outline, 0, 0, canvas.width, canvas.height);
        return await toBlob(canvas, "image/png");
      } catch {
        // Try again smaller.
      }
    }
    return cutout;
  } finally {
    photo.close();
    outline.close();
  }
}
