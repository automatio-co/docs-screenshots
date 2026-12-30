import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { Automatio } from "automatio";

const DEVICES = ["desktop", "tablet", "mobile"];
const MAX_BYTES = 25 * 1024 * 1024;
const AT_ONCE = 4;

/**
 * @typedef {object} ShotsOptions
 * @property {string} [apiKey] An Automatio API key. Default: the environment variable AUTOMATIO_API_KEY.
 * @property {string} [cacheDir] Where the pictures are kept. Default: "screenshots".
 * @property {number} [maxAgeDays] Take a new picture when the kept one is older. Default: 7.
 * @property {boolean} [required] Fail the build when a picture is missing. Default: false, the page then shows a link.
 * @property {(message: string) => void} [warn]
 * @property {typeof globalThis.fetch} [fetch] Replaces the global fetch, for a proxy or a test.
 */

/** Takes pictures of public pages and keeps them as files. */
export function createShots({
  apiKey,
  cacheDir = "screenshots",
  maxAgeDays = 7,
  required = false,
  warn = (message) => console.warn(message),
  fetch: send = globalThis.fetch,
} = {}) {
  const client = new Automatio({ apiKey, fetch: send });
  const hasKey = () => Boolean((apiKey ?? process.env.AUTOMATIO_API_KEY ?? "").trim());
  /** One picture per page and build, even when many pages ask for it at the same time. */
  const pending = new Map();
  let running = 0;
  const queue = [];

  /** @returns {Promise<{file: string, name: string, width: number, height: number} | null>} null: no picture, and `required` is off */
  function shot(url, { device = "desktop", fullPage = false } = {}) {
    const page = publicUrl(url);
    if (!DEVICES.includes(device)) {
      throw new Error(`Unknown device "${device}". Use one of: ${DEVICES.join(", ")}.`);
    }
    const id = createHash("sha256")
      .update(JSON.stringify([page, device, Boolean(fullPage)]))
      .digest("hex")
      .slice(0, 16);
    if (!pending.has(id)) {
      pending.set(id, take(id, { url: page, device, fullPage: Boolean(fullPage) }));
    }
    return pending.get(id);
  }

  async function take(id, input) {
    const kept = await readKept(id);
    if (kept && Date.now() - kept.takenAt < maxAgeDays * 86_400_000) {
      return kept.picture;
    }
    if (!hasKey()) {
      return without(kept, input.url, "AUTOMATIO_API_KEY is not set");
    }
    try {
      return await limited(() => download(id, input));
    } catch (error) {
      return without(kept, input.url, error instanceof Error ? error.message : String(error));
    }
  }

  function without(kept, url, reason) {
    if (kept) {
      warn(`[automatio] kept the older picture of ${url}: ${reason}`);
      return kept.picture;
    }
    if (required) {
      throw new Error(`No picture of ${url}: ${reason}`);
    }
    warn(`[automatio] no picture of ${url}, the page shows a link: ${reason}`);
    return null;
  }

  async function readKept(id) {
    try {
      const meta = JSON.parse(await readFile(path.join(cacheDir, `${id}.json`), "utf8"));
      const file = path.join(cacheDir, `${id}.png`);
      const size = pngSize(await readFile(file));
      return { takenAt: Date.parse(meta.takenAt), picture: { file, name: `${id}.png`, ...size } };
    } catch {
      return null;
    }
  }

  async function download(id, input) {
    const { screenshotUrl } = await client.screenshot(input);
    const response = await send(screenshotUrl, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) {
      throw new Error(`the picture could not be downloaded (${response.status})`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_BYTES) {
      throw new Error("the picture is larger than 25 MB");
    }
    const size = pngSize(bytes);
    await mkdir(cacheDir, { recursive: true });
    const file = path.join(cacheDir, `${id}.png`);
    await replaceFile(file, bytes);
    await replaceFile(
      path.join(cacheDir, `${id}.json`),
      `${JSON.stringify({ ...input, takenAt: new Date().toISOString() }, null, 2)}\n`
    );
    return { file, name: `${id}.png`, ...size };
  }

  async function limited(work) {
    if (running < AT_ONCE) {
      running++;
    } else {
      // The one that ends hands its place over, so the count stays as it is.
      await new Promise((resolve) => queue.push(resolve));
    }
    try {
      return await work();
    } finally {
      const next = queue.shift();
      if (next) next();
      else running--;
    }
  }

  return {
    shot,
    /** Forget this build's results, so that the next build looks at the age again. */
    reset: () => pending.clear(),
  };
}

/** Written beside the target and moved, so a stopped build leaves no half picture. */
async function replaceFile(file, data) {
  const part = `${file}.${process.pid}.part`;
  await writeFile(part, data);
  await rename(part, file);
}

function publicUrl(value) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    throw new Error(`"${value}" is not a full address. Start it with https://`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`Only http and https pages can be pictured, not "${value}".`);
  }
  return url.href;
}

function pngSize(bytes) {
  if (bytes.length < 24 || bytes.toString("latin1", 1, 4) !== "PNG") {
    throw new Error("the answer is not a PNG picture");
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}
