import { reserve, finish, ready, payment } from "../billing";
import { currentUser } from "../auth";
import { account, database, photo } from "../db";
import { Binary } from "mongodb";
export const maxDuration = 90;
import { z } from "zod";
export const dynamic = "force-dynamic";
const e = process.env;
const json = (x: unknown, status = 200) =>
  Response.json(x, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const err = (error: string, status = 400) => json({ error }, status);
const fields = z.object({
  kind: z.enum(["piece", "look", "ref", "prefs"]),
  name: z.string().trim().min(1).max(150),
  color: z.string().max(80).optional(),
  cat: z.string().max(40).optional(),
  note: z.string().max(1400).optional(),
  fav: z.boolean().optional(),
  ids: z.array(z.string().max(60)).max(30).optional(),
  sample: z.number().int().min(0).max(8).optional(),
  hide: z.boolean().optional(),
});
export async function GET(req: Request) {
  const u = await currentUser();
  if (!u) return err("Sign in to save your wardrobe.", 401);
  const { userId: owner, admin } = u;
  try {
    const img = new URL(req.url).searchParams.get("image");
    if (img) {
      const bytes = await photo(owner, img);
      return bytes
        ? new Response(new Uint8Array(bytes), {
            headers: {
              "Content-Type": "image/jpeg",
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
            },
          })
        : err("Missing photo", 404);
    }
    const db = database();
    const [user, rows, requests] = await Promise.all([
      account(owner),
      db.records
        .find({ owner }, { projection: { photo: 0 } })
        .sort({ created: -1 })
        .toArray(),
      admin ? db.accounts.countDocuments({ requested: true }) : 0,
    ]);
    return json({
      name: u.displayName,
      email: u.email,
      admin,
      ai: !!e.OPENAI_API_KEY,
      requests,
      credits: user.credits,
      checkout: ready(e),
      pending: user.orders
        .filter((o) => !o.paid)
        .slice(-5)
        .map((o) => o.id),
      Instagram: admin && !!e.INSTAGRAM_TOKEN,
      Pinterest: admin && !!e.PINTEREST_TOKEN,
      records: rows.map((r) => ({ ...r.data, id: r._id })),
    });
  } catch {
    return err(
      "Wardrobe storage unavailable. Check the database connection and retry.",
      503,
    );
  }
}
export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return err("Sign in to save your wardrobe.", 401);
  if (
    req.headers.get("x-drape") !== "1" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return err("Invalid origin", 403);
  const uid = u.userId;
  let ticket: string | null = null;
  try {
    const f = await req.formData(),
      action = f.get("action"),
      file = f.get("file");
    if (
      file &&
      (!(file instanceof File) ||
        file.size > 2300000 ||
        file.type !== "image/jpeg" ||
        new Uint8Array(await file.slice(0, 2).arrayBuffer()).join() !==
          "255,216")
    )
      return err("Choose a smaller JPEG photo.");
    const admin = u.admin;
    if (action === "request") {
      await account(uid);
      await database().accounts.updateOne(
        { _id: uid },
        { $set: { requested: true } },
      );
      return json({ ok: true });
    }
    if (action === "order" || action === "verify" || action === "confirm") {
      if (admin) return err("Administrators do not need credits.");
      const out = await payment(e, uid, action, f);
      return out.error ? err(out.error) : json(out);
    }
    if (["Instagram", "Pinterest", "edit", "style"].includes(String(action))) {
      if (!admin && action !== "edit") return err("Owner access required", 403);
      if (action === "Instagram" || action === "Pinterest") {
        const pin = action === "Pinterest",
          token = pin ? e.PINTEREST_TOKEN : e.INSTAGRAM_TOKEN;
        if (!token) return err("Connect this provider in site settings first.");
        const r = await fetch(
          pin
            ? "https://api.pinterest.com/v5/pins?page_size=20"
            : "https://graph.instagram.com/me/media?fields=media_url,media_type,caption&limit=20",
          { headers: { Authorization: "Bearer " + token } },
        );
        if (!r.ok) return err("Check the account permissions and token.");
        const result = await r.json();
        return json(
          (pin ? result.items : result.data)
            .map(
              (x: {
                media?: { images?: Record<string, { url: string }> };
                media_type: string;
                media_url: string;
              }) =>
                pin
                  ? x.media?.images?.["600x"]?.url
                  : x.media_type !== "VIDEO" && x.media_url,
            )
            .filter(Boolean),
        );
      }
      const key = e.OPENAI_API_KEY;
      if (!key) return err("Ask your administrator to activate AI.", 503);
      const headers = { Authorization: "Bearer " + key };
      if (!admin) {
        ticket = await reserve(uid);
        if (!ticket)
          return err(
            "Your free edits are used. Visit Pricing to add credits.",
            402,
          );
      }
      let image = "";
      if (action === "edit") {
        if (!(file instanceof File)) return err("Select a photo.");
        const form = new FormData();
        for (const [k, v] of Object.entries({
          model: e.OPENAI_IMAGE_MODEL || "gpt-image-1.5",
          quality: "low",
          size: "1024x1024",
          output_format: "jpeg",
          prompt:
            "Produce a photoreal catalog flat lay of only the photographed garment or accessory. Perfectly steamed, symmetrical, front facing, centered on #f6f6f6 with 12% margins. Remove background, hanger, people and clutter. Preserve exact color, seams, logos, patterns, fabric, proportions. No added text.",
        }))
          form.set(k, v);
        form.set("image", file, "item.jpg");
        const r = await fetch("https://api.openai.com/v1/images/edits", {
          method: "POST",
          headers,
          body: form,
        });
        if (!r.ok)
          return err(
            "Edit unavailable. Check API access or balance. You can keep the original.",
          );
        const jpeg = (await r.json()).data?.[0]?.b64_json;
        if (!jpeg) return err("No image was returned. No credit was used.");
        image = "data:image/jpeg;base64," + jpeg;
      }
      const input: Record<string, string>[] = [
        {
          type: "input_text",
          text: image
            ? "Return only JSON with string keys name (brief product title), color, cat (Tops, Bottoms, Outerwear, Shoes, Accessories, Dresses), note (visible cut, fabric appearance, pattern and suitable season)."
            : "Study the inspiration photos. Return only JSON with string keys name (short aesthetic), note (under 600 characters of styling advice using available pieces plus one optional gap purchase), color (one dominant color). Closet data: " +
              String(f.get("items")).slice(0, 3500),
        },
      ];
      if (image)
        input.push({ type: "input_image", image_url: image, detail: "low" });
      else
        for (const id of f.getAll("refs").slice(0, 3)) {
          if (!/^[a-f0-9-]{36}$/.test(String(id))) continue;
          const bytes = await photo(uid, String(id));
          if (bytes) {
            input.push({
              type: "input_image",
              image_url:
                "data:image/jpeg;base64," +
                Buffer.from(bytes).toString("base64"),
              detail: "low",
            });
          }
        }
      let tags = {};
      try {
        const r = await (
          await fetch("https://api.openai.com/v1/responses", {
            method: "POST",
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify({
              model: e.OPENAI_TEXT_MODEL || "gpt-4.1-mini",
              store: false,
              input: [{ role: "user", content: input }],
              text: { format: { type: "json_object" } },
              max_output_tokens: 350,
            }),
          })
        ).json();
        const data = JSON.parse(
          r.output.find((a: { type: string }) => a.type === "message")
            .content[0].text,
        );
        tags = fields.partial().parse({
          name: data.name,
          note: data.note,
          cat: data.cat,
          color: data.color,
        });
      } catch {
        if (!image)
          return err("Style analysis unavailable. Check your API settings.");
      }
      if (ticket) {
        await finish(uid, ticket, true);
        ticket = null;
      }
      return json({ image, tags });
    }
    const records = database().records;
    const existing = String(f.get("id") || "");
    if (action === "delete") {
      const deleted = await records.deleteOne({ _id: existing, owner: uid });
      return deleted.deletedCount
        ? json({ ok: true })
        : err("Item not found.", 404);
    }
    if (action !== "save") return err("Unknown action.");
    const parsed = fields.safeParse(JSON.parse(String(f.get("data"))));
    if (!parsed.success) return err("Check the name and field lengths.");
    const data = parsed.data;
    const id =
      data.kind === "prefs" ? "prefs-" + uid : existing || crypto.randomUUID();
    const result = await records.updateOne(
      { _id: id, owner: uid, "data.kind": data.kind },
      {
        $set: {
          data,
          ...(file instanceof File
            ? { photo: new Binary(new Uint8Array(await file.arrayBuffer())) }
            : {}),
        },
        $setOnInsert: { created: Date.now() },
      },
      { upsert: !existing || data.kind === "prefs" },
    );
    if (!result.matchedCount && !result.upsertedCount)
      return err("Item not found.", 404);
    return json({ ...data, id });
  } catch {
    return err("Could not complete this operation. Please retry.", 500);
  } finally {
    if (ticket) await finish(uid, ticket, false);
  }
}
