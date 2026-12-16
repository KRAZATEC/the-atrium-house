import { links, datum, level } from "./links";
import { Box3, Vector3 as V } from "three";
import { cx, cz, s, h, R, plan, W, D, type Rect } from "../world/plan";
import { floors, height, galleryPlanters } from "../world/structure";
export const radius = 0.29,
  bodyHeight = 1.78,
  eye = 1.62;
const [sx, sz] = h.centerM,
  first = floors[1].stairs[0].start,
  end = 2 * Math.PI - first;
const step = 0.035;
export const spawn = () => new V(plan.site.frontDoorM[0], 0, D + 2.1);
export function box(x: number, z: number, w: number, d: number, H = 2, y = 0) {
  return new Box3(
    new V(x - w / 2, y, z - d / 2),
    new V(x + w / 2, y + H, z + d / 2),
  );
}
export function hits(p: V, b: Box3) {
  // Closest distance from the capsule's vertical centre segment to the box.
  const dx = Math.max(0, b.min.x - p.x, p.x - b.max.x),
    dz = Math.max(0, b.min.z - p.z, p.z - b.max.z);
  const dy = Math.max(
    0,
    b.min.y - (p.y + bodyHeight - radius),
    p.y + radius - b.max.y,
  );
  return dx * dx + dy * dy + dz * dz < radius * radius;
}
function inside([a, b, w, d]: Rect, x: number, z: number, inset: number) {
  return (
    x >= a + inset && z >= b + inset && x <= a + w - inset && z <= b + d - inset
  );
}
export function surface(x: number, z: number, prev: number) {
  const index = level(prev),
    upper = index === 2,
    flat = datum(index);
  if (x < 0 || x > W || z < 0) return null;
  for (const l of links) {
    if (
      prev < l.low - 0.01 ||
      prev > l.high + 0.01 ||
      x < l.x ||
      x > l.x + l.w ||
      z < l.z ||
      z > l.z + l.d
    )
      continue;
    if (x < l.x + 0.34 || x > l.x + l.w - 0.34 || z > l.z + l.d - 0.34)
      return null;
    if (z >= l.turn + 0.34) return l.low + height / 2;
    if (Math.abs(x - l.mid) < 0.34) return null;
    const offset = (Math.min(1, (z - l.z) / l.run) * height) / 2;
    return x < l.mid ? l.low + offset : l.high - offset;
  }
  if (index === 3) {
    if (
      x < 0.51 ||
      x > W - 0.51 ||
      z < 0.51 ||
      z > D - 0.51 ||
      Math.hypot(x - cx, z - cz) < R + 0.34
    )
      return null;
    return flat;
  }
  if (
    z > D - 0.03 &&
    index === 1 &&
    inside(plan.site.zonesM.pedestrianPath, x, Math.max(z, D + radius), radius)
  )
    return 0;
  if (z > D) return null;
  const r = Math.hypot(x - sx, z - sz),
    a = Math.atan2(z - sz, x - sx);
  const rim = Math.hypot(x - cx, z - cz);
  const [bx, bz, bw, bd] = s.upperBridgeRectM;
  if (upper && z >= bz - radius && z <= bz + bd + radius) {
    if (
      Math.abs(x - bx) < radius + 0.04 ||
      Math.abs(x - bx - bw) < radius + 0.04
    )
      return null;
    if (x > bx && x < bx + bw) return height;
  }
  if (
    index === 0 &&
    r >= h.outerRadiusM + 0.35 &&
    !(x > sx && Math.abs(z - sz) < 1.18 && x < cx + R + 0.25)
  )
    return flat;
  if (rim >= R + radius + 0.04) return flat;
  // East landing overlaps both the gallery slab and annular stair sector.
  if (
    x >= sx + 1.18 &&
    Math.abs(z - sz) <= h.landingsRectM[3] / 2 - radius - 0.04
  )
    return flat;
  if (r < h.innerRadiusM + radius + 0.04 || r > h.outerRadiusM - radius - 0.05)
    return null;
  if (Math.abs(a) <= first) return flat;
  const y = (height * ((a < 0 ? a + 2 * Math.PI : a) - first)) / (end - first);
  if (Math.abs(y - prev) < 0.09) return y;
  return Math.abs(y - height - prev) < 0.09 ? y - height : null;
}
export class Walker {
  feet = spawn();
  constructor(public solids: Box3[]) {}
  valid(p: V) {
    return (
      Math.abs((surface(p.x, p.z, p.y) ?? Infinity) - p.y) < 0.0001 &&
      !this.solids.some((b) => hits(p, b))
    );
  }
  private attempt(dx: number, dz: number) {
    const p = this.feet.clone();
    p.x += dx;
    p.z += dz;
    const y = surface(p.x, p.z, p.y);
    if (y === null || Math.abs(y - p.y) > 0.09) return false;
    p.y = y;
    if (this.solids.some((b) => hits(p, b))) return false;
    this.feet.copy(p);
    return true;
  }
  move(dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / step);
    for (let i = 0; i < n; i++)
      if (!this.attempt(dx / n, dz / n)) {
        if (dx) this.attempt(dx / n, 0);
        if (dz) this.attempt(0, dz / n);
      }
  }
}
export function stairs(up: boolean) {
  const path = [new V(cx + R + 0.75, 0, sz)];
  for (let i = 0; i <= 96; i++) {
    const a = (i * Math.PI) / 48;
    path.push(new V(sx + 1.13 * Math.cos(a), 0, sz + 1.13 * Math.sin(a)));
  }
  path.push(path[0].clone());
  return up ? path : path.reverse();
}
export function walls(
  models: { blocks: Box3[]; f: (typeof floors)[number] }[],
) {
  const solids: Box3[] = [];
  for (const { blocks, f } of models) {
    const y = f.l.elevationM;
    solids.push(...blocks.map((b) => b.clone().translate(new V(0, y, 0))));
    for (const l of links)
      if (y === l.low || y === l.high) {
        for (const X of [l.x, l.x + l.w])
          solids.push(box(X, l.z + l.d / 2, 0.09, l.d, 2.8, y));
        solids.push(
          box(l.mid, l.z + l.d, l.w, 0.09, 2.8, y),
          box(y === l.low ? l.b : l.a, l.z, l.w / 2, 0.09, 2.8, y),
        );
      }
    if (y <= 0)
      for (const [x, z, w, d] of [
        s.vehicleShaftRectM,
        ...(y < 0 ? [s.lowerPoolRectM] : []),
      ])
        solids.push(box(x + w / 2, z + d / 2, w, d, 2.8, y));
    if (f.l.id === "roof") {
      for (const [x, z, w, d] of [
        [1, 1, 1.5, 20],
        [3, 1, 7, 1.5],
        [34.3, 1, 1.6, 12],
        [26, 1, 8, 1.5],
        [4, 20, 6, 1.5],
      ])
        solids.push(box(x + w / 2, z + d / 2, w, d, 1, y));
      for (const x of [cx - 5, cx + 5])
        for (const z of [1, 4.2]) solids.push(box(x, z, 0.16, 0.16, 2.6, y));
    }
  }
  for (const [x, z] of galleryPlanters) solids.push(box(x, z, 0.8, 0.8));
  return solids;
}
