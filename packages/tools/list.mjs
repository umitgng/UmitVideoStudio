// Videos (channels/<channel>/<video>/video.json) with their templates, and the lab experiments.
//   npm run vs -- list
import { listLabs, listTemplates, listVideos } from "./lib/videos.mjs";

const templates = new Set(listTemplates());
const videos = listVideos();
if (!videos.length) console.log("no videos yet: npm run vs -- example\n");
const width = Math.max(...videos.map((v) => v.id.length), 10);
for (const v of videos) {
  const note = templates.has(v.template) ? "" : `   <- unknown template (known: ${[...templates].join(", ")})`;
  console.log(`${v.id.padEnd(width)}  ${v.template ?? "(no template)"}${note}`);
}
console.log(`\nlab: ${listLabs().join(", ")}`);
console.log(`templates: ${[...templates].join(", ")}`);
