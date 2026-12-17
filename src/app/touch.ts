import { $ } from "./ui";
import "./touch.css";

export const coarse =
  matchMedia("(any-pointer: coarse)").matches || navigator.maxTouchPoints > 0;
export function touchControls(
  canvas: HTMLCanvasElement,
  active: () => boolean,
  command: (code: string) => void,
  look: (dx: number, dy: number) => void,
  interrupt: () => void,
) {
  const root = document.createElement("div");
  root.id = "handset";
  const button = (key: string, name: string) =>
    '<button type="button" data-key="' + key + '">' + name + "</button>";
  root.innerHTML =
    '<div id="touchBar">' +
    button("Escape", "Back") +
    button("Tab", "Map") +
    button("KeyV", "Camera") +
    '<button id="more7" aria-expanded="false">More</button></div><div hidden id="extras7">' +
    [
      ["KeyN", "Day / night"],
      ["KeyJ", "Mute"],
      ["KeyK", "Bookmark"],
      ["KeyP", "Save"],
      ["BracketLeft", "Quieter"],
      ["BracketRight", "Louder"],
      ["KeyZ", "Undo fabric"],
    ]
      .map(([k, n]) => button(k, n))
      .join("") +
    '</div><div id="stick" aria-label="Drag to move" role="img"><i></i></div><div id="actions7"></div>';
  $("hud").append(root);
  const pad = $("stick"),
    knob = pad.firstElementChild as HTMLElement,
    extra = $("extras7");
  const axis = { x: 0, y: 0 };
  let move = -1,
    turn = -1,
    x = 0,
    y = 0,
    previous = "";
  const more = (show: boolean) => {
    extra.hidden = !show;
    $("more7").setAttribute("aria-expanded", String(show));
  };
  $("more7").onclick = () => more(extra.hidden);
  root.onclick = (e) => {
    const key = (e.target as HTMLElement).closest("button")?.dataset.key;
    if (key) {
      more(false);
      reset();
      command(key);
    }
  };
  const close = document.createElement("button");
  close.id = "return7";
  close.textContent = "Return to walk";
  close.onclick = () => command("Tab");
  $("locator").append(close);
  function reset() {
    move = turn = -1;
    axis.x = axis.y = 0;
    knob.style.transform = "";
  }
  function steer(e: PointerEvent) {
    if (move !== e.pointerId) return;
    const r = pad.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    const range = r.width * 0.32,
      m = Math.max(range, Math.hypot(dx, dy));
    axis.x = dx / m;
    axis.y = -dy / m;
    knob.style.transform =
      "translate(" + axis.x * range + "px," + -axis.y * range + "px)";
    if (Math.hypot(dx, dy) > 3) interrupt();
  }
  pad.onpointerdown = (e) => {
    if (move !== -1) return;
    move = e.pointerId;
    pad.setPointerCapture(move);
    steer(e);
  };
  pad.onpointermove = steer;
  pad.onlostpointercapture = (e) => {
    if (e.pointerId === move) {
      move = -1;
      axis.x = axis.y = 0;
      knob.style.transform = "";
    }
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!active() || e.pointerType === "mouse" || turn !== -1) return;
    turn = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    canvas.setPointerCapture(turn);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (turn !== e.pointerId || !active()) return;
    look(e.clientX - x, e.clientY - y);
    x = e.clientX;
    y = e.clientY;
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId === turn) turn = -1;
  });
  for (const event of ["resize", "blur", "pagehide"])
    window.addEventListener(event, reset);
  return {
    axis,
    reset,
    update(actions: [string, string][], muted: boolean) {
      const mute = extra.querySelector('[data-key="KeyJ"]')!;
      const label = muted ? "Unmute" : "Mute";
      if (mute.textContent !== label) mute.textContent = label;
      const stamp = JSON.stringify(actions);
      if (stamp === previous) return;
      previous = stamp;
      $("actions7").replaceChildren(
        ...actions.map(([key, text]) => {
          const b = document.createElement("button");
          b.dataset.key = key;
          b.textContent = text;
          return b;
        }),
      );
    },
  };
}
