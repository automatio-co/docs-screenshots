export interface AutomatioOptions {
  /** An Automatio API key. Default: the environment variable AUTOMATIO_API_KEY. */
  apiKey?: string;
  /** Where the pictures are kept. Default: "screenshots". */
  cacheDir?: string;
  /** Take a new picture when the kept one is older. Default: 7. */
  maxAgeDays?: number;
  /** Fail the build when a picture is missing. Default: false, the page then shows a link. */
  required?: boolean;
  /** Replaces the global fetch, for a proxy or a test. */
  fetch?: typeof globalThis.fetch;
  /** Replaces console.warn. */
  warn?: (message: string) => void;
  /** Name of the shortcode. Default: "screenshot". */
  shortcode?: string;
  /** Folder of the pictures on your site. Default: "/screenshots/". */
  urlPath?: string;
  /** Added to every picture, for example { class: "shot" }. */
  attributes?: Record<string, string>;
}
export default function automatio(eleventyConfig: any, options?: AutomatioOptions): void;
