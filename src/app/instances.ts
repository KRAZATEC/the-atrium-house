import * as T from "three";

// Static plant matrices are in their garden's local coordinate system.
// Clip complete bounding boxes, never individual leaves or visible detail.
export function instanceFilter(mesh: T.InstancedMesh) {
  const source = (mesh.instanceMatrix.array as Float32Array).slice();
  const box = mesh.geometry;
  if (!box.boundingBox) box.computeBoundingBox();
  const matrix = new T.Matrix4();
  const bounds = Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix);
    return box.boundingBox!.clone().applyMatrix4(matrix).expandByScalar(0.001);
  });
  mesh.computeBoundingSphere();
  const indices = bounds.map((_, i) => i);
  return (frustum?: T.Frustum) => {
    let count = 0,
      dirty = false;
    for (let i = 0; i < bounds.length; i++) {
      if (frustum && !frustum.intersectsBox(bounds[i])) continue;
      if (indices[count] !== i) {
        mesh.instanceMatrix.array.set(
          source.subarray(i * 16, i * 16 + 16),
          count * 16,
        );
        indices[count] = i;
        dirty = true;
      }
      count++;
    }
    mesh.count = count;
    if (dirty) mesh.instanceMatrix.needsUpdate = true;
  };
}

export function gardenVisibility(gardens: T.Group[]) {
  const view = new T.Matrix4(),
    frustum = new T.Frustum();
  const filters = new WeakMap<
    T.InstancedMesh,
    ReturnType<typeof instanceFilter>
  >();
  return (camera: T.Camera, shadowPass: boolean) => {
    camera.updateMatrixWorld();
    for (const group of gardens) {
      group.updateWorldMatrix(true, false);
      view
        .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(group.matrixWorld);
      frustum.setFromProjectionMatrix(view);
      for (const mesh of group.children) {
        if (!(mesh instanceof T.InstancedMesh)) continue;
        let filter = filters.get(mesh);
        if (!filter) {
          filter = instanceFilter(mesh);
          filters.set(mesh, filter);
        }
        filter(shadowPass ? undefined : frustum);
      }
    }
  };
}
