import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { defaults } from "../js/state.js";
import { analyze, axial } from "../js/section-analysis.js";

// Motor embebido en interaccion.html (herramienta independiente de un solo archivo)
const html = readFileSync(new URL("../interaccion.html", import.meta.url), "utf8");
const src = html.match(/<script id="pm-engine">([\s\S]*?)<\/script>/)[1];
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const PM = sandbox.PM;

const close = (a, b, t = 1e-6) =>
  assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b} (tol ${t})`);

// Ejemplo de los apuntes: 400×400, f′c = 35 MPa, dos capas de 4#9, d′ = 63.5 mm
const apunte = {
  fc: 35, fy: 420, Es: 200000, trans: "ties", dmax: 19,
  shape: "rect", b: 400, h: 400, D: 450, cover: 40, tieBar: "#3",
  mode: "layers", nx: 3, ny: 3, barCorner: "#8", barMid: "#8",
  layers: [
    { n: 4, k: "#9", d: 63.5 },
    { n: 4, k: "#9", d: 336.5 },
  ],
  nCirc: 8, barCirc: "#7", free: [], combos: [],
};

test("interacción: Po y φPn,max del ejemplo por capas", () => {
  const bars = PM.buildBars(apunte);
  const C = PM.curve(apunte, bars, "X");
  const Ast = 8 * 645;
  const Po = (0.85 * 35 * (400 * 400 - Ast) + 420 * Ast) / 1e3;
  close(C.Po, Po, 1e-9);
  close(C.phiPnmax, 0.65 * 0.8 * Po, 1e-9);
  close(C.Pt, (-420 * Ast) / 1e3, 1e-9);
  close(C.M0, 0, 1e-9);
});

test("interacción: punto balanceado igual al cálculo manual por capas", () => {
  const bars = PM.buildBars(apunte);
  const C = PM.curve(apunte, bars, "X");
  const fc = 35, fy = 420, Es = 200000, As = 4 * 645, b1 = 0.8;
  const dt = 336.5, cb = (0.003 / (0.003 + fy / Es)) * dt, a = b1 * cb;
  const Cc = 0.85 * fc * 400 * a;
  const es1 = (0.003 * (cb - 63.5)) / cb;
  const F1 = As * (Math.min(fy, Es * es1) - 0.85 * fc); // capa superior, dentro del bloque
  const F2 = -As * fy; // capa inferior, fluye en tracción
  const P = Cc + F1 + F2;
  const M = Cc * (200 - a / 2) + F1 * (200 - 63.5) - F2 * (336.5 - 200);
  close(C.pos.cb, cb, 1e-9);
  close(C.pos.bal.P, P / 1e3, 1e-6);
  close(C.pos.bal.M, M / 1e6, 1e-6);
  close(C.pos.bal.phi, 0.65, 1e-12);
});

test("interacción: coincide con analyze() de Columna Lab (simétrica y asimétrica, ambos ejes y signos)", () => {
  const cases = [
    { ...apunte, b: 600, h: 600, fc: 28, cover: 50, mode: "perim", nx: 6, ny: 6, barCorner: "#8", barMid: "#8" },
    { ...apunte, b: 350, h: 500, layers: [{ n: 3, k: "#8", d: 65 }, { n: 2, k: "#5", d: 250 }, { n: 2, k: "#5", d: 435 }] },
  ];
  let compared = 0;
  for (const S of cases) {
    const bars = PM.buildBars(S);
    const s = { ...structuredClone(defaults), b: S.b, h: S.h, fc: S.fc, fy: S.fy, Es: S.Es,
      customBars: bars.map(({ x, y, d, A }) => ({ x, y, d, A })) };
    const runs = [
      { dir: "X", sign: 1, angle: 0, key: "Mx" },
      { dir: "X", sign: -1, angle: Math.PI, key: "Mx" },
      { dir: "Y", sign: 1, angle: Math.PI / 2, key: "My" },
      { dir: "Y", sign: -1, angle: -Math.PI / 2, key: "My" },
    ];
    for (const r of runs) {
      const K = PM.context(S, bars, r.dir, r.sign);
      for (let c = 15; c < 2.5 * K.H; c += 7.3) {
        const a = Math.min(K.b1 * c, K.H);
        // El motor de Columna Lab descuenta la fracción exacta de barra dentro del bloque; se comparan los c sin barras cortadas
        if (K.bars.some((o) => Math.abs(o.dd - a) < o.db / 2 + 0.01)) continue;
        const mine = PM.solve(K, c), ref = analyze(s, c, r.angle);
        close(mine.P, ref.P / 1e3, 1e-6);
        close(mine.M, ref[r.key] / 1e6, 1e-6);
        compared++;
      }
    }
  }
  assert.ok(compared > 200, `solo ${compared} comparaciones`);
});

test("interacción: φPn,max = 0.80·0.65·Po (C.10.3.6.2) igual en ambos motores", () => {
  const S = { ...apunte, b: 600, h: 600, fc: 28, cover: 50, mode: "perim", nx: 6, ny: 6 };
  const bars = PM.buildBars(S);
  const s = { ...structuredClone(defaults), b: 600, h: 600, fc: 28, fy: 420, Es: 200000,
    customBars: bars.map(({ x, y, d, A }) => ({ x, y, d, A })) };
  const C = PM.curve(S, bars, "X"), ax = axial(s);
  close(ax.Pmax / 1e3, C.phiPnmax, 1e-9);
  close(ax.Pmax, 0.8 * 0.65 * ax.Po, 1e-6);
});

test("interacción: rayo sobre la curva de diseño da D/C = 1 y escala lineal", () => {
  const bars = PM.buildBars(apunte);
  const C = PM.curve(apunte, bars, "X");
  const b = C.pos.bal;
  close(PM.ray(C.loop, b.phiM, b.phiP).ratio, 1, 1e-9);
  close(PM.ray(C.loop, 0.5 * b.phiM, 0.5 * b.phiP).ratio, 0.5, 1e-9);
  close(PM.ray(C.loop, -b.phiM, b.phiP).ratio, 1, 1e-9);
  close(PM.ray(C.loop, 0, C.phiPnmax).ratio, 1, 1e-9);
  close(PM.momentAt(C.pos.design, 0), C.pos.flex.phiM, 1e-3);
  close(C.pos.flex.P, 0, 1e-4);
});

test("interacción: sección simétrica da ramas espejo; asimétrica no", () => {
  const bars = PM.buildBars(apunte);
  const C = PM.curve(apunte, bars, "X");
  assert.ok(C.sym);
  assert.equal(C.pos.nominal.length, C.neg.nominal.length);
  C.pos.nominal.forEach((p, i) => {
    close(C.neg.nominal[i].P, p.P, 1e-9);
    close(C.neg.nominal[i].M, -p.M, 1e-9);
  });
  const asym = { ...apunte, layers: [{ n: 4, k: "#9", d: 63.5 }, { n: 2, k: "#5", d: 336.5 }] };
  const Ca = PM.curve(asym, PM.buildBars(asym), "X");
  assert.ok(!Ca.sym);
  // Con 4#9 arriba y 2#5 abajo, el momento negativo (tracción en las 4#9) es el mayor
  assert.ok(-Ca.neg.flex.M > Ca.pos.flex.M);
});

test("interacción: bloque circular y combinación biaxial", () => {
  const circ = { ...apunte, shape: "circ", D: 500, mode: "ring", nCirc: 8, barCirc: "#7" };
  const bars = PM.buildBars(circ);
  const K = PM.context(circ, bars, "X", 1);
  const half = PM.solve(K, 250 / K.b1);
  close(half.Ac, (Math.PI * 250 * 250) / 2, 1e-6);
  close(half.armC, (4 * 250) / (3 * Math.PI), 1e-9);
  const R = PM.run({ ...apunte, combos: [{ name: "B", P: 1500, Mx: 150, My: 150 }] });
  const r = R.res[0];
  assert.equal(r.bi.method, "Bresler");
  const inv = 1 / r.X.ray.P + 1 / r.Y.ray.P - 1 / (0.65 * R.curves.X.Po);
  close(r.bi.ratio, 1500 * inv, 1e-9);
});
