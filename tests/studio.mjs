import { drive } from "./driver.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const server = await preview({
  base: "/house/",
  preview: { host: "127.0.0.1", port: 4192, strictPort: true },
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
  await page.waitForSelector('body[data-kit="20"]');
  const click = (id) => page.locator("#" + id).click();
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("atrium.design.v2")));
  assert.ok(new URL(page.url()).pathname.startsWith("/house/"));
  await click("design");
  await click("add");
  const fields = async (x, z) =>
    page.evaluate(
      ([x, z]) => {
        for (const [key, n] of [
          ["east", x],
          ["south", z],
        ]) {
          const el = document.getElementById(key);
          el.value = n;
          el.dispatchEvent(new Event("change"));
        }
      },
      [x, z],
    );
  await fields(2, 20);
  assert.ok(await page.locator("#commit").isDisabled());
  await fields(5, 15);
  await click("rotate");
  await page.locator("#variant").selectOption("chair");
  await page.evaluate(() => {
    const el = document.querySelector("#body");
    el.value = "#864336";
    el.dispatchEvent(new Event("change"));
  });
  await page.screenshot({ path: "evidence/studio.png" });
  console.log(await page.locator("#studioHint").textContent());
  await click("commit");
  const design = await read(),
    a = design.current.items.at(-1);
  assert.equal(a.body, "#864336");
  assert.equal(a.turn, 1);
  await page.mouse.move(452, 322);
  await page.mouse.down();
  await page.mouse.move(417, 333, { steps: 3 });
  await page.mouse.up();
  assert.ok(+(await page.locator("#east").inputValue()) < 5, "drag");
  await click("cancel");
  await click("copy");
  await click("commit");
  await click("remove");
  await click("undo");
  assert.equal(
    (await read()).current.items.length,
    design.current.items.length + 1,
  );
  await click("redo");
  assert.deepEqual(await read(), design);
  await page.locator("summary").last().click();
  await click("saveScene");
  await click("clay");
  assert.equal((await read()).current.warmth, "Amber");
  await click("restore");
  assert.deepEqual((await read()).current, design.current);
  const downloading = page.waitForEvent("download");
  await click("export");
  const path = await (await downloading).path();
  await click("resetDesign");
  await page
    .locator("#file")
    .setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await page.waitForFunction(() =>
    document.querySelector("#studioHint").classList.contains("bad"),
  );
  assert.equal(
    (await read()).current.items.length,
    design.current.items.length - 1,
  );
  await page.locator("#file").setInputFiles(path);
  await page.waitForFunction(
    () => !document.querySelector("#studioHint").classList.contains("bad"),
  );
  assert.deepEqual((await read()).current, design.current);
  await page.reload();
  await page.waitForSelector('body[data-kit="20"]');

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
  });
  await play(() => {
    travel(1, 5, 15);
    check(
      !!document.querySelector("#locator.expanded"),
      "missing furniture collision",
    );
    walk(1, 5, 16.35);
    look(0, -0.32);
    const id = document.querySelector("canvas").dataset.target;
    check(id.startsWith("new-"), "missing anchor " + id);
    use(id);
    check(
      document.querySelector("#verb").textContent.includes("Stand"),
      "seat",
    );
    return id;
  }, "studio-seat");
  assert.deepEqual(errors, []);
  console.log("Design workflow passed");
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
