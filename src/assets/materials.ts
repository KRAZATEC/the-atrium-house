import * as T from "three";
function surface(color: number, roughness = 0.78, metalness = 0, opacity = 1) {
  return new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
    side: T.DoubleSide,
  });
}
export const mat = {
  stone: surface(0xe2cba8),
  wall: surface(0xffefd6),
  trim: surface(0xb59b79),
  floor: surface(0xe6d5b9),
  ceiling: surface(0xfff4da),
  teak: surface(0x754326),
  oak: surface(0xc69768),
  bronze: surface(0x392f27, 0.36, 0.65),
  gold: surface(0xd9a65d, 0.32, 0.62),
  glass: surface(0x6495a1, 0.14, 0.36, 0.38),
  deck: surface(0x66c5cd, 0.19, 0.2, 0.65),
  water: surface(0x238b93, 0.16, 0.32, 0.9),
  grass: surface(0x71874b),
  deep: surface(0x244c33),
  leaf: surface(0x568036),
  lime: surface(0x98aa45),
  road: surface(0x666563),
  soil: surface(0x4c3725),
  paving: surface(0xc3b297),
  glow: new T.MeshStandardMaterial({
    color: 0xffd696,
    emissive: 0xffa346,
    emissiveIntensity: 0.5,
  }),
};
export type Finish = keyof typeof mat;
export function textures() {
  let seed = 314;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const key of [
    "stone",
    "teak",
    "oak",
    "floor",
    "grass",
    "water",
    "paving",
  ] as const) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#faf8f4";
    ctx.fillRect(0, 0, 512, 512);
    const wood = key === "teak" || key === "oak";
    for (let i = 0; i < 26000; i++) {
      ctx.fillStyle = "rgba(63,35,12," + rand() * (wood ? 0.075 : 0.09) + ")";
      const x = rand() * 512,
        y = rand() * 512,
        w = wood ? 1.5 : rand() * 6,
        h = wood ? rand() * 110 : rand() * 4;
      ctx.fillRect(x, y, w, h);
      if (y + h > 512) ctx.fillRect(x, y - 512, w, h);
    }
    if (key === "floor" || key === "paving" || wood) {
      ctx.fillStyle = "#0003";
      for (let i = 0; i < 512; i += wood ? 32 : 256)
        ctx.fillRect(i, 0, 1.5, 512);
      if (!wood)
        for (let i = 0; i < 512; i += 256) ctx.fillRect(0, i, 512, 1.5);
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    mat[key].map = map;
    if (key === "water") {
      mat.water.bumpMap = map;
      mat.water.bumpScale = 0.18;
    }
  }
}
