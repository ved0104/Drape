import { Header } from "../header";
export default function Pricing() {
  return (
    <>
      <Header />
      <main className="wrap control info">
        <h1>Simple pricing</h1>
        <div className="plans">
          <section>
            <h2>Wardrobe · Free</h2>
            <p>
              Organize photos, build outfits and invite Google accounts to view
              your wardrobe. There’s no Drape subscription.
            </p>
            <a className="primary wide" href="/wardrobe">
              Open wardrobe
            </a>
          </section>
          <section>
            <h2>Optional photo edits</h2>
            <p>
              Nano Banana runs through your own Puter account. Puter sets its
              usage limits and may charge for edits. You can always keep your
              original photo.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
