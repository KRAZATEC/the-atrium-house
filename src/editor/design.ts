import { z } from "zod";
import { Box3, Vector3 } from "three";
import { pieces, type Piece } from "../world/catalogue";
import { plan, s, type Rect } from "../world/plan";
import { record } from "../assets/atelier";
import { box } from "../navigation/capsule";
export const models = [
  "armchair",
  "chair",
  "settee",
  "recliner",
  "bench",
  "stool",
  "tea",
  "table",
  "desk",
  "nightstand",
  "books",
  "records",
  "linen",
  "storage",
  "bottles",
  "bed",
] as const;
const model = z.enum(models);
export const zones = plan.levels.flatMap((l, i) =>
  l.rooms
    .filter((r) => !r.nonWalkable && r.rectM[0] !== s.passengerLiftRectM[0])
    .map((r) => ({ ...r, floor: i, level: l.name, y: l.elevationM })),
);
export const zone = (id: string) => zones.find((r) => r.id === id)!;
export const movable = (p: Piece) =>
  !!zone(p.room) &&
  p.room !== "cinema" &&
  p.y < 0.05 &&
  (!p.verb || p.verb === "sit" || p.verb === "sleep") &&
  model.safeParse(p.model).success;
const original = pieces.filter(movable);
const paint = z
  .string()
  .regex(/^#[\da-f]{6}$/i)
  .or(z.literal("original"));
const item = z
  .object({
    id: z.string().regex(/^[a-z0-9_.-]{1,70}$/),
    room: z.string().refine((v) => !!zone(v)),
    model,
    x: z.number().finite(),
    z: z.number().finite(),
    turn: z.number().int().min(0).max(3),
    scale: z.number().min(0.8).max(1.2),
    body: paint,
    frame: paint,
  })
  .strict();
const scene = z
  .object({
    items: z.array(item).max(120),
    light: z.number().min(0.4).max(1.6),
    warmth: z.enum(["Daylight", "Amber", "Moonlight"]),
  })
  .strict();
const file = z
  .object({
    format: z.literal("atrium.design"),
    version: z.literal(2),
    current: scene,
    scenes: z
      .array(
        z
          .object({ name: z.string().trim().min(1).max(36), value: scene })
          .strict(),
      )
      .max(10),
  })
  .strict();
export type Item = z.infer<typeof item>;
export type Scene = z.infer<typeof scene>;
export type Design = z.infer<typeof file>;
export function initial(): Design {
  return {
    format: "atrium.design",
    version: 2,
    scenes: [],
    current: {
      light: 1,
      warmth: "Daylight",
      items: original.map((p) => ({
        id: p.id,
        room: p.room,
        model: model.parse(p.model),
        x: p.x,
        z: p.z,
        turn: Math.round((p.angle * 2) / Math.PI),
        scale: 1,
        body: "original",
        frame: "original",
      })),
    },
  };
}
export function decodeDesign(raw: string) {
  if (raw.length > 1000000) throw Error("File too large");
  const v = JSON.parse(raw);
  if (v?.format === "atrium.design" && v.version === 1) {
    v.version = 2;
    v.scenes ??= [];
    for (const a of [
      v.current,
      ...v.scenes.map((s: { value: Scene }) => s.value),
    ]) {
      a.warmth ??= "Daylight";
      a.light ??= 1;
      for (const p of a.items) {
        p.frame ??= "original";
        p.body ??= "original";
        p.scale ??= 1;
      }
    }
  }
  return file.parse(v);
}
export function asPiece(a: Item): Piece {
  const [w, h, d] = record(a.model).boundsXYZm.map((v) => v * a.scale),
    r = zone(a.room),
    base = r.y;
  const seat = models.indexOf(a.model) < 6;
  return {
    ...a,
    w,
    h,
    d,
    angle: (a.turn * Math.PI) / 2,
    y: 0.014,
    floor: r.floor,
    verb: seat ? "sit" : a.model === "bed" ? "sleep" : undefined,
    anchor: new Vector3(a.x, base + a.scale, a.z),
    solid: box(a.x, a.z, a.turn % 2 ? d : w, a.turn % 2 ? w : d, h, base),
  };
}
function reserved([x, z, w, d]: Rect) {
  return box(x + w / 2, z + d / 2, w, d, 20, -5);
}
export const reserves = [
  s.vehicleShaftRectM,
  s.passengerLiftRectM,
  s.hiddenStairReserveM,
  s.roofStairReserveM,
].map(reserved);
const base = initial().current.items;
const transform = (p: Item) =>
  [p.id, p.room, p.model, p.x, p.z, p.turn, p.scale].join("/");
export const shape = (v: Scene) => v.items.map(transform).join("|");
export function validate(v: Scene, fixed: Box3[]) {
  const ids = new Set<string>(),
    parts = v.items.map(asPiece);
  for (const [i, a] of v.items.entries()) {
    const r = zone(a.room),
      b = parts[i].solid;
    if (ids.has(a.id)) throw Error("Duplicate object ID");
    ids.add(a.id);
    if (!base.some((t) => t.id === a.id) && !/^new-[a-f0-9-]+$/.test(a.id))
      throw Error("Reserved object ID");
    if (base.some((t) => transform(t) === transform(a))) continue;
    const [x, z, w, d] = r.rectM;
    if (
      b.min.x < x + 0.23 ||
      b.max.x > x + w - 0.23 ||
      b.min.z < z + 0.23 ||
      b.max.z > z + d - 0.23
    )
      throw Error("Keep furniture inside the room");
    const keep = b.clone().expandByScalar(0.69);
    if (
      reserves.some(
        (q, j) =>
          (j === 1 ||
            (j === 0 && r.floor < 2) ||
            (j === 2 && r.floor < 2) ||
            (j === 3 && r.floor >= 2)) &&
          keep.intersectsBox(q),
      )
    )
      throw Error("Keep the stair or lift clear");
    for (const p of plan.levels[r.floor].rooms.flatMap((t) => t.portals)) {
      const [u, k] = p.centerM;
      if (b.intersectsBox(box(u, k, p.widthM + 2.3, p.widthM + 2.3, 4, r.y)))
        throw Error("Keep the doorway clear");
    }
    if (r.openDeck && b.intersectsBox(reserved([11.05, 4.05, 14.9, 14.9])))
      throw Error("Keep the gallery clear");
    if (
      fixed.some(
        (t) =>
          !t.isEmpty() &&
          t.max.y > r.y + 0.02 &&
          t.min.y < r.y + 1.78 &&
          keep.intersectsBox(t),
      ) ||
      parts.some(
        (p, j) => i !== j && p.floor === r.floor && keep.intersectsBox(p.solid),
      )
    )
      throw Error("Leave 69 cm around furniture and fixtures");
  }
}
export type Command =
  | { type: "put"; item: Item }
  | { type: "remove"; id: string }
  | { type: "scene"; value: Scene }
  | { type: "save"; name: string }
  | { type: "delete"; index: number }
  | { type: "import"; value: Design };
export const key = "atrium.design.v2";
export class Studio {
  doc = initial();
  past: Design[] = [];
  future: Design[] = [];
  warning = "";
  constructor(
    public fixed: Box3[],
    private storage?: Pick<Storage, "getItem" | "setItem">,
  ) {
    try {
      const raw = storage?.getItem(key);
      if (raw) this.doc = this.check(decodeDesign(raw));
    } catch {
      this.storage = undefined;
      this.warning = "Unreadable save preserved. Export to keep edits.";
    }
  }
  check(d: Design) {
    const clean = file.parse(d);
    for (const v of [clean.current, ...clean.scenes.map((a) => a.value)])
      validate(v, this.fixed);
    return clean;
  }
  private write(d: Design) {
    if (this.storage) this.storage.setItem(key, JSON.stringify(d));
    else this.warning ||= "Session only · export to save";
    this.doc = d;
  }
  run(c: Command) {
    let next = structuredClone(this.doc);
    const v = next.current;
    switch (c.type) {
      case "put": {
        const i = v.items.findIndex((t) => t.id === c.item.id);
        v.items[i < 0 ? v.items.length : i] = c.item;
        break;
      }
      case "remove":
        v.items = v.items.filter((t) => t.id !== c.id);
        break;
      case "scene":
        next.current = c.value;
        break;
      case "save":
        if (next.scenes.length >= 10)
          throw Error("Delete a scene before saving another");
        next.scenes.push({ name: c.name, value: v });
        break;
      case "delete":
        next.scenes.splice(c.index, 1);
        break;
      case "import":
        next = c.value;
        break;
    }
    const old = this.doc;
    this.write(this.check(next));
    this.past = [...this.past.slice(-39), old];
    this.future = [];
  }
  undo(redo = false) {
    const from = redo ? this.future : this.past,
      to = redo ? this.past : this.future;
    if (!from.length) return;
    const old = this.doc;
    this.write(from.at(-1)!);
    from.pop();
    to.push(old);
  }
}
