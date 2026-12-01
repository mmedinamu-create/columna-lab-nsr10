import { bar } from "./materials.js";
import { reinforcement } from "./geometry.js";
export function shear(s, l, axis = "x", region = "end") {
  const data = s.shearData?.[axis],
    dim = axis === "x" ? s.h : s.b,
    bw = axis === "x" ? s.b : s.h,
    db = Math.max(...reinforcement(s).map((b) => b.d)),
    d = dim - s.cover - bar(s.tieBar).d - db / 2,
    Av = (axis === "x" ? s.legsX : s.legsY) * bar(s.tieBar).A,
    spacing = region === "end" ? s.so : s.sc,
    Vanalysis = Math.abs(l[axis === "x" ? "Vx" : "Vy"]) * 1000,
    needsCapacity = s.seismic !== "DMI" || s.Lu <= 5 * dim;
  let Ve = Vanalysis,
    pending = [];
  if (needsCapacity) {
    if (s.seismic === "DES") {
      if (!data || !["top", "bottom"].every((k) => Number.isFinite(data[k])))
        pending.push("Mpr superior e inferior para envolvente de Pu");
      else
        Ve = Math.max(
          Ve,
          ((Math.abs(data.top) + Math.abs(data.bottom)) * 1e6) / s.Lu,
        );
    } else {
      if (
        !data ||
        !["top", "bottom", "gravity", "doubleE"].every((k) =>
          Number.isFinite(data[k]),
        )
      )
        pending.push(
          "Mn extremos, cortante gravitacional y combinación con 2E",
        );
      else
        Ve = Math.max(
          Ve,
          Math.min(
            ((Math.abs(data.top) + Math.abs(data.bottom)) * 1e6) / s.Lu +
              Math.abs(data.gravity) * 1000,
            Math.abs(data.doubleE) * 1000,
          ),
        );
    }
  }
  let zero = l.P < 0;
  if (s.seismic === "DES" && region === "end") {
    if (!Number.isFinite(data?.seismicFraction))
      pending.push("Fracción sísmica del cortante");
    else if (
      data.seismicFraction >= 0.5 &&
      l.P * 1000 < (s.b * s.h * s.fc) / 20
    )
      zero = true;
  }
  const Vc = zero
      ? 0
      : 0.17 *
        (1 + Math.max(0, l.P * 1000) / (14 * s.b * s.h)) *
        Math.sqrt(s.fc) *
        bw *
        d,
    Vs = (Av * Math.min(s.fyt, 420) * d) / spacing,
    Vsmax = 0.66 * Math.sqrt(s.fc) * bw * d,
    phiV = 0.75,
    capacity = phiV * (Vc + Math.min(Vs, Vsmax)),
    smax =
      Math.min(d / 2, 600) * (Vs > 0.33 * Math.sqrt(s.fc) * bw * d ? 0.5 : 1),
    required = Math.max(0, (Ve / phiV - Vc) / (Math.min(s.fyt, 420) * d)),
    minimum = Math.max(
      (0.062 * Math.sqrt(s.fc) * bw) / Math.min(s.fyt, 420),
      (0.35 * bw) / Math.min(s.fyt, 420),
    );
  return {
    axis,
    region,
    d,
    bw,
    Av,
    spacing,
    Ve,
    Vc,
    Vs,
    Vsmax,
    capacity,
    smax,
    required,
    minimum,
    zero,
    ratio: Ve / capacity,
    pending,
    status: pending.length
      ? "Pendiente"
      : capacity >= Ve &&
          Vs <= Vsmax &&
          spacing <= smax &&
          Av / spacing >= minimum
        ? "Cumple"
        : "No cumple",
    note: "Concreto de peso normal λ=1; revisión sísmica de φ (C.9.3.4) pendiente. Resultado de cortante parcial.",
  };
}
