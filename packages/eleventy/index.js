import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createShots } from "./shots.js";

/**
 * Adds the shortcode `screenshot`: a picture of a public page, taken at build time and served from your own site.
 *
 * @param {any} eleventyConfig
 * @param {import("./shots.js").ShotsOptions & { shortcode?: string, urlPath?: string, attributes?: Record<string, string> }} [options]
 */
export default function automatio(eleventyConfig, options = {}) {
  const { shortcode = "screenshot", urlPath = "/screenshots/", attributes = {}, ...rest } = options;
  const folder = `/${urlPath.replace(/^\/+|\/+$/g, "")}/`;
  const shots = createShots(rest);
  /** Every picture used since the start. In watch mode a page that did not change is not rendered again. */
  const used = new Map();

  eleventyConfig.on("eleventy.before", () => shots.reset());

  eleventyConfig.addAsyncShortcode(shortcode, async (url, alt, settings) => {
    if (typeof alt !== "string") {
      throw new Error(`{% ${shortcode} "${url}" %} needs a second value: the text for people who cannot see the picture ("" for none).`);
    }
    const picture = await shots.shot(url, settings);
    if (!picture) {
      return `<a href="${escapeHtml(new URL(url).href)}">${escapeHtml(alt || url)}</a>`;
    }
    used.set(picture.name, picture.file);
    const src = eleventyConfig.getFilter("url")(folder + picture.name);
    const extra = Object.entries(attributes).map(([name, value]) => ` ${name}="${escapeHtml(value)}"`).join("");
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${picture.width}" height="${picture.height}" loading="lazy" decoding="async"${extra}>`;
  });

  eleventyConfig.on("eleventy.after", async ({ directories, dir }) => {
    if (used.size === 0) return;
    const target = path.join(directories?.output ?? dir.output, folder);
    await mkdir(target, { recursive: true });
    await Promise.all([...used].map(([name, file]) => copyFile(file, path.join(target, name))));
  });
}

function escapeHtml(text) {
  return String(text).replace(
    /[&<>"']/g,
    (sign) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[sign]
  );
}
