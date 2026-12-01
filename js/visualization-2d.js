import {
  reinforcement,
  tieGeometry,
  geometryIssues,
  clip,
  polygon,
} from "./geometry.js";
import { bar } from "./materials.js";
import { tiePositions } from "./detailing.js";
const f = (x) => Number(x).toFixed(1);
const line = (x1, y1, x2, y2, attrs = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`;
export function sectionSVG(s, p = null, opts = {}) {
  const b = reinforcement(s),
    g = tieGeometry(s, b),
    bad = new Set(geometryIssues(s, b).flatMap((i) => i.ids)),
    pad = 90,
    w = s.b + 2 * pad,
    h = s.h + 2 * pad,
    ox = s.b / 2 + pad,
    oy = s.h / 2 + pad;
  const point = ([x, y]) => `${ox + x},${oy - y}`;
  const poly = (pts) => pts.map(point).join(" ");
  let out = `<svg xmlns="http://www.w3.org/2000/svg" class="drawing" viewBox="0 0 ${w} ${h}" role="img" aria-label="Sección transversal acotada"><rect width="100%" height="100%" fill="#fff" fill-opacity=".6"/>`;
  if (opts.concrete !== false)
    out += `<rect x="${pad}" y="${pad}" width="${s.b}" height="${s.h}" fill="#dce4e9" fill-opacity=".45" stroke="#788e9a" stroke-width="2"/><rect x="${pad + s.cover}" y="${pad + s.cover}" width="${s.b - 2 * s.cover}" height="${s.h - 2 * s.cover}" fill="#d9eee5" fill-opacity=".35" stroke="#8ebdae" stroke-dasharray="6 5"/>`;
  if (p?.poly)
    out += `<polygon points="${poly(p.poly)}" fill="#ecc889" fill-opacity=".45"/>`;
  if (opts.axes !== false)
    out +=
      line(
        ox,
        pad - 20,
        ox,
        h - pad + 20,
        'stroke="#a7b7c2" stroke-dasharray="8 6"',
      ) +
      line(
        pad - 20,
        oy,
        w - pad + 20,
        oy,
        'stroke="#a7b7c2" stroke-dasharray="8 6"',
      );
  if (opts.ties !== false)
    g.paths.forEach((path) => {
      out += `<polyline points="${poly(path)}" fill="none" stroke="#278773" stroke-width="${bar(s.tieBar).d}" stroke-linejoin="round" stroke-linecap="round"/>`;
    });
  if (opts.bars !== false)
    b.forEach((r) => {
      const stress = p?.rows?.find((z) => z.id === r.id);
      out += `<g data-bar="${r.id}" tabindex="0" role="button" aria-label="Barra ${r.id}"><circle cx="${ox + r.x}" cy="${oy - r.y}" r="${r.d / 2}" fill="${bad.has(r.id) ? "#c84943" : stress ? (stress.fs >= 0 ? "#345b72" : "#737e99") : "#5d7281"}" stroke="#fff" stroke-width="1.8"/>${opts.labels === false ? "" : `<text x="${ox + r.x + 15}" y="${oy - r.y - 14}" font-size="14">${r.id}</text>`}<title>Barra ${r.id}: (${f(r.x)}, ${f(r.y)}) mm; Ø ${r.d} mm</title></g>`;
    });
  if (p?.c) {
    const a = clip(polygon(s), p.n, p.qmax - p.c),
      cross = [];
    for (const v of a)
      if (Math.abs(v[0] * p.n[0] + v[1] * p.n[1] - (p.qmax - p.c)) < 0.01)
        cross.push(v);
    if (cross.length === 2)
      out += `<polyline points="${poly(cross)}" stroke="#b98936" stroke-width="3" stroke-dasharray="10 6" fill="none"/>`;
  }
  if (opts.dims !== false) {
    out +=
      line(pad, 40, pad + s.b, 40, 'stroke="#536e7f"') +
      line(pad, 30, pad, 60, 'stroke="#536e7f"') +
      line(pad + s.b, 30, pad + s.b, 60, 'stroke="#536e7f"') +
      `<text x="${ox}" y="30" text-anchor="middle">b = ${s.b} mm</text>` +
      line(40, pad, 40, pad + s.h, 'stroke="#536e7f"') +
      `<text transform="translate(26 ${oy}) rotate(-90)" text-anchor="middle">h = ${s.h} mm</text><text x="${ox}" y="${h - 35}" text-anchor="middle">Núcleo ${s.b - 2 * s.cover} × ${s.h - 2 * s.cover} · r libre ${s.cover} mm</text>`;
  }
  if (opts.dims !== false)
    for (const issue of geometryIssues(s, b)) {
      if (issue.ids.length === 2) {
        const a = b.find((r) => r.id === issue.ids[0]),
          z = b.find((r) => r.id === issue.ids[1]);
        out +=
          line(
            ox + a.x,
            oy - a.y,
            ox + z.x,
            oy - z.y,
            'stroke="#c84943" stroke-width="2" stroke-dasharray="4 4"',
          ) +
          `<text x="${ox + (a.x + z.x) / 2 + 8}" y="${oy - (a.y + z.y) / 2 - 12}" style="fill:#b02d2d" font-size="16">${f(issue.actual)} &lt; ${f(issue.required)} mm</text>`;
      }
    }
  return out + "</svg>";
}
export function elevationSVG(s) {
  const z = tiePositions(s),
    scale = Math.min(1, 720 / s.Lu),
    W = 540,
    H = s.Lu * scale + 90,
    x = 130,
    w = Math.min(180, s.b * scale),
    top = 35;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" class="drawing" viewBox="0 0 ${W} ${H}" role="img" aria-label="Elevación con posiciones reales de estribos"><rect x="${x}" y="${top}" width="${w}" height="${s.Lu * scale}" fill="#f1f5f6" stroke="#a8b7c0"/><rect x="${x}" y="${top}" width="${w}" height="${Math.min(s.lo, s.Lu / 2) * scale}" fill="#dfefe8"/><rect x="${x}" y="${top + (s.Lu - Math.min(s.lo, s.Lu / 2)) * scale}" width="${w}" height="${Math.min(s.lo, s.Lu / 2) * scale}" fill="#dfefe8"/>`;
  for (const q of [...new Set(reinforcement(s).map((b) => b.x))])
    out += line(
      x + ((q + s.b / 2) / s.b) * w,
      top,
      x + ((q + s.b / 2) / s.b) * w,
      top + s.Lu * scale,
      'stroke="#7a8992" stroke-width="3"',
    );
  z.forEach(
    (q, i) =>
      (out += `<g data-tie="${i}" role="button" tabindex="0"><title>Estribo ${i + 1} · z=${f(q)} mm</title>${line(x + 8, top + (s.Lu - q) * scale, x + w - 8, top + (s.Lu - q) * scale, `stroke="${q <= s.lo || q >= s.Lu - s.lo ? "#25836d" : "#3b83b8"}" stroke-width="3"`)}</g>`),
  );
  out += `<text x="30" y="${H / 2}" transform="rotate(-90 30 ${H / 2})">Lu = ${s.Lu} mm</text><text x="${x + w + 20}" y="${top + (Math.min(s.lo, s.Lu / 2) * scale) / 2}">lo ${s.lo} mm</text><text x="${x + w + 20}" y="${top + (Math.min(s.lo, s.Lu / 2) * scale) / 2 + 24}">so ${s.so} mm</text><text x="${x + w + 20}" y="${H / 2}">sc ${s.sc} mm</text><text x="${x}" y="${H - 15}">${z.length} estribos · primero a ${s.first} mm</text></svg>`;
  return out;
}
export function strainSVG(s, p) {
  const depth = p.qmax * 2 || s.h,
    rows = p.rows || [],
    min = Math.min(-0.005, ...rows.map((r) => r.e)),
    max = 0.003,
    xx = (e) => 80 + (220 * (e - min)) / (max - min),
    yy = (d) => 40 + (220 * d) / depth;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="strain-svg" viewBox="0 0 640 300" role="img" aria-label="Deformaciones y esfuerzos"><text x="40" y="22">Deformaciones ε</text><text x="355" y="22">Esfuerzos acero · MPa</text>${line(xx(0), 35, xx(0), 270, 'stroke="#b8c6ce"')}${p.c ? line(xx(0.003), 40, xx(0.003 * (1 - depth / p.c)), 260, 'stroke="#b8862c" stroke-width="2"') : ""}${line(480, 35, 480, 270, 'stroke="#bdcbd3"')}${rows.map((r) => `${line(xx(0), yy(r.di ?? 0), xx(r.e), yy(r.di ?? 0), `stroke="${r.fs >= 0 ? "#25836d" : "#5484b8"}"`)}<circle cx="${xx(r.e)}" cy="${yy(r.di ?? 0)}" r="3" fill="#355b70"/>${line(480, yy(r.di ?? 0), 480 + (r.fs / s.fy) * 115, yy(r.di ?? 0), `stroke="${r.fs >= 0 ? "#25836d" : "#5484b8"}" stroke-width="2"`)}`).join("")}<text x="40" y="291">εt = ${p.et.toFixed(6)} · εcu = 0.003</text><text x="355" y="291">−fy ${-s.fy} · 0 · +fy ${s.fy}</text></svg>`;
}
