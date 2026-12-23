import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";

process.env.HORDE_API_KEY = "test-only";
const { submitEdit, checkEdit, cancelEdit } = await import("../app/horde.ts");
const id = crypto.randomUUID();
const jpeg = await sharp("public/item1.webp").jpeg().toBuffer();

test("Source photo becomes a padded WebP and is sent once with private settings", async (t) => {
  let body;
  const calls = t.mock.method(globalThis, "fetch", async (url, init) => {
    body = { url, init };
    return Response.json({ id }, { status: 202 });
  });
  assert.equal(await submitEdit(jpeg), id);
  assert.equal(calls.mock.callCount(), 1);
  assert.equal(body.url, "https://aihorde.net/api/v2/generate/async");
  assert.equal(body.init.headers.apikey, "test-only");
  const payload = JSON.parse(body.init.body);
  assert.equal(payload.source_processing, "img2img");
  assert.equal(payload.trusted_workers, true);
  assert.equal(payload.shared, false);
  assert.equal(payload.r2, false);
  const meta = await sharp(
    Buffer.from(payload.source_image, "base64"),
  ).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ["webp", 512, 512]);
});

test("Pending jobs report progress without retrieving the image", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ done: false, queue_position: 4, wait_time: 30 }),
  );
  assert.deepEqual(await checkEdit(id), {
    position: 4,
    seconds: 30,
    possible: true,
  });
});

test("Completed job retrieves a private JPEG", async (t) => {
  const img = (await sharp(jpeg).webp().toBuffer()).toString("base64");
  const calls = t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(
      url.includes("/check/") ? { done: true } : { generations: [{ img }] },
    ),
  );
  const result = await checkEdit(id);
  assert.equal(calls.mock.callCount(), 2);
  assert.equal(result.headers.get("content-type"), "image/jpeg");
  assert.match(result.headers.get("cache-control"), /no-store/);
  assert.equal(
    (await sharp(Buffer.from(await result.arrayBuffer())).metadata()).format,
    "jpeg",
  );
});

test("Cancel sends a delete for only the requested job", async (t) => {
  const calls = t.mock.method(globalThis, "fetch", async () =>
    Response.json({}),
  );
  await cancelEdit(id);
  const [url, options] = calls.mock.calls[0].arguments;
  assert.equal(options.method, "DELETE");
  assert.equal(url, "https://aihorde.net/api/v2/generate/status/" + id);
});
test("Censored output and external URLs cannot replace the original", async (t) => {
  let generation = { censored: true };
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(
      url.includes("/check/") ? { done: true } : { generations: [generation] },
    ),
  );
  await assert.rejects(checkEdit(id), { status: 422 });
  generation = { img: "https://example.org/invalid" };
  await assert.rejects(checkEdit(id), { status: 502 });
});
test("Anonymous keys cannot submit images", async () => {
  process.env.HORDE_API_KEY = "0000000000";
  const anon = await import("../app/horde.ts?anonymous");
  assert.equal(anon.hordeEnabled, false);
});
