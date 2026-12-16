import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";
const palm = (await readFile("public/assets/areca.glb")).toString("base64");
const result = await build({
  publicDir: false,
  define: {
    "import.meta.env.VITE_ATELIER": JSON.stringify(
      "data:model/gltf-binary;base64," +
        (await readFile("public/assets/atelier.glb")).toString("base64"),
    ),
    "import.meta.env.VITE_PALM": JSON.stringify(
      "data:model/gltf-binary;base64," + palm,
    ),
  },
  build: {
    write: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const file = (ext) => result.output.find((f) => f.fileName.endsWith(ext));
const script = file(".js").code.replaceAll("</script", "<\\/script");
const html = file(".html")
  .source.replace(/<script[^>]+><\/script>/, "")
  .replace(
    /<link rel="stylesheet"[^>]+>/,
    () => "<style>" + file(".css").source + "</style>",
  )
  .replace(
    "</body>",
    () => '<script type="module">' + script + "</script></body>",
  );
const notices = await readFile("public/THIRD-PARTY.txt", "utf8");
await writeFile("Atrium House.html", html + "\n<!--\n" + notices + "\n-->");
