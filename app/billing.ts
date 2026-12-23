import { plan } from "./plan";
import { account, database } from "./db";
export async function reserve(uid: string) {
  const id = crypto.randomUUID();
  await account(uid);
  const result = await database().accounts.updateOne(
    { _id: uid, credits: { $gt: 0 } },
    { $inc: { credits: -1 }, $push: { reservations: id } },
  );
  return result.modifiedCount ? id : null;
}
export async function finish(uid: string, id: string, success: boolean) {
  await database().accounts.updateOne(
    { _id: uid, reservations: id },
    { $pull: { reservations: id }, $inc: { credits: success ? 0 : 1 } },
  );
}
export function ready(e: NodeJS.ProcessEnv) {
  return !!(
    e.RAZORPAY_KEY_ID &&
    e.RAZORPAY_KEY_SECRET &&
    e.CHECKOUT_ENABLED === "true"
  );
}
export async function payment(
  e: NodeJS.ProcessEnv,
  uid: string,
  action: string,
  f: FormData,
) {
  if (!ready(e)) return { error: "Checkout is not enabled." };
  const api = async (path: string, body?: object) => {
    const r = await fetch("https://api.razorpay.com/v1/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization:
          "Basic " + btoa(e.RAZORPAY_KEY_ID + ":" + e.RAZORPAY_KEY_SECRET!),
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw Error("Payment service unavailable");
    return r.json();
  };
  if (action === "order") {
    const amount = plan.rupees * 100;
    const order = await api("orders", {
      amount,
      currency: "INR",
      receipt: crypto.randomUUID(),
    });
    await account(uid);
    await database().accounts.updateOne(
      { _id: uid },
      {
        $push: {
          orders: { id: order.id, amount, units: plan.pack, paid: false },
        },
      },
    );
    return {
      key: e.RAZORPAY_KEY_ID,
      order_id: order.id,
      amount,
      currency: "INR",
    };
  }
  const id = String(f.get("order_id"));
  const row = (await account(uid)).orders.find((o) => o.id === id);
  if (!row) return { error: "Order not found." };
  if (action === "confirm") {
    const paymentId = String(f.get("razorpay_payment_id"));
    const signature = String(f.get("razorpay_signature"));
    if (!/^[0-9a-f]{64}$/i.test(signature))
      return { error: "Invalid checkout response." };
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey(
      "raw",
      enc.encode(e.RAZORPAY_KEY_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      k,
      Uint8Array.from(signature.match(/../g)!, (p) => parseInt(p, 16)),
      enc.encode(row.id + "|" + paymentId),
    );
    if (!valid) return { error: "Invalid payment signature." };
  }
  if (!row.paid) {
    const order = await api("orders/" + encodeURIComponent(row.id));
    if (
      order.status !== "paid" ||
      order.id !== row.id ||
      order.amount_paid !== row.amount ||
      order.currency !== "INR"
    )
      return { error: "Payment pending. Use Check payment after capture." };
    const payments = await api(
      "orders/" + encodeURIComponent(row.id) + "/payments",
    );
    if (
      !payments.items.some(
        (p: {
          order_id: string;
          status: string;
          amount: number;
          currency: string;
          amount_refunded: number;
        }) =>
          p.order_id === row.id &&
          p.status === "captured" &&
          p.amount === row.amount &&
          p.currency === "INR" &&
          !p.amount_refunded,
      )
    )
      return { error: "Payment has not been captured." };
    await database().accounts.updateOne(
      { _id: uid, orders: { $elemMatch: { id, paid: false } } },
      { $set: { "orders.$.paid": true }, $inc: { credits: row.units } },
    );
  }
  return { credits: (await account(uid)).credits };
}
