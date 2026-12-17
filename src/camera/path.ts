import { Vector3 } from "three";
import { datum, level } from "../navigation/links";
import type { Walker } from "../navigation/capsule";
import type { Pose } from "../environment/state";
export const locations: Pose[] = [
  {
    name: "South approach",
    feet: [17, 0, 27.4],
    yaw: 0,
    pitch: 0.24,
    lens: 80,
  },
  { name: "Grand foyer", feet: [17, 0, 20], yaw: -0.21, pitch: 0, lens: 76 },
  {
    name: "Atrium gallery",
    feet: [17.2, 0, 17.4],
    yaw: -0.32,
    pitch: 0.13,
    lens: 78,
  },
  { name: "Cinema aisle", feet: [6, -3.3, 9.96], yaw: 0, pitch: 0, lens: 64 },
  {
    name: "Glass bridge",
    feet: [17.1, 3.3, 11.5],
    yaw: -1.57,
    pitch: -0.3,
    lens: 82,
  },
  { name: "Roof deck", feet: [21, 6.6, 20], yaw: 0.3, pitch: 0.2, lens: 70 },
];
export function safe(p: Pose, w: Pick<Walker, "valid">) {
  const v = new Vector3(...p.feet);
  return v.y === datum(level(v.y)) && w.valid(v);
}
export function clear(a: Pose, b: Pose, w: Pick<Walker, "valid">) {
  const x = new Vector3(...a.feet),
    y = new Vector3(...b.feet);
  if (x.y !== y.y) return false;
  const count = Math.max(1, Math.ceil(x.distanceTo(y) / 0.025));
  for (let i = 0; i <= count; i++)
    if (!w.valid(x.clone().lerp(y, i / count))) return false;
  return true;
}
export function between(a: Pose, b: Pose, t: number): Pose {
  const u = t * t * (3 - 2 * t),
    angle = b.yaw - a.yaw;
  return {
    ...a,
    feet: new Vector3(...a.feet).lerp(new Vector3(...b.feet), u).toArray(),
    yaw: a.yaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * u,
    pitch: a.pitch + (b.pitch - a.pitch) * u,
    lens: a.lens + (b.lens - a.lens) * u,
  };
}
