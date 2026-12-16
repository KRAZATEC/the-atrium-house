import test from "node:test";
import assert from "node:assert/strict";
import { Store, decode } from "../src/state/project";
import { Sessions, type Action } from "../src/interactions/actions";
import { box } from "../src/navigation/capsule";
import { Vector3 as V } from "three";
test("material edit, undo, save, migrate and reload", () => {
  let raw: string | null = null;
  const mem = {
    getItem: () => raw,
    setItem: (_: string, v: string) => {
      raw = v;
    },
  };
  const a = new Store(mem);
  a.material();
  a.material();
  a.material(true);
  assert.equal(a.state.finish, "Lagoon");
  assert.ok(a.save());
  assert.deepEqual(new Store(mem).state, a.state);
  assert.equal(decode('{"version":1,"finish":"Clay"}').finish, "Clay");
  raw = "incomplete";
  assert.equal(new Store(mem).save(), false);
  assert.equal(raw, "incomplete");
});
test("reserve, sweep rejection, occlusion, rollback and commit", () => {
  let value = 0,
    saves = 0;
  const a: Action = {
    kind: "openClose",
    id: "door",
    labels: ["open", "close"],
    anchor: new V(0, 1, 0),
    swept: box(0, 0, 1, 1),
    blockers: [],
    render: (v) => (value = v),
  };
  const session = new Sessions([a], new Store(), () => saves++);
  const p = new V(0, 1, 2);
  assert.equal(
    session.nearest(p, new V(0, 0, -1), [box(0, 1, 1, 0.2)]),
    undefined,
  );
  assert.ok(!session.start(a, new V()));
  assert.ok(session.start(a, p));
  assert.ok(!session.start(a, p));
  session.tick(0.2);
  assert.ok(value > 0 && value < 1);
  session.cancel();
  assert.equal(value, 0);
  assert.equal(saves, 0);
  session.start(a, p);
  session.tick(1);
  assert.equal(value, 1);
  assert.equal(saves, 1);
});
