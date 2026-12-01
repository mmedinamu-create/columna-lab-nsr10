import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Carga el motor embebido de una página de un solo archivo
const engine = (file, pattern, name) => {
  const html = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(html.match(pattern)[1], sandbox);
  return sandbox[name];
};
const ENG = engine("diseno-columna.html", /<script>([\s\S]*?)<\/script>/, "ENG");
const PM = engine("interaccion.html", /<script id="pm-engine">([\s\S]*?)<\/script>/, "PM");

const close = (a, b, t = 1e-6) =>
  assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b} (tol ${t})`);

const base = {
  fc: 28, fy: 420, fyt: 420, ecAuto: true, Ec: 24870, Es: 200000, dmax: 19, level: "DES",
  shape: "rect", b: 400, h: 400, D: 450, cover: 40, nx: 3, ny: 3, barCorner: "#7", barMid: "#7",
  nCirc: 8, barCirc: "#7", tieBar: "#4", transType: "ties", trans: "ties", innerMode: "crossties",
  sup: { X1: true, Y1: true }, mode: "perim", layers: [], free: [], combos: [],
};
const cases = [
  { name: "400×400, 8#7", S: { ...base } },
  { name: "300×500, 4×3 #8/#6, f′c 42", S: { ...base, b: 300, h: 500, nx: 4, ny: 3, barCorner: "#8", barMid: "#6", fc: 42 } },
  { name: "circular D450, 8#7 con estribo", S: { ...base, shape: "circ", mode: "ring" } },
  { name: "circular D500, 10#8 con espiral", S: { ...base, shape: "circ", mode: "ring", D: 500, nCirc: 10, barCirc: "#8", transType: "spiral", trans: "spiral", tieBar: "#3" } },
];

for (const { name, S } of cases) {
  test(`diseño completo: mismo diagrama que el diagrama P–M (${name})`, () => {
    const sec = ENG.buildSection(S);
    const mat = { fc: S.fc, fy: S.fy, fyt: S.fyt, Ec: 4700 * Math.sqrt(S.fc) };
    const bars = PM.buildBars(S);
    assert.equal(sec.bars.length, bars.length);
    close(sec.Ast, bars.reduce((s, o) => s + o.A, 0), 1e-9);
    for (const dir of ["X", "Y"]) {
      const e = ENG.pmCurve(sec, mat, dir), p = PM.curve(S, bars, dir);
      close(e.Po, p.Po, 1e-9);
      close(e.phiPnmax, p.phiPnmax, 1e-9);
      close(e.phiC, p.phiC, 0);
      for (const k of ["bal", "t5"]) {
        close(e[k].P, p.pos[k].P, 1e-6);
        close(e[k].M, p.pos[k].M, 1e-6);
        close(e[k].phi, p.pos[k].phi, 1e-9);
      }
      close(e.flex.M, p.pos.flex.M, 1e-3);
      // D/C en un vértice de la curva de diseño = 1, y misma D/C para una demanda cualquiera
      close(ENG.rayCapacity(e, e.bal.phiM, e.bal.phiP).ratio, 1, 1e-9);
      const M = 0.6 * e.bal.phiM, P = 0.8 * e.bal.phiP;
      close(ENG.rayCapacity(e, M, P).ratio, PM.ray(p.loop, M, P).ratio, 2e-3);
    }
  });
}
