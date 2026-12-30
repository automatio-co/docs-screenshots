import screenshots from "docusaurus-remark-screenshots";
import { fakeApi } from "../fake.js";

const live = process.env.LIVE === "1";
export default {
  title: "Test",
  url: "https://example.com",
  baseUrl: "/site/",
  onBrokenLinks: "throw",
  presets: [
    [
      "classic",
      {
        blog: false,
        theme: {},
        docs: {
          routeBasePath: "/",
          beforeDefaultRemarkPlugins: [
            [screenshots, { warn: () => {}, ...(live ? {} : { apiKey: "k", fetch: fakeApi().fetch }) }],
          ],
        },
      },
    ],
  ],
};
