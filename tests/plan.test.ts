import test from "node:test";
import assert from "node:assert/strict";
import raw from "../src/world/layout.json";
import { validate, plan } from "../src/world/plan";
test("unlocked intent reaches 29 rooms, excluding vehicle shaft", () => {
  const rooms = plan.levels.flatMap((l) => l.rooms);
  assert.equal(rooms.filter((a) => plan.reached.has(a.id)).length, 29);
  assert.ok(!plan.reached.has("car_shaft"));
});
for (const [i, change] of (
  [
    (a) => a.verticalConnections.pop(),
    (a) => (a.verticalConnections[4].from = "ground:kitchen"),
    (a) => (a.shared.vehiclePortal.centerM[1] = 10),
    (a) => (a.units = "feet"),
    (a) => (a.levels[0].rooms[0].id = "living"),
    (a) => (a.levels[0].rooms[0].rectM[2] += 1),
    (a) => (a.levels[1].rooms[0].rectM[0] = -2),
    (a) => (a.levels[1].rooms[0].portals[0].centerM[1] = 2),
    (a) => (a.verticalConnections[0].to = "roof"),
    (a) => (a.shared.roofDome.centerM = [27, 19]),
    (a) => (a.levels[0].rooms[0].portals = []),
  ] as ((a: typeof raw) => void)[]
).entries())
  test("reject invalid fixture " + i, () => {
    const a = structuredClone(raw);
    change(a);
    assert.throws(() => validate(a));
  });
