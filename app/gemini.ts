import { z } from "zod";

const env = process.env;
const key = env.GEMINI_API_KEY?.trim();
export const aiEnabled = Boolean(key);
const imageModel = env.GEMINI_IMAGE_MODEL?.trim() || "gemini-3.1-flash-image";
const textModel = env.GEMINI_TEXT_MODEL?.trim() || "gemini-3.1-flash-lite";

export class GeminiError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

const schema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z.array(
              z.object({
                thought: z.boolean().optional(),
                text: z.string().optional(),
                inlineData: z
                  .object({ mimeType: z.string(), data: z.string() })
                  .optional(),
              }),
            ),
          })
          .optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});

async function generate(
  prompt: string,
  images: Uint8Array[],
  imageOutput: boolean,
) {
  if (!key) throw new GeminiError("Google AI Studio is not configured.", 503);
  const model = imageOutput ? imageModel : textModel;
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(imageOutput ? 75000 : 20000),
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              ...images.map((bytes) => ({
                inlineData: {
                  mimeType: "image/jpeg",
                  data: Buffer.from(bytes).toString("base64"),
                },
              })),
            ],
          },
        ],
        generationConfig: imageOutput
          ? {
              responseModalities: ["IMAGE"],
              imageConfig: { aspectRatio: "1:1" },
            }
          : { responseMimeType: "application/json" },
      }),
    },
  ).catch(() => {
    throw new GeminiError(
      "Gemini didn’t respond in time. Your original photo is unchanged.",
      504,
    );
  });
  if (!response.ok) {
    if (response.status === 429)
      throw new GeminiError(
        "Gemini quota reached. Try again later or check the project’s billing and limits.",
        429,
      );
    if (response.status === 404)
      throw new GeminiError(
        "This Gemini model is unavailable. Check the configured model.",
        503,
      );
    const body = await response.json().catch(() => null);
    if (
      [401, 403].includes(response.status) ||
      body?.error?.details?.some?.(
        (detail: { reason?: string }) => detail.reason === "API_KEY_INVALID",
      )
    )
      throw new GeminiError(
        "Google declined the server key. Check AI Studio access and billing.",
        503,
      );
    throw new GeminiError(
      "Gemini couldn’t process this request. Try again later.",
    );
  }
  const result = schema.parse(await response.json());
  const candidate = result.candidates?.[0];
  if (
    result.promptFeedback?.blockReason ||
    candidate?.finishReason?.includes("SAFETY")
  )
    throw new GeminiError(
      "Gemini declined this image. Try a clear photo of just the garment.",
      422,
    );
  return candidate?.content?.parts.filter((p) => !p.thought) ?? [];
}

export async function editGarment(photo: Uint8Array) {
  const parts = await generate(
    "Edit the supplied garment photo into an upright catalog flat lay. Correct rotation, smooth wrinkles and remove the background, people and hangers. Center the entire item against #f6f6f6 with generous margins. Preserve its color, pattern, logos, texture, shape and seams. No extra text.",
    [photo],
    true,
  );
  const image = parts.find((part) => part.inlineData?.data)?.inlineData;
  if (
    !image ||
    !["image/png", "image/jpeg", "image/webp"].includes(image.mimeType)
  )
    throw new GeminiError(
      "Gemini returned no image. Try a clearer garment photo.",
      422,
    );
  const bytes = Buffer.from(image.data, "base64");
  if (!bytes.length || bytes.length > 4400000)
    throw new GeminiError(
      "The edited image could not be delivered. Use the original or try a simpler photo.",
      422,
    );
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function describeImages(prompt: string, images: Uint8Array[]) {
  const parts = await generate(prompt, images, false);
  const text = parts.map((p) => p.text || "").join("");
  if (!text) throw new GeminiError("Gemini returned no description.", 422);
  return JSON.parse(text);
}
