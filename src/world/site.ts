import { galleryPlanters } from "./structure";
import * as T from "three";
import { Batch, extrude } from "./mesh";
import { basin } from "./building";
import { plan, s, W, D, mid, type Rect } from "./plan";
type Plant = [number, number, number, number];
export function planting(
  b: Batch,
  x: number,
  y: number,
  z: number,
  size: number,
) {
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = size * (i % 4) * 0.12;
    b.add(
      i % 3 === 0 ? "lime" : i % 2 ? "deep" : "leaf",
      new T.IcosahedronGeometry(1, 0)
        .scale(size * 0.126, size * (0.45 + (i % 5) * 0.045), size * 0.065)
        .rotateX(0.3 + i * 0.075)
        .rotateY(a)
        .translate(x + r * Math.sin(a), y + size * 0.32, z + r * Math.cos(a)),
    );
  }
}
export function site() {
  const b = new Batch(),
    plants: Plant[] = [],
    {
      boundsM: [x, z, w, d],
      zonesM: q,
    } = plan.site;
  const loop = ([a, c, u, v]: Rect) => [
    new T.Vector2(a, -c),
    new T.Vector2(a + u, -c),
    new T.Vector2(a + u, -c - v),
    new T.Vector2(a, -c - v),
  ];
  const shape = new T.Shape(loop([x, z, w, d]));
  shape.holes.push(new T.Path(loop([0, 0, W, D]).reverse()));
  b.add("grass", extrude(shape, -0.12, 0.27));
  b.add("soil", extrude(shape, -0.39, 0.68));
  b.pad("road", q.road, -0.06, 1.01);
  b.pad("road", q.driveway, 0, 0.15);
  b.pad("stone", q.westGardenWalk, -0.035, 0.12);
  b.pad("paving", q.courtyard, -0.03, 0.12);
  const [u, v, a, c] = q.pedestrianPath;
  for (let i = 0; i < 7; i++)
    b.pad("stone", [u, v + (i * c) / 7, a, c / 7 - 0.042], -0.012, 0.14);
  b.pad("paving", [u + a, 27.65, W - u - a, 1.17], -0.05, 0.1);
  basin(b, q.reflectionPool, -0.02);
  let seed = 835;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function border(X: number, Z: number, n: number, dx: number, dz: number) {
    for (let i = 0; i < n; i++) {
      const px = X + dx * i,
        pz = Z + dz * i;
      planting(b, px, -0.12, pz, 0.66 + rand() * 0.86);
      if (i % 6 === 1)
        plants.push([
          px === -1.15 ? -3.85 : px,
          -0.13,
          pz === -3 ? -3.8 : pz,
          Math.min(
            0.86 + rand() * 0.56,
            pz > 23 ? Math.max(0.38, (pz - 22.96) / 2.55) : 1.24,
          ),
        ]);
      if (i % 3 === 0)
        b.add(
          "deep",
          new T.DodecahedronGeometry(0.46 + rand() * 0.53, 1)
            .scale(1.1, 0.87, 1)
            .translate(px, 0.2, pz),
        );
    }
  }
  border(-3, -3, 54, 0.8, 0);
  border(-1.15, 0, 29, 0, 0.8);
  border(39.8, 0, 19, 0, 0.8);
  border(-3, 25, 6, 0.74, 0);
  border(13.4, 24, 5, 0, 0.8);
  border(20.26, 24, 4, 0, 0.8);
  border(35.65, 23.8, 5, 0, 0.82);
  for (let j = 0; j < 40; j++) {
    const X = 0.4 + j * 0.91;
    if (X > 14 && X < 20) continue;
    planting(b, X, -0.1, 23.38, 0.42 + rand() * 0.5);
  }
  for (const [X, Z] of [
    [-0.8, 27.4],
    [8, 27.9],
    [29, 26.9],
    [36, 27],
  ])
    plants.push([X, -0.12, Z, 0.78]);
  for (const X of [u - 0.16, u + a + 0.16])
    for (const Z of [24, 26, 28]) {
      b.box("bronze", X, 0.16, Z, 0.15, 0.55, 0.15);
      b.box("glow", X, 0.46, Z, 0.148, 0.13, 0.148);
    }
  const [X, Z] = mid(q.driveway);
  for (const sign of [-1, 1])
    b.box("trim", X + sign * 1.38, 0.008, Z + 0.83, 0.052, 0.012, 10.4);
  return { group: b.finish("Site"), plants };
}
export function garden(roof: boolean) {
  const b = new Batch(),
    plants: Plant[] = [];
  if (roof) {
    for (const [x, z, w, d] of [
      [1, 1, 1.5, 20],
      [3, 1, 7, 1.5],
      [34.3, 1, 1.6, 12],
      [26, 1, 8, 1.5],
      [4, 20, 6, 1.5],
    ]) {
      b.pad("stone", [x, z, w, d], 0.42, 0.415);
      b.pad("soil", [x + 0.1, z + 0.1, w - 0.2, d - 0.2], 0.44, 0.03);
      for (let i = 0.75; i < Math.max(w, d); i += 0.83) {
        const X = x + (w > d ? i : 0.75),
          Z = z + (w > d ? 0.75 : i);
        planting(b, X, 0.45, Z, 1.25);
        if (i === 0.75 || Math.abs(i - 9) < 0.2)
          plants.push([X, 0.45, Z, 0.48]);
      }
    }
  } else {
    const [x, z] = mid(s.groundPondRectM);
    plants.push([x, 0.24, z, 0.46]);
    for (let i = 0; i < 10; i++)
      planting(
        b,
        x + 0.5 * Math.sin(i * 2.4),
        0.2,
        z + 0.5 * Math.cos(i * 2.4),
        0.68,
      );
    for (const [X, Z] of galleryPlanters) {
      b.pole("trim", X, Z, 0, 0.38, 0.59);
      planting(b, X, 0.6, Z, 1.45);
    }
  }
  return { group: b.finish("Garden"), plants };
}
export async function populate(groups: { group: T.Group; plants: Plant[] }[]) {
  try {
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const { scene } = await new GLTFLoader().loadAsync(
      import.meta.env.VITE_PALM ||
        import.meta.env.BASE_URL + "assets/areca.glb",
    );
    scene.updateMatrixWorld();
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.material.side = T.DoubleSide;
      const colors: Record<string, number> = {
        palm_0: 0x795136,
        palm_1: 0x936d50,
        palm_2: 0x254c22,
        palm_3: 0x46692a,
        palm_4: 0x749333,
      };
      o.material.color.setHex(colors[o.material.name] ?? 0x3b6024);
      o.material.roughness = 0.86;
      for (const { group, plants } of groups) {
        const mesh = new T.InstancedMesh(o.geometry, o.material, plants.length);
        plants.forEach(([x, y, z, k], i) =>
          mesh.setMatrixAt(
            i,
            new T.Matrix4()
              .makeRotationY(i * 2.4)
              .scale(new T.Vector3(k, k, k))
              .setPosition(x, y, z)
              .multiply(o.matrixWorld),
          ),
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    });
    return "areca";
  } catch {
    for (const { group, plants } of groups) {
      const b = new Batch();
      for (const [x, y, z, k] of plants) planting(b, x, y, z, k * 2.7);
      group.add(b.finish("Fallback"));
    }
    return "shrubs";
  }
}
