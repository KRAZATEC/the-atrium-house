import * as T from "three";
import { mat } from "../assets/materials";

// r180 evaluates the full direct-light BRDF even when attenuation is exactly
// zero. Restrict the branch to the point-light loop (no texture derivatives).
export function prepareRender() {
  const chunk = T.ShaderChunk.lights_fragment_begin;
  const point = chunk.indexOf("getPointLightInfo(");
  const direct = chunk.indexOf("RE_Direct(", point);
  const end = chunk.indexOf(";", direct);
  if (point < 0 || direct < 0 || end < 0) return;
  const guarded =
    chunk.slice(0, direct) +
    "if(directLight.visible){" +
    chunk.slice(direct, end + 1) +
    "}" +
    chunk.slice(end + 1);
  for (const m of Object.values(mat)) {
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_fragment_begin>",
        guarded.replace(
          "directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap",
          "directLight.visible && receiveShadow && dot(geometryNormal,directLight.direction)>0.0 ) ? getShadow( directionalShadowMap",
        ),
      );
    };
  }
}
