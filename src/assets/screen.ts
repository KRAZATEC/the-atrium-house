import * as T from "three";
// Local motion artwork, generated entirely on the screen canvas.
export function screen() {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 360;
  const ctx = c.getContext("2d")!,
    map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({ map, toneMapped: false });
  let playing = false,
    last = -1;
  function frame(time: number) {
    if (!playing || time - last < 50) return;
    last = time;
    const t = time / 1600;
    const sky = ctx.createLinearGradient(0, 0, 0, 360);
    sky.addColorStop(0, "#26465e");
    sky.addColorStop(0.6, "#f7ac75");
    sky.addColorStop(1, "#233f55");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 640, 360);
    ctx.fillStyle = "#ffedbb";
    ctx.beginPath();
    ctx.arc(410, 146 + Math.sin(t * 0.4) * 35, 47, 0, 7);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = ["#986d6d", "#785c64", "#47505a", "#243f4b", "#132f37"][
        i
      ];
      ctx.beginPath();
      ctx.moveTo(0, 360);
      for (let x = 0; x <= 640; x += 2)
        ctx.lineTo(
          x,
          189 +
            i * 33 +
            Math.sin(x * 0.017 + i * 2 + t * 0.35) * 39 +
            Math.cos(x * 0.046 + t + i) * 8,
        );
      ctx.lineTo(640, 360);
      ctx.fill();
    }
    map.needsUpdate = true;
  }
  function set(t: number) {
    playing = t >= 0.5;
    if (!playing) {
      ctx.fillStyle = "#132124";
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = "#eee6ce";
      ctx.font = "22px Georgia";
      ctx.textAlign = "center";
      ctx.fillText("A T R I U M    /    S U N S E T", 320, 183);
      map.needsUpdate = true;
    } else frame(performance.now());
  }
  return {
    material,
    set,
    frame,
    get playing() {
      return playing;
    },
  };
}
