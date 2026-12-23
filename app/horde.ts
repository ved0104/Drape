import sharp from "sharp";
import { z } from "zod";

const key = process.env.HORDE_API_KEY?.trim();
// Anonymous Horde requests can be shared even when shared=false.
export const hordeEnabled = Boolean(key && !/^0+$/.test(key));
const endpoint = "https://aihorde.net/api/v2/generate/";
export class HordeError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

async function request(path: string, method = "GET", body?: object) {
  if (!hordeEnabled || !key)
    throw new HordeError(
      "A registered Stable Horde key is required for editing.",
      503,
    );
  const r = await fetch(endpoint + path, {
    method,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: {
      "Client-Agent": "Drape:1.0:github.com/ved0104/Drape",
      apikey: key,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new HordeError(
      "Stable Horde is unreachable. Your original photo is unchanged.",
      503,
    );
  });
  if (!r.ok) {
    if (r.status === 401)
      throw new HordeError("Stable Horde rejected the server key.", 503);
    if (r.status === 404)
      throw new HordeError("This edit has expired. Start a new edit.", 404);
    if (r.status === 429)
      throw new HordeError("Stable Horde is busy. Try again later.", 429);
    if (r.status === 403)
      throw new HordeError(
        "Stable Horde declined this request. Check account access and kudos.",
        403,
      );
    throw new HordeError(
      "Stable Horde couldn’t process this photo. Try again later.",
    );
  }
  if (method === "DELETE") return;
  return r.json();
}

export async function submitEdit(photo: Uint8Array) {
  const source = await sharp(photo, { limitInputPixels: 16000000 })
    .rotate()
    .resize(512, 512, { fit: "contain", background: "#f6f6f6" })
    .webp({ quality: 92 })
    .toBuffer();
  const result = await request("async", "POST", {
    prompt:
      "Catalog photograph of the same single garment, front view, flat lay, neatly pressed, centered, plain light gray background, original colors, texture, stitching, natural lighting ### person, mannequin, hanger, clutter, watermark, cropped, duplicate",
    params: {
      width: 512,
      height: 512,
      n: 1,
      steps: 24,
      denoising_strength: 0.32,
      cfg_scale: 6,
      sampler_name: "k_euler_a",
    },
    models: ["Realistic Vision", "Deliberate", "stable_diffusion"],
    source_image: source.toString("base64"),
    source_processing: "img2img",
    trusted_workers: true,
    shared: false,
    r2: false,
    nsfw: false,
    censor_nsfw: true,
  });
  return z.string().uuid().parse(result?.id);
}

export async function cancelEdit(id: string) {
  await request("status/" + z.string().uuid().parse(id), "DELETE");
}
export async function checkEdit(id: string) {
  const job = z.string().uuid().parse(id);
  const state = await request("check/" + job);
  if (state.faulted)
    throw new HordeError(
      "Stable Horde could not finish the edit. Your original is unchanged.",
    );
  if (!state.done) {
    return {
      position: Number(state.queue_position) || 0,
      seconds: Number(state.wait_time) || 0,
      possible: state.is_possible !== false,
    };
  }
  const result = await request("status/" + job);
  const output = result.generations?.[0];
  if (
    !output ||
    output.censored ||
    output.state === "censored" ||
    output.state === "faulted"
  )
    throw new HordeError(
      "No usable edit was returned. Try a clear photo of the garment alone.",
      422,
    );
  if (
    typeof output.img !== "string" ||
    output.img.length > 6000000 ||
    !/^([A-Za-z0-9+/]+)={0,2}$/.test(output.img)
  )
    throw new HordeError("Stable Horde returned an unexpected image format.");
  const bytes = Buffer.from(output.img, "base64");
  if (
    bytes.toString("ascii", 0, 4) !== "RIFF" ||
    bytes.toString("ascii", 8, 12) !== "WEBP"
  )
    throw new HordeError("The edit was not a WebP image.");
  const jpeg = await sharp(bytes, { limitInputPixels: 4194304 })
    .jpeg({ quality: 93 })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
