import { bar } from "./materials.js";
import { reinforcement, tieGeometry } from "./geometry.js";
export function confinement(s) {
  const bars = reinforcement(s),
    db = Math.min(...bars.map((b) => b.d)),
    t = bar(s.tieBar),
    g = tieGeometry(s, bars),
    bx = s.b - 2 * s.cover,
    by = s.h - 2 * s.cover,
    Ag = s.b * s.h,
    Ach = bx * by,
    des = s.seismic === "DES",
    dmi = s.seismic === "DMI",
    f = s.fc / Math.min(s.fyt, 420),
    k = des ? 0.3 : 0.2,
    k2 = des ? 0.09 : 0.06,
    req = (b) => [k * b * f * (Ag / Ach - 1), k2 * b * f],
    x = req(by),
    y = req(bx),
    general = Math.min(16 * db, 48 * t.d, s.b, s.h),
    smax = dmi
      ? general
      : des
        ? Math.min(
            s.b / 4,
            s.h / 4,
            6 * db,
            Math.max(100, Math.min(150, 100 + (350 - g.hx) / 3)),
          )
        : Math.min(8 * db, 16 * t.d, s.b / 3, s.h / 3, 150);
  return {
    Ag,
    Ach,
    bx,
    by,
    x,
    y,
    rx: dmi ? 0 : Math.max(...x),
    ry: dmi ? 0 : Math.max(...y),
    supX: (s.legsX * t.A) / s.so,
    supY: (s.legsY * t.A) / s.so,
    smax,
    scmax: Math.min(
      general,
      dmi ? general : des ? Math.min(6 * db, 150) : 2 * s.so,
    ),
    lomin: dmi ? 0 : Math.max(s.b, s.h, s.Lu / 6, des ? 450 : 500),
    hx: g.hx,
    constructible: g.constructible,
    sAsh: dmi
      ? Infinity
      : Math.min(
          (s.legsX * t.A) / Math.max(...x),
          (s.legsY * t.A) / Math.max(...y),
        ),
    alternative:
      s.seismic === "DMO" &&
      s.fc <= 35 &&
      s.fyt === 420 &&
      s.tieBar === "#3" &&
      s.so <= 100 &&
      g.hx <= Math.min(Math.min(s.b, s.h) / 2, 200) &&
      g.constructible,
  };
}
