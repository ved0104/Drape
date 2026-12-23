"use client";
import { puterError } from "./puter-error";
import Script from "next/script";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
declare global {
  interface Window {
    puter?: {
      auth: {
        signIn: (options: { request_auth: boolean }) => Promise<unknown>;
      };
      ai: {
        txt2img: (
          prompt: string,
          options: {
            provider: "gemini";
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
  const [issue, setIssue] = useState<{ photo: Blob; message: string }>();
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
  async function reconnect() {
    const puter = window.puter;
    if (!puter) return;
    try {
      await puter.auth.signIn({ request_auth: true });
      setIssue(undefined);
      await edit();
    } catch (cause) {
      setIssue({ photo, message: puterError(cause) });
    }
  }
  async function edit() {
    const puter = window.puter;
    if (!puter || !input) return;
    setIssue(undefined);
    let image: HTMLImageElement;
    // Let the SDK authenticate inside the click, before any asynchronous work.
    try {
      image = await puter.ai.txt2img(
        "Create a catalog flat lay of the single photographed garment or accessory. Smooth wrinkles and remove the wearer, hanger and background. Center the complete item on #f6f6f6 with generous margins. Preserve original color, texture, logos, proportions and seams. No added text.",
        {
          provider: "gemini",
          model: "gemini-nano-banana-2.1",
          input_image: input,
          input_image_mime_type: photo.type,
        },
      );
      if (!image?.src) throw image;
    } catch (cause) {
      setIssue({ photo, message: puterError(cause) });
      return;
    }
    try {
      const response = await fetch(image.src);
      if (!response.ok) throw Error();
      await apply(await response.blob());
    } catch {
      setIssue({
        photo,
        message:
          "Puter returned an image but Drape couldn’t read it. Save your original before trying another edit.",
      });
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
      {issue?.photo === photo && (
        <div className="notice" role="alert">
          <p>{issue.message}</p>
          <button
            type="button"
            disabled={disabled}
            onClick={() => run("Connecting to Puter", reconnect)}
          >
            Reconnect and edit
          </button>{" "}
          <a
            href="https://puter.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open Puter
          </a>
        </div>
      )}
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
