import { Vector3 as V, Box3 } from "three";
import { hits, stairs, surface, Walker } from "./capsule";
import { level, datum, links, hub } from "./links";
import { W, plan } from "../world/plan";
import type { Transit } from "./transit";
const scale = 5,
  cols = W * scale + 1,
  count = cols * (1 + scale * (plan.site.boundsM[1] + plan.site.boundsM[3]));
// Build one horizontal navigation grid per datum from the current blockers.
// Edges are cardinal, so path smoothing cannot cut a diagonal through a corner.
class Grid {
  private free = new Int8Array(count);
  private blocks: Box3[];
  constructor(
    private y: number,
    solids: Box3[],
  ) {
    this.blocks = solids.filter(
      (b) => !b.isEmpty() && b.min.y < y + 1.78 && b.max.y > y,
    );
  }
  private valid(p: V) {
    return (
      Math.abs((surface(p.x, p.z, p.y) ?? Infinity) - p.y) < 0.00001 &&
      !this.blocks.some((b) => hits(p, b))
    );
  }
  private line(a: V, b: V) {
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.032)),
      p = new V();
    for (let k = 1; k <= n; k++)
      if (!this.valid(p.lerpVectors(a, b, k / n))) return false;
    return true;
  }
  private point(i: number) {
    return new V((i % cols) / scale, this.y, Math.floor(i / cols) / scale);
  }
  private index(p: V) {
    const i = Math.round(p.x * scale) + Math.round(p.z * scale) * cols;
    for (const off of [
      0,
      1,
      -1,
      cols,
      -cols,
      cols + 1,
      cols - 1,
      1 - cols,
      -cols - 1,
    ])
      if (this.line(p, this.point(i + off))) return i + off;
    return -1;
  }
  path(a: V, b: V): V[] | null {
    if (!this.valid(a) || !this.valid(b)) return null;
    if (this.line(a, b)) return [b.clone()];
    const start = this.index(a),
      end = this.index(b);
    if (start < 0 || end < 0) return null;
    const queue = new Int32Array(count),
      parent = new Int32Array(count).fill(-1);
    let head = 0,
      tail = 1;
    queue[0] = start;
    parent[start] = start;
    while (head < tail && parent[end] === -1) {
      const i = queue[head++];
      for (const n of [i + 1, i - 1, i + cols, i - cols]) {
        if (n < 0 || n >= count || parent[n] !== -1 || this.free[n] < 0)
          continue;
        if (!this.free[n]) this.free[n] = this.valid(this.point(n)) ? 1 : -1;
        if (this.free[n] < 0) continue;
        parent[n] = i;
        queue[tail++] = n;
      }
    }
    if (parent[end] === -1) return null;
    const reversed = [b.clone()];
    for (let i = end; i !== start; i = parent[i]) reversed.push(this.point(i));
    reversed.push(this.point(start));
    let prev = a;
    const result: V[] = [];
    for (let i = reversed.length - 1; i >= 0; ) {
      let j = i;
      while (j > 0 && this.line(prev, reversed[j - 1])) j--;
      if (!this.line(prev, reversed[j])) return null;
      prev = reversed[j];
      result.push(prev);
      i = j - 1;
    }
    return result;
  }
}
export class Router {
  grids = new Map<number, Grid>();
  constructor(
    private walker: Walker,
    private state: Transit,
  ) {}
  invalidate() {
    this.grids.clear();
  }
  flat(a: V, b: V) {
    if (a.y !== b.y) return null;
    if (!this.grids.has(a.y))
      this.grids.set(a.y, new Grid(a.y, this.walker.solids));
    return this.grids.get(a.y)!.path(a, b);
  }
  route(goal: V) {
    let start = this.walker.feet.clone(),
      i = level(start.y);
    const j = level(goal.y),
      out: V[] = [];
    if (start.y !== datum(i) || goal.y !== datum(j)) return null;
    while (i !== j) {
      const up = i < j,
        link = Math.min(i, i + (up ? 1 : -1));
      const viaSecret =
        link === 0 && this.state.gates[0] && Math.min(start.x, goal.x) < 7;
      const auxiliary = link === 2 ? 1 : viaSecret ? 0 : -1;
      if (auxiliary !== -1) {
        if (!this.state.gates[auxiliary]) return null;
        const flight = [...links[auxiliary].points];
        if (!up) flight.reverse();
        const approach = this.flat(start, flight[0]);
        if (!approach) return null;
        out.push(...approach, ...flight.slice(1));
        start = flight.at(-1)!.clone();
      } else {
        const approach = this.flat(start, hub.clone().setY(start.y));
        if (!approach) return null;
        const arc = stairs(up);
        for (const [k, v] of arc.entries())
          v.y =
            start.y +
            ((datum(i + (up ? 1 : -1)) - start.y) * k) / (arc.length - 1);
        out.push(...approach, ...arc);
        start = arc.at(-1)!.clone();
      }
      i += up ? 1 : -1;
    }
    const last = this.flat(start, goal);
    if (!last) return null;
    return out.concat(last);
  }
}
