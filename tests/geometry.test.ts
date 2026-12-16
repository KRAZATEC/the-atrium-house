import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { floors } from "../src/world/structure";
import { build, plate } from "../src/world/building";
import { cx, cz, h, near, mid } from "../src/world/plan";
const V = T.Vector3;
const below = (x: number, z: number) =>
  new T.Raycaster(new V(x, 5, z), new V(0, -1, 0));
for (const f of floors)
  test(f.l.id + " geometry", () => {
    const { base, shell, rooms, ramp } = build(f);
    const slab = new T.Mesh(
      plate(f),
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
    );
    assert.equal(below(cx, cz).intersectObject(slab).length === 0, !!f.hole);
    assert.ok(below(cx + 4.55, cz).intersectObject(slab).length);
    assert.equal(
      below(cx + 4.4, cz).intersectObject(slab).length === 0,
      !!f.hole,
    );
    const gaps = f.walls.flatMap((e) => e.gaps);
    for (const p of f.rooms.flatMap((a) => a.portals))
      assert.equal(gaps.filter((g) => g.id === p.id).length, 1, p.id);
    for (const e of f.walls)
      for (const gap of e.gaps) {
        const a = e.alongX,
          dir = new V(a ? 0 : 1, 0, a ? 1 : 0);
        for (const k of [-0.36, 0, 0.36]) {
          const u = gap.offset + k * gap.width;
          const origin = new V(
            a ? u : e.fixed,
            1.4,
            a ? e.fixed : u,
          ).addScaledVector(dir, -0.31);
          const hits = new T.Raycaster(origin, dir, 0, 0.62).intersectObjects([
            rooms,
            shell,
          ]);
          if (gap.kind !== "window") assert.equal(hits.length, 0, gap.id);
          else
            assert.ok(
              hits.some((hit) => hit.object.name === "glass"),
              gap.id,
            );
        }
      }
    if (f.l.id !== "roof") {
      const [lx, lz, lw] = h.landingsRectM;
      for (let x = lx + 0.02; x < lx + lw + 0.32; x += 0.08) {
        const hits = below(x, lz + h.landingsRectM[3] / 2).intersectObject(
          base,
        );
        assert.ok(
          hits.some((hit) => near(hit.point.y, 0)),
          "landing continuity " + x,
        );
      }
    }
    if (f.stairs.length) {
      assert.equal(f.stairs.length, 19);
      assert.ok(
        near(
          f.stairs.at(-1)!.y + f.l.elevationM,
          floors[floors.indexOf(f) + 1].l.elevationM,
        ),
      );
      assert.equal(ramp.attributes.position.count, 114);
      for (const { start, end, y } of f.stairs) {
        const a = (start + end) / 2;
        const hits = below(
          h.centerM[0] + 1.1 * Math.cos(a),
          h.centerM[1] + 1.1 * Math.sin(a),
        ).intersectObject(base);
        assert.ok(
          hits.some((hit) => near(hit.point.y, y)),
          String(y),
        );
      }
    }
    if (f.bridge)
      assert.ok(
        below(...mid(f.bridge))
          .intersectObject(base)
          .some((x) => x.object.name === "deck"),
      );
    for (const group of [base, shell, rooms])
      for (const child of group.children) {
        const geo = (child as T.Mesh).geometry;
        geo.computeBoundingSphere();
        assert.ok(Number.isFinite(geo.boundingSphere!.radius));
      }
  });
