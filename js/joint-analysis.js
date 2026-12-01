export function jointAnalysis(s) {
  if (s.seismic === "DMI")
    return {
      status: "No aplicable",
      rows: [],
      reason:
        "C.21.3.6 y C.21.6.2 corresponden a DMO/DES; no exime las demás verificaciones de nudo.",
    };
  const rows = (s.joint || []).map((j) => {
    if (
      !["upper", "lower", "left", "right", "Pupper", "Plower"].every((k) =>
        Number.isFinite(j[k]),
      ) ||
      ["upper", "lower", "left", "right"].some((k) => j[k] < 0)
    )
      return { ...j, status: "Pendiente" };
    const Mc = j.upper + j.lower,
      Mb = j.left + j.right;
    return {
      ...j,
      Mc,
      Mb,
      ratio: Mb ? Mc / Mb : null,
      status: Mc >= 1.2 * Mb ? "Cumple" : "No cumple",
    };
  });
  const complete = ["x+", "x-", "y+", "y-"].every((dir) =>
    rows.some((j) => j.direction === dir && j.status !== "Pendiente"),
  );
  return {
    rows,
    status: rows.some((j) => j.status === "No cumple")
      ? "No cumple"
      : complete
        ? "Cumple"
        : "Pendiente",
    reason:
      s.seismic === "DMO"
        ? "C.21.3.6.3: incumplimiento exige retirar rigidez/resistencia lateral de esas columnas y confinar hasta cimentación; sólo permitido hasta 10% de columnas del piso. Requiere revisión global."
        : "C.21.6.2.3: retirar contribución lateral de columnas afectadas y satisfacer C.21.13. Requiere análisis global.",
  };
}
