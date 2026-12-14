// Géométrie de la porte de la marque (viewBox 0 0 130 140).
// Le battant pivote sur ses gentilles (côté gauche) : t = 0 porte fermée, t = 1 porte entrouverte (perspective).
export const OUVERTURE = { x0: 26, y0: 16, x1: 86, y1: 130 };
export const CADRE = "M18 134V14a8 8 0 0 1 8-8H86a8 8 0 0 1 8 8V134ZM26 134V16H86V134Z";
export const SEUIL = { x: 8, y: 134, l: 104, h: 6, r: 3 };

export function battant(t: number) {
  const xf = 86 - 22 * t;
  const yt = 16 + 10 * t;
  const yb = 130 - 8 * t;
  const P = (u: number, v: number): [number, number] => {
    const x = 26 + u * (xf - 26);
    const haut = 16 + u * (yt - 16);
    const bas = 130 + u * (yb - 130);
    return [x, haut + v * (bas - haut)];
  };
  const poly = (pts: [number, number][]) => pts.map((p) => p.map((n) => +n.toFixed(2)).join(",")).join(" ");
  return {
    cuir: poly([P(0, 0), P(1, 0), P(1, 1), P(0, 1)]),
    haut: poly([P(0.16, 0.09), P(0.84, 0.09), P(0.84, 0.45), P(0.16, 0.45)]),
    bas: poly([P(0.16, 0.55), P(0.84, 0.55), P(0.84, 0.91), P(0.16, 0.91)]),
    poignee: P(0.86, 0.5),
  };
}

/** Rayons de lumière qui s'échappent de la porte ouverte. */
export const RAYONS = [-38, -13, 13, 38].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return { x1: 100 + 8 * Math.cos(a), y1: 73 + 8 * Math.sin(a), x2: 100 + 24 * Math.cos(a), y2: 73 + 24 * Math.sin(a) };
});
