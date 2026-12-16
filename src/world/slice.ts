import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Batch } from "./mesh";
import { mat } from "../assets/materials";
import { screen } from "../assets/screen";
import { box } from "../navigation/capsule";
import { doors } from "../interactions/doors";
import type { Project } from "../state/project";
import { planting } from "./site";
const V = T.Vector3;
export function furnish(root: T.Group, solids: T.Box3[]) {
  const b = new Batch(),
    actions = doors(root, solids),
    tv = screen();
  const block = (x: number, z: number, w: number, d: number, y = 1) => {
    const v = box(x, z, w, d, y);
    solids.push(v);
    return v;
  };
  const cloth = new T.MeshStandardMaterial({ roughness: 1 });
  function soft(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m = cloth,
    tilt = 0,
  ) {
    const a = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.085), m);
    a.position.set(x, y, z);
    a.rotation.x = tilt;
    a.castShadow = a.receiveShadow = true;
    root.add(a);
  }
  function light(x: number, z: number, power: number) {
    const a = new T.PointLight(0xffbf80, power, 8);
    a.position.set(x, 2.44, z);
    root.add(a);
    return a;
  }
  function slats(x: number, z: number, n: number, along = true) {
    for (let i = 0; i < n; i++)
      b.box(
        "teak",
        x + (along ? i * 0.104 : 0),
        1.52,
        z + (along ? 0 : i * 0.104),
        along ? 0.06 : 0.11,
        3.03,
        along ? 0.11 : 0.06,
      );
  }
  function hanging(x: number, z: number, y: number, r: number) {
    b.pole("bronze", x, z, y, 0.012, 3.05 - y);
    b.pole("gold", x, z, y - 0.05, r, 0.105);
    b.pole("glow", x, z, y - 0.064, r * 0.91, 0.015);
  }
  // Foyer and gallery
  for (const x of [12.05, 22.21]) {
    slats(x, 18.42, 40, false);
    b.box("glow", x, 2.92, 20.48, 0.14, 0.025, 4.2);
    block(x, 20.46, 0.22, 4.3, 3);
  }
  b.box("teak", 13.12, 0.23, 20.52, 0.8, 0.35, 2.56);
  soft(13.12, 0.49, 20.52, 0.84, 0.2, 2.6, mat.wall);
  block(13.12, 20.52, 0.85, 2.62, 0.62);
  for (const x of [13.8, 20.32]) {
    b.pole("stone", x, 19.12, 0, 0.39, 0.62);
    planting(b, x, 0.63, 19.12, 1.5);
    block(x, 19.12, 0.8, 0.8);
  }
  for (const x of [14.5, 19.5])
    for (const z of [19, 21.8]) hanging(x, z, 2.95, 0.11);
  for (const z of [5.12, 17.87]) {
    b.box("gold", 18.5, 2.91, z, 13.26, 0.12, 0.2);
    b.box("glow", 18.5, 2.84, z, 13.26, 0.026, 0.135);
  }
  for (const x of [12.16, 24.84]) {
    b.box("gold", x, 2.91, 11.5, 0.2, 0.12, 12.7);
    b.box("glow", x, 2.84, 11.5, 0.135, 0.026, 12.7);
  }
  light(17, 20, 16);
  // Living room
  b.box("teak", 6, 1.5, 1.76, 6.82, 3, 0.22);
  slats(2.64, 1.92, 66);
  b.box("stone", 6, 1.54, 2, 3.8, 2.94, 0.15);
  b.box("bronze", 6, 1.51, 2.12, 3, 1.72, 0.105);
  const display = new T.Mesh(new T.PlaneGeometry(2.91, 1.637), tv.material);
  display.position.set(6, 1.51, 2.18);
  root.add(display);
  b.box("teak", 6, 0.28, 2.26, 5.8, 0.4, 0.65);
  for (let i = -2; i <= 2; i++)
    b.box("bronze", 6 + i * 1.12, 0.28, 2.586, 0.014, 0.392, 0.012);
  b.box("stone", 6, 0.51, 2.26, 5.86, 0.06, 0.68);
  b.box("glow", 6, 0.09, 2.54, 5.6, 0.02, 0.025);
  const consoleBlock = block(6, 2.12, 6.94, 1, 3);
  actions.push({
    id: "lounge.screen",
    kind: "media",
    anchor: new V(6, 1.5, 2.2),
    range: 5.1,
    labels: ["Play sunset film", "Stop film"],
    render: tv.set,
    blockers: [consoleBlock],
  });
  b.box("trim", 6, 0.023, 5.47, 6.4, 0.025, 4.9);
  b.box("stone", 6, 0.038, 5.47, 6.18, 0.004, 4.68);
  for (const side of [-1, 1]) {
    b.box("trim", 6 + side * 2.98, 0.041, 5.47, 0.018, 0.002, 4.46);
    b.box("trim", 6, 0.041, 5.47 + side * 2.23, 5.98, 0.002, 0.018);
    const x = 6 + side * 3.97;
    b.pole("trim", x, 2.4, 0, 0.34, 0.54);
    planting(b, x, 0.54, 2.4, 1.62);
    block(x, 2.4, 0.7, 0.7);
  }
  b.box("teak", 6, 0.14, 6.72, 4.5, 0.19, 1.1);
  const couch = block(6, 6.71, 4.7, 1.28, 0.98);
  for (let i = -1; i <= 1; i++) {
    soft(6 + 1.38 * i, 0.395, 6.58, 1.37, 0.34, 1.07);
    soft(6 + 1.38 * i, 0.73, 7.08, 1.365, 0.81, 0.27, cloth, 0.15);
  }
  for (const k of [-1, 1]) {
    soft(6 + k * 2.22, 0.55, 6.66, 0.3, 0.66, 1.25);
    soft(6 + k * 1.71, 0.83, 6.71, 0.6, 0.62, 0.21, mat.teak, 0.3);
  }
  soft(4.62, 0.39, 5.48, 1.37, 0.36, 1.15);
  block(4.62, 5.48, 1.37, 1.15, 0.58);
  actions.push({
    id: "lounge.sofa",
    kind: "seat",
    anchor: new V(6.68, 0.69, 6.38),
    seat: new V(6.48, 1.23, 6.57),
    face: 0,
    labels: ["Sit on sofa", "Stand up"],
    blockers: [couch],
    render: () => {},
  });
  b.pole("teak", 6.5, 4.45, 0.04, 0.58, 0.31);
  b.pole("stone", 6.5, 4.45, 0.35, 0.83, 0.08);
  block(6.5, 4.45, 1.66, 1.66, 0.43);
  b.pole("gold", 6.45, 4.5, 0.43, 0.17, 0.14);
  planting(b, 6.45, 0.57, 4.5, 0.33);
  const lamp = light(9, 6.58, 0);
  lamp.position.y = 1.65;
  b.pole("bronze", 9, 6.58, 0, 0.22, 0.07);
  b.pole("gold", 9, 6.58, 0.07, 0.023, 1.55);
  const shade = mat.wall.clone();
  const fabric = new T.Mesh(
    new T.CylinderGeometry(0.25, 0.38, 0.54, 40),
    shade,
  );
  fabric.position.set(9, 1.56, 6.58);
  root.add(fabric);
  const pole = block(9, 6.58, 0.55, 0.55, 1.84);
  actions.push({
    id: "lounge.light",
    kind: "light",
    anchor: new V(9, 1.53, 6.58),
    labels: ["Switch lamp on", "Switch lamp off"],
    blockers: [pole],
    render: (t) => {
      lamp.intensity = 36 * t;
      shade.emissive.setHex(0xffb85f).multiplyScalar(t * 1.7);
    },
  });
  light(6, 4.65, 24);
  for (const x of [5, 6, 7]) hanging(x, 4.55, x === 6 ? 2.37 : 2.58, 0.37);
  // Kitchen island and cabinet run
  const ix = 30.68;
  b.box("teak", ix, 0.48, 4.65, 4.35, 0.92, 1.29);
  b.box("stone", ix, 0.97, 4.65, 4.57, 0.12, 1.54);
  for (const x of [ix - 2.235, ix + 2.235])
    b.box("stone", x, 0.48, 4.65, 0.1, 0.94, 1.54);
  b.box("bronze", ix - 0.9, 1.035, 4.6, 1.3, 0.018, 0.75);
  for (const x of [ix - 1.23, ix - 0.57])
    for (const z of [4.44, 4.76])
      b.add(
        "trim",
        new T.TorusGeometry(0.124, 0.006, 5, 28)
          .rotateX(Math.PI / 2)
          .translate(x, 1.05, z),
      );
  b.pole("stone", ix + 1.46, 4.71, 1.03, 0.2, 0.33);
  planting(b, ix + 1.46, 1.36, 4.71, 0.72);
  block(ix, 4.65, 4.58, 1.56, 1.04);
  for (let i = -1; i <= 1; i++) {
    const x = ix + i * 1.19;
    hanging(x, 4.65, 2.1, 0.29);
    b.pole("bronze", x, 5.95, 0, 0.19, 0.07);
    b.pole("gold", x, 5.95, 0.07, 0.04, 0.64);
    b.pole("teak", x, 5.95, 0.71, 0.31, 0.1);
    block(x, 5.95, 0.61, 0.61, 0.81);
  }
  light(ix, 4.65, 34);
  for (let i = 0; i < 7; i++) {
    const x = 26.82 + 0.85 * i;
    b.box("oak", x, 0.48, 1.22, 0.836, 0.93, 0.88);
    b.box("teak", x, 2.36, 1.04, 0.837, 1.34, 0.6);
    b.box("gold", x, 0.83, 1.674, 0.31, 0.024, 0.036);
  }
  b.box("stone", 29.38, 0.96, 1.22, 6, 0.09, 0.94);
  b.box("stone", 29.38, 1.31, 0.83, 6, 0.75, 0.11);
  b.box("glow", 29.38, 1.69, 1.32, 5.92, 0.022, 0.03);
  block(29.38, 1.22, 6, 0.95, 3);
  b.box("oak", 32.81, 1.21, 1.22, 0.826, 2.4, 0.89);
  block(32.81, 1.22, 0.826, 0.89, 2.4);
  const fx = 34,
    fz = 1.67;
  const cavity = block(fx, 1.19, 1.4, 1, 2.42);
  b.box("wall", fx, 1.21, 0.75, 1.4, 2.4, 0.08);
  for (const x of [fx - 0.66, fx + 0.66])
    b.box("bronze", x, 1.21, 1.21, 0.09, 2.41, 0.93);
  for (const y of [0.08, 0.55, 1.03, 1.5, 1.95, 2.37])
    b.box("wall", fx, y, 1.2, 1.35, 0.055, 0.91);
  for (const y of [0.58, 1.06, 1.53])
    for (let i = 0; i < 4; i++)
      b.pole(
        i % 2 ? "deep" : "gold",
        fx - 0.45 + i * 0.3,
        1.39,
        y,
        0.079,
        0.27,
      );
  b.box("glow", fx, 2.28, 1.24, 1.14, 0.035, 0.08);
  const hinge = new T.Group();
  hinge.position.set(fx + 0.7, 0, fz);
  root.add(hinge);
  const panel = new T.Mesh(
    new RoundedBoxGeometry(1.4, 2.38, 0.115, 2, 0.035),
    mat.bronze,
  );
  panel.position.set(-0.7, 1.21, 0);
  hinge.add(panel);
  const handle = new T.Mesh(new T.BoxGeometry(0.04, 1.24, 0.078), mat.gold);
  handle.position.set(-1.27, 1.27, 0.088);
  hinge.add(handle);
  const blade = new T.Box3();
  solids.push(blade);
  actions.push({
    id: "kitchen.fridge",
    kind: "appliance",
    anchor: new V(fx, 1.25, fz + 0.13),
    range: 2.8,
    labels: ["Open refrigerator", "Close refrigerator"],
    swept: box(fx, fz + 0.68, 1.67, 1.67),
    blockers: [cavity, blade],
    render: (t) => {
      hinge.rotation.y = (t * Math.PI) / 2;
      blade.setFromObject(hinge, true);
    },
  });
  root.add(b.finish("Interior"));
  return {
    actions,
    tv,
    finish: (name: Project["finish"]) =>
      cloth.color.setHex(
        { Linen: 0xe3d2b8, Lagoon: 0x266662, Clay: 0xb45334 }[name],
      ),
  };
}
