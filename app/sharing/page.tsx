import { redirect } from "next/navigation";
import { Header } from "../header";
import { currentUser } from "../auth";
import { invite, revoke } from "./actions";
import { invitations } from "./access";
import Copy from "./copy";

export const dynamic = "force-dynamic";
export default async function Sharing() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/sharing");
  const [outgoing, incoming] = await Promise.all([
    invitations().find({ owner: user.userId }).toArray(),
    invitations().find({ email: user.email.toLowerCase() }).toArray(),
  ]);
  return (
    <>
      <Header />
      <main className="wrap control info">
        <h1>Share wardrobe</h1>
        <p>
          Invite someone by their Google email. They can view all current and
          future pieces, generated descriptions and saved outfits. Private
          notes, inspiration and account details stay hidden.
        </p>
        <form action={invite}>
          <label>
            Google email
            <input
              type="email"
              name="email"
              placeholder="friend@example.com"
              required
              maxLength={254}
              pattern=".+@.+[.].+"
            />
          </label>
          <button className="primary">Grant view access</button>
        </form>
        <p>
          Use a different address from your own. Copy the link and send it
          yourself. Drape doesn’t send email.
        </p>
        <h2>People with access</h2>
        {!outgoing.length && <p>Only you can see your wardrobe.</p>}
        {outgoing.map(({ _id, email }) => (
          <div className="invite" key={_id}>
            <strong>{email}</strong>
            <div className="row flow">
              <Copy id={_id} />
              <form action={revoke}>
                <input type="hidden" name="id" value={_id} />
                <button>Revoke</button>
              </form>
            </div>
          </div>
        ))}
        <h2>Shared with me</h2>
        {!incoming.length && <p>No invitations yet.</p>}
        {incoming.map(({ _id }, i) => (
          <a key={_id} href={"/shared/" + _id}>
            View wardrobe {i + 1}
          </a>
        ))}
      </main>
    </>
  );
}
