import { drive } from "./driver.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const server = await preview({
  preview: { host: "127.0.0.1", port: 4190, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  page.setDefaultTimeout(90000);
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('canvas[data-plants="areca"]');
  await page.locator("#walk").click();
  await page.waitForSelector("canvas[data-feet]");
  const play = await drive(page);
  await play(() => {
    use("foyer.entry");
    press("KeyV");
    const travel = (i, x, z) => {
      const map = document.getElementById("planMap");
      if (!document.querySelector("#locator.expanded")) press("Tab", 0.1);
      document.querySelectorAll("#levelsMenu button")[i].click();
      const pt = new DOMPoint(x * 20 + 10, z * 20 + 9).matrixTransform(
        map.getScreenCTM(),
      );
      map.dispatchEvent(
        new MouseEvent("click", {
          clientX: Math.round(pt.x),
          clientY: Math.round(pt.y),
          bubbles: true,
        }),
      );
    };
    const walk = (i, x, z) => {
      travel(i, x, z);
      check(
        !document.querySelector("#locator.expanded"),
        "failed " +
          [i, x, z] +
          ": " +
          document.getElementById("mapText").textContent,
      );
      step(0.05);
      for (
        let k = 0;
        k < 800 && +document.querySelector("canvas").dataset.path;
        k++
      )
        step(0.1);
      const [a, y, b] = coords();
      check(
        Math.hypot(a - x, b - z, y - (i - 1) * 3.3) < 0.1,
        "route " + [i, x, z] + " ended at " + coords(),
      );
    };
    Object.assign(window, { travel, walk });
    check(document.body.dataset.kit === "20", "model load");
    press("KeyJ");
    check(flags().flags["audio.muted"], "mute");
    press("KeyJ");
    press("BracketRight");
    check(Math.abs(flags().volume - 0.45) < 0.001, "volume");
    walk(1, 28, 18.7);
    look(-2.31);
    return coords();
  }, "conservatory");
  await play(() => {
    walk(1, 29.4, 2.72);
    look(0, -0.15);
    use("kitchen.espresso.0", "KeyE");
    run(1.4);
    check(flags().flags["kitchen.espresso.0"], "espresso");
    return coords();
  }, "coffee");
  await play(() => {
    walk(0, 6, 2.9);
    look(0);
    use("cinema.screen.0");
    check(flags().flags["cinema.screen.0"], "projector");
    walk(0, 6, 9.98);
    look(0);
    return coords();
  }, "screening");
  await play(() => {
    walk(0, 27.5, 2.72);
    look(0);
    press("Digit2");
    check(flags().flags["vinyl.second"], "record selector");
    use("vinyl.jukebox.3");
    run(2);
    check(+document.querySelector("canvas").dataset.sources === 1, "duplicate");
    use("vinyl.jukebox.3");
    check(+document.querySelector("canvas").dataset.sources === 0, "stop");
    walk(0, 29, 5.75);
    look(-0.6);
    return coords();
  }, "vinyl");
  await play(() => {
    walk(0, 29, 20.95);
    look(-Math.PI / 2);
    use("garage.post.1");
    walk(0, 29, 16.6);
    look(-Math.PI / 2);
    press("KeyE", 3.3);
    check(!flags().flags["garage.post.0"], "interlock");
    walk(0, 29, 20.95);
    look(-Math.PI / 2);
    use("garage.post.1");
    walk(0, 29, 16.6);
    look(-Math.PI / 2);
    press("KeyE", 3.3);
    check(flags().flags["garage.post.0"], "car lift");
    return coords();
  }, "garage");
  await play(() => {
    walk(2, 5.9, 4.53);
    look(0);
    use("bedroom.bed.0");
    press("KeyT");
    check(!document.body.classList.contains("night"), "time skip");
    press("KeyE");
    walk(2, 5.9, 6.65);
    look(0);
    return coords();
  }, "suite");
  await play(() => {
    walk(2, 26.8, 16.25);
    press("KeyE", 1);
    press("KeyC", 10);
    walk(3, 31.38, 18.82);
    look(0);
    press("KeyE", 2);
    check(flags().flags["observatory.post.1"], "dome");
    walk(3, 33.1, 20.29);
    look(0);
    return coords();
  }, "observing");
  await play(() => {
    press("KeyE", 1);
    check(
      document.querySelector("#verb").textContent.includes("Return to walk"),
      "optics",
    );
    return coords();
  }, "optics");
  await play(() => {
    press("KeyQ");
    return coords();
  });
  await page.reload();
  await page.waitForSelector('body[data-kit="20"]');
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("atrium.slice.v2")),
  );
  assert.ok(
    saved.flags["observatory.post.1"] &&
      saved.flags["garage.post.0"] &&
      saved.flags["vinyl.second"],
  );
  await page.route("**/atelier.glb", (r) =>
    r.fulfill({ status: 200, body: "broken glb" }),
  );
  await page.reload();
  await page.waitForSelector('body[data-kit="fallback"]');
  await page.locator("#walk").click();
  await page.waitForSelector("canvas[data-feet]");
  assert.deepEqual(errors, []);
  console.log("Room workflow passed");
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
