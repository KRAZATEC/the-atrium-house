import { drive } from "./driver.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const server = await preview({
  preview: { host: "127.0.0.1", port: 4188, strictPort: true },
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
    walk(1, 17, 19.35);
    look(-0.27);
    return coords();
  }, "third-person");
  await play(() => {
    const canvas = document.querySelector("canvas");
    check(canvas.dataset.perspective === "third", "camera");
    look(0, -0.33);
    canvas.dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
    window.dispatchEvent(new MouseEvent("mouseup"));
    canvas.dispatchEvent(
      new MouseEvent("click", {
        clientX: innerWidth / 2,
        clientY: innerHeight * 0.53,
        bubbles: true,
      }),
    );
    step(0.05);
    check(
      +canvas.dataset.path > 0,
      "world click " + document.getElementById("feedback").textContent,
    );
    run(0.2);
    press("KeyQ");
    travel(1, 18.5, 11.5);
    check(!!document.querySelector("#locator.expanded"), "void destination");
    return document.querySelector("#mapText").textContent;
  }, "navigation-map");
  await play(() => {
    walk(1, 3.44, 16.97);
    look(Math.PI);
    press("KeyE", 0.3);
    press("KeyQ");
    check(!flags().flags["safeRoom.unlock"], "cancelled gate");
    return coords();
  }, "bookcase");
  await play(() => {
    press("KeyE", 1);
    check(flags().flags["safeRoom.unlock"], "unlock");
    look(Math.PI, -0.38);
    return coords();
  }, "secret");
  await play(() => {
    press("KeyC", 10);
    check(coords()[1] === -3.3, "secret descent " + coords());
    walk(0, 18.5, 2.2);
    walk(0, 23.85, 17.28);
    press("KeyE", 4);
    walk(0, 23.85, 19.6);
    look(Math.PI);
    press("Digit3", 0.25);
    press("KeyQ");
    check(coords()[1] === -3.3, "lift cancel");
    return coords();
  }, "lift");
  await play(() => {
    press("Digit3", 2);
    check(coords()[1] > -3.3 && coords()[1] < 3.3, "continuous lift");
    run(5);
    check(coords()[1] === 3.3, "lift arrival");
    walk(2, 26.8, 16.25);
    look(Math.PI);
    press("KeyE", 1);
    return coords();
  }, "roof-stair");
  await play(() => {
    press("KeyC", 12);
    check(coords()[1] === 6.6, "roof arrival " + coords());
    walk(3, 21, 20);
    look(0.31);
    return coords();
  }, "roof-walk");
  await play(() => {
    walk(0, 23.75, 11.5);
    press("KeyC", 10);
    check(coords()[1] === 0, "lower helix ascent");
    press("KeyB", 10);
    check(coords()[1] === -3.3, "lower helix descent");
    walk(1, 17, 20);
    return coords();
  }, "home");
  await page.reload();
  await page.waitForSelector('canvas[data-plants="areca"]');
  await page.locator("#walk").click();
  await page.waitForSelector("canvas[data-feet]");
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("atrium.slice.v2")).flags,
  );
  assert.ok(
    saved["library.open"] && saved["roof.open"] && saved["safeRoom.unlock"],
  );
  await page.keyboard.press("Tab");
  await page.locator("#levelsMenu button").last().click();
  await page.waitForTimeout(250);
  assert.ok(
    (await page.locator("#blueprint").textContent()).includes("Oculus"),
  );
  await page.keyboard.press("Tab");
  await page.waitForSelector("#locator:not(.expanded)");
  assert.deepEqual(errors, []);
  console.log("House workflow passed");
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
