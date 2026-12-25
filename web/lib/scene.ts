/** Draws the photo while people choose what to keep, and the background breaking up afterwards. */
import { findParts, type Parts } from "./parts";
import { canvasOf, toBlob } from "./photo";

const SCENE_SIDE = 1200;
const PARTS_SIDE = 512;
const MOST_PIECES = 5000;

export type Scene = { width: number; height: number; photo: HTMLCanvasElement; cutout: HTMLCanvasElement; parts: Parts };

function fit(source: { width: number; height: number }, side: number) {
  const scale = Math.min(1, side / Math.max(source.width, source.height));
  return [Math.max(1, Math.round(source.width * scale)), Math.max(1, Math.round(source.height * scale))] as const;
}

function copy(source: CanvasImageSource, width: number, height: number) {
  const made = canvasOf(width, height);
  made.context.drawImage(source, 0, 0, width, height);
  return made;
}

/** @param photo The small copy that was uploaded. @param cutout What came back for it. */
export async function openScene(photo: Blob, cutout: Blob): Promise<Scene> {
  const [before, after] = await Promise.all([createImageBitmap(photo), createImageBitmap(cutout)]);
  try {
    const [width, height] = fit(after, SCENE_SIDE);
    const [columns, rows] = fit(after, PARTS_SIDE);
    const pixels = copy(after, columns, rows).context.getImageData(0, 0, columns, rows).data;
    const alpha = new Uint8Array(columns * rows);
    for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4 + 3];
    return {
      width,
      height,
      photo: copy(before, width, height).canvas,
      cutout: copy(after, width, height).canvas,
      parts: findParts(alpha, columns, rows),
    };
  } finally {
    before.close();
    after.close();
  }
}

/** The picture with only the parts that pass. */
function only(picture: CanvasImageSource, width: number, height: number, parts: Parts, keep: (id: number) => boolean) {
  const mask = canvasOf(parts.width, parts.height);
  const pixels = mask.context.createImageData(parts.width, parts.height);
  for (let i = 0; i < parts.belongs.length; i++) pixels.data[i * 4 + 3] = keep(parts.belongs[i]) ? 255 : 0;
  mask.context.putImageData(pixels, 0, 0);
  const { canvas, context } = copy(picture, width, height);
  context.globalCompositeOperation = "destination-in";
  context.drawImage(mask.canvas, 0, 0, width, height);
  return canvas;
}

export const keptLayer = ({ cutout, width, height, parts }: Scene, kept: ReadonlySet<number>) =>
  only(cutout, width, height, parts, (id) => kept.has(id));

/** The server's cutout without the parts people turned off. */
export async function keepParts(cutout: Blob, parts: Parts, kept: ReadonlySet<number>) {
  if (kept.size === parts.list.length) return cutout;
  const picture = await createImageBitmap(cutout);
  try {
    return await toBlob(only(picture, picture.width, picture.height, parts, (id) => kept.has(id)), "image/png");
  } finally {
    picture.close();
  }
}

/** A small picture of one part, for its button. */
export function thumbnail(scene: Scene, id: number, side = 96) {
  const { parts, width, height } = scene;
  const { left, top, right, bottom } = parts.list[id - 1];
  const across = width / parts.width;
  const down = height / parts.height;
  const w = (right - left) * across;
  const h = (bottom - top) * down;
  const scale = side / Math.max(w, h);
  const { canvas, context } = canvasOf(side, side);
  context.drawImage(
    keptLayer(scene, new Set([id])),
    left * across, top * down, w, h,
    (side - w * scale) / 2, (side - h * scale) / 2, w * scale, h * scale,
  );
  return canvas.toDataURL();
}

function drawOutline(target: CanvasRenderingContext2D, layer: HTMLCanvasElement, color: string, thickness: number, glow = "") {
  const { canvas, context } = copy(layer, layer.width, layer.height);
  context.globalCompositeOperation = "source-in";
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const ring = canvasOf(canvas.width, canvas.height);
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * 2 * Math.PI;
    ring.context.drawImage(canvas, Math.cos(angle) * thickness, Math.sin(angle) * thickness);
  }
  target.save();
  if (glow) {
    target.shadowColor = glow;
    target.shadowBlur = thickness * 6;
    target.drawImage(ring.canvas, 0, 0);
  }
  target.drawImage(ring.canvas, 0, 0);
  target.restore();
}

/** Kept parts are bright with a glowing outline. Everything else is dimmed. */
export function drawChoice(target: CanvasRenderingContext2D, scene: Scene, kept: ReadonlySet<number>) {
  const { width, height, photo, cutout, parts } = scene;
  const thickness = Math.max(2, Math.max(width, height) / 300);
  target.clearRect(0, 0, width, height);
  target.drawImage(photo, 0, 0);
  if (kept.size < parts.list.length) {
    const rest = only(cutout, width, height, parts, (id) => id > 0 && !kept.has(id));
    drawOutline(target, rest, "#fff", thickness * 0.6);
    target.drawImage(rest, 0, 0);
  }
  target.fillStyle = "rgb(23 19 43 / 0.6)";
  target.fillRect(0, 0, width, height);
  if (!kept.size) return;
  const layer = keptLayer(scene, kept);
  drawOutline(target, layer, "#fff", thickness, "#6f7dff");
  target.drawImage(layer, 0, 0);
}

type Piece = { x: number; y: number; delay: number; dx: number; dy: number; turn: number };
export type Breakup = { width: number; height: number; size: number; background: HTMLCanvasElement; kept: HTMLCanvasElement; pieces: Piece[] };

const MOVING = 0.35; // The share of the whole effect that one piece takes to fly off.

/** Cuts the background into small squares and decides where each one goes. */
export function planBreakup({ width, height, photo }: Scene, kept: HTMLCanvasElement): Breakup {
  const { canvas: background, context } = copy(photo, width, height);
  context.globalCompositeOperation = "destination-out";
  context.drawImage(kept, 0, 0);
  const size = Math.max(6, Math.ceil(Math.sqrt((width * height) / MOST_PIECES)));
  const reach = Math.max(width, height) * 0.16;
  const pixels = context.getImageData(0, 0, width, height).data;
  const visible = (x: number, y: number) => {
    for (let dy = 0; dy < size && y + dy < height; dy += 2)
      for (let dx = 0; dx < size && x + dx < width; dx += 2) if (pixels[((y + dy) * width + x + dx) * 4 + 3] > 8) return true;
    return false;
  };
  const pieces: Piece[] = [];
  for (let y = 0; y < height; y += size)
    for (let x = 0; x < width; x += size)
      if (visible(x, y))
        pieces.push({
          x,
          y,
          // Left to right, a little unevenly.
          delay: (1 - MOVING) * (0.8 * (x / width) + 0.2 * Math.random()),
          dx: reach * (0.4 + Math.random()),
          dy: reach * (0.5 - 1.6 * Math.random()),
          turn: (Math.random() - 0.5) * 3,
        });
  return { width, height, size, background, kept, pieces };
}

/** Draws the effect at a moment between 0, the whole photo, and 1, only what's kept. */
export function drawBreakup(target: CanvasRenderingContext2D, { width, height, size, background, kept, pieces }: Breakup, moment: number) {
  target.clearRect(0, 0, width, height);
  // The ones still in place come first, so the flying ones pass in front of them.
  for (const { x, y, delay } of pieces) {
    if (moment <= delay) target.drawImage(background, x, y, size, size, x, y, size, size);
  }
  for (const { x, y, delay, dx, dy, turn } of pieces) {
    const gone = (moment - delay) / MOVING;
    if (gone <= 0 || gone >= 1) continue;
    const flown = gone * gone;
    const scale = 1 - 0.75 * gone;
    const angle = turn * flown;
    const cos = Math.cos(angle) * scale;
    const sin = Math.sin(angle) * scale;
    target.globalAlpha = 1 - flown;
    target.setTransform(cos, sin, -sin, cos, x + size / 2 + dx * flown, y + size / 2 + dy * flown);
    target.drawImage(background, x, y, size, size, -size / 2, -size / 2, size, size);
  }
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.globalAlpha = 1;
  target.drawImage(kept, 0, 0);
}

/** Plays the effect. Ends early when the tab is hidden or the signal says so. */
export function playBreakup(target: CanvasRenderingContext2D, scene: Scene, kept: HTMLCanvasElement, calm: boolean, signal: AbortSignal) {
  const plan = planBreakup(scene, kept);
  const { width, height, background } = plan;
  const length = calm ? 350 : 1700;
  return new Promise<void>((resolve) => {
    let started: number | undefined;
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", finish);
      signal.removeEventListener("abort", finish);
      drawBreakup(target, plan, 1);
      resolve();
    };
    const step = (now: number) => {
      started ??= now;
      const moment = (now - started) / length;
      if (moment >= 1) return finish();
      if (calm) {
        target.clearRect(0, 0, width, height);
        target.globalAlpha = 1 - moment;
        target.drawImage(background, 0, 0);
        target.globalAlpha = 1;
        target.drawImage(kept, 0, 0);
      } else drawBreakup(target, plan, moment);
      frame = requestAnimationFrame(step);
    };
    if (document.hidden || signal.aborted) return finish();
    document.addEventListener("visibilitychange", finish);
    signal.addEventListener("abort", finish);
    frame = requestAnimationFrame(step);
  });
}
