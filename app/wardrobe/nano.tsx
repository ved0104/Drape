"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
declare global {
  interface Window {
    puter?: {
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
  const [sdk, setSdk] = useState<"loading" | "ready" | "failed">("loading");
  const [prepared, setPrepared] = useState<{ photo: Blob; input: string }>();
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () =>
      setPrepared({ photo, input: String(reader.result).split(",")[1] });
    reader.onerror = () => setPrepared({ photo, input: "" });
    reader.readAsDataURL(photo);
    return () => reader.abort();
  }, [photo]);
  const input = prepared?.photo === photo ? prepared.input : undefined;
  async function edit() {
    const puter = window.puter;
    if (!puter || !input) return;
    // Let the SDK authenticate inside the click, before any asynchronous work.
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
    } catch (cause) {
      const code =
        cause && typeof cause === "object" && "error" in cause
          ? cause.error
          : null;
      if (code === "auth_window_closed")
        throw Error("Sign-in canceled. Your photo is unchanged.");
      if (code === "popup_blocked")
        throw Error(
          "Your browser blocked Puter. Allow pop-ups for this site and select Edit.",
        );
      if (code === "unsupported_origin")
        throw Error("Open Drape directly in your browser to edit this photo.");
      throw Error(
        "Couldn’t edit this photo. Check your Puter account and try again.",
      );
    }
  }
  return (
    <>
      <Script
        src="https://js.puter.com/v2/"
        onReady={() => setSdk(window.puter?.ai ? "ready" : "failed")}
        onError={() => setSdk("failed")}
      />
      <button
        className="wide"
        disabled={disabled || sdk !== "ready" || !input}
        aria-busy={sdk === "loading" || input === undefined}
        onClick={() => run("Editing", edit)}
      >
        <Sparkles />
        Edit
      </button>
      {sdk === "failed" && (
        <p role="alert">
          The editor could not load. Refresh the page or save your original
          photo.
        </p>
      )}
      {input === "" && (
        <p role="alert">Could not read this photo. Choose another image.</p>
      )}
    </>
  );
}
