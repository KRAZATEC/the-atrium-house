import { pieces } from "../src/world/catalogue";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 as V, Group, MeshBasicMaterial } from "three";
import { build } from "../src/world/building";
import { furnish } from "../src/world/slice";
import { floors } from "../src/world/structure";
import { mid, s } from "../src/world/plan";
import { Walker, walls } from "../src/navigation/capsule";
import { datum, links, hub } from "../src/navigation/links";
import { Transit, liftStop, liftCall } from "../src/navigation/transit";
import { Router } from "../src/navigation/route";
import { Store } from "../src/state/project";
const models = floors.map((f) => ({ ...build(f), f }));
function setup() {
  const solids = walls(models),
    w = new Walker(solids);
  const { actions } = furnish(new Group(), solids, {
    material: new MeshBasicMaterial(),
    set: () => {},
    frame: () => {},
    playing: false,
  });
  for (const action of actions) action.render(+(action.kind === "openClose"));
  solids.push(...pieces.map((a) => a.solid));
  const state = new Transit(solids, new Store(), () => {});
  const router = new Router(w, state);
  function follow(path: V[] | null) {
    assert.ok(path, "no route at " + w.feet.toArray());
    for (const p of path) {
      w.move(p.x - w.feet.x, p.z - w.feet.z);
      assert.ok(
        Math.hypot(p.x - w.feet.x, p.z - w.feet.z) < 0.001,
        w.feet.toArray() + " blocked before " + p.toArray(),
      );
    }
  }
  function go(p: V) {
    follow(router.route(p));
    assert.ok(p.distanceTo(w.feet) < 0.001, "arrival " + p.toArray());
  }
  function run() {
    for (let n = 0; n < 500 && state.busy; n++) {
      const y = w.feet.y;
      state.tick(w.feet, 0.025);
      assert.ok(Math.abs(w.feet.y - y) < 0.07);
    }
    router.invalidate();
    assert.ok(!state.busy);
  }
  return { w, state, go, follow, router, run };
}
test("walk from approach, unlock bookshelf, traverse secret route and return, secure room and roof hatch", () => {
  const { w, state, go, follow, router, run } = setup();
  const [lib, roof] = links;
  go(new V(17, 0, 20));
  assert.equal(router.route(new V(18.5, datum(0), 2)), null);
  assert.equal(router.route(new V(10, datum(3), 10)), null);
  go(lib.points.at(-1)!);
  assert.ok(state.toggle(w.feet));
  state.tick(w.feet, 0.3);
  assert.ok(state.cancel());
  assert.equal(state.access, 0);
  assert.ok(state.toggle(w.feet));
  run();
  follow(state.route(w.feet));
  assert.equal(w.feet.y, lib.low);
  go(new V(18.5, datum(0), 2));
  go(new V(18.5, datum(0), 3.64));
  assert.ok(state.latch(w.feet));
  router.invalidate();
  assert.equal(router.route(new V(18.5, datum(0), 6)), null);
  assert.ok(state.latch(w.feet));
  router.invalidate();
  go(lib.points[0]);
  follow(state.route(w.feet));
  assert.equal(w.feet.y, 0);
  go(roof.points[0]);
  assert.ok(state.toggle(w.feet));
  run();
  follow(state.route(w.feet));
  assert.equal(w.feet.y, roof.high);
  follow(state.route(w.feet));
  assert.equal(w.feet.y, roof.low);
  go(new V(17, 0, 20));
});
test("all ordinary rooms, terraces and gallery landings with actual furnished blockers", () => {
  const { w, state, go, run, router } = setup();
  go(links[0].points.at(-1)!);
  state.toggle(w.feet);
  run();
  go(links[1].points[0]);
  state.toggle(w.feet);
  run();
  const ids: string[] = [];
  for (const [i, f] of floors.entries()) {
    const y = datum(i),
      base = hub.clone().setY(y);
    go(base);
    for (const r of f.rooms) {
      if (r.nonWalkable || r.rectM[0] === s.passengerLiftRectM[0]) continue;
      const [x, z] = mid(r.rectM);
      const dest = new V(x, y, z);
      if (!w.valid(dest)) {
        const [u, v, a, b] = r.rectM;
        search: for (let dx = 0.85; dx < a; dx += 0.5)
          for (let dz = 0.85; dz < b; dz += 0.5) {
            const q = new V(u + dx, y, v + dz);
            if (w.valid(q)) {
              dest.copy(q);
              break search;
            }
          }
      }
      const route = router.route(dest);
      assert.ok(route, "unreachable " + r.id);
      go(dest);
      go(base);
      ids.push(r.id);
    }
  }
  assert.equal(ids.length, 26);
  console.log("Visited", ids.join(", "));
  go(new V(17, 0, 20));
});
test("lift call, cancel, collision interlocks and six directed rides", () => {
  const { state, go, w, run, router } = setup();
  go(liftCall(0));
  assert.ok(!router.route(liftStop(0)));
  assert.ok(state.request(w.feet, 0));
  run();
  for (const to of [1, 2, 0, 2, 1, 0]) {
    const from = state.car;
    go(liftStop(from));
    assert.ok(state.request(w.feet, to));
    assert.ok(state.cancel());
    assert.equal(state.car, from);
    assert.ok(state.request(w.feet, to));
    state.tick(w.feet, 0.56);
    assert.ok(!state.cancel());
    run();
    assert.equal(state.car, to);
    assert.equal(w.feet.y, datum(to));
    assert.ok(w.valid(w.feet));
    go(liftCall(to));
  }
});
import { actionFor, permitted } from "../src/world/rooms";
import { Sessions } from "../src/interactions/actions";
test("usable focus and route for each content interaction with furnished blockers", () => {
  const { w, state, go, run, router } = setup();
  go(links[0].points.at(-1)!);
  state.toggle(w.feet);
  run();
  go(links[1].points[0]);
  state.toggle(w.feet);
  run();
  const actions = pieces
    .filter((p) => p.verb)
    .map((p) => actionFor(p, () => {}));
  const sessions = new Sessions(actions, new Store(), () => {});
  const failures: string[] = [];
  for (const a of actions) {
    const p = pieces.find((p) => p.id === a.id)!;
    const base = hub.clone().setY(datum(p.floor));
    if (w.feet.y !== base.y) go(base);
    let found = false;
    search: for (const r of [1.55, 1.2, 1.96, 0.92, 2.28])
      for (let j = 0; j < 16; j++) {
        const pos = new V(
          a.anchor.x + r * Math.sin((j * Math.PI) / 8),
          base.y,
          a.anchor.z + r * Math.cos((j * Math.PI) / 8),
        );
        if (!w.valid(pos) || state.call(pos) || state.near(pos) >= 0) continue;
        const eye = pos.clone().add(new V(0, 1.62, 0));
        if (
          sessions.nearest(
            eye,
            a.anchor.clone().sub(eye).normalize(),
            w.solids,
          ) !== a
        )
          continue;
        if (!router.route(pos)) continue;
        go(pos);
        assert.ok(sessions.start(a, pos), a.id);
        sessions.tick(0.1);
        sessions.cancel();
        assert.equal(sessions.on(a), false);
        assert.ok(sessions.start(a, pos));
        sessions.tick(5);
        assert.equal(sessions.on(a), true);
        if (a.kind === "seat") {
          sessions.start(a, pos);
          sessions.tick(1);
        }
        found = true;
        break search;
      }
    if (!found) failures.push(a.id);
  }
  console.log(
    "Content actions tested",
    actions.length,
    "in",
    new Set(pieces.map((p) => p.room)).size,
    "zones",
    failures,
  );
  assert.deepEqual(failures, []);
});
test("garage and dome safety rules", () => {
  assert.ok(permitted("vehicle", (v) => v === "carDoor"));
  assert.ok(permitted("carDoor", (v) => v === "vehicle"));
  assert.ok(permitted("zoom", () => false));
  assert.equal(
    permitted("zoom", (v) => v === "dome"),
    "",
  );
});
