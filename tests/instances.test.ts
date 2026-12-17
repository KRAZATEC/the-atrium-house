import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { instanceFilter } from "../src/app/instances";
test("instance clipping retains intersecting geometry and restores shadow casters in source order", () => {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial(),
    4,
  );
  const poses = [-3, -1.49, 0, 3];
  poses.forEach((x, i) =>
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 0, 0)),
  );
  const clip = instanceFilter(mesh),
    original = mesh.instanceMatrix.array.slice();
  const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4());
  clip(frustum);
  assert.equal(mesh.count, 2);
  assert.deepEqual(
    mesh.instanceMatrix.array.slice(0, 32),
    original.slice(16, 48),
  );
  clip(
    new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().makeTranslation(-3, 0, 0),
    ),
  );
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.array[12], 3);
  clip();
  assert.equal(mesh.count, 4);
  assert.deepEqual(mesh.instanceMatrix.array, original);
});
