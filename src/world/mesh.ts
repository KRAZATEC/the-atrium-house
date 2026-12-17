import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mat, type Finish } from "../assets/materials";
// Closed batches can reject rear faces during a normal exterior pass.
const closedMaterials = new Map<T.Material, T.Material>();
export function updateClosedMaterials(cutaway: boolean) {
  for (const [source, m] of closedMaterials) {
    if (
      !(source instanceof T.MeshStandardMaterial) ||
      !(m instanceof T.MeshStandardMaterial)
    )
      continue;
    const side = cutaway ? T.DoubleSide : T.FrontSide;
    if (m.side !== side) {
      m.side = side;
      m.needsUpdate = true;
    }
    m.emissiveIntensity = source.emissiveIntensity;
  }
}
function closed(source: T.Material) {
  let m = closedMaterials.get(source);
  if (!m) {
    m = source.clone();
    m.side = T.FrontSide;
    m.shadowSide = T.DoubleSide;
    m.onBeforeCompile = (...args) => source.onBeforeCompile(...args);
    closedMaterials.set(source, m);
  }
  return m;
}
import { mid, type Rect } from "./plan";
export class Batch {
  parts = new Map<Finish, T.BufferGeometry[]>();
  add(k: Finish, geo: T.BufferGeometry) {
    // Preserve shared vertices and original triangle order. Three's merge
    // requires uniform indexing, including for extruded non-indexed shapes.
    const g = geo;
    if (!g.index)
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    const { position: p, normal: n, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const horizontal = Math.abs(n.getY(i)) > 0.7;
      uv.setXY(
        i,
        (Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)) / 3,
        (horizontal ? p.getZ(i) : p.getY(i)) / 3,
      );
    }
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k)!.push(g);
  }
  box(
    k: Finish,
    x: number,
    y: number,
    z: number,
    w: number,
    b: number,
    d: number,
    angle = 0,
  ) {
    if (Math.min(w, b, d) < 0.00001) return;
    this.add(k, new T.BoxGeometry(w, b, d).rotateY(angle).translate(x, y, z));
  }
  pad(k: Finish, r: Rect, top: number, depth: number) {
    const [x, z] = mid(r);
    this.box(k, x, top - depth / 2, z, r[2], depth, r[3]);
  }
  pole(k: Finish, x: number, z: number, y: number, r: number, b: number) {
    this.add(k, new T.CylinderGeometry(r, r, b, 32).translate(x, y + b / 2, z));
  }
  beam(k: Finish, a: T.Vector3, b: T.Vector3, r: number) {
    const d = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5);
    this.add(
      k,
      new T.CylinderGeometry(r, r, d.length(), 8)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            d.normalize(),
          ),
        )
        .translate(m.x, m.y, m.z),
    );
  }
  finish(name: string) {
    const group = new T.Group();
    group.name = name;
    for (const [k, geos] of this.parts) {
      const single =
        !mat[k].transparent &&
        [
          "Structure",
          "Facade",
          "Partitions",
          "Site",
          "Garden",
          "Interior",
        ].includes(name);
      const mesh = new T.Mesh(
        mergeGeometries(geos),
        single ? closed(mat[k]) : mat[k],
      );
      mesh.name = k;
      mesh.receiveShadow = true;
      mesh.castShadow = !mat[k].transparent && k !== "glow";
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}
export function extrude(
  shape: T.Shape,
  top: number,
  depth: number,
  curveSegments = 64,
) {
  return new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, top - depth, 0);
}
export function sector(
  x: number,
  z: number,
  r: number,
  R: number,
  start: number,
  end: number,
) {
  const a = new T.Shape();
  a.absarc(x, -z, R, -start, -end, true);
  a.absarc(x, -z, r, -end, -start, false);
  a.closePath();
  return a;
}
