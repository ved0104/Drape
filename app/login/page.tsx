import { redirect } from "next/navigation";
import { enabled, currentUser } from "../auth";
import GoogleButton from "./button";
import { Header } from "../header";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { next, error } = await searchParams;
  const callbackUrl =
    next && /^\/(sharing|shared\/[a-f0-9-]{36})$/.test(next)
      ? next
      : "/wardrobe";
  if (await currentUser()) redirect(callbackUrl);
  return (
    <>
      <Header />
      <main className="wrap control info">
        <h1>Welcome to Drape</h1>
        <p>
          Use your Google account to sign in. Your first visit creates your
          wardrobe.
        </p>
        {error && (
          <p role="alert">
            Google sign-in didn’t finish. Try again with a verified account.
          </p>
        )}
        {enabled ? (
          <GoogleButton callbackUrl={callbackUrl} />
        ) : (
          <p role="status">
            Google sign-in is awaiting setup. You can explore the sample
            wardrobe now.
          </p>
        )}
        <a className="plain" href="/demo">
          Try the demo
        </a>
      </main>
    </>
  );
}
