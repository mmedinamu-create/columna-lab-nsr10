import { beta1, phi, stress } from "./materials.js";
import {
  reinforcement,
  polygon,
  clip,
  centroid,
  barSegment,
} from "./geometry.js";
export function axial(s, bars = reinforcement(s)) {
  const As = bars.reduce((a, b) => a + b.A, 0),
    Po = 0.85 * s.fc * (s.b * s.h - As) + s.fy * As;
  return { As, Po, Pt: -s.fy * As, Pmax: 0.75 * 0.65 * Po };
}
export function analyze(s, c, angle = 0) {
  if (!(c > 0) || !Number.isFinite(c))
    throw Error("c debe ser positivo y finito");
  const bars = reinforcement(s),
    n = [Math.sin(angle), Math.cos(angle)],
    qmax = (Math.abs(n[0]) * s.b) / 2 + (Math.abs(n[1]) * s.h) / 2,
    a = beta1(s.fc) * c,
    t = qmax - a,
    poly = clip(polygon(s), n, t),
    cg = centroid(poly);
  let C = 0.85 * s.fc * cg.A,
    Mx = C * cg.y,
    My = C * cg.x,
    P = C;
  const rows = bars.map((b) => {
    const d = qmax - b.x * n[0] - b.y * n[1],
      e = (0.003 * (c - d)) / c,
      fs = stress(e, s.fy, s.Es),
      removed = barSegment(b, n, t),
      Fc = 0.85 * s.fc * removed.A,
      F = fs * b.A - Fc,
      mx = fs * b.A * b.y - Fc * removed.y,
      my = fs * b.A * b.x - Fc * removed.x;
    P += F;
    Mx += mx;
    My += my;
    return {
      ...b,
      di: d,
      e,
      fs,
      F,
      Fsteel: fs * b.A,
      Fdisplaced: Fc,
      mx,
      my,
      yielded: Math.abs(fs) >= s.fy - 1e-7,
    };
  });
  const et = Math.max(0, ...rows.map((b) => -b.e)),
    ph = phi(et, s.fy, s.Es),
    ax = axial(s, bars);
  return {
    c,
    a,
    angle,
    n,
    qmax,
    poly,
    cg,
    C,
    rows,
    P,
    Mx,
    My,
    et,
    phi: ph,
    designP: Math.min(ph * P, ax.Pmax),
    designMx: ph * Mx,
    designMy: ph * My,
    behavior:
      et <= s.fy / s.Es
        ? "Compresión"
        : et >= 0.005
          ? "Tracción"
          : "Transición",
  };
}
export function uniform(s, tension = false) {
  const bars = reinforcement(s),
    ax = axial(s, bars),
    sg = tension ? -1 : 1,
    ph = tension ? 0.9 : 0.65,
    rows = bars.map((b) => ({
      ...b,
      e: tension ? -0.005 : 0.003,
      fs: sg * s.fy,
      F: b.A * (sg * s.fy - (tension ? 0 : 0.85 * s.fc)),
      mx: b.A * (sg * s.fy - (tension ? 0 : 0.85 * s.fc)) * b.y,
      my: b.A * (sg * s.fy - (tension ? 0 : 0.85 * s.fc)) * b.x,
    })),
    P = tension ? ax.Pt : ax.Po,
    Mx = rows.reduce((v, b) => v + b.mx, 0),
    My = rows.reduce((v, b) => v + b.my, 0);
  return {
    c: null,
    a: tension ? 0 : null,
    C: tension ? 0 : 0.85 * s.fc * s.b * s.h,
    cg: { x: 0, y: 0, A: tension ? 0 : s.b * s.h },
    poly: tension ? [] : polygon(s),
    P,
    Mx,
    My,
    phi: ph,
    designP: tension ? ph * P : ax.Pmax,
    designMx: ph * Mx,
    designMy: ph * My,
    rows,
    et: tension ? 0.005 : 0,
    behavior: tension ? "Tracción uniforme" : "Compresión uniforme",
  };
}
