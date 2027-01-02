import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { createShots } from "./shots.js";

/** `screenshot:https://…`, and with a device or the whole page: `screenshot-mobile:`, `screenshot-full:`, `screenshot-tablet-full:` */
const ADDRESS = /^screenshot(?:-(desktop|tablet|mobile))?(-full)?:(https?:\/\/.+)$/i;
const NAME = "starlight-page-screenshots";

/**
 * The Starlight plugin: `![text](screenshot:https://example.com)` in a page becomes a picture of that page.
 *
 * @param {import("./index.d.ts").ScreenshotsOptions} [options]
 * @returns {import("@astrojs/starlight/types").StarlightPlugin}
 */
export default function starlightPageScreenshots(options = {}) {
  return {
    name: NAME,
    hooks: {
      "config:setup"({ addIntegration, logger }) {
        addIntegration(integration(options, logger));
      },
    },
  };
}

function integration({ cacheDir = "src/assets/screenshots", ...rest }, logger) {
  return {
    name: NAME,
    hooks: {
      "astro:config:setup"({ config }) {
        const root = fileURLToPath(config.root);
        const folder = path.resolve(root, cacheDir);
        const inside = path.relative(root, folder);
        if (!inside || inside.startsWith("..") || path.isAbsolute(inside)) {
          throw new Error(`[${NAME}] cacheDir has to be a folder inside the site.`);
        }
        const shots = createShots({
          warn: (line) => logger.warn(line),
          ...rest,
          apiKey: rest.apiKey ?? process.env.AUTOMATIO_API_KEY ?? keyInDotEnv(root),
          cacheDir: folder,
        });
        use(config.markdown.processor, (node, file) => picture(shots, node, file));
      },
    },
  };
}

/** Astro does not load `.env` for its configuration, and that file is where people keep keys. */
function keyInDotEnv(root) {
  const file = path.join(root, ".env");
  return existsSync(file) ? parseEnv(readFileSync(file, "utf8")).AUTOMATIO_API_KEY : undefined;
}

/** Astro has two Markdown processors, and each takes its own kind of plugin. */
function use(processor, replace) {
  const { name, options } = processor ?? {};
  if (name === "satteri" && Array.isArray(options?.mdastPlugins)) {
    options.mdastPlugins.push({
      name: NAME,
      image: (node, context) => replace(node, context.fileURL && fileURLToPath(context.fileURL)),
    });
    return;
  }
  if (name === "unified" && Array.isArray(options?.remarkPlugins)) {
    options.remarkPlugins.push(() => async (tree, file) => {
      await inTree(tree, (node) => replace(node, file.path));
    });
    return;
  }
  throw new Error(`[${NAME}] Astro's Markdown processor "${name}" is not supported.`);
}

async function inTree(parent, replace) {
  await Promise.all(
    parent.children.map(async (node, index) => {
      if (node.type === "image") parent.children[index] = (await replace(node)) ?? node;
      else if (node.children) await inTree(node, replace);
    })
  );
}

/** @returns the node that takes the place of the picture, or nothing when it is an ordinary one */
async function picture(shots, { url: address, alt, title }, file) {
  const match = ADDRESS.exec(address);
  if (!match) return;
  const [, device, full, url] = match;
  const shot = await shots.shot(url, { device: device?.toLowerCase(), fullPage: Boolean(full) });
  if (!shot) return { type: "link", url, title: null, children: [{ type: "text", value: alt || url }] };
  return { type: "image", url: relativeAddress(file, shot.file), alt: alt ?? "", title: title ?? null };
}

/** Astro takes an address that is relative to the page for a picture of the site. */
function relativeAddress(file, picture) {
  if (!file) throw new Error(`[${NAME}] a picture can only stand in a Markdown or MDX file.`);
  const relative = path.relative(path.dirname(file), picture).split(path.sep).join("/");
  return encodeURI(relative.startsWith(".") ? relative : `./${relative}`);
}
