"use client";
import { signIn } from "next-auth/react";
export default function GoogleButton() {
  return (
    <button
      className="primary"
      onClick={() => signIn("google", { callbackUrl: "/wardrobe" })}
    >
      Continue with Google
    </button>
  );
}
