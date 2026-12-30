import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import screenshots from "docusaurus-remark-screenshots";
import { fakeApi } from "./fake.js";

const site = path.join(import.meta.dirname, "docusaurus-site");

test("a real Docusaurus build turns the addresses into its own pictures", () => {
  execFileSync("npx", ["docusaurus", "build"], { cwd: site, stdio: ["ignore", "ignore", "inherit"] });
  const html = readFileSync(path.join(site, "build/index.html"), "utf8");
  const images = [...html.matchAll(/<img[^>]*>/g)].map(([tag]) => tag).filter((tag) => tag.includes("/site/assets/images/"));
  assert.equal(images.length, 2, html.slice(0, 300));
  assert.match(images[0], /alt="The start page"/);
  assert.match(images[0], /width="40"/);
  assert.match(images[1], /title="Small"/);
  assert.ok(!html.includes("screenshot:"));
  assert.equal(readdirSync(path.join(site, "screenshots")).filter((name) => name.endsWith(".png")).length, 2);
});

test("other pictures stay as they are, a missing one becomes a link, a folder outside the site is refused", async () => {
  const tree = {
    type: "root",
    children: [
      { type: "image", url: "./own.png", alt: "own" },
      { type: "image", url: "screenshot:https://example.com/a", alt: "A page" },
    ],
  };
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const siteDir = mkdtempSync(path.join(tmpdir(), "docu-"));
  await screenshots({ siteDir, apiKey: "k", fetch: fakeApi({ fail: true }).fetch, warn: () => {} })(tree);
  assert.deepEqual(tree.children[0], { type: "image", url: "./own.png", alt: "own" });
  assert.deepEqual(tree.children[1], { type: "link", url: "https://example.com/a", children: [{ type: "text", value: "A page" }] });
  assert.throws(() => screenshots({ siteDir, cacheDir: "../elsewhere" }), /inside the site/);
});
