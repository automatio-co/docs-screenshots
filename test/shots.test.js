import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createShots } from "../core/shots.js";
import { fakeApi, PNG } from "./fake.js";

const folder = () => mkdtemp(path.join(tmpdir(), "shots-"));
const quiet = () => {
  const said = [];
  return { said, warn: (line) => said.push(line) };
};

test("a page is pictured once, kept as a file and not asked for again", async () => {
  const api = fakeApi();
  const cacheDir = await folder();
  const shots = createShots({ apiKey: "k", cacheDir, fetch: api.fetch });
  const [one, two] = await Promise.all([shots.shot("https://example.com"), shots.shot("https://example.com/")]);
  assert.deepEqual(one, two);
  assert.deepEqual([one.width, one.height], [40, 30]);
  assert.deepEqual(await readFile(one.file), PNG);
  await createShots({ apiKey: "k", cacheDir, fetch: api.fetch }).shot("https://example.com");
  assert.deepEqual(api.asked, [{ url: "https://example.com/", device: "desktop", fullPage: false }]);
  assert.equal((await readdir(cacheDir)).length, 2, "no half files stay");
});

test("an old picture is taken again, and stays when that fails", async () => {
  const api = fakeApi();
  const cacheDir = await folder();
  const { warn, said } = quiet();
  const shots = createShots({ apiKey: "k", cacheDir, fetch: api.fetch, warn });
  const first = await shots.shot("https://example.com");
  const meta = first.file.replace(".png", ".json");
  await writeFile(meta, JSON.stringify({ takenAt: "2020-01-01T00:00:00Z" }));
  shots.reset();
  await shots.shot("https://example.com");
  assert.equal(api.asked.length, 2);
  await writeFile(meta, JSON.stringify({ takenAt: "2020-01-01T00:00:00Z" }));
  api.fail = true;
  shots.reset();
  assert.equal((await shots.shot("https://example.com")).file, first.file);
  assert.match(said[0], /kept the older picture .* This page cannot be reached/);
});

test("without a key or a picture: null and a warning, or an error when required", async () => {
  const saved = process.env.AUTOMATIO_API_KEY;
  delete process.env.AUTOMATIO_API_KEY;
  try {
    const api = fakeApi();
    const { warn, said } = quiet();
    const cacheDir = await folder();
    assert.equal(await createShots({ cacheDir, fetch: api.fetch, warn }).shot("https://example.com"), null);
    assert.match(said[0], /AUTOMATIO_API_KEY is not set/);
    await assert.rejects(createShots({ cacheDir, fetch: api.fetch, required: true }).shot("https://example.com"), /AUTOMATIO_API_KEY/);
    assert.equal(api.asked.length, 0);
    const broken = fakeApi({ picture: Buffer.from("<html>not a picture at all</html>") });
    assert.equal(await createShots({ apiKey: "k", cacheDir, fetch: broken.fetch, warn }).shot("https://example.com"), null);
    assert.match(said[1], /not a PNG/);
  } finally {
    if (saved !== undefined) process.env.AUTOMATIO_API_KEY = saved;
  }
});

test("at most four calls run at once, and wrong input is refused before any call", async () => {
  const api = fakeApi();
  const shots = createShots({ apiKey: "k", cacheDir: await folder(), fetch: api.fetch });
  await Promise.all(Array.from({ length: 13 }, (_, i) => shots.shot(`https://example.com/${i}`)));
  assert.equal(api.asked.length, 13);
  assert.equal(api.most, 4);
  for (const bad of ["example.com", "file:///etc/passwd", "javascript:alert(1)"]) assert.throws(() => shots.shot(bad));
  assert.throws(() => shots.shot("https://example.com", { device: "watch" }), /Unknown device/);
  assert.equal(api.asked.length, 13);
});
