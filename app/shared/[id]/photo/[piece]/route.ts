import { access, visiblePiece } from "../../../../sharing/access";
import { database } from "../../../../db";
export const dynamic = "force-dynamic";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string; piece: string }> },
) {
  const { id, piece } = await params;
  const grant = await access(id);
  const entry =
    grant &&
    (await database().records.findOne(
      { _id: piece, owner: grant.owner, ...visiblePiece },
      { projection: { photo: 1 } },
    ));
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Type": "image/jpeg",
  };
  if (!entry?.photo) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(entry.photo.buffer), { headers });
}
