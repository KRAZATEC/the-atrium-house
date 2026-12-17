import { z } from "zod";
import { pieces } from "../world/catalogue";
import type { Sessions } from "../interactions/actions";
import { plan } from "../world/plan";
const types: Record<string, string> = {
  film: "Projection",
  music: "Turntable",
  fire: "Fireplace",
  lamp: "Lamp",
  pool: "Pool lights",
  garden: "Garden lights",
  steam: "Steam",
  work: "Workstation",
  blind: "Blinds",
  dome: "Dome",
  shower: "Shower",
  water: "Bath",
};
export const devices = [
  { id: "lounge.light", name: "Living · Lamp", type: "lamp" },
  { id: "lounge.screen", name: "Living · TV", type: "tv" },
  ...pieces
    .filter((p) => p.verb && types[p.verb])
    .map((p) => ({
      id: p.id,
      name:
        (plan.levels[p.floor].rooms.find((a) => a.id === p.room)?.name ??
          (p.room === "site" ? "Entrance" : "Atrium")) +
        " · " +
        types[p.verb!] +
        (p.verb === "lamp"
          ? " " + (p.x < 6 || (p.x > 25 && p.x < 31) ? "W" : "E")
          : ""),
      type: p.verb! as string,
    })),
];
const n = z.number().finite(),
  title = z.string().trim().min(1).max(42);
const mix = z
  .object({
    name: title,
    hour: n.min(0).max(23.99),
    rain: n.min(0).max(1),
    light: n.min(0).max(2),
    ambience: n.min(0).max(1),
    switches: z
      .record(z.boolean())
      .refine(
        (v) =>
          Object.keys(v).length === devices.length &&
          devices.every((d) => Object.hasOwn(v, d.id)),
      ),
  })
  .strict();
export type Mix = z.infer<typeof mix>;
function preset(
  name: string,
  hour: number,
  rain: number,
  light: number,
  ambience: number,
  ...on: string[]
): Mix {
  return {
    name,
    hour,
    rain,
    light,
    ambience,
    switches: Object.fromEntries(
      devices.map((d) => [d.id, on.includes(d.type)]),
    ),
  };
}
export const presets = [
  preset("Daylight", 12, 0, 0.55, 0.32),
  preset("Golden Hour", 17.5, 0, 0.92, 0.47, "garden", "pool"),
  preset("Rainy Midnight", 0, 1, 1.4, 0.78, "lamp", "fire", "garden", "pool"),
  preset("Cinema", 21, 0, 0.25, 0.15, "film", "pool"),
  preset("Stargazing", 23, 0, 0.12, 0.24, "dome"),
];
export const dark = (hour: number) => hour < 6 || hour >= 18.5;
export function capture(s: Sessions, settings: Mix): Mix {
  return {
    ...settings,
    switches: Object.fromEntries(
      devices.map((d) => [d.id, !!s.store.state.flags[d.id]]),
    ),
  };
}
export function applyDevices(s: Sessions, settings: Mix) {
  if (s.active || s.seated) throw Error("Finish the current action first");
  const next = mix.parse(settings);
  const jobs = devices
    .map((d) => {
      const a = s.actions.find((t) => t.id === d.id);
      if (!a) throw Error("Device unavailable");
      return { a, value: next.switches[a.id], old: s.on(a) };
    })
    .filter((j) => j.old !== j.value);
  try {
    for (const j of jobs) j.a.render(+j.value);
  } catch (error) {
    for (const j of jobs) j.a.render(+j.old);
    throw error;
  }
  for (const j of jobs) s.store.state.flags[j.a.id] = j.value;
}
const pose = z
  .object({
    name: title,
    feet: z.tuple([n.min(0).max(37), n.min(-3.3).max(6.6), n.min(0).max(29)]),
    yaw: n,
    pitch: n.min(-1.55).max(1.55),
    lens: n.min(18).max(95),
  })
  .strict();
export type Pose = z.infer<typeof pose>;
const shot = pose.extend({
  mix,
  seconds: n.min(1).max(20),
  transition: z.enum(["Glide", "Fade", "Cut"]),
});
export type Shot = z.infer<typeof shot>;
export const schema = z
  .object({
    format: z.literal("atrium.director"),
    version: z.literal(1),
    settings: mix,
    scenes: z.array(mix).max(16),
    shots: z.array(shot).max(32),
    marks: z.array(pose).max(32),
    visited: z.array(title).max(64),
  })
  .strict();
export type Book = z.infer<typeof schema>;
export const blank = (night = false): Book => ({
  format: "atrium.director",
  version: 1,
  settings: {
    ...presets[0],
    hour: night ? 22 : 12,
    name: night ? "Night" : "Daylight",
  },
  shots: [],
  scenes: [],
  marks: [],
  visited: [],
});
export const key = "atrium.director.v1";
export function loadBook(night: boolean) {
  try {
    const raw = localStorage.getItem(key);
    return {
      data: raw ? schema.parse(JSON.parse(raw)) : blank(night),
      locked: false,
    };
  } catch {
    return { data: blank(night), locked: true };
  }
}
