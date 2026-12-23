import test from "node:test";
import assert from "node:assert/strict";

process.env.GEMINI_API_KEY = "test-only";
const { describeImages } = await import("../app/gemini.ts");
const photo = Uint8Array.from([255, 216, 255]);
const result = (parts) =>
  Response.json({ candidates: [{ content: { parts } }] });

test("Descriptions use structured Gemini output", async (t) => {
  t.mock.method(globalThis, "fetch", async (_, init) => {
    assert.equal(
      JSON.parse(init.body).generationConfig.responseMimeType,
      "application/json",
    );
    return result([{ text: JSON.stringify({ description: "Blue shirt" }) }]);
  });
  assert.deepEqual(await describeImages("Describe", [photo]), {
    description: "Blue shirt",
  });
});
for (const status of [403, 429]) {
  test("Provider error " + status + " omits private details", async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({ error: { message: "test-only" } }, { status }),
    );
    await assert.rejects(
      describeImages("Describe", [photo]),
      (e) =>
        e.status === (status === 403 ? 503 : 429) &&
        !e.message.includes("test-only"),
    );
  });
}
test("Empty Gemini response does not replace the description", async (t) => {
  t.mock.method(globalThis, "fetch", async () => result([]));
  await assert.rejects(describeImages("Describe", [photo]), { status: 422 });
});
