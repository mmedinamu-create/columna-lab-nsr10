import { testReference } from "./traceability.js";
import { reinforcement, geometryIssues, tieGeometry } from "./geometry.js";
import { bar } from "./materials.js";
import { confinement } from "./confinement.js";
import { axial } from "./section-analysis.js";
import { slenderness } from "./slenderness.js";
import { jointAnalysis } from "./joint-analysis.js";
export function checks(s) {
  const a = axial(s),
    c = confinement(s),
    bars = reinforcement(s),
    g = tieGeometry(s, bars),
    issues = geometryIssues(s),
    rows = [],
    des = s.seismic === "DES",
    dmi = s.seismic === "DMI";
  const add = (name, ref, equation, required, actual, ok, explanation = "") =>
    rows.push({
      name,
      ref,
      equation,
      required,
      actual,
      status: typeof ok === "string" ? ok : ok ? "Cumple" : "No cumple",
      explanation,
      test: testReference(name),
      source:
        "NSR-10, título C: https://archivo.minambiente.gov.co/images/normativa/decretos/2010/dec_0926_2010_diario_oficial.pdf",
    });
  const pend = (name, ref, why, status = "Pendiente") =>
    add(name, ref, "—", "Información completa", "—", status, why);
  add(
    "Dimensión mínima",
    des ? "C.21.6.1.1" : "C.21.3.5.1",
    "min(b,h) ≥ límite",
    des ? 300 : 250,
    Math.min(s.b, s.h),
    dmi ? "No aplicable" : Math.min(s.b, s.h) >= (des ? 300 : 250),
  );
  add(
    "Relación de dimensiones",
    "C.21.6.1.2",
    "min/max ≥ 0.4",
    0.4,
    Math.min(s.b, s.h) / Math.max(s.b, s.h),
    des ? Math.min(s.b, s.h) / Math.max(s.b, s.h) >= 0.4 : "No aplicable",
  );
  add(
    "Cuantía mínima",
    dmi ? "C.10.9.1" : des ? "C.21.6.3.1" : "C.21.3.5.2",
    "Ast/Ag ≥ 0.01",
    0.01,
    a.As / c.Ag,
    a.As / c.Ag >= 0.01,
  );
  add(
    "Cuantía máxima",
    dmi ? "C.10.9.1" : des ? "C.21.6.3.1" : "C.21.3.5.2",
    "Ast/Ag ≤ límite",
    dmi ? 0.08 : 0.04,
    a.As / c.Ag,
    a.As / c.Ag <= (dmi ? 0.08 : 0.04),
  );
  add(
    "Número de barras",
    "C.10.9.2",
    "n ≥ 4",
    4,
    bars.length,
    bars.length >= 4,
  );
  add(
    "Recubrimiento interior",
    "C.7.7.1",
    "r ≥ 40 mm",
    40,
    s.cover,
    s.exposure === "interior" ? s.cover >= 40 : "Pendiente",
    "Para exposición distinta definir contacto con suelo/intemperie y diámetro.",
  );
  add(
    "Posición de barras",
    "C.7.7 / geometría",
    "r real ≥ r declarado",
    s.cover,
    issues.filter((i) => i.kind === "Recubrimiento").length + " conflictos",
    !issues.some((i) => i.kind === "Recubrimiento"),
  );
  add(
    "Separación libre",
    "C.7.6.3; C.3.3.2",
    "slibre ≥ max(40,1.5db,4dagg/3)",
    "Sin conflictos",
    issues.filter((i) => i.kind === "Separación libre").length + " conflictos",
    !issues.some((i) => i.kind === "Separación libre"),
  );
  add(
    "Diámetro transversal",
    "C.7.10.5.1",
    "dbt ≥ #3; #4 si longitudinal > #10",
    Math.max(...bars.map((b) => b.d)) > 32.26 ? 12.7 : 9.525,
    bar(s.tieBar).d,
    bar(s.tieBar).d >=
      (Math.max(...bars.map((b) => b.d)) > 32.26 ? 12.7 : 9.525),
  );
  for (const [axis, req, sup] of [
    ["X", c.rx, c.supX],
    ["Y", c.ry, c.supY],
  ])
    add(
      `Ash/s ${axis}`,
      des ? "C.21.6.4.4" : "C.21.3.5.7",
      "n·Abt/s ≥ max(ec.1,ec.2)",
      req,
      sup,
      dmi ? "No aplicable" : sup >= req,
      "Ruta general; alternativa DMO no sustituye automáticamente estas ecuaciones.",
    );
  add(
    "Asignación de ramas (prechequeo)",
    "C.21.3.5.8 / C.21.6.4.2",
    "Ramas enlazan barras perimetrales",
    "Ramas asignables",
    `${s.legsX} × ${s.legsY}`,
    g.constructible ? "Cumple" : "Pendiente",
    "Sólo asignación a posiciones perimetrales. No verifica ganchos, radios ni colisiones del acero transversal; no demuestra construibilidad final.",
  );
  add(
    "Distancia hx",
    "C.21.3.5.8 / C.21.6.4.2",
    "hx ≤ 350 mm",
    350,
    g.hx,
    dmi ? "No aplicable" : g.hx <= 350,
  );
  add(
    "Soporte lateral",
    "C.7.10.5.3",
    "Cada esquina/alterna y separación libre ≤150",
    "Revisión de ganchos",
    `${g.supported.length}/${bars.length} enlaces`,
    "Pendiente",
    "Se identifican enlaces geométricos; ángulos, alternancia y doblado necesitan revisión.",
  );
  add(
    "Separación confinada",
    des ? "C.21.6.4.3" : dmi ? "C.7.10.5.2" : "C.21.3.5.6",
    "so ≤ mínimo normativo",
    c.smax,
    s.so,
    s.so <= c.smax,
  );
  add(
    "Separación central",
    des ? "C.21.6.4.5" : dmi ? "C.7.10.5.2" : "C.21.3.5.11",
    "sc ≤ límite",
    c.scmax,
    s.sc,
    s.sc <= c.scmax,
  );
  add(
    "Longitud confinada",
    des ? "C.21.6.4.1" : "C.21.3.5.6",
    "lo ≥ max(dimensión,Lu/6,mínimo)",
    c.lomin,
    s.lo,
    dmi ? "No aplicable" : s.lo >= c.lomin,
  );
  add(
    "Primer estribo",
    des || dmi ? "C.7.10.5.4" : "C.21.3.5.10",
    "z1 ≤ so/2",
    s.so / 2,
    s.first,
    s.first <= s.so / 2,
  );
  pend(
    "Ganchos y radios de doblado",
    "C.7.1; C.21.1",
    "Geometría de anclaje y alternancia no verificada automáticamente.",
  );
  pend(
    "Aplicabilidad y clasificación sísmica",
    "C.21.1; C.21.3.2; título A",
    "Confirmar sistema estructural, amenaza, uso y rango axial; clasificación ingresada directamente.",
  );
  pend(
    "Confinamiento por discontinuidades",
    "C.21.3.5.13 / C.21.6.4.6",
    "Definir elementos discontinuos y componente sísmica de Pu.",
  );
  pend(
    "Flexocompresión uniaxial",
    "C.10.2; C.10.3",
    s.loads.length
      ? "Resultados individuales en tabla; deben verificarse ductilidad y segundo orden."
      : "Ingresar combinaciones.",
  );
  pend(
    "Flexocompresión biaxial",
    "C.10.2; C.10.3",
    s.loads.length
      ? "Superficie y cortes calculados; ver tabla de demandas y convergencia."
      : "Ingresar combinaciones.",
  );
  pend(
    "Ductilidad con baja carga axial",
    "C.10.3.5",
    "Revisar εt ≥ 0.004 para estados aplicables.",
    "No implementado",
  );
  pend(
    "Cortante integral",
    "C.11; C.21",
    "Datos de capacidad, clasificación y φ sísmico deben completarse.",
  );
  const j = jointAnalysis(s);
  add(
    "Columna fuerte–viga débil",
    des ? "C.21.6.2.2" : "C.21.3.6.2",
    "ΣMnc ≥ 1.2ΣMnb",
    1.2,
    j.rows.length + " sentidos",
    j.status,
    j.reason,
  );
  for (const r of slenderness(s))
    add(
      `Esbeltez ${r.axis.toUpperCase()}`,
      "C.10.10.1",
      "kLu/r ≤ límite",
      r.limit ?? "—",
      r.lambda ?? "—",
      r.status,
      r.explanation,
    );
  pend(
    "Segundo orden",
    "C.10.10.2",
    "Análisis global y/o parámetros de amplificación no implementados.",
    "No implementado",
  );
  pend(
    "Nudos",
    "C.11.10; C.21.7",
    "Dimensiones, fuerzas, anclajes y vigas concurrentes.",
  );
  pend(
    "Anclajes y traslapos",
    "C.12; C.21.3.5.3; C.21.6.3.2",
    "No se han definido longitudes, posiciones ni condiciones.",
  );
  pend(
    "Consolidación normativa",
    "Decreto 926 y modificaciones",
    "Revisión artículo por artículo de modificaciones pendiente.",
  );
  return rows;
}
