export function cargoFits(cargo, container) {
  const { containerLength: cl, containerWidth: cw, containerHeight: ch } = container;
  if (cl == null || cw == null || ch == null) return true;
  const a = [cargo.length, cargo.width, cargo.height].sort((x, y) => x - y);
  const b = [cl, cw, ch].sort((x, y) => x - y);
  return a.every((side, i) => side <= b[i]);
}
