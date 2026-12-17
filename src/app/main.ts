import "./style.css";
import { updateClosedMaterials } from "../world/mesh";
import { gardenVisibility } from "./instances";
import { prepareRender } from "./render";
import { director } from "../camera/director";
import { climate } from "../environment/climate";
import { studioPanel } from "../editor/panel";
import { zone } from "../editor/design";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { cx, cz, plan } from "../world/plan";
import { floors } from "../world/structure";
import { build } from "../world/building";
import { site, garden, populate } from "../world/site";
import { mat, textures } from "../assets/materials";
import { diagnostics } from "../diagnostics/overlay";
import { mount, $ } from "./ui";
import { play } from "./play";
import { walls } from "../navigation/capsule";
import { coarse } from "./touch";
mount();
const prefs = {
  touch7: coarse,
  contrast7: matchMedia("(prefers-contrast: more)").matches,
  motion7: matchMedia("(prefers-reduced-motion: reduce)").matches,
};
for (const id of Object.keys(prefs) as (keyof typeof prefs)[]) {
  const input = $(id) as HTMLInputElement;
  try {
    const saved = localStorage.getItem("atrium." + id);
    if (saved !== null) prefs[id] = saved === "true";
  } catch {}
  input.checked = prefs[id];

  const update = () =>
    document.body.classList.toggle(
      id === "touch7" ? "touch7" : id === "motion7" ? "motion" : "contrast",
      input.checked,
    );
  update();
  input.onchange = () => {
    update();
    try {
      localStorage.setItem("atrium." + id, String(input.checked));
    } catch {}
  };
}
$("settings").setAttribute("aria-controls", "quality");
$("settings").setAttribute("aria-label", "Render quality and accessibility");

const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(36, 1, 0.035, 450);
const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: !coarse,
  powerPreference: "high-performance",
});
const canvas = renderer.domElement;
canvas.tabIndex = 0;
canvas.setAttribute("aria-label", "Orbit architectural model");
document.body.prepend(canvas);
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
const pmrem = new T.PMREMGenerator(renderer),
  studio = new RoomEnvironment(),
  env = pmrem.fromScene(studio, 0.04);
scene.environment = env.texture;
studio.dispose();
pmrem.dispose();
textures();
const orbit = new OrbitControls(camera, canvas);
orbit.maxPolarAngle = Math.PI * 0.496;
orbit.minDistance = 0.5;
orbit.maxDistance = 280;
const hemi = new T.HemisphereLight(),
  sun = new T.DirectionalLight();
sun.position.set(0, 34, 35);
sun.target.position.set(cx, 0, cz);
Object.assign(sun.shadow.camera, {
  left: -34,
  right: 34,
  top: 34,
  bottom: -34,
  near: 0.5,
  far: 110,
});
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.023;
sun.shadow.mapSize.set(2048, 2048);
sun.castShadow = true;
scene.add(hemi, sun, sun.target);
const yard = site(),
  roofGarden = garden(true),
  island = garden(false);
scene.add(yard.group);
const shadow = new T.Mesh(
  new T.PlaneGeometry(200, 200),
  new T.ShadowMaterial({ opacity: 0.19 }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.set(cx, -1.075, cz);
shadow.receiveShadow = true;
scene.add(shadow);
const models = floors.map((f) => {
  const root = new T.Group(),
    model = build(f),
    debug = diagnostics(f, model.ramp);
  root.name = f.l.id;
  root.add(model.base, model.shell, model.rooms, debug.g);
  if (f.l.id === "ground") root.add(island.group);
  if (f.l.id === "roof") root.add(roofGarden.group);
  const lamp = new T.PointLight(0xffaa55, 0, 16);
  lamp.position.set(cx, 2.55, cz);
  root.add(lamp);
  scene.add(root);
  return { f, root, ...model, debug, lamp };
});
const accents = [
  [17, 2.2, 24.5],
  [6, 1.8, 21.7],
  [28, 2, 21.7],
  [33, 5.7, 21.7],
].map((p) => {
  const lamp = new T.PointLight(0xffb16b, 0, 10);
  lamp.position.set(p[0], p[1], p[2]);
  scene.add(lamp);
  return lamp;
});
const key = "atrium.viewer.v1";
const modes = ["exterior", "doll", "explode"],
  levels = ["all", ...plan.levels.map((l) => l.id)],
  quality = ["low", "medium", "high"];
let mode = "exterior",
  level = "all",
  roof = true,
  night = false,
  tier = coarse ? "low" : "medium",
  inspect = false,
  shot = "orbit";
try {
  const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
  if (quality.includes(saved.tier)) tier = saved.tier;
  night = saved.night === true;
} catch {
  /* Storage can be unavailable in private browsing. */
}
let pending = false,
  wasInspecting = false;
function draw() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(render);
  }
}
function render() {
  pending = false;
  if (!player.active && player.media.playing && models[1].root.visible) {
    player.media.frame(performance.now());
    draw();
  }
  const now = performance.now();
  directing.before(now);
  const look = player.design.studio.doc.current;
  renderer.toneMappingExposure = (night ? 0.82 : 1) * look.light;
  hemi.color.set(
    look.warmth === "Amber"
      ? 0xffbd83
      : look.warmth === "Moonlight"
        ? 0x90caff
        : night
          ? 0x9bbfff
          : 0xfff9f0,
  );
  climateFrame(directing.settings, camera, yard.group.visible, now);
  if (directing.settings.rain && yard.group.visible && !player.active) draw();
  // Draw the storeys nearest the camera first. Opaque slabs then shield
  // the contents of other floors without changing transparent sort order.
  for (const m of models) {
    const proximity = Math.abs(camera.position.y - m.root.position.y - 1.6);
    const order = Math.round(proximity * 10);
    for (const mesh of m.base.children)
      if (mesh instanceof T.Mesh && !mesh.material.transparent)
        mesh.renderOrder = order - 10000;
    for (const group of [m.shell, m.rooms])
      for (const mesh of group.children)
        if (mesh instanceof T.Mesh && !mesh.material.transparent)
          mesh.renderOrder = order - 10001;
  }
  updateClosedMaterials(mode !== "exterior" || editing());
  filterGardens(
    camera,
    renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate,
  );
  renderer.render(scene, camera);
  directing.after();
  if (!player.active)
    $("compass").style.transform =
      "rotate(" + -orbit.getAzimuthalAngle() + "rad)";
  if (inspect || wasInspecting)
    for (const m of models)
      for (const { point, el } of m.debug.labels) {
        el.hidden = !inspect || !m.root.visible;
        if (el.hidden) continue;
        const p = point
          .clone()
          .applyMatrix4(m.root.matrixWorld)
          .project(camera);
        el.hidden = p.z > 1 || p.z < -1;
        el.style.transform =
          "translate(" +
          ((p.x + 1) * innerWidth) / 2 +
          "px," +
          ((1 - p.y) * innerHeight) / 2 +
          "px) translate(-50%,-50%)";
      }
  wasInspecting = inspect;
  const info = renderer.info.render;
  $("stats").textContent =
    info.calls +
    " calls · " +
    Math.round(info.triangles / 1000) +
    "k triangles";
  canvas.dataset.visible = models
    .filter((m) => m.root.visible)
    .map((m) => m.f.l.id)
    .join(",");
  canvas.dataset.offsets = models.map((m) => m.root.position.y).join(",");
  canvas.dataset.camera = camera.position.toArray().join(",");
  canvas.dataset.frame = String(info.frame);
  canvas.dataset.cost = [
    info.calls,
    info.triangles,
    renderer.info.memory.geometries,
    renderer.info.memory.textures,
  ].join(",");
  canvas.dataset.tier = tier;
}
orbit.addEventListener("change", draw);
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [0.8, 1.4, 2][quality.indexOf(tier)]),
  );
  renderer.setSize(innerWidth, innerHeight);
  draw();
}
function frame(view = "orbit") {
  shot = view;
  const all = level === "all",
    spread = mode === "explode",
    siteView = all && mode === "exterior";
  const y = all
    ? spread
      ? 6
      : 1.25
    : models.find((m) => m.f.l.id === level)!.f.l.elevationM + 1;
  const mobile = innerWidth <= 880 || innerHeight <= 560;
  const aspect = camera.aspect;
  camera.fov = view === "atrium" ? 76 : 36;
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    mobile ? 0 : innerWidth * 0.046,
    mobile ? 8 : 0,
    innerWidth,
    innerHeight,
  );
  if (view === "atrium") {
    camera.clearViewOffset();
    camera.position.set(17.2, 1.62, 17.94);
    orbit.target.set(cx, 1.95, cz);
    orbit.maxPolarAngle = Math.PI * 0.88;
  } else {
    orbit.maxPolarAngle = Math.PI * 0.496;
    const top = view === "top";
    const size = top ? (siteView ? 41 : 31) : spread ? 53 : siteView ? 43 : 36;
    const distance =
      Math.max(
        size / (mobile ? 0.52 : 0.84),
        (siteView ? 61 : 50) / (aspect * (mobile ? 0.96 : 0.84)),
      ) /
      (2 * Math.tan(Math.PI / 10));
    orbit.target.set(cx, y, siteView ? 12.6 : cz);
    const v = top
      ? new T.Vector3(0, 1, 0.0001)
      : new T.Vector3(0.47, siteView ? 0.57 : spread ? 0.48 : 1.13, 1);
    camera.position.copy(orbit.target).addScaledVector(v.normalize(), distance);
  }
  camera.updateProjectionMatrix();
  orbit.update();
  draw();
}
function pressed(id: string, value: boolean) {
  $(id).setAttribute("aria-pressed", String(value));
}
function apply() {
  const all = level === "all",
    spread = mode === "explode",
    cut = mode === "doll";
  for (const m of models) {
    const { l } = m.f;
    m.root.visible = all ? roof || l.id !== "roof" : l.id === level;
    m.root.position.y =
      l.elevationM + (spread ? (floors.indexOf(m.f) - 1) * 6 : 0);
    m.shell.visible = !cut || l.id === "roof";
    m.rooms.scale.y = cut && l.id !== "roof" ? 0.46 : 1;
    m.debug.g.visible = inspect;
    m.lamp.intensity = night ? 65 : 13;
  }
  yard.group.visible = all && mode === "exterior";
  shadow.visible = yard.group.visible;
  for (const light of accents) {
    light.visible = night && yard.group.visible;
    light.intensity = 53;
  }
  document.body.classList.toggle("night", night);
  sun.color.set(night ? 0xa0bcff : 0xffe0af);
  sun.intensity = night ? 0.58 : 2.74;
  hemi.color.set(night ? 0x9bbfff : 0xfff9f0);
  hemi.groundColor.set(night ? 0x504165 : 0xddceb9);
  hemi.intensity = night ? 0.34 : 1.05;
  mat.glow.emissiveIntensity = night ? 5 : 0.55;
  scene.environmentIntensity = night ? 0.14 : 0.46;
  renderer.toneMappingExposure = night ? 0.82 : 1;
  renderer.shadowMap.enabled = tier !== "low";
  for (const layer of [mat.glass, mat.deck, mat.water])
    layer.forceSinglePass = tier !== "high";
  const size = tier === "high" ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(size, size);
    renderer.shadowMap.needsUpdate = true;
  }
  const stamp = [mode, level, roof, tier].join("/");
  if (canvas.dataset.shadow !== stamp) {
    renderer.shadowMap.needsUpdate = true;
    canvas.dataset.shadow = stamp;
  }
  for (const id of [...modes, ...levels, ...quality])
    pressed(id, [mode, level, tier].includes(id));
  $("settings").setAttribute("aria-expanded", String(!$("quality").hidden));
  pressed("showRoof", roof);
  pressed("night", night);
  pressed("day", !night);
  pressed("debug", inspect);
  $("showRoof").setAttribute("aria-label", roof ? "Hide roof" : "Show roof");
  $("showRoof").title = roof ? "Hide roof" : "Show roof";
  $("audit").hidden = !inspect;
  const selected = models.filter((m) => m.root.visible);
  $("links").textContent = [
    ...selected.flatMap((m) =>
      m.f.walls.flatMap((w) =>
        w.gaps
          .filter((g) => g.kind !== "window")
          .map((g) => g.id + " · " + g.width + " m"),
      ),
    ),
    ...plan.verticalConnections.map((v) => v.id + " " + v.from + " ↔ " + v.to),
  ].join("\n");
  $("counts").textContent =
    selected.reduce((n, m) => n + m.f.rooms.length, 0) +
    " zones · " +
    selected.reduce(
      (n, m) =>
        n +
        m.f.walls.flatMap((w) => w.gaps).filter((g) => g.kind !== "window")
          .length,
      0,
    ) +
    " portals · " +
    selected.reduce((n, m) => n + m.blocks.length, 0) +
    " wall proxies";
  try {
    localStorage.setItem(key, JSON.stringify({ night, tier }));
  } catch {}
  draw();
}
function on(id: string, fn: () => void) {
  $(id).onclick = () => {
    fn();
    apply();
  };
}
for (const id of modes)
  on(id, () => {
    mode = id;
    level = "all";
    roof = id !== "doll";
    frame();
  });
for (const id of levels)
  on(id, () => {
    level = id;
    if (id !== "all") {
      if (mode === "explode") mode = "doll";
      roof = id === "roof";
    } else roof = mode !== "doll";
    frame();
  });
for (const id of quality)
  on(id, () => {
    tier = id;
    resize();
    $("settings").focus();
    $("quality").hidden = true;
  });
on("settings", () => {
  $("quality").hidden = !$("quality").hidden;
  if (!$("quality").hidden) $(tier).focus();
  else $("settings").focus();
});
on("day", () => {
  night = false;
  directing.manual(false);
});
on("night", () => {
  night = true;
  directing.manual(true);
});
on("showRoof", () => {
  if (level !== "all") {
    level = "all";
    frame();
  }
  roof = !roof;
});
on("debug", () => (inspect = !inspect));
on("fit", () => frame());
on("top", () => {
  if (mode === "exterior" && level === "all") {
    mode = "doll";
    roof = false;
  }
  frame("top");
});
on("atrium", () => {
  mode = "exterior";
  roof = true;
  level = "all";
  inspect = false;
  frame("atrium");
});
for (const id of ["plus", "minus"])
  on(id, () => {
    camera.position
      .sub(orbit.target)
      .multiplyScalar(id === "plus" ? 0.8 : 1.25)
      .add(orbit.target);
    orbit.update();
  });
function reset() {
  mode = "exterior";
  roof = true;
  level = "all";
  inspect = false;
  $("quality").hidden = true;
  frame();
}
on("reset", reset);
const player = play(
  camera,
  canvas,
  models.map((m) => m.root),
  walls(models),
  () => {
    reset();
    orbit.enabled = false;
    apply();
  },
  () => {
    orbit.enabled = true;
    reset();
    apply();
  },
  draw,
  () => {
    night = !night;
    directing.manual(night);
    apply();
  },
);
const filterGardens = gardenVisibility([
  yard.group,
  island.group,
  roofGarden.group,
]);
prepareRender();
const climateFrame = climate(
  scene,
  sun,
  hemi,
  models.map((m) => m.lamp),
  renderer,
);
const directing = director(
  player,
  camera,
  canvas,
  night,
  (n) => {
    night = n;
    apply();
  },
  (active) => {
    orbit.enabled = !active;
    reset();
    apply();
  },
  draw,
);
night = directing.settings.hour < 6 || directing.settings.hour >= 18.5;
window.addEventListener("keydown", (e) => {
  if (
    !editing() &&
    !player.active &&
    !directing.open &&
    e.target === canvas &&
    e.key.startsWith("Arrow")
  ) {
    e.preventDefault();
    const s = new T.Spherical().setFromVector3(
      camera.position.clone().sub(orbit.target),
    );
    s.theta +=
      (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0) * 0.1;
    s.phi += (e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0) * 0.1;
    camera.position.setFromSpherical(s.makeSafe()).add(orbit.target);
    orbit.update();
    draw();
  }
  if (!editing() && !player.active && e.key === "Escape") {
    reset();
    apply();
    canvas.focus();
  }
});
let designRoom = "";
function viewRoom(id = "") {
  designRoom = id;
  renderer.clippingPlanes = id
    ? [new T.Plane(new T.Vector3(0, -1, 0), zone(id).y + 2.53)]
    : [];
  renderer.shadowMap.needsUpdate = true;
  orbit.enabled = !id;
  if (!id) {
    reset();
    apply();
    return;
  }
  const r = zone(id),
    [x, z, w, d] = r.rectM;
  mode = "doll";
  level = models[r.floor].f.l.id;
  inspect = false;
  apply();
  const side = innerWidth <= 880 ? 266 : 346;
  const width = Math.max(120, innerWidth - side);
  const distance =
    Math.max((d + 1) * 1.2, ((w + 1) * innerHeight) / width) * 1.44;
  camera.fov = 44;
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    side / 2,
    0,
    innerWidth,
    innerHeight,
  );
  camera.position.set(x + w / 2, r.y + distance, z + d / 2 + distance * 0.29);
  camera.lookAt(x + w / 2, r.y, z + d / 2);
  camera.updateProjectionMatrix();
  draw();
}
const editing = studioPanel(player.design, canvas, camera, viewRoom);
window.addEventListener("resize", () => {
  resize();
  if (editing()) viewRoom(designRoom);
  else if (!player.active && !directing.open) frame(shot);
});
resize();
frame();
apply();
populate([yard, island, roofGarden]).then((id) => {
  canvas.dataset.plants = id;
  renderer.shadowMap.needsUpdate = true;
  draw();
});
window.addEventListener("pagehide", (e) => {
  if (e.persisted) return;
  orbit.dispose();
  scene.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Line) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  env.dispose();
  sun.shadow.dispose();

  renderer.dispose();
});
