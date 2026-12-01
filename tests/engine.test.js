import test from "node:test";
import assert from "node:assert/strict";
import { defaults as s, validate, restore } from "../js/state.js";
import { beta1, phi } from "../js/materials.js";
import {
  reinforcement,
  clip,
  centroid,
  polygon,
  barSegment,
  geometryIssues,
  tieGeometry,
} from "../js/geometry.js";
import { confinement } from "../js/confinement.js";
import { tiePositions } from "../js/detailing.js";
import { analyze, axial, uniform } from "../js/section-analysis.js";
import {
  characteristics,
  branch,
  capacityAtP,
  uniaxialDemand,
} from "../js/interaction.js";
const close = (a, b, t = 1e-6) =>
  assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b} (tol ${t})`);
test("C.21.3.5: cálculo independiente del apunte DMO", () => {
  const r = confinement(s);
  close(r.Ag, 360000);
  close(r.Ach, 250000);
  close(r.rx, 2.9333333333);
  close(r.x[1], 2);
  close(r.supX, 426 / 140);
  close(r.smax, 150);
  close(r.lomin, 600);
  assert.ok(r.supX >= r.rx);
  assert.ok(r.constructible);
});
test("C.21.6: DES no hereda coeficientes DMO", () => {
  const r = confinement({ ...s, seismic: "DES" });
  close(r.rx, 4.4);
  close(r.x[1], 3);
  close(r.scmax, 150);
  assert.ok(r.supX < r.rx);
});
test("alternativa DMO es independiente", () => {
  assert.equal(confinement(s).alternative, false);
  assert.equal(confinement({ ...s, so: 100 }).alternative, true);
  assert.equal(confinement({ ...s, so: 100, fc: 40 }).alternative, false);
});
test("C.10.2 beta y C.9.3 phi", () => {
  close(beta1(28), 0.85);
  close(beta1(35), 0.8);
  close(beta1(70), 0.65);
  close(phi(0.0021, 420, 200000), 0.65);
  close(phi(0.005, 420, 200000), 0.9);
  close(phi(0.00355, 420, 200000), 0.775);
});
test("compresión, tracción y límite axial NSR independientes", () => {
  const a = axial(s),
    As = 20 * 510,
    Po = 0.85 * 28 * (360000 - As) + 420 * As;
  close(a.As, As);
  close(a.Po, Po);
  close(a.Pmax, 0.75 * 0.65 * Po);
  close(uniform(s, true).P, -420 * As);
  close(analyze(s, 1e8).P, Po);
});
test("geometría polígono y centroide verificable", () => {
  const p = centroid(clip(polygon(s), [0, 1], 0));
  close(p.A, 180000);
  close(p.y, 150);
  close(p.x, 0);
  const q = centroid(clip(polygon(s), [Math.SQRT1_2, Math.SQRT1_2], 0));
  close(q.A, 180000);
  close(q.x, 100);
  close(q.y, 100);
});
test("concreto desplazado: segmento circular y área comercial", () => {
  const b = { x: 0, y: 0, d: 20, A: 314 };
  close(barSegment(b, [0, 1], 0).A, 157);
  close(barSegment(b, [0, 1], -20).A, 314);
  close(barSegment(b, [0, 1], 20).A, 0);
});
test("flexión pura y balance resueltos numéricamente", () => {
  const p = characteristics(s);
  close(p.find((p) => p.name === "Flexión pura").P, 0, 1e-4);
  close(p.find((p) => p.name.startsWith("Balance")).et, 0.0021);
  close(
    p.find((p) => p.name === "Límite axial de diseño").designP,
    axial(s).Pmax,
    1e-4,
  );
});
test("equilibrio por barra y simetría de ambos sentidos", () => {
  const p = analyze(s, 230),
    q = analyze(s, 230, Math.PI);
  close(p.P, p.C + p.rows.reduce((v, b) => v + b.F, 0));
  close(p.Mx, p.C * p.cg.y + p.rows.reduce((v, b) => v + b.mx, 0));
  close(p.P, q.P, 1e-5);
  close(p.Mx, -q.Mx, 1e-5);
  close(p.My, 0, 1e-5);
});
test("asimetría produce momentos en compresión uniforme", () => {
  const b = reinforcement(s);
  b[0].A *= 2;
  const a = { ...s, customBars: b };
  assert.ok(Math.abs(uniform(a).Mx) > 1e6);
  assert.ok(Math.abs(analyze(a, 230).Mx + analyze(a, 230, Math.PI).Mx) > 1e6);
});
test("convergencia de capacidad a carga fija (<0.5%)", () => {
  const a = Math.max(...capacityAtP(branch(s, 0, 260), 2000000)),
    b = Math.max(...capacityAtP(branch(s, 0, 1040), 2000000));
  assert.ok(Math.abs(a / b - 1) < 0.005);
});
test("geometría no acepta barras superpuestas ni ramas ficticias", () => {
  assert.equal(geometryIssues(s).length, 0);
  const b = reinforcement(s);
  b[1] = { ...b[0], id: 2 };
  assert.ok(geometryIssues({ ...s, customBars: b }).length);
  assert.equal(tieGeometry({ ...s, legsX: 10 }).constructible, false);
});
test("estribos: transiciones y separaciones efectivas", () => {
  const z = tiePositions(s);
  close(z[0], 70);
  close(z.at(-1), 2930);
  for (let i = 1; i < z.length; i++) {
    assert.ok(z[i] > z[i - 1]);
    const confined = z[i - 1] < s.lo || z[i] > s.Lu - s.lo;
    assert.ok(z[i] - z[i - 1] <= (confined ? s.so : s.sc) + 1e-6);
  }
  const q = tiePositions({ ...s, lo: 1700 });
  for (let i = 1; i < q.length; i++) assert.ok(q[i] - q[i - 1] <= s.so + 1e-6);
});
test("demanda fuera de límite axial no cumple", () => {
  assert.equal(
    uniaxialDemand(s, { P: 20000, Mx: 0, My: 0 }).status,
    "No cumple",
  );
  assert.equal(uniaxialDemand(s, { P: 1000, Mx: 100, My: 0 }).status, "Cumple");
});
test("validación de entradas y cambios dependientes", () => {
  assert.deepEqual(validate(s), []);
  assert.ok(validate({ ...s, fc: NaN }).length);
  assert.throws(() => restore({ so: 0 }));
  assert.throws(() => analyze(s, 0));
  assert.ok(axial({ ...s, b: 700 }).Po > axial(s).Po);
  assert.notEqual(confinement({ ...s, cover: 60 }).rx, confinement(s).rx);
});
test("ejemplo independiente de dos capas 400x400 y 8#9", () => {
  const bars = [];
  for (const y of [-136.5, 136.5])
    for (const x of [-130, -45, 45, 130]) bars.push({ x, y, d: 28.65, A: 645 });
  const q = { ...s, b: 400, h: 400, fc: 35, customBars: bars },
    c = (0.003 * 336.5) / (0.003 + 0.0021),
    a = 0.8 * c,
    C = 0.85 * 35 * a * 400,
    FsTop = ((200000 * 0.003 * (c - 63.5)) / c - 0.85 * 35) * 2580,
    FsBottom = -420 * 2580,
    P = C + FsTop + FsBottom,
    M = C * (200 - a / 2) + FsTop * 136.5 - FsBottom * 136.5,
    p = analyze(q, c);
  close(p.P, P, 1e-5);
  close(p.Mx, M, 1e-5);
  close(p.et, 0.0021);
});
