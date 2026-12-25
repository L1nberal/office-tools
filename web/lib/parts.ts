/** Splits a cutout into the separate pieces it shows, so people can choose which ones to keep. */

export type Part = { id: number; area: number; left: number; top: number; right: number; bottom: number };

export type Parts = {
  width: number;
  height: number;
  /** Biggest first. A part's id is its place in this list plus one. */
  list: Part[];
  /** The part each pixel shows, 0 for background. */
  shows: Uint8Array;
  /** The part each pixel is closest to, so soft edges and specks go along with their part. */
  belongs: Uint8Array;
};

const SOLID = 96; // Fainter pixels are haze between things, not a link between them.
const MOST = 8;
const SMALLEST_SHARE = 0.01;

function spread(width: number, height: number, queue: Int32Array, end: number, visit: (from: number, to: number) => boolean) {
  for (let start = 0; start < end; start++) {
    const at = queue[start];
    const x = at % width;
    if (x > 0 && visit(at, at - 1)) queue[end++] = at - 1;
    if (x < width - 1 && visit(at, at + 1)) queue[end++] = at + 1;
    if (at >= width && visit(at, at - width)) queue[end++] = at - width;
    if (at < width * (height - 1) && visit(at, at + width)) queue[end++] = at + width;
  }
  return end;
}

/** @param alpha How solid each pixel of the cutout is, 0 to 255, row by row. */
export function findParts(alpha: Uint8Array, width: number, height: number): Parts {
  const size = width * height;
  const queue = new Int32Array(size);
  const piece = new Int32Array(size);
  const found: { piece: number; area: number }[] = [];
  let total = 0;
  for (let i = 0; i < size; i++) {
    if (piece[i] || alpha[i] < SOLID) continue;
    const number = found.length + 1;
    piece[i] = number;
    queue[0] = i;
    const area = spread(width, height, queue, 1, (_, to) => {
      if (piece[to] || alpha[to] < SOLID) return false;
      piece[to] = number;
      return true;
    });
    found.push({ piece: number, area });
    total += area;
  }

  const kept = found.filter((f) => f.area >= total * SMALLEST_SHARE).sort((a, b) => b.area - a.area).slice(0, MOST);
  const ids = new Map(kept.map((f, i) => [f.piece, i + 1]));
  const list = kept.map((f, i) => ({ id: i + 1, area: f.area, left: width, top: height, right: 0, bottom: 0 }));
  const shows = new Uint8Array(size);
  let end = 0;
  for (let i = 0; i < size; i++) {
    const id = ids.get(piece[i]);
    if (!id) continue;
    shows[i] = id;
    queue[end++] = i;
    const part = list[id - 1];
    const x = i % width;
    const y = (i - x) / width;
    part.left = Math.min(part.left, x);
    part.right = Math.max(part.right, x + 1);
    part.top = Math.min(part.top, y);
    part.bottom = Math.max(part.bottom, y + 1);
  }

  const belongs = shows.slice();
  spread(width, height, queue, end, (from, to) => {
    if (belongs[to]) return false;
    belongs[to] = belongs[from];
    return true;
  });
  return { width, height, list, shows, belongs };
}

/** The part at a point given as fractions of the picture, or the nearest one within a fingertip. */
export function partAt({ width, height, shows }: Parts, across: number, down: number) {
  const x = Math.floor(across * width);
  const y = Math.floor(down * height);
  const reach = Math.round(Math.max(width, height) * 0.02);
  let best = 0;
  let nearest = reach * reach + 1;
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) {
      const distance = dx * dx + dy * dy;
      if (distance >= nearest || x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
      const id = shows[(y + dy) * width + x + dx];
      if (id) [best, nearest] = [id, distance];
    }
  return best;
}
