import test from "node:test";
import assert from "node:assert/strict";

process.env.GEMINI_API_KEY = "test-only";
const { editGarment, describeImages } = await import("../app/gemini.ts");
const photo = Uint8Array.from([255, 216, 255]);
const result = (parts) =>
  Response.json({ candidates: [{ content: { parts } }] });

test("Garment edit sends the JPEG to Gemini and returns private binary output", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.match(
      url,
      /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/.*:generateContent$/,
    );
    assert.equal(init.headers["x-goog-api-key"], "test-only");
    const body = JSON.parse(init.body);
    assert.deepEqual(body.generationConfig.responseModalities, ["IMAGE"]);
    assert.deepEqual(body.contents[0].parts[1].inlineData, {
      mimeType: "image/jpeg",
      data: "/9j/",
    });
    return result([
      { thought: true, inlineData: { mimeType: "image/png", data: "AQ==" } },
      { inlineData: { mimeType: "image/jpeg", data: "/9j/" } },
    ]);
  });
  const response = await editGarment(photo);
  assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), photo);
});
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
      editGarment(photo),
      (e) =>
        e.status === (status === 403 ? 503 : 429) &&
        !e.message.includes("test-only"),
    );
  });
}
test("Text-only image response does not replace the photo", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    result([{ text: "No image" }]),
  );
  await assert.rejects(editGarment(photo), { status: 422 });
});
