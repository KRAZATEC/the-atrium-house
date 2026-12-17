import { plan } from "../world/plan";
const icons = {
  exterior: "M3 21V8l9-5 9 5v13H3Zm5 0V11h8v10M12 11v10",
  doll: "M2 8l10-5 10 5-10 5zM2 8v9l10 5 10-5V8M12 13v9",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  night: "M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  fit: "M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5M8 12h8m-4-4v8",
  top: "M3 3h18v18H3zM3 14h8V3m0 6h10M16 9v12",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  debug:
    "M3 8V3h5m8 0h5v5m0 8v5h-5M3 16v5h5M9 9h6v6H9zM12 6v3m0 6v3M6 12h3m6 0h3",
  roof: "M2 12 12 4l10 8M5 11v8h14v-8",
  tune: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  reset: "M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7",
};
const svg = (k: keyof typeof icons) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  icons[k] +
  '"/></svg>';
function button(id: string, k: keyof typeof icons, title: string, show = true) {
  return (
    '<button id="' +
    id +
    '" aria-label="' +
    title +
    '" title="' +
    title +
    '">' +
    svg(k) +
    (show ? "<span>" + title + "</span>" : "") +
    "</button>"
  );
}
export const $ = (id: string) => document.getElementById(id)!;
export function mount() {
  document.querySelector("main")!.innerHTML = `
 <div id="markers"></div>
 <header><div class="brand"><svg viewBox="0 0 40 44"><path d="M2 42V20A18 18 0 0 1 38 20V42ZM8 42V20A12 12 0 0 1 32 20V42M14 42V20A6 6 0 0 1 26 20V42M20 42V14"/></svg><div>The Atrium House<small>37 × 23 M &nbsp; / &nbsp; 3 LEVELS + ROOF</small></div></div>
 <nav class="panel">${button("exterior", "exterior", "Exterior")}${button("doll", "doll", "Dollhouse")}${button("explode", "layers", "Exploded")}</nav>
 <div class="panel light">${button("day", "sun", "Day")}${button("night", "night", "Night")}<i></i>${button("settings", "tune", "Render quality", false)}</div></header>
 <aside class="panel"><small>LEVELS</small>
 <button id="all">${svg("layers")} All levels</button>
 ${[...plan.levels]
   .reverse()
   .map(
     (l, i) =>
       '<button id="' +
       l.id +
       '"><b>' +
       ["R", "02", "01", "B1"][i] +
       "</b>" +
       l.name.split(" /")[0] +
       "</button>",
   )
   .join("")}
 <hr>${button("showRoof", "roof", "Roof")}<div id="toggle"></div></aside>
 <section id="quality" class="panel" hidden><small>RENDER QUALITY</small><div><button id="low">Low</button><button id="medium">Medium</button><button id="high">High</button></div><label><input type="checkbox" id="touch7">On-screen controls</label><label><input type="checkbox" id="contrast7">High contrast</label><label><input type="checkbox" id="motion7">Reduce motion</label></section>
 <div id="compass"><strong>N</strong><svg viewBox="0 0 40 40"><path fill="currentColor" d="M20 3 26 26 20 22 14 26Z"/><path opacity=".35" fill="currentColor" d="M20 37 14 26 20 22 26 26Z"/></svg></div>
 <div id="audit" class="panel" hidden><small>GEOMETRY & ROUTES</small><p id="counts"></p><p><em></em> Intended routes & stair ramps<br><em></em> Portal centres<br><em></em> Voids, basins & reserves</p>Planned adjacency. Walk mode uses live doors, stairs and lift access.<details><summary>Portals & vertical links</summary><div id="links"></div></details><p id="stats"></p></div>
 <footer class="panel">${button("minus", "minus", "Zoom out", false)}${button("plus", "plus", "Zoom in", false)}${button("fit", "fit", "Fit model", false)}<i></i>${button("top", "top", "Plan")}${button("atrium", "eye", "Atrium")}<i></i>${button("debug", "debug", "Inspect")}${button("reset", "reset", "Reset view", false)}</footer>
 <div id="hint">Drag to orbit &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; Right-drag to pan</div>`;
}
