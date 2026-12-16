import * as T from "three";
import { assets, proxy } from "../assets/atelier";
import { actionFor } from "../world/rooms";
import { shadows } from "../world/decor";
import type { Sessions } from "../interactions/actions";
import { Studio, asPiece, shape, type Item } from "./design";
export function layer(
  roots: T.Group[],
  solids: T.Box3[],
  sessions: Sessions,
  storage: Storage | undefined,
  invalidate: () => void,
  draw: () => void,
) {
  const studio = new Studio(
    [
      ...solids.map((b) => b.clone()),
      ...sessions.actions.flatMap((a) => (a.swept ? [a.swept.clone()] : [])),
    ],
    storage,
  );
  const groups = roots.map((root) => {
    const group = new T.Group();
    root.add(group);
    return group;
  });
  const start = solids.length,
    actionStart = sessions.actions.length;
  let last = "",
    loaded = new Map<string, T.BufferGeometry>();
  const ghost = new T.Mesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.43,
      depthTest: false,
    }),
  );
  ghost.renderOrder = 100;
  ghost.visible = false;
  roots[0].parent!.add(ghost);
  const silhouette = new T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.76,
      depthTest: false,
    }),
  );
  silhouette.visible = false;
  silhouette.renderOrder = 101;
  roots[0].parent!.add(silhouette);
  function preview(a?: Item, bad = false, draft = false) {
    silhouette.visible = false;
    if (a && loaded.has(a.model)) {
      silhouette.visible = draft;
      silhouette.geometry = loaded.get(a.model)!;
      silhouette.position.set(a.x, asPiece(a).solid.min.y + 0.014, a.z);
      silhouette.scale.setScalar(Math.max(0.01, a.scale));
      silhouette.rotation.y = (a.turn * Math.PI) / 2;
      silhouette.material.color.set(
        bad ? "#dc3927" : a.body === "original" ? "#17785d" : a.body,
      );
    }
    ghost.material.opacity = draft ? 0.27 : 0.15;
    ghost.visible = !!a;
    if (a) {
      const p = asPiece(a);
      p.solid.getSize(ghost.scale);
      p.solid.getCenter(ghost.position);
      ghost.material.color.set(bad ? 0xff4931 : 0x45dbab);
    }
    draw();
  }
  function sync() {
    const scene = studio.doc.current;
    const items = scene.items,
      parts = items.map(asPiece);
    if (shape(scene) !== last || !last) {
      solids.splice(start, solids.length - start, ...parts.map((p) => p.solid));
      sessions.actions.splice(actionStart);
      for (const [i, p] of parts.entries())
        if (p.verb) {
          const a = actionFor(p, () => {});
          if (a.seat)
            a.seat.y =
              p.solid.min.y + (a.seat.y - p.solid.min.y) * items[i].scale;
          a.designVerb = p.verb as "sleep" | "sit";
          sessions.actions.push(a);
        }
      invalidate();
      last = shape(scene);
    }
    for (const [floor, g] of groups.entries()) {
      g.traverse((o) => {
        if (o instanceof T.Mesh) {
          if (o instanceof T.InstancedMesh) o.dispose();
          if (!o.userData.shared) o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      g.clear();
      const batches = new Map<string, Item[]>();
      for (const a of items.filter((_, i) => parts[i].floor === floor)) {
        const key = [a.model, a.body, a.frame].join();
        if (!batches.has(key)) batches.set(key, []);
        batches.get(key)!.push(a);
      }
      for (const list of batches.values()) {
        const a = list[0],
          source = loaded.get(a.model);
        const tinted = a.body !== "original" || a.frame !== "original";
        const geo = source
          ? tinted
            ? source.clone()
            : source
          : proxy(a.model);
        const colors = geo.getAttribute("color");
        if (colors && tinted) {
          const rgb = new T.Color();
          for (let j = 0; j < colors.count; j++) {
            rgb.fromBufferAttribute(colors, j);
            const swatch =
              rgb.r + rgb.g + rgb.b < 0.23 || rgb.r > rgb.g * 2.2
                ? a.frame
                : a.body;
            if (swatch !== "original") {
              rgb.set(swatch);
              colors.setXYZ(j, rgb.r, rgb.g, rgb.b);
            }
          }
        }
        const m = new T.InstancedMesh(
          geo,
          new T.MeshStandardMaterial({
            vertexColors: !!colors,
            color: colors
              ? 0xffffff
              : a.body === "original"
                ? 0x95674b
                : a.body,
            roughness: 0.72,
          }),
          list.length,
        );
        m.userData.shared = geo === source;
        m.userData.ids = list.map((t) => t.id);
        list.forEach((t, i) =>
          m.setMatrixAt(
            i,
            new T.Matrix4()
              .makeRotationY((t.turn * Math.PI) / 2)
              .scale(new T.Vector3().setScalar(t.scale))
              .setPosition(t.x, 0.014, t.z),
          ),
        );
        m.receiveShadow = m.castShadow = true;
        if (source) {
          const center = new T.Vector3();
          for (const t of list) center.add(new T.Vector3(t.x, 0, t.z));
          center.divideScalar(list.length);
          const distant = new T.InstancedMesh(
            proxy(a.model),
            new T.MeshStandardMaterial({
              color: a.body === "original" ? 0x906648 : a.body,
            }),
            list.length,
          );
          distant.instanceMatrix = m.instanceMatrix;
          distant.userData.ids = m.userData.ids;
          const lod = new T.LOD();
          lod.position.copy(center);
          m.position.copy(center).negate();
          distant.position.copy(m.position);
          lod.addLevel(m, 0);
          lod.addLevel(distant, 25, 0.1);
          g.add(lod);
        } else g.add(m);
      }
      shadows(
        g,
        parts.filter((p) => p.floor === floor),
      );
    }
    draw();
  }
  sync();
  assets()
    .then((v) => {
      loaded = v;
      sync();
    })
    .catch(() => {});
  return { studio, sync, preview, groups };
}
