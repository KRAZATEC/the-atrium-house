import { touchControls } from "./touch";
import { layer } from "../editor/layer";
import { rooms } from "../world/rooms";
import { Transit, names } from "../navigation/transit";
import { Router } from "../navigation/route";
import { level, datum } from "../navigation/links";
import { transitModel } from "../world/transit";
import { follow } from "./follow";
import { minimap } from "./map";
import * as T from "three";
import { Walker, eye, spawn } from "../navigation/capsule";
import { Sessions, type Action } from "../interactions/actions";
import { Store } from "../state/project";
import { floors } from "../world/structure";
import { D, cx, cz, R } from "../world/plan";
import { furnish } from "../world/slice";
import { $ } from "./ui";
import "./play.css";
const V = T.Vector3;
function label(id: string, value: string) {
  const target = $(id);
  if (target.textContent !== value) target.textContent = value;
}
export function play(
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  roots: T.Group[],
  solids: T.Box3[],
  enter: () => void,
  leave: () => void,
  draw: () => void,
  lights: () => void,
) {
  const events = {
    visit: (_id: string) => {},
    mark: (_feet: T.Vector3, _yaw: number, _pitch: number) => "",
  };
  const walker = new Walker(solids),
    art = furnish(roots[1], solids);
  let storage: Storage | undefined;
  try {
    storage = window.localStorage;
  } catch {}
  const store = new Store(storage);
  art.finish(store.state.finish);
  let message = "",
    until = 0;
  function note(text: string) {
    message = text;
    until = performance.now() + 2000;
  }
  function save() {
    const ok = store.save();
    $("saveState").textContent = ok ? "Saved locally" : "Session only";
    if (!ok) note("Save unavailable · previous data preserved");
    return ok;
  }

  const transit = new Transit(solids, store, save),
    sync = transitModel(roots, transit),
    router = new Router(walker, transit);
  const avatar = follow(roots[1].parent as T.Group);
  const house = rooms(roots, solids, store, draw, note, lights);
  const sessions = new Sessions(
    [...art.actions, ...house.actions],
    store,
    (a) => {
      house.commit(a);
      router.invalidate();
      save();
    },
  );
  const design = layer(
    roots,
    solids,
    sessions,
    storage,
    () => {
      router.invalidate();
      transit.revision++;
    },
    draw,
  );
  sync();
  let guided = false,
    third = false,
    mouseTravel = 0;

  let active = false,
    yaw = 0,
    pitch = 0,
    drag = false,
    last = 0,
    loopId = 0,
    seatBlend = 0,
    standYaw = 0,
    standPitch = 0;
  const held = new Set<string>();
  let path: T.Vector3[] = [],
    aim: Action | undefined;
  const feet = walker.feet,
    dir = new V();
  const hud = document.createElement("div");
  hud.id = "hud";
  hud.hidden = true;
  hud.innerHTML = `<div class="walkHead"><div><small id="levelName"></small><strong id="place"></strong><div id="perspective"></div></div><div><span id="saveState">Local project</span> &nbsp; <kbd>Esc</kbd> Overview</div></div>
 <div id="sound"></div><div id="dot"></div><div id="walkFoot"><div id="feedback"></div><div id="verb"></div>
 <div class="tips"><span><kbd>WASD</kbd> Move</span><span id="look"></span><span><kbd>E</kbd> Use</span><span><kbd>N</kbd> Day / night</span><span><kbd>V</kbd> Camera</span><span><kbd>Tab</kbd> Map</span></div></div>`;
  document.body.append(hud);
  const start = document.createElement("button");
  start.id = "walk";
  start.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 21h18M6 21V4h12v17M7 4l8 3v14m-3-8h.3"/></svg> Walk inside';
  document.querySelector("main")!.append(start);
  const map = minimap(hud, transit, feet, travel, solids, store.state.flags);
  const touch = touchControls(
    canvas,
    () => active && !map.open && !house.focused,
    (code) => {
      command({ code });
      held.delete(code);
    },
    (x, y) => {
      if (path.length || sessions.active) return;
      yaw -= x * 0.005;
      pitch -= y * 0.005;
    },
    () => {
      path = [];
    },
  );
  const mobile = () => document.body.classList.contains("touch7");
  $("feedback").setAttribute("role", "status");
  $("place").setAttribute("aria-live", "polite");
  const lock = () => {
    if (mobile()) return;
    try {
      canvas
        .requestPointerLock()
        ?.catch(() => note("Drag to look · arrow keys also work"));
    } catch {
      note("Drag to look");
    }
  };

  function showMap(open: boolean) {
    touch.reset();
    map.toggle(open);
    if (open)
      $("levelsMenu")
        .querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
        ?.focus();
    else canvas.focus();
    held.clear();
    drag = false;
    if (open) {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    } else if (!third) lock();
  }
  function travel(goal: T.Vector3): string {
    if (house.focused || transit.busy || sessions.active || sessions.seated)
      return "Finish your action or stand up first.";
    if (feet.y !== datum(level(feet.y)))
      return "Finish the stair flight first.";
    if (level(goal.y) === 3 && level(feet.y) !== 3 && !transit.gates[1])
      return "Open the roof hatch in the upper observatory lobby first.";
    if (!walker.valid(goal))
      return "Blocked by a wall, object or opening. Choose clear floor space.";
    const result = router.route(goal);
    if (!result) {
      if (
        !store.state.flags["living.gallery"] &&
        level(goal.y) === 1 &&
        goal.x < 11.8 &&
        goal.z < 11.5
      )
        return "Open the glass doors at the northwest corner of the gallery first.";
      if (feet.z > D && !store.state.flags["foyer.entry"])
        return "Open the main entrance with E first.";
      return "No clear route. Check nearby doors, the lift or locked passages.";
    }
    guided = false;
    path = result;
    held.clear();
    if (map.open) showMap(false);
    return "";
  }
  canvas.addEventListener("click", (e) => {
    if (
      !active ||
      map.open ||
      (mouseTravel > 5 && document.pointerLockElement !== canvas) ||
      transit.busy ||
      sessions.active
    )
      return;
    camera.updateMatrixWorld();
    const r = new T.Raycaster();
    const point =
      document.pointerLockElement === canvas
        ? new T.Vector2()
        : new T.Vector2(
            (e.clientX / innerWidth) * 2 - 1,
            1 - (e.clientY / innerHeight) * 2,
          );
    r.setFromCamera(point, camera);
    const target = new V();
    if (
      r.ray.direction.y >= -0.005 ||
      !r.ray.intersectPlane(
        new T.Plane(new V(0, 1, 0), -datum(level(feet.y))),
        target,
      )
    ) {
      note("Aim at the floor or press Tab for the map");
      return;
    }
    target.y = datum(level(feet.y));
    const hit = new V();
    if (
      solids.some(
        (b) =>
          !b.isEmpty() &&
          r.ray.intersectBox(b, hit) &&
          hit.distanceTo(r.ray.origin) < target.distanceTo(r.ray.origin) - 0.06,
      )
    ) {
      note("View blocked · use Tab to route around");
      return;
    }
    const msg = travel(target);
    if (msg) note(msg);
  });
  function stop() {
    if (transit.ride) {
      note("Lift in transit");
      return;
    }
    transit.cancel();
    sync();
    map.toggle(false);
    avatar(camera, feet, yaw, pitch, solids, false);

    if (!active) return;
    touch.reset();
    active = false;
    house.stop();
    cancelAnimationFrame(loopId);
    held.clear();
    path = [];
    sessions.cancel();
    sessions.seated = undefined;
    seatBlend = 0;
    hud.hidden = true;
    document.body.classList.remove("walking");
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    camera.rotation.order = "XYZ";
    leave();
    start.focus();
  }
  start.onclick = () => {
    $("extras7").hidden = true;
    $("more7").setAttribute("aria-expanded", "false");
    house.sound.start();
    enter();
    third = false;
    until = 0;
    active = true;
    hud.hidden = false;
    document.body.classList.add("walking");
    feet.copy(spawn());
    yaw = 0;
    pitch = 0;
    camera.clearViewOffset();
    camera.fov = 73;
    camera.updateProjectionMatrix();
    canvas.focus();
    lock();
    last = performance.now();
    tick(last);
  };
  function cancel() {
    if (house.focused) {
      house.release();
      return true;
    }
    if (transit.cancel()) {
      sync();
      router.invalidate();
      note("Cancelled");
      return true;
    }
    if (path.length || sessions.active) {
      path = [];
      sessions.cancel();
      note("Cancelled");
      return true;
    }
    return false;
  }
  document.addEventListener("pointerlockchange", () => {
    if (active && !third && !map.open && !document.pointerLockElement) {
      held.clear();
      if (!cancel()) stop();
    }
  });
  canvas.addEventListener("mousedown", (e) => {
    if (active && e.button === 0) {
      drag = true;
      mouseTravel = 0;
    }
  });
  window.addEventListener("mouseup", () => (drag = false));
  document.addEventListener("mousemove", (e) => {
    if (
      !active ||
      map.open ||
      path.length ||
      sessions.active ||
      (!drag && document.pointerLockElement !== canvas)
    )
      return;
    mouseTravel += Math.hypot(e.movementX, e.movementY);
    yaw -= e.movementX * 0.0024;
    pitch -= e.movementY * 0.0024;
  });
  window.addEventListener("blur", () => {
    held.clear();
    drag = false;
    if (active) cancel();
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  window.addEventListener("keydown", (e) => {
    if (!active) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (
      e.target instanceof HTMLButtonElement &&
      ["Enter", "Space"].includes(e.code)
    )
      return;
    if (map.open && ["ArrowRight", "ArrowLeft"].includes(e.code)) {
      const b = [...$("levelsMenu").querySelectorAll("button")],
        i = b.findIndex((x) => x.getAttribute("aria-pressed") === "true");
      const next =
        b[(i + (e.code === "ArrowRight" ? 1 : -1) + b.length) % b.length];
      next.click();
      next.focus();
      return;
    }
    e.preventDefault();
    if (e.repeat) return;
    command(e);
  });
  function command(e: Pick<KeyboardEvent, "code">) {
    if (["KeyJ", "BracketLeft", "BracketRight"].includes(e.code)) {
      const sound = house.sound;
      if (e.code === "KeyJ") store.state.flags["audio.muted"] = !sound.muted;
      else
        store.state.volume = Math.min(
          1,
          Math.max(0, sound.volume + (e.code === "BracketLeft" ? -0.1 : 0.1)),
        );
      sound.adjust();
      save();
      return;
    }
    if (house.focused) {
      if (["Escape", "KeyQ", "KeyE"].includes(e.code)) house.release();
      return;
    }
    if (e.code === "Tab" || (map.open && e.code === "Escape")) {
      if (!transit.busy && !sessions.active) showMap(!map.open);
      return;
    }
    if (map.open) return;
    if (e.code === "KeyV") {
      third = !third;
      drag = false;
      if (third && document.pointerLockElement === canvas)
        document.exitPointerLock();
      else if (!third) lock();
      return;
    }
    held.add(e.code);
    if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) path = [];

    if (e.code === "Escape") {
      if (!cancel()) stop();
      return;
    }
    if (e.code === "KeyQ") {
      cancel();
      return;
    }

    if (path.length || sessions.active || transit.busy) return;
    if (!sessions.seated) {
      if (e.code === "KeyE" && transit.vaultRange(feet)) {
        if (!transit.latch(feet)) note("Clear the threshold first");
        sync();
        router.invalidate();
        return;
      }
      if (e.code === "KeyE" && transit.call(feet)) {
        if (!transit.request(feet, level(feet.y)))
          note("Lift ready · step inside");
        return;
      }
      if (e.code === "KeyE" && transit.near(feet) >= 0) {
        if (!transit.toggle(feet))
          note("Stand clear of the passage or unlock it from the library");
        return;
      }
      if (/^Digit[123]$/.test(e.code) && transit.inside(feet)) {
        if (!transit.request(feet, Number(e.code.at(-1)) - 1))
          note("Already on this floor");
        return;
      }
      if (e.code === "KeyC" || e.code === "KeyB") {
        guided = true;
        path = transit.route(feet, e.code === "KeyB");
        pitch = -0.1;
        return;
      }
    }

    if (aim && (e.code === "Digit1" || e.code === "Digit2")) {
      const second = e.code === "Digit2";
      if (house.verb(aim) === "music") {
        store.state.flags["vinyl.second"] = second;
        save();
        note(second ? "Record 02 · Indigo" : "Record 01 · Tide");
        return;
      }
      if (house.verb(aim) === "style") {
        for (const a of house.actions)
          if (house.verb(a) === "style") store.state.flags[a.id] = second;
        save();
        note(
          second ? "Terracotta linen · V to view" : "Lagoon linen · V to view",
        );
        return;
      }
    }
    if (e.code === "KeyK" && !sessions.seated) {
      note(events.mark(feet, yaw, pitch));
      return;
    }
    if (e.code === "KeyN") lights();
    if (e.code === "KeyP") {
      if (save()) note("Project saved");
    }
    if (
      e.code === "KeyZ" ||
      (e.code === "KeyM" && aim?.kind === "seat" && !house.verb(aim))
    ) {
      if (store.material(e.code === "KeyZ")) {
        art.finish(store.state.finish);
        save();
        note("Upholstery · " + store.state.finish);
      } else note("No fabric changes to undo");
    }
    if (e.code === "KeyT" && house.verb(sessions.seated) === "sleep") {
      lights();
      note("Rested · time advanced by twelve hours");
      return;
    }
    if (
      e.code === "KeyT" &&
      sessions.seated &&
      (!house.verb(sessions.seated) || sessions.seated.id.startsWith("cinema."))
    ) {
      if (house.verb(sessions.seated)) {
        const film = house.actions.find((a) => house.verb(a) === "film")!;
        film.render(+!sessions.on(film));
        store.state.flags[film.id] = !sessions.on(film);
        house.commit(film);
        save();
        return;
      }
      const tv = art.actions.find((a) => a.kind === "media")!;
      tv.render(+!sessions.on(tv));
      store.state.flags[tv.id] = !sessions.on(tv);
      save();
    }
    if (e.code === "KeyE" && aim) {
      const blocked = house.check(aim);
      if (blocked) {
        note(blocked);
        return;
      }
      if (aim.kind === "seat" && !sessions.seated) {
        standYaw = yaw;
        standPitch = pitch;
      }
      if (!sessions.start(aim, feet)) note("Step back to clear the door");
    }
  }
  const key = (id: string) => +held.has(id);
  function advance(dt: number) {
    if (map.open || house.focused) return;
    if (transit.busy) {
      const rev = transit.revision;
      transit.tick(feet, dt);
      sync();
      if (rev !== transit.revision) {
        router.invalidate();
        if (transit.access && transit.gates[0] && transit.near(feet) === 0)
          note("Passage revealed · safe room unlocked");
      }
      return;
    }

    if (path.length) {
      let remaining = dt * (guided ? 1.65 : 2.35);
      while (remaining > 1e-7 && path.length) {
        const target = path[0],
          dx = target.x - feet.x,
          dz = target.z - feet.z,
          len = Math.hypot(dx, dz);
        if (len < 0.00001) {
          path.shift();
          continue;
        }
        const distance = Math.min(len, remaining),
          factor = distance / len,
          old = feet.clone();
        walker.move(dx * factor, dz * factor);
        const turn = Math.atan2(-dx, -dz) - yaw;
        yaw +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) *
          (1 - Math.exp(-distance * 5.5));
        remaining -= distance;
        if (old.distanceTo(feet) < distance * 0.95) {
          path = [];
          note("Path blocked");
        }
      }
      return;
    }
    const job = sessions.active;
    if (job) {
      sessions.tick(dt);
      if (job.a.kind === "seat") {
        const t = job.t ** 2 * (3 - 2 * job.t);
        seatBlend = job.from + (1 - 2 * job.from) * t;
        if (!job.from) {
          const delta = (job.a.face ?? 0) - standYaw;
          yaw = standYaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
          pitch = standPitch * (1 - t);
        } else if (job.t === 1) {
          yaw = standYaw;
          pitch = standPitch;
        }
      }
      return;
    }
    yaw += dt * 1.85 * (key("ArrowLeft") - key("ArrowRight"));
    pitch += dt * 1.2 * (key("ArrowUp") - key("ArrowDown"));
    if (sessions.seated) return;
    const f = key("KeyW") - key("KeyS") + touch.axis.y,
      r = key("KeyD") - key("KeyA") + touch.axis.x,
      dist =
        (dt * (held.has("ShiftLeft") ? 4.1 : 2.65)) /
        Math.max(1, Math.hypot(f, r));
    walker.move(
      (r * Math.cos(yaw) - f * Math.sin(yaw)) * dist,
      (-r * Math.sin(yaw) - f * Math.cos(yaw)) * dist,
    );
  }
  function tick(now: number) {
    if (!active) return;
    const dt = Math.min(0.125, (now - last) / 1000);
    last = now;
    advance(dt);
    if (!sessions.active) seatBlend = sessions.seated ? 1 : 0;
    const seat = sessions.seated ?? sessions.active?.a;
    camera.position.copy(feet);
    camera.position.y += eye;
    if (seat?.seat) camera.position.lerp(seat.seat, seatBlend);
    pitch = T.MathUtils.clamp(pitch, -1.32, 1.32);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    camera.getWorldDirection(dir);
    aim = sessions.nearest(camera.position, dir, solids);

    const i = level(feet.y),
      flight = Math.abs(feet.y - datum(i)) > 0.0001;
    const room = floors[i].rooms.find((a) => {
      const [x, z, w, d] = a.rectM;
      return feet.x >= x && feet.x < x + w && feet.z >= z && feet.z < z + d;
    });
    if (!flight && room && !room.nonWalkable) events.visit(room.id);
    const exterior = feet.z > D;
    label(
      "levelName",
      (flight
        ? "IN TRANSIT"
        : exterior
          ? "SOUTH APPROACH"
          : names[i].toUpperCase()) +
        " · " +
        feet.y.toFixed(2) +
        " M",
    );
    const place = transit.inside(feet)
      ? "Passenger lift"
      : flight
        ? "Stairway"
        : exterior
          ? "Main entrance"
          : (room?.name ??
            (i === 2 && Math.hypot(feet.x - cx, feet.z - cz) < R
              ? "Glass bridge"
              : "Atrium gallery"));
    if ($("place").textContent !== place) $("place").textContent = place;
    label(
      "look",
      document.pointerLockElement === canvas ? "Mouse look" : "Drag to look",
    );
    label(
      "perspective",
      (third ? "Third person" : "First person") + "   /   Click floor to walk",
    );
    $("dot").hidden = third;
    avatar(
      camera,
      feet,
      yaw,
      pitch,
      solids,
      third && !seatBlend && !transit.inside(feet) && !house.focused,
      house.outfit,
    );
    house.frame(camera, feet, room?.id ?? "gallery", now);
    const sound = house.sound;
    label(
      "sound",
      "J  ·  " +
        (sound.muted
          ? "Muted"
          : sound.status === "off"
            ? "Audio unavailable"
            : "Audio " + Math.round(sound.volume * 100) + "%") +
        "    [  /  ]",
    );
    canvas.dataset.sources = String(sound.count);
    map.update(yaw, path);
    canvas.dataset.perspective = third ? "third" : "first";
    canvas.dataset.transit = transit.busy ? "moving" : String(transit.car);
    canvas.dataset.path = String(path.length);
    let feedback = now < until ? message : "";
    label(
      "verb",
      house.focused
        ? "Q  ·  Return to walk"
        : path.length || sessions.active
          ? (sessions.active && house.verb(sessions.active.a) === "print"
              ? "Print " + Math.round(sessions.active.t * 100) + "%    "
              : "") + "Q  ·  Cancel"
          : transit.prompt(feet) ||
            (aim
              ? "E  ·  " +
                aim.labels[+sessions.on(aim)] +
                (house.verb(aim) === "style"
                  ? "   /   1 Lagoon    2 Terracotta"
                  : house.verb(aim) === "music"
                    ? "   /   1 Tide    2 Indigo"
                    : house.verb(aim)
                      ? sessions.seated
                        ? house.verb(aim) === "sleep"
                          ? "    T  ·  Sleep"
                          : aim.id.startsWith("cinema.")
                            ? "    T  ·  Film"
                            : ""
                        : ""
                      : aim.kind === "seat"
                        ? "     M  ·  Fabric / " +
                          store.state.finish +
                          (sessions.seated ? "     T  ·  Film" : "")
                        : "")
              : flight
                ? "WASD  ·  Follow the stairs"
                : ""),
    );
    if (mobile()) {
      const a: [string, string][] = [];
      const prompt = transit.prompt(feet);
      if (house.focused || path.length || sessions.active || transit.busy) {
        if (!transit.ride || transit.ride.time < 0.52)
          a.push(["KeyQ", house.focused ? "Return" : "Cancel"]);
      } else if (transit.inside(feet)) {
        names.slice(0, 3).forEach((name, j) => {
          if (j !== i) a.push(["Digit" + (j + 1), name]);
        });
      } else if (prompt) {
        if (prompt.includes("E  ·"))
          a.push(["KeyE", prompt.split("E  ·  ").at(-1)!]);
        if (prompt.includes("C  ·"))
          a.push([
            "KeyC",
            transit.atHub(feet)
              ? i === 1
                ? "Upper"
                : "Ground"
              : "Take stairs",
          ]);
        if (transit.atHub(feet) && i === 1) a.push(["KeyB", "Lower"]);
      } else if (aim) {
        a.push(["KeyE", aim.labels[+sessions.on(aim)]]);
        const v = house.verb(aim);
        if (v === "style" || v === "music")
          a.push(
            ["Digit1", v === "style" ? "Lagoon" : "Tide"],
            ["Digit2", v === "style" ? "Terracotta" : "Indigo"],
          );
        if (aim.kind === "seat" && !v) a.push(["KeyM", "Fabric"]);
        if (
          sessions.seated &&
          (!v || v === "sleep" || aim.id.startsWith("cinema."))
        )
          a.push(["KeyT", v === "sleep" ? "Sleep" : "Film"]);
      }
      if (!a.length && prompt && now >= until) feedback = prompt;
      touch.update(a, sound.muted);
    }
    if ($("feedback").textContent !== feedback)
      $("feedback").textContent = feedback;
    canvas.dataset.feet = feet
      .toArray()
      .map((n) => n.toFixed(3))
      .join(",");
    canvas.dataset.target = aim?.id ?? "";
    canvas.dataset.yaw = yaw.toFixed(4);
    art.tv.frame(now);
    draw();
    loopId = requestAnimationFrame(tick);
  }
  return {
    get active() {
      return active;
    },
    events,
    walker,
    sessions,
    house,
    media: art.tv,
    design,
  };
}
