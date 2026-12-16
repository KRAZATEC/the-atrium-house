import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 as V } from "three";
import {
  Walker,
  stairs,
  walls,
  box,
  hits,
  bodyHeight,
} from "../src/navigation/capsule";
import { floors, height } from "../src/world/structure";
import { build } from "../src/world/building";
import { h } from "../src/world/plan";
const models = floors.map((f) => ({ ...build(f), f }));
const blocks = walls(models);
function go(w: Walker, x: number, z: number) {
  w.move(x - w.feet.x, z - w.feet.z);
  assert.ok(
    Math.hypot(w.feet.x - x, w.feet.z - z) < 0.001,
    "blocked " + w.feet.toArray() + " target " + [x, z],
  );
}
test("south approach, foyer, west gallery, living and kitchen", () => {
  const w = new Walker(blocks);
  for (const [x, z] of [
    [17, 20],
    [17, 16.99],
    [13.54, 16.99],
    [13.54, 6.5],
    [10, 6.5],
    [13.54, 6.5],
    [14, 5.85],
    [23, 5.85],
    [23, 6.56],
    [27, 6.56],
  ])
    go(w, x, z);
});
test("capsule blocks high velocity wall, void, window, core and thin door crossings", () => {
  const w = new Walker([...blocks, box(17, 22.9, 2.4, 0.04)]);
  w.move(0, -50);
  assert.ok(w.feet.z > 23);
  w.feet.set(17, 0, 17);
  w.move(0, -20);
  assert.ok(w.feet.z > 16);
  w.feet.set(10, 0, 8);
  w.move(20, 0);
  assert.ok(w.feet.x < 11.6);
  w.move(0, -30);
  assert.ok(w.feet.z > 0.25);
  w.feet.set(23.8, 0, 11.5);
  w.move(-7, 0);
  assert.ok(w.feet.x > 21.2);
  assert.ok(!hits(new V(), box(0, 0, 2, 2, 1, bodyHeight + 0.01)));
});
test("continuous ground ascent and upper descent, with clear head and no level jumps", () => {
  const w = new Walker(blocks);
  w.feet.set(23.75, 0, 11.5);
  for (const up of [true, false]) {
    let last = w.feet.y;
    for (const p of stairs(up)) {
      go(w, p.x, p.z);
      const dy = w.feet.y - last;
      assert.ok(Math.abs(dy) < 0.06 && dy * (up ? 1 : -1) > -1e-6);
      last = w.feet.y;
      assert.ok(w.valid(w.feet));
    }
    assert.equal(last, up ? height : 0);
  }
});
test("reverse approach cannot jump to wrong flight and guards contain bridge", () => {
  const w = new Walker(blocks);
  w.feet.set(h.centerM[0] + 1.12, -height, 11.5);
  w.move(0, -3);
  assert.equal(w.feet.y, -height);
  assert.ok(w.feet.z > 10.8);
  w.feet.set(17.1, height, 5.9);
  go(w, 17.1, 11.5);
  w.move(3, 0);
  assert.ok(w.feet.x < 17.6);
  go(w, 17.1, 11.5);
  go(w, 17.1, 17);
});
