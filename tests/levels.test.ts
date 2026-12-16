import { test } from "node:test";
import assert from "node:assert/strict";
import { floors, height } from "../src/world/structure";
import { build } from "../src/world/building";
import { Walker, stairs, walls } from "../src/navigation/capsule";
import { links } from "../src/navigation/links";
const models = floors.map((f) => ({ ...build(f), f })),
  solids = walls(models);
for (const { id, points, low, high } of [
  ...links,
  { id: "lower helix", points: stairs(true), low: -height, high: 0 },
]) {
  test(id + " continuous both ways", () => {
    const w = new Walker(solids);
    w.feet.copy(points[0]);
    w.feet.y = low;
    for (const up of [true, false]) {
      for (const p of up ? points : [...points].reverse()) {
        const n = Math.ceil(Math.hypot(p.x - w.feet.x, p.z - w.feet.z) / 0.045);
        for (let j = n; j > 0; j--) {
          const prev = w.feet.y;
          w.move((p.x - w.feet.x) / j, (p.z - w.feet.z) / j);
          assert.ok(Math.abs(prev - w.feet.y) < 0.08);
        }
        assert.ok(
          Math.hypot(p.x - w.feet.x, p.z - w.feet.z) < 0.001,
          w.feet.toArray() + " instead of " + p.toArray(),
        );
      }
      assert.ok(Math.abs(w.feet.y - (up ? high : low)) < 1e-5);
    }
  });
}
