import { writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pieces, custom } from "../src/world/catalogue";
import { record } from "../src/assets/atelier";
const procedural = Object.entries(custom).map(([id, boundsXYZm]) => {
  const [w, h, d] = boundsXYZm;
  const source = "src/world/decor.ts";
  return {
    id,
    category: "fixture",
    filename: source,
    source,
    author: "Atrium House project",
    license: "Original project asset",
    attribution: "None required",
    sha256: createHash("sha256").update(readFileSync(source)).digest("hex"),
    boundsXYZm,
    collision: ["footprint AABB"],
    lods: ["shared procedural batch"],
    materials: "src/assets/materials.ts",
    visibilityBudget: 32,
    fallback: "local geometry",
    anchors: {
      USE: [0, Math.min(h, 1.32), d / 2],
      SEAT: [0, 1.19, 0],
      APPROACH: [0, 0, d / 2 + 0.75],
      CAMERA: [0, 1.62, 1.4],
      COVER: [0, 0, -d / 2],
      HINGE: [-w / 2, 0, d / 2],
    },
  };
});
const instances = pieces.map((p) => ({
  id: p.id,
  room: p.room,
  asset: p.model,
  source: custom[p.model] ? "procedural" : record(p.model).filename,
  verb: p.verb,
  level: p.floor,
  localXYZm: [p.x, p.y, p.z],
  yaw: p.angle,
  boundsWorld: [p.solid.min.toArray(), p.solid.max.toArray()],
  focusWorld: p.anchor.toArray(),
}));
writeFileSync(
  "public/assets/rooms.json",
  JSON.stringify({ procedural, instances }, null, 2) + "\n",
);
console.log(
  procedural.length,
  "fixture types,",
  instances.length,
  "placements",
);
