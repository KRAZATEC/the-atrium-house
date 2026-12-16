import * as T from "three";
import records from "../../public/assets/manifest.json";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const library = records.filter((a) => a.filename === "atelier.glb");
export function record(id: string) {
  const a = library.find((v) => v.id === id);
  if (!a) throw Error("Missing asset " + id);
  return a;
}
export interface Instance {
  model: string;
  x: number;
  z: number;
  y: number;
  angle: number;
}
export function proxy(id: string) {
  const [w, h, d] = record(id).boundsXYZm;
  const volumes: T.BufferGeometry[] = [];
  function box(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) {
    volumes.push(new T.BoxGeometry(a, b, c).translate(x, y, z));
  }
  if (
    ["recliner", "armchair", "chair", "settee", "bed", "bench"].includes(id)
  ) {
    box(0, h * 0.24, 0, w, h * 0.48, d);
    box(0, h * 0.74, -d * 0.4, w, h * 0.52, d * 0.2);
  } else if (["table", "desk", "tea", "scope", "stool"].includes(id)) {
    box(0, h * 0.88, 0, w, h * 0.24, d);
    box(0, h * 0.38, 0, w * 0.32, h * 0.76, d * 0.45);
  } else {
    box(0, h * 0.46, 0, w, h * 0.92, d);
    box(0, h * 0.96, 0, w * 0.98, h * 0.08, d * 0.98);
  }
  return mergeGeometries(volumes);
}
let cache: Promise<Map<string, T.BufferGeometry>> | undefined;
export async function assets() {
  return (cache ??= (async () => {
    const { GLTFLoader } = await import(
      "three/examples/jsm/loaders/GLTFLoader.js"
    );
    const file = await new GLTFLoader().loadAsync(
      import.meta.env.VITE_ATELIER || import.meta.env.BASE_URL+"assets/atelier.glb",
    );
    const models = new Map<string, T.BufferGeometry>();
    file.scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        const g: T.BufferGeometry = o.geometry;
        g.computeBoundingBox();
        const center = g.boundingBox!.getCenter(new T.Vector3());
        g.translate(-center.x, -g.boundingBox!.min.y, -center.z);
        models.set(o.name, g);
      }
    });
    return models;
  })());
}
export function batch(
  root: T.Group,
  items: Instance[],
  loaded: Promise<Map<string, T.BufferGeometry>>,
  draw: () => void,
) {
  const groups = new Map<string, Instance[]>();
  for (const item of items) {
    if (!groups.has(item.model)) groups.set(item.model, []);
    groups.get(item.model)!.push(item);
  }
  for (const [key, list] of groups) {
    const low = proxy(key),
      mat = new T.MeshStandardMaterial({
        color: ["bed", "armchair", "chair", "scope"].includes(key)
          ? 0xd3c1a3
          : 0x784730,
      });
    const m = new T.InstancedMesh(low, mat, list.length);
    const loc = new T.Vector3();
    list.forEach((p, i) => {
      m.setMatrixAt(
        i,
        new T.Matrix4().makeRotationY(p.angle).setPosition(p.x, p.y, p.z),
      );
      loc.add(new T.Vector3(p.x, p.y, p.z));
    });
    loc.divideScalar(list.length);
    m.name = key;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    loaded
      .then((models) => {
        const g = models.get(key);
        if (!g) return;
        const detail = new T.MeshStandardMaterial({
          vertexColors: g.hasAttribute("color"),
          roughness: 0.65,
        });
        const lod = new T.LOD();
        lod.position.copy(loc);
        m.position.copy(loc).negate();
        const hi = new T.InstancedMesh(g, detail, list.length);
        hi.instanceMatrix = m.instanceMatrix;
        hi.position.copy(m.position);
        hi.castShadow = hi.receiveShadow = true;
        lod.addLevel(hi, 0);
        lod.addLevel(m, 25, 0.1);
        root.add(lod);
        draw();
      })
      .catch(() => {
        /* The interactive low-detail instance remains mounted. */
      });
  }
}
