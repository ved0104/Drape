"use client";
import Script from "next/script";
import { useState } from "react";
import { Sparkles } from "lucide-react";
declare global {
  interface Window {
    puter?: {
      auth: { isSignedIn: () => boolean; signIn: () => Promise<unknown> };
      ai: {
        txt2img: (
          prompt: string,
          options: {
            model: string;
            input_image: string;
            input_image_mime_type: string;
          },
        ) => Promise<HTMLImageElement>;
      };
    };
  }
}

export default function Nano({
  photo,
  disabled,
  run,
  apply,
}: {
  photo: Blob;
  disabled: boolean;
  run: (label: string, fn: () => Promise<void>) => Promise<void>;
  apply: (blob: Blob) => Promise<void>;
}) {
  const [state, set] = useState("idle");
  async function edit() {
    const puter = window.puter;
    if (!puter) throw Error("Puter didn’t load. You can save the original.");
    if (!puter.auth.isSignedIn()) {
      try {
        await puter.auth.signIn();
      } catch {
        throw Error(
          "Puter sign-in didn’t finish. Allow pop-ups or keep your original.",
        );
      }
    }
    const input = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = () => reject(Error("Could not read this image."));
      reader.readAsDataURL(photo);
    });
    try {
      const image = await puter.ai.txt2img(
        "Create a catalog flat lay of the single photographed garment or accessory. Smooth wrinkles and remove the wearer, hanger and background. Center the complete item on #f6f6f6 with generous margins. Preserve original color, texture, logos, proportions and seams. No added text.",
        {
          model: "google/gemini-nano-banana-2.1",
          input_image: input,
          input_image_mime_type: photo.type,
        },
      );
      const response = await fetch(image.src);
      if (!response.ok) throw Error();
      await apply(await response.blob());
    } catch {
      throw Error(
        "Nano Banana couldn’t edit this image. Check Puter access and balance or use your original.",
      );
    }
  }
  return (
    <>
      <p>
        Optional flat lay · Puter receives this photo when you edit. Your Puter
        account may be charged.
      </p>
      {state === "idle" ? (
        <button
          className="wide"
          disabled={disabled}
          onClick={() => set("loading")}
        >
          Load Nano Banana
        </button>
      ) : (
        <>
          <Script
            src="https://js.puter.com/v2/"
            onReady={() => set("ready")}
            onError={() => set("failed")}
          />
          {state === "failed" ? (
            <p role="alert">Puter is unavailable. You can save the original.</p>
          ) : (
            <button
              className="wide"
              disabled={disabled || state !== "ready"}
              onClick={() => run("Editing with Puter", edit)}
            >
              <Sparkles />
              {state === "ready" ? "Edit with Nano Banana" : "Loading Puter…"}
            </button>
          )}
        </>
      )}
    </>
  );
}
