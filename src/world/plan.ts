import { z } from "zod";
import raw from "./layout.json";
const n = z.number().finite(),
  positive = n.positive(),
  point = z.tuple([n, n]),
  rect = z.tuple([n, n, positive, positive]),
  id = z.string().min(1);
const opening = z.object({
  id,
  centerM: point,
  widthM: positive,
  access: id.optional(),
});
const room = z.object({
  id,
  name: id,
  category: id,
  rectM: rect,
  openDeck: z.boolean().optional(),
  nonWalkable: z.boolean().optional(),
  portals: opening.extend({ connectsTo: id }).array(),
});
const schema = z.object({
  schemaVersion: z.literal(1),
  units: z.literal("metre"),
  coordinates: z.object({
    houseFootprintM: z.tuple([positive, positive]),
    floorToFloorM: positive,
    externalWallM: positive,
    interiorWallM: positive,
  }),
  site: z.object({
    boundsM: rect,
    frontDoorM: point,
    zonesM: z.object({
      pedestrianPath: rect,
      driveway: rect,
      westGardenWalk: rect,
      reflectionPool: rect,
      courtyard: rect,
      road: rect,
    }),
  }),
  shared: z.object({
    galleryRectM: rect,
    atriumCenterM: point,
    atriumVoidRadiusM: positive,
    galleryMinCardinalClearanceM: positive,
    helicalStair: z.object({
      centerM: point,
      outerRadiusM: positive,
      innerRadiusM: positive,
      risersPerFlight: positive.int(),
      riseM: positive,
      landingsRectM: rect,
      links: id.array(),
    }),
    upperBridgeRectM: rect,
    groundPondRectM: rect,
    lowerPoolRectM: rect,
    vehicleShaftRectM: rect,
    passengerLiftRectM: rect,
    hiddenStairReserveM: rect,
    roofStairReserveM: rect,
    roofDome: z.object({ centerM: point, radiusM: positive }),
    vehiclePortal: opening,
  }),
  levels: z
    .object({ id, name: id, elevationM: n, rooms: room.array().nonempty() })
    .array()
    .length(4),
  verticalConnections: z
    .object({ id, from: id, to: id, requires: id.optional() })
    .array(),
});
export type Rect = z.infer<typeof rect>;
export type Point = z.infer<typeof point>;
export type Room = z.infer<typeof room>;
export type Level = z.infer<typeof schema>["levels"][number];
export const mid = ([x, z, w, d]: Rect): Point => [x + w / 2, z + d / 2];
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg);
}
export function contains([x, z, w, d]: Rect, [a, b, c, e]: Rect) {
  return (
    a >= x - 1e-6 &&
    b >= z - 1e-6 &&
    a + c <= x + w + 1e-6 &&
    b + e <= z + d + 1e-6
  );
}
export function overlap([x, z, w, d]: Rect, [a, b, c, e]: Rect) {
  return (
    Math.min(x + w, a + c) - Math.max(x, a) > 1e-6 &&
    Math.min(z + d, b + e) - Math.max(z, b) > 1e-6
  );
}
export type Edge = {
  alongX: boolean;
  fixed: number;
  start: number;
  end: number;
};
export function edges([x, z, w, d]: Rect): Edge[] {
  return [z, z + d]
    .map((fixed) => ({ alongX: true, fixed, start: x, end: x + w }))
    .concat(
      [x, x + w].map((fixed) => ({
        alongX: false,
        fixed,
        start: z,
        end: z + d,
      })),
    );
}
export function fits(e: Edge, p: { centerM: Point; widthM: number }) {
  const [a, b] = e.alongX ? p.centerM : [p.centerM[1], p.centerM[0]];
  return (
    near(b, e.fixed) && a - p.widthM / 2 >= e.start && a + p.widthM / 2 <= e.end
  );
}
export function validate(input: unknown) {
  const data = schema.parse(input),
    { shared: s, levels, site, coordinates: c } = data;
  const [W, D] = c.houseFootprintM,
    house: Rect = [0, 0, W, D],
    g = s.galleryRectM,
    [x, z] = s.atriumCenterM,
    R = s.atriumVoidRadiusM,
    h = s.helicalStair;
  const ids = new Set<string>(),
    unique = (key: string) => {
      check(!ids.has(key), "Duplicate " + key);
      ids.add(key);
    };
  const graph = new Map<string, Set<string>>();
  function link(a: string, b: string) {
    for (const [u, v] of [
      [a, b],
      [b, a],
    ]) {
      if (!graph.has(u)) graph.set(u, new Set());
      graph.get(u)!.add(v);
    }
  }
  check(contains(site.boundsM, house), "Footprint");
  for (const [key, r] of Object.entries(site.zonesM))
    if (key !== "road")
      check(contains(site.boundsM, r) && !overlap(house, r), key);
  for (const r of [
    g,
    s.upperBridgeRectM,
    s.groundPondRectM,
    s.lowerPoolRectM,
    h.landingsRectM,
    s.vehicleShaftRectM,
    s.passengerLiftRectM,
    s.hiddenStairReserveM,
    s.roofStairReserveM,
  ])
    check(contains(house, r), "Reserve bounds");
  for (const r of [
    s.upperBridgeRectM,
    s.groundPondRectM,
    s.lowerPoolRectM,
    h.landingsRectM,
  ])
    check(contains(g, r), "Gallery bounds");
  check(
    Math.min(x - g[0], z - g[1], g[0] + g[2] - x, g[1] + g[3] - z) >=
      R + s.galleryMinCardinalClearanceM - 1e-6,
    "Gallery clearance",
  );
  check(
    h.innerRadiusM < h.outerRadiusM &&
      near(h.riseM * h.risersPerFlight, c.floorToFloorM) &&
      Math.hypot(h.centerM[0] - x, h.centerM[1] - z) + h.outerRadiusM < R,
    "Helix fit",
  );
  const [dx, dz] = s.roofDome.centerM,
    r = s.roofDome.radiusM,
    dome: Rect = [dx - r, dz - r, 2 * r, 2 * r];
  check(!overlap(s.roofStairReserveM, dome), "Hatch intersects dome");
  const expected = ["lower", "ground", "upper", "roof"];
  for (const [i, l] of levels.entries()) {
    unique(l.id);
    check(
      l.id === expected[i] && near(l.elevationM, (i - 1) * c.floorToFloorM),
      "Level datum",
    );
    const gallery = l.id + ":gallery";
    for (const [j, a] of l.rooms.entries()) {
      unique(a.id);
      check(
        contains(house, a.rectM) &&
          !overlap(g, a.rectM) &&
          !l.rooms.slice(0, j).some((b) => overlap(b.rectM, a.rectM)),
        "Zone " + a.id,
      );
      if (a.openDeck) {
        check(
          edges(g).some((e) =>
            edges(a.rectM).some(
              (f) =>
                e.alongX === f.alongX &&
                near(e.fixed, f.fixed) &&
                Math.min(e.end, f.end) > Math.max(e.start, f.start),
            ),
          ),
          "Deck",
        );
        link(a.id, gallery);
      }
      for (const p of a.portals) {
        unique(p.id);
        const target =
          p.connectsTo === "gallery"
            ? g
            : l.rooms.find((b) => b.id === p.connectsTo)?.rectM;
        check(
          edges(a.rectM).some(
            (e) =>
              fits(e, p) &&
              (target
                ? edges(target).some((f) => e.alongX === f.alongX && fits(f, p))
                : p.connectsTo === "exterior" &&
                  e.alongX &&
                  near(p.centerM[0], site.frontDoorM[0]) &&
                  near(p.centerM[1], site.frontDoorM[1])),
          ),
          "Portal " + p.id,
        );
        link(a.id, p.connectsTo === "gallery" ? gallery : p.connectsTo);
      }
    }
    for (const reserve of (i < 3 ? [s.passengerLiftRectM] : []).concat(
      i < 2
        ? [s.hiddenStairReserveM, s.vehicleShaftRectM]
        : [s.roofStairReserveM],
      i === 3 ? [dome] : [],
    ))
      check(
        l.rooms.some((a) => contains(a.rectM, reserve)),
        "Uncontained reserve",
      );
  }
  const v = s.vehiclePortal;
  unique(v.id);
  check(
    fits(edges(house)[3], v) &&
      fits(edges(site.zonesM.driveway)[2], v) &&
      fits({ ...edges(s.vehicleShaftRectM)[3], fixed: W }, v),
    "Vehicle portal",
  );
  for (const flight of h.links) {
    const [from, to] = flight.split(":");
    check(
      data.verticalConnections.some(
        (v) => v.id === "passengerLift" && v.from === from && v.to === to,
      ),
      "Missing lift link",
    );
  }
  for (const [kind, reserve] of [
    ["hiddenStair", s.hiddenStairReserveM],
    ["roofStair", s.roofStairReserveM],
  ] as const) {
    const connection = data.verticalConnections.find((v) => v.id === kind);
    check(connection, "Missing " + kind);
    for (const key of [connection.from, connection.to]) {
      const [floor, room] = key.split(":");
      check(
        levels
          .find((l) => l.id === floor)
          ?.rooms.some((a) => a.id === room && contains(a.rectM, reserve)),
        kind + " endpoint",
      );
    }
  }
  check(
    data.verticalConnections.length === 2 * h.links.length + 2,
    "Vertical link count",
  );
  const endpoint = (key: string, kind: string) => {
    const [level, name] = key.split(":"),
      l = levels.find((l) => l.id === level);
    check(
      l && (!name || l.rooms.some((a) => a.id === name)),
      "Invalid link " + key,
    );
    return (
      name ??
      (kind === "passengerLift"
        ? l.rooms.find((a) => contains(a.rectM, s.passengerLiftRectM))!.id
        : level + ":gallery")
    );
  };
  for (const v of data.verticalConnections) {
    unique([v.id, v.from, v.to].join("/"));
    check(
      ["helix", "hiddenStair", "roofStair", "passengerLift"].includes(v.id) &&
        Math.abs(
          expected.indexOf(v.from.split(":")[0]) -
            expected.indexOf(v.to.split(":")[0]),
        ) === 1,
      "Link type or span",
    );
    link(endpoint(v.from, v.id), endpoint(v.to, v.id));
  }
  for (const key of h.links)
    check(
      data.verticalConnections.some(
        (v) => v.id === "helix" && v.from + ":" + v.to === key,
      ),
      "Missing flight",
    );
  const reached = new Set(["exterior"]);
  for (const key of reached)
    for (const next of graph.get(key) ?? []) reached.add(next);
  for (const l of levels)
    for (const a of l.rooms)
      check(a.nonWalkable || reached.has(a.id), "Unreachable " + a.id);
  return { ...data, graph, reached };
}
export const plan = validate(raw),
  s = plan.shared,
  h = s.helicalStair;
export const [W, D] = plan.coordinates.houseFootprintM,
  [cx, cz] = s.atriumCenterM,
  R = s.atriumVoidRadiusM;
