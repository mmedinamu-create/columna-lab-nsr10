import test from "node:test";
import assert from "node:assert/strict";
import { defaults as s } from "../js/state.js";
import { slenderness } from "../js/slenderness.js";
import { jointAnalysis } from "../js/joint-analysis.js";
import { shear } from "../js/shear.js";
import { axialSlice, biaxialDemand } from "../js/biaxial.js";
import { checks } from "../js/code-checks.js";
import { reinforcement } from "../js/geometry.js";
import { uniaxialDemand } from "../js/interaction.js";
test("C.10.10: radio, límite y parámetros pendientes", () => {
  assert.equal(slenderness(s)[0].status, "Pendiente");
  const r = slenderness({
    ...s,
    kx: 1,
    ky: 1,
    braced: "yes",
    ratioX: 1,
    ratioY: -1,
  });
  assert.equal(r[0].limit, 22);
  assert.equal(r[1].limit, 40);
  assert.ok(Math.abs(r[0].r - 600 / Math.sqrt(12)) < 1e-8);
  assert.equal(r[0].status, "Cumple");
});
test("C.21-4: nudo de apuntes falla 362 < 434.4", () => {
  const r = jointAnalysis({
    ...s,
    joint: [
      {
        direction: "x+",
        upper: 181,
        lower: 181,
        left: 136,
        right: 226,
        Pupper: 239,
        Plower: 239,
      },
    ],
  });
  assert.equal(r.status, "No cumple");
  assert.equal(r.rows[0].ratio, 1);
  assert.equal(jointAnalysis(s).status, "Pendiente");
});
test("C.11: ejemplo independiente Vc y Vs", () => {
  const q = {
      ...s,
      b: 600,
      h: 600,
      longBar: "#6",
      legsX: 5,
      so: 100,
      seismic: "DMI",
      Lu: 4000,
    },
    r = shear(q, { P: 2250, Vx: 985, Vy: 0 });
  assert.ok(Math.abs(r.Vc / 1000 - 414) < 25);
  assert.equal(r.status, "No cumple");
  assert.ok(r.Vs < 985000 / 0.75 - r.Vc);
});
test("DES no supone Vc=0 sin comprobar condiciones", () => {
  const l = { P: 100, Vx: 50, Vy: 0 };
  assert.equal(shear({ ...s, seismic: "DES" }, l).status, "Pendiente");
  const r = shear(
    {
      ...s,
      seismic: "DES",
      shearData: { x: { top: 200, bottom: 200, seismicFraction: 0.7 } },
    },
    l,
  );
  assert.equal(r.Vc, 0);
});
test("biaxial: corte axial constante, simetría y convergencia", () => {
  const p = axialSlice(s, 1000000, 36);
  for (const x of p) assert.ok(Math.abs(x.designP - 1000000) < 0.001);
  assert.ok(Math.abs(p[0].designMx + p[18].designMx) < 0.01);
  const l = { P: 1000, Mx: 400, My: 200 },
    a = biaxialDemand(s, l, 60),
    b = biaxialDemand(s, l, 120);
  assert.ok(Math.abs(a.ratio / b.ratio - 1) < 0.01);
  assert.equal(biaxialDemand(s, { P: 1000, Mx: 10, My: 10 }).status, "Cumple");
  assert.equal(
    biaxialDemand(s, { P: 1000, Mx: 5000, My: 5000 }).status,
    "No cumple",
  );
});
test("panel nunca confunde pendientes con aprobación integral", () => {
  const r = checks(s);
  assert.ok(r.some((c) => c.status === "Pendiente"));
  assert.ok(r.some((c) => c.status === "No implementado"));
  assert.ok(r.every((c) => c.ref && c.equation && c.source));
});
test("la demanda no aprueba geometría inválida ni ignora acoplamiento", () => {
  const bars = reinforcement(s);
  bars[0].A *= 1.1;
  assert.equal(
    uniaxialDemand({ ...s, customBars: bars }, { P: 1000, Mx: 100, My: 0 })
      .status,
    "Pendiente",
  );
  bars[1] = { ...bars[0], id: 2 };
  assert.equal(
    biaxialDemand({ ...s, customBars: bars }, { P: 1000, Mx: 0, My: 0 }).status,
    "No cumple",
  );
});
test("límites normativos de geometría y refuerzo", () => {
  const row = (q, n) => checks(q).find((c) => c.name === n);
  assert.equal(row({ ...s, b: 249 }, "Dimensión mínima").status, "No cumple");
  assert.equal(row({ ...s, b: 250 }, "Dimensión mínima").status, "Cumple");
  assert.equal(
    row({ ...s, seismic: "DES", b: 299 }, "Dimensión mínima").status,
    "No cumple",
  );
  assert.equal(
    row({ ...s, seismic: "DES", b: 300, h: 800 }, "Relación de dimensiones")
      .status,
    "No cumple",
  );
  assert.equal(
    row({ ...s, nx: 2, ny: 2, longBar: "#5" }, "Cuantía mínima").status,
    "No cumple",
  );
  assert.equal(
    row({ ...s, nx: 8, ny: 8, longBar: "#11" }, "Cuantía máxima").status,
    "No cumple",
  );
  assert.equal(
    row({ ...s, cover: 39 }, "Recubrimiento interior").status,
    "No cumple",
  );
  assert.equal(
    row({ ...s, longBar: "#11", tieBar: "#3" }, "Diámetro transversal").status,
    "No cumple",
  );
  assert.equal(
    row({ ...s, longBar: "#11", tieBar: "#4" }, "Diámetro transversal").status,
    "Cumple",
  );
});
