import { Box3, Vector3 as V } from "three";
import { hits } from "../navigation/capsule";
import type { Store } from "../state/project";
export interface Action {
  designVerb?:'sit'|'sleep';
  id: string;
  kind: "openClose" | "seat" | "light" | "media" | "appliance";
  labels: [string, string];
  anchor: V;
  duration?: number;
  range?: number;
  seat?: V;
  face?: number;
  swept?: Box3;
  blockers: Box3[];
  render: (amount: number) => void;
}
export class Sessions {
  active?: { a: Action; from: number; t: number };
  seated?: Action;
  constructor(
    public actions: Action[],
    public store: Store,
    public changed: (a: Action) => void,
  ) {
    for (const a of actions) a.render(+this.on(a));
  }
  on(a: Action) {
    return a.kind === "seat"
      ? this.seated === a
      : !!this.store.state.flags[a.id];
  }
  nearest(pos: V, dir: V, solids: Box3[]) {
    if (this.seated) return this.seated;
    let best: Action | undefined,
      score = Infinity;
    for (const a of this.actions) {
      const v = a.anchor.clone().sub(pos),
        dist = v.length(),
        dot = v.clone().normalize().dot(dir);
      if (dist > (a.range ?? 2.6) || dot < 0.48) continue;
      // Reject anchors obscured by a different solid.
      let visible = true;
      for (let i = 0.1; i < dist - 0.18; i += 0.06) {
        const p = pos.clone().addScaledVector(v, i / dist);
        if (solids.some((b) => !a.blockers.includes(b) && b.containsPoint(p))) {
          visible = false;
          break;
        }
      }
      const rank = dist * 0.15 + 1 - dot;
      if (visible && rank < score) {
        score = rank;
        best = a;
      }
    }
    return best;
  }
  start(a: Action, feet: V) {
    if (
      this.active ||
      (this.seated && a !== this.seated) ||
      (a.swept && hits(feet, a.swept))
    )
      return false;
    this.active = { a, from: +this.on(a), t: 0 };
    return true;
  }
  tick(dt: number) {
    if (!this.active) return;
    const job = this.active,
      { a, from } = job;
    job.t = Math.min(
      1,
      job.t + dt / (a.duration ?? (a.kind === "seat" ? 0.52 : 0.38)),
    );
    const blend = job.t ** 2 * (3 - 2 * job.t);
    a.render(from + (1 - 2 * from) * blend);
    if (job.t === 1) {
      this.active = undefined;
      if (a.kind === "seat") this.seated = from ? undefined : a;
      else {
        this.store.state.flags[a.id] = !from;
        this.changed(a);
      }
    }
  }
  cancel() {
    const job = this.active;
    if (job) job.a.render(job.from);
    this.active = undefined;
  }
}
