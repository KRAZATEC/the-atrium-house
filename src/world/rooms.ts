import { movable } from "../editor/design";
import { target } from "./optics";
import * as T from "three";
import { pieces, custom, verbs, type Piece, type Verb } from "./catalogue";
import { assets, batch } from "../assets/atelier";
import { screen } from "../assets/screen";
import { mat } from "../assets/materials";
import { height } from "./structure";
import { s, mid } from "./plan";
import { Batch } from "./mesh";
import { fixture, extras, dome, shadows } from "./decor";
import { box } from "../navigation/capsule";
import type { Store } from "../state/project";
import type { Action } from "../interactions/actions";
import { Soundscape } from "../assets/sound";
import { level } from "../navigation/links";
const V = T.Vector3;
const info: Partial<Record<Verb, string>> = {
  logs: "Vault journal   /   06:40   Battery check passed   ·   08:12   Gallery access granted",
  drawer: "Brass key tag   /   The western shelves lead down to the workshop.",
  guide:
    "Dock guide   /   Start the printer on the north bench. The robot stays docked during printing.",
  panel:
    "Service panel   /   Passenger lift    1 Lower    2 Ground    3 Upper    ·    E to call",
  wine: "Estate reserve   /   Syrah 2019   ·   Black plum, cedar and clove",
  read: "Island notes   /   Look for the movable shelf in the southwest corner. Approach from the north.",
  sky: "Sky chart   /   Ringed planet at the zenith. Open the shutter before observing.",
  coffee: "Espresso ready",
  print: "Print complete",
  style: "Outfit   /   Terracotta linen · press V to see",
  plant: "Soil watered",
  paint: "Study   /   Canopy in jade",
};
export function permitted(verb: Verb, on: (v: Verb) => boolean) {
  if (verb === "vehicle" && on("carDoor"))
    return "Close the car door before operating the lift";
  if (verb === "carDoor" && on("vehicle"))
    return "Bring the car down before opening its door";
  if (verb === "zoom" && !on("dome"))
    return "Open the dome at the brass pedestal first";
  return "";
}
export function actionFor(p: Piece, render: (t: number) => void): Action {
  const v = p.verb!,
    seat = v === "sit" || v === "sleep";
  return {
    id: p.id,
    kind: seat ? "seat" : "appliance",
    labels: [...verbs[v]],
    anchor: p.anchor,
    blockers: [p.solid],
    seat: seat
      ? new V(
          p.x,
          p.solid.min.y +
            (v === "sleep" ? 1.04 : p.model === "stool" ? 1.49 : 1.19),
          p.z,
        )
      : undefined,
    face: p.angle + Math.PI,
    duration:
      v === "print"
        ? 4
        : v === "vehicle"
          ? 3
          : v === "coffee" || v === "dome"
            ? 1.6
            : 0.56,
    render,
  };
}
export function rooms(
  roots: T.Group[],
  solids: T.Box3[],
  store: Store,
  draw: () => void,
  note: (s: string) => void,
  lights: () => void,
) {
  const flags = store.state.flags,
    sound = new Soundscape(store),
    film = screen(),
    actions: Action[] = [];
  const byId = new Map(pieces.map((p) => [p.id, p]));
  const id = (v: Verb) => pieces.find((p) => p.verb === v)!.id;
  const on = (v: Verb) => !!flags[id(v)];
  const loaded = assets();
  loaded
    .then((data) => (document.body.dataset.kit = String(data.size)))
    .catch(() => (document.body.dataset.kit = "fallback"));
  const bs = roots.map(() => new Batch());
  const shutter = dome(roots[3]);
  const [carX, carZ] = mid(s.vehicleShaftRectM);
  const lift = new T.Group(),
    door = new T.Group(),
    platform = new Batch();
  roots[0].add(lift);
  lift.add(door);
  const panel = new T.Mesh(new T.BoxGeometry(1.12, 0.68, 0.074), mat.teak);
  panel.position.x = -0.56;
  door.position.set(carX + 0.42, 0.82, carZ + 1.05);
  door.add(panel);
  platform.box("road", carX, -0.067, carZ, 5.38, 0.16, 7.06);
  for (const a of [-1, 1]) {
    platform.box("gold", carX + a * 2.47, 0.022, carZ, 0.072, 0.02, 6.99);
    bs[0].box("bronze", 31, 1.09, carZ + a * 1.82, 0.09, 2.18, 3.62);
  }
  bs[0].box("gold", 31, 1.17, carZ, 0.085, 0.09, 7.27);
  bs[0].box("glass", 31, 0.58, carZ, 0.055, 1.12, 7.27);
  lift.add(platform.finish("Vehicle platform"));
  batch(
    lift,
    [{ x: carX, y: 0.016, z: carZ, angle: 0, model: "ev" }],
    loaded,
    draw,
  );
  const gate = new T.Mesh(new T.BoxGeometry(0.09, 2.76, 3.6), mat.bronze);
  roots[1].add(gate);
  const mist = new T.Group();
  roots[1].add(mist);
  const haze = new T.MeshBasicMaterial({
    color: 0xfff8ec,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
  });
  for (let j = 0; j < 9; j++) {
    const puff = new T.Mesh(new T.SphereGeometry(0.29, 8, 6), haze);
    puff.position.set(13.2 + j * 0.21, 1, 1.35 + 0.27 * Math.sin(j));
    mist.add(puff);
  }
  const stars = new T.BufferGeometry(),
    pts = [];
  for (let j = 0; j < 1900; j++)
    pts.push(
      33 + 42 * Math.sin(j * 5),
      26 + 24 * Math.sin(j * 1.19),
      19 + 42 * Math.cos(j * 14.01),
    );
  stars.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const sky = new T.Points(
    stars,
    new T.PointsMaterial({ color: 0xffffff, size: 0.079 }),
  );
  roots[3].add(sky);
  const lens = target();
  sky.visible = false;
  roots[3].add(lens);
  const fish = Array.from({ length: 6 }, (_, j) => {
    const m = new T.Mesh(
      new T.SphereGeometry(0.081, 10, 6).scale(1, 0.55, 2.25),
      new T.MeshStandardMaterial({ color: j % 2 ? 0xe46f30 : 0xffddbd }),
    );
    roots[1].add(m);
    return m;
  });
  const sceneLight = new T.PointLight(0xffad68, 0, 6);
  roots[1].parent!.add(sceneLight);
  const lightTargets: Piece[] = [];
  const effects = new Map<string, (v: number) => void>();
  const cinema = new T.Mesh(new T.PlaneGeometry(6.92, 2.55), film.material);
  cinema.position.set(6, 1.48, 1.175);
  roots[0].add(cinema);
  const callbacks: Partial<Record<Verb, (t: number) => void>> = {
    dome: shutter,
    film: film.set,
    vehicle: (t) => {
      lift.position.y = t * height;
      const open = Math.max(0, (t - 0.9) * 10);
      gate.scale.y = Math.max(0.01, 1 - open);
      gate.position.set(
        ...([
          s.vehiclePortal.centerM[0],
          1.38 + open * 1.38,
          s.vehiclePortal.centerM[1],
        ] as [number, number, number]),
      );
    },
    carDoor: (t) => (door.rotation.y = t * 1.09),
    steam: (t) => (mist.visible = t > 0.1),
  };
  for (const p of pieces) {
    if (movable(p)) continue;
    const update = fixture(p, bs[p.floor], roots[p.floor]);
    solids.push(p.solid);
    if (!p.verb) continue;
    const v = p.verb;
    if (
      [
        "lamp",
        "garden",
        "fire",
        "pool",
        "work",
        "film",
        "music",
        "steam",
      ].includes(v)
    )
      lightTargets.push(p);
    if (v === "fire") effects.set(p.id, update);
    const action = actionFor(p, callbacks[v] ?? update);
    if (v === "drawer")
      action.swept = box(p.x, p.z + 0.36, 0.53, 0.49, 0.53, p.solid.min.y);
    actions.push(action);
  }
  extras(bs);
  roots.forEach((root, i) => {
    shadows(
      root,
      pieces.filter((p) => !movable(p) && p.floor === i && p.y < 0.1),
    );
    root.add(bs[i].finish("Room finishes"));
    batch(
      root,
      pieces.filter((p) => !movable(p) && p.floor === i && !custom[p.model]),
      loaded,
      draw,
    );
  });
  let focused: Piece | undefined;
  function release() {
    focused = undefined;
    document.body.classList.remove("optics");
  }
  function commit(a: Action) {
    const p = byId.get(a.id);
    if (!p?.verb) return;
    const v = p.verb,
      active = flags[a.id];
    if (v === "note") sound.phrase(p.anchor, active);
    if (v === "photo" || v === "zoom") {
      focused = p;
      flags[a.id] = false;
      note("View locked · Q to return");
    }
    if (v === "style") {
      for (const x of pieces) if (x.verb === "style") flags[x.id] = active;
    }
    if (v === "music" && active)
      note(flags["vinyl.second"] ? "Indigo · playing" : "Tide · playing");
    if (v === "film" && active && !document.body.classList.contains("night"))
      lights();
    if (active && info[v]) note(info[v]!);
    if (v === "style" && !active) note("Outfit   /   Lagoon linen");
  }
  function frame(
    camera: T.PerspectiveCamera,
    feet: T.Vector3,
    room: string,
    now: number,
  ) {
    const sec = now / 1000;
    if (film.playing) film.frame(now);
    mist.children.forEach(
      (p, j) => (p.position.y = 0.78 + ((sec * 0.4 + j * 0.63) % 1.7)),
    );
    fish.forEach((m, j) => {
      const a = sec * 0.45 + j * 1.02;
      m.position.set(
        16.68 + 1.32 * Math.cos(a),
        0.092,
        11.5 + 1.73 * Math.sin(a),
      );
      m.rotation.y = -a;
    });
    const night = document.body.classList.contains("night");
    lens.visible = focused?.verb === "zoom";
    sky.visible = (night || focused?.verb === "zoom") && on("dome");
    document.body.classList.toggle("optics", focused?.verb === "zoom");
    sky.rotation.y = Math.sin(sec * 0.02) * 0.06;
    if (focused) {
      const z = focused.verb === "zoom";
      if (z) {
        camera.position.set(focused.x, focused.solid.min.y + 2.1, focused.z);
        camera.lookAt(focused.x, 36.6, focused.z);
      } else {
        camera.position.copy(focused.anchor);
        camera.position.y += 0.52;
        camera.lookAt(18.5, 2, 11.5);
      }
    }
    const fov = focused?.verb === "zoom" ? 8 : focused ? 49 : 73;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    sound.listen(camera.position, camera.getWorldDirection(new V()), room);
    const soundKeys: Partial<Record<Verb, number>> = {
      music: 146.83,
      film: 110,
      shower: 188,
      steam: 96,
      work: 75,
      fire: 59,
      pool: 128,
    };
    let nearest = Infinity;
    sceneLight.intensity = 0;
    for (const p of pieces) {
      const v = p.verb;
      if (!v) continue;
      const f = v === "music" && flags["vinyl.second"] ? 196 : soundKeys[v];
      if (f)
        sound.source(
          p.id,
          p.anchor,
          f,
          !!flags[p.id] &&
            p.floor === level(feet.y) &&
            feet.distanceTo(p.anchor) < 11,
          v === "music" || v === "film",
        );
    }
    sound.source(
      "television",
      new V(6, 1.5, 2.2),
      130,
      !!flags["lounge.screen"] && room === "living",
      true,
    );
    for (const p of lightTargets) {
      if (!flags[p.id]) continue;
      const dist = feet.distanceTo(p.anchor);
      if (dist >= nearest || dist > 12 || p.floor !== level(feet.y)) continue;
      nearest = dist;
      sceneLight.position.copy(p.anchor);
      sceneLight.position.y = p.solid.min.y + 2.05;
      sceneLight.intensity = p.verb === "film" ? 9 : 31;
      sceneLight.color.set(
        p.verb === "film" || p.verb === "work" || p.verb === "pool"
          ? 0x76caff
          : p.verb === "garden"
            ? 0x9bffac
            : 0xffae60,
      );
    }
    if (!sceneLight.intensity && room !== "gallery") {
      const centre = pieces.find((a) => a.room === room);
      if (centre) {
        sceneLight.position.set(
          centre.x,
          centre.solid.min.y + 2.5,
          centre.z + 1.3,
        );
        sceneLight.intensity = night ? 17 : 9;
        sceneLight.color.set(centre.floor === 0 ? 0xffb473 : 0xffd49b);
      }
    }
    effects.forEach((fn, key) => {
      if (flags[key]) fn(1);
    });
  }
  return {
    actions,
    commit,
    frame,
    sound,
    release,
    stop() {
      release();
      lens.visible = sky.visible = false;
      sound.suspend();
      sceneLight.intensity = 0;
    },
    get focused() {
      return !!focused;
    },
    get outfit() {
      return on("style");
    },
    check(a: Action) {
      const v = byId.get(a.id)?.verb;
      return v ? permitted(v, on) : "";
    },
    verb(a?: Action) {
      return a?.designVerb ?? (a && byId.get(a.id)?.verb);
    },
  };
}
