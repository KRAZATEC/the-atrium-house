import { readFileSync as read, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const txt = (p) => read(p, "utf8").replaceAll("\r", "").trim();
const json = (p) => JSON.parse(txt(p));
const notices = txt("public/THIRD-PARTY.txt");
const deps = json("package.json").dependencies;
for (const [name, version] of Object.entries(deps)) {
  const root = "node_modules/" + name + "/";
  const pkg = json(root + "package.json");
  assert.equal(pkg.version, version);
  assert.equal(pkg.license, "MIT");
  assert.ok(
    notices.includes(version) && notices.includes(txt(root + "LICENSE")),
    name,
  );
}
const assets = json("public/assets/manifest.json");
const listed = new Set();
for (const item of assets) {
  assert.ok(
    item.author && item.license && item.attribution && existsSync(item.source),
    item.id,
  );
  const hash = createHash("sha256")
    .update(read("public/assets/" + item.filename))
    .digest("hex");
  assert.equal(hash, item.sha256.toLowerCase());
  listed.add(item.filename);
}
assert.deepEqual(
  readdirSync("public/assets").sort(),
  [...listed, "manifest.json", "rooms.json"].sort(),
);
assert.deepEqual(readdirSync("public").sort(), ["THIRD-PARTY.txt", "assets"]);
console.log(
  "MIT notices verified",
  deps,
  assets.length,
  "manifest entries",
  ...listed,
);
