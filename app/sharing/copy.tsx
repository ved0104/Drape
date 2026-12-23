"use client";
import { useState } from "react";
export default function Copy({ id }: { id: string }) {
  const [status, set] = useState("");
  async function copy() {
    const url = location.origin + "/shared/" + id;
    try {
      await navigator.clipboard.writeText(url);
      set("Link copied");
    } catch {
      set(url);
    }
  }
  return (
    <>
      <button onClick={copy}>Copy link</button>
      <span role="status">{status}</span>
    </>
  );
}
