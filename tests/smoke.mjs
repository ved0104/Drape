import test from "node:test";
import assert from "node:assert/strict";

const origin = process.env.TEST_URL || "http://localhost:3000";
for (const [path, expected] of Object.entries({
  "/": "Your closet",
  "/demo": "Sample wardrobe",
  "/guide": "How it works",
  "/pricing": "Simple pricing",
  "/privacy": "Your controls",
  "/login": "Welcome to Drape",
})) {
  test(path, async () => {
    const response = await fetch(new URL(path, origin), { redirect: "manual" });
    assert.equal(response.status, 200);
    assert.ok((await response.text()).includes(expected));
  });
}

test("Private wardrobe redirects to sign-in", async () => {
  const r = await fetch(new URL("/wardrobe", origin), { redirect: "manual" });
  assert.ok([303, 307].includes(r.status));
  assert.equal(new URL(r.headers.get("location"), origin).pathname, "/login");
});

for (const method of ["GET", "POST"]) {
  test(method + " requires a session", async () => {
    const r = await fetch(new URL("/api", origin), { method });
    assert.equal(r.status, 401);
    assert.match(r.headers.get("cache-control"), /no-store/);
  });
}
