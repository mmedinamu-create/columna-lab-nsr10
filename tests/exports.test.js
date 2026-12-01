import test from "node:test";
import assert from "node:assert/strict";
import { parseCSV, parseLoads, csv } from "../js/exports.js";
import { restore, defaults } from "../js/state.js";
import { analyze, uniform } from "../js/section-analysis.js";
import { sectionSVG, elevationSVG, strainSVG } from "../js/visualization-2d.js";
import { report } from "../js/calculation-report.js";
import { reinforcement } from "../js/geometry.js";
import { tiePositions } from "../js/detailing.js";
test("CSV roundtrip con comillas, comas y saltos de línea", () => {
  const data = [{ name: 'Caso, "A"', P: 100, Mx: 20, My: -30, Vx: 5, Vy: 0 }];
  assert.deepEqual(parseLoads(csv(data)), data);
  assert.equal(
    parseCSV('a,b\n"texto\nmultilínea",2')[0].a,
    "texto\nmultilínea",
  );
});
test("CSV no convierte ausencia de demanda en cero", () => {
  assert.throws(() => parseLoads("name,P,Mx,My,Vx,Vy\nC,,20,0,0,0"));
  assert.throws(() => parseLoads("nombre,P\nC,1"));
  assert.throws(() => parseLoads("name,P,Mx,My,Vx,Vy\nC,NaN,0,0,0,0"));
});
test("JSON y resultados reproducibles", () => {
  const a = restore(JSON.parse(JSON.stringify(defaults))),
    p = analyze(a, 200),
    q = analyze(defaults, 200);
  assert.equal(p.P, q.P);
  assert.equal(p.Mx, q.Mx);
});
test("importaciones malformadas no entran al estado", () => {
  for (const r of [
    null,
    [],
    { joint: {} },
    { axis: "z" },
    { braced: "maybe" },
    { loads: [null] },
    { customBars: [null, null, null, null] },
    { Es: 10000 },
  ])
    assert.throws(() => restore(r));
});
test("dibujos consumen todas las barras y posiciones reales", () => {
  const svg = sectionSVG(defaults),
    elev = elevationSVG(defaults);
  assert.equal(
    (svg.match(/data-bar=/g) || []).length,
    reinforcement(defaults).length,
  );
  assert.equal(
    (elev.match(/data-tie=/g) || []).length,
    tiePositions(defaults).length,
  );
  assert.ok(svg.includes("b = 600 mm"));
  assert.ok(svg.includes("Núcleo 500 × 500"));
});
test("diámetro y profundidad de barra no comparten variable", () => {
  const p = analyze(defaults, 300);
  assert.equal(p.rows[0].d, 25.4);
  assert.ok(p.rows[0].di > 500);
  assert.ok(strainSVG(defaults, p).includes("εt"));
});
test("memoria reproduce equilibrio uniforme y escapa texto", () => {
  const p = uniform(defaults);
  assert.ok(Math.abs(p.C + p.rows.reduce((a, b) => a + b.F, 0) - p.P) < 1e-6);
  const text = report(defaults, {
    ...analyze(defaults, 300),
    name: "<script>bad</script>",
  });
  assert.ok(!text.includes("<script>bad</script>"));
  assert.ok(text.includes("&lt;script&gt;"));
  assert.ok(text.includes("revisión integral pendiente"));
});
