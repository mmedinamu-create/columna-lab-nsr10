export const BARS = [
  { name: "#3", d: 9.525, A: 71 },
  { name: "#4", d: 12.7, A: 129 },
  { name: "#5", d: 15.875, A: 199 },
  { name: "#6", d: 19.05, A: 284 },
  { name: "#7", d: 22.225, A: 387 },
  { name: "#8", d: 25.4, A: 510 },
  { name: "#9", d: 28.65, A: 645 },
  { name: "#10", d: 32.26, A: 819 },
  { name: "#11", d: 35.81, A: 1006 },
];
export const bar = (name) => BARS.find((b) => b.name === name) ?? BARS[5];
export const beta1 = (fc) =>
  Math.max(0.65, 0.85 - (0.05 * Math.max(0, fc - 28)) / 7);
export const phi = (et, fy, Es) =>
  0.65 + 0.25 * Math.max(0, Math.min(1, (et - fy / Es) / (0.005 - fy / Es)));
export const stress = (e, fy, Es) => Math.max(-fy, Math.min(fy, Es * e));
