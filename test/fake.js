// A stand-in for the Automatio API: every page gets a 40 x 30 PNG.
import { deflateSync, crc32 } from "node:zlib";

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}
const head = Buffer.alloc(13);
head.writeUInt32BE(40, 0);
head.writeUInt32BE(30, 4);
head.set([8, 0, 0, 0, 0], 8);
export const PNG = Buffer.concat([
  Buffer.from("\x89PNG\r\n\x1a\n", "latin1"),
  chunk("IHDR", head),
  chunk("IDAT", deflateSync(Buffer.alloc(41 * 30))),
  // As heavy as a real picture: Docusaurus writes files under 10 KB into the page itself.
  chunk("tEXt", Buffer.from(`Comment\0${"x".repeat(12_000)}`, "latin1")),
  chunk("IEND", Buffer.alloc(0)),
]);

export function fakeApi({ fail = false, picture = PNG } = {}) {
  const asked = [];
  let open = 0;
  const api = {
    asked,
    most: 0,
    fail,
    fetch: async (url, init) => {
      if (String(url) === "https://pictures.test/one.png") return new Response(picture);
      if (String(url) !== "https://automatio.ai/api/v1/tools/web_screenshot") throw new Error(`unexpected call: ${url}`);
      asked.push(JSON.parse(init.body));
      api.most = Math.max(api.most, ++open);
      await new Promise((resolve) => setTimeout(resolve, 10));
      open--;
      if (api.fail) return Response.json({ error: "This page cannot be reached." }, { status: 422 });
      return Response.json({ success: true, data: { screenshotUrl: "https://pictures.test/one.png" } });
    },
  };
  return api;
}
