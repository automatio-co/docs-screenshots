# eleventy-plugin-automatio

An [Eleventy](https://www.11ty.dev) shortcode for pictures of web pages. The picture is taken when your site is built, kept as a file and served from your own site. It uses [Automatio](https://automatio.ai), an AI agent for automation, coding and research, whose API can take screenshots.

```bash
npm install eleventy-plugin-automatio
```

```js
// eleventy.config.js
import automatio from "eleventy-plugin-automatio";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(automatio);
}
```

Create a key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and set it as `AUTOMATIO_API_KEY` where the site is built. Each new picture costs credits of your Automatio account.

## Use

```njk
{% screenshot "https://example.com", "The start page of Example" %}
{% screenshot "https://example.com", "The same page on a phone", { device: "mobile", fullPage: true } %}
```

The second value is the text for people who cannot see the picture. `device` is `desktop`, `tablet` or `mobile`. The settings in braces work in Nunjucks and in JavaScript templates. The page has to be public: a page behind a login or on your own computer cannot be pictured.

## Options

```js
eleventyConfig.addPlugin(automatio, {
  maxAgeDays: 7, // take a new picture when the kept one is older
  required: false, // true: stop the build when a picture is missing
  cacheDir: "screenshots", // where the pictures are kept
  urlPath: "/screenshots/", // their folder on your site
  shortcode: "screenshot",
  attributes: { class: "shot" }, // added to every picture
});
```

- **Commit the `screenshots` folder** and a build needs the key only for new and old pictures. People who work on your site without a key see the kept ones.
- **When a picture cannot be taken**, the older one stays. If there is none, the page shows a link to the address and the build prints a warning.
- **With the image transform of `@11ty/eleventy-img`**, add `attributes: { "eleventy:ignore": "" }`, because that plugin looks for pictures in your source folder.

Tested with Eleventy 3.2. Source and tests: [automatio-co/docs-screenshots](https://github.com/automatio-co/docs-screenshots). Maintained by Automatio.
