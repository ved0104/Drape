import { currentUser } from "./auth";
import { Header } from "./header";
import { plan } from "./plan";
import { Camera, Layers, Bookmark, LockKeyhole } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function Landing() {
  const user = await currentUser(),
    link = user ? "/wardrobe" : "/login";
  return (
    <>
      <Header />
      <main className="wrap landing">
        <div className="hero">
          <div className="lead">
            <h1>
              Your closet,
              <br />
              <em>in focus.</em>
            </h1>
            <p>
              Photograph your clothes, put together outfits and save the looks
              you love. All in one private wardrobe.
            </p>
            <div className="row flow">
              <a className="primary" target="_top" href={link}>
                {user ? "Open wardrobe" : "Get started"}
              </a>
              <a href="/demo">Try the demo</a>
            </div>
            <small>
              <LockKeyhole /> First {plan.trial} AI garment edits free
            </small>
          </div>
          <div className="display" aria-label="Example outfit">
            <img src="/item0.webp" alt="Chocolate suede bomber" />
            <img src="/item1.webp" alt="Washed jeans" />
            <img src="/item3.webp" alt="Retro sneakers" />
            <img src="/item7.webp" alt="Tortoise sunglasses" />
          </div>
        </div>
        <div className="benefits">
          {(
            [
              [
                Camera,
                "Capture your closet",
                "Add photos from your camera roll. Turn a single piece into a steamed flat lay with AI.",
              ],
              [
                Layers,
                "Build a look",
                "Mix your own pieces or get suggestions for a casual day or weekend out.",
              ],
              [
                Bookmark,
                "Save it for later",
                "Keep outfits and inspiration together so your next look is easy to find.",
              ],
            ] as const
          ).map(([Icon, title, copy]) => (
            <div key={title}>
              <Icon />
              <h2>{title}</h2>
              <p>{copy}</p>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
