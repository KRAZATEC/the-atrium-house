import { Batch } from "./mesh";
import { type Link } from "../navigation/links";
import { height } from "./structure";
import { Vector3 as V } from "three";
export function flight(batch: Batch, l: Link, top: boolean) {
  const { x, z, w, d, mid, turn, run, a, b } = l;
  if (!top) {
    const n = 10,
      depth = run / n;
    for (let i = 0; i < n; i++)
      for (const side of [0, 1]) {
        const y = ((side ? 2 * n - i : i + 1) * height) / (2 * n);
        batch.box(
          "oak",
          side ? b : a,
          y - 0.09,
          z + depth * (i + 0.5),
          w / 2 - 0.025,
          0.18,
          depth,
        );
        batch.box(
          "gold",
          side ? b : a,
          y - 0.013,
          z + depth * (i + (side ? 0.975 : 0.025)),
          w / 2 - 0.04,
          0.024,
          0.013,
        );
      }
    batch.box("oak", mid, height / 2 - 0.1, turn + 0.55, w, 0.2, 1.1);
    for (const X of [x, x + w, mid])
      batch.box(
        "teak",
        X,
        height / 2,
        z + (X === mid ? run : d) / 2,
        0.08,
        height,
        X === mid ? run : d,
      );
    batch.box("stone", mid, height / 2, z + d, w, height, 0.09);
    batch.box("stone", b, height / 2, z, w / 2, height, 0.085);
    for (const [X, low, high] of [
      [x + 0.09, 0, height / 2],
      [x + w - 0.09, height, height / 2],
    ]) {
      batch.beam(
        "gold",
        new V(X, low + 0.88, z),
        new V(X, high + 0.88, turn),
        0.038,
      );
    }
  } else {
    const tall = l.id === "library",
      H = tall ? 3.05 : 1.06;
    for (const X of [x, x + w])
      batch.box(tall ? "teak" : "glass", X, H / 2, z + d / 2, 0.075, H, d);
    batch.box(tall ? "teak" : "glass", mid, H / 2, z + d, w, H, 0.075);
    batch.box("teak", a, H / 2, z, w / 2, H, 0.08);
    for (const X of [x, x + w])
      batch.box("gold", X, H, z + d / 2, 0.09, 0.06, d);
    batch.box("gold", mid, H, z + d, w, 0.06, 0.09);
    if (tall) batch.box("teak", b, 2.78, z, w / 2, 0.54, 0.09);
  }
}
