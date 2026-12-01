export const defaults = {
  version: 1,
  b: 600,
  h: 600,
  Lu: 3000,
  cover: 50,
  fc: 28,
  fy: 420,
  fyt: 420,
  Es: 200000,
  seismic: "DMO",
  longBar: "#8",
  nx: 6,
  ny: 6,
  tieBar: "#3",
  legsX: 6,
  legsY: 6,
  so: 140,
  sc: 250,
  lo: 600,
  first: 70,
  aggregate: 20,
  exposure: "interior",
  kx: null,
  ky: null,
  braced: "unknown",
  ratioX: null,
  ratioY: null,
  customBars: null,
  loads: [],
  joint: [],
  shearData: null,
  axis: "x",
  c: 300,
};
export function validate(s) {
  const errors = [];
  for (const k of [
    "b",
    "h",
    "Lu",
    "cover",
    "fc",
    "fy",
    "fyt",
    "Es",
    "so",
    "sc",
    "lo",
    "first",
    "aggregate",
    "c",
  ])
    if (!Number.isFinite(s[k]) || s[k] <= 0)
      errors.push(`${k}: se requiere un número positivo.`);
  for (const k of ["nx", "ny", "legsX", "legsY"])
    if (!Number.isInteger(s[k]) || s[k] < 2 || s[k] > 20)
      errors.push(`${k}: entero entre 2 y 20.`);
  if (s.b > 3000 || s.h > 3000 || s.Lu > 30000 || s.so < 10 || s.sc < 10)
    errors.push("Rango: b,h ≤ 3000; Lu ≤ 30000; s ≥ 10 mm.");
  if (s.cover * 2 + 100 >= Math.min(s.b, s.h))
    errors.push("No hay espacio dentro del recubrimiento.");
  if (s.fc < 17 || s.fc > 100 || s.fy > 600 || s.fy / s.Es > 0.003)
    errors.push(
      "Materiales fuera del dominio: fc 17–100; fy ≤ 600; fy/Es ≤ 0.003.",
    );
  if (!["DMI", "DMO", "DES"].includes(s.seismic))
    errors.push("Clasificación inválida.");
  if (
    !["#3", "#4", "#5", "#6", "#7", "#8", "#9", "#10", "#11"].includes(
      s.longBar,
    ) ||
    !["#3", "#4", "#5"].includes(s.tieBar)
  )
    errors.push("Barra inválida.");
  if (s.lo > s.Lu || s.first >= s.Lu / 2)
    errors.push("Confinamiento o primer estribo fuera de columna.");
  for (const k of ["kx", "ky"])
    if (s[k] !== null && (!Number.isFinite(s[k]) || s[k] <= 0))
      errors.push(`${k} inválido.`);
  for (const k of ["ratioX", "ratioY"])
    if (s[k] !== null && (!Number.isFinite(s[k]) || Math.abs(s[k]) > 1))
      errors.push(`${k} debe estar entre −1 y 1.`);
  if (
    s.customBars !== null &&
    (!Array.isArray(s.customBars) ||
      s.customBars.length < 4 ||
      s.customBars.length > 100 ||
      s.customBars.some(
        (b) =>
          !b ||
          !["x", "y", "d", "A"].every((k) => Number.isFinite(b[k])) ||
          b.d <= 0 ||
          b.A <= 0,
      ))
  )
    errors.push("Barras inválidas.");
  if (
    !Array.isArray(s.loads) ||
    s.loads.some(
      (l) =>
        !l ||
        !["P", "Mx", "My", "Vx", "Vy"].every((k) => Number.isFinite(l[k])),
    )
  )
    errors.push("Combinaciones inválidas.");
  return errors;
}
export function restore(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw Error("La configuración debe ser un objeto JSON.");
  const s = { ...structuredClone(defaults), ...raw };
  if (
    !Array.isArray(s.joint) ||
    s.joint.some((j) => !j || typeof j !== "object")
  )
    throw Error("Lista de nudos inválida.");
  if (
    s.shearData !== null &&
    (typeof s.shearData !== "object" || Array.isArray(s.shearData))
  )
    throw Error("Datos de cortante inválidos.");
  if (
    !["x", "y"].includes(s.axis) ||
    !["yes", "no", "unknown"].includes(s.braced) ||
    !["interior", "other"].includes(s.exposure)
  )
    throw Error("Opciones del modelo inválidas.");
  const e = validate(s);
  if (e.length) throw Error(e.join("\n"));
  return s;
}
export function load() {
  try {
    return restore(JSON.parse(localStorage.getItem("columna-lab") || "{}"));
  } catch {
    return structuredClone(defaults);
  }
}
export function save(s) {
  try {
    localStorage.setItem("columna-lab", JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
