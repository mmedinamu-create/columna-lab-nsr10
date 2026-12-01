import { analyze, axial, uniform } from "./section-analysis.js";
import { geometryIssues } from "./geometry.js";
import { root } from "./interaction.js";
export function surface(s, angles = 48, depths = 70) {
  const d = Math.max(s.b, s.h);
  return Array.from({ length: angles + 1 }, (_, j) => [
    uniform(s, true),
    ...Array.from({ length: depths }, (_, i) =>
      analyze(
        s,
        d * 10 ** (-3 + (5 * i) / (depths - 1)),
        (2 * Math.PI * j) / angles,
      ),
    ),
    uniform(s),
  ]);
}
export function axialSlice(s, P, angles = 120) {
  const ax = axial(s);
  if (P > ax.Pmax || P <= 0.9 * ax.Pt) return [];
  return Array.from({ length: angles }, (_, j) => {
    const angle = (2 * Math.PI * j) / angles,
      c = root(
        (c) => {
          const p = analyze(s, c, angle);
          return p.phi * p.P - P;
        },
        0.00001,
        Math.max(s.b, s.h) * 1e5,
      );
    return analyze(s, c, angle);
  });
}
export function inside(poly, x, y) {
  let v = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a[1] > y !== b[1] > y &&
      x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
    )
      v = !v;
  }
  return v;
}
export function biaxialDemand(s, l, resolution = 120) {
  if (geometryIssues(s).length)
    return {
      status: "No cumple",
      ratio: null,
      capacity: null,
      reason:
        "Distribución de barras con conflictos geométricos; no se aprueba resistencia.",
    };
  const ax = axial(s);
  if (Math.abs(l.P * 1000 - 0.9 * ax.Pt) < 1e-5) {
    const p = uniform(s, true),
      equal =
        Math.abs(l.Mx * 1e6 - p.designMx) < 1e-4 &&
        Math.abs(l.My * 1e6 - p.designMy) < 1e-4;
    return {
      status: equal ? "Cumple" : "No cumple",
      ratio: equal ? 1 : Infinity,
      capacity: 0,
      reason: "Extremo uniforme de tracción; no hay margen axial.",
    };
  }
  const slice = axialSlice(s, l.P * 1000, resolution),
    poly = slice.map((p) => [p.designMx, p.designMy]),
    dx = l.Mx * 1e6,
    dy = l.My * 1e6;
  if (!poly.length)
    return { status: "No cumple", ratio: Infinity, capacity: 0 };
  if (!inside(poly, 0, 0))
    return {
      status: "Pendiente",
      ratio: null,
      reason:
        "Origen fuera del corte: índice radial no aplicable a esta distribución.",
    };
  if (Math.hypot(dx, dy) < 1e-8)
    return { status: "Cumple", ratio: 0, capacity: null };
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0],
    ray = [dx, dy],
    hits = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      e = [b[0] - a[0], b[1] - a[1]],
      den = cross(ray, e);
    if (Math.abs(den) < 1e-12) continue;
    const t = cross(a, e) / den,
      u = cross(a, ray) / den;
    if (t >= 0 && u >= 0 && u <= 1) hits.push(t);
  }
  const t = Math.min(...hits),
    ratio = 1 / t;
  return {
    status: ratio <= 1 ? "Cumple" : "No cumple",
    ratio,
    capacity: t * Math.hypot(l.Mx, l.My),
    margin: (t - 1) * Math.hypot(l.Mx, l.My),
    resolution,
  };
}
