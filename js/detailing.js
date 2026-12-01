export function tiePositions(s) {
  const end = s.Lu - s.first,
    z = [s.first];
  let p = s.first;
  for (let i = 0; i < 10000 && p < end - 1e-7; i++) {
    const confined = p < s.lo - 1e-7 || p >= s.Lu - s.lo - 1e-7;
    let next = Math.min(end, p + (confined ? s.so : s.sc));
    if (p < s.lo && next > s.lo) next = s.lo;
    if (p < s.Lu - s.lo && next > s.Lu - s.lo) next = s.Lu - s.lo;
    if (next <= p + 1e-7) throw Error("Distribución de estribos inválida");
    z.push(next);
    p = next;
  }
  return z;
}
