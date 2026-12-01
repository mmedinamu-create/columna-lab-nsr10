import { mkdir, cp, copyFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
for (const path of ["index.html", "interaccion.html", "diseno-columna.html", "css", "js", "docs", "assets"])
  await cp(path, "dist/" + path, { recursive: true });
for (const name of ["three", "plotly.js-dist-min", "katex"]) {
  await mkdir("dist/node_modules/" + name, { recursive: true });
  await cp("node_modules/" + name, "dist/node_modules/" + name, {
    recursive: true,
  });
}
await copyFile("README.md", "dist/README.md");
console.log(
  "Build estático listo: dist/ · dependencias locales · sin servicios externos",
);
