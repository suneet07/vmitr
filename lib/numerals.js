/* Places dots in the shape of a number. Each digit is a few strokes in a box 60 wide and 100 high;
   dots run along every stroke in rows, sized so that the number uses all the dots there are. */

const strokes = {
  0: ['M30 0C50 0 58 22 58 50S50 100 30 100S2 78 2 50S10 0 30 0Z'],
  1: ['M34 0V100', 'M34 0L8 22'],
  2: ['M4 27C4 9 15 0 30 0C46 0 56 11 56 26C56 40 48 49 38 60L4 100', 'M4 100H58'],
  3: ['M4 20C8 7 17 0 30 0C45 0 55 10 55 24C55 38 45 47 28 47C47 47 58 57 58 73C58 90 46 100 30 100C15 100 5 92 2 79'],
  4: ['M45 100V0', 'M40 6L2 66', 'M2 72H62'],
  5: ['M54 0H8', 'M9 5L7 47', 'M17 40C21 37 26 36 31 36C47 36 58 49 58 67C58 87 46 100 29 100C15 100 6 93 2 81'],
  6: ['M50 14C45 5 39 0 31 0C12 0 2 22 2 55C2 84 12 100 30 100C47 100 58 87 58 68C58 50 47 38 31 38C17 38 6 47 3 62'],
  7: ['M2 0H58', 'M53 6C38 32 27 62 23 100'],
  8: ['M30 0C45 0 54 10 54 23S45 46 30 46S6 36 6 23S15 0 30 0Z', 'M30 46C47 46 58 57 58 73S47 100 30 100S2 89 2 73S13 46 30 46Z'],
  9: ['M10 86C15 95 21 100 29 100C48 100 58 78 58 45C58 16 48 0 30 0C13 0 2 13 2 32C2 50 13 62 29 62C43 62 54 53 57 38'],
};
const between = 24;
const rows = 3;
const traced = {};

/* Points every half unit along a stroke, each with its direction. The browser measures
   the curve every 3 units, which is slow, and the points between are filled in. */
function trace(digit) {
  return (traced[digit] ??= strokes[digit].map(d => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const long = path.getTotalLength(), n = Math.ceil(long / 3);
    const at = Array.from({ length: n + 1 }, (_, i) => path.getPointAtLength((i / n) * long));
    const normal = at.map((_, i) => {
      const a = at[Math.max(0, i - 1)], b = at[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
    });
    const mix = (list, i, t, key) => list[i][key] + (list[i + 1][key] - list[i][key]) * t;
    return Array.from({ length: n * 6 + 1 }, (_, j) => {
      const i = Math.min(n - 1, Math.floor(j / 6)), t = j / 6 - i;
      return { x: mix(at, i, t, 'x'), y: mix(at, i, t, 'y'), nx: mix(normal, i, t, 'x'), ny: mix(normal, i, t, 'y') };
    });
  }));
}

/* Checks the newest dots first, since those are the likely neighbours */
function near(dots, x, y, gap) {
  for (let i = dots.length - 1; i >= 0; i--) {
    const dx = dots[i].x - x, dy = dots[i].y - y;
    if (dx * dx + dy * dy < gap * gap) return true;
  }
  return false;
}

function fill(digits, pitch) {
  const dots = [];
  digits.forEach((digit, k) => {
    const own = [];
    for (const line of trace(digit)) {
      for (let r = 0; r < rows; r++) {
        const off = (r - (rows - 1) / 2) * pitch * 1.01;
        for (const p of line) {
          const x = p.x + p.nx * off, y = p.y + p.ny * off;
          if (!near(own, x, y, pitch)) own.push({ x, y });
        }
      }
    }
    own.forEach(o => dots.push({ x: o.x + k * (60 + between), y: o.y }));
  });
  return dots;
}

/* `most` dots as { x, y, s }: x runs from -1 to 1 across the drawing, y in the same units, s is the radius */
export function numeral(value, most, height) {
  const digits = [...String(value)];
  let low = 2, high = 14;
  for (let i = 0; i < 9; i++) {
    const mid = (low + high) / 2;
    if (fill(digits, mid).length > most) low = mid; else high = mid;
  }
  const dots = fill(digits, high);
  const xs = dots.map(d => d.x), ys = dots.map(d => d.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const k = Math.min(2 / (right - left + high), 2 * height / (bottom - top + high));
  const placed = dots.map(d => ({ x: (d.x - (left + right) / 2) * k, y: (d.y - (top + bottom) / 2) * k, s: high * .46 * k }));
  /* The few dots left over hide behind others */
  while (placed.length < most) placed.push({ ...placed[(placed.length * 7) % dots.length], s: 0 });
  return placed;
}
