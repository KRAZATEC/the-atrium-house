import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { datum, level, links, lift } from "../navigation/links";
import { h, R, cx, cz } from "../world/plan";
const V = T.Vector3;
// Retract the camera arm before a wall, a landing slab or a cabin ceiling.
export function boom(
  origin: T.Vector3,
  back: T.Vector3,
  solids: T.Box3[],
  feet: T.Vector3,
) {
  const ray = new T.Ray(origin, back),
    expanded = new T.Box3(),
    hit = new V();
  let len = 3.15;
  for (const b of solids) {
    if (b.isEmpty()) continue;
    expanded.copy(b).expandByScalar(0.14);
    if (expanded.containsPoint(origin)) return 0;
    if (ray.intersectBox(expanded, hit))
      len = Math.min(len, origin.distanceTo(hit));
  }
  const floor = datum(level(feet.y)),
    onStair = Math.abs(floor - feet.y) > 0.005;
  const cabin =
    feet.x > lift[0] &&
    feet.x < lift[0] + lift[2] &&
    feet.z > lift[1] &&
    feet.z < lift[1] + lift[3];
  for (let t = 0.08; t < len; t += 0.08) {
    ray.at(t, hit);
    if (hit.y < feet.y + 0.22 || hit.y > feet.y + (cabin ? 2.65 : 2.89))
      return t - 0.08;
    if (
      Math.hypot(hit.x - h.centerM[0], hit.z - h.centerM[1]) <
      h.innerRadiusM + 0.14
    )
      return t - 0.08;
    if (
      onStair &&
      (Math.hypot(hit.x - cx, hit.z - cz) > R - 0.2 ||
        links.some(
          (l) =>
            Math.abs(feet.x - l.mid) < l.w / 2 &&
            feet.z >= l.z &&
            feet.z <= l.z + l.d,
        ))
    )
      return t - 0.08;
  }
  return len;
}
export function follow(parent: T.Group) {
  const body = new T.Group();
  parent.add(body);
  body.visible = false;
  body.name = "Visitor";
  const material = (color: number) =>
    new T.MeshStandardMaterial({ color, roughness: 0.84 });
  const skin = material(0xad6846),
    hair = material(0x271c18),
    shirt = material(0x2e675e),
    pants = material(0xd4bc98),
    sole = material(0xf1e9d8),
    trim = material(0x153631);
  function part(
    group: T.Group,
    m: T.Material,
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
  ) {
    const obj = new T.Mesh(geo, m);
    obj.position.set(x, y, z);
    obj.receiveShadow = true;
    group.add(obj);
    return obj;
  }
  const oval = (x: number, y: number, z: number) =>
    new T.SphereGeometry(1, 20, 14).scale(x, y, z);
  const tube = (u: number, l: number, h: number) =>
    new T.CylinderGeometry(u, l, h, 16);
  const torso = new T.LatheGeometry(
    [
      [0.177, 0.84],
      [0.19, 0.89],
      [0.165, 1.02],
      [0.199, 1.27],
      [0.195, 1.35],
      [0.15, 1.405],
      [0.085, 1.44],
    ].map(([x, y]) => new T.Vector2(x, y)),
    24,
  ).scale(1.12, 1, 0.7);
  part(body, shirt, torso, 0, 0, 0);
  part(body, skin, tube(0.067, 0.08, 0.17), 0, 1.46, 0);
  part(body, trim, tube(0.09, 0.115, 0.045), 0, 1.43, 0);
  part(body, skin, oval(0.108, 0.145, 0.121), 0, 1.605, 0);
  part(body, hair, oval(0.119, 0.124, 0.128), 0, 1.66, 0.015);
  part(body, hair, oval(0.108, 0.108, 0.085), 0, 1.597, 0.067);
  part(body, hair, oval(0.075, 0.076, 0.067), 0, 1.66, 0.147);
  part(body, pants, oval(0.19, 0.135, 0.122), 0, 0.88, 0);
  const limbs = [-1, 1].map((sign) => {
    const leg = new T.Group(),
      shin = new T.Group(),
      arm = new T.Group();
    body.add(leg, arm);
    leg.add(shin);
    leg.position.set(sign * 0.1, 0.89, 0);
    shin.position.y = -0.404;
    arm.position.set(sign * 0.213, 1.33, 0);
    part(leg, pants, tube(0.099, 0.078, 0.425), 0, -0.199, 0);
    part(shin, pants, tube(0.079, 0.058, 0.39), 0, -0.185, 0);
    part(shin, pants, oval(0.077, 0.08, 0.077), 0, 0, 0);
    part(
      shin,
      sole,
      new RoundedBoxGeometry(0.14, 0.115, 0.247, 3, 0.04),
      0,
      -0.422,
      -0.041,
    );
    part(
      shin,
      trim,
      new RoundedBoxGeometry(0.145, 0.031, 0.251, 2, 0.012),
      0,
      -0.464,
      -0.041,
    );
    part(arm, shirt, oval(0.091, 0.085, 0.094), 0, 0, 0);
    part(arm, shirt, tube(0.09, 0.078, 0.22), 0, -0.103, 0);
    part(arm, skin, tube(0.061, 0.039, 0.351), 0, -0.385, 0);
    part(arm, skin, oval(0.045, 0.083, 0.051), 0, -0.6, -0.007);
    arm.rotation.z = sign * 0.09;
    part(body, skin, oval(0.023, 0.038, 0.022), sign * 0.108, 1.59, -0.005);
    return { leg, shin, arm, sign };
  });
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 64;
  const ctx = shadowCanvas.getContext("2d")!,
    fade = ctx.createRadialGradient(32, 32, 3, 32, 32, 32);
  fade.addColorStop(0, "rgba(23,17,11,.54)");
  fade.addColorStop(1, "rgba(23,17,11,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = part(
    body,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: new T.CanvasTexture(shadowCanvas),
    }),
    new T.PlaneGeometry(1, 0.78),
    0,
    0.024,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  let phase = 0,
    weight = 0;
  const old = new V();
  return (
    camera: T.PerspectiveCamera,
    feet: T.Vector3,
    yaw: number,
    pitch: number,
    solids: T.Box3[],
    enabled: boolean,
    clay = false,
  ) => {
    const distance = Math.min(0.35, Math.hypot(feet.x - old.x, feet.z - old.z));
    old.copy(feet);
    body.visible = false;
    if (!enabled) return;
    const pivot = feet.clone().add(new V(0, 1.32, 0)),
      back = new V(0, 0, 1).applyEuler(
        new T.Euler(Math.min(0.17, pitch) - 0.21, yaw, 0, "YXZ"),
      );
    const length = boom(pivot, back, solids, feet);
    if (length < 0.76) return;
    camera.position.copy(pivot).addScaledVector(back, length);
    camera.lookAt(pivot);
    shirt.color.set(clay ? 0xab5239 : 0x2e675e);
    body.visible = true;
    body.rotation.y = yaw;
    body.position.copy(feet);
    phase += distance * 4.65;
    weight += (+(distance > 0.0001) - weight) * 0.34;
    const rise = Math.abs(Math.sin(phase)) * 0.031 * weight;
    shadow.position.y = 0.024 - rise;
    body.position.y += rise;
    for (const { leg, shin, arm, sign } of limbs) {
      const swing = Math.sin(phase) * sign * weight;
      leg.rotation.x = swing * 0.44;
      shin.rotation.x = -Math.max(0, Math.cos(phase) * sign) * 0.62 * weight;
      arm.rotation.x = -swing * 0.36 + 0.1;
    }
  };
}
