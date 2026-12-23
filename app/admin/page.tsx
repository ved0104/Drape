import { aiEnabled } from "../gemini";
import { Header } from "../header";
import { currentUser } from "../auth";
export default async function Admin() {
  const user = await currentUser();
  return (
    <>
      <Header />
      <main className="wrap control info">
        <h1>AI settings</h1>
        {user?.admin ? (
          <>
            <p>
              Gemini photo edits, descriptions and style analysis ·{" "}
              {aiEnabled ? "Server key configured" : "Server key required"}
            </p>
          </>
        ) : (
          <p>Administrator access required.</p>
        )}
      </main>
    </>
  );
}
