"use client";
import { signIn } from "next-auth/react";
export default function GoogleButton({
  callbackUrl = "/wardrobe",
}: {
  callbackUrl?: string;
}) {
  return (
    <button
      className="primary"
      onClick={() =>
        signIn("google", { callbackUrl }, { prompt: "select_account" })
      }
    >
      Continue with Google
    </button>
  );
}
