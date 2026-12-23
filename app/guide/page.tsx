import { Header } from "../header";
export default function Guide() {
  return (
    <>
      <Header />
      <main className="wrap control info">
        <h1>How it works</h1>
        <h2>Start with a single piece</h2>
        <p>
          Lay a garment on a plain surface in daylight. Add the photo to your
          wardrobe, choose a category and color, then give it a name you’ll
          remember. Your first piece replaces the samples in your grid.
        </p>
        <h2>Build an outfit</h2>
        <p>
          Open Style Studio and select pieces to try together. Tap a piece on
          the board to remove it. Save the combination with a name and find it
          again under Outfits.
        </p>
        <h2>Make it yours</h2>
        <p>
          Select the initials in the header to edit your display name. Use the
          heart on any piece to keep it in Favorites.
        </p>
        <a className="primary" href="/demo">
          Try the sample wardrobe
        </a>
      </main>
    </>
  );
}
