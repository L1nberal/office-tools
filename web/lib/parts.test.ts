import { describe, expect, it } from "vitest";
import { findParts, partAt } from "./parts";

/** Draws solid boxes on an empty picture. */
function picture(width: number, height: number, ...boxes: [x: number, y: number, w: number, h: number, alpha?: number][]) {
  const alpha = new Uint8Array(width * height);
  for (const [x, y, w, h, value = 255] of boxes)
    for (let j = y; j < y + h; j++) alpha.fill(value, j * width + x, j * width + x + w);
  return findParts(alpha, width, height);
}

describe("findParts", () => {
  it("separates things that don't touch, biggest first", () => {
    const { list } = picture(100, 50, [5, 10, 10, 10], [50, 10, 30, 30]);
    expect(list).toEqual([
      { id: 1, area: 900, left: 50, top: 10, right: 80, bottom: 40 },
      { id: 2, area: 100, left: 5, top: 10, right: 15, bottom: 20 },
    ]);
  });

  it("keeps things together that touch, but not through faint haze", () => {
    expect(picture(60, 20, [0, 0, 20, 20], [20, 9, 20, 2], [40, 0, 20, 20]).list).toHaveLength(1);
    expect(picture(60, 20, [0, 0, 20, 20], [20, 9, 20, 2, 60], [40, 0, 20, 20]).list).toHaveLength(2);
  });

  it("gives specks and soft edges to the nearest part instead of listing them", () => {
    const { list, belongs, shows } = picture(100, 40, [0, 0, 30, 40], [70, 0, 30, 40], [66, 20, 2, 2], [30, 0, 2, 40, 50]);
    expect(list).toHaveLength(2);
    const right = belongs[20 * 100 + 90];
    expect(belongs[20 * 100 + 66]).toBe(right);
    expect(shows[20 * 100 + 66]).toBe(0);
    expect(belongs[31]).toBe(belongs[0]);
    expect(belongs.every((id) => id > 0)).toBe(true);
  });

  it("copes with an empty cutout and with a crowd", () => {
    expect(picture(20, 20).list).toEqual([]);
    const crowd = Array.from({ length: 12 }, (_, i): [number, number, number, number] => [i * 10, 2, 6, 6]);
    const { list, belongs } = picture(120, 10, ...crowd);
    expect(list).toHaveLength(8);
    expect(belongs.every((id) => id > 0)).toBe(true);
  });
});

describe("partAt", () => {
  const parts = picture(200, 100, [10, 10, 40, 40], [100, 10, 90, 80]);
  it("finds what's under a tap, or just next to it", () => {
    expect(partAt(parts, 0.7, 0.5)).toBe(1);
    expect(partAt(parts, 0.1, 0.2)).toBe(2);
    expect(partAt(parts, 52 / 200, 0.2)).toBe(2);
  });
  it("ignores taps on the background", () => expect(partAt(parts, 0.37, 0.5)).toBe(0));
});
