import { analyze, uniform, axial } from "./section-analysis.js";
import { reinforcement } from "./geometry.js";
export function root(fn, lo, hi, tol = 1e-5) {
  let a = fn(lo);
  if (a * fn(hi) > 0) throw Error("Raíz no acotada");
  for (let i = 0; i < 120; i++) {
    const m = (lo + hi) / 2,
      v = fn(m);
    if (Math.abs(v) < tol) return m;
    if (a * v <= 0) hi = m;
    else {
      lo = m;
      a = v;
    }
  }
  return (lo + hi) / 2;
}
export function characteristics(s, angle = 0) {
  const n = [Math.sin(angle), Math.cos(angle)],
    q = (Math.abs(n[0]) * s.b) / 2 + (Math.abs(n[1]) * s.h) / 2,
    dt = Math.max(...reinforcement(s).map((b) => q - b.x * n[0] - b.y * n[1])),
    depth = Math.max(s.b, s.h),
    cb = (0.003 * dt) / (0.003 + s.fy / s.Es),
    cp = root((c) => analyze(s, c, angle).P, depth * 1e-6, depth * 100),
    cap = axial(s).Pmax,
    cc = root(
      (c) => {
        const p = analyze(s, c, angle);
        return p.phi * p.P - cap;
      },
      depth * 1e-6,
      depth * 100,
    );
  return [
    { name: "Compresión uniforme", condition: "ε uniforme; Po", ...uniform(s) },
    {
      name: "Límite axial de diseño",
      condition: "φPn = 0.80·0.65·Po",
      ...analyze(s, cc, angle),
    },
    {
      name: "Acero extremo sin deformación",
      condition: "c = dt",
      ...analyze(s, dt, angle),
    },
    {
      name: "Balance / inicio transición φ",
      condition: "εt = fy/Es",
      ...analyze(s, cb, angle),
    },
    {
      name: "Transición intermedia",
      condition: "εt = (εy + 0.005)/2",
      ...analyze(s, (0.003 * dt) / (0.003 + (s.fy / s.Es + 0.005) / 2), angle),
    },
    {
      name: "Inicio control por tracción",
      condition: "εt = 0.005",
      ...analyze(s, (0.003 * dt) / 0.008, angle),
    },
    {
      name: "Flexión pura",
      condition: "Pn = 0; bisección",
      ...analyze(s, cp, angle),
    },
    {
      name: "Flexotracción",
      condition: "c = c(Pn=0)/2",
      ...analyze(s, cp / 2, angle),
    },
    {
      name: "Tracción uniforme",
      condition: "Pn = −Ast·fy",
      ...uniform(s, true),
    },
  ];
}
export function branch(s, angle = 0, count = 260) {
  const d = Math.max(s.b, s.h),
    points = Array.from({ length: count }, (_, i) =>
      analyze(s, d * 10 ** (-4 + (7 * i) / (count - 1)), angle),
    );
  points.push(...characteristics(s, angle).filter((p) => p.c !== null));
  return [uniform(s, true), ...points.sort((a, b) => a.c - b.c), uniform(s)];
}
export function capacityAtP(points, P, key = "designMx") {
  const hits = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    if (
      P >= Math.min(a.designP, b.designP) - 1e-8 &&
      P <= Math.max(a.designP, b.designP) + 1e-8
    ) {
      const u =
        Math.abs(a.designP - b.designP) < 1e-8
          ? 0
          : (P - a.designP) / (b.designP - a.designP);
      hits.push(a[key] + u * (b[key] - a[key]));
      if (a.designP === b.designP) hits.push(b[key]);
    }
  }
  return hits;
}
export function uniaxialDemand(s, load, axis = "x") {
  const bars = reinforcement(s);
  const reflected = axis === "x" ? "x" : "y";
  const fixed = axis === "x" ? "y" : "x";
  if (
    !bars.every((b) =>
      bars.some(
        (q) =>
          Math.abs(q[reflected] + b[reflected]) < 1e-6 &&
          Math.abs(q[fixed] - b[fixed]) < 1e-6 &&
          Math.abs(q.A - b.A) < 1e-6 &&
          Math.abs(q.d - b.d) < 1e-6,
      ),
    )
  ) {
    return {
      status: "Pendiente",
      ratio: null,
      capacity: null,
      reason:
        "Distribución con acoplamiento entre ejes: usar el corte biaxial para la demanda uniaxial.",
    };
  }
  const angle = axis === "x" ? 0 : Math.PI / 2,
    key = axis === "x" ? "designMx" : "designMy",
    M = load[axis === "x" ? "Mx" : "My"] * 1e6,
    P = load.P * 1000,
    hits = [
      ...capacityAtP(branch(s, angle), P, key),
      ...capacityAtP(branch(s, angle + Math.PI), P, key),
    ];
  if (!hits.length)
    return { status: "No cumple", ratio: Infinity, capacity: 0 };
  const min = Math.min(...hits),
    max = Math.max(...hits),
    cap = M >= 0 ? max : -min,
    ratio = cap > 0 ? Math.abs(M) / cap : Infinity;
  return {
    status: M >= min && M <= max ? "Cumple" : "No cumple",
    ratio,
    capacity: cap / 1e6,
    min: min / 1e6,
    max: max / 1e6,
  };
}
