import { database } from "../db";
import { currentUser } from "../auth";

export function invitations() {
  return database().invites;
}
export async function access(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) return null;
  const user = await currentUser();
  if (!user) return null;
  return invitations().findOne({
    _id: id,
    email: user.email.trim().toLowerCase(),
  });
}
export const visiblePiece = {
  "data.kind": "piece",
  "data.sample": { $exists: false },
};
