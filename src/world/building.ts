import { links, cutouts, level, split } from "../navigation/links";
import { flight } from "./flights";
import { powered } from "../interactions/doors";
import * as T from "three";
import { Batch, extrude, sector } from "./mesh";
import { type Floor, type Wall, H, slab } from "./structure";
import { plan, W, D, s, h, R, cx, cz, mid, type Rect } from "./plan";
import type { Finish } from "../assets/materials";
const tau = 2 * Math.PI;
export function plate(f: Floor) {
  const shape = new T.Shape([
    new T.Vector2(),
    new T.Vector2(W, 0),
    new T.Vector2(W, -D),
    new T.Vector2(0, -D),
  ]);
  if (f.hole) {
    const hole = new T.Path();
    hole.absarc(cx, -cz, R, 0, tau, false);
    shape.holes.push(hole);
  }
  for (const [x, z, w, d] of cutouts(level(f.l.elevationM))) {
    const path = new T.Path();
    path.moveTo(x, -z);
    path.lineTo(x, -z - d);
    path.lineTo(x + w, -z - d);
    path.lineTo(x + w, -z);
    path.closePath();
    shape.holes.push(path);
  }
  return extrude(shape, 0, slab);
}
export function partitions(b: Batch, e: Wall, colliders: T.Box3[]) {
  const { alongX: ax, fixed: f, thickness: t, outside: out } = e;
  function part(
    k: Finish,
    start: number,
    end: number,
    y: number,
    top: number,
    depth = t,
    shift = 0,
  ) {
    const a = (start + end) / 2,
      u = f + shift,
      l = end - start;
    if (l < 1e-6) return;
    const center = new T.Vector3(ax ? a : u, (y + top) / 2, ax ? u : a),
      size = new T.Vector3(ax ? l : depth, top - y, ax ? depth : l);
    b.box(k, center.x, center.y, center.z, size.x, size.y, size.z);
    if (k === "wall" || k === "stone" || k === "glass")
      colliders.push(new T.Box3().setFromCenterAndSize(center, size));
  }
  function solid(a: number, c: number) {
    part(out ? "stone" : "wall", a, c, 0, H);
    part("trim", a, c, 0, 0.115, t + 0.028);
    part("teak", a, c, H - 0.16, H - 0.01, t + 0.04);
  }
  let last = e.start;
  for (const gap of e.gaps) {
    const a = gap.offset - gap.width / 2,
      c = a + gap.width,
      win = gap.kind === "window",
      vehicle = gap.kind === "vehicle",
      top = vehicle ? 2.8 : win ? 2.75 : 2.56,
      base = win ? 0.21 : 0;
    solid(last, a);
    last = c;
    part("stone", a, c, top, H);
    if (win) part("stone", a, c, 0, base);
    for (const j of [a, c])
      part("bronze", j - 0.045, j + 0.045, base, top, t + 0.075);
    part("bronze", a, c, top - 0.06, top, t + 0.075);
    if (win) {
      part("glass", a, c, base, top, 0.035);
      const count = Math.ceil(gap.width / 1.5);
      for (let i = 1; i < count; i++) {
        const j = a + (gap.width * i) / count;
        part("bronze", j - 0.03, j + 0.03, base, top, 0.09);
      }
      part("bronze", a, c, base, base + 0.06, 0.13);
      const side = f < 1 ? -1 : 1;
      for (let i = 0; i < Math.floor(gap.width * 1.25); i++)
        part(
          "oak",
          a + 0.15 + i * 0.19,
          a + 0.235 + i * 0.19,
          0.04,
          H,
          0.32,
          side * 0.255,
        );
    } else if (!vehicle && !powered.has(gap.id)) {
      // Park sliding leaves alongside the clear opening.
      for (const sign of [-1, 1]) {
        const j = sign < 0 ? a : c,
          limit = sign < 0 ? e.start : e.end;
        const width = Math.max(
          0,
          Math.min(gap.width / 2, Math.abs(limit - j) - 0.08),
        );
        const u = j + sign * (width / 2 + 0.05);
        part(
          "teak",
          u - width / 2,
          u + width / 2,
          0.015,
          top - 0.02,
          0.055,
          t / 2 + 0.04,
        );
        if (width > 0.15)
          part(
            "gold",
            j + sign * 0.145 - 0.018,
            j + sign * 0.145 + 0.018,
            0.77,
            1.53,
            0.055,
            t / 2 + 0.085,
          );
      }
    } else if (vehicle)
      for (let i = 0; i < 6; i++)
        part("bronze", a, c, top + i * 0.04, top + i * 0.04 + 0.03, t + 0.06);
  }
  solid(last, e.end);
}
const V = T.Vector3;
function rail(b: Batch, a: T.Vector3, c: T.Vector3, glass = true, post = true) {
  const up = new V(0, 1, 0);
  if (post) b.beam("bronze", a, a.clone().add(up), 0.025);
  b.beam("gold", a.clone().add(up), c.clone().add(up), 0.034);
  if (glass)
    b.box(
      "glass",
      (a.x + c.x) / 2,
      a.y + 0.51,
      (a.z + c.z) / 2,
      a.distanceTo(c),
      0.91,
      0.028,
      -Math.atan2(c.z - a.z, c.x - a.x),
    );
}
function guard(b: Batch, r: Rect) {
  const [x, z, w, d] = r;
  for (const X of [x, x + w]) rail(b, new V(X, 0, z), new V(X, 0, z + d));
  for (const Z of [z, z + d]) rail(b, new V(x, 0, Z), new V(x + w, 0, Z));
}
function helix(b: Batch, f: Floor) {
  const [x, z] = h.centerM,
    { innerRadiusM: ri, outerRadiusM: ro } = h;
  const vec = (r: number, a: number, y: number) =>
    new V(x + r * Math.cos(a), y, z + r * Math.sin(a));
  const landing = h.landingsRectM;
  b.pad("oak", landing, 0, 0.17);
  b.add("oak", extrude(sector(x, z, ri, ro, -0.48, 0.48), 0, 0.17));
  b.box("oak", x + 1.58, -0.09, z, 0.4, 0.18, 1.7);
  for (const sign of [-1, 1])
    rail(
      b,
      new V(x + 1.54, 0, z + sign * 0.85),
      new V(cx + R - 0.08, 0, z + sign * 0.85),
    );
  rail(b, vec(ri, -0.48, 0), vec(ri, 0.48, 0));
  if (!f.stairs.length) {
    const a = vec(ri, 0.48, 0),
      c = vec(ro, 0.48, 0);
    rail(b, a, c);
  } else {
    b.pole("bronze", x, z, 0, ri - 0.01, h.riseM * h.risersPerFlight);
    for (const step of f.stairs) {
      const { start, end, y } = step;
      b.add("teak", extrude(sector(x, z, ri, ro, start, end), y, 0.177, 4));
      b.beam("glow", vec(ri, start, y), vec(ro, start, y), 0.014);
      for (const r of [ri, ro]) {
        const a = vec(r, start, y - h.riseM),
          c = vec(r, end, y);
        rail(b, a, c, false);
        for (const dy of [0.32, 0.62])
          b.beam(
            "bronze",
            a.clone().add(new V(0, dy, 0)),
            c.clone().add(new V(0, dy, 0)),
            0.019,
          );
      }
    }
  }
  if (f.l.id === "lower") rail(b, vec(ri, -0.48, 0), vec(ro, -0.48, 0));
}
export function stairRamp(f: Floor) {
  const points: number[] = [];
  for (const { start, end, y } of f.stairs) {
    const p = (a: number, r: number, Y: number) => [
      h.centerM[0] + r * Math.cos(a),
      Y + f.l.elevationM,
      h.centerM[1] + r * Math.sin(a),
    ];
    const a = p(start, h.innerRadiusM, y - h.riseM),
      b = p(start, h.outerRadiusM, y - h.riseM),
      c = p(end, h.outerRadiusM, y),
      d = p(end, h.innerRadiusM, y);
    points.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  return new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(points, 3),
  );
}
export function basin(b: Batch, r: Rect, y: number) {
  const [x, z, w, d] = r;
  b.pad("bronze", r, y - 0.065, 0.18);
  b.pad("water", [x + 0.09, z + 0.09, w - 0.18, d - 0.18], y, 0.065);
  for (const X of [x, x + w]) b.box("trim", X, y, z + d / 2, 0.15, 0.18, d);
  for (const Z of [z, z + d]) b.box("trim", x + w / 2, y, Z, w, 0.18, 0.15);
}
function roof(b: Batch, f: Floor) {
  const [x, z] = s.roofDome.centerM,
    r = s.roofDome.radiusM;
  const pavilion = f.rooms.find((a) => !a.openDeck)!.rectM;
  const [u, v, w, d] = pavilion;
  const cap = new T.Shape(
    [
      [u, v],
      [u + w, v],
      [u + w, v + d],
      [u, v + d],
    ].map(([x, z]) => new T.Vector2(x, -z)),
  );
  const hole = new T.Path();
  hole.absarc(x, -z, r, 0, tau, false);
  cap.holes.push(hole);
  b.add("stone", extrude(cap, H + 0.15, 0.18));
  b.add(
    "bronze",
    new T.SphereGeometry(r, 48, 24, 0, tau, 0, Math.PI / 2).translate(x, H, z),
  );
  for (let i = 0; i < 12; i++)
    b.add(
      "trim",
      new T.TorusGeometry(r + 0.01, 0.026, 6, 24, Math.PI / 2)
        .rotateY((i * tau) / 12)
        .translate(x, H, z),
    );

  guard(b, [0.18, 0.18, W - 0.36, D - 0.36]);
  b.add(
    "glass",
    new T.SphereGeometry(R, 64, 16, 0, tau, 0, Math.PI / 2)
      .scale(1, 0.32, 1)
      .translate(cx, 0.14, cz),
  );
  for (let i = 0; i < 24; i++)
    b.add(
      "bronze",
      new T.TorusGeometry(R, 0.045, 6, 24, Math.PI / 2)
        .scale(1, 0.32, 1)
        .rotateY((i * tau) / 24)
        .translate(cx, 0.14, cz),
    );
  for (const a of [0.05, 0.66, 1.32])
    b.add(
      "bronze",
      new T.TorusGeometry(R * Math.cos(a), 0.05, 6, 96)
        .rotateX(Math.PI / 2)
        .translate(cx, 0.14 + R * 0.32 * Math.sin(a), cz),
    );
  const shade = f.rooms.find(
    (a) => a.openDeck && a.rectM[1] < 1 && nearCenter(a.rectM),
  )!;
  const [X, Z] = mid(shade.rectM);
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      b.box("bronze", X + 5 * i, 1.3, Z + j * 1.6, 0.14, 2.6, 0.14);
  for (const i of [-1, 1]) b.box("teak", X, 2.6, Z + i * 1.6, 11, 0.17, 0.18);
  for (let i = -25; i <= 25; i++)
    b.box("oak", X + i * 0.22, 2.76, Z, 0.11, 0.19, 4);
}
function nearCenter(r: Rect) {
  return Math.abs(mid(r)[0] - cx) < 1;
}
export function build(f: Floor) {
  const b = new Batch(),
    inside = new Batch(),
    outside = new Batch(),
    blocks: T.Box3[] = [];
  b.add("floor", plate(f));
  b.add("ceiling", plate(f).scale(1, 0.015, 1).translate(0, -slab, 0));
  for (const e of f.walls) partitions(e.outside ? outside : inside, e, blocks);
  for (const a of f.rooms) {
    const [x, z, w, d] = a.rectM;
    for (const part of split(
      [x + 0.065, z + 0.065, w - 0.13, d - 0.13],
      cutouts(level(f.l.elevationM)),
    ))
      b.pad(
        a.openDeck
          ? "paving"
          : ["social", "creative", "private"].includes(a.category)
            ? "oak"
            : a.category === "service"
              ? "trim"
              : "stone",
        part,
        0.009,
        0.009,
      );
  }
  for (const link of links)
    if ([link.low, link.high].includes(f.l.elevationM))
      flight(b, link, f.l.elevationM === link.high);
  if (f.l.id === "roof") roof(b, f);
  else helix(b, f);
  if (f.hole) {
    const p = (a: number) =>
      new V(cx + R * Math.cos(a), 0, cz + R * Math.sin(a));
    for (let i = 0; i < 120; i++) {
      const a = (i * tau) / 120,
        m = p(a + tau / 240);
      if (f.l.id !== "roof" && m.x > cx && Math.abs(m.z - cz) < 0.86) continue;
      if (f.bridge && m.x > f.bridge[0] && m.x < f.bridge[0] + f.bridge[2])
        continue;
      rail(b, p(a), p(a + tau / 120), true, i % 5 === 0);
    }
    b.add(
      "glow",
      new T.TorusGeometry(R - 0.02, 0.035, 6, 120)
        .rotateX(Math.PI / 2)
        .translate(cx, -0.16, cz),
    );
  }
  if (f.bridge) {
    const [x, z, w, d] = f.bridge;
    b.pad("deck", f.bridge, 0.014, 0.145);
    for (const X of [x, x + w]) {
      rail(b, new V(X, 0.01, z), new V(X, 0.01, z + d));
      b.box("bronze", X, -0.09, cz, 0.095, 0.17, d);
    }
    for (let i = 1; i < 8; i++)
      b.box("gold", x + w / 2, -0.057, z + (d * i) / 8, w, 0.095, 0.035);
  }
  if (f.reserves.basin) {
    basin(b, s.lowerPoolRectM, 0.12);
    guard(b, s.lowerPoolRectM);
  }
  if (f.reserves.pond) {
    basin(b, s.groundPondRectM, 0.05);
    const [x, z] = mid(s.groundPondRectM);
    b.pole("soil", x, z, 0.05, 0.74, 0.24);
    for (const i of [-1, 1])
      b.box("bronze", x - 0.5, -0.24, z + i * 1.4, 5, 0.21, 0.19);
  }
  if (f.l.id === "ground") {
    b.pad("road", s.vehicleShaftRectM, 0.025, 0.03);
    const entry = plan.site.frontDoorM[0];
    outside.box("teak", entry, 2.94, D + 0.88, 6, 0.18, 2.5);
    outside.box("bronze", entry, 3.05, D + 0.88, 6.1, 0.08, 2.6);
    for (const i of [-1, 1])
      outside.box("glow", entry + i * 1.31, 1.3, D + 0.05, 0.045, 2.58, 0.05);
  }
  return {
    base: b.finish("Structure"),
    shell: outside.finish("Facade"),
    rooms: inside.finish("Partitions"),
    blocks,
    ramp: stairRamp(f),
  };
}
