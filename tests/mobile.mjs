import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const s = await preview({
  base: "/house/",
  preview: { host: "127.0.0.1", port: 4196, strictPort: true },
});
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const c = await p.context().newCDPSession(p);
  const send = (type, ...pts) =>
    c.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pts.map(([x, y], id) => ({ x, y, id })),
    });
  const tap = (id) => p.locator(id).tap();
  const shot = async (id) => {
    await p.screenshot({ path: "evidence/" + id + ".png", scale: "css" });
    console.log(id);
  };
  const wait = () =>
    p.waitForSelector('body[data-kit="20"] canvas[data-tier="low"]');
  await p.goto(s.resolvedUrls.local[0]);
  await wait();
  await tap("#doll");
  await tap("#ground");
  await p.waitForSelector('canvas[data-visible="ground"]');
  await shot("mobile-doll");
  const pos = await p.locator("canvas").getAttribute("data-camera");
  await send("touchStart", [130, 360], [240, 460]);
  await send("touchMove", [95, 330], [270, 490]);
  await send("touchEnd");
  await p.waitForFunction(
    (v) => document.querySelector("canvas").dataset.camera !== v,
    pos,
  );
  await tap("#settings");
  assert.ok(await p.isChecked("#motion7"));
  await tap("#contrast7");
  await tap("#medium");
  await p.waitForSelector('canvas[data-tier="medium"]');
  await tap("#settings");
  await tap("#low");
  await p.reload();
  await wait();
  assert.ok(
    await p.evaluate(() => document.body.classList.contains("contrast")),
  );
  await tap("#walk");
  await p.waitForSelector('canvas[data-target="foyer.entry"]');
  assert.ok(await p.evaluate(() => !document.pointerLockElement));
  await shot("mobile-entry");
  await tap("[data-key=KeyE]");
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("atrium.slice.v2"))?.flags["foyer.entry"],
  );
  const box = await p.locator("#stick").boundingBox(),
    x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await send("touchStart", [x, y]);
  await send("touchMove", [x, y - 40]);
  await p.waitForFunction(
    () => +document.querySelector("canvas").dataset.feet.split(",")[2] < 21.8,
  );
  await send("touchStart", [x, y - 40], [245, 410]);
  await send("touchMove", [x, y - 40], [290, 416]);
  await send("touchCancel");
  await p.waitForFunction(
    () => Math.abs(+document.querySelector("canvas").dataset.yaw) > 0.1,
  );
  await p.waitForTimeout(500);
  const feet = () => p.locator("canvas").getAttribute("data-feet");
  const stopped = await feet();
  await p.waitForTimeout(500);
  assert.equal(await feet(), stopped);
  await tap("[data-key=KeyV]");
  await p.waitForSelector('canvas[data-perspective="third"]');
  await tap("[data-key=Tab]");
  await tap("#levelsMenu button:last-child");
  await shot("mobile-map");
  await tap("#return7");
  await tap("[data-key=Tab]");
  await p.keyboard.press("ArrowLeft");
  await p.waitForSelector(
    '#levelsMenu button:first-child[aria-pressed="true"]',
  );
  await p.keyboard.press("ArrowRight");
  const target = await p.locator("#planMap").evaluate((svg) => {
    const pt = new DOMPoint(10 + 17 * 20, 9 + 19.8 * 20).matrixTransform(
      svg.getScreenCTM(),
    );
    return [pt.x, pt.y];
  });
  await p.touchscreen.tap(...target);
  await p.waitForSelector("#locator:not(.expanded)", { state: "attached" });
  await p.waitForSelector("#stick");
  await p.waitForFunction(
    () =>
      Math.abs(
        +document.querySelector("canvas").dataset.feet.split(",")[2] - 19.8,
      ) < 0.16,
  );
  await p.waitForSelector('canvas[data-path="0"]');
  await send("touchStart", [x, y - 28]);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(400);
  const rotated = await feet();
  await p.waitForTimeout(350);
  assert.equal(await feet(), rotated);
  await send("touchEnd");
  await shot("mobile-landscape");
  await tap("#more7");
  await tap("[data-key=KeyK]");
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem("atrium.director.v1"))?.marks.length,
  );
  await tap("[data-key=Escape]");
  await p.waitForSelector("#walk");
  assert.equal(await p.evaluate(() => document.activeElement.id), "walk");
  await p.locator("canvas").focus();
  const before = await p.locator("canvas").getAttribute("data-camera");
  await p.keyboard.press("ArrowRight");
  await p.waitForFunction(
    (v) => document.querySelector("canvas").dataset.camera !== v,
    before,
  );
  assert.deepEqual(errors, []);
  console.log("Touch passed");
} finally {
  await b.close();
  s.httpServer.closeAllConnections();
  s.httpServer.close();
}
