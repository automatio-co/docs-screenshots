# docusaurus-remark-screenshots

Write the address of a page in Markdown, and your [Docusaurus](https://docusaurus.io) site shows a picture of that page. The picture is taken when the site is built and becomes part of your site. It uses [Automatio](https://automatio.ai), an AI agent for automation, coding and research, whose API can take screenshots.

```md
![The start page of Example](screenshot:https://example.com)
```

```bash
npm install docusaurus-remark-screenshots
```

```js
// docusaurus.config.js
import screenshots from "docusaurus-remark-screenshots";

export default {
  presets: [
    [
      "classic",
      {
        docs: {
          beforeDefaultRemarkPlugins: [screenshots],
        },
      },
    ],
  ],
};
```

It has to be in `beforeDefaultRemarkPlugins`, so that Docusaurus sees a normal picture afterwards. Add it to `blog` and `pages` the same way.

Create a key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and set it as `AUTOMATIO_API_KEY` where the site is built. Each new picture costs credits of your Automatio account.

## Devices and whole pages

| Address | Picture |
| --- | --- |
| `screenshot:https://…` | first screen on a desktop |
| `screenshot-mobile:https://…`, `screenshot-tablet:https://…` | first screen on that device |
| `screenshot-full:https://…`, `screenshot-mobile-full:https://…` | the whole page |

The page has to be public: a page behind a login or on your own computer cannot be pictured.

## Options

```js
beforeDefaultRemarkPlugins: [
  [
    screenshots,
    {
      maxAgeDays: 7, // take a new picture when the kept one is older
      required: false, // true: stop the build when a picture is missing
      cacheDir: "screenshots", // where the pictures are kept, inside the site
    },
  ],
],
```

- **Commit the `screenshots` folder** and a build needs the key only for new and old pictures. People who work on your docs without a key see the kept ones.
- **When a picture cannot be taken**, the older one stays. If there is none, the page shows a link to the address and the build prints a warning.
- **Docusaurus keeps finished pages in a cache**, so an unchanged page is not looked at again. Run `docusaurus clear` before the build to refresh its pictures.
- If you start the build outside the folder of the site, set `siteDir` to that folder.

Tested with Docusaurus 3.10. Source and tests: [automatio-co/docs-screenshots](https://github.com/automatio-co/docs-screenshots). Maintained by Automatio.
