import * as T from "three";
import { Walker, eye, stairs, spawn } from "../navigation/capsule";
import { Sessions, type Action } from "../interactions/actions";
import { Store } from "../state/project";
import { floors, height } from "../world/structure";
import { D, cx, cz, R } from "../world/plan";
import { furnish } from "../world/slice";
import { $ } from "./ui";
import "./play.css";
const V = T.Vector3;
export function play(
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  root: T.Group,
  solids: T.Box3[],
  enter: () => void,
  leave: () => void,
  draw: () => void,
  lights: () => void,
) {
  const walker = new Walker(solids),
    art = furnish(root, solids);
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
  const sessions = new Sessions(art.actions, store, save);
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
  hud.innerHTML = `<div class="walkHead"><div><small id="levelName"></small><strong id="place"></strong></div><div><span id="saveState">Local project</span> &nbsp; <kbd>Esc</kbd> Overview</div></div>
 <div id="dot"></div><div id="walkFoot"><div id="feedback"></div><div id="verb"></div>
 <div class="tips"><span><kbd>WASD</kbd> Move</span><span id="look"></span><span><kbd>E</kbd> Use</span><span><kbd>N</kbd> Day / night</span><span><kbd>P</kbd> Save</span><span><kbd>Z</kbd> Undo fabric</span></div></div>`;
  document.body.append(hud);
  const start = document.createElement("button");
  start.id = "walk";
  start.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 21h18M6 21V4h12v17M7 4l8 3v14m-3-8h.3"/></svg> Walk inside';
  document.querySelector("main")!.append(start);
  const lock = () => {
    try {
      canvas
        .requestPointerLock()
        ?.catch(() => note("Drag to look · arrow keys also work"));
    } catch {
      note("Drag to look");
    }
  };
  const atStairs = () =>
    Math.abs(feet.x - (cx + R + 0.63)) < 1.18 &&
    Math.abs(feet.z - cz) < 0.88 &&
    (feet.y === 0 || feet.y === height);
  function stop() {
    if (!active) return;
    active = false;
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
  }
  start.onclick = () => {
    enter();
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
    if (path.length || sessions.active) {
      path = [];
      sessions.cancel();
      note("Cancelled");
      return true;
    }
    return false;
  }
  document.addEventListener("pointerlockchange", () => {
    if (active && !document.pointerLockElement) {
      held.clear();
      if (!cancel()) stop();
    }
  });
  canvas.addEventListener("mousedown", (e) => {
    if (active && e.button === 0) drag = true;
  });
  window.addEventListener("mouseup", () => (drag = false));
  document.addEventListener("mousemove", (e) => {
    if (
      !active ||
      path.length ||
      sessions.active ||
      (!drag && document.pointerLockElement !== canvas)
    )
      return;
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
    e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    if (e.code === "Escape") {
      if (!cancel()) stop();
      return;
    }
    if (e.code === "KeyQ") {
      cancel();
      return;
    }
    if (path.length || sessions.active) return;
    if (e.code === "KeyN") lights();
    if (e.code === "KeyP") {
      if (save()) note("Project saved");
    }
    if (e.code === "KeyC" && atStairs()) {
      path = stairs(feet.y === 0);
      pitch = -0.08;
      return;
    }
    if (e.code === "KeyZ" || (e.code === "KeyM" && aim?.kind === "seat")) {
      if (store.material(e.code === "KeyZ")) {
        art.finish(store.state.finish);
        save();
        note("Upholstery · " + store.state.finish);
      } else note("No fabric changes to undo");
    }
    if (e.code === "KeyT" && sessions.seated) {
      const tv = art.actions.find((a) => a.kind === "media")!;
      tv.render(+!sessions.on(tv));
      store.state.flags[tv.id] = !sessions.on(tv);
      save();
    }
    if (e.code === "KeyE" && aim) {
      if (aim.kind === "seat" && !sessions.seated) {
        standYaw = yaw;
        standPitch = pitch;
      }
      if (!sessions.start(aim, feet)) note("Step back to clear the door");
    }
  });
  const key = (id: string) => +held.has(id);
  function advance(dt: number) {
    if (path.length) {
      let remaining = dt * 1.65;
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
    const f = key("KeyW") - key("KeyS"),
      r = key("KeyD") - key("KeyA"),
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
    const upper = feet.y === height,
      flight = feet.y > 0 && !upper;
    const room = floors[upper ? 2 : 1].rooms.find((a) => {
      const [x, z, w, d] = a.rectM;
      return feet.x >= x && feet.x < x + w && feet.z >= z && feet.z < z + d;
    });
    $("levelName").textContent = flight
      ? "HELIX · " + feet.y.toFixed(2) + " M"
      : upper
        ? "UPPER · 03.30 M"
        : feet.z > D
          ? "SOUTH APPROACH"
          : "GROUND · 00.00 M";
    $("place").textContent = flight
      ? "Spiral stair"
      : feet.z > D
        ? "Main entrance"
        : (room?.name ??
          (upper && Math.hypot(feet.x - cx, feet.z - cz) < R
            ? "Glass bridge"
            : "Atrium gallery"));
    $("look").textContent =
      document.pointerLockElement === canvas
        ? "Mouse look"
        : "Drag or arrows to look";
    $("feedback").textContent = now < until ? message : "";
    $("verb").textContent =
      path.length || sessions.active
        ? "Q  ·  Cancel"
        : atStairs()
          ? "C  ·  " + (upper ? "Descend to ground" : "Climb to upper gallery")
          : aim
            ? "E  ·  " +
              aim.labels[+sessions.on(aim)] +
              (aim.kind === "seat"
                ? "     M  ·  Fabric / " +
                  store.state.finish +
                  (sessions.seated ? "     T  ·  Film" : "")
                : "")
            : flight
              ? "WASD  ·  Follow the curve"
              : "";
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
    media: art.tv,
  };
}
