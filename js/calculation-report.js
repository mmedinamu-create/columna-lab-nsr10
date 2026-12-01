import { axial } from "./section-analysis.js";
import { confinement } from "./confinement.js";
import { checks } from "./code-checks.js";
import { beta1 } from "./materials.js";
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const fmt = (v, d = 2) =>
  v === null || v === undefined
    ? "—"
    : Number.isFinite(v)
      ? v.toLocaleString("es-CO", {
          maximumFractionDigits: d,
          minimumFractionDigits: d,
        })
      : String(v);
export const badge = (status) =>
  `<span class="status ${status === "Cumple" ? "ok" : status === "No cumple" ? "fail" : status === "No aplicable" ? "na" : ""}">${esc(status)}</span>`;
export function table(headers, rows) {
  return `<div class="table-scroll"><table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
export function barTable(p) {
  return table(
    [
      "Barra",
      "x / y (mm)",
      "Ø / A (mm / mm²)",
      "d (mm)",
      "εs",
      "fs (MPa)",
      "F neta (kN)",
      "Mx (kN·m)",
      "My (kN·m)",
      "Fluencia",
    ],
    p.rows.map((r) => [
      r.id,
      `${fmt(r.x)} / ${fmt(r.y)}`,
      `${fmt(r.d)} / ${fmt(r.A)}`,
      fmt(r.di),
      fmt(r.e, 6),
      fmt(r.fs),
      fmt(r.F / 1000),
      fmt(r.mx / 1e6),
      fmt(r.my / 1e6),
      r.yielded ? "Sí" : "No / uniforme",
    ]),
  );
}
export function report(s, p) {
  const a = axial(s),
    c = confinement(s);
  const step = (title, ref, body) =>
    `<div class="step"><h3>${title}</h3><span class="ref">${ref}</span>${body}</div>`;
  return (
    `<div class="card-header"><div><h2>Memoria de cálculo · Columna Lab</h2><small>Modelo académico · fecha de emisión ${new Date().toLocaleDateString("es-CO", { timeZone: "America/Bogota" })}</small></div></div><div class="card-body"><div class="notice"><strong>Documento académico — revisión integral pendiente</strong>La resistencia seccional no certifica la seguridad de la estructura. Estado de diseño incompleto: consultar verificaciones.</div><p>Sección ${s.b} × ${s.h} mm · Lu ${s.Lu} mm · ${s.seismic} · fc ${s.fc} MPa · fy ${s.fy} MPa · Es ${s.Es} MPa. Compresión positiva; Mx=ΣF·y; My=ΣF·x.</p></div>` +
    step(
      "Geometría y acero",
      "C.10.9; C.21.3.5 / C.21.6.3",
      `<p>Se calcula el área para establecer cuantía y capacidad axial.</p><div class="formula">Ag = b·h = ${s.b}·${s.h} = ${fmt(c.Ag)} mm²<br>Ast = ΣAi = ${fmt(a.As)} mm²<br>ρ = Ast/Ag = ${fmt((100 * a.As) / c.Ag)} %</div><p>El acero inicial es una propuesta modificable, no un resultado definitivo de clase.</p>`,
    ) +
    step(
      "Confinamiento rectangular",
      s.seismic === "DES" ? "C.21.6.4.4" : "C.21.3.5.7",
      `<p>El núcleo se mide al exterior de los estribos: bc=${c.bx}, hc=${c.by} mm; Ach=${fmt(c.Ach)} mm². Se comparan dos ecuaciones por dirección.</p><div class="formula">Ash/s = max[k₁·bc·fc/fyt·(Ag/Ach−1), k₂·bc·fc/fyt]<br>X: max(${fmt(c.x[0], 4)}, ${fmt(c.x[1], 4)}) = ${fmt(c.rx, 4)} mm²/mm<br>Y: max(${fmt(c.y[0], 4)}, ${fmt(c.y[1], 4)}) = ${fmt(c.ry, 4)} mm²/mm<br>Suministrado X/Y: ${fmt(c.supX, 4)} / ${fmt(c.supY, 4)} mm²/mm</div><p>Para DMI las ecuaciones sísmicas DMO/DES no aplican. Comparar además separaciones, ramas y soporte lateral.</p>`,
    ) +
    step(
      "Estado de deformaciones seleccionado",
      "C.10.2.2–C.10.2.7",
      `<p>${esc(p.name || p.behavior)}. ${esc(p.condition || "Estado explorado con control de c.")}</p><div class="formula" data-tex="a=\\beta_1 c,\\quad\\varepsilon_{si}=0.003(1-d_i/c),\\quad f_{si}=\\mathrm{clip}(E_s\\varepsilon_{si},-f_y,f_y)"></div><p>β1=${fmt(beta1(s.fc), 3)}; c=${fmt(p.c)} mm; a=${fmt(p.a)} mm; εt=${fmt(p.et, 6)}. di es distancia desde la fibra extrema comprimida al centro de cada barra, perpendicular al eje neutro.</p><p>La tabla usa fuerzas netas: acero menos concreto desplazado. La intersección parcial con cada barra se descuenta por segmento circular. Los brazos se miden desde el centro geométrico.</p>`,
    ) +
    barTable(p) +
    step(
      "Equilibrio de fuerzas y momentos",
      "C.10.2.1; C.10.3.1",
      `<div class="formula">Cc = 0.85fc·Ac = ${fmt((p.C || 0) / 1000)} kN<br>Pn = Cc + ΣFi = ${fmt(p.P / 1000)} kN<br>Mnx = Cc·yc + ΣMxi = ${fmt(p.Mx / 1e6)} kN·m<br>Mny = Cc·xc + ΣMyi = ${fmt(p.My / 1e6)} kN·m</div><p>Para estados uniformes se utiliza la fórmula axial cerrada; no se simula un eje neutro finito. Flexión pura se obtiene por bisección con residuo axial objetivo 10⁻⁵ N.</p>`,
    ) +
    step(
      "Reducción de resistencia y límite axial",
      "C.9.3.2; C.10.3.3–C.10.3.6.2",
      `<div class="formula">εy=fy/Es=${fmt(s.fy / s.Es, 6)}; φ=${fmt(p.phi, 4)}<br>Po = 0.85fc(Ag−Ast)+fyAst = ${fmt(a.Po / 1000)} kN<br>φPn,max = 0.75·0.65·Po = ${fmt(a.Pmax / 1000)} kN<br>φPn (limitado) = ${fmt(p.designP / 1000)} kN<br>φMnx = ${fmt(p.designMx / 1e6)}; φMny = ${fmt(p.designMy / 1e6)} kN·m</div><p>El límite axial es una restricción normativa distinta del estado físico de compresión uniforme. Siguiente paso: verificar combinaciones, esbeltez, cortante y detallado.</p>`,
    ) +
    step(
      "Verificaciones disponibles",
      "Matriz de trazabilidad",
      table(
        ["Criterio", "Numeral", "Exigido", "Obtenido", "Estado"],
        checks(s).map((r) => [
          esc(r.name),
          esc(r.ref),
          esc(typeof r.required === "number" ? fmt(r.required) : r.required),
          esc(typeof r.actual === "number" ? fmt(r.actual) : r.actual),
          badge(r.status),
        ]),
      ),
    )
  );
}
