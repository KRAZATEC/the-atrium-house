import * as T from "three";
import { s, h, cx, cz, mid, type Rect, type Point } from "../world/plan";
import type { Floor } from "../world/structure";
export function diagnostics(f: Floor, ramp: T.BufferGeometry) {
  const g = new T.Group(),
    labels: { point: T.Vector3; el: HTMLElement }[] = [];
  function label(text: string, [x, z]: Point) {
    const el = document.createElement("span");
    el.hidden = true;
    el.textContent = text;
    document.querySelector("#markers")!.append(el);
    labels.push({ point: new T.Vector3(x, 0.6, z), el });
  }
  function line(points: Point[], color: number) {
    const obj = new T.Line(
      new T.BufferGeometry().setFromPoints(
        points.map(([x, z]) => new T.Vector3(x, 0.28, z)),
      ),
      new T.LineBasicMaterial({ color, depthTest: false, transparent: true }),
    );
    obj.renderOrder = 12;
    g.add(obj);
  }
  function rect([x, z, w, d]: Rect, c: number) {
    line(
      [
        [x, z],
        [x + w, z],
        [x + w, z + d],
        [x, z + d],
        [x, z],
      ],
      c,
    );
  }
  const route = 0x00ffdf,
    bounds = 0x224449,
    protectedColor = 0xff5625;
  const ring = (a: number): Point => [
    cx + 5.55 * Math.cos(a),
    cz + 5.55 * Math.sin(a),
  ];
  line(
    Array.from({ length: 81 }, (_, i) => ring((i * Math.PI) / 40)),
    route,
  );
  for (const room of f.rooms) {
    const m = mid(room.rectM);
    label(room.id, m);
    rect(room.rectM, bounds);
    const connect = ([x, z]: Point) =>
      line([m, [x, z], ring(Math.atan2(z - cz, x - cx))], route);
    if (room.openDeck) connect(m);
    for (const p of room.portals) {
      if (p.connectsTo === "gallery") connect(p.centerM);
      else
        line(
          [
            m,
            p.centerM,
            ...f.rooms
              .filter((r) => r.id === p.connectsTo)
              .map((r) => mid(r.rectM)),
          ],
          route,
        );
    }
  }
  for (const wall of f.walls)
    for (const gap of wall.gaps)
      if (gap.kind !== "window") {
        const mark = new T.Mesh(
          new T.SphereGeometry(0.18, 8, 8),
          new T.MeshBasicMaterial({
            color: 0xffcc42,
            depthTest: false,
            transparent: true,
          }),
        );
        mark.position.set(
          wall.alongX ? gap.offset : wall.fixed,
          0.44,
          wall.alongX ? wall.fixed : gap.offset,
        );
        mark.name = gap.id;
        mark.renderOrder = 14;
        g.add(mark);
      }
  for (const r of Object.values(f.reserves)) rect(r, protectedColor);
  if (f.hole)
    line(
      Array.from({ length: 121 }, (_, i) => [
        cx + s.atriumVoidRadiusM * Math.cos((i * Math.PI) / 60),
        cz + s.atriumVoidRadiusM * Math.sin((i * Math.PI) / 60),
      ]),
      protectedColor,
    );
  if (f.bridge) rect(f.bridge, route);
  if (f.l.id !== "roof") rect(h.landingsRectM, route);
  if (f.stairs.length) {
    const mesh = new T.Mesh(
      ramp,
      new T.MeshBasicMaterial({
        color: route,
        wireframe: true,
        transparent: true,
        depthTest: false,
      }),
    );
    mesh.position.y = -f.l.elevationM;
    mesh.renderOrder = 13;
    g.add(mesh);
  }
  return { g, labels };
}
