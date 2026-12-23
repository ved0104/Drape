"use client";
import { useState, useEffect } from "react";
import { plan } from "./plan";
import { LockKeyhole, Check } from "lucide-react";
declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}
type Summary = {
  email?: string;
  admin?: boolean;
  ai?: boolean;
  requests?: number;
  credits: number;
  checkout?: boolean;
  pending?: string[];
};
export async function send(action: string, info: Record<string, string> = {}) {
  const body = new FormData();
  body.set("action", action);
  for (const [k, v] of Object.entries(info)) body.set(k, v);
  const res = await fetch("/api", {
    method: "POST",
    headers: { "x-drape": "1" },
    body,
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
export default function Controls({ admin = false }: { admin?: boolean }) {
  const [user, U] = useState<Summary | null>(null),
    [msg, M] = useState(""),
    [busy, W] = useState(false);
  async function refresh() {
    const r = await fetch("/api", { cache: "no-store" });
    if (r.status === 401) {
      U({ credits: 0 });
      return;
    }
    if (!r.ok) throw Error("Refresh to load your account.");
    U(await r.json());
  }
  useEffect(() => {
    Promise.resolve()
      .then(refresh)
      .catch((e) => M(e.message));
  }, []);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    W(true);
    M("");
    try {
      await fn();
    } catch (e) {
      M(e instanceof Error ? e.message : "Please retry.");
    } finally {
      W(false);
    }
  }
  async function verify(id: string, receipt?: Record<string, string>) {
    await send(receipt ? "confirm" : "verify", { ...receipt, order_id: id });
    await refresh();
    M("Payment confirmed. Your balance is up to date.");
  }
  async function buy() {
    if (!window.Razorpay)
      await new Promise<void>((ok, no) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => ok();
        script.onerror = () => no(Error("Checkout could not load."));
        document.head.appendChild(script);
      });
    const order = await send("order");
    await refresh();
    new window.Razorpay({
      ...order,
      name: "Drape",
      description: plan.pack + " garment edits",
      handler: (receipt: Record<string, string>) =>
        run(() => verify(order.order_id, receipt)),
    }).open();
  }
  return (
    <>
      <main className="wrap control">
        <h1>{admin ? "AI settings" : "Simple pricing"}</h1>
        {msg && (
          <p className="notice" role="status">
            {msg}
          </p>
        )}
        {admin ? (
          user?.admin ? (
            <section>
              <h2>{user.ai ? "Key configured" : "Connect OpenAI"}</h2>
              <p>{user.requests} pending activation requests · Administrator</p>
              <p>
                Your project pays for all edits, including trials and
                administrator edits. Drape does not charge administrators
                credits. Apply spending controls at the provider before sharing
                access.
              </p>
              <small>
                <LockKeyhole /> Manage the AI key in server environment
                variables and redeploy after changes.
              </small>
              <p>
                Checkout is {user.checkout ? "enabled" : "disabled"}. Current
                pack · ₹{plan.rupees} for {plan.pack} edits.
              </p>
            </section>
          ) : (
            <p>
              {user ? "Administrator access required." : "Checking access…"}
            </p>
          )
        ) : (
          <>
            <p>
              Keep your wardrobe free. Pay only for additional AI flat lays.
            </p>
            <div className="plans">
              <section>
                <h2>Starter</h2>
                <h1>₹0</h1>
                <p>
                  <Check /> {plan.trial} AI garment edits per account
                </p>
                <p>
                  <Check /> Manual uploads and organization
                </p>
                <p>
                  <Check /> Style Studio and saved outfits
                </p>
                <a className="primary wide" href="/wardrobe">
                  {user?.email ? "Open wardrobe" : "Continue with Google"}
                </a>
              </section>
              <section>
                <h2>Garment pack</h2>
                <h1>₹{plan.rupees}</h1>
                <p>
                  <Check /> {plan.pack} more AI garment edits
                </p>
                <p>
                  <Check /> One-time payment
                </p>
                <p>
                  <Check /> No recurring subscription
                </p>
                {user?.admin ? (
                  <p>Admin · No credit limit</p>
                ) : user?.email ? (
                  <button
                    className="primary wide"
                    disabled={
                      busy || !user.checkout || !user.ai || user.credits > 0
                    }
                    onClick={() => run(buy)}
                  >
                    {!user.ai
                      ? "Awaiting AI activation"
                      : user.credits > 0
                        ? "Use remaining credits first"
                        : !user.checkout
                          ? "Checkout unavailable"
                          : "Buy for ₹" + plan.rupees}
                  </button>
                ) : (
                  <a className="wide" href="/wardrobe">
                    Start free
                  </a>
                )}
              </section>
            </div>
            {user?.email && !user.admin && (
              <p>{user.credits} edits remaining</p>
            )}
            {user?.checkout &&
              !user.admin &&
              user.pending?.map((id: string) => (
                <button
                  key={id}
                  disabled={busy}
                  onClick={() => run(() => verify(id))}
                >
                  Check payment · {id.slice(-6)}
                </button>
              ))}
            <p>
              One successful AI image costs one credit, including repeat edits.
              Failed generations and manual uploads use none. Credits are
              counted when the image is generated, even if you discard it.
              Deleting items does not restore credits.
            </p>
            {!user?.checkout && (
              <p>Draft pricing · Purchases are currently disabled.</p>
            )}
          </>
        )}
      </main>
    </>
  );
}
