import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import Eleventy from "@11ty/eleventy";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import automatio from "eleventy-plugin-automatio";
import { fakeApi, PNG } from "./fake.js";

async function build(pages, options, pathPrefix = "/") {
  const root = await mkdtemp(path.join(tmpdir(), "eleventy-"));
  await mkdir(path.join(root, "in"));
  for (const [name, text] of Object.entries(pages)) await writeFile(path.join(root, "in", name), text);
  const site = new Eleventy(path.join(root, "in"), path.join(root, "out"), {
    quietMode: true,
    configPath: false,
    pathPrefix,
    config: (config) => {
      config.addPlugin(automatio, { cacheDir: path.join(root, "kept"), ...options });
      if (options.attributes) config.addPlugin(eleventyImageTransformPlugin);
    },
  });
  await site.write();
  return { read: (file) => readFile(path.join(root, "out", file)) };
}

test("the shortcode puts a picture on the page and in the finished site, in Liquid and Nunjucks", async () => {
  const api = fakeApi();
  const site = await build(
    {
      "a.md": `{% screenshot "https://example.com", "Start <page>" %}\n`,
      "b.njk": `{% screenshot "https://example.com", "Phone", { device: "mobile", fullPage: true } %}`,
    },
    { apiKey: "k", fetch: api.fetch },
    "/docs/"
  );
  const a = (await site.read("a/index.html")).toString();
  const b = (await site.read("b/index.html")).toString();
  const [, name] = a.match(/<img src="\/docs\/screenshots\/([0-9a-f]{16}\.png)" alt="Start &lt;page&gt;" width="40" height="30"/);
  assert.deepEqual(await site.read(`screenshots/${name}`), PNG);
  assert.match(b, /alt="Phone"/);
  assert.deepEqual(api.asked.map(({ device, fullPage }) => [device, fullPage]).sort(), [["desktop", false], ["mobile", true]]);
});

test("no picture: the page shows a link and the build goes on; with required it stops", async () => {
  const api = fakeApi({ fail: true });
  const page = { "a.njk": `{% screenshot "https://example.com/x?a=1&b=2", "Example" %}` };
  const site = await build(page, { apiKey: "k", fetch: api.fetch, warn: () => {} });
  assert.equal((await site.read("a/index.html")).toString(), `<a href="https://example.com/x?a=1&amp;b=2">Example</a>`);
  await assert.rejects(build(page, { apiKey: "k", fetch: api.fetch, required: true }));
});

test("it works beside the image plugin of Eleventy", async () => {
  const site = await build(
    { "a.njk": `{% screenshot "https://example.com", "Example" %}` },
    { apiKey: "k", fetch: fakeApi().fetch, attributes: { "eleventy:ignore": "", class: "shot" } }
  );
  assert.match((await site.read("a/index.html")).toString(), /^<img src="\/screenshots\/[0-9a-f]+\.png" alt="Example"[^>]* class="shot">$/);
});
