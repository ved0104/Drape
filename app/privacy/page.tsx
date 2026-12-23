import { Header } from "../header";
export default function Privacy() {
  return (
    <>
      <Header />
      <main className="wrap control info">
        <h1>Privacy</h1>
        <h2>Accounts and photos</h2>
        <p>
          Google supplies your account identifier, name and email at sign-in.
          Drape uses a session cookie to recognize you and stores your wardrobe,
          photos, preferences and sharing permissions in MongoDB under your
          account identifier.
        </p>
        <h2>Optional processing</h2>
        <p>
          Drape sends selected photos to Stable Horde for editing on
          community-run computers. Drape requests trusted workers and disables
          dataset sharing. Avoid photos containing faces, personal details or
          sensitive backgrounds. When AI descriptions are enabled, Gemini
          receives your photo, garment details and optional description. Style
          analysis sends selected references and wardrobe details. Disable
          automatic descriptions and skip edits to keep uploads manual.
        </p>
        <h2>Sharing</h2>
        <p>
          Invited Google accounts can view all current and future pieces,
          generated descriptions and saved outfits. Generated descriptions may
          include details you entered. Keep sensitive information out of them.
          Revoking access blocks further requests but cannot remove copies
          already saved.
        </p>
        <h2>Your controls</h2>
        <p>
          Open an item to delete it. Sign out from your profile on shared
          devices. The demo saves changes in this tab’s session storage. Close
          the tab to clear them. Demo changes do not transfer to a Google
          account.
        </p>
      </main>
    </>
  );
}
