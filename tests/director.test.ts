import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyDevices,
  capture,
  devices,
  blank,
  presets,
  schema,
} from "../src/environment/state";
import { Sessions } from "../src/interactions/actions";
import { Store } from "../src/state/project";
import { Vector3 } from "three";
import { Walker, box } from "../src/navigation/capsule";
test("camera locations are rechecked after furniture moves", () => {
  const w = new Walker([]);
  assert.ok(safe(locations[1], w));
  w.solids.push(box(17, 20, 0.8, 0.8, 1));
  assert.ok(!safe(locations[1], w));
});
import { locations, clear, between, safe } from "../src/camera/path";
test("preset switching shares actions, refuses conflicts and rejects arbitrary devices", () => {
  const values = new Map();
  const s = new Sessions(
    devices.map((d) => ({
      id: d.id,
      kind: "light",
      labels: ["on", "off"],
      anchor: new Vector3(),
      blockers: [],
      render: (v) => values.set(d.id, v),
    })),
    new Store(),
    () => {},
  );
  for (const m of presets) {
    applyDevices(s, m);
    assert.deepEqual(capture(s, m), m);
    for (const d of devices) assert.equal(values.get(d.id), +m.switches[d.id]);
  }
  s.start(s.actions[0], new Vector3());
  assert.throws(() => applyDevices(s, presets[1]));
  const raw = structuredClone(blank());
  raw.settings.switches["foyer.entry"] = true;
  assert.equal(schema.safeParse(raw).success, false);
});
test("tour checks entire route, floor and shortest camera turn", () => {
  const a = { ...locations[1], yaw: 3 },
    b = { ...locations[2], yaw: -3 };
  assert.ok(clear(a, b, { valid: () => true }));
  assert.ok(!clear(a, b, { valid: (p) => Math.abs(p.z - 19) > 0.1 }));
  assert.ok(!clear(a, locations[3], { valid: () => true }));
  assert.ok(Math.abs(between(a, b, 0.5).yaw - Math.PI) < 1e-6);
  assert.deepEqual(between(a, b, 1).feet, b.feet);
});
test("timeline schema protects lens, duration and count", () => {
  const shot = {
    ...locations[0],
    mix: presets[0],
    seconds: 4,
    transition: "Glide",
  };
  const data = { ...blank(), shots: [shot] };
  assert.deepEqual(schema.parse(JSON.parse(JSON.stringify(data))), data);
  for (const change of [{ lens: 0 }, { seconds: 200 }, { pitch: 4 }])
    assert.throws(() =>
      schema.parse({ ...data, shots: [{ ...shot, ...change }] }),
    );
});
