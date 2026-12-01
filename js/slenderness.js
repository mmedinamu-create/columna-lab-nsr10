export function slenderness(s) {
  return ["x", "y"].map((axis) => {
    const d = axis === "x" ? s.h : s.b,
      A = s.b * s.h,
      I = (A * d * d) / 12,
      r = Math.sqrt(I / A),
      k = s[axis === "x" ? "kx" : "ky"],
      ratio = s[axis === "x" ? "ratioX" : "ratioY"],
      known =
        k !== null &&
        s.braced !== "unknown" &&
        (s.braced === "no" || ratio !== null),
      limit =
        s.braced === "no"
          ? 22
          : ratio === null
            ? null
            : Math.min(40, 34 - 12 * ratio),
      lambda = k === null ? null : (k * s.Lu) / r;
    return {
      axis,
      A,
      I,
      r,
      k,
      lambda,
      limit,
      status: !known ? "Pendiente" : lambda <= limit ? "Cumple" : "No cumple",
      explanation: !known
        ? "Definir k, arriostramiento y M1/M2 por dirección."
        : lambda <= limit
          ? "Se permite despreciar esbeltez bajo las hipótesis ingresadas."
          : "Debe realizarse análisis de segundo orden; no se amplifican momentos automáticamente.",
    };
  });
}
