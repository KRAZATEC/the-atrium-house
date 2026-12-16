import { Vector3 as V } from "three";
import { record, type Instance } from "../assets/atelier";
import { plan, s } from "./plan";
import { box } from "../navigation/capsule";
export const verbs = {
  sit: ["Sit", "Stand"],
  sleep: ["Recline", "Stand"],
  film: ["Cinema · start screening", "End screening"],
  logs: ["Read security log", "Dismiss log"],
  drawer: ["Open clue drawer", "Close drawer"],
  music: ["Play record", "Stop record"],
  print: ["Start 3D print", "Reset printer"],
  guide: ["Read dock guide", "Close guide"],
  vehicle: ["Send car to grade", "Return car below"],
  carDoor: ["Open car door", "Close car door"],
  wine: ["Inspect vintage", "Return bottle"],
  panel: ["Read lift panel", "Dismiss panel"],
  fire: ["Light fireplace", "Extinguish"],
  steam: ["Start steam", "Stop steam"],
  water: ["Fill bath", "Drain bath"],
  coffee: ["Brew espresso", "Clear cup"],
  open: ["Open storage", "Close storage"],
  lamp: ["Illuminate", "Dim lights"],
  read: ["Read field notes", "Return book"],
  style: ["Change outfit", "Restore outfit"],
  plant: ["Water planter", "Drain planter"],
  blind: ["Close blinds", "Raise blinds"],
  shower: ["Start shower", "Stop shower"],
  work: ["Power on workstation", "Shut down"],
  note: ["Play piano", "Play next phrase"],
  paint: ["Paint landscape", "Clear canvas"],
  sky: ["Read star chart", "Fold chart"],
  dome: ["Open dome", "Close dome"],
  zoom: ["View telescope", "Leave telescope"],
  photo: ["Frame view", "Release view"],
  garden: ["Garden lights on", "Garden lights off"],
  pool: ["Light basin", "Dim basin"],
} as const;
export type Verb = keyof typeof verbs;
type Item = [string, number, number, Verb?, number?, number?];
const rooms: Record<string, Item[]> = {
  cinema: [["screen", 6, 1.05, "film"]],
  safe: [
    ["monitor", 18.5, 1.1, "logs"],
    ["bench", 14, 1.3, "sit"],
    ["storage", 23.6, 1],
    ["nightstand", 21.2, 1.4, "drawer"],
  ],
  maker: [
    ["desk", 3, 12.5],
    ["printer", 6, 12.5, "print"],
    ["monitor", 9.1, 12.5, "work"],
    ["robot", 9.8, 20.3, "guide"],
    ["storage", 6, 21.96, undefined, 2],
  ],
  vinyl: [
    ["bar", 31, 2.92],
    ["records", 31, 0.97],
    ["records", 32.7, 0.97],
    ["jukebox", 27.5, 1.06, "music"],
    ["settee", 34.95, 5.45, "sit", 3],
    ["bottles", 29.3, 0.97],
  ],
  wine: [
    ["table", 31.2, 11.45],
    ["chair", 31.2, 12.56, "sit", 2],
    ["barrel", 35, 9],
    ["barrel", 35, 10.15],
  ],
  garage: [
    ["post", 30.3, 16.6, "vehicle"],
    ["post", 30.3, 20.94, "carDoor"],
    ["storage", 27.3, 22, undefined, 2],
  ],
  service: [
    ["monitor", 20.7, 21.92, "panel", 2],
    ["storage", 13.38, 21.96, undefined, 2],
    ["storage", 15.1, 21.96, undefined, 2],
  ],
  living: [
    ["firebox", 1.05, 5.9, "fire", 1],
    ["armchair", 2.28, 8.95, "sit"],
    ["armchair", 3.6, 8.95, "sit"],
  ],
  library: [
    ["armchair", 7, 15.56, "sit"],
    ["tea", 8.24, 15.8],
    ["ladder", 3.95, 12.96],
  ],
  spa: [
    ["bench", 14, 1.35, "sit"],
    ["linen", 23.35, 1],
    ["tub", 20.7, 1.64, "water"],
    ["post", 16, 1.21, "steam"],
  ],
  kitchen: [
    ["espresso", 29.4, 1.31, "coffee", 0, 1.01],
    ["storage", 35.98, 5.1, "open", 3],
  ],
  dining: [
    ["table", 31, 11.55, "lamp"],
    ["desk", 35.8, 11.5, undefined, 3],
  ],
  greenhouse: [
    ["hammock", 27.98, 21.42, "sit", 2],
    ["tea", 28, 20.11],
    ["planter", 29.98, 16.74, "plant"],
  ],
  foyer: [
    ["storage", 21.73, 21.36, "style", 3],
    ["wc", 20.29, 22.02, undefined, 2],
    ["partition", 19.68, 21.87],
    ["divider", 20.04, 21.21],
  ],
  bedroom: [
    ["bed", 5.9, 2.16, "sleep"],
    ["armchair", 8.7, 8.7, "sit"],
    ["shade", 1, 6, "blind", 1],
    ["desk", 5, 10.68, undefined, 2],
  ],
  wardrobe: [
    ["linen", 2.58, 12.17, "open"],
    ["vanity", 8.04, 14.17, "style"],
    ["tub", 9.85, 12.65, "water"],
    ["stall", 2, 20.9, "shower"],
    ["wc", 5, 21.53],
  ],
  studio: [
    ["monitor", 18.5, 1.26, "work"],
    ["chair", 18.5, 2.38, "sit", 2],
    ["nightstand", 20.2, 1.31, "lamp"],
    ["records", 13.5, 1],
  ],
  guest: [
    ["bed", 31, 2.16, "sleep"],
    ["bench", 35.7, 4, "sit", 3],
    ["desk", 27.63, 1.26],
    ["storage", 34.5, 7.13, "open", 2],
  ],
  art: [
    ["piano", 28, 8.5, "note"],
    ["canvas", 32.1, 8.54, "paint"],
    ["armchair", 34.5, 13.98, "sit", 2],
    ["bench", 28, 9.6, "sit", 2],
  ],
  skybridge: [
    ["settee", 19.84, 21.68, "sit", 2],
    ["post", 15, 21.45, "photo"],
    ["books", 12.49, 20.41, undefined, 1],
  ],
  observatory_lobby: [
    ["chart", 33.18, 16, "sky"],
    ["storage", 35, 21.9, undefined, 2],
  ],
  observatory: [
    ["scope", ...s.roofDome.centerM, "zoom"],
    ["post", 31.37, 17.48, "dome"],
    ["recliner", 34.85, 21.3, "sit", 2],
    ["chart", 35.86, 17.61, "sky", 3],
  ],
  terrace_w: [
    ["bench", 4, 9.3, "sit", 1],
    ["post", 4, 11, "garden"],
  ],
  terrace_n: [
    ["settee", 18.5, 1.65, "sit"],
    ["tea", 18.5, 2.9],
  ],
  terrace_e: [
    ["bench", 32, 7.7, "sit", 3],
    ["post", 32, 9.4, "garden"],
  ],
  terrace_s: [
    ["recliner", 17.5, 21.29, "sit", 2],
    ["recliner", 19, 21.29, "sit", 2],
    ["post", 15, 21.5, "garden"],
  ],
  lower_pool: [["post", 14.22, 11.5, "pool"]],
  site: [
    ["post", 18.64, 24.82, "garden"],
    ["post", 15.45, 25.26, "photo"],
  ],
};
for (let j = 0; j < 3; j++)
  for (const x of [3.18, 4.5, 7.5, 8.82])
    rooms.cinema.push(["recliner", x, 4.58 + j * 2.34, "sit", 2, j * 0.13]);
for (let j = -2; j <= 2; j++) {
  rooms.vinyl.push(["stool", 31 + j * 0.86, 3.86, "sit", 2]);
  rooms.wine.push(["bottles", 30.3 + j * 1.68, 8.23, "wine"]);
  rooms.library.push(
    ["books", 6 + j * 1.68, 12.07, "read"],
    ...(j > -1 ? [["books", 6 + j * 1.68, 21.99, undefined, 2] as Item] : []),
  );
}
for (const x of [5.9, 31])
  for (const a of [-1, 1])
    rooms[x === 31 ? "guest" : "bedroom"].push([
      "nightstand",
      x + a * 1.59,
      1.56,
      "lamp",
    ]);
for (const a of [-1, 1]) {
  for (const i of [-1, 0, 1])
    rooms.dining.push([
      "chair",
      31 + i * 1.09,
      11.55 + a * 1.13,
      "sit",
      a === 1 ? 2 : 0,
    ]);
  rooms.dining.push(["chair", 31 + a * 2.14, 11.55, "sit", a === 1 ? 3 : 1]);
}
for (let j = 0; j < 4; j++)
  rooms.greenhouse.push(["planter", 30.01, 17.88 + j * 1.12]);
for (const x of [29.49, 30.68, 31.87])
  rooms.kitchen.push(["stool", x, 5.95, "sit", 2]);
export const custom: Record<string, number[]> = {
  hammock: [2.06, 0.82, 0.77],
  partition: [0.1, 2.94, 1.3],
  divider: [0.82, 2.94, 0.09],
  screen: [7.2, 2.8, 0.22],
  monitor: [2, 1.7, 0.8],
  printer: [1.56, 1.64, 0.9],
  robot: [0.62, 0.77, 0.62],
  jukebox: [0.94, 1.52, 0.6],
  barrel: [0.9, 1, 0.9],
  post: [0.4, 1.18, 0.4],
  firebox: [2.7, 1.3, 0.44],
  tub: [2.3, 0.72, 1.33],
  espresso: [0.55, 0.58, 0.52],
  ladder: [0.56, 2.3, 0.19],
  planter: [0.83, 1.1, 0.84],
  shade: [3, 2.7, 0.18],
  vanity: [1.85, 2, 0.64],
  stall: [1.6, 2.38, 1.54],
  wc: [0.7, 0.83, 0.78],
  canvas: [1.62, 2, 0.54],
  chart: [1.96, 2, 0.32],
};
export interface Piece extends Instance {
  id: string;
  room: string;
  floor: number;
  verb?: Verb;
  w: number;
  h: number;
  d: number;
  anchor: V;
  solid: ReturnType<typeof box>;
}
export const pieces: Piece[] = Object.entries(rooms).flatMap(([room, rows]) => {
  const floor =
    room === "site"
      ? 1
      : room === "lower_pool"
        ? 0
        : plan.levels.findIndex((l) => l.rooms.some((a) => a.id === room));
  return rows.map(([model, x, z, verb, q = 0, y = 0], i) => {
    const r = custom[model] ? undefined : record(model);
    const [w, h, d] = custom[model] ?? r!.boundsXYZm,
      angle = (q * Math.PI) / 2,
      base = plan.levels[floor].elevationM + y;
    const solid = box(x, z, q % 2 ? d : w, q % 2 ? w : d, h, base);
    const anchor = new V(...(r?.anchors?.USE ?? [0, Math.min(h, 1.32), d / 2]))
      .applyAxisAngle(new V(0, 1, 0), angle)
      .add(new V(x, base, z));
    if (model === "table" && verb === "lamp") anchor.set(x, base + 2.2, z);
    if (verb === "sit" || verb === "sleep") anchor.set(x, base + 1, z);
    return {
      room,
      id: room + "." + model + "." + i,
      model,
      floor,
      x,
      z,
      y: y + 0.014,
      angle,
      verb,
      w,
      h,
      d,
      solid,
      anchor,
    };
  });
});
