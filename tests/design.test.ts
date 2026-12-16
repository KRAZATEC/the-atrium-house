import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Studio,
  initial,
  decodeDesign,
  asPiece,
  shape,
} from "../src/editor/design";
const a = {
  ...initial().current.items[0],
  id: "new-1",
  model: "chair" as const,
  room: "library",
  x: 5,
  z: 15,
};
test("move, material edit, snapshot restore and history", () => {
  const s = new Studio([]);
  s.run({ type: "put", item: a });
  const before = shape(s.doc.current);
  s.run({ type: "save", name: "Oak" });
  s.run({ type: "put", item: { ...a, body: "#ab34fc" } });
  assert.equal(shape(s.doc.current), before);
  s.run({ type: "remove", id: a.id });
  s.undo();
  assert.equal(s.doc.current.items.at(-1)?.body, "#ab34fc");
  s.undo(true);
  s.run({ type: "scene", value: s.doc.scenes[0].value });
  assert.equal(shape(s.doc.current), before);
  assert.deepEqual(decodeDesign(JSON.stringify(s.doc)), s.doc);
});
test("reject collisions, portal, hidden stair, invalid scale and bad import atomically", () => {
  const s = new Studio([]);
  s.run({ type: "put", item: a });
  const old = s.doc;
  for (const change of [
    { x: 2, z: 20 },
    { x: 11, z: 16.5 },
    { scale: 4 },
    { room: "lift_l" },
    {},
  ])
    assert.throws(() =>
      s.run({ type: "put", item: { ...a, id: "new-2", ...change } }),
    );
  assert.throws(() =>
    s.run({
      type: "import",
      value: { ...old, current: { ...old.current, items: [a, a] } },
    }),
  );
  assert.equal(s.doc, old);
  assert.equal(asPiece({ ...a, x: 4 }).anchor.x, 4);
});
test("migrate design v1 and preserve unreadable storage", () => {
  const d = initial();
  const v = decodeDesign(
    JSON.stringify({
      ...d,
      version: 1,
      current: { items: [{ ...a, frame: undefined }] },
    }),
  );
  assert.equal(v.current.items[0].frame, "original");
  let raw = "broken";
  const e = new Studio([], {
    getItem: () => raw,
    setItem: (_, v) => (raw = v),
  });
  e.run({ type: "save", name: "Local" });
  assert.equal(raw, "broken");
});
