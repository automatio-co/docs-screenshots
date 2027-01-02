# Screenshots for docs sites

Pictures of web pages, taken when your site is built and kept as files. They use [Automatio](https://automatio.ai), an AI agent for automation, coding and research, whose API can take screenshots.

| For | Package | How it looks |
| --- | --- | --- |
| [Eleventy](https://www.11ty.dev) | [`eleventy-plugin-automatio`](packages/eleventy) | `{% screenshot "https://example.com", "Example" %}` |
| [Docusaurus](https://docusaurus.io) | [`docusaurus-remark-screenshots`](packages/docusaurus) | `![Example](screenshot:https://example.com)` |
| [Starlight](https://starlight.astro.build) | [`starlight-page-screenshots`](packages/starlight) | `![Example](screenshot:https://example.com)` |

The shared part is `core/shots.js`. `npm test` copies it into the packages and runs real builds of Eleventy, Docusaurus and Starlight against a stand-in for the API.
