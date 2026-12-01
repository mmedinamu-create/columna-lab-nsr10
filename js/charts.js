import { branch, characteristics } from "./interaction.js";
import { axial } from "./section-analysis.js";
import { surface, axialSlice } from "./biaxial.js";
const layout = {
  paper_bgcolor: "transparent",
  plot_bgcolor: "#fff",
  font: { family: "Segoe UI, Arial", size: 12, color: "#526d7d" },
  margin: { l: 65, r: 22, t: 30, b: 60 },
  legend: { orientation: "h", y: -0.2 },
  hovermode: "closest",
  xaxis: {
    title: { text: "Momento M (kN·m)" },
    gridcolor: "#e8eef2",
    zerolinecolor: "#c2d1da",
  },
  yaxis: {
    title: { text: "Carga axial P (kN)" },
    gridcolor: "#e8eef2",
    zerolinecolor: "#c2d1da",
  },
};
export function interactionChart(el, s, selected, onSelect) {
  const angle = s.axis === "x" ? 0 : Math.PI / 2,
    key = s.axis === "x" ? "Mx" : "My",
    a = branch(s, angle),
    b = branch(s, angle + Math.PI),
    all = [...a, ...b.reverse()],
    chars = characteristics(s, angle),
    traces = [
      {
        x: all.map((p) => p[key] / 1e6),
        y: all.map((p) => p.P / 1000),
        name: "Nominal",
        mode: "lines",
        line: { color: "#8297a7", width: 2, dash: "dot" },
        customdata: all,
      },
      {
        x: all.map((p) => p["design" + key] / 1e6),
        y: all.map((p) => p.designP / 1000),
        name: "Diseño φ",
        mode: "lines",
        fill: "toself",
        fillcolor: "rgba(36,139,115,.09)",
        line: { color: "#238b75", width: 3 },
        customdata: all,
      },
      {
        x: chars.map((p) => p["design" + key] / 1e6),
        y: chars.map((p) => p.designP / 1000),
        name: "Característicos",
        mode: "markers",
        marker: {
          color: "#238b75",
          size: 7,
          line: { color: "white", width: 1 },
        },
        text: chars.map((p) => p.name),
        customdata: chars,
        hovertemplate:
          "%{text}<br>M=%{x:.2f} kN·m<br>P=%{y:.2f} kN<extra></extra>",
      },
      {
        x: a.map((p) => p["design" + key] / 1e6),
        y: a.map((p) => p.designP / 1000),
        name: "Discretización",
        visible: "legendonly",
        mode: "markers",
        marker: { size: 3, color: "#6696af" },
        customdata: a,
      },
      {
        x: s.loads.map((l) => l[key]),
        y: s.loads.map((l) => l.P),
        text: s.loads.map((l) => l.name),
        name: "Demandas",
        mode: "markers",
        marker: { symbol: "x", size: 10, color: "#bd5349" },
      },
    ];
  if (selected)
    traces.push({
      x: [selected["design" + key] / 1e6],
      y: [selected.designP / 1000],
      name: "Estado seleccionado",
      mode: "markers",
      marker: {
        size: 11,
        color: "#c58f35",
        line: { color: "white", width: 2 },
      },
      customdata: [selected],
    });
  Plotly.react(
    el,
    traces,
    {
      ...layout,
      shapes: [
        {
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: axial(s).Pmax / 1000,
          y1: axial(s).Pmax / 1000,
          line: { color: "#b98d4b", width: 1, dash: "dash" },
        },
      ],
    },
    {
      responsive: true,
      displaylogo: false,
      toImageButtonOptions: { format: "svg", filename: "interaccion-nsr10" },
    },
  );
  el.removeAllListeners?.("plotly_click");
  el.on("plotly_click", (e) => {
    const p = e.points[0]?.customdata;
    if (p) onSelect(p);
  });
}
export function biaxialChart(el, s, onSelect) {
  const grid = surface(s),
    make = (design) => ({
      type: "surface",
      x: grid.map((row) => row.map((p) => p[design ? "designMx" : "Mx"] / 1e6)),
      y: grid.map((row) => row.map((p) => p[design ? "designMy" : "My"] / 1e6)),
      z: grid.map((row) => row.map((p) => p[design ? "designP" : "P"] / 1000)),
      colorscale: design
        ? [
            [0, "#337ba0"],
            [0.5, "#298c76"],
            [1, "#afcfb4"],
          ]
        : [
            [0, "#ced7dd"],
            [1, "#7f929f"],
          ],
      opacity: design ? 0.88 : 0.25,
      showscale: false,
      name: design ? "Diseño" : "Nominal",
      visible: design ? true : "legendonly",
      showlegend: true,
      customdata: grid,
    });
  Plotly.react(
    el,
    [
      make(true),
      make(false),
      {
        type: "scatter3d",
        x: s.loads.map((l) => l.Mx),
        y: s.loads.map((l) => l.My),
        z: s.loads.map((l) => l.P),
        text: s.loads.map((l) => l.name),
        mode: "markers",
        marker: { color: "#bc4f44", size: 5 },
        name: "Demanda",
      },
    ],
    {
      ...layout,
      margin: { l: 0, r: 0, t: 0, b: 20 },
      scene: {
        xaxis: { title: { text: "Mx (kN·m)" } },
        yaxis: { title: { text: "My (kN·m)" } },
        zaxis: { title: { text: "P (kN)" } },
        aspectratio: { x: 1, y: 1, z: 1.3 },
      },
      legend: { orientation: "h" },
    },
    { responsive: true, displaylogo: false },
  );
  el.on("plotly_click", (e) => {
    const p = e.points[0]?.customdata;
    if (p?.rows) onSelect(p);
  });
}
export function sliceChart(el, s, P) {
  const points = axialSlice(s, P * 1000);
  const poly = [...points, points[0]].filter(Boolean);
  Plotly.react(
    el,
    [
      {
        x: poly.map((p) => p.designMx / 1e6),
        y: poly.map((p) => p.designMy / 1e6),
        name: "Corte resistente",
        mode: "lines",
        fill: "toself",
        fillcolor: "rgba(36,139,115,.10)",
        line: { color: "#278a75" },
      },
    ],
    {
      ...layout,
      xaxis: { ...layout.xaxis, title: { text: "Mx (kN·m)" } },
      yaxis: {
        ...layout.yaxis,
        title: { text: "My (kN·m)" },
        scaleanchor: "x",
      },
    },
    { responsive: true, displaylogo: false },
  );
}
