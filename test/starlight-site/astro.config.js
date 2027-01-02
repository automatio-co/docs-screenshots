import { unified } from "@astrojs/markdown-remark";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import starlightPageScreenshots from "starlight-page-screenshots";
import { fakeApi } from "../fake.js";

const live = process.env.LIVE === "1";
export default defineConfig({
  site: "https://example.com",
  base: "/site",
  outDir: process.env.OUT ?? "dist",
  ...(process.env.PROCESSOR === "unified" && { markdown: { processor: unified() } }),
  integrations: [
    starlight({
      title: "Test",
      pagefind: false,
      plugins: [starlightPageScreenshots(live ? {} : { apiKey: "k", fetch: fakeApi().fetch })],
    }),
  ],
});
