export function download(name, text, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function csv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]),
    quote = (v) => {
      let x = String(v ?? "");
      if (/^[=+@]/.test(x)) x = "'" + x;
      return '"' + x.replaceAll('"', '""') + '"';
    };
  return (
    "\uFEFF" +
    [keys, ...rows.map((r) => keys.map((k) => r[k]))]
      .map((r) => r.map(quote).join(","))
      .join("\r\n")
  );
}
export function parseCSV(text) {
  const rows = [];
  let row = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw Error("Comillas CSV sin cerrar.");
  row.push(cell);
  if (row.some((v) => v.trim())) rows.push(row);
  if (!rows.length) return [];
  const keys = rows.shift().map((x) => x.trim().replace(/^\uFEFF/, ""));
  return rows.map((r) =>
    Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])),
  );
}
export function parseLoads(text) {
  const rows = parseCSV(text),
    needed = ["name", "P", "Mx", "My", "Vx", "Vy"];
  return rows.map((r, i) => {
    if (needed.some((k) => !(k in r)))
      throw Error("Cabecera requerida: name,P,Mx,My,Vx,Vy");
    const o = { name: r.name || `C${i + 1}` };
    for (const k of needed.slice(1)) {
      if (r[k].trim() === "" || !Number.isFinite(Number(r[k])))
        throw Error(`Fila ${i + 2}: ${k} inválido`);
      o[k] = Number(r[k]);
    }
    return o;
  });
}
export function svgPNG(svg, name) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })),
    img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = (1600 * img.height) / img.width;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
