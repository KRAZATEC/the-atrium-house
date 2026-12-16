import { Vector3 as V } from "three";
import { s, type Rect } from "../world/plan";
import { height, floors } from "../world/structure";
export const level = (y: number) =>
  Math.max(0, Math.min(3, Math.round(y / height) + 1));
export const datum = (i: number) => floors[i].l.elevationM;
export function link(id: "library" | "roof", rect: Rect, base: number) {
  const [x, z, w, d] = rect,
    mid = x + w / 2,
    turn = z + d - 1.1,
    run = turn - z;
  const low = datum(base),
    high = datum(base + 1),
    a = mid - w / 4,
    b = mid + w / 4;
  const points = [
    new V(a, low, z - 0.72),
    new V(a, low, z),
    new V(a, low + height / 2, turn),
    new V(a, low + height / 2, turn + 0.54),
    new V(b, low + height / 2, turn + 0.54),
    new V(b, low + height / 2, turn),
    new V(b, high, z),
    new V(b, high, z - 0.72),
  ];
  return { id, rect, x, z, w, d, mid, turn, run, low, high, a, b, points };
}
export const links = [
  link("library", s.hiddenStairReserveM, 0),
  link("roof", s.roofStairReserveM, 2),
];
export type Link = (typeof links)[number];
export const lift = s.passengerLiftRectM,
  lx = lift[0] + lift[2] / 2,
  lz = lift[1];
export const hub = new V(
  s.atriumCenterM[0] + s.atriumVoidRadiusM + 0.75,
  0,
  s.helicalStair.centerM[1],
);
export function cutouts(i: number) {
  const holes: Rect[] = links
    .filter((l) => l.high === datum(i))
    .map((l) => l.rect);
  if (i === 1 || i === 2)
    holes.push([lift[0] + 0.08, lz + 0.08, lift[2] - 0.16, lift[3] - 0.16]);
  if (i === 1) {
    const [x, z, w, d] = s.vehicleShaftRectM;
    holes.push([x + 0.08, z + 0.08, w - 0.16, d - 0.16]);
  }
  return holes;
}
export function split(r: Rect, holes: Rect[]): Rect[] {
  if (!holes.length) return [r];
  const [x, z, w, d] = r,
    [u, v, a, b] = holes[0];
  const lo = Math.max(x, u),
    hi = Math.min(x + w, u + a),
    start = Math.max(z, v),
    end = Math.min(z + d, v + b);
  if (hi <= lo || end <= start) return split(r, holes.slice(1));
  const parts: Rect[] = [
    [x, z, w, start - z],
    [x, end, w, z + d - end],
    [x, start, lo - x, end - start],
    [hi, start, x + w - hi, end - start],
  ];
  return parts
    .filter((p) => p[2] > 0.0001 && p[3] > 0.0001)
    .flatMap((p) => split(p, holes.slice(1)));
}
