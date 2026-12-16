import {
  plan,
  s,
  h,
  W,
  D,
  R,
  cx,
  cz,
  edges,
  near,
  fits,
  type Edge,
  type Level,
  type Rect,
  type Point,
} from "./plan";
export const height = plan.coordinates.floorToFloorM,
  slab = 0.24,
  H = height - slab;
export interface Gap {
  id: string;
  offset: number;
  width: number;
  kind: "window" | "door" | "vehicle";
}
export interface Wall extends Edge {
  outside: boolean;
  thickness: number;
  gaps: Gap[];
}
export function derive(l: Level) {
  const walls: Wall[] = [],
    roof = l.id === "roof",
    t = plan.coordinates.interiorWallM,
    ext = plan.coordinates.externalWallM;
  const rooms = l.rooms.map((a) => {
    const [x, z, w, d] = a.rectM;
    return {
      ...a,
      polygon: [
        [x, z],
        [x + w, z],
        [x + w, z + d],
        [x, z + d],
      ] as Point[],
      clear: [w - t, d - t],
    };
  });
  const all = rooms.flatMap((a) => a.portals);
  const minX = Math.min(...rooms.map((a) => a.rectM[0])),
    minZ = Math.min(...rooms.map((a) => a.rectM[1]));
  for (const a of [
    ...rooms,
    ...(roof
      ? []
      : [
          {
            rectM: s.galleryRectM,
            openDeck: false,
            category: "gallery",
            id: "gallery",
            nonWalkable: false,
          },
        ]),
  ])
    if (!a.openDeck)
      for (const e of edges(a.rectM)) {
        const { alongX: ax, fixed: f } = e,
          limit = ax ? D : W,
          margin = ax ? minZ : minX;
        const out = near(f, margin) || near(f, limit - margin);
        if (!roof && !out && near(f, a.rectM[ax ? 1 : 0])) continue;
        const gaps: Gap[] = all
          .filter((p) => fits(e, p))
          .map((p) => ({
            id: p.id,
            offset: p.centerM[ax ? 0 : 1],
            width: p.widthM,
            kind: "door",
          }));
        const v = s.vehiclePortal;
        if (
          l.id === "ground" &&
          out &&
          !ax &&
          near(f, W - margin) &&
          fits({ ...e, fixed: W }, v)
        )
          gaps.push({
            id: v.id,
            offset: v.centerM[1],
            width: v.widthM,
            kind: "vehicle",
          });
        if (
          out &&
          l.id !== "lower" &&
          !a.nonWalkable &&
          a.category !== "service" &&
          e.end - e.start > 3
        ) {
          const lo = gaps.length ? gaps[0].offset - gaps[0].width / 2 : e.end;
          const spans = [
            [e.start, lo],
            ...(gaps.length
              ? [[gaps[0].offset + gaps[0].width / 2, e.end]]
              : []),
          ];
          for (const [u, b] of spans)
            if (b - u > 2)
              gaps.push({
                id: a.id + ".window." + f + "." + u,
                offset: (u + b) / 2,
                width: b - u - Math.min(2.5, (b - u) * 0.26),
                kind: "window",
              });
        }
        const m = ax ? minX : minZ,
          L = ax ? W : D;
        // Horizontal exterior walls own the corners. Interior spans stop at the shell.
        const adjust = (p: number, sign: number) => {
          if (near(p, sign > 0 ? m : L - m))
            return (sign > 0 ? 0 : L) + (out && ax ? 0 : sign * ext);
          if (out) return roof ? p - (sign * t) / 2 : p;
          if (roof) return p + ((ax ? -1 : 1) * sign * t) / 2;
          return p;
        };
        walls.push({
          ...e,
          start: adjust(e.start, 1),
          end: adjust(e.end, -1),
          outside: out,
          thickness: out ? ext : t,
          fixed: out ? (f < limit / 2 ? ext / 2 : limit - ext / 2) : f,
          gaps: gaps.sort((a, b) => a.offset - b.offset),
        });
      }
  // Join T junctions at the continuous wall face, preserving collinear seams.
  if (!roof)
    for (const w of walls.filter((w) => !w.outside)) {
      for (const side of ["start", "end"] as const) {
        const span = walls.find(
          (v) =>
            !v.outside &&
            v.alongX !== w.alongX &&
            near(v.fixed, w[side]) &&
            v.start < w.fixed - 1e-6 &&
            v.end > w.fixed + 1e-6,
        );
        if (span) w[side] += ((side === "start" ? 1 : -1) * t) / 2;
      }
    }
  const reserves: Record<string, Rect> = {};
  if (l.id !== "roof") reserves.lift = s.passengerLiftRectM;
  if (l.elevationM <= 0) {
    reserves.hidden = s.hiddenStairReserveM;
    reserves.vehicle = s.vehicleShaftRectM;
  } else reserves.hatch = s.roofStairReserveM;
  if (l.id === "lower") reserves.basin = s.lowerPoolRectM;
  if (l.id === "ground") reserves.pond = s.groundPondRectM;
  const hole = l.id === "lower" ? null : { cx, cz, R };
  const flight = h.links.find((k) => k.startsWith(l.id + ":"));
  const angle = 0.48,
    step = (Math.PI * 2 - 2 * angle) / h.risersPerFlight;
  const stairs = Array.from(
    { length: flight ? h.risersPerFlight : 0 },
    (_, i) => ({
      start: angle + i * step,
      end: angle + (i + 1) * step,
      y: (i + 1) * h.riseM,
    }),
  );
  return {
    l,
    rooms,
    walls,
    reserves,
    hole,
    stairs,
    bridge: l.id === "upper" ? s.upperBridgeRectM : null,
  };
}
export type Floor = ReturnType<typeof derive>;
// Preserve a full approach aisle on the passenger lift side.
export const galleryPlanters = [
  [12.7, 5.8],
  [12.7, 17.2],
  [24.2, 5.55],
];
export const floors = plan.levels.map(derive);
