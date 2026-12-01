import { load, save, restore, validate, defaults } from "./state.js";
import { BARS, bar } from "./materials.js";
import { reinforcement, geometryIssues, tieGeometry } from "./geometry.js";
import { confinement } from "./confinement.js";
import { axial, analyze } from "./section-analysis.js";
import { characteristics, uniaxialDemand } from "./interaction.js";
import { biaxialDemand } from "./biaxial.js";
import { slenderness } from "./slenderness.js";
import { jointAnalysis } from "./joint-analysis.js";
import { shear } from "./shear.js";
import { checks } from "./code-checks.js";
import { tieAlternatives, longAlternatives } from "./design-alternatives.js";
import { tiePositions } from "./detailing.js";
import { sectionSVG, elevationSVG, strainSVG } from "./visualization-2d.js";
import { model3D } from "./visualization-3d.js";
import { interactionChart, biaxialChart, sliceChart } from "./charts.js";
import {
  esc,
  fmt,
  badge,
  table,
  barTable,
  report,
} from "./calculation-report.js";
import { download, csv, parseCSV, parseLoads, svgPNG } from "./exports.js";
const $ = (id) => document.getElementById(id),
  view = $("view");
let state = load(),
  tab = "Resumen",
  model = null,
  selected = analyze(state, state.c),
  alternatives = [],
  lastChartState = null;
const tabs = [
  "Resumen",
  "Predimensionamiento",
  "Confinamiento",
  "Refuerzo longitudinal",
  "Modelo 3D",
  "Detallado estructural",
  "Interacción uniaxial",
  "Interacción biaxial",
  "Combinaciones",
  "Columna fuerte–viga débil",
  "Cortante",
  "Esbeltez",
  "Verificaciones",
  "Memoria de cálculo",
  "Referencias",
];
const titles = {
  Resumen: [
    "Explorar la sección",
    "De la geometría al equilibrio. Un modelo, todas sus vistas.",
  ],
  Confinamiento: [
    "Confinamiento y ductilidad",
    "Dos ecuaciones, dos direcciones y una configuración construible.",
  ],
  "Interacción uniaxial": [
    "Equilibrio de la sección",
    "Compatibilidad de deformaciones, barra por barra.",
  ],
  "Interacción biaxial": [
    "La resistencia en tres dimensiones",
    "Bloque comprimido por intersección geométrica; sin aproximaciones de Bresler.",
  ],
};
const card = (title, body, sub = "") =>
  `<section class="card"><div class="card-header"><h2>${title}</h2>${sub ? `<small>${sub}</small>` : ""}</div>${body}</section>`;
const notice = (title, text) =>
  `<div class="notice"><strong>${title}</strong>${text}</div>`;
function toast(text) {
  $("toast").textContent = text;
  $("toast").style.display = "block";
  setTimeout(() => ($("toast").style.display = "none"), 3500);
}
function field(k, label, unit = "", options = null, nullable = false) {
  const value = state[k] ?? "";
  return `<label class="field ${options ? "full" : ""}"><span>${label}${unit ? ` · ${unit}` : ""}</span>${
    options
      ? `<select data-field="${k}" aria-label="${label}">${options
          .map((o) => {
            const [v, t] = Array.isArray(o) ? o : [o, o];
            return `<option value="${v}" ${value === v ? "selected" : ""}>${t}</option>`;
          })
          .join("")}</select>`
      : `<input data-field="${k}" type="number" step="any" value="${value}" placeholder="${nullable ? "Pendiente" : ""}" aria-label="${label}" ${nullable ? 'data-nullable="true"' : ""}>`
  }</label>`;
}
function inputs() {
  const group = (title, body, open = true) =>
    `<details class="field-group" ${open ? "open" : ""}><summary>${title}</summary><div class="fields">${body}</div></details>`;
  $("input-fields").innerHTML =
    group(
      "Geometría",
      field("b", "Base b", "mm") +
        field("h", "Altura h", "mm") +
        field("Lu", "Longitud libre", "mm") +
        field("cover", "Recubrimiento", "mm") +
        field("exposure", "Exposición", "", [
          ["interior", "Interior protegido"],
          ["other", "Otra / por definir"],
        ]),
    ) +
    group(
      "Materiales",
      field("fc", "Concreto f’c", "MPa") +
        field("fy", "Acero fy", "MPa") +
        field("fyt", "Estribo fyt", "MPa") +
        field("Es", "Módulo Es", "MPa") +
        field("aggregate", "Agregado máx.", "mm"),
    ) +
    group(
      "Sistema sísmico",
      field("seismic", "Disipación de energía", "", ["DMI", "DMO", "DES"]) +
        '<p class="mini-info" style="grid-column:1/-1;margin:0">Clasificación directa. Confirmar sistema, amenaza y alcance del título A.</p>',
    ) +
    group(
      "Acero longitudinal",
      field(
        "longBar",
        "Barra comercial",
        "",
        BARS.map((b) => [b.name, `${b.name} · Ø ${b.d} mm`]),
      ) +
        field("nx", "Barras por cara X") +
        field("ny", "Barras por cara Y") +
        '<p class="mini-info" style="grid-column:1/-1;margin:0">Incluye esquinas. Distribución inicial propuesta, modificable.</p>',
    ) +
    group(
      "Refuerzo transversal",
      field(
        "tieBar",
        "Estribo",
        "",
        BARS.slice(0, 3).map((b) => [b.name, `${b.name} · ${b.A} mm²`]),
      ) +
        field("legsX", "Ramas X") +
        field("legsY", "Ramas Y") +
        field("so", "Separación so", "mm") +
        field("sc", "Separación central", "mm") +
        field("lo", "Longitud lo", "mm") +
        field("first", "Primer estribo", "mm"),
    ) +
    `<div class="card-body"><button id="reset-example">Restaurar ejemplo inicial</button></div>`;
  $("reset-example").onclick = () => {
    state = structuredClone(defaults);
    inputs();
    recompute();
  };
}
function recompute() {
  const errors = validate(state);
  $("error").hidden = !errors.length;
  $("error").textContent = errors.join(" ");
  if (errors.length) {
    view.innerHTML = notice(
      "Cálculo detenido",
      "Corrige las entradas para calcular resultados.",
    );
    $("metrics").innerHTML = "";
    $("review-list").innerHTML = "";
    model?.dispose();
    model = null;
    return;
  }
  selected = analyze(state, state.c, state.axis === "x" ? 0 : Math.PI / 2);
  $("save-status").textContent = save(state)
    ? "Guardado en este navegador"
    : "No fue posible guardar; exporta JSON";
  render();
}
function render() {
  if (validate(state).length) {
    toast("Corrige los parámetros inválidos antes de cambiar de módulo.");
    return;
  }
  model?.dispose();
  model = null;
  $("selection").innerHTML = "";
  $("tabs").innerHTML = tabs
    .map(
      (t) =>
        `<button data-tab="${t}" class="${t === tab ? "active" : ""}">${t}</button>`,
    )
    .join("");
  const title = titles[tab] || [
    tab,
    "Cálculo trazable · resultados actualizados con los parámetros del modelo.",
  ];
  $("page-title").textContent = title[0];
  $("page-description").textContent = title[1];
  $("seismic-tag").textContent = state.seismic;
  const a = axial(state),
    c = confinement(state),
    b = reinforcement(state),
    r = checks(state);
  $("metrics").innerHTML = [
    [
      "SECCIÓN TRANSVERSAL",
      `${state.b} × ${state.h}`,
      "mm",
      `Ag ${fmt(c.Ag / 1e6, 3)} m²`,
    ],
    [
      "ACERO LONGITUDINAL",
      fmt(a.As, 0),
      "mm²",
      `${b.length} barras · ρ ${fmt((100 * a.As) / c.Ag)} %`,
    ],
    [
      "LÍMITE AXIAL DE DISEÑO",
      fmt(a.Pmax / 1000, 0),
      "kN",
      "0.75 · φ · Po · C.10-2",
    ],
    [
      "CONFINAMIENTO X",
      fmt(c.supX, 3),
      "mm²/mm",
      `Requerido ${fmt(c.rx, 3)} mm²/mm`,
    ],
  ]
    .map(
      ([l, v, u, f]) =>
        `<div class="metric"><small>${l}</small><strong>${v}</strong><em>${u}</em><footer>${f}</footer></div>`,
    )
    .join("");
  renderReview(r);
  const routes = {
    Resumen: overview,
    "Modelo 3D": modelView,
    "Detallado estructural": detailsView,
    Confinamiento: confinementView,
    "Refuerzo longitudinal": steelView,
    "Interacción uniaxial": interactionView,
    "Interacción biaxial": biaxialView,
    Combinaciones: loadsView,
    "Columna fuerte–viga débil": jointView,
    Cortante: shearView,
    Esbeltez: slendernessView,
    Verificaciones: checksView,
    "Memoria de cálculo": reportView,
    Referencias: referencesView,
    Predimensionamiento: preliminaryView,
  };
  routes[tab]();
  renderMath();
}
function renderReview(rows) {
  const count = (status) => rows.filter((r) => r.status === status).length;
  $("review-summary").innerHTML =
    `<div class="review-hero"><strong>△ Revisión integral pendiente</strong><p>Hay criterios sin información o sin implementar. Los resultados seccionales no certifican el diseño completo.</p><div class="review-counts"><span>✓ ${count("Cumple")}</span><span>× ${count("No cumple")}</span><span>△ ${count("Pendiente") + count("No implementado")}</span></div></div>`;
  $("review-list").innerHTML = rows
    .map(
      (r) =>
        `<details class="review-item"><summary><span>${esc(r.name)}</span>${badge(r.status)}</summary><small>${esc(r.ref)}</small><p>${esc(r.equation)}<br>Exigido: ${esc(typeof r.required === "number" ? fmt(r.required) : r.required)}<br>Obtenido: ${esc(typeof r.actual === "number" ? fmt(r.actual) : r.actual)}</p><p>${esc(r.explanation)}</p></details>`,
    )
    .join("");
}
function modelPanel() {
  return card(
    "Armadura espacial",
    `<div id="model" class="model-wrap"><span class="model-caption">ARRASTRAR PARA ROTAR · RUEDA PARA ACERCAR</span></div><div class="toolbar"><button data-camera="iso">Isométrica</button><button data-camera="front">Frente</button><button data-camera="top">Planta</button><label><input type="checkbox" data-model="concrete" checked>Concreto</label><button data-fullscreen="model">Ampliar</button></div>`,
    "Geometría calculada",
  );
}
const sectionOptions = {
  concrete: true,
  ties: true,
  bars: true,
  axes: true,
  labels: true,
  dims: true,
};
function sectionPanel() {
  return card(
    "Sección transversal",
    `<div id="section-svg" class="section-wrap">${sectionSVG(state, null, sectionOptions)}</div><div class="toolbar">${Object.entries(
      {
        concrete: "Concreto",
        ties: "Estribos",
        bars: "Barras",
        axes: "Ejes",
        labels: "Etiquetas",
        dims: "Cotas",
      },
    )
      .map(
        ([k, v]) =>
          `<label><input type="checkbox" data-section="${k}" ${sectionOptions[k] ? "checked" : ""}>${v}</label>`,
      )
      .join(
        "",
      )}<span class="mini-info">Selecciona o arrastra una barra</span><button id="section-export">SVG</button><button id="section-png">PNG</button></div>`,
    "Dimensiones en mm",
  );
}
function mountModel() {
  if ($("model"))
    model = model3D($("model"), state, (info) =>
      info.type === "bar" ? selectBar(info.id) : selectTie(info.id),
    );
}
function overview() {
  view.innerHTML =
    `<div class="visual-grid">${modelPanel()}${sectionPanel()}</div>` +
    card(
      "Del modelo a la verificación",
      `<div class="card-body"><div class="legend"><span><i></i>Regiones confinadas</span><span><i class="blue"></i>Región central</span><span>● Acero longitudinal</span></div><p class="mini-info">Las posiciones de barras y estribos son compartidas por las vistas 2D y 3D. Los ganchos de anclaje aún requieren detalle y comprobación; las ramas se representan por sus ejes reales.</p><div class="toolbar" style="padding:0;border:0"><button data-tab="Interacción uniaxial">Explorar interacción</button><button data-tab="Confinamiento">Revisar confinamiento</button><button data-tab="Combinaciones">Ingresar solicitaciones</button></div></div>`,
    ) +
    (state.loads.length
      ? ""
      : notice(
          "Solicitaciones pendientes",
          "La configuración inicial no contiene cargas ficticias. Introduce tus combinaciones para verificar demanda y capacidad.",
        ));
  mountModel();
}
function modelView() {
  view.innerHTML =
    modelPanel() +
    card(
      "Controles del modelo",
      `<div class="card-body grid-form"><label>Transparencia del concreto<input type="range" min="0" max="1" step=".02" value=".12" data-model="opacity"></label><label>Plano de corte z (mm)<input type="range" id="cut" min="0" max="${state.Lu}" value="${state.Lu}" step="10"><span id="cut-label">${state.Lu} mm · región confinada</span></label><div class="stack"><label><input type="checkbox" checked data-model="bars"> Barras longitudinales</label><label><input type="checkbox" checked data-model="ties"> Estribos</label><label><input type="checkbox" data-model="explode"> Vista explosionada</label></div><button data-camera="side">Vista lateral</button><button id="model-png">Exportar PNG</button></div>`,
    ) +
    sectionPanel();
  mountModel();
  $("cut").oninput = (e) => {
    const z = Number(e.target.value);
    model.set("cut", z);
    $("cut-label").textContent =
      `${z} mm · ${z <= state.lo || z >= state.Lu - state.lo ? "región confinada" : "región central"}`;
    const near = tiePositions(state).some(
      (q) => Math.abs(q - z) <= bar(state.tieBar).d / 2,
    );
    $("section-svg").innerHTML = sectionSVG(state, null, { ties: near });
  };
}
function detailsView() {
  const z = tiePositions(state);
  view.innerHTML =
    notice(
      "Lámina académica — no apta para construcción",
      "Longitud libre representada sin inventar nudos, vigas, anclajes o traslapos. Los ganchos y radios de doblado no están resueltos como detalle constructivo.",
    ) +
    `<div class="split">${sectionPanel()}${card("Elevación del refuerzo", `<div class="card-body" id="elevation-svg">${elevationSVG(state)}</div><div class="toolbar"><button id="elevation-export">Exportar SVG</button><button id="ties-csv">Posiciones CSV</button></div>`)}</div>` +
    card(
      "Cuadro de colocación",
      table(
        ["Estribo", "z desde base (mm)", "Separación anterior", "Región"],
        z.map((q, i) => [
          i + 1,
          fmt(q),
          i ? fmt(q - z[i - 1]) : "—",
          q <= state.lo || q >= state.Lu - state.lo ? "Confinada" : "Central",
        ]),
      ),
    ) +
    card(
      "Materiales y acero",
      `<div class="card-body">${reinforcement(state).length} barras ${esc(state.longBar)} · estribos ${esc(state.tieBar)} · ramas ${state.legsX}/${state.legsY} · fc ${state.fc} MPa · fy ${state.fy} MPa · fyt ${state.fyt} MPa.<p>Las longitudes de corte no se emiten hasta definir anclajes y ganchos.</p></div>`,
    );
}
function confinementView() {
  const c = confinement(state),
    k = state.seismic === "DES" ? 0.3 : 0.2,
    k2 = state.seismic === "DES" ? 0.09 : 0.06;
  view.innerHTML =
    card(
      "Procedimiento general de confinamiento",
      `<div class="card-body"><p>Núcleo medido al <b>exterior</b> del estribo: ${c.bx} × ${c.by} mm. Ag/Ach = ${fmt(c.Ag / c.Ach, 4)}.</p><div class="formula" data-tex="\\frac{A_{sh}}s=\\max\\left[${k}\\,b_c\\frac{f'_c}{f_{yt}}\\left(\\frac{A_g}{A_{ch}}-1\\right),\\;${k2}\\,b_c\\frac{f'_c}{f_{yt}}\\right]"></div>${state.seismic === "DMI" ? notice("No aplicable a DMI", "Las ecuaciones mostradas corresponden a DMO/DES. En DMI se aplican los requisitos generales de estribos.") : ""}</div>` +
        table(
          [
            "Dirección",
            "Ecuación 1",
            "Ecuación 2",
            "Gobierna",
            "Suministrado",
            "Ramas mín. por área",
          ],
          [
            [
              "X",
              fmt(c.x[0], 4),
              fmt(c.x[1], 4),
              fmt(c.rx, 4),
              fmt(c.supX, 4),
              Math.ceil((c.rx * state.so) / bar(state.tieBar).A),
            ],
            [
              "Y",
              fmt(c.y[0], 4),
              fmt(c.y[1], 4),
              fmt(c.ry, 4),
              fmt(c.supY, 4),
              Math.ceil((c.ry * state.so) / bar(state.tieBar).A),
            ],
          ],
        ) +
        `<div class="card-body"><p>Unidades de área por separación: mm²/mm. s por área ≤ ${fmt(c.sAsh)} mm; s normativo ≤ ${fmt(c.smax)} mm; lo mínimo ${fmt(c.lomin)} mm; hx=${fmt(c.hx)} mm.</p>${notice("Alternativa DMO · C.21.3.5.9", `${c.alternative ? "Satisface las condiciones numéricas y de distribución evaluadas." : "No satisface todas las condiciones evaluadas."} Requiere #3, fyt=420 MPa, fc≤35 MPa, s≤100 mm y distancia entre ramas ≤min(dimensión menor/2,200 mm). Ganchos y soporte requieren revisión.`)}<button id="tie-search">Comparar alternativas de estribos</button></div>`,
    ) + `<div id="alternatives"></div>`;
}
function steelView() {
  const b = reinforcement(state),
    issues = geometryIssues(state);
  view.innerHTML =
    sectionPanel() +
    card(
      "Coordenadas editables del acero",
      `<div class="card-body"><p>Edición en mm, origen en el centro de la sección. Cada fila admite un diámetro y área propios. Editar coordenadas activa la distribución manual; el soporte transversal pasa a revisión pendiente.</p><textarea id="bars-editor" class="editor" aria-label="Coordenadas CSV">${esc("x,y,d,A\n" + b.map((r) => [r.x, r.y, r.d, r.A].join(",")).join("\n"))}</textarea><div class="toolbar"><button id="apply-bars" class="primary">Aplicar coordenadas</button><button id="auto-bars">Restaurar distribución por caras</button><button id="long-search">Buscar alternativas</button></div></div>`,
    ) +
    (issues.length
      ? card(
          "Conflictos geométricos",
          table(
            ["Barras", "Criterio", "Real (mm)", "Mínimo (mm)"],
            issues.map((i) => [
              i.ids.join(", "),
              i.kind,
              fmt(i.actual),
              fmt(i.required),
            ]),
          ),
        )
      : "") +
    `<div id="alternatives"></div>`;
}
function interactionView() {
  view.innerHTML =
    card(
      "Diagrama P–M",
      `<div class="toolbar"><label>Eje <select id="axis"><option value="x" ${state.axis === "x" ? "selected" : ""}>X · flexión sobre h</option><option value="y" ${state.axis === "y" ? "selected" : ""}>Y · flexión sobre b</option></select></label><button id="chart-svg">Exportar SVG</button><button id="chart-png">PNG</button><button data-fullscreen="interaction-plot">Ampliar</button></div><div id="interaction-plot" class="plot"></div><div class="toolbar"><label for="c-slider">Eje neutro c</label><input id="c-slider" type="range" min="1" max="${Math.max(state.b, state.h) * 3}" step="1" value="${state.c}" style="width:50%"><span id="c-value">${fmt(state.c)} mm</span></div>`,
    ) +
    `<div class="split">${card("Sección y bloque de compresión", `<div id="analysis-section" class="section-wrap">${sectionSVG(state, selected)}</div>`)}${card("Deformaciones y esfuerzos", `<div class="card-body" id="strain">${strainSVG(state, selected)}</div><div class="card-body" id="point-summary"></div>`)}</div>` +
    card(
      "Estados característicos",
      `<div class="toolbar"><button id="points-csv">Exportar CSV</button><span class="mini-info">Selecciona un estado para ver el equilibrio</span></div><div id="point-table"></div>`,
    ) +
    card("Resultados individuales de barras", '<div id="bar-table"></div>');
  const pts = characteristics(state, state.axis === "x" ? 0 : Math.PI / 2);
  $("point-table").innerHTML =
    `<div class="table-scroll"><table><thead><tr>${["Estado", "c (mm)", "a (mm)", "εt", "Pn (kN)", "Mn (kN·m)", "φ", "φPn", "φMn"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${pts.map((p, i) => `<tr data-point="${i}"><td>${p.name}</td>${[p.c, p.a, p.et, p.P / 1000, p[state.axis === "x" ? "Mx" : "My"] / 1e6, p.phi, p.designP / 1000, p[state.axis === "x" ? "designMx" : "designMy"] / 1e6].map((v, j) => `<td>${fmt(v, j === 2 ? 6 : 2)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  $("point-table").onclick = (e) => {
    const row = e.target.closest("[data-point]");
    if (row) choosePoint(pts[Number(row.dataset.point)]);
  };
  drawInteraction();
  $("c-slider").oninput = (e) => {
    state.c = Number(e.target.value);
    selected = analyze(state, state.c, state.axis === "x" ? 0 : Math.PI / 2);
    save(state);
    $("c-value").textContent = fmt(state.c) + " mm";
    drawInteraction();
  };
  $("axis").onchange = (e) => {
    state.axis = e.target.value;
    recompute();
  };
}
function drawInteraction() {
  interactionChart($("interaction-plot"), state, selected, choosePoint);
  $("analysis-section").innerHTML = sectionSVG(state, selected);
  $("strain").innerHTML = strainSVG(state, selected);
  $("point-summary").innerHTML =
    `<div class="legend"><span>φ = ${fmt(selected.phi, 3)}</span><span>${esc(selected.behavior)}</span></div><p>Pn = ${fmt(selected.P / 1000)} kN<br>Mn = ${fmt(selected[state.axis === "x" ? "Mx" : "My"] / 1e6)} kN·m<br>εt = ${fmt(selected.et, 6)}</p>`;
  $("bar-table").innerHTML = barTable(selected);
}
function choosePoint(p) {
  selected = p;
  if (p.c) {
    state.c = p.c;
    save(state);
  }
  if (tab === "Interacción uniaxial") {
    if (p.c) {
      $("c-slider").value = p.c;
      $("c-value").textContent = fmt(p.c) + " mm";
    }
    drawInteraction();
  } else {
    $("selection").innerHTML = card(
      "Estado seleccionado",
      `<div class="split"><div class="section-wrap">${sectionSVG(state, p)}</div><div class="card-body">${strainSVG(state, p)}<p>Pn ${fmt(p.P / 1000)} kN · φ ${fmt(p.phi, 3)}</p></div></div>`,
    );
  }
}
function biaxialView() {
  const a = axial(state);
  view.innerHTML =
    notice(
      "Resistencia seccional biaxial",
      "Superficie nominal y de diseño calculadas con variación de c y orientación. La orientación del eje neutro no se confunde con la dirección del vector de momento. Verificación de segundo orden y ductilidad de baja carga pendientes.",
    ) +
    card(
      "Superficie P–Mx–My",
      '<div id="biaxial-plot" class="plot" style="height:530px"></div>',
    ) +
    card(
      "Corte a carga axial constante",
      `<div class="toolbar"><label>Pu (kN) <input id="slice-p" type="number" min="${(0.9 * a.Pt) / 1000 + 0.1}" max="${a.Pmax / 1000}" value="0" step="100" style="width:150px"></label><button id="slice-update">Calcular corte</button></div><div id="slice-plot" class="plot"></div>`,
    );
  biaxialChart($("biaxial-plot"), state, choosePoint);
  sliceChart($("slice-plot"), state, 0);
}
function loadsView() {
  view.innerHTML =
    card(
      "Combinaciones de carga",
      `<div class="card-body"><p>CSV con compresión positiva. P, Vx, Vy en kN; Mx, My en kN·m. Cada fila representa acciones simultáneas. No se generan combinaciones desde cargas elementales.</p><textarea class="editor" id="loads-editor" aria-label="Combinaciones CSV">${esc(state.loads.length ? csv(state.loads.map(l=>({name:l.name,P:l.P,Mx:l.Mx,My:l.My,Vx:l.Vx,Vy:l.Vy}))).replace(/^\uFEFF/, "") : "name,P,Mx,My,Vx,Vy\n")}</textarea><div class="toolbar"><button id="apply-loads" class="primary">Verificar combinaciones</button><label class="button">Importar CSV<input id="load-csv" type="file" accept=".csv" hidden></label><button id="loads-csv">Exportar resultados</button></div></div>`,
    ) + `<div id="load-results"></div>`;
  renderLoads();
}
let demandResults = [];
function renderLoads() {
  demandResults = state.loads.map((l) => ({
    ...l,
    ...biaxialDemand(state, l),
    ux: uniaxialDemand(state, l, "x"),
    uy: uniaxialDemand(state, l, "y"),
  }));
  if (!demandResults.length) {
    $("load-results").innerHTML =
      '<div class="card empty"><strong>No hay solicitaciones definidas</strong>Introduce las combinaciones de tu modelo estructural.</div>';
    return;
  }
  const sorted = [...demandResults].sort(
    (a, b) => (b.ratio ?? 0) - (a.ratio ?? 0),
  );
  $("load-results").innerHTML =
    notice(
      "Índice de utilización definido",
      `A Pu constante se intersecta el rayo t·(Mux,Muy) con el polígono resistente. Utilización U=1/t; margen=(t−1)·|M|. Discretización: 120 orientaciones. Crítica: ${esc(sorted[0].name)}. Cumplimiento sólo de resistencia seccional discretizada.`,
    ) +
    card(
      "Resultados por combinación",
      table(
        [
          "Combinación",
          "Pu",
          "Mux / Muy",
          "Cap. radial kN·m",
          "U biaxial",
          "Margen kN·m",
          "Uniaxial X / Y",
          "Estado",
        ],
        demandResults.map((l) => [
          esc(l.name),
          fmt(l.P),
          `${fmt(l.Mx)} / ${fmt(l.My)}`,
          fmt(l.capacity),
          fmt(l.ratio, 3),
          fmt(l.margin),
          `${fmt(l.ux.ratio, 3)} / ${fmt(l.uy.ratio, 3)}`,
          badge(l.status),
        ]),
      ),
    );
}
function jointView() {
  const j = jointAnalysis(state);
  view.innerHTML =
    notice(
      "Resistencias nominales, no momentos solicitantes",
      "Ingresar los cuatro sentidos x+, x−, y+, y−; resistencias de columnas evaluadas en caras del nudo y para los Pu que gobiernan. Incluir aporte de losa a las vigas cuando corresponda.",
    ) +
    card(
      "Columna fuerte–viga débil",
      `<div class="card-body"><div class="formula" data-tex="\\sum M_{nc}\\geq1.2\\sum M_{nb}"></div><svg viewBox="0 0 600 180" width="100%" height="180" role="img" aria-label="Esquema de nudo"><path d="M270 10h60v60h190v40H330v60h-60v-60H80V70h190Z" fill="#edf2f5" stroke="#668493"/><text x="340" y="35" fill="#315b70">Mnc superior</text><text x="340" y="155" fill="#315b70">Mnc inferior</text><text x="65" y="55" fill="#25836d">Mnb izquierda</text><text x="410" y="55" fill="#25836d">Mnb derecha</text></svg><p class="mini-info">CSV: direction,upper,lower,left,right,Pupper,Plower. Momentos en kN·m (magnitudes resistentes opuestas), axiales en kN. Ambos extremos deben corresponder al mismo sentido de acción.</p><textarea id="joint-editor" class="editor" aria-label="Datos de nudo CSV">${esc("direction,upper,lower,left,right,Pupper,Plower\n" + (state.joint || []).map((j) => [j.direction, j.upper, j.lower, j.left, j.right, j.Pupper, j.Plower].join(",")).join("\n"))}</textarea><div class="toolbar"><button id="apply-joint">Evaluar nudo</button></div>${badge(j.status)}<p>${esc(j.reason)}</p></div>` +
        table(
          ["Sentido", "ΣMnc", "ΣMnb", "Relación", "Estado"],
          j.rows.map((r) => [
            esc(r.direction),
            fmt(r.Mc),
            fmt(r.Mb),
            fmt(r.ratio, 3),
            badge(r.status),
          ]),
        ),
    );
}
function shearView() {
  const data = state.shearData || {};
  const values = (axis) =>
    ["top", "bottom", "gravity", "doubleE", "seismicFraction"]
      .map((k) => data[axis]?.[k] ?? "")
      .join(",");
  const results = state.loads.flatMap((l) =>
    ["x", "y"].flatMap((axis) =>
      ["end", "center"].map((region) => ({
        ...shear(state, l, axis, region),
        name: l.name,
      })),
    ),
  );
  view.innerHTML =
    notice(
      "Cortante: evaluación parcial",
      "Se calcula Vc, Vs, límite máximo y separaciones. La verificación integral permanece pendiente de φ sísmico C.9.3.4, hipótesis de capacidad y revisión del sistema. Concreto de peso normal, λ=1.",
    ) +
    card(
      "Datos adicionales de capacidad",
      `<div class="card-body"><p>En DES: top/bottom son Mpr para la envolvente axial. En DMO y DMI corto: son Mn. gravity y doubleE se usan en DMO. seismicFraction es la fracción del cortante asociada al sismo, entre 0 y 1.</p><textarea id="shear-editor" class="editor" aria-label="Datos de capacidad de cortante">${esc("axis,top,bottom,gravity,doubleE,seismicFraction\nx," + values("x") + "\ny," + values("y"))}</textarea><div class="toolbar"><button id="apply-shear">Actualizar cortante</button></div><div class="formula" data-tex="V_c=0.17(1+N_u/(14A_g))\\sqrt{f'_c}b_wd,\\quad V_s=A_vf_{yt}d/s"></div><p>Vc=0 con tracción axial; en extremos DES se evalúan conjuntamente las condiciones de C.21.6.5.2. fyt efectivo limitado a 420 MPa.</p></div>`,
    ) +
    (results.length
      ? card(
          "Resultados por dirección y región",
          table(
            [
              "Carga",
              "Eje / región",
              "Ve kN",
              "Vc kN",
              "Vs kN",
              "0.75Vn kN",
              "s máx. mm",
              "Estado parcial",
            ],
            results.map((r) => [
              esc(r.name),
              `${r.axis} / ${r.region === "end" ? "Extremos" : "Centro"}`,
              fmt(r.Ve / 1000),
              fmt(r.Vc / 1000),
              fmt(r.Vs / 1000),
              fmt(r.capacity / 1000),
              fmt(r.smax),
              badge(r.status) +
                (r.pending.length
                  ? `<p class="mini-info">${esc(r.pending.join("; "))}</p>`
                  : ""),
            ]),
          ),
        )
      : notice(
          "Cargas pendientes",
          "Ingresar combinaciones con Pu, Vux y Vuy.",
        ));
}
function slendernessView() {
  const rows = slenderness(state);
  view.innerHTML =
    card(
      "Condiciones de estabilidad",
      `<div class="card-body"><div class="grid-form">${
        field("braced", "Arriostramiento", "", [
          ["unknown", "Por definir"],
          ["yes", "Arriostrado"],
          ["no", "No arriostrado"],
        ]) +
        field("kx", "Longitud efectiva kx", "", null, true) +
        field("ky", "Longitud efectiva ky", "", null, true) +
        field("ratioX", "M1/M2, eje X", "", null, true) +
        field("ratioY", "M1/M2, eje Y", "", null, true)
      }</div><p class="mini-info">M1/M2 positivo para curvatura simple y negativo para doble curvatura; |M1|≤|M2|. La condición de arriostramiento debe justificarse con el sistema completo.</p><div class="formula" data-tex="\\lambda=kL_u/r,\\quad r=\\sqrt{I_g/A_g}"></div></div>` +
        table(
          ["Eje", "Ig mm⁴", "r mm", "kLu/r", "Límite", "Resultado"],
          rows.map((r) => [
            r.axis,
            fmt(r.I, 0),
            fmt(r.r),
            fmt(r.lambda),
            fmt(r.limit),
            badge(r.status) + `<p class="mini-info">${r.explanation}</p>`,
          ]),
        ),
    ) +
    notice(
      "Efectos de segundo orden",
      "Si no puede ignorarse esbeltez, el análisis global o la amplificación de momentos debe completarse externamente. Este módulo no supone automáticamente una columna corta.",
    );
}
function checksView() {
  const rows = checks(state);
  view.innerHTML = card(
    "Matriz de trazabilidad",
    `<div class="toolbar"><button id="checks-csv">Exportar matriz CSV</button></div>` +
      table(
        [
          "Criterio",
          "Numeral",
          "Ecuación",
          "Exigido",
          "Obtenido",
          "Estado",
          "Alcance",
          "Prueba / cobertura",
        ],
        rows.map((r) => [
          esc(r.name),
          esc(r.ref),
          esc(r.equation),
          esc(typeof r.required === "number" ? fmt(r.required) : r.required),
          esc(typeof r.actual === "number" ? fmt(r.actual) : r.actual),
          badge(r.status),
          esc(r.explanation),
          esc(r.test),
        ]),
      ),
  );
}
function reportView() {
  view.innerHTML =
    '<section class="card">' + report(state, selected) + "</section>";
}
function referencesView() {
  view.innerHTML = card(
    "Norma, apuntes y decisiones",
    `<div class="card-body"><p>Se inspeccionaron once fotografías de clase. Se conservaron sus ecuaciones identificables y se documentaron datos ambiguos, cambios de ejemplo y diferencias entre cálculo nominal y diseño.</p><ul class="reference-list"><li><a href="docs/notes-analysis.md" target="_blank">Análisis de las once fotografías</a></li><li><a href="docs/normative-references.md" target="_blank">Fuentes normativas y modificaciones</a></li><li><a href="docs/methodology.md" target="_blank">Metodología matemática y tolerancias</a></li><li><a href="docs/validation.md" target="_blank">Validación y funcionalidades pendientes</a></li><li><a href="docs/user-guide.md" target="_blank">Guía de uso</a></li><li><a href="https://archivo.minambiente.gov.co/images/normativa/decretos/2010/dec_0926_2010_diario_oficial.pdf" target="_blank" rel="noopener">Publicación oficial del Decreto 926 de 2010</a></li></ul>${notice("Normativa consolidada pendiente de auditoría", "Se identificaron modificaciones hasta los decretos 1401 y 1580 de 2023; su identificación no sustituye una revisión exhaustiva artículo por artículo.")}</div>`,
  );
}
function preliminaryView() {
  const a = axial(state),
    Pu = state.loads.length ? Math.max(...state.loads.map((l) => l.P)) : null,
    rho = a.As / (state.b * state.h),
    area =
      Pu === null ? null : (Pu * 1000) / (0.45 * (state.fc + rho * state.fy));
  view.innerHTML = card(
    "Predimensionamiento académico",
    `<div class="card-body"><p>La fotografía inicial usa Ag ≥ Pu/[0.45(fc + ρfy)]. Es una estimación preliminar de clase, no una verificación obligatoria ni una solución final.</p><div class="formula" data-tex="A_{g,pre}=\\frac{P_u}{0.45(f'_c+\\rho f_y)}"></div><p>ρ actual = ${fmt(rho * 100)} %. Pu máximo: ${fmt(Pu)} kN.</p>${area === null ? notice("Falta carga axial", "Ingresar solicitaciones para obtener una propuesta preliminar.") : area <= 0 ? notice("Sin compresión", "La expresión preliminar sólo se aplica a carga de compresión positiva.") : `<p>Área preliminar ${fmt(area)} mm². Lado cuadrado redondeado hacia arriba a 25 mm: <b>${Math.ceil(Math.sqrt(area) / 25) * 25} mm</b>.</p><p>La propuesta no cambia automáticamente el modelo. Modifica b y h para evaluarla con todos los módulos disponibles.</p>`}<p>Sección actual: Ag=${fmt(state.b * state.h)} mm²; cuantía propuesta ${fmt(rho * 100)} %. Las restricciones geométricas aparecen en el panel.</p></div>`,
  );
}
function selectBar(id) {
  const b = reinforcement(state).find((b) => b.id === id);
  if (!b) return;
  const row = selected.rows.find((r) => r.id === id),
    neighbors = reinforcement(state)
      .filter((r) => r.id !== id)
      .map((r) => ({
        id: r.id,
        gap: Math.hypot(r.x - b.x, r.y - b.y) - (r.d + b.d) / 2,
      }))
      .sort((a, b) => a.gap - b.gap);
  $("selection").innerHTML = card(
    `Barra ${id} · Ø ${fmt(b.d)} mm`,
    `<div class="card-body"><div class="bar-edit"><label>x (mm)<input id="bar-x" type="number" value="${b.x}" step="1"></label><label>y (mm)<input id="bar-y" type="number" value="${b.y}" step="1"></label><div>Área<br><b>${fmt(b.A)} mm²</b></div><div>Vecina ${neighbors[0].id}<br><b>${fmt(neighbors[0].gap)} mm libres</b></div></div><p>Distancia libre al borde: ${fmt(Math.min(state.b / 2 - Math.abs(b.x), state.h / 2 - Math.abs(b.y)) - b.d / 2)} mm. Enlace transversal geométrico: ${tieGeometry(state).supported.includes(id) ? "identificado" : "sin identificar"}; soporte normativo pendiente.</p><p>Estado seleccionado: εs=${fmt(row?.e, 6)}; fs=${fmt(row?.fs)} MPa; F neta=${fmt(row?.F / 1000)} kN.</p><button id="move-bar">Aplicar posición</button></div>`,
  );
  $("move-bar").onclick = () => {
    const x = Number($("bar-x").value),
      y = Number($("bar-y").value);
    if (!Number.isFinite(x) || !Number.isFinite(y))
      return toast("Coordenadas inválidas");
    const bars = reinforcement(state);
    Object.assign(
      bars.find((b) => b.id === id),
      { x, y },
    );
    state.customBars = bars;
    recompute();
    selectBar(id);
  };
}
function selectTie(i) {
  const z = tiePositions(state);
  $("selection").innerHTML = card(
    `Estribo ${i + 1}`,
    `<div class="card-body">z = ${fmt(z[i])} mm · ${esc(state.tieBar)} · ramas X/Y = ${state.legsX}/${state.legsY}<p>Separación anterior: ${i ? fmt(z[i] - z[i - 1]) : "—"} mm · siguiente: ${i < z.length - 1 ? fmt(z[i + 1] - z[i]) : "—"} mm.</p></div>`,
  );
}
function renderMath() {
  if (window.katex)
    document.querySelectorAll("[data-tex]").forEach((el) =>
      katex.render(el.dataset.tex, el, {
        throwOnError: false,
        displayMode: true,
      }),
    );
}
function applyAlternative(i) {
  const candidate = alternatives[i]?.candidate;
  if (!candidate) return;
  state = restore(candidate);
  inputs();
  recompute();
  toast(
    "Alternativa aplicada por tu selección; todos los módulos recalculados.",
  );
}
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.matches("[data-field]")) {
    const k = el.dataset.field;
    state[k] =
      el.tagName === "SELECT"
        ? el.value
        : el.value === "" && el.dataset.nullable
          ? null
          : Number(el.value);
    if (["nx", "ny", "longBar"].includes(k)) state.customBars = null;
    recompute();
  }
  if (el.matches("[data-model]"))
    model?.set(
      el.dataset.model,
      el.type === "checkbox" ? el.checked : el.value,
    );
});
document.addEventListener("click", async (e) => {
  const el = e.target.closest("button,[data-bar],[data-tie]");
  if (!el) return;
  try {
    if (el.dataset.tab) {
      tab = el.dataset.tab;
      render();
      return;
    }
    if (el.dataset.bar) {
      selectBar(Number(el.dataset.bar));
      return;
    }
    if (el.dataset.tie) {
      selectTie(Number(el.dataset.tie));
      return;
    }
    if (el.dataset.camera) {
      model?.view(el.dataset.camera);
      return;
    }
    if (el.dataset.fullscreen) {
      await $(el.dataset.fullscreen).requestFullscreen();
      return;
    }
    if (el.dataset.apply !== undefined) {
      applyAlternative(Number(el.dataset.apply));
      return;
    }
    switch (el.id) {
      case "collapse-input":
        document.querySelector(".workspace").classList.toggle("hide-input");
        break;
      case "collapse-results":
        document.querySelector(".workspace").classList.toggle("hide-results");
        break;
      case "save-json":
        download(
          "columna-nsr10.json",
          JSON.stringify(state, null, 2),
          "application/json",
        );
        break;
      case "print":
        tab = "Memoria de cálculo";
        render();
        window.print();
        break;
      case "section-export":
        download(
          "seccion.svg",
          sectionSVG(state, tab === "Interacción uniaxial" ? selected : null),
          "image/svg+xml",
        );
        break;
      case "elevation-export":
        download("elevacion.svg", elevationSVG(state), "image/svg+xml");
        break;
      case "ties-csv":
        download(
          "estribos.csv",
          csv(tiePositions(state).map((z, i) => ({ id: i + 1, z_mm: z }))),
          "text/csv",
        );
        break;
      case "model-png":
        if (model?.renderer) {
          const a = document.createElement("a");
          a.href = model.renderer.domElement.toDataURL("image/png");
          a.download = "columna-3d.png";
          a.click();
        }
        break;
      case "chart-svg":
      case "chart-png":
        await Plotly.downloadImage($("interaction-plot"), {
          format: el.id === "chart-svg" ? "svg" : "png",
          filename: "interaccion-nsr10",
          width: 1400,
          height: 900,
        });
        break;
      case "points-csv":
        download(
          "puntos.csv",
          csv(
            characteristics(state, state.axis === "x" ? 0 : Math.PI / 2).map(
              (p) => ({
                estado: p.name,
                c_mm: p.c,
                a_mm: p.a,
                epsilon_t: p.et,
                Pn_kN: p.P / 1000,
                Mnx_kNm: p.Mx / 1e6,
                Mny_kNm: p.My / 1e6,
                phi: p.phi,
                phiPn_kN: p.designP / 1000,
                phiMnx_kNm: p.designMx / 1e6,
                phiMny_kNm: p.designMy / 1e6,
                condicion: p.condition,
              }),
            ),
          ),
          "text/csv",
        );
        break;
      case "checks-csv":
        download("trazabilidad.csv", csv(checks(state)), "text/csv");
        break;
      case "apply-loads":
        state.loads = parseLoads($("loads-editor").value);
        recompute();
        break;
      case "loads-csv":
        download(
          "combinaciones.csv",
          csv(
            demandResults.map((r) => ({
              nombre: r.name,
              P_kN: r.P,
              Mx_kNm: r.Mx,
              My_kNm: r.My,
              utilizacion: r.ratio,
              capacidad_kNm: r.capacity,
              estado: r.status,
            })),
          ),
          "text/csv",
        );
        break;
      case "apply-bars": {
        const rows = parseCSV($("bars-editor").value).map((r, i) => ({
          id: i + 1,
          ...Object.fromEntries(
            ["x", "y", "d", "A"].map((k) => {
              if (
                r[k] === undefined ||
                r[k].trim() === "" ||
                !Number.isFinite(Number(r[k]))
              )
                throw Error(`Barra ${i + 1}: ${k} inválido`);
              return [k, Number(r[k])];
            }),
          ),
        }));
        state = restore({ ...state, customBars: rows });
        recompute();
        break;
      }
      case "auto-bars":
        state.customBars = null;
        recompute();
        break;
      case "apply-joint": {
        const rows = parseCSV($("joint-editor").value).map((r) => {
          if (!["x+", "x-", "y+", "y-"].includes(r.direction))
            throw Error("Sentido debe ser x+, x-, y+ o y-");
          return {
            direction: r.direction,
            ...Object.fromEntries(
              ["upper", "lower", "left", "right", "Pupper", "Plower"].map(
                (k) => {
                  if (
                    r[k] === undefined ||
                    r[k].trim() === "" ||
                    !Number.isFinite(Number(r[k]))
                  )
                    throw Error(`Dato ${k} inválido`);
                  return [k, Number(r[k])];
                },
              ),
            ),
          };
        });
        state.joint = rows;
        recompute();
        break;
      }
      case "apply-shear": {
        const rows = parseCSV($("shear-editor").value),
          out = {};
        for (const r of rows) {
          if (!["x", "y"].includes(r.axis)) throw Error("Eje debe ser x o y");
          out[r.axis] = {};
          for (const k of [
            "top",
            "bottom",
            "gravity",
            "doubleE",
            "seismicFraction",
          ]) {
            if (r[k] === undefined || r[k].trim() === "") {
              out[r.axis][k] = null;
              continue;
            }
            const v = Number(r[k]);
            if (
              !Number.isFinite(v) ||
              (k === "seismicFraction" && (v < 0 || v > 1))
            )
              throw Error(`${k} inválido`);
            out[r.axis][k] = v;
          }
        }
        state.shearData = out;
        recompute();
        break;
      }
      case "slice-update": {
        const P = Number($("slice-p").value),
          a = axial(state);
        if (!Number.isFinite(P) || P * 1000 > a.Pmax || P * 1000 <= 0.9 * a.Pt)
          throw Error("Carga fuera del rango resistente del corte.");
        sliceChart($("slice-plot"), state, P);
        break;
      }
      case "tie-search":
        alternatives = tieAlternatives(state);
        $("alternatives").innerHTML =
          card(
            "Alternativas por área y separación",
            table(
              [
                "Estribo",
                "Ramas X/Y",
                "Área mm²",
                "s adm.",
                "s propuesta",
                "Uso área",
                "Incumplimientos",
                "Aplicar",
              ],
              alternatives.map((r, i) => [
                r.tie,
                r.n,
                fmt(r.area),
                fmt(r.limit),
                r.selected,
                fmt(100 * r.use) + "%",
                r.failures,
                `<button data-apply="${i}">Aplicar</button>`,
              ]),
            ),
          ) +
          notice(
            "Alcance de la búsqueda",
            "No declara óptimo global ni cumplimiento integral. Al aplicar se recalculan todos los criterios disponibles. Ganchos y efectos globales siguen pendientes.",
          );
        break;
      case "long-search":
        alternatives = longAlternatives(state);
        $("alternatives").innerHTML =
          card(
            "Alternativas ordenadas por área",
            table(
              [
                "Barra",
                "Cantidad",
                "Por cara",
                "Ast mm²",
                "ρ %",
                "Incumplimientos",
                "Aplicar",
              ],
              alternatives.map((r, i) => [
                r.bar,
                r.count,
                r.n,
                fmt(r.As),
                fmt(r.rho * 100),
                r.failures,
                `<button data-apply="${i}">Aplicar</button>`,
              ]),
            ),
          ) +
          notice(
            "Búsqueda acotada",
            "3–8 barras por cara y diámetros #5–#10. Filtro por cuantía y separación. La demanda y el detallado completo deben revisarse al aplicar; no se presenta como optimización global.",
          );
        break;
    }
  } catch (error) {
    toast(error.message);
  }
});
$("import-json").onchange = async (e) => {
  try {
    const f = e.target.files[0];
    if (!f) return;
    state = restore(JSON.parse(await f.text()));
    inputs();
    recompute();
    toast("Configuración importada y recalculada.");
  } catch (error) {
    toast(error.message);
  } finally {
    e.target.value = "";
  }
};
document.addEventListener("change", async (e) => {
  if (e.target.id === "load-csv") {
    try {
      const f = e.target.files[0];
      if (!f) return;
      state.loads = parseLoads(await f.text());
      recompute();
    } catch (error) {
      toast(error.message);
    }
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.section) {
    sectionOptions[e.target.dataset.section] = e.target.checked;
    if ($("section-svg"))
      $("section-svg").innerHTML = sectionSVG(state, null, sectionOptions);
  }
});
document.addEventListener("click", (e) => {
  if (e.target.id === "section-png")
    svgPNG(sectionSVG(state, null, sectionOptions), "seccion.png");
});
document.addEventListener("keydown", (e) => {
  const bar = e.target.closest?.("[data-bar]"),
    tie = e.target.closest?.("[data-tie]");
  if (e.key === "Enter" || e.key === " ") {
    if (bar) {
      e.preventDefault();
      selectBar(Number(bar.dataset.bar));
    }
    if (tie) {
      e.preventDefault();
      selectTie(Number(tie.dataset.tie));
    }
  }
});
let dragBar = null;
document.addEventListener("pointerdown", (e) => {
  const target = e.target.closest?.("#section-svg [data-bar]");
  if (!target) return;
  const svg = target.closest("svg");
  dragBar = { id: Number(target.dataset.bar), svg, x: e.clientX, y: e.clientY };
});
document.addEventListener("pointerup", (e) => {
  if (!dragBar) return;
  const drag = dragBar;
  dragBar = null;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  const point = drag.svg.createSVGPoint();
  point.x = e.clientX;
  point.y = e.clientY;
  const p = point.matrixTransform(drag.svg.getScreenCTM().inverse()),
    bars = reinforcement(state),
    b = bars.find((b) => b.id === drag.id);
  b.x = Math.round(p.x - 90 - state.b / 2);
  b.y = Math.round(90 + state.h / 2 - p.y);
  state.customBars = bars;
  recompute();
  selectBar(b.id);
  toast("Posición manual aplicada; revisar soporte transversal.");
});
inputs();
recompute();

