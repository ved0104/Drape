import Link from "next/link";
import "./globals.css";
export const metadata = {
  icons: { icon: "/favicon.svg" },
  title: "Drape — Personal Wardrobe",
  description: "Organize your pieces and build looks from your closet.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer>
          <div className="wrap">
            <Link className="logo" href="/">
              Drape
            </Link>
            <a href="/guide">How it works</a>
            <a href="/pricing">Pricing</a>
            <a href="/privacy">Privacy</a>
            <a href="/demo">Demo</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
