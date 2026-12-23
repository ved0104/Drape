"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUser } from "../auth";
import { invitations } from "./access";

export async function invite(form: FormData) {
  const user = await currentUser();
  const email = z
    .string()
    .trim()
    .email()
    .max(254)
    .toLowerCase()
    .safeParse(form.get("email"));
  if (!user || !email.success || email.data === user.email.toLowerCase())
    return;
  const collection = invitations();
  await collection.createIndex({ owner: 1, email: 1 }, { unique: true });
  await collection.updateOne(
    { owner: user.userId, email: email.data },
    { $setOnInsert: { _id: crypto.randomUUID() } },
    { upsert: true },
  );
  revalidatePath("/sharing");
}
export async function revoke(form: FormData) {
  const user = await currentUser();
  if (!user) return;
  await invitations().deleteOne({
    _id: String(form.get("id")),
    owner: user.userId,
  });
  revalidatePath("/sharing");
}
