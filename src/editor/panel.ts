import * as T from "three";
import {
  zone,
  zones,
  models,
  initial,
  decodeDesign,
  asPiece,
  type Item,
  type Command,
  type Scene,
} from "./design";
import type { layer } from "./layer";
import "./studio.css";
export function studioPanel(
  link: ReturnType<typeof layer>,
  canvas: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  view: (room?: string) => void,
) {
  const { studio: s } = link;
  const open = document.createElement("button");
  open.id = "design";
  open.textContent = "Design studio";
  document.querySelector("main")!.append(open);
  const panel = document.createElement("section");
  panel.id = "studio";
  document.body.append(panel);
  panel.hidden = true;
  panel.innerHTML = `<div class="tools"><button id="done">← Overview</button><button id="undo">Undo</button><button id="redo">Redo</button></div>
 <div class="desk"><small>THE ATRIUM HOUSE</small><h2>Design studio</h2>
 <select id="room" aria-label="Room"></select>
 <div class="pair"><select id="catalog" aria-label="Catalogue"></select><button id="add">＋ Add</button></div>
 <hr><small>IN THIS ROOM</small><select id="objects" aria-label="Furniture"></select>
 <fieldset id="inspectItem">
 <label>Variant<select id="variant"></select></label>
 <div class="pair"><label>East · m<input type="number" id="east" step=".1"></label><label>South · m<input type="number" id="south" step=".1"></label></div>
 <div class="pair"><button id="rotate">Rotate 90°</button><label>Scale<input type="number" step=".05" min=".8" max="1.2" id="scale"></label></div>
 <div class="pair"><label>Body<input type="color" id="body"></label><label>Frame<input type="color" id="frame"></label></div>
 <div class="pair"><button id="copy">Duplicate</button><button id="remove">Remove</button></div>
 </fieldset>
 <div class="pair"><button id="commit">Apply edit</button><button id="cancel">Cancel</button></div>
 <details open><summary>Lighting & themes</summary>
 <label>Brightness<input id="power" type="range" min="40" max="160" step="5"></label>
 <label>Light<select id="tone"><option>Daylight</option><option>Amber</option><option>Moonlight</option></select></label>
 <div class="pair"><button id="coast">Coastal</button><button id="clay">Terracotta</button></div></details>
 <details><summary>Scenes & files</summary>
 <div class="pair"><input id="titleScene" maxlength="36" placeholder="Scene name"><button id="saveScene">Save scene</button></div>
 <select id="snapshots" aria-label="Scenes"></select>
 <div class="pair"><button id="restore">Restore</button><button id="deleteScene">Delete scene</button></div>
 <div class="pair"><button id="export">Export JSON</button><button id="import">Import JSON</button></div><input id="file" hidden type="file" accept=".json">
 <button id="resetDesign">Original layout</button></details>
 </div><div id="studioHint" role="status"></div>`;
  const el = (id: string) => panel.querySelector<HTMLElement>("#" + id)!;
  const input = (id: string) => el(id) as HTMLInputElement;
  const select = (id: string) => el(id) as HTMLSelectElement;
  const click = (id: string, fn: () => void) => (el(id).onclick = fn);
  const disable = (id: string, v: boolean) =>
    ((el(id) as HTMLButtonElement).disabled = v);
  const label = (m: string) =>
    m === "tea" ? "Tea table" : m[0].toUpperCase() + m.slice(1);
  for (const r of zones)
    select("room").add(
      new Option(
        ["Lower", "Ground", "Upper", "Roof"][r.floor] + " / " + r.name,
        r.id,
      ),
    );
  for (const m of models)
    for (const id of ["variant", "catalog"])
      select(id).add(new Option(label(m), m));
  let room = "library",
    selected = "",
    draft: Item | undefined,
    drag = false,
    moved = false;
  const current = () => s.doc.current;
  const local = () => current().items.filter((a) => a.room === room);
  const original = () => local().find((a) => a.id === selected);
  function hint(msg: string, bad = false) {
    el("studioHint").textContent = msg;
    el("studioHint").classList.toggle("bad", bad);
  }
  function status(a: Item) {
    try {
      const v = structuredClone(current());
      v.items = v.items.filter((t) => t.id !== a.id);
      v.items.push(a);
      s.check({ ...s.doc, current: v, scenes: [] });
      return "";
    } catch (e) {
      return e instanceof Error && !e.message.startsWith("[")
        ? e.message
        : "Check dimensions and scale (80–120%).";
    }
  }
  function show(a?: Item) {
    disable("inspectItem", !a);
    disable("commit", !draft);
    disable("cancel", !draft);
    disable("copy", !original());
    disable("remove", !original());
    if (!a) {
      link.preview();
      return;
    }
    select("variant").value = a.model;
    if (draft && !original() && select("objects").selectedIndex >= 0)
      select("objects").selectedOptions[0].text = "New · " + label(a.model);
    input("east").value = String(a.x);
    input("south").value = String(a.z);
    input("scale").value = String(a.scale);
    for (const id of ["body", "frame"] as const)
      input(id).value =
        a[id] === "original" ? (id === "body" ? "#c3a079" : "#64422c") : a[id];
    const err = draft ? status(a) : "";
    const p = asPiece(a);
    link.preview(a, !!err, !!draft);
    disable("commit", !draft || !!err);
    hint(
      err ||
        label(a.model) +
          "  ·  " +
          p.w.toFixed(2) +
          " × " +
          p.d.toFixed(2) +
          " m   /   " +
          a.turn * 90 +
          "°   ·   Drag to move",
      !!err,
    );
  }
  function refresh(msg = "") {
    draft = undefined;
    drag = false;
    const items = local();
    if (!original()) selected = items[0]?.id ?? "";
    select("objects").replaceChildren(
      ...items.map(
        (t, i) => new Option(label(t.model) + "  ·  " + (i + 1), t.id),
      ),
    );
    select("objects").value = selected;
    const saved = s.doc.scenes;
    select("snapshots").replaceChildren(
      ...saved.map((t, i) => new Option(t.name, String(i))),
    );
    select("snapshots").selectedIndex = saved.length - 1;
    disable("restore", !saved.length);
    disable("deleteScene", !saved.length);
    disable("undo", !s.past.length);
    disable("redo", !s.future.length);
    input("power").value = String(current().light * 100);
    select("tone").value = current().warmth;
    hint("Choose a piece from the catalogue");
    show(original());
    if (msg || s.warning) hint(s.warning || msg, !!s.warning);
  }
  function run(c: Command | "undo" | "redo") {
    try {
      if (typeof c === "string") s.undo(c === "redo");
      else s.run(c);
      link.sync();
      refresh("Design saved locally");
    } catch (e) {
      hint(
        e instanceof Error && !e.message.startsWith("[")
          ? e.message
          : "Invalid design. Current layout preserved.",
        true,
      );
    }
  }
  function edit(delta: Partial<Item>) {
    const a = draft ?? original();
    if (a) {
      draft = { ...a, ...delta };
      show(draft);
    }
  }
  function add(copy = false) {
    const [x, z, w, d] = zone(room).rectM;
    const id =
      "new-" +
      Array.from(crypto.getRandomValues(new Uint32Array(3)), (v) =>
        v.toString(16),
      ).join("-");
    const a: Item = copy
      ? { ...original()!, id }
      : {
          room,
          id,
          x: 0,
          z: 0,
          turn: 0,
          scale: 1,
          body: "original",
          frame: "original",
          model: select("catalog").value as Item["model"],
        };
    const targets = [];
    for (let i = 1; i < w; i += 0.5)
      for (let j = 1; j < d; j += 0.5)
        targets.push({
          x: +(x + i).toFixed(2),
          z: +(z + j).toFixed(2),
          dist: Math.hypot(i - w / 2, j - d / 2),
        });
    targets.sort((a, b) => a.dist - b.dist);
    for (const t of targets) {
      a.x = t.x;
      a.z = t.z;
      if (!status(a)) break;
    }
    draft = a;
    selected = id;
    select("objects").add(new Option("New · " + label(a.model), id));
    select("objects").value = id;
    show(a);
  }
  function close() {
    panel.hidden = true;
    document.body.classList.remove("designing");
    link.preview();
    view();
  }
  open.onclick = () => {
    panel.hidden = false;
    document.body.classList.add("designing");
    select("room").value = room;
    view(room);
    refresh();
  };
  click("done", close);
  select("room").onchange = () => {
    room = select("room").value;
    view(room);
    refresh();
  };
  select("objects").onchange = () => {
    selected = select("objects").value;
    refresh();
  };
  click("add", () => add());
  click("copy", () => add(true));
  click("remove", () => run({ type: "remove", id: selected }));
  click("commit", () => {
    if (draft) run({ type: "put", item: draft });
  });
  click("cancel", () => refresh());
  click("rotate", () => edit({ turn: ((draft ?? original())!.turn + 1) % 4 }));
  select("variant").onchange = () =>
    edit({ model: select("variant").value as Item["model"] });
  for (const [id, k] of [
    ["east", "x"],
    ["south", "z"],
    ["scale", "scale"],
  ] as const)
    input(id).onchange = () => edit({ [k]: Number(input(id).value) });
  for (const id of ["body", "frame"] as const)
    input(id).onchange = () => edit({ [id]: input(id).value });
  click("undo", () => run("undo"));
  click("redo", () => run("redo"));
  function scene(delta: Partial<Scene>) {
    run({ type: "scene", value: { ...current(), ...delta } });
  }
  input("power").onchange = () => scene({ light: +input("power").value / 100 });
  select("tone").onchange = () =>
    scene({ warmth: select("tone").value as Scene["warmth"] });
  for (const theme of ["coast", "clay"])
    click(theme, () => {
      const cool = theme === "coast";
      scene({
        warmth: cool ? "Daylight" : "Amber",
        light: cool ? 1.15 : 0.9,
        items: current().items.map((a) =>
          a.room === room
            ? {
                ...a,
                frame: cool ? "#685341" : "#40271c",
                body: cool ? "#62968d" : "#bb6544",
              }
            : a,
        ),
      });
    });
  click("saveScene", () =>
    run({
      type: "save",
      name:
        input("titleScene").value.trim() ||
        "Scene " + (s.doc.scenes.length + 1),
    }),
  );
  click("restore", () =>
    scene(s.doc.scenes[select("snapshots").selectedIndex].value),
  );
  click("deleteScene", () =>
    run({ type: "delete", index: select("snapshots").selectedIndex }),
  );
  click("resetDesign", () => scene(initial().current));
  click("export", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(s.doc, null, 2)], { type: "application/json" }),
    );
    a.download = "Atrium.design.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  });
  click("import", () => input("file").click());
  input("file").onchange = async () => {
    const f = input("file").files?.[0];
    input("file").value = "";
    if (!f) return;
    try {
      if (f.size > 1000000) throw Error();
      run({ type: "import", value: decodeDesign(await f.text()) });
    } catch {
      hint("Invalid file. Current design preserved.", true);
    }
  };
  function point(e: PointerEvent) {
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    return ray;
  }
  const at = new T.Vector3();
  function position(e: PointerEvent) {
    point(e).ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -zone(room).y),
      at,
    );
    return at;
  }
  let dx = 0,
    dz = 0;
  canvas.addEventListener("pointerdown", (e) => {
    if (panel.hidden || e.button !== 0) return;
    const hit = point(e)
      .intersectObjects(link.groups[zone(room).floor].children, true)
      .find((h) => h.object.userData.ids);
    const a = local().find(
      (t) => t.id === hit?.object.userData.ids[hit.instanceId!],
    );
    if (a && !draft) {
      selected = a.id;
      refresh();
    }
    if (!a && !draft) return;
    const start = position(e),
      p = draft ?? a!;
    dx = p.x - start.x;
    dz = p.z - start.z;
    if (!a && draft) {
      dx = dz = 0;
      edit({
        x: Math.round(start.x * 10) / 10,
        z: Math.round(start.z * 10) / 10,
      });
    }
    drag = true;
    moved = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (panel.hidden || !drag) return;
    const p = position(e);
    moved = true;
    edit({
      x: Math.round((p.x + dx) * 10) / 10,
      z: Math.round((p.z + dz) * 10) / 10,
    });
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = false;
    if (moved) moved = false;
  });
  window.addEventListener(
    "keydown",
    (e) => {
      if (panel.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (draft) refresh();
        else close();
      }
      if (
        e.ctrlKey &&
        e.key === "z" &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        run(e.shiftKey ? "redo" : "undo");
      }
    },
    true,
  );
  return () => !panel.hidden;
}
