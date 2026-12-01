import { bar } from "./materials.js";
export function reinforcement(s) {
  if (s.customBars) return s.customBars.map((b, i) => ({ ...b, id: i + 1 }));
  const r = bar(s.longBar),
    t = bar(s.tieBar),
    x = s.b / 2 - s.cover - t.d - r.d / 2,
    y = s.h / 2 - s.cover - t.d - r.d / 2,
    a = [];
  for (let i = 0; i < s.nx; i++)
    for (const sign of [-1, 1])
      a.push({ x: -x + (2 * x * i) / (s.nx - 1), y: sign * y, ...r });
  for (let i = 1; i < s.ny - 1; i++)
    for (const sign of [-1, 1])
      a.push({ x: sign * x, y: -y + (2 * y * i) / (s.ny - 1), ...r });
  return a.map((b, i) => ({ ...b, id: i + 1 }));
}
export function polygon(s) {
  return [
    [-s.b / 2, -s.h / 2],
    [s.b / 2, -s.h / 2],
    [s.b / 2, s.h / 2],
    [-s.b / 2, s.h / 2],
  ];
}
export function clip(poly, n, t) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      da = a[0] * n[0] + a[1] * n[1] - t,
      db = b[0] * n[0] + b[1] * n[1] - t;
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const u = da / (da - db);
      out.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]);
    }
  }
  return out;
}
export function centroid(p) {
  let sum = 0,
    x = 0,
    y = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      z = a[0] * b[1] - b[0] * a[1];
    sum += z;
    x += (a[0] + b[0]) * z;
    y += (a[1] + b[1]) * z;
  }
  return Math.abs(sum) < 1e-9
    ? { A: 0, x: 0, y: 0 }
    : { A: Math.abs(sum / 2), x: x / (3 * sum), y: y / (3 * sum) };
}
export function barSegment(b, n, t) {
  const r = b.d / 2,
    q = t - b.x * n[0] - b.y * n[1];
  if (q >= r) return { A: 0, x: b.x, y: b.y };
  if (q <= -r) return { A: b.A, x: b.x, y: b.y };
  const root = Math.sqrt(r * r - q * q),
    area = r * r * Math.acos(q / r) - q * root,
    offset = (2 * root ** 3) / (3 * area);
  return {
    A: (area * b.A) / (Math.PI * r * r),
    x: b.x + offset * n[0],
    y: b.y + offset * n[1],
  };
}
export function tieGeometry(s, bars = reinforcement(s)) {
  const t = bar(s.tieBar),
    u = s.b / 2 - s.cover - t.d / 2,
    v = s.h / 2 - s.cover - t.d / 2,
    paths = [
      [
        [-u, -v],
        [u, -v],
        [u, v],
        [-u, v],
        [-u, -v],
      ],
    ],
    xs = [...new Set(bars.map((b) => b.x))].sort((a, b) => a - b),
    ys = [...new Set(bars.map((b) => b.y))].sort((a, b) => a - b),
    choose = (vals, count) =>
      Array.from(
        { length: Math.max(0, count - 2) },
        (_, i) => vals[Math.round(((i + 1) * (vals.length - 1)) / (count - 1))],
      ),
    cx = choose(xs, s.legsY),
    cy = choose(ys, s.legsX);
  cx.forEach((x) =>
    paths.push([
      [x, -v],
      [x, v],
    ]),
  );
  cy.forEach((y) =>
    paths.push([
      [-u, y],
      [u, y],
    ]),
  );
  const supported = bars
      .filter(
        (b) =>
          (Math.abs(Math.abs(b.x) - Math.max(...xs)) < 0.1 &&
            Math.abs(Math.abs(b.y) - Math.max(...ys)) < 0.1) ||
          cx.some((x) => Math.abs(x - b.x) < 0.1) ||
          cy.some((y) => Math.abs(y - b.y) < 0.1),
      )
      .map((b) => b.id),
    maxGap = (v) => Math.max(...v.slice(1).map((x, i) => x - v[i]));
  return {
    paths,
    supported,
    hx: Math.max(
      maxGap([-u, ...cx, u].sort((a, b) => a - b)),
      maxGap([-v, ...cy, v].sort((a, b) => a - b)),
    ),
    constructible:
      !s.customBars &&
      s.legsX <= s.ny &&
      s.legsY <= s.nx &&
      new Set(cx).size === cx.length &&
      new Set(cy).size === cy.length,
  };
}
export function geometryIssues(s, bars = reinforcement(s)) {
  const out = [],
    t = bar(s.tieBar);
  for (const b of bars) {
    const cover =
      Math.min(s.b / 2 - Math.abs(b.x), s.h / 2 - Math.abs(b.y)) -
      b.d / 2 -
      t.d;
    if (cover < s.cover - 0.01)
      out.push({
        ids: [b.id],
        kind: "Recubrimiento",
        actual: cover,
        required: s.cover,
      });
  }
  for (let i = 0; i < bars.length; i++)
    for (let j = i + 1; j < bars.length; j++) {
      const a = bars[i],
        b = bars[j],
        gap = Math.hypot(a.x - b.x, a.y - b.y) - (a.d + b.d) / 2,
        min = Math.max(40, 1.5 * Math.max(a.d, b.d), (4 * s.aggregate) / 3);
      if (gap < min - 0.01)
        out.push({
          ids: [a.id, b.id],
          kind: "Separación libre",
          actual: gap,
          required: min,
        });
    }
  return out;
}
