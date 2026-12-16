import { test } from "node:test";
import assert from "node:assert/strict";
import { Raycaster, Vector3 as V } from "three";
import {
  stairs,
  Walker,
  walls,
  bodyHeight,
  radius,
} from "../src/navigation/capsule";
import { build } from "../src/world/building";
import { floors } from "../src/world/structure";
test("sample actual stair support and capsule headroom on the full centre path", () => {
  const models = floors.map((f) => ({ ...build(f), f }));
  const meshes = models.flatMap((m) => {
    for (const g of [m.base, m.shell, m.rooms]) {
      g.position.y = m.f.l.elevationM;
      g.updateMatrixWorld(true);
    }
    return [m.base, m.shell, m.rooms];
  });
  const walker = new Walker(walls(models));
  const path = stairs(true);
  walker.feet.copy(path[0]);
  for (const target of path) {
    const n = Math.max(
      1,
      Math.ceil(
        Math.hypot(target.x - walker.feet.x, target.z - walker.feet.z) / 0.13,
      ),
    );
    for (let i = n; i > 0; i--) {
      const p = walker.feet;
      walker.move((target.x - p.x) / i, (target.z - p.z) / i);
      const below = new Raycaster(
        p.clone().add(new V(0, 0.22, 0)),
        new V(0, -1, 0),
        0,
        0.3,
      ).intersectObjects(meshes);
      assert.ok(below.length, "Unsupported step " + p.toArray());
      for (const [x, z] of [
        [0, 0],
        [radius, 0],
        [-radius, 0],
        [0, radius],
        [0, -radius],
      ]) {
        const origin = p.clone().add(new V(x, 0.45, z));
        const above = new Raycaster(
          origin,
          new V(0, 1, 0),
          0,
          bodyHeight - 0.45,
        ).intersectObjects(meshes);
        assert.ok(
          !above.length,
          "Obstruction " + above[0]?.object.name + " at " + origin.toArray(),
        );
      }
    }
  }
});
