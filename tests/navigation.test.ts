import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 as V, Raycaster, Group } from "three";
import {
  walls,
  Walker,
  box,
  bodyHeight,
  stairs,
} from "../src/navigation/capsule";
import { links, datum, hub } from "../src/navigation/links";
import { floors } from "../src/world/structure";
import { build } from "../src/world/building";
import { Transit, liftStop } from "../src/navigation/transit";
import { Store } from "../src/state/project";
import { boom } from "../src/app/follow";
import { Router } from "../src/navigation/route";
import { doors } from "../src/interactions/doors";
const models = floors.map((f) => ({ ...build(f), f }));
const solids = walls(models);
const meshes = models.flatMap((m) =>
  [m.base, m.shell, m.rooms].map((g) => {
    g.position.y = m.f.l.elevationM;
    g.updateMatrixWorld(true);
    return g;
  }),
);
for (const { id, points } of [
  ...links,
  { id: "lower helix", points: stairs(true) },
]) {
  test("structural tread support and overhead clearance · " + id, () => {
    const w = new Walker(solids);
    w.feet.copy(points[0]);
    if (id === "lower helix") w.feet.y = datum(0);
    for (const target of points) {
      const n = Math.max(
        1,
        Math.ceil(Math.hypot(target.x - w.feet.x, target.z - w.feet.z) / 0.12),
      );
      for (let i = n; i > 0; i--) {
        const p = w.feet;
        w.move((target.x - p.x) / i, (target.z - p.z) / i);
        const origin = p.clone().add(new V(0, 0.24, 0));
        assert.ok(
          new Raycaster(origin, new V(0, -1, 0), 0, 0.32).intersectObjects(
            meshes,
          ).length,
          "support " + p.toArray(),
        );
        for (const off of [
          [0, 0],
          [0.24, 0],
          [-0.24, 0],
          [0, 0.24],
          [0, -0.24],
        ]) {
          const hit = new Raycaster(
            p.clone().add(new V(off[0], 0.45, off[1])),
            new V(0, 1, 0),
            0,
            bodyHeight - 0.45,
          ).intersectObjects(meshes);
          assert.equal(
            hit.length,
            0,
            "headroom " + p.toArray() + " " + hit[0]?.object.name,
          );
        }
      }
    }
  });
}
test("camera retracts before an obstruction", () => {
  const start = new V(6, 1.4, 6),
    back = new V(0, 0, 1),
    feet = new V(6, 0, 6);
  assert.ok(boom(start, back, [], feet) > 3);
  const d = boom(start, back, [box(6, 8, 3, 0.2)], feet);
  assert.ok(d > 1.5 && d < 1.9);
});
test("safe floor starts, invalid destination feedback and closed door rerouting", () => {
  const list = [...solids],
    w = new Walker(list),
    state = new Transit(list, new Store(), () => {}),
    graph = new Router(w, state);
  const panels = doors(new Group(), list);
  for (const a of panels) a.render(0);
  for (const [i] of floors.entries())
    assert.ok(w.valid(hub.clone().setY(datum(i))));
  assert.ok(!graph.route(new V(17, 0, 20)));
  panels.find((a) => a.id === "foyer.entry")!.render(1);
  graph.invalidate();
  assert.ok(graph.route(new V(17, 0, 20)));
  assert.equal(graph.route(new V(18.5, 0, 11.5)), null);
  assert.equal(graph.route(new V(33, 0, 19)), null);
  assert.equal(graph.route(liftStop(0)), null);
  assert.equal(graph.route(new V(6, 0, 8)), null);
  assert.equal(graph.route(new V(42, 0, 11)), null);
});
