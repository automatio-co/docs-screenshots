// The packages ship the same core. It is copied, so that each can be installed alone.
import { copyFileSync } from "node:fs";
for (const name of ["eleventy", "docusaurus", "starlight"]) {
  copyFileSync(new URL("./shots.js", import.meta.url), new URL(`../packages/${name}/shots.js`, import.meta.url));
}
