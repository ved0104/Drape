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
          photos, preferences and credit history in MongoDB under your account
          identifier.
        </p>
        <h2>Optional processing</h2>
        <p>
          When you request a garment edit, the photo goes to an external AI
          service for editing and tagging. Style analysis sends selected
          references and wardrobe details. You can upload and organize pieces
          manually without using either feature.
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
