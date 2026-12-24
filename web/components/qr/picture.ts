export type PictureShape = "original" | "rounded" | "circle";

/** Large enough for a 4000 px download, small enough to keep the SVG light. */
const EDGE = 640;

export async function loadPicture(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error("too large");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    // The decoded image stays usable after its address is released.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Crops to a square for the rounded and circle shapes, and keeps the proportions otherwise. */
export function shapePicture(image: HTMLImageElement, shape: PictureShape) {
  // SVG files without a size report zero.
  const width = image.naturalWidth || EDGE;
  const height = image.naturalHeight || EDGE;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  if (shape === "original") {
    const scale = EDGE / Math.max(width, height);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
  } else {
    canvas.width = canvas.height = EDGE;
    context.beginPath();
    context.roundRect(0, 0, EDGE, EDGE, shape === "circle" ? EDGE / 2 : EDGE * 0.2);
    context.clip();
    const scale = EDGE / Math.min(width, height);
    context.drawImage(image, (EDGE - width * scale) / 2, (EDGE - height * scale) / 2, width * scale, height * scale);
  }
  return canvas.toDataURL("image/png");
}
