import { z } from "zod";

const env = process.env;
const key = env.GEMINI_API_KEY?.trim();
export const aiEnabled = Boolean(key);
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

async function generate(prompt: string, images: Uint8Array[]) {
  if (!key) throw new GeminiError("Google AI Studio is not configured.", 503);
  const model = textModel;
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20000),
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
        generationConfig: { responseMimeType: "application/json" },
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

export async function describeImages(prompt: string, images: Uint8Array[]) {
  const parts = await generate(prompt, images);
  const text = parts.map((p) => p.text || "").join("");
  if (!text) throw new GeminiError("Gemini returned no description.", 422);
  return JSON.parse(text);
}
