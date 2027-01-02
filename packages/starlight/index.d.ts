import type { StarlightPlugin } from "@astrojs/starlight/types";

export interface ScreenshotsOptions {
  /** An Automatio API key. Default: AUTOMATIO_API_KEY from the environment or from the file .env of the site. */
  apiKey?: string;
  /** Where the pictures are kept, inside the site. Default: "src/assets/screenshots". */
  cacheDir?: string;
  /** Take a new picture when the kept one is older. Default: 7. */
  maxAgeDays?: number;
  /** Fail the build when a picture is missing. Default: false, the page then shows a link. */
  required?: boolean;
  /** Replaces the global fetch, for a proxy or a test. */
  fetch?: typeof globalThis.fetch;
  /** Replaces the warning in the log of the build. */
  warn?: (message: string) => void;
}
export default function starlightPageScreenshots(options?: ScreenshotsOptions): StarlightPlugin;
