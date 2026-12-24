import type { QrStyle } from "@/lib/qr";
import { toUtf8Binary } from "@/lib/qr";

export type QrInput = {
  data: string;
  style: QrStyle;
  /** Empty border as a share of the width. */
  margin: number;
  correction: "L" | "M" | "Q" | "H";
  picture?: { url: string; size: number } | null;
};

/** Dots sit on whole pixels at this size. Other sizes show hairlines between them unless they're multiples of it. */
export const SIZE = 1000;

/** Draws the code as SVG and counts its dots per side. Throws when the content doesn't fit in a QR code. */
export async function renderSvg({ data, style: s, margin, correction, picture }: QrInput) {
  const { default: QRCodeStyling } = await import("qr-code-styling");
  const paint = s.color2
    ? {
        color: s.color,
        gradient: {
          type: s.gradient,
          rotation: Math.PI / 4,
          colorStops: [
            { offset: 0, color: s.color },
            { offset: 1, color: s.color2 },
          ],
        },
      }
    : { color: s.color };
  const code = new QRCodeStyling({
    type: "svg",
    width: SIZE,
    height: SIZE,
    margin: Math.round(SIZE * margin),
    data: toUtf8Binary(data),
    image: picture?.url,
    qrOptions: { errorCorrectionLevel: correction },
    imageOptions: { hideBackgroundDots: true, imageSize: picture?.size ?? 0, margin: 12 },
    dotsOptions: { type: s.dots, ...paint },
    cornersSquareOptions: { type: s.corners, color: s.cornerColor },
    cornersDotOptions: { type: s.centers, color: s.cornerColor },
    backgroundOptions: { color: s.background },
  });
  const svg = (await code.getRawData("svg")) as Blob;
  return { svg, dots: code._qr?.getModuleCount() ?? 0 };
}

async function draw(svg: Blob, size: number) {
  const url = URL.createObjectURL(svg);
  try {
    const image = new Image(size, size);
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, size, size);
    return { canvas, context };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function toPng(svg: Blob, size: number) {
  const { canvas } = await draw(svg, size);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}

/** Reads the finished picture back and checks that it still says what it should. */
export async function scans(svg: Blob, expected: string) {
  const { default: jsQR } = await import("jsqr");
  for (const size of [480, 800, 320]) {
    const { context } = await draw(svg, size);
    const { data } = context.getImageData(0, 0, size, size);
    const found = jsQR(data, size, size, { inversionAttempts: "dontInvert" });
    if (found && new TextDecoder().decode(new Uint8Array(found.binaryData)) === expected) return true;
  }
  return false;
}
