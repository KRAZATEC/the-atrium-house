import * as T from "three";
import type { play } from "../app/play";
import {
  type Pose,
  type Mix,
  type Shot,
  applyDevices,
  capture,
  devices,
  presets,
  schema,
  key,
  loadBook,
  dark,
} from "../environment/state";
import { safe, clear, between, locations } from "./path";
import { zone, zones } from "../editor/design";
import "./director.css";
export function director(
  player: ReturnType<typeof play>,
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  night: boolean,
  change: (night: boolean) => void,
  toggle: (open: boolean) => void,
  draw: () => void,
) {
  const { sessions, house, walker } = player,
    book = loadBook(night);
  let data = book.data;
  data.settings = capture(sessions, data.settings);
  let mix = data.settings,
    pose = locations[2],
    photo = false,
    drag = false,
    exporting = false;
  let tour:
    | {
        start: number;
        index: number;
        before: Mix;
        pose: Pose;
        canGlide: boolean[];
      }
    | undefined;
  const open = document.createElement("button");
  open.id = "livingMode";
  open.textContent = "Atmosphere & director";
  document.querySelector("main")!.append(open);
  const panel = document.createElement("section");
  panel.id = "director";
  panel.hidden = true;
  document.body.append(panel);
  panel.innerHTML = `<div class="control6"><div class="line6"><small>ATRIUM HOUSE</small><button id="back6">Exit ×</button></div>
 <h2>Living environment</h2>
 <div class="line6"><button id="mood6">Atmosphere</button><button id="camera6">Director</button></div>
 <div id="mix6"><div id="presets6"></div>
 <label>Time<input id="hour6" type="time" step="60"></label>
 <label>Rain<input id="rain6" type="range"></label>
 <label>Interior light<input id="light6" type="range" max="200"></label>
 <label>Ambience<input id="sound6" type="range"></label>
 <button id="mute6"></button>
 <details open><summary>Smart home</summary><div id="devices6"></div></details>
 <details open><summary>Saved atmospheres</summary><div class="line6"><input id="name6" placeholder="Scene name" maxlength="42"><button id="save6">Save</button></div><div id="saved6"></div></details></div>
 <div id="photo6" hidden><label>View<select id="place6"></select></label>
 <p>Drag to look around. Press K while walking to bookmark a view.</p>
 <label>Lens · vertical FOV<input id="lens6" type="range" min="18" max="95"></label>
 <label>Pitch<input id="pitch6" type="range" min="-87" max="87"></label>
 <button id="png6">Download photo · PNG</button>
 <hr><label>Shot length<input id="duration6" type="number" min="1" max="20" value="4"> s</label>
 <label>Arrival<select id="transition6"><option>Glide</option><option>Fade</option><option>Cut</option></select></label>
 <div class="line6"><input id="shotName6" maxlength="42" placeholder="Shot name"><button id="append6">Add shot</button></div>
 <div id="timeline6"></div><button id="play6">Play tour</button>
 <p>Each shot includes the current atmosphere. Blocked glides use a fade.</p>
 </div>
 <details><summary id="visited6">Discovery</summary><div id="journal6"></div></details>
 <div class="line6"><button id="out6">Export JSON</button><button id="in6">Import JSON</button><input id="file6" hidden type="file" accept=".json"></div>
 <p id="notice6" role="status"></p></div><div id="fade6"></div><button id="stop6" hidden>Stop tour · Esc</button>`;
  const $ = (id: string) => panel.querySelector<HTMLElement>("#" + id + "6")!;
  const field = (id: string) => $(id) as HTMLInputElement;
  const action = (id: string, fn: () => void) => ($(id).onclick = fn);
  function message(t: string) {
    $("notice").textContent = t;
  }
  function save() {
    if (book.locked) {
      message("Session only · unreadable local file preserved");
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(schema.parse(data)));
    } catch {
      message("Local storage unavailable · export your changes");
    }
  }
  function button(parent: string, text: string, fn: () => void) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = fn;
    $(parent).append(b);
    return b;
  }
  function download(blob: Blob, name: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Atrium-" + name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function views() {
    return [...locations, ...data.marks];
  }
  function controls() {
    const minutes = Math.round(mix.hour * 60);
    field("hour").value = [Math.floor(minutes / 60), minutes % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":");
    for (const k of ["rain", "light", "sound"])
      field(k).value = String(
        Math.round(
          100 *
            (k === "sound"
              ? mix.ambience
              : k === "light"
                ? mix.light
                : mix.rain),
        ),
      );
    $("mute").textContent = house.sound.muted ? "Unmute audio" : "Mute audio";
    $("presets").replaceChildren();
    for (const p of presets)
      button("presets", p.name, () => set(p)).setAttribute(
        "aria-pressed",
        String(mix.name === p.name),
      );
    $("devices").replaceChildren();
    for (const d of devices) {
      const b = button("devices", d.name, () =>
        set({
          ...mix,
          name: "Custom",
          switches: { ...mix.switches, [d.id]: !mix.switches[d.id] },
        }),
      );
      b.dataset.device = d.id;
      b.setAttribute("aria-pressed", String(mix.switches[d.id]));
    }
    $("saved").replaceChildren();
    data.scenes.forEach((m, i) => {
      button("saved", m.name, () => set(m));
      button("saved", "Delete", () => {
        data.scenes.splice(i, 1);
        save();
        controls();
      });
    });
    const list = $("place") as HTMLSelectElement;
    list.replaceChildren();
    views().forEach((v, i) => {
      const opt = new Option(v.name, String(i));
      opt.disabled = !safe(v, walker);
      list.add(opt);
    });
    list.selectedIndex = views().findIndex((v) =>
      v.feet.every((n, i) => n === pose.feet[i]),
    );
    field("lens").value = String(pose.lens);
    field("pitch").value = String((pose.pitch * 180) / Math.PI);
    $("timeline").replaceChildren();
    data.shots.forEach((v, i) => {
      button(
        "timeline",
        i + 1 + "  " + v.name + " · " + v.seconds + "s",
        () => {
          if (!safe(v, walker))
            return message("View blocked by furniture or a door");
          pose = v;
          set(v.mix);
        },
      );
      const up = button("timeline", "↑", () => {
        [data.shots[i - 1], data.shots[i]] = [v, data.shots[i - 1]];
        save();
        controls();
      });
      up.disabled = i === 0;
      up.title = "Move earlier";
      const del = button("timeline", "×", () => {
        data.shots.splice(i, 1);
        save();
        controls();
      });
      del.title = "Delete shot";
    });
    field("play").disabled = data.shots.length < 2;
    $("visited").textContent =
      "Discovery · " + data.visited.length + " / " + zones.length;
    $("journal").textContent =
      zones
        .filter((z) => data.visited.includes(z.id))
        .map((z) => z.name)
        .join(" · ") || "Walk into rooms to discover them.";
  }
  function set(next: Mix, temporary = false) {
    applyDevices(sessions, next);
    mix = next;
    if (!temporary) {
      data.settings = next;
      sessions.store.save();
      save();
      controls();
      message(next.name);
    }
    change(dark(next.hour));
  }
  function tab(value: boolean) {
    if (photo && !value) {
      house.stop();
      house.sound.start();
    }
    photo = value;
    $("photo").hidden = !photo;
    $("mix").hidden = photo;
    $("camera").setAttribute("aria-pressed", String(photo));
    $("mood").setAttribute("aria-pressed", String(!photo));
    if (!photo) toggle(true);
    controls();
    draw();
  }
  open.onclick = () => {
    data.settings = mix = capture(sessions, data.settings);
    panel.hidden = false;
    document.body.classList.add("directing");
    toggle(true);
    house.sound.start();
    pose =
      locations.find((p) => p.name === "Atrium gallery" && safe(p, walker)) ??
      locations.find((p) => safe(p, walker))!;
    tab(false);
    message(mix.name);
  };
  function stop() {
    if (!tour) return;
    const back = tour;
    tour = undefined;
    pose = back.pose;
    $("fade").style.opacity = "0";
    panel.classList.remove("touring");
    $("stop").hidden = true;
    set(back.before, true);
    controls();
    draw();
  }
  function close() {
    stop();
    drag = false;
    panel.hidden = true;
    document.body.classList.remove("directing");
    house.stop();
    toggle(false);
  }
  action("back", close);
  action("mood", () => tab(false));
  action("camera", () => tab(true));
  action("mute", () => {
    sessions.store.state.flags["audio.muted"] = !house.sound.muted;
    house.sound.adjust();
    sessions.store.save();
    controls();
  });
  for (const k of ["rain", "light", "sound", "hour"])
    field(k).onchange = () => {
      const v = field(k).value;
      if (!v) return;
      const [h, m] = v.split(":").map(Number);
      set({
        ...mix,
        name: "Custom",
        [k === "sound" ? "ambience" : k]: k === "hour" ? h + m / 60 : +v / 100,
      });
    };
  action("save", () => {
    if (data.scenes.length >= 16) return message("Delete a scene first");
    data.scenes.push({
      ...mix,
      name:
        field("name").value.trim() || "Atmosphere " + (data.scenes.length + 1),
    });
    save();
    controls();
  });
  field("place").onchange = () => {
    pose = views()[+field("place").value];
    controls();
    draw();
  };
  field("lens").oninput = () => {
    pose = { ...pose, lens: +field("lens").value };
    draw();
  };
  field("pitch").oninput = () => {
    pose = { ...pose, pitch: (+field("pitch").value * Math.PI) / 180 };
    draw();
  };
  action("png", () => {
    exporting = true;
    draw();
  });
  action("append", () => {
    if (data.shots.length >= 32) return message("Delete a shot first");
    const seconds = +field("duration").value;
    if (seconds < 1 || seconds > 20) return message("Choose 1 to 20 seconds");
    data.shots.push({
      ...pose,
      mix,
      seconds,
      name: field("shotName").value.trim() || pose.name,
      transition: field("transition").value as Shot["transition"],
    });
    save();
    controls();
    message("Shot saved");
  });
  action("play", () => {
    const shots = data.shots;
    if (shots.some((p) => !safe(p, walker)))
      return message("A shot is blocked. Move furniture or reopen the door.");
    tour = {
      start: performance.now(),
      index: 0,
      before: mix,
      pose,
      canGlide: shots.map((p, i) => !!i && clear(shots[i - 1], p, walker)),
    };
    pose = shots[0];
    set(shots[0].mix, true);
    panel.classList.add("touring");
    $("stop").hidden = false;
    draw();
  });
  action("stop", stop);
  action("out", () =>
    download(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      "director.json",
    ),
  );
  action("in", () => field("file").click());
  field("file").onchange = async () => {
    const f = field("file").files?.[0];
    field("file").value = "";
    if (!f) return;
    try {
      if (f.size > 500000) throw Error();
      const v = schema.parse(JSON.parse(await f.text()));
      if (
        panel.hidden ||
        tour ||
        [...v.shots, ...v.marks].some((p) => !safe(p, walker)) ||
        v.visited.some((id) => !zone(id))
      )
        throw Error();
      data = v;
      set(v.settings);
      message("Imported scenes and shots");
    } catch {
      message("Invalid or blocked views. Current collection preserved.");
    }
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (panel.hidden) return;
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        if (tour) stop();
        else close();
      }
    },
    true,
  );
  canvas.addEventListener("pointerdown", (e) => {
    if (photo && !panel.hidden && !tour) {
      drag = true;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener("lostpointercapture", () => (drag = false));
  canvas.addEventListener("pointermove", (e) => {
    if (drag && !tour) {
      pose = {
        ...pose,
        yaw: pose.yaw - e.movementX * 0.003,
        pitch: T.MathUtils.clamp(pose.pitch - e.movementY * 0.003, -1.51, 1.51),
      };
      field("pitch").value = String((pose.pitch * 180) / Math.PI);
      draw();
    }
  });
  player.events.visit = (id) => {
    if (zone(id) && !data.visited.includes(id)) {
      data.visited.push(id);
      save();
    }
  };
  player.events.mark = (feet, yaw, pitch) => {
    const p = {
      feet: feet.toArray(),
      yaw,
      pitch,
      lens: 65,
      name: "Bookmark " + (data.marks.length + 1),
    };
    if (!safe(p, walker)) return "Choose clear floor away from stairs";
    if (data.marks.length >= 32) return "Bookmark limit reached";
    data.marks.push(p);
    save();
    return "View saved · Director";
  };
  function advance(now: number) {
    if (!tour) return;
    const a = data.shots[tour.index],
      b = data.shots[tour.index + 1];
    const elapsed = (now - tour.start) / 1000;
    if (elapsed >= a.seconds) {
      if (!b) {
        stop();
        return;
      }
      tour.index++;
      tour.start = now;
      pose = b;
      set(b.mix, true);
      $("fade").style.opacity = "0";
      return;
    }
    if (!b || document.body.classList.contains("motion")) return;
    const t = Math.max(0, (elapsed / a.seconds - 0.48) / 0.52);
    if (b.transition === "Glide" && tour.canGlide[tour.index + 1])
      pose = between(a, b, t);
    else if (b.transition !== "Cut") {
      $("fade").style.opacity = String(Math.sin(t * Math.PI));
      if (t >= 0.5 && pose !== b) {
        pose = b;
        set(b.mix, true);
      }
    }
  }
  return {
    get open() {
      return !panel.hidden;
    },
    get settings() {
      return mix;
    },
    manual(n: boolean) {
      data.settings = mix = {
        ...mix,
        name: n ? "Night" : "Daylight",
        hour: n ? 22 : 12,
      };
      save();
    },
    before(now: number) {
      house.sound.weather(mix.ambience, mix.rain);
      if (panel.hidden) return;
      advance(now);
      if (photo) {
        const feet = new T.Vector3(...pose.feet);
        camera.clearViewOffset();
        camera.position.copy(feet);
        camera.position.y += 1.62;
        camera.rotation.set(pose.pitch, pose.yaw, 0, "YXZ");
        const room = zones.find((r) => {
          const [x, z, w, d] = r.rectM;
          return (
            r.y === feet.y &&
            feet.x >= x &&
            feet.x <= x + w &&
            feet.z >= z &&
            feet.z <= z + d
          );
        });
        house.frame(camera, feet, room?.id ?? "gallery", now);
        camera.fov = pose.lens;
        camera.updateProjectionMatrix();
      } else
        house.sound.listen(
          camera.position,
          camera.getWorldDirection(new T.Vector3()),
          mix.name,
        );
      if (photo || mix.rain) draw();
    },
    after() {
      if (exporting) {
        exporting = false;
        canvas.toBlob((b) => {
          if (b) download(b, "photo.png");
        });
      }
    },
  };
}
