import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import starlightPageScreenshots from "starlight-page-screenshots";
import { fakeApi } from "./fake.js";

const site = path.join(import.meta.dirname, "starlight-site");
const kept = path.join(site, "src/assets/screenshots");

for (const processor of ["satteri", "unified"]) {
  test(`a real Starlight build turns the addresses into pictures of the site (${processor})`, () => {
    rmSync(kept, { recursive: true, force: true });
    // --force: Astro keeps finished pages in a cache.
    execFileSync("npx", ["astro", "build", "--force"], {
      cwd: site,
      env: { ...process.env, PROCESSOR: processor, ASTRO_TELEMETRY_DISABLED: "1" },
      stdio: ["ignore", "ignore", "inherit"],
    });
    const images = (file) => [...readFileSync(path.join(site, "dist", file), "utf8").matchAll(/<img[^>]*>/g)].map(([tag]) => tag);
    const start = images("index.html");
    assert.equal(start.length, 2, start.join("\n"));
    for (const tag of start) assert.match(tag, /src="\/site\/_astro\//);
    assert.match(start[0], /alt="The start page"/);
    assert.match(start[0], /width="40"/);
    assert.match(start[1], /title="Small"/);
    const deep = images("guides/deep/index.html");
    assert.equal(deep.length, 1, deep.join("\n"));
    assert.match(deep[0], /alt="Starlight in a card"/);
    assert.equal(readdirSync(kept).filter((name) => name.endsWith(".png")).length, 3, "the same picture is taken once");
  });
}

/** What the plugin adds to a processor, without a build. */
function visitor(options, name = "satteri", root = mkdtempSync(path.join(tmpdir(), "star-"))) {
  const processor = { name, options: { mdastPlugins: [], remarkPlugins: [] } };
  const said = [];
  const logger = { warn: (line) => said.push(line) };
  starlightPageScreenshots({ apiKey: "k", ...options }).hooks["config:setup"]({
    logger,
    addIntegration: (added) =>
      added.hooks["astro:config:setup"]({ config: { root: pathToFileURL(`${root}/`), markdown: { processor } } }),
  });
  const context = { fileURL: pathToFileURL(`${root}/src/content/docs/a.md`) };
  return { said, image: (node) => processor.options.mdastPlugins[0].image(node, context) };
}

test("other pictures stay as they are, and a missing one becomes a link with a warning", async () => {
  const { image, said } = visitor({ fetch: fakeApi({ fail: true }).fetch });
  assert.equal(await image({ type: "image", url: "./own.png", alt: "own" }), undefined);
  assert.equal(await image({ type: "image", url: "https://example.com/a.png", alt: "far" }), undefined);
  assert.deepEqual(await image({ type: "image", url: "screenshot:https://example.com/a", alt: "A page" }), {
    type: "link",
    url: "https://example.com/a",
    title: null,
    children: [{ type: "text", value: "A page" }],
  });
  assert.match(said[0], /This page cannot be reached/);
});

test("the device and the whole page are asked for", async () => {
  const api = fakeApi();
  const { image } = visitor({ fetch: api.fetch });
  const { url } = await image({ type: "image", url: "screenshot-tablet-full:https://example.com/a" });
  assert.match(url, /^\.\.\/\.\.\/assets\/screenshots\/[0-9a-f]{16}\.png$/);
  assert.deepEqual(api.asked, [{ url: "https://example.com/a", device: "tablet", fullPage: true }]);
});

test("a folder outside the site, an unknown processor and a missing picture that is required stop the build", async () => {
  assert.throws(() => visitor({ cacheDir: "../elsewhere" }), /inside the site/);
  assert.throws(() => visitor({}, "other"), /"other" is not supported/);
  const { image } = visitor({ required: true, fetch: fakeApi({ fail: true }).fetch });
  await assert.rejects(image({ type: "image", url: "screenshot:https://example.com" }), /No picture of/);
});

test("the key is found in the file .env of the site", async () => {
  const saved = process.env.AUTOMATIO_API_KEY;
  delete process.env.AUTOMATIO_API_KEY;
  try {
    const root = mkdtempSync(path.join(tmpdir(), "star-"));
    writeFileSync(path.join(root, ".env"), 'OTHER=1\nAUTOMATIO_API_KEY="from-the-file"\n');
    const api = fakeApi();
    let sent;
    const fetch = (url, init) => {
      sent ??= new Headers(init.headers).get("authorization");
      return api.fetch(url, init);
    };
    await visitor({ apiKey: undefined, fetch }, "satteri", root).image({ type: "image", url: "screenshot:https://example.com" });
    assert.equal(sent, "Bearer from-the-file");
  } finally {
    if (saved !== undefined) process.env.AUTOMATIO_API_KEY = saved;
  }
});
