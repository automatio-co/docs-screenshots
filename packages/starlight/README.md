# starlight-page-screenshots

Write the address of a page in Markdown, and your [Starlight](https://starlight.astro.build) docs show a picture of that page. When the picture is older than a week, the next build takes a new one.

**[Documentation](https://automatio.ai/docs/integrations/starlight)** · [Source on GitHub](https://github.com/automatio-co/docs-screenshots/tree/main/packages/starlight)

![A page of a Starlight site that shows a picture of starlight.astro.build](https://raw.githubusercontent.com/automatio-co/docs-screenshots/main/packages/starlight/docs/page.png)

```md
![The start page of Example](screenshot:https://example.com)
```

## Set up

```bash
npm install starlight-page-screenshots
```

```js
// astro.config.mjs
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import starlightPageScreenshots from "starlight-page-screenshots";

export default defineConfig({
  integrations: [
    starlight({
      title: "My docs",
      plugins: [starlightPageScreenshots()],
    }),
  ],
});
```

The pictures are taken by [Automatio](https://automatio.ai). Create a key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and put it in `.env`, or in the settings of your host, as `AUTOMATIO_API_KEY`. Each new picture costs 2 credits of your Automatio account; a new account starts with 1,000, without a card.

It works in `.md` and `.mdx` pages. Starlight makes each picture smaller and serves it from your own site, like the pictures you add yourself.

## Devices and whole pages

| Address | Picture |
| --- | --- |
| `screenshot:https://…` | first screen on a desktop |
| `screenshot-mobile:https://…`, `screenshot-tablet:https://…` | first screen on that device |
| `screenshot-full:https://…`, `screenshot-mobile-full:https://…` | the whole page |

The page has to be public: a page behind a login or on your own computer cannot be pictured.

## Options

```js
starlightPageScreenshots({
  maxAgeDays: 7, // take a new picture when the kept one is older
  required: false, // true: stop the build when a picture is missing
  cacheDir: "src/assets/screenshots", // where the pictures are kept
});
```

- **Commit the folder with the pictures.** Then a build needs the key only for new and old ones, and people who work on your docs without a key see the kept ones.
- **When a picture cannot be taken**, the older one stays. If there is none, the page shows a link to the address and the build prints a warning.
- **Astro keeps finished pages in a cache.** On a computer or host that keeps this cache, an unchanged page is not looked at again: run `astro build --force` to refresh its pictures.

Tested with Starlight 0.43 and Astro 7.5, with both Markdown processors of Astro. [Source and tests](https://github.com/automatio-co/docs-screenshots). MIT licence. Made by Automatio.
