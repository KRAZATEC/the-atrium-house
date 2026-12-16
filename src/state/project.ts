import { z } from "zod";
export const finishes = ["Linen", "Lagoon", "Clay"] as const;
export const schema = z.object({
  version: z.literal(2),
  definition: z.literal(1),
  finish: z.enum(finishes),
  volume: z.number().min(0).max(1).optional(),
  flags: z.record(z.boolean()),
  savedAt: z.number(),
});
export type Project = z.infer<typeof schema>;
export const saveKey = "atrium.slice.v2";
export function decode(raw: string): Project {
  const a = JSON.parse(raw);
  return schema.parse(
    a.version === 1
      ? { ...a, version: 2, definition: 1, savedAt: 0, flags: a.flags ?? {} }
      : a,
  );
}
export class Store {
  state: Project = {
    version: 2,
    definition: 1,
    finish: "Linen",
    flags: {},
    savedAt: 0,
  };
  history: Project["finish"][] = [];
  readonlyMode = false;
  constructor(private storage?: Pick<Storage, "getItem" | "setItem">) {
    try {
      const raw = storage?.getItem(saveKey);
      if (raw !== null && raw !== undefined) this.state = decode(raw);
    } catch {
      this.readonlyMode = true;
    }
  }
  save() {
    if (!this.storage || this.readonlyMode) return false;
    try {
      const next = { ...this.state, savedAt: Date.now() };
      this.storage.setItem(saveKey, JSON.stringify(schema.parse(next)));
      this.state = next;
      return true;
    } catch {
      return false;
    }
  }
  material(undo = false) {
    const prev = this.state.finish;
    if (undo && !this.history.length) return false;
    if (!undo) this.history.push(prev);
    this.state.finish = undo
      ? this.history.pop()!
      : finishes[(finishes.indexOf(prev) + 1) % finishes.length];
    return true;
  }
}
