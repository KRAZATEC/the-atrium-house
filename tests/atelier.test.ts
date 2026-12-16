import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Mesh, Vector3, Group } from "three";
import { library, batch } from "../src/assets/atelier";
test("Blender meshes match records, colors and anchors, with independent proxies", async () => {
  const data = readFileSync("public/assets/atelier.glb");
  const sha = createHash("sha256").update(data).digest("hex");
  const file = await new GLTFLoader().parseAsync(
    Uint8Array.from(data).buffer,
    "",
  );
  const root = new Group();
  batch(
    root,
    library.map((a) => ({ model: a.id, x: 0, y: 0, z: 0, angle: 0 })),
    Promise.reject(Error("offline")),
    () => {},
  );
  assert.equal(root.children.length, library.length);
  for (const a of library) {
    assert.equal(a.sha256, sha);
    assert.equal(Object.keys(a.anchors!).length, 6);
    const mesh = file.scene.getObjectByName(a.id) as Mesh;
    assert.ok(mesh?.geometry.hasAttribute("color"), a.id);
    mesh.geometry.computeBoundingBox();
    assert.ok(
      mesh.geometry
        .boundingBox!.getSize(new Vector3())
        .distanceTo(new Vector3(...a.boundsXYZm)) < 0.001,
      a.id,
    );
  }
});
