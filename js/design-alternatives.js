import { BARS } from "./materials.js";
import { confinement } from "./confinement.js";
import { geometryIssues, reinforcement } from "./geometry.js";
import { axial } from "./section-analysis.js";
import { checks } from "./code-checks.js";
export function tieAlternatives(s) {
  const out = [];
  for (const t of BARS.slice(0, 3))
    for (let n = 2; n <= Math.min(s.nx, s.ny, 8); n++) {
      const q = { ...s, tieBar: t.name, legsX: n, legsY: n },
        c = confinement(q),
        limit = Math.min(c.smax, c.sAsh),
        selected = Math.floor(limit / 10) * 10;
      if (selected < 10) continue;
      const candidate = {
          ...q,
          so: selected,
          sc: Math.min(s.sc, s.seismic === "DES" ? 150 : selected * 2),
          first: Math.min(s.first, selected / 2),
        },
        all = checks(candidate);
      out.push({
        tie: t.name,
        n,
        area: n * t.A,
        limit,
        selected,
        use: (Math.max(c.rx, c.ry) * selected) / (n * t.A),
        candidate,
        status: c.constructible ? "Verificado parcialmente" : "No construible",
        failures: all.filter((r) => r.status === "No cumple").length,
      });
    }
  return out;
}
export function longAlternatives(s) {
  const out = [];
  for (const t of BARS.slice(2, 8))
    for (let n = 3; n <= 8; n++) {
      const q = { ...s, longBar: t.name, nx: n, ny: n, customBars: null },
        a = axial(q),
        rho = a.As / (s.b * s.h);
      if (
        rho < 0.01 ||
        rho > (s.seismic === "DMI" ? 0.08 : 0.04) ||
        geometryIssues(q).length
      )
        continue;
      const all = checks(q);
      out.push({
        bar: t.name,
        n,
        count: reinforcement(q).length,
        As: a.As,
        rho,
        failures: all.filter((r) => r.status === "No cumple").length,
        candidate: q,
      });
    }
  return out.sort((a, b) => a.As - b.As);
}
