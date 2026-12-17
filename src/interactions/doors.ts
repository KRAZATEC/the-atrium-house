import { Box3, Group, Mesh, BoxGeometry, Vector3 as V } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mat } from "../assets/materials";
import { floors } from "../world/structure";
import { box } from "../navigation/capsule";
import type { Action } from "./actions";
export const powered = new Map([
  ["foyer.entry", "slide"],
  ["living.gallery", "swing"],
]);
export function doors(root: Group, solids: Box3[]) {
  const actions: Action[] = [];
  for (const wall of floors[1].walls)
    for (const g of wall.gaps) {
      const type = powered.get(g.id);
      if (!type) continue;
      const slide = type === "slide",
        span = g.width / 2;
      const x = wall.alongX ? g.offset : wall.fixed,
        z = wall.alongX ? wall.fixed : g.offset;
      const parts = [-1, 1].map((sign) => {
        const pivot = new Group();
        root.add(pivot);
        const block = new Box3();
        solids.push(block);
        const panel = (
          key: keyof typeof mat,
          u: number,
          y: number,
          w: number,
          h: number,
          d: number,
          side = 0,
        ) => {
          const m = new Mesh(new BoxGeometry(w, h, d), mat[key]);
          m.position.set(u, y, side);
          m.castShadow = key !== "glass";
          if (slide) m.renderOrder = -20000;
          pivot.add(m);
        };
        const dir = slide ? sign : -sign;
        panel(
          slide ? "teak" : "glass",
          (dir * span) / 2,
          1.25,
          span - 0.04,
          2.46,
          0.055,
        );
        for (const u of [0.035, span - 0.035])
          panel("bronze", dir * u, 1.25, 0.07, 2.48, 0.09);
        for (const y of [0.06, 2.44])
          panel("bronze", (dir * span) / 2, y, span, 0.1, 0.09);
        if (slide)
          for (let j = 1; j < 10; j++)
            panel("oak", (sign * j * span) / 10, 1.24, 0.025, 2.31, 0.065);
        for (const k of [-1, 1])
          panel(
            "gold",
            dir * (slide ? 0.13 : span - 0.13),
            1.21,
            0.042,
            0.85,
            0.05,
            k * 0.075,
          );
        // Keep every part's original UVs, normals and pivot space.
        const groups = new Map<keyof typeof mat, Mesh[]>();
        for (const child of pivot.children) {
          const mesh = child as Mesh;
          const k = (Object.keys(mat) as (keyof typeof mat)[]).find(
            (n) => mat[n] === mesh.material,
          )!;
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k)!.push(mesh);
        }
        for (const group of groups.values()) {
          if (group.length < 2) continue;
          const merged = new Mesh(
            mergeGeometries(
              group.map((m) =>
                m.geometry.translate(m.position.x, m.position.y, m.position.z),
              ),
            ),
            group[0].material,
          );
          merged.castShadow = group[0].castShadow;
          merged.renderOrder = -20000;
          pivot.remove(...group);
          pivot.add(merged);
        }
        return { pivot, block, sign };
      });
      actions.push({
        id: g.id,
        kind: "openClose",
        labels: slide
          ? ["Slide entrance open", "Close entrance"]
          : ["Open lounge doors", "Close lounge doors"],
        anchor: new V(x, 1.35, z),
        blockers: parts.map((p) => p.block),
        swept: slide
          ? box(x, z, g.width * 2, 0.24)
          : box(x - span / 2, z, span + 0.24, g.width + 0.18),
        render: (t) => {
          for (const { pivot, block, sign } of parts) {
            pivot.position.set(
              slide ? x + sign * t * (span + 0.04) : x,
              0,
              slide ? z : z + sign * span,
            );
            pivot.rotation.y = 0;
            // Leaf starts along the inward Z direction and swings toward the room.
            if (!slide)
              pivot.rotation.y = -Math.PI / 2 + (sign * t * Math.PI) / 2;
            block.setFromObject(pivot, true);
          }
        },
      });
    }
  return actions;
}
