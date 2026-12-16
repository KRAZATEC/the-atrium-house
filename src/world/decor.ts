import * as T from "three";
import { Batch } from "./mesh";
import { mat, type Finish } from "../assets/materials";
import { type Piece } from "./catalogue";
import { H } from "./structure";
import { s } from "./plan";
export type Update = (value: number) => void;
const noop: Update = () => {};
export function fixture(p: Piece, b: Batch, root: T.Group): Update {
  const { x, y, z, w, d, h, model, angle, verb } = p;
  if (model === "hammock") {
    for (let i = -11; i <= 11; i++)
      b.box(
        i % 4 ? "wall" : "trim",
        x + i * 0.089,
        0.57 + 0.25 * (i / 11) ** 2,
        z,
        0.092,
        0.077,
        0.77,
      );
    return noop;
  }
  const world = (a: number, c: number, e: number) =>
    new T.Vector3(a, c, e)
      .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
      .add(new T.Vector3(x, y, z));
  function block(
    k: Finish,
    a: number,
    c: number,
    e: number,
    u: number,
    v: number,
    l: number,
  ) {
    const pt = world(a, c, e);
    b.box(k, pt.x, pt.y, pt.z, u, v, l, angle);
  }
  function moving(
    k: Finish,
    a: number,
    c: number,
    e: number,
    u: number,
    v: number,
    l: number,
  ) {
    const m = new T.Mesh(new T.BoxGeometry(u, v, l), mat[k]);
    m.position.copy(world(a, c, e));
    m.rotation.y = angle;
    root.add(m);
    return m;
  }
  function top(k: Finish, c: number, v: number) {
    block(k, 0, c, 0, w, v, d);
  }
  switch (model) {
    case "barrel":
      b.pole("teak", x, z, 0, 0.448, 1);
      for (const t of [0.12, 0.5, 0.88])
        b.pole("bronze", x, z, t, 0.456, 0.064);
      break;
    case "robot":
    case "jukebox":
      top("bronze", h / 2, h);
      block("gold", 0, h * 0.67, d / 2, w * 0.91, h * 0.47, 0.045);
      block("glass", 0, h * 0.67, d / 2 + 0.04, w * 0.83, h * 0.4, 0.05);
      for (let i = -3; i <= 3; i++)
        block("trim", i * w * 0.11, 0.21, d / 2, 0.022, 0.3, 0.04);
      for (const i of [-1, 1])
        block(
          "glow",
          i * w * 0.22,
          h * 0.7,
          d / 2 + 0.072,
          0.072,
          0.058,
          0.022,
        );
      break;
    case "monitor":
    case "vanity":
      top("teak", 0.39, 0.78);
      top("stone", 0.79, 0.06);
      block("bronze", 0, 1.22, -0.21, 0.1, 0.9, 0.08);
      block("bronze", 0, 1.4, -0.18, w, 0.6, 0.1);
      if (model === "vanity") {
        block("deck", 0, 1.4, -0.115, w - 0.12, 0.52, 0.05);
        top("glow", 1.94, 0.044);
      } else {
        block("trim", 0, 0.84, 0.16, 0.7, 0.036, 0.23);
        block("gold", 0.72, 1, 0.16, 0.04, 0.37, 0.04);
        block("bronze", 0.72, 1.21, 0.16, 0.1, 0.21, 0.11);
        const m = moving("deck", 0, 1.4, -0.11, 1.91, 0.54, 0.04);
        for (let i = -6; i <= 6; i++)
          block(
            "glow",
            i * 0.13,
            1.4,
            -0.124,
            0.065,
            0.13 + 0.27 * Math.cos(i * 1.6) ** 2,
            0.01,
          );
        return (t) => {
          m.material = t > 0.4 ? mat.deck : mat.bronze;
        };
      }
      break;
    case "printer": {
      top("teak", 0.4, 0.8);
      top("bronze", 1.6, 0.08);
      for (const a of [-0.73, 0.73]) block("gold", a, 1.2, 0, 0.062, 0.8, 0.77);
      const m = moving("leaf", 0, 0.8, 0, 0.48, 0.62, 0.5);
      return (t) => {
        m.scale.y = Math.max(0.001, t);
        m.position.y = y + 0.8 + 0.31 * t;
      };
    }
    case "post":
      top("bronze", 0.56, 1.12);
      top("gold", 1.12, 0.07);
      top("glow", 1.17, 0.032);
      block("deck", 0, 0.92, 0.21, 0.29, 0.23, 0.025);
      break;
    case "firebox": {
      top("stone", 0.65, 1.3);
      block("bronze", 0, 0.61, 0.2, 2.41, 0.85, 0.1);
      const flames = Array.from({ length: 21 }, (_, i) =>
        moving(
          "glow",
          (i - 10) * 0.105,
          0.29,
          0.28,
          0.095,
          0.16 + 0.32 * Math.sin(i * 4) ** 2,
          0.025,
        ),
      );
      return (t) =>
        flames.forEach((f, i) => {
          f.visible = t > 0;
          f.scale.y = t * (0.9 + 0.23 * Math.sin(i + performance.now() / 125));
          f.position.y = 0.23 + (f.geometry.parameters.height * f.scale.y) / 2;
        });
    }
    case "ladder":
      for (const a of [-0.25, 0.25]) block("gold", a, 1.15, 0, 0.05, 2.3, 0.06);
      for (let i = 0; i < 8; i++)
        block("teak", 0, 0.14 + i * 0.28, 0, 0.51, 0.042, 0.12);
      break;
    case "tub": {
      top("stone", 0.09, 0.18);
      for (const a of [-1, 1]) {
        block("stone", a * 1.08, 0.38, 0, 0.14, 0.68, d);
        block("stone", 0, 0.38, a * 0.6, w, 0.68, 0.13);
      }
      const m = moving("water", 0, 0.22, 0, 2.04, 0.06, 1.11);
      return (t) => {
        m.visible = t > 0.01;
        m.position.y = 0.21 + t * 0.42;
      };
    }
    case "stall":
    case "wc": {
      top("stone", 0.17, 0.34);
      block("stone", 0, 0.57, -d * 0.39, w, 0.52, 0.14);
      if (model === "wc") {
        top("wall", 0.39, 0.08);
        break;
      }
      for (const a of [-0.78, 0.78]) block("glass", a, 1.23, 0, 0.034, 2.28, d);
      top("bronze", 2.36, 0.04);
      block("gold", 0, 2.31, 0, 0.45, 0.08, 0.45);
      const m = moving("deck", 0, 1.34, 0, 0.39, 1.9, 0.32);
      return (t) => {
        m.visible = t > 0.01;
        m.scale.x = t;
      };
    }
    case "espresso": {
      top("bronze", 0.08, 0.16);
      top("gold", 0.48, 0.18);
      block("bronze", 0, 0.31, -0.19, w, 0.39, 0.12);
      block("wall", 0, 0.21, 0.08, 0.17, 0.12, 0.17);
      const m = moving("teak", 0, 0.33, 0.08, 0.023, 0.14, 0.023);
      const fill = moving("teak", 0, 0.272, 0.08, 0.14, 0.012, 0.14);
      return (t) => {
        m.visible = t > 0 && t < 1;
        fill.visible = t > 0.5;
      };
    }
    case "planter": {
      top("stone", 0.265, 0.53);
      top("soil", 0.54, 0.03);
      for (let j = 0; j < 11; j++)
        b.add(
          j % 2 ? "leaf" : "deep",
          new T.SphereGeometry(0.12, 7, 6)
            .scale(0.68, 2.8, 0.48)
            .rotateZ(0.9)
            .rotateY(j * 2.4)
            .translate(x + Math.cos(j) * 0.18, 0.78, z + Math.sin(j) * 0.18),
        );
      if (verb) {
        const m = moving("water", 0, 0.57, 0, 0.79, 0.025, 0.8);
        return (t) => {
          m.visible = t > 0.5;
        };
      }
      break;
    }
    case "shade": {
      top("teak", 2.65, 0.09);
      const m = moving("trim", 0, 1.33, 0, w, 2.6, 0.04);
      return (t) => {
        m.scale.y = 0.02 + 0.98 * t;
        m.position.y = 2.65 - m.scale.y * 1.3;
      };
    }
    case "canvas":
    case "chart":
      for (const a of [-0.51, 0.51])
        block("teak", a, 0.99, 0, 0.072, 1.98, 0.08);
      block("gold", 0, 1.3, 0, w, 1.4, 0.1);
      block(
        model === "chart" ? "bronze" : "wall",
        0,
        1.3,
        0.055,
        w - 0.08,
        1.32,
        0.03,
      );
      if (model === "chart")
        for (let j = 0; j < 65; j++)
          block(
            "glow",
            Math.cos(j * 17) * 0.82,
            1.3 + 0.55 * Math.sin(j * 5),
            0.077,
            0.017,
            0.017,
            0.01,
          );
      else {
        const art = Array.from({ length: 24 }, (_, i) =>
          moving(
            i < 12 ? "leaf" : "deep",
            ((i % 12) - 5.5) * 0.123,
            0.75,
            0.08 + (i > 11 ? 0.02 : 0),
            0.124,
            0.3 + 0.26 * Math.sin(i * 0.6) ** 2 + (i < 12 ? 0.41 : 0),
            0.02,
          ),
        );
        return (t) =>
          art.forEach((m, i) => {
            m.visible = i < t * 24;
            m.position.y = 0.68 + m.geometry.parameters.height / 2;
          });
      }
      break;
    case "screen":
      top("bronze", 1.42, 2.78);
      break;
  }
  if (verb === "open") {
    const panels = [-1, 1].map((a) =>
      moving("teak", a * 0.4, 1.19, 0.26, 0.79, 2.32, 0.045),
    );
    return (t) =>
      panels.forEach((m, i) =>
        m.position.copy(
          world((i ? 1 : -1) * (0.4 - 0.39 * t), 1.19, 0.26 + i * 0.05),
        ),
      );
  }
  if (verb === "drawer") {
    const m = moving("teak", 0, 0.28, 0, 0.52, 0.14, 0.46);
    return (t) => (m.position.z = z + t * 0.28);
  }
  if (verb === "lamp") {
    const pendant = model === "table";
    if (pendant) {
      b.pole("gold", x, z, 2.23, 0.017, 0.81);
      b.pole("bronze", x, z, 2.21, 0.51, 0.14);
    } else b.pole("gold", x, z, 0.52, 0.046, 0.53);
    const m = moving(
      "glow",
      0,
      pendant ? 2.2 : 1.03,
      0,
      pendant ? 1 : 0.37,
      pendant ? 0.07 : 0.32,
      pendant ? 0.6 : 0.37,
    );
    return (t) => {
      m.material = t > 0.4 ? mat.glow : mat.trim;
    };
  }
  return noop;
}
// Repeated architectural trim, room textiles and low-voltage fittings.
function rug(b: Batch, x: number, z: number, w: number, d: number) {
  b.box("teak", x, 0.024, z, w, 0.018, d);
  b.box("trim", x, 0.036, z, w - 0.07, 0.011, d - 0.07);
  b.box("stone", x, 0.045, z, w - 0.27, 0.009, d - 0.27);
  for (const k of [-1, 1])
    for (const i of [0.22, 0.29, 0.43])
      b.box("trim", x, 0.051, z + k * (d / 2 - i), w - 0.36, 0.004, 0.022);
}
function pendant(b: Batch, x: number, z: number, low: number) {
  b.pole("bronze", x, z, low, 0.013, 3.04 - low);
  b.pole("gold", x, z, low, 0.182, 0.13);
  b.pole("glow", x, z, low - 0.035, 0.159, 0.036);
}
export function textiles([l, g, u]: Batch[]) {
  for (const x of [5.9, 31]) {
    rug(u, x, 3.42, 4.78, 3.92);
    u.box("teak", x, 1.47, 0.78, 4.53, 2.91, 0.12);
    for (let i = -22; i <= 22; i++)
      u.box("oak", x + i * 0.1, 1.5, 0.855, 0.056, 2.86, 0.078);
    u.box("bronze", x, 1.32, 0.91, 4.58, 0.09, 0.05);
    u.box("glow", x, 1.4, 0.904, 4.58, 0.028, 0.036);
    for (const k of [-1, 1]) {
      pendant(u, x + k * 1.87, 1.41, 1.83);
      for (let i = 0; i < 11; i++)
        u.box(
          "trim",
          x + k * (2.39 + i * 0.082),
          1.51,
          0.75 + 0.047 * Math.sin(i * 2.9),
          0.092,
          2.97,
          0.125,
        );
    }
    // Triptych on the feature wall
    for (let i = -1; i <= 1; i++) {
      const a = x + 0.73 * i;
      u.box("gold", a, 2.14, 0.92, 0.685, 1.06, 0.04);
      u.box("stone", a, 2.14, 0.947, 0.63, 1, 0.021);
      u.add(
        i === 0 ? "teak" : "deep",
        new T.CircleGeometry(0.224, 32).translate(a, 2.25 - i * 0.09, 0.96),
      );
      u.box("oak", a, 1.886, 0.965, 0.62, 0.24 + i * 0.065, 0.012);
    }
  }
  rug(l, 31, 11.45, 4.5, 3.44);
  rug(g, 31, 11.55, 5.66, 4.34);
  rug(g, 7.32, 15.64, 3.84, 2.67);
  rug(u, 19.4, 20.47, 3.82, 2.78);
  for (const x of [29.62, 31, 32.38]) pendant(l, x, 2.91, 2.19);
  for (let i = 0; i < 6; i++)
    l.box("glow", 31, 0.42 + 0.35 * i, 0.643, 5.44, 0.023, 0.032);
  for (let j = 0; j < 36; j++)
    l.box("teak", 25.49 + j * 0.306, 1.47, 0.53, 0.23, 2.93, 0.105);
  for (let j = 0; j < 9; j++)
    l.box("gold", 30.3 + j * 0.16, 1.36, 15.05, 0.046, 2.67, 0.068);
  for (let j = 0; j < 8; j++) {
    const z = 16 + j * 0.81;
    g.box("teak", 30.75, 1.49, z, 0.08, 2.99, 0.051);
    for (let n = 0; n < 8; n++) {
      const a = j * 12.34 + n * 4.32;
      g.add(
        n % 3 === 0 ? "deep" : "leaf",
        new T.SphereGeometry(0.13, 9, 6)
          .scale(0.47, 2.2, 0.9)
          .rotateX(Math.cos(a) * 1.3)
          .rotateZ(0.44)
          .translate(
            30.52 + 0.06 * Math.sin(a),
            1.25 + n * 0.196,
            z + 0.28 * Math.cos(a),
          ),
      );
    }
  }
  for (const k of [-1, 1]) {
    const x = 27.98 + k * 1.03;
    g.beam(
      "gold",
      new T.Vector3(x, 0.82, 21.42),
      new T.Vector3(x + k * 0.37, 3, 21.42),
      0.018,
    );
  }
  g.pole("stone", 28, 20.1, 0.51, 0.135, 0.15);
  for (let j = 0; j < 11; j++)
    g.box("teak", 35.77 + j * 0.056, 1.5, 3.34, 0.032, 2.96, 0.076);
  // Recessed powder nook
  g.box("teak", 19.68, 1.46, 21.87, 0.09, 2.91, 1.3);
  g.box("teak", 20.04, 1.46, 21.21, 0.82, 2.91, 0.09);
  g.box("glow", 19.72, 2.46, 21.76, 0.06, 0.035, 1.03);
  for (let i = 0; i < 6; i++) {
    const x = 4.3 + i * 0.49;
    u.box("gold", x, 2.18, 12.17, 0.02, 0.23, 0.02);
    u.box(i % 2 ? "deep" : "wall", x, 1.51, 12.17, 0.44, 1.18, 0.18);
  }
  u.box("bronze", 5.55, 2.3, 12.17, 3.12, 0.044, 0.043);
  u.box("gold", 32.2, 2.46, 7.94, 5.6, 0.045, 0.06);
  for (const i of [-1, 1]) {
    u.box("gold", 32.1 + i * 1.92, 1.64, 7.98, 0.93, 1.2, 0.046);
    u.box(
      i === 1 ? "teak" : "deep",
      32.1 + i * 1.92,
      1.64,
      8.015,
      0.86,
      1.13,
      0.043,
    );
  }
}
export function shadows(root: T.Group, items: Piece[]) {
  if (items.length === 0) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!;
  const grad = c.createRadialGradient(32, 32, 3, 32, 32, 32);
  grad.addColorStop(0, "rgba(31,20,11,.61)");
  grad.addColorStop(0.6, "rgba(36,24,11,.34)");
  grad.addColorStop(1, "rgba(36,24,11,0)");
  c.fillStyle = grad;
  c.fillRect(0, 0, 64, 64);
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
    items.length,
  );
  items.forEach((p, i) =>
    mesh.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(p.angle)
        .scale(new T.Vector3(p.w * 1.64 + 0.34, 1, p.d * 1.64 + 0.34))
        .setPosition(p.x, 0.057, p.z),
    ),
  );
  root.add(mesh);
}
export function extras(b: Batch[]) {
  const [l, g, u] = b;
  for (let j = 0; j < 3; j++) {
    for (const x of [3.84, 8.16])
      l.box(
        "bronze",
        x,
        0.012 + j * 0.065,
        4.58 + j * 2.34,
        2.48,
        0.024 + j * 0.13,
        1.13,
      );
  }
  l.box("bronze", 6.1, 2.995, 5.96, 11.18, 0.07, 10.94);
  for (let i = 1; i < 221; i++)
    l.box(
      "glow",
      0.7 + ((i * 17.293) % 10.74),
      2.952,
      0.71 + ((i * i * 7.57) % 10.45),
      0.029,
      0.019,
      0.029,
    );
  for (const x of [0.62, 11.54])
    for (let i = 0; i < 22; i++) {
      const z = 0.91 + i * 0.476;
      if (x > 10 && z > 5.5 && z < 7.68) continue;
      l.box("bronze", x, 1.5, z, 0.16, 2.96, 0.45);
      if (i % 5 === 1) l.box("glow", x, 1.6, z, 0.23, 1.05, 0.045);
    }
  for (let j = 0; j < 7; j++) {
    l.pole("glass", 29.8 + j * 0.39, 2.91, 1.05, 0.066, 0.22);
    l.box("gold", 2 + j * 0.27, 1.56, 11.81, 0.046, 0.33 + j * 0.04, 0.06);
  }
  l.add(
    "stone",
    new T.TorusGeometry(1.14, 0.15, 9, 32, Math.PI).translate(31, 1.55, 14.92),
  );
  for (const x of [29.86, 32.14]) l.pole("stone", x, 14.92, 0, 0.15, 1.56);
  g.box("teak", 14.55, 0.025, 3.61, 2.06, 0.03, 0.76);
  g.box("bronze", 27.5, 1.016, 1.25, 0.97, 0.02, 0.56);
  g.pole("gold", 27.48, 0.99, 1, 0.027, 0.33);
  g.box("gold", 27.48, 1.33, 1.15, 0.056, 0.056, 0.35);
  for (let i = 0; i < 13; i++)
    u.box("bronze", 16 + i * 0.41, 1.54, 0.61, 0.35, 2.95, 0.14);
  textiles(b);
}
export function dome(root: T.Group) {
  const halves = [0, 1].map((i) => {
    const m = new T.Mesh(
      new T.SphereGeometry(
        s.roofDome.radiusM,
        36,
        18,
        i * Math.PI,
        Math.PI,
        0,
        Math.PI / 2,
      ),
      mat.bronze,
    );
    root.add(m);
    return m;
  });
  const [x, z] = s.roofDome.centerM;
  return (t: number) =>
    halves.forEach((m, i) => m.position.set(x, H, z + (i ? -1 : 1) * t * 1.64));
}
