import * as T from "three";
import { s } from "./plan";
// A small local sky model centred on the vertical optical axis.
// Vertex colour carries baked directional shading independent of room presets.
export function target() {
  const view = new T.Group();
  const [x, z] = s.roofDome.centerM;
  view.position.set(x, 30, z);
  view.visible = false;
  const planet = new T.Group();
  planet.rotation.y = 0.38;
  planet.rotation.x = 1.24;
  view.add(planet);
  const body = new T.SphereGeometry(0.64, 112, 140);
  const color = new T.Color(),
    colors: number[] = [],
    normal = new T.Vector3();
  for (let i = 0; i < body.attributes.normal.count; i++) {
    normal.fromBufferAttribute(body.attributes.normal, i);
    const y = normal.y;
    const band =
      Math.sin(y * 23 + 0.3 * Math.sin(6 * y)) +
      0.17 * Math.sin(y * 92) +
      0.13 * Math.sin(y * 315);
    const sun = Math.max(0, normal.dot(new T.Vector3(-0.79, 0.47, 0.38)));
    const lit = 0.045 + 1.36 * Math.pow(sun, 0.58);
    color.set(0xfce0ad).lerp(new T.Color(0xb56f50), 0.27 + 0.24 * band);
    color.lerp(new T.Color(0x658098), Math.pow(Math.abs(y), 5));
    color.multiplyScalar(lit);
    colors.push(color.r, color.g, color.b);
  }
  body.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  planet.add(
    new T.Mesh(
      body,
      new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    ),
  );
  const ring = new T.RingGeometry(0.754, 1.42, 150, 76).rotateX(-Math.PI / 2);
  const bands: number[] = [];
  for (let i = 0; i < ring.attributes.position.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(ring.attributes.position, i);
    const r = v.length();
    let alpha = 0.55 + 0.22 * Math.cos(140 * r) + 0.16 * Math.sin(301 * r);
    if (r < 0.87 || r > 1.37) alpha *= 0.37;
    if (Math.abs(r - 1.18) < 0.024 || Math.abs(r - 1.318) < 0.009) alpha = 0;
    bands.push(0.88, 0.72, 0.55, alpha);
  }
  ring.setAttribute("color", new T.Float32BufferAttribute(bands, 4));
  planet.add(
    new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    ),
  );
  const pts = [];
  for (let j = 0; j < 450; j++)
    pts.push(
      3 * Math.sin(j * 56.13),
      1 + Math.cos(j) * 0.92,
      3 * Math.cos(j * 11.7),
    );
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  view.add(
    new T.Points(g, new T.PointsMaterial({ size: 0.064, color: 0xd6e5ff })),
  );
  return view;
}
