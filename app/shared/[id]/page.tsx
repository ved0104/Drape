import { redirect } from "next/navigation";
import { access, visiblePiece } from "../../sharing/access";
import { currentUser } from "../../auth";
import { Header } from "../../header";
import { database } from "../../db";
import GoogleButton from "../../login/button";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function Shared({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!(await currentUser()))
    redirect("/login?next=" + encodeURIComponent("/shared/" + id));
  const grant = await access(id);
  if (!grant)
    return (
      <>
        <Header />
        <main className="wrap control info">
          <h1>Wardrobe unavailable</h1>
          <p>Use the invited Google account or ask the owner for access.</p>
          <GoogleButton callbackUrl={"/shared/" + encodeURIComponent(id)} />
        </main>
      </>
    );
  const entries = await database()
    .records.find(
      { owner: grant.owner, $or: [visiblePiece, { "data.kind": "look" }] },
      {
        projection: {
          "data.name": 1,
          "data.kind": 1,
          "data.cat": 1,
          "data.color": 1,
          "data.description": 1,
          "data.ids": 1,
        },
      },
    )
    .sort({ created: -1 })
    .toArray();
  const pieces = entries.filter((x) => x.data.kind === "piece");
  const looks = entries.filter((x) => x.data.kind === "look");
  const image = (key: string) => "/shared/" + id + "/photo/" + key;
  return (
    <>
      <Header />
      <main className="wrap shared">
        <p>Shared with you · View only</p>
        <h1>Wardrobe</h1>
        {!pieces.length && <p>No pieces yet.</p>}
        <div className="grid">
          {pieces.map(({ _id, data }) => (
            <article key={_id}>
              <div className="photo">
                <img src={image(_id)} loading="lazy" alt={String(data.name)} />
              </div>
              <h3>{String(data.name)}</h3>
              <p>{[data.color, data.cat].filter(Boolean).join(" · ")}</p>
              <p>{String(data.description || "")}</p>
            </article>
          ))}
        </div>
        <h2>Saved outfits</h2>
        {!looks.length && <p>No saved outfits yet.</p>}
        <div className="grid">
          {looks.map(({ _id, data }) => (
            <article key={_id}>
              <div className="collage">
                {((data.ids as string[]) || []).map((key, i) => {
                  const piece = pieces.find((p) => p._id === key);
                  const src = piece
                    ? image(key)
                    : /^s[0-8]$/.test(key)
                      ? "/item" + key.slice(1) + ".webp"
                      : null;
                  return src ? (
                    <img
                      key={i}
                      src={src}
                      alt={String(piece?.data.name || "Sample piece")}
                    />
                  ) : null;
                })}
              </div>
              <h3>{String(data.name)}</h3>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
