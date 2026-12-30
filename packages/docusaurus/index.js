import path from "node:path";
import { createShots } from "./shots.js";

/** `screenshot:https://…`, and with a device or the whole page: `screenshot-mobile:`, `screenshot-full:`, `screenshot-tablet-full:` */
const ADDRESS = /^screenshot(?:-(desktop|tablet|mobile))?(-full)?:(https?:\/\/.+)$/i;

/** One store per settings, because Docusaurus starts the plugin once for every file. */
const stores = new Map();

/**
 * A remark plugin for `beforeDefaultRemarkPlugins`: `![text](screenshot:https://example.com)` becomes a picture of that page.
 *
 * @param {import("./shots.js").ShotsOptions & { siteDir?: string }} [options]
 */
export default function screenshots(options = {}) {
  const { siteDir = process.cwd(), cacheDir = "screenshots", ...rest } = options;
  const folder = path.resolve(siteDir, cacheDir);
  const inside = path.relative(siteDir, folder);
  if (inside.startsWith("..") || path.isAbsolute(inside)) {
    throw new Error("cacheDir has to be a folder inside the site.");
  }
  const id = JSON.stringify([folder, rest.apiKey, rest.maxAgeDays, rest.required]);
  if (!stores.has(id)) {
    stores.set(id, createShots({ ...rest, cacheDir: folder }));
  }
  const shots = stores.get(id);

  return async (tree) => {
    const images = [];
    collect(tree, images);
    await Promise.all(
      images.map(async ({ node, match }) => {
        const [, device, full, url] = match;
        const picture = await shots.shot(url, {
          device: device?.toLowerCase(),
          fullPage: Boolean(full),
        });
        if (picture) {
          node.url = `@site/${path.relative(siteDir, picture.file).split(path.sep).join("/")}`;
          return;
        }
        node.type = "link";
        node.url = url;
        node.children = [{ type: "text", value: node.alt || url }];
        delete node.alt;
      })
    );
  };
}

function collect(node, found) {
  const match = node.type === "image" && ADDRESS.exec(node.url);
  if (match) found.push({ node, match });
  for (const child of node.children ?? []) collect(child, found);
}
