import Link from "next/link";
import { currentUser } from "./auth";
export async function Header() {
  const user = await currentUser();
  return (
    <header>
      <div className="wrap bar publicBar">
        <Link className="logo" href="/">
          <img width="37" src="/favicon.svg" alt="" />
          Drape
        </Link>
        <div className="row">
          <a className="plain guide" href="/guide">
            How it works
          </a>
          <a className="plain" href="/pricing">
            Pricing
          </a>
          <a className="primary" href={user ? "/wardrobe" : "/login"}>
            {user ? "My wardrobe" : "Sign in"}
          </a>
        </div>
      </div>
    </header>
  );
}
