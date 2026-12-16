import { Box3, Vector3 as V } from "three";
import { box, hits, stairs } from "./capsule";
import { links, lift, lx, lz, datum, level, hub } from "./links";
import { height, floors } from "../world/structure";
import { type Store } from "../state/project";
export const safe = floors[0].rooms
  .flatMap((r) => r.portals)
  .find((p) => p.access)!;
export const names = ["Lower", "Ground", "Upper", "Roof"];
export const liftStop = (i: number) => new V(lx, datum(i), lz + 1.45);
export const liftCall = (i: number) => new V(lx, datum(i), lz - 0.9);
export class Transit {
  car = 1;
  y = 0;
  doors = [0, 1, 0];
  ride?: { from: number; to: number; time: number; rider: boolean };
  gate?: { index: number; from: number; time: number };
  gates = [0, 0];
  access = 0;
  revision = 0;
  private doorsAt = Array.from({ length: 3 }, () => new Box3());
  private barriers = links.map(() => new Box3());
  private vault = new Box3();
  constructor(
    solids: Box3[],
    private store: Store,
    private commit: () => void,
  ) {
    this.gates = links.map((l) => +!!store.state.flags[l.id + ".open"]);
    this.access = +(
      !!store.state.flags["safeRoom.unlock"] &&
      !store.state.flags["vault.locked"]
    );
    solids.push(...this.doorsAt, ...this.barriers, this.vault);
    this.sync();
  }
  get busy() {
    return !!(this.ride || this.gate);
  }
  private sync() {
    this.doorsAt.forEach((v, i) => {
      if (this.doors[i] === 1) v.makeEmpty();
      else
        v.copy(
          box(
            lx,
            lz + lift[3] / 2 - 0.1,
            lift[2],
            lift[3] + 0.2,
            2.9,
            datum(i),
          ),
        );
    });
    links.forEach((l, i) => {
      if (this.gates[i] === 1) this.barriers[i].makeEmpty();
      else
        this.barriers[i].copy(
          box(l.mid, l.z + l.d / 2, l.w, l.d + 0.08, 2.95 + height, l.low),
        );
    });
    if (this.access) this.vault.makeEmpty();
    else
      this.vault.copy(
        box(safe.centerM[0], safe.centerM[1], safe.widthM, 0.16, 2.6, -height),
      );
    this.revision++;
  }
  vaultRange(p: V) {
    const d = Math.hypot(p.x - safe.centerM[0], p.z - safe.centerM[1]);
    return (
      !this.busy &&
      p.y === -height &&
      d < 1.8 &&
      !!this.store.state.flags["safeRoom.unlock"]
    );
  }
  latch(p: V) {
    if (
      !this.vaultRange(p) ||
      hits(
        p,
        box(safe.centerM[0], safe.centerM[1], safe.widthM, 0.16, 2.6, -height),
      )
    )
      return false;
    this.access = 1 - this.access;
    this.store.state.flags["vault.locked"] = !this.access;
    this.sync();
    this.commit();
    return true;
  }
  inside(p: V) {
    return (
      Math.abs(p.x - lx) < lift[2] / 2 &&
      p.z > lz + 0.41 &&
      p.z < lz + lift[3] &&
      p.y <= height
    );
  }
  call(p: V) {
    return (
      p.y <= height &&
      Math.abs(p.x - lx) < 1.04 &&
      p.z >= lz - 1.7 &&
      p.z <= lz - 0.35
    );
  }
  request(p: V, to: number) {
    const rider = this.inside(p);
    if (
      this.busy ||
      to === this.car ||
      ![0, 1, 2].includes(to) ||
      (!rider && (!this.call(p) || level(p.y) !== to)) ||
      (rider && level(p.y) !== this.car)
    )
      return false;
    this.ride = { from: this.car, to, time: 0, rider };
    this.doors.fill(0);
    this.sync();
    return true;
  }
  near(p: V) {
    return links.findIndex(
      (l) =>
        [l.low, l.high].some((y) => Math.abs(p.y - y) < 0.001) &&
        p.z <= l.z - 0.3 &&
        p.z > l.z - 2 &&
        Math.abs(p.x - (p.y === l.high ? l.b : l.a)) < 1.15,
    );
  }
  toggle(p: V) {
    const i = this.near(p),
      l = links[i];
    if (
      this.busy ||
      !l ||
      (i === 0 && p.y === l.low) ||
      hits(p, box(l.mid, l.z - 0.08, l.w, 0.36, 6, l.low))
    )
      return false;
    this.gate = { index: i, from: this.gates[i], time: 0 };
    return true;
  }
  cancel() {
    if (this.gate) {
      this.gates[this.gate.index] = this.gate.from;
      this.gate = undefined;
      this.sync();
      return true;
    }
    if (this.ride && this.ride.time < 0.52) {
      this.doors[this.car] = 1;
      this.ride = undefined;
      this.sync();
      return true;
    }
    return false;
  }
  tick(p: V, dt: number) {
    const g = this.gate,
      r = this.ride;
    const smooth = (t: number) => t * t * (3 - 2 * t);
    if (g) {
      g.time = Math.min(1, g.time + dt / 0.85);
      this.gates[g.index] = g.from + (1 - 2 * g.from) * smooth(g.time);
      if (g.time === 1) {
        const flags = this.store.state.flags;
        flags[links[g.index].id + ".open"] = !!this.gates[g.index];
        if (g.index === 0) {
          this.access = 1;
          flags["vault.locked"] = false;
          flags["safeRoom.unlock"] = true;
        }
        this.gate = undefined;
        this.sync();
        this.commit();
      }
    } else if (r) {
      r.time += dt;
      const duration = Math.abs(r.to - r.from) * 2.25;
      const t = Math.max(0, Math.min(1, (r.time - 0.55) / duration));
      this.y = datum(r.from) + (datum(r.to) - datum(r.from)) * smooth(t);
      this.doors[r.from] = Math.max(0, 1 - r.time / 0.55);
      this.doors[r.to] = Math.max(
        0,
        Math.min(1, (r.time - 0.55 - duration) / 0.55),
      );
      if (r.rider) p.y = this.y;
      if (r.time >= duration + 1.1) {
        this.car = r.to;
        this.y = datum(this.car);
        if (r.rider) p.y = this.y;
        this.ride = undefined;
        this.doors.fill(0);
        this.doors[this.car] = 1;
        this.sync();
      }
    }
  }
  prompt(p: V) {
    if (this.ride)
      return (
        "Lift · " +
        names[this.ride.to] +
        (this.ride.time < 0.52 ? "   Q  Cancel" : "")
      );
    if (this.gate) return "Q  ·  Cancel";
    if (this.inside(p)) return "Lift    1  Lower    2  Ground    3  Upper";
    if (this.call(p))
      return this.car === level(p.y)
        ? "Passenger lift  ·  Step inside"
        : "E  ·  Call lift";
    const i = this.near(p);
    if (i >= 0) {
      const up = p.y === links[i].low;
      if (!i && up && !this.gates[0])
        return "Locked  ·  Find the library bookshelf";
      const label = i ? "roof hatch" : "bookshelf";
      return (
        (this.gates[i] ? "C  ·  " + (up ? "Climb" : "Descend") + "    " : "") +
        (!i && up
          ? ""
          : "E  ·  " + (this.gates[i] ? "Close " : "Open ") + label)
      );
    }
    if (
      p.y === -height &&
      Math.hypot(p.x - safe.centerM[0], p.z - safe.centerM[1]) < 1.8 &&
      !this.access &&
      !this.vaultRange(p)
    )
      return "Safe room locked  ·  Search the library";
    if (this.vaultRange(p))
      return this.access ? "E  ·  Lock vault" : "E  ·  Unlock vault";
    if (this.atHub(p))
      return p.y === 0
        ? "C  ·  Upper       B  ·  Lower"
        : "C  ·  " + (p.y > 0 ? "Descend" : "Climb") + " to ground";
    return "";
  }
  atHub(p: V) {
    return (
      Math.abs(p.x - hub.x) < 1.18 &&
      Math.abs(p.z - hub.z) < 0.88 &&
      [-height, 0, height].includes(p.y)
    );
  }
  route(p: V, down = false) {
    const i = this.near(p);
    if (i >= 0 && this.gates[i]) {
      const l = links[i],
        up = p.y === l.low,
        points = up ? [...l.points] : [...l.points].reverse();
      return [new V(p.x, p.y, points[0].z), ...points];
    }
    if (this.atHub(p)) return stairs(p.y < 0 || (p.y === 0 && !down));
    return [];
  }
}
